<template>
  <div class="cv-stack">
    <header class="cv-head">
      <div>
        <p>{{ date }}</p>
        <h1>照护总览</h1>
      </div>
      <div class="cv-actions">
        <label class="cv-inline-field"
          >当前长者
          <select v-model="selectedElder" aria-label="当前长者">
            <option v-for="e in app.state.elders" :key="e.id" :value="e.id">
              {{ e.name }} · {{ e.bed }}床
            </option>
          </select></label
        ><RouterLink class="cv-button" :to="demoTo('insights', elder.id, undefined, { tab: 'report' })"
          >查看健康报告 ↗</RouterLink
        >
      </div>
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
    <div class="cv-columns">
      <RiskCard :elder="elder" />
      <section class="cv-panel cv-constitution">
        <h2>◎ 舌象与体质</h2>
        <div>
          <p class="cv-subtitle">{{ elder.name }} · 最近归档评估</p>
          <strong>{{ tendency }}</strong>
          <p v-if="assessment" class="cv-subtitle">
            模拟评分 ·
            {{
              assessment.features
                .slice(0, 3)
                .filter((_, i) => i !== 1)
                .map((f) => f.revised || f.value)
                .join('　')
            }}
          </p>
        </div>
        <RouterLink :to="demoTo('health', elder.id, undefined, { tab: 'constitution' })" class="cv-link"
          >舌象档案与问询 →</RouterLink
        >
      </section>
    </div>
    <div class="cv-columns">
      <section class="cv-panel">
        <div class="cv-between">
          <h2>个人健康时间轴</h2>
          <RouterLink class="cv-link" :to="demoTo('health', elder.id)">查看全部 →</RouterLink>
        </div>
        <TimelineList :items="app.observations(elder.id).slice(0, 3)" compact />
      </section>
      <section class="cv-panel">
        <div class="cv-between">
          <h2>本班待办</h2>
          <RouterLink class="cv-link" :to="demoTo('tasks')">工作台 →</RouterLink>
        </div>
        <p v-if="!open.length" class="cv-subtitle">本班事项已登记。</p>
        <ul class="cv-list">
          <li v-for="item in open.slice(0, 3)" :key="item.id">
            <div>
              <b>{{ item.subject }}</b>
              <p class="cv-subtitle">
                {{ app.elderById(item.elderId)?.name }} · {{ time(item.start) }} · {{ item.status }}
              </p>
            </div>
            <RouterLink class="cv-link" :to="demoTo('tasks', item.elderId, item.id)">查看</RouterLink>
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
      <RouterLink class="cv-link" to="/workbench">现有业务工作台 ↗</RouterLink>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { day, time, ZONE, SCALE } from './fixtures';
import { demoTo } from './nav';
import { useV2 } from './service';
import type { Elder } from './types';
import RiskCard from './RiskCard.vue';
import TimelineList from './TimelineList.vue';
const props = defineProps<{ elder: Elder }>();
const app = useV2();
const router = useRouter();
const selectedElder = computed({
  get: () => props.elder.id,
  set: (id: string) => void router.replace(demoTo('dashboard', id)),
});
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
.cv-head {
  margin-bottom: 2px;
}
.cv-head select {
  padding: 7px;
  border: 1px solid var(--cv-line);
  border-radius: 8px;
  background: #fff;
  color: inherit;
}
.cv-constitution {
  display: grid;
  align-content: space-between;
  gap: 20px;
  min-height: 308px;
  background: #f6eee3;
  border-color: #e7d9cb;
  color: #52473a;
  position: relative;
  isolation: isolate;
  overflow: hidden;
}
.cv-constitution::before {
  content: '';
  position: absolute;
  z-index: -1;
  right: -15%;
  top: 16%;
  width: 73%;
  height: 75%;
  border-radius: 42% 52% 60% 33%;
  transform: rotate(-28deg);
  background: repeating-radial-gradient(ellipse at 65% 50%, #b58a674c 0 1px, transparent 1px 6px);
  mask-image: linear-gradient(160deg, #0000 5%, #000 58%);
}
.cv-constitution strong {
  font-size: clamp(27px, 3.25vw, 45px);
  letter-spacing: -0.044em;
  line-height: 1.3;
}
.cv-constitution .cv-subtitle {
  color: #675a4a;
}
.cv-constitution .cv-link {
  justify-self: start;
  color: #665139;
}
@media (max-width: 760px) {
  .cv-constitution {
    min-height: 187px;
  }
}
</style>
