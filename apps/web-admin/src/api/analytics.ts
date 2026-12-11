import { http } from './index';

export interface DashboardEvent {
  id: string;
  eventType: string;
  status: string;
  elderId: string | null;
  triggeredAt: string;
  simulated: boolean;
}

export interface DashboardData {
  inCareElders: number;
  onlineDevices: number;
  totalDevices: number;
  pendingTasks: number;
  timeoutTasks: number;
  bedStatus: { free: number; occupied: number };
  recentEvents: DashboardEvent[];
}

export interface EventStats {
  pending: number;
  completed: number;
  falseAlarm: number;
  timeout: number;
  total: number;
}
export interface ResponseTimeStats {
  avgMinutes: number | null;
  p50Minutes: number | null;
  p90Minutes: number | null;
  samples: number;
}
export interface CompletionRateStats {
  completed: number;
  cancelled: number;
  open: number;
  completionRate: number;
}

export const fetchDashboard = () => http.get<DashboardData>('/v1/analytics/dashboard');

export function fetchOperationStats(params: { simulated?: string }) {
  return Promise.all([
    http.get<EventStats>('/v1/analytics/events', { params }),
    http.get<ResponseTimeStats>('/v1/analytics/response-time', { params }),
    http.get<CompletionRateStats>('/v1/analytics/completion-rate', { params }),
  ]);
}
