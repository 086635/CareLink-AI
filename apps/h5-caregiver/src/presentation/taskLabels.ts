const taskTypes: Record<string, string> = {
  MOISTURE_CARE: '疑似尿湿',
  DEVICE_CHECK: '设备检查',
  MANUAL_CHECK: '常规护理检查',
};

const taskStatuses: Record<string, string> = {
  UNASSIGNED: '待分配',
  UNCLAIMED: '待认领',
  PROCESSING: '处理中',
  COMPLETED: '已完成',
  CANCELLED: '已取消',
};

export const typeLabel = (type: string) => taskTypes[type] ?? type;
export const statusLabel = (status: string) => taskStatuses[status] ?? status;

export function statusTagType(status: string): 'primary' | 'warning' | 'success' {
  if (status === 'UNASSIGNED') return 'primary';
  if (status === 'UNCLAIMED') return 'warning';
  return 'success';
}
