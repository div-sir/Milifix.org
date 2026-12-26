// 時間表的介紹視窗：把清單上的一筆排成卡片。文字與連結都取自清單，不另外帶資料。
import { shrineThumb } from '../lib/shrine-map-state';
import { externalLink, h, icon } from './shrine-dom';
import type { Child } from './shrine-dom';
import type { ShrineIconName } from '../lib/shrine-icons';

const text = (li: HTMLElement, selector: string): string => li.querySelector(selector)?.textContent?.trim() ?? '';

/** iPhone、iPad、Mac 先給 Apple 日曆，其餘先給 Google。 */
const isApple = /Mac|iPhone|iPad/.test(navigator.userAgent);

export function festivalCard(li: HTMLLIElement): HTMLElement[] {
  const { type = '', open, place = '', photo, kind = '', area = '', walk = '', announced } = li.dataset;
  const goods = type !== 'festival';
  const fact = (name: ShrineIconName, term: string, value: string, note = ''): Child[] => [
    h('dt', {}, icon(name), term),
    h('dd', {}, h('strong', {}, value), note && h('small', {}, note)),
  ];
  const [google, apple] = [...li.querySelectorAll<HTMLAnchorElement>('.shrine-cal__add a')];
  const source = li.querySelector<HTMLAnchorElement>('.shrine-cal__source');
  const sourceName = text(li, '.shrine-cal__source').replace('日期來源：', '');
  const price = text(li, '.shrine-cal__price').replace('初穗料 ', '');
  const note = h('p', { class: 'shrine-event__note', role: 'status' });

  // 已經開始、沒寫結束日的，加到日曆只會落在過去那一天；改成先確認還有沒有
  let actions: HTMLElement[] = [];
  if (google && apple) {
    const googleLink = externalLink(google.href, 'shrine-btn', '加到 Google 日曆');
    const appleLink = h('a', { class: 'shrine-btn', href: apple.href }, `加到 ${apple.textContent}`);
    appleLink.addEventListener('click', () => {
      if (!isApple) note.textContent = '日曆檔下載後，打開就能加入。';
    });
    actions = isApple ? [appleLink, googleLink] : [googleLink, appleLink];
    if (open !== undefined) note.textContent = '日曆只會記開始那天，數量有限，請早點去。';
  } else if (source) {
    actions = [externalLink(source.href, 'shrine-btn', '看公告確認還有沒有')];
    note.textContent = `資料來源：${sourceName}`;
  }
  if (actions[0]) {
    actions[0].classList.add('is-primary');
    if (google) actions[0].prepend(icon('calendar'));
  }

  const status = text(li, '.shrine-cal__status');
  const tag = li.querySelector('.shrine-cal__type')?.cloneNode(true) as HTMLElement;
  return [
    h(
      'p',
      { class: 'shrine-event__tags' },
      tag,
      status && h('span', { class: `shrine-event__status${li.classList.contains('is-now') ? ' is-now' : ''}` }, status),
    ),
    h('h3', { id: 'festival-dialog-title' }, text(li, 'h3')),
    h('p', { class: 'shrine-event__summary' }, text(li, '.shrine-cal__summary')),
    h(
      'dl',
      { class: 'shrine-place__facts' },
      ...fact(
        'calendar',
        goods ? '授與期間' : '日期',
        text(li, '.shrine-cal__date'),
        announced === undefined ? '依往年慣例推算，出發前請看官網' : '',
      ),
      ...(goods ? fact('yen', '初穗料', price) : []),
    ),
    h(
      'a',
      { class: 'shrine-item shrine-event__place', href: li.querySelector<HTMLAnchorElement>('.shrine-cal__place a')?.href ?? '' },
      h(
        'span',
        { class: 'shrine-thumb', 'aria-hidden': 'true' },
        h('span', { class: `shrine-glyph is-${kind}` }),
        photo !== undefined && h('img', { src: shrineThumb(place), alt: '', width: '64', height: '64' }),
      ),
      h(
        'span',
        { class: 'shrine-item__body' },
        h('span', { class: 'shrine-item__name' }, text(li, '.shrine-cal__place a')),
        h(
          'span',
          { class: 'shrine-item__meta' },
          `${text(li, '.shrine-cal__city')}・${area}・`,
          h('span', { class: 'shrine-walk' }, h('span', { class: 'shrine-sr' }, '步行 '), icon('walk'), `${walk} min`),
        ),
      ),
      icon('next'),
    ),
    h('div', { class: 'shrine-event__actions' }, ...actions),
    note,
    ...(source && google ? [externalLink(source.href, 'shrine-event__source', `資料來源：${sourceName}`)] : []),
  ];
}

/** 分享目前這一項；沒有系統分享時複製網址，按鈕短暫變成勾號。 */
export function bindShare(button: HTMLButtonElement, status: HTMLElement): void {
  let reset = 0;
  button.addEventListener('click', async () => {
    const url = location.href;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: document.getElementById('festival-dialog-title')?.textContent ?? '', url });
        return;
      }
      await navigator.clipboard.writeText(url);
      status.textContent = '已複製連結';
      button.replaceChildren(icon('check'));
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      status.textContent = '無法複製，請用網址列';
    }
    clearTimeout(reset);
    reset = window.setTimeout(() => {
      status.textContent = '';
      button.replaceChildren(icon('share'));
    }, 2000);
  });
}

/** 手機：抓著上緣往下拉就關閉。 */
export function bindPullToClose(dialog: HTMLDialogElement, grip: HTMLElement, close: () => void): void {
  let from: number | null = null;
  const settle = (event: PointerEvent): void => {
    if (from === null) return;
    const moved = event.clientY - from;
    from = null;
    dialog.style.transform = '';
    if (event.type === 'pointerup' && moved > 80) close();
  };
  grip.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' || (event.target as HTMLElement).closest('button')) return;
    from = event.clientY;
    grip.setPointerCapture(event.pointerId);
  });
  grip.addEventListener('pointermove', (event) => {
    if (from !== null) dialog.style.transform = `translateY(${Math.max(0, event.clientY - from)}px)`;
  });
  grip.addEventListener('pointerup', settle);
  grip.addEventListener('pointercancel', settle);
}
