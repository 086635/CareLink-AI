import type { DeviceDto } from '@carelink/shared-types';
import { http } from './index';

type DeviceInput = { deviceNo: string; deviceType: string; source: 'REAL' | 'SIMULATED' };
type Binding = { id: string; elderName: string; startedAt: string; endedAt: string | null; active: boolean };

export const fetchDevices = () => http.get<DeviceDto[]>('/v1/devices');
export const createDevice = (input: DeviceInput) => http.post<{ deviceKey: string }>('/v1/devices', input);
export const fetchDeviceBindings = (id: string) => http.get<Binding[]>(`/v1/devices/${id}/bindings`);
export const bindDevice = (id: string, elderId: string) => http.post(`/v1/devices/${id}/bindings`, { elderId });
export const unbindDevice = (id: string, bindingId: string) => http.put(`/v1/devices/${id}/bindings/${bindingId}`);

export const fetchRunningScripts = () =>
  http.get<{ deviceId: string; script: string }[]>('/v1/simulator/devices/running');
export const createSimulatedDevice = () =>
  http.post<{ device: { deviceNo: string }; deviceKey: string }>('/v1/simulator/devices', {});
export const startDeviceScript = (id: string, script: string) =>
  http.post(`/v1/simulator/devices/${id}/scripts`, { script });
export const stopDeviceScript = (id: string) => http.post(`/v1/simulator/devices/${id}/scripts/stop`);
