import type { Lang } from '../i18n/types';

/** App Store 下載網址。上架後填進來，全頁的「即將推出」就會變成下載按鈕。 */
export const APP_STORE_URL: string | null = null;
export const SUPPORT_EMAIL = 'steven33152239@gmail.com';

/** 全頁共用同一位虛構旅行者的資料，護照、航班、統計與故事才對得起來。 */
export const DEMO = {
  distanceKm: 24_860,
  countries: 18,
  cities: 48,
  days: 326,
  since: 2026,
  flightKm: 2_182,
  /** 各移動方式的公里數，加起來等於 distanceKm。 */
  modes: { flight: 17_456, metro: 3_420, drive: 2_610, walk: 888, ride: 486 },
} as const;

/** 赤道一圈與台灣環島 1 號線的長度（公里）。 */
export const EARTH_KM = 40_075;
export const TAIWAN_LOOP_KM = 968;

export type ModeId = 'walk' | 'ride' | 'drive' | 'metro' | 'fly';
export type StampId = 'TAIWAN' | 'JAPAN' | 'KOREA' | 'FRANCE' | 'ITALY' | 'UK';
export type BadgeId = 'first' | 'night' | 'world' | 'cloud' | 'metro' | 'unknown';

/** 徽章進度；null 代表隱藏條件。 */
export const BADGES: { id: BadgeId; value: number; goal: number | null; rare?: boolean }[] = [
  { id: 'world', value: 18, goal: 10, rare: true },
  { id: 'first', value: 1, goal: 1 },
  { id: 'night', value: 1, goal: 1 },
  { id: 'cloud', value: 1, goal: 1 },
  { id: 'metro', value: 64, goal: 100 },
  { id: 'unknown', value: 0, goal: null },
];

export const STAMPS: { id: StampId; date: string }[] = [
  { id: 'TAIWAN', date: '2026.01.04' },
  { id: 'JAPAN', date: '2026.04.12' },
  { id: 'KOREA', date: '2026.05.23' },
  { id: 'FRANCE', date: '2026.09.05' },
  { id: 'ITALY', date: '2026.09.11' },
  { id: 'UK', date: '2026.09.18' },
];

interface Section { label: string; title: string; body: string[] }

export interface LumiveilCopy {
  htmlTitle: string;
  metaDesc: string;
  demo: string;
  nav: { explore: string; passport: string; collection: string; stats: string; privacy: string; download: string };
  store: { download: string; soon: string; soonShort: string };
  hero: { title: [string, string]; body: string[]; reveal: string; hint: string; hintTouch: string; clear: string; secrets: string; secretNames: [string, string, string]; allSecrets: string; phone: string };
  fog: Section & { before: string; after: string; slider: string; stages: [string, string, string]; stagesLabel: string };
  game: { title: string; body: string; start: string; again: string; keys: string; board: string; distance: string; time: string; won: string; wonBody: string; lost: string; move: [string, string, string, string] };
  modes: Section & { items: Record<ModeId, { name: string; line: string; note: string }> };
  passport: Section & { heading: string; level: string; since: string; countries: string; cities: string; days: string; page: string; pick: string; open: string; stamps: Record<StampId, { name: string; note: string }> };
  flight: Section & { from: string; to: string; aircraft: string; distance: string; passenger: string; traveller: string; date: string; card: string; airport: string; collected: string; types: { label: string; value: string }[] };
  badges: Section & { hint: string; done: string; locked: string; rare: string; secret: string; items: Record<BadgeId, { name: string; rule: string }> };
  stats: Section & { distance: string; countries: string; days: string; compare: string; units: { earth: [string, string]; island: [string, string]; tokyo: [string, string] }; unitNames: { earth: string; island: string; tokyo: string }; share: string; modes: Record<keyof typeof DEMO.modes, string> };
  story: Section & { stops: { place: string; text: string }[]; cardTitle: string; cardDays: string; cardStops: string };
  privacy: Section & { faqs: { q: string; a: string }[] };
  support: { title: string; faqs: { q: string; a: string }[]; contact: string };
  end: { title: string; body: string; yours: string; support: string; footer: string };
  progress: { label: string; badge: string; badgeName: string; badgeBody: string; close: string };
}

