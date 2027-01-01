import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIMITED_ITEMS } from '../src/data/limited-items';
import limitedPhotos from '../src/data/limited-photos.json';
import { limitedPhoto } from '../src/lib/shrine-map-state';
import { shrineBySlug } from '../src/data/shrines';
import { currentItems, isOfficialSource, japanToday, limitedStatus, periodText } from '../src/lib/limited-items';

describe('limited item status', () => {
  const ranged = { start: '2027-01-01', end: '2027-01-15' };
  it('follows the period day by day', () => {
    expect(limitedStatus(ranged, '2026-12-25')).toEqual({ state: 'upcoming', label: '7 天後開始' });
    expect(limitedStatus(ranged, '2026-12-31').label).toBe('明天開始');
    expect(limitedStatus(ranged, '2027-01-01')).toEqual({ state: 'active', label: '授與中' });
    expect(limitedStatus(ranged, '2027-01-12').label).toBe('剩 3 天');
    expect(limitedStatus(ranged, '2027-01-15').label).toBe('今天最後一天');
    expect(limitedStatus(ranged, '2027-01-16').state).toBe('ended');
  });

  it('retires open-ended items on their own', () => {
    expect(limitedStatus({ start: '2026-12-05' }, '2027-02-03').state).toBe('active');
    expect(limitedStatus({ start: '2026-12-05' }, '2027-02-04').state).toBe('ended');
    expect(periodText({ start: '2026-12-05' })).toBe('12/5 起，送完為止');
  });

  it('treats an undated end as a single day only for festivals', () => {
    const event = { type: 'festival', start: '2027-01-03' };
    expect(periodText(event)).toBe('1/3');
    expect(limitedStatus(event, event.start)).toEqual({ state: 'active', label: '就是今天' });
    expect(currentItems([event], '2027-01-04')).toEqual([]);
    const multi = { ...event, end: '2027-01-05' };
    expect(limitedStatus(multi, '2027-01-04').label).toBe('進行中');
    expect(limitedStatus(multi, multi.end).label).toBe('今天最後一天');
  });

  it('uses the date in Japan and lists what can be received first', () => {
    expect(japanToday(new Date('2026-12-31T15:30:00Z'))).toBe('2027-01-01');
    const soon = { start: '2027-02-01', end: '2027-02-03' };
    const open = { start: '2027-01-01' };
    const gone = { start: '2026-11-01', end: '2026-11-30' };
    expect(currentItems([soon, gone, open, ranged], '2027-01-05').map((x) => x.item)).toEqual([ranged, open, soon]);
  });
});

describe('limited items data', () => {
  it('is well-formed, sourced and points at real places', () => {
    expect(new Set(LIMITED_ITEMS.map((i) => i.id)).size).toBe(LIMITED_ITEMS.length);
    for (const item of LIMITED_ITEMS) {
      expect(shrineBySlug(item.place), `${item.id} place`).toBeTruthy();
      for (const date of [item.start, item.end ?? item.start, item.checkedAt]) {
        expect(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10), item.id).toBe(date);
      }
      expect((item.end ?? item.start) >= item.start, `${item.id} end`).toBe(true);
      expect(item.sourceUrl, item.id).toMatch(/^https:\/\//);
      if (item.title.includes('御朱印帳')) expect(item.type, `${item.id} 是御朱印帳，type 請填 goshuincho`).toBe('goshuincho');
      expect([...item.summary].length, `${item.id} summary`).toBeLessThanOrEqual(40);
    }
  });
});

it('tells the shrine\'s own notice from a news site', () => {
  const place = { officialUrl: 'https://www.sumiyoshitaisha.net/' };
  expect(isOfficialSource({ sourceUrl: 'https://sumiyoshitaisha.net/news', sourceName: '住吉大社' }, place)).toBe(true);
  expect(isOfficialSource({ sourceUrl: 'https://www.instagram.com/p/x/', sourceName: '根津神社公式' }, {})).toBe(true);
  expect(isOfficialSource({ sourceUrl: 'https://miyoca.jp/x', sourceName: 'みよか' }, place)).toBe(false);
});

it('credits every goods photo', () => {
  for (const [id, photo] of Object.entries(limitedPhotos as Record<string, { author: string; license: string }>)) {
    expect(LIMITED_ITEMS.some((i) => i.id === id), id).toBe(true);
    expect(existsSync(`public${limitedPhoto(id)}`), id).toBe(true);
    expect(photo.author && photo.license, id).toBeTruthy();
  }
});
