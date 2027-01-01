#!/usr/bin/env node
/**
 * 替還沒有照片的神社／寺廟抓一張可自由使用的照片（Wikimedia Commons）。
 *
 *   npm run fetch:shrine-photos            # 只補缺的
 *   npm run fetch:shrine-photos -- SLUG    # 重抓指定的
 *
 * 新增地點後執行一次即可。用 nameJa 找日文維基條目的代表圖；同名神社很多，
 * 找不到或找錯時，在下面 TITLES 指定條目，或在 FILES 直接指定 Commons 檔名。
 * 沒有照片的地點介面會改用圖示，不會壞掉。
 *
 * src/data/omamori.ts 與 limited-items.ts 填了 photoFile 的商品也會一起抓（SLUG 可填商品的 id）；
 * src/data/shrine-crests.ts 的紋章也是（填 crest:SLUG）。
 *
 * 作者與授權寫進 src/data/shrine-photos.json、omamori-photos.json 與 limited-photos.json，介面一定會標示（CC 授權要求）。
 * 另外會列出座標與維基相差 300 公尺以上的地點，方便檢查有沒有標錯。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { SHRINES } from '../src/data/shrines.ts';
import { SHRINE_CRESTS } from '../src/data/shrine-crests.ts';
import { LIMITED_ITEMS } from '../src/data/limited-items.ts';
import { OMAMORI } from '../src/data/omamori.ts';

const TITLES = {
  'hie-jinja': '日枝神社 (千代田区)',
  'atago-jinja': '愛宕神社 (東京都港区)',
  'imamiya-jinja-kyoto': '今宮神社 (京都市)',
  'toyokuni-jinja-osaka': '豊國神社 (大阪市)',
  'nogi-jinja': '乃木神社 (東京都港区)',
  'suitengu-tokyo': '水天宮 (東京都中央区)',
  'goryo-jinja-osaka': '御霊神社 (大阪市)',
  'gojo-tenjinja': '五條天神社 (台東区)',
  'akagi-jinja': '赤城神社 (新宿区)',
  'ikune-jinja': '生根神社 (大阪市住吉区)',
  'hasedera-kamakura': '長谷寺 (鎌倉市)',
  'rinnoji-nikko': '輪王寺',
  'osu-kannon': '宝生院',
  'wakamiya-hachimansha': '若宮八幡社 (名古屋市中区)',
  'shiroyama-hachimangu': '城山八幡宮 (名古屋市)',
  'himuro-jinja': '氷室神社 (奈良市)',
  'kobe-kitano-tenman': '北野天満神社 (神戸市)',
  'nagata-jinja': '長田神社 (神戸市)',
  'daishoin': '大聖院 (宮島)',
  'kushida-jinja': '櫛田神社 (福岡市)',
  'sumiyoshi-fukuoka': '住吉神社 (福岡市)',
  'sapporo-fushimi-inari': '伏見稲荷神社 (札幌市)',
  'miyoshi-jinja-sapporo': '三吉神社 (札幌市)',
  'sapporo-suwa': '諏訪神社 (札幌市)',
  'iyahiko-sapporo': '弥彦神社 (札幌市)',
  'sumiyoshi-otaru': '住吉神社 (小樽市)',
  'nagasaki-suwa-jinja': '鎮西大社諏訪神社',
  'wakamiya-inari-nagasaki': '若宮稲荷神社 (長崎市)',
  'kasuga-oita': '春日神社 (大分市)',
  'nagahama-hachimangu': '長浜八幡宮',
  'kogane-jinja-gifu': '金神社 (岐阜市)',
  'hie-takayama': '日枝神社 (高山市)',
  'kanbara-niigata': '蒲原神社 (新潟市)',
  'suwa-shibata': '諏訪神社 (新発田市)',
};
/** slug → Commons 檔名（不含 File:） */
const FILES = {
  'nikko-futarasan-chugushi': 'Nikko Futarasan Chugushi Shrine.jpg',
  'niigata-gokoku': 'Niigata Gokoku Shrine 20070815.png',
  'suwa-shibata': 'Shibata SuwaShrine March2020.jpg',
};
/** 條目代表圖拍的不是這一間，不自動採用；要補請在 FILES 指定。 */
const WRONG = new Set(['musashino-reiwa-jinja', 'nihonbashi-hie-jinja']);

