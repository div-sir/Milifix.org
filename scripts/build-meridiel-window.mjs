// Window seat. The middle of each 9:16 wallpaper is visible through the cabin trim.
import { wordmark } from '../public/meridiel/app/pixel-type.js';
import { mkdir, writeFile } from 'node:fs/promises';
import { ink, Grid } from './meridiel-grid.mjs';

const folder = new URL('../public/meridiel/art/window/', import.meta.url);
await mkdir(folder, { recursive: true });
const file = (name) => new URL(name, folder).pathname;
const png = (grid, name) => grid.image().png({ palette: true }).toFile(file(name + '.png'));

function oval(a, x, y, w, h, r, color) {
  for (let i = 0; i < h; i++) {
    const dy = Math.max(0, r - Math.min(i, h - i - 1) - .5);
    const d = Math.round(r - Math.sqrt(r * r - dy * dy));
    a.rect(color, x + d, y + i, w - 2 * d);
  }
}

// Pixel-wide opposing highlights and shadows around the inset pane.
function frame(dark) {
  const a = new Grid(132, 168);
  const [edge, shine, base, side, bevel, recess] = dark
    ? [0x0a1222,0x8493aa,0x44536e,0x303c55,0x26334b,0x192239]
    : [ink,0xfffdf2,0xede8d9,0xd3cfc3,0xa1a5ae,0x687088];
  oval(a,0,0,132,168,55,edge);
  oval(a,2,2,128,164,53,bevel);
  oval(a,2,2,128,160,53,side);
  oval(a,2,2,128,155,53,shine);
  oval(a,4,5,124,153,51,base);
  oval(a,7,10,118,149,48,shine);
  oval(a,7,9,118,147,48,side);
  oval(a,8,9,116,145,47,bevel);
  oval(a,9,10,114,142,46,recess);
  oval(a,11,14,110,137,44,edge);
  oval(a,13,16,106,133,42,null);
  return a;
}

const skies = {
  day: {
    sky: [0x2682c8,0x379ddd,0x55bde9,0x86def0,0xaff2f2,0xe0ffef],
    lit: 0xfff8b9, cloud: [0xfffff7,0xd6f4f4,0x95d2ee,0x6199cf],
    wing: [0xfffdf1,0xd7e5ed,0x96b4ce,0x536990],
  },
  dusk: {
    sky: [0x6869ad,0x997dc7,0xde88ac,0xff9988,0xffb172,0xffd581],
    lit: 0xfff3b4, cloud: [0xffe3b1,0xfaa184,0xcc7186,0x834f7e],
    wing: [0xfff8cf,0xffdfba,0xcfa2a3,0x865d7d],
  },
  night: {
    sky: [0x132141,0x223565,0x314889,0x5064b1,0x7f87d4,0xeab5cb],
    lit: 0xffefbe, cloud: [0x97bee9,0x627ab8,0x385490,0x263665],
    wing: [0xc2edfa,0x98b0d9,0x556eab,0x33416a],
  },
};

function star(a, x, y, c) {
  a.rect(c, x - 2, y, 5);
  a.rect(c, x, y - 2, 1, 5);
}

