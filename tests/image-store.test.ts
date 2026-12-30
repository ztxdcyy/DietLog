import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createImageStore } from '../src/db/imageStore';
import { openDietLogDB, resetDietLogDBForTests } from '../src/db/schema';

beforeEach(async () => {
  await resetDietLogDBForTests();
});

afterEach(async () => {
  await resetDietLogDBForTests();
});

it('saves an image with both blobs and queues an upload task', async () => {
  const store = await createImageStore();
  const full = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' });
  const thumb = new Blob([new Uint8Array([9])], { type: 'image/jpeg' });

  const saved = await store.saveImage('2026/12/01ABC_0', full, thumb);

  expect(saved.remoteSynced).toBe(false);
  expect(saved.byteSize).toBe(3);

  const loaded = await store.getImage('2026/12/01ABC_0');
  expect(loaded?.fullBlob.size).toBe(3);
  expect(loaded?.thumbBlob.size).toBe(1);

  const db = await openDietLogDB();
  const outbox = await db.getAll('sync_outbox');
  expect(outbox).toHaveLength(1);
  expect(outbox[0]).toMatchObject({ kind: 'upload_image', targetId: '2026/12/01ABC_0', monthKey: '2026-12' });
});

it('deletes an image and queues a delete task', async () => {
  const store = await createImageStore();
  await store.saveImage('2026/12/01ABC_0', new Blob(['a']), new Blob(['b']));

  await store.deleteImage('2026/12/01ABC_0');

  expect(await store.getImage('2026/12/01ABC_0')).toBeUndefined();
  const db = await openDietLogDB();
  const kinds = (await db.getAll('sync_outbox')).map((i) => i.kind).sort();
  expect(kinds).toEqual(['delete_image', 'upload_image']);
});
