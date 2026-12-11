import { createRouter, createWebHistory } from 'vue-router';
import { UserRole } from '@carelink/shared-types';
import { useAuthStore } from '@/stores/auth';

const routes = [
  { path: '/login', name: 'login', component: () => import('@/views/login/index.vue'), meta: { public: true } },
  {
    path: '/demo/:section?/:elderId?/:entryId?',
    name: 'v2-demo',
    component: () => import('@/views/v2/DemoLayout.vue'),
    meta: { public: true, title: 'CareLink-AI V2 演示' },
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'dashboard', component: () => import('@/views/dashboard/index.vue'), meta: { title: '今日手记' } },
      { path: 'calendar', name: 'calendar', component: () => import('@/views/journal/JournalPage.vue'), meta: { title: '照护日历' } },
      { path: 'constitution', name: 'constitution', component: () => import('@/views/journal/JournalPage.vue'), meta: { title: '体质手记' } },
      { path: 'workbench', name: 'workbench', component: () => import('@/views/workbench/index.vue'), meta: { title: '护理工作台' } },
      { path: 'elder', name: 'elder', component: () => import('@/views/elder/index.vue'), meta: { title: '老人档案' } },
      { path: 'elder/:id', name: 'elder-detail', component: () => import('@/views/elder/detail.vue'), meta: { title: '老人详情' } },
      { path: 'ai', name: 'ai', component: () => import('@/views/ai/index.vue'), meta: { title: '智能照护' } },
      { path: 'device', name: 'device', component: () => import('@/views/device/index.vue'), meta: { title: '设备中心' } },
      { path: 'operation', name: 'operation', component: () => import('@/views/operation/index.vue'), meta: { title: '运营管理' } },
      { path: 'system', name: 'system', component: () => import('@/views/system/index.vue'), meta: { title: '系统设置', roles: [UserRole.ADM] } },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (to.name !== 'v2-demo') return;
    if (savedPosition) return savedPosition;
    if (to.path === from.path && to.query.tab === from.query.tab) return;
    if (
      from.name === 'v2-demo' &&
      (from.params.section || 'dashboard') === 'dashboard' &&
      (to.params.section || 'dashboard') === 'dashboard'
    ) return;
    // Task details manage focus and scroll when the detail panel opens.
    if (to.params.entryId && ['tasks', 'mobile'].includes(String(to.params.section))) return;
    return { top: 0 };
  },
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  if (to.meta.public) {
    return true;
  }
  if (auth.isLoggedIn && !auth.user) {
    try {
      await auth.fetchMe();
    } catch {
      auth.clear();
    }
  }
  if (!auth.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  const roles = to.meta.roles as UserRole[] | undefined;
  if (roles && auth.user && !roles.includes(auth.user.role)) {
    return { name: 'dashboard' };
  }
  return true;
});

export default router;
