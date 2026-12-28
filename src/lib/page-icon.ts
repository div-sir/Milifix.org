import { parseLocalizedPath } from '../i18n/routes';

export interface PageIcon {
  svg: string;
  png: string;
  apple: string;
}

const icon = (name: string): PageIcon => ({
  svg: `/icons/${name}.svg`,
  png: `/icons/${name}-48.png`,
  apple: `/icons/${name}-180.png`,
});

/** 網址第一段 → 該專案的分頁圖示。Meridiel、EkiSpell 等獨立頁面在自己的 HTML 裡指定。 */
export const PAGE_ICONS: Record<string, PageIcon> = {
  solilium: icon('solilium'),
  linktree: icon('solilium'),
  voidlane: icon('voidlane'),
  blog: icon('blog'),
  lumiveil: icon('lumiveil'),
  travel: icon('travel'),
  reports: icon('reports'),
  konbini: icon('konbini'),
  'shrine.map': {
    svg: '/shrine-map/icon.svg',
    png: '/shrine-map/icon-48.png',
    apple: '/shrine-map/icon-180.png',
  },
};

/** 首頁、條款等不屬於任何專案的頁面沒有專屬圖示，用全站的。 */
export function pageIcon(pathname: string): PageIcon | undefined {
  return PAGE_ICONS[parseLocalizedPath(pathname).logicalPath.split('/')[1]];
}
