<template>
  <div class="cv-shell" :class="{ 'cv-mobile-shell': mobile }" @keydown.esc="expanded = false">
    <aside v-if="!mobile" class="cv-side" :class="{ 'cv-side-expanded': expanded }">
      <RouterLink class="cv-brand" :to="demoTo()" @click="expanded = false"
        ><span class="cv-logo" aria-hidden="true">♧</span
        ><span><strong>CareLink AI</strong><small>智护无忧</small></span></RouterLink
      >
      <nav aria-label="主要导航">
        <RouterLink
          v-for="item in navigation"
          :key="item.key"
          :to="demoTo(item.key)"
          :aria-current="activeNav === item.key ? 'page' : undefined"
          @click="expanded = false"
          ><span aria-hidden="true">{{ item.icon }}</span
          >{{ item.label }}</RouterLink
        >
      </nav>
      <div class="cv-side-user">
        <i>{{ app.role.slice(0, 1) }}</i>
        <div>
          <b>{{ app.role }}</b><small>演示身份</small>
        </div>
      </div>
    </aside>
    <button
      v-if="expanded && !mobile"
      class="cv-scrim"
      aria-label="关闭导航"
      @click="expanded = false"
    ></button>
    <div class="cv-workspace">
      <header class="cv-top">
        <div class="cv-top-name">
          <button
            v-if="!mobile"
            type="button"
            class="cv-menu cv-button"
            aria-label="展开导航"
            :aria-expanded="expanded"
            @click="expanded = !expanded"
          >
            ☰
          </button>
          <span class="cv-top-dot" aria-hidden="true"></span
          ><span
            >{{ mobile ? '智护无忧 · 护理员 H5' : '颐和照护中心' }}
            <span class="cv-muted">· 演示数据</span></span
          >
        </div>
        <div class="cv-top-actions">
          <label v-if="!mobile" class="cv-switch-role"
            ><span>演示角色</span
            ><select v-model="app.role" aria-label="演示角色">
              <option v-for="role in roles" :key="role">{{ role }}</option>
            </select></label
          >
          <RouterLink class="cv-link" v-if="mobile" :to="demoTo()">PC 总览 ↗</RouterLink
          ><RouterLink v-else class="cv-link" :to="demoTo('mobile')">护理员 H5 ↗</RouterLink>
        </div>
      </header>
      <main :class="{ 'cv-phone-content': mobile }">
        <p v-if="app.storageError" class="cv-alert" role="alert">{{ app.storageError }}</p>
        <section v-if="!elder" class="cv-panel cv-stack">
          <h1>未找到对应长者</h1>
          <RouterLink class="cv-link" :to="demoTo('elders')">返回老人档案 →</RouterLink>
        </section>
        <Dashboard v-else-if="section === 'dashboard'" :elder="elder" />
        <ElderView
          v-else-if="section === 'elders' || section === 'health'"
          :key="section + elder.id"
          :elder="elder"
          :detail="section === 'health'"
        />
        <AssessmentView
          v-else-if="section === 'capture' || section === 'assessment'"
          :key="[section, elder.id, entry, route.query.kind, mobile].join('/')"
          :elder="elder"
          :entry="entry"
        />
        <PredictionView
          v-else-if="section === 'prediction' || section === 'predictions' || section === 'insights'"
          :key="section + elder.id"
          :elder="elder"
          :section="section"
        />
        <TaskView v-else-if="section === 'tasks' || mobile" :mobile="mobile" />
        <OtherViews v-else :section="section" />
      </main>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { demoTo } from './nav';
import { roles, useV2 } from './service';
import Dashboard from './Dashboard.vue';
import ElderView from './ElderView.vue';
import AssessmentView from './AssessmentView.vue';
import PredictionView from './PredictionView.vue';
import TaskView from './TaskView.vue';
import OtherViews from './OtherViews.vue';
import './demo.css';
const app = useV2(),
  route = useRoute(),
  expanded = ref(false);
const section = computed(() => String(route.params.section || 'dashboard'));
const entry = computed(() => String(route.params.entryId || ''));
const elder = computed(() => {
  const key = route.params.elderId;
  return key ? app.elderById(String(key)) : (app.elderById(app.selected) ?? app.state.elders[0]);
});
const mobile = computed(
  () => section.value === 'mobile' || (section.value === 'capture' && route.query.mobile === '1'),
);
const activeNav = computed(() => {
  if (['health', 'capture', 'assessment'].includes(section.value)) return 'elders';
  if (['prediction', 'predictions'].includes(section.value)) return 'insights';
  if (section.value === 'models') return 'settings';
  return section.value;
});
const navigation = [
  { key: 'dashboard', label: '照护总览', icon: '⊞' },
  { key: 'tasks', label: '护理工作台', icon: '☷' },
  { key: 'elders', label: '老人档案', icon: '♙' },
  { key: 'insights', label: '智能照护', icon: '◎' },
  { key: 'devices', label: '设备中心', icon: '◉' },
  { key: 'operation', label: '运营管理', icon: '▥' },
  { key: 'settings', label: '系统设置', icon: '☷' },
];
watch(
  () => route.params.elderId,
  (value) => {
    if (typeof value === 'string' && app.elderById(value)) app.selected = value;
  },
  { immediate: true },
);
</script>