function skyDetails(a, name, colors) {
  const { sky, lit, cloud } = colors;
  const night = name === 'night';
  const day = name === 'day';
  const y = day ? 61 : night ? 62 : 73;
  const r = day ? 11 : night ? 13 : 16;
  oval(a, 65 - r, y - r, r * 2, r * 2, r, lit);
  if (night) {
    for (let j = y - r; j < y + r; j++) {
      for (let x = 65 - r; x < 65 + r; x++) {
        if ((x - 70) ** 2 + (j - 56) ** 2 < 12 ** 2) a.rect(sky[j < 54 ? 1 : j < 66 ? 2 : 3], x, j);
      }
    }
    for (const [x, j] of [[23,54],[84,68],[40,26],[49,74],[89,22],[15,12]]) star(a, x, j, lit);
    for (const [x,j] of [[12,8],[43,14],[78,10],[91,32],[68,32],[38,46],[47,58],[53,37],[20,43],[90,50],[25,73],[74,76],[16,66],[37,80],[14,30],[80,56],[57,19]]) a.rect(lit, x, j);
    for (let i = 0; i < 8; i++) a.rect(i < 3 ? lit : sky[4], 30 + i * 2, 66 - i, 2);
  } else {
    star(a, 32, 52, lit);
    star(a, 84, 52, lit);
    a.rect(lit, 42, 64);
    a.rect(lit, 22, 61);
    a.rect(lit, 72, 19);
    if (!day) {
      a.rect(sky[4], 52, 81, 26);
      a.rect(sky[4], 56, 85, 18);
    }
  }
  // Wisps over the horizon.
  a.rect(cloud[0], 2, 50, 16);
  a.rect(cloud[0], 4, 49, 8);
  a.rect(cloud[0], 20, 50, 4);
  a.rect(cloud[0], 89, 60, 19);
  a.rect(cloud[0], 93, 59, 13);
  a.rect(cloud[0], 2, 70, 25);
  a.rect(cloud[0], 17, 68, 16, 2);
  a.rect(cloud[0], 34, 70, 6);
  a.rect(cloud[0], 76, 75, 32);
  a.rect(cloud[0], 87, 73, 17, 2);
}

function clouds(a, colors) {
  // Overlapping stepped contours, offsetting each shadow into the next bank.
  const banks = [
    [[0,87,9],[9,89,6],[17,92,8],[27,93,7],[37,96,7],[46,96,5],[53,95,6],[60,94,8],[71,96,7],[76,92,6],[84,94,11],[96,92,7],[102,87,11]],
    [[-2,118,16],[12,115,6],[26,119,12],[38,119,6],[48,120,9],[56,116,7],[68,110,13],[81,112,8],[96,104,10],[108,98,9]],
    [[0,134,13],[11,130,11],[23,134,8],[32,134,6],[42,142,11],[55,146,7],[66,152,9],[78,145,8],[89,142,14],[104,137,12]],
    [[1,156,11],[13,157,8],[19,164,8],[33,168,10],[43,162,7],[58,162,13],[71,169,12],[83,165,6],[102,163,18]],
  ];
  for (const bank of banks) {
    for (let j = 0; j < 4; j++) {
      for (const [cx, cy, r] of bank) {
        const dx = [0, -3, 3, 7][j], dy = [0, 5, 10, 17][j] + (j === 0 ? 0 : (r * 3) % 5);
        for (let i = -r; i < r; i++) {
          const top = cy + dy - Math.round(Math.sqrt(r * r - (i + .5) ** 2));
          a.rect(colors[j], cx + dx + i, top, 1, a.h - top);
        }
      }
    }
  }
}

function wing(a, colors, night) {
  const [lit, face, shadow, panel] = colors;
  // Perspective lines from the wingtip at (22, 94) to the lower right.
  for (let x = 22; x < a.w; x++) {
    const t = (x - 22) / 86;
    const top = 93 + Math.floor(t * 15), bottom = 98 + Math.floor(t * 43);
    a.rect(ink, x, top, 1, bottom - top + 1);
    a.rect(lit, x, top + 1, 1, 2);
    a.rect(face, x, top + 3, 1, bottom - top - 4);
    a.rect(shadow, x, bottom - 1 - Math.floor(t * 6), 1, 1 + Math.floor(t * 6));
    a.rect(panel, x, bottom - 1);
    if (x > 29) a.rect(panel, x, 96 + Math.floor(t * 35));
    if (x > 43) a.rect(lit, x, 95 + Math.floor(t * 35));
  }
  for (const [x,y] of [[43,104],[68,114],[94,125]]) {
    for (let j = 0; j < 4; j++) a.rect(panel,x - j,y + j,2);
  }
  // Flap track fairings
  for (const [x,y] of [[48,109],[77,123]]) {
    a.rect(ink,x - 2,y + 2,7,2);
    a.rect(panel,x - 1,y + 1,7,2);
    a.rect(shadow,x,y,7,2);
    a.rect(lit,x + 2,y,5);
  }
  // Painted winglet.
  for (let i = 0; i < 21; i++) {
    const x = 14 + Math.floor(i * .46), w = 4 + Math.floor(i * .61);
    a.rect(ink, x, 77 + i, w);
    if (i) a.rect(night ? 0xb53748 : 0xe94327, x + 1, 77 + i, w - 2);
    if (i > 1) a.rect(0xff8651, x + 1, 77 + i);
    if (i > 16) a.rect(0xa33434, x + 2, 77 + i, w - 4);
  }
  for (let i = 0; i < 5; i++) a.rect(0xfffcdf, 25 - i, 87 + i, 3);
  a.rect(0xfffcdf, 20, 87, 4);
  a.rect(0xfffcdf, 21, 88, 2);
  a.rect(ink, 23, 98, 10);
}

