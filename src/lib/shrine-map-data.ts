// 神社地圖的公開資料（/shrine-map/data.json）。欄位有變動時，src/lib/shrine-mcp.js 要一起看。
import { CITY_LABELS, KIND_LABELS, LEVEL_LABELS, SHRINES, THEME_LABELS, levelOf } from '../data/shrines';
import { OMAMORI } from '../data/omamori';
import { shrinePath } from '../i18n/routes';
import { fullTimeline } from './festival-list';

const SITE = 'https://milifix.com';

export const shrineMapData = (today: string) => ({
  generatedOn: today,
  places: SHRINES.map((s) => {
    const { level, reason } = levelOf(s);
    return {
      slug: s.slug,
      name: s.nameZh,
      nameJa: s.nameJa,
      reading: s.reading,
      kind: KIND_LABELS[s.kind ?? 'shrine'],
      city: CITY_LABELS[s.city],
      area: s.area,
      lat: s.lat,
      lng: s.lng,
      themes: s.themes.map((t) => THEME_LABELS[t]),
      summary: s.whyGo,
      highlights: s.highlights,
      nearestStation: s.nearestStation,
      walkMinutes: s.walkMinutes,
      stayMinutes: s.stayMinutes,
      difficulty: LEVEL_LABELS[level],
      difficultyReason: reason || null,
      note: s.note ?? null,
      officialUrl: s.officialUrl ?? null,
      url: `${SITE}${shrinePath(s.slug)}`,
      omamori: OMAMORI.filter((o) => o.place === s.slug).map((o) => ({
        name: o.name,
        wish: o.wish,
        priceYen: o.priceYen ?? null,
        priceIsMinimum: o.priceFrom ?? false,
        sourceUrl: o.sourceUrl ?? null,
      })),
    };
  }),
  events: fullTimeline(today).map((e) => ({
    id: e.id,
    type: e.typeLabel,
    title: e.title,
    summary: e.summary,
    slug: e.place,
    place: e.placeName,
    city: e.cityLabel,
    start: e.start,
    /** null：公告只寫送完為止 */
    end: e.openEnded ? null : e.end,
    /** false：依往年慣例推算，不是今年的公告 */
    announced: e.announced,
    price: e.type === 'festival' ? null : (e.details?.split('。')[0] ?? null),
    sourceUrl: e.sourceUrl,
  })),
});

export type ShrineMapData = ReturnType<typeof shrineMapData>;
