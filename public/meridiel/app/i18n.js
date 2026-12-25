/* ============================================================
   MERIDIEL — UI strings (en / zh-Hant / ja)
   Every visible string lives here so the three locales stay in
   lockstep; test/meridiel-i18n.test.ts fails when a key is
   missing from any locale. `{name}` placeholders are filled by t().
   ============================================================ */

export const LOCALES = ["zh-Hant", "en", "ja"];
export const LOCALE_LABELS = { "zh-Hant": "繁體中文", en: "English", ja: "日本語" };
const STORAGE_KEY = "fa-lang";

export const MESSAGES = {
  en: {
    "brand.tagline": "Charted by hand",
    "brand.foot": "◎ Meridiel — a personal cartography project",
    "common.close": "Close",
    "common.language": "Language",
    "theme.toggle": "Toggle theme",
    "theme.light": "Light mode",
    "theme.dark": "Dark mode",

    "login.tag": "Build a living atlas of every flight you've taken. Explore the globe now, then connect Google Drive only if you want cross-device sync.",
    "login.explore": "Explore atlas",
    "login.google": "Continue with Google",
    "login.privacyExplore": "<b>Explore:</b> no account; changes stay in this browser.",
    "login.privacyGoogle": "<b>Google:</b> shares your basic profile and stores the atlas in Drive's private appData folder.",
    "login.privacyLink": "Privacy details",
    "login.metaNoPassword": "No password stored",
    "login.metaYouChoose": "You choose when to sync",
    "login.cancelled": "Sign-in was cancelled.",
    "login.failed": "Google sign-in didn’t complete. Please try again.",
    "login.unavailable": "Google sync is temporarily unavailable. You can still explore locally.",
    "login.signingAs": "Signing in as {name}",
    "login.signingIn": "Signing you in…",
    "login.boarding": "Boarding your atlas…",

    "account.explorer": "Explorer",
    "account.localHandle": "Local atlas",
    "account.menu": "Open account menu",
    "sync.storageFullCloud": "Device storage full · cloud sync only",
    "sync.synced": "✓ Synced to Google Drive",
    "sync.syncing": "Syncing to Google Drive…",
    "sync.reconnect": "⟲ Reconnect Google Drive",
    "sync.offline": "Offline · saved in this browser",
    "sync.browser": "Saved in this browser",
    "sync.storageFullLocal": "Browser storage full · changes not saved",
    "sync.localOnly": "Local only · saved in this browser",
    "sync.connect": "Sync with Google Drive",
    "sync.notConfigured": "Google sync is not configured.",
    "sync.connected": "Google connected. Syncing your atlas…",
    "sync.connectFailed": "Google connection didn’t complete.",
    "menu.share": "Share atlas",
    "menu.present": "Present mode",
    "menu.signOut": "Sign out",

    "top.pauseSpin": "Pause spin",
    "top.resumeSpin": "Resume spin",
    "top.share": "Share",
    "top.addFlight": "Add flight",
    "tabs.label": "Atlas views",
    "tabs.log": "Log",
    "tabs.globe": "Globe",
    "tabs.stats": "Stats",

    "loader.globeError": "The 3D globe couldn’t load.",
    "loader.retry": "Retry globe",
    "loader.charting": "Charting your atlas…",
    "loader.engine": "Loading the 3D atlas engine…",

    "present.title": "{name}'s Meridiel",
    "present.flags": "{count} countries · passport stamps",
    "present.exit": "Exit",

    "stat.miles": "Miles",
    "stat.milesFlown": "Miles flown",
    "stat.hrs": "hrs",
    "stat.inAir": "In the air",
    "stat.countries": "Countries",
    "stat.airports": "Airports",
    "stat.flights": "Flights",
    "stat.segmentsLogged": "Flight segments logged",
    "stat.aroundEarth": "Around Earth",
    "stat.aroundEarthSuffix": "× around Earth",

    "log.title": "Flight Log",
    "log.count": "{count} segments",
    "log.first": "Log your first flight",
    "log.next": "Add your next flight",
    "unit.mi": "mi",
    "unit.km": "km",

    "rail.title": "The Tally",
    "rail.since": "since {year}",
    "rail.passport": "Passport · {count} stamps",

    "detail.title": "Boarding Pass",
    "detail.edit": "Edit flight",
    "detail.delete": "Delete flight",
    "detail.confirmDelete": "Delete the {from} → {to} flight? This can't be undone.",
    "detail.date": "Date",
    "detail.airline": "Airline",
    "detail.flight": "Flight",
    "detail.aircraft": "Aircraft",
    "detail.registration": "Registration",
    "detail.flightTime": "Flight time",
    "detail.distance": "Distance",
    "detail.seat": "Seat",
    "detail.route": "Route",
    "detail.favourite": "Favourite Leg",
    "photo.change": "Change photo",
    "photo.remove": "Remove photo",
    "photo.processing": "Processing…",
    "photo.readError": "Couldn't read that image — try another one.",
    "photo.add": "{city} · add a photo",

    "share.title": "Share your Atlas",

    "add.titleAdd": "Add a flight",
    "add.titleEdit": "Edit flight",
    "add.tabManual": "Manual",
    "add.tabImport": "Import CSV",
    "add.from": "From",
    "add.to": "To",
    "add.date": "Date",
    "add.airline": "Airline (optional)",
    "add.aircraft": "Aircraft",
    "add.seat": "Seat (optional)",
    "add.airportPlaceholder": "Type a city or code",
    "add.airlinePlaceholder": "Name or IATA code",
    "add.aircraftPlaceholder": "e.g. Boeing 787",
    "add.seatPlaceholder": "e.g. 14A",
    "add.advanced": "More details",
    "add.flightNo": "Flight number (optional)",
    "add.flightNoPlaceholder": "e.g. CI 100",
    "add.registration": "Registration",
    "add.registrationPlaceholder": "e.g. B-18317",
    "add.notes": "Notes (optional)",
    "add.notesPlaceholder": "Anything else worth remembering",
    "add.save": "Save changes",
    "add.submit": "Add to log",
    "add.invalidAirport": "Pick a valid airport for From and To",
    "add.sameAirport": "Origin and destination must differ",
    "add.updated": "Flight updated ✓",
    "add.added": "Flight added to your log ✓",
    "add.personal": "Personal",

    "shared.cta": "Make your own",
    "shared.badge": "Shared via Meridiel · read-only",
    "shared.loading": "Opening shared atlas…",
    "shared.missing": "This link was removed or has expired.",
    "shared.error": "Couldn't open this atlas. Check your connection and try again.",
    "alliance.title": "Alliances",
    "alliance.segments": "{count} segments",
    "alliance.share": "{pct}% of your segments",
    "alliance.more": "Membership guide (Chinese)",
    "alliance.unsorted": "Not in an alliance, or airline not recognised: {count}",
    "alliance.checked": "Alliance membership as of {date}",
    "tools.loading": "Loading…",
    "tools.failed": "Couldn't load this tool. Check your connection and try again.",
    "share.cardAll": "{name}'s flight atlas",
    "add.tabPaste": "Paste / Scan",
    "add.firstFlight": "🎉 Your first flight is on the globe!",
    "onboard.title": "Your globe is waiting",
    "onboard.body": "Add your first flight and watch its route light up.",
    "onboard.manual": "Add a flight",
    "onboard.paste": "Paste a booking email",
    "onboard.csv": "Import a spreadsheet",
  },

  "zh-Hant": {
    "brand.tagline": "手繪航跡",
    "brand.foot": "◎ Meridiel — 個人飛行地圖計畫",
    "common.close": "關閉",
    "common.language": "語言",
    "theme.toggle": "切換深淺色",
    "theme.light": "淺色模式",
    "theme.dark": "深色模式",

    "login.tag": "把你搭過的每一趟航班，畫成一顆會動的地球。現在就能開始，想跨裝置同步時再連結 Google 雲端硬碟即可。",
    "login.explore": "開始探索",
    "login.google": "使用 Google 繼續",
    "login.privacyExplore": "<b>探索模式：</b>不需要帳號，資料只存在這個瀏覽器。",
    "login.privacyGoogle": "<b>Google：</b>會分享你的基本資料，並把地圖存在雲端硬碟的私人 appData 資料夾。",
    "login.privacyLink": "隱私權說明",
    "login.metaNoPassword": "不儲存密碼",
    "login.metaYouChoose": "由你決定何時同步",
    "login.cancelled": "已取消登入。",
    "login.failed": "Google 登入沒有完成，請再試一次。",
    "login.unavailable": "Google 同步暫時無法使用，你仍然可以先在本機探索。",
    "login.signingAs": "正在以 {name} 登入",
    "login.signingIn": "登入中…",
    "login.boarding": "正在載入你的地圖…",

    "account.explorer": "旅人",
    "account.localHandle": "本機地圖",
    "account.menu": "開啟帳號選單",
    "sync.storageFullCloud": "裝置空間已滿 · 僅雲端同步",
    "sync.synced": "✓ 已同步到 Google 雲端硬碟",
    "sync.syncing": "正在同步到 Google 雲端硬碟…",
    "sync.reconnect": "⟲ 重新連結 Google 雲端硬碟",
    "sync.offline": "離線中 · 已存在這個瀏覽器",
    "sync.browser": "已存在這個瀏覽器",
    "sync.storageFullLocal": "瀏覽器空間已滿 · 變更未儲存",
    "sync.localOnly": "僅限本機 · 已存在這個瀏覽器",
    "sync.connect": "同步到 Google 雲端硬碟",
    "sync.notConfigured": "尚未設定 Google 同步。",
    "sync.connected": "已連結 Google，正在同步你的地圖…",
    "sync.connectFailed": "Google 連結沒有完成。",
    "menu.share": "分享地圖",
    "menu.present": "展示模式",
    "menu.signOut": "登出",

    "top.pauseSpin": "暫停旋轉",
    "top.resumeSpin": "繼續旋轉",
    "top.share": "分享",
    "top.addFlight": "新增航班",
    "tabs.label": "地圖檢視",
    "tabs.log": "紀錄",
    "tabs.globe": "地球",
    "tabs.stats": "統計",

    "loader.globeError": "3D 地球無法載入。",
    "loader.retry": "重新載入地球",
    "loader.charting": "正在繪製你的地圖…",
    "loader.engine": "正在載入 3D 地圖引擎…",

    "present.title": "{name} 的 Meridiel",
    "present.flags": "{count} 個國家 · 護照印章",
    "present.exit": "離開",

    "stat.miles": "英里",
    "stat.milesFlown": "飛行英里",
    "stat.hrs": "小時",
    "stat.inAir": "空中時數",
    "stat.countries": "國家",
    "stat.airports": "機場",
    "stat.flights": "航班",
    "stat.segmentsLogged": "已記錄航段",
    "stat.aroundEarth": "繞地球",
    "stat.aroundEarthSuffix": "圈 · 繞地球",

    "log.title": "飛行紀錄",
    "log.count": "{count} 個航段",
    "log.first": "記下你的第一趟航班",
    "log.next": "新增下一趟航班",
    "unit.mi": "英里",
    "unit.km": "公里",

    "rail.title": "飛行統計",
    "rail.since": "自 {year} 年起",
    "rail.passport": "護照 · {count} 個印章",

    "detail.title": "登機證",
    "detail.edit": "編輯航班",
    "detail.delete": "刪除航班",
    "detail.confirmDelete": "確定要刪除 {from} → {to} 這趟航班嗎？刪除後無法復原。",
    "detail.date": "日期",
    "detail.airline": "航空公司",
    "detail.flight": "航班編號",
    "detail.aircraft": "機型",
    "detail.registration": "註冊編號",
    "detail.flightTime": "飛行時間",
    "detail.distance": "距離",
    "detail.seat": "座位",
    "detail.route": "航線",
    "detail.favourite": "最愛航段",
    "photo.change": "更換照片",
    "photo.remove": "移除照片",
    "photo.processing": "處理中…",
    "photo.readError": "無法讀取這張圖片，請換一張試試。",
    "photo.add": "{city} · 新增照片",

    "share.title": "分享你的地圖",

    "add.titleAdd": "新增航班",
    "add.titleEdit": "編輯航班",
    "add.tabManual": "手動輸入",
    "add.tabImport": "匯入 CSV",
    "add.from": "出發",
    "add.to": "抵達",
    "add.date": "日期",
    "add.airline": "航空公司（選填）",
    "add.aircraft": "機型",
    "add.seat": "座位（選填）",
    "add.airportPlaceholder": "輸入城市或機場代碼",
    "add.airlinePlaceholder": "名稱或 IATA 代碼",
    "add.aircraftPlaceholder": "例如 Boeing 787",
    "add.seatPlaceholder": "例如 14A",
    "add.advanced": "更多資訊",
    "add.flightNo": "航班編號（選填）",
    "add.flightNoPlaceholder": "例如 CI 100",
    "add.registration": "註冊編號",
    "add.registrationPlaceholder": "例如 B-18317",
    "add.notes": "備註（選填）",
    "add.notesPlaceholder": "其他想記下的事",
    "add.save": "儲存變更",
    "add.submit": "加入紀錄",
    "add.invalidAirport": "請為出發與抵達選擇有效的機場",
    "add.sameAirport": "出發地與目的地不能相同",
    "add.updated": "航班已更新 ✓",
    "add.added": "航班已加入紀錄 ✓",
    "add.personal": "個人",

    "shared.cta": "製作我的飛行地圖",
    "shared.badge": "透過 Meridiel 分享 · 唯讀",
    "shared.loading": "正在開啟分享的地圖…",
    "shared.missing": "這個連結已被移除或過期。",
    "shared.error": "無法開啟這張地圖，請確認網路後再試一次。",
    "alliance.title": "航空聯盟",
    "alliance.segments": "{count} 個航段",
    "alliance.share": "占你 {pct}% 的航段",
    "alliance.more": "會籍介紹",
    "alliance.unsorted": "{count} 個航段的航空公司未加入聯盟或無法辨識",
    "alliance.checked": "聯盟成員資料更新至 {date}",
    "tools.loading": "載入中…",
    "tools.failed": "無法載入這個功能，請確認網路後再試一次。",
    "share.cardAll": "{name} 的飛行地圖",
    "add.tabPaste": "貼上／掃描",
    "add.firstFlight": "🎉 第一趟航班已經畫上地球！",
    "onboard.title": "你的地球還是空的",
    "onboard.body": "加入第一趟航班，看它的航線在地球上亮起來。",
    "onboard.manual": "新增航班",
    "onboard.paste": "貼上訂位確認信",
    "onboard.csv": "匯入試算表",
  },

  ja: {
    "brand.tagline": "手描きの航跡",
    "brand.foot": "◎ Meridiel — 個人の航空地図プロジェクト",
    "common.close": "閉じる",
    "common.language": "言語",
    "theme.toggle": "テーマ切替",
    "theme.light": "ライトモード",
    "theme.dark": "ダークモード",

    "login.tag": "これまでに乗ったすべてのフライトを、動く地球儀に。今すぐ始められます。複数端末で同期したいときだけ Google ドライブに接続してください。",
    "login.explore": "地図をひらく",
    "login.google": "Google で続行",
    "login.privacyExplore": "<b>探索モード：</b>アカウント不要。データはこのブラウザにのみ保存されます。",
    "login.privacyGoogle": "<b>Google：</b>基本プロフィールを共有し、地図をドライブの非公開 appData フォルダに保存します。",
    "login.privacyLink": "プライバシーについて",
    "login.metaNoPassword": "パスワードは保存しません",
    "login.metaYouChoose": "同期するかはあなた次第",
    "login.cancelled": "ログインはキャンセルされました。",
    "login.failed": "Google ログインが完了しませんでした。もう一度お試しください。",
    "login.unavailable": "Google 同期は一時的に利用できません。ローカルでは引き続き使えます。",
    "login.signingAs": "{name} としてログイン中",
    "login.signingIn": "ログイン中…",
    "login.boarding": "地図を読み込んでいます…",

    "account.explorer": "トラベラー",
    "account.localHandle": "ローカル地図",
    "account.menu": "アカウントメニューを開く",
    "sync.storageFullCloud": "端末の容量不足 · クラウド同期のみ",
    "sync.synced": "✓ Google ドライブに同期済み",
    "sync.syncing": "Google ドライブに同期中…",
    "sync.reconnect": "⟲ Google ドライブに再接続",
    "sync.offline": "オフライン · このブラウザに保存済み",
    "sync.browser": "このブラウザに保存済み",
    "sync.storageFullLocal": "ブラウザの容量不足 · 変更は保存されていません",
    "sync.localOnly": "ローカルのみ · このブラウザに保存済み",
    "sync.connect": "Google ドライブと同期",
    "sync.notConfigured": "Google 同期は設定されていません。",
    "sync.connected": "Google に接続しました。地図を同期しています…",
    "sync.connectFailed": "Google への接続が完了しませんでした。",
    "menu.share": "地図を共有",
    "menu.present": "プレゼンモード",
    "menu.signOut": "ログアウト",

    "top.pauseSpin": "回転を停止",
    "top.resumeSpin": "回転を再開",
    "top.share": "共有",
    "top.addFlight": "フライト追加",
    "tabs.label": "表示切替",
    "tabs.log": "記録",
    "tabs.globe": "地球儀",
    "tabs.stats": "統計",

    "loader.globeError": "3D 地球儀を読み込めませんでした。",
    "loader.retry": "再読み込み",
    "loader.charting": "地図を描いています…",
    "loader.engine": "3D エンジンを読み込んでいます…",

    "present.title": "{name} の Meridiel",
    "present.flags": "{count} か国 · パスポートスタンプ",
    "present.exit": "終了",

    "stat.miles": "マイル",
    "stat.milesFlown": "飛行マイル",
    "stat.hrs": "時間",
    "stat.inAir": "飛行時間",
    "stat.countries": "国",
    "stat.airports": "空港",
    "stat.flights": "フライト",
    "stat.segmentsLogged": "記録した区間",
    "stat.aroundEarth": "地球周回",
    "stat.aroundEarthSuffix": "周 · 地球周回",

    "log.title": "フライト記録",
    "log.count": "{count} 区間",
    "log.first": "最初のフライトを記録",
    "log.next": "次のフライトを追加",
    "unit.mi": "マイル",
    "unit.km": "km",

    "rail.title": "集計",
    "rail.since": "{year} 年から",
    "rail.passport": "パスポート · スタンプ {count} 個",

    "detail.title": "搭乗券",
    "detail.edit": "フライトを編集",
    "detail.delete": "フライトを削除",
    "detail.confirmDelete": "{from} → {to} のフライトを削除しますか？元に戻せません。",
    "detail.date": "日付",
    "detail.airline": "航空会社",
    "detail.flight": "便名",
    "detail.aircraft": "機材",
    "detail.registration": "機体記号",
    "detail.flightTime": "飛行時間",
    "detail.distance": "距離",
    "detail.seat": "座席",
    "detail.route": "路線",
    "detail.favourite": "お気に入り区間",
    "photo.change": "写真を変更",
    "photo.remove": "写真を削除",
    "photo.processing": "処理中…",
    "photo.readError": "画像を読み込めませんでした。別の画像をお試しください。",
    "photo.add": "{city} · 写真を追加",

    "share.title": "地図を共有",

    "add.titleAdd": "フライトを追加",
    "add.titleEdit": "フライトを編集",
    "add.tabManual": "手入力",
    "add.tabImport": "CSV 取り込み",
    "add.from": "出発",
    "add.to": "到着",
    "add.date": "日付",
    "add.airline": "航空会社（任意）",
    "add.aircraft": "機材",
    "add.seat": "座席（任意）",
    "add.airportPlaceholder": "都市名または空港コード",
    "add.airlinePlaceholder": "名称または IATA コード",
    "add.aircraftPlaceholder": "例：Boeing 787",
    "add.seatPlaceholder": "例：14A",
    "add.advanced": "その他の情報",
    "add.flightNo": "便名（任意）",
    "add.flightNoPlaceholder": "例：JL 1",
    "add.registration": "機体記号",
    "add.registrationPlaceholder": "例：JA861J",
    "add.notes": "メモ（任意）",
    "add.notesPlaceholder": "覚えておきたいこと",
    "add.save": "変更を保存",
    "add.submit": "記録に追加",
    "add.invalidAirport": "出発と到着に有効な空港を選んでください",
    "add.sameAirport": "出発地と到着地は別にしてください",
    "add.updated": "フライトを更新しました ✓",
    "add.added": "フライトを記録しました ✓",
    "add.personal": "個人",

    "shared.cta": "自分の地図を作る",
    "shared.badge": "Meridiel で共有 · 閲覧のみ",
    "shared.loading": "共有された地図を開いています…",
    "shared.missing": "このリンクは削除されたか、期限が切れています。",
    "shared.error": "地図を開けませんでした。接続を確認してもう一度お試しください。",
    "alliance.title": "航空アライアンス",
    "alliance.segments": "{count} 区間",
    "alliance.share": "全区間の {pct}%",
    "alliance.more": "会員ガイド（中国語）",
    "alliance.unsorted": "{count} 区間はアライアンス非加盟または不明の航空会社",
    "alliance.checked": "アライアンス情報：{date} 時点",
    "tools.loading": "読み込み中…",
    "tools.failed": "この機能を読み込めませんでした。接続を確認してもう一度お試しください。",
    "share.cardAll": "{name} の飛行地図",
    "add.tabPaste": "貼り付け／読み取り",
    "add.firstFlight": "🎉 最初のフライトが地球儀に描かれました！",
    "onboard.title": "地球儀はまだ空っぽです",
    "onboard.body": "最初のフライトを追加すると、航路が地球儀に光ります。",
    "onboard.manual": "フライトを追加",
    "onboard.paste": "予約メールを貼り付け",
    "onboard.csv": "表計算ファイルを取り込む",
  },
};

