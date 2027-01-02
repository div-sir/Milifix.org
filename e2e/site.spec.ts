import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('platform links to all standalone projects', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main h1')).toBeVisible();
  for (const href of ['/shrine.map', '/lumiveil', '/meridiel/', '/zh/travel', '/konbini', '/burger.builder/']) {
    await expect(page.locator(`main a[href="${href}"]`), href).toHaveCount(1);
  }
});

test('homepage opens on the brand name alone, with the first folder in view', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.home-hero')).toHaveText(/^\s*\S{7}\s*$/);
  await expect(page.locator('main h1')).toHaveAccessibleName('Milifix');
  await expect(page.locator('main h1')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.folder__tab').first()).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('homepage title letters open up under the pointer and settle again', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse only');
  await page.goto('/');
  const letter = page.locator('.hero-letter').nth(2);
  await letter.scrollIntoViewIfNeeded();
  const box = (await letter.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2 + 8, box.y + box.height / 2, { steps: 5 });
  await expect(letter).toHaveClass(/is-open/);
  await page.mouse.move(5, 5);
  await expect(letter).not.toHaveClass(/is-open/, { timeout: 8000 });
});

test('homepage scatters paper on click and cleans it up', async ({ page }) => {
  await page.goto('/');
  await page.locator('.hero-title').click();
  await expect(page.locator('.home-hero__scrap').first()).toBeAttached();
  await expect(page.locator('.home-hero__scrap')).toHaveCount(0);
});

test('homepage hero stays still with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('.hero-title').click();
  await expect(page.locator('.home-hero__scrap')).toHaveCount(0);
  // 路線仍然畫得出來
  expect(await page.locator('.home-hero__lines').evaluate((el) => {
    const canvas = el as HTMLCanvasElement;
    return canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data.some((value) => value > 0);
  })).toBe(true);
});

test('site navigation lists the main sections and marks the current one', async ({ page }) => {
  await page.goto('/zh/reports');
  const links = page.locator('#site-nav-menu a');
  await expect(links).toHaveText(['神社地圖', '超商必吃', '信用卡', '旅行報告', '文章']);
  await expect(page.locator('#site-nav-menu a[aria-current="page"]')).toHaveText('旅行報告');
});

test('a photo that fails to load does not widen its card', async ({ page }) => {
  await page.route('**/missing-photo.jpg', (route) => route.abort());
  await page.goto('/zh/solilium');
  // 測試環境沒有後台資料，自己放一張卡片進去
  await page.evaluate(() =>
    document.body.insertAdjacentHTML(
      'beforeend',
      '<section class="works"><div class="works-grid"><a class="work-item work-item--standard"><div class="work-item__inner"><img class="work-img" src="/missing-photo.jpg" alt="photo" width="800" height="600"></div></a></div></section>',
    ),
  );
  const image = page.locator('.work-img').last();
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete)).toBe(true);
  // 直式 3:4 卡片（手機 4:5）；被撐開時會變成照片的 4:3
  const { width, height } = (await page.locator('.work-item').last().boundingBox())!;
  expect(width).toBeLessThan(height);
});

test('platform no longer lists projects taken off the homepage', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.folder').first()).toBeVisible();
  await expect(page.locator('main a[href*="traffic.dashboard"], main a[href*="voidlane"]')).toHaveCount(0);
});

const litFolders = (page: Page) =>
  page.locator('.folder').evaluateAll((folders) =>
    folders.flatMap((f, i) => (getComputedStyle(f).getPropertyValue('--lit').trim() === '1' ? [i] : [])),
  );

