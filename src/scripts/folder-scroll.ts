/** 畫面中線（從視窗頂端算起的比例）落在整疊資料夾的哪一格，就開哪一個。 */
export function folderAt(top: number, height: number, viewport: number, count: number): number {
  if (count < 1 || height <= 0) return 0;
  const progress = (viewport * 0.5 - top) / height;
  return Math.min(count - 1, Math.max(0, Math.floor(progress * count)));
}

/** 觸控裝置沒有滑鼠可移上去，改用捲動位置決定展開哪個資料夾。 */
export function initFolderScroll(): void {
  const stack = document.querySelector<HTMLElement>('[data-folders]');
  if (!stack || window.matchMedia('(hover: hover)').matches) return;
  const folders = [...stack.querySelectorAll<HTMLElement>('.folder')];
  let open = 0;
  let frame = 0;

  const update = () => {
    frame = 0;
    const { top, height } = stack.getBoundingClientRect();
    const next = folderAt(top, height, window.innerHeight, folders.length);
    if (next === open) return;
    folders[open]?.classList.remove('is-open');
    folders[next]?.classList.add('is-open');
    open = next;
  };
  const queue = () => {
    frame ||= requestAnimationFrame(update);
  };

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
  document.addEventListener('astro:before-swap', () => {
    window.removeEventListener('scroll', queue);
    window.removeEventListener('resize', queue);
    cancelAnimationFrame(frame);
  }, { once: true });
  update();
}
