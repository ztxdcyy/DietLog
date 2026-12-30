import { useEffect, useState } from 'react';
import { MEAL_TYPE_LABELS, type MealRecord } from '../types';

export interface TimelineViewProps {
  onEdit: (mealId: string) => void;
  /** 每次变化时自增，用于触发重新加载。 */
  refreshKey: number;
}

interface DayGroup {
  dateKey: string;
  meals: MealRecord[];
}

function timeOf(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function labelOf(dateKey: string): string {
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  if (dateKey === todayKey) return '今天';
  return dateKey;
}

export function TimelineView({ onEdit, refreshKey }: TimelineViewProps) {
  const [groups, setGroups] = useState<DayGroup[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const db = (await import('../db/schema')).openDietLogDB();
      const all = await (await db).getAll('meals');
      const visible = all.filter((m) => m.deletedAt === null);
      const byDate = new Map<string, MealRecord[]>();
      for (const m of visible) {
        const list = byDate.get(m.dateKey) ?? [];
        list.push(m);
        byDate.set(m.dateKey, list);
      }
      const next: DayGroup[] = [...byDate.entries()]
        .map(([dateKey, meals]) => ({ dateKey, meals: meals.sort((a, b) => b.eatenAt.localeCompare(a.eatenAt)) }))
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
      if (!cancelled) setGroups(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  if (groups.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-8 text-center">
        <p className="text-base text-text-secondary">还没有饮食记录</p>
        <p className="mt-2 text-sm text-text-tertiary">点击下方 + 记录今天吃了什么</p>
      </div>
    );
  }

  return (
    <div className="px-4 pb-4">
      {groups.map((g) => (
        <section key={g.dateKey}>
          <h3 className="pb-2 pt-4 text-sm font-semibold text-text-tertiary">{labelOf(g.dateKey)}</h3>
          <ul className="overflow-hidden rounded-[16px] bg-surface">
            {g.meals.map((m) => (
              <li key={m.id} className="border-b border-separator last:border-b-0">
                <button
                  type="button"
                  className="flex w-full items-center px-4 py-3 text-left active:bg-surface-muted"
                  onClick={() => onEdit(m.id)}
                >
                  <span className="w-12 shrink-0 text-sm text-accent">{MEAL_TYPE_LABELS[m.mealType]}</span>
                  <span className="w-12 shrink-0 text-sm text-text-tertiary">{timeOf(m.eatenAt)}</span>
                  <span className="min-w-0 flex-1 truncate text-base text-text">{m.note || '（无备注）'}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
