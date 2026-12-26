// 祭典・限定時間表：橫軸是日期、依地區分組的橫幅。內容直接取自頁面上的清單，不另外帶一份資料。
import { addDays, daysBetween, packLanes } from '../lib/festivals';
import { shrineCrest, shrineThumb } from '../lib/shrine-map-state';

const DAY = 18;
/** 多數祭典只有一兩天，橫幅至少這麼寬才放得下名稱；實際天數由底部的亮線表示 */
const BAR_MIN = 236;
/** 「送完為止」的日期文字較長 */
const OPEN_WIDTH = 270;
const LANE = 78;
/** 左側地區欄，與 CSS 的 --label 相同 */
const LABEL = 44;
const GROUPS: { key: string; name: string; cities?: string[] }[] = [
  { key: 'kanto', name: '關東', cities: ['tokyo', 'kamakura', 'nikko'] },
  { key: 'kansai', name: '關西', cities: ['kyoto', 'osaka', 'nara', 'kobe'] },
  { key: 'other', name: '其他地區' },
];

function el(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}
const text = (li: HTMLElement, selector: string): string => li.querySelector(selector)?.textContent?.trim() ?? '';

export interface FestivalChart {
  /** 依清單目前顯示的項目重畫 */
  draw: () => void;
  /** 版面高度改變後重新計算 */
  fit: () => void;
  goTo: (date: string) => void;
  openFromHash: () => void;
}

