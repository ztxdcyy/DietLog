import { useEffect, useRef, useState } from 'react';
import { createMealRepository } from '../db/mealRepository';
import { MealRow } from './MealRow';
import { dateLabel, groupByDate, type DayGroup } from './timelineUtils';

export interface TimelineViewProps {
  onEdit: (mealId: string) => void;
  onOpenImage: (imageKeys: string[], index: number) => void;
  /** 每次变化时自增，用于触发重新加载。 */
  refreshKey: number;
}

interface TimelineState {
  /** 有记录的月份键，倒序。 */
  months: string[];
  /** 已加载的月份数。 */
  loaded: number;
  groups: DayGroup[];
}

const EMPTY: TimelineState = { months: [], loaded: 0, groups: [] };

export function TimelineView({ onEdit, onOpenImage, refreshKey }: TimelineViewProps) {
  const [state, setState] = useState<TimelineState>(EMPTY);
  const sentinelRef = useRef<HTMLDivElement>(null);

  /** 读取月份列表，并加载最近的 1 个或 loaded 个的月份记录。 */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const repo = await createMealRepository();
      const months = await repo.listMonths();
      const target = Math.min(Math.max(state.loaded, 1), months.length);
      const fetched = await Promise.all(months.slice(0, target).map((m) => repo.listMealsByMonth(m)));
      if (cancelled) return;
      const groups = fetched.flatMap((meals) => groupByDate(meals));
      setState({ months, loaded: target, groups });
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey, state.loaded]);

  const exhausted = state.loaded >= state.months.length;

  /** 哨兵进入视口时加载下一个月。 */
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setState((prev) => (prev.loaded < prev.months.length ? { ...prev, loaded: prev.loaded + 1 } : prev));
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [exhausted]);

  if (state.months.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-8 text-center">
        <p className="text-base text-text-secondary">还没有饮食记录</p>
        <p className="mt-2 text-sm text-text-tertiary">点击下方 + 记录今天吃了什么</p>
      </div>
    );
  }

  return (
    <div className="px-4 pb-4">
      {state.groups.map((g) => (
        <section key={g.dateKey}>
          <h3 className="pb-2 pt-4 text-sm font-semibold text-text-tertiary">{dateLabel(g.dateKey)}</h3>
          <ul className="overflow-hidden rounded-[16px] bg-surface">
            {g.meals.map((m) => (
              <MealRow key={m.id} meal={m} onEdit={onEdit} onOpenImage={onOpenImage} />
            ))}
          </ul>
        </section>
      ))}
      <div ref={sentinelRef} aria-hidden="true" className="h-px" />
    </div>
  );
}
