// Keep annual comparisons separate from the current Payload benefit values.
const sources = {
  eva: { label: '長榮升等細則', url: 'https://www.americanexpress.com/tw/campaigns/eva-platinum/rewards.html' },
  platinum: { label: '簽帳白金卡', url: 'https://www.americanexpress.com/tw/benefits/rcp-platinum.html' },
  cube: { label: '國泰世華 CUBE 權益辦法', url: 'https://www.cathaybk.com.tw/cathaybk/promo/event/credit-card/product/CUBE_rights/index.html' },
  esun: { label: '玉山機場接送', url: 'https://www.esunbank.com/zh-tw/personal/credit-card/benefit/airport-pickup' },
  insurance: { label: '台新旅平險對照', url: 'https://web.taishinbank.com.tw/TSB/personal/credit/intro/rights/insurance/right0202/' },
  dual: { label: '台新雙幣卡', url: 'https://web.taishinbank.com.tw/TSB/personal/credit/intro/overview/cg039/card001/' },
  richart: { label: '台新 Richart 卡', url: 'https://www.taishinbank.com.tw/TSB/personal/credit/intro/overview/cg047/card001/' },
  jko: { label: '街口聯名卡', url: 'https://www.taishinbank.com.tw/TSB/personal/credit/intro/overview/cg038/card001/' },
  jihoOld: { label: '2026 日本方案', url: 'https://activity.ubot.com.tw/2026JiHoCard_Q4/japan.htm' },
  amex: { label: '美國運通修訂通知', url: 'https://www.americanexpress.com/content/dam/amex/tw/AnnualReport/ProductBenefit_Amendment.pdf' },
  fubon: { label: '富邦一般消費公告', url: 'https://www.fubon.com/banking/news/creditcard/GeneralPurchases.htm' },
  dbs: { label: '星展飛行積金兌換辦法', url: 'https://www.dbs.com.tw/personal-zh/cards/rewards/fly_redeem_city_parking' },
  jiho: { label: '2027 日本方案', url: 'https://activity.ubot.com.tw/2027JiHoCard/japan.htm' },
  lineOld: { label: '2026 賴點卡', url: 'https://activity.ubot.com.tw/2026LaiDianCard/index.htm' },
  line: { label: '2027 賴點卡', url: 'https://activity.ubot.com.tw/2027LaiDianCard/index.htm' },
  oldPolicy: { label: '2026 保險證', url: 'https://www.taishinbank.com.tw/TSB/export/sites/TSB/files/creditcard/SKinsurance_20260626.pdf' },
  policy: { label: '2027 保險證', url: 'https://www.taishinbank.com.tw/TSB/export/sites/TSB/files/creditcard/2027SKinsurance_20260930.pdf' },
  rescue: { label: '永豐道路救援', url: 'https://bank.sinopac.com/SINOPACBT/personal/credit-card/card-right/rescue.html' },
  thsr: { label: '高鐵各行升等規則', url: 'https://www.thsrc.com.tw/ArticleContent/d39dbfbc-8240-4705-ab90-92b7a05c2dec' },
  end: { label: '台新公布的高鐵專案終止說明', url: 'https://www.taishinbank.com.tw/TSB/personal/credit/intro/rights/parking/right0306/' },
  sinoRail: { label: '永豐公告', url: 'https://bank.sinopac.com/sinopacbt/personal/credit-card/discount/536198523.html' },
  esunRail: { label: '玉山公告', url: 'https://www.esunbank.com/zh-tw/about/announcement/announcement?i=31zVklmLkkKuMbfXvDzgHg' },
  fubonRail: { label: '富邦適用卡別', url: 'https://www.fubon.com/banking/personal/credit_card/thsr/thsr.htm' },
  yuantaRail: { label: '元大公告', url: 'https://www.yuantabank.com.tw/bank/bulletin/bulletin/page.do?id=6ced1d873e0000006ea3' },
} as const

export type BenefitChange = {
  cards: string[]
  title: string
  period: string
  summary: string
  before: string
  after: string
  note: string
  references: (typeof sources)[keyof typeof sources][]
  // Match only the relevant line, never every benefit in a broad category.
  match?: RegExp
}

