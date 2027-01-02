import type { CmsAirline, CmsLounge, CmsProgram } from './cms';

// Public directory corrections, checked 2027-01-02. Payload IDs stay stable for card links.
export const mergerSource = 'https://news.koreanair.com/?p=34478';
const updates: Record<string, { alliance: CmsAirline['alliance']; source: string }> = {
  SK: { alliance: 'skyteam', source: 'https://www.flysas.com/en/about-us/skyteam' },
  AZ: { alliance: 'star-alliance', source: 'https://www.ita-airways.com/us/en/world-of-ita-airways/discover-ita-airways/star-alliance' },
  WY: { alliance: 'oneworld', source: 'https://www.oneworld.com/members/oman-air' },
  OZ: { alliance: 'none', source: mergerSource },
};

export function guideAirline(airline: CmsAirline) {
  const update = updates[airline.iataCode];
  return {
    ...airline,
    alliance: update?.alliance ?? airline.alliance,
    source: update?.source,
    merged: airline.slug === 'asiana',
  };
}

export function airlineTerms(airline: CmsAirline) {
  const aliases: Record<string,string> = {
    CI: '華航 China Airlines', BR: '長榮 EVA Air', JX: '星宇 Starlux', IT: '台虎 Tigerair Taiwan',
    JL: '日航 JAL 日本航空', NH: '全日空 ANA All Nippon Airways', CX: '國泰 Cathay Pacific',
    KE: '大韓 Korean Air', OZ: '韓亞 Asiana', SQ: '新航 Singapore Airlines', TR: '酷航',
    SK: '北歐航空', WY: '阿曼航空', AZ: '義大利航空 意大利航空', QF: '澳航 Qantas',
  };
  return [airline.name, airline.iataCode, airline.slug, aliases[airline.iataCode]].join(' ');
}

export const mergedLounge = (l: CmsLounge) => l.slug === 'asiana-lounge-icn';

const networkAliases: Record<string, RegExp> = {
  'priority-pass': /Priority Pass/i,
  loungekey: /LoungeKey/i,
  'dragon-pass': /Dragon\s*Pass|龍騰|U\.First/i,
  'plaza-premium': /Plaza Premium|環亞/i,
  'amex-centurion-network': /Centurion/i,
};

export function matchesNetwork(l: CmsLounge, p: CmsProgram) {
  return !mergedLounge(l) && p.programType === 'lounge-network'
    && (networkAliases[p.slug]?.test(l.network || '') ?? l.network?.split('/').some(s => s.trim() === p.name));
}

export function loungeAirline(lounge: CmsLounge, airline: CmsAirline) {
  return !mergedLounge(lounge) && lounge.network?.split('/').some(part =>
    part.trim() === airline.name || part.trim() === '全日空' && airline.iataCode === 'NH');
}

export function loungeTerminal(lounge: CmsLounge) {
  if (!lounge.terminal || mergedLounge(lounge)) return '';
  const no = '一二三四五六七八九'.indexOf(lounge.terminal.match(/^第(.)航廈/)?.[1] ?? '-');
  return no < 0 ? lounge.terminal : 'T' + (no + 1);
}
