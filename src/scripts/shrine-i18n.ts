// 瀏覽器端的翻譯：字典由 ShrineLang.astro 放在頁面裡，這裡只讀一次。
import { translator } from '../i18n/shrine/translate';
import type { Dict } from '../i18n/shrine/translate';
import type { Lang } from '../i18n/types';

const { lang } = document.documentElement;
const dict = document.getElementById('shrine-ui')?.textContent;

export const t = translator(lang.startsWith('zh') ? 'zh' : (lang as Lang), dict ? (JSON.parse(dict) as Dict) : {});
