// 神社地圖的翻譯函式。繁中原文就是 key：t('{0} 間', 3)。沒有譯文時顯示原文，不會壞。
import type { Lang } from '../types';

export type Dict = Record<string, string>;
export type Translate = ((text: string, ...args: (string | number)[]) => string) & { lang: Lang };

/** 譯文可以寫成「單數¦複數」，依第一個參數是不是 1 選擇（英文用）。 */
export function translator(lang: Lang, dict: Dict = {}): Translate {
  const t = (text: string, ...args: (string | number)[]): string => {
    const [one, many = one] = (dict[text] ?? text).split('¦');
    return (Number(args[0]) === 1 ? one : many).replace(/\{(\d)\}/g, (_, i: string) => String(args[Number(i)] ?? ''));
  };
  return Object.assign(t, { lang });
}

export const zhText = translator('zh');
