<template>
  <div class="cv-stack">
    <header class="cv-head">
      <div>
        <p>{{ mobile ? '晚班 · 护理员 ' + nurse : '机构护理 · 演示数据' }}</p>
        <h1>{{ mobile ? tabs.find((t) => t.key === tab)?.label : '护理工作台' }}</h1>
      </div>
      <RouterLink v-if="!mobile" class="cv-button" :to="demoTo('mobile')">打开护理员 H5 ↗</RouterLink>
    </header>
    <template v-if="!mobile || tab === 'todo'">
      <div v-if="!mobile" class="cv-tabs" aria-label="护理工作台">
        <button
          v-for="tabOption in pcTabs"
          :key="tabOption"
          :aria-pressed="panel === tabOption"
          @click="panel = tabOption"
        >
          {{ tabOption }}</button><RouterLink class="cv-link" to="/workbench">现有护理工作台 ↗</RouterLink>
      </div>
      <section v-if="panel === '事件中心' && !mobile" class="cv-panel cv-stack">
        <h2>近期设备与尿湿事件 · 演示</h2>
        <ul class="cv-list">
          <li v-for="e in recent" :key="e.id">
            <div>
              <b>{{ e.kind }}</b>
              <p class="cv-subtitle">{{ app.elderById(e.elderId)?.name }} · {{ e.source }}</p>
            </div>
            <time>{{ dateTime(e.at) }}</time>
          </li>
        </ul>
      </section>
      <section v-else-if="panel === '交接班' && !mobile" class="cv-panel cv-stack">
        <h2>交接班</h2>
        <p>待跟进 {{ app.openTasks().length }} 项。</p>
        <ul class="cv-list">
          <li v-for="entry in app.state.handovers" :key="entry.at">
            {{ dateTime(entry.at) }} · {{ entry.text || '已保存结构化演示交接记录' }}
          </li>
        </ul>
        <RouterLink class="cv-link" :to="demoTo('mobile', undefined, undefined, { tab: 'handover' })"
          >到 H5 记录交接 →</RouterLink
        >
      </section>
      <div v-else class="cv-columns" :class="{ 'cv-task-single': mobile }">
        <section class="cv-panel cv-stack">
          <div class="cv-between">
            <h2>{{ mobile ? '我的护理任务' : '护理任务' }}</h2>
            <span class="cv-tag">{{ pending }} 项待处理</span>
          </div>
          <div class="cv-filters">
            <select v-model="source" aria-label="任务类型">
              <option>全部类型</option>
              <option v-for="key in taskKinds" :key="key">{{ key }}</option></select
            ><select v-model="status" aria-label="任务状态">
              <option>全部状态</option>
              <option>待处理</option>
              <option>待认领</option>
              <option>处理中</option>
              <option>已完成</option>
              <option>未执行</option>
            </select>
          </div>
          <ul class="cv-list">
            <li v-for="item in visibleTasks" :key="item.id">
              <div>
                <b>{{ item.subject }}</b>
                <p class="cv-subtitle">
                  {{ app.elderById(item.elderId)?.name }} · {{ app.elderById(item.elderId)?.bed }} 床 ·
                  {{ dateTime(item.start) }} · {{ item.by }}
                </p>
                <span class="cv-tag" :class="{ 'cv-tag-warn': overdue(item) }">{{
                  overdue(item) ? item.status + ' · 超时' : item.status
                }}</span>
              </div>
              <RouterLink class="cv-link" :to="demoTo(mobile ? 'mobile' : 'tasks', item.elderId, item.id)"
                >查看任务 →</RouterLink
              >
            </li>
          </ul>
          <p v-if="!visibleTasks.length" class="cv-subtitle">暂无符合条件的任务。</p>
        </section>
        <section v-if="active" class="cv-panel cv-stack" tabindex="-1" ref="taskPanel">
          <div class="cv-between">
            <h2>{{ active.subject }}</h2>
            <span class="cv-tag">{{ active.status }}</span>
          </div>
          <p>{{ app.elderById(active.elderId)?.name }} · {{ active.by }} · 关联类型 {{ active.kind }}</p>
          <p class="cv-proof">
            时间窗 {{ dateTime(active.start) }} 至 {{ dateTime(active.end) }}<br />创建
            {{ dateTime(active.madeAt) }}
            <template v-if="active.doneAt"> · 登记 {{ dateTime(active.doneAt) }}</template>
          </p>
          <p v-if="active.predictionId">
            <RouterLink
              class="cv-link"
              :to="demoTo('prediction', active.elderId, undefined, { snapshot: active.predictionId })"
              >查看对应预测快照 ↗</RouterLink
            >
            <span class="cv-subtitle">{{
              app.predictions(active.elderId).find((p) => p.id === active?.predictionId)?.version
            }}</span>
          </p>
          <button
            v-if="active.status === '待认领' && canWork(active)"
            class="cv-button cv-primary"
            @click="claim"
          >
            认领护理任务
          </button>
          <form
            v-else-if="active.status === '处理中' && canWork(active)"
            class="cv-form"
            @submit.prevent="finish"
          >
            <label class="cv-field"
              ><span>护理结果</span
              ><select v-model="result" required>
                <option value="">请选择结果</option>
                <option v-for="x in active.kind === '跌倒核查' ? fallResults : results" :key="x">
                  {{ x }}
                </option>
              </select></label
            >
            <label class="cv-field"
              ><span>{{ result === '未执行' ? '未执行原因（必填）' : '本次观察（选填）' }}</span
              ><textarea
                v-model.trim="note"
                :required="result === '未执行'"
                maxlength="240"
                rows="2"
              ></textarea>
            </label>
            <label v-if="result !== '未执行'" class="cv-inline-field"
              ><input type="checkbox" v-model="intervention" />已执行护理干预</label
            ><button class="cv-button cv-primary" type="submit">登记护理结果</button>
          </form>
          <p v-if="active.result" class="cv-proof">
            {{ active.result }} · {{ active.intervention ? '已记录干预' : '未记录干预' }}<br />{{
              active.note
            }}
          </p>
          <p v-else-if="!canWork(active)" class="cv-subtitle">
            当前演示角色可查看。该任务由负责人或护理主管处理。
          </p>
          <p v-if="notice" role="status">{{ notice }}</p>
          <RouterLink class="cv-link" :to="demoTo('health', active.elderId, undefined, { tab: 'care' })"
            >查看长者照护记录 →</RouterLink
          >
        </section>
        <section v-else-if="taskId" ref="taskPanel" tabindex="-1" class="cv-panel cv-stack">
          <h2>{{ otherAssignee ? '该任务由其他护理员负责' : '未找到对应任务' }}</h2>
          <template v-if="otherAssignee">
            <p>任务负责人为 {{ otherAssignee }}，当前值班身份为 {{ nurse }}。</p>
            <button type="button" class="cv-button cv-primary" @click="switchAssignee">
              切换为 {{ otherAssignee }}（演示）
            </button>
          </template>
          <RouterLink class="cv-link" :to="demoTo(mobile ? 'mobile' : 'tasks')">返回任务列表 →</RouterLink>
        </section>
        <section v-else-if="!mobile" class="cv-panel">
          <h2>任务详情</h2>
          <p class="cv-subtitle">选择一项任务查看时间窗、来源与处理结果。</p>
        </section>
      </div>
    </template>
    <section v-else-if="tab === 'elders'" class="cv-panel cv-stack">
      <h2>在护名单</h2>
      <ul class="cv-list">
        <li v-for="elder in assignedPeople" :key="elder.id">
          <div>
            {{ elder.name }} · {{ elder.bed }} 床 <small>{{ elder.device }}</small>
          </div>
          <RouterLink
            class="cv-link"
            :to="demoTo('capture', elder.id, undefined, { kind: '日常记录', mobile: '1' })"
            >快捷采集 →</RouterLink
          >
        </li>
      </ul>
    </section>
    <section v-else-if="tab === 'handover'" class="cv-panel cv-stack">
      <h2>本班交接</h2>
      <p>我的待跟进任务 {{ pending }} 项。</p>
      <section v-if="app.state.wardHandover" class="cv-proof">
        <h3>已确认交接快照</h3>
        <p>{{ dateTime(app.state.wardHandover.at) }}</p>
        <ul class="cv-list">
          <li v-for="(item, i) in app.state.wardHandover.items" :key="i">
            <div>
              {{ item.label }}
              <p class="cv-subtitle">{{ item.source }}</p>
            </div>
            <RouterLink v-if="item.taskId" class="cv-link" :to="demoTo('mobile', item.elderId, item.taskId)"
              >查看任务</RouterLink
            >
          </li>
        </ul>
      </section>
      <form class="cv-form" @submit.prevent="saveHandover">
        <label class="cv-field"
          ><span>写给接班护理员（演示）</span
          ><textarea
            v-model.trim="handover"
            placeholder="请使用虚构内容"
            required
            rows="3"
            maxlength="240"
          ></textarea></label
        ><button type="submit" class="cv-button cv-primary">保存交接记录</button>
      </form>
      <ul class="cv-list">
        <li v-for="entry in app.state.handovers" :key="entry.at">
          {{ dateTime(entry.at) }} · {{ entry.text || '交接记录已写入演示历史' }}
        </li>
      </ul>
    </section>
    <section v-else class="cv-panel cv-stack">
      <h2>我的 · 演示角色</h2>
      <label class="cv-field"
        ><span>切换值班护理员</span
        ><select v-model="nurse">
          <option v-for="name in caregivers" :key="name">{{ name }}</option>
        </select></label
      >
      <p>晚班 · {{ pending }} 项待处理</p>
      <RouterLink class="cv-link" to="/login">现有机构登录 ↗</RouterLink>
    </section>
    <nav v-if="mobile" class="cv-bottom-tabs" aria-label="护理员导航">
      <RouterLink
        v-for="t in tabs"
        :key="t.key"
        :to="demoTo('mobile', undefined, undefined, { tab: t.key })"
        :aria-current="tab === t.key ? 'page' : undefined"
        ><component :is="t.icon" class="cv-icon" aria-hidden="true" />{{ t.label }}</RouterLink
      >
    </nav>
  </div>
