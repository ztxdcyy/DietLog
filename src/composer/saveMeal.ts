import { createImageStore } from '../db/imageStore';
import { createMealRepository } from '../db/mealRepository';
import { ulid } from 'ulid';
import type { MealRecord, MealType } from '../types';

/** 已压缩、待落盘的图片。 */
export interface PendingImage {
  fullBlob: Blob;
  thumbBlob: Blob;
}

export interface SaveMealInput {
  /** 传入则为编辑态，省略则为新建。 */
  mealId?: string;
  eatenAt: Date;
  mealType: MealType;
  note: string;
  /** 本次新增的图片，尚未写入 IndexedDB。 */
  newImages: PendingImage[];
  /** 编辑态下继续保留的已有图片键。 */
  keptImageKeys: string[];
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** 图片键名形如 2026/12/{mealId}_{idx}。 */
export function imageKeyFor(mealId: string, eatenAt: Date, idx: number): string {
  return `${eatenAt.getFullYear()}/${pad2(eatenAt.getMonth() + 1)}/${mealId}_${idx}`;
}

/**
 * 编排一次保存：先写入新图片，再创建或更新记录。
 * 新建记录的 id 在此生成，保证图片键名一次写对，不产生需要清理的中间数据。
 */
export async function saveMeal(input: SaveMealInput): Promise<MealRecord> {
  const imageStore = await createImageStore();
  const repo = await createMealRepository();
  const mealId = input.mealId ?? ulid();

  const newKeys: string[] = [];
  for (let i = 0; i < input.newImages.length; i++) {
    const key = imageKeyFor(mealId, input.eatenAt, input.keptImageKeys.length + i);
    await imageStore.saveImage(key, input.newImages[i]!.fullBlob, input.newImages[i]!.thumbBlob);
    newKeys.push(key);
  }

  const imageKeys = [...input.keptImageKeys, ...newKeys];

  if (input.mealId) {
    return repo.updateMeal(input.mealId, {
      eatenAt: input.eatenAt,
      mealType: input.mealType,
      note: input.note,
      imageKeys,
    });
  }

  return repo.createMeal({
    id: mealId,
    eatenAt: input.eatenAt,
    mealType: input.mealType,
    note: input.note,
    imageKeys,
  });
}
