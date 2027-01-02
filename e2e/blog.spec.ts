import { expect, test } from '@playwright/test';

test('Blog filters and the article return link preserve a search', async ({ page }) => {
  await page.goto('/zh/blog/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Blog');
  const rows = page.locator('.post-item:visible');
  const total = await rows.count();
  // The offline build used in CI can have no CMS data.
  if (!total) {
    await expect(page.locator('.blog-empty')).toBeVisible();
    await expect(page.getByRole('searchbox')).toHaveCount(0);
    return;
  }

  const search = page.getByRole('searchbox');
  const clear = page.getByRole('button', { name: '清除搜尋' });
  await expect(clear).toBeHidden();
  await search.fill('unmatched-blog-keyword-98765');
  await expect(rows).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('找不到');
  await clear.click();
  await expect(rows).toHaveCount(total);
  await page.locator('.blog-filters a').last().click();
  const category = await page.locator('.blog-filters [aria-current]').getAttribute('data-filter');
  const title = await rows.first().locator('h2').innerText();
  await search.fill(title);
  await rows.first().locator('a').click();
  await expect(page.locator('.post-title')).toHaveText(title);
  await page.locator('.article-wrap > .back').click();
  await expect(search).toHaveValue(title);
  await expect(page.locator('.blog-filters [aria-current]')).toHaveAttribute('data-filter', category!);
  await expect(rows.first().locator('h2')).toHaveText(title);
});

test('Blog chapters link to visible headings and wide tables scroll locally', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/zh/blog/');
  const fares = page.locator('.post-item a').filter({ hasText: 'JR PASS 與參考票價' });
  test.skip(!(await fares.count()), 'This build has no published rail pass guide');
  await fares.first().click();
  const toc = page.locator('#blog-post-toc');
  if (isMobile) await toc.locator('summary').click();
  const link = toc.locator('a').nth(1);
  await link.click();
  await expect(link).toHaveAttribute('aria-current', 'location');
  await expect(page.locator('.prose :target')).toBeInViewport();
  if (isMobile) {
    await expect(toc).not.toHaveAttribute('open');
    const region = page.locator('.post-table').nth(1);
    await expect(region).toHaveAttribute('tabindex', '0');
    const scrolled = await region.evaluate(el => {
      el.scrollLeft = 128;
      return el.scrollLeft;
    });
    expect(scrolled).toBeGreaterThan(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
