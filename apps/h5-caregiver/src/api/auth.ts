import type { LoginRequest, LoginResponse, MeResponse } from '@carelink/shared-types';
import { http } from './index';

export const signIn = (input: LoginRequest) => http.post<LoginResponse>('/v1/auth/login', input);
export const fetchCurrentUser = () => http.get<MeResponse>('/v1/auth/me');
export const signOut = () => http.post('/v1/auth/logout');
