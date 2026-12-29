// Meridiel's original pixel drawings. Coordinates are in pixels, no antialiasing.
// Run node scripts/build-meridiel-art.mjs to export the sprites and wallpapers.
import { mkdir, writeFile } from 'node:fs/promises';
import { ink, Grid } from './meridiel-grid.mjs';
import { wordmark } from '../public/meridiel/app/pixel-type.js';

const art = new URL('../public/meridiel/art/', import.meta.url);
await mkdir(art, { recursive: true });

const white = 0xfffdf3, pale = 0xcbdde0, steel = 0x8296ae;
const red = 0xe54d32, coral = 0xff8751, brick = 0xac3529, yellow = 0xffbd42;
const jade = 0x298a80, ice = 0x91e2dc, blue = 0x3f83a0;
const sky = 0xfbfaf7;

// The aircraft has two outlines, so the wing reads clearly against the hull.
function airliner(grounded) {
  const a = new Grid(86, 33);
  if (grounded) {
    for (const x of [34, 70]) {
      a.rect(ink, x, 25, 2, 6);
      a.rect(ink, x - 1, 29, 4, 3);
      a.rect(steel, x, 30, 2, 1);
    }
  }
  // Tail fin and white stair-step chevron
  a.bands(red, 1, [[4,11],[4,12],[5,13],[5,14],[6,15],[6,16],[7,17],[7,18],[8,19],[8,20],[9,21],[9,22],[9,23],[9,24]]);
  a.rect(coral, 4, 1, 8);
  for (let i = 0; i < 5; i++) a.rect(white, 13 - i, 5 + i, 3);
  a.rect(white, 8, 5, 4);
  a.rect(white, 9, 6, 2);
  a.rect(brick, 9, 11, 12, 3);
  // Cabin, sloping nose and belly
  a.bands(white, 11, [[25,70],[18,73],[10,75],[8,76],[7,77],[7,78],[8,79],[10,81],[12,82],[14,83],[16,84],[18,84],[20,83],[23,82],[26,80],[29,77],[32,73]]);
  a.bands(pale, 23, [[21,83],[23,82],[26,80],[29,77],[32,73]]);
  a.rect(steel, 32, 26, 42);
  a.rect(red, 13, 20, 68, 2);
  a.rect(yellow, 17, 22, 59);
  a.bands(ink, 14, [[69,76],[69,77],[69,78],[69,79]]);
  a.rect(ice, 70, 15, 3, 2);
  a.rect(blue, 74, 15, 3, 2);
  a.rect(ice, 74, 15, 2);
  a.rect(white, 71, 15);
  for (let i = 0; i < 10; i++) {
    a.rect(ink, 23 + i * 4, 15, 2, 3);
    a.rect(blue, 23 + i * 4, 15, 1);
  }
  for (const x of [17, 62]) {
    a.rect(steel, x, 14, 4, 8);
    a.rect(white, x + 1, 15, 2, 6);
    a.rect(blue, x + 1, 16, 2, 2);
  }
  // Tailplane
  a.bands(ink, 15, [[1,14],[1,15],[2,16],[4,17],[6,17]]);
  a.rect(pale, 3, 16, 11);
  a.rect(steel, 5, 17, 10);
  a.rect(red, 2, 16, 4);
  const wing = new Grid(a.w, a.h);
  wing.bands(pale, 19, [[19,26],[20,31],[22,36],[24,41],[26,46],[28,50],[30,48]]);
  wing.rect(white, 26, 22, 15);
  wing.rect(steel, 30, 25, 19);
  wing.rect(red, 19, 19, 6);
  wing.rect(brick, 21, 20, 5);
  // Engine nacelle and inlet
  wing.rect(ink, 42, 23, 14, 7);
  wing.rect(brick, 43, 24, 11, 5);
  wing.rect(red, 43, 24, 10, 3);
  wing.rect(coral, 45, 24, 6);
  wing.rect(white, 52, 24, 2, 5);
  wing.rect(steel, 52, 28, 2);
  wing.rect(blue, 55, 25, 1, 3);
  a.stamp(wing.outlined(), 0, 0);
  return a.outlined();
}

