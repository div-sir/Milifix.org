# 神社地圖：日常維護

給負責新增地點、貼文與照片的人（muse）。資料都在 `src/data/`，介面不用動。

改畫面前先看 [設計規範](shrine-map-design.md)。

## muse 的工作

介面由 Claude 負責；下面這些資料由 muse 負責補上並持續更新：

1. **金額**：限定品與常設御守的 `priceYen`。
2. **時限**：限定品的 `start`、`end`。公告只寫「送完為止」就不填 `end`，介面會照樣標示。
3. **圖片**：地點照片與御守照片（來源限制見「補照片」與「照片與版權」）。
4. **限定商品消息**：新的限定御守、御朱印、御朱印帳，加到 `src/data/limited-items.ts`。
5. **整理各神社的商品**（有空就做，不急）：把每一間的御守等授與品整理進頁面，依這個順序：
   1. 限定品 → `limited-items.ts`，會自動排在介紹的最上面。
   2. 推薦地點（清單標 ★）的招牌、人氣款 → `omamori.ts`，加 `popular: true` 就會排最前面並標「人氣」。
      官網或報導有寫明是招牌、人氣才標，不要自己判斷。
   3. 其他常設御守 → `omamori.ts`。
   還沒整理的地點，執行下面的指令就會列出來。一次做幾間、分批提交即可。
6. **英文與日文翻譯**：新增或改寫的文字要翻，做法見「英文與日文」。

先看還缺什麼：

```bash
npm run list:shrine-gaps
```

每一筆都要附 `sourceUrl` 與 `checkedAt`；查不到的就留空，不要猜。

### 限定商品怎麼填

`type` 決定日曆與搜尋的分類：`omamori` 御守、`goshuin` 御朱印、`goshuincho` 御朱印帳、`festival` 祭典・活動。
加一筆之後，地圖的限定分頁、地點介紹、「祭典・限定日曆」與搜尋會一起更新；結束後自動消失。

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
- 照片見下面「商品照」。

## 商品照

限定品與常設御守都一樣：到 Wikimedia Commons 找到**同一款**的照片，把檔名填在 `photoFile`，再執行補照片的指令。
限定品有了商品照，卡片、時間表與「精選」會自動從神社照片換成商品照；沒有就維持神社照片。

- 去年的款式或別間神社的不要用，寧可留空。
- 官網商品照有版權，不能直接用。自己拍的或取得書面同意的，先上傳到 Wikimedia Commons 再填檔名（書面同意要依 Commons 的流程附上）。
- 限定品的照片存成 `public/shrine-map/photos/limited/<id>.webp`，作者與授權在 `src/data/limited-photos.json`，兩個都要提交。

右側「精選」的「推薦」就是 `shrines.ts` 的 `RECOMMENDED`；「最新限定」依 `limited-items.ts` 的開始日自動排。

## 祭典・限定日曆

`/zh/shrine.map/festivals/` 有橫向時間表（預設）與清單兩種看法，可依種類（可複選）與地區篩選，合併兩份資料，每一項都能加到日曆。
限定御守、御朱印、御朱印帳也會出現；沒有結束日的會標「起，送完為止」，60 天後自動消失。
橫幅照片優先用商品照，其次是該神社的照片，都沒有就用紋章；補了照片會自動換上。

- `src/data/festivals.ts`：每年固定舉辦的祭典，填日期規則，之後每年自動推算。介面標示「往年日期」。
- `src/data/limited-items.ts`：限定品，以及 `type: 'festival'` 的活動——神社公告的單次活動，或固定祭典當年的正式日期。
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

## 英文與日文

網站有繁中（`/zh/shrine.map/`）、日文（`/ja/shrine.map/`）、英文（`/shrine.map/`）三版，第一次來依系統語言自動切換，設定裡可以改。
資料檔一律寫繁中，譯文放在另外兩個檔案，用繁中原文當 key：

- `src/i18n/shrine/data.en.json`、`src/i18n/shrine/data.ja.json`

例如新增了 `whyGo: '在原宿旁走進一片都心森林…'`，就在兩個檔案各加一行 `"在原宿旁走進一片都心森林…": "譯文"`。
繁中原文改了一個字，key 也要跟著改。

- 要翻：名稱、`area`、`nearestStation`、`whyGo`、`highlights`、`note`、御守的 `name` 與 `wish`、限定品與祭典的 `title` 與 `summary`、`sourceName`、紋章名稱。
- 名稱類的日文可以不填，會直接用 `nameJa`、`titleJa`。
- 沒翻也不會壞，英、日文頁會先顯示日文名稱或繁中。`npm run list:shrine-gaps` 最後會列出還沒翻的。

介面按鈕等文字在 `ui.en.json`、`ui.ja.json`，由 Claude 維護；只有新增地區時，要把地區名稱加進這兩個檔案。

## 新增地區

1. `src/data/shrines.ts`：`ShrineCity` 與 `CITY_LABELS`（地圖拉遠時會自動出現該地區的標記），名稱的譯文加到 `src/i18n/shrine/ui.en.json` 與 `ui.ja.json`
2. `test/shrines.test.ts`：`CITY_BOUNDS` 填該地區的經緯度範圍
3. `scripts/build-shrine-rail.mjs`：`REGIONS` 填範圍（要接機場或鄰近景點的線，路線代碼加在 `lines`），執行 `npm run build:shrine-rail` 產生鐵路圖。新的點離現有範圍太遠時也要改這裡，`npm test` 會提醒

提交前執行 `npm test`。
