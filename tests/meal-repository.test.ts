import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { toDateKey, toLocalISO, toMonthKey } from '../src/db/dateKeys';
import { createMealRepository } from '../src/db/mealRepository';
import { openDietLogDB, resetDietLogDBForTests } from '../src/db/schema';

beforeEach(async () => {
  await resetDietLogDBForTests();
});

afterEach(async () => {
  await resetDietLogDBForTests();
});

async function outboxKinds(): Promise<string[]> {
  const db = await openDietLogDB();
  const items = await db.getAll('sync_outbox');
  return items.map((i) => i.kind);
}

describe('dateKeys', () => {
  it('derives keys from local time', () => {
    const d = new Date(2026, 11, 31, 23, 30);
    expect(toDateKey(d)).toBe('2026-12-31');
    expect(toMonthKey(d)).toBe('2026-12');
    expect(toLocalISO(d)).toMatch(/^2026-12-31T23:30:00[+-]\d{2}:\d{2}$/);
  });
});

describe('MealRepository', () => {
  it('creates a meal with local date keys and queues an outbox task', async () => {
    const repo = await createMealRepository();
    const meal = await repo.createMeal({ eatenAt: new Date(2026, 0, 2, 9, 0), mealType: 'breakfast', note: '粥' });

    expect(meal.dateKey).toBe('2026-01-02');
    expect(meal.monthKey).toBe('2026-01');
    expect(meal.syncStatus).toBe('pending');
    expect(meal.deletedAt).toBeNull();
    expect(await outboxKinds()).toEqual(['upsert_meal']);
  });

  it('lists meals by month in descending eatenAt order, excluding deleted ones', async () => {
    const repo = await createMealRepository();
    await repo.createMeal({ eatenAt: new Date(2026, 11, 1, 8, 0), mealType: 'breakfast', note: 'A' });
    const later = await repo.createMeal({ eatenAt: new Date(2026, 11, 15, 12, 0), mealType: 'lunch', note: 'B' });
    const deleted = await repo.createMeal({ eatenAt: new Date(2026, 11, 20, 19, 0), mealType: 'dinner', note: 'C' });
    await repo.createMeal({ eatenAt: new Date(2027, 0, 3, 8, 0), mealType: 'breakfast', note: 'next month' });

    await repo.softDeleteMeal(deleted.id);

    const list = await repo.listMealsByMonth('2026-12');
    expect(list.map((m) => m.id)).toEqual([later.id, list.at(-1)!.id]);
    expect(list.map((m) => m.note)).toEqual(['B', 'A']);
  });

  it('updates a meal and recomputes keys when eatenAt changes', async () => {
    const repo = await createMealRepository();
    const meal = await repo.createMeal({ eatenAt: new Date(2026, 11, 5, 12, 0), mealType: 'lunch', note: 'old' });

    const updated = await repo.updateMeal(meal.id, { note: 'new', eatenAt: new Date(2027, 0, 10, 18, 30) });

    expect(updated.note).toBe('new');
    expect(updated.dateKey).toBe('2027-01-10');
    expect(updated.monthKey).toBe('2027-01');
    expect(updated.syncStatus).toBe('pending');
    expect(await outboxKinds()).toEqual(['upsert_meal', 'upsert_meal']);
  });

  it('soft-deletes a meal and decrements heatmap count', async () => {
    const repo = await createMealRepository();
    const a = await repo.createMeal({ eatenAt: new Date(2026, 11, 29, 8, 0), mealType: 'breakfast', note: '' });
    await repo.createMeal({ eatenAt: new Date(2026, 11, 29, 12, 0), mealType: 'lunch', note: '' });

    expect(await repo.getHeatmapCounts()).toEqual({ '2026-12-29': 2 });

    await repo.softDeleteMeal(a.id);

    expect(await repo.getHeatmapCounts()).toEqual({ '2026-12-29': 1 });
    expect(await repo.listMealsByDate('2026-12-29')).toHaveLength(1);
    const kinds = (await outboxKinds()).sort();
    expect(kinds).toEqual(['delete_meal', 'upsert_meal', 'upsert_meal']);
  });

  it('rejects update on a missing or deleted meal', async () => {
    const repo = await createMealRepository();
    await expect(repo.updateMeal('nope', { note: 'x' })).rejects.toThrow(/not found/);
  });

  it('lists months with live records in descending order', async () => {
    const repo = await createMealRepository();
    await repo.createMeal({ eatenAt: new Date(2026, 10, 3, 8, 0), mealType: 'breakfast', note: 'nov' });
    await repo.createMeal({ eatenAt: new Date(2027, 0, 10, 12, 0), mealType: 'lunch', note: 'jan' });
    await repo.createMeal({ eatenAt: new Date(2026, 11, 5, 18, 0), mealType: 'dinner', note: 'dec' });

    expect(await repo.listMonths()).toEqual(['2027-01', '2026-12', '2026-11']);
  });

  it('omits a month whose records are all soft-deleted', async () => {
    const repo = await createMealRepository();
    const only = await repo.createMeal({ eatenAt: new Date(2026, 9, 1, 8, 0), mealType: 'breakfast', note: 'oct' });
    await repo.createMeal({ eatenAt: new Date(2026, 11, 5, 18, 0), mealType: 'dinner', note: 'dec' });

    await repo.softDeleteMeal(only.id);

    expect(await repo.listMonths()).toEqual(['2026-12']);
  });
});
