import type { CareRecordDto, QuickChangeRequest, QuickChangeResponse } from '@carelink/shared-types';
import { http } from './index';

export const recordQuickChange = (input: QuickChangeRequest) =>
  http.post<QuickChangeResponse>('/v1/records/quick-change', input);
export const fetchMyRecords = (page: number, pageSize: number) =>
  http.get<{ list: CareRecordDto[]; total: number }>('/v1/records', {
    params: { executorId: 'me', page, pageSize },
  });