</template>
<script setup lang="ts">
import { List, Switch, User, UserFilled } from '@element-plus/icons-vue';
import { computed, nextTick, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute } from 'vue-router';
import { dateTime } from './fixtures';
import { demoTo } from './nav';
import { caregivers, fallResults, results, taskKinds, useV2 } from './service';
import type { Task } from './types';
const props = defineProps<{ mobile: boolean }>();
const app = useV2(),
  route = useRoute();
const { caregiver: nurse } = storeToRefs(app);
const tabs = [
  { key: 'todo', label: '今日待办', icon: List },
  { key: 'elders', label: '在护老人', icon: User },
  { key: 'handover', label: '交接班', icon: Switch },
  { key: 'profile', label: '我的', icon: UserFilled },
];
const tab = computed(() => (tabs.some((t) => t.key === route.query.tab) ? String(route.query.tab) : 'todo'));
const pcTabs = ['任务列表', '事件中心', '交接班'];
const panel = ref('任务列表'),
  source = ref('全部类型'),
  status = ref('全部状态');
const note = ref(''),
  result = ref(''),
  intervention = ref(false),
  notice = ref(''),
  handover = ref('');
const assigned = computed(() =>
  props.mobile ? app.tasks().filter((t) => t.by === nurse.value) : app.tasks(),
);
const isOpenTask = (task: Task) => task.status === '待认领' || task.status === '处理中';
const visibleTasks = computed(() =>
  assigned.value.filter(
    (t) =>
      (source.value === '全部类型' || source.value === t.kind) &&
      (status.value === '全部状态' ||
        status.value === t.status ||
        (status.value === '待处理' && isOpenTask(t))),
  ),
);
const taskId = computed(() => String(route.params.entryId || ''));
const requestedTask = computed(() =>
  app
    .tasks()
    .find(
      (task) => task.id === taskId.value && (!route.params.elderId || task.elderId === route.params.elderId),
    ),
);
const active = computed(() => {
  const task = requestedTask.value;
  return task && (!props.mobile || task.by === nurse.value) ? task : undefined;
});
const otherAssignee = computed(() => (props.mobile && !active.value ? requestedTask.value?.by : undefined));
const taskPanel = ref<HTMLElement>();
watch(
  [taskId, () => props.mobile, nurse],
  async () => {
    note.value = '';
    result.value = '';
    intervention.value = false;
    notice.value = '';
    panel.value = '任务列表';
    await nextTick();
    taskPanel.value?.focus({ preventScroll: !props.mobile });
  },
  { immediate: true },
);
watch(
  [() => route.query.status, () => props.mobile],
  ([queryStatus, mobile]) => {
    status.value = queryStatus === '待处理' || mobile ? '待处理' : '全部状态';
  },
  { immediate: true },
);
const pending = computed(() => assigned.value.filter(isOpenTask).length);
const assignedPeople = computed(() =>
  app.state.elders.filter((e) => assigned.value.some((t) => t.elderId === e.id)),
);
const recent = computed(() =>
  [...app.state.events]
    .filter((e) => ['人工确认尿湿', '设备离线', '疑似尿湿'].includes(e.kind))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 12),
);
const canWork = (row: Task) => app.canWork(row, props.mobile);
const overdue = (row: Task) => row.end < app.state.clock && isOpenTask(row);
function switchAssignee() {
  const name = caregivers.find((person) => person === otherAssignee.value);
  if (name) nurse.value = name;
}
async function claim() {
  if (!active.value) return;
  if (!app.claim(active.value.id, props.mobile)) {
    notice.value = '此任务的状态已变更，请重新查看。';
    return;
  }
  notice.value = '已认领，请登记护理结果。';
  await nextTick();
  taskPanel.value?.querySelector('select')?.focus({ preventScroll: true });
}
function finish() {
  if (!active.value) return;
  notice.value = app.complete(active.value.id, result.value, note.value, intervention.value, props.mobile)
    ? '护理结果已回填到档案与预测复盘。'
    : '请检查结果与原因后重试。';
}
function saveHandover() {
  if (handover.value.trim()) {
    app.handover(handover.value);
    handover.value = '';
  }
}
</script>
<style scoped>
.cv-task-single {
  grid-template-columns: 1fr;
}
.cv-bottom-tabs {
  position: fixed;
  left: 50%;
  bottom: max(9px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  width: min(calc(100% - 22px), 606px);
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  padding: 5px;
  gap: 3px;
  border: 1px solid #587363;
  border-radius: var(--cv-radius-surface);
  background: #233f34;
  z-index: 3;
}
.cv-bottom-tabs a {
  display: grid;
  place-items: center;
  gap: 1px;
  padding: 7px 3px;
  min-height: 52px;
  font-size: var(--cv-font-caption);
  border-radius: var(--cv-radius-control);
  color: #dfebe0;
}
.cv-bottom-tabs a:hover {
  background: #365345;
}
.cv-bottom-tabs a[aria-current] {
  color: #214b36;
  font-weight: 750;
  background: #e2eedc;
}
.cv-bottom-tabs a:focus-visible {
  outline-color: #d1eecb;
  outline-offset: 1px;
}
.cv-bottom-tabs .cv-icon {
  width: 18px;
  height: 18px;
}
</style>
