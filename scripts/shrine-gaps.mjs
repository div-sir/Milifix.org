// 列出神社地圖還缺的資料（照片、金額、期限），給負責補資料的人當待辦清單。
//   npm run list:shrine-gaps
import { readFile } from 'node:fs/promises';
import { FESTIVALS } from '../src/data/festivals.ts';
import { LIMITED_ITEMS, LIMITED_TYPE_LABELS } from '../src/data/limited-items.ts';
import { OMAMORI } from '../src/data/omamori.ts';
import { RECOMMENDED, SHRINES, shrineBySlug } from '../src/data/shrines.ts';
import { SHRINE_CRESTS } from '../src/data/shrine-crests.ts';
import { japanToday, limitedStatus } from '../src/lib/limited-items.ts';

const json = async (name) => JSON.parse(await readFile(new URL(`../src/data/${name}`, import.meta.url), 'utf8'));
const [en, ja] = await Promise.all(['en', 'ja'].map((lang) => json(`../i18n/shrine/data.${lang}.json`)));
const [photos, omamoriPhotos, limitedPhotos] = await Promise.all(['shrine', 'omamori', 'limited'].map((name) => json(`${name}-photos.json`)));

const at = (slug) => shrineBySlug(slug)?.nameZh ?? slug;
const print = (title, rows) => console.log(`\n${title}（${rows.length}）\n${rows.map((r) => `  - ${r}`).join('\n') || '  都齊了'}`);

const today = japanToday();
const goods = LIMITED_ITEMS.filter((i) => i.type !== 'festival' && limitedStatus(i, today).state !== 'ended');
const line = (i) => `${LIMITED_TYPE_LABELS[i.type]}｜${i.title}（${at(i.place)}）${i.id}\n    ${i.sourceUrl}`;

const listed = new Set([...goods, ...OMAMORI].map((x) => x.place));
const todo = SHRINES.filter((s) => !listed.has(s.slug));
const hot = new Set(RECOMMENDED);
print('還沒整理商品的地點（推薦的在前）', [...todo].sort((a, b) => hot.has(b.slug) - hot.has(a.slug)).map((s) => `${hot.has(s.slug) ? '★ ' : ''}${s.nameZh}（${s.slug}）${s.officialUrl ?? ''}`));
print('限定品缺金額 priceYen', goods.filter((i) => !i.priceYen).map(line));
print('限定品缺結束日 end（公告只寫送完為止就不用補）', goods.filter((i) => !i.end).map(line));
print('限定品缺照片 photoFile（沒有就顯示神社照片）', goods.filter((i) => !limitedPhotos[i.id]).map(line));
print('常設御守缺金額 priceYen', OMAMORI.filter((o) => !o.priceYen).map((o) => `${o.name}（${at(o.place)}）${o.id}`));
print('常設御守缺照片 photoFile', OMAMORI.filter((o) => !omamoriPhotos[o.id]).map((o) => `${o.name}（${at(o.place)}）${o.id}`));
print('地點缺照片', SHRINES.filter((s) => !photos[s.slug]).map((s) => `${s.nameZh}（${s.slug}）`));
// 有日文名稱的（名稱、御守、祭典）日文頁直接用日文名稱，不必另外翻
const texts = [
  ...SHRINES.flatMap((s) => [[s.nameZh, s.nameJa], ...[s.area, s.nearestStation, s.walkFrom, s.whyGo, ...s.highlights, s.note].map((text) => [text])]),
  ...goods.concat(LIMITED_ITEMS.filter((i) => i.type === 'festival')).flatMap((i) => [[i.title], [i.summary], [i.sourceName]]),
  ...OMAMORI.flatMap((o) => [[o.name, o.nameJa], [o.wish]]),
  ...FESTIVALS.flatMap((f) => [[f.title, f.titleJa], [f.summary], [f.sourceName]]),
  ...Object.values(SHRINE_CRESTS).map((c) => [c.name]),
].filter(([text]) => text);
print('缺英文翻譯（加到 src/i18n/shrine/data.en.json）', [...new Set(texts.filter(([text]) => !en[text]).map(([text]) => text))]);
print('缺日文翻譯（加到 src/i18n/shrine/data.ja.json）', [...new Set(texts.filter(([text, name]) => !name && !ja[text]).map(([text]) => text))]);
for (const type of ['omamori', 'goshuin', 'goshuincho'])
  if (!goods.some((i) => i.type === type)) console.log(`\n目前沒有任何進行中的限定${LIMITED_TYPE_LABELS[type]}，請找新的公告。`);