function controlTower() {
  const a = new Grid(27, 49);
  a.rect(pale, 8, 23, 11, 25);
  a.rect(white, 9, 23, 5, 25);
  a.rect(steel, 17, 23, 2, 25);
  a.rect(red, 8, 29, 11, 3);
  a.rect(brick, 16, 29, 3, 3);
  for (const y of [26, 34, 40]) a.rect(ink, 12, y, 3, 2);
  a.rect(ink, 13, 2, 1, 11);
  a.rect(red, 12, 1, 3, 3);
  a.rect(coral, 12, 1, 2, 1);
  a.rect(ink, 7, 7, 1, 5);
  a.rect(ink, 19, 8, 1, 5);
  a.rect(red, 5, 11, 17, 3);
  a.rect(coral, 6, 11, 15);
  a.rect(ink, 1, 14, 25);
  a.bands(ice, 15, [[2,24],[2,24],[3,23],[3,23],[4,22],[4,22]]);
  a.rect(blue, 4, 19, 19, 2);
  a.rect(white, 4, 15, 17);
  for (const x of [7, 13, 19]) a.rect(ink, x, 15, 1, 6);
  a.rect(ink, 2, 21, 23);
  a.bands(steel, 22, [[4,22],[6,20],[8,18]]);
  a.rect(yellow, 4, 22, 19);
  return a.outlined();
}

function terminal() {
  const a = new Grid(76, 14);
  a.rect(ink, 0, 4, 76, 10);
  a.rect(white, 0, 5, 75, 2);
  a.rect(ink, 6, 0, 34, 5);
  a.rect(pale, 7, 1, 32, 3);
  a.rect(ink, 46, 2, 16, 2);
  for (let x = 0; x < 72; x += 6) {
    a.rect(blue, x + 2, 8, 5, 5);
    a.rect(ice, x + 2, 8, 5, 2);
  }
  return a;
}

function sock() {
  const a = new Grid(21, 20);
  a.rect(ink, 18, 2, 1, 17);
  a.rect(red, 17, 1, 3, 2);
  a.rect(ink, 15, 4, 4);
  for (let i = 0; i < 5; i++) a.rect(i % 2 ? white : red, 1 + i * 3, 7 - i, 3, 3 + Math.floor(i / 2));
  return a.outlined();
}

function cloud() {
  const a = new Grid(40, 11);
  a.bands(0xd3e9e4, 0, [[14,20],[12,22],[11,23],[10,24],[5,31],[4,33],[3,34],[3,35],[0,39],[0,39],[4,35]]);
  a.bands(0xb1d7d6, 6, [[12,14],[10,14],[4,12],[0,39],[4,35]]);
  a.rect(0xb1d7d6, 24, 8, 12);
  a.rect(0xd3e9e4, 27, 3, 4);
  a.rect(0xd3e9e4, 6, 3, 3);
  return a;
}

function disc(moon = false) {
  const a = new Grid(29, 29);
  [5,8,9,10,11,12,12,13,13,14,14,14,14,14,14].forEach((r, y) => {
    a.rect(moon ? 0xfff2be : 0xffbe52, 14 - r, y, r * 2 + 1);
    a.rect(moon ? 0xffdf8f : y < 8 ? 0xf66c41 : 0xff9952, 14 - r, 28 - y, r * 2 + 1);
  });
  if (moon) {
    a.rect(0xf1c680, 5, 16, 4, 3);
    a.rect(0xf1c680, 10, 20, 2, 2);
    a.rect(0xffdf8f, 20, 8, 3, 2);
  }
  return a;
}

// A 320 × 70 panorama. Keep the skyline low near the middle for the controls.
function ridge(a, color, points, step = 2) {
  let [x, y] = points[0];
  for (const [end, top] of points.slice(1)) {
    for (let i = x; i < end; i += step) {
      const j = Math.round(y + (i - x) * (top - y) / (end - x));
      a.rect(color, i, j, Math.min(end - i, step), a.h - j);
    }
    x = end;
    y = top;
  }
}

