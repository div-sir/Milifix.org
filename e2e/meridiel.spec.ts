import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const records = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('fa-flights:local') || '[]'));
const showLog = async (page: Page) => {
  await button(page, 'Journal').click();
};
async function start(page: Page) {
  await page.goto('/meridiel/');
  await button(page, 'Explore atlas').click();
}
async function loadFile(page: Page, contents: string) {
  await page.getByTestId('backup-input').setInputFiles({
    name: 'log.json', mimeType: 'application/json', buffer: Buffer.from(contents),
  });
}
const flights = [
  { id: 'old', date: '2024-04-10', o: 'TPE', d: 'NRT', airline: 'EVA Air', flightNo: 'BR 198', fav: true, updatedAt: 10 },
  { id: 'new', date: '2025-06-15', o: 'HND', d: 'SFO', notes: 'Private detail', updatedAt: 20 },
  { id: 'gone', deletedAt: 30, updatedAt: 30 },
];

for (const colorScheme of ['light', 'dark'] as const) {
  test('Meridiel keeps the add button label readable in ' + colorScheme + ' mode', async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await start(page);
    await button(page, 'Add flight').click();
    const submit = button(page, 'Add to log');
    await expect(submit).toBeVisible();
    const { foreground, background } = await submit.evaluate(element => {
      const style = getComputedStyle(element);
      return { foreground: style.color, background: style.backgroundColor };
    });
    expect(foreground).not.toBe(background);
  });
}

test('Meridiel keeps both start buttons in view on a small landscape phone', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('/meridiel/');
  await expect(button(page, 'Explore atlas')).toBeInViewport({ ratio: 1 });
  await expect(button(page, 'Continue with Google')).toBeInViewport({ ratio: 1 });
});

test('Meridiel reviews AI drafts on small screens before saving', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/meridiel/?demo=1#ai');
  const dialog = page.locator('.pass-reader');
  await expect(dialog.locator('code')).toContainText('/mcp/meridiel');
  await dialog.locator('textarea').fill('2025-09-28 TPE NRT BR198');
  await dialog.locator('.reader-ai .btn-accent').click();
  await expect(dialog.locator('fieldset input').first()).toHaveValue('TPE');
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  expect(await records(page)).toEqual([]);
});

