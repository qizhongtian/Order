import { defineStore } from 'pinia';
import { getFamily, getMembers, listFamilies } from '@/api/family';
import { STORAGE_KEYS } from '@/config';
import type { FamilyBrief, FamilyDetail, MemberItem } from '@/types';

export const useFamilyStore = defineStore('family', {
  state: () => ({
    families: [] as FamilyBrief[],
    currentId: (uni.getStorageSync(STORAGE_KEYS.familyId) as string) || '',
    current: null as FamilyDetail | null,
    members: [] as MemberItem[],
    loaded: false,
  }),

  getters: {
    hasFamily: (state) => state.families.length > 0,
    isAdmin: (state) => ['OWNER', 'ADMIN'].includes(state.current?.myRole || ''),
    isOwner: (state) => state.current?.myRole === 'OWNER',
    currentName: (state) => state.current?.name || '我的家庭',
  },

  actions: {
    async loadFamilies() {
      this.families = await listFamilies();
      if (this.families.length === 0) {
        this.currentId = '';
        this.current = null;
        uni.removeStorageSync(STORAGE_KEYS.familyId);
        return this.families;
      }
      const exists = this.families.some((f) => f.id === this.currentId);
      if (!exists) {
        this.currentId = this.families[0].id;
        uni.setStorageSync(STORAGE_KEYS.familyId, this.currentId);
      }
      return this.families;
    },

    async loadCurrent() {
      if (!this.currentId) return null;
      this.current = await getFamily(this.currentId);
      return this.current;
    },

    async loadMembers() {
      if (!this.currentId) return [];
      this.members = await getMembers(this.currentId);
      return this.members;
    },

    async switchTo(familyId: string) {
      this.currentId = familyId;
      uni.setStorageSync(STORAGE_KEYS.familyId, familyId);
      this.current = null;
      this.members = [];
      await this.loadCurrent();
      await this.loadMembers();
    },

    /** 登录后确保有可用家庭，返回是否已有家庭 */
    async ensure(): Promise<boolean> {
      await this.loadFamilies();
      if (!this.families.length) return false;
      await this.loadCurrent();
      await this.loadMembers();
      this.loaded = true;
      return true;
    },

    reset() {
      this.families = [];
      this.currentId = '';
      this.current = null;
      this.members = [];
      this.loaded = false;
    },
  },
});
