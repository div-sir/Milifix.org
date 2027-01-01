import type { ShrinePoint } from '../lib/shrine-map-state';
import { FEEDBACK_TO } from '../lib/shrine-feedback.js';
import { PHOTO_DATA_LIMIT, PHOTO_LIMIT, postLink, submissionMail } from '../lib/shrine-submission.js';
import { h, icon } from './shrine-dom';
import { t } from './shrine-i18n';

// 預覽和上傳共用同一份縮圖，不傳原檔或檔名。
async function preparePhoto(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15 * 1024 * 1024) {
    throw new Error('Invalid file');
  }
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
    const canvas = document.createElement('canvas');
    for (const edge of [1600, 1200, 900]) {
      const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d')!;
      context.fillStyle = 'white';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', 0.85);
      if (data.startsWith('data:image/jpeg;') && data.length <= PHOTO_DATA_LIMIT) return data;
    }
    throw new Error('Image too large');
  } finally {
    URL.revokeObjectURL(image.src);
  }
}

export function initShrineSubmission(places: ShrinePoint[]): (place: ShrinePoint) => void {
  const el = <T extends HTMLElement>(id: string) => document.getElementById(`shrine-submit-${id}`) as T;
  const dialog = document.getElementById('shrine-submit') as HTMLDialogElement;
  const done = dialog.querySelector<HTMLElement>('.shrine-submit__done')!;
  const form = el<HTMLFormElement>('form');
  const fields = form.querySelector('fieldset')!;
  const city = el<HTMLSelectElement>('city');
  const place = el<HTMLSelectElement>('place');
  const message = el<HTMLTextAreaElement>('message');
  const link = el<HTMLInputElement>('link');
  const files = el<HTMLInputElement>('files');
  const credit = el<HTMLInputElement>('credit');
  const consent = el<HTMLInputElement>('consent');
  const status = el('status');
  const mail = el<HTMLAnchorElement>('mail');
  const send = el<HTMLButtonElement>('send');
  const photos: string[] = [];

  const inform = (text = '') => {
    status.textContent = text;
    mail.hidden = true;
    mail.removeAttribute('href');
    if (text && dialog.open) status.scrollIntoView({ block: 'nearest' });
  };
  const setBusy = (busy: boolean) => {
    fields.disabled = send.disabled = busy;
  };
  const showPhotos = () => {
    el('photos').replaceChildren(...photos.map((src, index) => {
      const remove = h('button', { type: 'button', class: 'shrine-iconbtn', 'aria-label': t('移除第 {0} 張照片', index + 1) }, icon('close'));
      remove.addEventListener('click', () => {
        photos.splice(index, 1);
        showPhotos();
        inform();
        files.focus();
      });
      return h('span', {}, h('img', { src, alt: t('照片預覽 {0}', index + 1) }), remove);
    }));
    files.closest('label')!.hidden = photos.length >= PHOTO_LIMIT;
  };
  const selectedPlace = () => places.find((p) => p.slug === place.value);
  const checkPlace = () => {
    el('note').hidden = !selectedPlace()?.photoProhibited;
  };
  const fillPlaces = (slug = '') => {
    place.replaceChildren(new Option(t('神社或寺廟'), ''));
    for (const p of places) if (p.city === city.value) place.add(new Option(p.nameZh, p.slug));
    place.value = slug;
    checkPlace();
  };
  for (const [value, title] of new Map(places.map((p) => [p.city, p.cityLabel]))) city.add(new Option(title, value));
  city.addEventListener('change', () => fillPlaces());
  place.addEventListener('change', checkPlace);
  form.addEventListener('input', () => inform());

  const resetDraft = (point?: ShrinePoint) => {
    form.reset();
    photos.length = 0;
    showPhotos();
    inform();
    city.value = point?.city ?? '';
    fillPlaces(point?.slug);
  };
  const open = (point?: ShrinePoint) => {
    if (!send.disabled) {
      // 返回同一間時保留草稿，換到別間時避免把前一間的照片送錯地方。
      if (point && point.slug !== place.value) resetDraft(point);
      form.hidden = false;
      done.hidden = true;
    }
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  el('open').addEventListener('click', () => open());
  el('close').addEventListener('click', () => dialog.close());
  done.querySelector('button')!.addEventListener('click', () => dialog.close());

  files.addEventListener('change', async () => {
    const selected = [...(files.files ?? [])];
    files.value = '';
    if (!selected.length) return;
    if (photos.length + selected.length > PHOTO_LIMIT) {
      inform(t('每次最多投稿 {0} 張照片。', PHOTO_LIMIT));
      return;
    }
    setBusy(true);
    inform(t('照片處理中…'));
    try {
      const batch: string[] = [];
      for (const file of selected) batch.push(await preparePhoto(file));
      photos.push(...batch);
      showPhotos();
      inform();
    } catch {
      inform(t('照片無法讀取，請選擇每張不超過 15 MB 的 JPG、PNG 或 WebP。'));
    } finally {
      setBusy(false);
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const shrine = selectedPlace();
    if (send.disabled || !shrine) return;
    const url = link.value.trim() ? postLink(link.value.trim()) : '';
    if (url === null) {
      link.focus();
      inform(t('請貼上 Threads 或 Instagram 的公開貼文網址。'));
      return;
    }
    if (!message.value.trim() && !url && !photos.length) {
      message.focus();
      inform(t('請填寫心得、貼上連結或加入照片。'));
      return;
    }
    const entry = {
      place: place.value, credit: credit.value.trim(), message: message.value.trim(),
      link: url, photos, consent: consent.checked,
    };
    setBusy(true);
    inform(t('寄送中…'));
    try {
      const res = await fetch('/api/shrine-map/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Milifix-Request': '1' },
        body: JSON.stringify(entry),
        signal: AbortSignal.timeout(25000),
      });
      if (res.status === 429) return inform(t('投稿次數過多，請稍後再試。'));
      if (res.status === 400 || res.status === 413) return inform(t('請檢查投稿內容及照片，再試一次。'));
      if (!res.ok || (await res.json()).ok !== true) throw new Error('Delivery not confirmed');
      resetDraft();
      form.hidden = true;
      done.hidden = false;
      dialog.scrollTop = 0;
      done.querySelector('button')!.focus();
    } catch {
      const { subject, text } = submissionMail(entry, shrine);
      inform(photos.length
        ? t('未確認送達。可改用信箱寄到 support@milifix.com，請自行附上照片並確認定位資訊。')
        : t('未確認送達。可重試，或改用信箱寄到 support@milifix.com。'));
      mail.href = `mailto:${FEEDBACK_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      mail.hidden = false;
    } finally {
      setBusy(false);
    }
  });
  return open;
}
