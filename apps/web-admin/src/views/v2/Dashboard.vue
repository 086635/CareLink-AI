<template>
  <div class="dashboard">
    <header class="dashboard-title">
      <h1>照护总览</h1>
      <p>{{ date }}</p>
    </header>
    <div class="cv-panel cv-metrics">
      <RouterLink :to="demoTo('elders')"
        ><span>在护老人</span
        ><strong
          >{{ app.state.elders.filter((e) => e.status === '在护').length }}<small>位</small></strong
        ></RouterLink
      >
      <RouterLink :to="demoTo('tasks', undefined, undefined, { status: '待处理' })"
        ><span>本班待办</span><strong>{{ open.length }}<small>项</small></strong></RouterLink
      >
      <RouterLink :to="demoTo('elders', undefined, undefined, { filter: '今日评估' })"
        ><span>今日体质评估</span><strong>{{ evaluations }}<small>份</small></strong></RouterLink
      >
    </div>
    <WardBoard :elder="elder" compact />
    <div class="dashboard-lower">
      <section class="dashboard-profile" aria-labelledby="dashboard-profile">
        <div class="dashboard-profile-head">
          <div>
            <h2 id="dashboard-profile">长者资料</h2>
            <p>
              <strong>{{ elder.name }}</strong> · {{ elder.bed.trim() ? elder.bed + ' 床' : '暂无床位' }} ·
              护理 {{ elder.level }} 级
            </p>
          </div>
          <div class="dashboard-profile-actions">
            <label>
              <span class="dashboard-sr">切换长者</span>
              <select v-model="selectedElder">
                <option v-for="e in app.state.elders" :key="e.id" :value="e.id">
                  {{ e.name }} · {{ e.bed.trim() ? e.bed + ' 床' : '暂无床位' }}
                </option>
              </select>
            </label>
            <RouterLink class="cv-button" :to="demoTo('insights', elder.id, undefined, { tab: 'report' })">
              查看健康报告 <ArrowRight class="cv-icon" aria-hidden="true" />
            </RouterLink>
          </div>
        </div>
        <div class="dashboard-tabs" role="tablist" aria-label="长者资料栏目">
          <button
            v-for="(tab, index) in profileTabs"
            :id="'profile-tab-' + tab.key"
            :key="tab.key"
            type="button"
            role="tab"
            :aria-selected="profileTab === tab.key"
            :aria-controls="'profile-panel-' + tab.key"
            :tabindex="profileTab === tab.key ? 0 : -1"
            @click="profileTab = tab.key"
            @keydown="moveTab($event, index)"
          >
            {{ tab.label }}
          </button>
        </div>
        <div
          v-for="tab in profileTabs"
          v-show="tab.key === profileTab"
          :id="'profile-panel-' + tab.key"
          :key="tab.key"
          :aria-labelledby="'profile-tab-' + tab.key"
          role="tabpanel"
          tabindex="0"
        >
          <RiskCard v-if="tab.key === 'risk'" :elder="elder" />
          <section v-else-if="tab.key === 'constitution'" class="dashboard-constitution">
            <div>
              <h3>最近归档评估</h3>
              <strong>{{ tendency }}</strong>
              <dl v-if="assessment?.features.length">
                <div v-for="feature in assessment.features.slice(0, 3)" :key="feature.name">
                  <dt>{{ feature.name }}</dt>
                  <dd>{{ feature.revised || feature.value }}</dd>
                </div>
              </dl>
            </div>
            <RouterLink :to="demoTo('health', elder.id, undefined, { tab: 'constitution' })" class="cv-link">
              舌象档案与问询 →
            </RouterLink>
          </section>
          <section v-else class="dashboard-timeline">
            <div class="cv-between">
              <h3>最近健康记录</h3>
              <RouterLink class="cv-link" :to="demoTo('health', elder.id)">查看完整档案 →</RouterLink>
            </div>
            <TimelineList :items="app.observations(elder.id).slice(0, 3)" compact />
          </section>
        </div>
      </section>
      <section class="dashboard-tasks" aria-labelledby="dashboard-tasks">
        <div class="cv-between">
          <h2 id="dashboard-tasks">本班待办</h2>
          <RouterLink class="cv-link" :to="demoTo('tasks')">进入工作台 →</RouterLink>
        </div>
        <p v-if="!open.length" class="cv-subtitle">本班暂无待办。</p>
        <ul v-else class="cv-list">
          <li v-for="item in open.slice(0, 3)" :key="item.id">
            <div>
              <RouterLink class="dashboard-task-link" :to="demoTo('tasks', item.elderId, item.id)">
                {{ item.subject }}
              </RouterLink>
              <p class="cv-subtitle">
                {{ app.elderById(item.elderId)?.name }} ·
                <time :datetime="item.start">{{ time(item.start) }}</time>
              </p>
            </div>
            <span class="dashboard-task-status">{{ item.status }}</span>
          </li>
        </ul>
      </section>
    </div>
    <section class="cv-panel cv-shortcuts" aria-label="筛选和原有业务">
      <RouterLink class="cv-link" :to="demoTo('predictions', undefined, undefined, { filter: '预测关注' })"
        >预测关注 {{ focusCount }} 位 →</RouterLink
      >
      <RouterLink class="cv-link" :to="demoTo('elders', undefined, undefined, { filter: '待审核' })"
        >待审核 {{ pending }} 份 →</RouterLink
      >
      <RouterLink class="cv-link" :to="demoTo('elders', undefined, undefined, { filter: '待复评' })"
        >待健康复评 →</RouterLink
      >
      <RouterLink class="cv-link" :to="demoTo('devices')">设备异常 →</RouterLink>
      <RouterLink class="cv-link" :to="demoTo('ward', elder.id, undefined, { tab: 'budget' })"
        >巡检预算推演 →</RouterLink
      >
      <RouterLink class="cv-link" :to="demoTo('ward', elder.id, undefined, { tab: 'memory' })"
        >查看交接依据 →</RouterLink
      >
      <RouterLink class="cv-link" to="/workbench">现有业务工作台 ↗</RouterLink>
    </section>
  </div>
