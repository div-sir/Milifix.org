// 把常設祭典（festivals.ts）與公告的單次活動（limited-items.ts 的 festival）合成一份時間線。
import { FESTIVALS } from '../data/festivals';
import { LIMITED_ITEMS } from '../data/limited-items';
import { CITY_LABELS, shrineBySlug } from '../data/shrines';
import { shrinePath } from '../i18n/routes';
import { addDays, ruleDates } from './festivals';
import type { CalendarEvent, Occurrence } from './festivals';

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
  city: string;
  cityLabel: string;
}

export function festivalTimeline(today: string): TimelineEvent[] {
  return occurrences(today).map((o) => {
    const s = shrineBySlug(o.place);
    if (!s) throw new Error(`祭典 ${o.id} 的 place 不存在：${o.place}`);
    return {
      ...o,
      city: s.city,
      cityLabel: CITY_LABELS[s.city],
      placeName: s.nameZh,
      location: `${s.nameJa}, ${s.lat},${s.lng}`,
      url: `${SITE}${shrinePath(s.slug)}`,
    };
  });
}

export const calendarPath = (id: string): string => `/shrine-map/calendar/${id}.ics`;
/** 訂閱用的行事曆檔名：全部，或單一地區 */
export const feedId = (city: string): string => (city === 'all' ? 'festivals' : `festivals-${city}`);
