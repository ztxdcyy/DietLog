export type HeatLevel = 0 | 1 | 2 | 3;

export interface HeatCell {
  dateKey: string;
  /** 当日未删除的记录数。 */
  count: number;
  level: HeatLevel;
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

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 所在周的周一（本地时间 0 点）。 */
function mondayOf(d: Date): Date {
  const offset = (d.getDay() + 6) % 7;
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  monday.setDate(monday.getDate() - offset);
  return monday;
}

/** 没有任何记录时展示的周数。 */
const EMPTY_WEEKS = 12;

/**
 * 生成热力图网格：从最早有记录月份的 1 号所在周的周一，到今天所在周的周日。
 * 没有任何记录时返回最近 EMPTY_WEEKS 周。
 */
export function buildHeatmapGrid(counts: Record<string, number>, today = new Date()): HeatWeek[] {
  const recorded = Object.keys(counts)
    .filter((key) => (counts[key] ?? 0) > 0)
    .sort();

  let start: Date;
  if (recorded.length === 0) {
    start = mondayOf(today);
    start.setDate(start.getDate() - 7 * (EMPTY_WEEKS - 1));
  } else {
    start = mondayOf(new Date(Number(recorded[0].slice(0, 4)), Number(recorded[0].slice(5, 7)) - 1, 1));
  }

  const end = mondayOf(today);
  end.setDate(end.getDate() + 6);

  const weeks: HeatWeek[] = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    const days: HeatCell[] = [];
    for (let i = 0; i < 7; i += 1) {
      const dateKey = toDateKey(cursor);
      const count = counts[dateKey] ?? 0;
      days.push({ dateKey, count, level: toLevel(count) });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push({ days });
  }
  return weeks;
}

/** 每列的月份标签：含当月 1 号的列标注月份；开头两列都没有时，第一列按其周一所在月份标注。 */
export function monthLabels(weeks: HeatWeek[]): (string | null)[] {
  if (weeks.length === 0) return [];
  const labels = weeks.map((week) => {
    const first = week.days.find((d) => d.dateKey.endsWith('-01'));
    return first ? `${Number(first.dateKey.slice(5, 7))}月` : null;
  });
  if (labels[0] === null && labels[1] === null) {
    labels[0] = `${Number(weeks[0].days[0].dateKey.slice(5, 7))}月`;
  }
  return labels;
}
