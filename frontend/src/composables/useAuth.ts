import { ref } from 'vue'
import { getAuthState, logout as apiLogout } from '@/api'
import type { AuthState } from '@/api'

// Shared across components: the router guard, the app bar and the admin
// views all read the same cached auth state.
const state = ref<AuthState | null>(null)
let pending: Promise<AuthState> | null = null

export function useAuth() {
  /** Returns the cached state, fetching it from the server on first use. */
  async function ensureLoaded(): Promise<AuthState> {
    if (state.value !== null) {
      return state.value
    }
    pending ??= getAuthState()
      .then((fresh) => {
        state.value = fresh
        return fresh
      })
      .finally(() => {
        pending = null
      })
    return pending
  }

  async function logout(): Promise<void> {
    await apiLogout()
    if (state.value !== null) {
      state.value = { ...state.value, user: null }
    }
  }

  return { state, ensureLoaded, logout }
}
