import { http } from './request';
import type { Category, DishCardItem, DishDetail, PageResult } from '@/types';

export function listCategories(familyId: string) {
  return http.get<Category[]>(`/families/${familyId}/categories`);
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

export function recommendDishes(familyId: string) {
  return http.get<DishCardItem[]>(`/families/${familyId}/dishes/recommend`);
}

export function recentDishes(familyId: string) {
  return http.get<DishCardItem[]>(`/families/${familyId}/dishes/recent`);
}