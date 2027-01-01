import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ locale: 'zh-TW', serviceWorkers: 'block' });

const dialog = (page: Page) => page.locator('#startupDialog');
const items = (page: Page) => page.locator('#startupItems li');
const saved = (page: Page) => page.locator('#queue > li');
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const pick = (page: Page, value: string) => page.locator(`button[data-option-value="${value}"]`).click();
const morePatties = (page: Page) => page.locator('button[data-count-key="meat"]').last().click();
const lessOf = (page: Page, key: string) => page.locator(`button[data-count-key="${key}"]`).first().click();

async function chooseSides(page: Page) {
  await page.getByRole('button', { name: '薯條', exact: true }).click();
  await page.getByRole('button', { name: '奶昔', exact: true }).click();
}

// 手機版的點餐單在對話框裡，要先打開才按得到「複製」與「出示」。
async function press(page: Page, id: 'copyAll' | 'reviewOrder') {
  if (await page.locator('#quickOrder').isVisible()) await page.locator('#quickOrder').click();
  await page.locator(`#${id}`).click();
}

async function addBurger(page: Page) {
  const before = await saved(page).count();
  await page.locator('#previewAdd:visible, #quickAdd:visible').first().click();
  await expect(saved(page)).toHaveCount(before + 1);
}

test.beforeEach(async ({ page }) => {
  // 平行執行的測試共用系統剪貼簿，所以每頁各自記錄複製的內容。
  await page.addInitScript(() => {
    let copied = '';
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => { copied = text; },
        readText: async () => copied,
      },
    });
  });
  await page.goto('/burger.builder/');
  await expect(page.locator('#previewAdd')).toBeEnabled();
});

test('1. 改了漢堡沒加入就複製：列出漢堡，全部加入後單裡有這顆', async ({ page }) => {
  await morePatties(page);
  await press(page, 'copyAll');
  await expect(dialog(page)).toContainText('有品項還沒加入點餐單');
  await expect(items(page)).toHaveText([/^漢堡：.*3.*2/]);
  await page.getByRole('button', { name: '全部加入' }).click();
  await expect.poll(() => clipboard(page)).toContain('1 × 3 patties / 2 cheese');
  await expect(saved(page)).toHaveCount(1);
  // 剛加入完，再複製不會重複跳框。
  await page.evaluate(() => navigator.clipboard.writeText(''));
  await page.locator('#copyAll').click();
  await expect.poll(() => clipboard(page)).toContain('1 × 3 patties / 2 cheese');
  await expect(dialog(page)).toBeHidden();
});

test('2. 改了漢堡沒加入就出示：可以只用已加入的品項', async ({ page }) => {
  await addBurger(page);
  await morePatties(page);
  await press(page, 'reviewOrder');
  await expect(items(page)).toHaveCount(1);
  await page.getByRole('button', { name: '只用已加入的品項' }).click();
  await expect(page.locator('#bigQueue')).toContainText('1 × Double-Double');
  await expect(page.locator('#bigQueue')).not.toContainText('3 patties / 2 cheese');
});

test('3. 漢堡、薯條、奶昔都沒加入：同一個框列出，全部加入後三項都在', async ({ page }) => {
  await morePatties(page);
  await chooseSides(page);
  await press(page, 'copyAll');
  await expect(items(page)).toHaveText([/^漢堡：/, /^配餐：薯條、.*奶昔/]);
  await page.getByRole('button', { name: '全部加入' }).click();
  await expect.poll(() => clipboard(page)).toContain('Vanilla Shake');
  const ticket = await clipboard(page);
  expect(ticket).toContain('3 patties / 2 cheese');
  expect(ticket).toContain('Regular fries');
});

test('4. 加入漢堡後沒再改：直接複製，不跳框', async ({ page }) => {
  await addBurger(page);
  await press(page, 'copyAll');
  await expect.poll(() => clipboard(page)).toContain('1 × Double-Double');
  await expect(dialog(page)).toBeHidden();
});

test('5. 加入漢堡後又改一項：再次跳框', async ({ page }) => {
  await addBurger(page);
  await pick(page, 'Protein Style');
  await press(page, 'copyAll');
  await expect(items(page)).toHaveText([/^漢堡：/]);
});

