import type { CareRecordDto, QuickChangeRequest, QuickChangeResponse } from '@carelink/shared-types';
import { http } from './index';

export const fetchElderRecords = (elderId: string, range?: { from: string; to: string }) =>
  http.get<{ list: CareRecordDto[] }>('/v1/records', {
    params: { elderId, ...range, page: 1, pageSize: 100 },
  });
export const recordQuickChange = (input: QuickChangeRequest) =>
  http.post<QuickChangeResponse>('/v1/records/quick-change', input);
