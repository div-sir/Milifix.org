import type { Lang } from '../../i18n/types';
import { ui } from '../../i18n/ui';
import { travelPath, airlineListPath, loungeListPath, programListPath } from '../../i18n/routes';

export function travelSections(lang: Lang, current = 'cards') {
  const t = ui(lang).travel;
  return ([
    ['cards', t.sectionCards, 'card', travelPath],
    ['airlines', t.sectionAirlines, 'airline', airlineListPath],
    ['lounges', t.sectionLounges, 'lounge', loungeListPath],
    ['programs', t.programs, 'program', programListPath],
  ] as const).map(([id, label, glyph, path]) => ({ id, label, glyph, href: path(lang) + '/', current: current === id }));
}