const HEADERS = { 'User-Agent': 'shrine-map-build/1.0 (static site image fetch)' };
/** 條目代表圖若離現有座標太遠，多半是同名的另一間，不採用。 */
const SAME_PLACE_KM = 3;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public/shrine-map/photos');
const metaFile = path.join(root, 'src/data/shrine-photos.json');
const readMeta = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {});
const meta = readMeta(metaFile);
/** 商品照：常設御守是直式，限定品放在橫式卡片右側 */
const goods = [
  { dir: 'omamori', items: OMAMORI, size: [480, 640] },
  { dir: 'limited', items: LIMITED_ITEMS, size: [640, 480] },
].map((g) => {
  const file = path.join(root, `src/data/${g.dir}-photos.json`);
  return { ...g, file, meta: readMeta(file) };
});
const crestDir = path.join(root, 'public/shrine-map/crests');
const crestMetaFile = path.join(root, 'src/data/shrine-crest-credits.json');
const crestMeta = readMeta(crestMetaFile);
mkdirSync(crestDir, { recursive: true });
for (const dir of ['thumb', ...goods.map((g) => g.dir)]) mkdirSync(path.join(outDir, dir), { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** 被限流時照對方給的 Retry-After 等待；連線卡住 60 秒就放棄重試。 */
async function get(url, maxMinutes = 30) {
  const deadline = Date.now() + maxMinutes * 60_000;
  let reason = '';
  while (Date.now() < deadline) {
    let wait = 10;
    try {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(60_000) });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      reason = `HTTP ${res.status}`;
      if (res.status !== 429 && res.status !== 503) break;
      wait = Number(res.headers.get('retry-after')) || 10;
      if (wait > 60) console.log(`對方要求等 ${wait} 秒：${new URL(url).host}`);
    } catch (error) {
      reason = String(error.cause ?? error);
    }
    await sleep(wait * 1000 + 1000);
  }
  throw new Error(`抓不到 ${url}：${reason}`);
}
const api = async (host, params) => {
  const query = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', ...params });
  return JSON.parse(await get(`https://${host}/w/api.php?${query}`)).query;
};
const batches = (list, size) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
/** 縮圖改走 upload.wikimedia.org，與原圖同一個主機。 */
const thumbUrl = (image) => {
  const url = new URL(image.thumburl);
  return `https://upload.wikimedia.org${url.pathname}`;
};
const plain = (html) =>
  (html ?? '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&(nbsp|#160);/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const only = process.argv.slice(2);
const todo = SHRINES.filter((s) => (only.length ? only.includes(s.slug) : !meta[s.slug]));
const goodsTodo = goods.flatMap((g) =>
  g.items.filter((o) => o.photoFile && (only.length ? only.includes(o.id) : !g.meta[o.id])).map((item) => ({ ...item, group: g })),
);
const crestTodo = Object.entries(SHRINE_CRESTS).filter(([slug]) =>
  only.length ? only.includes(`crest:${slug}`) : !crestMeta[slug],
);
const files = new Map(todo.filter((s) => FILES[s.slug]).map((s) => [s.slug, FILES[s.slug]]));

const titleOf = (s) => TITLES[s.slug] ?? s.nameJa.replace(/（.*/, '');
for (const group of batches(todo, 45)) {
  const { pages, normalized = [], redirects = [] } = await api('ja.wikipedia.org', {
    titles: group.map(titleOf).join('|'),
    prop: 'pageimages|coordinates',
    piprop: 'name',
    pilimit: '50',
    colimit: 'max',
    redirects: '1',
  });
  const follow = (title) => {
    for (const step of [normalized, redirects]) title = step.find((x) => x.from === title)?.to ?? title;
    return title;
  };
  for (const s of group) {
    const page = pages.find((p) => p.title === follow(titleOf(s)));
    const at = page?.coordinates?.[0];
    const km = at ? Math.hypot((at.lat - s.lat) * 111, (at.lon - s.lng) * 91) : null;
    if (km > 0.3) console.log(`座標請確認：${s.slug} 與維基差 ${km.toFixed(1)} 公里（維基 ${at.lat}, ${at.lon}）`);
    if (page?.pageimage && km !== null && km < SAME_PLACE_KM && !files.has(s.slug) && !WRONG.has(s.slug)) files.set(s.slug, page.pageimage);
  }
}

const info = new Map();
for (const group of batches([...new Set([...files.values(), ...goodsTodo.map((o) => o.photoFile), ...crestTodo.map(([, c]) => c.file)])], 45)) {
  const { pages, normalized = [] } = await api('commons.wikimedia.org', {
    titles: group.map((f) => `File:${f}`).join('|'),
    prop: 'imageinfo',
    iiprop: 'url|user|extmetadata',
    iiurlwidth: '960',
    iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl',
  });
  for (const file of group) {
    const title = normalized.find((x) => x.from === `File:${file}`)?.to ?? `File:${file}`;
    const image = pages.find((p) => p.title === title)?.imageinfo?.[0];
    if (image) info.set(file, image);
  }
}

/** 下載並回傳圖片與授權標示；不能用或抓不到就回傳 null。 */
async function fetchPhoto(slug, file) {
  const image = info.get(file);
  const license = plain(image?.extmetadata?.LicenseShortName?.value);
  // 不在 Commons、或授權不明的一律不用
  if (!/^(CC|Public domain|PD|Attribution|GFDL|Copyrighted free use)/i.test(license)) {
    console.log(`略過 ${slug}：${file}（授權：${license || '查無'}）`);
    return null;
  }
  // 一張抓不到就跳過，下次再補，不要讓其他間一起停住
  const body = await get(thumbUrl(image), 15).catch((error) => console.log(`跳過 ${slug}：${error.message}`));
  if (!body) return null;
  await sleep(700);
  return {
    source: sharp(body).rotate(),
    credit: {
      author: plain(image.extmetadata.Artist?.value).slice(0, 60) || image.user,
      license,
      licenseUrl: (image.extmetadata.LicenseUrl?.value ?? '').replace(/^http:/, 'https:') || null,
      source: image.descriptionurl,
    },
  };
}

for (const [slug, file] of files) {
  const photo = await fetchPhoto(slug, file);
  if (!photo) continue;
  const { source } = photo;
  const crop = { fit: 'cover', position: 'attention' };
  await source.clone().resize(800, 500, crop).webp({ quality: 70 }).toFile(path.join(outDir, `${slug}.webp`));
  await source.clone().resize(128, 128, crop).webp({ quality: 72 }).toFile(path.join(outDir, 'thumb', `${slug}.webp`));
  meta[slug] = photo.credit;
  const sorted = Object.fromEntries(SHRINES.filter((s) => meta[s.slug]).map((s) => [s.slug, meta[s.slug]]));
  writeFileSync(metaFile, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`✓ ${slug}`);
}
// 紋章只留形狀（深色處＝不透明），顏色與濃淡由 CSS 決定
for (const [slug, crest] of crestTodo) {
  const photo = await fetchPhoto(`crest:${slug}`, crest.file);
  if (!photo) continue;
  const flat = await photo.source.flatten({ background: '#fff' }).grayscale().toColourspace('b-w').png().toBuffer();
  const [corner] = await sharp(flat).extract({ left: 2, top: 2, width: 1, height: 1 }).raw().toBuffer();
  // 角落是深色代表黑底白圖；統一轉成「圖案亮、底色暗」當透明度
  const shape = corner < 128 ? sharp(flat) : sharp(flat).negate();
  const alpha = await shape
    .normalise()
    .resize(480, 480, { fit: 'contain', background: '#000' })
    .toColourspace('b-w')
    .raw()
    .toBuffer();
  await sharp({ create: { width: 480, height: 480, channels: 3, background: '#000' } })
    .joinChannel(alpha, { raw: { width: 480, height: 480, channels: 1 } })
    .webp({ quality: 60, alphaQuality: 80 })
    .toFile(path.join(crestDir, `${slug}.webp`));
  crestMeta[slug] = photo.credit;
  const sorted = Object.fromEntries(Object.keys(SHRINE_CRESTS).filter((s) => crestMeta[s]).map((s) => [s, crestMeta[s]]));
  writeFileSync(crestMetaFile, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`✓ 紋章 ${slug}`);
}
for (const { id, photoFile, group } of goodsTodo) {
  const photo = await fetchPhoto(id, photoFile);
  if (!photo) continue;
  await photo.source
    .resize(...group.size, { fit: 'cover', position: 'centre' })
    .webp({ quality: 74 })
    .toFile(path.join(outDir, group.dir, `${id}.webp`));
  group.meta[id] = photo.credit;
  const sorted = Object.fromEntries(group.items.filter((o) => group.meta[o.id]).map((o) => [o.id, group.meta[o.id]]));
  writeFileSync(group.file, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`✓ 商品 ${id}`);
}
const missing = SHRINES.filter((s) => !meta[s.slug]).map((s) => s.slug);
console.log(`完成：${SHRINES.length - missing.length}/${SHRINES.length} 間有照片。沒有的：${missing.join('、') || '無'}`);
