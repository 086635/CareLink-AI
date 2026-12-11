<template>
  <div class="page-stack">
    <PageHeading :title="elder ? elder.name + '的健康档案' : '健康档案'" description="按时间查看该老人的照护事件与护理记录。" />
    <section v-if="elder" class="local-journal"><div class="panel-header"><h2>起居与体质手记</h2><router-link class="journal-link" :to="{name: 'dashboard',query:{elder:elder.id}}">翻开今日手记 →</router-link></div><JournalTimeline :elder-id="elder.id" local-only /></section>
    <el-card shadow="never">
      <template #header>
        <div class="panel-header">
          <span>照护时间线</span>
          <el-button @click="router.push('/elder')">返回列表</el-button>
        </div>
      </template>

      <el-descriptions :column="3" border class="elder-details" v-if="elder">
        <el-descriptions-item label="姓名">{{ elder.name }}</el-descriptions-item>
        <el-descriptions-item label="床位">{{ elder.bedLabel ?? '未分床' }}</el-descriptions-item>
        <el-descriptions-item label="护理等级">L{{ elder.careLevel }}</el-descriptions-item>
      </el-descriptions>

      <el-timeline v-if="timeline.length > 0">
        <el-timeline-item
          v-for="item in timeline"
          :key="item.kind + item.id"
          :timestamp="formatTime(item.occurredAt)"
          :type="item.kind === 'EVENT' ? 'warning' : item.kind === 'RECORD' ? 'success' : 'primary'"
        >
          <el-tag size="small" style="margin-right: 8px">{{ kindLabel(item.kind) }}</el-tag>
          <b>{{ item.title }}</b>
          <span v-if="item.detail" style="margin-left: 8px; color: #909399">{{ item.detail }}</span>
        </el-timeline-item>
      </el-timeline>
      <el-empty v-else description="暂无照护记录" />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import JournalTimeline from '../journal/JournalTimeline.vue';
import PageHeading from '@/components/PageHeading.vue';
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { ElderDto } from '@carelink/shared-types';
import { fetchElder } from '@/api/elders';
import { fetchEvents } from '@/api/events';
import { fetchElderRecords } from '@/api/records';

interface TimelineItem {
  kind: 'EVENT' | 'RECORD';
  id: string;
  occurredAt: string;
  title: string;
  detail: string | null;
}

const route = useRoute();
const router = useRouter();
const elder = ref<ElderDto | null>(null);
const timeline = ref<TimelineItem[]>([]);

function formatTime(value: string): string {
  return new Date(value).toLocaleString('zh-CN');
}

function kindLabel(kind: string): string {
  switch (kind) {
    case 'EVENT':
      return '照护事件';
    case 'RECORD':
      return '护理记录';
    default:
      return kind;
  }
}

function eventStatusLabel(status: string): string {
  switch (status) {
    case 'PENDING_CHECK':
      return '待核查';
    case 'PROCESSING':
      return '处理中';
    case 'COMPLETED':
      return '已完成';
    case 'FALSE_ALARM_CLOSED':
      return '误报关闭';
    default:
      return status;
  }
}

function checkResultLabel(result: string): string {
  switch (result) {
    case 'CONFIRMED_MOISTURE':
      return '已确认尿湿';
    case 'NO_CHANGE_NEEDED':
      return '暂不需要更换';
    case 'FALSE_ALARM':
      return '设备误报';
    case 'NEED_FURTHER':
      return '需要进一步处理';
    default:
      return result;
  }
}

onMounted(async () => {
  const elderId = route.params.id as string;
  const [elderRes, eventRes, recordRes] = await Promise.all([
    fetchElder(elderId),
    fetchEvents({ status: 'PENDING_CHECK,PROCESSING,COMPLETED,FALSE_ALARM_CLOSED', page: 1, pageSize: 100 }),
    fetchElderRecords(elderId),
  ]);
  elder.value = elderRes.data;

  const items: TimelineItem[] = [];
  for (const e of eventRes.data.list.filter((event) => event.elderId === elderId)) {
    items.push({
      kind: 'EVENT',
      id: e.id,
      occurredAt: e.triggeredAt,
      title: `${e.eventType === 'MOISTURE' ? '疑似尿湿' : '设备故障'} · ${eventStatusLabel(e.status)}${e.simulated ? '（模拟）' : ''}`,
      detail: null,
    });
  }
  for (const r of recordRes.data.list) {
    items.push({
      kind: 'RECORD',
      id: r.id,
      occurredAt: r.executedAt,
      title: `${checkResultLabel(r.checkResult)}${r.simulated ? '（模拟）' : ''}`,
      detail: r.note,
    });
  }
  items.sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
  timeline.value = items;
});
</script>

<style scoped>
.local-journal h2{font:700 26px/1.35 var(--cl-serif);margin:0 0 10px}
.panel-header {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  justify-content: space-between;
  align-items: center;
}
.elder-details { margin-bottom: 20px; overflow-x: auto; }
.elder-details :deep(table) { min-width: 360px; }
</style>