export function initFestivalChart(items: HTMLLIElement[], today: string): FestivalChart {
  const chart = document.getElementById('festival-chart') as HTMLElement;
  const dialog = document.getElementById('festival-dialog') as HTMLDialogElement;
  const dialogBody = document.getElementById('festival-dialog-body') as HTMLElement;
  const origin = addDays(today, -2);
  const x = (date: string): number => daysBetween(origin, date) * DAY;
  const lastEnd = items.reduce((max, li) => ((li.dataset.end ?? '') > max ? (li.dataset.end ?? '') : max), today);
  const days = Math.max(daysBetween(origin, lastEnd), 30) + Math.ceil(OPEN_WIDTH / DAY) + 1;

  function axis(): HTMLElement {
    const head = el('div', 'shrine-gantt__axis');
    head.setAttribute('aria-hidden', 'true');
    head.append(el('div', 'shrine-gantt__corner'));
    let month: HTMLElement | null = null;
    for (let i = 0; i < days; i += 1) {
      const date = addDays(origin, i);
      const day = Number(date.slice(8));
      if (!month || day === 1) {
        month = el('div', 'shrine-gantt__month');
        month.append(el('strong', '', `${Number(date.slice(5, 7))} 月`));
        month.style.left = `${LABEL + i * DAY}px`;
        head.append(month);
      }
      month.style.width = `${(day - Number(month.dataset.from ?? (month.dataset.from = String(day))) + 1) * DAY}px`;
      if (date === today || (day % 5 === 0 && day < 30 && Math.abs(daysBetween(today, date)) > 2)) {
        const tick = el('span', date === today ? 'is-today' : '', date === today ? '今天' : String(day));
        tick.style.left = `${LABEL + (i + 0.5) * DAY}px`;
        head.append(tick);
      }
    }
    return head;
  }

  function banner(li: HTMLLIElement, left: number, width: number, span: number, lane: number): HTMLElement {
    const { start = '', open, type = '', place = '', announced, photo, crest } = li.dataset;
    // 送完為止的不知道哪天結束，右端淡出，不畫天數線
    const bar = el('button', `shrine-gantt__bar is-${type}${open === undefined ? '' : ' is-open'}`) as HTMLButtonElement;
    bar.type = 'button';
    bar.dataset.id = li.id;
    bar.style.cssText = `left:${left}px;width:${width}px;top:${lane * LANE + 16}px`;
    if (photo !== undefined) {
      const img = document.createElement('img');
      img.src = shrineThumb(place);
      img.alt = '';
      img.loading = 'lazy';
      bar.append(img);
    } else if (crest !== undefined) {
      const mark = el('span', 'shrine-gantt__crest');
      mark.style.setProperty('--crest', `url("${shrineCrest(place)}")`);
      bar.append(mark);
    }
    const body = el('span', 'shrine-gantt__text');
    const where = el('span', 'shrine-gantt__place', `${text(li, '.shrine-cal__place a')}${announced === undefined ? '・往年日期' : ''}`);
    if (type !== 'festival') where.prepend(el('b', '', text(li, '.shrine-cal__type')));
    const title = el('span', 'shrine-gantt__title', text(li, 'h3'));
    const mark = li.querySelector('.shrine-cal__type svg')?.cloneNode(true);
    if (mark) title.prepend(mark);
    body.append(title, where);
    const run = el('span', 'shrine-gantt__run');
    run.style.width = `${span}px`;
    bar.append(
      el('span', 'shrine-gantt__date', `${start < origin ? '◂ ' : ''}${text(li, '.shrine-cal__date')}`),
      body,
      el('span', 'shrine-gantt__city', text(li, '.shrine-cal__city')),
    );
    if (open === undefined) bar.append(run);
    return bar;
  }

  /** 收起來的地區；換篩選條件時保留 */
  const collapsed = new Set<string>();

  function draw(): void {
    const rows = items.filter((li) => !li.hidden).sort((a, b) => (a.dataset.start ?? '').localeCompare(b.dataset.start ?? ''));
    fields.length = 0;
    const canvas = el('div', 'shrine-gantt__canvas');
    canvas.style.width = `${LABEL + days * DAY}px`;
    canvas.append(axis());
    const known = GROUPS.flatMap((g) => g.cities ?? []);
    for (const { key, name, cities } of GROUPS) {
      const own = rows.filter(({ dataset: { city = '' } }) => (cities ? cities.includes(city) : !known.includes(city)));
      if (!own.length) continue;
      const bars = own.map((li) => {
        const left = Math.max(0, x(li.dataset.start ?? ''));
        const span = x(li.dataset.end ?? '') + DAY - left;
        return { left, span, width: Math.max(span, li.dataset.open === undefined ? BAR_MIN : OPEN_WIDTH) };
      });
      const lanes = packLanes(bars.map((b) => ({ left: b.left, width: b.width + 6 })));
      const group = el('section', `shrine-gantt__group is-${key}`);
      const title = el('h2', 'shrine-gantt__label');
      const toggle = el('button', 'shrine-gantt__toggle') as HTMLButtonElement;
      toggle.type = 'button';
      toggle.append(el('span', '', name), el('small', '', `${own.length} 項`));
      title.append(toggle);
      const field = el('div', 'shrine-gantt__lanes');
      field.id = `festival-lanes-${key}`;
      toggle.setAttribute('aria-controls', field.id);
      const mark = (): void => {
        group.classList.toggle('is-collapsed', collapsed.has(key));
        toggle.setAttribute('aria-expanded', String(!collapsed.has(key)));
      };
      mark();
      toggle.addEventListener('click', () => {
        if (!collapsed.delete(key)) collapsed.add(key);
        mark();
        fit();
      });
      fields.push({ field, bars: bars.map((b, i) => ({ ...b, lane: lanes[i] })) });
      field.append(...own.map((li, i) => banner(li, bars[i].left, bars[i].width, bars[i].span, lanes[i])));
      group.append(title, field);
      canvas.append(group);
    }
    const now = el('div', 'shrine-gantt__today');
    now.style.left = `${LABEL + x(today) + DAY / 2}px`;
    canvas.append(now);
    chart.replaceChildren(canvas);
    fit();
    markMonth();
  }

  // 每組的高度只留目前看得到的列數，淡季才不會整片空白。
  // 捲動中只加高（免得蓋到下一組），停下來才縮回去。
  const fields: { field: HTMLElement; bars: { left: number; width: number; lane: number }[] }[] = [];
  function fit(growOnly = false): void {
    const from = chart.scrollLeft;
    const to = from + chart.clientWidth;
    for (const { field, bars } of fields) {
      const seen = bars.filter((b) => b.left < to && b.left + b.width > from).map((b) => b.lane);
      const height = (Math.max(0, ...seen) + 1) * LANE;
      if (!growOnly || height > field.offsetHeight) field.style.height = `${height}px`;
    }
  }
  let settle = 0;

  const monthLinks = [...document.querySelectorAll<HTMLAnchorElement>('#festival-months a')];
  function markMonth(): void {
    const month = addDays(origin, Math.ceil(chart.scrollLeft / DAY)).slice(0, 7);
    for (const link of monthLinks) {
      if (link.dataset.month === month) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }
  chart.addEventListener(
    'scroll',
    () => {
      markMonth();
      fit(true);
      clearTimeout(settle);
      settle = window.setTimeout(fit, 180);
    },
    { passive: true },
  );
  addEventListener('resize', () => fit());

  function goTo(date: string): void {
    chart.scrollTo({ left: Math.max(0, x(date)) });
  }

  // ── 介紹視窗。網址帶 #id，手機按返回會先關視窗
  const idFromHash = (): string => decodeURIComponent(location.hash.slice(1));
  function sync(): void {
    const li = items.find((item) => item.id === idFromHash());
    if (!li || !document.documentElement.classList.contains('cal-chart')) {
      if (dialog.open) dialog.close();
      return;
    }
    const body = li.querySelector('.shrine-cal__body')?.cloneNode(true) as HTMLElement;
    const heading = body.querySelector('h3');
    if (heading) heading.id = 'festival-dialog-title';
    body.querySelector<HTMLDetailsElement>('.shrine-cal__add')?.setAttribute('open', '');
    if (li.dataset.announced === undefined)
      body.querySelector('.shrine-cal__foot')?.before(el('p', 'shrine-cal__hint', '日期依往年慣例推算，出發前請看官網。'));
    dialogBody.replaceChildren(body);
    if (!dialog.open) dialog.showModal();
  }
  function close(): void {
    if (history.state?.festival) history.back();
    else {
      history.replaceState(null, '', location.pathname + location.search);
      sync();
    }
  }
  let dragged = false;
  chart.addEventListener('click', (event) => {
    const bar = (event.target as HTMLElement).closest<HTMLElement>('.shrine-gantt__bar');
    if (!bar || dragged) return;
    history.pushState({ festival: true }, '', `#${bar.dataset.id}`);
    sync();
  });
  addEventListener('popstate', sync);
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });
  document.getElementById('festival-dialog-close')?.addEventListener('click', close);

  // 滑鼠可以直接拖著時間表走；觸控用瀏覽器原生捲動
  chart.addEventListener('pointerdown', (event) => {
    dragged = false;
    if (event.pointerType !== 'mouse' || event.button) return;
    const from = { x: event.clientX, y: event.clientY, left: chart.scrollLeft, top: chart.scrollTop };
    const move = (e: PointerEvent): void => {
      if (!dragged && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 5) return;
      dragged = true;
      chart.classList.add('is-dragging');
      chart.scrollTo({ left: from.left + from.x - e.clientX, top: from.top + from.y - e.clientY, behavior: 'instant' });
    };
    const stop = (): void => {
      removeEventListener('pointermove', move);
      chart.classList.remove('is-dragging');
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', stop, { once: true });
    addEventListener('pointercancel', stop, { once: true });
  });

  function openFromHash(): void {
    const li = items.find((item) => item.id === idFromHash());
    if (!li) return;
    chart.scrollTo({ left: Math.max(0, x(li.dataset.start ?? today)), behavior: 'instant' });
    // 各組高度要立刻到位；還在動畫中就對準，縮完後目標會跑掉
    chart.classList.add('is-jumping');
    fit();
    chart.querySelector(`[data-id="${CSS.escape(li.id)}"]`)?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    chart.classList.remove('is-jumping');
    sync();
  }

  return { draw, fit: () => fit(), goTo, openFromHash };
}
