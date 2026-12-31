import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createImageStore } from '../src/db/imageStore';
import { createMealRepository } from '../src/db/mealRepository';
import { resetDietLogDBForTests } from '../src/db/schema';
import { getStorageUsage } from '../src/storage/getStorageUsage';

beforeEach(async () => {
  await resetDietLogDBForTests();
});

afterEach(async () => {
  await resetDietLogDBForTests();
});

function blobOfSize(size: number): Blob {
  return new Blob([new Uint8Array(size)], { type: 'image/jpeg' });
}

it('returns all zeros on an empty database', async () => {
  const usage = await getStorageUsage();
  expect(usage.total).toEqual({ count: 0, bytes: 0 });
  expect(usage.images).toEqual({ count: 0, bytes: 0 });
});

it('counts image bytes as the sum of full and thumb blobs', async () => {
  const store = await createImageStore();
  await store.saveImage('2026/12/A_0', blobOfSize(1000), blobOfSize(200));
  await store.saveImage('2026/12/B_0', blobOfSize(3000), blobOfSize(400));

  const usage = await getStorageUsage();
  expect(usage.images.count).toBe(2);
  expect(usage.images.bytes).toBe(4600);
});

it('counts meals and keeps the total consistent with its parts', async () => {
  const repo = await createMealRepository();
  await repo.createMeal({ eatenAt: new Date(2026, 11, 30, 8, 0), mealType: 'breakfast', note: '粥' });
  await repo.createMeal({ eatenAt: new Date(2026, 11, 30, 12, 0), mealType: 'lunch', note: '饭' });
  await repo.createMeal({ eatenAt: new Date(2026, 11, 30, 19, 0), mealType: 'dinner', note: '面' });

  const usage = await getStorageUsage();
  expect(usage.meals.count).toBe(3);
  expect(usage.meals.bytes).toBeGreaterThan(0);
  expect(usage.outbox.count).toBe(3);

  const sum = usage.meals.bytes + usage.images.bytes + usage.outbox.bytes + usage.meta.bytes;
  expect(usage.total.bytes).toBe(sum);
  expect(usage.total.count).toBe(usage.meals.count + usage.images.count + usage.outbox.count + usage.meta.count);
});
