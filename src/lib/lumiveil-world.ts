import type { Point } from './lumiveil-city';

/** 等距長方投影的地圖範圍；cosLat 讓緯度較高的區域不會被壓扁。 */
export interface MapView { width: number; height: number; west: number; east: number; south: number; north: number }

export const WORLD: MapView = { width: 1600, height: 760, west: -170, east: 190, south: -58, north: 80 };
export const ASIA: MapView = { width: 1000, height: 800, west: 112, east: 148, south: 19, north: 45 };

export const project = (map: MapView, lon: number, lat: number): Point => [
  ((lon - map.west) / (map.east - map.west)) * map.width,
  ((map.north - lat) / (map.north - map.south)) * map.height,
];

export const TAIPEI = [121.23, 25.08] as const;
export const TOKYO = [140.39, 35.77] as const;

/** 兩點之間往上彎的航線。 */
export function flightArc(map: MapView, from: readonly [number, number], to: readonly [number, number], bend = 0.22): string {
  const [x1, y1] = project(map, ...from);
  const [x2, y2] = project(map, ...to);
  const cx = (x1 + x2) / 2 + (y2 - y1) * bend;
  const cy = (y1 + y2) / 2 - (x2 - x1) * bend;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}
