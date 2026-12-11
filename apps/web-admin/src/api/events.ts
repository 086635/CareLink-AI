import type { CareEventDto } from '@carelink/shared-types';
import { http } from './index';

export interface EventRow extends Omit<CareEventDto, 'triggerEvidence'> {
  deviceNo: string;
  falseAlarmReason: string | null;
  triggerEvidence: Record<string, unknown> | null;
  transitionLogs: {
    id: string;
    fromStatus: string | null;
    toStatus: string;
    reason: string | null;
    createdAt: string;
  }[];
}

export const fetchEvents = (params: { status: string; eventType?: string; page: number; pageSize: number }) =>
  http.get<{ list: EventRow[] }>('/v1/events', { params });
export const fetchEvent = (id: string) => http.get<EventRow>(`/v1/events/${id}`);
export const confirmFalseAlarm = (id: string, reason: string) => http.post(`/v1/events/${id}/false-alarm`, { reason });