test('homepage folders show project visuals in all languages', async ({ page }) => {
  for (const path of ['/', '/zh/', '/ja/']) {
    await page.goto(path);
    const links = page.locator('.folder__link');
    await expect(links.locator('.folder__paper[aria-hidden="true"]:has(img)')).toHaveCount(await links.count());
    await expect(links.locator('.folder__paper[data-visual="cards"] img')).toHaveCount(4);
    const local = links.locator('.folder__paper img[src^="/"]');
    await local.evaluateAll(async (images: HTMLImageElement[]) => {
      await Promise.all(images.map(image => {
        image.loading = 'eager';
        return image.decode();
      }));
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

const playingFolders = (page: Page) => page.locator('.folder__paper').evaluateAll(papers =>
  papers.flatMap((paper, i) => paper.getAnimations({ subtree: true })
    .some(a => a instanceof CSSAnimation && a.playState === 'running') ? [i] : []),
);

test('homepage only animates the expanded folder while it is in view', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/zh/');
  const folders = page.locator('.folder');
  await expect(folders).toHaveCount(10);
  for (let i = 0; i < 10; i++) {
    if (isMobile) {
      await page.locator('.folders').evaluate((stack, index) => {
        const start = scrollY + stack.getBoundingClientRect().top - innerHeight / 2;
        const end = Math.min(start + stack.clientHeight, document.documentElement.scrollHeight - innerHeight);
        scrollTo({ top: start + (end - start) * (index + 0.5) / stack.children.length, behavior: 'instant' });
      }, i);
    } else {
      await page.mouse.move(1, 1);
      await folders.nth(i).evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await folders.nth(i).locator('.folder__name').hover();
    }
    await expect.poll(() => playingFolders(page)).toEqual([i]);
    if (i === 3) {
      const frame = () => page.locator('.burger-turn').evaluate((el: HTMLCanvasElement) => {
        const ctx = el.getContext('2d')!;
        return ctx.getImageData(el.width / 2, el.height / 2, 1, 1).data[3] ? el.toDataURL().length : 0;
      });
      await expect.poll(frame).toBeGreaterThan(0);
      const first = await frame();
      await expect.poll(frame).not.toBe(first);
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => playingFolders(page)).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(() => playingFolders(page)).toEqual([9]);
  await page.mouse.move(1, 1);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(() => playingFolders(page)).toEqual([]);
});

test('homepage folder opens on hover without changing the page height', async ({ page, isMobile }) => {
  test.skip(isMobile, 'touch devices open folders by scrolling');
  await page.goto('/');
  expect(await litFolders(page)).toEqual([0]);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.locator('.folder__name').nth(2).hover();
  await expect.poll(() => litFolders(page)).toEqual([2]);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
});

test('homepage folder opens on keyboard focus', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard only');
  await page.goto('/');
  await page.locator('.folder__link').nth(2).focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('.folder__link').nth(3)).toBeFocused();
  expect(await litFolders(page)).toEqual([3]);
});

test('homepage folder opens on scroll for touch devices', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only');
  await page.goto('/');
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  const last = await page.locator('.folder').count() - 1;
  await expect.poll(() => litFolders(page)).toEqual([last]);
  await expect(page.locator('.folder__paper').last()).toBeInViewport();
});

test('platform links directly to Milifix reports', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main a[href="/reports"]')).toHaveCount(1);
});

test('Meridiel publishes its canonical URL', async ({ page }) => {
  await page.goto('/meridiel/');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://milifix.com/meridiel/');
});

test('Meridiel serves display fonts from its own origin', async ({ page }) => {
  const remoteFontRequests: string[] = [];
  const localFontResponses: import('@playwright/test').Response[] = [];
  page.on('request', (request) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(request.url())) remoteFontRequests.push(request.url());
  });
  page.on('response', (response) => {
    if (response.url().includes('/meridiel/fonts/') && response.url().endsWith('.woff2')) {
      localFontResponses.push(response);
    }
  });

  await page.goto('/meridiel/');
  await expect(page.getByRole('button', { name: 'Explore atlas' })).toBeVisible();
  await expect.poll(() => localFontResponses.length).toBeGreaterThan(0);
  expect(localFontResponses.every((response) => response.ok())).toBe(true);
  expect(remoteFontRequests).toEqual([]);
});

