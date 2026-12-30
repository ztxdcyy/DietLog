export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type SyncStatus = 'pending' | 'synced' | 'failed';

export interface MealRecord {
  id: string;
  eatenAt: string;
  dateKey: string;
  monthKey: string;
  mealType: MealType;
  note: string;
  imageKeys: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  syncStatus: SyncStatus;
}

export interface CreateMealInput {
  /** 可选，调用方预先确定的记录 id；省略时自动生成 ULID。 */
  id?: string;
  eatenAt: Date;
  mealType: MealType;
  note: string;
  imageKeys?: string[];
}

export interface UpdateMealInput {
  eatenAt?: Date;
  mealType?: MealType;
  note?: string;
  imageKeys?: string[];
}

export interface ImageBlobRecord {
  imageKey: string;
  fullBlob: Blob;
  thumbBlob: Blob;
  mimeType: 'image/jpeg';
  byteSize: number;
  remoteSynced: boolean;
}

export type OutboxKind = 'upsert_meal' | 'delete_meal' | 'upload_image' | 'delete_image';

export interface SyncOutboxRecord {
  id: string;
  kind: OutboxKind;
  targetId: string;
  monthKey: string;
  retryCount: number;
  lastError: string | null;
  createdAt: string;
}

export const MEAL_TYPES: readonly MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  snack: '加餐',
};

export const MAX_IMAGES_PER_MEAL = 4;
