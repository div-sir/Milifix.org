import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const HAN_ONLY_ZH = /[這個還沒嗎選擇]/;
const block = async (page: Page): Promise<void> => {
  await page.route(/openfreemap\.org|(threads|instagram)\.com/, (route) => route.abort());
};

for (const [locale, path, lang] of [
  ['en-US', '/shrine.map/', 'en'],
  ['ja-JP', '/ja/shrine.map/', 'ja'],
  ['zh-TW', '/zh/shrine.map/', 'zh-Hant'],
  ['fr-FR', '/shrine.map/', 'en'],
] as const) {
  test.describe(locale, () => {
    test.use({ locale });
    test('the page follows the system language and keeps the place', async ({ page }) => {
      await block(page);
      await page.goto(lang === 'zh-Hant' ? '/shrine.map/?place=meiji-jingu' : '/zh/shrine.map/?place=meiji-jingu');
      await expect(page).toHaveURL(new RegExp(`:\\d+${path}\\?place=meiji-jingu$`));
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('.shrine-place__title')).toHaveText(lang === 'en' ? /Meiji/ : /明治神宮/);
    });
  });
}

test.describe('language setting', () => {
  test.use({ locale: 'en-US' });

  test('a chosen language wins over the system and is remembered', async ({ page }) => {
    await block(page);
    await page.goto('/shrine.map/?theme=love');
    await page.locator('#shrine-settings-open').click();
    await expect(page.locator('#shrine-lang [aria-current]')).toHaveText('English');
    await page.locator('#shrine-lang').getByText('日本語').click();
    await expect(page).toHaveURL(/\/ja\/shrine\.map\/?\?theme=love$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await page.goto('/shrine.map/festivals/');
    await expect(page).toHaveURL(/\/ja\/shrine\.map\/festivals\/$/);
  });

  test('English search finds English, Chinese and Japanese names', async ({ page }) => {
    await block(page);
    await page.goto('/shrine.map/');
    for (const word of ['Fushimi Inari', '伏見稻荷', '伏見稲荷']) {
      await page.locator('#shrine-search').fill(word);
      await expect(page.locator('#shrine-list li:visible').first()).toContainText('Fushimi Inari');
    }
  });

  test('the calendar opens an English card with an English calendar file', async ({ page, request }) => {
    await page.goto('/shrine.map/festivals/?view=list');
    const add = page.locator('li[id^="tenjin-"] .shrine-cal__add').first();
    const id = await page.locator('li[id^="tenjin-"]').first().getAttribute('id');
    expect(await add.getAttribute('href')).toContain('calendar.google.com');
    const ics = await (await request.get(`/shrine-map/calendar/en/${id}.ics`)).text();
    expect(ics).toContain('Tenjin');
    expect(ics).not.toMatch(HAN_ONLY_ZH);
  });

  test('the way to pray is shown step by step, and temples have no clapping', async ({ page }) => {
    await block(page);
    await page.goto('/shrine.map/?place=fushimi-inari');
    const steps = page.locator('.shrine-place__worship .shrine-steps li');
    await expect(steps).toHaveCount(7);
    await steps.first().scrollIntoViewIfNeeded();
    const img = steps.first().locator('img');
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    await expect(steps.nth(4)).toContainText('Clap twice');
    for (const slug of ['usa-jingu', 'izumo-taisha', 'yahiko-jinja']) {
      await page.goto('/shrine.map/?place=' + slug);
      await expect(steps.nth(4)).toContainText('Clap four times');
      await expect(steps.nth(4).locator('b')).toHaveText('×4');
    }
    await page.goto('/shrine.map/?place=kiyomizudera');
    await expect(steps).toHaveCount(4);
    await expect(page.locator('.shrine-place__worship img[src*="clap"]')).toHaveCount(0);
    await page.goto('/ja/shrine.map/etiquette/');
    await expect(page.locator('.shrine-steps li')).toHaveCount(7);
  });

  for (const path of ['/shrine.map/', '/shrine.map/festivals/', '/shrine.map/etiquette/', '/ja/shrine.map/etiquette/'])
    test(`${path} has no overflow or accessibility problems`, async ({ page }) => {
      if (path.endsWith('/festivals/')) test.setTimeout(180_000);
      await block(page);
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations).toEqual([]);
    });
});
