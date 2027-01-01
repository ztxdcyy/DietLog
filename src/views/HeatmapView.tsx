import { useEffect, useRef, useState } from 'react';
import { createMealRepository } from '../db/mealRepository';
import { buildHeatmapGrid, type HeatCell, type HeatLevel } from './heatmap/heatmapGrid';

export interface HeatmapViewProps {
  /** 每次变化时自增，用于触发重新加载。 */
  refreshKey: number;
  /** 当前打开面板的日期，对应的格子用描边标出。 */
  selected: string | null;
  onSelect: (dateKey: string) => void;
}

/** 左侧月份标签。 */
const MONTH_LABELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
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

export function HeatmapView({ refreshKey, selected, onSelect }: HeatmapViewProps) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const todayKey = toDateKey(new Date());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const repo = await createMealRepository();
      const next = await repo.getHeatmapCounts();
      if (cancelled) return;
      setCounts(next);
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const years = buildHeatmapGrid(counts);

  /** 首次加载后滚动到今年，今年在底部。 */
  useEffect(() => {
    if (!loaded || !scrollRef.current) return;
    const el = scrollRef.current;
    if (years.length > 1) el.scrollTop = el.scrollHeight;
  }, [loaded, years.length]);

  return (
    <div ref={scrollRef} className="h-full overflow-y-auto px-4 pb-4 pt-2">
      {years.map((year) => (
        <section key={year.year} aria-label={`${year.year}年`} className="mb-6">
          <h3 className="pb-2 text-sm font-semibold text-text-tertiary">{year.year}</h3>
          <div className="flex flex-col gap-[3px]">
            {year.months.map((month) => (
              <div key={month.month} className="flex items-center gap-2" data-testid="heat-month" data-month={month.month}>
                <span className="w-5 shrink-0 text-right text-[10px] leading-none text-text-tertiary">
                  {MONTH_LABELS[month.month - 1]}
                </span>
                {/* 31 列等宽网格，保证各月格子大小一致 */}
                <div className="grid flex-1 grid-cols-[repeat(31,minmax(0,1fr))] gap-[3px]">
                  {month.days.map((cell) => (
                    <HeatCellView
                      key={cell.dateKey}
                      cell={cell}
                      todayKey={todayKey}
                      selected={cell.dateKey === selected}
                      onSelect={onSelect}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

interface HeatCellViewProps {
  cell: HeatCell;
  todayKey: string;
  selected: boolean;
  onSelect: (dateKey: string) => void;
}

/** 单个格子。只有有记录且不在未来的日期可点击。 */
function HeatCellView({ cell, todayKey, selected, onSelect }: HeatCellViewProps) {
  const clickable = cell.count > 0 && cell.dateKey <= todayKey;
  const className = `${LEVEL_BG[cell.level]} aspect-square w-full rounded-[3px]`;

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
      onClick={() => onSelect(cell.dateKey)}
    />
  );
}
