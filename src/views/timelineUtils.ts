import type { MealRecord } from '../types';

export interface DayGroup {
  dateKey: string;
  meals: MealRecord[];
}

/** 把一个月的记录按日期分组，日期与餐次均倒序。 */
export function groupByDate(meals: MealRecord[]): DayGroup[] {
  const byDate = new Map<string, MealRecord[]>();
  for (const meal of meals) {
    const list = byDate.get(meal.dateKey) ?? [];
    list.push(meal);
    byDate.set(meal.dateKey, list);
  }
  return [...byDate.entries()]
    .map(([dateKey, list]) => ({ dateKey, meals: list.sort((a, b) => b.eatenAt.localeCompare(a.eatenAt)) }))
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
}

function toDateKey(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 日期标题：今天、昨天或原始日期键。 */
export function dateLabel(dateKey: string, today = new Date()): string {
  if (dateKey === toDateKey(today)) return '今天';
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (dateKey === toDateKey(yesterday)) return '昨天';
  return dateKey;
}
