<template>
  <section class="signal-board" aria-labelledby="signal-title">
    <header class="signal-header">
      <div>
        <h2 id="signal-title">跌倒信号回放</h2>
        <p>{{ elder.bed }} 床 · 合成关键点与雷达轨迹</p>
      </div>
      <label
        >模拟场景
        <select v-model="scene" aria-label="模拟场景">
          <option v-for="item in scenes" :key="item">{{ item }}</option>
        </select></label
      >
    </header>
    <div class="signal-grid">
      <div class="signal-stage">
        <canvas ref="canvas" aria-label="本帧合成姿态与毫米波点迹" role="img"></canvas>
        <div class="signal-keys"><span>● 视觉骨架</span><span>● 雷达点迹</span></div>
      </div>
      <div class="signal-evidence">
        <h3>{{ phase }}</h3>
        <dl>
          <div>
            <dt>视觉高度代理值</dt>
            <dd>{{ pose ? pose + ' / 100' : '缺测' }}</dd>
          </div>
          <div>
            <dt>雷达高度代理值</dt>
            <dd>{{ radar }} / 100</dd>
          </div>
          <div>
            <dt>连续低位帧</dt>
            <dd>{{ lowFrames }} 帧</dd>
          </div>
          <div>
            <dt>证据路径</dt>
            <dd>{{ evidence }}</dd>
          </div>
        </dl>
        <p>{{ interpretation }}</p>
      </div>
    </div>
    <div class="signal-transport">
      <button type="button" class="cv-button" @click="toggle">{{ playing ? '暂停' : '播放' }}</button>
      <label
        ><span>时间轴</span
        ><input type="range" min="0" max="7" :value="frame" @input="seek" aria-label="回放时间轴"
      /></label>
      <output>{{ (frame * 0.4).toFixed(1) }} s</output>
      <button type="button" class="cv-button cv-primary" :disabled="!candidate" @click="send">
        生成模拟告警
      </button>
    </div>
    <p v-if="notice" class="signal-notice" role="status">{{ notice }}</p>
  </section>
</template>
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import type { Elder } from './types';
import { motion, scenes, useWard, type Scene } from './ward';

const props = defineProps<{ elder: Elder }>();
const ward = useWard();
const scene = ref<Scene>(scenes[0]),
  frame = ref(0),
  playing = ref(false),
  notice = ref('');
const canvas = ref<HTMLCanvasElement>();
const pose = computed(() => motion[scene.value].pose[frame.value]);
const radar = computed(() => motion[scene.value].radar[frame.value]);
const lowFrames = computed(() => {
  let count = 0;
  for (let index = frame.value; index >= 0 && motion[scene.value].radar[index] < 30; index--) count++;
  return count;
});
const candidate = computed(() => lowFrames.value >= 3 && (pose.value === 0 || pose.value < 30));
const evidence = computed(() => (pose.value ? '双路可见' : '雷达单路 · 视觉遮挡'));
const phase = computed(() =>
  candidate.value ? '达到模拟告警条件' : lowFrames.value ? '低位持续观察中' : '观察活动变化',
);
const interpretation = computed(() =>
  candidate.value
    ? '连续低位达到规则，生成疑似事件并等待人员确认。'
    : scene.value === '主动卧床'
      ? '此片段下降平缓，座卧高度未跨过演示低位门槛。'
      : '拖动到低位持续阶段，查看信号如何累积。',
);

