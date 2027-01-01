import { expect, it } from 'vitest';
import { buildHeatmapGrid, toLevel } from '../src/views/heatmap/heatmapGrid';

/** 2027-01-15。 */
const TODAY = new Date(2027, 0, 15);

function daysOf(counts: Record<string, number>): Record<string, number> {
  return Object.fromEntries(
    buildHeatmapGrid(counts, TODAY).flatMap((y) =>
      y.months.flatMap((m) => m.days.map((d) => [d.dateKey, d.level] as const)),
    ),
  );
}

it('maps meal counts to four levels', () => {
  expect([0, 1, 2, 3, 5].map(toLevel)).toEqual([0, 1, 2, 3, 3]);
});

it('spans whole years from the earliest recorded year to this year', () => {
  const years = buildHeatmapGrid({ '2025-03-10': 1, '2027-01-02': 2 }, TODAY);

  expect(years.map((y) => y.year)).toEqual([2025, 2026, 2027]);
  for (const year of years) {
    expect(year.months).toHaveLength(12);
  }
});

it('gives each month its real day count, with leap years handled', () => {
  const years = buildHeatmapGrid({ '2024-01-01': 1 }, TODAY);
  const byYear = Object.fromEntries(years.map((y) => [y.year, y.months]));

  expect(byYear[2024][1].days).toHaveLength(29);
  expect(byYear[2025][1].days).toHaveLength(28);
  expect(byYear[2024][0].days).toHaveLength(31);
});

it('stops the current month at today and leaves later days out', () => {
  const years = buildHeatmapGrid({ '2027-01-02': 1 }, TODAY);
  const thisYear = years.find((y) => y.year === 2027)!;

  expect(thisYear.months[0].days).toHaveLength(15);
  expect(thisYear.months[0].days[14].dateKey).toBe('2027-01-15');
  // 今天之后的月份为空行
  expect(thisYear.months[1].days).toHaveLength(0);
});

it('assigns each day the level of its meal count', () => {
  const levels = daysOf({ '2025-03-10': 2, '2027-01-02': 1, '2027-01-05': 4 });

  expect(levels['2025-03-10']).toBe(2);
  expect(levels['2027-01-02']).toBe(1);
  expect(levels['2027-01-05']).toBe(3);
  expect(levels['2026-06-01']).toBe(0);
});

it('returns only this year when there are no records', () => {
  const years = buildHeatmapGrid({}, TODAY);

  expect(years.map((y) => y.year)).toEqual([2027]);
  expect(years.every((y) => y.months.every((m) => m.days.every((d) => d.level === 0)))).toBe(true);
});
