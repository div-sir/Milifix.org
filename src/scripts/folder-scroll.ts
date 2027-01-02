/** 畫面中線（從視窗頂端算起的比例）落在整疊資料夾的哪一格，就開哪一個。 */
export function folderAt(top: number, height: number, viewport: number, count: number, remaining = Infinity): number {
  if (count < 1 || height <= 0) return 0;
  // 高螢幕捲到底時，最後幾個資料夾可能仍在中線下方。用實際能捲到的距離分配展開區間。
  const passed = viewport * 0.5 - top;
  if (passed <= 0) return 0;
  const progress = passed / Math.min(height, passed + Math.max(0, remaining));
  return Math.min(count - 1, Math.max(0, Math.floor(progress * count)));
}

/** 觸控裝置沒有滑鼠可移上去，改用捲動位置決定展開哪個資料夾。 */
export function initFolderScroll(): void {
  const stack = document.querySelector<HTMLElement>('[data-folders]');
  if (!stack || window.matchMedia('(hover: hover)').matches) return;
  const folders = [...stack.querySelectorAll<HTMLElement>('.folder')];
  const nav = document.querySelector<HTMLElement>('.site-nav');
  let open = 0;
  let frame = 0;

  const update = () => {
    frame = 0;
    const { top, height } = stack.getBoundingClientRect();
    const remaining = document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
    // 手機橫放時，以導覽列下方的可見範圍對準每個展開的資料夾。
    // 直接按整疊高度平分會累積偏差，讓最後幾個標題跑到導覽列後方。
    const compact = window.innerHeight <= 480 && folders.length > 1;
    const rows = compact ? folders[1].offsetTop * folders.length : height;
    const offset = compact ? (height - rows - (nav?.offsetHeight ?? 0)) / 2 : 0;
    const next = folderAt(top + offset, rows, window.innerHeight, folders.length, remaining);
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
