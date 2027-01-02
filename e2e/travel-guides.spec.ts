import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('TRAVEL directories', () => {
  test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); });

  test('legacy tabs open separate, accessible pages with active navigation', async ({ page, isMobile }) => {
    for (const section of ['airlines', 'lounges', 'programs']) {
      await page.goto('/zh/travel/#' + section);
      await expect(page).toHaveURL(new RegExp('/zh/travel/' + section + '/?$'));
      const nav = page.locator(isMobile ? '.dock-nav__section[aria-current]' : '.travel-tabs a[aria-current]');
      await expect(nav).toBeVisible();
      await expect(nav).toHaveAttribute('href', '/zh/travel/' + section + '/');
      await expect(page.locator('[data-result]').first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      expect((await new AxeBuilder({ page }).include('main').analyze()).violations).toEqual([]);
    }
  });

  test('filters survive the globe, shared URLs and airline detail navigation', async ({ page }) => {
    await page.goto('/zh/travel/airlines/');
    await page.locator('[data-value="star-alliance"]').click();
    const visible = page.locator('.air-row:visible');
    const count = await visible.count();
    expect(count).toBeGreaterThan(1);
    await page.locator('[data-view="globe"]').click();
    const links = page.locator('.sphere-nodes a');
    await expect(links).toHaveCount(count);
    await expect(page.locator('#sphere-motion')).toHaveText('開始旋轉');
    const position = () => links.first().evaluate(el => el.style.transform);
    const start = await position();
    await page.locator('[data-turn="1"]').click();
    expect(await position()).not.toBe(start);
    await page.locator('#guide-search').fill('br');
    await expect(links).toHaveCount(1);
    await page.reload();
    await expect(links).toHaveCount(1);
    await expect(links.first()).toHaveAccessibleName(/長榮航空/);
    await links.first().press('Enter');
    await expect(page.locator('h1')).toHaveText('長榮航空');
    await expect(page.locator('.related-credit-card').first()).toBeVisible();
    await expect(page.locator('.air-identity a')).toHaveAttribute('href', /programs\/star-alliance/);
    await expect(page.locator('.air-grid .air-row').first()).toBeVisible();
    await page.goBack();
    await expect(page.locator('#guide-search')).toHaveValue('br');
    await page.locator('[data-view="list"]').click();
    await expect(visible).toHaveCount(1);
    await page.locator('#guide-search').fill('不存在的航空');
    await expect(page.locator('#guide-empty')).toBeVisible();
    await page.locator('#guide-empty button').click();
    expect(await visible.count()).toBeGreaterThan(count);
  });

  test('airport, terminal and pass filters combine and invalid terminals clear', async ({ page }) => {
    await page.goto('/zh/travel/lounges/');
    const airport = page.locator('select[name=airport]');
    const terminal = page.locator('select[name=terminal]');
    await airport.selectOption('TPE');
    await terminal.selectOption('T1');
    await page.locator('[data-value=priority-pass]').click();
    await expect(page.locator('select[name=network]')).toHaveValue('priority-pass');
    const lounge = page.locator('a[href*="plaza-premium-tpe-t1-c"]').first();
    await expect(lounge).toBeVisible();
    await expect(page.locator('[data-terminal=T2]:visible')).toHaveCount(0);
    await page.reload();
    await lounge.click();
    await page.locator('.guide-links a[href*="priority-pass"]').click();
    await page.locator('.guide-links a[href*="network="]').click();
    await expect(page.locator('select[name=network]')).toHaveValue('priority-pass');
    await airport.selectOption('TPE');
    await terminal.selectOption('T1');
    await airport.selectOption('HND');
    await expect(terminal).toHaveValue('');
    await expect(page.locator('#guide-empty')).toBeVisible();
    await page.locator('#guide-empty button').click();
    await expect(page.locator('#guide-empty')).toBeHidden();
  });

  test('membership search and alliance links lead to matching airlines', async ({ page }) => {
    await page.goto('/zh/travel/programs/');
    await page.locator('[data-value=hotel-program]').click();
    await page.locator('#guide-search').fill('Titanium');
    await expect(page.locator('[data-result]:visible')).toHaveCount(1);
    await page.locator('[data-program=marriott-bonvoy]').click();
    await expect(page.locator('.program-tiers__table')).toContainText('Titanium');
    await page.locator('.travel-detail__back').click();
    await page.locator('[data-value=airline-alliance]').click();
    await page.locator('#guide-search').fill('長榮');
    await page.locator('[data-program=star-alliance]').click();
    await page.locator('.guide-links a[href*="alliance="]').click();
    await expect(page.locator('[data-value=star-alliance]')).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('[data-code=BR]')).toBeVisible();
    await expect(page.locator('[data-code=CI]')).toBeHidden();
  });
});

test('TRAVEL card details accept the first tap while page modules are loading', async ({ page, isMobile }) => {
  const { promise, resolve } = Promise.withResolvers<void>();
  // Let the page transition reveal the card, but hold back the next module.
  await page.route('**/_astro/SiteNav*.js', async route => {
    await promise;
    await route.continue();
  });
  const card = page.locator('.card-detail__face .card-flip');
  try {
    await page.goto('/zh/travel/cards/taishin-jko/', { waitUntil: 'commit' });
    if (isMobile) await card.tap();
    else await card.hover();
    await expect(card).toHaveAttribute('aria-pressed', 'true');
  } finally {
    resolve();
  }
  await page.waitForLoadState('domcontentloaded');
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  if (isMobile) await card.tap();
  else await card.press('Escape');
  await expect(card).toHaveAttribute('aria-pressed', 'false');
});
