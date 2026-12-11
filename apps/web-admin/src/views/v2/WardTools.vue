<template>
  <div class="ward-tools">
    <section v-if="mode === 'budget'" class="tool-sheet">
      <header>
        <div>
          <p>{{ elder.name }} / {{ elder.bed }} 床</p>
          <h2>巡检预算推演</h2>
        </div>
        <label
          >本晚可增派
          <select v-model.number="limit" aria-label="可增派趟数">
            <option v-for="n in [1, 2, 3, 4, 5]" :key="n" :value="n">{{ n }} 趟</option>
          </select></label
        >
      </header>
      <p>每小时评分一次，每个点观察未来 3 小时。队列按当前长者的模拟风险分排序。</p>
      <div class="budget-plot" aria-label="24 小时模拟风险分">
        <button
          v-for="row in windows"
          :key="row.start"
          type="button"
          :class="[
            { 'budget-muted': row.state !== '可比较', 'budget-chosen': ranked.includes(row) },
            row.start === focused?.start ? 'budget-active' : '',
          ]"
          :aria-label="row.label + ' ' + (row.state === '可比较' ? row.score + ' 分' : row.state)"
          :aria-pressed="row.start === focused?.start"
          @click="point = row.start"
        >
          <span :style="{ height: (row.state === '可比较' ? row.score : 18) + '%' }"></span
          ><small v-if="Number(row.label.slice(0, 2)) % 4 === 0">{{ row.label.slice(0, 2) }}</small>
        </button>
      </div>
      <label class="tool-hour"
        >查看时刻
        <select v-model="point" aria-label="查看风险时刻">
          <option value="">请选择</option>
          <option v-for="row in windows" :key="row.start" :value="row.start">{{ row.label }}</option>
        </select></label
      >
      <p v-if="focused" class="tool-line" aria-live="polite">
        {{ dateTime(focused.start) }} 至 {{ dateTime(focused.end) }} · {{ focused.state
        }}<template v-if="focused.state === '可比较'"> · 模拟风险分 {{ focused.score }}</template>
      </p>
      <ul class="tool-rows">
        <li v-for="row in ranked" :key="row.start">
          <div>
            <strong>{{ time(row.start) }} 巡检</strong><small>模拟风险 {{ row.score }} 分</small>
          </div>
          <RouterLink
            v-if="queued(row.start)"
            class="cv-link"
            :to="demoTo('tasks', elder.id, queued(row.start)?.id)"
            >查看已派任务</RouterLink
          >
          <button v-else class="cv-button" type="button" :disabled="!app.canAssign" @click="queue(row.start)">
            安排该时段
          </button>
        </li>
      </ul>
      <p v-if="!ranked.length">当前没有可派发窗口。设备缺测或已有干预的窗口留在时间轴中核对。</p>
      <p v-if="message" role="status">{{ message }}</p>
    </section>

    <section v-else-if="mode === 'memory'" class="tool-sheet">
      <header>
        <div>
          <p>{{ elder.name }} / {{ elder.bed }} 床</p>
          <h2>长期记忆与交接</h2>
        </div>
        <label
          >生成视角
          <select v-model="purpose" aria-label="生成视角">
            <option>当班交接</option>
            <option>床旁巡检</option>
          </select></label
        >
      </header>
      <p>从档案、健康趋势、事件回执和任务中提取护理简报。未处置风险和未完成任务在两种视角中保留。</p>
      <div class="memory-rows">
        <section v-for="layer in memoryLayers" :key="layer.title">
          <h3>{{ layer.title }}</h3>
          <ul class="tool-rows">
            <li v-for="item in layer.items" :key="item.label">
              <div>
                <b>{{ item.label }}</b
                ><small>{{ item.source }}</small>
              </div>
              <RouterLink class="cv-link" :to="item.target">追溯来源</RouterLink>
            </li>
          </ul>
          <p v-if="!layer.items.length">暂无可引用的记录。</p>
        </section>
      </div>
      <div class="tool-actions">
        <button class="cv-button cv-primary" type="button" :disabled="!app.canAssign" @click="snapshot">
          确认并保存交接快照
        </button>
        <RouterLink class="cv-link" :to="demoTo('mobile', undefined, undefined, { tab: 'handover' })"
          >在护理员端查看</RouterLink
        >
      </div>
      <p v-if="message" role="status">{{ message }}</p>
    </section>

    <section v-else class="tool-sheet">
      <header>
        <div>
          <p>证据定位演示</p>
          <h2>照护证据检索</h2>
        </div>
        <label
          >提问角色
          <select v-model="actor" aria-label="提问角色">
            <option>护理员</option>
            <option>长者</option>
          </select></label
        >
      </header>
      <form class="tool-actions" @submit.prevent="search">
        <label class="cv-field"
          ><span>查询演示流程</span
          ><input v-model.trim="keyword" placeholder="如：交接、监测缺口、舌象" required
        /></label>
        <button class="cv-button cv-primary" type="submit">检索证据</button>
      </form>
      <p>
        可试试：<button
          v-for="word in ['交接', '监测缺口', '舌象']"
          :key="word"
          type="button"
          class="cv-link quick-word"
          @click="quick(word)"
        >
          {{ word }}
        </button>
      </p>
      <div v-if="searched" class="evidence-result" aria-live="polite">
        <h3>{{ matched.length ? '找到可核对的演示规程' : '证据不足，转人工核对' }}</h3>
        <p v-if="!matched.length">请补充事项或交由值班人员核对。个体诊疗与用药问题交由专业人员。</p>
        <details v-for="item in matched" :key="item.id">
          <summary>{{ item.title }} · {{ item.id }}</summary>
          <p>{{ item.body }}</p>
          <small>CareLink 演示规程 v1 / {{ item.section }}</small>
        </details>
      </div>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { dateTime, offset, time } from './fixtures';
