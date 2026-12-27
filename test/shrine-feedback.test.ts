import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../api/shrine-map/feedback.js';
import { feedbackMail, parseFeedback } from '../src/lib/shrine-feedback.js';

const good = { rating: 5, message: ' 找不到神社 ', page: '/zh/shrine-map/?place=meiji-jingu' };

async function post(body: unknown, headers: Record<string, string> = { origin: 'https://milifix.com' }) {
  const result = { status: 0, body: {} as unknown };
  const res = {
    setHeader: () => {},
    status: (code: number) => ((result.status = code), res),
    json: (value: unknown) => ((result.body = value), res),
  };
  await handler({ method: 'POST', headers, body }, res);
  return result;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('shrine map feedback', () => {
  it('accepts only a 1–5 rating, a short message and a path on this site', () => {
    expect(parseFeedback(good)).toEqual({ ...good, message: '找不到神社' });
    for (const bad of [null, {}, { ...good, rating: 6 }, { ...good, rating: '5' }, { ...good, message: 'x'.repeat(1001) }, { ...good, page: 'https://evil.example' }, { ...good, page: '//evil.example' }, { ...good, page: '/a\nb' }])
      expect(parseFeedback(bad)).toBeNull();
    expect(feedbackMail(parseFeedback(good)!).subject).toBe('神社地圖評價：5/5 超爛');
  });

  it('mails support, and says so when mail is not set up or fails', async () => {
    vi.stubEnv('RESEND_API_KEY', '');
    expect((await post(good)).status).toBe(503);
    vi.stubEnv('RESEND_API_KEY', 'test-key');
    const send = vi.fn(async (_url: string, _init: RequestInit) => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', send);
    expect((await post(good)).status).toBe(200);
    const mail = JSON.parse(String(send.mock.calls[0][1].body));
    expect(mail.to).toEqual(['support@milifix.com']);
    expect(mail.text).toContain('找不到神社');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    send.mockResolvedValueOnce(new Response('{}', { status: 422 }));
    expect((await post(good)).status).toBe(502);
  });

  it('rejects other sites and malformed input', async () => {
    expect((await post(good, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await post({ rating: 0 })).status).toBe(400);
  });
});
