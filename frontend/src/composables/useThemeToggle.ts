import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useTheme } from 'vuetify'

const STORAGE_KEY = 'color-scheme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

type Scheme = 'light' | 'dark'

function readStoredOverride(): Scheme | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === 'light' || stored === 'dark' ? stored : null
  } catch {
    return null
  }
}

function setMeta(override: Scheme | null) {
  document
    .querySelector('meta[name="color-scheme"]')
    ?.setAttribute('content', override ?? 'light dark')
}

/**
 * Two-state toggle: "follow the system" and "opposite of the system".
 * The override is stored literally; toggling back to the system preference
 * removes the stored value so the site follows the OS again.
 */
export function useThemeToggle() {
  const theme = useTheme()
  const isDark = computed(() => theme.current.value.dark)
  const followsSystem = ref(readStoredOverride() === null)

  function apply(target: Scheme, systemPrefersDark: boolean) {
    const matchesSystem = target === (systemPrefersDark ? 'dark' : 'light')
    if (matchesSystem) {
      try {
        localStorage.removeItem(STORAGE_KEY)
      } catch {
        // Persistence is best-effort; the in-memory theme still applies.
      }
      followsSystem.value = true
      setMeta(null)
      void theme.change('system')
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, target)
      } catch {
        // Ignore; the in-memory theme still applies for this session.
      }
      followsSystem.value = false
      setMeta(target)
      void theme.change(target)
    }
  }

  function toggle() {
    const target: Scheme = isDark.value ? 'light' : 'dark'
    apply(target, window.matchMedia(DARK_QUERY).matches)
  }

  function onSystemChange(event: MediaQueryListEvent) {
    // Only follow along when no explicit override is stored.
    if (readStoredOverride() === null) {
      followsSystem.value = true
    }
    setMeta(readStoredOverride())
    void event.matches // evaluated by Vuetify's system theme tracking
  }

  function onStorage() {
    const override = readStoredOverride()
    followsSystem.value = override === null
    setMeta(override)
    void theme.change(override ?? 'system')
  }

  const media = window.matchMedia(DARK_QUERY)

  onMounted(() => {
    media.addEventListener('change', onSystemChange)
    window.addEventListener('storage', onStorage)
  })
  onUnmounted(() => {
    media.removeEventListener('change', onSystemChange)
    window.removeEventListener('storage', onStorage)
  })

  return { isDark, followsSystem, toggle }
}