test('Meridiel shares the site theme and keeps the pixel wordmark accessible without motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('portfolio-theme', 'dark'));
  await page.goto('/meridiel/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const heading = page.getByRole('heading', { name: 'Meridiel', exact: true });
  await expect(heading).toBeInViewport({ ratio: 1 });
  await expect(heading.locator('.pixel-letter svg')).toHaveCount(8);
  await expect(heading).toHaveText('MERIDIEL');
  await page.locator('.lcd').click();
  await expect(page.locator('.lcd img')).toHaveAttribute('src', 'art/club/Taipei.png');
  await expect(page.locator('.lcd img')).toHaveCSS('animation-name', 'none');
  await button(page, 'Toggle theme').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await page.evaluate(() => localStorage.getItem('portfolio-theme'))).toBe('light');
  for (const locale of ['ja', 'zh-Hant', 'en']) {
    await page.getByRole('combobox').selectOption(locale);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    expect(await page.locator('.welcome').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  await button(page, 'Explore atlas').click();
  await expect(page.locator('.porthole')).toHaveCount(0);
  await expect(page.locator('.topbar')).toBeVisible();
});

test('Meridiel opens Photo Club by default and keeps the window seat and pairs each sky with a wallpaper', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/meridiel/');
  await expect(page.locator('.photo-club .digicam')).toBeVisible();
  await expect(page.locator('.lcd img')).toHaveAttribute('src', 'art/club/Kamakura.png');
  await expect(page.locator('.compare')).toHaveCount(0);
  await page.goto('/meridiel/?cover=window');
  await expect(page.locator('.airfield')).toHaveCount(0);
  const sky = page.locator('.glass .lit');
  await expect(sky).toHaveAttribute('src', 'art/window/dusk.png');
  await button(page, 'Change the view').click();
  await expect(button(page, 'Starlight')).toHaveAttribute('aria-pressed', 'true');
  await expect(sky).toHaveAttribute('src', 'art/window/night.png');
  await expect(page.locator('.shade')).toHaveCSS('animation-name', 'none');
  await button(page, 'Daylight').click();
  await expect(sky).toHaveAttribute('src', 'art/window/day.png');
  const file = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download wallpaper' }).click();
  expect((await file).suggestedFilename()).toBe('Meridiel-12A-day.webp');
  await page.getByRole('link', { name: 'Airport' }).click();
  await expect(page.locator('.airfield')).toBeVisible();
  await button(page, 'Take off for the next destination').click();
  await expect(page.getByText('Taipei, Taiwan')).toBeVisible();
  await expect(page.locator('.landscape.visible')).toHaveAttribute('src', 'art/taipei-sky.png');
  const plane = page.locator('.aircraft img');
  await expect(plane).toHaveCSS('animation-name', 'none');
  await expect(plane).toHaveCSS('image-rendering', 'pixelated');
  await expect(plane).toHaveJSProperty('naturalWidth', 86);
  await expect(page.locator('.local-time time')).toHaveText(/^\d\d:\d\d$/);
  await page.getByRole('link', { name: 'Window seat' }).click();
  await expect(page.locator('.porthole')).toBeVisible();
  expect(await page.locator('.welcome').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('Meridiel previews do not replace an existing account or flight log', async ({ page }) => {
  await page.goto('/meridiel/');
  const account = { name: 'Sample', mode: 'local', initial: 'S' };
  await page.evaluate(({ account, flights }) => {
    localStorage.setItem('fa-account', JSON.stringify(account));
    localStorage.setItem('fa-flights:local', JSON.stringify(flights));
  }, { account, flights });
  await page.reload();
  await expect(page.locator('.topbar')).toBeVisible();
  await page.goto('/meridiel/?cover=window');
  await button(page, 'Change the view').click();
  await expect(page.locator('.shade')).toHaveCSS('animation-name', 'lower');
  await expect(button(page, 'Continue with Google')).toHaveCount(0);
  await button(page, 'My atlas').click();
  await expect(page.locator('.topbar')).toBeVisible();
  expect(await records(page)).toEqual(flights);
  expect(await page.evaluate(() => localStorage.getItem('fa-account'))).toBe(JSON.stringify(account));
});

test('Meridiel cycles all panoramas and downloads the selected wallpaper', async ({ page }) => {
  await page.goto('/meridiel/?cover=airport');
  await button(page, 'Previous destination').click();
  await expect(page.getByText('Matterhorn, Switzerland')).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download wallpaper' }).click();
  expect((await download).suggestedFilename()).toBe('Meridiel-alps.webp');
  await button(page, 'Take off for the next destination').click();
  await expect(page.getByText('Mount Fuji, Japan')).toBeVisible();
  await expect(page.locator('.landscape.visible')).toHaveAttribute('src', 'art/fuji-sky.png');
  await expect(page.locator('.aircraft img')).toHaveCSS('animation-name', 'lift-off');
  expect(await page.locator('.horizon img').evaluateAll((imgs) =>
    imgs.every((img) => (img as HTMLImageElement).naturalWidth > 0))).toBe(true);
});

test('Meridiel demo keeps routes separate from the visitor and supports 2D and 3D', async ({ page }) => {
  test.slow();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/meridiel/');
  await button(page, 'View demo').click();
  await expect(page.locator('.open-memory')).toHaveCount(12);
  await button(page, 'Route map').click();
  await expect(page.locator('.globe-canvas canvas')).toBeVisible({ timeout: 15000 });
  await button(page, '2D').click();
  await expect(page.locator('.flat-map canvas')).toBeVisible();
  await button(page, '3D').click();
  await expect(page.locator('.scene-container canvas')).toBeVisible({ timeout: 15000 });
  await showLog(page);
  await page.getByRole('searchbox').fill('東京');
  await expect(page.locator('.open-memory')).toHaveCount(2);
  await page.locator('.open-memory').first().click();
  await expect(page.getByText('Boarding Pass')).toBeVisible();
  await expect(page.locator('.detail-ap .code b')).toHaveCount(6);
  await expect(button(page, 'Edit flight')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await button(page, 'Start my atlas').click();
  await expect(page.locator('.book-start')).toBeVisible();
  expect(await records(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test('Meridiel validates dates and duplicate routes, favourites and logs a return', async ({ page }) => {
  test.slow();
  await start(page);
  await button(page, 'Add flight').click();
  const setAirport = async (label: string, code: string) => {
    const input = page.getByRole('combobox', { name: label, exact: true });
    await input.fill(code);
    await input.press('Enter');
  };
  await setAirport('From', 'TPE');
  await setAirport('To', 'NRT');
  await expect(page.locator('.route-info')).toContainText('km');
  const date = page.locator('input[type=date]');
  await date.fill('');
  await button(page, 'Add to log').click();
  await expect(page.locator('.toast')).toContainText('Choose a valid date');
  await date.fill('2025-06-20');
  await button(page, 'Add to log').click();
  await showLog(page);
  await page.locator('.open-memory').click();
  await button(page, 'Favourite flight').click();
  await expect(button(page, 'Favourite flight')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Log return flight').click();
  await expect(page.locator('#flight-from')).toHaveValue(/^NRT/);
  await expect(page.locator('#flight-to')).toHaveValue(/^TPE/);
  await button(page, 'Swap airports').click();
  await button(page, 'Add to log').click();
  await expect(page.getByText('This flight is already in your log.')).toBeVisible();
  await button(page, 'Swap airports').click();
  await date.fill('2025-06-25');
  await button(page, 'Add to log').click();
  await showLog(page);
  await expect(page.locator('.open-memory')).toHaveCount(2);
  await button(page, 'Favourites only').click();
  await expect(page.locator('.open-memory')).toHaveCount(1);
  expect((await records(page))[0].fav).toBe(true);
  await page.reload();
  await expect(page.locator(".open-memory")).toHaveCount(2);
});

test('Meridiel exports JSON and restores the entire log in a fresh browser context', async ({ page, browser, baseURL }) => {
  test.slow();
  await start(page);
  await button(page, 'Backup & restore').click();
  await loadFile(page, '[{}]');
  await expect(page.getByRole('alert')).toContainText('Unable to read');
  await loadFile(page, JSON.stringify(flights));
  await expect(page.getByText('2 new · 0 updated · 0 deleted')).toBeVisible();
  expect(await records(page)).toEqual([]);
  await button(page, 'Confirm restore').click();
  await button(page, 'Open account menu').click();
  await page.locator('.am-item', { hasText: 'Backup & restore' }).click();
  const download = page.waitForEvent('download');
  await button(page, 'Download JSON').click();
  const path = await (await download).path();
  const second = await browser.newPage({ baseURL, viewport: page.viewportSize() });
  try {
    await start(second);
    await button(second, 'Backup & restore').click();
    await second.getByTestId('backup-input').setInputFiles(path);
    await button(second, 'Confirm restore').click();
    await expect(second.locator('.open-memory')).toHaveCount(2);
    expect(await records(second)).toEqual(await records(page));
  } finally {
    await second.close();
  }
});

test('Meridiel shows the flat map when 3D fails and shares only the selected year', async ({ page }) => {
  test.slow();
  await page.route('**/vendor/globe.gl.min.js*', (r) => r.abort());
  await page.route('**/api/meridiel/share', (r) => r.fulfill({ json: { id: 'abcdefgh23', expiresInDays: 400 } }));
  await start(page);
  await button(page, 'Backup & restore').click();
  await loadFile(page, JSON.stringify(flights));
  await button(page, 'Confirm restore').click();
  await button(page, 'Route map').click();
  await expect(page.locator('.flat-map canvas')).toBeVisible();
  await showLog(page);
  await page.getByRole('combobox', { name: 'Filter by year' }).selectOption('2024');
  await expect(page.locator('.open-memory')).toHaveCount(1);
  await page.getByRole('combobox', { name: 'Filter by year' }).selectOption('');
  await button(page, 'Open account menu').click();
  await page.locator('.am-item', { hasText: 'Share atlas' }).click();
  await expect(button(page, 'Meridiel')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Paper').click();
  await expect(button(page, 'Paper')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Meridiel').click();
  await page.locator('.share-year').selectOption('2024');
  const sent = page.waitForRequest('**/api/meridiel/share');
  await button(page, 'Create public link').click();
  const body = (await sent).postDataJSON();
  expect(body.flights).toHaveLength(1);
  expect(body.flights[0].month).toBe('2024-04');
  expect(JSON.stringify(body)).not.toContain('Private detail');
});

test('Meridiel only reports Drive sync after a successful save and keeps local changes on failure', async ({ page }) => {
  test.slow();
  await page.route('https://accounts.google.com/gsi/client', (route) => route.fulfill({
    contentType: 'application/javascript',
    body: `window.google={accounts:{oauth2:{initTokenClient:({callback})=>({
      requestAccessToken:()=>callback({access_token:'mock',expires_in:3600})
    })}}};`,
  }));
  let saves = 0;
  await page.route('https://www.googleapis.com/**', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/userinfo')) return route.fulfill({ json: { name: 'Demo', email: 'example@example.com', sub: 'demo' } });
    if (url.pathname.startsWith('/upload/')) {
      saves++;
      if (saves === 1) return route.fulfill({ status: 503, json: {} });
      return route.fulfill({ json: { id: 'mock-file' } });
    }
    return route.fulfill({ json: { files: [] } });
  });
  await start(page);
  await button(page, 'Backup & restore').click();
  await loadFile(page, JSON.stringify(flights));
  await button(page, 'Confirm restore').click();
  await button(page, 'Open account menu').click();
  page.once('dialog', dialog => dialog.accept());
  await button(page, 'Sync with Google Drive').click();
  // 同步途中 3D 地球會佔住主執行緒，CI 用 CPU 畫圖時常超過預設的 5 秒
  await expect.poll(() => saves, { timeout: 30_000 }).toBe(1);
  await button(page, 'Open account menu').click();
  await expect(page.locator('.am-sync')).toContainText('Offline');
  expect(await records(page)).toHaveLength(3);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('fa-flights:google:demo')!))).toHaveLength(3);
  await page.locator('.am-sync-reconnect').click();
  await expect(page.locator('.am-sync')).toContainText('Synced to Google Drive', { timeout: 30_000 });
  expect(saves).toBe(2);
});

test('Meridiel pairs a private journal on a narrow phone and stops relaying on disconnect', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  let closed=false;
  await page.route('**/api/meridiel/connect', async route => {
    const {action,write}=route.request().postDataJSON();
    if (action==='open') {
      expect(write).toBe(true);
      return route.fulfill({json:{owner:'test-owner',pin:'CAFE'.repeat(5),expires:Date.now()+1800000}});
    }
    expect(route.request().headers().authorization).toBe('Bearer test-owner');
    if (action==='close') closed=true;
    await route.fulfill({json:{linked:false,write:true}});
  });
  await page.goto('/meridiel/#ai');
  await button(page,'Explore atlas').click();
  const panel=page.locator('.journal-access');
  await expect(panel.locator('code')).toHaveText('https://milifix.com/mcp/meridiel/journal');
  await expect(button(page,'Read only')).toHaveAttribute('aria-pressed','true');
  await button(page,'Read & write').click();
  await button(page,'Get pairing code').click();
  await expect(panel.locator('.access-pin')).toBeVisible();
  for (const selector of ['.topbar','.pass-reader','.journal-access']) {
    expect(await page.locator(selector).evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  }
  await page.locator('.pass-content header .icon-btn').click();
  await page.locator('.ai-signal').click();
  await button(page,'Disconnect').click();
  await expect.poll(()=>closed).toBe(true);
  await expect(page.locator('.ai-signal')).toHaveCount(0);
  expect(await records(page)).toEqual([]);
});
