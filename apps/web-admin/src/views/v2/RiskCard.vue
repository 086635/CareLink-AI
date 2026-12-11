<template>
  <section class="cv-panel cv-risk">
    <div class="cv-between">
      <h2>失禁风险日历</h2>
      <div v-if="prediction?.status === '有效' && slots.length > 1" class="cv-segment">
        <button v-for="(w, i) in slots" :key="w.name" :aria-pressed="pick === i" @click="pick = i">
          {{ w.name }}
        </button>
      </div>
    </div>
    <template v-if="prediction?.status === '有效' && selected">
      <strong class="cv-window">{{ windowLabel(selected.start, selected.end) }}</strong>
      <p class="cv-subtitle">{{ elder.name }} · {{ elder.bed }} 床　关注时段 · 模拟预测</p>
      <TrendChart
        :values="selected.values"
        :labels="selected.labels"
        :point-labels="pointLabels"
        :band="selected.band"
        :max="prediction.shiftWindows ? 90 : 100"
        :inspect="false"
        :levels="!!prediction.shiftWindows"
        :unit="prediction.shiftWindows ? '' : '%'"
      />
      <div class="cv-between cv-risk-foot">
        <RouterLink class="cv-link" :to="demoTo('prediction', elder.id)">查看依据和风险详情 →</RouterLink>
        <RouterLink v-if="active" class="cv-link" :to="demoTo('mobile', elder.id, active.id)">{{
          active.doneAt ? '查看护理结果 ↗' : '查看 H5 待办 ↗'
        }}</RouterLink>
        <button v-else class="cv-button cv-primary" :disabled="!app.canAssign" @click="dialog = true">
          {{ app.dismissed(elder.id, prediction.id, selected) ? '重新复核建议' : '＋ 加入护理待办' }}
        </button>
      </div>
      <p v-if="!active && !app.canAssign" class="cv-subtitle">主管可安排护理待办。</p>
    </template>
    <div v-else class="cv-risk-feedback">
      <strong>{{ prediction?.status === '有效' ? '暂无预测时段' : prediction?.status || '暂无预测' }}</strong>
      <p>{{ predictionNotice }}</p>
      <RouterLink class="cv-link" :to="demoTo('prediction', elder.id)">查看预测详情 →</RouterLink>
    </div>
    <AssignDialog
      v-if="dialog && selected && prediction"
      :elder="elder"
      :window="selected"
      :prediction-id="prediction.id"
      basis="模拟依据包含近期确认尿湿记录、历史时段和长者档案。由护理主管复核后安排巡视。"
      @close="dialog = false"
      @done="dialog = false"
    />
  </section>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { offset, time, windowLabel } from './fixtures';
import { demoTo } from './nav';
import { useV2 } from './service';
import type { Elder } from './types';
import TrendChart from './TrendChart.vue';
import AssignDialog from './AssignDialog.vue';
const props = defineProps<{ elder: Elder }>();
const app = useV2(),
  pick = ref(0),
  dialog = ref(false);
const prediction = computed(() => app.latest(props.elder.id));
const predictionNotice = computed(() => {
  switch (prediction.value?.status) {
    case '数据不足':
      return props.elder.device === '离线' ? '设备失联，缺少有效监测记录。' : '可用监测记录不足。';
    case '已过期':
      return '当前预测已超过有效期，可进入详情刷新。';
    case '生成失败':
      return '本次预测生成失败，可进入详情重试。';
    default:
      return '当前没有可显示的预测时段。';
  }
});
const slots = computed(() => {
  if (prediction.value?.shiftWindows) return prediction.value.shiftWindows;
  const hours = prediction.value?.hours ?? [];
  const last = hours.at(-1);
  if (!last) return [];
  const values = [...hours.map((hour) => hour.probability), last.probability];
  const labels = [...hours.map((hour) => time(hour.start)), time(last.end)];
  return hours.map((h, i) => ({
    ...h,
    name: time(h.start),
    values,
    labels,
    band: [i, i + 1] as [number, number],
  }));
});
const selected = computed(() => slots.value[pick.value]);
const pointLabels = computed(() => {
  const slot = selected.value;
  if (!slot || !prediction.value?.shiftWindows) return slot?.labels;
  return slot.values.map((_, i) => time(offset(slot.start, (i - slot.band[0]) * 60)));
});
const active = computed(() =>
  app
    .tasks(props.elder.id)
    .find(
      (t) => t.kind === '预测性检查' && t.start === selected.value?.start && t.end === selected.value?.end,
    ),
);
watch(
  () => props.elder.id,
  () => {
    pick.value = 0;
    dialog.value = false;
  },
);
</script>
<style scoped>
.cv-risk {
  background: var(--cv-panel);
  border-color: var(--cv-line);
  display: grid;
  gap: 9px;
}
.cv-risk h2 {
  font-size: 17px;
}
.cv-window {
  font-size: clamp(34px, 4.3vw, 61px);
  letter-spacing: -0.055em;
  line-height: 1.14;
  color: #1c4b3d;
}
.cv-risk-foot {
  border-top: 1px solid var(--cv-line);
  padding-top: 13px;
  margin-top: 5px;
}
.cv-segment {
  display: flex;
  gap: 3px;
  flex-wrap: wrap;
  background: var(--cv-paper);
  border: 1px solid var(--cv-line);
  border-radius: var(--cv-radius-surface);
  padding: 3px;
}
.cv-segment button {
  min-height: 36px;
  padding: 3px 10px;
  border: 0;
  border-radius: var(--cv-radius-control);
  background: none;
  color: #3e6355;
  cursor: pointer;
}
.cv-segment button:hover {
  background: var(--cv-hover);
}
.cv-segment [aria-pressed='true'] {
  background: #356754;
  color: white;
}
.cv-risk-feedback {
  display: grid;
  justify-items: start;
  gap: var(--cv-space-2);
  padding-block: var(--cv-space-2);
  color: var(--cv-muted);
}
.cv-risk-feedback strong {
  color: var(--cv-ink);
  font-size: var(--cv-font-section);
}
@media (pointer: coarse) {
  .cv-segment button,
  .cv-risk-foot .cv-button {
    min-height: var(--cv-hit);
  }
}
</style>
