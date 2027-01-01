export type HeatLevel = 0 | 1 | 2 | 3;

export interface HeatCell {
  dateKey: string;
  /** 当日未删除的记录数。 */
  count: number;
  level: HeatLevel;
}

export interface HeatMonth {
  /** 1 到 12。 */
  month: number;
  /** 该月从 1 号到最后一天，今年的当月只到今天。 */
  days: HeatCell[];
}

export interface HeatYear {
  year: number;
  months: HeatMonth[];
}

/** 餐数到色阶：0 / 1 / 2 / 3+。 */
export function toLevel(count: number): HeatLevel {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  return 3;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/**
 * 生成热力图网格：从最早有记录的年份的 1 月 1 日到今天。
 * 每年 12 个月，每月一行；今年的今天之后不留格子。
 * 没有任何记录时只输出今年。
 */
export function buildHeatmapGrid(counts: Record<string, number>, today = new Date()): HeatYear[] {
  const thisYear = today.getFullYear();
  const recorded = Object.keys(counts)
    .filter((key) => (counts[key] ?? 0) > 0)
    .sort();
  const startYear = recorded.length === 0 ? thisYear : Number(recorded[0].slice(0, 4));

  const years: HeatYear[] = [];
  for (let year = startYear; year <= thisYear; year += 1) {
    const months: HeatMonth[] = [];
    for (let month = 1; month <= 12; month += 1) {
      // 今年只画到今天所在的月份，当月只到今天；之后的月份留空
      const isCurrentMonth = year === thisYear && month === today.getMonth() + 1;
      const isPast = year < thisYear || month < today.getMonth() + 1;
      if (year === thisYear && !isCurrentMonth && !isPast) {
        months.push({ month, days: [] });
        continue;
      }
      const lastDay = isCurrentMonth ? today.getDate() : daysInMonth(year, month);
      const days: HeatCell[] = [];
      for (let day = 1; day <= lastDay; day += 1) {
        const dateKey = toDateKey(year, month, day);
        const count = counts[dateKey] ?? 0;
        days.push({ dateKey, count, level: toLevel(count) });
      }
      months.push({ month, days });
    }
    years.push({ year, months });
  }
  return years;
}
