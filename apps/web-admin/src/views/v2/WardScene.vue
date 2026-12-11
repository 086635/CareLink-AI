<template>
  <div class="ward-scene" :class="{ 'ward-scene-detailed': flat || detailedPins }">
    <canvas ref="canvas" aria-hidden="true"></canvas>
    <button
      v-for="anchor in anchors"
      :key="anchor.elder.id"
      type="button"
      class="ward-pin"
      :data-status="anchor.status"
      :style="{ left: anchor.point.x / 8.6 + '%', top: anchor.point.y / 3.7 + '%' }"
      :aria-label="anchor.elder.bed + '床 ' + anchor.elder.name + ' ' + anchor.status"
      :aria-pressed="anchor.elder.id === selected"
      @click="emit('select', anchor.elder.id)"
    >
      <span class="pin-number"><i aria-hidden="true"></i>{{ anchor.elder.bed }}</span>
      <small v-if="(flat || detailedPins) && anchor.status !== '在护'">{{ anchor.status }}</small>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import type { Elder, WardIncident } from './types';
import { wardStatus } from './ward';

const props = defineProps<{
  beds: Elder[];
  incidents: WardIncident[];
  selected: string;
  flat: boolean;
  detailedPins?: boolean;
}>();
const emit = defineEmits<{ select: [id: string] }>();
const canvas = ref<HTMLCanvasElement>();
type Vertex = [number, number, number];
function project(x: number, y: number, z: number) {
  return props.flat
    ? { x: 58 + x * 62, y: 29 + y * 37 }
    : { x: 331 + x * 43 - y * 35, y: 42 + x * 12 + y * 17 - z * 31 };
}
const rooms = computed(() =>
  props.beds.map((elder, index) => {
    const x = (index % 3) * 4;
    const y = index < 3 ? 0 : 5.2;
    const incident = props.incidents.find((item) => item.elderId === elder.id);
    const point = props.flat ? project(x + 2.8, y + 1.54, 0) : project(x + 2.5, y + 2.02, 0.45);
    return { elder, x, y, status: wardStatus(elder, incident), point };
  }),
);
const anchors = rooms;
let observer: ResizeObserver | undefined;

function drawPlan(ctx: CanvasRenderingContext2D, theme: CSSStyleDeclaration) {
  const wall = theme.getPropertyValue('--cv-map-wall').trim();
  const roomFill = theme.getPropertyValue('--cv-map-room').trim();
  const corridorFill = theme.getPropertyValue('--cv-map-corridor').trim();
  const roomHighlight = theme.getPropertyValue('--cv-map-highlight').trim();
  const selectedWall = theme.getPropertyValue('--cv-focus').trim();
  const mapText = theme.getPropertyValue('--cv-muted').trim();

  function rect(x: number, y: number, width: number, height: number, fill: string, border?: string) {
    const a = project(x, y, 0);
    const b = project(x + width, y + height, 0);
    ctx.fillStyle = fill;
    ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
    }
  }
  function line(x: number, y: number, toX: number, toY: number, color: string, width: number) {
    const a = project(x, y, 0);
    const b = project(toX, toY, 0);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  const furniture = '#a4b1a2';
  rect(0, 0, 12, 8.4, roomFill);
  rect(0, 3.2, 12, 2, corridorFill);
  ctx.setLineDash([5, 7]);
  line(0.32, 4.2, 11.68, 4.2, '#a8b6a7', 1);
  ctx.setLineDash([]);
  const corridor = project(5.12, 4.2, 0);
  rect(5.12, 3.89, 1.76, 0.62, corridorFill);
  ctx.fillStyle = mapText;
  ctx.font = '500 15px "Microsoft YaHei", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('公共走廊', corridor.x + 54, corridor.y);

  for (const room of rooms.value) {
    const { x, y, elder, status } = room;
    const selected = elder.id === props.selected;
    const outline = selected ? selectedWall : wall;
    const width = selected ? 3.4 : 2.2;
    const topRow = y === 0;
    const entryY = topRow ? y + 3.2 : y;
    const outsideY = y + (topRow ? 0 : 3.2);
    const doorX = x + 2.52;
    const doorEnd = x + 3.34;
    const doorOpenY = entryY + (topRow ? -0.82 : 0.82);

    rect(x, y, 4, 3.2, selected ? roomHighlight : roomFill);
    line(x, outsideY, x + 4, outsideY, outline, width);
    line(x, y, x, y + 3.2, outline, width);
    line(x + 4, y, x + 4, y + 3.2, outline, width);
    line(x, entryY, doorX, entryY, outline, width);
    line(doorEnd, entryY, x + 4, entryY, outline, width);
    line(doorEnd, entryY, doorEnd, doorOpenY, '#9ba89b', 1.3);
    const hinge = project(doorEnd, entryY, 0);
    const swing = project(doorX, doorOpenY, 0);
    ctx.beginPath();
    ctx.moveTo(swing.x, hinge.y);
    ctx.quadraticCurveTo(swing.x, swing.y, hinge.x, swing.y);
    ctx.strokeStyle = '#aebbb0';
    ctx.lineWidth = 1;
    ctx.stroke();

    rect(x + 0.56, y + 0.44, 1.19, 2.16, '#e1e7db', furniture);
    rect(x + 0.63, y + 0.53, 1.05, 1.97, '#faf9f3', furniture);
    rect(x + 0.72, y + 0.65, 0.87, 0.43, '#eef0e7', '#c3cbc0');
    rect(x + 0.69, y + 1.18, 0.93, 1.25, status === '告警' ? '#e7baaa' : '#c9dbc9', furniture);
    rect(x + 1.84, y + 0.44, 0.48, 0.61, '#e8dfcb', '#b9ac90');
    ctx.setLineDash(status === '设备失联' ? [3, 2] : []);
    rect(x + 3.14, y + (topRow ? 0.39 : 2.48), 0.42, 0.34, '#d9e4d9', '#6e887a');
    ctx.setLineDash([]);
  }

  // Keep the shared partitions visible for the selected room.
  const selected = rooms.value.find((room) => room.elder.id === props.selected);
  if (selected) {
    const { x, y } = selected;
    const entryY = y === 0 ? 3.2 : y;
    const outsideY = y + (y === 0 ? 0 : 3.2);
    for (const boundary of [x, x + 4]) line(boundary, y, boundary, y + 3.2, selectedWall, 3.4);
    line(x, outsideY, x + 4, outsideY, selectedWall, 3.4);
    line(x, entryY, x + 2.52, entryY, selectedWall, 3.4);
    line(x + 3.34, entryY, x + 4, entryY, selectedWall, 3.4);
  }
}

