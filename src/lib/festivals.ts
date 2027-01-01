// 祭典日期推算與日曆檔（iCalendar）產生。純函式，方便測試。
//
// 常設祭典只存「規則」（每年 7/24、5 月第 3 個週五起 3 天…），日期由程式推算，
// 所以每年不用重填；神社公告的單次活動則直接用公告日期。

import { zhText } from '../i18n/shrine/translate';
import type { Translate } from '../i18n/shrine/translate';
import { shortDate } from './limited-items';

export type FestivalRule =
  /** 固定日期，MM-DD */
  | { from: string; to?: string }
  /** 某月第 nth 個星期幾（0 = 週日），可用 offsetDays 提前或延後開始，連續 days 天 */
  | { month: number; weekday: number; nth: number; offsetDays?: number; days?: number };

export interface Occurrence {
  /** 同時是日曆檔名與網頁錨點 */
  id: string;
  place: string;
  title: string;
  titleJa?: string;
  summary: string;
  start: string;
  /** 最後一天（含） */
  end: string;
  /** 神社已公布這一次的日期；否則是依往年慣例推算 */
  announced: boolean;
  sourceUrl: string;
  sourceName: string;
}

const pad = (n: number): string => String(n).padStart(2, '0');

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function ruleDates(rule: FestivalRule, year: number): { start: string; end: string } {
  if ('from' in rule) {
    const start = `${year}-${rule.from}`;
    const to = rule.to ?? rule.from;
    // 跨年的活動，結束日算隔年
    return { start, end: `${to < rule.from ? year + 1 : year}-${to}` };
  }
  const first = new Date(Date.UTC(year, rule.month - 1, 1)).getUTCDay();
  const day = 1 + ((rule.weekday - first + 7) % 7) + (rule.nth - 1) * 7;
  const anchor = `${year}-${pad(rule.month)}-${pad(day)}`;
  const start = rule.offsetDays ? addDays(anchor, rule.offsetDays) : anchor;
  return { start, end: addDays(start, (rule.days ?? 1) - 1) };
}

export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** 橫條排進互不重疊的列，回傳每條所在的列；bars 要先依 left 排序 */
export function packLanes(bars: { left: number; width: number }[]): number[] {
  const ends: number[] = [];
  return bars.map(({ left, width }) => {
    const free = ends.findIndex((end) => end <= left);
    const lane = free < 0 ? ends.length : free;
    ends[lane] = left + width;
    return lane;
  });
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
export const weekday = (date: string, t: Translate = zhText): string => t(WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]);

/** 7/24（六）–7/25（日） */
export function dateText(start: string, end: string, t: Translate = zhText): string {
  const one = (d: string): string => t('{0}（{1}）', shortDate(d, t), weekday(d, t));
  return start === end ? one(start) : `${one(start)}–${one(end)}`;
}

export function occurrenceStatus(o: { start: string; end: string }, today: string, t: Translate = zhText): string | null {
  if (o.end < today) return null;
  if (o.start <= today) return t(o.end === today ? (o.start === today ? '就是今天' : '今天最後一天') : '進行中');
  const wait = daysBetween(today, o.start);
  return wait === 1 ? t('明天') : t('{0} 天後', wait);
}

// ── 日曆 ──────────────────────────────────────────────────

export interface CalendarEvent extends Occurrence {
  placeName: string;
  location: string;
  /** 御守、御朱印的金額與期限；寫進日曆備註 */
  details?: string;
  /** 沒公布結束日（送完為止）時，日曆先記到這一天 */
  until?: string;
  /** 站上介紹頁的完整網址 */
  url: string;
}

const eventTitle = (e: CalendarEvent, t: Translate): string => `${e.title}｜${e.placeName}${e.until ? t('（送完為止）') : ''}`;
/** 全天活動的結束日不含當天，要加一天 */
const endBefore = (e: CalendarEvent): string => addDays(e.until ?? e.end, 1);
const compact = (date: string): string => date.replaceAll('-', '');

export const eventDescription = (e: CalendarEvent, t: Translate = zhText): string =>
  [
    e.summary,
    ...(e.details ? [e.details] : []),
    ...(e.until ? [t('公告沒寫結束日，日曆先記到 {0}，可能提早送完。', dateText(e.until, e.until, t))] : []),
    t(e.announced ? '日期依公告，出發前請再看官網。' : '日期依往年慣例推算，可能更動，出發前請看官網。'),
    t('介紹：{0}', e.url),
    `${t('日期來源：{0}', e.sourceName)} ${e.sourceUrl}`,
  ].join('\n');

export function googleCalendarUrl(e: CalendarEvent, t: Translate = zhText): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: eventTitle(e, t),
    dates: `${compact(e.start)}/${compact(endBefore(e))}`,
    details: eventDescription(e, t),
    location: e.location,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

const escapeText = (text: string): string =>
  text.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

/** RFC 5545：一行最多 75 bytes，續行以空白開頭；不能切在多位元組字的中間。 */
export function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const out: string[] = [];
  let current = '';
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) {
      out.push(current);
      current = ' ';
      size = 1;
    }
    current += char;
    size += bytes;
  }
  return [...out, current].join('\r\n');
}

/** stamp：YYYY-MM-DD，檔案產生日 */
export function toIcs(events: CalendarEvent[], stamp: string, name?: string, t: Translate = zhText): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//milifix.com//shrine-map//${t.lang.toUpperCase()}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...(name ? [`X-WR-CALNAME:${escapeText(name)}`, 'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D'] : []),
    ...events.flatMap((e) => [
      'BEGIN:VEVENT',
      `UID:${e.id}@milifix.com`,
      `DTSTAMP:${compact(stamp)}T000000Z`,
      `DTSTART;VALUE=DATE:${compact(e.start)}`,
      `DTEND;VALUE=DATE:${compact(endBefore(e))}`,
      `SUMMARY:${escapeText(eventTitle(e, t))}`,
      `DESCRIPTION:${escapeText(eventDescription(e, t))}`,
      `LOCATION:${escapeText(e.location)}`,
      `URL:${e.url}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ];
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}
