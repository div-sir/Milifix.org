import { CITY, type Point } from '../../lib/lumiveil-city';

interface View { x: number; y: number; scale: number }

/** 地圖以「填滿」方式放進畫面時，左上角對應的地圖座標與縮放比例。 */
export function coverView(width: number, height: number): View {
  const scale = Math.max(width / CITY.width, height / CITY.height);
  return { x: (CITY.width - width / scale) / 2, y: (CITY.height - height / scale) / 2, scale };
}

/**
 * 透明畫布，只有揭開過的地方畫出城市；霧留給底下的 CSS 圖層。
 * 只在有新筆觸時重畫，畫面靜止時不耗資源。
 */
export class FogReveal {
  view: View = { x: 0, y: 0, scale: 1 };
  private readonly mask = document.createElement('canvas');
  private marks: { point: Point; radius: number }[] = [];
  private frame = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly image: HTMLImageElement) {
    if (!image.complete) image.addEventListener('load', () => this.queue(), { once: true });
  }

  resize(width: number, height: number, view: View): void {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.view = view;
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.mask.width = Math.ceil(width / 3);
    this.mask.height = Math.ceil(height / 3);
    this.marks.forEach((mark) => this.stamp(mark.point, mark.radius));
    this.queue();
  }

  /** 揭開地圖座標 point 周圍 radius 的範圍。 */
  lift(point: Point, radius: number): void {
    const last = this.marks[this.marks.length - 1];
    if (last && Math.hypot(last.point[0] - point[0], last.point[1] - point[1]) < 5 && last.radius >= radius) return;
    this.marks.push({ point, radius });
    this.stamp(point, radius);
    this.queue();
  }

  clear(): void {
    this.marks = [];
    this.mask.getContext('2d')?.clearRect(0, 0, this.mask.width, this.mask.height);
    this.queue();
  }

  private stamp([mapX, mapY]: Point, radius: number): void {
    const ctx = this.mask.getContext('2d');
    if (!ctx) return;
    const [x, y, r] = [((mapX - this.view.x) * this.view.scale) / 3, ((mapY - this.view.y) * this.view.scale) / 3, (radius * this.view.scale) / 3];
    const glow = ctx.createRadialGradient(x, y, r * 0.3, x, y, r);
    glow.addColorStop(0, 'rgba(0,0,0,.9)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  private queue(): void {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      const ctx = this.canvas.getContext('2d');
      if (!ctx || !this.canvas.width || !this.mask.width) return;
      const { width, height } = this.canvas;
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(this.mask, 0, 0, width, height);
      if (!this.image.complete || !this.image.naturalWidth) return;
      ctx.globalCompositeOperation = 'source-in';
      const pixels = this.image.naturalWidth / CITY.width;
      const cssWidth = this.canvas.clientWidth || width;
      const cssHeight = this.canvas.clientHeight || height;
      ctx.drawImage(
        this.image,
        this.view.x * pixels, this.view.y * pixels, (cssWidth / this.view.scale) * pixels, (cssHeight / this.view.scale) * pixels,
        0, 0, width, height,
      );
    });
  }
}
