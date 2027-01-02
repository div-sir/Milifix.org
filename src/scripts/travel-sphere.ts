// Project evenly spaced points on a sphere, using the filtered list as the link source.
export function createSphere(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('.sphere-stage')!;
  const nodes = root.querySelector<HTMLElement>('.sphere-nodes')!;
  const motion = root.querySelector<HTMLButtonElement>('#sphere-motion')!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const selection = root.querySelector<HTMLAnchorElement>('#sphere-selection')!;
  type Point = { link: HTMLAnchorElement; angle: number; latitude: number; name: string; code: string; alliance: string };
  let points: Point[] = [];
  let selected: Point | undefined;
  function select(point?: Point) {
    if (!point || selected === point || selection.matches(':focus')) return;
    selected = point;
    selection.href = point.link.href;
    selection.dataset.alliance = point.link.dataset.alliance;
    selection.querySelector('.air-code')!.textContent = point.code;
    selection.querySelector('strong')!.textContent = point.name;
    selection.querySelector('.sphere-alliance')!.textContent = point.alliance;
  }
  let angle = 0, tilt = 0, frame = 0, previous = 0;
  let paused = reduce.matches, hovering = false, inView = false;
  let start: { x: number; y: number; angle: number; tilt: number; id: number } | undefined;
  let dragged = false;

  function paint() {
    const radius = nodes.clientWidth / 2;
    const sin = Math.sin(tilt), cos = Math.cos(tilt);
    let nearest: Point | undefined, best = -2;
    for (const p of points) {
      const a = angle + p.angle;
      const r = Math.cos(p.latitude);
      const x = r * Math.sin(a), y = Math.sin(p.latitude), z = r * Math.cos(a);
      const depth = z * cos + y * sin;
      if (depth > best) { best = depth; nearest = p; }
      const style = p.link.style;
      style.transform = 'translate(-50%,-50%) translate(' + (radius * x) + 'px,' +
        (radius * (y * cos - z * sin)) + 'px) scale(' + (0.64 + depth * 0.46) + ')';
      style.opacity = String(Math.min(1, Math.max(.09, depth * 1.8 + .22)));
      style.zIndex = String(Math.round(100 * (1 + depth)));
      style.pointerEvents = depth < -.04 ? 'none' : 'auto';
    }
    if (!hovering || start || !nodes.querySelector('a:hover')) select(nearest);
  }
  function tick(now: number) {
    angle += Math.min(48, now - previous) * .00016;
    previous = now;
    paint();
    frame = requestAnimationFrame(tick);
  }
  function animate() {
    cancelAnimationFrame(frame);
    motion.textContent = paused ? '開始旋轉' : '暫停旋轉';
    motion.disabled = points.length < 2;
    if (!paused && !hovering && inView && !start && !document.hidden && points.length > 1) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  new ResizeObserver(paint).observe(nodes);
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; animate(); }).observe(stage);
  document.addEventListener('visibilitychange', animate);
  reduce.onchange = () => { paused = reduce.matches; animate(); };
  stage.onmouseenter = () => { hovering = true; animate(); };
  stage.onmouseleave = () => { hovering = false; animate(); };
  motion.onclick = () => { paused = !paused; animate(); };
  root.querySelectorAll<HTMLButtonElement>('[data-turn]').forEach(button => {
    button.onclick = () => { angle += Number(button.dataset.turn) * .55; paint(); };
  });
  stage.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    dragged = false;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId, angle, tilt };
    animate();
  };
  stage.onpointermove = e => {
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!dragged && Math.hypot(dx,dy) < 5) return;
    stage.setPointerCapture(e.pointerId);
    dragged = true;
    angle = start.angle + dx * .009;
    tilt = start.tilt - dy * .009;
    paint();
  };
  const end = (e: PointerEvent) => {
    if (start?.id !== e.pointerId) return;
    start = undefined;
    animate();
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  stage.onclick = e => { if (dragged && e.detail) e.preventDefault(); };

  return {
    show(rows: HTMLElement[]) {
      angle = tilt = 0;
      points = rows.map((row, index) => {
        const source = row.querySelector<HTMLAnchorElement>('a')!;
        const code = source.querySelector('.air-code')!.textContent!.trim();
        const name = source.querySelector('strong')!.textContent!;
        const link = document.createElement('a');
        link.href = source.href;
        link.dataset.alliance = source.dataset.alliance;
        link.textContent = code;
        link.setAttribute('aria-label', code + ' ' + name);
        link.title = name;
        link.draggable = false;
        const label = document.createElement('span');
        label.textContent = name;
        link.append(label);
        const i = (index + Math.floor(rows.length / 2)) % rows.length;
        const point = {
          link, code, name, alliance: source.querySelector('.air-name span')!.textContent!,
          angle: (i - Math.floor(rows.length / 2)) * 2.39996323,
          latitude: Math.asin(2 * (i + .5) / rows.length - 1),
        };
        link.onmouseenter = () => select(point);
        link.onfocus = () => {
          if (!link.matches(':focus-visible')) return;
          paused = true;
          angle = -point.angle;
          tilt = point.latitude;
          select(point);
          animate();
          paint();
        };
        return point;
      });
      nodes.replaceChildren(...points.map(p => p.link));
      if (points.length) { select(points[0]); paint(); }
      animate();
    },
  };
}
