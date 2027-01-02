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
  await expect(page.locator('.memory')).toHaveCount(1);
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

test('Meridiel issues a pairing code before Drive is ready but only relays verified journal data', async ({page}) => {
  test.slow();
  await page.setViewportSize({width:320,height:568});
  await page.addInitScript(()=>{
    localStorage.setItem('fa-account',JSON.stringify({mode:'google',sub:'A',name:'Example',initial:'E'}));
    localStorage.setItem('fa-flights:google:A',JSON.stringify([
      {id:'private',date:'2025-03-14',o:'TPE',d:'NRT',updatedAt:1},
    ]));
  });
  await page.route('https://accounts.google.com/gsi/client',route=>route.fulfill({
    contentType:'application/javascript',
    body:`window.google={accounts:{oauth2:{initTokenClient:({callback})=>({
      requestAccessToken:({prompt})=>callback(prompt==='none'?{error:'interaction_required'}:{access_token:'fixture',expires_in:3600})
    })}}};`,
  }));
  let sub='B', offline=true;
  await page.route('https://www.googleapis.com/**',route=>{
    const url=new URL(route.request().url());
    if(url.pathname.endsWith('userinfo')) return route.fulfill({json:{sub}});
    if (offline) return route.fulfill({status:503,json:{}});
    return route.fulfill({json:url.pathname.includes('/upload/') ? {id:'ok'} : {files:[]}});
  });
  let paired=false, opens=0;
  const answers:unknown[]=[];
  await page.route('**/api/meridiel/connect',route=>{
    const body=route.request().postDataJSON();
    if(body.action==='open'){
      opens++;
      expect(body).toEqual({action:'open',write:true});
      return route.fulfill({json:{owner:'fixture',pin:'FADE'.repeat(5),expires:Date.now()+1800000}});
    }
    if(body.action==='answer')answers.push(body.result);
    const job=paired ? {ticket:'fixture',action:'list_flights',input:{},deadline:Date.now()+10000} : null;
    return route.fulfill({json:{linked:paired,write:true,job}});
  });
  await page.goto('/meridiel/#ai');
  const panel=page.locator('.journal-access');
  const retry=panel.locator('.pair-retry');
  await expect(retry).toHaveText('Reconnect Google');
  await panel.getByRole('button',{name:'Read & write'}).click();
  await panel.getByRole('button',{name:'Get pairing code'}).click();
  await expect(panel.locator('.access-pin')).toBeVisible();
  expect(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  paired=true;
  await expect.poll(()=>answers.length).toBeGreaterThan(0);
  await retry.click();
  await expect(retry).toHaveText('Reconnect Google');
  await expect.poll(()=>answers.length).toBeGreaterThan(1);
  expect(answers.every(a=>JSON.stringify(a)==='{"error":"busy"}')).toBe(true);
  sub='A';
  await retry.click();
  await expect(retry).toHaveText('Retry sync');
  offline=false;
  await retry.click();
  await expect(panel.locator('.pair-notice')).toHaveCount(0);
  await expect.poll(()=>answers.at(-1),{timeout:15000}).toMatchObject({total:1,flights:[{from:'TPE',to:'NRT'}]});
  expect(opens).toBe(1);
  await panel.getByRole('button',{name:'Disconnect'}).click();
});