test('Meridiel can be explored without signing in', async ({ page }) => {
  await page.goto('/meridiel/');
  await expect(page.getByRole('button', { name: 'Explore atlas' })).toBeVisible();
  await page.getByRole('button', { name: 'Explore atlas' }).click();
  await expect(page.locator('.topbar')).toBeVisible();
  await expect(page.locator('.book-start')).toBeVisible();
  await expect(page.locator('script[data-meridiel-runtime*="globe.gl"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Open account menu' }).click();
  await expect(page.getByText('Local only · saved in this browser')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add flight' })).toBeVisible();
});

async function openMeridielImport(page: import('@playwright/test').Page) {
  await page.goto('/meridiel/');
  await page.getByRole('button', { name: 'Explore atlas' }).click();
  await expect(page.locator('.topbar')).toBeVisible();
  await page.getByRole('button', { name: 'Add flight' }).click();
  await page.getByRole('button', { name: 'Import CSV' }).click();
}

function csvFile(name: string, body: string) {
  return { name, mimeType: 'text/csv', buffer: Buffer.from(body, 'utf8') };
}

test('Meridiel imports a valid CSV into the flight log', async ({ page }) => {
  await openMeridielImport(page);
  await page.getByTestId('meridiel-csv-input').setInputFiles(csvFile('trip.csv', [
    'date,from,to,airline,flight_no',
    '2025-03-14,TPE,NRT,China Airlines,CI 100',
    '2025-03-20,NRT,TPE,EVA Air,BR 197',
  ].join('\n')));
  await expect(page.getByRole('status').filter({ hasText: '2 ready' })).toBeVisible();
  await page.getByRole('button', { name: 'Import 2 flights' }).click();
  await expect(page.getByRole('heading', { name: 'Add a flight' })).toHaveCount(0);
  // The log panel is hidden on phones but its rows stay in the DOM.
  await expect(page.locator('.open-memory')).toHaveCount(2);
});

test('Meridiel previews a partially invalid CSV and imports only the good rows', async ({ page }) => {
  await openMeridielImport(page);
  await page.getByTestId('meridiel-csv-input').setInputFiles(csvFile('mixed.csv', [
    'date,from,to',
    '2025-03-14,TPE,NRT',
    '2025-02-30,TPE,NRT',
    '2025-03-15,ZZZ,NRT',
    '2025-03-14,TPE,NRT',
  ].join('\n')));
  await expect(page.getByRole('status').filter({ hasText: '1 ready · 0 with warnings · 2 rejected · 1 duplicates skipped' })).toBeVisible();
  await expect(page.getByText('Unknown airport code “ZZZ”.')).toBeVisible();
  await page.getByRole('button', { name: 'Import 1 flights' }).click();
  await expect(page.locator('.open-memory')).toHaveCount(1);
});

test('Meridiel rejects an unusable CSV without touching the log', async ({ page }) => {
  await openMeridielImport(page);
  await page.getByTestId('meridiel-csv-input').setInputFiles(csvFile('notes.csv', 'hello,world\n1,2'));
  await expect(page.getByRole('alert')).toContainText('Missing required columns: date, from, to.');
  await expect(page.getByRole('button', { name: /^Import \d+ flights$/ })).toHaveCount(0);
  // The log sits behind the modal; nothing may have been written to it.
  await expect(page.locator('.open-memory')).toHaveCount(0);
});

test('Meridiel greets an empty atlas and finds flights in pasted booking text', async ({ page }) => {
  await page.goto('/meridiel/');
  await page.getByRole('button', { name: 'Explore atlas' }).click();
  await expect(page.getByRole('heading', { name: 'Your first flight' })).toBeVisible();
  await page.getByRole('button', { name: 'Paste a booking email' }).click();
  await page.getByRole('textbox', { name: 'Booking text' }).fill([
    'Fri, 14 Mar 2025   CI 100   Taipei TPE → Tokyo NRT',
    'Thu, 20 Mar 2025   CI 101   Tokyo NRT → Taipei TPE',
  ].join('\n'));
  await page.getByRole('button', { name: 'Find flights' }).click();
  await expect(page.getByRole('status').filter({ hasText: '2 ready' })).toBeVisible();
  await page.getByRole('button', { name: 'Import 2 flights' }).click();
  // The log panel is hidden on phones but its rows stay in the DOM.
  await expect(page.locator('.open-memory')).toHaveCount(2);
  await expect(page.getByRole('heading', { name: 'Your first flight' })).toHaveCount(0);
});

test('Meridiel share studio draws a story card and downloads it', async ({ page }) => {
  // Draws full-size share canvases from the world map: slow on CI's software GL.
  test.slow();
  await page.goto('/meridiel/');
  await page.getByRole('button', { name: 'Explore atlas' }).click();
  await page.getByRole('button', { name: 'Paste a booking email' }).click();
  await page.getByRole('textbox', { name: 'Booking text' }).fill([
    '14 Mar 2025  CI 100  Taipei TPE → Tokyo NRT',
    '20 Mar 2025  CI 101  Tokyo NRT → Taipei TPE',
  ].join('\n'));
  await page.getByRole('button', { name: 'Find flights' }).click();
  await page.getByRole('button', { name: 'Import 2 flights' }).click();
  await page.getByRole('button', { name: 'Open account menu' }).click();
  await page.locator('.am-item', { hasText: 'Share atlas' }).click();
  const preview = page.locator('.share-preview canvas');
  await expect(preview).toBeVisible();
  await expect.poll(() => preview.evaluate((c: HTMLCanvasElement) => c.height / c.width)).toBeCloseTo(16 / 9, 2);
  await page.getByRole('button', { name: 'Post 4:5' }).click();
  await expect.poll(() => preview.evaluate((c: HTMLCanvasElement) => c.height / c.width)).toBeCloseTo(5 / 4, 2);
  await page.getByRole('button', { name: 'Story 9:16' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download image' }).click();
  expect((await download).suggestedFilename()).toBe('meridiel-story.png');
  await expect(page.getByRole('button', { name: 'Make video' })).toBeEnabled();
});

test('Meridiel creates a public link that carries only public fields', async ({ page }) => {
  // Draws full-size share canvases from the world map: slow on CI's software GL.
  test.slow();
  const sent: unknown[] = [];
  await page.route('**/api/meridiel/share', async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 'abcdefgh23', expiresInDays: 400 }) });
  });
  await page.goto('/meridiel/');
  await page.getByRole('button', { name: 'Explore atlas' }).click();
  await page.getByRole('button', { name: 'Paste a booking email' }).click();
  await page.getByRole('textbox', { name: 'Booking text' }).fill('14 Mar 2025  CI 100  Taipei TPE → Tokyo NRT');
  await page.getByRole('button', { name: 'Find flights' }).click();
  await page.getByRole('button', { name: 'Import 1 flights' }).click();
  await page.getByRole('button', { name: 'Open account menu' }).click();
  await page.locator('.am-item', { hasText: 'Share atlas' }).click();
  await page.locator('.share-name').fill('Steven');
  await page.getByRole('button', { name: 'Create public link' }).click();
  await expect(page.getByRole('textbox', { name: 'Public link' })).toHaveValue(/\/meridiel\/s\/abcdefgh23$/);
  await expect(page.getByRole('button', { name: 'Update link with current flights' })).toBeVisible();
  const body = sent[0] as { action: string; name: string; owner: string; flights: Record<string, unknown>[] };
  expect(body).toMatchObject({ action: 'create', name: 'Steven' });
  expect(body.owner).toMatch(/^[a-f0-9]{32}$/);
  expect(Object.keys(body.flights[0]).sort()).toEqual(['airline', 'from', 'month', 'to']);
  expect(body.flights[0].month).toBe('2025-03');
  expect(JSON.stringify(body)).not.toContain('CI 100');
});

