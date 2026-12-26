import type { APIRoute, GetStaticPaths } from 'astro';
import { feedId, festivalTimeline, fullTimeline } from '../../../lib/festival-list';
import type { TimelineEvent } from '../../../lib/festival-list';
import { toIcs } from '../../../lib/festivals';
import { japanToday } from '../../../lib/limited-items';

// 單項一個檔（加入一次）；festivals*.ics 是整份祭典，頁面上已不提供訂閱，但保留給先前訂閱的人。
export const getStaticPaths = (() => {
  const events = festivalTimeline(japanToday());
  const cities = new Map(events.map((e) => [e.city, e.cityLabel]));
  const page = (id: string, list: TimelineEvent[], name?: string) => ({ params: { id }, props: { events: list, name } });
  return [
    ...fullTimeline(japanToday()).map((e) => page(e.id, [e])),
    page(feedId('all'), events, '日本神社祭典'),
    ...[...cities].map(([city, label]) => page(feedId(city), events.filter((e) => e.city === city), `日本神社祭典・${label}`)),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ events: TimelineEvent[]; name?: string }> = ({ props }) =>
  new Response(toIcs(props.events, japanToday(), props.name), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
