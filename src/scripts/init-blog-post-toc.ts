/** Native fragment links work before hydration and without JavaScript. */
export function initBlogPostToc() {
  const toc = document.querySelector<HTMLDetailsElement>('#blog-post-toc');
  if (!toc) return;

  const nav = toc.querySelector('nav')!;
  const links = [...nav.querySelectorAll('a')];
  const headings = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1)))!);
  const wide = matchMedia('(min-width: 64rem)');
  const setLayout = () => { toc.open = wide.matches; };
  setLayout();
  wide.addEventListener('change', setLayout);

  let current = -1;
  function revealCurrent() {
    if (current < 0 || !toc?.open || nav.matches(':focus-within, :hover')) return;
    const link = links[current].getBoundingClientRect();
    const box = nav.getBoundingClientRect();
    if (link.top < box.top) nav.scrollTop += link.top - box.top;
    else if (link.bottom > box.bottom) nav.scrollTop += link.bottom - box.bottom;
  }
  function update() {
    const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const marker = wide.matches ? 112 : 134;
    const next = end ? headings.length - 1 : headings.findLastIndex(h => h.getBoundingClientRect().top <= marker);
    if (current === next) return;
    links[current]?.removeAttribute('aria-current');
    current = next;
    links[current]?.setAttribute('aria-current', 'location');
    revealCurrent();
  }
  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      update();
    });
  }
  toc.addEventListener('toggle', revealCurrent);
  nav.addEventListener('click', e => {
    if (!wide.matches && e.target instanceof Element && e.target.closest('a')) toc.open = false;
  });
  toc.addEventListener('keydown', e => {
    if (e.key === 'Escape' && toc.open) {
      toc.open = false;
      toc.querySelector('summary')?.focus();
    }
  });
  document.addEventListener('click', e => {
    if (!wide.matches && e.target instanceof Node && !toc.contains(e.target)) toc.open = false;
  });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  schedule();
}