test('Meridiel opens a shared atlas read-only', async ({ page }) => {
  const TPE = { code: 'TPE', city: 'Taipei', country: 'Taiwan', cc: 'tw', lat: 25.08, lng: 121.23 };
  const NRT = { code: 'NRT', city: 'Tokyo', country: 'Japan', cc: 'jp', lat: 35.77, lng: 140.39 };
  await page.route('**/api/meridiel/share?id=abcdefgh23', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({ id: 'abcdefgh23', v: 1, name: 'Steven', createdAt: 1, updatedAt: 1, flights: [
      { month: '2025-03', airline: 'EVA Air', from: TPE, to: NRT },
      { month: '2025-03', airline: 'EVA Air', from: NRT, to: TPE },
    ] }),
  }));
  await page.goto('/meridiel/?s=abcdefgh23');
  await expect(page.getByText("Steven's flight atlas")).toBeVisible();
  await expect(page.getByRole('link', { name: 'Make your own' })).toHaveAttribute('href', '/meridiel/');
  await expect(page.locator('.log-row')).toHaveCount(2);
  const star = page.locator('.alliance-row', { hasText: 'Star Alliance' });
  await expect(star).toContainText('2 segments');
  await expect(star).toContainText('100% of your segments');
  // On phones the stats rail sits behind a tab, so check the link without requiring visibility.
  await expect(star.locator('a')).toHaveAttribute('href', '/zh/travel/programs/star-alliance/');
  await expect(page.getByRole('button', { name: 'Add flight' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Explore atlas' })).toHaveCount(0);
});

test('Meridiel explains an expired share link', async ({ page }) => {
  await page.route('**/api/meridiel/share?id=abcdefgh24', (route) => route.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"missing"}' }));
  await page.goto('/meridiel/?s=abcdefgh24');
  await expect(page.getByRole('alert')).toContainText('This link was removed or has expired.');
  await expect(page.getByRole('link', { name: 'Make your own' })).toBeVisible();
});

test('Meridiel switches to Traditional Chinese and remembers it', async ({ page }) => {
  await page.goto('/meridiel/');
  await page.getByRole('combobox', { name: 'Language' }).selectOption('zh-Hant');
  await expect(page.getByRole('button', { name: '開始探索' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant');
  await page.reload();
  await page.getByRole('button', { name: '開始探索' }).click();
  await expect(page.getByRole('button', { name: '新增航班', exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: '新增航班', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: '新增航班' })).toBeVisible();
});

test('Meridiel serves the globe land geometry from its own origin', async ({ page }) => {
  const remoteLandRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('raw.githubusercontent.com/vasturiano')) remoteLandRequests.push(request.url());
  });

  await page.goto('/meridiel/');
  const landResponse = page.waitForResponse((response) => (
    response.url().includes('/meridiel/data/ne_110m_admin_0_countries.geojson')
  ));
  await page.getByRole('button', { name: 'View demo' }).click();
  await page.getByRole('button', { name: 'Route map' }).click();
  expect((await landResponse).ok()).toBe(true);
  expect(remoteLandRequests).toEqual([]);
});

test('Meridiel serves flag artwork from its own origin', async ({ page }) => {
  const remoteFlagRequests: string[] = [];
  const spriteResponses: import('@playwright/test').Response[] = [];
  page.on('request', (request) => {
    if (request.url().includes('cdn.jsdelivr.net/gh/HatScripts')) remoteFlagRequests.push(request.url());
  });
  page.on('response', (response) => {
    if (response.url().includes('/meridiel/data/circle-flags.svg')) spriteResponses.push(response);
  });

  await page.goto('/meridiel/');
  await page.getByRole('button', { name: 'Explore atlas' }).click();
  await expect(page.locator('.topbar')).toBeVisible();
  await page.getByRole('button', { name: 'Add flight' }).click();
  await expect(page.getByRole('heading', { name: 'Add a flight' })).toBeVisible();
  const airportFields = page.getByPlaceholder('Type a city or code');
  await airportFields.nth(0).fill('SFO');
  await airportFields.nth(0).press('Enter');
  await airportFields.nth(1).fill('JFK');
  await airportFields.nth(1).press('Enter');
  await page.getByRole('button', { name: 'Add to log' }).click();
  await page.getByRole('button', { name: 'Passport', exact: true }).click();
  await expect(page.locator('.flag')).toHaveCount(1);
  await expect(page.locator('#meridiel-flag-sprite')).toHaveCount(1);
  await expect(page.locator('.flag > svg').first()).toBeVisible();
  await expect.poll(() => spriteResponses.length).toBe(1);
  expect(spriteResponses[0].ok()).toBe(true);
  expect(remoteFlagRequests).toEqual([]);
});

test('Meridiel loads global reference data only when adding a flight', async ({ page }) => {
  const referenceRequests: string[] = [];
  const referenceResponses: import('@playwright/test').Response[] = [];
  const remoteReferenceRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/meridiel/data/openflights-')) referenceRequests.push(request.url());
    if (request.url().includes('raw.githubusercontent.com/jpatokal/openflights')) remoteReferenceRequests.push(request.url());
  });
  page.on('response', (response) => {
    if (response.url().includes('/meridiel/data/openflights-')) referenceResponses.push(response);
  });

  await page.goto('/meridiel/');
  await page.waitForTimeout(1_500);
  expect(referenceRequests).toEqual([]);

  await page.getByRole('button', { name: 'Explore atlas' }).click();
  await expect(page.locator('.topbar')).toBeVisible();
  await page.waitForTimeout(1_500);
  expect(referenceRequests).toEqual([]);

  await page.getByRole('button', { name: 'Add flight' }).click();
  await expect(page.getByRole('heading', { name: 'Add a flight' })).toBeVisible();
  await expect.poll(() => referenceRequests.length, { timeout: 5_000 }).toBe(2);
  await expect.poll(() => referenceResponses.length, { timeout: 5_000 }).toBe(2);
  expect(referenceResponses.every((response) => response.ok())).toBe(true);
  expect(remoteReferenceRequests).toEqual([]);
});

