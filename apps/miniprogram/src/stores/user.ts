import { defineStore } from 'pinia';
import { getMe, wechatLogin } from '@/api/auth';
import { STORAGE_KEYS } from '@/config';
import type { UserProfile } from '@/types';

function getDevId(): string {
  let id = uni.getStorageSync(STORAGE_KEYS.devId) as string;
  if (!id) {
    id = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    uni.setStorageSync(STORAGE_KEYS.devId, id);
  }
  return id;
}

function wxLogin(): Promise<string> {
  return new Promise((resolve) => {
    uni.login({
      provider: 'weixin',
      success: (res: any) => resolve(res.code || 'devcode'),
      fail: () => resolve('devcode'),
    });
  });
}

export const useUserStore = defineStore('user', {
  state: () => ({
    token: (uni.getStorageSync(STORAGE_KEYS.token) as string) || '',
    profile: null as UserProfile | null,
    logging: false,
  }),

  getters: {
    nickname: (state) => state.profile?.nickname || '家人',
    avatar: (state) => state.profile?.avatarUrl || '',
  },

  actions: {
    async login() {
      if (this.logging) return;
      this.logging = true;
      try {
        const code = await wxLogin();
        const res = await wechatLogin({ code, devId: getDevId() });
        this.token = res.token;
        this.profile = res.user;
        uni.setStorageSync(STORAGE_KEYS.token, res.token);
      } finally {
        this.logging = false;
      }
    },

    async ensureLogin() {
      if (this.token && this.profile) return;
      if (this.token) {
        try {
          this.profile = await getMe();
          return;
        } catch {
          this.token = '';
        }
      }
      await this.login();
    },

    setProfile(profile: UserProfile) {
      this.profile = profile;
    },

    logout() {
      this.token = '';
      this.profile = null;
      uni.removeStorageSync(STORAGE_KEYS.token);
      uni.removeStorageSync(STORAGE_KEYS.familyId);
    },
  },
});
