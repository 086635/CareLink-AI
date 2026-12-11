<template>
  <div class="app-shell">
    <header class="topbar"><MobileBrand /><span class="topbar-mode">护理员手记</span></header>
    <main class="mobile-content"><router-view /></main>
    <van-tabbar v-if="route.name !== 'task-process'" route :fixed="false" safe-area-inset-bottom class="tabbar">
      <van-tabbar-item to="/todo" icon="todo-list-o">待办</van-tabbar-item>
      <van-tabbar-item to="/elders" icon="friends-o">在护老人</van-tabbar-item>
      <van-tabbar-item to="/handover" icon="exchange">交接班</van-tabbar-item>
      <van-tabbar-item to="/profile" icon="user-o">我的</van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import MobileBrand from '@/components/MobileBrand.vue';

const route = useRoute();
</script>

<style scoped>
.app-shell {
  width: min(100%, var(--care-width));
  min-height: 100dvh;
  margin: auto;
  display: flex;
  flex-direction: column;
  background: var(--care-canvas);
  box-shadow: 0 0 40px #274d8014;
}
.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  min-height: 56px;
  padding: calc(10px + env(safe-area-inset-top)) 16px 10px;
  background: var(--care-surface);
  border-bottom: 1px solid var(--care-line);
}
.topbar-mode {
  color: var(--care-muted);
  font-size: 12px;
}
.mobile-content {
  flex: 1;
}
.tabbar {
  position: sticky;
  bottom: 0;
  z-index: 5;
  border-top: 1px solid var(--care-line);
}
.tabbar :deep(.van-tabbar-item--active) {
  font-weight: 750;
}
</style>
