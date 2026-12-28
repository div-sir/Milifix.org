import { STEP, TALL, WIDE, buildTrack, stepString, type Track } from '../lib/home-lines';

interface Line extends Track { offset: Float32Array; speed: Float32Array; stations: number[]; train: number; pace: number }
interface Letter {
  el: HTMLElement;
  ball: HTMLElement | null;
  /** 會動的三層：兩張彩色紙與正面（最底下那張不動）。 */
  sheets: HTMLElement[];
  open: boolean;
  /** 中心位置（相對標題區），版面改變時重量。 */
  cx: number; cy: number; reach: number;
  lift: number; liftSpeed: number;
  tx: number; ty: number; txSpeed: number; tySpeed: number;
  hop: number; hopSpeed: number;
}

const PAPER = ['#a93a24', '#f0b24a', '#1d4a5c', '#8fd9cf', '#1f4d3d', '#e4d3b5'];
/** 列車長度與車站間隔（取樣點數）。 */
const TRAIN = 7;
const STATION_EVERY = 17;

export function initHomeHero(): void {
  const hero = document.querySelector<HTMLElement>('.home-hero');
  const canvas = hero?.querySelector<HTMLCanvasElement>('.home-hero__lines');
  const ctx = canvas?.getContext('2d');
  if (!hero || !canvas || !ctx) return;

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stop = new AbortController();
  const { signal } = stop;
  const letters: Letter[] = [...hero.querySelectorAll<HTMLElement>('.hero-letter')].map((el) => ({
    el, ball: el.querySelector<HTMLElement>('.hero-letter__ball'), open: false,
    sheets: [...el.querySelectorAll<HTMLElement>('i:nth-of-type(n + 2), .hero-letter__face')],
    cx: 0, cy: 0, reach: 1, lift: 0, liftSpeed: 0, tx: 0, ty: 0, txSpeed: 0, tySpeed: 0, hop: 0, hopSpeed: 0,
  }));
  const stickers = [...hero.querySelectorAll<HTMLElement>('.sticker')].map((el) => ({ el, depth: Number(el.dataset.depth) }));
  let lines: Line[] = [];
  let colors: string[] = [];
  let [paper, ink] = ['#fff', '#000'];
  let [width, height, weight, ratio] = [0, 0, 10, 1];
  let em = 100;
  /** 畫布解析度上限；裝置跟不上時會逐級調降。 */
  let maxRatio = canvas.clientWidth > 1500 ? 1.5 : 2;
  let [slowFrames, timedFrames, lastFrame] = [0, 0, 0];
  let frame = 0;
  let born = 0;
  let nextWave = 0;
  const pointer = { x: -9999, y: -9999, px: 0, py: 0, inside: false, onTitle: false };
  const drift = { x: 0, y: 0 };

  const readColors = () => {
    const style = getComputedStyle(hero);
    colors = [1, 2, 3, 4, 5].map((i) => style.getPropertyValue(`--line-${i}`).trim());
    paper = style.getPropertyValue('--bg').trim();
    ink = style.getPropertyValue('--text').trim();
  };

  const layout = () => {
    const box = hero.getBoundingClientRect();
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, maxRatio);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const wide = width / box.height > 0.8;
    weight = wide ? Math.min(13, Math.max(8, width / 120)) : 8;
    lines = (wide ? WIDE : TALL).map((spec, i) => {
      const track = buildTrack(spec, width, box.height, height, weight * 1.9);
      const count = track.x.length;
      const stations: number[] = [];
      for (let s = 9 + i * 4; s < count - 6; s += STATION_EVERY + (i % 3) * 5) stations.push(s);
      return { ...track, offset: new Float32Array(count), speed: new Float32Array(count), stations, train: count * ((i * 0.37 + 0.2) % 1), pace: (0.16 + i * 0.025) * (i % 2 ? -1 : 1) };
    });
    for (const letter of letters) {
      // 用版面位置，不受彈起的位移影響
      const parent = letter.el.offsetParent as HTMLElement;
      letter.cx = parent.offsetLeft + letter.el.offsetLeft + letter.el.offsetWidth / 2;
      letter.cy = parent.offsetTop + letter.el.offsetTop + letter.el.offsetHeight / 2;
      letter.reach = letter.el.offsetWidth * 1.15;
      em = parseFloat(getComputedStyle(letter.el).fontSize);
    }
  };

  // ── 畫背景 ────────────────────────────────────────
  const trace = (line: Line, from: number, to: number) => {
    ctx.beginPath();
    for (let i = from; i <= to; i++) ctx.lineTo(line.x[i] + line.nx[i] * line.offset[i], line.y[i] + line.ny[i] * line.offset[i]);
  };
  const draw = (reveal: number) => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineJoin = 'round';
    lines.forEach((line, index) => {
      const last = Math.floor((line.x.length - 1) * reveal);
      if (last < 2) return;
      ctx.lineCap = 'butt';
      ctx.strokeStyle = colors[index];
      ctx.lineWidth = weight;
      trace(line, 0, last);
      ctx.stroke();

      for (const s of line.stations) {
        if (s > last) break;
        const [x, y] = [line.x[s] + line.nx[s] * line.offset[s], line.y[s] + line.ny[s] * line.offset[s]];
        const near = Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / 150);
        ctx.beginPath();
        ctx.arc(x, y, weight * (0.62 + near * 0.75), 0, 7);
        ctx.fillStyle = near > 0.45 ? PAPER[1] : paper;
        ctx.strokeStyle = ink;
        ctx.lineWidth = weight * 0.26;
        ctx.fill();
        ctx.stroke();
      }

      // 列車：深色車身加一排窗，跟著線一起彎
      const head = Math.floor(line.train);
      if (head + TRAIN < last && head > 0) {
        ctx.lineCap = 'round';
        ctx.strokeStyle = ink;
        ctx.lineWidth = weight * 1.75;
        trace(line, head, head + TRAIN);
        ctx.stroke();
        ctx.lineCap = 'butt';
        ctx.strokeStyle = PAPER[1];
        ctx.lineWidth = weight * 0.6;
        ctx.setLineDash([STEP * 0.75, STEP * 0.55]);
        trace(line, head, head + TRAIN);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
  };

  // ── 標題：每個字母是一疊彩色紙 ─────────────────────────
  const kick = (letter: Letter, power: number, x = 0, y = -1) => {
    letter.liftSpeed += power * 0.2;
    letter.txSpeed += x * power * 0.12;
    letter.tySpeed += y * power * 0.12;
    if (letter.ball && letter.hop > -0.02) letter.hopSpeed = Math.min(letter.hopSpeed, -0.028 * power - 0.008);
  };
  const moveLetters = () => {
    for (const letter of letters) {
      const [dx, dy] = [letter.cx - pointer.x, letter.cy - pointer.y];
      const near = pointer.onTitle ? Math.max(0, 1 - Math.hypot(dx, dy * 0.7) / letter.reach) : 0;
      const goalX = near ? Math.max(-1, Math.min(1, dx / (letter.reach * 0.5))) : 0;
      const goalY = near ? Math.max(-1, Math.min(0.4, dy / (letter.reach * 0.6) - 0.5)) : 0;
      if (letter.ball && near > 0.4 && letter.lift < 0.25 && letter.hop > -0.01) letter.hopSpeed = -0.036;
      letter.liftSpeed = (letter.liftSpeed + (Math.sqrt(near) - letter.lift) * 0.14) * 0.78;
      letter.txSpeed = (letter.txSpeed + (goalX - letter.tx) * 0.12) * 0.8;
      letter.tySpeed = (letter.tySpeed + (goalY - letter.ty) * 0.12) * 0.8;
      letter.lift = Math.min(1.25, letter.lift + letter.liftSpeed);
      letter.tx += letter.txSpeed;
      letter.ty += letter.tySpeed;
      if (letter.ball && (letter.hop || letter.hopSpeed)) {
        letter.hopSpeed += 0.0021;
        letter.hop += letter.hopSpeed;
        if (letter.hop > 0) {
          letter.hop = 0;
          letter.hopSpeed = letter.hopSpeed > 0.006 ? letter.hopSpeed * -0.52 : 0;
        }
        letter.ball.style.transform = `translate3d(0, ${(letter.hop * em).toFixed(1)}px, 0)`;
      }
      const spread = Math.abs(letter.lift) < 0.004 ? 0 : letter.lift;
      if (!spread && !letter.open) continue;
      // 靜止時收起彩色紙，字緣才不會透出一圈顏色
      if (letter.open !== (spread !== 0)) letter.el.classList.toggle('is-open', (letter.open = spread !== 0));
      const x = Math.max(-1.2, Math.min(1.2, letter.tx)) * spread * em * 0.045;
      const y = Math.max(-0.085, letter.ty * 0.045 - 0.03) * spread * em;
      const turn = letter.tx * spread * 0.8;
      letter.sheets.forEach((sheet, i) => {
        sheet.style.transform = `translate3d(${(x * (i + 1)).toFixed(1)}px, ${(y * (i + 1)).toFixed(1)}px, 0) rotate(${(turn * (i + 1)).toFixed(2)}deg)`;
      });
    }
  };
  const wave = () => letters.forEach((letter, i) => window.setTimeout(() => kick(letter, 1, i % 2 ? 0.5 : -0.5), i * 80));

  /** 每 45 格看一次：超過一半慢於約 48 格／秒，就降低畫布解析度。 */
  const watchPace = (now: number) => {
    const gap = now - lastFrame;
    lastFrame = now;
    if (gap > 250) return; // 剛開始或剛從別的分頁回來
    timedFrames++;
    if (gap > 21) slowFrames++;
    if (timedFrames < 45) return;
    if (slowFrames > 22 && ratio > 1) {
      maxRatio = ratio > 1.3 ? 1.25 : 1;
      ratio = maxRatio;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    slowFrames = timedFrames = 0;
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    watchPace(now);
    born ||= now;
    if (now > nextWave) {
      if (nextWave && !pointer.onTitle) wave();
      nextWave = now + 6500;
    }
    for (const line of lines) {
      stepString(line.offset, line.speed);
      const count = line.x.length;
      line.train = (line.train + line.pace + count) % count;
    }
    moveLetters();
    const [gapX, gapY] = [pointer.px - drift.x, pointer.py - drift.y];
    if (Math.abs(gapX) + Math.abs(gapY) > 0.004) {
      drift.x += gapX * 0.06;
      drift.y += gapY * 0.06;
      for (const { el, depth } of stickers) el.style.transform = `translate3d(${(drift.x * depth).toFixed(1)}px, ${(drift.y * depth).toFixed(1)}px, 0)`;
    }
    draw(1 - (1 - Math.min(1, (now - born) / 1700)) ** 3);
  };

  // ── 紙片 ─────────────────────────────────────────
  const burst = (x: number, y: number) => {
    for (let i = 0; i < 16; i++) {
      const piece = document.createElement('span');
      piece.className = 'home-hero__scrap';
      piece.style.cssText = `left:${x}px;top:${y}px;background:${PAPER[i % PAPER.length]};width:${8 + Math.random() * 12}px;height:${6 + Math.random() * 9}px`;
      const angle = Math.random() * Math.PI * 2;
      const power = 60 + Math.random() * 130;
      const [mx, my, spin] = [Math.cos(angle) * power, Math.sin(angle) * power - 70, (Math.random() - 0.5) * 900];
      hero.append(piece);
      piece.animate([
        { transform: 'translate(-50%, -50%)', opacity: 1, easing: 'cubic-bezier(.1,.7,.4,1)' },
        { transform: `translate(${mx}px, ${my}px) rotate(${spin * 0.6}deg)`, opacity: 1, offset: 0.4, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translate(${mx * 1.25}px, ${my + 260}px) rotate(${spin}deg)`, opacity: 0 },
      ], { duration: 1100 + Math.random() * 500 }).finished.finally(() => piece.remove()).catch(() => {});
    }
  };

  readColors();
  layout();
  const theme = new MutationObserver(() => {
    readColors();
    if (calm) draw(1);
  });
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  /** 重量版面會清空畫布；沒有動畫時要自己補畫。 */
  const relayout = () => {
    layout();
    if (calm) draw(1);
  };
  const size = new ResizeObserver(relayout);
  size.observe(hero);
  document.fonts?.ready.then(() => { if (!signal.aborted) relayout(); });
  const seen = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    frame = entry.isIntersecting && !calm ? requestAnimationFrame(tick) : 0;
  });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    [theme, size, seen].forEach((observer) => observer.disconnect());
  });
  document.addEventListener('astro:before-swap', () => stop.abort(), { once: true });
  if (calm) return draw(1);
  seen.observe(hero);

  const release = () => {
    Object.assign(pointer, { x: -9999, y: -9999, px: 0, py: 0, inside: false, onTitle: false });
  };
  // 聽整個頁面：剛進站時換頁遮罩還蓋在上面，標題自己收不到
  document.addEventListener('pointermove', (event) => {
    const box = hero.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    if (y < 0 || y > box.height) {
      if (pointer.inside) release();
      return;
    }
    const [vx, vy] = pointer.inside ? [x - pointer.x, y - pointer.y] : [0, 0];
    Object.assign(pointer, { x, y, inside: true, px: (x / box.width) * 2 - 1, py: (y / box.height) * 2 - 1 });
    pointer.onTitle = letters.some((l) => Math.abs(x - l.cx) < l.reach * 0.55 && Math.abs(y - l.cy) < em * 0.5);
    for (const line of lines)
      for (let i = 1; i < line.x.length - 1; i++) {
        const near = 1 - Math.hypot(line.x[i] - x, line.y[i] - y) / 70;
        if (near > 0) line.speed[i] += Math.max(-9, Math.min(9, (vx * line.nx[i] + vy * line.ny[i]) * near * 0.16));
      }
  }, { signal, passive: true });
  document.documentElement.addEventListener('pointerleave', release, { signal });
  hero.addEventListener('click', (event) => {
    const box = hero.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    burst(x, y);
    for (const letter of letters) {
      const [dx, dy] = [letter.cx - x, letter.cy - y];
      const near = 1 - Math.hypot(dx, dy) / (letter.reach * 2.2);
      if (near > 0) kick(letter, near * 2.2, Math.sign(dx) || 1, -1);
    }
    for (const line of lines)
      for (let i = 1; i < line.x.length - 1; i++) {
        const near = 1 - Math.hypot(line.x[i] - x, line.y[i] - y) / 160;
        if (near > 0) line.speed[i] += near * 9 * Math.sign((line.x[i] - x) * line.nx[i] + (line.y[i] - y) * line.ny[i] || 1);
      }
  }, { signal });
}