</template>
<script setup lang="ts">
import { ArrowRight } from '@element-plus/icons-vue';
import { computed, nextTick, ref } from 'vue';
import { useRouter } from 'vue-router';
import { day, time, ZONE, SCALE } from './fixtures';
import { demoTo } from './nav';
import { useV2 } from './service';
import type { Elder } from './types';
import RiskCard from './RiskCard.vue';
import TimelineList from './TimelineList.vue';
import WardBoard from './WardBoard.vue';
const props = defineProps<{ elder: Elder }>();
const app = useV2();
const router = useRouter();
const selectedElder = computed({
  get: () => props.elder.id,
  set: (id: string) => void router.replace(demoTo('dashboard', id)),
});
const profileTabs = [
  { key: 'risk', label: '失禁风险' },
  { key: 'constitution', label: '舌象与体质' },
  { key: 'timeline', label: '健康时间轴' },
] as const;
const profileTab = ref<(typeof profileTabs)[number]['key']>('risk');

async function moveTab(event: KeyboardEvent, index: number) {
  const count = profileTabs.length;
  const positions: Record<string, number> = {
    ArrowLeft: (index + count - 1) % count,
    ArrowRight: (index + 1) % count,
    Home: 0,
    End: count - 1,
  };
  const next = positions[event.key];
  const tab = profileTabs[next];
  if (!tab) return;
  event.preventDefault();
  profileTab.value = tab.key;
  await nextTick();
  document.getElementById('profile-tab-' + tab.key)?.focus();
}

