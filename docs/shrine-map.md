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

## 相關貼文

`src/data/shrines.ts` 的 `threadsUrl` 可以填一篇或多篇，依序顯示：

```ts
threadsUrl: 'https://www.threads.com/@a/post/1',
threadsUrl: ['https://www.threads.com/@a/post/1', 'https://www.threads.com/@b/post/2'],
```

## 新增地點

- 座標、步行時間以 Google 地圖與官網為準。
- 開頁面點 Google 地圖按鈕；若出現搜尋清單而不是地點頁，加上 `mapQuery` 填更精確的搜尋字。

## 新增地區

1. `src/data/shrines.ts`：`ShrineCity` 與 `CITY_LABELS`（會自動出現在「更多地區」選單）
2. `test/shrines.test.ts`：`CITY_BOUNDS` 填該地區的經緯度範圍
3. `scripts/build-shrine-rail.mjs`：`AREAS` 填範圍，執行 `npm run build:shrine-rail` 產生鐵路圖

提交前執行 `npm test`。
