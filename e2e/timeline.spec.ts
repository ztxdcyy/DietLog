import { expect, test, type Page } from '@playwright/test';

const SCHEMA_URL = '/DietLog/src/db/schema.ts';

interface SeedMeal {
  id: string;
  eatenAt: Date;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  note: string;
  imageCount: number;
}

/** 在浏览器内生成一张 JPEG 样本图。 */
async function makeSampleJpeg(page: Page): Promise<number[]> {
  const bytes = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#3a7bd5';
    ctx.fillRect(0, 0, 640, 480);
    const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/jpeg'));
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  return bytes;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** 直接写入若干条记录与图片，模拟用户历史保存的结果。 */
async function seedMeals(page: Page, meals: SeedMeal[]): Promise<void> {
  const imageBytes = await makeSampleJpeg(page);
  await page.evaluate(
    async ({ url, items, bytes }) => {
      const schema = (await import(url)) as {
        openDietLogDB(): Promise<{
          transaction(stores: string[], mode: 'readwrite'): {
            objectStore(name: string): { add(value: unknown): Promise<unknown> };
            done: Promise<void>;
          };
        }>;
      };
      const db = await schema.openDietLogDB();
      const tx = db.transaction(['meals', 'image_blobs'], 'readwrite');
      for (const item of items) {
        const blob = new Blob([new Uint8Array(bytes)], { type: 'image/jpeg' });
        const imageKeys: string[] = [];
        for (let i = 0; i < item.imageCount; i += 1) {
          const key = `${item.eatenAt.slice(0, 4)}/${item.eatenAt.slice(5, 7)}/${item.id}_${i}`;
          await tx.objectStore('image_blobs').add({
            imageKey: key,
            fullBlob: blob,
            thumbBlob: blob,
            mimeType: 'image/jpeg',
            byteSize: blob.size,
            remoteSynced: false,
          });
          imageKeys.push(key);
        }
        await tx.objectStore('meals').add({
          id: item.id,
          eatenAt: item.eatenAt,
          dateKey: item.eatenAt.slice(0, 10),
          monthKey: item.eatenAt.slice(0, 7),
          mealType: item.mealType,
          note: item.note,
          imageKeys,
          createdAt: item.eatenAt,
          updatedAt: item.eatenAt,
          deletedAt: null,
          syncStatus: 'synced',
        });
      }
      await tx.done;
    },
    {
      url: SCHEMA_URL,
      bytes: imageBytes,
      items: meals.map((m) => ({
        id: m.id,
        eatenAt: `${m.eatenAt.getFullYear()}-${pad(m.eatenAt.getMonth() + 1)}-${pad(m.eatenAt.getDate())}T${pad(m.eatenAt.getHours())}:${pad(m.eatenAt.getMinutes())}:00`,
        mealType: m.mealType,
        note: m.note,
        imageCount: m.imageCount,
      })),
    },
  );
}

async function clearLocalData(page: Page) {
  await page.evaluate(async (url: string) => {
    const db = (await import(url)) as { openDietLogDB(): Promise<{ clear(store: string): Promise<void> }> };
    const database = await db.openDietLogDB();
    await database.clear('meals');
    await database.clear('image_blobs');
    await database.clear('sync_outbox');
  }, SCHEMA_URL);
}

test('image grid adapts to the number of images', async ({ page }) => {
  await page.goto('/');
  await clearLocalData(page);
  const now = new Date();
  await seedMeals(page, [
    { id: 'M1', eatenAt: now, mealType: 'breakfast', note: '一张图', imageCount: 1 },
    { id: 'M2', eatenAt: new Date(now.getTime() - 60_000), mealType: 'lunch', note: '两张图', imageCount: 2 },
    { id: 'M4', eatenAt: new Date(now.getTime() - 120_000), mealType: 'dinner', note: '四张图', imageCount: 4 },
    { id: 'M0', eatenAt: new Date(now.getTime() - 180_000), mealType: 'snack', note: '无图', imageCount: 0 },
  ]);
  await page.reload();

  const one = page.locator('[data-testid="meal-images"][data-count="1"]');
  await expect(one.locator('img')).toHaveCount(1);
  const box = await one.locator('button').first().boundingBox();
  expect(box).not.toBeNull();
  expect(Math.abs(box!.width / box!.height - 4 / 3)).toBeLessThan(0.05);

  await expect(page.locator('[data-testid="meal-images"][data-count="2"]').locator('img')).toHaveCount(2);
  await expect(page.locator('[data-testid="meal-images"][data-count="4"]').locator('img')).toHaveCount(4);
  await expect(page.locator('[data-testid="meal-images"][data-count="0"]')).toHaveCount(0);
});

test('loads earlier months when scrolling to the bottom', async ({ page }) => {
  await page.goto('/');
  await clearLocalData(page);
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 15, 12, 0);
  const thisMonthMeals: SeedMeal[] = Array.from({ length: 12 }, (_, i) => ({
    id: `NOW${i}`,
    eatenAt: new Date(now.getTime() - i * 60_000),
    mealType: 'lunch',
    note: `本月记录${i}`,
    imageCount: 0,
  }));
  await seedMeals(page, [...thisMonthMeals, { id: 'PREV', eatenAt: lastMonth, mealType: 'lunch', note: '上月记录', imageCount: 0 }]);
  await page.reload();

  await expect(page.getByText('本月记录0')).toBeVisible();
  await expect(page.getByText('上月记录')).not.toBeVisible();

  await page.getByText('本月记录0').scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 4000);
  await expect(page.getByText('上月记录')).toBeVisible();
});