function scene(name, colors) {
  const a = new Grid(108,192);
  [0,31,54,66,77,87].forEach((y, i) => a.rect(colors.sky[i],0,y,108,192 - y));
  skyDetails(a, name, colors);
  clouds(a, colors.cloud);
  wing(a, colors.wing, name === 'night');
  return a;
}

await png(frame(false), 'trim');
await png(frame(true), 'trim-dark');
for (const [name, colors] of Object.entries(skies)) {
  const a = scene(name, colors);
  await png(a, name);
  await a.image(10).webp({ lossless: true }).toFile(file(name + '.webp'));
}

// Use the same sky and trim as the default cover for the home tile and social card.
function windowPreview() {
  const paper = 0xfbf6e9, red = 0xcc452a;
  const a = new Grid(320, 180, paper);
  for (const [i, color] of [0xfabc49, 0xf18441, red].entries()) {
    for (let y = 0; y < 12; y++) {
      const offset = i * 14 + y;
      a.rect(color, 180 - Math.floor(offset * .625), 70 + offset, 160);
    }
  }
  const pane = new Grid(132, 168);
  oval(pane, 12, 15, 108, 135, 43, ink);
  const sky = scene('dusk', skies.dusk);
  pane.rows.forEach((row, y) => row.forEach((pixel, x) => {
    if (pixel !== null) row[x] = y < 27 ? 0xebe7dc : y < 29 ? ink : sky.rows[y + 12][x - 12];
  }));
  pane.rect(ink, 55, 22, 22, 2);
  pane.stamp(frame(false), 0, 0);
  a.stamp(pane, 181, 6);

  // Seat number, dashed path and aircraft.
  a.rect(ink, 20, 66, 27, 11);
  for (const [i, bits] of ['01001110001110','11000001010001','01000110011111','01001000010001','11101111010001'].entries()) {
    [...bits].forEach((bit, x) => { if (bit === '1') a.rect(paper, 26 + x, 69 + i); });
  }
  for (let x = 53; x < 83; x += 6) a.rect(red, x, 71, 3);
  a.bands(red, 65, [[93,94],[94,95],[94,96],[94,97],[94,98],[88,102],[88,103],[88,102],[94,98],[94,97],[94,96],[94,95],[93,94]]);
  a.rect(red, 87, 68, 2, 7);
  let left = 20;
  for (const { blocks, width } of wordmark) {
    for (const [x,y,w,h] of blocks) {
      a.rect(0xf3b34d, left + 2*x, 93 + 2*y, 2*w, 2*h);
      a.rect(ink, left + 2*x, 90 + 2*y, 2*w, 2*h);
    }
    left += (width + 1) * 2;
  }
  return a;
}
const preview = await windowPreview().image(4).webp({ lossless: true }).toBuffer();
await writeFile(file('preview.webp'), preview);
await writeFile(new URL('../src/assets/home/meridiel.webp', import.meta.url), preview);
