<template>
  <div class="page-stack">
    <PageHeading title="运营管理" description="查看事件处理、护理响应和任务完成情况。">
      <template #actions>
        <el-select v-model="simulated" aria-label="数据来源" style="width: 160px" @change="load">
          <el-option label="全部数据" value="" />
          <el-option label="仅真实数据" value="false" />
          <el-option label="仅模拟数据" value="true" />
        </el-select>
      </template>
    </PageHeading>
    <el-alert v-if="error" :title="error" type="error" show-icon :closable="false" />
    <div class="operation-grid" v-loading="loading">
      <section class="page-surface metric-panel">
        <h2>事件处理统计</h2>
        <strong class="value">{{ eventStats?.total ?? '—' }}<small> 项事件</small></strong>
        <dl>
          <div>
            <dt>待处理</dt>
            <dd>{{ eventStats?.pending ?? '—' }}</dd>
          </div>
          <div>
            <dt>已完成</dt>
            <dd>{{ eventStats?.completed ?? '—' }}</dd>
          </div>
          <div>
            <dt>误报关闭</dt>
            <dd>{{ eventStats?.falseAlarm ?? '—' }}</dd>
          </div>
          <div>
            <dt>超时任务</dt>
            <dd>{{ eventStats?.timeout ?? '—' }}</dd>
          </div>
        </dl>
      </section>
      <section class="page-surface metric-panel">
        <h2>护理响应时长</h2>
        <strong class="value">{{ responseTime?.avgMinutes ?? '—' }}<small> 分钟平均响应</small></strong>
        <dl>
          <div>
            <dt>P50（分钟）</dt>
            <dd>{{ responseTime?.p50Minutes ?? '—' }}</dd>
          </div>
          <div>
            <dt>P90（分钟）</dt>
            <dd>{{ responseTime?.p90Minutes ?? '—' }}</dd>
          </div>
          <div>
            <dt>样本数</dt>
            <dd>{{ responseTime?.samples ?? '—' }}</dd>
          </div>
        </dl>
      </section>
      <section class="page-surface metric-panel">
        <h2>护理任务完成率</h2>
        <strong class="value">{{ completionRate ? completionRate.completionRate + '%' : '—' }}</strong>
        <dl>
          <div>
            <dt>已完成</dt>
            <dd>{{ completionRate?.completed ?? '—' }}</dd>
          </div>
          <div>
            <dt>进行中</dt>
            <dd>{{ completionRate?.open ?? '—' }}</dd>
          </div>
          <div>
            <dt>已取消</dt>
            <dd>{{ completionRate?.cancelled ?? '—' }}</dd>
          </div>
        </dl>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import PageHeading from '@/components/PageHeading.vue';
import {
  fetchOperationStats,
  type CompletionRateStats,
  type EventStats,
  type ResponseTimeStats,
} from '@/api/analytics';

const simulated = ref('');
const eventStats = ref<EventStats | null>(null);
const responseTime = ref<ResponseTimeStats | null>(null);
const completionRate = ref<CompletionRateStats | null>(null);
const error = ref('');
const loading = ref(false);
let request = 0;

async function load() {
  const current = ++request;
  loading.value = true;
  error.value = '';
  try {
    const [eventRes, responseRes, completionRes] = await fetchOperationStats({
      simulated: simulated.value || undefined,
    });
    if (current !== request) return;
    eventStats.value = eventRes.data;
    responseTime.value = responseRes.data;
    completionRate.value = completionRes.data;
  } catch (cause) {
    if (current !== request) return;
    eventStats.value = null;
    responseTime.value = null;
    completionRate.value = null;
    error.value = (cause as Error).message;
  } finally {
    if (current === request) loading.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.operation-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
h2 {
  margin: 0;
  font-size: 17px;
}
.value {
  display: block;
  margin: 12px 0;
  color: var(--cl-primary);
  font-size: 32px;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.value small {
  font-size: 13px;
  color: var(--cl-muted);
  font-weight: 600;
}
dl {
  margin: 0;
}
dl > div {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 0;
  border-top: 1px solid var(--cl-line);
}
dt {
  color: var(--cl-muted);
}
dd {
  margin: 0;
  font-weight: 650;
}
@media (max-width: 780px) {
  .operation-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