test('opens viewer panel on thumbnail click and closes via close button or backdrop', async ({ page }) => {
  await page.goto('/');
  await clearLocalData(page);
  await seedMeals(page, [{ id: 'VIEW', eatenAt: new Date(), mealType: 'lunch', note: '看大图', imageCount: 1 }]);
  await page.reload();

  await page.getByRole('button', { name: '查看大图' }).first().click();
  const viewer = page.getByRole('dialog', { name: '查看大图' });
  await expect(viewer).toBeVisible();
  await expect(viewer.locator('img').first()).toBeVisible();

  // 单击图片本身不应关闭面板
  await viewer.locator('img').first().click();
  await expect(viewer).toBeVisible();

  await page.getByRole('button', { name: '关闭' }).click();
  await expect(viewer).toHaveCount(0);

  await page.getByRole('button', { name: '查看大图' }).first().click();
  await page.mouse.click(20, 60);
  await expect(viewer).toHaveCount(0);
});

test('viewer switches images via thumbnail strip', async ({ page }) => {
  await page.goto('/');
  await clearLocalData(page);
  await seedMeals(page, [{ id: 'SWITCH', eatenAt: new Date(), mealType: 'lunch', note: '多图', imageCount: 3 }]);
  await page.reload();

  await page.getByRole('button', { name: '查看大图' }).nth(1).click();
  const viewer = page.getByRole('dialog', { name: '查看大图' });
  const tabs = viewer.getByRole('tab');
  await expect(tabs).toHaveCount(3);
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');

  await tabs.nth(2).click();
  await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'false');
});

test('clicking note opens editor while clicking image opens viewer', async ({ page }) => {
  await page.goto('/');
  await clearLocalData(page);
  await seedMeals(page, [{ id: 'EDIT', eatenAt: new Date(), mealType: 'lunch', note: '编辑我', imageCount: 1 }]);
  await page.reload();

  await page.getByRole('button', { name: /编辑我/ }).click();
  await expect(page.getByRole('heading', { name: '编辑记录' })).toBeVisible();
  await page.getByRole('button', { name: '取消' }).click();

  await page.getByRole('button', { name: '查看大图' }).click();
  await expect(page.getByRole('dialog', { name: '查看大图' })).toBeVisible();
});

test('viewer switches to the next image with a horizontal swipe', async ({ page }) => {
  await page.goto('/');
  await clearLocalData(page);
  await seedMeals(page, [{ id: 'SWIPE', eatenAt: new Date(), mealType: 'lunch', note: '滑动', imageCount: 3 }]);
  await page.reload();

  await page.getByRole('button', { name: '查看大图' }).first().click();
  const viewer = page.getByRole('dialog', { name: '查看大图' });
  const tabs = viewer.getByRole('tab');
  await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');

  // 图片区位于缩略图切换条上方
  const strip = await viewer.getByRole('tablist').boundingBox();
  expect(strip).not.toBeNull();
  const y = strip!.y - 100;
  const width = page.viewportSize()!.width;

  // 滑动不足屏宽 15% 时回弹
  await page.mouse.move(200, y);
  await page.mouse.down();
  await page.mouse.move(200 - width * 0.1, y);
  await page.mouse.up();
  await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');

  // 等回弹动画结束后，向左滑动超过 15% 切到下一张
  await page.waitForTimeout(300);
  await page.mouse.move(200, y);
  await page.mouse.down();
  await page.mouse.move(200 - width * 0.3, y);
  await page.mouse.up();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
});
