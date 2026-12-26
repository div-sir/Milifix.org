// 祭典・限定日曆：依日本當天日期隱藏已結束的、標示倒數，並依種類與地區篩選。沒有 JS 時整份清單都看得到。
import { initFestivalChart } from './shrine-festivals-chart';
import { occurrenceStatus } from '../lib/festivals';
import { japanToday, limitedStatus } from '../lib/limited-items';

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const today = japanToday();
const nowEl = byId('festival-now');
const nowList = nowEl.querySelector('ol') as HTMLOListElement;

for (const li of document.querySelectorAll<HTMLLIElement>('.shrine-cal__month li')) {
  const { start = '', end = '', open, type } = li.dataset;
  const goods = type === 'festival' ? null : limitedStatus({ start, end: open === undefined ? end : undefined }, today);
  const status = goods ? goods.state !== 'ended' && goods.label : occurrenceStatus({ start, end }, today);
  if (!status) {
    li.remove();
    continue;
  }
  const badge = li.querySelector<HTMLElement>('.shrine-cal__status');
  if (badge) {
    badge.textContent = status;
    badge.hidden = false;
  }
  if (start <= today) {
    li.classList.add('is-now');
    nowList.append(li);
  }
}
const items = [...document.querySelectorAll<HTMLLIElement>('.shrine-cal__month li')];
const chart = initFestivalChart(items, today);
const sections = [...document.querySelectorAll<HTMLElement>('.shrine-cal__month')];

const filters = { type: 'all', city: 'all' };
const chips = [...document.querySelectorAll<HTMLButtonElement>('#festival-types [data-type], #festival-cities [data-city]')];
const chipOf = (btn: HTMLButtonElement): ['type' | 'city', string] =>
  btn.dataset.type ? ['type', btn.dataset.type] : ['city', btn.dataset.city ?? 'all'];

function show(): void {
  const fits = (key: 'type' | 'city', value?: string): boolean => filters[key] === 'all' || filters[key] === value;
  for (const li of items) li.hidden = !fits('type', li.dataset.type) || !fits('city', li.dataset.city);
  let any = false;
  for (const section of sections) {
    const filled = [...section.querySelectorAll('li')].some((li) => !li.hidden);
    section.hidden = !filled;
    any ||= filled;
    const link = document.querySelector<HTMLElement>(`#festival-months [data-month="${section.dataset.month}"]`);
    if (link) link.hidden = !filled;
  }
  byId('festival-empty').hidden = any;
  document.documentElement.classList.toggle('cal-empty', !any);
  chart.draw();
  for (const btn of chips) {
    const [key, value] = chipOf(btn);
    btn.setAttribute('aria-pressed', String(filters[key] === value));
  }
}

for (const btn of chips) {
  const [key, value] = chipOf(btn);
  if (new URLSearchParams(location.search).get(key) === value) filters[key] = value;
  btn.addEventListener('click', () => {
    filters[key] = value;
    show();
    const url = new URL(location.href);
    if (value === 'all') url.searchParams.delete(key);
    else url.searchParams.set(key, value);
    url.hash = '';
    history.replaceState(null, '', url);
  });
}
show();

// 「加到日曆」一次只開一個，點旁邊或按 Esc 就收起來
const menus = [...document.querySelectorAll<HTMLDetailsElement>('.shrine-cal__add')];
document.addEventListener('click', (event) => {
  for (const menu of menus) {
    if (menu.open && (!menu.contains(event.target as Node) || (event.target as HTMLElement).closest('a'))) menu.open = false;
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const open = menus.find((m) => m.open);
  if (!open) return;
  open.open = false;
  open.querySelector('summary')?.focus();
});

// 時間表／清單
const root = document.documentElement;
const viewButtons = [...document.querySelectorAll<HTMLButtonElement>('#festival-view [data-view]')];
const markView = (): void => {
  for (const btn of viewButtons)
    btn.setAttribute('aria-pressed', String((btn.dataset.view === 'chart') === root.classList.contains('cal-chart')));
};
markView();
for (const btn of viewButtons) {
  btn.addEventListener('click', () => {
    const list = btn.dataset.view === 'list';
    root.classList.toggle('cal-chart', !list);
    markView();
    scrollTo(0, 0);
    const url = new URL(location.href);
    if (list) url.searchParams.set('view', 'list');
    else url.searchParams.delete('view');
    url.hash = '';
    history.replaceState(null, '', url);
  });
}
for (const link of document.querySelectorAll<HTMLAnchorElement>('#festival-months a')) {
  link.addEventListener('click', (event) => {
    if (!root.classList.contains('cal-chart')) return;
    event.preventDefault();
    chart.goTo(`${link.dataset.month}-01`);
  });
}

// 從地圖點進某一場：時間表會捲到那裡並打開介紹；清單則重新對準（項目可能已移到「現在進行中」）
if (root.classList.contains('cal-chart')) chart.openFromHash();
else if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
