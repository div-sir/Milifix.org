import { initGame } from './game';
import { initHero } from './hero';
import { initScroll } from './scroll';

/** 一組互斥按鈕（aria-pressed）。 */
function initChoice(selector: string, onPick: (value: string) => void): void {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>(`${selector} button`)];
  buttons.forEach((button) =>
    button.addEventListener('click', () => {
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      onPick(button.dataset.value ?? '');
    }),
  );
}

function initCompare(): void {
  const compare = document.querySelector<HTMLElement>('.lv-compare');
  const range = compare?.querySelector<HTMLInputElement>('.lv-compare__range');
  range?.addEventListener('input', () => compare?.style.setProperty('--cut', `${range.value}%`));
  initChoice('[data-stage-buttons]', (value) => { if (compare) compare.dataset.stage = value; });
}

function initStamps(): void {
  const note = document.querySelector<HTMLElement>('.lv-book__note');
  const stamps = [...document.querySelectorAll<HTMLButtonElement>('.lv-stamp')];
  stamps.forEach((stamp) =>
    stamp.addEventListener('click', () => {
      stamps.forEach((s) => s.setAttribute('aria-pressed', String(s === stamp)));
      if (!note) return;
      const title = document.createElement('b');
      title.textContent = `${stamp.dataset.title}・${stamp.dataset.date}`;
      note.replaceChildren(title, stamp.dataset.note ?? '');
    }),
  );
}

function initBadges(calm: boolean): void {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('.lv-badge > button')];
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      const more = document.getElementById(button.getAttribute('aria-controls') ?? '');
      if (more) more.hidden = !open;
    });
    const card = button.parentElement;
    if (calm || !card || !matchMedia('(hover: hover)').matches) return;
    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect();
      card.style.setProperty('--rx', `${((event.clientY - box.top) / box.height - 0.5) * -10}deg`);
      card.style.setProperty('--ry', `${((event.clientX - box.left) / box.width - 0.5) * 14}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('--rx');
      card.style.removeProperty('--ry');
    });
  });
}

function countUp(root: HTMLElement): void {
  const targets = [...root.querySelectorAll<HTMLElement>('[data-number]')];
  const began = performance.now();
  const step = (now: number) => {
    const f = Math.min(1, (now - began) / 1800);
    for (const el of targets) el.textContent = Math.round(Number(el.dataset.number) * (1 - (1 - f) ** 3)).toLocaleString('en-US');
    if (f < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function initReveal(calm: boolean): void {
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      target.classList.add('is-in');
      if (!calm && (target as HTMLElement).dataset.count !== undefined) countUp(target as HTMLElement);
    }
  }, { rootMargin: '0px 0px -28% 0px' });
  document.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el));
}

export function initLumiveil(): void {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('lv-js');
  document.documentElement.classList.toggle('lv-calm', calm);
  initHero(calm);
  initScroll(calm);
  initCompare();
  initGame(calm);
  initStamps();
  initBadges(calm);
  initReveal(calm);
  initChoice('[data-unit-buttons]', (value) =>
    document.querySelectorAll<HTMLElement>('[data-unit]').forEach((line) => { line.hidden = line.dataset.unit !== value; }),
  );
}
