<template>
  <section class="ward-board" :class="{ 'ward-overview': compact }" aria-labelledby="ward-title">
    <div class="ward-main">
      <aside
        class="ward-inspect"
        :class="{ 'ward-inspect-quiet': compact && !incident && !offline }"
        aria-label="所选床位"
      >
        <div class="ward-bed-title">
          <div>
            <p>{{ bed.area }} · 所选床位</p>
            <h3 ref="inspectorTitle" tabindex="-1" :class="{ 'ward-no-bed': !bedNumber }">
              {{ bedNumber || '暂无床位' }} <small v-if="bedNumber">床</small>
            </h3>
          </div>
          <span v-if="incident || !offline" class="ward-state" :data-status="status">
            <i aria-hidden="true"></i>{{ status }}
          </span>
        </div>
        <p class="ward-name">
          {{ bed.name }} <span>护理 {{ bed.level }} 级</span>
        </p>
        <div class="ward-inspect-main" aria-live="polite">
          <template v-if="incident">
            <strong class="ward-event-title">疑似跌倒</strong>
            <p class="ward-event-id">
              <time :datetime="incident.at">{{ time(incident.at) }}</time> 发生
            </p>
            <p v-if="!compact">{{ incident.id }} · {{ incident.source }} · {{ incident.details }}</p>
          </template>
          <template v-if="offline">
            <strong v-if="!incident" class="ward-event-title">设备失联</strong>
            <p>
              最后心跳 <time :datetime="heartbeatAt">{{ lastHeartbeat }}</time>
            </p>
            <p>监测缺口 {{ lastHeartbeat }} 至今</p>
          </template>
          <p v-else-if="!incident">
            {{ bedNumber ? '设备在线，当前无待确认事件。' : '未绑定床位，仍可查看健康档案。' }}
          </p>
        </div>
        <div class="ward-completion" v-if="incident && !compact">
          <button
            v-if="incident.status === '告警'"
            type="button"
            class="cv-button"
            :disabled="!app.canAssign"
            @click="feedback = ward.confirm(incident)"
          >
            确认并生成核查任务
          </button>
          <template v-else-if="incident.status === '已确认'">
            <RouterLink class="cv-button" :to="demoTo('mobile', bed.id, incident.taskId)"
              >打开护理员核查任务</RouterLink
            >
            <button
              type="button"
              class="cv-button"
              :disabled="!app.canAssign"
              @click="feedback = ward.close(incident)"
            >
              复核并关闭事件
            </button>
          </template>
          <p v-else>处置登记 {{ time(incident.closedAt || incident.at) }}</p>
        </div>
        <details v-if="incident && !compact" class="ward-history">
          <summary>查看事件回执</summary>
          <ol>
            <li>首次判定 {{ time(incident.at) }}</li>
            <li v-if="incident.confirmedAt">护理确认 {{ time(incident.confirmedAt) }}</li>
            <li v-if="incident.closedAt">处置登记 {{ time(incident.closedAt) }}</li>
          </ol>
        </details>
        <p class="ward-feedback" role="status">{{ feedback }}</p>
        <div v-if="compact" class="ward-links">
          <RouterLink v-if="incident" class="ward-primary" :to="demoTo('ward', bed.id)">
            查看事件与回放 <ArrowRight class="cv-icon" aria-hidden="true" />
          </RouterLink>
          <RouterLink
            v-else-if="offline"
            class="ward-primary"
            :to="demoTo('devices', bed.id, undefined, { filter: '离线' })"
          >
            查看床位设备 <ArrowRight class="cv-icon" aria-hidden="true" />
          </RouterLink>
          <RouterLink v-else class="ward-primary" :to="demoTo('health', bed.id)">
            查看健康档案 <ArrowRight class="cv-icon" aria-hidden="true" />
          </RouterLink>
        </div>
        <div v-else class="ward-links">
          <RouterLink :to="demoTo('health', bed.id)">打开健康档案</RouterLink>
        </div>
      </aside>
      <div class="ward-map-block">
        <header class="ward-header">
          <div>
            <h2 id="ward-title">{{ compact ? '病区床位' : '床位数字孪生' }}</h2>
            <p>{{ area }} · {{ beds.length }} 个床位 · 示意布局</p>
          </div>
          <div class="ward-controls">
            <label>
              <span class="ward-sr">区位</span>
              <select v-model="area" @change="changeArea">
                <option>A 区</option>
                <option>B 区</option>
              </select>
            </label>
            <div class="ward-toggle" role="group" aria-label="模型视角">
              <button type="button" :aria-pressed="flat" @click="flat = true">平面</button>
              <button type="button" :aria-pressed="!flat" @click="flat = false">轴测</button>
            </div>
          </div>
        </header>
        <div class="ward-map">
          <WardScene
            :beds="beds"
            :incidents="ward.incidents.value"
            :selected="bed.id"
            :flat="flat"
            :detailed-pins="compact"
            @select="selectBed($event, true)"
          />
          <p v-if="!beds.length" class="ward-map-empty">当前病区暂无已绑定床位。</p>
          <div class="ward-legend" aria-label="床位状态图例">
            <span v-for="state in legendStates" :key="state">
              <i :data-status="state" aria-hidden="true"></i>{{ state }}
            </span>
          </div>
        </div>
      </div>
      <section v-if="compact" class="ward-attention" aria-labelledby="attention-title">
        <h3 id="attention-title">其他需关注</h3>
        <ul v-if="attention.length">
          <li v-for="row in attention" :key="row.elder.id">
            <RouterLink
              :to="demoTo('dashboard', row.elder.id)"
              replace
              @click="selectBed(row.elder.id, true, $event)"
            >
              <b>{{ row.elder.bed ? row.elder.bed + ' 床' : row.elder.name }}</b>
              <span :data-status="row.status">{{ row.label }}</span>
              <time :datetime="row.at">{{ time(row.at) }}</time>
            </RouterLink>
          </li>
        </ul>
        <p v-else>当前没有其他待关注事项。</p>
      </section>
    </div>
  </section>
