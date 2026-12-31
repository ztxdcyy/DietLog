import { expect, test } from '@playwright/test';

/** 加号字号与按钮尺寸的历史比例，用于防止样式被意外改动。 */
const PLUS_FONT_RATIO = 1 / 1.618;

test('plus button straddles the nav divider', async ({ page }) => {
  await page.goto('/');

  const g = await page.evaluate(() => {
    const nav = document.querySelector('nav')!;
    const navRect = nav.getBoundingClientRect();
    const plus = document.querySelector('button[aria-label="新增记录"]')!;
    const plusRect = plus.getBoundingClientRect();
    const plusCs = getComputedStyle(plus);
    return {
      navTop: navRect.top,
      plusTop: plusRect.top,
      plusBottom: plusRect.bottom,
      plusSize: plusRect.width,
      plusFontSize: parseFloat(plusCs.fontSize),
    };
  });

  // 加号足够大
  expect(g.plusSize).toBeGreaterThanOrEqual(52);

  // 圆心落在分割线上：上半部分凸出到内容区，下半部分留在导航内
  const center = (g.plusTop + g.plusBottom) / 2;
  expect(Math.abs(center - g.navTop)).toBeLessThan(1.5);

  // 字号与按钮尺寸的比例保持稳定
  expect(g.plusFontSize / g.plusSize).toBeCloseTo(PLUS_FONT_RATIO, 2);
});

test('plus button is horizontally centered', async ({ page }) => {
  await page.goto('/');
  const g = await page.evaluate(() => {
    const nav = document.querySelector('nav')!.getBoundingClientRect();
    const plus = document.querySelector('button[aria-label="新增记录"]')!.getBoundingClientRect();
    return { navCenter: nav.left + nav.width / 2, plusCenter: plus.left + plus.width / 2 };
  });
  expect(Math.abs(g.navCenter - g.plusCenter)).toBeLessThan(0.02);
});

test('plus button above the divider still opens composer', async ({ page }) => {
  await page.goto('/');
  const plus = page.getByRole('button', { name: '新增记录' });
  const box = (await plus.boundingBox())!;

  // 点击凸出到分割线上方的那一半
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.25);

  await expect(page.getByRole('heading', { name: '新增记录' })).toBeVisible();
});
