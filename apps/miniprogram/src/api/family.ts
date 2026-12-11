import { http } from './request';
import type { FamilyDetail, HomeData } from '@/types';

/** 获取或创建当前用户的个人菜谱空间 */
export function ensurePersonalWorkspace() {
  return http.post<FamilyDetail>('/families/personal');
}

export function getFamily(familyId: string) {
  return http.get<FamilyDetail>(`/families/${familyId}`);
}

export function getHome(familyId: string) {
  return http.get<HomeData>(`/families/${familyId}/home`);
}