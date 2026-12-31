import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { ATLAS } from '../public/meridiel/app/data.js';
import { defaults, filterLog, highlights, localDate } from '../public/meridiel/app/journal.js';
import { exportBackup, exportCsv, previewBackup } from '../public/meridiel/app/backup.js';
import { analyzeCsv } from '../public/meridiel/app/csv-import.js';

const first = { id: 'a', o: 'TPE', d: 'NRT', date: '2024-02-29', airline: 'EVA Air', flightNo: 'BR 198', updatedAt: 10 };
const next = { ...first, id: 'b', d: 'SFO', date: '2025-01-01', flightNo: 'BR 18', fav: true, updatedAt: 20 };
const removed = { id: 'c', deletedAt: 12, updatedAt: 12 };

describe('Meridiel flight journal', () => {
  const rows = previewBackup(JSON.stringify([first, next]), [], ATLAS).merged;

  it('recovers dates and distances in old logs without changing recorded durations', () => {
    const record = { ...first, dur: 200 };
    const flight = ATLAS.hydrateFlight(record);
    expect(flight).toMatchObject({ year: 2024, dur: 200, miles: rows[0].miles, km: rows[0].km });
    expect(ATLAS.statsFor([first]).miles).toBeGreaterThan(0);
    expect(ATLAS.sinceOf([flight, { year: undefined }])).toBe(2024);
    expect(record).not.toHaveProperty('km');
  });

  it('combines translated airport names, dates, favourites and compact flight numbers', () => {
    expect(filterLog(rows, { ...defaults, query: '桃園 東京 br198' })).toEqual([rows[0]]);
    expect(filterLog(rows, { ...defaults, year: '2024', fav: true })).toEqual([]);
    expect(filterLog(rows, { ...defaults, fav: true })).toEqual([rows[1]]);
    expect(filterLog(rows, { ...defaults, year: '2025', query: '台北' })).toEqual([rows[1]]);
  });

  it('drills into an airport stamp without matching an airline, unrelated city or notes', () => {
    const matches = [
      { ...rows[0], airline: 'Singapore Airlines', notes: 'SIN stopover' },
      { ...rows[1], from: { code: 'SIN' } },
      { ...rows[0], to: { code: 'SIN' } },
    ];
    expect(filterLog(matches, { ...defaults, airport: 'SIN' })).toEqual(matches.slice(1));
    expect(filterLog(matches, { ...defaults, airport: 'SIN', year: '2024' })).toEqual([matches[2]]);
  });

  it('orders a copy, computes route highlights, and handles no matches', () => {
    expect(filterLog(rows, defaults)[0].id).toBe('b');
    expect(filterLog(rows, { ...defaults, sort: 'far' })[0].id).toBe('b');
    expect(filterLog(rows, { ...defaults, sort: 'old' })[0].id).toBe('a');
    expect(rows[0].id).toBe('a');
    expect(highlights(rows).longest.id).toBe('b');
    expect(highlights(rows).busiest[0]).toMatchObject({ code: 'TPE', visits: 2 });
    expect(highlights([])).toEqual({ longest: undefined, busiest: [] });
    expect(localDate(new Date(2025, 0, 2, 0, 1))).toBe('2025-01-02');
  });
});

describe('Meridiel local data portability', () => {
  it('restores favourites, photos, notes, and tombstones without exporting unrelated data', () => {
    const photo = 'data:image/jpeg;base64,MTIz';
    const backup = exportBackup([{ ...next, photo, notes: '✈', token: 'must not leak' }, removed], ATLAS);
    expect(JSON.parse(backup)).toMatchObject({ app: 'meridiel', version: 1 });
    expect(backup).not.toContain('must not leak');
    const result = previewBackup(backup, [], ATLAS);
    expect(result.merged[0]).toMatchObject({ ...next, photo, notes: '✈', from: { code: 'TPE' } });
    expect(result.merged[1]).toEqual(removed);
    expect(result.counts).toEqual({ added: 1, deleted: 0, updated: 0, tombstones: 1 });
    expect(previewBackup(backup, result.merged, ATLAS).changes).toEqual([]);
  });

  it('previews newer changes without mutating the log or reviving deleted flights', () => {
    const records = [first, { ...first, id: 'c' }, { id: 'x', deletedAt: 20 }, { ...first, id: 'local' }];
    const backup = JSON.stringify([{ ...first, updatedAt: 15 }, next, removed, { ...first, id: 'x' }]);
    const result = previewBackup(backup, records, ATLAS);
    expect(result.counts).toEqual({ added: 1, updated: 1, deleted: 1, tombstones: 0 });
    expect(result.merged).toContainEqual({ id: 'x', deletedAt: 20 });
    expect(result.merged).toContainEqual(records[3]);
    expect(records[0]).toMatchObject({ updatedAt: 10 });
    expect(records).toHaveLength(4);
  });

  it('rejects invalid records, mixed input and unknown schemas as a whole', () => {
    for (const content of [
      [first, first], [first, { ...next, date: '2025-02-30' }],
      [{ ...first, from: { lat: 200, lng: 0 } }], [{ ...next, photo: 'https://example.com/image.jpg' }],
      [{ ...next, airline: {} }], [{ ...first, d: 'ZZZ' }], [{ ...removed, deletedAt: -1 }],
      { app: 'meridiel', version: 2, flights: [first] },
    ]) {
      expect(() => previewBackup(JSON.stringify(content), [], ATLAS)).toThrow();
    }
  });

  it('exports safe, Excel-readable CSV with quoted newlines, omitting deletions', () => {
    const notes = '東京, "Test"\n台北';
    const csv = exportCsv([{ ...first, notes }, removed]);
    expect(csv.startsWith('\uFEFFdate,from,to')).toBe(true);
    const imported = analyzeCsv(csv, { airports: ATLAS.AIRPORTS });
    expect(imported.flights).toHaveLength(1);
    expect(imported.flights[0]).toMatchObject({ notes, flightNo: first.flightNo });
    expect(exportCsv([{ ...first, notes: ' =1+2' }])).toContain("' =1+2");
  });
});

it('fingerprints deployed styles and JavaScript with the actual file contents', async () => {
  const base = new URL('../public/meridiel/', import.meta.url);
  const html = await readFile(new URL('index.html', base), 'utf8');
  const assets = [...html.matchAll(/(?:href|src)="((?:app|vendor)\/[^"?]+\.(?:css|js))\?v=([^"]+)"/g)];
  expect(assets.length).toBeGreaterThanOrEqual(6);
  for (const [, path, version] of assets) {
    const bytes = await readFile(new URL(path, base));
    expect(version, path).toBe(createHash('sha256').update(bytes).digest('hex').slice(0, 12));
  }
});
