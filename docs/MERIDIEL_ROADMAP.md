# Meridiel 開發進度與未完成任務

最後更新：2026-12-29

本文件是 `milifix.com/meridiel/` 的唯一後續工作清單。完成項目保留簡短紀錄；未完成項目依風險排序，只有符合驗收條件才可勾選。

## 已完成

- [x] 首頁預設為「12A 靠窗座位」，可切換白天、夕陽和星夜並下載直式桌布。`?cover=airport` 保留原機場版的客機、塔台、跑道與三幅可切換的地景。客機起飛動畫支援減少動態效果，目的地提供當地時間及桌布下載。提供繁中、英文與日文，深淺主題與主站同步。範例採用獨立的唯讀地圖。
- [x] 地圖、航班表單與統計採用主頁的字體與配色。登機證機場代碼採用方格排版。預設 Meridiel 分享圖卡使用像素字標，保留紙本、夜空與極簡三款。
- [x] 紀錄支援城市、機場、航班、航空公司、備註搜尋，年份與收藏篩選，以及新舊或距離排序。篩選結果同步反映在地球、統計與分享工作室。
- [x] 3D 控制列與 2D 地圖。3D 初始化失敗時切換到平面地圖，提供重試。手機可以分頁查看紀錄和統計。
- [x] 新增表單預估里程與時間，支援交換機場、日期與重複檢查。登機證支援收藏與帶入反向航線新增回程。
- [x] 分享連結採用分享工作室選定的年份與目前篩選結果。變更圖卡內容時清除前次產生的手機分享檔。
- [x] 同一分頁依序寫入 Drive，確認成功才顯示已同步。模擬首次寫入失敗與手動重連。多裝置同時編輯仍待處理。

- [x] 路由與本機資料持久化修復（PR #62）
- [x] Local-first 訪客模式與 Google Drive 選用同步（PR #63）
- [x] 桌面、手機版面與視覺整理（PR #64）
- [x] 啟動效能與載入狀態改善（PR #65）
- [x] UI bundle、模組邊界與全域變數整理（PR #66–#67）
- [x] 3D globe、OpenFlights、Google Identity Services 按需載入（PR #68–#70）
- [x] 國界、旗幟、OpenFlights 與字型改為同源固定資產（PR #71–#74）
- [x] 收緊 Meridiel CSP（PR #75）
- [x] 大型固定資產加入一年 immutable HTTP cache（PR #76）
- [x] 移除 OpenFlights 解析結果的重複 localStorage 快取，並清除舊 cache key（PR #77）
- [x] 第 0 階段「先別讓人失望」：真正的 CSV 匯入、移除假的分享連結、繁中／英／日介面、機場中日文搜尋別名（PR #98）
- [x] 第 1 階段「輸入簡單到不用想」：
  - 貼上訂位確認信／行程表自動找出航班（`app/text-import.js`，支援 `TPE → NRT`、`台北 (TPE) … 東京 (NRT)`、中英日期格式、無年份日期、轉機串接）
  - 掃描登機證截圖（瀏覽器 BarcodeDetector 讀 PDF417／Aztec／QR，解析 IATA BCBP；不支援的瀏覽器會提示改用貼上）
  - 所有匯入來源共用同一個驗證與預覽（`analyzeDrafts`），確認前不寫入
  - 新增表單只剩出發、抵達、日期必填；航空公司與航班編號選填，其餘收進「更多資訊」
  - 出發地預設為最常出發的機場，不再預填 SFO → JFK
  - 空白地圖顯示新手引導卡：手動新增／貼上訂位信／匯入試算表；第一趟航班加入時有慶祝提示（PR #99）
- [x] 第 2 階段「網美模式」：
  - 分享工作室：限動 9:16、貼文 4:5、方形 1:1 三種尺寸，紙本／夜空／極簡三種風格
  - 年度回顧：可選「全部」或單一年份，標題與統計跟著換
  - 15 秒內的動態影片：航線依日期一條條飛出、數字跳動，MediaRecorder 直接錄成 MP4（不支援時為 WebM）
  - 圖卡改用 canvas 直接繪製（`app/share-render.js`），移除 198 KB 的 html2canvas；圖片與影片共用同一套繪圖
  - 支援 Web Share 的手機可直接「分享…」到 IG 等 App（PR #118）
