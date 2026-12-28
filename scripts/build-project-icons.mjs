/*
 * 各專案的分頁圖示：public/icons/<專案>.svg 是原稿，這裡轉出 48px 與 iPhone 主畫面用的 180px。
 * 改了 SVG 之後執行：node scripts/build-project-icons.mjs
 */
import { readFile, readdir } from 'node:fs/promises';
import sharp from 'sharp';

const dir = new URL('../public/icons/', import.meta.url);
for (const file of (await readdir(dir)).filter((name) => name.endsWith('.svg'))) {
  const svg = await readFile(new URL(file, dir), 'utf8');
  const name = file.replace('.svg', '');
  const render = (source, size) =>
    sharp(Buffer.from(source), { density: 288 }).resize(size, size).png({ palette: true })
      .toFile(new URL(`${name}-${size}.png`, dir).pathname);
  await render(svg, 48);
  // iPhone 會自己裁圓角，原圖要是滿版的方形
  await render(svg.replace(' rx="14"', ''), 180);
}
