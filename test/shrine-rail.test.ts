import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHRINES } from '../src/data/shrines';

interface Feature {
  properties: { t: string; name: string; color: string };
  geometry: { coordinates: unknown };
}
const load = (file: string): Feature[] =>
  (JSON.parse(readFileSync(`public/shrine-map/${file}`, 'utf8')) as { features: Feature[] }).features;

describe('shrine map rail data', () => {
  const rail = load('rail.json');
  const lines = rail.filter((f) => f.properties.t === 'line');
  const stations = rail.filter((f) => f.properties.t === 'station').map((f) => f.geometry.coordinates as [number, number]);

  it('covers every place: a station within 20 km (add the area to REGIONS otherwise)', () => {
    const far = SHRINES.filter(
      (s) => !stations.some(([lng, lat]) => Math.hypot((lng - s.lng) * 91, (lat - s.lat) * 111) < 20),
    );
    expect(far.map((s) => s.slug)).toEqual([]);
  });

  it('links the cities and airports travellers use', () => {
    const names = new Set([...lines, ...load('shinkansen.json')].map((f) => f.properties.name));
    for (const name of ['東海道新幹線', '山陽新幹線', '東北新幹線', '北海道新幹線', '東武日光線', '近鉄名古屋線', '南海空港線', '成田スカイアクセス線', '横須賀線', '京阪本線'])
      expect(names, name).toContain(name);
    for (const f of lines) expect(f.properties.color, f.properties.name).toMatch(/^#[0-9a-f]{6}$/i);
  });
});
