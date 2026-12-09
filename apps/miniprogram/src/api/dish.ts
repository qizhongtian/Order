import { UPLOAD_URL, STORAGE_KEYS } from '@/config';
import { http } from './request';
import type { Category, DishCardItem, DishDetail, PageResult } from '@/types';

export function listCategories(familyId: string) {
  return http.get<Category[]>(`/families/${familyId}/categories`);
}

export function createCategory(
  familyId: string,
  payload: { name: string; icon?: string; color?: string },
) {
  return http.post<Category>(`/families/${familyId}/categories`, payload);
}

export function updateCategory(
  categoryId: string,
  payload: { name?: string; icon?: string; color?: string; enabled?: boolean; sortOrder?: number },
) {
  return http.patch(`/categories/${categoryId}`, payload);
}

export function deleteCategory(categoryId: string) {
  return http.delete(`/categories/${categoryId}`);
}

export function sortCategories(familyId: string, ids: string[]) {
  return http.post(`/families/${familyId}/categories/sort`, { ids });
}

export function listDishes(
  familyId: string,
  params: {
    page?: number;
    pageSize?: number;
    keyword?: string;
    categoryId?: string;
    dishType?: string;
    spicyLevel?: string;
    sort?: string;
  },
) {
  return http.get<PageResult<DishCardItem>>(`/families/${familyId}/dishes`, params);
}

export function getDish(dishId: string) {
  return http.get<DishDetail>(`/dishes/${dishId}`);
}

export function createDish(familyId: string, payload: Record<string, any>) {
  return http.post(`/families/${familyId}/dishes`, payload);
}

export function updateDish(dishId: string, payload: Record<string, any>) {
  return http.patch(`/dishes/${dishId}`, payload);
}

export function deleteDish(dishId: string) {
  return http.delete(`/dishes/${dishId}`);
}

export function recommendDishes(familyId: string) {
  return http.get<DishCardItem[]>(`/families/${familyId}/dishes/recommend`);
}

export function recentDishes(familyId: string) {
  return http.get<DishCardItem[]>(`/families/${familyId}/dishes/recent`);
}

/** 上传图片，返回可访问 URL */
export function uploadImage(filePath: string): Promise<{ url: string }> {
  const token = uni.getStorageSync(STORAGE_KEYS.token);
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: UPLOAD_URL,
      filePath,
      name: 'file',
      header: token ? { Authorization: `Bearer ${token}` } : {},
      success: (res) => {
        try {
          const body = JSON.parse(res.data);
          if (body.code === 'SUCCESS') resolve(body.data);
          else reject(new Error(body.message || '上传失败'));
        } catch {
          reject(new Error('上传失败，请重试'));
        }
      },
      fail: () => reject(new Error('图片上传失败，请检查网络')),
    });
  });
}
