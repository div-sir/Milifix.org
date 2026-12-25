import { describe, expect, it } from 'vitest';
import { fromSnapshot, loadShareRecord, saveShareRecord, sharedIdFrom, shareUrl, toSnapshot } from '../public/meridiel/app/share-client.js';
import { parseShareRequest } from '../src/lib/meridiel-share.js';

const TPE = { code: 'TPE', city: 'Taipei', country: 'Taiwan', cc: 'tw', lat: 25.077712, lng: 121.232822, name: 'Taoyuan' };
const NRT = { code: 'NRT', city: 'Tokyo', country: 'Japan', cc: 'jp', lat: 35.772, lng: 140.3929, name: 'Narita' };
const full = {
  id: 'x1', date: '2025-03-14', o: 'TPE', d: 'NRT', airline: 'China Airlines', craft: 'A350', seat: '32A',
  flightNo: 'CI 100', reg: 'B-18901', notes: 'honeymoon', photo: 'data:image/jpeg;base64,AAAA',
  from: TPE, to: NRT, km: 2180, miles: 1355, dur: 195, year: 2025,
};

describe('share links in the browser', () => {
  it('reads share ids from the pretty path and the query fallback', () => {
    expect(sharedIdFrom({ pathname: '/meridiel/s/abcdefgh23', search: '' })).toBe('abcdefgh23');
    expect(sharedIdFrom({ pathname: '/meridiel/s/abcdefgh23/', search: '' })).toBe('abcdefgh23');
    expect(sharedIdFrom({ pathname: '/meridiel/', search: '?s=abcdefgh23' })).toBe('abcdefgh23');
    expect(sharedIdFrom({ pathname: '/meridiel/', search: '' })).toBeNull();
    expect(sharedIdFrom({ pathname: '/meridiel/s/../../etc', search: '' })).toBeNull();
    expect(sharedIdFrom({ pathname: '/meridiel/', search: '?s=ABCDEFGH23' })).toBeNull();
    expect(shareUrl('abcdefgh23', 'https://milifix.com')).toBe('https://milifix.com/meridiel/s/abcdefgh23');
  });

  it('sends only routes, months and airlines, in a shape the server accepts', () => {
    const snap = toSnapshot([full, { ...full, airline: 'Personal', date: '2024-08-01' }]);
    expect(snap).toEqual([
      { month: '2024-08', from: { code: 'TPE', city: 'Taipei', country: 'Taiwan', cc: 'tw', lat: 25.0777, lng: 121.2328 }, to: expect.objectContaining({ code: 'NRT' }) },
      { month: '2025-03', airline: 'China Airlines', from: expect.objectContaining({ code: 'TPE' }), to: expect.objectContaining({ code: 'NRT' }) },
    ]);
    const text = JSON.stringify(snap);
    for (const secret of ['32A', 'CI 100', 'B-18901', 'honeymoon', 'base64', '2025-03-14', 'Taoyuan']) expect(text).not.toContain(secret);
    expect(parseShareRequest({ action: 'create', owner: 'f'.repeat(32), name: 'Me', flights: snap }).success).toBe(true);
  });

  it('skips flights without usable coordinates or dates', () => {
    expect(toSnapshot([{ ...full, from: { ...TPE, lat: NaN } }, { ...full, date: '' }])).toEqual([]);
  });

  it('rebuilds app flights from a snapshot', () => {
    const [f] = fromSnapshot({ flights: toSnapshot([full]) }, { distKm: () => 2180, durMin: () => 195 });
    expect(f).toMatchObject({ date: '2025-03', year: 2025, o: 'TPE', d: 'NRT', airline: 'China Airlines', seat: '—', km: 2180, miles: 1355, dur: 195 });
  });

  it('keeps the owner secret only when it is well formed', () => {
    const data = new Map<string, string>();
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
    saveShareRecord(storage, { id: 'abcdefgh23', owner: 'a'.repeat(32), name: 'Me' });
    expect(loadShareRecord(storage)).toEqual({ id: 'abcdefgh23', owner: 'a'.repeat(32), name: 'Me' });
    data.set('fa-share', JSON.stringify({ id: 'abcdefgh23', owner: 'nope' }));
    expect(loadShareRecord(storage)).toBeNull();
    saveShareRecord(storage, null);
    expect(data.has('fa-share')).toBe(false);
  });
});
