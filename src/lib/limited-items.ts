// 期間限定御守／御朱印的狀態判斷。純函式：頁面是靜態產生的，
// 「授與中／已結束」必須在瀏覽器依當天日期計算，否則不重新部署就會過期。

import { zhText } from '../i18n/shrine/translate.ts';
import type { Translate } from '../i18n/shrine/translate.ts';

export interface LimitedPeriod {
  type?: string;
  /** YYYY-MM-DD（日本日期） */
  start: string;
  /** 祭典省略時為單日活動，限定品省略時為送完為止。 */
  end?: string;
}

export interface LimitedStatus {
  state: 'active' | 'upcoming' | 'ended';
  label: string;
}

/** 沒有結束日的品項最多顯示這麼多天，避免早就送完還掛著。 */
export const OPEN_ENDED_DAYS = 60;

const DAY = 86_400_000;
const toTime = (date: string): number => Date.parse(`${date}T00:00:00Z`);
const daysBetween = (from: string, to: string): number => Math.round((toTime(to) - toTime(from)) / DAY);

/** 神社的日期是日本日期；使用者在哪個時區都以日本當天為準。 */
export const japanToday = (now = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo' }).format(now);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthText = (month: number, t: Translate = zhText): string => (t.lang === 'en' ? MONTHS[month - 1] : t('{0} 月', month));
/** 2027-01-05 → 1/5；英文寫 Jan 5，各國才不會把月日看反 */
export const shortDate = (date: string, t: Translate = zhText): string => {
  const [, month, day] = date.split('-').map(Number);
  return t.lang === 'en' ? `${MONTHS[month - 1]} ${day}` : `${month}/${day}`;
};

/** 1000 → ¥1,000；公告寫「以上」時加上 */
export const yenText = (yen: number, from = false, t: Translate = zhText): string => {
  const price = `¥${yen.toLocaleString('en-US')}`;
  return from ? t('{0} 以上', price) : price;
};

const periodEnd = (p: LimitedPeriod) => p.end ?? (p.type === 'festival' ? p.start : undefined);

export const periodText = (p: LimitedPeriod, t: Translate = zhText): string => {
  const end = periodEnd(p);
  if (!end) return t('{0} 起，送完為止', shortDate(p.start, t));
  return end === p.start ? shortDate(p.start, t) : `${shortDate(p.start, t)}–${shortDate(end, t)}`;
};

export function limitedStatus(p: LimitedPeriod, today: string, t: Translate = zhText): LimitedStatus {
  const wait = daysBetween(today, p.start);
  if (wait > 0) return { state: 'upcoming', label: wait === 1 ? t('明天開始') : t('{0} 天後開始', wait) };
  const end = periodEnd(p);
  if (!end) {
    return -wait > OPEN_ENDED_DAYS ? { state: 'ended', label: t('已結束') } : { state: 'active', label: t('授與中') };
  }
  const left = daysBetween(today, end);
  if (left < 0) return { state: 'ended', label: t('已結束') };
  if (p.type === 'festival') {
    return { state: 'active', label: t(left ? '進行中' : wait === 0 ? '就是今天' : '今天最後一天') };
  }
  if (left === 0) return { state: 'active', label: t('今天最後一天') };
  return { state: 'active', label: left <= 7 ? t('剩 {0} 天', left) : t('授與中') };
}

/** 去掉已結束的；能領的在前（快結束的優先），接著是即將開始的。 */
export function currentItems<T extends LimitedPeriod>(
  items: T[],
  today: string,
  t: Translate = zhText,
): { item: T; status: LimitedStatus }[] {
  const key = (x: { item: T; status: LimitedStatus }): string =>
    x.status.state === 'active' ? `0${periodEnd(x.item) ?? '9999'}` : `1${x.item.start}`;
  return items
    .map((item) => ({ item, status: limitedStatus(item, today, t) }))
    .filter((x) => x.status.state !== 'ended')
    .sort((a, b) => key(a).localeCompare(key(b)));
}

/** 出處是不是神社寺廟自己的公告：網域與官網相同，或名稱就寫明官網、公式。 */
export const isOfficialSource = (
  item: { sourceUrl: string; sourceName: string },
  place: { officialUrl?: string },
): boolean => {
  const host = (url: string): string => new URL(url).hostname.replace(/^www\./, '');
  if (place.officialUrl && host(item.sourceUrl) === host(place.officialUrl)) return true;
  return /官網|官方|公式/.test(item.sourceName);
};
