import sharp from 'sharp';
import { afterEach, expect, it, vi } from 'vitest';
import { POST } from '../api/shrine-map/[action].js';
import { postLink } from '../src/lib/shrine-submission.js';

const base = { place: 'meiji-jingu', consent: true };
const post = (body: unknown, origin = 'https://milifix.com') => POST(new Request('https://milifix.com/api/shrine-map/submit', {
  method: 'POST',
  headers: { origin, 'content-type': 'application/json', 'x-forwarded-for': '192.0.2.8' },
  body: JSON.stringify(body),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it('uses canonical Threads and Instagram links, never profile or unrelated URLs', () => {
  expect(postLink('https://threads.com/@milifix/post/A-1?x=1')).toBe('https://www.threads.com/@milifix/post/A-1');
  expect(postLink('https://www.instagram.com/reel/abc_12/?igsh=x')).toBe('https://www.instagram.com/reel/abc_12/');
  for (const url of ['anything', 'https://www.instagram.com/name/', 'https://www.threads.com.example.com/@a/post/b', 'http://instagram.com/p/123/']) {
    expect(postLink(url)).toBeNull();
  }
});

it('accepts a post, link or photo alone, and sends only sanitized local attachments for review', async () => {
  vi.stubEnv('RESEND_API_KEY', 'test-key');
  const send = vi.fn(async (_url: string, _options: RequestInit) => Response.json({ id: 'test-mail' }));
  vi.stubGlobal('fetch', send);
  const photo = await sharp({ create: { width: 20, height: 10, channels: 3, background: 'red' } }).withMetadata().jpeg().toBuffer();
  for (const entry of [
    { message: '值得一遊' },
    { link: 'https://www.instagram.com/p/abc/?tracking=1' },
    { photos: [photo.toString('base64')] },
  ]) {
    const res = await post({ ...base, ...entry, to: 'user@example.com' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  }
  const mails = send.mock.calls.map(([, options]) => JSON.parse(String(options.body)));
  expect(mails[0].to).toEqual(['support@milifix.com']);
  expect(mails.map((mail) => mail.subject)).toEqual([
    '神社地圖投稿｜參拜心得｜東京・明治神宮',
    '神社地圖投稿｜Instagram｜東京・明治神宮',
    '神社地圖投稿｜照片｜東京・明治神宮',
  ]);
  expect(mails[0].text).toContain('值得一遊');
  expect(mails[1].text).toContain('https://www.instagram.com/p/abc/');
  expect(mails[1].text).not.toContain('tracking');
  const attachment = mails[2].attachments[0];
  expect(attachment.filename).toBe('meiji-jingu-1.webp');
  const metadata = await sharp(Buffer.from(attachment.content, 'base64')).metadata();
  expect(metadata.format).toBe('webp');
  expect(metadata.exif).toBeUndefined();
});

it('combines all matching categories and flags restricted photos using the shrine record', async () => {
  const { prepareSubmission } = await import('../api/shrine-map/_submission.js');
  const photo = await sharp({ create: { width: 10, height: 10, channels: 3, background: 'blue' } }).jpeg().toBuffer();
  const entry = {
    ...base, place: 'fushimi-inari', message: '參道上的 Instagram 拍照點', credit: '照片',
    link: 'https://threads.net/@tester/post/abc', photoProhibited: false,
  };
  const mixed = await prepareSubmission({ ...entry, photos: [photo.toString('base64')] });
  expect(mixed?.subject).toBe('神社地圖投稿｜待確認授權＋參拜心得＋Threads＋照片｜京都・伏見稻荷大社');
  expect(mixed?.text).toContain('刊登前請另核對許可');
  const noPhoto = await prepareSubmission(entry);
  expect(noPhoto?.subject).toBe('神社地圖投稿｜參拜心得＋Threads｜京都・伏見稻荷大社');
  expect(noPhoto?.text).not.toContain('刊登前請另核對許可');
});

it('rejects unwanted requests and never treats delivery failures as accepted', async () => {
  const send = vi.fn();
  vi.stubGlobal('fetch', send);
  vi.stubEnv('RESEND_API_KEY', '');
  expect((await post({ ...base, message: 'test' }, 'https://example.org')).status).toBe(403);
  expect((await post({ ...base, message: 'test' })).status).toBe(503);
  vi.stubEnv('RESEND_API_KEY', 'test-key');
  expect((await post({ ...base, message: 'x'.repeat(4_000_000) })).status).toBe(413);
  expect(send).not.toHaveBeenCalled();
});

it('requires consent, a known place and at least one valid contribution', async () => {
  const { prepareSubmission } = await import('../api/shrine-map/_submission.js');
  for (const input of [
    { message: '  ' }, { consent: false, message: 'test' }, { place: 'unknown', message: 'test' },
    { link: 'https://example.com' }, { photos: ['not-a-photo'] }, { photos: ['a', 'b', 'c', 'd'] },
    { message: 'x'.repeat(1001) }, { credit: 'name\nname', message: 'test' },
  ]) expect(await prepareSubmission({ ...base, ...input })).toBeNull();
});
