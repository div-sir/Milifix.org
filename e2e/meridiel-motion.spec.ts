import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const still = (page: Page) => page.locator('.story-preview canvas').evaluate((el: HTMLCanvasElement) => {
  // Only the strip of moving sky. Avoid comparing typography between platforms.
  const ctx = el.getContext('2d')!;
  const pixels = ctx.getImageData(54, 130, 432, 145).data;
  return pixels.reduce((s, n, i) => (s + n * (i + 1)) % 1000000007, 0);
});

test('Meridiel keeps passport stamps, flight filters and stats inside the journal', async ({page}) => {
  await page.setViewportSize({width: 320, height: 568});
  await page.goto('/meridiel/?demo=1');
  await expect(page.locator('.book-tabs button')).toHaveCount(2);
  const stamps = page.locator('.stamp-wall button');
  const cards = page.locator('.memory');
  await expect(cards).toHaveCount(12);
  const total = await stamps.count();
  const first = stamps.first();
  const airport = await first.locator('strong').innerText();
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed','true');
  await expect(stamps).toHaveCount(total);
  expect(await cards.count()).toBeLessThan(12);
  expect(await cards.count()).toBeGreaterThan(0);
  for (const route of await page.locator('.memory-route').allTextContents()) expect(route).toContain(airport);
  await first.click();
  await expect(cards).toHaveCount(12);
  await page.getByRole('button', {name:'Passport', exact:true}).click();
  await expect(page.locator('.month-chart i')).toHaveCount(12);
  await expect(page.locator('.passport-stats .rail')).toBeVisible();
  await stamps.last().click();
  await expect(page.locator('.stamp-toggle')).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('.reset-book')).toBeVisible();
  await expect(page.locator('.book-tabs [aria-current]')).toHaveText('Journal');
  expect(await page.locator('.book-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
});

test('Meridiel cover film respects reduced motion and offers a static print without video recording', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>Object.defineProperty(window,'MediaRecorder',{value:undefined}));
  await page.goto('/meridiel/');
  await page.locator('.show-print').click();
  const slider=page.getByRole('slider',{name:'Story position'});
  await expect(slider).toHaveValue('9');
  await expect(page.locator('.save-story')).toHaveCount(0);
  await page.getByRole('button',{name:'Play story'}).click();
  await expect.poll(()=>still(page)).not.toBe(await still(page));
  await page.getByRole('button',{name:'Pause story'}).click();
  await slider.fill('1.5');
  await expect(slider).toHaveValue('1.5');
  const file=page.waitForEvent('download');
  await page.locator('.save-print').click();
  expect((await file).suggestedFilename()).toBe('Meridiel-Kamakura.png');
});

test('Meridiel story preview plays, cancels, records one route and clears stale selections', async ({page}) => {
  test.slow();
  await page.goto('/meridiel/?demo=1');
  await page.locator('.open-memory').first().click();
  await page.locator('.ticket-tools .btn-accent').click();
  const slider=page.getByRole('slider',{name:'Story position'});
  await expect(slider).toHaveAttribute('max','6');
  const video=page.locator('.save-story');
  await expect(video).toBeEnabled();
  await video.click();
  await expect(page.locator('.pick-title button')).toBeDisabled();
  await page.locator('.cancel-film').click();
  await expect(page.locator('.pick-title button')).toBeEnabled();
  const file=page.waitForEvent('download');
  await video.click();
  const result=await file;
  expect(result.suggestedFilename()).toMatch(/^Meridiel-[A-Z]{3}\.(mp4|webm)$/);
  const data=await readFile(await result.path());
  expect(data.length).toBeGreaterThan(4096);
  if (result.suggestedFilename().endsWith('.mp4')) expect(data.toString('ascii',4,8)).toBe('ftyp');
  else expect(data.readUInt32BE(0)).toBe(0x1a45dfa3);
  await page.locator('.pick-title button').click();
  await expect(video).toBeDisabled();
  await expect(page.locator('.save-print')).toBeDisabled();
  await expect(slider).toHaveCount(0);
});
