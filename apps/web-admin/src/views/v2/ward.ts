import { computed } from 'vue';
import { offset, day, time } from './fixtures';
import { useV2 } from './service';
import type { Elder, WardIncident } from './types';

export const scenes = ['疑似跌倒', '主动卧床', '视觉遮挡'] as const;
export type Scene = (typeof scenes)[number];
export const motion = {
  疑似跌倒: { pose: [92, 86, 61, 27, 18, 18, 19, 19], radar: [94, 88, 65, 32, 23, 21, 20, 19] },
  主动卧床: { pose: [92, 88, 83, 75, 65, 59, 54, 53], radar: [95, 91, 86, 76, 67, 62, 56, 55] },
  视觉遮挡: { pose: [92, 89, 72, 0, 0, 0, 0, 0], radar: [94, 88, 65, 32, 23, 21, 20, 19] },
};

export function wardStatus(elder: Elder, incident?: WardIncident) {
  if (incident && incident.status !== '已处置') return incident.status;
  if (elder.device === '离线') return '设备失联';
  if (incident?.status === '已处置') return '已处置';
  return '在护';
}

export function useWard() {
  const app = useV2();
  const initial = computed<WardIncident>(() => ({
    id: 'CL-F01',
    elderId: 'E01',
    at: offset(app.state.clock, -4),
    status: '告警',
    source: '视觉 + 毫米波',
    details: '同一位置出现快速下降和低位持续',
  }));
  const incidents = computed(() => app.state.wardIncidents ?? [initial.value]);
  function incidentFor(id: string) {
    return incidents.value.find((item) => item.elderId === id);
  }
  function addIncident(elder: Elder, source: string, details: string) {
    const previous = incidentFor(elder.id);
    if (previous && previous.status !== '已处置') return;
    const incident: WardIncident = {
      id: 'CL-F' + String(incidents.value.length + 1).padStart(2, '0'),
      elderId: elder.id,
      at: offset(app.state.clock, incidents.value.length),
      status: '告警',
      source,
      details,
    };
    app.saveWardIncidents([incident, ...incidents.value]);
  }
  function confirm(incident: WardIncident) {
    if (incident.status !== '告警') return '该事件已有人接手';
    const start = offset(incident.at, 1);
    const result = app.addTask(
      incident.elderId,
      '跌倒核查',
      { start, end: offset(start, 20) },
      app.caregiver,
    );
    if (!result.task) return result.error || '暂未创建护理任务';
    app.saveWardIncidents(
      incidents.value.map((item) =>
        item.id === incident.id
          ? { ...item, status: '已确认', taskId: result.task.id, confirmedAt: start }
          : item,
      ),
    );
    return '';
  }
  function close(incident: WardIncident) {
    if (!app.canAssign) return '需由主管复核关闭';
    const task = app.tasks(incident.elderId).find((row) => row.id === incident.taskId);
    if (incident.status !== '已确认' || task?.status !== '已完成') return '请先由护理员登记现场结果';
    app.saveWardIncidents(
      incidents.value.map((item) =>
        item.id === incident.id
          ? { ...item, status: '已处置', closedAt: task.doneAt || app.state.clock }
          : item,
      ),
    );
    return '';
  }
  return { incidents, incidentFor, addIncident, confirm, close };
}

// Every simulated score is evaluated at an hourly origin with a fixed three-hour horizon.
export function budgetWindows(elder: Elder, clock: string) {
  const origin = new Date(day(clock) + 'T00:00:00+08:00').toISOString();
  const seed = Number(elder.id.slice(1));
  return Array.from({ length: 24 }, (_, i) => {
    const start = offset(origin, i * 60);
    const signal = Math.max(0, 4 - Math.min(Math.abs(i - (5 + (seed % 3))), Math.abs(i - 21)));
    const state =
      elder.device === '离线' || i === 3 || i === 13 ? '缺测' : i === 11 || i === 20 ? '已干预' : '可比较';
    return {
      start,
      end: offset(start, 180),
      label: time(start),
      state,
      score: 29 + signal * 12 + ((i * 7 + seed) % 15),
    };
  });
}
