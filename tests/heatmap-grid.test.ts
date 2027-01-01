import { describe, expect, it } from 'vitest';
import {
  buildMonthGrid,
  buildYearOverview,
  earliestRecordedDate,
  toLevel,
  monthLabels,
} from '../src/views/heatmap/heatmapGrid';

/** 2027-01-15 是周五。 */
const TODAY = new Date(2027, 0, 15);

function levelsOf(weeks: { days: { dateKey: string; level: number }[] }[]): Record<string, number> {
  return Object.fromEntries(weeks.flatMap((w) => w.days.map((d) => [d.dateKey, d.level])));
}

it('maps meal counts to four levels', () => {
  expect([0, 1, 2, 3, 5].map(toLevel)).toEqual([0, 1, 2, 3, 3]);
});

describe('buildYearOverview', () => {
  it('starts at the Monday of the earliest recorded week and ends at the current week', () => {
    const weeks = buildYearOverview({ '2026-10-07': 2, '2027-01-12': 1 }, TODAY);

    // 2026-10-07 是周三，所在周的周一是 10-05
    expect(weeks[0].days[0].dateKey).toBe('2026-10-05');
    // 最后一周包含今天，并补齐到周日 01-17
    expect(weeks[weeks.length - 1].days[6].dateKey).toBe('2027-01-17');
    for (const week of weeks) expect(week.days).toHaveLength(7);
  });

  it('assigns each day the level of its meal count', () => {
    const levels = levelsOf(buildYearOverview({ '2026-10-07': 2, '2027-01-12': 1, '2027-01-15': 4 }, TODAY));

    expect(levels['2026-10-07']).toBe(2);
    expect(levels['2027-01-12']).toBe(1);
    expect(levels['2027-01-15']).toBe(3);
    expect(levels['2026-11-01']).toBe(0);
  });

  it('covers only this year when there are no records', () => {
    const weeks = buildYearOverview({}, TODAY);

    // 2027-01-01 是周五，所在周的周一是 2026-12-28
    expect(weeks[0].days[0].dateKey).toBe('2026-12-28');
    expect(weeks).toHaveLength(3);
  });

  it('marks days after today as future', () => {
    const lastWeek = buildYearOverview({}, TODAY).at(-1)!;

    expect(lastWeek.days[4].future).toBe(false);
    expect(lastWeek.days[5].future).toBe(true);
    expect(lastWeek.days[6].future).toBe(true);
  });
});

describe('buildMonthGrid', () => {
  it('pads the first and last weeks to seven days', () => {
    const weeks = buildMonthGrid(2027, 1, {}, TODAY);

    expect(weeks[0].days[0].dateKey).toBe('2026-12-28');
    expect(weeks.at(-1)!.days[6].dateKey).toBe('2027-01-31');
    for (const week of weeks) expect(week.days).toHaveLength(7);
  });

  it('gives February its real day count, with leap years handled', () => {
    const leap = buildMonthGrid(2024, 2, {}, TODAY).at(-1)!.days.map((d) => d.dateKey);
    const normal = buildMonthGrid(2025, 2, {}, TODAY).at(-1)!.days.map((d) => d.dateKey);

    expect(leap).toContain('2024-02-29');
    expect(normal).toContain('2025-02-28');
    expect(normal).not.toContain('2025-02-29');
  });

  it('marks days after today as future and earlier days as not future', () => {
    const weeks = buildMonthGrid(2027, 1, {}, TODAY);

    expect(weeks[2].days[4].future).toBe(false);
    expect(weeks[2].days[5].future).toBe(true);
  });
});

describe('earliestRecordedDate', () => {
  it('returns the earliest recorded date key', () => {
    expect(earliestRecordedDate({ '2026-10-07': 1, '2027-01-12': 1 })).toBe('2026-10-07');
  });

  it('returns null when there are no records', () => {
    expect(earliestRecordedDate({})).toBeNull();
  });
});

describe('monthLabels', () => {
  it('labels the columns that contain the first day of a month', () => {
    const labels = monthLabels(buildYearOverview({ '2026-10-07': 1 }, TODAY));

    // 最早一周从 10-05 开始，不含 1 号，不标注
    expect(labels[0]).toBeNull();
    const november = labels.findIndex((l) => l === '11月');
    expect(november).toBeGreaterThan(0);
  });
});