import { demoTo } from './nav';
import { useV2 } from './service';
import { budgetWindows, useWard } from './ward';
import type { Elder } from './types';

const props = defineProps<{ mode: string; elder: Elder }>();
const app = useV2(),
  ward = useWard();
const limit = ref(3),
  point = ref(''),
  message = ref(''),
  purpose = ref('当班交接');
const windows = computed(() => budgetWindows(props.elder, app.state.clock));
const focused = computed(() => windows.value.find((row) => row.start === point.value));
const ranked = computed(() =>
  windows.value
    .filter((row) => row.state === '可比较' && row.start >= app.state.clock)
    .sort((a, b) => b.score - a.score || a.start.localeCompare(b.start))
    .slice(0, limit.value),
);
const queued = (start: string) =>
  app.tasks(props.elder.id).find((row) => row.kind === '预算巡检' && row.start === start);
function queue(start: string) {
  const result = app.addTask(props.elder.id, '预算巡检', { start, end: offset(start, 20) }, app.caregiver);
  message.value = result.task ? '巡检已进入护理工作台。' : result.error || '暂未添加任务';
}
const health = computed(() => demoTo('health', props.elder.id));
const memoryLayers = computed(() => {
  const { elder } = props;
  const assessment = app.effectiveAssessment(elder.id);
  const event = ward.incidentFor(elder.id);
  const observations = app.observations(elder.id).slice(0, purpose.value === '当班交接' ? 3 : 1);
  return [
    {
      title: '基础档案',
      items: [
        {
          label: elder.name + ' · ' + elder.bed + ' 床 · 护理等级 ' + elder.level,
          source: '长者档案 / 人工登记',
          target: health.value,
        },
      ],
    },
    {
      title: '动态健康',
      items: assessment
        ? [
            {
              label: '已归档舌象观察',
              source: dateTime(assessment.at) + ' / 人工审核',
              target: demoTo('assessment', elder.id, assessment.id),
            },
          ]
        : [],
    },
    {
      title: '工作记忆',
      items: [
        ...(event && event.status !== '已处置'
          ? [
              {
                label: '保留 · ' + event.id + ' ' + event.status,
                source: event.source,
                target: demoTo('ward', elder.id),
              },
            ]
          : []),
        ...(elder.device === '离线'
          ? [{ label: '保留 · 设备失联', source: '模拟心跳 / 监测缺口', target: demoTo('ward', elder.id) }]
          : []),
        ...app
          .openTasks(elder.id)
          .map((task) => ({
            label: '保留 · ' + task.subject + ' · ' + task.status,
            source: '护理工作台 / ' + task.by,
            target: demoTo('tasks', elder.id, task.id),
            taskId: task.id,
          })),
      ],
    },
    {
      title: '情景记录',
      items: observations.map((row) => ({
        label: row.kind + ' · ' + dateTime(row.at),
        source: row.source,
        target: demoTo('health', elder.id),
      })),
    },
  ];
});
function snapshot() {
  if (!app.canAssign) return;
  app.saveWardHandover({
    at: app.state.clock,
    items: memoryLayers.value.flatMap((layer) =>
      layer.items.map((item) => ({
        label: item.label,
        source: item.source,
        elderId: props.elder.id,
        taskId: 'taskId' in item ? String(item.taskId) : undefined,
      })),
    ),
  });
  message.value = '交接快照已保存，可在护理员端核对。';
}

