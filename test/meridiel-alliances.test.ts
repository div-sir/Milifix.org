import { describe, expect, it } from 'vitest';
import {
  ALLIANCES_CHECKED,
  airlineCodeOf,
  allianceFor,
  alliancePageUrl,
  allianceSummary,
  currentMembers,
} from '../public/meridiel/app/alliances.js';

const CODES = new Map([
  ['BR', 'EVA Air'],
  ['CI', 'China Airlines'],
  ['JL', 'Japan Airlines'],
  ['JX', 'STARLUX Airlines'],
  ['SK', 'SAS'],
]);

describe('Meridiel alliance membership', () => {
  it('matches the published member counts at the check date', () => {
    expect(ALLIANCES_CHECKED).toBe('2026-12');
    const now = currentMembers('2026-12-25');
    expect(now.star).toHaveLength(25);
    // 15 members, with Alaska and Hawaiian (Alaska Air Group) as two codes.
    expect(now.oneworld).toHaveLength(16);
    expect(now.skyteam).toHaveLength(18);
    const all = [...now.star, ...now.oneworld, ...now.skyteam];
    expect(new Set(all).size).toBe(all.length);
  });

  it('counts a flight where the airline stood on that date', () => {
    expect(allianceFor('SK', '2024-08-31')).toBe('star');
    expect(allianceFor('SK', '2024-09-01')).toBe('skyteam');
    expect(allianceFor('AZ', '2025-04-30')).toBe('skyteam');
    expect(allianceFor('AZ', '2025-10-01')).toBe('');
    expect(allianceFor('AZ', '2026-04-01')).toBe('star');
    expect(allianceFor('OZ', '2026-12-15')).toBe('star');
    expect(allianceFor('OZ', '2026-12-16')).toBe('');
    expect(allianceFor('HA', '2026-04-22')).toBe('');
    expect(allianceFor('HA', '2026-04-23')).toBe('oneworld');
    expect(allianceFor('CZ', '2018-06-01')).toBe('skyteam');
    expect(allianceFor('CZ', '2020-06-01')).toBe('');
    // No date: current membership.
    expect(allianceFor('SK', '')).toBe('skyteam');
    expect(allianceFor('JX', '2025-01-01')).toBe('');
  });

  it('handles month-only dates from shared atlases', () => {
    // A month reads as its 1st: still a member in the month it left mid-way...
    expect(allianceFor('OZ', '2026-12')).toBe('star');
    // ...not yet in a month it joined mid-way, and switched on a 1st.
    expect(allianceFor('HA', '2026-04')).toBe('');
    expect(allianceFor('SK', '2024-09')).toBe('skyteam');
  });

  it('finds the airline from the flight number, then the name', () => {
    expect(airlineCodeOf({ flightNo: 'CI 100', airline: 'EVA Air' }, CODES)).toBe('CI');
    expect(airlineCodeOf({ flightNo: 'ci100' }, CODES)).toBe('CI');
    expect(airlineCodeOf({ flightNo: '6E 12' }, CODES)).toBe('6E');
    expect(airlineCodeOf({ airline: 'eva air' }, CODES)).toBe('BR');
    expect(airlineCodeOf({ airline: '長榮航空' }, CODES)).toBe('BR');
    expect(airlineCodeOf({ airline: '日本航空' }, CODES)).toBe('JL');
    expect(airlineCodeOf({ airline: 'Personal' }, CODES)).toBe('');
    expect(airlineCodeOf({}, CODES)).toBe('');
  });

  it('summarises segments, miles and share per alliance', () => {
    const flights = [
      { date: '2025-03-01', airline: 'EVA Air', miles: 1000 },
      { date: '2025-03-05', airline: 'EVA Air', miles: 1000 },
      { date: '2025-04-01', flightNo: 'JL 96', airline: 'Japan Airlines', miles: 1300 },
      { date: '2025-05-01', airline: 'STARLUX Airlines', miles: 700 },
      { date: '2025-06-01', airline: 'Personal', miles: 50 },
    ];
    const s = allianceSummary(flights, CODES);
    expect(s.total).toBe(5);
    expect(s.other).toBe(1);
    expect(s.unknown).toBe(1);
    expect(s.rows.map((r) => [r.id, r.segments, r.miles])).toEqual([
      ['star', 2, 2000],
      ['oneworld', 1, 1300],
    ]);
    expect(s.rows[0].share).toBeCloseTo(0.4);
    expect(s.rows[0].airlines).toEqual(['EVA Air']);
    expect(allianceSummary([], CODES).rows).toEqual([]);
  });

  it('links to the Milifix alliance guides', () => {
    expect(alliancePageUrl({ slug: 'star-alliance' })).toBe('/zh/travel/programs/star-alliance/');
  });
});