const assessment = computed(() => app.effectiveAssessment(props.elder.id));
const tendency = computed(() => {
  const scores = assessment.value?.scores;
  return scores?.length ? SCALE[scores.indexOf(Math.max(...scores))].replace(/质$/, '') + '倾向' : '暂无评估';
});
const date = computed(() =>
  new Intl.DateTimeFormat('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'short',
    timeZone: ZONE,
  }).format(new Date(app.state.clock)),
);
const open = computed(() => app.openTasks());
const evaluations = computed(
  () => app.state.assessments.filter((x) => day(x.at) === day(app.state.clock)).length,
);
const pending = computed(
  () => app.state.assessments.filter((x) => x.status === '待审核' || x.status === '需补采').length,
);
const focusCount = computed(
  () =>
    app.state.elders.filter((e) => {
      const p = app.latest(e.id);
      return p?.status === '有效' && p.hours.some((h) => h.probability >= app.threshold);
    }).length,
);
</script>
<style scoped>
.dashboard {
  display: grid;
  gap: var(--cv-space-6);
  min-width: 0;
}
.dashboard-title h1 {
  font-size: var(--cv-font-title);
  line-height: 1.15;
  letter-spacing: -0.035em;
}
.dashboard-title p {
  margin-top: 5px;
  color: var(--cv-muted);
  font-size: var(--cv-font-body);
}
.dashboard .cv-metrics {
  border-radius: var(--cv-radius-surface);
  padding-block: 10px;
}
.dashboard .cv-metrics a {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding-block: 5px;
  color: var(--cv-muted);
}
.dashboard .cv-metrics a:hover {
  background: var(--cv-hover);
  color: #254c3d;
}
.dashboard .cv-metrics strong {
  white-space: nowrap;
  font-size: 28px;
}
.dashboard-lower {
  display: grid;
  grid-template-columns: var(--dashboard-columns);
  align-items: start;
  gap: var(--cv-space-6);
}
.dashboard-profile,
.dashboard-tasks {
  min-width: 0;
  padding-top: 15px;
  border-top: 1px solid var(--cv-line);
}
.dashboard-profile h2,
.dashboard-tasks h2 {
  font-size: var(--cv-font-section);
}
.dashboard-profile-head,
.dashboard-profile-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
}
.dashboard-profile-head p {
  margin-top: 2px;
  color: var(--cv-muted);
  font-size: var(--cv-font-detail);
  font-variant-numeric: tabular-nums;
}
.dashboard-profile-head strong {
  color: var(--cv-ink);
}
.dashboard-profile-actions select,
.dashboard-profile-actions .cv-button {
  min-height: var(--cv-hit);
  border: 1px solid var(--cv-line);
  border-radius: var(--cv-radius-control);
  font-size: var(--cv-font-detail);
}
.dashboard-profile-actions select {
  padding: 4px 10px;
  background: var(--cv-panel);
  color: var(--cv-ink);
}
.dashboard-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.dashboard-tabs {
  display: flex;
  gap: var(--cv-space-4);
  margin: 8px 0 12px;
  border-bottom: 1px solid var(--cv-line);
}
.dashboard-tabs button {
  min-height: var(--cv-hit);
  margin-bottom: -1px;
  padding: 5px 2px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--cv-muted);
  font-size: var(--cv-font-body);
  cursor: pointer;
}
.dashboard-tabs button[aria-selected='true'] {
  color: #254c3d;
  border-bottom-color: var(--cv-focus);
  font-weight: 700;
}
.dashboard-tabs button:hover {
  color: #254c3d;
}
.dashboard-profile :deep(.cv-risk),
.dashboard-constitution,
.dashboard-timeline {
  border: 1px solid var(--cv-line);
  border-radius: var(--cv-radius-surface);
  background: var(--cv-panel);
}
.dashboard-constitution,
.dashboard-timeline {
  padding: 18px;
}
.dashboard-constitution {
  display: grid;
  gap: 14px;
}
.dashboard-constitution h3,
.dashboard-timeline h3 {
  font-size: 15px;
}
.dashboard-constitution strong {
  display: block;
  padding-top: 4px;
  color: #395e4d;
  font-size: clamp(25px, 3vw, 34px);
}
.dashboard-constitution dl {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin: 8px 0 0;
}
.dashboard-constitution dt {
  color: var(--cv-muted);
  font-size: var(--cv-font-caption);
}
.dashboard-constitution dd {
  margin: 0;
}
.dashboard-constitution .cv-link {
  justify-self: start;
}
.dashboard-tasks .cv-list {
  margin-top: 5px;
}
.dashboard-tasks .cv-list > li {
  min-height: 66px;
}
.dashboard-task-link {
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  font-size: var(--cv-font-body);
  font-weight: 700;
}
.dashboard-task-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.dashboard-task-status,
.dashboard-tasks time {
  white-space: nowrap;
  font-size: var(--cv-font-caption);
  color: var(--cv-muted);
  font-variant-numeric: tabular-nums;
}
.dashboard .cv-shortcuts {
  border-radius: var(--cv-radius-surface);
  padding: 12px 16px;
  font-size: var(--cv-font-detail);
}
@media (max-width: 1000px) {
  .dashboard-lower {
    grid-template-columns: minmax(0, 1fr) minmax(208px, 31%);
    gap: var(--cv-space-4);
  }
}
@media (max-width: 760px) {
  .dashboard {
    gap: var(--cv-space-4);
  }
  .dashboard-title h1 {
    font-size: 30px;
  }
  .dashboard .cv-metrics {
    padding-block: 7px;
  }
  .dashboard .cv-metrics a {
    flex-direction: column;
    gap: 2px;
    padding: 1px 8px;
    font-size: var(--cv-font-caption);
  }
  .dashboard-lower {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
