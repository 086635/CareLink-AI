import { defineStore } from 'pinia';
import type { MeResponse } from '@carelink/shared-types';
import { UserRole } from '@carelink/shared-types';
import { fetchCurrentUser, signIn, signOut } from '@/api/auth';

const TOKEN_KEY = 'carelink_admin_token';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem(TOKEN_KEY) as string | null,
    user: null as MeResponse | null,
  }),
  getters: {
    isLoggedIn: (state) => state.token != null,
    role: (state) => state.user?.role ?? null,
    isAdmin: (state) => state.user?.role === UserRole.ADM,
  },
  actions: {
    async login(account: string, password: string) {
      const res = await signIn({ account, password });
      this.token = res.data.accessToken;
      localStorage.setItem(TOKEN_KEY, res.data.accessToken);
      try {
        await this.fetchMe();
      } catch (cause) {
        this.clear();
        throw cause;
      }
    },
    async fetchMe() {
      const res = await fetchCurrentUser();
      this.user = res.data;
    },
    async logout() {
      try {
        await signOut();
      } finally {
        this.token = null;
        this.user = null;
        localStorage.removeItem(TOKEN_KEY);
      }
    },
    clear() {
      this.token = null;
      this.user = null;
      localStorage.removeItem(TOKEN_KEY);
    },
  },
});