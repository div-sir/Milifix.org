import { canWalk, findRoute, nodePoint, type Node, type Point } from '../../lib/lumiveil-city';
import { FogReveal } from './fog-reveal';

const START: Node = [7, 13];
const GOALS: Node[] = [[14, 5], [13, 14], [15, 8], [5, 6]];
const SECONDS = 15;
const STEP_MS = 210;
const KEYS: Record<string, Node> = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
};
/** 棋盤顯示的地圖範圍。 */
const FRAME = { x: 160, y: 160, width: 900, height: 640 };

export function initGame(calm: boolean): void {
  const root = document.querySelector<HTMLElement>('[data-game]');
  const board = root?.querySelector<HTMLElement>('[data-game-board]');
  const canvas = board?.querySelector('canvas');
  if (!root || !board || !canvas) return;
  const get = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-game-${name}]`)!;
  const [start, time, distance, dot, goalMark, result, reward] = [
    get<HTMLButtonElement>('start'), get('time'), get('distance'), get('dot'), get('goal'), get('result'), get('reward'),
  ];
  const image = new Image();
  const fog = new FogReveal(canvas, image);
  let at = START;
  let goal = GOALS[0];
  let round = 0;
  let deadline = 0;
  let timer = 0;
  let queue: Node[] = [];
  let walking = false;

  // 使用者靠近才下載地圖
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    image.src = root.dataset.city ?? '';
    observer.disconnect();
  }, { rootMargin: '600px' }).observe(board);

  const place = (el: HTMLElement, node: Node) => {
    const [x, y] = nodePoint(node);
    el.style.translate = `${(x - fog.view.x) * fog.view.scale}px ${(y - fog.view.y) * fog.view.scale}px`;
  };
  const inFrame = (node: Node) => {
    const [x, y] = nodePoint(node);
    return x > FRAME.x + 20 && x < FRAME.x + FRAME.width - 20 && y > FRAME.y + 20 && y < FRAME.y + FRAME.height - 20;
  };
  const show = () => {
    place(dot, at);
    place(goalMark, goal);
    distance.textContent = `${Math.round(Math.hypot(nodePoint(at)[0] - nodePoint(goal)[0], nodePoint(at)[1] - nodePoint(goal)[1]))} m`;
  };

  new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = board;
    const scale = Math.max(width / FRAME.width, height / FRAME.height);
    fog.resize(width, height, { x: FRAME.x + (FRAME.width - width / scale) / 2, y: FRAME.y + (FRAME.height - height / scale) / 2, scale });
    show();
  }).observe(board);

  const finish = (won: boolean) => {
    clearInterval(timer);
    timer = 0;
    queue = [];
    board.classList.remove('is-playing');
    board.classList.toggle('is-won', won);
    board.classList.add('is-over');
    goalMark.hidden = !won;
    result.textContent = (won ? root.dataset.won : root.dataset.lost) ?? '';
    reward.hidden = !won;
    start.textContent = root.dataset.again ?? '';
  };

  const begin = () => {
    at = START;
    goal = GOALS[round++ % GOALS.length];
    queue = [];
    fog.clear();
    fog.lift(nodePoint(at), 95);
    board.classList.remove('is-won', 'is-over');
    board.classList.add('is-playing');
    goalMark.hidden = true;
    result.textContent = '';
    reward.hidden = true;
    deadline = performance.now() + SECONDS * 1000;
    time.textContent = SECONDS.toFixed(1);
    show();
    clearInterval(timer);
    timer = window.setInterval(() => {
      const left = Math.max(0, deadline - performance.now()) / 1000;
      time.textContent = left.toFixed(1);
      if (left === 0) finish(false);
    }, 100);
    board.focus({ preventScroll: true });
  };

  const advance = () => {
    const next = queue.shift();
    if (!next || !timer) {
      walking = false;
      return;
    }
    walking = true;
    const [from, to] = [nodePoint(at), nodePoint(next)];
    at = next;
    for (const f of [0.35, 0.7, 1]) fog.lift([from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f] as Point, 88);
    show();
    if (at[0] === goal[0] && at[1] === goal[1]) {
      walking = false;
      return finish(true);
    }
    setTimeout(advance, calm ? 90 : STEP_MS);
  };
  const go = (route: Node[]) => {
    if (!timer) begin();
    queue = route;
    if (!walking) advance();
  };
  const step = (key: string) => {
    const [du, dv] = KEYS[key];
    const from = queue[0] ?? at;
    const next: Node = [from[0] + du, from[1] + dv];
    if (canWalk(from, next) && inFrame(next)) go(queue[0] ? [queue[0], next] : [next]);
    else if (!timer) begin();
  };

  start.addEventListener('click', begin);
  board.addEventListener('keydown', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (!(key in KEYS) || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    step(key);
  });
  root.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((button) =>
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      step(button.dataset.move ?? 'ArrowUp');
    }),
  );
  board.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('button')) return;
    const box = board.getBoundingClientRect();
    const [x, y] = [fog.view.x + (event.clientX - box.left) / fog.view.scale, fog.view.y + (event.clientY - box.top) / fog.view.scale];
    let best: Node = at;
    let nearest = Infinity;
    for (let u = 0; u <= 28; u++)
      for (let v = 0; v <= 22; v++) {
        const [nx, ny] = nodePoint([u, v]);
        const d = Math.hypot(nx - x, ny - y);
        if (d < nearest && inFrame([u, v])) [nearest, best] = [d, [u, v]];
      }
    if (!timer) begin();
    go(findRoute(at, best).slice(1));
  });
}
