import { openDietLogDB } from '../db/schema';
import type { ImageBlobRecord, MealRecord, SyncOutboxRecord } from '../types';

export interface StoreUsage {
  count: number;
  bytes: number;
}

export interface StorageUsage {
  meals: StoreUsage;
  images: StoreUsage;
  outbox: StoreUsage;
  meta: StoreUsage;
  total: StoreUsage;
}

/** 非图片记录按 JSON 序列化后的 UTF-8 字节数估算。 */
function jsonBytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength;
}

/**
 * 统计本地 IndexedDB 的占用。
 * 图片按 Blob 大小累加；其他记录按序列化后的字节数估算。
 * IndexedDB 不提供单条记录的精确占用，这是合理的近似。
 */
export async function getStorageUsage(): Promise<StorageUsage> {
  const db = await openDietLogDB();

  const meals = await db.getAll('meals');
  const images = await db.getAll('image_blobs');
  const outbox = await db.getAll('sync_outbox');
  const meta = await db.getAll('app_meta');

  const mealsUsage = meals.reduce<StoreUsage>(
    (acc, m: MealRecord) => ({ count: acc.count + 1, bytes: acc.bytes + jsonBytes(m) }),
    { count: 0, bytes: 0 },
  );

  const imagesUsage = images.reduce<StoreUsage>(
    (acc, img: ImageBlobRecord) => ({
      count: acc.count + 1,
      bytes: acc.bytes + img.fullBlob.size + img.thumbBlob.size,
    }),
    { count: 0, bytes: 0 },
  );

  const outboxUsage = outbox.reduce<StoreUsage>(
    (acc, o: SyncOutboxRecord) => ({ count: acc.count + 1, bytes: acc.bytes + jsonBytes(o) }),
    { count: 0, bytes: 0 },
  );

  const metaUsage = meta.reduce<StoreUsage>(
    (acc, entry) => ({ count: acc.count + 1, bytes: acc.bytes + jsonBytes(entry) }),
    { count: 0, bytes: 0 },
  );

  const total = [mealsUsage, imagesUsage, outboxUsage, metaUsage].reduce<StoreUsage>(
    (acc, u) => ({ count: acc.count + u.count, bytes: acc.bytes + u.bytes }),
    { count: 0, bytes: 0 },
  );

  return { meals: mealsUsage, images: imagesUsage, outbox: outboxUsage, meta: metaUsage, total };
}
