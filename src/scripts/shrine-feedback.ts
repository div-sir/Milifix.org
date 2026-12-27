// 「你覺得這個網站有多爛？」：用了幾次之後問一次，評分後可以補一句，寄到 support@milifix.com。
import { FEEDBACK_LABELS, FEEDBACK_TO, feedbackMail } from '../lib/shrine-feedback.js';

/** 換地點、篩選等操作滿這麼多次才問 */
const ASK_AFTER = 6;
/** 問過之後隔這麼久才會再問 */
const ASK_AGAIN_DAYS = 90;
const KEY = 'shrine-asked';

interface FeedbackOptions {
  /** 現在畫面有沒有空位（沒在看介紹、沒在打字、沒開其他視窗） */
  canAsk: () => boolean;
  stored: (key: string) => string | null;
  store: (key: string, value: string) => void;
}

/** 回傳的函式在每次操作後呼叫 */
export function initShrineFeedback({ canAsk, stored, store }: FeedbackOptions): () => void {
  const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const ask = byId('shrine-ask');
  const dialog = byId<HTMLDialogElement>('shrine-feedback');
  const form = byId<HTMLFormElement>('shrine-feedback-form');
  const status = byId('shrine-feedback-status');
  const send = byId<HTMLButtonElement>('shrine-feedback-send');
  const mail = byId<HTMLAnchorElement>('shrine-feedback-mail');

  const open = (rating?: number): void => {
    ask.hidden = true;
    status.textContent = '';
    send.hidden = false;
    mail.hidden = true;
    form.reset();
    if (rating) form.querySelector<HTMLInputElement>(`[value="${rating}"]`)!.checked = true;
    dialog.showModal();
  };

  byId('shrine-ask-close').addEventListener('click', () => (ask.hidden = true));
  for (const btn of ask.querySelectorAll<HTMLButtonElement>('[data-rating]'))
    btn.addEventListener('click', () => open(Number(btn.dataset.rating)));
  byId('shrine-feedback-open').addEventListener('click', () => {
    byId<HTMLDialogElement>('shrine-settings').close();
    open();
  });
  byId('shrine-feedback-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const feedback = {
      rating: Number(data.get('rating')),
      message: String(data.get('message') ?? ''),
      page: location.pathname + location.search,
    };
    send.disabled = true;
    status.textContent = '寄送中…';
    try {
      const res = await fetch('/api/shrine-map/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Milifix-Request': '1' },
        body: JSON.stringify(feedback),
      });
      if (!res.ok) throw new Error(String(res.status));
      status.textContent = feedback.rating === 1 ? `「${FEEDBACK_LABELS[0]}」！謝謝你。` : '寄出了，謝謝你說實話。';
      send.hidden = true;
    } catch {
      // 內容留著，改用使用者自己的信箱寄，不會白寫
      const { subject, text } = feedbackMail(feedback);
      mail.href = `mailto:${FEEDBACK_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      mail.hidden = false;
      send.hidden = true;
      status.textContent = '網站這邊沒寄成功。按下面會打開你的信箱，內容已經填好。';
    } finally {
      send.disabled = false;
    }
  });
  // 寄失敗後又改了內容：回到「送出」，信裡才會是最新的
  form.addEventListener('input', () => {
    if (mail.hidden) return;
    mail.hidden = true;
    send.hidden = false;
    status.textContent = '';
  });

  const last = Date.parse(stored(KEY) ?? '');
  let done = Date.now() - last < ASK_AGAIN_DAYS * 86_400_000;
  let count = 0;
  let timer = 0;
  return () => {
    count += 1;
    if (!ask.hidden && !canAsk()) ask.hidden = true;
    if (done || count < ASK_AFTER) return;
    // 等手停下來再出現，不會剛好擋在要點的地方
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (done || !canAsk()) return;
      done = true;
      store(KEY, new Date().toISOString());
      ask.hidden = false;
    }, 1500);
  };
}
