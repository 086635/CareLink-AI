<template>
  <div
    class="cv-shell"
    :class="{ 'cv-mobile-shell': mobile, 'cv-dashboard-shell': section === 'dashboard' }"
    @keydown.esc="closeNavigation(true)"
  >
    <aside
      v-if="!mobile"
      id="cv-primary-sidebar"
      ref="sidebar"
      class="cv-side"
      :class="{ 'cv-side-expanded': expanded }"
    >
      <RouterLink class="cv-brand" :to="demoTo()" @click="closeNavigation()"
        ><span class="cv-logo"><FirstAidKit class="cv-icon" aria-hidden="true" /></span
        ><span><strong>CareLink AI</strong><small>智护无忧</small></span></RouterLink
      >
      <nav aria-label="主要导航">
        <RouterLink
          v-for="item in navigation"
          :key="item.key"
          :to="demoTo(item.key)"
          :aria-current="activeNav === item.key ? 'page' : undefined"
          @click="closeNavigation()"
          ><component :is="item.icon" class="cv-icon" aria-hidden="true" />{{ item.label }}</RouterLink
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
      @click="closeNavigation(true)"
    ></button>
    <div class="cv-workspace">
      <header class="cv-top">
        <div class="cv-top-name">
          <button
            v-if="!mobile"
            ref="menuButton"
            type="button"
            class="cv-menu cv-button"
            :aria-label="expanded ? '关闭导航' : '展开导航'"
            aria-controls="cv-primary-sidebar"
            :aria-expanded="expanded"
            @click="toggleNavigation"
          >
            <Expand class="cv-icon" aria-hidden="true" />
          </button>
          <span class="cv-top-dot" aria-hidden="true"></span>
          <span class="cv-top-context">
            {{ mobile ? '智护无忧 · 护理员 H5' : '颐和照护中心' }}
            <span class="cv-top-note cv-muted"><span aria-hidden="true">· </span>演示数据</span>
          </span>
        </div>
        <div class="cv-top-actions">
          <label v-if="!mobile" class="cv-switch-role"
            ><span>演示角色</span
            ><select v-model="app.role" aria-label="演示角色">
              <option v-for="role in roles" :key="role">{{ role }}</option>
            </select></label
          >
          <RouterLink class="cv-link cv-top-entry" v-if="mobile" :to="demoTo()">
            PC 总览 <TopRight class="cv-icon" aria-hidden="true" />
          </RouterLink>
          <RouterLink v-else class="cv-link cv-top-entry" :to="demoTo('mobile')">
            护理员 H5 <TopRight class="cv-icon" aria-hidden="true" />
          </RouterLink>
        </div>
      </header>
      <main :class="{ 'cv-phone-content': mobile }">
        <p v-if="app.storageError" class="cv-alert" role="alert">{{ app.storageError }}</p>
        <section v-if="!elder" class="cv-panel cv-stack">
          <h1>未找到对应长者</h1>
          <RouterLink class="cv-link" :to="demoTo('elders')">返回老人档案 →</RouterLink>
        </section>
        <Dashboard v-else-if="section === 'dashboard'" :elder="elder" />
        <div v-else-if="section === 'ward'" class="cv-stack">
          <header class="cv-head">
            <div>
              <p>颐和照护中心</p>
              <h1>空间监护</h1>
            </div>
            <RouterLink :to="demoTo('dashboard', elder.id)" class="cv-link">返回照护总览</RouterLink>
          </header>
          <nav class="cv-tabs" aria-label="空间监护工作区">
            <RouterLink
              v-for="item in wardTabs"
              :key="item.key"
              :to="demoTo('ward', elder.id, undefined, { tab: item.key })"
              :aria-current="wardTab === item.key ? 'page' : undefined"
              >{{ item.label }}</RouterLink
            >
          </nav>
          <template v-if="wardTab === 'scene'">
            <WardBoard :elder="elder" />
            <SignalReplay :elder="elder" />
          </template>
          <WardTools v-else :elder="elder" :mode="wardTab" />
        </div>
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
import { computed, nextTick, ref, watch } from 'vue';
import {
  Connection,
  DataAnalysis,
  Expand,
  FirstAidKit,
  Grid,
  List,
  Monitor,
  Setting,
  TopRight,
  TrendCharts,
  User,
} from '@element-plus/icons-vue';
import { useRoute } from 'vue-router';
import { demoTo } from './nav';
import { roles, useV2 } from './service';
import Dashboard from './Dashboard.vue';
import ElderView from './ElderView.vue';
import AssessmentView from './AssessmentView.vue';
import PredictionView from './PredictionView.vue';
import TaskView from './TaskView.vue';
import OtherViews from './OtherViews.vue';
import WardBoard from './WardBoard.vue';
import SignalReplay from './SignalReplay.vue';
import WardTools from './WardTools.vue';
import './demo.css';
const app = useV2(),
  route = useRoute(),
  expanded = ref(false);
const menuButton = ref<HTMLButtonElement>();
const sidebar = ref<HTMLElement>();

function closeNavigation(restoreFocus = false) {
  if (!expanded.value) return;
  expanded.value = false;
  if (restoreFocus) menuButton.value?.focus();
}
async function toggleNavigation() {
  if (expanded.value) {
    closeNavigation(true);
    return;
  }
  expanded.value = true;
  await nextTick();
  sidebar.value?.querySelector<HTMLElement>('nav [aria-current="page"]')?.focus();
}

const section = computed(() => String(route.params.section || 'dashboard'));
const wardTabs = [
  { key: 'scene', label: '床位与回放' },
  { key: 'budget', label: '巡检预算' },
  { key: 'memory', label: '记忆与交接' },
  { key: 'evidence', label: '证据检索' },
];
const wardTab = computed(() => wardTabs.find((item) => item.key === route.query.tab)?.key ?? 'scene');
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
  { key: 'dashboard', label: '照护总览', icon: Grid },
  { key: 'ward', label: '空间监护', icon: Monitor },
  { key: 'tasks', label: '护理工作台', icon: List },
  { key: 'elders', label: '老人档案', icon: User },
  { key: 'insights', label: '智能照护', icon: TrendCharts },
  { key: 'devices', label: '设备中心', icon: Connection },
  { key: 'operation', label: '运营管理', icon: DataAnalysis },
  { key: 'settings', label: '系统设置', icon: Setting },
];
watch(
  () => route.params.elderId,
  (value) => {
    if (typeof value === 'string' && app.elderById(value)) app.selected = value;
  },
  { immediate: true },
);
</script>
