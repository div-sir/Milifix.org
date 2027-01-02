import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import photos from '../src/data/shrine-photos.json' with { type: 'json' };
import charmPhotos from '../src/data/omamori-photos.json' with { type: 'json' };
import { OMAMORI } from '../src/data/omamori';
import { RECOMMENDED, SHRINES } from '../src/data/shrines';

// 頁面會依系統語言換頁；這裡測繁中版
test.use({ locale: 'zh-TW' });

// 數量一律從資料算，新增地點不必改測試
const inCity = (city: string): number => SHRINES.filter((s) => s.city === city).length;

// 底圖換成單色樣式：測互動，不依賴外部圖磚服務。
const open = async (page: Page, query = ''): Promise<void> => {
  await page.route('https://tiles.openfreemap.org/**', (route) =>
    route.fulfill({
      json: {
        version: 8,
        sources: {},
        layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#dde0dd' } }],
      },
    }),
  );
  await page.route(/(threads|instagram)\.com/, (route) => route.abort());
  await page.goto(`/zh/shrine.map/${query}`);
  // 地圖好了：拉遠時有地區標記，拉近時有圖釘（只掛畫面附近的）
  await expect(page.locator(':is(.shrine-badge, .shrine-pin):visible').first()).toBeVisible();
};
/** 直接點地圖上的地區標記；相鄰地區會併成「一帶」，點了從列出的地區選 */
const pickCity = async (page: Page, name: string): Promise<void> => {
  const badge = page.locator('.shrine-badge:visible', { hasText: name });
  await expect(badge).toBeVisible();
  const merged = (await badge.textContent())?.includes('一帶');
  await badge.click();
  if (merged) await page.locator('.shrine-citypick').getByRole('button', { name }).click();
};
/** 拉遠到點得到指定地區的標記；已經點得到就不動 */
const zoomOutTo = async (page: Page, name: string): Promise<void> => {
  const badge = page.locator('.shrine-badge:visible', { hasText: name });
  const tappable = (el: Element): boolean => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  };
  await expect(async () => {
    if ((await badge.count()) && (await badge.evaluate(tappable))) return;
    await page.locator('#shrine-zoom-out').evaluate((el: HTMLElement) => el.click());
    await page.waitForTimeout(150);
    expect((await badge.count()) > 0 && (await badge.evaluate(tappable))).toBe(true);
  }).toPass({ timeout: 10_000 });
};
const items = (page: Page) => page.locator('#shrine-list li:visible');

test('the interface uses the sans font; only names use the serif', async ({ page }) => {
  await open(page);
  await expect(page.locator('body')).toHaveCSS('font-family', /PingFang TC/);
  await expect(page.locator('.shrine-item__why').first()).toHaveCSS('font-family', /PingFang TC/);
  await expect(page.locator('.shrine-item__name').first()).toHaveCSS('font-family', /Noto Serif TC/);
});

test('filters combine, show counts, and survive a reload', async ({ page }) => {
  await open(page);
  await expect(items(page)).toHaveCount(RECOMMENDED.length);
  await page.goto('/zh/shrine.map/?city=kyoto');
  await expect(items(page)).toHaveCount(inCity('kyoto'));

  const temple = page.locator('[data-facet="kind"][data-value="temple"]');
  const promised = Number(await temple.locator('[data-count]').textContent());
  await temple.click();
  await expect(items(page)).toHaveCount(promised);
  await expect(page).toHaveURL(/city=kyoto&kind=temple/);

  await page.reload();
  await expect(items(page)).toHaveCount(promised);
  await page.getByRole('button', { name: '清除條件' }).click();
  await expect(items(page)).toHaveCount(RECOMMENDED.length);
});

test('opening a place moves focus and the back button closes it', async ({ page }) => {
  await open(page);
  await page.locator('#shrine-list [data-place="kiyomizudera"]').click();
  const title = page.locator('#shrine-detail h2');
  await expect(title).toHaveText('清水寺');
  await expect(title).toBeFocused();
  await expect(page).toHaveURL(/place=kiyomizudera/);
  await expect(page.locator('#shrine-detail')).not.toContainText(/null|undefined/);
  await expect(page.locator('#shrine-detail')).toContainText('不拍手');

  await page.keyboard.press('Escape');
  await expect(page.locator('#shrine-detail')).toBeHidden();
  await expect(page.locator('#shrine-list [data-place="kiyomizudera"]')).toBeFocused();
});

