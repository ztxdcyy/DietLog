import { expect, test, type Page } from '@playwright/test';

const SCHEMA_URL = '/DietLog/src/db/schema.ts';

interface SeedMeal {
  id: string;
  dateKey: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  note: string;
  imageCount?: number;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function dateKeyOf(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** n 天前的日期键；n 为负表示未来。 */
function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dateKeyOf(d);
}

/** 在浏览器内生成一张 JPEG 样本图。 */
async function makeSampleJpeg(page: Page): Promise<number[]> {
  return page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return [];
    ctx.fillStyle = '#3a7bd5';
    ctx.fillRect(0, 0, 640, 480);
    const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b ?? new Blob()), 'image/jpeg'));
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
}

async function clearLocalData(page: Page) {
  await page.evaluate(async (url: string) => {
    const db = (await import(url)) as {
      openDietLogDB(): Promise<{ clear(store: string): Promise<void>; close(): void }>;
    };
    const database = await db.openDietLogDB();
    await database.clear('meals');
    await database.clear('image_blobs');
    await database.clear('sync_outbox');
    database.close();
  }, SCHEMA_URL);
}

/** 直接写入若干条记录与图片，模拟用户历史保存的结果。 */
async function seedMeals(page: Page, meals: SeedMeal[]): Promise<void> {
  const items = meals.map((m) => ({ ...m, imageCount: m.imageCount ?? 0 }));
  const bytes = items.some((m) => m.imageCount > 0) ? await makeSampleJpeg(page) : [];
  await page.evaluate(
    async ({ url, list, imageBytes }) => {
      const schema = (await import(url)) as {
        openDietLogDB(): Promise<{
          transaction(
            stores: string[],
            mode: 'readwrite',
          ): {
            objectStore(name: string): { add(value: unknown): Promise<unknown> };
            done: Promise<void>;
          };
        }>;
      };
      const db = await schema.openDietLogDB();
      const tx = db.transaction(['meals', 'image_blobs'], 'readwrite');
      const blob = new Blob([new Uint8Array(imageBytes)], { type: 'image/jpeg' });
      for (const item of list) {
        const imageKeys: string[] = [];
        for (let i = 0; i < item.imageCount; i += 1) {
          const key = `${item.dateKey.slice(0, 4)}/${item.dateKey.slice(5, 7)}/${item.id}_${i}`;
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
        const eatenAt = `${item.dateKey}T12:00:00`;
        await tx.objectStore('meals').add({
          id: item.id,
          eatenAt,
          dateKey: item.dateKey,
          monthKey: item.dateKey.slice(0, 7),
          mealType: item.mealType,
          note: item.note,
          imageKeys,
          createdAt: eatenAt,
          updatedAt: eatenAt,
          deletedAt: null,
          syncStatus: 'synced',
        });
      }
      await tx.done;
    },
    { url: SCHEMA_URL, list: items, imageBytes: bytes },
  );
}

async function openHeatmap(page: Page) {
  await page.getByRole('button', { name: '热力图' }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await clearLocalData(page);
  await page.reload();
});

test('renders one cell per day with its level and fills the screen width', async ({ page }) => {
  await seedMeals(page, [
    { id: 'A', dateKey: daysAgo(300), mealType: 'lunch', note: '一餐' },
    { id: 'B1', dateKey: daysAgo(120), mealType: 'lunch', note: '两餐1' },
    { id: 'B2', dateKey: daysAgo(120), mealType: 'dinner', note: '两餐2' },
    { id: 'C1', dateKey: daysAgo(5), mealType: 'breakfast', note: '三餐1' },
    { id: 'C2', dateKey: daysAgo(5), mealType: 'lunch', note: '三餐2' },
    { id: 'C3', dateKey: daysAgo(5), mealType: 'dinner', note: '三餐3' },
    { id: 'D1', dateKey: daysAgo(0), mealType: 'breakfast', note: '五餐1' },
    { id: 'D2', dateKey: daysAgo(0), mealType: 'lunch', note: '五餐2' },
    { id: 'D3', dateKey: daysAgo(0), mealType: 'dinner', note: '五餐3' },
    { id: 'D4', dateKey: daysAgo(0), mealType: 'snack', note: '五餐4' },
    { id: 'D5', dateKey: daysAgo(0), mealType: 'snack', note: '五餐5' },
  ]);
  await openHeatmap(page);

  await expect(page.locator(`[data-date="${daysAgo(300)}"]`)).toHaveAttribute('data-level', '1');
  await expect(page.locator(`[data-date="${daysAgo(120)}"]`)).toHaveAttribute('data-level', '2');
  await expect(page.locator(`[data-date="${daysAgo(5)}"]`)).toHaveAttribute('data-level', '3');
  await expect(page.locator(`[data-date="${daysAgo(0)}"]`)).toHaveAttribute('data-level', '3');
  await expect(page.locator(`[data-date="${daysAgo(1)}"]`)).toHaveAttribute('data-level', '0');

  // 页面无横向溢出，网格铺满屏幕宽度
  const pageOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(pageOverflow).toBeLessThanOrEqual(0);
  const cell = page.locator(`[data-date="${daysAgo(0)}"]`);
  await expect(cell).toBeVisible();
  const box = await cell.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(7);

  // 今年在视口内，且 12 个月份行都存在
  const thisYear = new Date().getFullYear();
  const region = page.getByRole('region', { name: `${thisYear}年` });
  await expect(region).toBeVisible();
  await expect(region.getByTestId('heat-month')).toHaveCount(12);
});

test('opens the day sheet on tap and closes via the close button or the backdrop', async ({ page }) => {
  await seedMeals(page, [
    { id: 'T1', dateKey: daysAgo(0), mealType: 'breakfast', note: '早餐豆浆' },
    { id: 'T2', dateKey: daysAgo(0), mealType: 'lunch', note: '午餐面' },
    { id: 'Y1', dateKey: daysAgo(1), mealType: 'dinner', note: '昨日晚餐' },
  ]);
  await openHeatmap(page);

  await page.locator(`[data-date="${daysAgo(0)}"]`).click();
  const sheet = page.getByRole('dialog', { name: '当日记录' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('heading', { name: '今天' })).toBeVisible();
  await expect(sheet.getByText('早餐豆浆')).toBeVisible();
  await expect(sheet.getByText('午餐面')).toBeVisible();
  await expect(sheet.getByText('昨日晚餐')).toHaveCount(0);

  // 面板高度为视口的 70%
  const viewport = page.viewportSize()!;
  const box = await sheet.locator('.rounded-t-\\[20px\\]').boundingBox();
  expect(box).not.toBeNull();
  expect(Math.abs(box!.height - viewport.height * 0.7)).toBeLessThan(2);

  await sheet.getByRole('button', { name: '关闭' }).click();
  await expect(sheet).toHaveCount(0);

  await page.locator(`[data-date="${daysAgo(0)}"]`).click();
  await expect(sheet).toBeVisible();
  await page.mouse.click(20, 60);
  await expect(sheet).toHaveCount(0);

  // 无记录的日期不可点击
  await page.locator(`[data-date="${daysAgo(2)}"]`).click();
  await expect(sheet).toHaveCount(0);
});

test('opens the editor and the image viewer from the day list', async ({ page }) => {
  await seedMeals(page, [{ id: 'E1', dateKey: daysAgo(0), mealType: 'lunch', note: '编辑我', imageCount: 1 }]);
  await openHeatmap(page);

  await page.locator(`[data-date="${daysAgo(0)}"]`).click();
  const sheet = page.getByRole('dialog', { name: '当日记录' });
  await expect(sheet.getByRole('heading', { name: '今天' })).toBeVisible();
  await sheet.getByRole('button', { name: /编辑我/ }).click();
  await expect(page.getByRole('heading', { name: '编辑记录' })).toBeVisible();
  // 进入编辑时面板关闭，编辑页不被遮挡
  await expect(sheet).toHaveCount(0);
  await page.getByRole('button', { name: '取消' }).click();

  await page.locator(`[data-date="${daysAgo(0)}"]`).click();
  await sheet.getByRole('button', { name: '查看大图' }).click();
  await expect(page.getByRole('dialog', { name: '查看大图' })).toBeVisible();
});

test('updates levels and collapses the day list after records change', async ({ page }) => {
  const day = daysAgo(3);
  await seedMeals(page, [{ id: 'S1', dateKey: day, mealType: 'lunch', note: '唯一一条' }]);
  await openHeatmap(page);

  const cell = page.locator('main').locator(`[data-date="${day}"]`);
  await cell.scrollIntoViewIfNeeded();
  await cell.click();
  const sheet = page.getByRole('dialog', { name: '当日记录' });
  await expect(sheet.getByRole('heading', { name: day })).toBeVisible();

  await sheet.getByRole('button', { name: /唯一一条/ }).click();
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: '删除记录' }).click();

  // 该日期所属年份已无任何记录，整个年份区域随之消失
  await expect(page.locator('main').locator(`[data-date="${day}"]`)).toHaveCount(0);
  await expect(sheet).toHaveCount(0);
  await page.getByRole('button', { name: '新增记录' }).click();
  await page.getByPlaceholder('吃了什么').fill('新记录');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.locator(`[data-date="${daysAgo(0)}"]`)).toHaveAttribute('data-level', '1');
});
