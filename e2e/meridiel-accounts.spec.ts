import { expect, test } from '@playwright/test';

test('Meridiel separates Google sessions, rejects a different reconnect and preserves unclaimed data', async ({ page }) => {
  test.slow();
  let sub = 'A';
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.route('https://accounts.google.com/gsi/client', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.google={accounts:{oauth2:{initTokenClient:({callback})=>({
      requestAccessToken:()=>callback({access_token:'mock',expires_in:3600})
    })}}};`,
  }));
  let offline = false;
  const uploads: string[] = [];
  const record = (id: string) => ({ id, date: '2026-06-01', o: 'TPE', d: 'NRT', airline: 'Air ' + id, updatedAt: 1 });
  await page.route('https://www.googleapis.com/**', route => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/userinfo')) return route.fulfill({ json: { name: sub, email: sub + '@example.com', sub } });
    if (url.pathname.includes('/upload/')) {
      uploads.push(route.request().postData() || '');
      return route.fulfill({ json: { id: 'copy' } });
    }
    if (offline) return route.fulfill({ status: 503, json: {} });
    if (url.searchParams.has('alt')) return route.fulfill({ json: [record(sub)] });
    return route.fulfill({ json: { files: [{ id: sub, name: 'meridiel-flights.json' }] } });
  });
  await page.goto('/meridiel/');
  await page.evaluate(flight => {
    localStorage.setItem('fa-flights', JSON.stringify([flight]));
    localStorage.setItem('fa-account', JSON.stringify({ mode: 'google', email: 'A@example.com' }));
  }, record('legacy'));
  await page.reload();
  page.once('dialog', dialog => dialog.dismiss());
  await button('Continue with Google').click();
  const cached = (id: string) => page.evaluate(key => JSON.parse(localStorage.getItem(key) || '[]'), 'fa-flights:google:' + id);
  await expect.poll(() => cached('A'), { timeout: 20000 }).toEqual([record('A')]);
  await button('Open account menu').click();
  await button('Sign out').click();
  sub = 'B';
  await button('Continue with Google').click();
  await expect.poll(() => cached('B'), { timeout: 20000 }).toEqual([record('B')]);
  await expect(page.locator('.log-row')).toHaveCount(1);
  expect(await cached('A')).toEqual([record('A')]);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('fa-flights')!))).toEqual([record('legacy')]);
  offline = true;
  await page.reload();
  await button('Open account menu').click();
  await expect(page.locator('.am-sync')).toContainText('Offline');
  sub = 'A';
  offline = false;
  await page.locator('.am-sync-reconnect').click();
  await expect(page.locator('.am-sync--reauth')).toBeVisible();
  expect(await cached('B')).toEqual([record('B')]);
  expect(uploads).toEqual([]);
});
