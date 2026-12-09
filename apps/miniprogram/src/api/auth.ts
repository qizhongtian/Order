import { http } from './request';
import type { UserProfile } from '@/types';

export function wechatLogin(payload: {
  code: string;
  devId?: string;
  nickname?: string;
  avatarUrl?: string;
}) {
  return http.post<{ token: string; user: UserProfile }>('/auth/wechat-login', payload, {
    silent: true,
  });
}

export function getMe() {
  return http.get<UserProfile>('/users/me');
}

export function updateMe(payload: { nickname?: string; avatarUrl?: string }) {
  return http.patch<UserProfile>('/users/me', payload);
}