function draw() {
  const el = canvas.value;
  const ctx = el?.getContext('2d');
  if (!el || !ctx) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  el.width = 860 * ratio;
  el.height = 370 * ratio;
  ctx.scale(ratio, ratio);
  if (props.flat) {
    drawPlan(ctx, window.getComputedStyle(el));
    return;
  }
  function poly(vertices: Vertex[], face: string, line = '#a6b4ab') {
    ctx!.beginPath();
    vertices.forEach(([x, y, z], i) => {
      const p = project(x, y, z);
      if (i === 0) ctx!.moveTo(p.x, p.y);
      else ctx!.lineTo(p.x, p.y);
    });
    ctx!.closePath();
    ctx!.fillStyle = face;
    ctx!.fill();
    ctx!.strokeStyle = line;
    ctx!.lineWidth = 0.75;
    ctx!.stroke();
  }
  function box(x: number, y: number, z: number, w: number, d: number, h: number, top: string, side: string) {
    poly(
      [
        [x, y + d, z],
        [x + w, y + d, z],
        [x + w, y + d, z + h],
        [x, y + d, z + h],
      ],
      side,
    );
    poly(
      [
        [x + w, y, z],
        [x + w, y + d, z],
        [x + w, y + d, z + h],
        [x + w, y, z + h],
      ],
      side,
    );
    poly(
      [
        [x, y, z + h],
        [x + w, y, z + h],
        [x + w, y + d, z + h],
        [x, y + d, z + h],
      ],
      top,
    );
  }
  box(-0.17, -0.17, -0.18, 12.34, 8.65, 0.18, '#e9eae1', '#c5cdc2');
  poly(
    [
      [0, 3.05, 0],
      [12, 3.05, 0],
      [12, 5.12, 0],
      [0, 5.12, 0],
    ],
    '#dce4da',
  );
  const path = project(0.3, 4.08, 0.02),
    end = project(11.7, 4.08, 0.02);
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = '#718b7d';
  ctx.beginPath();
  ctx.moveTo(path.x, path.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const room of rooms.value) {
    const { x, y, elder } = room;
    const selected = elder.id === props.selected;
    box(x + 0.12, y + 0.12, 0.01, 3.76, 2.85, 0.035, selected ? '#e0eadf' : '#f3f1e6', '#d5ddd2');
    box(x + 0.12, y + 0.13, 0.045, 3.76, 0.11, 0.6, '#f4f7ef', '#bacbbd');
    box(x + 0.12, y + 0.2, 0.045, 0.11, 2.78, 0.34, '#f4f7ef', '#aebfb2');
    // Bed frame, mattress, sheet and pillow are drawn as separate spatial objects.
    box(x + 0.62, y + 0.4, 0.06, 1.44, 2.1, 0.32, '#d5ded0', '#95ad9e');
    box(x + 0.65, y + 0.43, 0.39, 1.38, 2.02, 0.14, '#fafaf5', '#d3dfd4');
    box(x + 0.7, y + 1.18, 0.54, 1.27, 1.2, 0.06, room.status === '告警' ? '#d79779' : '#87ae9b', '#628e78');
    box(x + 0.88, y + 0.52, 0.53, 0.88, 0.49, 0.11, '#fbfaf1', '#cfd6c9');
    box(x + 2.22, y + 0.42, 0.05, 0.55, 0.64, 0.47, '#e0cdb0', '#bea57f');
    box(x + 2.78, y + 1.92, 0.05, 0.59, 0.65, 0.34, '#d0dfd4', '#93afa0');
  }
}
watch([rooms, () => props.selected, () => props.flat], draw, { flush: 'post' });
onMounted(() => {
  draw();
  if (canvas.value) {
    observer = new ResizeObserver(draw);
    observer.observe(canvas.value);
  }
});
onUnmounted(() => observer?.disconnect());
</script>

