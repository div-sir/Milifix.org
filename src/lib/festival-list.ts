// 「祭典・限定日曆」的資料：常設祭典（festivals.ts）＋公告的活動與限定御守／御朱印（limited-items.ts）。
import { LIMITED_TYPE_LABELS } from '../data/limited-items';
import type { LimitedType } from '../data/limited-items';
import { CITY_LABELS } from '../data/shrines';
import { shrinePath } from '../i18n/routes';
import { shrineContent, shrineText } from '../i18n/shrine';
import type { Lang } from '../i18n/types';
import { addDays, dateText, ruleDates } from './festivals';
import type { CalendarEvent, Occurrence } from './festivals';
import { OPEN_ENDED_DAYS, limitedStatus, yenText } from './limited-items';

const SITE = 'https://milifix.com';
/** 往後列這麼多天，涵蓋完整一年 */
const HORIZON_DAYS = 370;

function occurrences(today: string, lang: Lang): Occurrence[] {
  const { limited, festivals } = shrineContent(lang);
  const announced: Occurrence[] = limited.filter((i) => i.type === 'festival').map((i) => ({
    id: i.id,
    place: i.place,
    title: i.title,
    summary: i.summary,
    start: i.start,
    end: i.end ?? i.start,
    announced: true,
    sourceUrl: i.sourceUrl,
    sourceName: i.sourceName,
  }));
  // 同一間、同一天開始的，以公告為準
  const taken = new Set(announced.map((o) => `${o.place} ${o.start}`));
  const year = Number(today.slice(0, 4));
  const regular = festivals.flatMap(({ rule, id, ...f }) =>
    [year - 1, year, year + 1, year + 2].map((y): Occurrence => ({
      id: `${id}-${y}`,
      place: f.place,
      title: f.title,
      titleJa: f.titleJa,
      summary: f.summary,
      ...ruleDates(rule, y),
      announced: false,
      sourceUrl: f.sourceUrl,
      sourceName: f.sourceName,
    })),
  ).filter((o) => !taken.has(`${o.place} ${o.start}`));
  const last = addDays(today, HORIZON_DAYS);
  return [...announced, ...regular]
    .filter((o) => o.end >= today && o.start <= last)
    .sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
}

export interface TimelineEvent extends CalendarEvent {
  type: LimitedType;
  typeLabel: string;
  city: string;
  cityLabel: string;
  /** 公告沒寫結束日（送完為止）；end 只是開始當天 */
  openEnded: boolean;
  /** 給人看的日期 */
  when: string;
  /** 御守、御朱印的金額；祭典沒有 */
  price?: string;
  priceYen?: number;
}

function withPlace(o: Occurrence, lang: Lang, extra: Partial<TimelineEvent> = {}): TimelineEvent {
  const t = shrineText(lang);
  const s = shrineContent(lang).bySlug.get(o.place);
  if (!s) throw new Error(`${o.id} 的 place 不存在：${o.place}`);
  return {
    ...o,
    type: 'festival',
    typeLabel: t(LIMITED_TYPE_LABELS.festival),
    city: s.city,
    cityLabel: t(CITY_LABELS[s.city]),
    placeName: s.nameZh,
    location: `${s.nameJa}, ${s.lat},${s.lng}`,
    url: `${SITE}${shrinePath(lang, s.slug)}`,
    openEnded: false,
    when: dateText(o.start, o.end, t),
    ...extra,
  };
}

export const festivalTimeline = (today: string, lang: Lang = 'zh'): TimelineEvent[] =>
  occurrences(today, lang).map((o) => withPlace(o, lang));

/** 限定御守、御朱印、御朱印帳 */
function goodsTimeline(today: string, lang: Lang): TimelineEvent[] {
  const t = shrineText(lang);
  return shrineContent(lang).limited.filter((i) => i.type !== 'festival' && limitedStatus(i, today).state !== 'ended').map((i) => {
    const when = i.end ? dateText(i.start, i.end, t) : t('{0}起，送完為止', dateText(i.start, i.start, t));
    const price = i.priceYen ? t('初穗料 {0}', yenText(i.priceYen)) : t('金額以現場為準');
    return withPlace(
      { ...i, end: i.end ?? i.start, announced: true },
      lang,
      { type: i.type, typeLabel: t(LIMITED_TYPE_LABELS[i.type]), openEnded: !i.end, until: i.end ? undefined : addDays(i.start, OPEN_ENDED_DAYS), when, price, priceYen: i.priceYen, details: i.end ? price : t('{0}。{1}', price, when) },
    );
  });
}

export const fullTimeline = (today: string, lang: Lang = 'zh'): TimelineEvent[] =>
  [...festivalTimeline(today, lang), ...goodsTimeline(today, lang)].sort(
    (a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end),
  );

/** 繁中沿用原本的網址，先前訂閱的人不受影響 */
export const calendarPath = (id: string, lang: Lang = 'zh'): string =>
  `/shrine-map/calendar/${lang === 'zh' ? '' : `${lang}/`}${id}.ics`;
/** 訂閱用的行事曆檔名：全部，或單一地區 */
export const feedId = (city: string): string => (city === 'all' ? 'festivals' : `festivals-${city}`);
