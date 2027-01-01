export type HeatLevel = 0 | 1 | 2 | 3;

export interface HeatCell {
  dateKey: string;
  /** 当日未删除的记录数。 */
  count: number;
  level: HeatLevel;
  /** 是否为今天之后的日期。 */
  future: boolean;
}

export interface HeatWeek {
  /** 周一到周日，固定 7 天。 */
  days: HeatCell[];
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

export function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function todayKeyOf(today = new Date()): string {
  return toDateKey(today.getFullYear(), today.getMonth() + 1, today.getDate());
}

export function monthKeyOf(year: number, month: number): string {
  return `${year}-${pad(month)}`;
}

/** 所在周的周一（本地时间 0 点）。 */
function mondayOf(d: Date): Date {
  const offset = (d.getDay() + 6) % 7;
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  monday.setDate(monday.getDate() - offset);
  return monday;
}

function cellOf(year: number, month: number, day: number, counts: Record<string, number>, today: string): HeatCell {
  const dateKey = toDateKey(year, month, day);
  const count = counts[dateKey] ?? 0;
  return { dateKey, count, level: toLevel(count), future: dateKey > today };
}

function weekOf(start: Date, counts: Record<string, number>, today: string): HeatWeek {
  const days: HeatCell[] = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push(cellOf(d.getFullYear(), d.getMonth() + 1, d.getDate(), counts, today));
  }
  return { days };
}

/** 有记录的最早日期键；没有任何记录时返回 null。 */
export function earliestRecordedDate(counts: Record<string, number>): string | null {
  const recorded = Object.keys(counts).filter((key) => (counts[key] ?? 0) > 0).sort();
  return recorded.length === 0 ? null : recorded[0];
}

/**
 * 全年概览：一列一周，从最早有记录日期所在周的周一到今天。
 * 没有任何记录时只显示今年 1 月 1 日所在周以来的格子。
 */
export function buildYearOverview(counts: Record<string, number>, today = new Date()): HeatWeek[] {
  const todayKey = todayKeyOf(today);
  const earliest = earliestRecordedDate(counts);
  const anchor = earliest
    ? new Date(Number(earliest.slice(0, 4)), Number(earliest.slice(5, 7)) - 1, Number(earliest.slice(8, 10)))
    : new Date(today.getFullYear(), 0, 1);

  const weeks: HeatWeek[] = [];
  const cursor = mondayOf(anchor);
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  while (cursor <= end) {
    weeks.push(weekOf(cursor, counts, todayKey));
    cursor.setDate(cursor.getDate() + 7);
  }
  return weeks;
}

/**
 * 月历：指定月份按周排列，第一周与最后一周补齐为 7 格。
 * 今天之后的格子标记为 future。
 */
export function buildMonthGrid(
  year: number,
  month: number,
  counts: Record<string, number>,
  today = new Date(),
): HeatWeek[] {
  const todayKey = todayKeyOf(today);
  const nextMonthStart = new Date(year, month, 1);

  const weeks: HeatWeek[] = [];
  const cursor = mondayOf(new Date(year, month - 1, 1));
  // 某一周的周一进入下个月后，这一行就不属于当月
  while (cursor < nextMonthStart) {
    weeks.push(weekOf(cursor, counts, todayKey));
    cursor.setDate(cursor.getDate() + 7);
  }
  return weeks;
}

/** 每列的月份标签：含当月 1 号的列标注月份。 */
export function monthLabels(weeks: HeatWeek[]): (string | null)[] {
  return weeks.map((week) => {
    const first = week.days.find((d) => d.dateKey.endsWith('-01'));
    return first ? `${Number(first.dateKey.slice(5, 7))}月` : null;
  });
}
