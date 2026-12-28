// @ts-check
// 「這個網站有多爛」評價：前端表單、寄信端點與測試共用。漢堡配置器也寄到同一個端點。

export const FEEDBACK_TO = 'support@milifix.com';
export const FEEDBACK_MAX = 1000;
/** 1 分最好、5 分最爛 */
export const FEEDBACK_LABELS = ['不爛', '還行', '普通爛', '很爛', '超爛'];

/**
 * @param {unknown} body
 * @returns {{ rating: number, message: string, page: string } | null} 格式不對時回傳 null
 */
export function parseFeedback(body) {
  if (!body || typeof body !== 'object') return null;
  const { rating, message = '', page = '' } = /** @type {Record<string, unknown>} */ (body);
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > FEEDBACK_LABELS.length) return null;
  if (typeof message !== 'string' || message.length > FEEDBACK_MAX) return null;
  // 只收本站路徑，信裡才不會出現別人塞的網址
  if (typeof page !== 'string' || page.length > 500 || !/^\/(?!\/)[^\s]*$/.test(page)) return null;
  return { rating, message: message.trim(), page };
}

/** @param {{ rating: number, message: string, page: string }} feedback */
export function feedbackMail({ rating, message, page }) {
  const site = page.startsWith('/burger-builder') ? '漢堡配置器' : '神社地圖';
  return {
    subject: `${site}評價：${rating}/5 ${FEEDBACK_LABELS[rating - 1]}`,
    text: `${message || '（沒有留言）'}\n\n評分：${rating}/5 ${FEEDBACK_LABELS[rating - 1]}（1 最好，5 最爛）\n頁面：https://milifix.com${page}`,
  };
}
