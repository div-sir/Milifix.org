// 「祭典・限定日曆」的資料：常設祭典（festivals.ts）＋公告的活動與限定御守／御朱印（limited-items.ts）。
import { FESTIVALS } from '../data/festivals';
import { LIMITED_ITEMS, LIMITED_TYPE_LABELS } from '../data/limited-items';
import type { LimitedType } from '../data/limited-items';
import { CITY_LABELS, shrineBySlug } from '../data/shrines';
import { shrinePath } from '../i18n/routes';
import { addDays, dateText, ruleDates } from './festivals';
import type { CalendarEvent, Occurrence } from './festivals';
import { OPEN_ENDED_DAYS, limitedStatus, yenText } from './limited-items';

const SITE = 'https://milifix.com';
/** 往後列這麼多天，涵蓋完整一年 */
const HORIZON_DAYS = 370;

function occurrences(today: string): Occurrence[] {
  const announced: Occurrence[] = LIMITED_ITEMS.filter((i) => i.type === 'festival').map((i) => ({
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
  const regular = FESTIVALS.flatMap(({ rule, id, ...f }) =>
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
}

function withPlace(o: Occurrence, extra: Partial<TimelineEvent> = {}): TimelineEvent {
  const s = shrineBySlug(o.place);
  if (!s) throw new Error(`${o.id} 的 place 不存在：${o.place}`);
  return {
    ...o,
    type: 'festival',
    typeLabel: LIMITED_TYPE_LABELS.festival,
    city: s.city,
    cityLabel: CITY_LABELS[s.city],
    placeName: s.nameZh,
    location: `${s.nameJa}, ${s.lat},${s.lng}`,
    url: `${SITE}${shrinePath(s.slug)}`,
    openEnded: false,
    when: dateText(o.start, o.end),
    ...extra,
  };
}

export const festivalTimeline = (today: string): TimelineEvent[] => occurrences(today).map((o) => withPlace(o));

/** 限定御守、御朱印、御朱印帳 */
function goodsTimeline(today: string): TimelineEvent[] {
  return LIMITED_ITEMS.filter((i) => i.type !== 'festival' && limitedStatus(i, today).state !== 'ended').map((i) => {
    const when = i.end ? dateText(i.start, i.end) : `${dateText(i.start, i.start)}起，送完為止`;
    const price = i.priceYen ? `初穗料 ${yenText(i.priceYen)}` : '金額以現場為準';
    return withPlace(
      { ...i, end: i.end ?? i.start, announced: true },
      { type: i.type, typeLabel: LIMITED_TYPE_LABELS[i.type], openEnded: !i.end, until: i.end ? undefined : addDays(i.start, OPEN_ENDED_DAYS), when, details: i.end ? price : `${price}。${when}` },
    );
  });
}

export const fullTimeline = (today: string): TimelineEvent[] =>
  [...festivalTimeline(today), ...goodsTimeline(today)].sort(
    (a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end),
  );

export const calendarPath = (id: string): string => `/shrine-map/calendar/${id}.ics`;
/** 訂閱用的行事曆檔名：全部，或單一地區 */
export const feedId = (city: string): string => (city === 'all' ? 'festivals' : `festivals-${city}`);
