import type { AiReportDto, ElderPatternDto } from '@carelink/shared-types';
import { http } from './index';

export const fetchElderPatterns = (id: string, days: number) =>
  http.get<ElderPatternDto>(`/v1/ai/elders/${id}/patterns`, {
    params: { days },
  });
export const createElderReport = (id: string, days: number) =>
  http.post<AiReportDto>(`/v1/ai/elders/${id}/reports`, { days });
