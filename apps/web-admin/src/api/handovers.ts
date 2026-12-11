import type { CreateHandoverRequest, HandoverDto, HandoverItemDto } from '@carelink/shared-types';
import { http } from './index';

export type HandoverDetailItem = HandoverItemDto & { task: { status: string } | null };

export const fetchHandovers = (page: number, pageSize: number) =>
  http.get<{ list: HandoverDto[] }>('/v1/handovers', {
    params: { page, pageSize },
  });
export const fetchHandover = (id: string) => http.get<{ items: HandoverDetailItem[] }>(`/v1/handovers/${id}`);
export const createHandover = (input: CreateHandoverRequest) => http.post('/v1/handovers', input);
