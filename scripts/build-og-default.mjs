// 一次性腳本：從 public/favicon.svg 產生 favicon.ico、apple-touch-icon.png，
// 並以首頁的視覺（米白底、黑色大字、彩色資料夾）產生 1200×630 的預設分享圖。
// 非 build 流程的一部分，換標誌後手動執行：node scripts/build-og-default.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const pub = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));
const mark = await readFile(pub('favicon.svg'));
const png = (size) => sharp(mark, { density: 600 }).resize(size, size).png().toBuffer();

// ICO：檔頭 + 每張圖 16 bytes 目錄 + PNG 內容
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map(png));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
images.forEach((image, i) => {
  const at = 6 + 16 * i;
  head.writeUInt8(sizes[i], at);
  head.writeUInt8(sizes[i], at + 1);
  head.writeUInt16LE(1, at + 4);
  head.writeUInt16LE(32, at + 6);
  head.writeUInt32LE(image.length, at + 8);
  head.writeUInt32LE(offset, at + 12);
  offset += image.length;
});
await writeFile(pub('favicon.ico'), Buffer.concat([head, ...images]));

// iOS 會把透明處填黑，所以墊上米白底
await sharp({ create: { width: 180, height: 180, channels: 3, background: '#fbfaf7' } })
  .composite([{ input: await png(136) }])
  .png()
  .toFile(pub('apple-touch-icon.png'));

// 「Milifix」的外框路徑（Space Mono Bold），免得結果隨系統字型改變
const WORDMARK =
  'M22 0V-700H254L294 -174V-72H318V-174L358 -700H590V0H470V-468L482 -628H458L406 0H208L154 -628H130L142 -468V0ZM899 -548Q860 -548 832 -576Q804 -603 804 -643Q804 -683 832 -710Q860 -738 899 -738Q938 -738 966 -710Q994 -683 994 -643Q994 -603 966 -576Q938 -548 899 -548ZM669 0V-120H837V-376H681V-496H963V-120H1107V0ZM1239 0V-120H1413V-580H1245V-700H1539V-120H1701V0ZM2063 -548Q2024 -548 1996 -576Q1968 -603 1968 -643Q1968 -683 1996 -710Q2024 -738 2063 -738Q2102 -738 2130 -710Q2158 -683 2158 -643Q2158 -603 2130 -576Q2102 -548 2063 -548ZM1833 0V-120H2001V-376H1845V-496H2127V-120H2271V0ZM2543 0V-376H2402V-496H2543V-598Q2543 -641 2572 -670Q2601 -700 2644 -700H2846V-580H2696Q2669 -580 2669 -550V-496H2864V-376H2669V0ZM3227 -548Q3188 -548 3160 -576Q3132 -603 3132 -643Q3132 -683 3160 -710Q3188 -738 3227 -738Q3266 -738 3294 -710Q3322 -683 3322 -643Q3322 -603 3294 -576Q3266 -548 3227 -548ZM2997 0V-120H3165V-376H3009V-496H3291V-120H3435V0ZM3551 0 3678 -245V-263L3557 -496H3697L3789 -314H3807L3899 -496H4038L3918 -263V-245L4045 0H3900L3807 -194H3789L3696 0Z';

const folder = (x, y, fill) =>
  `<path fill="${fill}" d="M0 ${y + 36}h${x}v-24a12 12 0 0 1 12-12h150c8 0 12 3 15 10l10 26h${1200 - x - 187}v400H0z"/>`;

const og = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#fbfaf7" />
  <g transform="translate(80 330) scale(${1040 / 4074})"><path d="${WORDMARK}" fill="#16181d" /></g>
  ${folder(80, 424, '#a93a24')}
  ${folder(330, 490, '#f0b24a')}
  ${folder(580, 556, '#1d4a5c')}
</svg>`;
await sharp(Buffer.from(og)).png().toFile(pub('og-default.png'));
