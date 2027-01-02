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

test.describe('touch controls', () => {
  test.use({ hasTouch: true });

  test('the first tap reaches the menu without waiting for a transition', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 393, height: 695 });
    await page.goto('/zh/travel/lounges/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#page-transition')).toHaveCSS('display', 'none');
    const toggle = page.locator('.site-nav__toggle');
    await toggle.tap();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  test('landscape previews keep every project title below the fixed menu', async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    await page.goto('/zh/');
    for (const width of [568, 852]) {
      await page.setViewportSize({ width, height: width === 568 ? 320 : 393 });
      const bottom = await page.locator('.site-nav').evaluate(el => el.getBoundingClientRect().bottom);
      const folders = page.locator('.folder');
      await expect(folders).toHaveCount(10);
      for (const item of await folders.all()) {
        await item.evaluate((el: HTMLElement, bar) => {
          const stack = el.parentElement!;
          const center = stack.getBoundingClientRect().top + el.offsetTop + (el.offsetHeight - el.querySelector<HTMLElement>('.folder__tab')!.offsetHeight) / 2;
          scrollBy({ top: center - (innerHeight + bar) / 2, behavior: 'instant' });
        }, bottom);
        await expect(item).toHaveClass(/is-open/);
        await expect(item.locator('.folder__paper')).toBeInViewport({ ratio: 1 });
        expect((await item.locator('.folder__name').boundingBox())!.y).toBeGreaterThanOrEqual(bottom);
      }
    }
  });

  test('the camera does not cover the center of either photo', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 695 });
    await page.goto('/meridiel/');
    const place = page.locator('.photo-bar b');
    const original = await place.innerText();
    await page.locator('.instant.before').tap();
    await expect(place).not.toHaveText(original);
    await page.locator('.instant.after').tap();
    await expect(place).toHaveText(original);
    await expectSeparate(page, '.cam-key.back', '.cam-key.forward');
  });

  test('sheet handles, file disclosures and room controls have room for a finger', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1048 });
    await page.route('**/api/burger-builder/v2/rooms', route =>
      route.fulfill({ json: { available: true } }));
    for (const [path, selector] of [
      ['/ekispell/', 'main details summary'],
      ['/burger.builder/', '.group-room summary'],
      ['/zh/shrine.map/', '.shrine-sheet__handle'],
    ]) {
      if (path === '/zh/shrine.map/') await page.setViewportSize({ width: 393, height: 695 });
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const control = page.locator(selector).first();
      await expect(control).toBeVisible();
      await expect.poll(async () => (await control.boundingBox())?.height ?? 0, selector).toBeGreaterThanOrEqual(44);
    }
  });
});
