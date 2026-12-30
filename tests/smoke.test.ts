import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { expect, it } from 'vitest';

it('opens an IndexedDB database and round-trips a value', async () => {
  const db = await openDB<{ items: { key: number; value: string } }>('smoke-db', 1, {
    upgrade(db) {
      db.createObjectStore('items');
    },
  });

  await db.put('items', 'ok', 1);
  const value = await db.get('items', 1);
  db.close();

  expect(value).toBe('ok');
});
