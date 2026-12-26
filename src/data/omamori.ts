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
  { id: 'meiji-jingu-2', place: 'meiji-jingu', name: '結緣守', nameJa: '縁結守', wish: '良緣祈願', sourceUrl: 'https://www.meijijingu.or.jp/sanpai/minori.html', checkedAt: '2026-12-26' },
  { id: 'meiji-jingu-3', place: 'meiji-jingu', name: '福守', nameJa: '福守', wish: '幸福、心靈平安', sourceUrl: 'https://www.meijijingu.or.jp/sanpai/minori.html', checkedAt: '2026-12-26' },
  { id: 'meiji-jingu-4', place: 'meiji-jingu', name: '心願成就實守', nameJa: '心願成就みのり守', wish: '心願成就', sourceUrl: 'https://www.meijijingu.or.jp/sanpai/minori.html', checkedAt: '2026-12-26' },
  { id: 'tokyo-daijingu-5', place: 'tokyo-daijingu', name: '結緣鈴蘭守', nameJa: '縁結び鈴蘭守', wish: '結緣（授與數第一）', priceYen: 800, sourceUrl: 'https://www.tokyodaijingu.or.jp/ofuda_omamori', checkedAt: '2026-12-26' },
  { id: 'tokyo-daijingu-6', place: 'tokyo-daijingu', name: '戀愛成就守', nameJa: '恋愛成就守', wish: '戀愛成就', priceYen: 1200, sourceUrl: 'https://www.tokyodaijingu.or.jp/ofuda_omamori', checkedAt: '2026-12-26' },
  { id: 'tokyo-daijingu-7', place: 'tokyo-daijingu', name: '心願成就守', nameJa: '心願成就守', wish: '心願成就', priceYen: 800, sourceUrl: 'https://www.tokyodaijingu.or.jp/ofuda_omamori', checkedAt: '2026-12-26' },
  { id: 'tokyo-daijingu-8', place: 'tokyo-daijingu', name: '身體健康守', nameJa: '身体健康守', wish: '健康長壽、病氣平癒', priceYen: 1000, sourceUrl: 'https://www.tokyodaijingu.or.jp/ofuda_omamori', checkedAt: '2026-12-26' },
  { id: 'koami-jinja-9', place: 'koami-jinja', name: '紫守', nameJa: '紫守', wish: '強運厄除', priceYen: 700, sourceUrl: 'https://www.koamijinja.or.jp/topics/', checkedAt: '2026-12-26' },
  { id: 'koami-jinja-10', place: 'koami-jinja', name: '福龜錢龜守', nameJa: '福亀銭亀守', wish: '財運、生意興隆', priceYen: 700, sourceUrl: 'https://www.koamijinja.or.jp/topics/', checkedAt: '2026-12-26' },
  { id: 'koami-jinja-11', place: 'koami-jinja', name: '開運小槌', nameJa: '開運小槌', wish: '財運提升', priceYen: 600, sourceUrl: 'https://www.koamijinja.or.jp/topics/', checkedAt: '2026-12-26' },
  { id: 'koami-jinja-12', place: 'koami-jinja', name: '福祿壽守', nameJa: '福禄寿守', wish: '健康長壽', priceYen: 800, sourceUrl: 'https://www.koamijinja.or.jp/topics/', checkedAt: '2026-12-26' },
  { id: 'hebikubo-jinja-13', place: 'hebikubo-jinja', name: '白蛇根付守', nameJa: '白蛇根付守', wish: '良緣、工作運', priceYen: 1000, sourceUrl: 'https://hebikubo.jp/omamori/', checkedAt: '2026-12-26' },
  { id: 'hebikubo-jinja-14', place: 'hebikubo-jinja', name: '立身出世守', nameJa: '立身出世守', wish: '出人頭地、工作運', priceYen: 1000, sourceUrl: 'https://hebikubo.jp/omamori/', checkedAt: '2026-12-26' },
  { id: 'hebikubo-jinja-15', place: 'hebikubo-jinja', name: '藝能上達守', nameJa: '芸能上達守', wish: '技藝精進', priceYen: 1000, sourceUrl: 'https://hebikubo.jp/omamori/', checkedAt: '2026-12-26' },
  { id: 'hebikubo-jinja-16', place: 'hebikubo-jinja', name: '厄除除災招福守', nameJa: '厄除守・除災招福守', wish: '厄除、除災招福', priceYen: 1000, sourceUrl: 'https://hebikubo.jp/omamori/', checkedAt: '2026-12-26' },
  { id: 'yasaka-jinja-17', place: 'yasaka-jinja', name: '美守', nameJa: '美守', wish: '身心美麗', priceYen: 1000, sourceUrl: 'https://www.yasaka-jinja.or.jp/prize_all/', checkedAt: '2026-12-26' },
  { id: 'yasaka-jinja-18', place: 'yasaka-jinja', name: '蘇民將來守', nameJa: '蘇民将来守', wish: '疫病、災難消除', priceYen: 1000, sourceUrl: 'https://www.yasaka-jinja.or.jp/prize_all/', checkedAt: '2026-12-26' },
  { id: 'yasaka-jinja-19', place: 'yasaka-jinja', name: '金運守', nameJa: '金運守（金）', wish: '金運上升', priceYen: 1500, sourceUrl: 'https://www.yasaka-jinja.or.jp/prize_all/', checkedAt: '2026-12-26' },
  { id: 'yasaka-jinja-20', place: 'yasaka-jinja', name: '幸福守', nameJa: 'しあわせ守', wish: '日常幸福', priceYen: 1000, sourceUrl: 'https://www.yasaka-jinja.or.jp/prize_all/', checkedAt: '2026-12-26' },
  { id: 'shimogamo-jinja-21', place: 'shimogamo-jinja', name: '媛守', nameJa: '媛守', wish: '女性守護', sourceUrl: 'https://www.shimogamo-jinja.or.jp/omamori', checkedAt: '2026-12-26' },
  { id: 'shimogamo-jinja-22', place: 'shimogamo-jinja', name: '彥守', nameJa: '彦守', wish: '男性守護', sourceUrl: 'https://www.shimogamo-jinja.or.jp/omamori', checkedAt: '2026-12-26' },
  { id: 'shimogamo-jinja-23', place: 'shimogamo-jinja', name: '蕾絲御守', nameJa: 'レース御守', wish: '開運招福', sourceUrl: 'https://www.shimogamo-jinja.or.jp/omamori', checkedAt: '2026-12-26' },
  { id: 'shimogamo-jinja-24', place: 'shimogamo-jinja', name: '結緣守（卡片型）', nameJa: 'むすびまもり', wish: '結緣', sourceUrl: 'https://www.shimogamo-jinja.or.jp/omamori', checkedAt: '2026-12-26' },
  { id: 'kurumazaki-jinja-25', place: 'kurumazaki-jinja', name: '祈念神石御守', nameJa: '祈念神石（おまもり型）', wish: '心願成就', priceYen: 800, sourceUrl: 'https://www.kurumazakijinja.or.jp/kinensinseki2.html', checkedAt: '2026-12-26' },
  { id: 'kurumazaki-jinja-26', place: 'kurumazaki-jinja', name: '競技練達守', nameJa: '競技練達お守り', wish: '競技精進、勝運', priceYen: 800, sourceUrl: 'https://www.kurumazakijinja.or.jp/kyogirentathu-omamori.html', checkedAt: '2026-12-26' },
  { id: 'sumiyoshi-taisha-27', place: 'sumiyoshi-taisha', name: '五大力石守', nameJa: '五大力石守', wish: '心願成就', sourceUrl: 'https://sumiyoshitaisha.net/charm/omamori.html', checkedAt: '2026-12-26' },
  { id: 'sumiyoshi-taisha-28', place: 'sumiyoshi-taisha', name: '招福貓', nameJa: '招福猫', wish: '招人招財、家內安全', sourceUrl: 'https://sumiyoshitaisha.net/charm/omamori.html', checkedAt: '2026-12-26' },
  { id: 'sumiyoshi-taisha-29', place: 'sumiyoshi-taisha', name: '潮滿珠潮干珠守', nameJa: '潮満珠潮干珠守', wish: '心願成就、把握時機', sourceUrl: 'https://sumiyoshitaisha.net/charm/omamori.html', checkedAt: '2026-12-26' },
  { id: 'sumiyoshi-taisha-30', place: 'sumiyoshi-taisha', name: '七彩守', nameJa: '七彩守', wish: '祓除、厄除', sourceUrl: 'https://sumiyoshitaisha.net/charm/omamori.html', checkedAt: '2026-12-26' },
];
