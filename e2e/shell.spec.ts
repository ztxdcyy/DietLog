import { expect, test } from '@playwright/test';

test('app shell renders tabs and switches between them', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('button', { name: '时间轴' })).toBeVisible();
  await expect(page.getByRole('button', { name: '热力图' })).toBeVisible();
  await expect(page.getByRole('button', { name: '新增记录' })).toBeVisible();
  await expect(page.getByText('还没有饮食记录')).toBeVisible();

  await page.getByRole('button', { name: '热力图' }).click();
  await expect(page.getByTestId('heat-month').first()).toBeVisible();
  await expect(page.getByText('还没有饮食记录')).toHaveCount(0);

  await page.getByRole('button', { name: '时间轴' }).click();
  await expect(page.getByText('还没有饮食记录')).toBeVisible();
});

test('settings sheet opens and closes', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: '设置' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();

  await page.getByRole('button', { name: '关闭' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('settings sheet shows the app version', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: '设置' }).click();
  await expect(page.getByTestId('app-version')).toHaveText(/^v\d+\.\d+\.\d+$/);
});

test('no horizontal overflow at mobile viewport', async ({ page }) => {
  await page.goto('/');

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('dark mode keeps text readable', async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: 'dark', viewport: { width: 393, height: 852 } });
  const page = await context.newPage();
  await page.goto('/');

  const colors = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const heading = getComputedStyle(document.querySelector('h1')!);
    return { bodyBg: body.backgroundColor, text: heading.color };
  });

  expect(colors.bodyBg).toBe('rgb(38, 38, 36)');
  expect(colors.text).toBe('rgb(245, 243, 239)');
  await context.close();
});
