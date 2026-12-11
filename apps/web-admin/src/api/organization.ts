import type {
  CaregiverDto,
  CreateCaregiverRequest,
  LocationDto,
  OrgDto,
  UpdateCaregiverRequest,
  UpdateOrgRequest,
} from '@carelink/shared-types';
import { http } from './index';

type Bed = { id: string; label: string; bedStatus: string; elderId: string | null };

export const fetchOrganization = () => http.get<OrgDto>('/v1/orgs/me');
export const updateOrganization = (id: string, input: UpdateOrgRequest) => http.put(`/v1/orgs/${id}`, input);

export const fetchLocationTree = () => http.get<LocationDto[]>('/v1/locations/tree');
export const fetchBeds = () => http.get<Bed[]>('/v1/locations/beds');
export const createLocation = (input: { parentId?: string; level: string; name: string }) =>
  http.post('/v1/locations', input);
export const renameLocation = (id: string, name: string) => http.put(`/v1/locations/${id}`, { name });

export const fetchCaregivers = () => http.get<CaregiverDto[]>('/v1/caregivers');
export const createCaregiver = (input: CreateCaregiverRequest) => http.post('/v1/caregivers', input);
export const updateCaregiver = (id: string, input: UpdateCaregiverRequest) => http.put(`/v1/caregivers/${id}`, input);
export const updateCaregiverDuty = (id: string, onDuty: boolean) => http.put(`/v1/caregivers/${id}/duty`, { onDuty });
