import { createSphere } from './travel-sphere';

const normalize = (text: string) => text.normalize('NFKC').toLowerCase()
  .replaceAll('臺', '台').replace(/[-\s.]/g, '');

export function initGuide() {
  const root = document.querySelector<HTMLElement>('[data-directory]')!;
  const search = root.querySelector<HTMLInputElement>('#guide-search')!;
  const results = root.querySelector<HTMLElement>('#guide-results')!;
  const rows = [...root.querySelectorAll<HTMLElement>('[data-result]')];
  const groups = root.querySelectorAll<HTMLElement>('[data-group]');
  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-key]');
  const switches = root.querySelectorAll<HTMLButtonElement>('[data-view]');
  const selects = root.querySelectorAll<HTMLSelectElement>('select');
  const resets = root.querySelectorAll<HTMLButtonElement>('[data-reset]');
  const stage = root.querySelector<HTMLElement>('#air-sphere');
  const sphere = stage && createSphere(stage);
  const filters = new Map<string, string>();
  const url = new URL(location.href);
  search.value = url.searchParams.get('q') || '';
  let globe = !!stage && url.searchParams.get('view') === 'globe';

  function render() {
    const terms = search.value.trim().split(/\s+/).map(normalize);
    const airport = filters.get('airport');
    for (const select of selects) {
      if (select.name === 'terminal') {
        for (const option of select.options) {
          option.disabled = !!airport && !!option.value && !option.dataset.airports?.split(' ').includes(airport);
          if (option.disabled && filters.get('terminal') === option.value) filters.set('terminal', '');
        }
      }
      select.value = filters.get(select.name) || '';
    }
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(filters.get(button.dataset.key!) === button.dataset.value));
    }
    const code = search.value.trim().toUpperCase();
    const exact = code && rows.some(row => row.dataset.code === code);
    const visible = rows.filter(row => {
      const name = normalize(row.dataset.search ?? '');
      row.hidden = (exact ? row.dataset.code !== code : !terms.every(term => name.includes(term))) ||
        [...filters].some(([key, value]) => value && !row.dataset[key]?.split(' ').includes(value));
      return !row.hidden;
    });
    for (const group of groups) {
      const n = group.querySelectorAll('[data-result]:not([hidden])').length;
      group.hidden = !n;
      group.querySelector('[data-total]')!.textContent = String(n);
    }
    root.querySelector('#guide-count')!.textContent = String(visible.length);
    root.querySelector<HTMLElement>('#guide-empty')!.hidden = visible.length > 0;
    for (const reset of resets) reset.hidden = !search.value && ![...filters.values()].some(Boolean);
    for (const button of switches) button.setAttribute('aria-pressed', String(globe === (button.dataset.view === 'globe')));
    results.hidden = globe;
    if (stage && sphere) {
      stage.hidden = !globe || !visible.length;
      sphere.show(stage.hidden ? [] : visible);
    }
    for (const [key, value] of [...filters, ['q', search.value], ['view', globe ? 'globe' : '']]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }
  for (const select of selects) {
    select.value = url.searchParams.get(select.name) || '';
    filters.set(select.name, select.value);
    select.onchange = () => {
      filters.set(select.name, select.value);
      render();
    };
  }
  for (const button of buttons) {
    const key = button.dataset.key!;
    const value = button.dataset.value!;
    if (!filters.has(key)) filters.set(key, '');
    if (url.searchParams.get(key) === value) filters.set(key, value);
    button.onclick = () => {
      filters.set(key, filters.get(key) === value ? '' : value);
      render();
    };
  }
  for (const button of switches) button.onclick = () => {
    globe = button.dataset.view === 'globe';
    render();
  };
  for (const button of resets) button.onclick = () => {
    for (const key of filters.keys()) filters.set(key, '');
    search.value = '';
    render();
    search.focus();
  };
  search.oninput = render;
  render();
}
