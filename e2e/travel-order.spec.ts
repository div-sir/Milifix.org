import { expect, test } from '@playwright/test';

for (const slugs of [
  ['amex-eva-platinum', 'hsbc-traveller'],
  ['ctbc-ana-infinite', 'ctbc-cal-dignity-infinite', 'amex-eva-platinum', 'hsbc-traveller'],
]) {
  test('TRAVEL keeps the MCP comparison order for ' + slugs.length + ' cards', async ({ page }) => {
    await page.goto('/zh/travel/?compare=' + slugs.join(','));
    expect(await page.locator('#card-grid > [data-slug]').count()).toBeGreaterThan(0);
    const columns = page.locator('[data-remove-slug]');
    const check = async () => {
      await expect(columns).toHaveCount(slugs.length);
      expect(await columns.evaluateAll(nodes => nodes.map(n => n.getAttribute('data-remove-slug')))).toEqual(slugs);
    };
    await check();
    await expect(page).toHaveURL(/[?&]compare=\d+(\.\d+)+/);
    await page.reload();
    await check();
  });
}
