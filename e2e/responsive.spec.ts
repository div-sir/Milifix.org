import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

const phones = [{ width: 320, height: 568 }, { width: 568, height: 320 }];
const tablets = [{ width: 768, height: 1024 }, { width: 1024, height: 768 }];

const layouts = {
  'navigation and reading': ['/', '/linktree/', '/404.html', '/ja/blog/', '/zh/reports/', '/zh/solilium/'],
  'travel and food': ['/zh/travel/', '/zh/travel/lounges/', '/zh/konbini/', '/burger.builder/'],
  'standalone tools': ['/ekispell/', '/agent.ready/', '/traffic.dashboard/', '/meridiel/'],
};

for (const [section, paths] of Object.entries(layouts)) {
  test(section + ' fit the viewport before and after rotation', async ({ page, isMobile }) => {
    const sizes = isMobile ? phones : tablets;
    for (const path of paths) {
      await page.setViewportSize(sizes[0]);
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.ok(), path).toBe(true);
      await page.evaluate(() => document.fonts.ready);
      for (const { width, height } of sizes) {
        await page.setViewportSize({ width, height });
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
      }
    }
  });
}

test('short screens can scroll the whole menu and return to desktop navigation', async ({ page }) => {
  await page.setViewportSize(phones[1]);
  await page.goto('/');
  const toggle = page.locator('.site-nav__toggle');
  await toggle.click();
  const drawer = page.locator('.site-nav__flyout');
  await expect(drawer).toBeInViewport({ ratio: 1 });
  await drawer.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await expect(drawer.locator('a:visible,button:visible').last()).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 820, height: 690 });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('body')).not.toHaveCSS('overflow-y', 'hidden');
});

async function expectSeparate(page: Page, first: string, second: string) {
  const a = (await page.locator(first).boundingBox())!;
  const b = (await page.locator(second).boundingBox())!;
  expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y,
    first + ' overlaps ' + second).toBe(true);
}

test('Lumiveil controls stay clear of the introduction', async ({ page, isMobile }) => {
  await page.goto('/lumiveil/');
  await page.evaluate(() => document.fonts.ready);
  for (const size of (isMobile ? phones : tablets)) {
    await page.setViewportSize(size);
    await expectSeparate(page, '.lv-hero__copy', '.lv-hero__tools');
  }
});

test('the JR Pass title, description and route buttons stay separate', async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? phones[0] : tablets[0]);
  await page.goto('/reports/japan-jr-pass-2026/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#immersive-hud-title')).not.toBeEmpty();
  await expect(page.locator('#immersive-hud-desc')).not.toBeEmpty();
  await page.evaluate(() => document.fonts.ready);
  await expectSeparate(page, '#immersive-hud-title-cluster', '#immersive-hud-desc');
  // The two train names here wrap onto extra lines at tablet widths.
  const station = page.locator('.immersive-anchor[data-stop-id="minami-sakurai-sta"]');
  await station.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const stationName = await station.getAttribute('data-title');
  await expect(page.locator('#immersive-hud-title')).toHaveText(stationName!);
  await expect(page.locator('#immersive-hud-transport')).toBeVisible();
  if (!isMobile) {
    await expect(page.locator('#immersive-hud-route')).toBeVisible();
    await expectSeparate(page, '#immersive-hud-transport', '#immersive-hud-route');
  }
  await page.setViewportSize(phones[1]);
  await expect(page.locator('#immersive-route-next')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#immersive-hud-title')).toHaveText(stationName!);
  await expectSeparate(page, '.immersive-hud__transport', '.immersive-mobile-route');
  await expectSeparate(page, '#immersive-hud-title-cluster', '.immersive-mobile-route');
});