- [x] 第 3 階段「公開連結」：
  - 分享工作室可建立公開連結 `milifix.com/meridiel/s/<id>`，訪客看到唯讀的地球、紀錄與統計，並有「製作我的飛行地圖」入口
  - 只公開航線（機場、城市、國家、座標）、年月與航空公司；照片、備註、座位、航班編號、確切日期與帳號資料不離開裝置，伺服器 schema 嚴格拒絕其他欄位
  - 不需帳號：建立的瀏覽器保存隨機 owner secret，Redis 只存其 SHA-256；更新、刪除都需要 secret
  - 連結在最後一次更新後保留 400 天；建立每分鐘 5 次、讀取每分鐘 240 次的 IP 速率限制（`src/lib/meridiel-share.js`、`api/meridiel/share.js`）（PR #119）
- [x] 第 4 階段 A「聯盟總覽」：
  - 飛行統計新增「航空聯盟」：依航空公司把航段歸到星空聯盟／寰宇一家／天合聯盟，顯示航段數、英里與占比，並連到 Milifix 主站的會籍介紹
  - 成員資料附生效日期（`public/meridiel/app/alliances.js`），過去的航班依「當時」所屬聯盟計算，例如 SAS 2024-09 由星空轉天合、ITA 2026-04 加入星空、韓亞 2026-12-16 退出
  - 先以航班編號辨識航空公司，沒有航班編號時用名稱（含常見中、日文名稱）；公開分享頁同樣顯示
  - 資料更新至 2026-12；聯盟異動時更新此檔，`test/meridiel-alliances.test.ts` 鎖定各聯盟成員數（PR #120）
- [x] 瘦身：只在匯入面板與分享工作室使用的 80 組字串（×3 語言）移到 `i18n-tools.js`，隨按需載入的 tools bundle 一起下載；首次載入 JS 由 292.8 KB 降到 278.4 KB（上限 300 KB）。`data.js` 的精選機場表保留在主 bundle，讓已存的航班不需網路就能立即畫出
- [ ] 第 4 階段 B「哩程試點」：艙等／票種欄位、長榮官方累積表與會員門檻（需先蒐集並附來源）
- [ ] 主站 CMS 的聯盟成員需更新：SAS 仍列在星空聯盟、韓亞仍列在星空聯盟、ITA 仍列在天合聯盟；`program-tiers.ts` 的成員數（星空 26、寰宇 13、天合 19）也已過時

## P0：功能或資料可靠性

### 1. ~~完成或移除假的 CSV 匯入介面~~（已完成）

`app/csv-import.js` 為純函式解析器，`ImportPanel`（`modals.jsx`）負責讀檔 → 預覽 → 一次寫入。

- [x] 支援點擊選檔與 drag-and-drop
- [x] 驗證欄位、日期與 IATA 機場代碼（欄位名稱接受中／日文別名）
- [x] 匯入前顯示成功、警告與拒絕筆數，以及逐列原因
- [x] 去重（日期＋航線＋航班編號，比對既有紀錄與檔案內重複）並為每筆資料建立 ID
- [x] 匯入失敗不得留下半套資料（預覽不寫入；確認後單一 state 更新）
- [x] 可下載範本 CSV（含 BOM，Excel 開啟中文不亂碼）

驗收：桌面與手機 E2E 各涵蓋成功匯入、部分錯誤、整檔無效三種情境。

### 2. 修正 Share link 的錯誤承諾

> 第 3 階段已以伺服器快照實作真正的唯讀分享連結（見上方「已完成」）。