function fuji(a) {
  const snow = 0xfff3d8;
  ridge(a, 0x609bc1, [[146,63],[194,43],[207,35],[232,10],[246,10],[272,36],[288,44],[320,58]], 1);
  ridge(a, 0x39709f, [[177,63],[222,39],[242,10],[246,10],[272,36],[288,44],[320,58]], 1);
  ridge(a, 0x427dae, [[151,65],[201,46],[216,35],[220,52],[250,28],[253,49],[256,33],[301,53],[320,58]]);
  // A warm snow cap, with separate blue shadows on the eastern slopes.
  for (let y = 10; y < 36; y++) {
    const x = 232 - (y - 10);
    a.rect(snow, x, y, 247 + y - 10 - x);
    a.rect(0xb3dbdf, 242 - Math.floor((y - 10) / 3), y, 5 + y - 10 + Math.floor((y - 10) / 3));
  }
  ridge(a, 0x609bc1, [[206,35],[217,27],[218,33],[224,24],[225,30],[232,23],[235,28],[238,22]], 1);
  ridge(a, 0x39709f, [[236,30],[240,19],[242,26],[245,23],[251,32],[252,24],[259,31],[260,25],[272,36]], 1);
  a.rect(0x39709f, 272, 36, 3);
  a.rect(0x90c5d4, 195, 42, 15);
  a.rect(0xb3dbdf, 204, 40, 12);
  a.rect(0xb3dbdf, 268, 40, 22);
}

function taipei(a) {
  const glass = 0x4aae9d, shade = 0x206477;
  const buildings = [[92,14,44],[113,11,48],[155,13,41],[174,16,35],[192,10,42],[207,13,30],[221,11,46],[260,10,31],[275,16,40],[296,14,33]];
  for (const [x, w, y] of buildings) {
    a.rect(0x55a29d, x, y, w, 62 - y);
    a.rect(0x357887, x + w - 4, y, 4, 62 - y);
    a.rect(0x357887, x + 2, y - 2, w - 4, 2);
    for (let j = y + 3; j < 57; j += 5) a.rect(0xf9d17a, x + 2, j, w - 8, 2);
  }
  a.rect(shade, 240, 2, 1, 13);
  a.rect(red, 240, 2);
  a.rect(shade, 238, 8, 5, 7);
  a.rect(glass, 239, 9, 2, 7);
  a.rect(shade, 232, 47, 17, 14);
  a.rect(glass, 234, 47, 8, 14);
  for (let i = 0; i < 8; i++) {
    const y = 13 + i * 5;
    a.rect(shade, 232, y, 17);
    a.rect(shade, 233, y + 1, 15, 2);
    a.rect(shade, 234, y + 3, 13, 2);
    a.rect(glass, 234, y + 1, 8, 2);
    a.rect(glass, 235, y + 3, 7, 2);
    a.rect(ice, 234, y + 1, 8);
    a.rect(jade, 243, y + 1, 4);
  }
  a.rect(shade, 237, 51, 7, 7);
  a.rect(yellow, 239, 53, 3, 3);
}

function alps(a) {
  ridge(a, 0xa6b2cc, [[5,45],[65,31],[96,46],[136,29],[169,48],[201,22],[234,50],[286,19],[307,31],[320,25]]);
  ridge(a, 0x657eaf, [[146,61],[196,40],[218,24],[232,6],[239,4],[251,21],[259,38],[301,56]]);
  ridge(a, 0x374f83, [[206,53],[224,31],[239,4],[253,24],[271,44],[303,57]]);
  ridge(a, 0xffd9bb, [[170,56],[218,24],[232,6],[239,4]]);
  ridge(a, 0xf49e90, [[180,54],[216,32],[222,22],[223,31],[228,22],[229,34],[231,28]]);
  ridge(a, 0x657eaf, [[188,59],[216,42],[224,31],[225,44],[232,26],[233,37],[235,31]]);
  ridge(a, 0x374f83, [[188,64],[221,48],[240,25],[266,49],[314,61]]);
  a.rect(0xffebe2, 231, 7, 7);
  a.rect(0xffebe2, 230, 9, 5);
  a.rect(0xd9bed1, 258, 32, 20);
  a.rect(0xd9bed1, 254, 34, 33);
}

