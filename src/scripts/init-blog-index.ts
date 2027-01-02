/** Keep the filtered archive available on reload and browser Back. */
export function initBlogIndex() {
  const archive = document.querySelector<HTMLElement>('.blog-archive');
  if (!archive) return;
  const input = archive.querySelector('input')!;
  const clear = archive.querySelector('button')!;
  const status = archive.querySelector<HTMLElement>('.blog-results')!;
  const links = [...archive.querySelectorAll<HTMLAnchorElement>('[data-filter]')];
  const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  const total = archive.querySelector('[data-filter=""] .filter-count')!;
  const groups = [...archive.querySelectorAll<HTMLElement>('.blog-group')].map(group => ({
    group,
    counter: links.find(link => link.dataset.filter === group.id)!.querySelector('.filter-count')!,
    rows: [...group.querySelectorAll<HTMLElement>('.post-item')].map(row => ({
      row,
      text: normalize([row.dataset.original, ...Array.from(
        row.querySelectorAll('.post-topic, h2, p'), el => el.textContent,
      )].join(' ')),
    })),
  }));

  let category = '';
  const update = () => {
    const words = input.value.trim().split(/\s+/).map(normalize);
    let count = 0;
    let allMatches = 0;
    for (const { group, rows, counter } of groups) {
      let matches = 0;
      for (const { row, text } of rows) {
        row.hidden = !words.every(word => text.includes(word));
        if (!row.hidden) matches++;
      }
      group.hidden = matches === 0 || (category !== '' && group.id !== category);
      if (!group.hidden) count += matches;
      allMatches += matches;
      counter.textContent = String(matches);
    }
    total.textContent = String(allMatches);
    for (const link of links) {
      if (link.dataset.filter === category) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    clear.hidden = !input.value;
    status.classList.toggle('sr-only', count > 0);
    status.textContent = count === 0 ? status.dataset.empty! : count === 1
      ? status.dataset.single! : status.dataset.count!.replace('{count}', String(count));
  };

  const restore = () => {
    const url = new URL(location.href);
    const selected = url.searchParams.get('category') ?? url.hash.slice(1);
    category = groups.some(({ group }) => group.id === selected) ? selected : '';
    input.value = url.searchParams.get('q') ?? '';
    update();
  };
  const apply = () => {
    update();
    const url = new URL(location.href);
    if (input.value.trim()) url.searchParams.set('q', input.value.trim());
    else url.searchParams.delete('q');
    if (category) url.searchParams.set('category', category);
    else url.searchParams.delete('category');
    url.hash = '';
    history.replaceState(history.state, '', url);
  };

  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      category = link.dataset.filter ?? '';
      apply();
    });
  }
  input.addEventListener('input', apply);
  clear.addEventListener('click', () => {
    input.value = '';
    apply();
    input.focus();
  });
  window.addEventListener('pageshow', restore);
  window.addEventListener('hashchange', restore);
  restore();
}