<style scoped>
.ward-scene {
  position: relative;
  width: 100%;
  aspect-ratio: 86/37;
}
.ward-scene canvas {
  width: 100%;
  height: 100%;
  display: block;
}
.ward-pin {
  position: absolute;
  transform: translate(-50%, -50%);
  padding: 5px 8px;
  min-height: 33px;
  border-radius: 4px;
  border: 1px solid #c4d1c5;
  background: #fbfcf6;
  color: #224c3d;
  display: flex;
  align-items: center;
  gap: 5px;
  font-weight: 700;
  font-size: var(--cv-font-caption) !important;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  box-shadow: 0 3px 8px #29493619;
  white-space: nowrap;
}
.pin-number {
  display: flex;
  align-items: center;
  gap: 5px;
}
.ward-scene-detailed .ward-pin {
  min-width: var(--cv-hit);
  min-height: var(--cv-hit);
  padding: 3px 6px;
  flex-direction: column;
  justify-content: center;
  gap: 1px;
  border-radius: 5px;
  box-shadow: none;
  line-height: 1;
}
.ward-scene-detailed .ward-pin small {
  font: 650 11px/1.2 var(--cv-font);
}
.ward-scene-detailed .ward-pin[aria-pressed='true'] {
  outline: 2px solid var(--cv-focus);
  outline-offset: 2px;
}
.ward-scene-detailed
  .ward-pin:is(
    [data-status='告警'],
    [data-status='已确认'],
    [data-status='已处置'],
    [data-status='设备失联']
  ) {
  border-color: var(--cv-state-edge);
  background: var(--cv-state-fill);
  color: var(--cv-state-ink);
}
.ward-scene-detailed .ward-pin[data-status='设备失联'] {
  border-style: dashed;
}
.ward-scene-detailed .ward-pin:hover:not([aria-pressed='true'], :focus-visible) {
  outline: 1px solid var(--cv-focus);
  outline-offset: 1px;
}
.ward-scene-detailed .ward-pin:focus-visible {
  outline: 2px solid var(--cv-focus);
  outline-offset: 5px;
  z-index: 3;
}
.ward-pin i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--cv-state-dot, #568a72);
}
.ward-pin[aria-pressed='true'] {
  border-color: var(--cv-focus);
  background: #21463a;
  color: white;
  z-index: 2;
}
@media (max-width: 540px) {
  .ward-pin {
    padding: 3px 4px;
    min-height: 29px;
    font-size: 10px !important;
  }
  .ward-scene-detailed .ward-pin {
    font-size: 11px !important;
  }
  .ward-pin i {
    width: 4px;
    height: 4px;
  }
  .ward-pin {
    min-height: var(--cv-hit);
    min-width: var(--cv-hit);
    justify-content: center;
  }
}
</style>