test('going back after hopping between places on the map returns to the list', async ({ page }) => {
  await open(page, '?city=kyoto');
  await page.locator('#shrine-list [data-place="kiyomizudera"]').click();
  await page.locator('.shrine-pin[aria-label="八坂神社"]').dispatchEvent('click');
  await expect(page.locator('#shrine-detail h2')).toHaveText('八坂神社');
  await page.getByRole('button', { name: '← 返回' }).click();
  await expect(page.locator('#shrine-detail')).toBeHidden();
  await expect(page).toHaveURL(/shrine\.map\/\?city=kyoto$/);
});

test('tapping a region name moves the map without setting a filter', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  // 手機把這一排留給篩選，不放提示
  await expect(page.locator('#shrine-city-hint')).toBeVisible({ visible: !isMobile });
  await expect(page.locator('#shrine-chips select, #shrine-chips [data-facet="city"]')).toHaveCount(0);
  for (const [name, place] of [['京都', '北野天滿宮'], ['東北', '大崎八幡宮']]) {
    await zoomOutTo(page, name);
    await pickCity(page, name);
    await expect(page.locator(`.shrine-pin[aria-label="${place}"]`)).toBeInViewport();
    await expect(page.locator('.shrine-badge:visible')).toHaveCount(0);
    await expect(page).toHaveURL(/shrine\.map\/$/);
    await expect(page.locator('#shrine-city')).toBeHidden();
    await expect(items(page)).toHaveCount(RECOMMENDED.length);
  }
});

test('tapping another region releases a region filter that came with the link', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '?city=kyoto&kind=temple');
  await expect(page.getByRole('button', { name: '取消地區：京都' })).toBeVisible();
  await zoomOutTo(page, '東京');
  await pickCity(page, '東京');
  await expect(page).toHaveURL(/shrine\.map\/\?kind=temple$/);
  await expect(page.locator('.shrine-pin[aria-label="淺草寺"]')).toBeInViewport();

  await open(page, '?city=kyoto');
  await expect(items(page)).toHaveCount(inCity('kyoto'));
  await page.getByRole('button', { name: '取消地區：京都' }).click();
  await expect(page).toHaveURL(/shrine\.map\/$/);
  await expect(page.locator('#shrine-city')).toBeHidden();
});

test('a place can show several related posts', async ({ page }) => {
  await page.route('**/zh/shrine.map/?place=kiyomizudera', async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace(
      /("slug":"kiyomizudera".*?"threadsUrls":\[)[^\]]*/,
      '$1"https://www.threads.com/@a/post/1","https://www.threads.com/@b/post/2"',
    );
    await route.fulfill({ response, body: html });
  });
  await open(page, '?place=kiyomizudera');
  await expect(page.locator('#shrine-detail')).toContainText('相關貼文（2 篇）');
  await expect(page.locator('.shrine-place__embed a')).toHaveCount(2);
});

