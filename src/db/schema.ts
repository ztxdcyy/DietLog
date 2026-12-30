import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ImageBlobRecord, MealRecord, SyncOutboxRecord } from '../types';

export const DB_NAME = 'dietlog_db';
export const DB_VERSION = 1;

export interface DietLogDB extends DBSchema {
  meals: {
    key: string;
    value: MealRecord;
    indexes: {
      by_eatenAt: string;
      by_dateKey: string;
      by_monthKey: string;
      by_syncStatus: string;
    };
  };
  image_blobs: {
    key: string;
    value: ImageBlobRecord;
    indexes: { by_synced: string };
  };
  sync_outbox: {
    key: string;
    value: SyncOutboxRecord;
    indexes: { by_createdAt: string };
  };
  app_meta: {
    key: string;
    value: unknown;
  };
}

let dbPromise: Promise<IDBPDatabase<DietLogDB>> | null = null;

export function openDietLogDB(): Promise<IDBPDatabase<DietLogDB>> {
  if (!dbPromise) {
    dbPromise = openDB<DietLogDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const meals = db.createObjectStore('meals', { keyPath: 'id' });
        meals.createIndex('by_eatenAt', 'eatenAt');
        meals.createIndex('by_dateKey', 'dateKey');
        meals.createIndex('by_monthKey', 'monthKey');
        meals.createIndex('by_syncStatus', 'syncStatus');

        const images = db.createObjectStore('image_blobs', { keyPath: 'imageKey' });
        images.createIndex('by_synced', 'remoteSynced');

        const outbox = db.createObjectStore('sync_outbox', { keyPath: 'id' });
        outbox.createIndex('by_createdAt', 'createdAt');

        db.createObjectStore('app_meta');
      },
    });
  }
  return dbPromise;
}

/** 仅供测试使用：关闭并忘记缓定的数据库连接，便于各用例隔离。 */
export async function resetDietLogDBForTests(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}
