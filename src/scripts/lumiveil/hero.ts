import { toPath, type Point } from '../../lib/lumiveil-city';
import { FogReveal, coverView } from './fog-reveal';

const FIND_RADIUS = 70;

export function initHero(calm: boolean): void {
  const hero = document.querySelector<HTMLElement>('.lv-hero');
  const canvas = hero?.querySelector<HTMLCanvasElement>('.lv-hero__reveal');
  const stage = hero?.querySelector<HTMLElement>('.lv-hero__stage');
  const image = hero?.querySelector<HTMLImageElement>('.lv-hero__city img');
  if (!hero || !stage || !canvas || !image) return;

  const route = (JSON.parse(hero.dataset.map ?? '{}') as { route: Point[] }).route;
  const fog = new FogReveal(canvas, image);
  const dot = hero.querySelector<HTMLElement>('.lv-dot');
  const path = hero.querySelector<SVGPathElement>('.lv-hero__path path');
  const found = hero.querySelector<HTMLElement>('.lv-hero__found');
  const secrets = [...hero.querySelectorAll<HTMLElement>('.lv-secret')];
  let size = { width: 0, height: 0 };

  const radius = () => Math.min(120, Math.max(64, size.width * 0.075)) / fog.view.scale;
  const toMap = (x: number, y: number): Point => [fog.view.x + x / fog.view.scale, fog.view.y + y / fog.view.scale];
  const placeDot = ([x, y]: Point) => {
    dot?.style.setProperty('translate', `${(x - fog.view.x) * fog.view.scale}px ${(y - fog.view.y) * fog.view.scale}px`);
  };
  let dotAt = route[0];

  new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = stage;
    if (width === size.width && height === size.height) return;
    size = { width, height };
    fog.resize(width, height, coverView(width, height));
    placeDot(dotAt);
  }).observe(stage);

  const find = (secret: HTMLElement) => {
    if (secret.classList.contains('is-found')) return;
    secret.classList.add('is-found');
    const count = secrets.filter((s) => s.classList.contains('is-found')).length;
    if (found) {
      found.textContent = count === secrets.length
        ? found.dataset.secretsAll ?? ''
        : `${secret.dataset.secret}（${found.dataset.secretsLabel} ${count} / ${secrets.length}）`;
    }
  };

  // ── 一打開：先沿著一小段路揭開霧，讓人看懂怎麼玩 ──────────────
  const lengths = route.slice(1).map((p, i) => Math.hypot(p[0] - route[i][0], p[1] - route[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  const along = (distance: number): Point => {
    let left = distance;
    for (let i = 0; i < lengths.length; i++) {
      if (left <= lengths[i]) {
        const f = left / lengths[i];
        return [route[i][0] + (route[i + 1][0] - route[i][0]) * f, route[i][1] + (route[i + 1][1] - route[i][1]) * f];
      }
      left -= lengths[i];
    }
    return route[route.length - 1];
  };
  let drawn = 0;
  const walkTo = (distance: number) => {
    for (; drawn <= distance; drawn += 14) fog.lift(along(drawn), 58);
    dotAt = along(distance);
    placeDot(dotAt);
    path?.style.setProperty('stroke-dashoffset', String(1 - distance / total));
  };
  requestAnimationFrame(() => {
    if (calm) return walkTo(total);
    const began = performance.now() + 500;
    const step = (now: number) => {
      const f = Math.min(1, Math.max(0, (now - began) / 2600));
      walkTo(total * (1 - (1 - f) ** 2));
      if (f < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  // ── 訪客自己揭開 ───────────────────────────────────
  const strokes: Point[][] = [];
  let last: Point | null = null;
  const trail = document.querySelector<SVGPathElement>('[data-your-trail]');
  const note = document.querySelector<HTMLElement>('[data-your-note]');
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' && !event.buttons) return;
    const box = stage.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    const point = toMap(x, y);
    const gap = last ? Math.hypot(point[0] - last[0], point[1] - last[1]) : Infinity;
    if (gap < 6) return;
    const from = gap < 260 && last ? last : point;
    const parts = Math.max(1, Math.ceil(gap < 260 ? gap / 26 : 1));
    for (let i = 1; i <= parts; i++) fog.lift([from[0] + ((point[0] - from[0]) * i) / parts, from[1] + ((point[1] - from[1]) * i) / parts], radius());
    if (from === point || !strokes.length) strokes.push([point]);
    else strokes[strokes.length - 1].push(point);
    last = point;
    for (const secret of secrets) {
      const near = Math.hypot(secret.offsetLeft - x, secret.offsetTop - y);
      if (near < FIND_RADIUS) find(secret);
    }
    if (trail && strokes.reduce((n, s) => n + s.length, 0) > 12) {
      trail.setAttribute('d', strokes.filter((s) => s.length > 1).map(toPath).join(''));
      if (note) note.hidden = false;
    }
  };
  stage.addEventListener('pointermove', move, { passive: true });
  stage.addEventListener('pointerdown', () => { last = null; }, { passive: true });
  stage.addEventListener('pointerleave', () => { last = null; }, { passive: true });

  hero.querySelector('[data-clear-fog]')?.addEventListener('click', (event) => {
    hero.classList.add('is-clear');
    (event.currentTarget as HTMLButtonElement).hidden = true;
    secrets.forEach(find);
  });
}
