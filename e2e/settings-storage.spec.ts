import { expect, test, type Page } from '@playwright/test';

const SCHEMA_URL = '/DietLog/src/db/schema.ts';

async function clearLocalData(page: Page) {
  await page.evaluate(async (url: string) => {
    const db = (await import(url)) as { openDietLogDB(): Promise<{ clear(store: string): Promise<void>; close(): void }> };
    const database = await db.openDietLogDB();
    await database.clear('meals');
    await database.clear('image_blobs');
    await database.clear('sync_outbox');
    database.close();
  }, SCHEMA_URL);
}

test('settings sheet shows storage usage', async ({ page }) => {
  await page.goto('/');
  await clearLocalData(page);
  await page.reload();

  await page.getByRole('button', { name: '设置' }).click();

  await expect(page.getByRole('heading', { name: '存储占用' })).toBeVisible();
  await expect(page.getByTestId('storage-total')).toHaveText('0 B');
  await expect(page.getByTestId('storage-images')).toContainText('0 B');
  await expect(page.getByTestId('storage-images')).toContainText('0 张');
  await expect(page.getByTestId('storage-records')).toContainText('0 条');
  await expect(page.getByRole('dialog')).toContainText('其他');
  await expect(page.getByRole('dialog')).not.toContainText('同步队列');
  await expect(page.getByRole('dialog')).not.toContainText('浏览器存储配额');
  await expect(page.getByRole('progressbar')).toHaveCount(0);
});

test('storage usage updates after adding a meal', async ({ page }) => {
  await page.goto('/');
  await clearLocalData(page);
  await page.reload();

  await page.getByRole('button', { name: '新增记录' }).click();
  await page.getByPlaceholder('吃了什么').fill('测试记录');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByText('测试记录')).toBeVisible();

  await page.getByRole('button', { name: '设置' }).click();
  await expect(page.getByTestId('storage-records')).toContainText('1 条');
  await expect(page.getByTestId('storage-total')).not.toHaveText('0 B');
});

test('refresh button reloads usage without errors', async ({ page }) => {
  await page.goto('/');
  await clearLocalData(page);
  await page.reload();

  await page.getByRole('button', { name: '设置' }).click();
  await expect(page.getByTestId('storage-total')).toBeVisible();

  await page.getByRole('button', { name: '刷新存储占用' }).click();
  await expect(page.getByTestId('storage-total')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeVisible();
});
