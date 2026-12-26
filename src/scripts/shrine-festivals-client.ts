// 祭典・限定日曆：依日本當天日期隱藏已結束的、標示倒數，並依種類與地區篩選。沒有 JS 時整份清單都看得到。
import { initFestivalChart } from './shrine-festivals-chart';
import { occurrenceStatus } from '../lib/festivals';
import { japanToday, limitedStatus } from '../lib/limited-items';

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const today = japanToday();
const nowEl = byId('festival-now');
const nowList = nowEl.querySelector('ol') as HTMLOListElement;
const cityButtons = [...document.querySelectorAll<HTMLButtonElement>('#festival-cities [data-city]')];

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
  // 開始日已過又沒寫結束日：加到日曆只會落在過去
  if (open !== undefined && start < today) li.querySelector('.shrine-cal__add')?.remove();
  if (start <= today) {
    li.classList.add('is-now');
    nowList.append(li);
  }
}
const items = [...document.querySelectorAll<HTMLLIElement>('.shrine-cal__month li')];
const chart = initFestivalChart(items, today);
const sections = [...document.querySelectorAll<HTMLElement>('.shrine-cal__month')];

// 種類可以複選，空的代表全部；地區單選
const typeButtons = [...document.querySelectorAll<HTMLButtonElement>('#festival-types [data-type]')];
const allTypes = typeButtons.map((b) => b.dataset.type ?? '').filter((t) => t !== 'all');
const params = new URLSearchParams(location.search);
let types = allTypes.filter((t) => params.get('type')?.split(',').includes(t));
let city = cityButtons.find((b) => b.dataset.city === params.get('city'))?.dataset.city ?? 'all';

const foldButton = byId<HTMLButtonElement>('festival-fold');
function show(): void {
  for (const li of items)
    li.hidden =
      (types.length > 0 && !types.includes(li.dataset.type ?? '')) || (city !== 'all' && li.dataset.city !== city);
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
  for (const btn of typeButtons) {
    const { type = 'all' } = btn.dataset;
    btn.setAttribute('aria-pressed', String(type === 'all' ? !types.length : types.includes(type)));
  }
  for (const btn of cityButtons) btn.setAttribute('aria-pressed', String(btn.dataset.city === city));
  // 篩選列收起來時，仍看得出有幾個條件在作用
  const active = types.length + (city === 'all' ? 0 : 1);
  byId('festival-fold-count').textContent = active ? `（${active}）` : '';
}
function apply(): void {
  show();
  const url = new URL(location.href);
  if (types.length) url.searchParams.set('type', types.join(','));
  else url.searchParams.delete('type');
  if (city === 'all') url.searchParams.delete('city');
  else url.searchParams.set('city', city);
  url.hash = '';
  // 逗號不必編碼，網址才好讀
  history.replaceState(null, '', url.href.replaceAll('%2C', ','));
}
for (const btn of typeButtons) {
  btn.addEventListener('click', () => {
    const { type = 'all' } = btn.dataset;
    const next = allTypes.filter((t) => (t === type) !== types.includes(t));
    // 全部選起來就等於不篩選
    types = type === 'all' || next.length === allTypes.length ? [] : next;
    apply();
  });
}
for (const btn of cityButtons) {
  btn.addEventListener('click', () => {
    city = btn.dataset.city ?? 'all';
    apply();
  });
}
show();

const FOLD_KEY = 'shrine-cal-filters';
const fold = (open: boolean): void => {
  byId('festival-filters').hidden = !open;
  foldButton.setAttribute('aria-expanded', String(open));
  chart.fit();
};
try {
  if (localStorage.getItem(FOLD_KEY) === 'off') fold(false);
} catch {
  // 讀不到偏好就維持展開
}
foldButton.addEventListener('click', () => {
  const open = foldButton.getAttribute('aria-expanded') !== 'true';
  fold(open);
  try {
    localStorage.setItem(FOLD_KEY, open ? 'on' : 'off');
  } catch {
    // 存不了只在這次有效
  }
});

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
