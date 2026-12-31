import { expect, test, type Page } from '@playwright/test';

const SCHEMA_URL = '/DietLog/src/db/schema.ts';

/** 在浏览器内生成一张 JPEG 样本图。 */
async function makeSampleJpeg(page: Page): Promise<Uint8Array> {
  return page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#3a7bd5';
    ctx.fillRect(0, 0, 640, 480);
    const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/jpeg'));
    return new Uint8Array(await blob.arrayBuffer());
  });
}

/** 直接写入一条带一张图片的记录，模拟用户之前拍照保存的结果。 */
async function seedMealWithImage(page: Page, note: string): Promise<void> {
  const bytes = await makeSampleJpeg(page);
  await page.evaluate(
    async ({ url, note: mealNote, imageBytes }) => {
      const schema = (await import(url)) as {
        openDietLogDB(): Promise<{
          transaction(stores: string[], mode: 'readwrite'): {
            objectStore(name: string): { add(value: unknown): Promise<unknown> };
            done: Promise<void>;
          };
          close(): void;
        }>;
      };
      const db = await schema.openDietLogDB();
      const mealId = '01SEEDEDMEAL0000000000000';
      const imageKey = `2026/12/${mealId}_0`;
      const blob = new Blob([new Uint8Array(imageBytes)], { type: 'image/jpeg' });

      const tx = db.transaction(['meals', 'image_blobs', 'sync_outbox'], 'readwrite');
      await tx.objectStore('image_blobs').add({
        imageKey,
        fullBlob: blob,
        thumbBlob: blob,
        mimeType: 'image/jpeg',
        byteSize: blob.size,
        remoteSynced: false,
      });
      const now = new Date().toISOString();
      await tx.objectStore('meals').add({
        id: mealId,
        eatenAt: now,
        dateKey: now.slice(0, 10),
        monthKey: now.slice(0, 7),
        mealType: 'lunch',
        note: mealNote,
        imageKeys: [imageKey],
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'pending',
      });
      await tx.done;
      db.close();
    },
    { url: SCHEMA_URL, note, imageBytes: Array.from(bytes) },
  );
}

test('editing a meal shows its existing images and lets the user remove one', async ({ page }) => {
  await page.goto('/');

  await seedMealWithImage(page, '带图的午餐');
  await page.reload();

  await page.getByRole('button', { name: /带图的午餐/ }).click();
  await expect(page.getByRole('heading', { name: '编辑记录' })).toBeVisible();

  // 已有图片应以缩略图形式显示，而不是空白占位
  const existingThumb = page.locator('img[src^="blob:"]').first();
  await expect(existingThumb).toBeVisible();
  await expect(page.getByText('1/4')).toBeVisible();

  // 移除已有图片后计数归零
  await page.getByRole('button', { name: '删除已有图片' }).click();
  await expect(page.getByText('0/4')).toBeVisible();
  await expect(page.getByRole('button', { name: '删除已有图片' })).toHaveCount(0);

  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByRole('heading', { name: '编辑记录' })).toHaveCount(0);
});
