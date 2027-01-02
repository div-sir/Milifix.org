import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// 資料會隨執行日往前推，只檢查每年都有的祭典
const path = '/zh/shrine.map/festivals/?view=list';
const chartPath = '/zh/shrine.map/festivals/';

// 頁面會依系統語言換頁；這裡測繁中版
test.use({ locale: 'zh-TW' });

test('the timeline filters by type and area', async ({ page }) => {
  await page.goto(path);
  await expect(page.getByRole('heading', { name: '祭典・限定日曆', level: 1 })).toBeVisible();
  const visible = page.locator('.shrine-cal__month li:visible');
  const all = await visible.count();
  await page.getByRole('button', { name: '京都', exact: true }).click();
  await expect(page).toHaveURL(/city=kyoto/);
  expect(await visible.count()).toBeLessThan(all);
  await expect(page.locator('.shrine-cal__month li:visible:not([data-city=kyoto])')).toHaveCount(0);
  await page.getByRole('button', { name: '祭典・活動', exact: true }).click();
  await expect(page).toHaveURL(/city=kyoto&type=festival/);
  expect(await visible.count()).toBeGreaterThan(0);
  await expect(page.locator('.shrine-cal__month li:visible:not([data-type=festival])')).toHaveCount(0);
  await expect(page.getByText('訂閱')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: '京都', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('a festival can be added to a calendar', async ({ page, request }) => {
  await page.goto(path);
  const item = page.locator('li[id^="tenjin-"]').first();
  // 只有一個按鈕：這裡模擬的電腦與 Android 開 Google 日曆
  const add = item.getByRole('link', { name: /加到日曆/ });
  await expect(add).toHaveCount(1);
  await expect(add).toHaveAttribute('href', /^https:\/\/calendar\.google\.com\/calendar\/render\?action=TEMPLATE/);
  const ics = await request.get(`/shrine-map/calendar/${await item.getAttribute('id')}.ics`);
  expect(ics.headers()['content-type']).toContain('text/calendar');
  expect(await ics.text()).toContain('SUMMARY:天神祭｜大阪天滿宮');
  const feed = await (await request.get('/shrine-map/calendar/festivals.ics')).text();
  expect(feed.match(/BEGIN:VEVENT/g)?.length).toBeGreaterThan(40);
});

test('an iPhone gets its own calendar from the same button', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15' });
  const page = await context.newPage();
  await page.goto(path);
  await expect(page.locator('li[id^="tenjin-"] .shrine-cal__add').first()).toHaveAttribute('href', /tenjin-.*\.ics$/);
  await context.close();
});

test('limited goods sit on the chart by type, without a made-up end date', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-27T03:00:00Z') });
  await page.goto(`${chartPath}?type=omamori`);
  test.skip((await page.locator('#shiba-daijingu-kyoun-2027').count()) === 0, '建置當天已過期');
  await expect(page.getByRole('button', { name: '御守', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.shrine-gantt__bar:not(.is-omamori)')).toHaveCount(0);
  const open = page.locator('[data-id="shiba-daijingu-kyoun-2027"]');
  await expect(open).toContainText('12/5（六）起，送完為止');
  await expect(open.locator('.shrine-gantt__run')).toHaveCount(0);
  await open.click();
  const dialog = page.locator('#festival-dialog');
  await expect(dialog.locator('dl')).toContainText('¥1,000');
  // 已經開始的也能加，日曆涵蓋整段時間
  await expect(dialog.getByRole('link', { name: '加到日曆' })).toHaveAttribute('href', /dates=20261205%2F20270204/);
  await expect(dialog).toContainText('公告沒寫結束日');
  await expect(page.locator('#festival-dialog')).not.toContainText('往年');
});

test('types can be combined, and areas and filters fold away', async ({ page }) => {
  await page.goto(chartPath);
  await expect(page.locator('.page-transition')).toBeHidden();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const bars = page.locator('.shrine-gantt__bar');
  const all = await bars.count();
  await button('御守').click();
  const omamori = await bars.count();
  // 橫幅和篩選鈕同色、同圖示
  await expect(button('御守')).toHaveCSS('background-color', 'rgb(63, 107, 74)');
  await expect(page.locator('.shrine-gantt__title:not(:has(svg))')).toHaveCount(0);
  await button('祭典・活動').click();
  await expect(page).toHaveURL(/type=omamori,festival/);
  await expect(page.locator('.shrine-gantt__bar:not(.is-omamori, .is-festival)')).toHaveCount(0);
  expect(await bars.count()).toBeGreaterThan(omamori);
  await page.reload();
  await expect(page.locator('.page-transition')).toBeHidden();
  await expect(button('御守')).toHaveAttribute('aria-pressed', 'true');
  await expect(button('祭典・活動')).toHaveAttribute('aria-pressed', 'true');

  // 收起篩選列後仍看得到條件數
  await page.locator('#festival-fold').click();
  await expect(page.locator('#festival-types')).toBeHidden();
  await expect(page.locator('#festival-fold')).toHaveText('篩選（2）');
  await page.locator('#festival-fold').click();
  await button('全部種類').click();
  await expect(page).not.toHaveURL(/type=/);
  await expect(bars).toHaveCount(all);

  const kanto = page.locator('.shrine-gantt__group.is-kanto');
  await kanto.getByRole('button', { name: /關東/ }).click();
  await expect(kanto.locator('.shrine-gantt__bar').first()).toBeHidden();
  await expect(kanto.locator('.shrine-gantt__toggle')).toHaveAttribute('aria-expanded', 'false');
  // 換條件不會自己展開
  await button('祭典・活動').click();
  await expect(kanto.locator('.shrine-gantt__toggle')).toHaveAttribute('aria-expanded', 'false');
  await kanto.locator('.shrine-gantt__toggle').click();
  await expect(kanto.locator('.shrine-gantt__bar').first()).toBeVisible();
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
  await page.goto('/zh/shrine.map/?place=osaka-tenmangu');
  await page.locator('.shrine-place__festivals a').first().click();
  await expect(page).toHaveURL(/festivals\/#tenjin-\d{4}$/);
  await expect(page.locator('#festival-dialog')).toContainText('天神祭');
  await page.locator('#festival-dialog-close').click();
  await expect(page.locator('.shrine-gantt__bar[data-id^="tenjin-"]').first()).toBeInViewport();
  await page.getByRole('link', { name: '← 回神社地圖' }).click();
  await page.locator('.shrine-controls').getByRole('link', { name: '祭典・限定日曆' }).click();
  await expect(page).toHaveURL(/shrine\.map\/festivals/);
});

test('the chart places banners by date, filters, and opens details', async ({ page }) => {
  await page.goto(chartPath);
  const bars = page.locator('.shrine-gantt__bar');
  const all = await bars.count();
  expect(all).toBeGreaterThan(40);
  // 同一列的橫幅不能互相蓋住
  const overlaps = await bars.evaluateAll((els) => {
    const boxes = els.map((e) => ({ g: e.closest('section')?.className, r: e.getBoundingClientRect() }));
    return boxes.filter((a, i) =>
      boxes.some((b, j) => i < j && a.g === b.g && a.r.top === b.r.top && a.r.left < b.r.right && b.r.left < a.r.right),
    ).length;
  });
  expect(overlaps).toBe(0);

  await page.locator('#festival-months a[data-month$="-07"]').first().click();
  const bar = page.locator('.shrine-gantt__bar[data-id^="gion-saki-"]').first();
  await bar.click();
  const dialog = page.getByRole('dialog', { name: '祇園祭・前祭山鉾巡行' });
  await expect(dialog.getByRole('link', { name: '加到日曆' })).toHaveAttribute('href', /calendar\.google\.com/);
  // 接著看下一項，按一次返回就回到時間表，焦點在最後看的那一項
  await dialog.getByRole('button', { name: '下一項' }).click();
  await expect(dialog).toBeHidden();
  const next = page.getByRole('dialog');
  await expect(next).toBeVisible();
  await expect(page).not.toHaveURL(/gion-saki/);
  await page.keyboard.press('ArrowLeft');
  await expect(dialog).toBeVisible();
  // 手機習慣按返回關掉視窗，不該離開這一頁
  await page.goBack();
  await expect(bar).toBeFocused();
  await expect(dialog).toBeHidden();
  await expect(bar).toBeInViewport();

  await page.getByRole('button', { name: '京都', exact: true }).click();
  expect(await bars.count()).toBeLessThan(all);
  await expect(page.locator('.shrine-gantt__label')).toContainText(['關西']);
  await page.getByRole('button', { name: '清單', exact: true }).click();
  await expect(page.locator('#festival-chart')).toBeHidden();
  await expect(page).toHaveURL(/view=list/);
});

test('nothing behind or fixed over the page is black, so iPhone toolbars match', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(chartPath);
  const colors = await page.evaluate(() =>
    ['html', 'body', '.page-transition-layer'].map((s) => getComputedStyle(document.querySelector(s)!).backgroundColor),
  );
  expect(new Set(colors)).toEqual(new Set(['rgb(253, 249, 242)']));
});

test('the chart marks national holidays', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-27T03:00:00Z') });
  await page.goto(chartPath);
  await expect(page.locator('.shrine-gantt__axis em').first()).toHaveText('元旦');
  await expect(page.locator('.shrine-gantt__axis em', { hasText: '憲法紀念日・綠之日・兒童之日' })).toHaveCount(1);
  const column = await page.locator('.shrine-gantt__holiday').first().boundingBox();
  const tick = await page.locator('.shrine-gantt__axis .is-holiday').first().boundingBox();
  if (!column || !tick) throw new Error('找不到假日標示');
  expect(Math.abs(column.x + column.width / 2 - tick.x - tick.width / 2)).toBeLessThan(2);
});

test('the details can be shared, and pulled down to close on a phone', async ({ page, context, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(chartPath);
  await expect(page.locator('.page-transition')).toBeHidden();
  await page.locator('.shrine-gantt__bar').first().click();
  const dialog = page.locator('#festival-dialog');
  await expect(dialog.getByRole('button', { name: '上一項' })).toBeDisabled();
  if (!isMobile) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await dialog.getByRole('button', { name: '分享' }).click();
    await expect(dialog.getByText('已複製連結')).toBeVisible();
    const rating = page.locator('#shrine-feedback');
    await expect(rating).toContainText('連結已複製');
    await rating.getByRole('button', { name: '關閉評價' }).click();
    await expect(dialog).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
    return;
  }
  const box = await page.locator('#festival-dialog-bar').boundingBox();
  if (!box) throw new Error('找不到視窗上緣');
  const touch = await context.newCDPSession(page);
  const x = box.x + box.width / 2;
  const pull = async (by: number): Promise<void> => {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: box.y + 8 }] });
    for (const part of [0.5, 1])
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: box.y + 8 + by * part }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  // 只拉一點點會彈回去
  await pull(40);
  await expect(dialog).toBeVisible();
  await pull(160);
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/festivals\/$/);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the timeline has no accessibility violations (${colorScheme})`, async ({ page }) => {
    // 全年清單與時間表都要掃過，僅要求 axe 回傳違規和未判定項目的節點細節。
    test.setTimeout(240_000);
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto(path);
    await expect(page.locator('.page-transition')).toBeHidden();
    const check = async (): Promise<void> => {
      const { violations } = await new AxeBuilder({ page }).include('.shrine-cal').options({ resultTypes: ['violations', 'incomplete'] }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    };
    await check();
    await page.getByRole('button', { name: '時間表', exact: true }).click();
    await check();
    await page.locator('.shrine-gantt__bar').first().click();
    const { violations } = await new AxeBuilder({ page }).include('#festival-dialog').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  });
}

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`回神社地圖時正確處理含點的站內網址與換頁動效 (${reducedMotion})`, async ({ page, isMobile }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto(path);
    // 在連結的事件處理完後記錄是否攔截，換頁後再核對結果。
    await page.evaluate(() => {
      document.addEventListener('click', event => {
        sessionStorage.setItem('backIntercepted', String(event.defaultPrevented));
      }, { once: true });
    });
    const back = page.locator('.shrine-cal__back');
    if (isMobile) await back.tap();
    else await back.click();
    await expect(page).toHaveURL(/\/zh\/shrine\.map\/?$/);
    const animated = !isMobile && reducedMotion === 'no-preference';
    expect(await page.evaluate(() => sessionStorage.getItem('backIntercepted'))).toBe(String(animated));
  });
}
