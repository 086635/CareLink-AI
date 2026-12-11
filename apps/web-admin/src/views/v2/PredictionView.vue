<template>
  <div class="cv-stack">
    <header class="cv-head">
      <div>
        <p>
          {{ section === 'prediction' ? elder.name + ' · ' + elder.bed + ' 床' : '机构预测与个人照护' }} ·
          演示数据
        </p>
        <h1>
          {{
            section === 'prediction' ? '个人失禁预测' : section === 'predictions' ? 'AI 预测中心' : '智能照护'
          }}
        </h1>
      </div>
      <RouterLink
        class="cv-button"
        :to="
          section === 'prediction'
            ? demoTo('health', elder.id, undefined, { tab: 'incontinence' })
            : demoTo('predictions')
        "
        >{{ section === 'prediction' ? '查看失禁历史 ↗' : '机构预测中心 ↗' }}</RouterLink
      >
    </header>
    <template v-if="section === 'insights'">
      <nav class="cv-tabs" aria-label="智能照护">
        <RouterLink
          v-for="item in insightTabs"
          :key="item.key"
          :to="demoTo('insights', elder.id, undefined, { tab: item.key })"
          :aria-current="tab === item.key ? 'page' : undefined"
          >{{ item.name }}</RouterLink
        >
      </nav>
      <RiskCard v-if="tab === 'risk'" :elder="elder" />
      <section v-else-if="tab === 'tongue'" class="cv-panel cv-stack">
        <h2>舌象与问询</h2>
        <p>{{ elder.name }} · 已有 {{ app.allAssessments(elder.id).length }} 份演示评估</p>
        <div class="cv-actions">
          <RouterLink class="cv-button cv-primary" :to="demoTo('capture', elder.id)">开始采集</RouterLink
          ><RouterLink class="cv-link" :to="demoTo('health', elder.id, undefined, { tab: 'constitution' })"
            >查看历史与对比 →</RouterLink
          >
        </div>
      </section>
      <section v-else-if="tab === 'history'" class="cv-panel cv-stack">
        <h2>个人健康时间轴</h2>
        <TimelineList :items="app.observations(elder.id)" detail />
      </section>
      <section v-else class="cv-panel cv-stack">
        <div class="cv-between">
          <h2>{{ elder.name }}的健康报告</h2>
          <span class="cv-tag">演示小结 · 近 {{ reportingDays }} 天</span>
        </div>
        <div class="cv-filters">
          <label class="cv-inline-field"
            >数据范围
            <select v-model.number="reportingDays">
              <option :value="7">近 7 天</option>
              <option :value="14">近 14 天</option>
              <option :value="30">近 30 天</option>
            </select></label
          >
        </div>
        <p>
          记录内有 {{ app.confirmed(elder.id, reportingDays).length }} 次人工确认尿湿，当前有
          {{ app.openTasks(elder.id).length }} 项照护待办。
        </p>
        <p>
          {{
            app.effectiveAssessment(elder.id) ? '已关联归档舌象评估和演示量表。' : '暂无已归档的体质评估。'
          }}本报告为人工复核的示例摘要。
        </p>
        <details class="cv-disclosure">
          <summary>查看报告依据与数据范围</summary>
          <p>
            {{ day(offset(app.state.clock, -reportingDays * 1440)) }} 至 {{ day(app.state.clock) }} · 机构时区
          </p>
          <RouterLink class="cv-link" :to="demoTo('health', elder.id, undefined, { tab: 'incontinence' })"
            >人工确认记录 ↗</RouterLink
          >　<RouterLink class="cv-link" :to="demoTo('health', elder.id, undefined, { tab: 'constitution' })"
            >体质评估 ↗</RouterLink
          >
          <p>知识库引用位 · 示例来源《国家基本公共卫生服务规范（第三版）》中医药健康管理服务部分。</p>
        </details>
      </section>
    </template>
    <template v-else-if="section === 'predictions'">
      <section class="cv-panel cv-stack">
        <div class="cv-data">
          <div>
            <small>有效预测</small><strong>{{ activeCount }} 位</strong>
          </div>
          <div>
            <small>预测关注</small><strong>{{ concernCount }} 位</strong>
          </div>
          <div>
            <small>已安排预测性检查</small><strong>{{ planned }} 项</strong>
          </div>
          <div>
            <small>数据不足、过期或失败</small><strong>{{ app.state.elders.length - activeCount }} 位</strong>
          </div>
        </div>
        <div class="cv-between">
          <h2>未来 4 小时风险时间轴</h2>
          <label class="cv-inline-field"
            >演示关注阈值
            <input
              aria-label="演示关注阈值"
              type="range"
              min="35"
              max="85"
              step="5"
              v-model.number="app.threshold"
            />
            {{ app.threshold }}%</label
          >
        </div>
        <div class="cv-filters">
          <select v-model="region" aria-label="预测区域">
            <option>全部区域</option>
            <option>A 区</option>
            <option>B 区</option>
          </select>
          <select v-model.number="level" aria-label="预测护理等级">
            <option :value="0">全部等级</option>
            <option v-for="n in 3" :key="n" :value="n">护理 L{{ n }}</option>
          </select>
          <select v-model="statusFilter" aria-label="预测状态">
            <option v-for="s in ['全部状态', '预测关注', '有效', '数据不足', '已过期', '生成失败']" :key="s">
              {{ s }}
            </option>
          </select>
          <select v-model.number="granularity" aria-label="预测时间粒度">
            <option :value="60">1 小时</option>
            <option :value="30">30 分钟</option>
          </select>
          <select v-model="sorting" aria-label="预测排序">
            <option>风险降序</option>
            <option>时间窗排序</option>
            <option>床位排序</option>
          </select>
        </div>
        <p class="cv-subtitle">
          概率为独立分段模拟值，阈值只影响界面关注标记。实际尿湿及设备告警从原有流程查看。
        </p>
        <div class="cv-table">
          <table>
            <thead>
              <tr>
                <th>长者 / 床位</th>
                <th>预测状态</th>
                <th>评估时间 / 有效期</th>
                <th>未来窗口</th>
                <th>任务 / 最新确认</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row.elder.id">
                <td>
                  {{ row.elder.name }}<br /><small>{{ row.elder.area }} {{ row.elder.bed }} 床</small>
                </td>
                <td>
                  <span class="cv-tag" :class="{ 'cv-tag-warn': row.peak >= app.threshold }">{{
                    row.peak >= app.threshold ? '预测关注' : row.prediction?.status
                  }}</span><br /><small>{{ row.elder.device }} · {{ row.elder.coverage }}%</small>
                </td>
                <td v-if="row.prediction">
                  {{ dateTime(row.prediction.at) }}<br /><small
                    >有效至 {{ dateTime(row.prediction.validUntil) }}</small
                  >
                </td>
                <td v-else>暂无</td>
                <td>
                  <div v-if="row.prediction?.status === '有效'" class="cv-mini">
                    <span
                      v-for="w in segment(row.prediction)"
                      :key="w.start"
                      :title="windowLabel(w.start, w.end) + ' · ' + w.probability + '%'"
                      :class="{ 'cv-mini-focus': w.probability >= app.threshold }"
                      >{{ time(w.start) }}<b>{{ w.probability }}%</b></span
                    >
                  </div>
                  <span v-else>无有效窗口</span>
                </td>
                <td>
                  {{ app.openTasks(row.elder.id).filter((t) => t.kind === '预测性检查').length }}
                  项<br /><small>{{ lastEvent(row.elder.id) }}</small>
                </td>
                <td>
                  <RouterLink class="cv-link" :to="demoTo('prediction', row.elder.id)">查看详情 →</RouterLink
                  ><br /><button
                    v-if="row.window && row.peak >= app.threshold"
                    class="cv-link"
                    @click="ask(row.elder, row.prediction!.id, row.window)"
                  >
                    复核建议
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="!rows.length" class="cv-subtitle">没有符合筛选条件的预测。</p>
      </section>
    </template>
    <template v-else>
      <section class="cv-panel cv-stack">
        <div class="cv-between">
          <h2>最新预测</h2>
          <div class="cv-actions">
            <button class="cv-button cv-primary" :aria-busy="running" :disabled="running" @click="refresh(false)">
              {{ running ? '正在模拟生成…' : '刷新模拟预测' }}</button><button
              class="cv-link"
              :disabled="running"
              @click="refresh(true)"
            >
              模拟失败
            </button>
          </div>
        </div>
        <p v-if="latest">
          生成 {{ dateTime(latest.at) }} · 有效至 {{ dateTime(latest.validUntil) }} · {{ latest.version }} ·
          覆盖率 {{ elder.coverage }}% · 最近 {{ lastEvent(elder.id) }}
        </p>
        <p v-if="running || statusMessage" class="cv-proof" role="status">
          {{ running ? '正在生成新的演示快照。' : statusMessage }}
        </p>
        <p v-if="!latest || latest.status !== '有效'" class="cv-alert">
          {{ latest?.status || '暂无预测' }}。{{ failureReason }}
          <RouterLink class="cv-link" :to="demoTo('tasks')">查看照护任务 →</RouterLink>
        </p>
      </section>
      <template v-if="latest?.status === '有效'">
        <div class="cv-columns">
          <section class="cv-panel cv-stack">
            <div class="cv-between">
              <h2>未来 4 小时分段风险</h2>
              <select v-model.number="granularity" aria-label="预测时间粒度">
                <option :value="60">1 小时</option>
                <option :value="30">30 分钟</option>
              </select>
            </div>
            <TrendChart
              :values="segment(latest).map((w) => w.probability)"
              :labels="segment(latest).map((w) => time(w.start))"
              :point-labels="segment(latest).map((w) => windowLabel(w.start, w.end))"
              :max="100"
              unit="%"
            />
            <div class="cv-filters">
              <span
                class="cv-tag"
                v-for="w in segment(latest).filter((w) => w.probability >= app.threshold)"
                :key="w.start"
                >{{ windowLabel(w.start, w.end) }}　预测关注</span
              >
            </div>
          </section>
          <section class="cv-panel cv-stack">
            <h2>未来累计事件概率</h2>
            <p class="cv-subtitle">同一预测时点起至少出现一次新确认事件。</p>
            <div class="cv-data">
              <div v-for="(p, i) in latest.cumulative" :key="i">
                <small>未来 {{ [30, 60, 120][i] }} 分钟</small><strong>{{ p }}%</strong>
              </div>
            </div>
            <p>
              下一关注窗 {{ best(latest) ? windowLabel(best(latest)!.start, best(latest)!.end) : '暂无' }}
            </p>
            <p v-if="latest.count">
              频次估计 · 24 小时 {{ latest.count.nextDay }} 次 · 7 日 {{ latest.count.nextWeek }} 次（模拟）
            </p>
          </section>
        </div>
        <section class="cv-panel cv-stack" v-if="best(latest)">
          <div class="cv-between">
            <h2>护理建议与依据</h2>
            <button class="cv-button cv-primary" @click="ask(elder, latest.id, best(latest)!)">
              复核建议并加入待办
            </button>
          </div>
          <p class="cv-proof">
            近 7 日人工确认尿湿 {{ app.confirmed(elder.id, 7).length }} 条 · 监测覆盖 {{ elder.coverage }}% ·
            {{ app.effectiveAssessment(elder.id) ? '有已归档体质评估' : '缺少有效体质评估' }}。
          </p>
          <details class="cv-disclosure">
            <summary>查看候选特征与缺失项</summary>
            <p>
              近期事件间隔、昼夜规律、饮水与如厕可在时间轴核对。图示分数为模拟贡献，体质量表和舌象分别作为待验证的候选因素。
            </p>
            <RouterLink class="cv-link" :to="demoTo('health', elder.id)">来源记录 →</RouterLink>
          </details>
        </section>
        <section v-if="latest.count" class="cv-panel cv-stack">
          <h2>历史与未来频次</h2>
          <div class="cv-data">
            <div>
              <small>近 24 小时 · 人工确认</small><strong>{{ app.confirmed(elder.id, 1).length }} 次</strong>
            </div>
            <div>
              <small>未来 24 小时 · 模拟</small><strong>{{ latest.count.nextDay }} 次</strong>
            </div>
            <div>
              <small>近 7 日 · 人工确认</small><strong>{{ app.confirmed(elder.id, 7).length }} 次</strong>
            </div>
            <div>
              <small>未来 7 日 · 模拟</small><strong>{{ latest.count.nextWeek }} 次</strong>
            </div>
          </div>
        </section>
      </template>
      <section class="cv-panel cv-stack">
        <h2>历史预测与护理复盘</h2>
        <p class="cv-subtitle">保留各次生成的快照及其关联任务。护理后观察不到事件时，保留干预与监测信息。</p>
        <details
          v-for="p in app.predictions(elder.id)"
          :key="p.id"
          class="cv-disclosure"
          :open="p.id === route.query.snapshot"
        >
          <summary>{{ dateTime(p.at) }} · {{ p.version }} · {{ p.status }}</summary>
          <p v-if="p.hours.length">
            原分段快照 ·
            {{ p.hours.map((w) => windowLabel(w.start, w.end) + ' ' + w.probability + '%').join(' / ') }}
          </p>
          <p v-if="p.shiftWindows?.length">
            班次关注时段 ·
            {{ p.shiftWindows.map((w) => w.name + ' ' + windowLabel(w.start, w.end)).join(' / ') }}
          </p>
          <p v-for="d in (app.state.dismissals ?? []).filter((v) => v.predictionId === p.id)" :key="d.start">
            已复核 · {{ windowLabel(d.start, d.end) }} 暂不安排
          </p>
          <ul class="cv-list">
            <li v-for="t in app.tasks(elder.id).filter((t) => t.predictionId === p.id)" :key="t.id">
              <span>{{ t.result || t.status }} · {{ t.intervention ? '已记录干预' : '待观察' }}</span
              ><RouterLink class="cv-link" :to="demoTo('tasks', elder.id, t.id)">护理结果 →</RouterLink>
            </li>
          </ul>
          <p v-if="!app.tasks(elder.id).some((t) => t.predictionId === p.id)" class="cv-subtitle">
            暂无关联反馈。
          </p>
        </details>
      </section>
    </template>
    <AssignDialog
      v-if="selection"
      :elder="selection.elder"
      :window="selection.window"
      :prediction-id="selection.predictionId"
      basis="演示建议。按预测关注时段安排复核或巡视，实际尿湿事件按现有规则处理。"
      @close="selection = undefined"
      @done="assigned"
    />
  </div>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { dateTime, day, offset, time, windowLabel } from './fixtures';
