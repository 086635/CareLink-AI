<template>
  <div class="book">
    <header class="masthead">
      <div class="mast-inner">
        <router-link to="/dashboard" aria-label="智护无忧首页"><BrandLockup /></router-link>
        <nav aria-label="主要栏目">
          <router-link
            v-for="item in chapters"
            :key="item.path"
            :to="{
              path: item.path,
              query: item.path !== '/elder' && route.query.elder ? { elder: route.query.elder } : {},
            }"
            :class="{ current: route.path === item.path || route.path.startsWith(item.path + '/') }"
            >{{ item.name }}</router-link
          >
        </nav>
        <el-dropdown trigger="click" @command="openService">
          <button class="services" type="button">
            更多服务 <el-icon><ArrowDown /></el-icon>
          </button>
          <template #dropdown
            ><el-dropdown-menu>
              <el-dropdown-item command="/workbench">护理工作台</el-dropdown-item>
              <el-dropdown-item command="/ai">智能照护报告</el-dropdown-item>
              <el-dropdown-item command="/device">照护设备</el-dropdown-item>
              <el-dropdown-item command="/operation">机构运行</el-dropdown-item>
              <el-dropdown-item v-if="auth.isAdmin" command="/system">机构设置</el-dropdown-item>
              <el-dropdown-item command="/demo">V2 原型演示 ↗</el-dropdown-item>
              <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu></template
          >
        </el-dropdown>
      </div>
    </header>
    <main :class="['workspace', { 'edge-to-edge': route.name === 'dashboard' }]"><router-view /></main>
    <footer>
      <span>智护无忧 · 长者健康手记</span><span>{{ auth.user?.orgName }}</span>
    </footer>
  </div>
</template>
<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { ArrowDown } from '@element-plus/icons-vue';
import BrandLockup from '@/components/BrandLockup.vue';
import { useAuthStore } from '@/stores/auth';
const route = useRoute(),
  router = useRouter(),
  auth = useAuthStore();
const chapters = [
  { path: '/dashboard', name: '今日手记' },
  { path: '/calendar', name: '照护日历' },
  { path: '/constitution', name: '体质手记' },
  { path: '/elder', name: '健康档案' },
];
async function openService(command: string) {
  if (command === 'logout') {
    try {
      await auth.logout();
    } finally {
      await router.push('/login');
    }
  } else await router.push(command);
}
</script>
<style scoped>
.book {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}
.masthead {
  background: var(--cl-surface);
  border-bottom: 1px solid var(--cl-line);
}
.mast-inner,
footer {
  width: min(100%, 1460px);
  margin: auto;
  padding-inline: clamp(20px, 5vw, 76px);
  display: flex;
  align-items: center;
}
.mast-inner {
  min-height: 72px;
  gap: clamp(14px, 3vw, 44px);
}
nav {
  display: flex;
  align-items: center;
  margin-left: auto;
  gap: clamp(15px, 3vw, 44px);
}
nav a,
.services {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  font: inherit;
  white-space: nowrap;
}
nav a.current {
  color: var(--cl-primary);
  font-weight: 700;
}
nav a.current:after {
  content: '';
  position: absolute;
  bottom: 1px;
  width: 18px;
  height: 3px;
  border-radius: 3px;
  background: currentColor;
}
.services {
  gap: 5px;
  cursor: pointer;
  border: 0;
  background: transparent;
  color: var(--cl-muted);
}
.workspace {
  width: min(100%, 1460px);
  padding: 32px clamp(16px, 5vw, 76px) 48px;
  margin: 0 auto;
  flex: 1;
  min-width: 0;
}
.workspace.edge-to-edge {
  padding: 0;
}
footer {
  border-top: 1px solid var(--cl-line);
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: var(--cl-muted);
  padding-block: 17px;
}
@media (max-width: 660px) {
  .mast-inner {
    flex-wrap: wrap;
    gap: 0 12px;
    padding-top: 8px;
  }
  .mast-inner > .el-dropdown {
    margin-left: auto;
  }
  nav {
    order: 3;
    flex: 1 0 100%;
    justify-content: space-between;
    gap: 6px;
  }
  .workspace {
    padding-top: 22px;
  }
}
</style>
