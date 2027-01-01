import { useEffect, useRef, useState } from 'react';
import { createMealRepository } from '../db/mealRepository';
import type { MealRecord } from '../types';
import { MealRow } from './MealRow';
import { dateLabel } from './timelineUtils';
import {
  buildHeatmapGrid,
  monthLabels,
  type HeatCell,
  type HeatLevel,
} from './heatmap/heatmapGrid';

export interface HeatmapViewProps {
  onEdit: (mealId: string) => void;
  onOpenImage: (imageKeys: string[], index: number) => void;
  /** 每次变化时自增，用于触发重新加载。 */
  refreshKey: number;
}

interface DayMeals {
  dateKey: string;
  meals: MealRecord[];
}

/** 左侧星期标签，只标一、三、五。 */
const WEEKDAY_LABELS = ['一', '', '三', '', '五', '', ''];
const LEVEL_BG: Record<HeatLevel, string> = {
  0: 'bg-heat-0',
  1: 'bg-heat-1',
  2: 'bg-heat-2',
  3: 'bg-heat-3',
};

function toDateKey(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function HeatmapView({ onEdit, onOpenImage, refreshKey }: HeatmapViewProps) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [dayMeals, setDayMeals] = useState<DayMeals | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const todayKey = toDateKey(new Date());
  const weekCount = buildHeatmapGrid(counts).length;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const repo = await createMealRepository();
      const next = await repo.getHeatmapCounts();
      if (cancelled) return;
      setCounts(next);
      // 选中的日期已无记录时收起
      setSelected((s) => (s && next[s] ? s : null));
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    (async () => {
      const repo = await createMealRepository();
      const meals = await repo.listMealsByDate(selected);
      if (!cancelled) setDayMeals({ dateKey: selected, meals });
    })();
    return () => {
      cancelled = true;
    };
  }, [selected, refreshKey]);

  /** 网格跨度变化时重新定位到最近的月份。 */
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [weekCount]);

  const weeks = buildHeatmapGrid(counts);
  const labels = monthLabels(weeks);
  const meals = selected && dayMeals?.dateKey === selected ? dayMeals.meals : [];

  function toggle(cell: HeatCell) {
    setSelected((s) => (s === cell.dateKey ? null : cell.dateKey));
  }

  return (
    <div className="px-4 pt-2">
      <div ref={scrollRef} data-testid="heat-scroll" className="heat-scroll overflow-x-auto">
        <div className="heat-grid inline-block min-w-full">
          <div className="ml-6 flex gap-(--heat-gap)">
            {labels.map((label, i) => (
              <div
                key={i}
                className="h-3 w-(--heat-cell) shrink-0 text-[10px] leading-none whitespace-nowrap text-text-tertiary"
              >
                {label}
              </div>
            ))}
          </div>

          <div className="mt-1 flex gap-1.5">
            <div className="flex w-[18px] shrink-0 flex-col gap-(--heat-gap) text-[10px] leading-none text-text-tertiary">
              {WEEKDAY_LABELS.map((label, i) => (
                <div key={i} className="flex h-(--heat-cell) items-center">
                  {label}
                </div>
              ))}
            </div>

            <div className="flex gap-(--heat-gap)">
              {weeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-(--heat-gap)">
                  {week.days.map((cell) => (
                    <HeatCellView
                      key={cell.dateKey}
                      cell={cell}
                      todayKey={todayKey}
                      selected={cell.dateKey === selected}
                      onSelect={() => toggle(cell)}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {selected && (
        <section className="pb-4">
          <h3 className="pb-2 pt-4 text-sm font-semibold text-text-tertiary">{dateLabel(selected)}</h3>
          <ul className="overflow-hidden rounded-[16px] bg-surface">
            {meals.map((m) => (
              <MealRow key={m.id} meal={m} onEdit={onEdit} onOpenImage={onOpenImage} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

interface HeatCellViewProps {
  cell: HeatCell;
  todayKey: string;
  selected: boolean;
  onSelect: () => void;
}

/** 单个格子。只有有记录且不在未来的日期可点击。 */
function HeatCellView({ cell, todayKey, selected, onSelect }: HeatCellViewProps) {
  const clickable = cell.count > 0 && cell.dateKey <= todayKey;
  const className = `${LEVEL_BG[cell.level]} h-(--heat-cell) w-(--heat-cell) shrink-0 rounded-[3px]`;

  if (!clickable) {
    return <div aria-hidden="true" data-date={cell.dateKey} data-level={cell.level} className={className} />;
  }

  return (
    <button
      type="button"
      data-date={cell.dateKey}
      data-level={cell.level}
      aria-label={`${cell.dateKey}，${cell.count} 餐`}
      aria-pressed={selected}
      className={`${className} cursor-pointer outline-solid outline-1 outline-offset-1 outline-text ${
        selected ? 'outline' : 'outline-transparent'
      }`}
      onClick={onSelect}
    />
  );
}
