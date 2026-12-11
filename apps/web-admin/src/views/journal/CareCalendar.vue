<template>
  <div class="calendar">
    <nav class="week" aria-label="选择日期">
      <button v-for="day in days" :key="day.key" :aria-pressed="chosen === day.key" @click="chosen = day.key">
        <span>{{ day.name }}</span
        ><b>{{ day.date.getDate() }}</b>
      </button>
    </nav>
    <template v-if="chosen >= today">
      <section class="window">
        <h2>{{ chosen === today ? '今天' : '明天' }}的照护时段</h2>
        <p v-if="loading">正在读取近七天的记录…</p>
        <p v-else-if="error" role="alert">
          {{ error }} <button class="journal-link" @click="load">重试</button>
        </p>
        <p v-else-if="!slots.length">{{ patterns?.insufficientReason || '暂无可参考的时段。' }}</p>
        <div v-for="slot in slots" :key="slot.timeSlot" class="slot">
          <div>
            <strong>{{ slotLabel(slot.timeSlot) }}</strong>
            <p>{{ slot.basis }}</p>
          </div>
          <router-link v-if="created.has(key(slot.timeSlot))" class="journal-link" to="/workbench?tab=tasks"
            >查看护理待办 →</router-link
          >
          <button
            v-else-if="canAssign && inRange(slot.timeSlot)"
            class="journal-button"
            @click="open(slot.timeSlot)"
          >
            加入护理待办
          </button>
          <small v-else-if="canAssign">{{
            deadline(slot.timeSlot) <= Date.now() ? '时段已过' : '可在截止前 24 小时内派单'
          }}</small>
        </div>
      </section>
    </template>
    <h2>当天的照护记录</h2>
    <JournalTimeline :elder-id="elder.id" :day="chosen" />
    <el-dialog
      v-if="selectedSlot"
      :model-value="true"
      title="安排一次照护巡视"
      width="430px"
      :close-on-click-modal="!saving"
      :close-on-press-escape="!saving"
      :show-close="!saving"
      @close="selectedSlot = ''"
    >
      <p>{{ elder.name }} · {{ chosen }} · {{ slotLabel(selectedSlot) }}</p>
      <p>任务截止于该时段结束时，负责人可在护理员端认领和登记结果。</p>
      <label
        >在岗负责人
        <select v-model="owner" :disabled="saving">
          <option value="">请选择</option>
          <option v-for="person in staff" :key="person.id" :value="person.id">{{ person.name }}</option>
        </select>
      </label>
      <p v-if="message" role="status">{{ message }}</p>
      <template #footer
        ><button class="journal-button" :disabled="saving || !owner" @click="assign">
          {{ saving ? '正在添加…' : '确认加入待办' }}
        </button></template
      >
    </el-dialog>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, toRef } from 'vue';
import { ElMessage } from 'element-plus';
import { CareTaskType, type CaregiverDto, type ElderDto } from '@carelink/shared-types';
import { createManualTask } from '@/api/tasks';
import { fetchCaregivers } from '@/api/organization';
import { useAuthStore } from '@/stores/auth';
import JournalTimeline from './JournalTimeline.vue';
import { useCareWindow, slotLabel } from './useCareWindow';
const props = defineProps<{ elder: ElderDto }>();
const auth = useAuthStore();
const canAssign = computed(() => auth.role === 'SUP' || auth.role === 'ADM');
const { patterns, error, loading, load } = useCareWindow(toRef(props, 'elder'));
const slots = computed(() => (patterns.value?.insufficient ? [] : patterns.value?.suggestions || []));
const now = new Date(),
  today = now.toLocaleDateString('sv-SE'),
  chosen = ref(today);
const days = Array.from({ length: 7 }, (_, i) => {
  const date = new Date(now);
  date.setDate(now.getDate() + i - 5);
  return {
    date,
    key: date.toLocaleDateString('sv-SE'),
    name: i === 5 ? '今天' : i === 6 ? '明天' : date.toLocaleDateString('zh-CN', { weekday: 'short' }),
  };
});
const selectedSlot = ref(''),
  staff = ref<CaregiverDto[]>([]),
  owner = ref(''),
  saving = ref(false),
  message = ref('');
const created = ref(new Set<string>());
function key(slot: string) {
  return [props.elder.id, chosen.value, slot].join('/');
}
function deadline(slot: string) {
  const end = Number(slot.split('-')[1]);
  const date = new Date(chosen.value + 'T00:00:00');
  date.setHours(end, 0, 0, 0);
  return date.getTime();
}
function inRange(slot: string) {
  const mins = Math.ceil((deadline(slot) - Date.now()) / 60000);
  return mins >= 1 && mins <= 1440;
}
async function open(slot: string) {
  selectedSlot.value = slot;
  owner.value = '';
  staff.value = [];
  message.value = '正在读取在岗人员…';
  try {
    const { data } = await fetchCaregivers();
    staff.value = data.filter((p) => p.onDuty && p.role === 'CG');
    message.value = staff.value.length ? '' : '当前没有在岗护理员。';
  } catch {
    message.value = '读取负责人失败，请关闭后重试。';
  }
}
async function assign() {
  const slot = selectedSlot.value;
  if (saving.value || !owner.value || !slot || created.value.has(key(slot))) return;
  if (!inRange(slot)) {
    message.value = '请在时段结束前的 24 小时内安排。';
    return;
  }
  saving.value = true;
  try {
    await createManualTask({
      elderId: props.elder.id,
      ownerId: owner.value,
      taskType: CareTaskType.MANUAL_CHECK,
      deadlineMinutes: Math.ceil((deadline(slot) - Date.now()) / 60000),
    });
    created.value.add(key(slot));
    selectedSlot.value = '';
    ElMessage.success('已加入负责人的护理待办');
  } catch (cause) {
    message.value = (cause as Error).message || '派单失败，请重试。';
  } finally {
    saving.value = false;
  }
}
</script>
<style scoped>
.calendar {
  display: grid;
  gap: 16px;
}
h2 {
  font: 700 clamp(23px, 2.5vw, 31px)/1.3 var(--cl-serif);
  margin: 0;
}
.week {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  border-block: 1px solid var(--cl-line);
  padding: 6px 0;
  gap: 3px;
}
.week button {
  display: grid;
  justify-items: center;
  gap: 2px;
  min-height: 62px;
  border: 0;
  border-radius: 4px;
  background: none;
  color: var(--cl-text);
  font: inherit;
  cursor: pointer;
}
.week button[aria-pressed='true'] {
  background: var(--cl-forest);
  color: white;
}
.week span {
  font-size: 13px;
}
.week b {
  font:
    24px Georgia,
    serif;
}
.window {
  padding: clamp(18px, 3vw, 35px);
  border-radius: 0 48px 0 0;
  background: #e7ecdb;
}
.slot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  border-top: 1px solid #c5cfbb;
  margin-top: 12px;
  padding-top: 12px;
}
.slot strong {
  font:
    600 28px Georgia,
    serif;
}
.slot p {
  max-width: 610px;
  margin: 3px 0;
  color: #44513f;
}
.slot small {
  color: var(--cl-muted);
}
select {
  margin-top: 4px;
  display: block;
  width: 100%;
  padding: 9px;
  font: inherit;
  border: 1px solid var(--cl-line);
  background: var(--cl-surface);
  border-radius: 4px;
}
</style>
