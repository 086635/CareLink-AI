<template>
  <div class="chart-section">
    <h3>尿湿相关事件时段分布</h3>
    <div ref="container" class="chart" role="img" :aria-label="description" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { init, use, type ECharts } from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

use([BarChart, GridComponent, TooltipComponent, CanvasRenderer]);

const props = defineProps<{ points: { slot: string; count: number }[] }>();
const container = ref<HTMLDivElement | null>(null);
const description = computed(() =>
  props.points.length ? props.points.map(({ slot, count }) => `${slot} 时段 ${count} 次`).join('，') : '暂无时段数据',
);
let chart: ECharts | undefined;
let observer: ResizeObserver | undefined;

function render() {
  chart?.setOption({
    color: ['#a23e2a'],
    grid: { top: 36, right: 12, bottom: 36, left: 42 },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: props.points.map(({ slot }) => slot), axisLabel: { color: '#655f53' } },
    yAxis: { type: 'value', name: '已确认次数', minInterval: 1, splitLine: { lineStyle: { color: '#dcd7c8' } } },
    series: [
      {
        type: 'bar',
        data: props.points.map(({ count }) => count),
        barMaxWidth: 40,
        itemStyle: { borderRadius: [5, 5, 0, 0] },
      },
    ],
  });
}

onMounted(() => {
  if (!container.value) return;
  chart = init(container.value);
  observer = new ResizeObserver(() => chart?.resize());
  observer.observe(container.value);
  render();
});
watch(() => props.points, render);
onUnmounted(() => {
  observer?.disconnect();
  chart?.dispose();
});
</script>

<style scoped>
.chart-section {
  margin-top: 20px;
  border: 1px solid var(--cl-line);
  border-radius: 12px;
  padding: 14px;
}
h3 {
  margin: 0;
  font-size: 15px;
}
.chart {
  width: 100%;
  height: 280px;
}
</style>
