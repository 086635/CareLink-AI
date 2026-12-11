import type { AssignTaskRequest, CreateManualTaskRequest, CareTaskDto, TransferTaskRequest } from '@carelink/shared-types';
import { http } from './index';

export const fetchTasks = (params: { status: string; assignee?: 'me'; page: number; pageSize: number }) =>
  http.get<{ list: CareTaskDto[] }>('/v1/tasks', { params });
export const claimTask = (id: string) => http.post(`/v1/tasks/${id}/claim`);
export const assignTask = (id: string, input: AssignTaskRequest) => http.post(`/v1/tasks/${id}/assign`, input);
export const transferTask = (id: string, input: TransferTaskRequest) => http.post(`/v1/tasks/${id}/transfer`, input);
export const cancelTask = (id: string, reason: string) => http.post(`/v1/tasks/${id}/cancel`, { reason });

export const createManualTask = (input: CreateManualTaskRequest) => http.post<{ id: string }>('/v1/tasks', input);
