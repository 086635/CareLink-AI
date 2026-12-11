import type { CareTaskDto } from '@carelink/shared-types';
import { http } from './index';

const activeStatuses = 'UNASSIGNED,UNCLAIMED,PROCESSING';

export const fetchMyTasks = () =>
  http.get<{ list: CareTaskDto[] }>('/v1/tasks', {
    params: { assignee: 'me', status: activeStatuses, page: 1, pageSize: 50 },
  });
export const fetchHandoverTasks = () =>
  http.get<{ list: CareTaskDto[] }>('/v1/tasks', {
    params: { status: activeStatuses, page: 1, pageSize: 100 },
  });
export const fetchTask = (id: string) => http.get<CareTaskDto>(`/v1/tasks/${id}`);
export const claimTask = (id: string) => http.post(`/v1/tasks/${id}/claim`);
