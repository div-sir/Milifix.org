import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const jumpTo = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: 'instant' }));

for (const [path, title] of [['/lumiveil', 'Lift the fog.'], ['/zh/lumiveil', '揭開迷霧，'], ['/ja/lumiveil', '霧を晴らして、']]) {
  test(`${path} has the full story, no sideways scroll and no accessibility violations`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await expect(page.locator('main h1')).toContainText(title);
    await expect(page.locator('[data-chapter]')).toHaveCount(10);
    for (const id of ['fog', 'passport', 'badges', 'stats', 'privacy', 'support', 'download']) await expect(page.locator(`#${id}`)).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const results = await new AxeBuilder({ page }).include('main').include('.lv-footer').include('.lv-progress').analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  });
}

test('lumiveil: moving over the fog finds a hidden secret, and one button clears it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse only');
  await page.goto('/zh/lumiveil');
  const found = page.locator('.lv-hero__found');
  await expect(found).toContainText('0 / 3');
  const box = (await page.locator('.lv-hero__stage').boundingBox())!;
  await page.mouse.move(box.width * 0.5, box.height * 0.3);
  await page.mouse.move(box.width * 0.84, box.height * 0.2, { steps: 12 });
  await expect(found).toContainText('1 / 3');
  await page.getByRole('button', { name: '揭開全部' }).click();
  await expect(found).toHaveText('你找到霧裡所有的秘密了');
});

test('lumiveil: compare slider and time buttons work without a mouse', async ({ page }) => {
  await page.goto('/zh/lumiveil');
  await jumpTo(page, '.lv-compare');
  await page.getByLabel('拖動分隔線，比較探索前後').press('End');
  await expect(page.locator('.lv-compare')).toHaveAttribute('style', /--cut:\s*100%/);
  await page.getByRole('button', { name: '一年後' }).press('Enter');
  await expect(page.locator('.lv-compare')).toHaveAttribute('data-stage', '2');
  await expect(page.getByRole('button', { name: '一年後' })).toHaveAttribute('aria-pressed', 'true');
});

test('lumiveil: the 15-second walk can be won and never asks for the visitor location', async ({ page }) => {
  await page.addInitScript(() => {
    const asked = () => { document.documentElement.dataset.asked = 'yes'; };
    Object.assign(navigator.geolocation, { getCurrentPosition: asked, watchPosition: asked });
  });
  await page.goto('/zh/lumiveil');
  await jumpTo(page, '[data-game-board]');
  await page.locator('[data-game-start]').click();
  const board = page.locator('[data-game-board]');
  await board.press('ArrowUp');
  const [x, y] = await page.locator('[data-game-goal]').evaluate((el) => (el as HTMLElement).style.translate.split(' ').map(parseFloat));
  await board.click({ position: { x, y } });
  await expect(page.locator('[data-game-result]')).toHaveText('抵達地標', { timeout: 12_000 });
  await expect(page.locator('[data-game-reward]')).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-asked', 'yes');
});

test('lumiveil: scrolling through every chapter earns the badge', async ({ page }) => {
  await page.goto('/zh/lumiveil');
  await expect(page.locator('[data-badge]')).toBeEmpty();
  await page.evaluate(async () => {
    for (let y = 0; y <= document.documentElement.scrollHeight; y += window.innerHeight * 0.6) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((done) => setTimeout(done, 60));
    }
  });
  await expect(page.getByRole('progressbar', { name: '已探索' })).toHaveAttribute('aria-valuenow', '100');
  await expect(page.locator('[data-badge]')).toContainText('你已揭開 Lumiveil 的第一層迷霧。');
  await page.getByRole('button', { name: '收下徽章' }).click();
  await expect(page.locator('[data-badge]')).toBeEmpty();
});

test('lumiveil: stamps and badges open their records', async ({ page }) => {
  await page.goto('/zh/lumiveil');
  await jumpTo(page, '.lv-book');
  await page.getByRole('button', { name: /^法國/ }).click();
  await expect(page.locator('.lv-book__note')).toContainText('2026.09.05');
  await jumpTo(page, '.lv-badges');
  await page.getByRole('button', { name: '地下探險家' }).click();
  await expect(page.locator('#lv-badge-metro')).toContainText('64 / 100');
});

test('lumiveil: no download link is shown before the App Store page exists', async ({ page }) => {
  await page.goto('/zh/lumiveil');
  await expect(page.locator('.lv-store')).toHaveText(['即將在 App Store 推出', '即將在 App Store 推出']);
  await expect(page.locator('.site-nav__project-cta')).toHaveAttribute('href', '#download');
});
