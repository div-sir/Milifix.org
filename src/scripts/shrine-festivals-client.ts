// 祭典日曆：依日本當天日期隱藏已結束的、標示倒數，並依地區篩選。沒有 JS 時整份清單都看得到。
import { initFestivalChart } from './shrine-festivals-chart';
import { occurrenceStatus } from '../lib/festivals';
import { japanToday } from '../lib/limited-items';

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const today = japanToday();
const nowEl = byId('festival-now');
const nowList = nowEl.querySelector('ol') as HTMLOListElement;
const cityButtons = [...document.querySelectorAll<HTMLButtonElement>('#festival-cities [data-city]')];

for (const li of document.querySelectorAll<HTMLLIElement>('.shrine-cal__month li')) {
  const { start = '', end = '' } = li.dataset;
  const status = occurrenceStatus({ start, end }, today);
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

function show(city: string): void {
  for (const li of items) li.hidden = city !== 'all' && li.dataset.city !== city;
  let any = false;
  for (const section of sections) {
    const filled = [...section.querySelectorAll('li')].some((li) => !li.hidden);
    section.hidden = !filled;
    any ||= filled;
    const link = document.querySelector<HTMLElement>(`#festival-months [data-month="${section.dataset.month}"]`);
    if (link) link.hidden = !filled;
  }
  byId('festival-empty').hidden = any;
  chart.draw();
  let label = '全部';
  for (const btn of cityButtons) {
    const active = btn.dataset.city === city;
    btn.setAttribute('aria-pressed', String(active));
    if (active) label = btn.dataset.label ?? label;
  }
  // 訂閱的內容跟著目前選的地區
  byId('festival-feed-name').textContent = city === 'all' ? '全部祭典' : `${label}的祭典`;
  const feed = `webcal://milifix.com/shrine-map/calendar/festivals${city === 'all' ? '' : `-${city}`}.ics`;
  byId<HTMLAnchorElement>('festival-feed-apple').href = feed;
  byId<HTMLAnchorElement>('festival-feed-google').href =
    `https://calendar.google.com/calendar/render?${new URLSearchParams({ cid: feed })}`;
}

for (const btn of cityButtons) {
  btn.addEventListener('click', () => {
    const city = btn.dataset.city ?? 'all';
    show(city);
    const url = new URL(location.href);
    if (city === 'all') url.searchParams.delete('city');
    else url.searchParams.set('city', city);
    url.hash = '';
    history.replaceState(null, '', url);
  });
}
const wanted = new URLSearchParams(location.search).get('city');
show(cityButtons.some((b) => b.dataset.city === wanted) ? (wanted as string) : 'all');

// 「加到日曆」與「訂閱」一次只開一個，點旁邊或按 Esc 就收起來
const menus = [...document.querySelectorAll<HTMLDetailsElement>('.shrine-cal__add, .shrine-cal__subscribe')];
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
