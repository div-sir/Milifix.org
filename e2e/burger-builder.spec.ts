import { test, expect, type Page } from '@playwright/test';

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
  await page.goto('/burger-builder/');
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
