<template>
  <div class="mobile-page">
    <MobileHeading title="本班照护手记" />
    <section class="summary" aria-label="任务概况">
      <div>
        <span>待处理任务</span><strong>{{ loaded ? tasks.length : '—' }}<small v-if="loaded"> 项</small></strong>
      </div>
      <div :class="{ urgent: overdueCount }">
        <span>超时任务</span><strong>{{ loaded ? overdueCount : '—' }}<small v-if="loaded"> 项</small></strong>
      </div>
    </section>
    <div class="list-heading">
      <h2>任务列表</h2>
      <button type="button" class="refresh" :disabled="refreshing" @click="load">
        <van-icon name="replay" /> 刷新
      </button>
    </div>
    <van-pull-refresh v-model="refreshing" @refresh="load">
      <div v-if="error" class="error-state" role="alert">{{ error }}。请刷新重试。</div>
      <div v-if="!tasks.length && !error" class="mobile-empty">
        <van-loading v-if="!loaded" class="loading" size="24">正在加载</van-loading>
        <van-empty v-else description="暂无待处理任务" image-size="76" />
      </div>
      <div v-if="tasks.length" class="mobile-stack">
        <TaskCard
          v-for="task in tasks"
          :key="task.id"
          :task="task"
          :busy="claiming.has(task.id)"
          @claim="onClaim(task)"
          @view="goProcess(task)"
        />
      </div>
    </van-pull-refresh>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { showSuccessToast, showToast } from 'vant';
import type { CareTaskDto } from '@carelink/shared-types';
import { claimTask, fetchMyTasks } from '@/api/tasks';
import { useCareSocket } from '@/composables/useCareSocket';
import MobileHeading from '@/components/MobileHeading.vue';
import TaskCard from './TaskCard.vue';

const router = useRouter();
const tasks = ref<CareTaskDto[]>([]);
const refreshing = ref(false);
const loaded = ref(false);
const error = ref('');
const claiming = ref(new Set<string>());
const overdueCount = computed(() => tasks.value.filter((task) => task.timeoutFlag).length);
let request = 0;

async function load() {
  const current = ++request;
  try {
    const result = await fetchMyTasks();
    if (current !== request) return;
    tasks.value = result.data.list;
    loaded.value = true;
    error.value = '';
  } catch (cause) {
    if (current === request) error.value = (cause as Error).message || '加载任务失败';
  } finally {
    if (current === request) refreshing.value = false;
  }
}

async function onClaim(task: CareTaskDto) {
  if (claiming.value.has(task.id)) return;
  claiming.value.add(task.id);
  try {
    await claimTask(task.id);
    showSuccessToast('接单成功');
    await load();
  } catch (cause) {
    showToast((cause as Error).message);
  } finally {
    claiming.value.delete(task.id);
  }
}

function goProcess(task: CareTaskDto) {
  void router.push({ name: 'task-process', params: { taskId: task.id } });
}

onMounted(load);
useCareSocket((socket) => {
  socket.on('task:assigned', load);
  socket.on('task:transferred', load);
  socket.on('task:timeout', load);
});
</script>

<style scoped>
.summary {
  display: grid;
  grid-template-columns: 1fr 1fr;
  border-radius: var(--care-radius);
  padding: 20px 32% 20px 14px;
  background: linear-gradient(90deg,#294f40 0%,#294f40 57%,#294f4077),url('@/assets/courtyard.webp') center 40% / cover;
  color: #fffdf8;
}
.summary > div {
  display: grid;
  gap: 4px;
  padding-inline: 5px;
}
.summary > div + div {
  border-left: 1px solid #ffffff3b;
  padding-left: 18px;
}
.summary span {
  color: #eaf0dd;
  font-size: 13px;
}
.summary strong {
  font-size: 29px;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
}
.summary small {
  font-size: 13px;
  font-weight: 500;
}
.summary .urgent strong {
  color: #ffd8d9;
}
.list-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin: 19px 0 8px;
}
h2 {
  margin: 0;
  font-size: 17px;
}
.refresh {
  border: 0;
  padding: 6px 3px 6px 10px;
  min-height: 40px;
  color: var(--care-primary);
  background: transparent;
  font-weight: 650;
  cursor: pointer;
}
.refresh:disabled {
  opacity: 0.65;
}
.error-state {
  padding: 12px;
  margin-bottom: 10px;
  border-radius: 8px;
  color: var(--care-danger);
  background: var(--care-danger-soft);
  font-size: 13px;
}
.loading {
  display: flex;
  justify-content: center;
  padding: 30px 10px;
}
</style>
