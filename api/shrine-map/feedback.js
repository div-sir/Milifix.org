// @ts-check
// 神社地圖的評價：把評分與留言寄到 support@milifix.com（透過 Resend）。
// 需要環境變數 RESEND_API_KEY，寄件網域也要先在 Resend 驗證；沒設定時回 503，前端改請使用者用自己的信箱寄。
import { checkOrigin, checkSharedRateLimit, getClientIp } from '../_request-security.js';
import { FEEDBACK_TO, feedbackMail, parseFeedback } from '../../src/lib/shrine-feedback.js';

/** @type {Map<string, number[]>} */
const RATE_LIMIT_STORE = new Map();

/** @param {any} req @param {any} res */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!checkOrigin(req.headers ?? {}).allowed) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  const limit = await checkSharedRateLimit(RATE_LIMIT_STORE, 'shrine-feedback', getClientIp(req));
  if (limit.limited) {
    res.setHeader('Retry-After', String(limit.retryAfter));
    res.status(429).json({ error: 'Too many requests' });
    return;
  }
  const feedback = parseFeedback(req.body);
  if (!feedback) {
    res.status(400).json({ error: 'Invalid feedback' });
    return;
  }
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    res.status(503).json({ error: 'Mail is not configured' });
    return;
  }
  try {
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.FEEDBACK_FROM || 'Milifix <feedback@milifix.com>',
        to: [FEEDBACK_TO],
        ...feedbackMail(feedback),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!sent.ok) throw new Error(`mail service ${sent.status}`);
    res.status(200).json({ ok: true });
  } catch (error) {
    console.error('[shrine-feedback]', error);
    res.status(502).json({ error: 'Failed to send' });
  }
}
