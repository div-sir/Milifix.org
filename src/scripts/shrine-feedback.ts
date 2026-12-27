// 「你覺得這個網站有多爛？」：第一次分享連結後問一次，寄到 support@milifix.com。
import { t } from './shrine-i18n';
import { FEEDBACK_LABELS, FEEDBACK_TO, feedbackMail } from '../lib/shrine-feedback.js';

const KEY = 'shrine-asked';

let asked = false;
/** 存在 sessionStorage：地圖與祭典日曆共用，關掉分頁後重新計算 */
const wasAsked = (): boolean => {
  try {
    return asked || sessionStorage.getItem(KEY) !== null;
  } catch {
    return asked;
  }
};
const markAsked = (): void => {
  asked = true;
  try {
    sessionStorage.setItem(KEY, '1');
  } catch {
    // 存不了就只記在這一頁
  }
};

/** 回傳的函式在分享成功後呼叫，lead 是視窗開頭的那句話 */
export function initShrineFeedback(): (lead: string) => void {
  const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const dialog = byId<HTMLDialogElement>('shrine-feedback');
  const leadEl = byId('shrine-feedback-lead');
  const form = byId<HTMLFormElement>('shrine-feedback-form');
  const status = byId('shrine-feedback-status');
  const send = byId<HTMLButtonElement>('shrine-feedback-send');
  const mail = byId<HTMLAnchorElement>('shrine-feedback-mail');

  const open = (lead = ''): void => {
    markAsked();
    leadEl.textContent = lead;
    leadEl.hidden = !lead;
    status.textContent = '';
    send.hidden = false;
    mail.hidden = true;
    form.reset();
    dialog.showModal();
  };

  // 設定裡的入口只有地圖頁有
  document.getElementById('shrine-feedback-open')?.addEventListener('click', () => {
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
    status.textContent = t('寄送中…');
    try {
      const res = await fetch('/api/shrine-map/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Milifix-Request': '1' },
        body: JSON.stringify(feedback),
      });
      if (!res.ok) throw new Error(String(res.status));
      status.textContent = feedback.rating === 1 ? t('「{0}」！謝謝你。', t(FEEDBACK_LABELS[0])) : t('寄出了，謝謝你說實話。');
      send.hidden = true;
    } catch {
      // 內容留著，改用使用者自己的信箱寄，不會白寫
      const { subject, text } = feedbackMail(feedback);
      mail.href = `mailto:${FEEDBACK_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      mail.hidden = false;
      send.hidden = true;
      status.textContent = t('網站這邊沒寄成功。按下面會打開你的信箱，內容已經填好。');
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

  return (lead) => {
    if (!wasAsked() && !dialog.open) open(lead);
  };
}
