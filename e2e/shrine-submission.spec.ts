import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.use({ locale: 'zh-TW', contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page }) => {
  await page.route(/openfreemap\.org|(threads|instagram)\.com/, (route) => route.abort());
});

test('a visitor can submit a post through picks, correct a link and keep a failed draft', async ({ page }) => {
  await page.goto('/zh/shrine.map/');
  if (await page.locator('#shrine-picks').isHidden()) await page.locator('#shrine-picks-toggle').click();
  await page.locator('#shrine-picks').getByRole('button', { name: '投稿貼文或照片' }).click();
  const modal = page.getByRole('dialog', { name: '投稿貼文或照片' });
  await modal.getByLabel('地區').selectOption('tokyo');
  await modal.getByLabel('神社或寺廟').selectOption('meiji-jingu');
  await modal.getByRole('checkbox').check();
  const submit = modal.getByRole('button', { name: '送出投稿' });
  await submit.click();
  await expect(modal.getByRole('status')).toContainText('請填寫心得');
  await modal.getByLabel('貼文連結').fill('https://example.org/');
  await submit.click();
  await expect(modal.getByRole('status')).toContainText('公開貼文網址');
  await modal.getByLabel('貼文連結').fill('https://www.threads.net/@tester/post/abc?x=1');
  await modal.getByLabel('參拜心得').fill('早上參拜');
  await page.route('**/api/shrine-map/submit', (route) => route.fulfill({ status: 503 }), { times: 1 });
  await submit.click();
  await expect(modal.getByRole('link')).toHaveAttribute('href', /^mailto:support@milifix.com/);
  const backup = new URL((await modal.getByRole('link').getAttribute('href'))!);
  expect(backup.searchParams.get('subject')).toBe('神社地圖投稿｜參拜心得＋Threads｜東京・明治神宮');
  await expect(modal.getByLabel('參拜心得')).toHaveValue('早上參拜');
  await page.route('**/api/shrine-map/submit', async (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ place: 'meiji-jingu', link: 'https://www.threads.net/@tester/post/abc', consent: true });
    await route.fulfill({ json: { ok: true } });
  });
  await submit.click();
  await expect(modal).toContainText('收到你的投稿');
  await modal.getByRole('button', { name: '回到地圖' }).click();
  await expect(page.locator('#shrine-picks')).toBeVisible();
  await page.locator('#shrine-submit-open').click();
  await expect(modal.getByLabel('參拜心得')).toHaveValue('');
  await expect(modal.getByLabel('貼文連結')).toHaveValue('');
  await expect(modal.getByRole('checkbox')).not.toBeChecked();
});

test('a place preselects itself and a photo can be previewed, removed or sent on its own', async ({ page }) => {
  await page.goto('/zh/shrine.map/?place=meiji-jingu');
  await expect(page.locator('.shrine-place__title')).toContainText('明治神宮');
  const published = await page.locator('.shrine-contribution').count();
  await page.getByRole('button', { name: '投稿貼文或照片' }).click();
  const modal = page.getByRole('dialog', { name: '投稿貼文或照片' });
  await expect(modal.getByLabel('神社或寺廟')).toHaveValue('meiji-jingu');
  const files = modal.locator('input[type=file]');
  await files.setInputFiles(['public/shrine-map/photos/meiji-jingu.webp', 'public/shrine-map/photos/omamori/meiji-kenzen.webp']);
  await expect(modal.getByRole('img')).toHaveCount(2);
  await modal.getByRole('button', { name: '移除第 2 張照片' }).click();
  await expect(modal.getByRole('img')).toHaveCount(1);
  const scan = await new AxeBuilder({ page }).include('#shrine-submit').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
  await modal.getByRole('checkbox').check();
  await page.route('**/api/shrine-map/submit', async (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ message: '', link: '', photos: [expect.stringMatching(/^data:image\/jpeg;base64,/)] });
    await route.fulfill({ json: { ok: true } });
  });
  await modal.getByRole('button', { name: '送出投稿' }).click();
  await expect(modal.getByRole('button', { name: '回到地圖' })).toBeVisible();
  await expect(modal.locator('#shrine-submit-photos img')).toHaveCount(0);
  await expect(page.locator('.shrine-contribution')).toHaveCount(published);
});
