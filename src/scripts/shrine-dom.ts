// 神社地圖與日曆共用的 DOM 小工具。
import { SHRINE_ICONS } from '../lib/shrine-icons';
import type { ShrineIconName } from '../lib/shrine-icons';

export type Child = Node | string | null | undefined | false;

/** 去掉條件式留下的 null／false，否則 DOM 會把它們印成文字。 */
export const present = (children: Child[]): (Node | string)[] =>
  children.filter((c): c is Node | string => Boolean(c));

export const h = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] => {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  el.append(...present(children));
  return el;
};

export const externalLink = (href: string, className: string, ...children: Child[]): HTMLAnchorElement =>
  h('a', { href, class: className, target: '_blank', rel: 'noopener noreferrer' }, ...children);

/** 「加到日曆」只有一個按鈕：iPhone、iPad、Mac 開內建日曆，其他裝置開 Google 日曆 */
export const fitCalendarLinks = (root: ParentNode): void => {
  if (/Mac|iPhone|iPad/.test(navigator.userAgent)) return;
  for (const link of root.querySelectorAll<HTMLAnchorElement>('.shrine-cal__add')) {
    link.href = link.dataset.google ?? link.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
};

export const icon = (name: ShrineIconName): SVGSVGElement => {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'shrine-icon');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', SHRINE_ICONS[name]);
  svg.append(path);
  return svg;
};