const zh: LumiveilCopy = {
  htmlTitle: 'Lumiveil — 揭開迷霧，探索你的世界',
  metaDesc: '每一條走過的街道、每一座抵達的城市、每一次飛越的天空，都會在你的地圖上留下痕跡。Lumiveil 讓世界隨著你的腳步逐漸浮現。',
  demo: '示意畫面，資料為虛構',
  nav: { explore: '探索', passport: '護照', collection: '收藏', stats: '統計', privacy: '隱私', download: '下載 App' },
  store: { download: '在 App Store 下載', soon: '即將在 App Store 推出', soonShort: '即將推出' },
  hero: {
    title: ['揭開迷霧，', '探索你的世界。'],
    body: ['每一條走過的街道、每一座抵達的城市、每一次飛越的天空，都會在你的地圖上留下痕跡。', '讓世界，隨著你的腳步逐漸浮現。'],
    reveal: '試著揭開迷霧', hint: '移動滑鼠，揭開底下的街道', hintTouch: '用手指左右劃過，揭開底下的街道',
    clear: '揭開全部', secrets: '藏在霧裡的秘密', secretNames: ['找到一座燈塔', '找到一架飛機', '找到一枚印章'], allSecrets: '你找到霧裡所有的秘密了',
    phone: '同一片街區，在你的手機裡',
  },
  fog: {
    label: '迷霧地圖', title: '世界很大，從你腳下開始。',
    body: ['第一次轉進的小巷、每天經過的路口、旅行時偶然發現的風景。', '開啟探索，Lumiveil 會隨著你的移動，逐步揭開地圖上的迷霧。即使是熟悉的城市，也還藏著許多未知。'],
    before: '探索之前', after: '探索之後', slider: '拖動分隔線，比較探索前後', stages: ['第一天', '一個月後', '一年後'], stagesLabel: '探索了多久',
  },
  game: {
    title: '15 秒，走走看', body: '控制光點穿過街區，在時間內找到藏在霧裡的地標。這是示範地圖，不會讀取你的位置。',
    start: '開始探索', again: '再走一次', keys: '用方向鍵、下方按鈕，或直接點地圖上的路口移動', board: '示範街區，用方向鍵移動',
    distance: '距離地標', time: '剩餘時間', won: '抵達地標', wonBody: '獲得紀念章「街角的燈塔」', lost: '時間到了，地標還在霧裡', move: ['往上', '往左', '往下', '往右'],
  },
  modes: {
    label: '探索方式', title: '用你的方式，走向世界。', body: ['從家門口的散步，到跨越海洋的飛行。每一段移動，都是探索的一部分。'],
    items: {
      walk: { name: '步行', line: '發現藏在街角的日常', note: '光點沿著街道，一個路口一個路口往前。' },
      ride: { name: '騎行', line: '讓好奇心帶你走得更遠', note: '沿著河岸，軌跡越拉越長。' },
      drive: { name: '駕車', line: '串起城市之間的風景', note: '公路在你身後一段一段亮起來。' },
      metro: { name: '地鐵', line: '探索城市地底的脈絡', note: '經過的車站依序點亮。' },
      fly: { name: '飛行', line: '在天空留下跨越國界的弧線', note: '航線跨過海洋，連起兩座城市。' },
    },
  },
  passport: {
    label: '數位護照', title: '一本永遠不會過期的護照。',
    body: ['有些地方，你只去過一次，卻記得一輩子。', '把到訪過的國家、旅行足跡與探索歷程，收藏在專屬於你的數位護照裡。每一次翻閱，都是一次重返。'],
    heading: 'MY PASSPORT', level: '探索者 Lv.12', since: '探索始於 2026 年', countries: '國家', cities: '城市', days: '探索日', page: '國家印章', pick: '點選印章，看那次旅行的紀錄', open: '翻開護照',
    stamps: {
      TAIWAN: { name: '台灣', note: '旅程從家門口開始。第一天，揭開了 3 條街。' },
      JAPAN: { name: '日本', note: '第一次抵達東京，從淺草一路走到新宿。' },
      KOREA: { name: '韓國', note: '首爾的週末，沿著漢江騎了一個下午。' },
      FRANCE: { name: '法國', note: '在巴黎迷路兩次，兩次都值得。' },
      ITALY: { name: '義大利', note: '羅馬的每條巷子都通往另一座廣場。' },
      UK: { name: '英國', note: '搭了一整天的倫敦地鐵，收集 21 座車站。' },
    },
  },
  flight: {
    label: '航空收藏', title: '有些旅程，從離開地面開始。',
    body: ['你搭過多少種飛機？造訪過多少座機場？又曾經飛越哪些海洋？', '記錄每一次起飛與降落，建立屬於自己的航空收藏。'],
    from: '台北', to: '東京', aircraft: '機型', distance: '距離', passenger: '旅客', traveller: '示範旅行者', date: '日期', card: '機場收藏', airport: '成田國際機場', collected: '已收藏',
    types: [{ label: '機場', value: '23' }, { label: '機型', value: '9' }, { label: '航空公司', value: '11' }],
  },
  badges: {
    label: '成就與收集', title: '現實世界，也有隱藏成就。', body: ['走進未曾到訪的地方，完成意想不到的里程碑。從第一次探索，到踏上另一片大陸，每一次突破都值得紀念。'],
    hint: '點選徽章看進度', done: '已解鎖', locked: '尚未解鎖', rare: '稀有', secret: '條件保密，探索時自然會遇到。',
    items: {
      first: { name: '初次啟程', rule: '完成第一次探索' }, night: { name: '夜行者', rule: '在深夜探索城市' }, world: { name: '世界旅人', rule: '造訪 10 個國家' },
      cloud: { name: '雲端漫遊', rule: '完成第一次飛行紀錄' }, metro: { name: '地下探險家', rule: '收集 100 座車站' }, unknown: { name: '未知成就', rule: '隱藏解鎖條件' },
    },
  },
  stats: {
    label: '探索統計', title: '你走過的世界，比想像中更大。', body: ['那些每天累積的小小距離，最終會成為令人驚訝的旅程。看看你走了多遠，又有哪些未知正在等待。'],
    distance: '累積移動距離', countries: '到訪國家', days: '探索天數', compare: '換個方式看這段距離',
    unitNames: { earth: '繞地球', island: '台灣環島', tokyo: '台北到東京' },
    units: { earth: ['你走過的距離，已經可以繞地球約', '圈。'], island: ['你走過的距離，大約是台灣環島', '趟。'], tokyo: ['你走過的距離，大約是台北到東京單程', '趟。'] },
    share: '各種移動方式的距離', modes: { flight: '飛行', metro: '鐵道', drive: '駕車', walk: '步行', ride: '騎行' },
  },
  story: {
    label: '旅行故事', title: '每一條軌跡，都是一段故事。',
    body: ['或許你已經忘記那天走了多遠，卻還記得那條街道、那個轉角，以及當時的自己。', '翻開旅行紀錄，重新看見那些曾經發生的美好。'],
    stops: [{ place: '台北', text: '旅程開始' }, { place: '東京', text: '第一次抵達' }, { place: '淺草', text: '午後散步' }, { place: '新宿', text: '夜晚探索' }, { place: '台北', text: '帶著新的軌跡回來' }],
    cardTitle: '東京，第一次抵達', cardDays: '4 天', cardStops: '5 個足跡',
  },
  privacy: {
    label: '隱私與安全', title: '你的足跡，屬於你。', body: ['位置紀錄是一件非常私人的事。了解 Lumiveil 如何記錄旅程，以及你可以在哪裡管理探索資料。'],
    faqs: [
      { q: '為什麼需要定位？何時會讀取位置？', a: '地圖上的迷霧要靠你的位置才能揭開。按下「開始探索」後，Lumiveil 會記錄你的移動，畫成地圖上的軌跡。' },
      { q: '切到背景或鎖定螢幕後，探索如何運作？', a: '選擇「永遠」允許位置存取後，螢幕關掉也會繼續記錄，不用一直開著 App。想改變時，隨時可以到 iPhone 的設定調整。' },
      { q: '哪些紀錄保存在裝置上？iCloud 如何同步？', a: '軌跡保存在你的裝置和你自己的 iCloud，只有你能存取。Lumiveil 沒有後端伺服器，不會把你的軌跡傳給我們或其他人。' },
      { q: '如何暫停追蹤、調整權限與管理紀錄？', a: '在地圖上停止探索，記錄就會停下並存檔。定位權限在 iPhone 的「設定」裡調整；所有探索紀錄可以從 App 的「設定 → 資料匯出」存成 GeoJSON 檔。' },
    ],
  },
  support: {
    title: '使用支援',
    faqs: [
      { q: '怎麼匯入飛行紀錄？', a: '先到 FlightRadar24（App 或網頁）把飛行歷史匯出成 KML，再到 Lumiveil 的「飛行日誌」頁點「匯入 KML」並選擇檔案。' },
      { q: '支援哪些 iPhone？', a: '需要 iOS 18.0 以上。' },
    ],
    contact: '還有問題，或有想要的功能？寫信給我們：',
  },
  end: { title: '世界，還有多少地方等你揭開？', body: '下一次出門，就從一條沒走過的路開始。', yours: '這是你剛剛揭開的路', support: '使用支援', footer: '© 2026 Lumiveil' },
  progress: { label: '已探索', badge: '獲得網站限定徽章', badgeName: 'The First Explorer', badgeBody: '你已揭開 Lumiveil 的第一層迷霧。', close: '收下徽章' },
};