const actor = ref('护理员'),
  keyword = ref(''),
  searched = ref(false),
  submitted = ref('');
const evidence = [
  {
    id: 'DEMO-07',
    title: '未完成事项与交接',
    section: '第 07 节',
    role: '护理员',
    tags: ['交接', '未完成', '风险'],
    body: '交接快照保留未完成任务和未关闭风险。打开对应任务以核对来源、责任人和当前状态。',
  },
  {
    id: 'DEMO-12',
    title: '监测缺口登记',
    section: '第 12 节',
    role: '护理员',
    tags: ['监测', '缺口', '离线', '失联'],
    body: '设备离线时保留最后心跳和缺口。缺口单列，交接时可按床位回查。',
  },
  {
    id: 'DEMO-18',
    title: '舌象影像与历史记录',
    section: '第 18 节',
    role: '长者',
    tags: ['舌象', '问询', '照片'],
    body: '可在体质档案对比历史影像，查看采集时间和审核状态。图像质量无法核对时，联系护理员重新采集。',
  },
];
const matched = computed(() => {
  const query = submitted.value;
  if (!query || /药|处方|诊断|剂量|急救/.test(query)) return [];
  return evidence.filter((row) => row.role === actor.value && row.tags.some((tag) => query.includes(tag)));
});
function search() {
  submitted.value = keyword.value;
  searched.value = true;
}
function quick(word: string) {
  keyword.value = word;
  search();
}
watch(
  () => [props.mode, props.elder.id],
  () => {
    message.value = '';
    point.value = '';
  },
);
</script>
<style scoped>
.tool-sheet {
  background: #fcfcf4;
  border: 1px solid #cedace;
  border-radius: 8px;
  padding: clamp(14px, 2.2vw, 24px);
  display: grid;
  gap: 13px;
}
.tool-sheet > header,
.tool-actions,
.tool-rows li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.tool-sheet > header h2 {
  font-size: clamp(23px, 3vw, 36px);
  letter-spacing: -0.035em;
}
.tool-sheet > header p,
.tool-rows small {
  font-size: 13px;
  color: #536d60;
}
.tool-sheet select {
  border: 1px solid #bdcec0;
  border-radius: 4px;
  background: #fffef5;
  padding: 5px 8px;
  min-height: 39px;
}
.budget-plot {
  display: grid;
  grid-template-columns: repeat(24, minmax(0, 1fr));
  gap: 2px;
  padding: 8px 4px 22px;
  border-bottom: 1px solid #aec2b2;
  background: #edf1e5;
}
.budget-plot button {
  position: relative;
  border: 0;
  border-bottom: 1px solid #9eb3a6;
  border-radius: 0;
  background: transparent;
  height: 86px;
  display: flex;
  align-items: end;
  justify-content: center;
  cursor: pointer;
  padding: 0 1px;
}
.budget-plot span {
  width: 100%;
  background: #a8bcad;
}
.budget-plot .budget-chosen span {
  background: #34735c;
}
.budget-plot .budget-muted span {
  background: #aeb5ad;
}
.budget-plot .budget-active {
  background: #d9e5d8;
}
.budget-plot small {
  position: absolute;
  top: 100%;
  left: 0;
  font-size: 11px;
}
.tool-rows {
  list-style: none;
  padding: 0;
}
.tool-rows li {
  padding: 9px 0;
  border-bottom: 1px solid #d9e2d6;
}
.tool-rows small {
  display: block;
}
.tool-line {
  background: #edf1e6;
  border-left: 3px solid #749d83;
  padding: 7px 10px;
}
.tool-hour {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #436353;
}
.memory-rows {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.memory-rows section {
  border-top: 2px solid #456e59;
  padding-top: 8px;
}
.tool-actions {
  justify-content: flex-start;
}
.tool-actions .cv-field {
  flex: 1;
  min-width: 145px;
}
.tool-actions form {
  align-items: end;
}
.quick-word {
  margin-inline: 6px;
}
.evidence-result {
  padding: 10px;
  background: #edf2e7;
}
.evidence-result details {
  margin-top: 9px;
  border-top: 1px solid #bdcebc;
  padding-top: 7px;
}
@media (max-width: 560px) {
  .memory-rows {
    grid-template-columns: 1fr;
  }
}
</style>