// The tools bundle brings its own strings (i18n-tools.js) and merges them
// in here when it loads, so the first page load skips them.
export function addMessages(extra) {
  for (const [locale, table] of Object.entries(extra || {})) {
    if (MESSAGES[locale]) Object.assign(MESSAGES[locale], table);
  }
}

export function normalizeLocale(value) {
  const v = String(value || "").toLowerCase();
  if (!v) return null;
  if (v.startsWith("zh")) return "zh-Hant";
  if (v.startsWith("ja")) return "ja";
  if (v.startsWith("en")) return "en";
  return null;
}

// Explicit choice (localStorage) wins; otherwise the first browser language
// we support; English is the final fallback.
export function detectLocale(storage, languages) {
  try {
    const saved = storage && storage.getItem(STORAGE_KEY);
    if (LOCALES.includes(saved)) return saved;
  } catch (e) { /* storage blocked — fall through to the browser language */ }
  for (const lang of languages || []) {
    const hit = normalizeLocale(lang);
    if (hit) return hit;
  }
  return "en";
}

let current = typeof navigator !== "undefined"
  ? detectLocale(typeof localStorage !== "undefined" ? localStorage : null, navigator.languages || [navigator.language])
  : "en";

export function getLocale() { return current; }

export function setLocale(locale) {
  if (!LOCALES.includes(locale)) return current;
  current = locale;
  try { localStorage.setItem(STORAGE_KEY, locale); } catch (e) { /* not persisted — fine */ }
  if (typeof document !== "undefined") document.documentElement.lang = locale;
  return current;
}

export function translate(locale, key, vars) {
  const table = MESSAGES[locale] || MESSAGES.en;
  let text = table[key];
  if (text == null) text = MESSAGES.en[key];
  if (text == null) return key;
  if (vars) {
    text = text.replace(/\{(\w+)\}/g, (m, name) => (vars[name] == null ? m : String(vars[name])));
  }
  return text;
}

export function t(key, vars) { return translate(current, key, vars); }

// BCP-47 tag for Intl formatters (dates, numbers).
export function intlLocale() {
  return current === "zh-Hant" ? "zh-TW" : current === "ja" ? "ja-JP" : "en-US";
}

export function fmtNum(n, decimals) {
  const value = Number(n) || 0;
  return value.toLocaleString(intlLocale(), decimals
    ? { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
    : { maximumFractionDigits: 0 });
}
