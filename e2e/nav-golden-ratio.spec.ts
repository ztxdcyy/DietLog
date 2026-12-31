import { expect, test } from '@playwright/test';

const PHI = 1.618;
const TOLERANCE = 0.02;

test('bottom nav follows golden ratio', async ({ page }) => {
  await page.goto('/');

  const g = await page.evaluate(() => {
    const nav = document.querySelector('nav')!;
    const navRect = nav.getBoundingClientRect();
    const plus = document.querySelector('button[aria-label="新增记录"]')!;
    const plusRect = plus.getBoundingClientRect();
    const plusCs = getComputedStyle(plus);
    const sb = parseFloat(getComputedStyle(nav).paddingBottom) || 0;
    const navInner = navRect.height - sb;
    return {
      navInner,
      plusSize: plusRect.width,
      plusFontSize: parseFloat(plusCs.fontSize),
      topGap: plusRect.top - navRect.top,
      bottomGap: navRect.bottom - sb - plusRect.bottom,
    };
  });

  expect(g.plusSize / g.navInner).toBeCloseTo(1 / PHI, 2);
  expect(g.plusFontSize / g.plusSize).toBeCloseTo(1 / PHI, 2);
  expect(Math.abs(g.topGap - g.bottomGap)).toBeLessThanOrEqual(2);
  expect(g.plusSize).toBeGreaterThan(30);
});

test('nav plus is horizontally centered', async ({ page }) => {
  await page.goto('/');
  const g = await page.evaluate(() => {
    const nav = document.querySelector('nav')!.getBoundingClientRect();
    const plus = document.querySelector('button[aria-label="新增记录"]')!.getBoundingClientRect();
    return { navCenter: nav.left + nav.width / 2, plusCenter: plus.left + plus.width / 2 };
  });
  expect(Math.abs(g.navCenter - g.plusCenter)).toBeLessThan(TOLERANCE);
});
