<template>
  <article class="mobile-surface task-card" :class="{ overdue: task.timeoutFlag }">
    <div class="task-top">
      <span class="task-icon" aria-hidden="true"
        ><van-icon :name="task.taskType === 'DEVICE_CHECK' ? 'setting-o' : 'notes-o'"
      /></span>
      <div class="task-title">
        <h3>{{ task.elderName ?? '未关联老人' }}</h3>
        <p>
          {{ typeLabel(task.taskType) }}<template v-if="task.bedLabel"> · {{ task.bedLabel }}</template>
        </p>
      </div>
      <van-tag v-if="task.timeoutFlag" type="danger" plain>超时</van-tag>
    </div>
    <div class="task-meta">
      <span><van-icon name="clock-o" /> {{ formatTime(task.deadline) }} 前处理</span>
      <div>
        <van-tag :type="statusTagType(task.status)" plain>{{ statusLabel(task.status) }}</van-tag>
        <van-tag v-if="task.simulated" plain>模拟</van-tag>
      </div>
    </div>
    <div v-if="canClaim || canView" class="task-actions">
      <van-button v-if="canClaim" size="small" type="primary" :loading="busy" @click="emit('claim')">接单</van-button>
      <van-button v-if="canView" size="small" :type="canClaim ? 'default' : 'primary'" @click="emit('view')"
        >查看任务</van-button
      >
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CareTaskDto } from '@carelink/shared-types';
import { statusLabel, statusTagType, typeLabel } from '@/presentation/taskLabels';

const props = defineProps<{ task: CareTaskDto; busy: boolean }>();
const emit = defineEmits<{ claim: []; view: [] }>();
const canClaim = computed(() => ['UNASSIGNED', 'UNCLAIMED'].includes(props.task.status));
const canView = computed(() => ['PROCESSING', 'UNCLAIMED'].includes(props.task.status));

const time = new Intl.DateTimeFormat('zh-CN', {
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
const formatTime = (value: string) => time.format(new Date(value));
</script>

<style scoped>
.task-card {
  padding: 14px;
}
.task-card.overdue {
  border-color: #edc6ce;
}
.task-top,
.task-meta,
.task-actions {
  display: flex;
  align-items: center;
  gap: 9px;
}
.task-icon {
  display: grid;
  place-items: center;
  width: 39px;
  height: 39px;
  flex: 0 0 39px;
  border-radius: 11px;
  background: var(--care-primary-soft);
  color: var(--care-primary);
  font-size: 19px;
}
.overdue .task-icon {
  background: var(--care-danger-soft);
  color: var(--care-danger);
}
.task-title {
  flex: 1;
  min-width: 0;
}
h3 {
  margin: 0;
  font-size: 16px;
  overflow-wrap: anywhere;
}
p {
  margin: 2px 0 0;
  color: var(--care-muted);
  font-size: 13px;
}
.task-meta {
  flex-wrap: wrap;
  justify-content: space-between;
  margin-top: 13px;
  font-size: 12px;
  color: var(--care-muted);
}
.task-actions {
  justify-content: flex-end;
  padding-top: 11px;
  margin-top: 12px;
  border-top: 1px solid var(--care-line);
}
.task-actions :deep(.van-button) {
  min-width: 76px;
  min-height: 40px;
  border-radius: 8px;
  font-weight: 650;
}
</style>