test('6. 空漢堡：不因漢堡跳框', async ({ page }) => {
  await addBurger(page);
  await pick(page, 'No bun');
  for (const key of ['meat', 'meat', 'cheese', 'cheese']) await lessOf(page, key);
  for (const value of ['Raw whole onion', 'Lettuce', 'Tomato']) {
    await page.locator(`input[type="checkbox"][value="${value}"]`).first().uncheck();
  }
  await expect(page.locator('#previewAdd')).toBeDisabled();
  await press(page, 'copyAll');
  await expect.poll(() => clipboard(page)).toContain('1 × Double-Double');
  await expect(dialog(page)).toBeHidden();
});

test('7. 只有配餐沒加入：只列配餐', async ({ page }) => {
  await addBurger(page);
  await chooseSides(page);
  await press(page, 'copyAll');
  await expect(items(page)).toHaveText([/^配餐：/]);
  await page.getByRole('button', { name: '全部加入' }).click();
  await expect.poll(() => clipboard(page)).toContain('Regular fries');
  expect(await clipboard(page)).toContain('1 × Double-Double');
});

test('8. 取消：回到配置畫面，清單和配置都不變', async ({ page }) => {
  await addBurger(page);
  await morePatties(page);
  await chooseSides(page);
  const name = await page.locator('#name').textContent();
  await page.evaluate(() => navigator.clipboard.writeText('unchanged'));
  await press(page, 'copyAll');
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page.locator('#cartDialog')).toBeHidden();
  await expect(page.locator('#name')).toHaveText(name!);
  await expect(saved(page)).toHaveCount(1);
  expect(await clipboard(page)).toBe('unchanged');
  await press(page, 'copyAll');
  await expect(items(page)).toHaveCount(2);
});

test('沒動過的預設漢堡，也會在第一次複製時提醒', async ({ page }) => {
  await chooseSides(page);
  await press(page, 'copyAll');
  await expect(items(page)).toHaveText([/^漢堡：.*Double/, /^配餐：/]);
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await expect(page.locator('#cartDialog')).toBeHidden();
  await expect(saved(page)).toHaveCount(0);
});

type RoomItem = { name?: string; side?: string; recipe: Record<string, unknown> };

/** 進房間並記下每次送出的餐點 */
async function joinRoom(page: Page): Promise<RoomItem[][]> {
  const sent: RoomItem[][] = [];
  await page.route('**/api/burger-builder/v2/rooms', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { available: true, maxMembers: 20, maxItemsPerMember: 30, lifetimeHours: 24 } });
    const { action, room, items: saved } = route.request().postDataJSON();
    if (action === 'save') sent.push(saved);
    const own = (sent.at(-1) ?? []).map(() => ({ recipeName: 'x', ticket: 'x', own: true }));
    return route.fulfill({ json: { room, expiresAt: 0, items: own, englishTicket: own.length ? '1 × x' : '' } });
  });
  await page.reload();
  await page.locator('#groupRoom summary').click();
  await expect(page.locator('#groupRoom .room-limits dd')).toHaveText(['20', '30', '24']);
  await page.locator('[data-room="create"]').click();
  await expect(page.locator('[data-room="save"]')).toBeEnabled();
  return sent;
}

test('多人房間：漢堡已加入自己的清單，送出的是那顆，不是預設漢堡', async ({ page }) => {
  const sent = await joinRoom(page);
  await pick(page, 'Protein Style');
  await addBurger(page);
  await chooseSides(page);
  await expect(page.locator('[data-room="save"]')).toHaveText('加入我的點餐清單');
  await page.locator('[data-room="save"]').click();
  // 還沒加入的配餐也走同一個提醒。
  await expect(items(page)).toHaveText([/^配餐：/]);
  await page.getByRole('button', { name: '全部加入' }).click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0].map((item) => item.side ?? item.recipe.bun)).toEqual(['Protein Style', 'fries', 'drink']);
});

test('多人房間：清單是空的就直接送出目前配置，提醒框取消則不送', async ({ page }) => {
  const sent = await joinRoom(page);
  await pick(page, 'Protein Style');
  await page.locator('[data-room="save"]').click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toHaveLength(1);
  expect(sent[0][0].recipe.bun).toBe('Protein Style');
  await addBurger(page);
  await morePatties(page);
  await page.locator('[data-room="save"]').click();
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await expect(dialog(page)).toBeHidden();
  expect(sent).toHaveLength(1);
});

