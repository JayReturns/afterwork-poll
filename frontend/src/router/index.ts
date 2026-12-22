import { createRouter, createWebHistory } from 'vue-router'
import { redirectToLogin } from '@/api'
import { useAuth } from '@/composables/useAuth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
    },
    {
      path: '/poll/:id',
      name: 'poll',
      component: () => import('../views/PollView.vue'),
    },
    {
      path: '/admin',
      name: 'admin-polls',
      component: () => import('../views/AdminPollsView.vue'),
      meta: { requiresAdmin: true },
    },
    {
      // Static "polls" segment ranks above the token route below, so
      // /admin/polls/:id never collides with /admin/:pollId/:token.
      path: '/admin/polls/:id',
      name: 'admin-poll-detail',
      component: () => import('../views/AdminPollDetailView.vue'),
      meta: { requiresAdmin: true },
    },
    {
      path: '/admin/:pollId/:token',
      name: 'admin',
      component: () => import('../views/AdminView.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      redirect: () => '/',
    },
  ],
})

// The admin overview requires an OIDC session. Unsigned visitors are sent
// through the backend login route (full-page redirect to Pocket ID); when
// SSO is not configured the views show a hint instead (the APIs fail closed).
router.beforeEach(async (to) => {
  if (to.meta.requiresAdmin !== true) {
    return true
  }
  const { state, ensureLoaded } = useAuth()
  let auth = state.value
  if (auth === null) {
    try {
      auth = await ensureLoaded()
    } catch {
      // The auth endpoint is unreachable; let the view surface the API error.
      return true
    }
  }
  if (!auth.configured || auth.user !== null) {
    return true
  }
  redirectToLogin(to.fullPath)
  return false
})

export default router
