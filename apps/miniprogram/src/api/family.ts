import { http } from './request';
import type { FamilyBrief, FamilyDetail, HomeData, MemberItem } from '@/types';

export function createFamily(payload: { name: string; avatarUrl?: string }) {
  return http.post<{ id: string; name: string; role: string }>('/families', payload);
}

export function listFamilies() {
  return http.get<FamilyBrief[]>('/families');
}

export function getFamily(familyId: string) {
  return http.get<FamilyDetail>(`/families/${familyId}`);
}

export function updateFamily(
  familyId: string,
  payload: { name?: string; avatarUrl?: string; announcement?: string },
) {
  return http.patch(`/families/${familyId}`, payload);
}

export function getMembers(familyId: string) {
  return http.get<MemberItem[]>(`/families/${familyId}/members`);
}

export function createInvite(familyId: string) {
  return http.post<{ code: string; expiresAt: string; maxUses: number; qrCodeDataUrl?: string }>(
    `/families/${familyId}/invites`,
  );
}

export function joinFamily(code: string) {
  return http.post<{ familyId: string; name: string; alreadyJoined: boolean }>('/families/join', {
    code,
  });
}

export function updateMember(familyId: string, memberId: string, role: string) {
  return http.patch(`/families/${familyId}/members/${memberId}`, { role });
}

export function removeMember(familyId: string, memberId: string) {
  return http.delete(`/families/${familyId}/members/${memberId}`);
}

export function transferOwner(familyId: string, memberId: string) {
  return http.post(`/families/${familyId}/transfer-owner`, { memberId });
}

export function getHome(familyId: string) {
  return http.get<HomeData>(`/families/${familyId}/home`);
}