import { demoTo } from './nav';
import { useV2 } from './service';
import type { Elder, Prediction, RiskWindow } from './types';
import AssignDialog from './AssignDialog.vue';
import RiskCard from './RiskCard.vue';
import TimelineList from './TimelineList.vue';
import TrendChart from './TrendChart.vue';
const props = defineProps<{ elder: Elder; section: string }>();
const app = useV2(),
  route = useRoute();
const insightTabs = [
  { key: 'risk', name: '风险日历' },
  { key: 'tongue', name: '舌象与问询' },
  { key: 'history', name: '健康时间轴' },
  { key: 'report', name: '健康报告' },
];
const tab = computed(() =>
  insightTabs.some((t) => t.key === route.query.tab) ? String(route.query.tab) : 'risk',
);
const latest = computed(() => app.latest(props.elder.id));
const granularity = ref(60),
  region = ref('全部区域'),
  level = ref(0),
  statusFilter = ref('全部状态'),
  sorting = ref('风险降序'),
  reportingDays = ref(7);
watch(
  () => route.query.filter,
  (filter) => {
    statusFilter.value = filter === '预测关注' ? filter : '全部状态';
  },
  { immediate: true },
);
const running = ref(false),
  statusMessage = ref('');
const selection = ref<{ elder: Elder; predictionId: string; window: RiskWindow }>();
const segment = (p: Prediction) => (granularity.value === 30 ? p.halfHours : p.hours);
const best = (p: Prediction) =>
  segment(p).reduce<RiskWindow | undefined>(
    (a, b) => (!a || b.probability > a.probability ? b : a),
    undefined,
  );
