import type { CaregiverDto } from '@carelink/shared-types';
import { http } from './index';

export interface ElderOverviewItem {
  elderId: string;
  elderName: string;
  bedLabel: string | null;
  careLevel: number;
  monitorStatus: 'NORMAL' | 'PENDING_CHECK' | 'OFFLINE_UNKNOWN';
  deviceNo: string | null;
  deviceOnlineStatus: string | null;
  pendingEventCount: number;
}

export const fetchCaregivers = () => http.get<CaregiverDto[]>('/v1/caregivers');
export const fetchEldersOverview = () => http.get<{ list: ElderOverviewItem[] }>('/v1/caregivers/me/elders-overview');
