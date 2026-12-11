<template>
  <main v-if="demoEntry !== 'ready'" class="route-entry" :aria-busy="demoEntry === 'loading'">
    <div>
      <h1>CareLink AI 照护工作区</h1>
      <p v-if="demoEntry === 'loading'" role="status">正在载入照护工作区…</p>
      <template v-else>
        <p role="alert">照护工作区载入失败。</p>
        <button type="button" @click="reload">重新载入</button>
      </template>
    </div>
  </main>
  <router-view v-else />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const demoEntry = ref<'loading' | 'ready' | 'failed'>(
  /^\/demo(?:\/|$)/.test(window.location.pathname) && !router.currentRoute.value.name ? 'loading' : 'ready',
);

if (demoEntry.value === 'loading') {
  void router.isReady().then(
    () => {
      demoEntry.value = 'ready';
    },
    () => {
      demoEntry.value = 'failed';
    },
  );
}

function reload() {
  window.location.reload();
}
</script>

<style src="./carelink-tokens.css"></style>

<style>
html,
body,
#app {
  height: 100%;
  margin: 0;
  padding: 0;
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif;
}
.route-entry {
  display: grid;
  place-items: center;
  min-height: 100dvh;
  padding: var(--cv-space-6);
  box-sizing: border-box;
  background: var(--cv-overview-paper);
  color: var(--cv-overview-ink);
  font: var(--cv-font-body)/1.55 var(--cv-font);
}
.route-entry h1 {
  font-size: 24px;
}
.route-entry p {
  color: var(--cv-overview-muted);
}
.route-entry button {
  min-height: var(--cv-hit);
  padding-inline: var(--cv-space-3);
  border: 1px solid var(--cv-overview-line);
  border-radius: var(--cv-radius-control);
  background: var(--cv-overview-panel);
  color: inherit;
  cursor: pointer;
}
.route-entry button:hover {
  background: var(--cv-hover);
}
.route-entry button:focus-visible {
  outline: 2px solid var(--cv-focus);
  outline-offset: 3px;
}
</style>
