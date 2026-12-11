import { defineStore } from 'pinia';
import { ensurePersonalWorkspace, getFamily } from '@/api/family';
import { STORAGE_KEYS } from '@/config';
import type { FamilyDetail } from '@/types';

export const useFamilyStore = defineStore('family', {
  state: () => ({
    currentId: (uni.getStorageSync(STORAGE_KEYS.familyId) as string) || '',
    current: null as FamilyDetail | null,
    loaded: false,
  }),

  getters: {
    hasFamily: (state) => !!state.currentId,
    isAdmin: () => true,
    isOwner: () => true,
    currentName: (state) => state.current?.name || '我的菜谱',
  },

  actions: {
    async loadCurrent() {
      if (!this.currentId) return null;
      this.current = await getFamily(this.currentId);
      return this.current;
    },

    /** 登录后自动获取或创建个人菜谱空间 */
    async ensure() {
      this.current = await ensurePersonalWorkspace();
      this.currentId = this.current.id;
      uni.setStorageSync(STORAGE_KEYS.familyId, this.currentId);
      this.loaded = true;
      return true;
    },

    reset() {
      this.currentId = '';
      this.current = null;
      this.loaded = false;
    },
  },
});