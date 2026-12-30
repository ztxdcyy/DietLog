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

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await clearLocalData(page);
  await page.reload();
});

test('create, edit and delete a meal through the composer', async ({ page }) => {
  await page.getByRole('button', { name: '新增记录' }).click();
  await expect(page.getByRole('heading', { name: '新增记录' })).toBeVisible();

  await page.getByPlaceholder('吃了什么').fill('番茄牛腩饭');
  await page.getByRole('button', { name: '保存' }).click();

  await expect(page.getByText('番茄牛腩饭')).toBeVisible();

  await page.getByRole('button', { name: /番茄牛腩饭/ }).click();
  await expect(page.getByRole('heading', { name: '编辑记录' })).toBeVisible();
  await expect(page.getByPlaceholder('吃了什么')).toHaveValue('番茄牛腩饭');

  await page.getByPlaceholder('吃了什么').fill('番茄牛腩饭，微辣');
  await page.getByRole('button', { name: '保存' }).click();

  await expect(page.getByText('番茄牛腩饭，微辣')).toBeVisible();

  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: /番茄牛腩饭，微辣/ }).click();
  await page.getByRole('button', { name: '删除记录' }).click();

  await expect(page.getByText('还没有饮食记录')).toBeVisible();
});

test('composer pre-selects exactly one meal type', async ({ page }) => {
  await page.getByRole('button', { name: '新增记录' }).click();
  await expect(page.getByRole('button', { pressed: true })).toHaveCount(1);
});

test('shows image counter starting at zero of four', async ({ page }) => {
  await page.getByRole('button', { name: '新增记录' }).click();
  await expect(page.getByRole('button', { name: '添加图片' })).toBeVisible();
  await expect(page.getByText('0/4')).toBeVisible();
});