- [x] 在完成前把按鈕與誤導文案移除（Copy link 與「reopens this exact atlas」已刪除，僅保留 PNG 下載）
- [x] 決定真正的唯讀分享模型：後端 snapshot（Redis）
- [x] 分享內容不得包含 Google access token、email、照片 EXIF 等私密資料
- [x] 設計 snapshot 版本與過期／刪除策略（`v: 1`、400 天、owner 可刪除）

驗收：無痕瀏覽器開啟分享 URL，可還原同一份唯讀 atlas；或產品介面已不再宣稱能分享資料。

### 3. 防止多裝置 Google Drive 同步互相覆蓋

目前每次修改會覆寫同一個 JSON 檔；只在登入載入時合併一次。兩台裝置同時編輯時，較晚儲存者可能覆蓋另一台尚未拉取的修改。

- [ ] 儲存前取得 Drive revision／modifiedTime 並做 compare-and-merge
- [ ] 409／412 衝突時重新載入、依 `updatedAt` 與 tombstone 合併後重試
- [ ] 限制重試次數並向使用者顯示衝突狀態
- [ ] 測試新增、編輯、刪除在兩裝置交錯寫入的結果

驗收：自動化測試模擬兩個 client 交錯更新，任何一方的較新修改與刪除都不會消失。

### 4. 拆分照片與航班 JSON 儲存

照片目前以 base64 塞入航班陣列，再整包寫進 localStorage 與單一 Drive JSON；少量照片就可能超過瀏覽器 quota，並讓每次小修改重傳全部圖片。

- [ ] 本機照片改存 IndexedDB／OPFS，航班記錄只留 photo ID
- [ ] 雲端照片使用獨立 Drive appData 檔或可控物件儲存
- [ ] 加入壓縮尺寸、格式、單張與總量上限
- [ ] 提供既有 base64 記錄的可回復 migration

驗收：加入至少 50 張照片後，編輯一筆純文字航班不需重新序列化／上傳全部圖片；quota 不足時資料不遺失。

### 5. 修正日期欄位重複 wrapper

- [x] 移除重複 wrapper（目前原始碼只剩單一 `.field-date`）
- [x] 點擊日期欄以外的 Airline／Aircraft 欄位不得開啟 date picker（移除重複 wrapper 後已不再發生）
- [x] 補一個回歸測試（`e2e/site.spec.ts`：只有日期欄會呼叫 `showPicker`）

## P1：產品品質

### 5b. 初始 JS 預算即將用完

第 1 階段後 Meridiel 初始 JS 為 293 KB／300 KB。第 2 階段（分享圖卡版型、動態影片）前必須先把匯入流程（CSV、貼上、掃描）與分享模組改為按需載入。

- [x] 匯入面板與分享工作室拆成 `compiled/tools.bundle.js`，用到時才載入，版本號為內容雜湊（初始 JS 293 KB → 278 KB）
- [ ] 預算測試保留至少 30 KB 餘裕（本版初始 JS 約 282 KB，餘裕約 18 KB）

### 6. 自動產生內容雜湊資產名稱

`npm run build:meridiel` 會計算入口 CSS、JS 和延後載入的 tools bundle 的 SHA-256 前 12 碼作為版本，並改寫 `index.html`。固定地理資料、字型、地球引擎仍由各載入器管理。

- [ ] build 產生 hash filename 或 asset manifest
- [ ] 自動重寫 `index.html` 與 lazy-loader URL
- [x] CI 驗證入口檔和樣式表的版本與實際內容相符（`test/meridiel-journal.test.ts`）

驗收：修改任何 app source 後，輸出檔名與 HTML 引用自動更新，不需要手動改日期字串。

### 7. Modal 鍵盤與螢幕閱讀器完整化

- [x] 加上 `role="dialog"`、`aria-modal` 與標題關聯
- [x] 開啟時把焦點移入 modal，Tab 不得逃到背景（`UI.useDialog`）
- [x] 關閉後把焦點還給觸發按鈕
- [x] 鎖定背景捲動，並以 `inert` 隔離背景（提示訊息區除外）
- [x] Escape 關閉；在機場建議清單中按 Escape 只關清單、不會關掉整個表單
- [x] 提示訊息（toast）加上 `role="status"`、`aria-live`，錯誤會被螢幕閱讀器讀出

