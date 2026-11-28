<template>
  <div v-if="scores.length" class="cv-score">
    <div
      ref="chartRoot"
      class="cv-radar"
      role="img"
      :aria-label="SCALE.map((name, i) => name + ' ' + scores[i]).join('，')"
    ></div>
    <ul class="cv-list">
      <li v-for="(n, i) in SCALE" :key="n">
        <span>{{ n }}</span
        ><b>{{ scores[i] }} 分</b>
      </li>
    </ul>
  </div>
  <p v-else class="cv-subtitle">本次仅记录舌象。</p>
</template>
<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue';
import { init, use, type ECharts } from 'echarts/core';
import { RadarChart } from 'echarts/charts';
import { RadarComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { SCALE } from './fixtures';
use([RadarChart, RadarComponent, TooltipComponent, CanvasRenderer]);
const props = defineProps<{ scores: number[] }>();
const chartRoot = ref<HTMLElement>();
let chart: ECharts | undefined, resize: ResizeObserver | undefined;
function render() {
  if (!chart && chartRoot.value) {
    chart = init(chartRoot.value);
    resize = new ResizeObserver(() => chart?.resize());
    resize.observe(chartRoot.value);
  }
  chart?.setOption({
    tooltip: {},
    color: ['#438367'],
    radar: {
      radius: '63%',
      indicator: SCALE.map((name) => ({ name, max: 100 })),
      axisName: { color: '#47665a', fontSize: 10 },
    },
    series: [
      { type: 'radar', areaStyle: { opacity: 0.2 }, data: [{ value: props.scores, name: '模拟评分' }] },
    ],
  });
}
onMounted(render);
watch(() => props.scores, render, { flush: 'post' });
onUnmounted(() => {
  resize?.disconnect();
  chart?.dispose();
});
</script>
<style scoped>
.cv-score {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(88px, 0.62fr);
  align-items: center;
  gap: 10px;
}
.cv-radar {
  height: 235px;
  min-width: 0;
}
.cv-list li {
  padding: 3px 0;
  font-size: 13px;
}
@media (max-width: 520px) {
  .cv-score {
    grid-template-columns: 1fr;
  }
  .cv-radar {
    height: 217px;
  }
}
</style>
