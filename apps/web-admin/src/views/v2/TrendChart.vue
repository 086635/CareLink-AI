<template>
  <div class="cv-chart">
    <div class="cv-chart-stage">
      <canvas
        ref="canvas"
        role="img"
        :aria-label="description"
        @pointerdown="pick"
        @pointermove="pick"
        @pointerleave="clearHover"
      />
      <output v-if="point >= 0" class="cv-chart-tip" :style="{ left: tipLeft }"
        >{{ labelAt(point) }} · {{ displayValue(values[point]) }}</output
      >
    </div>
    <div class="cv-chart-axis" aria-hidden="true">
      <span v-for="(item, i) in labels" :key="i">{{ item }}</span>
    </div>
    <label v-if="inspect && values.length > 1" class="cv-inspect"
      ><span>查看节点</span
      ><input
        type="range"
        min="0"
        :max="values.length - 1"
        :value="Math.max(0, point)"
        :aria-valuetext="labelAt(Math.max(0, point)) + ' · ' + displayValue(values[Math.max(0, point)])"
        @input="point = Number(($event.target as HTMLInputElement).value)"
      /><span>{{ point >= 0 ? labelAt(point) + ' · ' + displayValue(values[point]) : '' }}</span></label
    >
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from 'vue';
const props = withDefaults(
  defineProps<{
    values: number[];
    labels: string[];
    pointLabels?: string[];
    band?: [number, number];
    max?: number;
    unit?: string;
    kind?: 'line' | 'bar';
    inspect?: boolean;
    levels?: boolean;
  }>(),
  { unit: '', kind: 'line', inspect: true, levels: false },
);
const canvas = ref<HTMLCanvasElement>(),
  point = ref(-1);
const description = computed(() =>
  props.values.length
    ? '模拟图表，' + props.values.map((x, i) => labelAt(i) + ' ' + displayValue(x)).join('，')
    : '暂无数据',
);
const tipLeft = computed(
  () => Math.min(82, Math.max(10, (point.value / (props.values.length - 1 || 1)) * 100)) + '%',
);
let observer: ResizeObserver | undefined;
function displayValue(value: number) {
  if (!props.levels) return value + props.unit;
  return value > 60 ? '高' : value > 36 ? '中' : '低';
}
function labelAt(index: number) {
  return (
    props.pointLabels?.[index] ||
    props.labels[Math.round((index * (props.labels.length - 1)) / (props.values.length - 1 || 1))] ||
    '节点 ' + (index + 1)
  );
}
function pick(event: PointerEvent) {
  if (!props.inspect || !canvas.value) return;
  const rect = canvas.value.getBoundingClientRect();
  const fraction = (event.clientX - rect.left - 36) / Math.max(1, rect.width - 43);
  const index =
    props.kind === 'bar'
      ? Math.floor(fraction * props.values.length)
      : Math.round(fraction * (props.values.length - 1));
  point.value = Math.max(0, Math.min(props.values.length - 1, index));
}
function clearHover(event: PointerEvent) {
  if (event.pointerType !== 'touch') point.value = -1;
}
function draw() {
  const el = canvas.value,
    ctx = el?.getContext('2d');
  if (!el || !ctx) return;
  const { width, height } = el.getBoundingClientRect();
  if (!width || !height) return;
  const scale = window.devicePixelRatio || 1;
  el.width = width * scale;
  el.height = height * scale;
  ctx.scale(scale, scale);
  const left = 36,
    right = width - 7,
    top = 17,
    bottom = height - 9;
  const max = props.max || Math.max(1, ...props.values) * 1.12;
  const slot = (right - left) / Math.max(1, props.values.length - 1);
  const x = (i: number) => (props.values.length === 1 ? (left + right) / 2 : left + slot * i);
  const y = (n: number) => bottom - ((bottom - top) * n) / max;
  if (props.band) {
    ctx.fillStyle = '#bdd8ae66';
    ctx.fillRect(x(props.band[0]), top, x(props.band[1]) - x(props.band[0]), bottom - top);
  }
  const labels = props.levels
    ? ['低', '中', '高']
    : ['0', String(Math.round(max / 2)), String(Math.round(max))];
  for (let i = 0; i < 3; i++) {
    const yy = props.levels ? y((i + 1) * 24) : y((i * max) / 2);
    ctx.strokeStyle = '#c9dac9';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, yy);
    ctx.lineTo(right, yy);
    ctx.stroke();
    ctx.fillStyle = '#516b5a';
    ctx.font = '12px sans-serif';
    ctx.fillText(labels[i], 4, yy + 4);
  }
  if (!props.values.length) return;
  if (props.kind === 'bar') {
    const cell = (right - left) / props.values.length;
    props.values.forEach((n, i) => {
      ctx.fillStyle = i === point.value ? '#183f34' : '#66977c';
      const w = Math.min(cell * 0.65, 25);
      ctx.fillRect(left + i * cell + (cell - w) / 2, y(n), w, bottom - y(n));
    });
    return;
  }
  const trace = () => {
    props.values.forEach((n, i) => {
      if (!i) {
        ctx.moveTo(x(i), y(n));
        return;
      }
      const mid = (x(i - 1) + x(i)) / 2;
      ctx.bezierCurveTo(mid, y(props.values[i - 1]), mid, y(n), x(i), y(n));
    });
  };
  if (props.values.length > 1) {
    const fill = ctx.createLinearGradient(0, top, 0, bottom);
    fill.addColorStop(0, '#83b79885');
    fill.addColorStop(1, '#e7f2e800');
    ctx.beginPath();
    trace();
    ctx.lineTo(right, bottom);
    ctx.lineTo(left, bottom);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.beginPath();
    trace();
    ctx.strokeStyle = '#39785e';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  const marked = props.values.length === 1 ? [0] : point.value >= 0 ? [point.value] : props.band || [];
  for (const i of marked) {
    if (props.values[i] == null) continue;
    ctx.beginPath();
    ctx.arc(x(i), y(props.values[i]), 4, 0, Math.PI * 2);
    ctx.fillStyle = '#f5faf3';
    ctx.fill();
    ctx.strokeStyle = '#39785e';
    ctx.stroke();
  }
}
watch(
  () => [props.values, props.band, props.max, props.kind],
  () => {
    point.value = -1;
    draw();
  },
);
watch(point, draw);
onMounted(() => {
  if (canvas.value) {
    observer = new ResizeObserver(draw);
    observer.observe(canvas.value);
    draw();
  }
});
onUnmounted(() => observer?.disconnect());
</script>
<style scoped>
.cv-chart {
  min-width: 0;
}
.cv-chart-stage {
  position: relative;
}
.cv-chart canvas {
  width: 100%;
  height: 145px;
  display: block;
  touch-action: pan-y;
}
.cv-chart-axis {
  display: flex;
  justify-content: space-between;
  gap: 5px;
  padding: 3px 7px 0 36px;
  color: #476256;
  font:
    12px ui-monospace,
    monospace;
}
.cv-chart-tip {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  pointer-events: none;
  white-space: nowrap;
  box-shadow: 0 3px 10px #14332916;
  font-size: 12px;
  padding: 3px 7px;
  border: 1px solid #b6caba;
  border-radius: 7px;
  background: #fff;
}
.cv-inspect {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
  margin: 7px 0 0 35px;
  color: #526a5d;
  font-size: 12px;
}
.cv-inspect input {
  width: 100px;
}
@media (max-width: 450px) {
  .cv-chart-axis {
    font-size: 10px;
    padding-left: 28px;
  }
  .cv-chart canvas {
    height: 126px;
  }
}
</style>
