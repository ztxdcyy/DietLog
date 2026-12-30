import type { MealType } from '../types';

/** 按本地时间给出默认餐次。 */
export function defaultMealType(now: Date = new Date()): MealType {
  const minutes = now.getHours() * 60 + now.getMinutes();
  if (minutes >= 5 * 60 && minutes < 10 * 60 + 30) return 'breakfast';
  if (minutes >= 10 * 60 + 30 && minutes < 14 * 60) return 'lunch';
  if (minutes >= 14 * 60 && minutes < 17 * 60) return 'snack';
  return 'dinner';
}