export const changesCheckedOn = '2026/12/29'
const january = '2027/1/1 起'
const firstHalf = '2027/1/1 – 6/30'
const amexPlatinum = ['amex-platinum', 'amex-eva-platinum']
const taishinInsured = ['taishin-flygo', 'taishin-dual-currency', 'taishin-jko', 'taishin-cathay-titanium']
const sinoWorld = ['sinopac-wbch-world', 'sinopac-wbfu-world']
const overseas = ['fubon-imperial-world', 'fubon-infinite', 'fubon-j-card',
  'fubon-amiles-classic', 'fubon-amiles-gold', 'fubon-amiles-platinum']

// Shared programme changes must use explicit tiers. A new card issued by the
// same bank does not automatically qualify for a historical promotion.
export const benefitChanges: BenefitChange[] = [
  {
    cards: overseas, title: '澳紐交易回饋', period: january,
    summary: '1/1 起澳紐交易或澳幣、紐幣請款排除一般回饋',
    before: '符合一般消費條件時，可依卡別累積回饋。',
    after: '澳洲、紐西蘭交易排除一般消費回饋，實體及網購都適用。',
    note: '交易地在澳紐，或以澳幣、紐幣請款，任一項符合即排除。富邦 Costco 聯名卡及另有約定的活動除外。',
    references: [sources.fubon], match: /一般消費|每消費 20 元 1 點紅利|其他海外|其他國家|富邦哩.*累積|累積.*富邦哩|海外消費/,
  },
  {
    cards: taishinInsured, title: '旅平險與海外全程險', period: '2027/1/1 – 12/31',
    summary: '指定卡等旅平險降至 2,000 萬，取消海外全程險',
    before: '搭乘公共運輸期間身故、失能最高 3,000 萬元，海外全程最高 500 萬元，海外全程傷害醫療實支實付最高 5 萬元。',
    after: '指定卡等公共運輸保障最高降至 2,000 萬元，海外全程保障及其傷害醫療給付取消。',
    note: '適用 Richart 世界商務、鈦金商務及商務御璽、雙幣商務御璽、街口鈦金商務與國泰航空翱翔鈦金卡。一般御璽與晶緻卡原本即為 2,000 萬元。仍須符合票款或團費支付條件。',
    references: [sources.insurance, sources.oldPolicy, sources.policy], match: /旅平險|旅遊平安險|海外全程/,
  },
  {
    cards: taishinInsured, title: '行李遺失費用', period: '2027/1/1 – 12/31',
    summary: '行李遺失降至每人 3 萬、家庭 6 萬',
    before: '每人最高 4 萬元，符合資格的家庭成員合計最高 8 萬元。',
    after: '指定卡等每人最高 3 萬元，家庭合計最高 6 萬元。',
    note: '適用上列台新商務卡等及國泰航空翱翔鈦金卡。採實支實付，家庭範圍限持卡人、配偶與受扶養的未滿 25 歲未婚子女。',
    references: [sources.oldPolicy, sources.policy], match: /行李遺失/,
  },
  {
    cards: ['taishin-distinguished-infinite', 'taishin-everrich-infinite', 'taishin-cathay-world'],
    title: '海外全程傷害醫療', period: '2027/1/1 – 12/31',
    summary: '海外全程傷害醫療上限由 50 萬降至 30 萬',
    before: '海外全程傷害醫療實支實付最高 50 萬元。',
    after: '傷害醫療實支實付上限降至 30 萬元，身故保障上限仍為 1,000 萬元。',
    note: '每次國外旅遊來回限 30 日內，須以承保信用卡支付來回班機全部票款或至少八成團費。詳見兩年度保險證第 8 頁。',
    references: [sources.oldPolicy, sources.policy], match: /海外全程|傷害醫療/,
  },
  {
    cards: ['amex-eva-platinum'], title: '長榮續卡升等', period: january,
    summary: '新戶續卡升等須年轉 55,000 哩至本人長榮帳戶',
    before: '前一年度一般消費滿 120 萬元，繳年費後可獲 2 次單段升等。',
    after: '新制須在核卡月起 12 個月內轉入本人同一長榮帳戶滿 55,000 哩，才能獲得 2 次單段升等。',
    note: '2027 年起新申辦且核卡者由第二年起適用，首刷禮哩程不計，仍須繳年費。2026 年底前已申辦並核卡者，首次續卡沿用消費門檻。',
    references: [sources.eva, sources.amex], match: /單段升等/,
  },
  {
    cards: ['amex-eva-platinum'], title: '升等憑證轉讓', period: january,
    summary: '升等限轉長榮簽帳白金或金卡會員',
    before: '原條款未限定受讓人須持有長榮聯名簽帳卡。',
    after: '僅能轉給美國運通長榮航空簽帳白金卡或簽帳金卡的主卡、附屬卡會員。',
    note: '受讓人停用指定卡或憑證到期即失效，無法補發。', references: [sources.amex], match: /單段升等/,
  },
  {
    cards: amexPlatinum, title: '飯店健身房禮遇', period: january,
    summary: '停止五星飯店免費健身禮遇',
    before: '主卡預約成功後，每間指定五星飯店健身房每月最多免費入場 4 次。',
    after: '白金專屬健身禮遇停止提供。',
    note: '最後適用日為 2026/12/31。適用兩款簽帳白金卡，信用白金卡不在這份公告內。',
    references: [sources.amex], match: /健身房/,
  },
  {
    cards: amexPlatinum, title: '台北市區貴賓室', period: '2027 年 1 月預計開放',
    summary: '1 月預計新增台北市區貴賓室',
    before: '尚無台北 BELLAVITA 市區據點。',
    after: '新增 Centurion City Lounge，地點在台北信義區 BELLAVITA B2。',
    note: '須預約。開放預約日、主附卡使用次數以美國運通公告及 Amex Experiences 為準。此為市區據點，與機場貴賓室分開。',
    references: [sources.platinum, sources.eva], match: /City Lounge/,
  },
  {
    cards: ['union-jiho'], title: '日本行動支付', period: firstHalf,
    summary: '上半年日本行動支付登錄加碼由 1.5% 升至 2.5%',
    before: '2026 下半年登錄加碼 1.5%，月上限 600 元。前月帳單達 3 萬元另加 1%，月上限 200 元。',
    after: '登錄加碼增至 2.5%，月上限仍為 600 元。另有聯邦帳戶自扣登錄加碼 1%。',
    note: '在日本實體商店用 Apple Pay 或 Google Pay 感應支付，單筆折合滿台幣 100 元，網路及交通類交易除外。2.5% 為加碼幅度，並非總回饋率。',
    references: [sources.jihoOld, sources.jiho], match: /日本行動支付/,
  },
  {
    cards: ['union-line-points'], title: '新戶 LINE Pay 加碼', period: '2027/1/1 – 6/30 申請',
    summary: '上半年申請新戶國內 LINE Pay 加碼 6%，每月上限 600 點',
    before: '2026 下半年新戶加碼 4%，每月最多 300 點。',
    after: '符合新戶資格者加碼 6%，每月最多 600 點。',
    note: '須於 7/31 前核卡，核卡前 6 個月未持有聯邦信用卡。從核卡次月起算 6 個月，限國內 LINE Pay 一般消費。另有自扣登錄活動，兩者資格分開計算。',
    references: [sources.lineOld, sources.line], match: /新戶.*LINE Pay/,
  },
  {
    cards: ['taishin-jko'], title: '街口繳費加碼券', period: firstHalf,
    summary: '上半年繳費券減至每月 33,500 名',
    before: '2026 下半年每月 55,000 名，街口券限 7-ELEVEN 使用。',
    after: '每月減至 33,500 名，街口券可在境內外通路折抵，繳費與四大超商除外。',
    note: '街口 App 當月繳費滿 1,000 元，手動領取 2% 加碼券，每人每月上限 20 元。',
    references: [sources.jko], match: /繳費/,
  },
  {
    cards: sinoWorld, title: '道路救援', period: '2027/1/1 – 12/31',
    summary: '達標後道路救援全年不限次，每天限 1 次',
    before: '世界卡每年歸戶共 3 次免費道路救援。',
    after: '永傳及永富世界卡改為全年不限次數，每日限 1 次。',
    note: '原則上前期帳單一般消費須滿 1 萬元。每次拖吊 50 公里內免里程費，其他費用及新戶例外依銀行規定。',
    references: [sources.rescue], match: /道路救援/,
  },
  {
    cards: ['dbs-travel-titanium'], title: '飛行積金換停車', period: '2027/1/1 – 6/30',
    summary: '1/1 起詮營停車場不再接受飛行積金兌換',
    before: '兌換市區停車可選詮營停車場。',
    after: '詮營停車場退出，其他合作場站仍可兌換。',
    note: '限星展飛行鈦金卡本人。每 100 點飛行積金兌換 1 小時市區停車。',
    references: [sources.dbs], match: /市區停車/,
  },
  {
    cards: ['cathay-cube'], title: '指定消費回饋上限', period: '2027/3/1 起',
    summary: '3/1 起指定回饋月消費上限由信用額度加 50 萬改為加 20 萬',
    before: '每月適用權益方案的消費上限為消費日信用額度加 50 萬元。',
    after: '每月上限改為消費日信用額度加 20 萬元。',
    note: '調整的是適用指定回饋的消費金額。超額部分若屬一般消費，仍按一般消費 0.3% 回饋。',
    references: [sources.cube], match: /指定消費|趣旅行|權益方案/,
  },
  {
    cards: ['esun-world', 'esun-starlux-world', 'esun-starlux-supreme'], title: '連假機場接送加價', period: '2027 年 7 月起',
    summary: '7 月起機場接送連假加收 300 元、春節 600 元',
    before: '未一律收取以下連假加價，偏遠地區等費用另計。',
    after: '所有區域每趟連假加收 300 元，農曆春節加收 600 元。',
    note: '以銀行指定的連假用車時段為準。2027 年春節在新制生效前，不適用這項新加價。',
    references: [sources.esun], match: /接送|接機|單程接|每年最多 2 趟/,
  },
]

