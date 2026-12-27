// @ts-check
// 神社地圖的評價：把評分與留言寄到 support@milifix.com（透過 Resend）。
// 需要環境變數 RESEND_API_KEY，寄件網域也要先在 Resend 驗證；沒設定時回 503，前端改請使用者用自己的信箱寄。
import { checkOrigin, checkSharedRateLimit, getClientIp } from '../_request-security.js';
import { readJson } from '../../src/lib/burger-http.js';
import { FEEDBACK_TO, feedbackMail, parseFeedback } from '../../src/lib/shrine-feedback.js';

/** @type {Map<string, number[]>} */
const RATE_LIMIT_STORE = new Map();

/** @param {number} status @param {object} body @param {Record<string, string>} [headers] */
const reply = (status, body, headers = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

/** @param {Request} request */
export async function postFeedback(request) {
  const headers = Object.fromEntries(request.headers);
  if (!checkOrigin(headers).allowed) return reply(403, { error: 'Forbidden' });
  const limit = await checkSharedRateLimit(RATE_LIMIT_STORE, 'shrine-feedback', getClientIp({ headers }));
  if (limit.limited) return reply(429, { error: 'Too many requests' }, { 'Retry-After': String(limit.retryAfter) });
  const feedback = parseFeedback(await readJson(request).catch(() => null));
  if (!feedback) return reply(400, { error: 'Invalid feedback' });
  const key = process.env.RESEND_API_KEY;
  if (!key) return reply(503, { error: 'Mail is not configured' });
  try {
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.FEEDBACK_FROM || 'Milifix <feedback@mail.milifix.com>',
        to: [FEEDBACK_TO],
        ...feedbackMail(feedback),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!sent.ok) throw new Error(`mail service ${sent.status}`);
    return reply(200, { ok: true });
  } catch (error) {
    console.error('[shrine-feedback]', error);
    return reply(502, { error: 'Failed to send' });
  }
}
