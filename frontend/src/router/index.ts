import { createRouter, createWebHistory } from 'vue-router'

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
    },
    {
      // Static "polls" segment ranks above the token route below, so
      // /admin/polls/:id never collides with /admin/:pollId/:token.
      path: '/admin/polls/:id',
      name: 'admin-poll-detail',
      component: () => import('../views/AdminPollDetailView.vue'),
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

export default router