function horizon(name, landmark) {
  const a = new Grid(320, 70);
  const [far, mid, near, forest] = name === 'alps'
    ? [0xf0ccd1, 0x9588ac, 0x486389, 0x2b4562]
    : [0xd1e9df, 0x96d3c1, 0x57b0a0, 0x277676];
  ridge(a, far, [[0,29],[26,37],[47,32],[79,47],[123,31],[150,38],[170,32],[217,43],[264,38],[296,31],[320,36]], 4);
  ridge(a, mid, [[0,40],[26,45],[57,33],[99,50],[136,41],[145,44],[162,38],[209,47],[246,33],[276,46],[320,34]], 3);
  landmark(a);
  ridge(a, near, [[0,50],[36,55],[68,44],[105,56],[146,49],[180,55],[205,48],[226,53],[243,49],[274,55],[306,42],[320,45]], 3);
  ridge(a, forest, [[0,60],[47,61],[101,54],[139,61],[162,56],[192,63],[229,54],[247,58],[271,55],[288,57],[320,49]]);
  for (const [x, y] of [[73,50],[82,53],[92,49],[119,55],[141,48],[184,53],[210,50],[252,51],[260,47],[282,49],[290,48],[312,39],[318,45]]) {
    for (let i = 0; i < 5; i++) a.rect(forest, x - i, y + 2 * i, 2 * i + 1, 2);
    a.rect(forest, x, y + 9, 1, 5);
  }
  a.rect(0xa9cf76, 0, 64, 320, 6);
  a.rect(0x4f9d77, 0, 68, 320, 2);
  for (const x of [12,67,89,130,158,212,247,287,310]) {
    a.rect(0x4f9d77, x, 66, 6);
    a.rect(0x4f9d77, x + 4, 65, 3);
  }
  return a;
}

const sprites = { jet: airliner(true), tower: controlTower(), terminal: terminal(), windsock: sock(), cloud: cloud(), sun: disc(), moon: disc(true) };

function wallpaper(landscape, sunX) {
  const a = new Grid(320, 180, sky);
  a.stamp(sprites.sun, sunX, 93);
  for (const [x, y] of [[17,65],[63,38],[112,84],[208,51],[276,36],[287,110]]) a.stamp(sprites.cloud, x, y);
  a.stamp(landscape, 0, 100);
  a.stamp(sprites.terminal, 0, 154);
  a.stamp(sprites.tower, 27, 118);
  a.stamp(sprites.windsock, 281, 148);
  a.stamp(airliner(false), 114, 52);
  a.rect(ink, 0, 170, 320, 10);
  for (let x = 6; x < 320; x += 23) {
    a.rect(yellow, x, 169, 2);
    a.rect(white, x, 174, 12);
  }
  a.rect(yellow, 0, 178, 320);
  return a;
}

for (const [name, draw, sunX] of [['fuji', fuji, 259], ['taipei', taipei, 248], ['alps', alps, 202]]) {
  const landscape = horizon(name, draw);
  sprites[name + '-sky'] = landscape;
  const poster = wallpaper(landscape, sunX);
  await poster.image(6).webp({ lossless: true }).toFile(new URL(name + '.webp', art).pathname);
  if (name === 'fuji') {
    // Only the project preview carries the wordmark, leaving the desktop wallpaper clear.
    let left = 161 - wordmark.reduce((sum, glyph) => sum + glyph.width + 1, 0);
    for (const { blocks, width } of wordmark) {
      for (const [x,y,w,h] of blocks) poster.rect(ink, left + 2 * x, 15 + 2 * y, w * 2, h * 2);
      left += (width + 1) * 2;
    }
    const preview = await poster.image(4).webp({ lossless: true }).toBuffer();
    await writeFile(new URL('preview.webp', art), preview);
  }
}
for (const [name, sprite] of Object.entries(sprites)) {
  await sprite.image().png({ palette: true }).toFile(new URL(name + '.png', art).pathname);
}
