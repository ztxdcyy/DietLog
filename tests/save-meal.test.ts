import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createImageStore } from '../src/db/imageStore';
import { createMealRepository } from '../src/db/mealRepository';
import { resetDietLogDBForTests } from '../src/db/schema';
import { imageKeyFor, saveMeal } from '../src/composer/saveMeal';

beforeEach(async () => {
  await resetDietLogDBForTests();
});

afterEach(async () => {
  await resetDietLogDBForTests();
});

const blob = () => new Blob([new Uint8Array([1])], { type: 'image/jpeg' });

it('creates a meal whose imageKeys match the stored image blobs', async () => {
  const eatenAt = new Date(2026, 11, 30, 12, 15);

  const meal = await saveMeal({
    eatenAt,
    mealType: 'lunch',
    note: '番茄牛腩饭',
    newImages: [{ fullBlob: blob(), thumbBlob: blob() }, { fullBlob: blob(), thumbBlob: blob() }],
    keptImageKeys: [],
  });

  expect(meal.imageKeys).toHaveLength(2);
  const store = await createImageStore();
  for (const key of meal.imageKeys) {
    const record = await store.getImage(key);
    expect(record).toBeDefined();
    expect(key).toBe(imageKeyFor(meal.id, eatenAt, meal.imageKeys.indexOf(key)));
  }
});

it('updates an existing meal and keeps its pending sync status', async () => {
  const repo = await createMealRepository();
  const original = await repo.createMeal({ eatenAt: new Date(2026, 11, 30, 8, 0), mealType: 'breakfast', note: 'old' });

  const updated = await saveMeal({
    mealId: original.id,
    eatenAt: new Date(2026, 11, 31, 9, 30),
    mealType: 'lunch',
    note: 'new',
    newImages: [],
    keptImageKeys: [],
  });

  expect(updated.id).toBe(original.id);
  expect(updated.note).toBe('new');
  expect(updated.mealType).toBe('lunch');
  expect(updated.dateKey).toBe('2026-12-31');
  expect(updated.syncStatus).toBe('pending');
});

it('soft-deletes a meal', async () => {
  const repo = await createMealRepository();
  const meal = await repo.createMeal({ eatenAt: new Date(2026, 11, 30, 8, 0), mealType: 'breakfast', note: '' });

  await repo.softDeleteMeal(meal.id);

  const db = (await import('../src/db/schema')).openDietLogDB();
  const stored = await (await db).get('meals', meal.id);
  expect(stored?.deletedAt).not.toBeNull();
});
