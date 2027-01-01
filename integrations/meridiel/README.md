# Meridiel Photo Club

在專案根目錄執行 `node integrations/meridiel/preview.mjs`，再開啟 [C 款預覽](http://127.0.0.1:4397/meridiel/?cover=photo)。修改後可在另一個終端機執行 `node integrations/meridiel/preview.mjs --build` 並重新整理。

- 點拍立得、螢幕或方向鍵切換城市。按相機的縮放鍵放大取景。
- 按橘色播放鍵或「限動三連拍」預覽、下載 1080 × 1920 的 PNG。瀏覽器支援分享檔案時會顯示系統分享按鈕。
- `art.mjs` 以像素座標繪製相機、吊飾和三個城市的日夜景色。三連拍使用完整取景。
- [正式站](https://milifix.com/meridiel/) 預設為 C 款，沿用 Meridiel 的登入、地圖和語言設定。仍可用 `?cover=window` 開啟 B 款或 `?cover=airport` 開啟 A 款。`npm run build:meridiel` 會產生畫面、像素圖及辨識程式。

## 內容頁

[直接試用 12 段範例航程](http://127.0.0.1:4397/meridiel/?cover=photo&demo=1) 或從 C 款點「試用範例」。範例採唯讀模式，航班和個人紀錄分開。此預覽使用獨立的 localhost 來源，不會讀取正式網域的瀏覽器儲存空間。

- 飛行手帳可切換相簿和清單。個人模式支援建立、匯入、備份、點星號收藏，以及在登機證加上相片。
- 航線地圖可在 2D 和 3D 之間切換。播放依目前的排序逐段前進，可暫停、往前或往後。
- 集章護照將出發和抵達的機場合併，顯示篩選範圍內首次出現的年月與相關航段數。點印章可在手帳查看符合機場代碼的航班。月份圖在未指定年份時加總各年。
- 旅行拍貼機依選取順序排列一至三段航班。圖上只顯示目的地、機場代碼、年月、使用者自填的文字和選用的照片。照片預設不加入，圖片在瀏覽器內輸出為 1080 × 1920 PNG。

## 登機證掃描

在手帳選「掃描登機證」，或[開啟掃描範例](http://127.0.0.1:4397/meridiel/?cover=photo&demo=1#scan)，點「用範例登機證試掃」。範例票會經過同一套文字辨識流程。也可以拍照、點「照片或截圖」選擇 20 MB 內的圖檔，或在掃描視窗按 ⌘ V / Ctrl + V 貼上截圖。瀏覽器必須能解碼檔案。

- 行動裝置支援時使用後置相機。桌面瀏覽器只在按下「開啟相機」時要求視訊權限，離開拍攝畫面就關閉串流。
- ZXing 先嘗試讀取 PDF417、Aztec、QR Code 和 Data Matrix 中的 IATA BCBP 資料。讀不到時，Tesseract 使用英文模型辨識機場代碼、日期、航班編號和座位。辨識程式、模型和參考資料由同一網站提供，首次載入首頁時不下載。
- 文字辨識可能有誤。部分條碼只有年內日序，部分票面只印月日，請確認年份和機場。可旋轉重讀、修改欄位、移除航段。資料不完整或與手帳重複時無法匯入。
- 圖片、條碼和辨識原文不寫入手帳，也不送到 MCP 端點。確認匯入後，航班欄位（含保留的座位）沿用原本的儲存與同步設定。範例模式可把草稿帶到自己的手帳，再確認一次。

## 私人手帳連接器

在支援 Streamable HTTP 與 OAuth 的 AI 用戶端新增 `https://milifix.com/mcp/meridiel/journal`。支援 ChatGPT 回呼和本機用戶端的 loopback 回呼，採用公開用戶端動態註冊和 PKCE S256，不發更新權杖。

1. 進入[自己的手帳](https://milifix.com/meridiel/#ai)，選擇只讀或讀寫，產生一次性配對碼。5 分鐘內只貼到 Milifix 的 OAuth 授權頁。
2. 確認用戶端，若需讀寫請同時勾選允許新增及修改。授權以兩邊同意的最小權限為準。連線自產生配對碼起最長 30 分鐘，可按頂欄 AI 中斷。
3. 保持原分頁開啟。手機若暫停背景分頁，請回到手帳等待處理。逾時後先查詢再重試。重新整理、關閉、登出或切換帳號後須重新配對。

`list_flights` 每次傳回最多 25 段，以 `offset` 分頁。`add_flight` 接收 date、from、to 及選填的 flightNo。`update_flight` 另需最近查詢得到的 id 和 version。修改時保留照片、備註及座位，沒有刪除工具。

帳本仍由瀏覽器儲存，已登入的手帳沿用原有 Drive 同步。Redis 僅轉送單次操作的日期、航點、航班號和臨時識別碼，操作資料最長留存 16 秒，不傳送 Drive 權杖。AI 用戶端可能保留工具結果。部署需設定與分享功能相同的 Redis REST 連線。測試可執行 `npm test -- test/meridiel-connection.test.ts`。

## 公開草稿連接器

將 `https://milifix.com/mcp/meridiel` 加入支援 Streamable HTTP 的 MCP 用戶端。無須 API 金鑰，無法讀寫手帳，也不提供即時航班狀態。本機預覽可改用 `http://127.0.0.1:4397/mcp/meridiel`。

| 工具 | 輸入 | 結果 |
| --- | --- | --- |
| `search_airports` | `{"query":"成田"}` | 機場代碼、名稱和城市 |
| `route_distance` | `{"from":"TPE","to":"NRT"}` | 兩機場大圓距離（公里） |
| `prepare_flights` | `{"flights":[{"date":"2025-03-14","from":"TPE","to":"NRT","flightNo":"CI100"}]}` | 1 至 12 段航班的核對連結和文字草稿 |

只提供日期、出發和抵達機場及選填的航班編號。連結使用網址片段帶入這些欄位，開啟後即清除片段。原連結仍包含行程，請勿公開。開啟連結不會自動儲存。

沒有 MCP 用戶端時，可以在[AI 連接器頁面](https://milifix.com/meridiel/?demo=1#ai)複製指令，將 AI 輸出的文字貼回來核對。每行格式為 `2025-03-14 TPE NRT CI100`，日期採出發當地日期。

伺服器啟動後可執行 `node integrations/meridiel/verify.mjs`，用隔離的 Chromium 測試帳本、模擬攝影機、合成票面與 MCP 用戶端驗證。另有 `npm test -- test/meridiel-reader.test.ts` 測試解析與 MCP 協定。