const en: LumiveilCopy = {
  htmlTitle: 'Lumiveil — Lift the fog. Explore your world.',
  metaDesc: 'Every street you walk, every city you reach and every sky you cross leaves a mark on your map. With Lumiveil, the world appears as you move.',
  demo: 'Illustration with made-up data',
  nav: { explore: 'Explore', passport: 'Passport', collection: 'Collection', stats: 'Stats', privacy: 'Privacy', download: 'Get the app' },
  store: { download: 'Download on the App Store', soon: 'Coming soon to the App Store', soonShort: 'Coming soon' },
  hero: {
    title: ['Lift the fog.', 'Explore your world.'],
    body: ['Every street you walk, every city you reach and every sky you cross leaves a mark on your map.', 'Let the world appear, one step at a time.'],
    reveal: 'Try lifting the fog', hint: 'Move your mouse to uncover the streets below', hintTouch: 'Swipe sideways to uncover the streets below',
    clear: 'Uncover it all', secrets: 'Secrets in the fog', secretNames: ['You found a lighthouse', 'You found a plane', 'You found a stamp'], allSecrets: 'You found every secret in the fog',
    phone: 'The same streets, on your phone',
  },
  fog: {
    label: 'Fog map', title: 'The world is big. It starts at your feet.',
    body: ['An alley you turn into for the first time. A crossing you pass every day. A view you stumble on while travelling.', 'Start exploring and Lumiveil lifts the fog as you move. Even a city you know well is still hiding something.'],
    before: 'Before', after: 'After', slider: 'Drag to compare before and after exploring', stages: ['Day one', 'A month in', 'A year in'], stagesLabel: 'Time spent exploring',
  },
  game: {
    title: 'Take a 15-second walk', body: 'Guide the light through the streets and find the landmark hidden in the fog before time runs out. This is a demo map. It never reads your location.',
    start: 'Start exploring', again: 'Walk again', keys: 'Use the arrow keys, the buttons below, or tap a crossing on the map', board: 'Demo streets. Use the arrow keys to move',
    distance: 'To the landmark', time: 'Time left', won: 'You reached the landmark', wonBody: 'You earned the “Corner Lighthouse” stamp', lost: 'Time is up. The landmark is still in the fog', move: ['Up', 'Left', 'Down', 'Right'],
  },
  modes: {
    label: 'Ways to explore', title: 'See the world your way.', body: ['From a stroll outside your door to a flight across an ocean, every journey is part of the map.'],
    items: {
      walk: { name: 'Walk', line: 'Find the everyday hidden around the corner', note: 'The light follows the street, crossing by crossing.' },
      ride: { name: 'Ride', line: 'Let curiosity take you further', note: 'Your trail stretches along the riverbank.' },
      drive: { name: 'Drive', line: 'String together the views between cities', note: 'The road lights up behind you.' },
      metro: { name: 'Metro', line: 'Trace the city below the city', note: 'Each station you pass lights up in turn.' },
      fly: { name: 'Fly', line: 'Draw an arc across borders', note: 'One route over the sea joins two cities.' },
    },
  },
  passport: {
    label: 'Digital passport', title: 'A passport that never expires.',
    body: ['Some places you visit once and remember for life.', 'Keep the countries, trails and milestones of your travels in a passport of your own. Every time you open it, you go back.'],
    heading: 'MY PASSPORT', level: 'Explorer Lv.12', since: 'Exploring since 2026', countries: 'Countries', cities: 'Cities', days: 'Days out', page: 'Country stamps', pick: 'Pick a stamp to see that trip', open: 'Open the passport',
    stamps: {
      TAIWAN: { name: 'Taiwan', note: 'It began outside the front door. Three streets uncovered on day one.' },
      JAPAN: { name: 'Japan', note: 'First time in Tokyo, on foot from Asakusa to Shinjuku.' },
      KOREA: { name: 'Korea', note: 'A weekend in Seoul and an afternoon riding along the Han River.' },
      FRANCE: { name: 'France', note: 'Lost in Paris twice. Worth it both times.' },
      ITALY: { name: 'Italy', note: 'In Rome, every alley leads to another square.' },
      UK: { name: 'United Kingdom', note: 'A whole day on the London Underground: 21 stations collected.' },
    },
  },
  flight: {
    label: 'Flight collection', title: 'Some journeys begin when you leave the ground.',
    body: ['How many kinds of aircraft have you flown on? How many airports have you seen? Which oceans have you crossed?', 'Log every take-off and landing, and build a flight collection of your own.'],
    from: 'Taipei', to: 'Tokyo', aircraft: 'Aircraft', distance: 'Distance', passenger: 'Passenger', traveller: 'Demo Traveller', date: 'Date', card: 'Airport collected', airport: 'Narita International Airport', collected: 'Collected',
    types: [{ label: 'Airports', value: '23' }, { label: 'Aircraft', value: '9' }, { label: 'Airlines', value: '11' }],
  },
  badges: {
    label: 'Achievements', title: 'The real world has hidden achievements too.', body: ['Go somewhere new and reach milestones you never expected. From your first walk to your first step on another continent, each one is worth keeping.'],
    hint: 'Pick a badge to see its progress', done: 'Unlocked', locked: 'Not yet unlocked', rare: 'Rare', secret: 'The rule is a secret. You will run into it while exploring.',
    items: {
      first: { name: 'First Steps', rule: 'Finish your first exploration' }, night: { name: 'Night Walker', rule: 'Explore a city late at night' }, world: { name: 'World Traveller', rule: 'Visit 10 countries' },
      cloud: { name: 'Above the Clouds', rule: 'Log your first flight' }, metro: { name: 'Underground Explorer', rule: 'Collect 100 stations' }, unknown: { name: 'Unknown', rule: 'Hidden rule' },
    },
  },
  stats: {
    label: 'Stats', title: 'You have seen more of the world than you think.', body: ['Small distances add up day by day into a surprising journey. See how far you have come, and what is still waiting.'],
    distance: 'Distance travelled', countries: 'Countries', days: 'Days exploring', compare: 'Another way to see it',
    unitNames: { earth: 'Around the Earth', island: 'Around Taiwan', tokyo: 'Taipei to Tokyo' },
    units: { earth: ['That is about', 'times around the Earth.'], island: ['That is about', 'trips around the island of Taiwan.'], tokyo: ['That is about', 'one-way trips from Taipei to Tokyo.'] },
    share: 'Distance by way of travel', modes: { flight: 'Flights', metro: 'Rail', drive: 'Driving', walk: 'Walking', ride: 'Riding' },
  },
  story: {
    label: 'Travel stories', title: 'Every trail is a story.',
    body: ['You may have forgotten how far you walked that day, but you still remember the street, the corner, and who you were then.', 'Open your travel log and see those moments again.'],
    stops: [{ place: 'Taipei', text: 'The trip begins' }, { place: 'Tokyo', text: 'Arriving for the first time' }, { place: 'Asakusa', text: 'An afternoon stroll' }, { place: 'Shinjuku', text: 'Exploring after dark' }, { place: 'Taipei', text: 'Home, with a new trail' }],
    cardTitle: 'Tokyo, for the first time', cardDays: '4 days', cardStops: '5 stops',
  },
  privacy: {
    label: 'Privacy', title: 'Your footprints belong to you.', body: ['Where you have been is deeply personal. Here is how Lumiveil records a journey, and where you can manage your data.'],
    faqs: [
      { q: 'Why does it need my location, and when is it read?', a: 'The fog can only lift where you are. After you tap “Start Exploring”, Lumiveil records your movement and draws it as a trail on the map.' },
      { q: 'What happens in the background or with the screen locked?', a: 'If you allow location access “Always”, recording continues with the screen off, so you do not need to keep the app open. You can change this at any time in your iPhone settings.' },
      { q: 'What is stored on my device, and how does iCloud fit in?', a: 'Your trails are kept on your device and in your own iCloud, and only you can access them. Lumiveil has no backend server and does not send your trails to us or anyone else.' },
      { q: 'How do I pause tracking, change permissions or manage my records?', a: 'Stop exploring on the map and the recording ends and is saved. Location access is in your iPhone’s Settings. You can save all your records as GeoJSON from Settings → Data Export in the app.' },
    ],
  },
  support: {
    title: 'Support',
    faqs: [
      { q: 'How do I import my flights?', a: 'Export your flight history as KML from FlightRadar24 (app or web). Then open the Flight Log tab in Lumiveil, tap “Import KML” and choose the file.' },
      { q: 'Which iPhones are supported?', a: 'Lumiveil needs iOS 18.0 or later.' },
    ],
    contact: 'Still stuck, or missing a feature? Write to us:',
  },
  end: { title: 'How much of the world is still waiting for you?', body: 'Next time you go out, start with a road you have never taken.', yours: 'This is the path you just uncovered', support: 'Support', footer: '© 2026 Lumiveil' },
  progress: { label: 'Explored', badge: 'You earned a badge found only on this site', badgeName: 'The First Explorer', badgeBody: 'You have lifted the first layer of fog.', close: 'Keep the badge' },
};

