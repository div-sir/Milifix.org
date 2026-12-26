# 神社地圖：日常維護

給負責新增地點、貼文與照片的人（muse）。資料都在 `src/data/`，介面不用動。

## 補照片

```bash
npm run fetch:shrine-photos            # 只補缺的
npm run fetch:shrine-photos -- SLUG    # 重抓指定的
```

- 請在一般家用或公司網路執行；雲端共用網路會被 Wikimedia 限流。
- 對方要求等待時程式會自己等；抓不到的會跳過，之後再執行一次即可，不會重抓已有的。
- 只用授權清楚的 Wikimedia Commons 照片，作者與授權會自動標示。不要手動放來源不明的圖片。
- 同名神社很多，提交前請打開 `public/shrine-map/photos/` 看一眼有沒有抓錯。抓錯或找不到時，
  在 `scripts/fetch-shrine-photos.mjs` 的 `TITLES`（日文維基條目名）或 `FILES`（Commons 檔名）指定，再重抓那一間。
- 提交 `public/shrine-map/photos/` 與 `src/data/shrine-photos.json`。

## 御守

`src/data/omamori.ts` 放平常就能受領的御守（期間限定的放 `limited-items.ts`），會顯示在地點介紹與右側「精選」。

- 價格只填官網或現場看得到的，附 `sourceUrl` 與 `checkedAt`；查不到就不填，介面會寫「金額以現場為準」。
- 官網商品照有版權，不能直接用。到 Wikimedia Commons 找照片，把檔名填在 `photoFile`，再執行補照片的指令。

右側「精選」的「推薦」就是 `shrines.ts` 的 `RECOMMENDED`；「最新限定」依 `limited-items.ts` 的開始日自動排。

## 祭典日曆

`/zh/shrine-map/festivals/` 有橫向時間表（預設）與清單兩種看法，合併兩份資料，也會產生可加入或訂閱的日曆檔。
橫幅照片用該神社的照片，沒有照片就用紋章；補了照片會自動換上。

- `src/data/festivals.ts`：每年固定舉辦的祭典，填日期規則，之後每年自動推算。介面標示「往年日期」。
- `src/data/limited-items.ts` 的 `type: 'festival'`：神社公告的單次活動，或固定祭典當年的正式日期。
  同一間、同一天開始的，會以公告為準；正式日期和推算不同天時，兩筆會並存，請先改 `festivals.ts` 的規則。

依農曆或每年另行公告的祭典（例如嚴島管絃祭、神田祭），等公布後加到 `limited-items.ts`。

日曆與「加到日曆」的檔案在部署時產生，網站至少每幾個月要部署一次，往後的日期才會補上。

## 紋章

`src/data/shrine-crests.ts` 填神紋／寺紋與 Commons 檔名，再執行補照片的指令，打開介紹時就會出現浮水印。
以官網或日文維基寫明的為準，不確定就不要加。

## 照片與版權

神社官網的商品照不能直接用，非營利也一樣。可以用的是：Wikimedia Commons 上授權明確的、自己拍的，或取得神社書面同意的。

## 相關貼文

`src/data/shrines.ts` 的 `threadsUrl` 可以填一篇或多篇，依序顯示：

```ts
threadsUrl: 'https://www.threads.com/@a/post/1',
threadsUrl: ['https://www.threads.com/@a/post/1', 'https://www.threads.com/@b/post/2'],
```

## 新增地點

- 座標、步行時間以 Google 地圖與官網為準。
- 難度（輕鬆／普通／費力）由 `nearestStation` 與 `walkMinutes` 自動推算；要搭車請寫「○○站轉公車」或「轉渡輪」。
  參拜本身就要爬很多階梯或山路時，加上 `climb: true`。
- 開頁面點 Google 地圖按鈕；若出現搜尋清單而不是地點頁，加上 `mapQuery` 填更精確的搜尋字。

## 新增地區

1. `src/data/shrines.ts`：`ShrineCity` 與 `CITY_LABELS`（會自動出現在「更多地區」選單）
2. `test/shrines.test.ts`：`CITY_BOUNDS` 填該地區的經緯度範圍
3. `scripts/build-shrine-rail.mjs`：`REGIONS` 填範圍（要接機場或鄰近景點的線，路線代碼加在 `lines`），執行 `npm run build:shrine-rail` 產生鐵路圖。新的點離現有範圍太遠時也要改這裡，`npm test` 會提醒

提交前執行 `npm test`。
