import { useEffect, useState } from 'react';
import { createMealRepository } from '../db/mealRepository';
import type { MealRecord } from '../types';
import { MealRow } from './MealRow';
import { dateLabel } from './timelineUtils';
import {
  buildMonthGrid,
  buildYearOverview,
  earliestRecordedDate,
  monthKeyOf,
  monthLabels,
  todayKeyOf,
  type HeatCell,
  type HeatLevel,
} from './heatmap/heatmapGrid';

export interface HeatmapViewProps {
  /** 每次变化时自增，用于触发重新加载。 */
  refreshKey: number;
  onEdit: (mealId: string) => void;
  onOpenImage: (imageKeys: string[], index: number) => void;
}

const LEVEL_BG: Record<HeatLevel, string> = {
  0: 'bg-heat-0',
  1: 'bg-heat-1',
  2: 'bg-heat-2',
  3: 'bg-heat-3',
};

/** 月历左侧的星期标签，只标一、三、五。 */
const WEEKDAY_LABELS = ['一', '', '三', '', '五', '', ''];
/** 月历中每月格子的行高，保证点击区域不小于 44pt。 */
const DAY_ROW_HEIGHT = 52;

export function HeatmapView({ refreshKey, onEdit, onOpenImage }: HeatmapViewProps) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [dayMeals, setDayMeals] = useState<MealRecord[]>([]);

  const today = new Date();
  const todayKey = todayKeyOf(today);
  const earliest = earliestRecordedDate(counts);

  /** 月历当前显示的月份。 */
  const [view, setView] = useState(() => ({ year: today.getFullYear(), month: today.getMonth() + 1 }));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const repo = await createMealRepository();
      const next = await repo.getHeatmapCounts();
      if (cancelled) return;
      setCounts(next);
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
      const list = await repo.listMealsByDate(selected);
      if (!cancelled) setDayMeals(list);
    })();
    return () => {
      cancelled = true;
    };
  }, [selected, refreshKey]);

  const overview = buildYearOverview(counts, today);
  const labels = monthLabels(overview);
  const weeks = buildMonthGrid(view.year, view.month, counts, today);

  function shiftMonth(delta: number) {
    setView((v) => {
      const d = new Date(v.year, v.month - 1 + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() + 1 };
    });
  }

  /** 左箭头：到达有记录的最早月份后不可用。 */
  const canGoPrev = earliest === null || monthKeyOf(view.year, view.month) > earliest.slice(0, 7);
  /** 右箭头：到达当月后不可用。 */
  const canGoNext = view.year < today.getFullYear() || view.month < today.getMonth() + 1;

  function select(cell: HeatCell) {
    setSelected((s) => {
      if (s === cell.dateKey) {
        setDayMeals([]);
        return null;
      }
      return cell.dateKey;
    });
  }

  return (
    <div className="h-full overflow-y-auto pb-4">
      <section aria-label="全年概览" className="px-4 pt-2" data-testid="year-overview">
        <YearOverview weeks={overview} labels={labels} />
      </section>

      <section aria-label="月历" className="px-4 pt-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label="上一个月"
            className="flex h-11 w-11 items-center justify-center rounded-full text-lg text-text-secondary active:opacity-60 disabled:opacity-30"
            disabled={!canGoPrev}
            onClick={() => shiftMonth(-1)}
          >
            ‹
          </button>
          <h3 className="text-base font-semibold" data-testid="month-title">
            {view.year}年{view.month}月
          </h3>
          <button
            type="button"
            aria-label="下个月"
            className="flex h-11 w-11 items-center justify-center rounded-full text-lg text-text-secondary active:opacity-60 disabled:opacity-30"
            disabled={!canGoNext}
            onClick={() => shiftMonth(1)}
          >
            ›
          </button>
        </div>

        <div className="mt-2 grid grid-cols-7 text-center text-xs text-text-tertiary">
          {WEEKDAY_LABELS.map((label, i) => (
            <div key={i} className="py-1">
              {label}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1" data-testid="month-grid">
          {weeks.flatMap((week) =>
            week.days.map((cell) => (
              <DayCell
                key={cell.dateKey}
                cell={cell}
                inMonth={Number(cell.dateKey.slice(5, 7)) === view.month}
                todayKey={todayKey}
                selected={cell.dateKey === selected}
                onSelect={() => select(cell)}
              />
            )),
          )}
        </div>
      </section>

      {selected && (
        <section aria-label="当日记录" className="px-4 pt-4" data-testid="day-records">
          <h4 className="pb-2 text-sm font-semibold text-text-tertiary">{dateLabel(selected)}</h4>
          {dayMeals.length === 0 ? (
            <p className="py-3 text-sm text-text-tertiary">这天没有记录</p>
          ) : (
            <ul className="overflow-hidden rounded-[16px] bg-surface">
              {dayMeals.map((m) => (
                <MealRow key={m.id} meal={m} onEdit={onEdit} onOpenImage={onOpenImage} />
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

/** 全年概览：一列一周，只用于查看，不响应点按。 */
function YearOverview({ weeks, labels }: { weeks: ReturnType<typeof buildYearOverview>; labels: (string | null)[] }) {
  return (
    <div className="overflow-x-auto">
      <div className="inline-block min-w-full">
        <div className="ml-5 flex gap-[3px]">
          {labels.map((label, i) => (
            <div
              key={i}
              className="w-[10px] shrink-0 text-[10px] leading-none whitespace-nowrap text-text-tertiary"
            >
              {label}
            </div>
          ))}
        </div>

        <div className="mt-1 flex gap-1.5">
          <div className="flex w-4 shrink-0 flex-col gap-[3px] text-[10px] leading-none text-text-tertiary">
            {WEEKDAY_LABELS.map((label, i) => (
              <div key={i} className="flex h-[10px] items-center">
                {label}
              </div>
            ))}
          </div>

          <div className="flex gap-[3px]">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[3px]">
                {week.days.map((cell) => (
                  <div
                    key={cell.dateKey}
                    aria-hidden="true"
                    data-date={cell.dateKey}
                    data-level={cell.level}
                    className={`h-[10px] w-[10px] shrink-0 rounded-[2px] ${LEVEL_BG[cell.level]}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface DayCellProps {
  cell: HeatCell;
  /** 是否属于当前显示的月份，不属于的格子降低显示强度。 */
  inMonth: boolean;
  todayKey: string;
  selected: boolean;
  onSelect: () => void;
}

/** 月历中的单日格子。今天及之前的日期可点击。 */
function DayCell({ cell, inMonth, todayKey, selected, onSelect }: DayCellProps) {
  const day = Number(cell.dateKey.slice(8, 10));
  const isToday = cell.dateKey === todayKey;
  const hasRecords = cell.level > 0;

  let background = 'bg-transparent';
  if (selected) background = 'bg-surface-muted';
  else if (hasRecords) background = LEVEL_BG[cell.level];

  const text = hasRecords && !selected ? 'text-white' : inMonth ? 'text-text' : 'text-text-tertiary';

  return (
    <button
      type="button"
      data-date={cell.dateKey}
      data-level={cell.level}
      aria-label={`${cell.dateKey}，${cell.count} 餐`}
      aria-pressed={selected}
      aria-disabled={cell.future}
      disabled={cell.future}
      className={`flex items-center justify-center rounded-[12px] text-base ${background} ${text} ${
        isToday ? 'outline-solid outline-1 outline-offset-[-1px] outline-accent' : ''
      } active:opacity-70 disabled:opacity-40`}
      style={{ height: DAY_ROW_HEIGHT }}
      onClick={onSelect}
    >
      {day}
    </button>
  );
}
