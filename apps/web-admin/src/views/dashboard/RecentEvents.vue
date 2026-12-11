<template>
  <section class="event-panel" aria-labelledby="events-title">
    <div class="panel-header">
      <div>
        <h2 id="events-title">实时照护事件</h2>
        <p>最近触发的护理提醒与设备异常</p>
      </div>
      <router-link to="/workbench" class="panel-link"
        >查看全部 <el-icon><ArrowRight /></el-icon
      ></router-link>
    </div>
    <div v-if="events.length" class="event-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">事件类型</th>
            <th scope="col">状态</th>
            <th scope="col">老人 ID</th>
            <th scope="col">触发时间</th>
            <th scope="col">来源</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="event in events" :key="event.id">
            <td>
              <span class="event-kind">
                <span
                  class="event-icon"
                  :class="event.eventType === 'MOISTURE' ? 'moisture' : 'fault'"
                  aria-hidden="true"
                >
                  <el-icon><component :is="event.eventType === 'MOISTURE' ? Drizzling : Warning" /></el-icon>
                </span>
                {{ event.eventType === 'MOISTURE' ? '疑似尿湿' : '设备故障' }}
              </span>
            </td>
            <td>
              <el-tag :type="statusTone[event.status] || 'info'" size="small">{{
                statusLabels[event.status] || event.status
              }}</el-tag>
            </td>
            <td>{{ event.elderId ?? '设备级' }}</td>
            <td>
              <time :datetime="event.triggeredAt">{{ formatTime(event.triggeredAt) }}</time>
            </td>
            <td>
              <el-tag :type="event.simulated ? 'info' : 'success'" size="small">{{
                event.simulated ? '模拟' : '真实'
              }}</el-tag>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-else class="empty-state">
      <span class="empty-icon" aria-hidden="true"
        ><el-icon><Bell /></el-icon
      ></span>
      <strong>{{ emptyMessage }}</strong>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ArrowRight, Bell, Drizzling, Warning } from '@element-plus/icons-vue';
import type { DashboardEvent } from '@/api/analytics';

defineProps<{ events: DashboardEvent[]; emptyMessage: string }>();

const statusLabels: Record<string, string> = {
  PENDING_CHECK: '待核查',
  PROCESSING: '处理中',
  COMPLETED: '已完成',
  FALSE_ALARM_CLOSED: '误报关闭',
};
const statusTone: Record<string, 'warning' | 'primary' | 'success' | 'info'> = {
  PENDING_CHECK: 'warning',
  PROCESSING: 'primary',
  COMPLETED: 'success',
  FALSE_ALARM_CLOSED: 'info',
};

const formatter = new Intl.DateTimeFormat('zh-CN', {
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
function formatTime(time: string) {
  return formatter.format(new Date(time));
}
</script>

<style scoped>
.event-panel {
  min-width: 0;
  border-radius: var(--cl-radius);
  background: white;
  border: 1px solid var(--cl-line);
  box-shadow: var(--cl-shadow);
}
.panel-header {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  padding: 20px 21px 15px;
}
h2 {
  margin: 0;
  font-size: 17px;
}
p {
  margin: 3px 0 0;
  color: var(--cl-muted);
  font-size: 13px;
}
.panel-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--cl-primary);
  font-weight: 650;
  font-size: 13px;
}
.panel-link:hover {
  text-decoration: underline;
}
.event-scroll {
  overflow-x: auto;
  margin: 0 0 8px;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  white-space: nowrap;
}
th,
td {
  text-align: left;
  padding: 10px 12px;
}
th:first-child,
td:first-child {
  padding-left: 21px;
}
th:last-child,
td:last-child {
  padding-right: 21px;
}
th {
  background: #f3f1e7;
  color: var(--cl-muted);
  font-weight: 650;
}
td {
  border-bottom: 1px solid var(--cl-line);
}
tr:last-child td {
  border-bottom: 0;
}
time {
  color: var(--cl-muted);
  font-variant-numeric: tabular-nums;
}
.event-kind {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  font-weight: 650;
}
.event-icon,
.empty-icon {
  display: grid;
  place-items: center;
  border-radius: 8px;
  width: 29px;
  height: 29px;
  font-size: 15px;
}
.moisture {
  background: var(--cl-amber-soft);
  color: var(--cl-amber);
}
.fault {
  background: var(--cl-red-soft);
  color: var(--cl-red);
}
.empty-state {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 10px;
  min-height: 232px;
  border-top: 1px solid var(--cl-line);
  padding: 20px;
  color: var(--cl-muted);
}
.empty-icon {
  width: 44px;
  height: 44px;
  border-radius: 13px;
  background: var(--cl-primary-soft);
  color: var(--cl-primary);
  font-size: 21px;
}
</style>