test('Meridiel loads Google Identity Services only on sign-in intent', async ({ page }) => {
  const gisRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('accounts.google.com/gsi/client')) gisRequests.push(request.url());
  });
  await page.route('https://accounts.google.com/gsi/client', (route) => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.google={accounts:{oauth2:{initTokenClient:()=>({requestAccessToken:()=>{}})}}};',
  }));

  await page.goto('/meridiel/');
  await page.waitForTimeout(1_500);
  expect(gisRequests).toEqual([]);

  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await expect.poll(() => gisRequests.length).toBe(1);
  await expect(page.locator('script[data-meridiel-gis="true"]')).toHaveCount(1);
});

test('standalone projects do not link back to the platform homepage', async ({ page }) => {
  for (const path of ['/lumiveil', '/meridiel/', '/zh/travel', '/konbini']) {
    await page.goto(path);
    await expect(page.locator('a[href="/"], a[href="/zh/"]'), path).toHaveCount(0);
  }
});

test('Milifix reports can return to the platform homepage', async ({ page }) => {
  // 報告書介面為三語，各語系的報告頁都要能回到「自己語系」的平台首頁。
  for (const [path, home] of [
    ['/reports/japan-jr-pass-2026', '/'],
    ['/zh/reports/japan-jr-pass-2026', '/zh/'],
    ['/ja/reports/japan-jr-pass-2026', '/ja/'],
  ]) {
    await page.goto(path);
    await expect(page.locator(`a[href="${home}"]`).first(), path).toBeVisible();
  }
});

