/** 元素在畫面裡捲過了多少（0 到 1）。高於畫面的區塊從貼齊頂端算起，到底部露出為止。 */
export function pinnedProgress(top: number, height: number, viewport: number): number {
  const distance = height - viewport;
  return distance <= 0 ? (top <= 0 ? 1 : 0) : Math.min(1, Math.max(0, -top / distance));
}

/** 進度落在第幾步。 */
export const stepAt = (progress: number, steps: number): number => Math.min(steps - 1, Math.floor(progress * steps));

/** 章節讀了多少：底部進到畫面裡就算讀完。 */
export function readProgress(top: number, height: number, viewport: number): number {
  if (height <= 0) return 0;
  return Math.min(1, Math.max(0, (viewport - top) / height));
}

function setStep(section: HTMLElement, step: number): void {
  if (section.dataset.step === String(step)) return;
  section.dataset.step = String(step);
  section.querySelectorAll<HTMLButtonElement>('[data-go]').forEach((button) => {
    if (Number(button.dataset.go) === step) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
}

export function initScroll(calm: boolean): void {
  const pinned = [...document.querySelectorAll<HTMLElement>('[data-lv-scroll]')];
  const chapters = [...document.querySelectorAll<HTMLElement>('[data-chapter]')].map((el) => ({ el, read: 0 }));
  const progress = document.querySelector<HTMLElement>('[data-progress]');
  const pill = progress?.querySelector<HTMLElement>('[role="progressbar"]');
  const percent = progress?.querySelector<HTMLElement>('[data-percent]');
  let shown = -1;
  let frame = 0;

  // 減少動態效果，或畫面太矮沒有固定捲動時，步驟只由按鈕切換
  const isStatic = (section: HTMLElement) => calm || getComputedStyle(section.firstElementChild ?? section).position !== 'sticky';

  const update = () => {
    frame = 0;
    const viewport = window.innerHeight;
    for (const section of pinned) {
      const { top, height } = section.getBoundingClientRect();
      if (top > viewport || top + height < 0 || isStatic(section)) continue;
      const p = pinnedProgress(top, height, viewport);
      section.style.setProperty('--p', p.toFixed(4));
      if (section.dataset.steps) setStep(section, stepAt(p, Number(section.dataset.steps)));
    }
    for (const chapter of chapters) {
      if (chapter.read === 1) continue;
      const { top, height } = chapter.el.getBoundingClientRect();
      // 只有真的看到的章節才算，用選單跳過去的不算；快速捲過結尾的補滿
      if (top + height <= 0 && chapter.read > 0.5) chapter.read = 1;
      if (top < viewport && top + height > 0) chapter.read = Math.max(chapter.read, readProgress(top, height, viewport) > 0.96 ? 1 : readProgress(top, height, viewport));
    }
    progress?.classList.toggle('is-on', window.scrollY > viewport * 0.3);
    const value = Math.floor((chapters.reduce((sum, c) => sum + c.read, 0) / chapters.length) * 100);
    if (value === shown) return;
    shown = value;
    progress?.style.setProperty('--v', String(value));
    pill?.setAttribute('aria-valuenow', String(value));
    if (percent) percent.textContent = `${value}%`;
    if (value === 100) award(progress);
  };
  const queue = () => { frame ||= requestAnimationFrame(update); };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
  update();

  for (const section of pinned)
    section.querySelectorAll<HTMLButtonElement>('[data-go]').forEach((button) =>
      button.addEventListener('click', () => {
        const step = Number(button.dataset.go);
        if (isStatic(section)) return setStep(section, step);
        const { top, height } = section.getBoundingClientRect();
        const y = window.scrollY + top + (height - window.innerHeight) * ((step + 0.5) / Number(section.dataset.steps));
        window.scrollTo({ top: y, behavior: 'smooth' });
      }),
    );
}

function award(progress: HTMLElement | null): void {
  const badge = progress?.querySelector<HTMLElement>('[data-badge]');
  const template = badge?.querySelector('template');
  if (!progress || !badge || !template) return;
  progress.classList.add('is-complete');
  badge.append(template.content.cloneNode(true));
  template.remove();
  badge.querySelector('[data-badge-close]')?.addEventListener('click', () => badge.replaceChildren());
}
