import { http } from './index';

export interface CareRule {
  id: string;
  ruleKey: string;
  description: string | null;
  ruleValue: Record<string, unknown>;
}

export const fetchRules = () => http.get<CareRule[]>('/v1/rules');
export const updateRule = (id: string, ruleValue: Record<string, unknown>) =>
  http.put(`/v1/rules/${id}`, { ruleValue });
export const fetchAuditLogs = (params: { page: number; pageSize: number; objectType?: string }) =>
  http.get<{ list: Record<string, unknown>[]; total: number }>('/v1/audit-logs', { params });