test('JR Pass report loads its MapLibre worker', async ({ page }) => {
  const workerResponse = page.waitForResponse((response) => (
    response.url().includes('maplibre-gl-worker')
  ));

  await page.goto('/reports/japan-jr-pass-2026');
  expect((await workerResponse).ok()).toBe(true);
});

test('Travel has one canonical Traditional Chinese entry', async ({ page }) => {
  await page.goto('/zh/travel');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant');
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/zh\/travel\/?$/);
});

test('Travel uses the same issuer face in the directory, comparison and card page', async ({ page }) => {
  await page.goto('/zh/travel/');
  expect(await page.locator('#card-grid > [data-slug]').count()).toBeGreaterThan(0);
  const card = page.locator('#card-grid > [data-slug="ctbc-ana-infinite"]');
  const image = card.locator('.card-face img');
  await image.scrollIntoViewIfNeeded();
  await image.evaluate((el: HTMLImageElement) => el.decode());
  const src = await image.getAttribute('src');
  await card.locator('[data-compare-slug]').click();
  await page.locator('#travel-compare').click();
  await expect(page.locator('.cg__header img')).toHaveAttribute('src', src!);
  await page.locator('.cg__name').click();
  await expect(page.locator('.card-detail__face img')).toHaveAttribute('src', src!);
  await expect(page.locator('.card-detail__face a')).toHaveAttribute('href', /^https:\/\//);
});

test('Travel benefit icons share filter state and keep the bank artwork in changes', async ({ page, isMobile }) => {
  await page.goto('/zh/travel/');
  const cards = page.locator('#card-grid > [data-slug]');
  const total = await cards.count();
  expect(total).toBeGreaterThan(0);
  const quick = page.locator('.quick-benefits [data-value="lounge"]');
  await expect.poll(() => quick.locator('use').evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThan(0);
  await quick.click();
  await expect(quick).toHaveAttribute('aria-pressed', 'true');
  const matching = await cards.evaluateAll(items => items.filter(item =>
    item.getAttribute('data-benefits')?.split(',').includes('lounge')).length);
  await expect(cards.filter({ visible: true })).toHaveCount(matching);
  await page.locator(isMobile ? '[data-panel="filter"]' : '[data-panel="benefit"]').click();
  const tag = page.locator('#card-filters [data-value="lounge"]');
  await expect(tag).toHaveAttribute('aria-pressed', 'true');
  await tag.click();
  await expect(quick).toHaveAttribute('aria-pressed', 'false');
  await expect(cards.filter({ visible: true })).toHaveCount(total);
  await page.keyboard.press('Escape');

  const face = await page.locator('[data-slug="taishin-flygo"] .card-face img').getAttribute('src');
  await page.locator('#changes-2027 > summary').click();
  const link = page.locator('.delta-cards a[href*="taishin-flygo"]').first();
  await expect(link.locator('img')).toHaveAttribute('src', face!);
  await link.click();
  const terms = page.locator('#changes-2027 .travel-terms').first();
  await expect(terms.locator('p')).toBeHidden();
  await terms.locator('summary').press('Enter');
  await expect(terms.locator('p')).toBeVisible();
  const benefit = page.locator('.card-benefit-item .travel-terms').first();
  await benefit.locator('summary').click();
  await expect(benefit.locator('span').first()).toBeVisible();
});

test('Travel filters, restores default order and compares cards by keyboard', async ({ page, isMobile }) => {
  await page.goto('/zh/travel/');
  const cards = page.locator('#card-grid > [data-slug]');
  const count = await cards.count();
  expect(count).toBeGreaterThan(0);
  const first = cards.first();
  const original = await first.getAttribute('data-slug');
  await expect(first.locator('[data-compare-slug]')).toBeVisible();
  await expect(first.locator('h3')).toBeVisible();
  if (Number(await first.getAttribute('data-benefit-count')) > 0) {
    await expect(first.locator('.wallet-card__link li').first()).toBeVisible();
  }

  const filter = page.locator(isMobile ? '[data-panel="filter"]' : '[data-panel="bank"]');
  await filter.click();
  const bank = page.locator('[data-filter="bank"]').first();
  await bank.click();
  await expect(cards.filter({ visible: true }).first()).toHaveAttribute('data-bank', (await bank.getAttribute('data-value'))!);
  await page.keyboard.press('Escape');
  await expect(filter).toBeFocused();
  await page.locator('#card-clear').click();
  await page.locator('#card-search').fill('no such issuer or card');
  await expect(page.locator('#card-empty')).toBeVisible();
  await page.locator('#card-empty-clear').click();
  await expect(cards.filter({ visible: true })).toHaveCount(count);
  await page.locator('#card-sort').selectOption('fee-desc');
  await page.locator('#card-sort').selectOption('default');
  await expect(first).toHaveAttribute('data-slug', original!);

  await first.locator('[data-compare-slug]').press('Enter');
  await expect(page.locator('#travel-compare-count')).toHaveText('1/4');
  const compare = page.locator('#travel-compare');
  await compare.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.cg__remove')).toHaveAttribute('data-remove-slug', original!);
  await page.keyboard.press('Escape');
  await expect(compare).toBeFocused();
});

test('primary public pages have no critical axe violations', async ({ page }) => {
  for (const path of ['/', '/konbini', '/zh/travel', '/zh/privacy', '/zh/terms']) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).disableRules(['color-contrast']).analyze();
    expect(results.violations.filter((violation) => violation.impact === 'critical'), path).toEqual([]);
  }
});

