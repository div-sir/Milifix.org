import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// 資料會隨執行日往前推，只檢查每年都有的祭典
const path = '/zh/shrine-map/festivals/';

test('the timeline filters by area, and the subscription follows', async ({ page }) => {
  await page.goto(path);
  await expect(page.getByRole('heading', { name: '祭典日曆', level: 1 })).toBeVisible();
  const visible = page.locator('.shrine-cal__month li:visible');
  const all = await visible.count();
  await page.getByRole('button', { name: '京都', exact: true }).click();
  await expect(page).toHaveURL(/city=kyoto/);
  expect(await visible.count()).toBeLessThan(all);
  await expect(page.locator('.shrine-cal__month li:visible:not([data-city=kyoto])')).toHaveCount(0);
  await expect(page.locator('#festival-feed-name')).toHaveText('京都的祭典');
  await expect(page.locator('#festival-feed-apple')).toHaveAttribute('href', /festivals-kyoto\.ics$/);
  await page.reload();
  await expect(page.getByRole('button', { name: '京都', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('a festival can be added to a calendar', async ({ page, request }) => {
  await page.goto(path);
  const item = page.locator('li[id^="tenjin-"]').first();
  await item.locator('.shrine-cal__add summary').click();
  const google = item.getByRole('link', { name: 'Google 日曆' });
  await expect(google).toBeVisible();
  await expect(google).toHaveAttribute('href', /^https:\/\/calendar\.google\.com\/calendar\/render\?action=TEMPLATE/);
  const ics = await request.get((await item.getByRole('link', { name: 'Apple・Outlook' }).getAttribute('href')) as string);
  expect(ics.headers()['content-type']).toContain('text/calendar');
  expect(await ics.text()).toContain('SUMMARY:天神祭｜大阪天滿宮');
  await page.keyboard.press('Escape');
  await expect(google).toBeHidden();
  const feed = await (await request.get('/shrine-map/calendar/festivals.ics')).text();
  expect(feed.match(/BEGIN:VEVENT/g)?.length).toBeGreaterThan(40);
});

test('past festivals disappear and running ones move to the top', async ({ page }) => {
  await page.goto(path);
  const start = await page.locator('li[id^="gion-20"]').first().getAttribute('data-start');
  await page.clock.setFixedTime(new Date(`${start?.slice(0, 4)}-07-18T03:00:00Z`));
  await page.goto(path);
  await expect(page.locator('#festival-now li[id^="gion-20"] .shrine-cal__status')).toHaveText('進行中');
  await expect(page.locator(`li[id="gion-saki-${start?.slice(0, 4)}"]`)).toHaveCount(0);
  await expect(page.locator(`li[id="gion-ato-${start?.slice(0, 4)}"] .shrine-cal__status`)).toHaveText('6 天後');
});

test('the map links to the timeline, and from a shrine to its own festival', async ({ page }) => {
  await page.goto('/zh/shrine-map/?place=osaka-tenmangu');
  await page.locator('.shrine-place__festivals a').first().click();
  await expect(page).toHaveURL(/festivals\/#tenjin-\d{4}$/);
  await expect(page.locator('li[id^="tenjin-"]').first()).toBeInViewport();
  await page.getByRole('link', { name: '← 回神社地圖' }).click();
  await page.locator('#shrine-tabs').getByRole('link', { name: '祭典日曆' }).click();
  await expect(page).toHaveURL(/shrine-map\/festivals/);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the timeline has no accessibility violations (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto(path);
    await expect(page.locator('.page-transition')).toBeHidden();
    const { violations } = await new AxeBuilder({ page }).include('.shrine-cal').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  });
}
