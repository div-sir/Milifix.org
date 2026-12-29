// A transparent pixel canvas shared by both Meridiel covers.
import sharp from 'sharp';

export const ink = 0x20293e;

export class Grid {
  constructor(w, h, fill = null) {
    this.w = w;
    this.h = h;
    this.rows = Array.from({ length: h }, () => Array(w).fill(fill));
  }
  rect(c, x, y, w = 1, h = 1) {
    for (let j = y; j < y + h; j++) this.rows[j]?.fill(c, Math.max(0, x), Math.max(0, x + w));
  }
  // Each pair of numbers defines the horizontal extent of one scanline.
  bands(c, y, spans) {
    for (const [a, b] of spans) this.rect(c, a, y++, b - a + 1);
  }
  stamp(sprite, x, y) {
    sprite.rows.forEach((row, j) => row.forEach((c, i) => {
      if (c !== null) this.rect(c, x + i, y + j);
    }));
  }
  outlined() {
    const out = new Grid(this.w, this.h);
    this.rows.forEach((row, y) => row.forEach((c, x) => {
      if (c === null) return;
      out.rect(ink, x - 1, y, 3);
      out.rect(ink, x, y - 1, 1, 3);
    }));
    out.stamp(this, 0, 0);
    return out;
  }
  image(scale = 1) {
    const rgba = Buffer.alloc(this.w * this.h * 4);
    this.rows.flat().forEach((c, i) => {
      if (c !== null) rgba.writeUInt32BE(c * 256 + 255, i * 4);
    });
    const image = sharp(rgba, { raw: { width: this.w, height: this.h, channels: 4 } });
    return scale === 1 ? image : image.resize(this.w * scale, this.h * scale, { kernel: 'nearest' });
  }
}
