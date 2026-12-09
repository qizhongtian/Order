import { http } from './request';
import type { MealCardItem, MealDetail, MealSummary, PageResult } from '@/types';

export function listMeals(
  familyId: string,
  params: { status?: string; page?: number; pageSize?: number },
) {
  return http.get<PageResult<MealCardItem>>(`/families/${familyId}/meals`, params);
}

export function createMeal(familyId: string, payload: Record<string, any>) {
  return http.post<MealDetail>(`/families/${familyId}/meals`, payload);
}

export function copyMeal(familyId: string, sourceMealId: string) {
  return http.post<MealDetail>(`/families/${familyId}/meals/from/${sourceMealId}`);
}

export function getMeal(mealId: string) {
  return http.get<MealDetail>(`/meals/${mealId}`);
}

export function updateMeal(mealId: string, payload: Record<string, any>) {
  return http.patch<MealDetail>(`/meals/${mealId}`, payload);
}

export function publishMeal(mealId: string) {
  return http.post(`/meals/${mealId}/publish`);
}

export function closeMeal(mealId: string) {
  return http.post(`/meals/${mealId}/close`);
}

export function cancelMeal(mealId: string, reason?: string) {
  return http.post(`/meals/${mealId}/cancel`, { reason });
}

export function completeMeal(mealId: string) {
  return http.post(`/meals/${mealId}/complete`);
}

export function addMealDishes(mealId: string, dishIds: string[]) {
  return http.post<MealDetail>(`/meals/${mealId}/dishes`, { dishIds });
}

export function removeMealDish(mealId: string, dishId: string) {
  return http.delete(`/meals/${mealId}/dishes/${dishId}`);
}

export function putSelections(
  mealId: string,
  items: { dishId: string; quantity: number; note?: string }[],
  targetUserId?: string,
) {
  return http.put(`/meals/${mealId}/selections`, { items, targetUserId });
}

export function getSelections(mealId: string) {
  return http.get(`/meals/${mealId}/selections`);
}

export function getMySelections(mealId: string) {
  return http.get<{ dishId: string; dishName: string; quantity: number; note: string | null }[]>(
    `/meals/${mealId}/my-selections`,
  );
}

export function getSummary(mealId: string) {
  return http.get<MealSummary>(`/meals/${mealId}/summary`);
}

export function confirmMeal(
  mealId: string,
  payload: { adjustments?: { dishId: string; finalQuantity: number }[]; force?: boolean },
) {
  return http.post<MealSummary>(`/meals/${mealId}/confirm`, payload);
}

export function getSnapshots(mealId: string) {
  return http.get(`/meals/${mealId}/snapshots`);
}

export function myMeals(type: 'joined' | 'created', params?: { page?: number; pageSize?: number }) {
  return http.get<PageResult<MealCardItem>>('/me/meals', { type, ...params });
}
