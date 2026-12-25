// 神社地圖的線條圖示（24×24）。Astro 元件與瀏覽器端腳本共用。
export const SHRINE_ICONS = {
  locate: 'M12 2v3M12 19v3M2 12h3M19 12h3M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM12 10.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Z',
  nearby: 'M9 21s-6-5.200-6-10a6 6 0 0 1 12 0c0 4.800-6 10-6 10ZM9 9v4M7 11h4M17 5.500a5 5 0 0 1 4 5c0 3-2.500 6.500-4.500 8.500',
  train: 'M7 3h10a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2ZM5 11h14M8 14.500h.01M16 14.500h.01M8 18l-2 3M16 18l2 3',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  directions: 'M12 2.500l9.500 9.500-9.500 9.500L2.500 12 12 2.500ZM9 15v-3.500h6M12.800 9l2.500 2.500-2.500 2.500',
  share: 'M12 15V3M8 6.500L12 3l4 3.500M6 11H5v10h14V11h-1',
} as const;

export type ShrineIconName = keyof typeof SHRINE_ICONS;
