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
  /** 官網或報導寫明的招牌、人氣款；排在該地點與「精選」的最前面 */
  popular?: boolean;
  /** Wikimedia Commons 檔名（不含 File:） */
  photoFile?: string;
}

const KITANO = { place: 'kitano-tenmangu', sourceUrl: 'https://kitanotenmangu.or.jp/amulet/', checkedAt: '2026-12-26' };
const KANDA = { place: 'kanda-myojin', sourceUrl: 'https://juyo.kandamyoujin.or.jp/', checkedAt: '2026-12-26' };
const SAMUHARA = { place: 'samuhara-jinja', checkedAt: '2026-12-26' };

export const OMAMORI: Omamori[] = [
  { id: 'kitano-gakugyo', ...KITANO, name: '學業守', nameJa: '学業守', wish: '入學考試、檢定合格', priceYen: 1000 },
  { id: 'kitano-enmusubi', ...KITANO, name: '結緣守', nameJa: '縁結守', wish: '戀愛與人際良緣', priceYen: 1000 },
  { id: 'kanda-it', ...KANDA, name: 'IT 資訊安全守護', nameJa: 'ＩＴ情報安全守護', wish: '電腦平安、不洩漏資料', priceYen: 1000 , popular: true },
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
  { id: 'meiji-kenzen', place: 'meiji-jingu', name: '身心健全御守', nameJa: '心身健全御守', wish: '身心健康', photoFile: 'Omamori Meiji Shrine.JPG' , popular: true },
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
  { id: 'koami-jinja-9', place: 'koami-jinja', name: '紫守', nameJa: '紫守', wish: '強運厄除', priceYen: 700, sourceUrl: 'https://www.koamijinja.or.jp/topics/', checkedAt: '2026-12-26' , popular: true },
  { id: 'koami-jinja-10', place: 'koami-jinja', name: '福龜錢龜守', nameJa: '福亀銭亀守', wish: '財運、生意興隆', priceYen: 700, sourceUrl: 'https://www.koamijinja.or.jp/topics/', checkedAt: '2026-12-26' },
  { id: 'koami-jinja-11', place: 'koami-jinja', name: '開運小槌', nameJa: '開運小槌', wish: '財運提升', priceYen: 600, sourceUrl: 'https://www.koamijinja.or.jp/topics/', checkedAt: '2026-12-26' },
  { id: 'koami-jinja-12', place: 'koami-jinja', name: '福祿壽守', nameJa: '福禄寿守', wish: '健康長壽', priceYen: 800, sourceUrl: 'https://www.koamijinja.or.jp/topics/', checkedAt: '2026-12-26' },
  { id: 'hebikubo-jinja-13', place: 'hebikubo-jinja', name: '白蛇根付守', nameJa: '白蛇根付守', wish: '良緣、工作運', priceYen: 1000, sourceUrl: 'https://hebikubo.jp/omamori/', checkedAt: '2026-12-26' },
  { id: 'hebikubo-jinja-14', place: 'hebikubo-jinja', name: '立身出世守', nameJa: '立身出世守', wish: '出人頭地、工作運', priceYen: 1000, sourceUrl: 'https://hebikubo.jp/omamori/', checkedAt: '2026-12-26' },
  { id: 'hebikubo-jinja-15', place: 'hebikubo-jinja', name: '藝能上達守', nameJa: '芸能上達守', wish: '技藝精進', priceYen: 1000, sourceUrl: 'https://hebikubo.jp/omamori/', checkedAt: '2026-12-26' },
  { id: 'hebikubo-jinja-16', place: 'hebikubo-jinja', name: '厄除除災招福守', nameJa: '厄除守・除災招福守', wish: '厄除、除災招福', priceYen: 1000, sourceUrl: 'https://hebikubo.jp/omamori/', checkedAt: '2026-12-26' },
  { id: 'yasaka-jinja-17', place: 'yasaka-jinja', name: '美守', nameJa: '美守', wish: '身心美麗', priceYen: 1000, sourceUrl: 'https://www.yasaka-jinja.or.jp/prize_all/', checkedAt: '2026-12-26' , popular: true },
  { id: 'yasaka-jinja-18', place: 'yasaka-jinja', name: '蘇民將來守', nameJa: '蘇民将来守', wish: '疫病、災難消除', priceYen: 1000, sourceUrl: 'https://www.yasaka-jinja.or.jp/prize_all/', checkedAt: '2026-12-26' },
  { id: 'yasaka-jinja-19', place: 'yasaka-jinja', name: '金運守', nameJa: '金運守（金）', wish: '金運上升', priceYen: 1500, sourceUrl: 'https://www.yasaka-jinja.or.jp/prize_all/', checkedAt: '2026-12-26' },
  { id: 'yasaka-jinja-20', place: 'yasaka-jinja', name: '幸福守', nameJa: 'しあわせ守', wish: '日常幸福', priceYen: 1000, sourceUrl: 'https://www.yasaka-jinja.or.jp/prize_all/', checkedAt: '2026-12-26' },
  { id: 'shimogamo-jinja-21', place: 'shimogamo-jinja', name: '媛守', nameJa: '媛守', wish: '女性守護', sourceUrl: 'https://www.shimogamo-jinja.or.jp/omamori', checkedAt: '2026-12-26' },
  { id: 'shimogamo-jinja-22', place: 'shimogamo-jinja', name: '彥守', nameJa: '彦守', wish: '男性守護', sourceUrl: 'https://www.shimogamo-jinja.or.jp/omamori', checkedAt: '2026-12-26' },
  { id: 'shimogamo-jinja-23', place: 'shimogamo-jinja', name: '蕾絲御守', nameJa: 'レース御守', wish: '開運招福', sourceUrl: 'https://www.shimogamo-jinja.or.jp/omamori', checkedAt: '2026-12-26' },
  { id: 'shimogamo-jinja-24', place: 'shimogamo-jinja', name: '結緣守（卡片型）', nameJa: 'むすびまもり', wish: '結緣', sourceUrl: 'https://www.shimogamo-jinja.or.jp/omamori', checkedAt: '2026-12-26' },
  { id: 'kurumazaki-jinja-25', place: 'kurumazaki-jinja', name: '祈念神石御守', nameJa: '祈念神石（おまもり型）', wish: '心願成就', priceYen: 800, sourceUrl: 'https://www.kurumazakijinja.or.jp/kinensinseki2.html', checkedAt: '2026-12-26' },
  { id: 'kurumazaki-jinja-26', place: 'kurumazaki-jinja', name: '競技練達守', nameJa: '競技練達お守り', wish: '競技精進、勝運', priceYen: 800, sourceUrl: 'https://www.kurumazakijinja.or.jp/kyogirentathu-omamori.html', checkedAt: '2026-12-26' },
  { id: 'sumiyoshi-taisha-27', place: 'sumiyoshi-taisha', name: '五大力石守', nameJa: '五大力石守', wish: '心願成就', sourceUrl: 'https://sumiyoshitaisha.net/charm/omamori.html', checkedAt: '2026-12-26' , popular: true },
  { id: 'sumiyoshi-taisha-28', place: 'sumiyoshi-taisha', name: '招福貓', nameJa: '招福猫', wish: '招人招財、家內安全', sourceUrl: 'https://sumiyoshitaisha.net/charm/omamori.html', checkedAt: '2026-12-26' },
  { id: 'sumiyoshi-taisha-29', place: 'sumiyoshi-taisha', name: '潮滿珠潮干珠守', nameJa: '潮満珠潮干珠守', wish: '心願成就、把握時機', sourceUrl: 'https://sumiyoshitaisha.net/charm/omamori.html', checkedAt: '2026-12-26' },
  { id: 'sumiyoshi-taisha-30', place: 'sumiyoshi-taisha', name: '七彩守', nameJa: '七彩守', wish: '祓除、厄除', sourceUrl: 'https://sumiyoshitaisha.net/charm/omamori.html', checkedAt: '2026-12-26' },
  { id: 'kanda-myojin-s2-1', place: 'kanda-myojin', name: '健康長壽守', nameJa: '健康長寿守', wish: '健康長壽', priceYen: 1000, sourceUrl: 'https://juyo.kandamyoujin.or.jp/', checkedAt: '2026-12-26' },
  { id: 'kanda-myojin-s2-2', place: 'kanda-myojin', name: '平將門命厄除守', nameJa: '平将門命厄除御守', wish: '勝運、除災招福', priceYen: 1000, sourceUrl: 'https://juyo.kandamyoujin.or.jp/', checkedAt: '2026-12-26' },
  { id: 'kanda-myojin-s2-3', place: 'kanda-myojin', name: '結緣守', nameJa: 'えんむすび守', wish: '良緣', priceYen: 1000, sourceUrl: 'https://juyo.kandamyoujin.or.jp/', checkedAt: '2026-12-26' },
  { id: 'kanda-myojin-s2-4', place: 'kanda-myojin', name: '蕾絲御守', nameJa: 'レース御守', wish: '開運招福、身心健全', priceYen: 2000, sourceUrl: 'https://juyo.kandamyoujin.or.jp/', checkedAt: '2026-12-26' },
  { id: 'hie-jinja-s2-5', place: 'hie-jinja', name: '勝守（小）', nameJa: 'まさる守（小）', wish: '除魔、勝運', priceYen: 800, sourceUrl: 'https://www.hiejinja.net/amulet/', checkedAt: '2026-12-26' },
  { id: 'hie-jinja-s2-6', place: 'hie-jinja', name: '引導守（小）', nameJa: 'みちびき守（小）', wish: '開路指引', priceYen: 800, sourceUrl: 'https://www.hiejinja.net/amulet/', checkedAt: '2026-12-26' },
  { id: 'hie-jinja-s2-7', place: 'hie-jinja', name: '商務守', nameJa: 'ビジネス守', wish: '工作運', priceYen: 1500, sourceUrl: 'https://www.hiejinja.net/amulet/', checkedAt: '2026-12-26' },
  { id: 'hie-jinja-s2-8', place: 'hie-jinja', name: '結緣守', nameJa: '縁結び守', wish: '結緣', priceYen: 1000, sourceUrl: 'https://www.hiejinja.net/amulet/', checkedAt: '2026-12-26' },
  { id: 'nezu-jinja-s2-9', place: 'nezu-jinja', name: '千本鳥居守', nameJa: '千本鳥居守', wish: '生意興隆', priceYen: 2000, sourceUrl: 'https://nedujinja.or.jp/wp-content/uploads/2026/10/jyuyohinmousikomi-9.pdf', checkedAt: '2026-12-26' },
  { id: 'nezu-jinja-s2-10', place: 'nezu-jinja', name: '杜鵑巾著守', nameJa: 'つつじ巾着守', wish: '心願成就', priceYen: 800, sourceUrl: 'https://nedujinja.or.jp/wp-content/uploads/2026/10/jyuyohinmousikomi-9.pdf', checkedAt: '2026-12-26' },
  { id: 'nezu-jinja-s2-11', place: 'nezu-jinja', name: '健康守', nameJa: '健康守', wish: '健康', priceYen: 800, sourceUrl: 'https://nedujinja.or.jp/wp-content/uploads/2026/10/jyuyohinmousikomi-9.pdf', checkedAt: '2026-12-26' },
  { id: 'nezu-jinja-s2-12', place: 'nezu-jinja', name: '叶守', nameJa: '叶守', wish: '心願成就', priceYen: 1000, sourceUrl: 'https://nedujinja.or.jp/wp-content/uploads/2026/10/jyuyohinmousikomi-9.pdf', checkedAt: '2026-12-26' },
  { id: 'yushima-tenmangu-s2-13', place: 'yushima-tenmangu', name: '學業守', nameJa: '学業守', wish: '學業成就、合格', priceYen: 1000, sourceUrl: 'https://www.yushimatenjin.or.jp/amulets/', checkedAt: '2026-12-26' },
  { id: 'yushima-tenmangu-s2-14', place: 'yushima-tenmangu', name: '資格勝得守', nameJa: '資格勝得守', wish: '資格考試合格', priceYen: 1000, sourceUrl: 'https://www.yushimatenjin.or.jp/amulets/', checkedAt: '2026-12-26' },
  { id: 'yushima-tenmangu-s2-15', place: 'yushima-tenmangu', name: '就業守', nameJa: '就業守', wish: '求職順利', priceYen: 1000, sourceUrl: 'https://www.yushimatenjin.or.jp/amulets/', checkedAt: '2026-12-26' },
  { id: 'yushima-tenmangu-s2-16', place: 'yushima-tenmangu', name: '開運貝守', nameJa: '開運貝守', wish: '開運', priceYen: 500, sourceUrl: 'https://www.yushimatenjin.or.jp/amulets/', checkedAt: '2026-12-26' },
  { id: 'heian-jingu-s2-17', place: 'heian-jingu', name: '幸福櫻守', nameJa: 'しあわせの桜守', wish: '幸福、美麗', sourceUrl: 'https://www.heianjingu.or.jp/visit/amulet/', checkedAt: '2026-12-26' },
  { id: 'heian-jingu-s2-18', place: 'heian-jingu', name: '平安守', nameJa: '平安守', wish: '無病息災、開運招福', sourceUrl: 'https://www.heianjingu.or.jp/visit/amulet/', checkedAt: '2026-12-26' },
  { id: 'heian-jingu-s2-19', place: 'heian-jingu', name: '叶守', nameJa: '叶守', wish: '祈願成就', priceYen: 1500, sourceUrl: 'https://www.heianjingu.or.jp/news_list/%E3%80%8C%E5%8F%B6%E5%AE%88%E3%80%8D%E6%8E%88%E4%B8%8E%E9%96%8B%E5%A7%8B%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6/', checkedAt: '2026-12-26' },
  { id: 'heian-jingu-s2-20', place: 'heian-jingu', name: '結緣守', nameJa: '縁結守', wish: '就職、戀愛成就', sourceUrl: 'https://www.heianjingu.or.jp/visit/amulet/', checkedAt: '2026-12-26' },
  { id: 'kitano-tenmangu-s2-21', place: 'kitano-tenmangu', name: '學業御守（桐箱）', nameJa: '学業御守（桐箱入り）', wish: '入學考試、檢定合格', priceYen: 2000, sourceUrl: 'https://kitanotenmangu.or.jp/amulet/', checkedAt: '2026-12-26' },
  { id: 'kitano-tenmangu-s2-22', place: 'kitano-tenmangu', name: '星守', nameJa: '星まもり', wish: '幸運', priceYen: 1000, sourceUrl: 'https://kitanotenmangu.or.jp/amulet/', checkedAt: '2026-12-26' },
  { id: 'seimei-jinja-s2-23', place: 'seimei-jinja', name: '御守', nameJa: '御守', wish: '除魔、身心健全、安產', priceYen: 1400, sourceUrl: 'https://www.seimeijinja.jp/omamori/', checkedAt: '2026-12-26' },
  { id: 'seimei-jinja-s2-24', place: 'seimei-jinja', name: '陰陽守', nameJa: '陰陽守', wish: '結緣、夫妻和合', priceYen: 1400, sourceUrl: 'https://www.seimeijinja.jp/omamori/', checkedAt: '2026-12-26' },
  { id: 'seimei-jinja-s2-25', place: 'seimei-jinja', name: '厄除守', nameJa: '厄除守', wish: '厄除', priceYen: 1400, sourceUrl: 'https://www.seimeijinja.jp/omamori/', checkedAt: '2026-12-26' },
  { id: 'seimei-jinja-s2-26', place: 'seimei-jinja', name: '病氣平癒守', nameJa: '病気平癒守', wish: '病氣平癒', priceYen: 3200, sourceUrl: 'https://www.seimeijinja.jp/omamori/', checkedAt: '2026-12-26' },
  { id: 'horikoshi-jinja-s2-27', place: 'horikoshi-jinja', name: '堀越神社御守', nameJa: '堀越神社御守り', wish: '福壽招來、諸願成就', priceYen: 1000, sourceUrl: 'https://www.horikoshijinja.or.jp/omamori', checkedAt: '2026-12-26' },
  { id: 'horikoshi-jinja-s2-28', place: 'horikoshi-jinja', name: '桃守', nameJa: '桃守り', wish: '除魔、厄除、病氣平癒', priceYen: 1500, sourceUrl: 'https://www.horikoshijinja.or.jp/omamori', checkedAt: '2026-12-26' },
  { id: 'horikoshi-jinja-s2-29', place: 'horikoshi-jinja', name: 'こけざる之梅', nameJa: 'こけざるの梅', wish: '事業安全、考試合格', priceYen: 1000, sourceUrl: 'https://www.horikoshijinja.or.jp/omamori', checkedAt: '2026-12-26' },
  { id: 'sensoji-s3-1', place: 'sensoji', name: '本尊守', nameJa: '本尊守', wish: '心願成就', priceYen: 500, sourceUrl: 'https://senso-ji.online/?pid=154379950', checkedAt: '2026-12-26' , photoFile: 'Omamoris - 御守.jpg' },
  { id: 'sensoji-s3-2', place: 'sensoji', name: '心願成就守', nameJa: '心願成就守', wish: '心願成就', priceYen: 1000, sourceUrl: 'https://senso-ji.online/?keyword=&mode=srh', checkedAt: '2026-12-26' },
  { id: 'sensoji-s3-3', place: 'sensoji', name: '雷門合格守', nameJa: '雷門合格守', wish: '難關突破、合格', priceYen: 2000, sourceUrl: 'https://senso-ji.online/?cbid=2649194&csid=0&mode=cate', checkedAt: '2026-12-26' },
  { id: 'sensoji-s3-4', place: 'sensoji', name: '金運守', nameJa: '金運守', wish: '金運、生意興隆', priceYen: 1000, sourceUrl: 'https://senso-ji.online/?pid=154406361', checkedAt: '2026-12-26' },
  { id: 'shitennoji-s3-5', place: 'shitennoji', name: '聖德太子和守', nameJa: '聖徳太子 和守', wish: '出人頭地、工作成就', priceYen: 700, sourceUrl: 'https://www.shitennoji.or.jp/amulet/page/4/', checkedAt: '2026-12-26' },
  { id: 'shitennoji-s3-6', place: 'shitennoji', name: '夢結守', nameJa: '夢結び守', wish: '結緣、戀愛成就', priceYen: 700, sourceUrl: 'https://www.shitennoji.or.jp/amulet/page/4/', checkedAt: '2026-12-26' },
  { id: 'shitennoji-s3-7', place: 'shitennoji', name: '聖德太子出世御守', nameJa: '聖徳太子 出世御守', wish: '出人頭地、合格勝利', priceYen: 700, sourceUrl: 'https://www.shitennoji.or.jp/amulet/page/7/', checkedAt: '2026-12-26' },
  { id: 'shitennoji-s3-8', place: 'shitennoji', name: '大般若理趣分御守', nameJa: '大般若理趣分 御守', wish: '病氣平癒、健康長壽', priceYen: 2000, sourceUrl: 'https://www.shitennoji.or.jp/amulet/', checkedAt: '2026-12-26' },
  { id: 'tsurugaoka-hachimangu-s3-9', place: 'tsurugaoka-hachimangu', name: '開運根付守', nameJa: '開運根付守', wish: '身心健全、開運招福', priceYen: 1000, sourceUrl: 'https://www.hachimangu.or.jp/pray/omamori.html', checkedAt: '2026-12-26' },
  { id: 'tsurugaoka-hachimangu-s3-10', place: 'tsurugaoka-hachimangu', name: '鳩鈴守', nameJa: '鳩鈴守', wish: '開運', priceYen: 1000, sourceUrl: 'https://www.hachimangu.or.jp/pray/omamori.html', checkedAt: '2026-12-26' },
  { id: 'tsurugaoka-hachimangu-s3-11', place: 'tsurugaoka-hachimangu', name: '刀守', nameJa: '刀守', wish: '厄除', priceYen: 1000, sourceUrl: 'https://hachimangu.raku-uru.jp/item-detail/987488', checkedAt: '2026-12-26' },
  { id: 'tsurugaoka-hachimangu-s3-12', place: 'tsurugaoka-hachimangu', name: '勝守', nameJa: '勝守', wish: '勝運', priceYen: 1500, sourceUrl: 'https://hachimangu.raku-uru.jp/item-detail/987487', checkedAt: '2026-12-26' },
  { id: 'ikuta-jinja-s3-13', place: 'ikuta-jinja', name: '結緣守「たまき」', nameJa: '縁結び守「たまき」', wish: '良緣', sourceUrl: 'https://ikutajinja.or.jp/amulet', checkedAt: '2026-12-26' },
  { id: 'ikuta-jinja-s3-14', place: 'ikuta-jinja', name: '幸守「八重之糸」', nameJa: '幸守「八重の糸」', wish: '良緣、幸福', sourceUrl: 'https://ikutajinja.or.jp/amulet', checkedAt: '2026-12-26' },
  { id: 'ikuta-jinja-s3-15', place: 'ikuta-jinja', name: '安產守', nameJa: '安産守', wish: '安產', sourceUrl: 'https://ikutajinja.or.jp/amulet', checkedAt: '2026-12-26' },
  { id: 'ikuta-jinja-s3-16', place: 'ikuta-jinja', name: '金運守', nameJa: '金運守', wish: '金運', sourceUrl: 'https://ikutajinja.or.jp/amulet', checkedAt: '2026-12-26' },
  { id: 'dazaifu-tenmangu-s3-17', place: 'dazaifu-tenmangu', name: '學業錦守', nameJa: '学業錦守', wish: '學力提升、達成目標', priceYen: 1000, sourceUrl: 'https://dazaifutenmangu-gokigan.jp/?pid=150762853', checkedAt: '2026-12-26' , photoFile: 'Omamori of Dazaifu Tenman-gu.jpg' },
  { id: 'dazaifu-tenmangu-s3-18', place: 'dazaifu-tenmangu', name: '學業和守', nameJa: '学業和守', wish: '學業成就', sourceUrl: 'https://dazaifutenmangu-gokigan.jp/?cbid=2599001&csid=3&mode=cate', checkedAt: '2026-12-26' },
  { id: 'dazaifu-tenmangu-s3-19', place: 'dazaifu-tenmangu', name: '學業巾著守', nameJa: '学業巾着守', wish: '學業成就', sourceUrl: 'https://dazaifutenmangu-gokigan.jp/?cbid=2599001&csid=3&mode=cate', checkedAt: '2026-12-26' },
  { id: 'dazaifu-tenmangu-s3-20', place: 'dazaifu-tenmangu', name: '學業鋼守', nameJa: '学業鋼守', wish: '學業成就', sourceUrl: 'https://dazaifutenmangu-gokigan.jp/?cbid=2599001&csid=3&mode=cate', checkedAt: '2026-12-26' },
  { id: 'hokkaido-jingu-s3-21', place: 'hokkaido-jingu', name: '肌守', nameJa: '肌守り', wish: '隨身護身', priceYen: 500, sourceUrl: 'https://www.hokkaidojingu.or.jp/charm.html', checkedAt: '2026-12-26' },
  { id: 'hokkaido-jingu-s3-22', place: 'hokkaido-jingu', name: '健康守', nameJa: '健康守り', wish: '健康', priceYen: 1000, sourceUrl: 'https://www.hokkaidojingu.or.jp/charm.html', checkedAt: '2026-12-26' },
  { id: 'hokkaido-jingu-s3-23', place: 'hokkaido-jingu', name: '厄除守', nameJa: '厄除守り', wish: '厄除', priceYen: 1000, sourceUrl: 'https://www.hokkaidojingu.or.jp/charm.html', checkedAt: '2026-12-26' },
  { id: 'hokkaido-jingu-s3-24', place: 'hokkaido-jingu', name: '金運守', nameJa: '金運守り', wish: '金運', priceYen: 1000, sourceUrl: 'https://www.hokkaidojingu.or.jp/charm.html', checkedAt: '2026-12-26' },
  { id: 'tsurugaoka-gokaku', place: 'tsurugaoka-hachimangu', name: '合格守', nameJa: '合格守', wish: '考試、就職合格', priceYen: 800, sourceUrl: 'https://www.hachimangu.or.jp/pray/omamori.html', checkedAt: '2026-12-26' },
  { id: 'tsurugaoka-enmusubi', place: 'tsurugaoka-hachimangu', name: '結緣守', nameJa: '縁結守', wish: '戀愛良緣', priceYen: 1000, sourceUrl: 'https://www.hachimangu.or.jp/pray/omamori.html', checkedAt: '2026-12-26' },
  { id: 'tsurugaoka-hana', place: 'tsurugaoka-hachimangu', name: '花守', nameJa: '花守', wish: '開運開花', priceYen: 800, sourceUrl: 'https://www.hachimangu.or.jp/pray/omamori.html', checkedAt: '2026-12-26' },
  { id: 'tsurugaoka-orizuru', place: 'tsurugaoka-hachimangu', name: '折鶴守', nameJa: '折鶴守', wish: '心願成就', priceYen: 1000, sourceUrl: 'https://www.hachimangu.or.jp/pray/omamori.html', checkedAt: '2026-12-26' },
  { id: 'fushimi-inari-tassei-kagi', place: 'fushimi-inari', name: '達成之鑰守', nameJa: '達成のかぎ守', wish: '目標達成、開運招福', sourceUrl: 'https://travelers.co.jp/2017/12/20/post-0-292/', checkedAt: '2026-12-27', popular: true },
  { id: 'kiyomizudera-sakura-rin', place: 'kiyomizudera', name: '開運櫻鈴', nameJa: '開運桜鈴（随求桜鈴）', wish: '開運招福、心願成就', sourceUrl: 'https://livejapan.com/ja/in-kansai/in-pref-kyoto/in-gion_kawaramachi_kiyomizu-dera-temple/article-a2000148/', checkedAt: '2026-12-27', popular: true },
  { id: 'hourinji-oshi-hana', place: 'hourinji-tokyo', name: '推花守', nameJa: '推し花まもり（押花守り）', wish: '諸緣吉祥、良緣成就', sourceUrl: 'https://tabizine.jp/article/654272/', checkedAt: '2026-12-27', popular: true },
  { id: 'asakusa-jinja-daijobu', place: 'asakusa-jinja', name: '沒問題守', nameJa: '大丈夫守', wish: '消除煩惱、心安平安', sourceUrl: 'https://asakusajinja.jp/juyohin/', checkedAt: '2026-12-27', popular: true },
  { id: 'toyokuni-osaka-kinun', place: 'toyokuni-jinja-osaka', name: '金運守', nameJa: '金運守', wish: '金運上升', sourceUrl: 'https://www.osaka-hokokujinja.org/omamori/', checkedAt: '2026-12-27' },
  { id: 'toyokuni-osaka-hyotan', place: 'toyokuni-jinja-osaka', name: '葫蘆根付守', nameJa: 'ひょうたん根付守', wish: '出世開運', sourceUrl: 'https://www.osaka-hokokujinja.org/omamori/', checkedAt: '2026-12-27' },
  { id: 'toyokuni-osaka-kachi', place: 'toyokuni-jinja-osaka', name: '勝守', nameJa: '勝守', wish: '勝負必勝', sourceUrl: 'https://www.osaka-hokokujinja.org/omamori/', checkedAt: '2026-12-27' },
  { id: 'nashinoki-hagi', place: 'nashinoki-jinja', name: '萩御守', nameJa: '萩御守', wish: '萩之宮招牌守護', priceYen: 1000, sourceUrl: 'https://www.nashinoki.jp/%E8%A4%87%E8%A3%BD-%E6%8E%88%E4%B8%8E%E5%93%81', checkedAt: '2026-12-27' },
  { id: 'nashinoki-enmusubi', place: 'nashinoki-jinja', name: '結緣御守', nameJa: 'えんむすび御守', wish: '良緣', priceYen: 1000, sourceUrl: 'https://www.nashinoki.jp/%E8%A4%87%E8%A3%BD-%E6%8E%88%E4%B8%8E%E5%93%81', checkedAt: '2026-12-27' },
  { id: 'nashinoki-hagi-suzu', place: 'nashinoki-jinja', name: '萩鈴', nameJa: '萩鈴', wish: '平安守護', priceYen: 1000, sourceUrl: 'https://www.nashinoki.jp/%E8%A4%87%E8%A3%BD-%E6%8E%88%E4%B8%8E%E5%93%81', checkedAt: '2026-12-27' },
  { id: 'namiyoke-hada', place: 'namiyoke-inari', name: '肌守', nameJa: 'はだ守り', wish: '隨身護身', priceYen: 1000, sourceUrl: 'https://www.namiyoke.or.jp/omamori.html', checkedAt: '2026-12-27' },
  { id: 'namiyoke-kinun', place: 'namiyoke-inari', name: '惠比壽大黑金運守', nameJa: '恵比寿・大黒天 金運守り', wish: '金運', priceYen: 1000, sourceUrl: 'https://www.namiyoke.or.jp/omamori.html', checkedAt: '2026-12-27' },
  { id: 'namiyoke-shigoto', place: 'namiyoke-inari', name: '工作守', nameJa: '仕事守り', wish: '工作順利', priceYen: 1000, sourceUrl: 'https://www.namiyoke.or.jp/omamori.html', checkedAt: '2026-12-27' },
  { id: 'kashii-hada', place: 'kashii-gu', name: '肌守', nameJa: '肌守', wish: '隨身護身', priceYen: 1000, sourceUrl: 'https://kashiigu.com/goshinsatsu-omamori', checkedAt: '2026-12-27' },
  { id: 'kashii-kanai', place: 'kashii-gu', name: '叶守', nameJa: '叶守', wish: '心願成就', priceYen: 1000, sourceUrl: 'https://kashiigu.com/goshinsatsu-omamori', checkedAt: '2026-12-27' },
  { id: 'kashii-mihashira', place: 'kashii-gu', name: '御柱守', nameJa: '御柱守', wish: '家內安全', priceYen: 1500, sourceUrl: 'https://kashiigu.com/goshinsatsu-omamori', checkedAt: '2026-12-27' },
  { id: 'nishinomiya-daifuku', place: 'nishinomiya-jinja', name: '大福惠比壽', nameJa: '大福えびす', wish: '福運', priceYen: 500, sourceUrl: 'https://nishinomiya-ebisu.com/item/', checkedAt: '2026-12-27' },
  { id: 'nishinomiya-shobai', place: 'nishinomiya-jinja', name: '商賣繁盛開運守', nameJa: '商売繁盛開運守', wish: '生意興隆', priceYen: 800, sourceUrl: 'https://nishinomiya-ebisu.com/item/', checkedAt: '2026-12-27' },
  { id: 'nishinomiya-kinun', place: 'nishinomiya-jinja', name: '金運守', nameJa: '金運守', wish: '金運', priceYen: 800, sourceUrl: 'https://nishinomiya-ebisu.com/item/', checkedAt: '2026-12-27' },
  { id: 'mikami-ogushi', place: 'mikami-jinja', name: '御櫛守', nameJa: '御櫛守', wish: '美髮、頭髮健康', priceYen: 800, sourceUrl: 'https://mikami-jinjya-kyoto.com/items/', checkedAt: '2026-12-27' },
  { id: 'mikami-fukugami', place: 'mikami-jinja', name: '福髮守', nameJa: '福髪守', wish: '頭髮健康', priceYen: 1000, sourceUrl: 'https://mikami-jinjya-kyoto.com/items/', checkedAt: '2026-12-27' },
  { id: 'mikami-takumi', place: 'mikami-jinja', name: '匠守', nameJa: '匠守', wish: '技藝精進', priceYen: 1800, sourceUrl: 'https://mikami-jinjya-kyoto.com/items/', checkedAt: '2026-12-27' },
  { id: 'sumiyoshi-fukuoka-sumiyoshi', place: 'sumiyoshi-fukuoka', name: '住吉守', nameJa: '住吉守', wish: '平安守護', priceYen: 1200, sourceUrl: 'https://www.nihondaiichisumiyoshigu.jp/amulets/', checkedAt: '2026-12-27' },
  { id: 'sumiyoshi-fukuoka-hoshi', place: 'sumiyoshi-fukuoka', name: '星守', nameJa: '星守', wish: '開運', priceYen: 1200, sourceUrl: 'https://www.nihondaiichisumiyoshigu.jp/amulets/', checkedAt: '2026-12-27' },
  { id: 'sumiyoshi-fukuoka-yume', place: 'sumiyoshi-fukuoka', name: '夢叶守', nameJa: '夢叶守', wish: '夢想成真', priceYen: 1000, sourceUrl: 'https://www.nihondaiichisumiyoshigu.jp/amulets/', checkedAt: '2026-12-27' },
  { id: 'shinagawa-hada', place: 'shinagawa-jinja', name: '肌守', nameJa: '肌守', wish: '隨身護身', priceYen: 500, sourceUrl: 'https://shinagawajinja.tokyo/prayer/gokito_company.pdf', checkedAt: '2026-12-28' },
  { id: 'shinagawa-kotsu-small', place: 'shinagawa-jinja', name: '交通安全守（小）', nameJa: '交通安全守・小', wish: '交通安全', priceYen: 500, sourceUrl: 'https://shinagawajinja.tokyo/prayer/gokito_company.pdf', checkedAt: '2026-12-28' },
  { id: 'shinagawa-kotsu-large', place: 'shinagawa-jinja', name: '交通安全守（大）', nameJa: '交通安全守・大', wish: '交通安全', priceYen: 1000, sourceUrl: 'https://shinagawajinja.tokyo/prayer/gokito_company.pdf', checkedAt: '2026-12-28' },
  { id: 'okunitama-happo', place: 'okunitama-jinja', name: '八方除御守', nameJa: '八方除御守', wish: '八方除', priceYen: 800, sourceUrl: 'https://www.ookunitamajinja.or.jp/ofuda/', checkedAt: '2026-12-28' },
  { id: 'okunitama-enmusubi', place: 'okunitama-jinja', name: '結緣御守', nameJa: 'えんむすび御守', wish: '良緣', priceYen: 1000, sourceUrl: 'https://www.ookunitamajinja.or.jp/ofuda/', checkedAt: '2026-12-28' },
  { id: 'okunitama-kozuchi', place: 'okunitama-jinja', name: '開運小槌御守', nameJa: '開運小槌御守', wish: '開運', priceYen: 800, sourceUrl: 'https://www.ookunitamajinja.or.jp/ofuda/', checkedAt: '2026-12-28' },
  { id: 'okunitama-shintai', place: 'okunitama-jinja', name: '身體安全御守', nameJa: '身体安全御守', wish: '健康安全', priceYen: 800, sourceUrl: 'https://www.ookunitamajinja.or.jp/ofuda/', checkedAt: '2026-12-28' },
];