const ja: LumiveilCopy = {
  htmlTitle: 'Lumiveil — 霧を晴らして、あなたの世界を探索しよう',
  metaDesc: '歩いた道、たどり着いた街、越えてきた空。そのすべてが、あなたの地図に残る。Lumiveil なら、歩くたびに世界が姿を現します。',
  demo: 'イメージ画面です。データは架空のものです',
  nav: { explore: '探索', passport: 'パスポート', collection: 'コレクション', stats: '統計', privacy: 'プライバシー', download: 'アプリを入手' },
  store: { download: 'App Store でダウンロード', soon: 'App Store で近日公開', soonShort: '近日公開' },
  hero: {
    title: ['霧を晴らして、', 'あなたの世界へ。'],
    body: ['歩いた道、たどり着いた街、越えてきた空。そのすべてが、あなたの地図に残ります。', '歩くたびに、世界が少しずつ姿を現します。'],
    reveal: '霧を晴らしてみる', hint: 'マウスを動かすと、下の街が見えてきます', hintTouch: '指を左右に動かすと、下の街が見えてきます',
    clear: 'すべて晴らす', secrets: '霧に隠れた秘密', secretNames: ['灯台を見つけました', '飛行機を見つけました', 'スタンプを見つけました'], allSecrets: '霧の中の秘密をすべて見つけました',
    phone: '同じ街を、あなたの iPhone で',
  },
  fog: {
    label: '霧の地図', title: '世界は広い。始まりは足元から。',
    body: ['初めて曲がった路地、毎日通る交差点、旅先で偶然出会った景色。', '探索を始めると、Lumiveil は移動に合わせて地図の霧を晴らしていきます。よく知る街にも、まだ知らない場所があります。'],
    before: '探索前', after: '探索後', slider: '境界線を動かして、探索の前後を比べる', stages: ['1日目', '1か月後', '1年後'], stagesLabel: '探索した期間',
  },
  game: {
    title: '15秒だけ、歩いてみる', body: '光を動かして街を進み、時間内に霧に隠れたランドマークを見つけてください。デモ用の地図なので、位置情報は読み取りません。',
    start: '探索を始める', again: 'もう一度歩く', keys: '矢印キー、下のボタン、または地図の交差点をタップして移動', board: 'デモの街。矢印キーで移動',
    distance: 'ランドマークまで', time: '残り時間', won: 'ランドマークに到着', wonBody: '記念スタンプ「街角の灯台」を獲得しました', lost: '時間切れ。ランドマークはまだ霧の中です', move: ['上へ', '左へ', '下へ', '右へ'],
  },
  modes: {
    label: '探索のしかた', title: 'あなたらしい方法で、世界へ。', body: ['家の前の散歩から、海を越えるフライトまで。どの移動も、探索の一部です。'],
    items: {
      walk: { name: '徒歩', line: '街角に隠れた日常を見つける', note: '光が通りに沿って、交差点をひとつずつ進みます。' },
      ride: { name: '自転車', line: '好奇心の向くまま、もっと遠くへ', note: '川沿いに、軌跡が長く伸びていきます。' },
      drive: { name: '車', line: '街と街のあいだの景色をつなぐ', note: '走った道が、うしろから順に光ります。' },
      metro: { name: '地下鉄', line: '街の地下を流れる道をたどる', note: '通過した駅が順番に灯ります。' },
      fly: { name: '飛行機', line: '国境を越える弧を空に描く', note: '海を越える航路が、ふたつの街を結びます。' },
    },
  },
  passport: {
    label: 'デジタルパスポート', title: '有効期限のないパスポート。',
    body: ['一度しか訪れていなくても、一生忘れない場所があります。', '訪れた国、旅の足跡、探索の歩みを、あなただけのパスポートに。開くたびに、あの場所へ戻れます。'],
    heading: 'MY PASSPORT', level: '探索者 Lv.12', since: '2026年から探索中', countries: '国', cities: '都市', days: '探索日数', page: '国のスタンプ', pick: 'スタンプを選ぶと、その旅の記録が見られます', open: 'パスポートを開く',
    stamps: {
      TAIWAN: { name: '台湾', note: '旅の始まりは家の前。初日は3本の通りの霧を晴らしました。' },
      JAPAN: { name: '日本', note: '初めての東京。浅草から新宿まで歩きました。' },
      KOREA: { name: '韓国', note: 'ソウルの週末。漢江沿いを午後いっぱい自転車で。' },
      FRANCE: { name: 'フランス', note: 'パリで2回道に迷い、2回とも正解でした。' },
      ITALY: { name: 'イタリア', note: 'ローマの路地は、どれも次の広場へ続いています。' },
      UK: { name: 'イギリス', note: 'ロンドン地下鉄に一日乗って、21駅を集めました。' },
    },
  },
  flight: {
    label: 'フライトコレクション', title: '地面を離れて、始まる旅もある。',
    body: ['何種類の飛行機に乗り、いくつの空港を訪れ、どの海を越えてきましたか。', '離陸と着陸をひとつずつ記録して、あなただけのコレクションに。'],
    from: '台北', to: '東京', aircraft: '機種', distance: '距離', passenger: '搭乗者', traveller: 'デモの旅人', date: '日付', card: '空港コレクション', airport: '成田国際空港', collected: '獲得済み',
    types: [{ label: '空港', value: '23' }, { label: '機種', value: '9' }, { label: '航空会社', value: '11' }],
  },
  badges: {
    label: '実績とコレクション', title: '現実の世界にも、隠し実績がある。', body: ['行ったことのない場所へ踏み出し、思いがけない節目を迎える。最初の探索から、別の大陸に立つ日まで、どの一歩も残す価値があります。'],
    hint: 'バッジを選ぶと進み具合が見られます', done: '解除済み', locked: '未解除', rare: 'レア', secret: '条件は秘密です。探索していれば、いつか出会えます。',
    items: {
      first: { name: '最初の一歩', rule: '初めての探索を終える' }, night: { name: '夜の旅人', rule: '深夜に街を探索する' }, world: { name: '世界の旅人', rule: '10か国を訪れる' },
      cloud: { name: '雲の上へ', rule: '初めてのフライトを記録する' }, metro: { name: '地下の探検家', rule: '100駅を集める' }, unknown: { name: '未知の実績', rule: '条件は非公開' },
    },
  },
  stats: {
    label: '探索の統計', title: 'あなたが歩いた世界は、思うより広い。', body: ['毎日の小さな距離が積み重なって、驚くほどの旅になります。どこまで来たのか、何がまだ待っているのかを見てみましょう。'],
    distance: '移動距離の合計', countries: '訪れた国', days: '探索日数', compare: '別の見方をすると',
    unitNames: { earth: '地球一周', island: '台湾一周', tokyo: '台北〜東京' },
    units: { earth: ['これまでの距離は、地球を約', '周した長さです。'], island: ['これまでの距離は、台湾一周の約', '回分です。'], tokyo: ['これまでの距離は、台北から東京まで片道約', '回分です。'] },
    share: '移動方法ごとの距離', modes: { flight: '飛行機', metro: '鉄道', drive: '車', walk: '徒歩', ride: '自転車' },
  },
  story: {
    label: '旅の物語', title: 'どの軌跡にも、物語がある。',
    body: ['あの日どれだけ歩いたかは忘れても、あの通りや曲がり角、そのときの自分は覚えているはずです。', '旅の記録を開いて、あの時間にもう一度出会いましょう。'],
    stops: [{ place: '台北', text: '旅の始まり' }, { place: '東京', text: '初めての到着' }, { place: '浅草', text: '午後の散歩' }, { place: '新宿', text: '夜の探索' }, { place: '台北', text: '新しい軌跡と一緒に帰宅' }],
    cardTitle: '東京、初めての到着', cardDays: '4日間', cardStops: '5つの足跡',
  },
  privacy: {
    label: 'プライバシー', title: 'あなたの足跡は、あなたのもの。', body: ['位置の記録は、とても個人的なものです。Lumiveil が旅をどう記録し、どこで管理できるのかをご説明します。'],
    faqs: [
      { q: 'なぜ位置情報が必要ですか？いつ読み取りますか？', a: '霧は、あなたがいる場所で晴れていきます。「探索を開始」をタップすると、Lumiveil が移動を記録し、地図に軌跡を描きます。' },
      { q: 'バックグラウンドや画面ロック中はどうなりますか？', a: '位置情報を「常に」許可すると、画面を消しても記録が続くので、アプリを開いたままにする必要はありません。iPhone の設定でいつでも変更できます。' },
      { q: '端末には何が保存されますか？iCloud の同期は？', a: '軌跡は端末とあなた自身の iCloud に保存され、アクセスできるのはあなただけです。Lumiveil にサーバーはなく、軌跡を私たちや他の人に送ることはありません。' },
      { q: '記録の停止、権限の変更、データの管理方法は？', a: '地図で探索を止めると、記録が終わって保存されます。位置情報の許可は iPhone の「設定」で変更できます。すべての記録は、アプリの「設定 → データ書き出し」から GeoJSON で保存できます。' },
    ],
  },
  support: {
    title: 'サポート',
    faqs: [
      { q: 'フライトの記録を取り込むには？', a: 'FlightRadar24（アプリまたはウェブ）で履歴を KML に書き出し、Lumiveil の「フライトログ」で「KML をインポート」をタップしてファイルを選びます。' },
      { q: '対応している iPhone は？', a: 'iOS 18.0 以降が必要です。' },
    ],
    contact: '解決しないときや、欲しい機能があるときはメールをください：',
  },
  end: { title: '世界には、まだどれだけの霧が残っているだろう。', body: '次に出かけるときは、通ったことのない道から。', yours: 'あなたがさっき晴らした道です', support: 'サポート', footer: '© 2026 Lumiveil' },
  progress: { label: '探索済み', badge: 'このサイト限定のバッジを獲得', badgeName: 'The First Explorer', badgeBody: 'Lumiveil の最初の霧を晴らしました。', close: 'バッジを受け取る' },
};

export const lumiveilCopy: Record<Lang, LumiveilCopy> = { en, zh, ja };
