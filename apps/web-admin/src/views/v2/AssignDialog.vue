<template>
  <dialog ref="modal" class="cv-assign" aria-label="复核护理建议" @cancel.prevent="emit('close')">
    <div class="cv-stack">
      <div class="cv-between">
        <h2>复核护理建议</h2>
        <button class="cv-link" type="button" @click="emit('close')">关闭</button>
      </div>
      <p>
        <strong>{{ elder.name }}</strong> · {{ elder.area }} {{ elder.bed }} 床
      </p>
      <p>{{ dateTime(window.start) }} 至 {{ dateTime(window.end) }} · {{ kind }}</p>
      <p class="cv-proof">{{ basis }}</p>
      <p v-if="conflicts.length" class="cv-alert">
        时段内已有 {{ conflicts.length }} 项任务。请检查工作台后再确认安排。
      </p>
      <label class="cv-field"
        ><span>负责人（演示）</span
        ><select v-model="by">
          <option v-for="name in caregivers" :key="name">{{ name }}</option>
        </select></label
      >
      <p v-if="error" class="cv-alert" role="alert">{{ error }}</p>
      <RouterLink v-if="existing" class="cv-button" :to="demoTo('tasks', elder.id, existing.id)"
        >查看已创建任务</RouterLink
      >
      <div v-else class="cv-actions">
        <button type="button" class="cv-button cv-primary" @click="assign" :disabled="!app.canAssign">
          确认加入护理待办
        </button>
        <button
          v-if="predictionId && !dismissed"
          type="button"
          class="cv-button"
          :disabled="!app.canAssign"
          @click="dismiss"
        >
          暂不安排
        </button>
        <span v-if="dismissed" class="cv-tag">已复核 · 暂不安排</span>
      </div>
      <span v-if="!app.canAssign" class="cv-subtitle">当前角色可查看，主管可确认派单。</span>
    </div>
  </dialog>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { dateTime } from './fixtures';
import { demoTo } from './nav';
import { caregivers, useV2 } from './service';
import type { Elder, RiskWindow, TaskKind } from './types';
const props = withDefaults(
  defineProps<{
    elder: Elder;
    window: Pick<RiskWindow, 'start' | 'end'>;
    predictionId?: string;
    kind?: TaskKind;
    basis: string;
  }>(),
  { kind: '预测性检查' },
);
const emit = defineEmits<{ close: []; done: [id: string] }>();
const app = useV2(),
  modal = ref<HTMLDialogElement>(),
  by = ref(app.caregiver),
  error = ref('');
const existing = computed(() =>
  app
    .tasks(props.elder.id)
    .find((t) => t.start === props.window.start && t.end === props.window.end && t.kind === props.kind),
);
const conflicts = computed(() =>
  app
    .openTasks(props.elder.id)
    .filter((t) => t.start < props.window.end && t.end > props.window.start && t.id !== existing.value?.id),
);
const dismissed = computed(
  () => props.predictionId && app.dismissed(props.elder.id, props.predictionId, props.window),
);
function assign() {
  const result = app.addTask(props.elder.id, props.kind, props.window, by.value, props.predictionId);
  if (result.task) emit('done', result.task.id);
  else error.value = result.error ?? '保存失败，请重试。';
}
function dismiss() {
  if (props.predictionId) {
    app.dismiss(props.elder.id, props.predictionId, props.window);
    emit('close');
  }
}
onMounted(() => modal.value?.showModal());
onBeforeUnmount(() => modal.value?.close());
</script>
<style scoped>
.cv-assign {
  width: min(95%, 500px);
  max-height: 87dvh;
  padding: 23px;
  border: 1px solid var(--cv-line);
  border-radius: 16px;
  color: var(--cv-ink);
  background: var(--cv-panel);
}
.cv-assign::backdrop {
  background: #132a2269;
}
</style>
