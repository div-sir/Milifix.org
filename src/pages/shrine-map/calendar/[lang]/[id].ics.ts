import type { APIRoute, GetStaticPaths } from 'astro';
import { shrineText } from '../../../../i18n/shrine';
import type { Lang } from '../../../../i18n/types';
import { fullTimeline } from '../../../../lib/festival-list';
import type { TimelineEvent } from '../../../../lib/festival-list';
import { toIcs } from '../../../../lib/festivals';
import { japanToday } from '../../../../lib/limited-items';

// 英文、日文的單項日曆檔；繁中在 ../[id].ics.ts
export const getStaticPaths = (() =>
  (['en', 'ja'] as const).flatMap((lang) =>
    fullTimeline(japanToday(), lang).map((event) => ({ params: { lang, id: event.id }, props: { event } })),
  )) satisfies GetStaticPaths;

export const GET: APIRoute<{ event: TimelineEvent }, { lang: Lang; id: string }> = ({ props, params }) =>
  new Response(toIcs([props.event], japanToday(), undefined, shrineText(params.lang)), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
