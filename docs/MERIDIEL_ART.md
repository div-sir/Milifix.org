# Meridiel 像素圖

[像素圖原稿](../scripts/build-meridiel-art.mjs) 用整數座標、色票和方格繪製。執行 `node scripts/build-meridiel-art.mjs` 會重建地景、客機、機場、日月、雲、桌布與機場版預覽圖。製作過程不需外部圖片或圖像生成服務。

- [首頁](../public/meridiel/app/login.jsx) 用 [CSS](../public/meridiel/app/cover.css) 疊合各張透明 PNG，以 `image-rendering: pixelated` 放大。地景為 320 × 70 格，主地標靠近第 240 欄，方便手機版裁切。客機為 86 × 33 格。
- [字標](../public/meridiel/app/pixel-type.js) 的字高為九格，供首頁、地圖、分享圖卡和主站預覽圖共用。更改字標後請重建像素圖並執行 `npm run build:meridiel`。
- 桌布以 320 × 180 格構圖，等比例放大六倍，輸出 1920 × 1080 的無損 WebP。[富士山](../public/meridiel/art/fuji.webp)、[台北](../public/meridiel/art/taipei.webp)和[馬特洪峰](../public/meridiel/art/alps.webp)只在下載時載入。
- 新增目的地時，將地景繪圖函式和太陽的水平位置加入原稿，並在首頁的 `destinations` 設定地名、座標與時區。地名在 [i18n.js](../public/meridiel/app/i18n.js) 提供三語版本。

## 12A 靠窗座位

`/meridiel/` 預設顯示 12A 靠窗座位，已有帳號會直接開啟地圖。比較設計時用 `/meridiel/?cover=window` 和 `/meridiel/?cover=airport`，頁首可以互相切換。兩版共用登入和地圖，選擇封面不會改寫帳號或航班資料。

[機窗原稿](../scripts/build-meridiel-window.mjs) 與機場版共用[像素方格](../scripts/meridiel-grid.mjs)。執行 `node scripts/build-meridiel-window.mjs` 會輸出兩種窗框、白天、夕陽與星夜三幅窗景，相應的 1080 × 1920 直式桌布，以及主站縮圖和社群預覽圖。點選機窗會輪換時段，也能透過窗下按鈕直接選擇。開啟減少動態效果後會略過遮陽板動畫。