test('問卷：給店員看完、關掉後才問，每次造訪只問一次，寄失敗可改用自己的信箱', async ({ page }) => {
  const survey = page.locator('#feedbackDialog');
  await addBurger(page);
  await press(page, 'reviewOrder');
  await page.waitForTimeout(1500);
  await expect(survey).toBeHidden();
  await page.locator('#closeOrder').click();
  if (await page.locator('#cartDialog').isVisible()) {
    // 手機：點餐單還開著，表示可能還在點，先不打擾。
    await page.waitForTimeout(1800);
    await expect(survey).toBeHidden();
    await page.locator('#closeCart').click();
  }
  await expect(survey).toBeVisible();
  await expect(survey).toContainText('你覺得這個網站有多爛？');
  let sent: unknown;
  let status = 503;
  await page.route('**/api/shrine-map/feedback', (route) => {
    sent = route.request().postDataJSON();
    return route.fulfill({ status, json: {} });
  });
  await survey.getByRole('radio', { name: /很爛/ }).check();
  await page.waitForTimeout(300);
  expect((await new AxeBuilder({ page }).include('#feedbackDialog').analyze()).violations).toEqual([]);
  await survey.getByRole('textbox').fill('字太小');
  await survey.getByRole('button', { name: '送出' }).click();
  await expect(survey.getByRole('link', { name: '用自己的信箱寄' })).toHaveAttribute('href', /^mailto:support@milifix\.com\?subject=.*4%2F5/);
  expect(sent).toEqual({ rating: 4, message: '字太小', page: '/burger.builder/' });
  status = 200;
  await survey.getByRole('textbox').fill('字真的太小');
  await survey.getByRole('button', { name: '送出' }).click();
  await expect(survey.getByRole('status')).toContainText('寄出了');
  await page.keyboard.press('Escape');
  await expect(survey).toBeHidden();
  await expect(saved(page)).toHaveCount(1);

  await press(page, 'reviewOrder');
  await page.locator('#closeOrder').click();
  if (await page.locator('#cartDialog').isVisible()) await page.locator('#closeCart').click();
  await page.waitForTimeout(1800);
  await expect(survey).toBeHidden();
});

test('問卷：關掉店員單後馬上繼續點餐，就不跳出來', async ({ page }) => {
  await addBurger(page);
  await press(page, 'reviewOrder');
  await page.locator('#closeOrder').click();
  if (await page.locator('#cartDialog').isVisible()) await page.locator('#closeCart').click();
  await expect(page.locator('#orderDialog')).toBeHidden();
  await morePatties(page);
  await page.waitForTimeout(1800);
  await expect(page.locator('#feedbackDialog')).toBeHidden();
});

test('問卷：看完店員單後回去修改餐點，就不跳出來', async ({ page }) => {
  await addBurger(page);
  await press(page, 'reviewOrder');
  await page.locator('#closeOrder').click();
  await expect(page.locator('#orderDialog')).toBeHidden();
  await page.locator('[data-line-action="edit"]').first().click();
  await page.waitForTimeout(1800);
  await expect(page.locator('#feedbackDialog')).toBeHidden();
});

test('問卷：送出到多人房間後會問', async ({ page }) => {
  await joinRoom(page);
  await page.locator('[data-room="save"]').click();
  await expect(page.locator('#feedbackDialog')).toContainText('餐點送出了');
});

test('語言選單只有三種語言，沒選過就用裝置的語言，選過就記住', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'ja-JP' });
  const page = await context.newPage();
  // 以前選過「跟隨系統」的人，瀏覽器裡還留著這個值
  await page.addInitScript(() => {
    localStorage.getItem('milifix-burger-language-v2') ?? localStorage.setItem('milifix-burger-language-v2', 'system');
  });
  await page.goto('/burger.builder/');
  const picker = page.locator('#language');
  await expect(picker.locator('option')).toHaveText(['English', '繁體中文', '日本語']);
  await expect(picker).toHaveValue('ja');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await picker.selectOption('en');
  await page.reload();
  await expect(picker).toHaveValue('en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await context.close();
});

test('頁尾的感謝名單跟著語言換', async ({ page }) => {
  for (const [lang, text] of [['en', 'Big thanks to Ken M'], ['zh', '特別感謝 Ken M'], ['ja', 'Special thanks: Ken M']]) {
    await page.locator('#language').selectOption(lang);
    await expect(page.locator('footer #thanks')).toHaveText(text);
  }
});
