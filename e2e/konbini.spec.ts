import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('KONBINI shows chain counts and keeps category labels in quick previews', async ({ page, isMobile }) => {
  await page.addInitScript(theme => localStorage.setItem('portfolio-theme', theme), isMobile ? 'dark' : 'light');
  const checkTabs = async () => {
    // Check the selected theme after the tab colors finish transitioning.
    await page.locator('[data-country-tab], [data-chain-tab]').evaluateAll(async tabs => {
      await Promise.allSettled(tabs.flatMap(tab => tab.getAnimations().map(animation => animation.finished)));
    });
    const result = await new AxeBuilder({ page }).include('.konbini-country, .konbini-country-tabs').analyze();
    expect(result.violations).toEqual([]);
  };
  await page.goto('/zh/konbini/');
  const products = page.locator('.konbini-card__link:visible');
  const first = products.first();
  await expect(first).toBeVisible();
  await expect(page.locator('.konbini-chain-tab[aria-selected=true]:visible .konbini-chain-count'))
    .toHaveText(String(await products.count()));

  await checkTabs();
  const category = await first.locator('.konbini-card__cover-category').innerText();
  expect(category).toBeTruthy();
  await first.click();
  const preview = page.locator('#konbini-product-modal');
  await expect(preview).toBeVisible();
  await expect(preview.locator('.konbini-detail__cover .konbini-card__cover-category')).toHaveText(category);
  await page.keyboard.press('Escape');
  await expect(preview).toBeHidden();

  await page.locator('[data-country-tab=taiwan]').press('ArrowRight');
  await expect(page.locator('[data-country-tab=japan]')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-country-panel=japan]')).toBeVisible();
  await checkTabs();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
