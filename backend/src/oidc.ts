import { createHash } from 'node:crypto'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import type { OidcConfig } from './config.js'
import { randomId } from './validate.js'

/** Scopes requested from Pocket ID; groups feeds the group allowlist. */
const SCOPES = 'openid profile email groups'
/** How long a login attempt (state/nonce/PKCE verifier) stays valid. */
const FLOW_TTL_MS = 10 * 60 * 1000
const FETCH_TIMEOUT_MS = 10_000

interface DiscoveryDocument {
  issuer: string
  authorization_endpoint: string
  token_endpoint: string
  jwks_uri: string
}

export interface OidcIdentity {
  sub: string
  email: string
  name: string
  groups: string[]
}

interface FlowState {
  nonce: string
  codeVerifier: string
  returnTo: string
  expiresAt: number
}

/**
 * True when the identity passes the optional app-level allowlists. With both
 * lists empty every user Pocket ID accepts for this client is allowed; otherwise
 * matching either list (email or group membership) grants access.
 */
export function isAllowed(config: OidcConfig, identity: OidcIdentity): boolean {
  if (config.allowedUsers.length === 0 && config.allowedGroups.length === 0) {
    return true
  }
  if (config.allowedUsers.includes(identity.email.toLowerCase())) {
    return true
  }
  return identity.groups.some((group) => config.allowedGroups.includes(group))
}

/**
 * Minimal OIDC relying party for the authorization code flow against a
 * Pocket ID issuer. Endpoints come from the discovery document, ID tokens
 * are verified against the issuer's JWKS, and every login uses PKCE (S256)
 * plus a nonce. Pending logins are held in memory and are single-use.
 */
export class OidcClient {
  private discoveryPromise: Promise<DiscoveryDocument> | null = null
  private jwks: ReturnType<typeof createRemoteJWKSet> | null = null
  private readonly flows = new Map<string, FlowState>()

  constructor(private readonly config: OidcConfig) {}

  private discover(): Promise<DiscoveryDocument> {
    this.discoveryPromise ??= (async () => {
      const url = `${this.config.issuer}/.well-known/openid-configuration`
      const response = await fetch(url, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      })
      if (!response.ok) {
        throw new Error(`OIDC discovery failed (${response.status}) for ${url}`)
      }
      const document = (await response.json()) as Partial<DiscoveryDocument>
      if (
        typeof document.issuer !== 'string' ||
        typeof document.authorization_endpoint !== 'string' ||
        typeof document.token_endpoint !== 'string' ||
        typeof document.jwks_uri !== 'string'
      ) {
        throw new Error(`OIDC discovery document from ${url} is incomplete`)
      }
      // Pin the issuer: a discovery document that names a different issuer
      // than configured must never be trusted.
      if (document.issuer.replace(/\/+$/, '') !== this.config.issuer) {
        throw new Error(
          `OIDC issuer mismatch: configured ${this.config.issuer}, discovered ${document.issuer}`,
        )
      }
      this.jwks = createRemoteJWKSet(new URL(document.jwks_uri), {
        timeoutDuration: FETCH_TIMEOUT_MS,
      })
      return document as DiscoveryDocument
    })()
    // A failed discovery must be retryable on the next attempt.
    this.discoveryPromise.catch(() => {
      this.discoveryPromise = null
      this.jwks = null
    })
    return this.discoveryPromise
  }

  private sweepFlows(): void {
    const now = Date.now()
    for (const [state, flow] of this.flows) {
      if (flow.expiresAt <= now) {
        this.flows.delete(state)
      }
    }
  }

  /** Builds the Pocket ID authorization URL and stores the pending login. */
  async beginLogin(returnTo: string): Promise<string> {
    const discovery = await this.discover()
    this.sweepFlows()
    const state = randomId(16)
    const nonce = randomId(16)
    const codeVerifier = randomId(32)
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url')
    this.flows.set(state, {
      nonce,
      codeVerifier,
      returnTo,
      expiresAt: Date.now() + FLOW_TTL_MS,
    })
    const url = new URL(discovery.authorization_endpoint)
    url.searchParams.set('response_type', 'code')
    url.searchParams.set('client_id', this.config.clientId)
    url.searchParams.set('redirect_uri', this.config.redirectUri)
    url.searchParams.set('scope', SCOPES)
    url.searchParams.set('state', state)
    url.searchParams.set('nonce', nonce)
    url.searchParams.set('code_challenge', codeChallenge)
    url.searchParams.set('code_challenge_method', 'S256')
    return url.toString()
  }

  /**
   * Consumes a pending login, exchanges the code and verifies the ID token.
   * Throws on any failure; the caller must not leak the reason to the user.
   */
  async handleCallback(
    code: string,
    state: string,
  ): Promise<{ identity: OidcIdentity; returnTo: string }> {
    const discovery = await this.discover()
    this.sweepFlows()
    const flow = this.flows.get(state)
    // Single-use: a replayed or foreign state is rejected either way.
    this.flows.delete(state)
    if (!flow) {
      throw new Error('Unknown or expired login state')
    }
    const identity = await this.exchangeCode(discovery, code, flow)
    return { identity, returnTo: flow.returnTo }
  }

  private async exchangeCode(
    discovery: DiscoveryDocument,
    code: string,
    flow: FlowState,
  ): Promise<OidcIdentity> {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.config.redirectUri,
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      code_verifier: flow.codeVerifier,
    })
    const response = await fetch(discovery.token_endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: body.toString(),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    })
    if (!response.ok) {
      throw new Error(`OIDC token exchange failed (${response.status})`)
    }
    const tokens = (await response.json()) as { id_token?: unknown }
    if (typeof tokens.id_token !== 'string') {
      throw new Error('OIDC token response contained no id_token')
    }
    if (this.jwks === null) {
      throw new Error('OIDC JWKS is not initialized')
    }
    const { payload } = await jwtVerify(tokens.id_token, this.jwks, {
      issuer: discovery.issuer,
      audience: this.config.clientId,
    })
    if (payload.nonce !== flow.nonce) {
      throw new Error('OIDC nonce mismatch')
    }
    if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
      throw new Error('OIDC id_token contained no sub')
    }
    const email = typeof payload.email === 'string' ? payload.email : ''
    const name =
      typeof payload.name === 'string' && payload.name.length > 0
        ? payload.name
        : typeof payload.preferred_username === 'string' && payload.preferred_username.length > 0
          ? payload.preferred_username
          : email || payload.sub
    const groups = Array.isArray(payload.groups)
      ? payload.groups.filter((group): group is string => typeof group === 'string')
      : []
    return { sub: payload.sub, email, name, groups }
  }
}