let timer: number | undefined;
function stop() {
  window.clearInterval(timer);
  playing.value = false;
}
function toggle() {
  if (playing.value) {
    stop();
    return;
  }
  if (frame.value === 7) frame.value = 0;
  playing.value = true;
  timer = window.setInterval(() => {
    frame.value++;
    if (frame.value >= 7) stop();
  }, 420);
}
function seek(event: Event) {
  stop();
  frame.value = Number((event.target as HTMLInputElement).value);
}
function send() {
  if (!candidate.value) return;
  const existing = ward.incidentFor(props.elder.id);
  ward.addIncident(
    props.elder,
    pose.value ? '视觉 + 毫米波' : '毫米波单路',
    pose.value ? '双路时间对齐，持续低位' : '视觉遮挡，按雷达证据待复核',
  );
  notice.value =
    existing && existing.status !== '已处置'
      ? '沿用该床位未关闭的告警，已避免重复派单。'
      : '模拟告警已进入该床位。';
}
function draw() {
  const el = canvas.value,
    c = el?.getContext('2d');
  if (!el || !c) return;
  el.width = 640;
  el.height = 290;
  c.fillStyle = '#1d352e';
  c.fillRect(0, 0, 640, 290);
  c.strokeStyle = '#375549';
  c.lineWidth = 1;
  for (let x = 20; x < 640; x += 24) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, 290);
    c.stroke();
  }
  for (let y = 18; y < 290; y += 24) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(640, y);
    c.stroke();
  }
  c.strokeStyle = '#9cb8a4';
  c.beginPath();
  c.moveTo(42, 237);
  c.lineTo(600, 237);
  c.stroke();
  const centerY = 231 - radar.value * 1.75;
  for (let i = 0; i < 36; i++) {
    const spread = 8 + (i % 6) * 5;
    c.fillStyle = i % 3 ? '#e0af71b0' : '#f5c993';
    c.beginPath();
    c.arc(
      456 + Math.sin(i * 3.1) * spread,
      centerY + Math.cos(i * 1.3) * spread * 0.72,
      i % 3 === 0 ? 3 : 2,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  if (pose.value) {
    const lean = 1 - pose.value / 100,
      hipY = 236 - pose.value * 1.34,
      hipX = 174 + 55 * lean;
    const shoulderY = hipY - 48 * (1 - lean),
      shoulderX = hipX - 84 * lean;
    const headX = shoulderX - 20 * lean,
      headY = shoulderY - 25 * (1 - lean);
    const bones = [
      [headX, headY],
      [shoulderX, shoulderY],
      [hipX, hipY],
      [hipX + 12 + 55 * lean, hipY + 34 * (1 - lean)],
      [hipX + 18 + 77 * lean, 233],
    ];
    c.strokeStyle = '#b9e4bd';
    c.lineWidth = 4;
    c.beginPath();
    bones.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
    c.stroke();
    c.beginPath();
    c.moveTo(shoulderX, shoulderY);
    c.lineTo(shoulderX + 29, shoulderY + 29);
    c.lineTo(shoulderX + 42, shoulderY + 43);
    c.stroke();
    for (const [x, y] of bones) {
      c.fillStyle = '#dcf2d2';
      c.beginPath();
      c.arc(x, y, 5, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    c.fillStyle = '#e0d9be';
    c.font = '20px sans-serif';
    c.fillText('视觉遮挡', 130, 142);
  }
}
watch(scene, () => {
  stop();
  frame.value = 0;
  notice.value = '';
  draw();
});
watch(
  () => props.elder.id,
  () => {
    stop();
    frame.value = 0;
    notice.value = '';
  },
);
watch(frame, draw);
onMounted(draw);
onUnmounted(stop);
</script>
<style scoped>
.signal-board {
  background: #f8f8ef;
  border: 1px solid #cfd8cc;
  border-radius: 8px;
  overflow: hidden;
}
.signal-header,
.signal-transport {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 16px 18px;
}
.signal-header p,
.signal-evidence p {
  color: #4c6b5a;
  font-size: 13px;
}
.signal-header select {
  padding: 6px;
  border: 1px solid #c2d0c3;
  background: #fffdf4;
  border-radius: 4px;
}
.signal-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
}
.signal-stage {
  background: #1d352e;
  padding: 12px;
}
.signal-stage canvas {
  width: 100%;
  display: block;
}
.signal-keys {
  display: flex;
  justify-content: center;
  gap: 20px;
  color: #b9e4bd;
  font-size: 12px;
}
.signal-keys span + span {
  color: #f5c993;
}
.signal-evidence {
  padding: 17px;
  background: #ecf0e6;
}
.signal-evidence dl div {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 0;
  border-bottom: 1px solid #cfdacc;
}
.signal-evidence dd {
  margin: 0;
  font-weight: 700;
}
.signal-transport label {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: 1;
  min-width: 120px;
}
.signal-transport input {
  flex: 1;
  min-width: 55px;
  accent-color: #396d59;
}
.signal-transport output {
  font-variant-numeric: tabular-nums;
}
.signal-notice {
  padding: 0 18px 12px;
  color: #2b684e;
}
@media (max-width: 650px) {
  .signal-grid {
    grid-template-columns: 1fr;
  }
}
</style>
