import type { ElderDto, CreateElderRequest, UpdateElderRequest } from '@carelink/shared-types';
import { http } from './index';

export const fetchElders = (keyword?: string) => http.get<ElderDto[]>('/v1/elders', { params: { keyword } });
export const fetchElder = (id: string) => http.get<ElderDto>(`/v1/elders/${id}`);
export const createElder = (input: CreateElderRequest) => http.post('/v1/elders', input);
export const updateElder = (id: string, input: UpdateElderRequest) => http.put(`/v1/elders/${id}`, input);
