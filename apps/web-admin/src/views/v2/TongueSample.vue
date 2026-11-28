<template>
  <div class="cv-sample">
    <canvas ref="canvas" role="img" :aria-label="'合成舌象示意 ' + (sample + 1) + ' · ' + mode"></canvas
    ><small>内置合成示意图 · {{ mode }}</small>
  </div>
</template>
<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
const props = withDefaults(defineProps<{ sample: number; mode?: string }>(), { mode: '原图' });
const canvas = ref<HTMLCanvasElement>();
function draw() {
  const el = canvas.value,
    c = el?.getContext('2d');
  if (!el || !c) return;
  el.width = 480;
  el.height = 270;
  c.fillStyle = '#eaded4';
  c.fillRect(0, 0, 480, 270);
  const w = [90, 96, 86][props.sample % 3],
    center = 240;
  const mouth = c.createRadialGradient(center, 115, 12, center, 115, 123);
  mouth.addColorStop(0, '#633743');
  mouth.addColorStop(1, '#b78682');
  c.beginPath();
  c.ellipse(center, 111, 126, 54, 0, 0, Math.PI * 2);
  c.fillStyle = mouth;
  c.fill();
  c.beginPath();
  c.moveTo(center - w, 107);
  c.bezierCurveTo(center - w, 55, center + w, 55, center + w, 107);
  c.bezierCurveTo(center + w + 12, 228, center + w * 0.55, 243, center, 247);
  c.bezierCurveTo(center - w * 0.65, 243, center - w - 9, 222, center - w, 107);
  c.closePath();
  const fill = c.createLinearGradient(0, 80, 0, 250);
  fill.addColorStop(0, '#a95762');
  fill.addColorStop(0.4, ['#c98284', '#d49287', '#c16b73'][props.sample % 3]);
  fill.addColorStop(1, '#e7a29d');
  c.fillStyle = fill;
  c.fill();
  if (props.mode === '舌体轮廓') {
    c.fillStyle = '#79d6a16f';
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = '#246b50';
    c.stroke();
  } else {
    c.fillStyle = '#fff1d94a';
    c.beginPath();
    c.ellipse(center, 127, 44, 41, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#ad606a7b';
    c.beginPath();
    c.moveTo(236, 143);
    c.quadraticCurveTo(254, 179, 241, 209);
    c.stroke();
    if (props.mode === '局部检测框') {
      for (const item of [
        { x: 186, y: 91, w: 107, h: 77, t: '舌苔' },
        { x: 214, y: 166, w: 50, h: 68, t: '裂纹' },
      ]) {
        c.strokeStyle = '#e6ffe7';
        c.lineWidth = 2;
        c.strokeRect(item.x, item.y, item.w, item.h);
        c.fillStyle = '#205746';
        c.fillRect(item.x, item.y - 20, 44, 20);
        c.fillStyle = 'white';
        c.font = '13px sans-serif';
        c.fillText(item.t, item.x + 5, item.y - 5);
      }
    }
  }
}
onMounted(draw);
watch(() => [props.sample, props.mode], draw);
</script>
<style scoped>
.cv-sample {
  min-width: 0;
  padding: 7px;
  background: #f7ede5;
  border: 1px solid #eadbd1;
  border-radius: 12px;
}
.cv-sample canvas {
  width: 100%;
  height: auto;
  display: block;
  border-radius: 7px;
}
.cv-sample small {
  display: block;
  margin: 3px 2px;
  color: #746153;
}
</style>
