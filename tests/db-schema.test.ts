import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { openDietLogDB, resetDietLogDBForTests } from '../src/db/schema';

beforeEach(async () => {
  await resetDietLogDBForTests();
});

afterEach(async () => {
  await resetDietLogDBForTests();
});

it('creates the four object stores with their indexes', async () => {
  const db = await openDietLogDB();

  expect([...db.objectStoreNames].sort()).toEqual(
    ['app_meta', 'image_blobs', 'meals', 'sync_outbox'].sort(),
  );

  const tx = db.transaction(['meals', 'image_blobs', 'sync_outbox'], 'readonly');
  expect([...tx.objectStore('meals').indexNames].sort()).toEqual(
    ['by_dateKey', 'by_eatenAt', 'by_monthKey', 'by_syncStatus'].sort(),
  );
  expect([...tx.objectStore('image_blobs').indexNames]).toEqual(['by_synced']);
  expect([...tx.objectStore('sync_outbox').indexNames]).toEqual(['by_createdAt']);
  await tx.done;
});