</template>
<script setup lang="ts">
import { ArrowRight } from '@element-plus/icons-vue';
import { computed, nextTick, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { offset, time } from './fixtures';
import { demoTo } from './nav';
import { useV2 } from './service';
import { useWard, wardStatus } from './ward';
import type { Elder } from './types';
import WardScene from './WardScene.vue';

const legendStates = ['告警', '已确认', '已处置', '设备失联', '在护'];
const props = defineProps<{ elder: Elder; compact?: boolean }>();
const app = useV2(),
  ward = useWard(),
  router = useRouter();
const area = ref(props.elder.area),
  flat = ref(!!props.compact),
  feedback = ref('');
const inspectorTitle = ref<HTMLHeadingElement>();
const beds = computed(() => app.state.elders.filter((row) => row.area === area.value && row.bed.trim()));
const bed = computed(() => props.elder);
const bedNumber = computed(() => bed.value.bed.trim());
const incident = computed(() => ward.incidentFor(bed.value.id));
const offline = computed(() => bed.value.device === '离线');
const status = computed(() =>
  !bedNumber.value && !incident.value && !offline.value
    ? bed.value.status
    : wardStatus(bed.value, incident.value),
);
const heartbeatAt = computed(() => offset(app.state.clock, -45));
const lastHeartbeat = computed(() => time(heartbeatAt.value));
const attention = computed(() =>
  app.state.elders
    .flatMap((elder) => {
      if (elder.id === bed.value.id) return [];
      const event = ward.incidentFor(elder.id);
      if (event && event.status !== '已处置') {
        return [{ elder, status: event.status, label: '疑似跌倒', at: event.at }];
      }
      return elder.device === '离线'
        ? [{ elder, status: '设备失联', label: '设备失联', at: heartbeatAt.value }]
        : [];
    })
    .sort((left, right) => right.at.localeCompare(left.at)),
);

async function selectBed(id: string, reveal = false, event?: MouseEvent) {
  if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
  event?.preventDefault();
  if (id !== bed.value.id) await router.replace(demoTo(props.compact ? 'dashboard' : 'ward', id));
  const narrow = window.matchMedia('(max-width: 760px)').matches;
  if (!props.compact || !reveal || (!narrow && !event)) return;
  await nextTick();
  const heading = inspectorTitle.value;
  heading?.focus({ preventScroll: true });
  if (narrow) heading?.closest('.ward-inspect')?.scrollIntoView({ block: 'nearest' });
}
function changeArea() {
  const first = beds.value[0];
  if (first && props.elder.area !== area.value) void selectBed(first.id);
}
watch([() => props.elder.id, () => props.elder.area], () => {
  area.value = props.elder.area;
  feedback.value = '';
});
</script>
<style scoped>
.ward-board {
  border: 1px solid #cfd8cc;
  border-radius: 8px;
  background: #f8f8ef;
  overflow: hidden;
}
.ward-header {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 16px;
  flex-wrap: wrap;
  padding: 20px 22px;
  border-bottom: 1px solid #dce2d6;
}
.ward-header p,
.ward-bed-title p,
.ward-event-id {
  font-size: 12px;
  color: #526c5e;
}
.ward-header h2 {
  font-size: clamp(24px, 3vw, 38px);
  line-height: 1.15;
  letter-spacing: -0.04em;
  margin-top: 5px;
}
.ward-controls,
.ward-toggle,
.ward-legend,
.ward-links {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ward-controls select,
.ward-toggle button {
  min-height: 39px;
  border-radius: 5px;
  border: 1px solid #d0dbcf;
  background: #fffef6;
  color: #284a3b;
  padding: 5px 10px;
}
.ward-toggle {
  gap: 3px;
}
.ward-toggle button {
  cursor: pointer;
}
.ward-toggle [aria-pressed='true'] {
  border-color: #234b3c;
  background: #244d3f;
  color: #fff;
}
.ward-main {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(235px, 28%);
}
.ward-map-block {
  grid-column: 1;
  grid-row: 1;
}
.ward-inspect {
  grid-column: 2;
  grid-row: 1;
}
.ward-map {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: center;
  padding: 13px 14px;
  background-color: #eef0e6;
  background-image: radial-gradient(#9eaea580 1px, transparent 1px);
  background-size: 16px 16px;
  min-width: 0;
}
.ward-legend {
  padding: 5px 8px;
  font-size: 12px;
  color: #415b4e;
}
.ward-legend span,
.ward-state {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.ward-legend i,
.ward-state i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--cv-state-dot, #7ba38d);
}
.ward-inspect {
  background: #203b33;
  color: #f4f4e9;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}
.ward-bed-title {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
}
.ward-bed-title h3 {
  font-size: clamp(31px, 4vw, 48px);
  line-height: 1.05;
  letter-spacing: -0.05em;
}
.ward-bed-title small {
  font-size: 14px;
  font-weight: 400;
}
.ward-inspect p,
.ward-bed-title p {
  color: #c5d6c6;
}
.ward-state {
  border: 1px solid #607c6b;
  border-radius: 4px;
  padding: 3px 6px;
  font-size: 12px;
}
.ward-name {
  font-size: 17px;
  font-weight: 700;
}
.ward-name span {
  font-size: 12px;
  margin-left: 8px;
  font-weight: 400;
}
.ward-inspect-main {
  border-top: 1px solid #587363;
  padding-top: 10px;
}
.ward-inspect-main p {
  font-size: 13px;
  margin: 4px 0;
}
.ward-links {
  margin-top: auto;
  font-size: 13px;
  gap: 10px 14px;
}
.ward-links a {
  color: #e2eec7;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.ward-completion {
  display: grid;
  gap: 5px;
}
.ward-completion .cv-button {
  font-size: 13px;
}
.ward-history {
  border-top: 1px solid #587363;
  padding-top: 8px;
  font-size: 13px;
  color: #e0e9d8;
}
.ward-history summary {
  cursor: pointer;
}
.ward-history ol {
  padding: 6px 0 0 18px;
}
.ward-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.ward-feedback:empty {
  display: none;
}
@media (max-width: 880px) {
  .ward-main {
    grid-template-columns: 1fr;
  }
  .ward-inspect {
    grid-column: 1;
    grid-row: 2;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: start;
  }
  .ward-inspect-main,
  .ward-completion,
  .ward-history,
  .ward-links,
  .ward-feedback {
    grid-column: 1/-1;
  }
}
@media (max-width: 480px) {
  .ward-header {
    padding: 13px;
  }
  .ward-map {
    padding: 10px 3px;
  }
  .ward-inspect {
    padding: 13px;
  }
}
.ward-map-empty {
  padding: 0 12px 8px;
  color: #566258;
  font-size: 13px;
}
.ward-bed-title .ward-no-bed {
  font-size: 24px;
  letter-spacing: 0;
}
.ward-overview {
  overflow: visible;
  background: transparent;
  border: 0;
}
.ward-overview .ward-main {
  grid-template:
    'map selected' min-content
    'map attention' 1fr / var(--dashboard-columns);
  align-items: start;
  gap: var(--cv-space-4) var(--cv-space-6);
}
.ward-overview .ward-map-block {
  grid-area: map;
  min-width: 0;
}
.ward-overview .ward-header {
  align-items: start;
  padding: 0 0 12px;
  border: 0;
}
.ward-overview .ward-header h2,
.ward-attention h3 {
  margin: 0;
  font-size: var(--cv-font-section);
  letter-spacing: 0;
}
.ward-overview .ward-header p {
  margin-top: 3px;
  color: var(--cv-muted);
}
.ward-overview .ward-controls select,
.ward-overview .ward-toggle button {
  min-height: var(--cv-hit);
  border-radius: var(--cv-radius-control);
  font-size: var(--cv-font-detail);
}
.ward-overview .ward-toggle {
  gap: 0;
}
.ward-overview .ward-toggle button:first-child {
  border-radius: 6px 0 0 6px;
}
.ward-overview .ward-toggle button:last-child {
  margin-left: -1px;
  border-radius: 0 6px 6px 0;
}
.ward-overview .ward-toggle button:hover {
  background: var(--cv-hover);
}
.ward-overview .ward-toggle [aria-pressed='true'] {
  z-index: 1;
  background: var(--cv-selected);
  color: #234b3c;
  font-weight: 700;
}
.ward-overview .ward-map {
  position: relative;
  padding: 0;
  gap: 0;
  border: 1px solid var(--cv-line);
  border-radius: var(--cv-radius-surface);
  background: var(--cv-map-paper);
}
.ward-overview .ward-map > :deep(.ward-scene) {
  max-height: 380px;
}
.ward-overview .ward-legend {
  padding: var(--cv-space-2) 14px;
  border-top: 1px solid var(--cv-line);
  gap: var(--cv-space-1) 14px;
  font-size: var(--cv-font-detail);
  line-height: 1.4;
  color: var(--cv-muted);
  background: #f7f7f0;
  border-radius: 0 0 8px 8px;
}
.ward-overview i[data-status='设备失联'] {
  border: 1px dashed #566258;
  border-radius: 2px;
  background: transparent;
}
.ward-overview .ward-inspect {
  grid-area: selected;
  align-items: stretch;
  gap: 11px;
  border-radius: var(--cv-radius-surface);
  padding: 18px 20px;
  background: var(--cv-current-event);
  color: var(--cv-on-dark);
}
.ward-overview .ward-bed-title h3,
.ward-overview time {
  font-variant-numeric: tabular-nums;
}
.ward-overview .ward-bed-title h3 {
  margin-top: 3px;
  font-size: 42px;
}
.ward-overview .ward-bed-title .ward-no-bed {
  font-size: 26px;
}
.ward-overview .ward-state {
  border-color: var(--cv-state-edge, #859a87);
  background: var(--cv-state-fill, transparent);
  color: var(--cv-state-ink, inherit);
}
.ward-overview .ward-name {
  font-size: 15px;
  color: inherit;
}
.ward-overview .ward-name span {
  color: var(--cv-on-dark-muted);
}
.ward-overview .ward-event-title {
  display: block;
  font-size: 19px;
  line-height: 1.35;
}
.ward-overview .ward-inspect-main > p {
  font-size: var(--cv-font-detail);
}
.ward-overview .ward-inspect-main p:last-child {
  margin-bottom: 0;
}
.ward-overview .ward-primary {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: var(--cv-hit);
  padding: 7px 11px;
  border: 1px solid transparent;
  border-radius: var(--cv-radius-control);
  background: #e8eddf;
  color: #223c32;
  font-weight: 700;
  text-decoration: none;
}
.ward-overview .ward-primary:hover {
  background: #f6f5ed;
}
.ward-overview .ward-primary:focus-visible,
.ward-inspect h3:focus-visible {
  outline: 2px solid #b4cd8c;
  outline-offset: 4px;
}
.ward-overview .ward-inspect-quiet {
  background: var(--cv-panel);
  color: var(--cv-ink);
  border: 1px solid var(--cv-line);
}
.ward-inspect-quiet :is(.ward-name span, .ward-bed-title p, .ward-inspect-main p) {
  color: var(--cv-muted);
}
.ward-inspect-quiet .ward-inspect-main {
  border-top-color: var(--cv-line);
}
.ward-attention {
  grid-area: attention;
  min-width: 0;
  padding: 10px 14px 4px;
  border: 1px solid var(--cv-line);
  border-radius: var(--cv-radius-surface);
  background: var(--cv-panel);
}
.ward-attention h3 {
  padding: 0 0 4px 2px;
  font-size: 15px;
}
.ward-attention ul {
  list-style: none;
  padding: 0;
}
.ward-attention li + li {
  border-top: 1px solid var(--cv-line);
}
.ward-attention a {
  display: grid;
  grid-template-columns: minmax(56px, auto) 1fr auto;
  align-items: center;
  gap: 9px;
  min-height: var(--cv-hit);
  padding-inline: 2px;
  font-size: var(--cv-font-detail);
}
.ward-attention a:hover {
  background: var(--cv-hover);
}
.ward-attention [data-status='告警'] {
  color: var(--cv-status-alarm-text);
}
.ward-attention a time,
.ward-attention p {
  color: var(--cv-muted);
  font-size: var(--cv-font-caption);
}
.ward-attention p {
  padding: 5px 2px 10px;
}
@media (max-width: 1000px) {
  .ward-overview .ward-main {
    grid-template-columns: minmax(0, 1fr) minmax(208px, 31%);
    gap: 14px 16px;
  }
  .ward-overview .ward-inspect {
    display: flex;
  }
}
@media (min-width: 1001px) {
  .ward-overview .ward-map > :deep(.ward-scene) {
    min-height: 330px;
  }
}
@media (max-width: 760px) {
  .ward-overview .ward-main {
    grid-template: 'selected' 'map' 'attention' / minmax(0, 1fr);
  }
  .ward-overview .ward-inspect {
    padding: 14px var(--cv-space-4);
    gap: var(--cv-space-2);
    scroll-margin-block: var(--cv-space-3);
  }
  .ward-overview .ward-bed-title h3 {
    font-size: 36px;
  }
  .ward-overview .ward-inspect-main {
    padding-top: var(--cv-space-2);
  }
  .ward-overview .ward-header {
    align-items: center;
    gap: 8px;
    padding-bottom: 8px;
  }
  .ward-overview .ward-map > :deep(.ward-scene) {
    min-height: 176px;
  }
}
@media (max-width: 390px) {
  .ward-overview .ward-legend {
    gap: 3px 8px;
    padding-inline: 8px;
  }
}
</style>
