import { expect, it } from 'vitest';
import { buildHeatmapGrid, monthLabels, toLevel } from '../src/views/heatmap/heatmapGrid';

/** 2026-12-30 是周三。 */
const TODAY = new Date(2026, 11, 30);

function levelsOf(counts: Record<string, number>): Record<string, number> {
  return Object.fromEntries(
    buildHeatmapGrid(counts, TODAY).flatMap((w) => w.days.map((d) => [d.dateKey, d.level])),
  );
}

it('maps meal counts to four levels', () => {
  expect([0, 1, 2, 3, 5].map(toLevel)).toEqual([0, 1, 2, 3, 3]);
});

it('spans from the Monday of the earliest recorded month to the Sunday of the current week', () => {
  const grid = buildHeatmapGrid({ '2026-10-05': 2, '2026-12-29': 1, '2026-12-30': 4 }, TODAY);

  // 2026-10-01 是周四，所在周的周一是 09-28
  expect(grid[0].days[0].dateKey).toBe('2026-09-28');
  // 今天所在的周于 2027-01-03 周日结束
  expect(grid[grid.length - 1].days[6].dateKey).toBe('2027-01-03');
  for (const week of grid) {
    expect(week.days).toHaveLength(7);
  }
});

it('assigns each day the level of its meal count', () => {
  const levels = levelsOf({ '2026-10-05': 2, '2026-12-29': 1, '2026-12-30': 4 });

  expect(levels['2026-10-05']).toBe(2);
  expect(levels['2026-12-29']).toBe(1);
  expect(levels['2026-12-30']).toBe(3);
  expect(levels['2026-11-01']).toBe(0);
  expect(levels['2027-01-03']).toBe(0);
});

it('returns the last 12 empty weeks when there are no records', () => {
  const grid = buildHeatmapGrid({}, TODAY);

  expect(grid).toHaveLength(12);
  expect(grid[0].days[0].dateKey).toBe('2026-10-12');
  expect(grid.every((w) => w.days.every((d) => d.level === 0))).toBe(true);
});

it('labels the columns that contain the first day of a month', () => {
  const grid = buildHeatmapGrid({ '2026-10-05': 1, '2026-12-29': 1 }, TODAY);
  const labels = monthLabels(grid);

  // 第一列含 10 月 1 号
  expect(labels[0]).toBe('10月');
  const december = grid.findIndex((w) => w.days.some((d) => d.dateKey === '2026-12-01'));
  expect(labels[december]).toBe('12月');
  // 不含 1 号的列不标注
  expect(labels[december - 1]).toBe(null);
});
