// 各神社／寺廟平常就能受領的御守。顯示在地點介紹與右側「精選」的御守分頁。
// 只在特定期間授與的，請放 limited-items.ts。
//
// 新增方式：在 OMAMORI 加一筆。
// - 價格只填神社官網或現場看得到的，並附 sourceUrl 與 checkedAt；查不到就省略，介面會寫「以現場為準」。
// - 官網的商品照有版權，不能直接拿來用。照片只用 Wikimedia Commons：把檔名填在 photoFile，
//   執行 npm run fetch:shrine-photos 會下載並自動標示作者與授權。沒有照片會顯示圖示。
// - npm test 會檢查以上格式。

export interface Omamori {
  id: string;
  /** 對應 shrines.ts 的 slug */
  place: string;
  name: string;
  nameJa?: string;
  /** 求什麼，20 字內 */
  wish: string;
  /** 初穗料（日圓） */
  priceYen?: number;
  /** 公告寫「○○圓以上」時為 true */
  priceFrom?: boolean;
  /** 有價格時必填 */
  sourceUrl?: string;
  /** 最後一次核對價格的日期 */
  checkedAt?: string;
  /** Wikimedia Commons 檔名（不含 File:） */
  photoFile?: string;
}

const KITANO = { place: 'kitano-tenmangu', sourceUrl: 'https://kitanotenmangu.or.jp/amulet/', checkedAt: '2026-12-26' };
const KANDA = { place: 'kanda-myojin', sourceUrl: 'https://juyo.kandamyoujin.or.jp/', checkedAt: '2026-12-26' };
const SAMUHARA = { place: 'samuhara-jinja', checkedAt: '2026-12-26' };

export const OMAMORI: Omamori[] = [
  { id: 'kitano-gakugyo', ...KITANO, name: '學業守', nameJa: '学業守', wish: '入學考試、檢定合格', priceYen: 1000 },
  { id: 'kitano-enmusubi', ...KITANO, name: '結緣守', nameJa: '縁結守', wish: '戀愛與人際良緣', priceYen: 1000 },
  { id: 'kanda-it', ...KANDA, name: 'IT 資訊安全守護', nameJa: 'ＩＴ情報安全守護', wish: '電腦平安、不洩漏資料', priceYen: 1000 },
  { id: 'kanda-shigoto', ...KANDA, name: '工作守', nameJa: '仕事守', wish: '工作順利', priceYen: 1000 },
  {
    id: 'samuhara-ring',
    ...SAMUHARA,
    name: '御神環守（戒指御守）',
    nameJa: '御神環守',
    wish: '除災、保平安',
    priceYen: 10000,
    priceFrom: true,
    sourceUrl: 'https://www.samuhara.or.jp/ring.php',
    photoFile: 'Samuhararing.jpg',
  },
  {
    id: 'samuhara-zenigata',
    ...SAMUHARA,
    name: '錢形肌守',
    nameJa: '銭形肌守',
    wish: '隨身護身',
    priceYen: 1000,
    sourceUrl: 'https://www.samuhara.or.jp/worship.php',
  },
  {
    id: 'kitano-kangaku',
    ...KITANO,
    name: '勸學守',
    nameJa: '勧学守',
    wish: '入學考試、檢定合格',
    priceYen: 1000,
    photoFile: 'Omamori Kitano Tenman-gū 2.JPG',
  },
  { id: 'heian-koun', place: 'heian-jingu', name: '幸運御守', wish: '招來好運', photoFile: 'Omamori Heian Shrine 1.JPG' },
  { id: 'heian-gakugyo', place: 'heian-jingu', name: '學業守', nameJa: '学業守', wish: '學業進步', photoFile: 'Omamori Heian Shrine 2.JPG' },
  { id: 'kinkakuji-goshugo', place: 'kinkakuji', name: '御守護', wish: '平安護身', photoFile: 'Omamori Kinkaku-ji.JPG' },
  { id: 'meiji-kenzen', place: 'meiji-jingu', name: '身心健全御守', nameJa: '心身健全御守', wish: '身心健康', photoFile: 'Omamori Meiji Shrine.JPG' },
  { id: 'sensoji-kawaii', place: 'sensoji', name: '可愛御守', nameJa: 'かわいいおまもり', wish: '隨身平安', photoFile: 'Omamori Sensō-ji 1.JPG' },
  { id: 'sensoji-enmusubi', place: 'sensoji', name: '結緣守', nameJa: 'えんむすび守', wish: '戀愛、良緣', photoFile: 'Omamori Sensō-ji 2.JPG' },
  { id: 'kameido-usosuzu', place: 'kameido-tenjin', name: '開運鷽鈴', nameJa: '開運うそ鈴', wish: '開運', photoFile: 'Usosuzu -Kameido Tenjin.jpg' },
];
