// 神紋／寺紋。打開介紹時會變成淡淡的浮水印。
//
// 新增方式：以官網或日文維基條目寫明的紋為準，不確定就不要加。
// file 填 Wikimedia Commons 檔名（不含 File:），執行 npm run fetch:shrine-photos 會下載並標示授權。
// 單色圖案即可，黑底白圖或白底黑圖都會自動處理。

export interface ShrineCrest {
  /** 紋的名稱 */
  name: string;
  file: string;
}

export const SHRINE_CRESTS: Record<string, ShrineCrest> = {
  'yushima-tenmangu': { name: '加賀梅鉢', file: 'Japanese crest Kaga Umebachi.svg' },
  'kitano-tenmangu': { name: '星梅鉢', file: 'Japanese crest Hoshi Umebachi inverted.svg' },
  'dazaifu-tenmangu': { name: '梅紋', file: 'Japanese Crest Ume.svg' },
  'kamigamo-jinja': { name: '二葉葵', file: 'Japanese Crest Futaba Aoi.svg' },
  'shimogamo-jinja': { name: '二葉葵', file: 'Japanese Crest Futaba Aoi.svg' },
  'nikko-toshogu': { name: '三葉葵', file: 'Japanese crest Tokugawa Aoi.svg' },
  'kasuga-taisha': { name: '下藤', file: 'Sagari Fuji (No background and Black color drawing).svg' },
  'itsukushima-jinja': { name: '三盛二重龜甲劍花菱', file: 'Emblem of Itsukushima Shrine.svg' },
  'seimei-jinja': { name: '晴明桔梗（五芒星）', file: 'Japanese crest Seimei Kikyou.svg' },
  hakozakigu: { name: '左三巴', file: 'Mitsudomoe 1.png' },
  'yasaka-jinja': { name: '八坂神社神紋', file: 'Kyoto＿yasakajinja＿shamon.png' },
  'namba-yasaka': {
    name: '五瓜唐花與左三巴',
    file: 'Goka ni karahana ni hidarimitsudomoe（osaka nanbayasakajinja）.png',
  },
  'ikasuri-jinja': { name: '鷺丸', file: 'Sagi no maru.png' },
  'miotsukushi-sumiyoshi': {
    name: '澪標住吉神社神紋',
    file: 'Miotsukushisumiyoshijinja（ōsakafu ōsakashi konohanaku）.png',
  },
  kinkakuji: { name: '五七桐', file: 'Goshichi no kiri.svg' },
};
