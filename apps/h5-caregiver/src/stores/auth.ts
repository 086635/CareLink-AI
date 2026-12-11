import { defineStore } from 'pinia';
import type { MeResponse } from '@carelink/shared-types';
import { fetchCurrentUser, signIn, signOut } from '@/api/auth';

const TOKEN_KEY = 'carelink_h5_token';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem(TOKEN_KEY) as string | null,
    user: null as MeResponse | null,
  }),
  getters: {
    isLoggedIn: (state) => state.token != null,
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
        this.clear();
      }
    },
    clear() {
      this.token = null;
      this.user = null;
      localStorage.removeItem(TOKEN_KEY);
    },
  },
});