const peak = (p?: Prediction) => (p?.status === '有效' ? best(p)?.probability || 0 : 0);
const lastEvent = (key: string) => {
  const e = app.confirmed(key, 30)[0];
  return e ? dateTime(e.at) + ' 确认尿湿' : '无近 30 日确认记录';
};
const activeCount = computed(
  () => app.state.elders.filter((e) => app.latest(e.id)?.status === '有效').length,
);
const concernCount = computed(
  () => app.state.elders.filter((e) => peak(app.latest(e.id)) >= app.threshold).length,
);
const planned = computed(() => app.openTasks().filter((t) => t.kind === '预测性检查').length);
const rows = computed(() =>
  app.state.elders
    .map((elder) => {
      const prediction = app.latest(elder.id);
      return {
        elder,
        prediction,
        peak: peak(prediction),
        window: prediction?.status === '有效' ? best(prediction) : undefined,
      };
    })
    .filter((row) => {
      if (
        (region.value !== '全部区域' && region.value !== row.elder.area) ||
        (level.value && level.value !== row.elder.level)
      )
        return false;
      if (statusFilter.value === '预测关注') return row.peak >= app.threshold;
      return statusFilter.value === '全部状态' || row.prediction?.status === statusFilter.value;
    })
    .sort((a, b) =>
      sorting.value === '床位排序'
        ? a.elder.bed.localeCompare(b.elder.bed)
        : sorting.value === '时间窗排序'
          ? (a.window?.start || '~').localeCompare(b.window?.start || '~')
          : b.peak - a.peak,
    ),
);
const failureReason = computed(() =>
  latest.value?.status === '已过期'
    ? '可刷新以生成新的演示快照。'
    : latest.value?.status === '生成失败'
      ? '请重试生成。'
      : props.elder.device === '离线'
        ? '当前设备离线，监测缺失。'
        : '有效监测样本不足。',
);
async function refresh(fail: boolean) {
  if (running.value) return;
  running.value = true;
  statusMessage.value = '';
  try {
    const result = await app.refreshPrediction(props.elder.id, fail);
    statusMessage.value = result ? '模拟快照已记录。' : '';
  } finally {
    running.value = false;
  }
}
function ask(elder: Elder, predictionId: string, window: RiskWindow) {
  selection.value = { elder, predictionId, window };
}
function assigned() {
  selection.value = undefined;
  statusMessage.value = '已加入护理待办。';
}
</script>
<style scoped>
.cv-mini {
  display: flex;
  gap: 3px;
}
.cv-mini span {
  display: grid;
  min-width: 40px;
  padding: 3px;
  border-radius: 5px;
  background: #edf3e9;
  text-align: center;
  font-size: 11px;
}
.cv-mini .cv-mini-focus {
  background: #d9e9cc;
  color: #224838;
}
.cv-mini b {
  font-size: 12px;
}
</style>