function rail(cards: string[], before: string, issuer?: BenefitChange['references'][number]): BenefitChange {
  return {
    cards, title: '高鐵商務升等終止', period: january, before,
    summary: '1/1 起高鐵商務升等專案終止',
    after: '高鐵停止指定信用卡商務升等專案，新購票無法再使用這項優惠。',
    note: '截至 2026/12/31 已購票，整筆訂位只更改日期或車次可保留優惠。若部分改票、更改身分或區間而須重新購票，原優惠不再適用。',
    references: [sources.thsr, sources.end, ...(issuer ? [issuer] : [])],
    match: /高鐵.*(?:商務|升等)/,
  }
}

// Explicit lists reflect the participating card grades in the 2026 THSR table.
export const railChanges = [
  rail(['taishin-distinguished-infinite'], '卓富無限卡依正卡會員資格，每年免費升等 2 或 6 張。'),
  rail(['taishin-everrich-infinite'], '昇恆昌無限卡每年最多免費升等 6 張。'),
  rail(['taishin-flygo', 'taishin-dual-currency', 'taishin-jko', 'taishin-cathay-titanium',
    'taishin-cathay-world', 'taishin-cathay-basic-titanium'],
    '台新白金卡以上卡等可每張加價 450 元升等。'),
  rail(['dbs-insignia'], '極耀無限卡正卡本人每月最多免費升等 2 張。'),
  rail(['esun-world'], '玉山世界卡正卡為私銀、極致理財會員每張 250 點，其餘每張 450 點。每月每卡最多 10 張。', sources.esunRail),
  rail(sinoWorld, '正卡為永傳會員時，指定卡正附卡歸戶共用每月最多免費 2 張。其餘符合資格者每張加價 450 元。', sources.sinoRail),
  rail(['sinopac-dawho', 'sinopac-dual-currency'], '永豐白金卡以上卡等可每張加價 450 元升等。', sources.sinoRail),
  rail(['yuanta-diamond', 'yuanta-diamond-ipass'],
    '元大白金卡以上前月有一筆一般消費入帳，當月每張加價 450 元。鑽石、翡翠會員另有免費額度。', sources.yuantaRail),
  rail(['union-jiho', 'union-line-points'], '聯邦一般持卡人可每張加價 450 元升等。'),
  rail(['fubon-imperial-world', 'fubon-j-card', 'fubon-costco-world'],
    '富邦尊御世界、J 卡及 Costco 聯名卡每張加價 450 元升等。', sources.fubonRail),
  rail(['fubon-infinite'], '富邦無限卡每張扣抵 10,000 點紅利。', sources.fubonRail),
  rail(['ctbc-ana-business-signature', 'ctbc-ana-infinite', 'ctbc-ana-precious', 'ctbc-ana-premium',
    'ctbc-cal-brilliant-infinite', 'ctbc-cal-dignity-infinite', 'ctbc-cal-business-signature',
    'ctbc-top', 'ctbc-linepay', 'ctbc-marriott-infinite', 'ctbc-marriott-prestige',
    'ctbc-marriott-prestige-limited', 'ctbc-marriott-signature'],
    '中信鼎極、鈦金、御璽及晶緻等級，具紅利功能者每張扣抵 5,800 點，其餘每張加價 450 元。'),
]

export function changesFor(slug: string) {
  return [...benefitChanges, ...railChanges].filter(change => change.cards.includes(slug))
}