test('an Instagram post is embedded, and sized by its page', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => (/Content Security Policy/.test(m.text()) ? errors.push(m.text()) : null));
  await open(page);
  await page.route('https://www.instagram.com/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<p>post</p><script>parent.postMessage(JSON.stringify({ type: 'MEASURE', details: { height: 432 } }), '*')</script>`,
    }),
  );
  await page.goto('/zh/shrine.map/?place=kasuga-taisha');
  const slot = page.locator('.shrine-place__embed');
  await slot.scrollIntoViewIfNeeded();
  const frame = slot.locator('iframe');
  await expect(frame).toHaveAttribute('src', /^https:\/\/www\.instagram\.com\/(p|reel)\/[\w-]+\/embed\/$/);
  await expect(frame).toHaveCSS('height', '432px');
  // 點貼文就會去 IG，不另外放連結
  await expect(slot.getByRole('link')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('nearby places float beside the map and open in place', async ({ page, isMobile }) => {
  await open(page, '?place=kiyomizudera');
  const nearby = page.locator('#shrine-nearby');
  if (isMobile) {
    await expect(nearby).toBeHidden();
    await page.getByRole('button', { name: '附近順遊', exact: true }).click();
  }
  await expect(nearby.locator('li')).toHaveCount(3);
  await nearby.locator('[data-place]').first().click();
  await expect(page.locator('#shrine-detail h2')).not.toHaveText('清水寺');
  if (isMobile) await expect(nearby).toBeHidden();
});

test('nearby only offers places worth a detour', async ({ page }) => {
  await page.goto('/zh/shrine.map/?place=obihiro-jinja');
  await expect(page.locator('.shrine-place__title')).toBeVisible();
  await expect(page.locator('#shrine-nearby-toggle')).toBeHidden();
  await expect(page.locator('#shrine-nearby')).toBeHidden();
});

test('the page never scrolls and the notes live in settings', async ({ page }) => {
  await open(page);
  await page.mouse.wheel(0, 2000);
  expect(await page.evaluate(() => [scrollY, document.documentElement.scrollHeight <= innerHeight])).toEqual([0, true]);
  await page.getByRole('button', { name: '設定', exact: true }).click();
  const settings = page.getByRole('dialog');
  await expect(settings).toContainText('OpenStreetMap');
  await settings.getByRole('button', { name: '深色' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('Escape');
  await expect(settings).toBeHidden();
});

test('the browser bars follow the site theme, not the system one', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('portfolio-theme', 'light'));
  await open(page);
  const bars = () =>
    page.evaluate(() => {
      const hex = (color: string) => `#${(color.match(/\d+/g) ?? []).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
      return [
        ...[...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map((m) => m.content),
        hex(getComputedStyle(document.documentElement).backgroundColor),
        hex(getComputedStyle(document.body).backgroundColor),
        // Safari 會取固定在畫面上的元素的顏色，換頁遮罩也要同色
        hex(getComputedStyle(document.querySelector('.page-transition-layer')!).backgroundColor),
        hex(getComputedStyle(document.querySelector('.shrine-sheet__scroll')!.closest('.shrine-sheet, .shrine-panel')!).backgroundColor),
      ].filter((color) => color !== '#000000');
    });
  expect(new Set(await bars())).toEqual(new Set(['#fdf9f2']));
  await page.getByRole('button', { name: '設定', exact: true }).click();
  await page.getByRole('button', { name: '深色' }).click();
  await expect.poll(async () => [...new Set(await bars())]).toEqual(['#241e1b']);
});

test('the map credit starts folded but stays one tap away', async ({ page }) => {
  await open(page);
  // 測試用的底圖沒有授權文字，這裡用真的樣式檔格式補一份
  await page.route('https://tiles.openfreemap.org/**', (route) =>
    route.fulfill({
      json: {
        version: 8,
        sources: { osm: { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, attribution: 'Data from OpenStreetMap' } },
        layers: [{ id: 'dot', type: 'circle', source: 'osm' }],
      },
    }),
  );
  await page.reload();
  const credit = page.locator('.maplibregl-ctrl-attrib');
  await expect(credit).toHaveClass(/maplibregl-compact/);
  await expect(credit).not.toHaveClass(/compact-show/);
  await credit.locator('.maplibregl-ctrl-attrib-button').click();
  await expect(credit).toHaveClass(/compact-show/);
});

test('settings tell people how to connect an AI assistant', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: '設定', exact: true }).click();
  await expect(page.locator('#shrine-mcp-url')).toHaveText('https://milifix.com/mcp/shrine.map');
  await page.locator('#shrine-mcp-copy').click();
  await expect(page.locator('#shrine-mcp-copy')).not.toHaveText('複製');
});

test('photos appear on the map with credits in the panel, and can be turned off', async ({ page }) => {
  await open(page, `?place=${Object.keys(photos)[0]}`);
  const pin = page.locator('.shrine-pin.is-selected');
  await expect(pin.locator('img')).toBeVisible();
  await expect(page.locator('.shrine-place__credits a').first()).toHaveAttribute('href', /commons\.wikimedia\.org/);
  await page.getByRole('button', { name: '設定', exact: true }).click();
  await page.getByLabel('在地圖上顯示照片').uncheck();
  await expect(pin.locator('img')).toBeHidden();
});

test('train lines load and the choice to hide them is remembered', async ({ page, isMobile }) => {
  let local = 0;
  page.on('request', (r) => (local += r.url().endsWith('/shrine-map/rail.json') ? 1 : 0));
  const shinkansen = page.waitForResponse('**/shrine-map/shinkansen.json');
  await open(page);
  expect((await shinkansen).ok()).toBe(true);
  // 各地路線檔案較大，拉近到城市才載入
  expect(local).toBe(0);
  const rail = page.waitForResponse('**/shrine-map/rail.json');
  await pickCity(page, '東京');
  expect((await rail).ok()).toBe(true);
  // 手機的工具列沒有鐵路，改在設定裡；兩個開關是同一個設定
  const tool = page.locator('#shrine-rail');
  const setting = page.getByLabel('顯示鐵路與車站');
  await expect(tool).toBeVisible({ visible: !isMobile });
  await expect(tool).toHaveAttribute('aria-pressed', 'true');
  if (isMobile) {
    await page.getByRole('button', { name: '設定', exact: true }).click();
    await setting.uncheck();
  } else await tool.click();
  await page.reload();
  await expect(tool).toHaveAttribute('aria-pressed', 'false');
  await expect(setting).not.toBeChecked();
});

test('search needs no exact name and says when nothing matches', async ({ page }) => {
  await open(page);
  const search = page.getByRole('searchbox');
  await search.fill('大阪 學業');
  await expect(items(page).filter({ hasText: '大阪天滿宮' })).toHaveCount(1);
  await search.fill('不存在的地方');
  await expect(page.locator('#shrine-count')).toHaveText('沒有符合的地點');
});

test('search finds omamori and limited goods, and says which one matched', async ({ page }) => {
  await open(page);
  const search = page.getByRole('searchbox');
  await search.fill('京都 學業守');
  const kitano = items(page).filter({ hasText: '北野天滿宮' });
  await expect(kitano.locator('.shrine-item__hits')).toContainText('學業守');
  await search.fill('清水寺');
  await expect(items(page).first()).toContainText('清水寺');
  await expect(page.locator('.shrine-item__hits')).toHaveCount(0);
});

test('the place page keeps the links in the bar and tucks the credits away', async ({ page }) => {
  await open(page, '?place=kitano-tenmangu');
  const bar = page.locator('.shrine-place__bar');
  await expect(bar.getByRole('link', { name: /官方網站/ })).toHaveAttribute('href', /kitanotenmangu/);
  await expect(bar.getByRole('button', { name: '分享' })).toBeVisible();
  await expect(page.locator('.shrine-place__worship')).toContainText('怎麼拜');
  const credits = page.locator('.shrine-place__credits');
  await expect(credits.locator('p').first()).toBeHidden();
  await credits.locator('summary').click();
  await expect(credits).toContainText('請以現場為準');
});

test('the list still works when the map cannot load', async ({ page }) => {
  await page.route('**/vendor/maplibre-gl/**', (route) => route.abort());
  await page.goto('/zh/shrine.map/');
  await expect(page.locator('#shrine-map-note')).toBeVisible();
  await page.locator('#shrine-list [data-place="meiji-jingu"]').click();
  await expect(page.locator('#shrine-detail h2')).toHaveText('明治神宮');
});

test('nearby sorts by distance in Tokyo', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 35.7148, longitude: 139.7967 });
  await open(page);
  await page.getByRole('button', { name: '離我最近' }).click();
  await expect(items(page).first()).toContainText('淺草寺');
  await expect(items(page).nth(1)).toContainText('淺草神社');
  await expect(page.locator('.shrine-user')).toBeVisible();
});

test('nearby explains itself when used from Taipei', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 25.034, longitude: 121.565 });
  await open(page);
  await page.getByRole('button', { name: '離我最近' }).click();
  await expect(page.locator('#shrine-message')).toContainText('公里');
  await expect(items(page)).toHaveCount(RECOMMENDED.length);
});

test('picks prioritize photos and show a single mobile panel with searchable omamori prices', async ({ page, isMobile }) => {
  await open(page);
  const expected = [...RECOMMENDED.filter((slug) => slug in photos), ...RECOMMENDED.filter((slug) => !(slug in photos))];
  expect(await items(page).evaluateAll((rows) => rows.map((li) => li.getAttribute('data-slug')))).toEqual(expected);
  const picks = page.locator('#shrine-picks');
  const toggle = page.getByRole('button', { name: '精選', exact: true });
  if (isMobile) {
    await expect(picks).toBeHidden();
    await toggle.click();
  }
  await expect(picks).toBeVisible();
  const tools = page.locator('#shrine-tools');
  if (isMobile) {
    await expect(tools).toBeHidden();
    await expect(page.locator('.shrine-sheet')).toBeHidden();
    await expect(page.locator('#shrine-search')).toBeHidden();
    expect((await picks.boundingBox())?.width).toBe(page.viewportSize()!.width);
  } else {
    const bar = (await tools.boundingBox())!;
    expect((await picks.boundingBox())!.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  }

  await picks.getByRole('button', { name: '推薦', exact: true }).click();
  const links = picks.getByRole('link');
  expect(await links.evaluateAll((rows) => rows.map((a) => a.getAttribute('data-place')))).toEqual(expected);
  if (expected[0] in photos) await expect(links.first()).toContainText(SHRINES.find((p) => p.slug === expected[0])!.whyGo);
  await expect(links.filter({ hasText: '清水寺' })).toContainText('清水道下車，步行 10 分鐘');

  await picks.getByRole('button', { name: '御守', exact: true }).click();
  const pictured = OMAMORI.filter((o) => o.id in charmPhotos);
  const textOnly = OMAMORI.filter((o) => !(o.id in charmPhotos));
  const orderedCharms = [pictured, textOnly].flatMap((group) => [
    ...group.filter((o) => o.popular), ...group.filter((o) => !o.popular),
  ]);
  await expect(picks.locator('.is-charm .shrine-item__name')).toHaveText(orderedCharms.map((o) => o.name));
  await expect(picks.locator('.is-charm img').first()).toBeVisible();
  await expect(picks.locator('.is-charm svg')).toHaveCount(0);
  const search = picks.getByRole('searchbox');
  await search.fill('xyz-no-match');
  await expect(picks.getByRole('status')).toContainText('找不到御守');
  await search.fill('北野 檢定');
  await expect(picks.getByRole('status')).toBeHidden();
  await expect(page.locator('#shrine-search')).toHaveValue('');
  const charm = picks.getByRole('link', { name: /京都・北野天滿宮.*學業守/ });
  await expect(charm).toContainText('¥1,000');
  await charm.click();
  await expect(page.locator('#shrine-detail h2')).toHaveText('北野天滿宮');
  await expect(page.locator('.shrine-omamori')).toContainText('¥1,000');
  await expect(picks).toBeHidden();
  // 從「精選」點進來的，返回時回到「精選」
  await page.getByRole('button', { name: '← 返回' }).click();
  await expect(picks).toBeVisible();
  await expect(search).toHaveValue('北野 檢定');
  await expect(charm).toBeFocused();
  await page.getByRole('button', { name: '關閉精選' }).click();
  await expect(picks).toBeHidden();
  await expect(toggle).toBeFocused();
  await expect(page.locator('#shrine-search')).toBeVisible();
});

test('latest picks show dates and open the full limited list', async ({ page }) => {
  await open(page);
  if (await page.locator('#shrine-picks').isHidden()) await page.locator('#shrine-picks-toggle').click();
  const latest = page.locator('[data-pick="latest"]');
  test.skip(await latest.isHidden(), '目前沒有限定品');
  await expect(latest).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#shrine-picks-list .shrine-pick__period').first()).toHaveText(/\d+\/\d+/);
  await page.locator('#shrine-picks-all').click();
  await expect(page.locator('[data-view="limited"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#shrine-limited-list')).toBeVisible();
});

test('difficulty filters the list and its coloured frames can be turned off', async ({ page }) => {
  await open(page, '?city=tokyo');
  const rows = page.locator('#shrine-list li:visible');
  const all = await rows.count();
  await page.locator('.shrine-chip[data-value="hard"]').click();
  await expect(page).toHaveURL(/level=hard/);
  await expect.poll(() => rows.count()).toBeLessThan(all);
  await expect(rows.filter({ hasText: '愛宕神社' })).toHaveCount(1);

  // 只留這一間，地圖會拉近，照片才一定放得下
  await open(page, '?city=tokyo&level=hard&q=愛宕');
  const glyph = page.locator('.shrine-pin[aria-label="愛宕神社"] img');
  await expect(page.locator('.shrine-pin:visible')).toHaveCount(1);
  await expect(glyph).toHaveCSS('border-top-color', 'rgb(142, 68, 173)');
  await page.getByRole('button', { name: '設定', exact: true }).click();
  await page.getByLabel('用框線顏色標示難度').uncheck();
  await expect(glyph).toHaveCSS('border-top-color', 'rgb(255, 255, 255)');
  await page.reload();
  await expect(page.locator('#shrine-map-panel')).not.toHaveClass(/has-levels/);
});

for (const [width, height] of [[320, 568], [375, 553], [390, 664], [667, 331], [844, 390], [768, 1024]]) {
  test(`no map button is hidden behind the panel at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const query of ['', '?place=kitano-tenmangu']) {
      await open(page, query);
      // 載入時全站有短暫的過場遮罩，等它消失再量
      const covered = () => page.locator('.shrine-tools button').evaluateAll((buttons) =>
        buttons
          .filter((el) => el.checkVisibility())
          .filter((el) => {
            const box = el.getBoundingClientRect();
            const hit = document.elementFromPoint(box.x + box.width / 2, box.bottom - 6);
            return !hit || !el.contains(hit);
          })
          .map((el) => el.id),
      );
      await expect.poll(covered, { message: query }).toEqual([]);
    }
  });
}

test('on a phone, picks give the drawer back and are where back returns to', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await open(page);
  const panel = page.locator('#shrine-map-panel');
  await page.locator('#shrine-picks-toggle').click();
  await expect(panel).toHaveAttribute('data-sheet', 'peek');
  await page.locator('#shrine-picks-close').click();
  await expect(panel).toHaveAttribute('data-sheet', 'half');
  await page.locator('#shrine-picks-toggle').click();
  await page.locator('#shrine-picks-list a').first().click();
  await expect(page.locator('#shrine-picks')).toBeHidden();
  await page.locator('.shrine-place__back').click();
  await expect(page.locator('#shrine-picks')).toBeVisible();
  await expect(page.locator('#shrine-sheet-handle')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#shrine-picks')).toBeHidden();
  await expect(page.locator('#shrine-sheet-handle')).toBeVisible();
  await expect(page.locator('#shrine-picks-toggle')).toBeFocused();
});

test('switching theme plays the reveal and cleans up, even on fast taps', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
  await open(page);
  await page.locator('#shrine-settings-open').click();
  await page.locator('[data-theme-value=dark]').click();
  await expect(page.locator('html')).toHaveClass(/is-theme-switching/);
  await page.locator('[data-theme-value=light]').evaluate((el: HTMLElement) => el.click());
  await page.locator('[data-theme-value=dark]').evaluate((el: HTMLElement) => el.click());
  await expect(page.locator('html')).not.toHaveClass(/is-theme-switching/);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.shrine-orb')).toHaveCount(0);
});

