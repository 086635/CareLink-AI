<template>
  <div class="cv-stack">
    <header class="cv-head">
      <div>
        <p>颐和照护中心 · 演示数据</p>
        <h1>{{ titles[section] || '页面不存在' }}</h1>
      </div>
      <RouterLink class="cv-button" :to="demoTo()">返回总览</RouterLink>
    </header>
    <section v-if="section === 'devices'" class="cv-panel cv-stack">
      <div class="cv-between">
        <h2>传感器样本与监测状态</h2>
        <RouterLink class="cv-link" to="/device">现有设备中心 ↗</RouterLink>
      </div>
      <label class="cv-inline-field"><input type="checkbox" v-model="onlyOffline" />只看离线</label>
      <ul class="cv-list">
        <li v-for="e in devices" :key="e.id" :class="{ 'cv-device-target': e.id === route.params.elderId }">
          <div>
            <b>传感器 CL-{{ e.id.slice(1) }} · {{ e.name }}</b>
            <p class="cv-subtitle">{{ e.area }} {{ e.bed }} 床 · 采集覆盖 {{ e.coverage }}%</p>
          </div>
          <span class="cv-tag" :class="{ 'cv-tag-warn': e.device === '离线' }">{{
            e.device === '离线' ? '离线 · 监测缺失' : '在线'
          }}</span>
        </li>
      </ul>
    </section>
    <section v-else-if="section === 'operation'" class="cv-panel cv-stack">
      <div class="cv-between">
        <h2>本班护理进度</h2>
        <RouterLink class="cv-link" to="/operation">现有运营管理 ↗</RouterLink>
      </div>
      <div class="cv-data">
        <div>
          <small>待处理</small><strong>{{ app.openTasks().length }}</strong>
        </div>
        <div>
          <small>已完成</small><strong>{{ app.tasks().filter((t) => t.status === '已完成').length }}</strong>
        </div>
        <div>
          <small>记录总量</small><strong>{{ app.state.observations.length }}</strong>
        </div>
      </div>
      <RouterLink class="cv-link" :to="demoTo('tasks')">查看任务与结果 →</RouterLink>
    </section>
    <section v-else-if="section === 'settings'" class="cv-panel cv-stack">
      <h2>演示环境</h2>
      <p>模拟记录、虚构草稿及待办使用当前浏览器的独立数据。测试图和自由文本按会话处理。</p>
      <div class="cv-actions">
        <RouterLink class="cv-button" :to="demoTo('models')">进入模型实验室</RouterLink
        ><RouterLink class="cv-button" to="/system">现有系统设置 ↗</RouterLink
        ><button class="cv-button" @click="reset">重置演示数据</button>
      </div>
      <p v-if="message" role="status">{{ message }}</p>
    </section>
    <template v-else-if="section === 'models'">
      <section class="cv-panel cv-stack">
        <div class="cv-between">
          <h2>模型与版本</h2>
          <label class="cv-inline-field"
            >模拟版本<select v-model="app.version" aria-label="模拟版本">
              <option>模拟 v0.1</option>
              <option>模拟 v0.2</option>
            </select></label
          >
        </div>
        <p class="cv-proof">现阶段展示指标定义和模拟交互。真实验证结果待测。</p>
        <div class="cv-table">
          <table>
            <thead>
              <tr>
                <th>能力</th>
                <th>拟议算法</th>
                <th>输入与输出</th>
                <th>评估指标</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="model in models" :key="model[0]">
                <td v-for="(column, i) in model" :key="i">{{ column }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <details class="cv-disclosure">
          <summary>指标定义</summary>
          <p>
            mAP 汇总检测准确率与召回率，IoU / Dice 衡量区域重叠，Macro-F1 对各类别均等加权。PR-AUC
            汇总精确率和召回率，Brier Score 衡量概率误差。业务复盘查看提前量和无效提醒数。
          </p>
        </details>
      </section>
      <section class="cv-panel cv-stack">
        <h2>消融实验设计</h2>
        <div class="cv-tabs">
          <button
            v-for="(item, i) in experiments"
            :key="i"
            :aria-pressed="experiment === i"
            @click="experiment = i"
          >
            {{ String.fromCharCode(65 + i) }} 组
          </button>
        </div>
        <p>{{ experiments[experiment] }}</p>
        <p>PR-AUC、Brier Score 与提前量 · 待真实数据验证。</p>
      </section>
      <section class="cv-panel cv-stack">
        <div class="cv-between">
          <h2>反馈样本复盘</h2>
          <button class="cv-button" @click="saveJson">导出虚构反馈 JSON</button>
        </div>
        <div class="cv-filters">
          <select v-model="feedback" aria-label="反馈类型">
            <option>全部</option>
            <option>人工修订</option>
            <option>护理反馈</option>
          </select>
        </div>
        <details v-for="row in feedbackRows" :key="row.id" class="cv-disclosure">
          <summary>{{ row.type }} · {{ row.subject }} · {{ dateTime(row.at) }}</summary>
          <p>{{ row.detail }}</p>
        </details>
        <p v-if="!feedbackRows.length" class="cv-subtitle">暂无该类样本。</p>
      </section>
    </template>
    <section v-else class="cv-panel">请从导航选择一个演示栏目。</section>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { dateTime } from './fixtures';
import { demoTo } from './nav';
import { useV2 } from './service';
defineProps<{ section: string }>();
const route = useRoute();
const app = useV2(),
  onlyOffline = ref(route.query.filter === '离线'),
  message = ref(''),
  experiment = ref(0),
  feedback = ref('全部');
const titles: Record<string, string> = {
  devices: '设备中心',
  operation: '运营管理',
  settings: '系统设置',
  models: '模型实验室',
};
const devices = computed(() => app.state.elders.filter((e) => !onlyOffline.value || e.device === '离线'));
watch(
  () => route.query.filter,
  (filter) => {
    onlyOffline.value = filter === '离线';
  },
);
const models = [
  ['舌体检测与分割', 'YOLO（候选）', '合成舌照 → 区域', 'mAP、IoU/Dice', '模拟'],
  ['舌象特征提取', 'CNN / 图像分析（候选）', '舌面 → 色、苔与局部特征', 'Macro-F1', '模拟'],
  [
    '体质辨识与报告',
    '量表与 RAG/LLM（候选）',
    '问询、特征及资料 → 辅助报告',
    '检索 Recall@5、引用审核',
    '拟议',
  ],
  ['失禁时序预测', '历史基线 / LightGBM / TCN', '历史事件与监测 → 时间窗', 'PR-AUC、Brier、提前量', '未验证'],
];
const experiments = [
  '按历史事件和时段建立基线。',
  '加入起居、身体功能与监测覆盖。',
  '再加入已复核的体质量表。',
  '再加入已复核的舌象特征。',
];
const feedbackRows = computed(() =>
  [
    ...app.state.assessments
      .filter((a) => a.features.some((f) => f.revised))
      .map((a) => ({
        id: a.id,
        type: '人工修订',
        subject: a.elderId,
        at: a.at,
        detail: a.features
          .filter((f) => f.revised)
          .map((f) => f.name + ' ' + f.value + ' → ' + f.revised)
          .join('；'),
      })),
    ...app
      .tasks()
      .filter((t) => t.doneAt && t.predictionId)
      .map((t) => ({
        id: t.id,
        type: '护理反馈',
        subject: t.elderId,
        at: t.doneAt!,
        detail: t.result + ' · ' + (t.intervention ? '已干预' : '未记录干预'),
      })),
  ].filter((row) => feedback.value === '全部' || row.type === feedback.value),
);
function reset() {
  if (window.confirm('重置会清除当前演示草稿、任务与反馈。继续？')) {
    app.reset();
    message.value = '演示数据已重置。';
  }
}
function saveJson() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ mode: '模拟', samples: feedbackRows.value }, null, 2)], {
      type: 'application/json',
    }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = 'carelink-demo-feedback.json';
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 3000);
}
</script>
<style scoped>
.cv-device-target {
  background: #edf1e8;
  box-shadow: inset 2px 0 #366151;
  padding-inline: 10px;
}
</style>
