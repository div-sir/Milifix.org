// 近期限定御守／御朱印。顯示在神社地圖的「限定御守・御朱印」分頁與該地點的介紹裡。
//
// 新增方式：在 LIMITED_ITEMS 加一筆，不必排序，也不必刪舊的。
// - 只收看得到公告或報導的品項，sourceUrl 必填；查不到的日期、金額就省略，不要猜。
// - 已結束的會自動隱藏；沒寫 end（送完為止）的，開始 60 天後自動隱藏。
// - place 填 shrines.ts 裡的 slug；日期用日本日期 YYYY-MM-DD。
// - summary 一句話說明「特別在哪」，40 字內。圖片有版權，不放。
// - npm test 會檢查以上格式。

export type LimitedType = 'goshuin' | 'omamori';

export const LIMITED_TYPE_LABELS: Record<LimitedType, string> = {
  goshuin: '御朱印',
  omamori: '御守',
};

export interface LimitedItem {
  id: string;
  /** 對應 shrines.ts 的 slug */
  place: string;
  type: LimitedType;
  title: string;
  summary: string;
  start: string;
  /** 省略代表公告只寫數量限定／送完為止 */
  end?: string;
  /** 初穗料（日圓） */
  priceYen?: number;
  sourceUrl: string;
  sourceName: string;
  /** 最後一次核對來源的日期 */
  checkedAt: string;
}

export const LIMITED_ITEMS: LimitedItem[] = [
  {
    id: 'shiba-daijingu-kyoun-2027',
    place: 'shiba-daijingu',
    type: 'omamori',
    title: '2027 強運御守',
    summary: '數量限定，每人最多 5 個，只在現場授與；1/1 早上 8 點會再補一批。',
    start: '2026-12-05',
    priceYen: 1000,
    sourceUrl: 'https://terukosan.com/goriyakusan-shiba-daijingu-lucky-amulet-20261210/',
    sourceName: 'キニナル',
    checkedAt: '2026-12-25',
  },
  {
    id: 'heian-jingu-shogatsu-2027',
    place: 'heian-jingu',
    type: 'goshuin',
    title: '羊年正月御朱印',
    summary: '畫上蓬鬆的小羊，祈求平和安穩的一年。',
    start: '2027-01-01',
    end: '2027-01-15',
    priceYen: 500,
    sourceUrl: 'https://topics.smt.docomo.ne.jp/article/miyoca/trend/miyoca-5155',
    sourceName: 'みよか',
    checkedAt: '2026-12-25',
  },
  {
    id: 'sumiyoshi-taisha-shogatsu-2027',
    place: 'sumiyoshi-taisha',
    type: 'goshuin',
    title: '住吉人形刺繡御朱印',
    summary: '用刺繡呈現羊年住吉人形與本殿屋頂，數量限定。',
    start: '2027-01-01',
    priceYen: 1000,
    sourceUrl: 'https://miyoca.jp/go/5260',
    sourceName: 'みよか',
    checkedAt: '2026-12-25',
  },
  {
    id: 'hochigai-jinja-shogatsu-2027',
    place: 'hochigai-jinja',
    type: 'goshuin',
    title: '初日出松竹梅御朱印',
    summary: '新年第一道日出配松竹梅，祈求出行與搬家平安。',
    start: '2027-01-01',
    end: '2027-02-03',
    priceYen: 500,
    sourceUrl: 'https://miyoca.jp/go/5260',
    sourceName: 'みよか',
    checkedAt: '2026-12-25',
  },
];