test('a shrine with a crest shows it as a credited watermark', async ({ page }) => {
  await open(page, '?place=kitano-tenmangu');
  await expect(page.locator('.shrine-crest span')).toBeVisible();
  await expect(page.locator('.shrine-place__credits')).toContainText('神紋「星梅鉢」');
  await open(page, '?place=nezu-jinja');
  await expect(page.locator('#shrine-detail h2')).toHaveText('根津神社');
  await expect(page.locator('.shrine-crest')).toHaveCount(0);
});

test('zoomed out, cities are badges that lead into the city', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(page.locator('.shrine-pin:visible')).toHaveCount(0);
  const tokyo = page.locator('.shrine-badge:visible', { hasText: '東京' });
  await expect(tokyo).toBeVisible();
  await pickCity(page, '東京');
  await expect(page.locator('.shrine-pin[aria-label="淺草寺"]')).toBeVisible();
  await expect(page.locator('.shrine-badge:visible')).toHaveCount(0);
});

test('picking a region that spans hundreds of kilometres still shows its places', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const city of ['tohoku', 'hokkaido', 'shikoku']) {
    await open(page, `?city=${city}`);
    await expect(page.locator('.shrine-pin:visible').first()).toBeVisible();
    await expect(page.locator('.shrine-badge:visible')).toHaveCount(0);
  }
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no accessibility violations (${colorScheme})`, async ({ page }) => {
    // Five full panel scans share one deadline on both desktop and mobile.
    test.setTimeout(120_000);
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    await expect(page.locator('#page-transition')).toHaveCSS('pointer-events', 'none');
    const scan = () =>
      new AxeBuilder({ page }).include('#shrine-map-panel').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect((await scan()).violations).toEqual([]);
    if (await page.locator('#shrine-picks').isHidden()) await page.locator('#shrine-picks-toggle').click();
    expect((await scan()).violations).toEqual([]);
    await page.locator('#shrine-picks-close').click();
    await page.locator('#shrine-sheet-handle').evaluate((el) => (el.closest<HTMLElement>('[data-sheet]')!.dataset.sheet = 'half'));
    await page.locator('[data-view="limited"]').click();
    expect((await scan()).violations).toEqual([]);
    await page.locator('[data-view="places"]').click();
    await page.locator('#shrine-list [data-place="meiji-jingu"]').click();
    await expect(page.locator('#shrine-detail h2')).toBeVisible();
    expect((await scan()).violations).toEqual([]);
    await page.getByRole('button', { name: '設定', exact: true }).click();
    expect((await scan()).violations).toEqual([]);
  });
}

test('on a phone the map keeps a usable share of the screen', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile layout only');
  await open(page);
  const controls = await page.locator('.shrine-controls').boundingBox();
  const sheet = await page.locator('.shrine-sheet').boundingBox();
  const viewport = page.viewportSize();
  if (!controls || !sheet || !viewport) throw new Error('layout missing');
  expect(sheet.y - (controls.y + controls.height)).toBeGreaterThan(viewport.height * 0.3);
});

test('the selected place is not hidden behind the panel', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '?place=kiyomizudera');
  const pin = await page.locator('.shrine-pin.is-selected').boundingBox();
  const cover = await page.locator(isMobile ? '.shrine-sheet' : '.shrine-panel').boundingBox();
  if (!pin || !cover) throw new Error('layout missing');
  if (isMobile) expect(pin.y + pin.height + 40).toBeLessThan(cover.y);
  else expect(pin.x).toBeGreaterThan(cover.x + cover.width + 200);
});

test('the phone sheet can be dragged and tapped between heights', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile layout only');
  await open(page);
  const panel = page.locator('#shrine-map-panel');
  await expect(page.locator('#page-transition')).toHaveCSS('pointer-events', 'none');
  const handle = page.locator('#shrine-sheet-handle');
  const box = await handle.boundingBox();
  if (!box) throw new Error('handle missing');
  await page.mouse.move(box.x + box.width / 2, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 320, { steps: 6 });
  await page.mouse.up();
  await expect(panel).toHaveAttribute('data-sheet', 'peek');
  await handle.click();
  await expect(panel).toHaveAttribute('data-sheet', 'half');
});

test('the bar with back, map and share also drags the phone sheet, and still taps', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile layout only');
  await open(page, '?place=kiyomizudera');
  const panel = page.locator('#shrine-map-panel');
  await expect(page.locator('#page-transition')).toHaveCSS('pointer-events', 'none');
  const back = page.getByRole('button', { name: '← 返回' });
  const box = await back.boundingBox();
  if (!box) throw new Error('bar missing');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 260, { steps: 6 });
  await page.mouse.up();
  await expect(panel).toHaveAttribute('data-sheet', 'full');
  // 拖曳不算點到「返回」
  await expect(page.locator('#shrine-detail')).toBeVisible();
  await back.click();
  await expect(page.locator('#shrine-detail')).toBeHidden();
});

test('the first shared link asks for a rating, once per session', async ({ page }) => {
  // 系統分享面板測不到，換成假的：第一次取消，之後都成功
  await page.addInitScript(() => {
    let calls = 0;
    const share = async (): Promise<void> => {
      calls += 1;
      if (calls === 1 && !sessionStorage.getItem('shrine-asked')) throw new DOMException('', 'AbortError');
    };
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: share }, configurable: true });
  });
  await open(page, '?place=kiyomizudera');
  const dialog = page.locator('#shrine-feedback');
  const share = page.locator('#shrine-detail').getByRole('button', { name: '分享', exact: true });
  await share.click();
  await page.waitForTimeout(300);
  await expect(dialog).toBeHidden();
  await share.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('順便幫我們評個分吧');
  let sent: unknown;
  let status = 503;
  await page.route('**/api/shrine-map/feedback', (route) => {
    sent = route.request().postDataJSON();
    return route.fulfill({ status, json: {} });
  });
  await dialog.getByRole('radio', { name: /很爛/ }).check();
  expect((await new AxeBuilder({ page }).include('#shrine-feedback').analyze()).violations).toEqual([]);
  await dialog.getByRole('textbox').fill('字太小');
  await dialog.getByRole('button', { name: '送出' }).click();
  await expect(dialog.getByRole('link', { name: '用自己的信箱寄' })).toHaveAttribute('href', /^mailto:support@milifix\.com\?subject=.*4%2F5/);
  expect(sent).toMatchObject({ rating: 4, message: '字太小' });
  status = 200;
  await dialog.getByRole('textbox').fill('字真的太小');
  await dialog.getByRole('button', { name: '送出' }).click();
  await expect(dialog.getByRole('status')).toContainText('寄出了');
  // Esc 只關評價視窗，介紹還在
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('#shrine-detail h2')).toBeVisible();
  await page.reload();
  await share.click();
  await page.waitForTimeout(500);
  await expect(dialog).toBeHidden();
});

test('limited goshuin and omamori show status, and expired ones disappear', async ({ page }) => {
  // 指定日期但讓時間照走：完全凍結會讓轉場動畫停住、蓋著整頁
  await page.clock.install({ time: new Date('2027-01-20T03:00:00Z') });
  await open(page);
  const rows = page.locator('#shrine-limited-list li');
  test.skip((await page.locator('#shrine-map-data').textContent())?.includes('hochigai-jinja-shogatsu-2027') !== true, '建置當天已過期');
  await page.getByRole('button', { name: /限定御守/ }).click();
  await expect(page).toHaveURL(/view=limited/);
  await expect(page.locator('[data-limited="heian-jingu-shogatsu-2027"]')).toHaveCount(0);
  const item = page.locator('[data-limited="hochigai-jinja-shogatsu-2027"]');
  await expect(item).toContainText('授與中');
  const slugs = await rows.locator('[data-place]').evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.place));
  // 地圖上只算有限定品的地點：各地區標記的數字加起來要一樣
  await expect
    .poll(async () => (await page.locator('.shrine-badge:visible b').allTextContents()).reduce((sum, n) => sum + Number(n), 0))
    .toBe(new Set(slugs).size);
  await item.locator('[data-place]').click();
  const card = page.locator('.shrine-place__limited');
  await expect(card).toContainText('2/3');
  await expect(card.getByRole('link', { name: /加到日曆/ })).toHaveAttribute('href', /hochigai-jinja-shogatsu-2027\.ics|calendar\.google\.com/);
  await page.keyboard.press('Escape');
  await expect(item.locator('[data-place]')).toBeFocused();
});

test('adding to the calendar never leaves the page covered', async ({ page }) => {
  await open(page, '?view=limited');
  const cover = page.locator('#page-transition');
  await expect(cover).toBeHidden();
  const add = page.locator('#shrine-limited-list .shrine-cal__add').first();
  // 日曆檔與 Google 日曆都試：前者留在原頁，後者開新分頁
  await add.evaluate((a: HTMLAnchorElement) => {
    a.href = a.pathname.endsWith('.ics') ? a.href : `/shrine-map/calendar/${a.closest<HTMLElement>('[data-limited]')!.dataset.limited}.ics`;
    a.removeAttribute('target');
    // 只看遮罩，不真的下載
    window.addEventListener('click', (event) => event.preventDefault(), { once: true });
  });
  await add.click();
  await page.waitForTimeout(900);
  await expect(cover).toBeHidden();
  await expect(page).toHaveURL(/view=limited/);
});

test('updating the list leaves its rows in place, so lazy photos keep loading', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const w = window as unknown as { moved: number };
    w.moved = 0;
    new MutationObserver((records) => (w.moved += records.length)).observe(document.querySelector('#shrine-list')!, { childList: true });
  });
  await page.locator('#shrine-list [data-place="meiji-jingu"]').click();
  await expect(page.locator('#shrine-detail h2')).toBeVisible();
  await page.locator('.shrine-place__back').click();
  await expect(page.locator('#shrine-places')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { moved: number }).moved)).toBe(0);
});
