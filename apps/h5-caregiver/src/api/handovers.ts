import type { AiReportDto, CreateHandoverRequest } from '@carelink/shared-types';
import { http } from './index';

export const createHandover = (input: CreateHandoverRequest) => http.post('/v1/handovers', input);
export const createHandoverSummary = (range: { shiftFrom: string; shiftTo: string }) =>
  http.post<AiReportDto>('/v1/ai/handover-summaries', range);