test('Meridiel opens the date picker only from the date field', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __pickerCalls: number }).__pickerCalls = 0;
    HTMLInputElement.prototype.showPicker = function () {
      (window as unknown as { __pickerCalls: number }).__pickerCalls += 1;
    };
  });
  const pickerCalls = () => page.evaluate(() => (window as unknown as { __pickerCalls: number }).__pickerCalls);
  await page.goto('/meridiel/');
  await page.getByRole('button', { name: 'Explore atlas' }).click();
  await page.getByRole('button', { name: 'Add flight' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a flight' });
  await expect(dialog).toBeVisible();

  await dialog.getByPlaceholder('Name or IATA code').click();
  await dialog.getByPlaceholder('e.g. CI 100').click();
  await dialog.getByRole('button', { name: 'More details' }).click();
  await dialog.getByPlaceholder('e.g. Boeing 787').click();
  await dialog.getByPlaceholder('Type a city or code').first().click();
  expect(await pickerCalls()).toBe(0);

  await dialog.getByText('Date', { exact: true }).click();
  expect(await pickerCalls()).toBe(1);
});

test('Meridiel dialogs keep keyboard focus and hand it back on close', async ({ page }) => {
  await page.goto('/meridiel/');
  await page.getByRole('button', { name: 'Explore atlas' }).click();
  const opener = page.getByRole('button', { name: 'Add flight' });
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Add a flight' });
  await expect(dialog).toBeVisible();

  // Focus starts inside the dialog, Tab never leaves it, and the page
  // behind is out of reach.
  expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  for (let i = 0; i < 25; i += 1) {
    await page.keyboard.press(i % 7 === 6 ? 'Shift+Tab' : 'Tab');
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await expect(page.locator('.topbar')).toHaveJSProperty('inert', true);
  await expect(page.locator('.toast-wrap')).toHaveAttribute('aria-live', 'polite');

  // Escape in an open suggestion list closes only the list.
  const from = dialog.getByPlaceholder('Type a city or code').first();
  await from.fill('Tok');
  await expect(dialog.locator('.suggest-list')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog.locator('.suggest-list')).toHaveCount(0);
  await expect(dialog).toBeVisible();

  // A second Escape closes the dialog and focus returns to the opener.
  await dialog.getByRole('button', { name: 'More details' }).focus();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(page.locator('.topbar')).toHaveJSProperty('inert', false);
});

test('Travel links confirmed 2027 changes to the affected cards and preserves comparison', async ({ page }) => {
  await page.goto('/zh/travel/#changes-2027');
  const cards = page.locator('#card-grid > [data-slug]');
  expect(await cards.count()).toBeGreaterThan(0);
  const changes = page.locator('#changes-2027');
  await expect(changes).toHaveAttribute('open', '');
  await page.locator('.delta-overview a').click();
  await expect(page).toHaveURL(/#changes-rail$/);
  await expect(page.locator('#changes-rail h3')).toBeInViewport();
  const affected = await cards.locator('.wallet-change').count();
  await page.locator('#changes-only').click();
  await expect(cards.filter({ visible: true })).toHaveCount(affected);
  await expect(page).toHaveURL(/changes=2027/);
  await page.locator('#card-search').fill('Costco');
  await expect(cards.filter({ visible: true })).toHaveCount(1);
  const costco = cards.filter({ visible: true }).first();
  await costco.locator('[data-compare-slug]').click();
  await page.locator('#travel-compare').click();
  const first = page.locator('.cg__section').first();
  await expect(first).toContainText('高鐵商務升等終止');
  await expect(first).not.toContainText('澳紐交易回饋');
  await page.keyboard.press('Escape');
  await page.locator('#card-clear').click();
  await expect(page).not.toHaveURL(/changes=2027/);
  await expect(cards.filter({ visible: true })).toHaveCount(await cards.count());
  await page.locator('[data-slug="taishin-flygo"] .wallet-change').click();
  await expect(page.locator('section#changes-2027')).toContainText('2,000 萬元');
  await expect(page.locator('.delta-sources').first().locator('a').first()).toHaveAttribute('href', /^https:/);
});

test('Travel cards flip on hover or tap and keep details and comparison separate', async ({ page, isMobile }) => {
  await page.goto('/zh/travel/');
  const cards = page.locator('#card-grid > [data-slug]');
  const total = await cards.count();
  expect(total).toBeGreaterThan(0);
  await expect(cards.locator('button.card-flip')).toHaveCount(total);
  const tile = page.locator('[data-slug="taishin-jko"]');
  const flip = tile.locator('.card-flip');
  const back = flip.locator('.card-flip__back');
  await flip.scrollIntoViewIfNeeded();
  await expect(back).toBeHidden();
  const before = await tile.boundingBox();
  if (isMobile) await flip.tap();
  else await flip.hover();
  await expect(flip).toHaveAttribute('aria-pressed', 'true');
  await expect(back).toHaveAttribute('aria-hidden', 'false');
  await expect(back).toBeVisible();
  await expect(flip.locator('.card-flip__front')).toBeHidden();
  await expect(back).toContainText('重點權益');
  await expect(back).toContainText('2027 權益異動');
  await expect(back.locator('.card-flip__year ~ .card-flip__line')).toHaveCount(4);
  await expect(back).toContainText('33,500');
  await expect(flip.locator('.card-flip__stage')).toHaveCSS('transform', /matrix3d\(-1,/);
  expect((await tile.boundingBox())?.height).toBe(before?.height);
  if (isMobile) await flip.tap();
  else await page.mouse.move(0, 0);
  await expect(flip).toHaveAttribute('aria-pressed', 'false');
  await expect(flip.locator('.card-flip__stage')).toHaveCSS('transform', 'none');
  await tile.locator('[data-compare-slug]').click();
  await expect(page.locator('#travel-compare-count')).toHaveText('1/4');
  await tile.locator('.wallet-card__link').click();
  const detail = page.locator('.card-detail__face .card-flip');
  await expect(detail).toHaveAttribute('aria-pressed', 'false');
  if (isMobile) await detail.tap();
  else await detail.hover();
  await expect(detail).toHaveAttribute('aria-pressed', 'true');
  await expect(detail.locator('.card-flip__back')).toContainText('33,500');
});

test('Travel card flip works by keyboard with reduced motion and without artwork', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/zh/travel/');
  expect(await page.locator('#card-grid > [data-slug]').count()).toBeGreaterThan(0);
  const fallback = page.locator('[data-slug="fubon-amiles-classic"] .card-flip');
  await fallback.press('Enter');
  await expect(fallback).toHaveAttribute('aria-pressed', 'true');
  await expect(fallback.locator('.card-flip__back')).toContainText('澳紐');
  await expect(fallback.locator('.card-flip__stage')).toHaveCSS('transition-duration', '0s');
  await fallback.press('Escape');
  await expect(fallback).toHaveAttribute('aria-pressed', 'false');
  const noChanges = page.locator('[data-slug="hsbc-traveller"] .card-flip');
  await noChanges.press('Space');
  await expect(noChanges).toHaveAttribute('aria-pressed', 'true');
  await expect(noChanges.locator('.card-flip__pending')).toContainText('尚未查到已公告的異動');
  await noChanges.press('Space');
  await expect(noChanges).toHaveAttribute('aria-pressed', 'false');
});
