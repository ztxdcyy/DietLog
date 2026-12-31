import { ulid } from 'ulid';
import type { IDBPDatabase, IDBPTransaction } from 'idb';
import { toLocalISO, toMonthKey, toDateKey } from './dateKeys';
import { openDietLogDB, type DietLogDB } from './schema';
import type { CreateMealInput, MealRecord, UpdateMealInput } from '../types';

type DB = IDBPDatabase<DietLogDB>;
type MealTx = IDBPTransaction<DietLogDB, ['meals', 'sync_outbox'], 'readwrite'>;

function newMealTx(db: DB): MealTx {
  return db.transaction<['meals', 'sync_outbox'], 'readwrite'>(['meals', 'sync_outbox'], 'readwrite');
}

function nowISO(): string {
  return new Date().toISOString();
}

function pushOutbox(tx: MealTx, kind: 'upsert_meal' | 'delete_meal', meal: MealRecord): void {
  tx.objectStore('sync_outbox').add({
    id: ulid(),
    kind,
    targetId: meal.id,
    monthKey: meal.monthKey,
    retryCount: 0,
    lastError: null,
    createdAt: nowISO(),
  });
}

export interface MealRepository {
  createMeal(input: CreateMealInput): Promise<MealRecord>;
  updateMeal(id: string, patch: UpdateMealInput): Promise<MealRecord>;
  softDeleteMeal(id: string): Promise<void>;
  listMealsByMonth(monthKey: string): Promise<MealRecord[]>;
  listMealsByDate(dateKey: string): Promise<MealRecord[]>;
  listMonths(): Promise<string[]>;
  getHeatmapCounts(): Promise<Record<string, number>>;
}

export async function createMealRepository(): Promise<MealRepository> {
  const db: DB = await openDietLogDB();

  async function createMeal(input: CreateMealInput): Promise<MealRecord> {
    const now = nowISO();
    const record: MealRecord = {
      id: input.id ?? ulid(),
      eatenAt: toLocalISO(input.eatenAt),
      dateKey: toDateKey(input.eatenAt),
      monthKey: toMonthKey(input.eatenAt),
      mealType: input.mealType,
      note: input.note,
      imageKeys: input.imageKeys ?? [],
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'pending',
    };

    const tx = newMealTx(db);
    await tx.objectStore('meals').add(record);
    pushOutbox(tx, 'upsert_meal', record);
    await tx.done;

    return record;
  }

  async function updateMeal(id: string, patch: UpdateMealInput): Promise<MealRecord> {
    const tx = newMealTx(db);
    const store = tx.objectStore('meals');
    const existing = await store.get(id);

    if (!existing || existing.deletedAt) {
      throw new Error(`meal ${id} not found`);
    }

    const next: MealRecord = {
      ...existing,
      eatenAt: patch.eatenAt ? toLocalISO(patch.eatenAt) : existing.eatenAt,
      dateKey: patch.eatenAt ? toDateKey(patch.eatenAt) : existing.dateKey,
      monthKey: patch.eatenAt ? toMonthKey(patch.eatenAt) : existing.monthKey,
      mealType: patch.mealType ?? existing.mealType,
      note: patch.note ?? existing.note,
      imageKeys: patch.imageKeys ?? existing.imageKeys,
      updatedAt: nowISO(),
      syncStatus: 'pending',
    };

    await store.put(next);
    pushOutbox(tx, 'upsert_meal', next);
    await tx.done;

    return next;
  }

  async function softDeleteMeal(id: string): Promise<void> {
    const tx = newMealTx(db);
    const store = tx.objectStore('meals');
    const existing = await store.get(id);

    if (!existing || existing.deletedAt) {
      throw new Error(`meal ${id} not found`);
    }

    const next: MealRecord = { ...existing, deletedAt: nowISO(), syncStatus: 'pending' };
    await store.put(next);
    pushOutbox(tx, 'delete_meal', next);
    await tx.done;
  }

  async function listMealsByMonth(monthKey: string): Promise<MealRecord[]> {
    const all = await db.getAllFromIndex('meals', 'by_monthKey', monthKey);
    return all.filter((m) => m.deletedAt === null).sort((a, b) => b.eatenAt.localeCompare(a.eatenAt));
  }

  async function listMealsByDate(dateKey: string): Promise<MealRecord[]> {
    const all = await db.getAllFromIndex('meals', 'by_dateKey', dateKey);
    return all.filter((m) => m.deletedAt === null).sort((a, b) => b.eatenAt.localeCompare(a.eatenAt));
  }

  /** 有未删除记录的月份键，倒序。时间轴按此逐月加载，跳过空月。 */
  async function listMonths(): Promise<string[]> {
    const meals = await db.getAll('meals');
    const months = new Set<string>();
    for (const meal of meals) {
      if (meal.deletedAt === null) {
        months.add(meal.monthKey);
      }
    }
    return [...months].sort((a, b) => b.localeCompare(a));
  }

  async function getHeatmapCounts(): Promise<Record<string, number>> {
    const meals = await db.getAll('meals');
    const counts: Record<string, number> = {};
    for (const meal of meals) {
      if (meal.deletedAt === null) {
        counts[meal.dateKey] = (counts[meal.dateKey] ?? 0) + 1;
      }
    }
    return counts;
  }

  return { createMeal, updateMeal, softDeleteMeal, listMealsByMonth, listMealsByDate, listMonths, getHeatmapCounts };
}
