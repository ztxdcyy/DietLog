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

/** 月历中的日期格子。 */
function dayCell(page: Page, dateKey: string) {
  return page.getByTestId('month-grid').locator(`button[data-date="${dateKey}"]`);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await clearLocalData(page);
  await page.reload();
});

test('renders the year overview with levels and no tappable cells', async ({ page }) => {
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

  const overview = page.getByTestId('year-overview');
  await expect(overview.locator(`[data-date="${daysAgo(300)}"]`)).toHaveAttribute('data-level', '1');
  await expect(overview.locator(`[data-date="${daysAgo(120)}"]`)).toHaveAttribute('data-level', '2');
  await expect(overview.locator(`[data-date="${daysAgo(5)}"]`)).toHaveAttribute('data-level', '3');
  await expect(overview.locator(`[data-date="${daysAgo(0)}"]`)).toHaveAttribute('data-level', '3');
  await expect(overview.locator(`[data-date="${daysAgo(1)}"]`)).toHaveAttribute('data-level', '0');

  // 概览只用于查看，没有可点击元素
  await expect(overview.getByRole('button')).toHaveCount(0);

  // 页面无横向溢出
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('gives every month cell a tap target of at least 44pt', async ({ page }) => {
  await openHeatmap(page);

  const cell = dayCell(page, daysAgo(0));
  await expect(cell).toBeVisible();
  const box = await cell.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
});

test('shows the current month and switches months with the arrows', async ({ page }) => {
  await seedMeals(page, [{ id: 'P', dateKey: daysAgo(40), mealType: 'lunch', note: '上月的记录' }]);
  await openHeatmap(page);

  const now = new Date();
  const title = page.getByTestId('month-title');
  await expect(title).toHaveText(`${now.getFullYear()}年${now.getMonth() + 1}月`);
  await expect(page.getByRole('button', { name: '下个月' })).toBeDisabled();

  await page.getByRole('button', { name: '上一个月' }).click();
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  await expect(title).toHaveText(`${prev.getFullYear()}年${prev.getMonth() + 1}月`);

  await page.getByRole('button', { name: '下个月' }).click();
  await expect(title).toHaveText(`${now.getFullYear()}年${now.getMonth() + 1}月`);
});

test('shows the meals of a tapped day below the calendar', async ({ page }) => {
  await seedMeals(page, [
    { id: 'T1', dateKey: daysAgo(0), mealType: 'breakfast', note: '早餐豆浆' },
    { id: 'T2', dateKey: daysAgo(0), mealType: 'lunch', note: '午餐面' },
    { id: 'Y1', dateKey: daysAgo(1), mealType: 'dinner', note: '昨日晚餐' },
  ]);
  await openHeatmap(page);

  const records = page.getByTestId('day-records');
  await dayCell(page, daysAgo(0)).click();
  await expect(records.getByRole('heading', { name: '今天' })).toBeVisible();
  await expect(records.getByText('早餐豆浆')).toBeVisible();
  await expect(records.getByText('午餐面')).toBeVisible();
  await expect(records.getByText('昨日晚餐')).toHaveCount(0);

  // 再次点击同一日期取消选中
  await dayCell(page, daysAgo(0)).click();
  await expect(records).toHaveCount(0);

  // 没有记录的日期也可以点击
  await dayCell(page, daysAgo(2)).click();
  await expect(records.getByText('这天没有记录')).toBeVisible();

  // 未来的日期不可点击
  await expect(dayCell(page, daysAgo(-1))).toBeDisabled();
});

test('opens the editor and the image viewer from the day records', async ({ page }) => {
  await seedMeals(page, [{ id: 'E1', dateKey: daysAgo(0), mealType: 'lunch', note: '编辑我', imageCount: 1 }]);
  await openHeatmap(page);

  await dayCell(page, daysAgo(0)).click();
  const records = page.getByTestId('day-records');
  await records.getByRole('button', { name: /编辑我/ }).click();
  await expect(page.getByRole('heading', { name: '编辑记录' })).toBeVisible();
  await page.getByRole('button', { name: '取消' }).click();

  await records.getByRole('button', { name: '查看大图' }).click();
  await expect(page.getByRole('dialog', { name: '查看大图' })).toBeVisible();
});

test('updates levels and the day records after records change', async ({ page }) => {
  const day = daysAgo(3);
  await seedMeals(page, [
    { id: 'S1', dateKey: day, mealType: 'lunch', note: '唯一一条' },
    { id: 'KEEP', dateKey: daysAgo(10), mealType: 'lunch', note: '同月另一条' },
  ]);
  await openHeatmap(page);

  await dayCell(page, day).click();
  const records = page.getByTestId('day-records');
  await records.getByRole('button', { name: /唯一一条/ }).click();
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: '删除记录' }).click();

  await expect(dayCell(page, day)).toHaveAttribute('data-level', '0');
  await expect(records.getByText('这天没有记录')).toBeVisible();

  await page.getByRole('button', { name: '新增记录' }).click();
  await page.getByPlaceholder('吃了什么').fill('新记录');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(dayCell(page, daysAgo(0))).toHaveAttribute('data-level', '1');
});
