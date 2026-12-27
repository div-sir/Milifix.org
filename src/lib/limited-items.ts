// 期間限定御守／御朱印的狀態判斷。純函式：頁面是靜態產生的，
// 「授與中／已結束」必須在瀏覽器依當天日期計算，否則不重新部署就會過期。

export interface LimitedPeriod {
  /** YYYY-MM-DD（日本日期） */
  start: string;
  /** YYYY-MM-DD；神社只寫「送完為止」時省略 */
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

/** 2027-01-05 → 1/5 */
export const shortDate = (date: string): string => {
  const [, month, day] = date.split('-').map(Number);
  return `${month}/${day}`;
};

/** 1000 → ¥1,000；公告寫「以上」時加上 */
export const yenText = (yen: number, from = false): string => `¥${yen.toLocaleString('en-US')}${from ? ' 以上' : ''}`;

export const periodText = (p: LimitedPeriod): string =>
  p.end ? `${shortDate(p.start)}–${shortDate(p.end)}` : `${shortDate(p.start)} 起，送完為止`;

export function limitedStatus(p: LimitedPeriod, today: string): LimitedStatus {
  const wait = daysBetween(today, p.start);
  if (wait > 0) return { state: 'upcoming', label: wait === 1 ? '明天開始' : `${wait} 天後開始` };
  if (!p.end) {
    return -wait > OPEN_ENDED_DAYS ? { state: 'ended', label: '已結束' } : { state: 'active', label: '授與中' };
  }
  const left = daysBetween(today, p.end);
  if (left < 0) return { state: 'ended', label: '已結束' };
  if (left === 0) return { state: 'active', label: '今天最後一天' };
  return { state: 'active', label: left <= 7 ? `剩 ${left} 天` : '授與中' };
}

/** 去掉已結束的；能領的在前（快結束的優先），接著是即將開始的。 */
export function currentItems<T extends LimitedPeriod>(
  items: T[],
  today: string,
): { item: T; status: LimitedStatus }[] {
  const key = (x: { item: T; status: LimitedStatus }): string =>
    x.status.state === 'active' ? `0${x.item.end ?? '9999'}` : `1${x.item.start}`;
  return items
    .map((item) => ({ item, status: limitedStatus(item, today) }))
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