驗收：鍵盤可完整操作 Add/Edit/Share modal，axe 無 serious／critical dialog 違規。

### 8. 資料備份與還原（已完成）

從帳號選單或空白地圖開啟「備份與還原」。JSON v1 含航班、收藏、內嵌照片和刪除紀錄，不含登入和公開連結金鑰。還原相容原先的陣列格式，依 ID、修改時間與刪除時間合併。檔案裡沒有的本機航班會保留。已連接 Drive 時，確認還原後與一般編輯一樣會同步。CSV 僅匯出有效航班的文字欄位。

- [x] 匯出版本化 JSON 與標準 CSV
- [x] JSON 還原前顯示差異與新增／更新／刪除數量
- [x] schema migration 可讀取舊版本
- [x] 提供「只下載、不上雲」的本機備份路徑

驗收：全新瀏覽器可由匯出檔完整還原航班、刪除 tombstone 與照片引用。

### 9. 國際化

- [x] 將 UI 文案抽成字典（`app/i18n.js`），不在 JSX 內散落字串
- [x] 支援 `zh-Hant`、`en`、`ja`；首次依瀏覽器語言、之後記住使用者選擇
- [x] 日期、里程、距離與數字使用 locale formatter
- [x] 缺 key 或 placeholder 不一致時 CI 失敗（`test/meridiel-i18n.test.ts`）
- [x] 機場搜尋支援常見城市中／日文名稱（`app/airport-aliases.js`）
- [ ] SEO title、description（靜態 `index.html` 仍為英文）

驗收：三語核心流程無英文 fallback；缺 key 時 CI 失敗。

### 10. 雲端同步整合測試

- [ ] mock Google Identity Services 的成功、取消、過期與重連
- [ ] mock Drive list/load/create/update、401 retry 與 API error
- [ ] 驗證 local-only 使用者不會載入 GIS
- [ ] 驗證同步失敗時仍保留本機修改

驗收：CI 不需真實 Google 帳號即可覆蓋登入與同步狀態機。

## P2：架構與長期維護

### 11. 把 Meridiel 收進正式 TypeScript／React 建置

目前已從多個全域腳本收斂成單一 IIFE，但仍依賴 UMD React globals，source 也缺完整型別檢查。

- [ ] 建立獨立 entry 與 TypeScript types
- [ ] 移除 `window.React`／`window.ReactDOM` 依賴
- [ ] code-split globe、export renderer 與 auth
- [ ] 保留 `/meridiel/` 靜態部署與 CSP 相容性

驗收：所有 Meridiel source 進入 `tsc`／ESLint；初始 JS 不超過現有 300 KB budget。

### 12. 將大型 OpenFlights 解析移至 Web Worker

目前已用 idle chunk 避免長任務；低階手機仍需在主執行緒解析兩份 CSV 與建立搜尋索引。

- [ ] Worker 解析並回傳最小化結構
- [ ] 支援取消與超時
- [ ] 保留 curated fallback
- [ ] 用效能測試記錄主執行緒 blocking time

驗收：參考資料載入期間主執行緒沒有超過 50 ms 的 long task。

### 13. 錯誤觀測與隱私安全的診斷

- [ ] 定義可觀測事件：runtime load、reference data、PNG export、Drive sync
- [ ] 不記錄 email、token、完整航班或照片
- [ ] 提供匿名、可關閉的錯誤回報
- [ ] 建立正式環境錯誤率與同步失敗率基準

## 每個 PR 的共同完成條件

- [ ] `npm test`
- [ ] `npm run lint`
- [ ] `astro check` 為 0 errors / warnings / hints
- [ ] `npm run build`
- [ ] `npm run test:budget`
- [ ] Desktop Chromium 與 Mobile Chromium E2E
- [ ] Vercel Preview 為 `READY`，且實際頁面無 console error／CSP violation
- [ ] 若改到 immutable 資產，URL 或內容 hash 已更新
