import type { CardReview } from '../lib/travel-cards'

export const cardReviews: Record<string, CardReview> = {
  'amex-credit-platinum': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 8500,
    annualFeeNote: "含最多四張附卡。",
    annualFeeWaivable: "unknown",
    description: "可轉航空哩程的信用卡，與簽帳白金卡適用不同禮遇。",
    sources: [
      {
        label: "信用白金卡",
        url: "https://www.americanexpress.com/zh-tw/credit-cards/grcc-plat/",
      },
      {
        label: "權益總引",
        url: "https://www.americanexpress.com/content/dam/amex/tw/TaiwanWP/grcc_wp.pdf",
      },
      {
        label: "年費表",
        url: "https://www.americanexpress.com/content/dam/amex/tw/AnnualReport/grcc_rcp_fees_rates.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "每 30 元累積 1 積分",
        conditions: "可轉換合作航空哩程、換商品或折抵帳款。",
      },
      {
        benefitType: "hotel",
        title: "精選住宿每晚 3,300 元起",
        conditions: "含兩客早餐與服務費，限指定房型與日期。",
      },
      {
        benefitType: "other",
        title: "指定飯店餐廳兩人以上同行一人免費",
        conditions: "限合作餐廳與指定餐期。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 2,500 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 25000000,
        insuranceOverseas: 10000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
    ],
    renewalBonus: "年費產生月前 12 個月消費滿 30 萬或 50 萬元，繳清續卡年費後分別享 6,000 或 10,000 積分。",
  },
  'amex-eva-gold': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 2500,
    annualFeeNote: "含四張附屬卡，第五張 2,000 元。",
    annualFeeWaivable: "unknown",
    description: "每月依國內、海外及長榮指定消費分別計算加碼。",
    sources: [
      {
        label: "長榮簽帳金卡",
        url: "https://www.americanexpress.com/zh-tw/charge-cards/eva-gold/",
      },
      {
        label: "權益總引",
        url: "https://www.americanexpress.com/content/dam/amex/tw/TaiwanWP/eva_gold_wp.pdf",
      },
      {
        label: "年費表",
        url: "https://www.americanexpress.com/content/dam/amex/tw/AnnualReport/grcc_rcp_fees_rates.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "每 25 元 1 哩，國內最優 20 元、海外最優 15 元",
        conditions: "國內及海外類別每月各限首 2,000 哩享加碼，長榮機票與長榮假期適用海外級距。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "miles",
        title: "生日月最高哩程航段加贈 75%",
        conditions: "限主卡本人搭乘長榮指定航班。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "lounge",
        title: "桃園 The Club、高雄長榮貴賓室每次 800 元",
        conditions: "至 2027/2/28，出示實體卡與當日長榮自營國際線登機證。",
        loungeSlug: "eva-the-club-tpe-t2",
      },
      {
        benefitType: "airport-transfer",
        title: "續卡達標後每年最多 2 次",
        conditions: "前 12 個月消費滿 30 萬元、繳續卡費，並刷當次團費或全額付費機票。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 2,500 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 25000000,
        insuranceOverseas: 10000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
      {
        benefitType: "duty-free-discount",
        title: "長榮機上免稅品 95 折",
        conditions: "菸品及部分商品除外。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "other",
        title: "中國大陸醫療支援",
        conditions: "依權益總引聯繫指定支援團隊，服務與醫療費用各有條件。",
      },
    ],
    renewalBonus: "前一年度消費滿 50 萬元並繳交續卡年費，可獲 10,000 哩。",
    signUpBonus: "活動期間新申辦核卡，前三個月內不限金額首刷並繳交年費，享 3,000 哩。",
  },
  'amex-eva-platinum': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 36800,
    annualFeeNote: "2020/3/1 起加入者前兩張附屬卡免費，第三張起每張 3,000 元，最多四張。較早加入者依年費表。",
    annualFeeWaivable: "unknown",
    description: "升等有消費或轉哩門檻，須另確認訂位艙等與可用座位。",
    sources: [
      {
        label: "長榮簽帳白金卡",
        url: "https://www.americanexpress.com/zh-tw/charge-cards/eva-plat/",
      },
      {
        label: "飛行禮遇",
        url: "https://www.americanexpress.com/tw/campaigns/eva-platinum/rewards.html",
      },
      {
        label: "年費表",
        url: "https://www.americanexpress.com/content/dam/amex/tw/AnnualReport/grcc_rcp_fees_rates.pdf",
      },
      {
        label: "權益總引及保險",
        url: "https://www.americanexpress.com/zh-tw/benefits/the-platinum-card/termsandconditions-evaplat/",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般 25 元 1 哩，海外及長榮指定消費加碼 50%",
        conditions: "含長榮機票及長榮假期，生日月搭長榮最高哩程航段加贈一倍。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "upgrade",
        title: "達標享兩次單段升等",
        conditions: "2026 年底前新核卡者首次續卡須符合前年度一般消費 120 萬元。2027 年起新核卡者適用新制，前一年轉入本人帳戶須滿 55,000 哩，首刷禮不列入。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "lounge",
        title: "Centurion、環亞及 Priority Pass",
        conditions: "須符合各場館的航班與入場規定。Priority Pass 須先申請會籍，同行者另依場館收費。",
        programSlugs: ["amex-centurion-network", "plaza-premium", "priority-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "台灣指定區域接送每年最多 4 次",
        conditions: "用本卡支付當次出國團費或全額付費機票，須事先預約。",
      },
      {
        benefitType: "airport-parking",
        title: "指定機場停車全年不限次",
        conditions: "適用指定停車場及刷卡條件。",
      },
      {
        benefitType: "hotel",
        title: "精選酒店雙人早餐、延遲至下午 4 點退房",
        conditions: "限指定預訂管道與專案，升等視房況而定。",
        programSlugs: ["amex-fhr"],
      },
      {
        benefitType: "flight-discount",
        title: "長榮指定航班購票優惠",
        conditions: "限合資格艙等與指定通路。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "priority-boarding",
        title: "長榮全球機場優先報到",
        conditions: "限主卡本人出示實體卡。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "duty-free-discount",
        title: "長榮機上免稅品 9 折",
        conditions: "菸酒及部分商品除外，不與其他折扣併用。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 3,000 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 30000000,
        insuranceOverseas: 10000000,
        conditions: "刷公共交通全額票款或八成以上團費（含全額交通費），海外全程意外保障每趟最長 180 天，另有年度天數限制。",
      },
      {
        benefitType: "other",
        title: "精選五星飯店餐廳兩人以上同行一人免費",
        conditions: "限指定餐廳及餐期。",
      },
      {
        benefitType: "other",
        title: "國內道路救援全年合計最多 12 次",
        conditions: "平面拖吊與急修共計，依車種與服務範圍認定。",
      },
      {
        benefitType: "lounge",
        title: "長榮自營國際線指定貴賓室",
        loungeSlug: "eva-the-garden-tpe-t2",
        conditions: "至 2026/12/31，正附卡本人出示實體卡與當日登機證。桃園依艙等使用 The Garden、The Star 或 The Club，另有高雄場館及酬賓、升等機票限制。",
      },
    ],
    signUpBonus: "限時新申辦優惠，核卡後三個月內不限金額首刷享 60,000 哩，依申辦時適用專案。",
  },
  'amex-gold': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 8500,
    annualFeeNote: "含兩張附屬卡，第三張起每張 4,000 元。",
    annualFeeWaivable: "unknown",
    description: "原簽帳金卡於 2026/7/28 更名。原持卡人自 2026/10/1 起適用新年費。",
    sources: [
      {
        label: "耀金卡",
        url: "https://www.americanexpress.com/zh-tw/charge-cards/gold/",
      },
      {
        label: "年費表",
        url: "https://www.americanexpress.com/content/dam/amex/tw/AnnualReport/grcc_rcp_fees_rates.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "每 30 元累積 1 積分",
        conditions: "可換航空哩程或折抵帳款。",
      },
      {
        benefitType: "cashback",
        title: "指定通路年度刷卡金最高 4,400 元",
        conditions: "限星巴克、Uber Eats、Expedia、Klook 等指定消費，分通路設限。",
      },
      {
        benefitType: "other",
        title: "精選飯店餐廳 85 折",
        conditions: "依指定餐廳與餐期。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 1,500 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 15000000,
        insuranceOverseas: 10000000,
        conditions: "海外全程保障最長 90 天，須符合保單刷卡及旅程條件。",
      },
    ],
    name: "美國運通耀金卡（原簽帳金卡）",
  },
  'amex-platinum': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 36800,
    annualFeeNote: "2020/3/1 起加入者前兩張附屬卡免費，第三張起每張 3,000 元，最多四張。較早加入者依年費表。",
    annualFeeWaivable: "unknown",
    description: "主卡及兩名附屬卡會員可申請 Priority Pass 會籍。",
    sources: [
      {
        label: "簽帳白金卡",
        url: "https://www.americanexpress.com/zh-tw/charge-cards/plat/",
      },
      {
        label: "白金會員權益",
        url: "https://www.americanexpress.com/tw/benefits/rcp-platinum.html",
      },
      {
        label: "年費表",
        url: "https://www.americanexpress.com/content/dam/amex/tw/AnnualReport/grcc_rcp_fees_rates.pdf",
      },
      {
        label: "權益總引及保險",
        url: "https://www.americanexpress.com/zh-tw/benefits/the-platinum-card/termsandconditions-platrcp/",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "每 30 元 1 積分，指定航空 1 比 1 轉哩",
      },
      {
        benefitType: "lounge",
        title: "Centurion、環亞及 Priority Pass",
        conditions: "須符合各場館的航班與入場規定。Priority Pass 須先申請會籍，同行者另依場館收費。",
        programSlugs: ["amex-centurion-network", "plaza-premium", "priority-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "台灣指定區域接送每年最多 4 次",
        conditions: "用本卡支付當次出國團費或全額付費機票，須事先預約。",
      },
      {
        benefitType: "hotel",
        title: "精選酒店雙人早餐、延遲至下午 4 點退房",
        conditions: "限指定預訂管道與專案，升等視房況而定。",
        programSlugs: ["amex-fhr"],
      },
      {
        benefitType: "airport-parking",
        title: "指定國際機場外圍停車不限次數與天數",
        conditions: "限指定場站及符合刷卡規定的出國行程。",
      },
      {
        benefitType: "hotel",
        title: "國際酒店集團會員禮遇",
        conditions: "須依各集團辦法申請啟用。",
        programSlugs: ["marriott-bonvoy", "hilton-honors"],
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 3,000 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 30000000,
        insuranceOverseas: 10000000,
        conditions: "刷公共交通全額票款或八成以上團費（含全額交通費），海外全程意外保障每趟最長 180 天，另有年度天數限制。",
      },
      {
        benefitType: "other",
        title: "精選五星飯店餐廳兩人以上同行一人免費",
        conditions: "限指定餐廳及餐期。",
      },
      {
        benefitType: "other",
        title: "國內道路救援全年合計最多 12 次",
        conditions: "平面拖吊與急修共計，依車種與服務範圍認定。",
      },
    ],
  },
  'cathay-asiamiles-basic': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 288,
    annualFeeNote: "首年免年費，次年按標準收取。",
    annualFeeWaivable: "yes",
    description: "一般消費累積亞洲萬里通里數。里享卡不適用哩程加速器。",
    sources: [
      {
        label: "亞洲萬里通聯名卡",
        url: "https://www.cathaybk.com.tw/cathaybk/personal/product/credit-card/cards/asia-miles/",
      },
      {
        label: "2026年權益手冊",
        url: "https://www.cathaybk.com.tw/cathaybk/-/media/fddd4d9d98754438a663ee9129eb345a.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般每 30 元 1 里",
        conditions: "不含手續費等排除項目。",
        airlineSlug: "cathay-pacific",
      },
      {
        benefitType: "lounge",
        title: "U.First 每人次 850 元",
        conditions: "正卡本人持電子卡及登機證。須先申請電子卡，按人次付費。",
        programSlugs: ["dragon-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送每趟 888 元起",
        conditions: "限指定地區，須預約，超區或特殊車型須加價。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 2,000 萬元",
        insuranceTravel: 20000000,
        insuranceFlightDelay: 10000,
        insuranceBaggageDelay: 10000,
        insuranceBaggageLost: 30000,
        conditions: "持卡人以本卡支付公共運輸全額票款或至少八成團費。2026 年度保單至 2027/1/1 中午，另含符合條件的旅遊不便險。",
      },
    ],
    supplementaryCardFee: 0,
  },
  'cathay-asiamiles-titanium': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 1800,
    annualFeeNote: "附卡免年費。",
    annualFeeWaivable: "no",
    description: "一般消費累積亞洲萬里通里數。達每月加速器上限後，超過部分回到一般消費費率。",
    sources: [
      {
        label: "亞洲萬里通聯名卡",
        url: "https://www.cathaybk.com.tw/cathaybk/personal/product/credit-card/cards/asia-miles/",
      },
      {
        label: "2026年權益手冊",
        url: "https://www.cathaybk.com.tw/cathaybk/-/media/fddd4d9d98754438a663ee9129eb345a.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般每 25 元 1 里，加速器每 10 元 1 里",
        conditions: "限指定通路，每月加速消費上限 10 萬元。",
        airlineSlug: "cathay-pacific",
      },
      {
        benefitType: "lounge",
        title: "U.First 每人次 850 元",
        conditions: "正卡本人持電子卡及登機證。須先申請電子卡，按人次付費。",
        programSlugs: ["dragon-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送每趟 668 元起",
        conditions: "限指定地區，須預約，超區或特殊車型須加價。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 3,500 萬元",
        insuranceTravel: 35000000,
        insuranceFlightDelay: 10000,
        insuranceBaggageDelay: 10000,
        insuranceBaggageLost: 30000,
        conditions: "持卡人以本卡支付公共運輸全額票款或至少八成團費。2026 年度保單至 2027/1/1 中午，另含符合條件的旅遊不便險。",
      },
    ],
    supplementaryCardFee: 0,
    renewalBonus: "符合續卡並繳費條件可獲 1,200 里。",
  },
  'cathay-asiamiles-world': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 8000,
    annualFeeNote: "附卡免年費。",
    annualFeeWaivable: "no",
    description: "一般消費累積亞洲萬里通里數。達每月加速器上限後，超過部分回到一般消費費率。",
    sources: [
      {
        label: "亞洲萬里通聯名卡",
        url: "https://www.cathaybk.com.tw/cathaybk/personal/product/credit-card/cards/asia-miles/",
      },
      {
        label: "2026年權益手冊",
        url: "https://www.cathaybk.com.tw/cathaybk/-/media/fddd4d9d98754438a663ee9129eb345a.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般每 22 元 1 里，加速器每 10 元 1 里",
        conditions: "限指定通路，每月加速消費上限 15 萬元。",
        airlineSlug: "cathay-pacific",
      },
      {
        benefitType: "lounge",
        title: "U.First 每年最多免費 6 次",
        conditions: "正卡本人持電子卡及登機證。每日最多免費兩次，攜伴另計。",
        programSlugs: ["dragon-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送每年最多免費 2 次",
        conditions: "正卡當期或前期帳單新增消費滿 2 萬元，或前三期合計滿 6 萬元。限指定地區，須預約。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 6,000 萬元",
        insuranceTravel: 60000000,
        insuranceFlightDelay: 10000,
        insuranceBaggageDelay: 10000,
        insuranceBaggageLost: 30000,
        conditions: "持卡人以本卡支付公共運輸全額票款或至少八成團費。2026 年度保單至 2027/1/1 中午，另含符合條件的旅遊不便險。",
      },
    ],
    supplementaryCardFee: 0,
    renewalBonus: "符合續卡並繳費條件可獲 6,000 里。",
  },
  'cathay-cube': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 1800,
    annualFeeNote: "首年免年費，次年電子帳單、正附卡年消費滿 18 萬元或正卡年刷滿 12 次，擇一。",
    annualFeeWaivable: "yes",
    description: "回饋取決於指定通路與當日選用的方案。固定回饋與每日切換的規則不同。",
    sources: [
      {
        label: "2026年權益手冊",
        url: "https://www.cathaybk.com.tw/cathaybk/-/media/fddd4d9d98754438a663ee9129eb345a.pdf",
      },
      {
        label: "權益方案",
        url: "https://www.cathaybk.com.tw/cathaybk/promo/event/credit-card/product/CUBE_rights/index.html",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "一般消費 0.3% 小樹點",
        conditions: "2026 年底前適用。指定消費依方案、等級與登錄資格加碼。",
      },
      {
        benefitType: "miles",
        title: "小樹點可轉航空哩程或飯店積分",
        conditions: "兌換比例與最低轉換單位依 CUBE App 兌換當下顯示。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 3,500 萬元",
        insuranceTravel: 35000000,
        insuranceFlightDelay: 10000,
        insuranceBaggageDelay: 10000,
        insuranceBaggageLost: 30000,
        conditions: "持卡人以本卡支付公共運輸全額票款或至少八成團費。2026 年度保單至 2027/1/1 中午，另含符合條件的旅遊不便險。",
      },
    ],
    supplementaryCardFee: 0,
  },
  'cathay-eva-eternity-infinite': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 20000,
    annualFeeNote: "附卡免年費。",
    annualFeeWaivable: "no",
    description: "長榮航空聯名卡，哩程加碼依交易地點、購票方式及航班認定。",
    sources: [
      {
        label: "長榮聯名卡",
        url: "https://www.cathaybk.com.tw/cathaybk/personal/product/credit-card/cards/eva/",
      },
      {
        label: "2026年權益手冊",
        url: "https://www.cathaybk.com.tw/cathaybk/-/media/fddd4d9d98754438a663ee9129eb345a.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般每 20 元 1 哩，指定消費最優 10 元 1 哩",
        conditions: "至 2026/12/31，長榮官網指定機票、機上免稅品及指定海外消費免登錄。10 元優惠上限 20 萬哩，其他合資格海外消費每 15 元 1 哩。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "lounge",
        title: "長榮指定貴賓室及 U.First 免費使用",
        loungeSlug: "eva-the-star-tpe-t2",
        conditions: "極致無限卡依長榮或立榮艙等分流至 The Garden、The Star 或 The Club，酬賓與升等票有限制。U.First 須出示電子卡。",
        programSlugs: ["dragon-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送每年最多 6 次",
        conditions: "正卡當期或前期帳單新增消費滿 2 萬元，或前三期合計滿 6 萬元。限指定地區，須預約。",
      },
      {
        benefitType: "flight-discount",
        title: "長榮指定機票 9 折",
        conditions: "限指定通路、航線與票種，稅費另計。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "miles",
        title: "生日月指定航段加贈 100% 哩程",
        conditions: "依長榮認列的合資格航段計算。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 6,000 萬元",
        insuranceTravel: 60000000,
        insuranceFlightDelay: 10000,
        insuranceBaggageDelay: 10000,
        insuranceBaggageLost: 30000,
        conditions: "持卡人以本卡支付公共運輸全額票款或至少八成團費。2026 年度保單至 2027/1/1 中午，另含符合條件的旅遊不便險。",
      },
    ],
    supplementaryCardFee: 0,
    renewalBonus: "符合續卡及繳費資格享 20,000 哩。",
  },
  'cathay-eva-infinite': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 2400,
    annualFeeNote: "附卡免年費。",
    annualFeeWaivable: "no",
    description: "長榮航空聯名卡，哩程加碼依交易地點、購票方式及航班認定。",
    sources: [
      {
        label: "長榮聯名卡",
        url: "https://www.cathaybk.com.tw/cathaybk/personal/product/credit-card/cards/eva/",
      },
      {
        label: "2026年權益手冊",
        url: "https://www.cathaybk.com.tw/cathaybk/-/media/fddd4d9d98754438a663ee9129eb345a.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般每 22 元 1 哩，指定消費最優 10 元 1 哩",
        conditions: "至 2026/12/31，長榮官網指定機票、機上免稅品及指定海外消費免登錄。10 元優惠上限 15 萬哩，其他合資格海外消費每 15 元 1 哩。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "lounge",
        title: "長榮 The Club 及 U.First 付費優惠",
        conditions: "限符合資格之正卡會員，U.First 需申請電子卡並按次付費。",
        programSlugs: ["dragon-pass"],
        loungeSlug: "eva-the-club-tpe-t2",
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送每年最多 2 次",
        conditions: "正卡當期或前期帳單新增消費滿 2 萬元，或前三期合計滿 6 萬元。限指定地區，須預約。",
      },
      {
        benefitType: "flight-discount",
        title: "長榮指定機票 95 折",
        conditions: "限指定通路、航線與票種，稅費另計。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "miles",
        title: "生日月指定航段加贈 100% 哩程",
        conditions: "依長榮認列的合資格航段計算。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 6,000 萬元",
        insuranceTravel: 60000000,
        insuranceFlightDelay: 10000,
        insuranceBaggageDelay: 10000,
        insuranceBaggageLost: 30000,
        conditions: "持卡人以本卡支付公共運輸全額票款或至少八成團費。2026 年度保單至 2027/1/1 中午，另含符合條件的旅遊不便險。",
      },
    ],
    supplementaryCardFee: 0,
    renewalBonus: "符合續卡及繳費資格享 2,000 哩。",
  },
  'cathay-eva-titanium': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "unmatched",
    annualFee: null,
    annualFeeNote: "無對應的現行年費。",
    annualFeeWaivable: "unknown",
    description: "國泰世華 2026 年權益手冊列出極致無限卡、無限卡、極致御璽卡及御璽卡。舊站的「鈦金卡」未列於這四個卡等，請依實際卡面查詢。",
    sources: [
      {
        label: "長榮聯名卡",
        url: "https://www.cathaybk.com.tw/cathaybk/personal/product/credit-card/cards/eva/",
      },
      {
        label: "2026年權益手冊",
        url: "https://www.cathaybk.com.tw/cathaybk/-/media/fddd4d9d98754438a663ee9129eb345a.pdf",
      },
    ],
    benefits: [
    ],
  },
  'cathay-eva-world': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "unmatched",
    annualFee: null,
    annualFeeNote: "無對應的現行年費。",
    annualFeeWaivable: "unknown",
    description: "國泰世華 2026 年權益手冊列出極致無限卡、無限卡、極致御璽卡及御璽卡。舊站的「世界卡」未列於這四個卡等，請依實際卡面查詢。",
    sources: [
      {
        label: "長榮聯名卡",
        url: "https://www.cathaybk.com.tw/cathaybk/personal/product/credit-card/cards/eva/",
      },
      {
        label: "2026年權益手冊",
        url: "https://www.cathaybk.com.tw/cathaybk/-/media/fddd4d9d98754438a663ee9129eb345a.pdf",
      },
    ],
    benefits: [
    ],
  },
  'ctbc-ana-infinite': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 8000,
    annualFeeNote: "無限卡正卡 8,000 元，附卡 4,000 元。",
    annualFeeWaivable: "no",
    description: "本頁列 Visa 無限卡，與 JCB 極緻卡屬不同卡別。",
    sources: [
      {
        label: "哩程規則",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/p2.html",
      },
      {
        label: "年費及續卡",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/p1.html",
      },
      {
        label: "機場禮遇",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/p5.html",
      },
      {
        label: "收費標準",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/applyform/cardapplyform_note.pdf",
      },
      {
        label: "旅平險保額表",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_ins_travel.html",
      },
      {
        label: "停車資格",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_airportparking.html",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般 20 元 1 哩，海外實體及指定訂房 10 元 1 哩",
        conditions: "至 2026/12/31，指定平台如 Agoda、Booking.com 須為海外訂房且帳列國外交易服務費。",
        airlineSlug: "ana",
      },
      {
        benefitType: "lounge",
        title: "指定貴賓室每卡每年 4 次",
        conditions: "須達銀行指定消費門檻。",
      },
      {
        benefitType: "airport-transfer",
        title: "國際機場接送每年 2 次",
        conditions: "限指定區域並須達消費門檻。",
      },
      {
        benefitType: "airport-parking",
        title: "達標後不限次，每次最長 30 天",
        conditions: "前 1、3 或 12 個月帳單新增消費分別滿 2 萬、10 萬或 60 萬元，符合一項即可。",
      },
      {
        benefitType: "other",
        title: "ANA 商務艙櫃檯報到",
        conditions: "限 ANA 營運國際線。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 50000000,
        insuranceOverseas: 10000000,
        conditions: "支付全額機票或至少八成團費，依保單規定。",
      },
    ],
    name: "中國信託 ANA 無限卡",
    supplementaryCardFee: 4000,
    renewalBonus: "2026 下半年續約並按期繳清年費，正卡 6,000 哩、附卡 3,000 哩。",
  },
  'ctbc-cal-brilliant-infinite': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 8000,
    annualFeeNote: "附卡免年費。",
    annualFeeWaivable: "no",
    description: "2026 下半年華航悠遊聯名卡權益，適用至 12/31。",
    sources: [
      {
        label: "三卡權益比較",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/CTBCCI/feature.html",
      },
      {
        label: "年費與機場門檻",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/CTBCCI/faq.html",
      },
      {
        label: "華航完整權益",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/CTBCCI/search.html",
      },
      {
        label: "旅平險保額表",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_ins_travel.html",
      },
      {
        label: "停車資格",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_airportparking.html",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般 20 元 1 哩，指定通路 2 倍、生日月海外實體 3 倍",
        conditions: "含海外實體、華航及華信官網機票，正卡每月加碼上限 6 萬哩、附卡 2 萬哩。含指定訂房平台。",
        airlineSlug: "china-airlines",
      },
      {
        benefitType: "lounge",
        title: "華航貴賓室每戶 4 次，另享指定貴賓室 4 次",
        conditions: "達標後出示實體卡及本人當日華航或華信登機證。",
      },
      {
        benefitType: "airport-transfer",
        title: "機場單程接送每戶每年最多 2 次",
        conditions: "前 1、3 或 12 個月消費分別達 2 萬、10 萬或 60 萬元，符合一項即可。至少提前 3 個工作天預約，連假 7 個工作天。",
      },
      {
        benefitType: "flight-discount",
        title: "台灣出發指定航線 89 折起",
        conditions: "限指定艙等與購票管道，國內指定航線 95 折起。",
        airlineSlug: "china-airlines",
      },
      {
        benefitType: "airline-membership",
        title: "華夏金卡最長 1 年",
        conditions: "首刷、繳費與原會籍條件適用，每人一次。限正卡。",
        airlineSlug: "china-airlines",
      },
      {
        benefitType: "priority-boarding",
        title: "指定航班優先報到與登機",
        conditions: "須符合華航搭機及卡別規定。",
        airlineSlug: "china-airlines",
      },
      {
        benefitType: "airport-parking",
        title: "機場停車不限次，每次最長 30 天",
        conditions: "前 1、3 或 12 個月帳單新增消費分別滿 2 萬、10 萬或 60 萬元，符合一項即可。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元、海外全程險最高 100 萬元",
        insuranceTravel: 50000000,
        insuranceOverseas: 1000000,
        insuranceFlightDelay: 10000,
        insuranceBaggageDelay: 10000,
        insuranceBaggageLost: 30000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
      {
        benefitType: "hotel",
        title: "Agoda 指定訂房最高 10% 折扣",
        conditions: "限聯名卡指定訂房管道、適用房型及日期。",
      },
    ],
    supplementaryCardFee: 0,
  },
  'ctbc-cal-business-signature': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 1800,
    annualFeeNote: "首年免年費，正附卡合計年消費滿 6 萬元免次年，同產品停卡未滿一年重辦除外。",
    annualFeeWaivable: "yes",
    description: "2026 下半年華航悠遊聯名卡權益，適用至 12/31。商務御璽卡無華夏金卡與機場貴賓室禮遇。",
    sources: [
      {
        label: "三卡權益比較",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/CTBCCI/feature.html",
      },
      {
        label: "年費與機場門檻",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/CTBCCI/faq.html",
      },
      {
        label: "華航完整權益",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/CTBCCI/search.html",
      },
      {
        label: "旅平險保額表",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_ins_travel.html",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般 30 元 1 哩，指定通路 2 倍、生日月海外實體 3 倍",
        conditions: "含海外實體、華航及華信官網機票，正卡每月加碼上限 2 萬哩、附卡 2 萬哩。訂房平台不列入加碼。",
        airlineSlug: "china-airlines",
      },
      {
        benefitType: "airport-transfer",
        title: "機場單程接送每戶每年最多 1 次（限量）",
        conditions: "前 1、3 或 12 個月消費分別達 2 萬、10 萬或 60 萬元，符合一項即可。至少提前 3 個工作天預約，連假 7 個工作天。",
      },
      {
        benefitType: "flight-discount",
        title: "台灣出發指定航線 95 折起",
        conditions: "限指定艙等與購票管道，國內指定航線 95 折起。",
        airlineSlug: "china-airlines",
      },
      {
        benefitType: "priority-boarding",
        title: "指定航班優先報到與登機",
        conditions: "須符合華航搭機及卡別規定。",
        airlineSlug: "china-airlines",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元",
        insuranceTravel: 50000000,
        insuranceFlightDelay: 10000,
        insuranceBaggageDelay: 10000,
        insuranceBaggageLost: 30000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
      {
        benefitType: "hotel",
        title: "Agoda 指定訂房最高 8% 折扣",
        conditions: "限聯名卡指定訂房管道、適用房型及日期。",
      },
    ],
    supplementaryCardFee: 900,
  },
  'ctbc-cal-dignity-infinite': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 22000,
    annualFeeNote: "附卡免年費。",
    annualFeeWaivable: "no",
    description: "2026 下半年華航悠遊聯名卡權益，適用至 12/31。",
    sources: [
      {
        label: "三卡權益比較",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/CTBCCI/feature.html",
      },
      {
        label: "年費與機場門檻",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/CTBCCI/faq.html",
      },
      {
        label: "華航完整權益",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/CTBCCI/search.html",
      },
      {
        label: "旅平險保額表",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_ins_travel.html",
      },
      {
        label: "停車資格",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_airportparking.html",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般 18 元 1 哩，指定通路 2 倍、生日月海外實體 3 倍",
        conditions: "含海外實體、華航及華信官網機票，正卡每月加碼上限 8 萬哩、附卡 2 萬哩。含指定訂房平台。",
        airlineSlug: "china-airlines",
      },
      {
        benefitType: "lounge",
        title: "華航貴賓室不限次，另享指定貴賓室 4 次",
        conditions: "達標後出示實體卡及本人當日華航或華信登機證。",
      },
      {
        benefitType: "airport-transfer",
        title: "機場單程接送每戶每年最多 6 次",
        conditions: "前 1、3 或 12 個月消費分別達 2 萬、10 萬或 60 萬元，符合一項即可。至少提前 3 個工作天預約，連假 7 個工作天。",
      },
      {
        benefitType: "flight-discount",
        title: "台灣出發指定航線 86 折起",
        conditions: "限指定艙等與購票管道，國內指定航線 95 折起。",
        airlineSlug: "china-airlines",
      },
      {
        benefitType: "airline-membership",
        title: "華夏金卡最長 2 年",
        conditions: "首刷、繳費與原會籍條件適用，每人一次。限正卡及第一張附卡。",
        airlineSlug: "china-airlines",
      },
      {
        benefitType: "priority-boarding",
        title: "指定航班優先報到與登機",
        conditions: "須符合華航搭機及卡別規定。",
        airlineSlug: "china-airlines",
      },
      {
        benefitType: "airport-parking",
        title: "機場停車不限次，每次最長 30 天",
        conditions: "前 1、3 或 12 個月帳單新增消費分別滿 2 萬、10 萬或 60 萬元，符合一項即可。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 50000000,
        insuranceOverseas: 10000000,
        insuranceFlightDelay: 10000,
        insuranceBaggageDelay: 10000,
        insuranceBaggageLost: 30000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
      {
        benefitType: "hotel",
        title: "Agoda 指定訂房最高 10% 折扣",
        conditions: "限聯名卡指定訂房管道、適用房型及日期。",
      },
    ],
    supplementaryCardFee: 0,
  },
  'ctbc-linepay': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 1800,
    annualFeeNote: "御璽卡標準年費，首次申辦或成功綁定 LINE Pay 可依規定減免。",
    annualFeeWaivable: "yes",
    description: "列示一般御璽卡。鼎極卡的專屬貴賓室與接送資格不適用於一般卡。",
    sources: [
      {
        label: "LINEPay回饋",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/LINEPay/index.html",
      },
      {
        label: "聯名卡規定",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_product/cc_introduction_index/C_LINEPay.html",
      },
      {
        label: "年費表",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/applyform/cardapplyform_note.pdf",
      },
      {
        label: "旅平險保額表",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_ins_travel.html",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "一般消費 1% LINE POINTS",
        conditions: "須依規定完成 LINE Pay 綁定，排除交易不計。",
      },
      {
        benefitType: "cashback",
        title: "國外實體商店 2.8%",
        conditions: "海外網購不列入實體商店加碼，回饋含基本點數。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 2,000 萬元",
        insuranceTravel: 20000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
    ],
    name: "中國信託 LINE Pay 御璽卡",
  },
  'ctbc-top': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 5000,
    annualFeeNote: "正、附卡每卡 5,000 元。依同卡種年消費級距減免，滿 36 萬元可免次年年費。",
    annualFeeWaivable: "yes",
    description: "此處列一般鼎極卡的共通機場服務。財管、聯名及不同卡組織的紅利與現金回饋各有條件。",
    sources: [
      {
        label: "年費分級表",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/applyform/cardapplyform_note.pdf",
      },
      {
        label: "機場貴賓室",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_viproom.html",
      },
      {
        label: "機場接送",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_airporttransfer.html",
      },
      {
        label: "旅平險保額表",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_ins_travel.html",
      },
      {
        label: "停車資格",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_airportparking.html",
      },
    ],
    benefits: [
      {
        benefitType: "lounge",
        title: "指定貴賓室每戶每年 4 次",
        conditions: "限合資格鼎極卡，依銀行消費門檻與合併計次規定。",
      },
      {
        benefitType: "airport-transfer",
        title: "指定區域免費單程接送",
        conditions: "須符合當期卡種、消費條件及歸戶次數限制，預約前請查銀行服務表。",
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍停車全年不限次，每戶每次最多 30 天",
        conditions: "前 1、3 或 12 個月帳單新增消費分別滿 2 萬、10 萬或 60 萬元，符合一項即可。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元",
        insuranceTravel: 50000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
    ],
    supplementaryCardFee: 5000,
  },
  'dbs-eco': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 3000,
    annualFeeNote: "正卡首年免年費，其後正卡年刷 12 次、消費滿 3 萬元或全年使用電子帳單，擇一即可免次年。",
    annualFeeWaivable: "yes",
    description: "適用一般 eco 永續卡，海外加碼限指定地區及付款方式。",
    sources: [
      {
        label: "eco永續卡",
        url: "https://www.dbs.com.tw/personal-zh/cards/dbs_eco/index.html",
      },
      {
        label: "信用卡手冊",
        url: "https://www.dbs.com.tw/iwov-resources/pdf/LegalDisclaimersandAnnouncements/01_personal_finance/04_creditcards/Cardbook.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "國內外一般消費 1% 現金積點",
        conditions: "至 2026/12/31，基本回饋無上限，點數自結帳日起有效 18 個月。",
      },
      {
        benefitType: "cashback",
        title: "日、韓、泰、新加坡、美洲及歐洲實體店最高 5%",
        conditions: "至 2026/12/31，持卡或用 Apple Pay、Samsung Pay，含基本 1%，加碼 4% 每期帳單上限 600 點。",
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送 668 元起",
        conditions: "至 2026/12/31，每年限 4 次。",
      },
    ],
    supplementaryCardFee: 0,
  },
  'dbs-travel-titanium': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 1200,
    annualFeeNote: "正卡首年免年費，其後正卡年刷 12 次、消費滿 3 萬元或全年使用電子帳單，擇一即可免次年。",
    annualFeeWaivable: "yes",
    description: "依國內與海外一般消費分別累積飛行積金，兌換航空哩程須達各計畫門檻。",
    sources: [
      {
        label: "飛行卡權益",
        url: "https://www.dbs.com.tw/personal-zh/cards/travel_titanium/index.html",
      },
      {
        label: "信用卡手冊",
        url: "https://www.dbs.com.tw/iwov-resources/pdf/LegalDisclaimersandAnnouncements/01_personal_finance/04_creditcards/Cardbook.pdf",
      },
      {
        label: "旅遊保險",
        url: "https://www.dbs.com.tw/personal-zh/cards/dbs-cards-benefits/travel-insurance.page",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "國內 35 元、海外 20 元累積 1 點飛行積金",
        conditions: "海外交易須符合銀行對商店所在地及交易幣別的規定。",
      },
      {
        benefitType: "lounge",
        title: "U.First 貴賓室或餐點優惠價 1 次",
        conditions: "正卡刷當次國際機票全額或海外團費至少八成。電子卡一年會籍，作業費 99 元可折抵首次使用費。",
        programSlugs: ["dragon-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送 728 元起，每年限 4 次",
        conditions: "刷當次國際機票全額或海外團費至少八成。限指定區域，須預約。",
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍停車每年 3 次、每次最多 5 天",
        conditions: "使用前 180 天內刷當次國際機票全額或海外團費至少八成。單筆須滿 2 萬元。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 2,000 萬元",
        insuranceTravel: 20000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
    ],
    supplementaryCardFee: 0,
  },
  'dbs-travel-world-business': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 3600,
    annualFeeNote: "正卡按年收費，附卡免年費。",
    annualFeeWaivable: "no",
    description: "依國內與海外一般消費分別累積飛行積金，兌換航空哩程須達各計畫門檻。",
    sources: [
      {
        label: "飛行卡權益",
        url: "https://www.dbs.com.tw/personal-zh/cards/travelworld/index.html",
      },
      {
        label: "信用卡手冊",
        url: "https://www.dbs.com.tw/iwov-resources/pdf/LegalDisclaimersandAnnouncements/01_personal_finance/04_creditcards/Cardbook.pdf",
      },
      {
        label: "旅遊保險",
        url: "https://www.dbs.com.tw/personal-zh/cards/dbs-cards-benefits/travel-insurance.page",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "國內 22 元、海外 18 元累積 1 點飛行積金",
        conditions: "海外交易須符合銀行對商店所在地及交易幣別的規定。",
      },
      {
        benefitType: "lounge",
        title: "U.First 貴賓室或餐點每年免費 2 次",
        conditions: "正卡使用前 180 天內刷當次國際機票全額或海外團費至少八成。使用電子卡，每次扣一次。",
        programSlugs: ["dragon-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送 528 元起",
        conditions: "刷當次國際機票全額或海外團費至少八成。限指定區域，須預約。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 3,600 萬元",
        insuranceTravel: 36000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍停車每年 30 天、每次最多 5 天",
        conditions: "使用前 180 天內刷當次國際機票全額或海外團費至少八成。限指定停車場。",
      },
    ],
    supplementaryCardFee: 0,
    renewalBonus: "持卡滿一年並繳足續卡年費，享 3,000 點飛行積金。",
    signUpBonus: "2026 年 12 月申辦正卡的新戶須於 2027/1/15 前核卡並繳足年費，核卡後 30 天內一般消費滿 50,000 元且 45 天內入帳，贈 5,000 點飛行積金。",
  },
  'dbs-travel-world-elite': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 24000,
    annualFeeNote: "首年預收，前一年度正附卡一般消費合計達 1,000 萬元可免次年。",
    annualFeeWaivable: "yes",
    description: "依國內與海外一般消費分別累積飛行積金，兌換航空哩程須達各計畫門檻。",
    sources: [
      {
        label: "飛行卡權益",
        url: "https://www.dbs.com.tw/personal-zh/cards/travel_world_elite/index.html",
      },
      {
        label: "信用卡手冊",
        url: "https://www.dbs.com.tw/iwov-resources/pdf/LegalDisclaimersandAnnouncements/01_personal_finance/04_creditcards/Cardbook.pdf",
      },
      {
        label: "旅遊保險",
        url: "https://www.dbs.com.tw/personal-zh/cards/dbs-cards-benefits/travel-insurance.page",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "國內 18 元、海外 15 元累積 1 點飛行積金",
        conditions: "海外交易須符合銀行對商店所在地及交易幣別的規定。",
      },
      {
        benefitType: "lounge",
        title: "U.First 不限次，正卡可免費攜伴 2 位",
        conditions: "刷當次國際機票全額或海外團費至少八成。須出示電子卡，適用每日使用及同行者規定。",
        programSlugs: ["dragon-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "每年最多 4 次免費國際機場接送",
        conditions: "刷當次國際機票全額或海外團費至少八成。限指定區域，須預約。",
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍每次最多 5 天、每年合計 30 天",
        conditions: "使用前 180 天內刷當次國際機票全額或海外團費至少八成。正附卡合計，兩次須間隔 5 天。",
      },
      {
        benefitType: "other",
        title: "環宇商務通關最多 2 次",
        conditions: "正附卡年度一般消費每滿 300 萬元可獲 1 次。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元",
        insuranceTravel: 50000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
    ],
    supplementaryCardFee: 0,
    renewalBonus: "持卡滿一年並繳足續卡年費，享 10,000 點飛行積金。",
    signUpBonus: "2026 年 12 月申辦正卡的新戶須於 2027/1/15 前核卡並繳足年費，核卡後 30 天內一般消費滿 100,000 元且 45 天內入帳，贈 35,000 點飛行積金。",
  },
  'esun-only': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "retired",
    annualFee: null,
    annualFeeNote: "已終止發行，不適用現行年費。",
    annualFeeWaivable: "unknown",
    description: "玉山 Only 卡已於 2026/1/1 停止申辦，2026/9/1 終止發行。既有卡片與點數處理請查閱玉山銀行公告。",
    sources: [
      {
        label: "玉山銀行公告",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/intro/bank-card/only-card",
      },
    ],
    benefits: [
    ],
  },
  'esun-starlux-business': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 1200,
    annualFeeNote: "附卡免年費。",
    annualFeeWaivable: "no",
    description: "2026 年度星宇航空聯名卡。機場服務按卡等與實際消費分別認定。",
    sources: [
      {
        label: "星宇四卡費率及禮遇",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/intro/co-branded-card/starlux-card",
      },
      {
        label: "貴賓室次數與門檻",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/vip-room",
      },
      {
        label: "停車條件",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/airport-parking",
      },
      {
        label: "旅平險與不便險",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/travel-insurance",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "國內 25 元、國外 15 元 1 哩",
        conditions: "一般消費逐筆計算，部分分期不計。星宇指定通路可享哩程加速，按活動規定認列。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "lounge",
        title: "指定機場貴賓室每年最多 2 次",
        conditions: "同卡號近 60 天新增消費滿 3 萬元且含國際機票或國外團費，或近 180 天消費滿 20 萬元。正附卡分計，指定理財會員另有門檻。每趟最多 2 次。",
        programSlugs: ["dragon-pass"],
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍停車每年最多 4 次，每次最多 7 天",
        conditions: "同卡號近 60 天新增消費滿 3 萬元且含國際機票或國外團費，或近 180 天消費滿 20 萬元。正附卡分計，指定理財會員另有門檻。",
      },
      {
        benefitType: "flight-discount",
        title: "星宇官網或 App 指定機票 95 折",
        conditions: "至 2026/12/31，限台灣出發單程或單點來回成人票，限指定艙等與票價產品。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "duty-free-discount",
        title: "星宇機上免稅品、形象門市 95 折",
        conditions: "限本人使用實體卡，依指定商品及通路限制。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 3,000 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 30000000,
        insuranceOverseas: 10000000,
        insuranceFlightDelay: 20000,
        insuranceBaggageDelay: 20000,
        insuranceBaggageLost: 30000,
        conditions: "依保單支付指定票款或團費。海外全程保障以 30 天為限。不便險採實支實付，班機延誤須達 4 小時，行李延誤須達 6 小時。",
      },
    ],
    supplementaryCardFee: 0,
    signUpBonus: "2026 年內首次申辦並核准聯名卡正卡，符合全額年費規定，核卡後 30 天內一般消費滿 1,888 元贈 1,000 哩。",
    renewalBonus: "當期繳清全額年費，依續卡規定享 800 哩。",
  },
  'esun-starlux-supreme': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 100000,
    annualFeeNote: "邀請制，附卡免年費。",
    annualFeeWaivable: "no",
    description: "2026 年度星宇航空聯名卡。機場服務按卡等與實際消費分別認定。",
    sources: [
      {
        label: "星宇四卡費率及禮遇",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/intro/co-branded-card/starlux-card",
      },
      {
        label: "貴賓室次數與門檻",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/vip-room",
      },
      {
        label: "停車條件",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/airport-parking",
      },
      {
        label: "旅平險與不便險",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/travel-insurance",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "國內 15 元、國外 10 元 1 哩",
        conditions: "一般消費逐筆計算，部分分期不計。星宇指定通路可享哩程加速，按活動規定認列。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "lounge",
        title: "機場貴賓室一般每年 12 次，指定理財會員最高 18 次",
        conditions: "同卡號近 60 天新增消費滿 3 萬元且含國際機票或國外團費，或近 180 天消費滿 20 萬元。正附卡分計，指定理財會員另有門檻。每趟最多 2 次。",
        programSlugs: ["dragon-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送一般每年最多 4 次、指定理財會員 8 次",
        conditions: "依理財等級及消費門檻，限指定區域。",
      },
      {
        benefitType: "airport-parking",
        title: "停車不限次，每次最多 15 天，指定理財會員最多 30 天",
        conditions: "同卡號近 60 天新增消費滿 3 萬元且含國際機票或國外團費，或近 180 天消費滿 20 萬元。正附卡分計，指定理財會員另有門檻。",
      },
      {
        benefitType: "flight-discount",
        title: "星宇官網或 App 指定機票 9 折",
        conditions: "至 2026/12/31，限台灣出發單程或單點來回成人票，限指定艙等與票價產品。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "duty-free-discount",
        title: "星宇機上免稅品、形象門市 8 折",
        conditions: "限本人使用實體卡，依指定商品及通路限制。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "priority-boarding",
        title: "星宇優享報到櫃檯及四艙等機型頭等艙櫃檯",
        conditions: "須本人出示卡片，限星宇自營國際定期航班，共掛班號與包機除外。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 50000000,
        insuranceOverseas: 10000000,
        insuranceFlightDelay: 20000,
        insuranceBaggageDelay: 20000,
        insuranceBaggageLost: 30000,
        conditions: "依保單支付指定票款或團費。海外全程保障以 30 天為限。不便險採實支實付，班機延誤須達 4 小時，行李延誤須達 6 小時。",
      },
    ],
    supplementaryCardFee: 0,
    signUpBonus: "2026 年內首次申辦並核准聯名卡正卡，符合全額年費規定，核卡後 60 天內一般消費滿 38,888 元贈 55,000 哩。",
    renewalBonus: "當期繳清全額年費，依續卡規定享 30,000 哩。",
  },
  'esun-starlux-titanium': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 500,
    annualFeeNote: "首年免年費，設定玉山帳戶自動扣繳及電子帳單可免次年。",
    annualFeeWaivable: "yes",
    description: "2026 年度星宇航空聯名卡。機場服務按卡等與實際消費分別認定。",
    sources: [
      {
        label: "星宇四卡費率及禮遇",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/intro/co-branded-card/starlux-card",
      },
      {
        label: "停車條件",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/airport-parking",
      },
      {
        label: "旅平險與不便險",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/travel-insurance",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "國內 28 元、國外 20 元 1 哩",
        conditions: "一般消費逐筆計算，部分分期不計。星宇指定通路可享哩程加速，按活動規定認列。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍停車每年最多 4 次，每次最多 7 天",
        conditions: "同卡號近 60 天新增消費滿 3 萬元且含國際機票或國外團費，或近 180 天消費滿 20 萬元。正附卡分計，指定理財會員另有門檻。",
      },
      {
        benefitType: "flight-discount",
        title: "星宇官網或 App 指定機票 95 折",
        conditions: "至 2026/12/31，限台灣出發單程或單點來回成人票，限指定艙等與票價產品。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "duty-free-discount",
        title: "星宇機上免稅品、形象門市 95 折",
        conditions: "限本人使用實體卡，依指定商品及通路限制。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 2,000 萬元",
        insuranceTravel: 20000000,
        insuranceFlightDelay: 10000,
        insuranceBaggageDelay: 10000,
        insuranceBaggageLost: 30000,
        conditions: "依保單支付指定票款或團費。不便險採實支實付，班機延誤須達 4 小時，行李延誤須達 6 小時。",
      },
    ],
    supplementaryCardFee: 0,
    signUpBonus: "2026 年內首次申辦並核准聯名卡正卡，符合全額年費規定，核卡後 30 天內一般消費滿 888 元贈 500 哩。",
    renewalBonus: "當期繳清全額年費，依續卡規定享 300 哩。免年費者不適用。",
  },
  'esun-starlux-world': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 6000,
    annualFeeNote: "附卡免年費。",
    annualFeeWaivable: "no",
    description: "2026 年度星宇航空聯名卡。機場服務按卡等與實際消費分別認定。",
    sources: [
      {
        label: "星宇四卡費率及禮遇",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/intro/co-branded-card/starlux-card",
      },
      {
        label: "貴賓室次數與門檻",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/vip-room",
      },
      {
        label: "停車條件",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/airport-parking",
      },
      {
        label: "旅平險與不便險",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/travel-insurance",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "國內 20 元、國外 10 元 1 哩",
        conditions: "一般消費逐筆計算，部分分期不計。星宇指定通路可享哩程加速，按活動規定認列。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "lounge",
        title: "指定機場貴賓室每年最多 12 次",
        conditions: "同卡號近 60 天新增消費滿 3 萬元且含國際機票或國外團費，或近 180 天消費滿 20 萬元。正附卡分計，指定理財會員另有門檻。每趟最多 2 次。",
        programSlugs: ["dragon-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送一般每年最多 2 次、指定理財會員 4 次",
        conditions: "依理財等級及消費門檻，限指定區域。",
      },
      {
        benefitType: "airport-parking",
        title: "停車不限次，每次最多 15 天，指定理財會員最多 30 天",
        conditions: "同卡號近 60 天新增消費滿 3 萬元且含國際機票或國外團費，或近 180 天消費滿 20 萬元。正附卡分計，指定理財會員另有門檻。",
      },
      {
        benefitType: "flight-discount",
        title: "星宇官網或 App 指定機票 9 折",
        conditions: "至 2026/12/31，限台灣出發單程或單點來回成人票，限指定艙等與票價產品。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "duty-free-discount",
        title: "星宇機上免稅品、形象門市 9 折",
        conditions: "限本人使用實體卡，依指定商品及通路限制。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "priority-boarding",
        title: "星宇優享報到櫃檯",
        conditions: "須本人出示卡片，限星宇自營國際定期航班，共掛班號與包機除外。",
        airlineSlug: "starlux",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 50000000,
        insuranceOverseas: 10000000,
        insuranceFlightDelay: 20000,
        insuranceBaggageDelay: 20000,
        insuranceBaggageLost: 30000,
        conditions: "依保單支付指定票款或團費。海外全程保障以 30 天為限。不便險採實支實付，班機延誤須達 4 小時，行李延誤須達 6 小時。",
      },
    ],
    supplementaryCardFee: 0,
    signUpBonus: "2026 年內首次申辦並核准聯名卡正卡，符合全額年費規定，核卡後 30 天內一般消費滿 8,888 元贈 8,000 哩。",
    renewalBonus: "當期繳清全額年費，依續卡規定享 5,000 哩。如帳單仍收舊年費 3,000 元，適用舊制 2,000 哩。",
  },
  'esun-world': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 10000,
    annualFeeNote: "首年免年費，其後正附卡年消費合計滿 50 萬元或新增符合資格的理財往來可免次年。",
    annualFeeWaivable: "yes",
    description: "一般世界卡適用，醫師及特定專案另有年費規定。",
    sources: [
      {
        label: "玉山世界卡",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/intro/world-card/world",
      },
      {
        label: "機場接送規則",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/airport-pickup",
      },
      {
        label: "貴賓室次數與門檻",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/vip-room",
      },
      {
        label: "停車條件",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/airport-parking",
      },
      {
        label: "旅平險與不便險",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/benefit/travel-insurance",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "指定休旅消費最高 3.2% 玉山 e point",
        conditions: "至 2026/12/31，須登錄且當月一般消費滿 5 萬元。指定航空、旅行社與台灣高鐵加碼 3%，每月上限 6,000 點。",
      },
      {
        benefitType: "airport-transfer",
        title: "新富或非會員每年最多 2 趟，登峰、菁英另加 2 趟",
        conditions: "須達消費門檻並於當年度用車，限指定地區。",
      },
      {
        benefitType: "hotel",
        title: "GHA DISCOVERY 白金會籍",
        conditions: "持卡註冊並依指定飯店與會籍規定享禮遇。",
      },
      {
        benefitType: "lounge",
        title: "U.First 貴賓室或餐廳每年 8 次，私銀及極致會員 10 次",
        programSlugs: ["dragon-pass"],
        conditions: "同卡號近 60 天新增消費滿 3 萬元且含國際機票或國外團費，或近 180 天消費滿 20 萬元。正附卡分計，指定理財會員另有門檻。每趟最多 2 次。",
      },
      {
        benefitType: "airport-parking",
        title: "停車不限次，每次最多 15 天，指定理財會員最多 30 天",
        conditions: "同卡號近 60 天新增消費滿 3 萬元且含國際機票或國外團費，或近 180 天消費滿 20 萬元。正附卡分計，指定理財會員另有門檻。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 50000000,
        insuranceOverseas: 10000000,
        insuranceFlightDelay: 20000,
        insuranceBaggageDelay: 20000,
        insuranceBaggageLost: 30000,
        conditions: "依保單支付指定票款或團費。海外全程保障以 30 天為限。不便險採實支實付，班機延誤須達 4 小時，行李延誤須達 6 小時。",
      },
    ],
    cardNetwork: "mastercard",
    supplementaryCardFee: 0,
  },
  'fubon-costco-world': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 5000,
    annualFeeNote: "首年免年費，正附卡年消費合計達 36 萬元免次年。",
    annualFeeWaivable: "yes",
    description: "世界卡適用。好多金回饋與 Costco 會員年費分開計算。",
    sources: [
      {
        label: "Costco聯名卡",
        url: "https://www.fubon.com/banking/Personal/credit_card/all_card/Costco/costco.htm",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "店外一般消費 1% 好多金，國外實體最高 5%",
        conditions: "至 2026/12/31，指定航空、旅行社、訂房網站及免稅店最高 3%。須每月限額登錄，每戶每月加碼合計上限 600 元。",
      },
      {
        benefitType: "lounge",
        title: "機場貴賓室全年最多 2 次",
        conditions: "使用前 180 天內刷當次機票全額或至少八成團費，單筆滿 2 萬元。正附卡合併計算。",
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送 475 元起，每年限 4 次",
        conditions: "刷當次國際機票全額或海外團費至少八成。須預約，有名額限制。",
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍停車每年最多 15 次、每次最多 30 天",
        conditions: "使用前 180 天內刷當次機票全額或至少八成團費，單筆滿 2 萬元。正附卡分計。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元",
        insuranceTravel: 50000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
    ],
    supplementaryCardFee: 0,
  },
  'fubon-imperial-world': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 10000,
    annualFeeNote: "2026/7/1 起適用。穩富、智富及恆富首次申辦首年免，智富及恆富續免。一般消費年滿 25 萬元可減半，滿 50 萬元可免次年。",
    annualFeeWaivable: "yes",
    description: "2026 年度機場權益按理財身分分級，正附卡共用次數。",
    sources: [
      {
        label: "尊御世界卡",
        url: "https://www.fubon.com/banking/Personal/credit_card/all_card/imperial/imperial.htm",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "日本最高 3%、其他海外 1.5%、國內 1%",
        conditions: "須設定富邦帳戶自扣或電子帳單並取消紙本帳單，未達條件一般消費 0.5%。至 2026/12/31。",
      },
      {
        benefitType: "lounge",
        title: "機場貴賓室每年 4 次，智富及恆富最多 6 次",
        conditions: "使用前 180 天內刷當次機票全額或至少八成團費，單筆滿 2 萬元。智富、恆富會員門檻降至 1 萬元。每筆達標可用 2 次。",
        programSlugs: ["dragon-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "機場或市區單程每年 2 次，智富及恆富最多 4 次",
        conditions: "使用前 180 天內刷當次機票全額或至少八成團費，單筆滿 2 萬元。智富、恆富會員門檻降至 1 萬元。每筆達標可用 2 次。",
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍不限次，每次最多 30 天",
        conditions: "使用前 180 天內刷當次機票全額或至少八成團費，單筆滿 2 萬元。智富、恆富會員門檻降至 1 萬元。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元",
        insuranceTravel: 50000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
    ],
    supplementaryCardFee: 0,
  },
  'fubon-infinite': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 5000,
    annualFeeNote: "首年免年費，正附卡消費合計滿 36 萬元可免次年。",
    annualFeeWaivable: "yes",
    description: "2026 年度機場服務依機票或團費交易認定，接送及貴賓室次數正附卡合計。",
    sources: [
      {
        label: "富邦無限卡",
        url: "https://www.fubon.com/banking/Personal/credit_card/all_card/infinite/infinite.htm",
      },
    ],
    benefits: [
      {
        benefitType: "other",
        title: "每消費 20 元 1 點紅利",
        conditions: "歐洲經濟區實體商店、指定網路平台等交易排除。",
      },
      {
        benefitType: "airport-transfer",
        title: "機場單程接送 2 次",
        conditions: "使用前 180 天內刷當次機票全額或至少八成團費，單筆滿 2 萬元。",
      },
      {
        benefitType: "lounge",
        title: "全球機場貴賓室 2 次",
        conditions: "使用前 180 天內刷當次機票全額或至少八成團費，單筆滿 2 萬元。",
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍停車全年最多 15 次、每次最多 30 天",
        conditions: "使用前 180 天內刷當次機票全額或至少八成團費，單筆滿 2 萬元。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 3,500 萬元",
        insuranceTravel: 35000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
    ],
    supplementaryCardFee: 0,
  },
  'fubon-j-card': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 1800,
    annualFeeNote: "首年免年費，正附卡年消費合計滿 6 萬元或 12 次可免次年。2026 年內另有電子帳單、綁定官方 LINE 或本行自扣優惠。",
    annualFeeWaivable: "yes",
    description: "J Cash 回饋現金，J Points 回饋 LINE POINTS。",
    sources: [
      {
        label: "富邦J卡",
        url: "https://www.fubon.com/banking/personal/credit_card/all_card/omiyage/omiyage.htm",
      },
      {
        label: "旅遊保險",
        url: "https://www.fubon.com/banking/personal/credit_card/trip_insurance/trip_insurance.htm",
      },
      {
        label: "海外機場服務",
        url: "https://www.fubon.com/financialholdings/news/news_1260209_624219.htm",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "日韓泰一般消費最高 3%，國內及其他海外最高 1%",
        conditions: "須設定富邦帳戶自扣或電子帳單並取消紙本帳單，未達條件一般消費 0.5%。至 2026/12/31。",
      },
      {
        benefitType: "airport-parking",
        title: "國際機場外圍免費停車",
        conditions: "2026 年底前刷當次機票或團費，須符合指定金額門檻。",
      },
      {
        benefitType: "airport-transfer",
        title: "指定區域機場接或送免費 1 次",
        conditions: "至 2026/12/31，國際機票或國外團費單筆滿 3 萬元，限 JCB 預約。",
      },
      {
        benefitType: "lounge",
        title: "日本與夏威夷指定貴賓室",
        conditions: "持卡及當日登機證或機票，使用次數及場館依 JCB 規定。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 2,000 萬元",
        insuranceTravel: 20000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
    ],
    supplementaryCardFee: 0,
  },
  'hsbc-cashback-signature': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 2000,
    annualFeeNote: "首年免年費，使用電子或行動帳單免年費。前一年消費滿 8 萬元或 12 次亦可免次年。",
    annualFeeWaivable: "yes",
    description: "國內外一般消費回饋現金，國際機場接送為付費優惠。",
    sources: [
      {
        label: "現金回饋御璽卡",
        url: "https://www.hsbc.com.tw/credit-cards/products/cashback-signature/",
      },
      {
        label: "信用卡年費表",
        url: "https://www.hsbc.com.tw/content/dam/hsbc/tw/docs/credit-cards/application-form-tc.pdf#page=4",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "國內 1.22%、海外 2.22%",
        conditions: "符合回饋資格的一般消費無上限。",
      },
      {
        benefitType: "airport-transfer",
        title: "機場單程接送 675 元起",
        conditions: "依指定區域與車種計費。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 2,000 萬元",
        insuranceTravel: 20000000,
        conditions: "另含班機延誤、行李延誤或遺失等旅遊不便保障，須依保單支付票款或團費。",
      },
    ],
    supplementaryCardFee: 0,
  },
  'hsbc-traveller': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 2500,
    annualFeeNote: "御璽卡正卡年費。",
    annualFeeWaivable: "unknown",
    description: "點數可轉換逾 15 家航空及 3 大飯店集團，依夥伴兌換比例計算。",
    sources: [
      {
        label: "旅人御璽卡",
        url: "https://www.hsbc.com.tw/zh-tw/credit-cards/products/travel/visa-signature/",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "國內 18 元、海外 15 元累積 1 旅遊積分",
        conditions: "海外含合資格網路交易，回饋無上限，最優 1 比 1 兌換。",
      },
      {
        benefitType: "airport-transfer",
        title: "每年 2 次免費機場接送",
        conditions: "須符合機票或團費消費規定並預約。",
      },
      {
        benefitType: "lounge",
        title: "每年 2 次機場貴賓室",
        conditions: "依當期出國消費及申請規定。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 2,000 萬元",
        insuranceTravel: 20000000,
        conditions: "另有公共運輸意外醫療 10 萬元、旅遊不便險實支實付最高 6 萬元。",
      },
    ],
    signUpBonus: "2026/10/1 至 12/31 核卡，30 天內刷滿 3,000 元並登入 HSBC Card+，60 天內繳足正卡年費及選用電子或行動帳單，贈 3,000 旅遊積分。",
    renewalBonus: "2026/7/1 至 2027/6/30，收到續卡年費帳單後 30 天內任刷一筆一般消費並繳足第二年正卡年費，贈 3,000 旅遊積分。",
  },
  'sc-priority-infinite': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 10000,
    annualFeeNote: "首年免年費，正卡年消費滿 36 萬元可免次年，附卡消費分計。",
    annualFeeWaivable: "yes",
    description: "2026 年四大國際機場接送、貴賓室及桃園機場周邊停車適用不同額度。",
    sources: [
      {
        label: "優先理財無限卡",
        url: "https://www.sc.com/tw/credit-cards/visa-infinite-card/",
      },
    ],
    benefits: [
      {
        benefitType: "airport-transfer",
        title: "每年接、送各 1 次",
        conditions: "用卡當月或前一個月刷當次國際機票全額或海外團費至少八成。正附卡合計。",
      },
      {
        benefitType: "lounge",
        title: "機場貴賓室每年最多 2 次",
        conditions: "用卡當月或前一個月刷當次國際機票全額或海外團費至少八成。正附卡合計。超次或未達門檻每人次 1,200 元。",
      },
      {
        benefitType: "airport-parking",
        title: "桃園機場周邊停車全年合計 30 天，不限次",
        conditions: "用卡當月或前一個月刷當次國際機票全額或海外團費至少八成。正附卡合計。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 3,000 萬元",
        insuranceTravel: 30000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
      {
        benefitType: "other",
        title: "一般消費 10 元 1 點，海外外幣 6 倍紅利",
        conditions: "國內指定百貨、飯店及餐廳 3 倍，倍數均含基本回饋。",
      },
      {
        benefitType: "other",
        title: "道路救援 50 公里內免費",
        conditions: "使用服務前 3 個月新增刷卡消費滿 3,000 元。",
      },
    ],
    supplementaryCardFee: 0,
  },
  'sinopac-dawho': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 3000,
    annualFeeNote: "首年免年費，取消紙本並使用電子或行動帳單期間免收，年消費滿 15 萬元或 12 次亦可免次年。",
    annualFeeWaivable: "yes",
    description: "回饋依 DAWHO 等級和每期帳單的指定任務計算，分期交易除外。",
    sources: [
      {
        label: "大戶信用卡",
        url: "https://bank.sinopac.com/sinopacBT/personal/credit-card/introduction/bankcard/DAWHO.html",
      },
      {
        label: "大戶分級權益",
        url: "https://bank.sinopac.com/sinopacBT/webevents/Dawho/about/memberloyalty/",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "國內 1%、國外 2% 基本回饋無上限",
        conditions: "限一般消費。國外須是海外商店的外幣交易。",
      },
      {
        benefitType: "cashback",
        title: "大戶 Plus 國內最高 5%、國外最高 6%",
        conditions: "完成指定帳戶自扣及電子或行動帳單設定，Plus 加碼 4% 每期上限 1,000 元，大戶加碼 2.5% 每期上限 400 元。",
      },
      {
        benefitType: "airport-parking",
        title: "桃園及高雄小港機場外圍停車",
        conditions: "限指定停車場及達標交易，預約前請確認適用天數。",
      },
      {
        benefitType: "insurance",
        title: "旅平險及旅遊不便險",
        conditions: "須以本卡支付符合保單資格的交通費用，保障項目與額度依當年度卡等規定。",
      },
    ],
  },
  'sinopac-wbch-world': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 24000,
    annualFeeNote: "首年須繳全額年費，最多兩張附卡免年費。次年起正附卡年度消費滿 1,000 萬元可依高消禮遇免年費。",
    annualFeeWaivable: "yes",
    description: "接送額度依理財會員等級而定，正附卡共用。官網已列 2027 年度方案，預約請依實際使用年度確認。",
    sources: [
      {
        label: "永傳世界卡",
        url: "https://bank.sinopac.com/sinopacbt/personal/credit-card/introduction/bankcard/WBCH.html",
      },
      {
        label: "機場貴賓室",
        url: "https://bank.sinopac.com/sinopacBT/personal/credit-card/card-right/airport-vip.html",
      },
    ],
    benefits: [
      {
        benefitType: "lounge",
        title: "台灣環亞或 U.First 每年最多 12 次",
        conditions: "每次使用前 90 天內刷當次國際機票全額或國外團費至少八成，單筆滿 15,000 元。每趟出國最多 2 次。",
        programSlugs: ["plaza-premium", "dragon-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "國內機場單程接送每年最多 12 次",
        conditions: "每次使用前 90 天內刷當次國際機票全額或國外團費至少八成，單筆滿 15,000 元。",
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍停車每年 12 次，每次最多 30 天",
        conditions: "每次使用前 90 天內刷當次國際機票全額或國外團費至少八成，單筆滿 15,000 元。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 50000000,
        insuranceOverseas: 10000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
      {
        benefitType: "cashback",
        title: "永傳會員現金回饋最高 3.3%",
        conditions: "2027/1/1 至 12/31 的公告費率，須符合會員與合資格消費類別規定。",
      },
    ],
    supplementaryCardFee: 0,
    supplementaryCardMax: 2,
  },
  'sinopac-wbfu-world': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 10000,
    annualFeeNote: "尊榮理財會員首次申辦可免首年，次年起符合條件最高折抵 8,000 元。前四張附卡免年費，第五張起每張 5,000 元。",
    annualFeeWaivable: "yes",
    description: "接送額度依理財會員等級而定，正附卡共用。適用至 2026/12/31。",
    sources: [
      {
        label: "永富世界卡",
        url: "https://bank.sinopac.com/sinopacBT/personal/credit-card/introduction/bankcard/WBFU.html",
      },
    ],
    benefits: [
      {
        benefitType: "lounge",
        title: "台灣環亞或 U.First 每年最多 8 次",
        conditions: "每次使用前 90 天內刷當次國際機票全額或國外團費至少八成，單筆滿 15,000 元。每趟出國最多 2 次。",
        programSlugs: ["plaza-premium", "dragon-pass"],
      },
      {
        benefitType: "airport-transfer",
        title: "國內機場單程接送每年最多 6 次",
        conditions: "每次使用前 90 天內刷當次國際機票全額或國外團費至少八成，單筆滿 15,000 元。",
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍停車每年 12 次，每次最多 10 天",
        conditions: "每次使用前 90 天內刷當次國際機票全額或國外團費至少八成，單筆滿 15,000 元。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 50000000,
        insuranceOverseas: 10000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
      {
        benefitType: "cashback",
        title: "合資格消費最高 2% 現金回饋無上限",
        conditions: "至 2026/12/31，按消費類別計算。國外交易依商店國別與外幣請款認定。",
      },
    ],
  },
  'taishin-cathay-titanium': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 2400,
    annualFeeNote: "正卡須繳年費，附卡免年費。",
    annualFeeWaivable: "no",
    description: "亞洲萬里通里數回饋依卡等及台新帳戶扣繳設定計算。",
    sources: [
      {
        label: "台新國泰航空聯名卡",
        url: "https://www.taishinbank.com.tw/TSB/personal/credit/intro/overview/cg003/card002/",
      },
      {
        label: "里數回饋計劃",
        url: "https://www.taishinbank.com.tw/TSB/personal/credit/intro/overview/future/c0048080-5d09-11e9-aa3d-0050568a0a20",
      },
      {
        label: "年費公告",
        url: "https://www.taishinbank.com.tw/TSB/personal/common/important-notice/TSBankImportantNotice-001351/",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "國內 25 元 1 里，設定自扣後海外 15 元 1 里",
        conditions: "須於結帳日前 3 個工作天完成台新帳戶自扣。未設定者國內外每 25 元 1 里。",
        airlineSlug: "cathay-pacific",
      },
      {
        benefitType: "miles",
        title: "國泰航空台灣官網購票最優 5 元 1 里",
        conditions: "須設定台新帳戶自扣，限指定購票管道及符合回饋的交易。",
        airlineSlug: "cathay-pacific",
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送優惠價 528 元起",
        conditions: "依機票、團費門檻及預約規定。",
      },
      {
        benefitType: "airport-parking",
        title: "出國停車每次最多 5 天",
        conditions: "須符合指定機票或團費刷卡條件。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 2,000 萬元",
        insuranceTravel: 20000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
      {
        benefitType: "priority-boarding",
        title: "國泰航空優先報到及登機",
        conditions: "限符合資格的航班及持卡人，依聯名卡飛行禮遇規定。",
        airlineSlug: "cathay-pacific",
      },
    ],
    supplementaryCardFee: 0,
  },
  'taishin-cathay-world': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 20000,
    annualFeeNote: "正卡須繳年費，附卡免年費。",
    annualFeeWaivable: "no",
    description: "亞洲萬里通里數回饋依卡等及台新帳戶扣繳設定計算。",
    sources: [
      {
        label: "台新國泰航空聯名卡",
        url: "https://web.taishinbank.com.tw/TSB/personal/credit/intro/overview/cg002/card001/",
      },
      {
        label: "里數回饋計劃",
        url: "https://www.taishinbank.com.tw/TSB/personal/credit/intro/overview/future/c0048080-5d09-11e9-aa3d-0050568a0a20",
      },
      {
        label: "年費公告",
        url: "https://www.taishinbank.com.tw/TSB/personal/common/important-notice/TSBankImportantNotice-001351/",
      },
      {
        label: "旅遊保險規定",
        url: "https://web.taishinbank.com.tw/TSB/personal/credit/intro/rights/insurance/right0202/",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "國內 22 元 1 里，設定自扣後海外 15 元 1 里",
        conditions: "須於結帳日前 3 個工作天完成台新帳戶自扣。未設定者國內外每 22 元 1 里。",
        airlineSlug: "cathay-pacific",
      },
      {
        benefitType: "miles",
        title: "國泰航空台灣官網購票最優 5 元 1 里",
        conditions: "須設定台新帳戶自扣，限指定購票管道及符合回饋的交易。",
        airlineSlug: "cathay-pacific",
      },
      {
        benefitType: "airport-transfer",
        title: "指定區域機場接送每年 4 次",
        conditions: "依機票、團費門檻及預約規定。",
      },
      {
        benefitType: "lounge",
        title: "國內外指定貴賓室每年 8 次",
        conditions: "須達消費門檻。另辦的 2026 年國泰航空貴賓室限量活動已額滿。",
      },
      {
        benefitType: "airport-parking",
        title: "機場停車每年 12 次",
        conditions: "須符合指定機票或團費刷卡條件。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元",
        insuranceTravel: 50000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
      {
        benefitType: "priority-boarding",
        title: "國泰航空優先報到及登機",
        conditions: "限符合資格的航班及持卡人，依聯名卡飛行禮遇規定。",
        airlineSlug: "cathay-pacific",
      },
    ],
    supplementaryCardFee: 0,
  },
  'taishin-distinguished-infinite': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 25000,
    annualFeeNote: "年費預收，附卡最多兩張免年費。",
    annualFeeWaivable: "unknown",
    description: "貴賓室與機場接送分開計次。官網已另列 2027 年度權益，須依用車及入場年度預約。",
    sources: [
      {
        label: "卓富無限卡",
        url: "https://www.taishinbank.com.tw/TSB/personal/credit/intro/overview/cg045/card001/",
      },
      {
        label: "2026年會員禮遇",
        url: "https://mkp.taishinbank.com.tw/s/2025/WM25/members/types/thousand/index.html",
      },
      {
        label: "2026年接送",
        url: "https://web.taishinbank.com.tw/TSB/personal/credit/intro/overview/future/fb972a58-c47c-11ed-b9ce-0050568c09e3",
      },
      {
        label: "旅遊保險規定",
        url: "https://web.taishinbank.com.tw/TSB/personal/credit/intro/rights/insurance/right0202/",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "海外 3%、國內 1%、保費最高 1.5%",
        conditions: "合資格交易無上限，海外以外幣或交易國別非台灣認定。",
      },
      {
        benefitType: "lounge",
        title: "2026 年貴賓室最多 16 次",
        conditions: "全球環亞 8 次，台灣環亞或東方宇逸另 8 次，須符合各項入場資格。",
        programSlugs: ["plaza-premium"],
      },
      {
        benefitType: "airport-transfer",
        title: "2026 年國內機場接送最多 12 次",
        conditions: "依機票或團費門檻、地區及預約規定。",
      },
      {
        benefitType: "airport-parking",
        title: "2027 年公告機場外圍停車 12 次",
        conditions: "限 2027 年度，須符合消費條件。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元、海外全程險最高 1,000 萬元",
        insuranceTravel: 50000000,
        insuranceOverseas: 10000000,
        conditions: "此為 2027 年度公告額度，須依當年度保單支付票款或團費。",
      },
    ],
    supplementaryCardFee: 0,
    signUpBonus: "2026 年新申辦正卡，繳足年費且核卡後 60 天內合資格一般消費及保費達 16 萬元，贈刷卡金 1 萬元。",
    supplementaryCardMax: 2,
  },
  'taishin-dual-currency': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 4500,
    annualFeeNote: "2026 年首次申辦享首年免年費，續期年費按前一年正附卡國內外消費合計每滿 6 萬元折抵一張。",
    annualFeeWaivable: "yes",
    description: "日圓、美元或歐元擇一，以選定外幣帳戶支付海外帳款。",
    sources: [
      {
        label: "台新雙幣卡",
        url: "https://web.taishinbank.com.tw/TSB/personal/credit/intro/overview/cg039/card001/",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "國內累積消費 10 萬元可換 1,000 元刷卡金",
        conditions: "須申請兌換，持卡期間累計額無使用期限。",
      },
      {
        benefitType: "lounge",
        title: "台灣合作機場貴賓室每年 4 次",
        conditions: "含使用當月往前 6 個月內刷當次機票或團費合計滿 3 萬元，每趟限 1 次。海外環亞及 LoungeKey 另依服務規定。",
        programSlugs: ["plaza-premium", "loungekey"],
      },
      {
        benefitType: "airport-transfer",
        title: "累積消費額可兌換機場接送",
        conditions: "依可用累計消費額及指定區域預約。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 3,000 萬元",
        insuranceTravel: 30000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
    ],
    supplementaryCardFee: 4500,
  },
  'taishin-everrich-infinite': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 25000,
    annualFeeNote: "附卡免年費，2026/4/1 起每正卡限申辦兩張附卡。",
    annualFeeWaivable: "unknown",
    description: "昇恆昌購物折扣、指定通路現金回饋及機場服務各有適用辦法。",
    sources: [
      {
        label: "昇恆昌無限卡",
        url: "https://www.taishinbank.com.tw/TSB/personal/credit/intro/overview/cg007/",
      },
      {
        label: "機場貴賓室",
        url: "https://web.taishinbank.com.tw/TSB/personal/credit/intro/overview/future/8fc3e00f-762f-11e9-90fc-0050568c09e3",
      },
      {
        label: "年費公告",
        url: "https://www.taishinbank.com.tw/TSB/personal/common/important-notice/TSBankImportantNotice-001351/",
      },
      {
        label: "旅遊保險規定",
        url: "https://web.taishinbank.com.tw/TSB/personal/credit/intro/rights/insurance/right0202/",
      },
    ],
    benefits: [
      {
        benefitType: "duty-free-discount",
        title: "指定免稅品最高折 10%",
        conditions: "限適用商品與付款方式，電子支付限銀行指定錢包。",
      },
      {
        benefitType: "cashback",
        title: "指定航空、旅行社及昇恆昌市區店最高 3%，海外 2.2%",
        conditions: "2026 年底前適用，依商店類別及加碼上限計算。",
      },
      {
        benefitType: "airport-transfer",
        title: "國內機場接送每年最多 6 次",
        conditions: "含當月往前 6 個月刷當次機票或團費累計滿 16,000 元享 2 次，正附卡合計。",
      },
      {
        benefitType: "lounge",
        title: "台灣指定貴賓室每年最多 12 次",
        conditions: "含當月往前 6 個月以同一卡號刷當次機票或團費，每筆享 1 次，正附卡分計。海外環亞另須合計滿 3 萬元。",
        programSlugs: ["plaza-premium"],
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍停車每年最多 12 次、每次最多 30 天",
        conditions: "須滿足機票或團費門檻，限指定場站並須過卡。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 5,000 萬元",
        insuranceTravel: 50000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
      {
        benefitType: "other",
        title: "高鐵升等每年最多 6 張",
        conditions: "專案服務至 2026/12/31，依消費及訂票規定。",
      },
    ],
    supplementaryCardFee: 0,
    supplementaryCardMax: 2,
  },
  'taishin-flygo': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 4500,
    annualFeeNote: "原 FlyGo 鈦金商務卡正附卡各 4,500 元。首年免年費，次年起使用台新電子或行動簡訊帳單可免。其他卡等費率不同。",
    annualFeeWaivable: "yes",
    description: "本頁列原 FlyGo 的 Mastercard 鈦金商務卡。回饋依當日方案、等級及交易類別計算。",
    sources: [
      {
        label: "台新Richart卡",
        url: "https://www.taishinbank.com.tw/TSB/personal/credit/intro/overview/cg047/card001/",
      },
      {
        label: "海外消費活動",
        url: "https://mkp.taishinbank.com.tw/tscccms/promotion/detail/WM_20250730175629417",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "切換「玩旅刷」海外消費最高 3.3% 台新 Point",
        conditions: "2026/7/1 至 2027/12/31。正卡於 Richart Life 每日 23:59 前可切換一次，正附卡共用。",
      },
      {
        benefitType: "lounge",
        title: "指定 Mastercard 貴賓室優惠價每人次 299 元",
        conditions: "預約前 6 個月內刷國際機票全額或八成團費，金額須滿 8,000 元。依活動場館、次數及名額限制。",
        programSlugs: ["dragon-pass"],
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 3,000 萬元、海外全程險最高 500 萬元",
        insuranceTravel: 30000000,
        insuranceOverseas: 5000000,
        conditions: "須依保單規定刷付票款或團費，保障對象、除外情形及理賠項目依當期保單。",
      },
    ],
    supplementaryCardFee: 4500,
  },
  'taishin-jko': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 4500,
    annualFeeNote: "商務鈦金正附卡各 4,500 元，JCB 晶緻正卡 3,000 元、附卡 1,500 元。開卡後使用電子或行動帳單且不收紙本可免。",
    annualFeeWaivable: "yes",
    description: "以 Mastercard 商務鈦金卡列示。點數回饋、機場服務與 JCB 晶緻卡分別依活動規定。",
    sources: [
      {
        label: "街口聯名卡",
        url: "https://www.taishinbank.com.tw/TSB/personal/credit/intro/overview/cg038/card001/",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "一般消費 1% 街口幣無上限，指定通路最高 3.5%",
        conditions: "含基本 1% 及指定通路加碼 2.5%，韓國以交易國別或韓元判定，易遊網限指定直營通路。加碼另有上限。",
      },
      {
        benefitType: "cashback",
        title: "日本 PayPay 最高 2% 街口幣，免 1.5% 海外手續費",
        conditions: "須用街口支付綁定街口聯名卡，含一般消費 1% 及指定加碼 1%。",
      },
    ],
    cardNetwork: "mastercard",
    supplementaryCardFee: 4500,
  },
  'union-line-points': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 2000,
    annualFeeNote: "首年免年費，申辦電子化帳單並維持有效或年消費滿 6 萬元可免次年。",
    annualFeeWaivable: "yes",
    description: "回饋 LINE POINTS 須使用電子化帳單，並將此卡綁定台灣 LINE 帳號的 LINE Pay。",
    sources: [
      {
        label: "聯邦賴點御璽卡",
        url: "https://card.ubot.com.tw/eCard_source/html/CardDetail/cardDetail201.htm",
      },
      {
        label: "賴點卡活動",
        url: "https://activity.ubot.com.tw/2026LaiDianCard/index.htm",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "國內一般消費 1%、國外外幣一般消費 3%",
        conditions: "2026 下半年與 2027 上半年基本回饋無上限。依帳單請款幣別認定，歐洲實體交易依當期活動。",
      },
      {
        benefitType: "cashback",
        title: "2027 上半年國內 LINE Pay 另加 1%",
        conditions: "須綁定聯邦帳戶自扣並登錄，單筆滿 100 元，每戶每月上限 600 點，不含保費。",
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍免費停車",
        conditions: "使用前須達指定消費金額，天數依卡別及當期辦法。",
      },
    ],
    cardNetwork: "visa",
    supplementaryCardFee: 1000,
  },
  'yuanta-diamond': {
    verifiedAt: '2026-12-29T02:13:00Z',
    status: "active",
    annualFee: 1800,
    annualFeeNote: "使用電子帳單或設定元大帳戶自動扣繳期間，正附卡均可免年費。",
    annualFeeWaivable: "yes",
    description: "2026 年度鑽金卡權益。鑽金紅利每點折合現金回饋 1 元。",
    sources: [
      {
        label: "元大鑽金卡",
        url: "https://yuantabank.com.tw/bank/creditCard/creditCard/in.do?id=275bac7b2e000004dddb",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "國內 1.2%、海外 2.2%",
        conditions: "一般消費無門檻、回饋無上限，至 2026/12/31。",
      },
      {
        benefitType: "lounge",
        title: "環亞貴賓室每人次優惠價 850 元",
        conditions: "使用前 3 個月內（含當月）刷當次出國機票或團費單筆滿 2 萬元，刷卡後 3 個月內用畢。",
        programSlugs: ["plaza-premium"],
      },
      {
        benefitType: "airport-parking",
        title: "指定機場停車場每次免費 5 天",
        conditions: "使用前 3 個月內（含當月）刷當次出國機票或團費單筆滿 2 萬元，刷卡後 3 個月內用畢。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸旅平險最高 2,000 萬元",
        insuranceTravel: 20000000,
        conditions: "須支付全部公共運輸票款或至少八成團費，另有旅遊不便險最高 3 萬元。",
      },
    ],
    supplementaryCardFee: 900,
  },
  'amex-green': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "美國運通簽帳卡（綠卡）",
    cardNetwork: "amex",
    annualFee: 1800,
    annualFeeNote: "正卡年費 1,800 元，附卡每張 1,300 元。",
    annualFeeWaivable: "unknown",
    description: "以會員酬賓積分折抵帳款或換禮，另有國內餐宿優惠與海外支援。",
    supplementaryCardFee: 1300,
    sources: [
      {
        label: "美國運通簽帳卡",
        url: "https://www.americanexpress.com/zh-tw/charge-cards/green/",
      },
      {
        label: "年費表",
        url: "https://www.americanexpress.com/content/dam/amex/tw/AnnualReport/grcc_rcp_fees_rates.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "每 30 元累積 1 點會員酬賓積分",
        conditions: "符合資格的簽帳消費可累積積分，兌換商品或折抵刷卡金。",
      },
      {
        benefitType: "hotel",
        title: "國內精選飯店住宿優惠",
        conditions: "限指定飯店、房型與入住日期，依合作飯店專案訂房。",
      },
      {
        benefitType: "other",
        title: "精選餐廳用餐 85 折起",
        conditions: "適用指定五星飯店餐廳與合作餐廳，依餐期及店家規則辦理。",
      },
      {
        benefitType: "insurance",
        title: "海外旅遊保障",
        conditions: "以本卡支付公共運輸工具全額票款，或支付至少八成團費且包含全額公共運輸工具費用。",
      },
      {
        benefitType: "other",
        title: "24 小時全球支援",
        conditions: "可使用國際支援熱線，遺失卡片應立即通報掛失並申請補卡。",
      },
    ],
  },
  'cathay-eva-premium-signature': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "國泰世華 長榮航空聯名極致御璽卡",
    cardNetwork: "visa",
    annualFee: 800,
    annualFeeNote: "正卡年費 800 元。",
    annualFeeWaivable: "no",
    description: "長榮航空聯名極致御璽卡，指定旅遊消費可加速累積哩程。",
    signUpBonus: "2026 年首次申辦此卡別的正卡人須繳足年費，核卡後 60 日內一般消費入帳滿 3,000 元贈 1,500 哩。",
    renewalBonus: "2026 年正卡繳足次年年費贈 1,000 哩。",
    sources: [
      {
        label: "長榮航空聯名卡",
        url: "https://www.cathaybk.com.tw/cathaybk/personal/product/credit-card/cards/eva/",
      },
      {
        label: "2026 權益手冊",
        url: "https://www.cathaybk.com.tw/cathaybk/-/media/fddd4d9d98754438a663ee9129eb345a.pdf#page=26",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般消費每 30 元累積 1 哩",
        conditions: "每月以 1,000 哩為單位轉入正卡人的長榮航空無限萬哩遊帳戶。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "miles",
        title: "指定消費最優每 10 元 1 哩",
        conditions: "至 2026/12/31，長榮官網購票、符合規定的機上免稅品與指定海外消費免登錄。國內旅行社代購長榮機票、國外自由行與團旅須搭乘後登錄。倍速累哩每年上限 10 萬哩。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "miles",
        title: "生日月最高哩程單程航段加贈 50%",
        conditions: "2026 年繳足年費的正卡人於生日月搭乘長榮營運航班，須登錄有效會員號碼並符合艙等及累哩資格。",
        airlineSlug: "eva-air",
        supplementaryCardEligible: false,
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送每趟 675 元起",
        conditions: "2026 年以本卡付清當次國際線機票或支付至少八成國外團費，限指定地區往返桃園、台中或高雄機場。",
      },
      {
        benefitType: "lounge",
        title: "U.First 貴賓室與台灣機場餐飲優惠價",
        conditions: "正卡人須申領 U.First 電子卡並出示登機證。按人次付費，沒有免費次數。",
        supplementaryCardEligible: false,
      },
      {
        benefitType: "duty-free-discount",
        title: "長榮機上指定免稅品 95 折",
        conditions: "限符合長榮機上免稅優惠規定的商品，以聯名卡結帳。",
        airlineSlug: "eva-air",
      },
    ],
  },
  'cathay-eva-signature': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "國泰世華 長榮航空聯名御璽卡",
    cardNetwork: "visa",
    annualFee: 300,
    annualFeeNote: "正卡首年免年費，次年起每年 300 元。",
    annualFeeWaivable: "yes",
    description: "長榮航空聯名御璽卡，一般消費累積無限萬哩遊哩程。",
    signUpBonus: "2026 年首次申辦此卡別的正卡人須繳足年費，核卡後 60 日內一般消費入帳滿 1,000 元贈 500 哩。首年免年費者須留意繳費資格。",
    renewalBonus: "2026 年正卡繳足次年年費贈 300 哩。",
    sources: [
      {
        label: "長榮航空聯名卡",
        url: "https://www.cathaybk.com.tw/cathaybk/personal/product/credit-card/cards/eva/",
      },
      {
        label: "2026 權益手冊",
        url: "https://www.cathaybk.com.tw/cathaybk/-/media/fddd4d9d98754438a663ee9129eb345a.pdf#page=26",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般消費每 30 元累積 1 哩",
        conditions: "每月以 1,000 哩為單位轉入正卡人的長榮航空無限萬哩遊帳戶。一般御璽卡不適用倍速累哩。",
        airlineSlug: "eva-air",
      },
      {
        benefitType: "miles",
        title: "生日月最高哩程單程航段加贈 50%",
        conditions: "2026 年繳足年費的正卡人於生日月搭乘長榮營運航班，須登錄有效會員號碼並符合艙等及累哩資格。",
        airlineSlug: "eva-air",
        supplementaryCardEligible: false,
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送每趟 675 元起",
        conditions: "2026 年以本卡付清當次國際線機票或支付至少八成國外團費，限指定地區往返桃園、台中或高雄機場。",
      },
      {
        benefitType: "lounge",
        title: "U.First 貴賓室與台灣機場餐飲優惠價",
        conditions: "正卡人須申領 U.First 電子卡並出示登機證。按人次付費，沒有免費次數。",
        supplementaryCardEligible: false,
      },
      {
        benefitType: "duty-free-discount",
        title: "長榮機上指定免稅品 95 折",
        conditions: "限符合長榮機上免稅優惠規定的商品，以聯名卡結帳。",
        airlineSlug: "eva-air",
      },
    ],
  },
  'ctbc-ana-precious': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "中國信託 ANA 聯名極緻卡",
    cardNetwork: "jcb",
    annualFee: 8000,
    annualFeeNote: "正卡年費 8,000 元，附卡每張 4,000 元，無消費免年費方案。",
    annualFeeWaivable: "no",
    description: "ANA 極緻卡在海外實體通路每 10 元累積 1 哩，可使用 ANA 國際線商務艙報到櫃檯。",
    supplementaryCardFee: 4000,
    signUpBonus: "2026 下半年申辦前 12 個月未申辦 ANA 任一卡別，繳年費且核卡後 30 天內累刷滿 2,688 元，正卡贈 6,000 哩、附卡 3,000 哩。符合新卡禮者 60 天內滿 20 萬元並登錄另贈 7,000 哩，每季限 200 名。",
    renewalBonus: "2026 年 7 至 12 月續約，年費於 2026 年 8 月至 2027 年 1 月出帳並繳清帳單，正卡贈 6,000 哩、附卡 3,000 哩。",
    sources: [
      {
        label: "ANA 聯名卡",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/info.html",
      },
      {
        label: "首刷及續卡",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/p1.html",
      },
      {
        label: "哩程累積",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/p2.html",
      },
      {
        label: "機場及停車服務",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/p5.html",
      },
      {
        label: "信用卡收費標準",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/applyform/cardapplyform_note.pdf",
      },
      {
        label: "旅行平安險保額表",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_ins_travel.html",
      },
      {
        label: "機場接送條件",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_airporttransfer.html",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般每 20 元 1 哩，海外實體每 10 元 1 哩",
        conditions: "2026 年按單筆交易計算。Agoda、Airbnb、Booking.com、Expedia、Hotels.com 及 Trip.com 國外訂房且帳列國外交易手續費，也適用每 10 元 1 哩。",
        airlineSlug: "ana",
      },
      {
        benefitType: "miles",
        title: "搭乘 ANA 指定航班加贈 50%",
        conditions: "依航段基本哩程乘以訂位艙等累積比例後加贈 50%，限符合累哩資格的 ANA 營運航班。",
        airlineSlug: "ana",
      },
      {
        benefitType: "airline-membership",
        title: "ANA 家族會員可合併哩程兌獎",
        conditions: "申請 AFA 家族會員服務，含本人最多 8 人，須符合親屬及會員資格。",
        airlineSlug: "ana",
      },
      {
        benefitType: "other",
        title: "ANA 國際線商務艙櫃檯報到",
        conditions: "限 ANA 實際營運的國際線，合作夥伴聯營航班除外。",
        airlineSlug: "ana",
      },
      {
        benefitType: "lounge",
        title: "指定機場貴賓室每卡每年 4 次",
        conditions: "2026 年須符合銀行公告的任一消費門檻，限合作貴賓室，按卡計算。",
      },
      {
        benefitType: "airport-parking",
        title: "國際機場停車每次最多 30 天",
        conditions: "2026 年每卡符合指定消費門檻後，合作停車場全年不限次。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸工具旅行平安險最高 5,000 萬元",
        conditions: "用卡付清機票或支付至少八成團費。海外全程險最高 1,000 萬元。配偶及受扶養未滿 25 歲子女須符合保單付款及身分條件。",
        insuranceTravel: 50000000,
        insuranceOverseas: 10000000,
      },
      {
        benefitType: "airport-transfer",
        title: "國際機場接送每年 2 次",
        conditions: "2026 年消費達標後預約，限松山、桃園、台中及高雄機場指定服務區域，跨區另計費。",
      },
      {
        benefitType: "other",
        title: "道路救援每戶每年 3 次",
        conditions: "2026 年須事先登錄車號並達消費門檻，每次最多 100 公里。",
      },
      {
        benefitType: "other",
        title: "尊榮代駕每戶每年 2 次",
        conditions: "2026 年符合消費條件，每次免收 3 公里起步價。",
      },
      {
        benefitType: "other",
        title: "市區停車每日 2 小時",
        conditions: "2026 年每戶達消費門檻後，每月最多 10 次，限合作停車場。",
      },
    ],
  },
  'ctbc-ana-premium': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "中國信託 ANA 聯名晶緻卡",
    cardNetwork: "jcb",
    annualFee: 2000,
    annualFeeNote: "正卡年費 2,000 元，附卡每張 1,000 元，無消費免年費方案。",
    annualFeeWaivable: "no",
    description: "ANA 晶緻卡在海外實體通路每 15 元累積 1 哩，可使用 ANA 國際線商務艙報到櫃檯。",
    supplementaryCardFee: 1000,
    signUpBonus: "2026 下半年申辦前 12 個月未申辦 ANA 任一卡別，繳年費且核卡後 30 天內累刷滿 1,688 元，正卡贈 2,000 哩、附卡 1,000 哩。",
    renewalBonus: "2026 年 7 至 12 月續約，年費於 2026 年 8 月至 2027 年 1 月出帳並繳清帳單，正卡贈 2,000 哩、附卡 1,000 哩。",
    sources: [
      {
        label: "ANA 聯名卡",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/info.html",
      },
      {
        label: "首刷及續卡",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/p1.html",
      },
      {
        label: "哩程累積",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/p2.html",
      },
      {
        label: "機場及停車服務",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/p5.html",
      },
      {
        label: "信用卡收費標準",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/applyform/cardapplyform_note.pdf",
      },
      {
        label: "旅行平安險保額表",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_ins_travel.html",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般每 30 元 1 哩，海外實體每 15 元 1 哩",
        conditions: "2026 年按單筆交易計算。Agoda、Airbnb、Booking.com、Expedia、Hotels.com 及 Trip.com 國外訂房且帳列國外交易手續費，也適用每 15 元 1 哩。",
        airlineSlug: "ana",
      },
      {
        benefitType: "miles",
        title: "搭乘 ANA 指定航班加贈 25%",
        conditions: "依航段基本哩程乘以訂位艙等累積比例後加贈 25%，限符合累哩資格的 ANA 營運航班。",
        airlineSlug: "ana",
      },
      {
        benefitType: "airline-membership",
        title: "ANA 家族會員可合併哩程兌獎",
        conditions: "申請 AFA 家族會員服務，含本人最多 8 人，須符合親屬及會員資格。",
        airlineSlug: "ana",
      },
      {
        benefitType: "other",
        title: "ANA 國際線商務艙櫃檯報到",
        conditions: "限 ANA 實際營運的國際線，合作夥伴聯營航班除外。",
        airlineSlug: "ana",
      },
      {
        benefitType: "lounge",
        title: "指定機場貴賓室每卡每年 4 次",
        conditions: "2026 年須符合銀行公告的任一消費門檻，限合作貴賓室，按卡計算。",
      },
      {
        benefitType: "airport-parking",
        title: "國際機場停車每次最多 30 天",
        conditions: "2026 年每卡符合指定消費門檻後，合作停車場全年不限次。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸工具旅行平安險最高 5,000 萬元",
        conditions: "用卡付清機票或支付至少八成團費。海外全程險最高 100 萬元。配偶及受扶養未滿 25 歲子女須符合保單付款及身分條件。",
        insuranceTravel: 50000000,
        insuranceOverseas: 1000000,
      },
    ],
  },
  'ctbc-ana-business-signature': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "中國信託 ANA 聯名商務御璽卡",
    cardNetwork: "visa",
    annualFee: 2000,
    annualFeeNote: "正卡年費 2,000 元，附卡每張 1,000 元，無消費免年費方案。",
    annualFeeWaivable: "no",
    description: "ANA 商務御璽卡在海外實體通路每 15 元累積 1 哩，可使用 ANA 國際線商務艙報到櫃檯。",
    supplementaryCardFee: 1000,
    signUpBonus: "2026 下半年申辦前 12 個月未申辦 ANA 任一卡別，繳年費且核卡後 30 天內累刷滿 1,688 元，正卡贈 2,000 哩、附卡 1,000 哩。",
    renewalBonus: "2026 年 7 至 12 月續約，年費於 2026 年 8 月至 2027 年 1 月出帳並繳清帳單，正卡贈 2,000 哩、附卡 1,000 哩。",
    sources: [
      {
        label: "ANA 聯名卡",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/info.html",
      },
      {
        label: "首刷及續卡",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/p1.html",
      },
      {
        label: "哩程累積",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/p2.html",
      },
      {
        label: "機場及停車服務",
        url: "https://www.ctbcbank.com/content/dam/minisite/long/creditcard/ANA/p5.html",
      },
      {
        label: "信用卡收費標準",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/applyform/cardapplyform_note.pdf",
      },
      {
        label: "旅行平安險保額表",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_ins_travel.html",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般每 30 元 1 哩，海外實體每 15 元 1 哩",
        conditions: "2026 年按單筆交易計算。Agoda、Airbnb、Booking.com、Expedia、Hotels.com 及 Trip.com 國外訂房且帳列國外交易手續費，也適用每 15 元 1 哩。",
        airlineSlug: "ana",
      },
      {
        benefitType: "miles",
        title: "搭乘 ANA 指定航班加贈 25%",
        conditions: "依航段基本哩程乘以訂位艙等累積比例後加贈 25%，限符合累哩資格的 ANA 營運航班。",
        airlineSlug: "ana",
      },
      {
        benefitType: "airline-membership",
        title: "ANA 家族會員可合併哩程兌獎",
        conditions: "申請 AFA 家族會員服務，含本人最多 8 人，須符合親屬及會員資格。",
        airlineSlug: "ana",
      },
      {
        benefitType: "other",
        title: "ANA 國際線商務艙櫃檯報到",
        conditions: "限 ANA 實際營運的國際線，合作夥伴聯營航班除外。",
        airlineSlug: "ana",
      },
      {
        benefitType: "lounge",
        title: "指定機場貴賓室每卡每年 4 次",
        conditions: "2026 年須符合銀行公告的任一消費門檻，限合作貴賓室，按卡計算。",
      },
      {
        benefitType: "airport-parking",
        title: "國際機場停車每次最多 30 天",
        conditions: "2026 年每卡符合指定消費門檻後，合作停車場全年不限次。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸工具旅行平安險最高 5,000 萬元",
        conditions: "用卡付清機票或支付至少八成團費。海外全程險最高 100 萬元。配偶及受扶養未滿 25 歲子女須符合保單付款及身分條件。",
        insuranceTravel: 50000000,
        insuranceOverseas: 1000000,
      },
      {
        benefitType: "other",
        title: "市區停車每日 2 小時",
        conditions: "2026 年每戶達消費門檻後，每月最多 10 次，限合作停車場。",
      },
    ],
  },
  'ctbc-marriott-prestige-limited': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "中國信託 萬豪旅享家鼎尊無限卡（限量版）",
    cardNetwork: "visa",
    annualFee: 36000,
    annualFeeNote: "首年 36,000 元，次年 22,000 元。限正卡、邀約制，限量 1,888 名，名額以銀行確認為準。",
    annualFeeWaivable: "no",
    description: "限邀約，名額須向銀行確認。享萬豪旅享家尊貴白金卡會籍一年，海外實體每 8 元累積 1 點。",
    signUpBonus: "2026/9/16 至 12/31 收件且 2027/1/15 前核卡，正卡 60 天內一般消費滿 5,000 元，2027/3/20 前請款。前 12 個月未申辦此系列，且 60 天內繳年費 36,000 元，贈 70,000 點及 10 晚尊貴會籍房晚額度。",
    sources: [
      {
        label: "申辦與活動辦法",
        url: "https://mkt.ctbcbank.com/long/creditcard/Marriott/index.html",
      },
      {
        label: "萬豪聯名卡權益比較",
        url: "https://mkt.ctbcbank.com/long/creditcard/Marriott/card-comparison.html",
      },
      {
        label: "萬豪聯名卡權益",
        url: "https://mkt.ctbcbank.com/long/creditcard/Marriott/benefits.html",
      },
      {
        label: "信用卡收費標準",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/applyform/cardapplyform_note.pdf",
      },
      {
        label: "旅行平安險保額表",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_ins_travel.html",
      },
      {
        label: "機場接送條件",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_airporttransfer.html",
      },
      {
        label: "2027 年起點數回饋計畫",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/116_C_Marriott_FeedbackProgram.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "hotel",
        title: "萬豪旅享家尊貴白金卡會籍一年",
        conditions: "正卡人須連結有效萬豪帳戶並完成首筆交易。合資格住宿多賺 50% 點數，指定飯店享行政酒廊、迎賓禮選擇、優先升等及最晚下午 4 點退房。各項禮遇受品牌、參與飯店及房況限制。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "other",
        title: "一般每 18 元、海外實體每 8 元 1 點",
        conditions: "累積萬豪旅享家點數，限符合回饋計畫的交易。2027/1/1 起適用新年度辦法。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "hotel",
        title: "參與飯店每 6 元合計 1 點",
        conditions: "限直接向參與飯店支付的合格消費。先計一般或海外實體回饋，再補足差額。飯店點數每季上限 24,000 點。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "hotel",
        title: "年度消費達標享會籍升等",
        conditions: "正卡人核卡後 12 個月內合格消費滿 150 萬元享尊貴白金卡會籍。限量版未達標次年起享金卡會籍。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "hotel",
        title: "登錄加贈點數及 5 晚尊貴會籍房晚額度",
        conditions: "限 500 名，須登錄。2026/9/16 至 12/31 正卡一般消費於 2027/1/20 前請款，累計滿 50 萬元加贈 10,000 點，另給 5 晚會籍資格額度，不能當住宿券使用。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "lounge",
        title: "Priority Pass 每年最高 6 人次",
        conditions: "同卡別正附卡合計前 1 個月帳單新增消費達 2 萬元、前 3 個月達 10 萬元或前 12 個月達 60 萬元擇一。與指定高鐵貴賓室共用額度，Priority Pass 限指定海外據點。",
        programSlugs: ["priority-pass"],
        guestPolicy: "每次可帶 1 人，本人及同行者各扣 1 人次，全年合計 6 人次。",
      },
      {
        benefitType: "airport-transfer",
        title: "國際機場接送每戶每年最多 6 次",
        conditions: "2026 年同卡別正附卡前 1、3、12 個月帳單新增消費分別達 2、10、60 萬元擇一，按單程計。另刷全額國際機票或至少八成海外團費，可享 4 次 475 元起優惠價。",
      },
      {
        benefitType: "airport-parking",
        title: "機場停車不限次，每次最多 30 天",
        conditions: "須符合指定消費門檻，限合作場站。",
      },
      {
        benefitType: "baggage",
        title: "海外行李運送每件 499 元起",
        conditions: "限指定服務範圍與行李規格，依合作業者規定預約。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸工具旅行平安險最高 5,000 萬元",
        conditions: "用卡付清機票或支付至少八成團費。海外全程險最高 1,000 萬元。配偶及受扶養未滿 25 歲子女須符合保單付款及身分條件。",
        insuranceTravel: 50000000,
        insuranceOverseas: 10000000,
      },
      {
        benefitType: "other",
        title: "市區停車每日 2 小時",
        conditions: "達指定消費條件後，每月最多 10 次，限合作停車場。",
      },
      {
        benefitType: "cashback",
        title: "日本、韓國指定餐飲最高回饋 10%",
        conditions: "日韓合格餐飲消費達 1,000 元，須符合活動期間、通路及回饋上限規定。",
      },
      {
        benefitType: "other",
        title: "Klook 指定商品 75 折起",
        conditions: "限指定預訂管道與商品。另有高鐵假期自由配 9 折起及指定飯店餐飲 85 折起，受活動期間及名額限制。",
      },
    ],
  },
  'ctbc-marriott-prestige': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "中國信託 萬豪旅享家鼎尊無限卡",
    cardNetwork: "visa",
    annualFee: 22000,
    annualFeeNote: "正卡年費 22,000 元，附卡免年費。",
    annualFeeWaivable: "no",
    description: "享萬豪旅享家尊貴金卡會籍，海外實體每 8 元累積 1 點。",
    supplementaryCardFee: 0,
    signUpBonus: "2026/9/16 至 12/31 收件且 2027/1/15 前核卡，正卡 60 天內一般消費滿 5,000 元，2027/3/20 前請款。前 12 個月未申辦此系列，且 60 天內繳年費 22,000 元，贈 35,000 點及 10 晚尊貴會籍房晚額度。",
    sources: [
      {
        label: "申辦與活動辦法",
        url: "https://mkt.ctbcbank.com/long/creditcard/Marriott/index.html",
      },
      {
        label: "萬豪聯名卡權益比較",
        url: "https://mkt.ctbcbank.com/long/creditcard/Marriott/card-comparison.html",
      },
      {
        label: "萬豪聯名卡權益",
        url: "https://mkt.ctbcbank.com/long/creditcard/Marriott/benefits.html",
      },
      {
        label: "信用卡收費標準",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/applyform/cardapplyform_note.pdf",
      },
      {
        label: "旅行平安險保額表",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_ins_travel.html",
      },
      {
        label: "機場接送條件",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_airporttransfer.html",
      },
      {
        label: "2027 年起點數回饋計畫",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/116_C_Marriott_FeedbackProgram.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "hotel",
        title: "萬豪旅享家尊貴金卡會籍",
        conditions: "正卡人須連結有效萬豪帳戶並完成首筆交易。合資格住宿多賺 25% 點數，指定飯店享優先升等與最晚下午 2 點退房。各項禮遇受品牌、參與飯店及房況限制。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "other",
        title: "一般每 18 元、海外實體每 8 元 1 點",
        conditions: "累積萬豪旅享家點數，限符合回饋計畫的交易。2027/1/1 起適用新年度辦法。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "hotel",
        title: "參與飯店每 6 元合計 1 點",
        conditions: "限直接向參與飯店支付的合格消費。先計一般或海外實體回饋，再補足差額。飯店點數每季上限 24,000 點。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "hotel",
        title: "年度消費達標享會籍升等",
        conditions: "正卡人核卡後 12 個月內合格消費滿 150 萬元享尊貴白金卡會籍。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "hotel",
        title: "登錄加贈點數及 5 晚尊貴會籍房晚額度",
        conditions: "限 500 名，須登錄。2026/9/16 至 12/31 正卡一般消費於 2027/1/20 前請款，累計滿 50 萬元加贈 10,000 點，另給 5 晚會籍資格額度，不能當住宿券使用。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "lounge",
        title: "Priority Pass 每年最高 6 人次",
        conditions: "同卡別正附卡合計前 1 個月帳單新增消費達 2 萬元、前 3 個月達 10 萬元或前 12 個月達 60 萬元擇一。與指定高鐵貴賓室共用額度，Priority Pass 限指定海外據點。",
        programSlugs: ["priority-pass"],
        guestPolicy: "每次可帶 1 人，本人及同行者各扣 1 人次，全年合計 6 人次。",
      },
      {
        benefitType: "airport-transfer",
        title: "國際機場接送每戶每年最多 6 次",
        conditions: "2026 年同卡別正附卡前 1、3、12 個月帳單新增消費分別達 2、10、60 萬元擇一，按單程計。另刷全額國際機票或至少八成海外團費，可享 4 次 475 元起優惠價。",
      },
      {
        benefitType: "airport-parking",
        title: "機場停車不限次，每次最多 30 天",
        conditions: "須符合指定消費門檻，限合作場站。",
      },
      {
        benefitType: "baggage",
        title: "海外行李運送每件 499 元起",
        conditions: "限指定服務範圍與行李規格，依合作業者規定預約。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸工具旅行平安險最高 5,000 萬元",
        conditions: "用卡付清機票或支付至少八成團費。海外全程險最高 1,000 萬元。配偶及受扶養未滿 25 歲子女須符合保單付款及身分條件。",
        insuranceTravel: 50000000,
        insuranceOverseas: 10000000,
      },
      {
        benefitType: "other",
        title: "市區停車每日 2 小時",
        conditions: "達指定消費條件後，每月最多 10 次，限合作停車場。",
      },
      {
        benefitType: "cashback",
        title: "日本、韓國指定餐飲最高回饋 10%",
        conditions: "日韓合格餐飲消費達 1,000 元，須符合活動期間、通路及回饋上限規定。",
      },
      {
        benefitType: "other",
        title: "Klook 指定商品 75 折起",
        conditions: "限指定預訂管道與商品。另有高鐵假期自由配 9 折起及指定飯店餐飲 85 折起，受活動期間及名額限制。",
      },
    ],
  },
  'ctbc-marriott-infinite': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "中國信託 萬豪旅享家無限卡",
    cardNetwork: "visa",
    annualFee: 8000,
    annualFeeNote: "標準年費 8,000 元，附卡免年費。2026/9/16 至 12/31 上市優惠年費 6,600 元。",
    annualFeeWaivable: "no",
    description: "享萬豪旅享家尊貴銀卡會籍，海外實體每 10 元累積 1 點。",
    supplementaryCardFee: 0,
    signUpBonus: "2026/9/16 至 12/31 收件且 2027/1/15 前核卡，正卡 60 天內一般消費滿 5,000 元，2027/3/20 前請款。前 12 個月未申辦此系列，且 60 天內繳年費 6,600 元，贈 8,000 點及 5 晚尊貴會籍房晚額度。",
    sources: [
      {
        label: "申辦與活動辦法",
        url: "https://mkt.ctbcbank.com/long/creditcard/Marriott/index.html",
      },
      {
        label: "萬豪聯名卡權益比較",
        url: "https://mkt.ctbcbank.com/long/creditcard/Marriott/card-comparison.html",
      },
      {
        label: "萬豪聯名卡權益",
        url: "https://mkt.ctbcbank.com/long/creditcard/Marriott/benefits.html",
      },
      {
        label: "信用卡收費標準",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/applyform/cardapplyform_note.pdf",
      },
      {
        label: "旅行平安險保額表",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_ins_travel.html",
      },
      {
        label: "機場接送條件",
        url: "https://www.ctbcbank.com/twrbo/zh_tw/cc_index/cc_additional/cc_add_index/cc_add_airporttransfer.html",
      },
      {
        label: "2027 年起點數回饋計畫",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/116_C_Marriott_FeedbackProgram.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "hotel",
        title: "萬豪旅享家尊貴銀卡會籍",
        conditions: "正卡人須連結有效萬豪帳戶並完成首筆交易。合資格住宿多賺 10% 點數，可優先申請延遲退房。各項禮遇受品牌、參與飯店及房況限制。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "other",
        title: "一般每 20 元、海外實體每 10 元 1 點",
        conditions: "累積萬豪旅享家點數，限符合回饋計畫的交易。2027/1/1 起適用新年度辦法。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "hotel",
        title: "參與飯店每 8 元合計 1 點",
        conditions: "限直接向參與飯店支付的合格消費。先計一般或海外實體回饋，再補足差額。飯店點數每季上限 12,000 點。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "hotel",
        title: "年度消費達標享會籍升等",
        conditions: "正卡人核卡後 12 個月內合格消費滿 100 萬元享尊貴金卡會籍。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "hotel",
        title: "登錄加贈點數及 5 晚尊貴會籍房晚額度",
        conditions: "限 500 名，須登錄。2026/9/16 至 12/31 正卡一般消費於 2027/1/20 前請款，累計滿 30 萬元加贈 5,000 點，另給 5 晚會籍資格額度，不能當住宿券使用。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "lounge",
        title: "Priority Pass 每年最高 4 人次",
        conditions: "同卡別正附卡合計前 1 個月帳單新增消費達 2 萬元、前 3 個月達 10 萬元或前 12 個月達 60 萬元擇一。與指定高鐵貴賓室共用額度，Priority Pass 限指定海外據點。",
        programSlugs: ["priority-pass"],
        guestPolicy: "限持卡人本人。",
      },
      {
        benefitType: "airport-transfer",
        title: "國際機場接送每戶每年最多 2 次",
        conditions: "2026 年同卡別正附卡前 1、3、12 個月帳單新增消費分別達 2、10、60 萬元擇一，按單程計。另刷全額國際機票或至少八成海外團費，可享 4 次 475 元起優惠價。",
      },
      {
        benefitType: "airport-parking",
        title: "機場停車不限次，每次最多 30 天",
        conditions: "須符合指定消費門檻，限合作場站。",
      },
      {
        benefitType: "baggage",
        title: "海外行李運送每件 499 元起",
        conditions: "限指定服務範圍與行李規格，依合作業者規定預約。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸工具旅行平安險最高 5,000 萬元",
        conditions: "用卡付清機票或支付至少八成團費。海外全程險最高 100 萬元。配偶及受扶養未滿 25 歲子女須符合保單付款及身分條件。",
        insuranceTravel: 50000000,
        insuranceOverseas: 1000000,
      },
      {
        benefitType: "other",
        title: "市區停車每日 2 小時",
        conditions: "達指定消費條件後，每月最多 10 次，限合作停車場。",
      },
      {
        benefitType: "cashback",
        title: "日本、韓國指定餐飲最高回饋 10%",
        conditions: "日韓合格餐飲消費達 1,000 元，須符合活動期間、通路及回饋上限規定。",
      },
      {
        benefitType: "other",
        title: "Klook 指定商品 85 折起",
        conditions: "限指定預訂管道與商品。另有高鐵假期自由配 9 折起及指定飯店餐飲 85 折起，受活動期間及名額限制。",
      },
    ],
  },
  'ctbc-marriott-signature': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "中國信託 萬豪旅享家御璽卡",
    cardNetwork: "visa",
    annualFee: 1800,
    annualFeeNote: "首年免年費，標準正卡 1,800 元、附卡 900 元。同卡種正附卡年消費合計滿 6 萬元可免次年年費。",
    annualFeeWaivable: "yes",
    description: "享萬豪旅享家尊貴銀卡會籍，海外實體每 12 元累積 1 點。",
    supplementaryCardFee: 900,
    signUpBonus: "2026/9/16 至 12/31 收件且 2027/1/15 前核卡，正卡 60 天內一般消費滿 5,000 元，2027/3/20 前請款。限前 12 個月未持有中信信用卡正卡的新戶，贈 2,000 點。",
    sources: [
      {
        label: "申辦與活動辦法",
        url: "https://mkt.ctbcbank.com/long/creditcard/Marriott/index.html",
      },
      {
        label: "萬豪聯名卡權益比較",
        url: "https://mkt.ctbcbank.com/long/creditcard/Marriott/card-comparison.html",
      },
      {
        label: "萬豪聯名卡權益",
        url: "https://mkt.ctbcbank.com/long/creditcard/Marriott/benefits.html",
      },
      {
        label: "信用卡收費標準",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/applyform/cardapplyform_note.pdf",
      },
      {
        label: "2027 年起點數回饋計畫",
        url: "https://www.ctbcbank.com/content/dam/twrbo/pdf/creditcard/116_C_Marriott_FeedbackProgram.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "hotel",
        title: "萬豪旅享家尊貴銀卡會籍",
        conditions: "正卡人須連結有效萬豪帳戶並完成首筆交易。合資格住宿多賺 10% 點數，可優先申請延遲退房。各項禮遇受品牌、參與飯店及房況限制。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "other",
        title: "一般每 22 元、海外實體每 12 元 1 點",
        conditions: "累積萬豪旅享家點數，限符合回饋計畫的交易。2027/1/1 起適用新年度辦法。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "hotel",
        title: "參與飯店每 10 元合計 1 點",
        conditions: "限直接向參與飯店支付的合格消費。先計一般或海外實體回饋，再補足差額。飯店點數每季上限 6,000 點。",
        programSlugs: ["marriott-bonvoy"],
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送每趟 675 元起",
        conditions: "刷全額國際機票或至少八成海外團費後，每年 4 次優惠價，須自費並事先預約。",
      },
    ],
  },
  'dbs-insignia': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "星展極耀無限卡",
    cardNetwork: "visa",
    annualFee: 36000,
    annualFeeNote: "附卡前 4 張免年費，第 5 張起每張 3,500 元。前一年度正卡一般消費達 1,000 萬元免次年年費。",
    annualFeeWaivable: "yes",
    description: "限 18 至 75 歲非學生，須年收入達 500 萬元、他行近半年平均資產達 3,000 萬元或具星展豐盛私人客戶資格。",
    signUpBonus: "2026/9/1 至 12/31 新申辦正卡並於指定期限核卡，繳足年費且核卡 60 天內一般消費滿 12 萬元，贈 Georg Jensen 香檳冰鎮桶。12 月申請須於 2027/1/15 前核卡。",
    renewalBonus: "2026 年正卡持滿一年續卡並繳交當年度全額年費，享 30,000 點活利積分。",
    sources: [
      {
        label: "極耀無限卡",
        url: "https://www.dbs.com.tw/personal-zh/cards/dbs_Insignia/index.html",
      },
      {
        label: "信用卡權益手冊",
        url: "https://www.dbs.com.tw/iwov-resources/pdf/LegalDisclaimersandAnnouncements/01_personal_finance/04_creditcards/Cardbook.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "一般消費每 8 元累積 1 點活利積分",
        conditions: "限合資格消費，依星展活利積分辦法累積及兌換。",
      },
      {
        benefitType: "lounge",
        title: "U.First 機場貴賓室全年不限次",
        conditions: "正附卡人使用前 180 天內須以本卡支付當次國際機票全額或至少八成國外團費。出示電子卡及登機證，每航程每個機場限 1 次。",
        guestPolicy: "同行親友每人每次 850 元。",
        supplementaryCardEligible: true,
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送每年 8 次",
        conditions: "限正卡人刷當次機票全額或團費八成以上，國內機場 6 次、亞太機場 2 次，接機或送機各算 1 次。",
        supplementaryCardEligible: false,
      },
      {
        benefitType: "other",
        title: "環宇商務中心通關每年最多 2 次",
        conditions: "正附卡每年合計消費每滿 300 萬元享 1 次，須於期間內請款，並提前預約。",
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍停車每年共 30 天",
        conditions: "使用前 180 天內刷當次國際機票全額或國外團費至少八成。正附卡合計，進出場須出示實體卡。",
        supplementaryCardEligible: true,
        requirePhysicalCard: true,
      },
      {
        benefitType: "insurance",
        title: "公共運輸工具旅行平安險最高 5,000 萬元",
        conditions: "須以本卡支付符合保單規定的票款或團費，海外全程旅遊平安險最高 1,000 萬元。",
        insuranceTravel: 50000000,
        insuranceOverseas: 10000000,
      },
      {
        benefitType: "upgrade",
        title: "台灣高鐵每月 2 張商務車廂升等",
        conditions: "2026 年正卡本人於高鐵網站、T-EX 優惠專區或車站購票，依標準車廂對號座票價限量升等。",
        supplementaryCardEligible: false,
      },
      {
        benefitType: "hotel",
        title: "指定飯店第 4 晚免費",
        conditions: "正卡本人 2026/12/31 前訂房及入住，至少提前 24 小時洽禮賓秘書預訂，連住同一飯店 4 晚，按平均房價免 1 晚，不含稅費。",
        supplementaryCardEligible: false,
      },
      {
        benefitType: "other",
        title: "週末市區停車每日 1 次、最多 4 小時",
        conditions: "2026 年當月新增消費達 2 萬元且入帳，次月週末享合作停車場禮遇。核卡當月除外，正附卡合計。",
      },
      {
        benefitType: "other",
        title: "全球 24 小時禮賓秘書",
        conditions: "提供預訂協助，指定餐廳優先預訂及餐飲最優 5 折起。",
      },
    ],
  },
  'esun-eztravel': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "玉山易遊卡",
    cardNetwork: "visa",
    annualFee: 3000,
    annualFeeNote: "首年免年費，之後每年刷 1 筆、使用電子帳單或玉山帳戶自動扣繳，擇一免次年年費。附卡免費。",
    annualFeeWaivable: "yes",
    description: "須登入易遊網會員申辦。2026/7/1 至 2027/6/30 適用 eMoney 回饋，1 點折 1 元，效期 6 個月。",
    supplementaryCardFee: 0,
    signUpBonus: "首次核發正卡贈易遊網 1,000 元折扣碼，每戶 1 次，效期 60 天，須於 2026/7/1 至 2027/12/31 出發或入住。廉航、國內機票、票券與護照等除外。",
    sources: [
      {
        label: "玉山易遊卡",
        url: "https://www.esunbank.com/zh-tw/personal/credit-card/intro/co-branded-card/eztravel",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "一般消費 0.5%，易遊網線上 2%",
        conditions: "兩者皆無回饋上限。限合格消費，排除特店分期。站內限易遊網官網或 App 直接刷卡。",
      },
      {
        benefitType: "cashback",
        title: "指定機票、國外團旅與遊輪合計最高 10%",
        conditions: "當月易遊網以外一般消費滿 15,000 元且次月 10 日前請款，當月指定商品加碼 8%，正附卡合計每月加碼上限 500 點。",
      },
      {
        benefitType: "hotel",
        title: "站內購票後 60 天內訂房加碼 8%",
        conditions: "先在易遊網購買機票，再於期限內購買並付清住宿，兩筆皆須一次付清。正附卡合計每月另有 500 點加碼上限，行動支付、實體門市及傳真刷卡不適用。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸工具旅行平安險最高 2,000 萬元",
        conditions: "支付全額公共運輸工具費用或團費八成以上，另有旅遊不便險及全球購物保障。",
        insuranceTravel: 20000000,
      },
      {
        benefitType: "airport-transfer",
        title: "機場接送優惠價",
        conditions: "持易遊卡依指定服務辦法預約，車資按優惠價自付。",
      },
      {
        benefitType: "other",
        title: "道路救援每年最多 3 次、平面道路 50 公里內免費",
        conditions: "正卡限登錄 1 輛車，首年申請前一年歸戶新增消費滿 10 萬元，次年起自登錄日起逐年計算。",
      },
    ],
  },
  'fubon-amiles-classic': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "富邦 a miles 航空卡普卡（停止受理申請）",
    cardNetwork: "mastercard",
    annualFee: 800,
    annualFeeNote: "首年免年費，正卡消費滿 2,400 元免次年年費，附卡免費。至 2026/12/31，僅用電子帳單、綁定富邦 LINE 好友或本行自扣也可減免。",
    annualFeeWaivable: "yes",
    description: "富邦已停止受理新申請，以下為既有持卡人至 2026/12/31 的權益。官網以 Mastercard 展示，國際組織依實際卡面為準。",
    supplementaryCardFee: 0,
    sources: [
      {
        label: "a miles 航空卡",
        url: "https://www.fubon.com/banking/personal/credit_card/all_card/amiles/amiles.htm",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "當期達 3,000 元後，每 50 元累積 1 富邦哩",
        conditions: "每月帳單新增一般消費滿 3,000 元才累積。排除指定網路平台、歐洲經濟區實體商店及特店分期等。哩程效期 5 年，於生日月底清除屆期哩程。",
      },
      {
        benefitType: "miles",
        title: "富邦哩可換四家航空公司的哩程或點數",
        conditions: "須先加入航空會員。5,000、7,000、10,350 富邦哩可分別換亞洲萬里通、長榮、華航各 5,000 哩。4,000 富邦哩可換 AirAsia 5,000 BIG Points。",
      },
      {
        benefitType: "lounge",
        title: "每次扣 1,500 富邦哩使用機場貴賓室",
        conditions: "須刷當次出國機票全額或旅行社團費至少八成，並持有足夠哩程。",
      },
      {
        benefitType: "airport-parking",
        title: "指定機場外圍免費停車",
        conditions: "限符合指定消費條件的出國持卡人，限合作停車場。",
      },
      {
        benefitType: "other",
        title: "市區每小時扣 175 富邦哩",
        conditions: "中興嘟嘟房或台灣聯通每日 1 次，最多 3 小時，不足 1 小時以 1 小時計。",
      },
      {
        benefitType: "insurance",
        title: "旅行平安險與旅遊不便險",
        conditions: "刷全額公共運輸票款或旅行社團費至少八成，保障符合條件的本人、配偶及未滿 25 歲未婚子女。",
      },
      {
        benefitType: "other",
        title: "免費道路救援每次最多 50 公里",
        conditions: "須事先登錄車號並生效，且符合消費門檻。",
      },
    ],
  },
  'fubon-amiles-gold': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "富邦 a miles 航空卡金卡（停止受理申請）",
    cardNetwork: "mastercard",
    annualFee: 1200,
    annualFeeNote: "首年免年費，正卡消費滿 2,400 元免次年年費，附卡免費。至 2026/12/31，僅用電子帳單、綁定富邦 LINE 好友或本行自扣也可減免。",
    annualFeeWaivable: "yes",
    description: "富邦已停止受理新申請，以下為既有持卡人至 2026/12/31 的權益。官網以 Mastercard 展示，國際組織依實際卡面為準。",
    supplementaryCardFee: 0,
    sources: [
      {
        label: "a miles 航空卡",
        url: "https://www.fubon.com/banking/personal/credit_card/all_card/amiles/amiles.htm",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "當期達 3,000 元後，每 50 元累積 1 富邦哩",
        conditions: "每月帳單新增一般消費滿 3,000 元才累積。排除指定網路平台、歐洲經濟區實體商店及特店分期等。哩程效期 5 年，於生日月底清除屆期哩程。",
      },
      {
        benefitType: "miles",
        title: "富邦哩可換四家航空公司的哩程或點數",
        conditions: "須先加入航空會員。5,000、7,000、10,350 富邦哩可分別換亞洲萬里通、長榮、華航各 5,000 哩。4,000 富邦哩可換 AirAsia 5,000 BIG Points。",
      },
      {
        benefitType: "lounge",
        title: "每次扣 1,500 富邦哩使用機場貴賓室",
        conditions: "須刷當次出國機票全額或旅行社團費至少八成，並持有足夠哩程。",
      },
      {
        benefitType: "airport-parking",
        title: "指定機場外圍免費停車",
        conditions: "限符合指定消費條件的出國持卡人，限合作停車場。",
      },
      {
        benefitType: "other",
        title: "市區每小時扣 175 富邦哩",
        conditions: "中興嘟嘟房或台灣聯通每日 1 次，最多 3 小時，不足 1 小時以 1 小時計。",
      },
      {
        benefitType: "insurance",
        title: "旅行平安險與旅遊不便險",
        conditions: "刷全額公共運輸票款或旅行社團費至少八成，保障符合條件的本人、配偶及未滿 25 歲未婚子女。",
      },
      {
        benefitType: "other",
        title: "免費道路救援每次最多 50 公里",
        conditions: "須事先登錄車號並生效，且符合消費門檻。",
      },
    ],
  },
  'fubon-amiles-platinum': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "富邦 a miles 航空卡白金卡（停止受理申請）",
    cardNetwork: "mastercard",
    annualFee: 1500,
    annualFeeNote: "首年免年費，正卡消費滿 2,400 元免次年年費，附卡免費。至 2026/12/31，僅用電子帳單、綁定富邦 LINE 好友或本行自扣也可減免。",
    annualFeeWaivable: "yes",
    description: "富邦已停止受理新申請，以下為既有持卡人至 2026/12/31 的權益。官網以 Mastercard 展示，國際組織依實際卡面為準。",
    supplementaryCardFee: 0,
    sources: [
      {
        label: "a miles 航空卡",
        url: "https://www.fubon.com/banking/personal/credit_card/all_card/amiles/amiles.htm",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "當期達 3,000 元後，每 50 元累積 1 富邦哩",
        conditions: "每月帳單新增一般消費滿 3,000 元才累積。排除指定網路平台、歐洲經濟區實體商店及特店分期等。哩程效期 5 年，於生日月底清除屆期哩程。",
      },
      {
        benefitType: "miles",
        title: "富邦哩可換四家航空公司的哩程或點數",
        conditions: "須先加入航空會員。5,000、7,000、10,350 富邦哩可分別換亞洲萬里通、長榮、華航各 5,000 哩。4,000 富邦哩可換 AirAsia 5,000 BIG Points。",
      },
      {
        benefitType: "lounge",
        title: "每次扣 1,500 富邦哩使用機場貴賓室",
        conditions: "須刷當次出國機票全額或旅行社團費至少八成，並持有足夠哩程。",
      },
      {
        benefitType: "airport-parking",
        title: "指定機場外圍免費停車",
        conditions: "限符合指定消費條件的出國持卡人，限合作停車場。",
      },
      {
        benefitType: "other",
        title: "市區每小時扣 175 富邦哩",
        conditions: "中興嘟嘟房或台灣聯通每日 1 次，最多 3 小時，不足 1 小時以 1 小時計。",
      },
      {
        benefitType: "insurance",
        title: "旅行平安險與旅遊不便險",
        conditions: "刷全額公共運輸票款或旅行社團費至少八成，保障符合條件的本人、配偶及未滿 25 歲未婚子女。",
      },
      {
        benefitType: "other",
        title: "免費道路救援每次最多 50 公里",
        conditions: "須事先登錄車號並生效，且符合消費門檻。",
      },
    ],
  },
  'hsbc-traveller-infinite': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "滙豐旅人無限卡",
    cardNetwork: "visa",
    annualFee: 8000,
    annualFeeNote: "無限卡正卡年費 8,000 元。",
    annualFeeWaivable: "unknown",
    description: "國內 18 元、海外 10 元累積 1 旅遊積分，另有機場接送及貴賓室額度。",
    signUpBonus: "2026/10/1 至 12/31，核卡後 30 天內消費滿 10,000 元並登入 HSBC Card+，60 天內繳清全額正卡年費且選用電子或行動帳單，贈 8,000 旅遊積分。",
    renewalBonus: "2026/7/1 至 2027/6/30，收到續卡年費帳單後 30 天內任刷 1 筆一般新增消費並繳清第二年正卡全額年費，贈 8,000 旅遊積分。",
    sources: [
      {
        label: "旅人無限卡",
        url: "https://www.hsbc.com.tw/zh-tw/credit-cards/products/travel/visa-infinite/",
      },
      {
        label: "機場貴賓室辦法",
        url: "https://www.hsbc.com.tw/credit-cards/benefits/lounge-services/",
      },
      {
        label: "機場接送辦法",
        url: "https://www.hsbc.com.tw/zh-tw/credit-cards/benefits/airport-transfer/",
      },
      {
        label: "華航哩程兌換調整公告",
        url: "https://www.about.hsbc.com.tw/-/media/taiwan/zh_cht/news-and-media/260401-hsbc-travelone-credit-card-campaign-tw.pdf?sc_lang=zh-TW",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "國內 18 元、海外 10 元累積 1 旅遊積分",
        conditions: "合資格消費回饋無上限，海外含符合條件的網路消費。",
      },
      {
        benefitType: "miles",
        title: "可換 15 家以上航空公司哩程及 3 大飯店集團點數",
        conditions: "依合作夥伴及轉換單位兌換，最優 1 比 1。自 2026/4/1 起，1 旅遊積分可換 1 哩華航華夏哩程。",
        airlineSlug: "china-airlines",
      },
      {
        benefitType: "cashback",
        title: "5,000 旅遊積分可換 1,500 元刷卡金",
        conditions: "須依銀行兌換單位申請，指定商家結帳時直接折抵的比例另計。",
      },
      {
        benefitType: "airport-transfer",
        title: "每年免費機場接送 4 次",
        conditions: "2026/7/1 至 2027/6/30，限正卡人刷當次國際線機票全額或國外團費八成以上，依規定提前預約，接送分次計算。",
        supplementaryCardEligible: false,
      },
      {
        benefitType: "insurance",
        title: "公共運輸工具旅行平安險最高 2,000 萬元",
        conditions: "依保單規定支付票款或團費，公共運輸意外醫療最高 10 萬元，旅遊不便險實支實付最高 6 萬元。",
        insuranceTravel: 20000000,
      },
      {
        benefitType: "lounge",
        title: "指定機場貴賓室每權益年度免費 8 次",
        conditions: "2026/7/1 至 2027/6/30 正卡刷全額國際線機票或國外團費至少八成，預約新貴通 LoungeKey Pass 或桃園第二航廈東方宇逸，須出示憑證及指定證件。",
        programSlugs: ["loungekey"],
        supplementaryCardEligible: false,
      },
    ],
  },
  'hsbc-traveller-light': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "滙豐旅人輕旅卡",
    cardNetwork: "visa",
    annualFee: 2000,
    annualFeeNote: "新戶首年免年費。使用電子或行動帳單、前一年刷滿 8 萬元或 12 次，擇一免次年年費。",
    annualFeeWaivable: "yes",
    description: "國內外每 20 元累積 1 旅遊積分，享每年 1 次機場接送，未含無限卡的免費貴賓室額度。",
    signUpBonus: "2026/10/1 至 12/31 線上申辦，限核卡前 12 個月未持有滙豐正附卡的新戶。選用電子或行動帳單，核卡後 30 天內登入 HSBC Card+ 並刷滿 3,000 元，贈 1,000 旅遊積分。",
    sources: [
      {
        label: "旅人輕旅卡及現行首刷方案",
        url: "https://www.hsbc.com.tw/credit-cards/products/travelone/",
      },
      {
        label: "旅人輕旅卡",
        url: "https://www.hsbc.com.tw/zh-tw/credit-cards/products/travel/visa-light/",
      },
      {
        label: "機場接送辦法",
        url: "https://www.hsbc.com.tw/zh-tw/credit-cards/benefits/airport-transfer/",
      },
      {
        label: "華航哩程兌換調整公告",
        url: "https://www.about.hsbc.com.tw/-/media/taiwan/zh_cht/news-and-media/260401-hsbc-travelone-credit-card-campaign-tw.pdf?sc_lang=zh-TW",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "國內外每 20 元累積 1 旅遊積分",
        conditions: "合資格消費回饋無上限，海外含符合條件的網路消費。",
      },
      {
        benefitType: "miles",
        title: "可換 15 家以上航空公司哩程及 3 大飯店集團點數",
        conditions: "依合作夥伴及轉換單位兌換，最優 1 比 1。自 2026/4/1 起，1 旅遊積分可換 1 哩華航華夏哩程。",
        airlineSlug: "china-airlines",
      },
      {
        benefitType: "cashback",
        title: "5,000 旅遊積分可換 1,500 元刷卡金",
        conditions: "須依銀行兌換單位申請，指定商家結帳時直接折抵的比例另計。",
      },
      {
        benefitType: "airport-transfer",
        title: "每年免費機場接送 1 次",
        conditions: "2026/7/1 至 2027/6/30，限正卡人刷當次國際線機票全額或國外團費八成以上，依規定提前預約，接送分次計算。",
        supplementaryCardEligible: false,
      },
      {
        benefitType: "insurance",
        title: "公共運輸工具旅行平安險最高 2,000 萬元",
        conditions: "依保單規定支付票款或團費，公共運輸意外醫療最高 10 萬元，旅遊不便險實支實付最高 6 萬元。",
        insuranceTravel: 20000000,
      },
    ],
  },
  'sc-beyond-world-elite': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "渣打 Beyond 世界之極卡",
    cardNetwork: "mastercard",
    annualFee: 30000,
    annualFeeNote: "首年免年費，附卡免年費。第二年起優先私人理財貴賓的年費優惠請洽專屬客戶關係經理。",
    annualFeeWaivable: "yes",
    description: "適用優先私人理財客群，海外消費與餐飲有不同加碼，部分機場禮遇另有往來資產門檻。",
    supplementaryCardFee: 0,
    signUpBonus: "2026/8/17 至 12/31 新申辦，核卡次日起 90 天累積消費達 66,000 元，回饋前月底為合格優先私人理財貴賓且前 3 個月平均往來資產達 3,000 萬元，贈高鐵標準車廂單程票 8 張。",
    sources: [
      {
        label: "Beyond 世界之極卡",
        url: "https://www.sc.com/tw/credit-cards/beyond-card/",
      },
      {
        label: "優先私人理財禮遇",
        url: "https://www.sc.com/content/dam/sc/tw/zh_tw/priority-private/docs/PP-CVP.pdf",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "一般 1%，海外非餐飲 3%，國內餐飲 5%，海外餐飲 10%",
        conditions: "2026/8/17 至 2027/12/31 消費且入帳。基本 1% 無上限，海外非餐飲加 2%、國內餐飲加 4%、海外餐飲加 9% 共用每季 1 萬元加碼上限。",
      },
      {
        benefitType: "cashback",
        title: "億級優先私人理財國內非餐飲另加 0.25%",
        conditions: "至 2027/12/31，季底為優先私人理財且當季平均往來資產達等值 1 億元，合格國內一般消費不含餐飲，額外回饋無上限。",
      },
      {
        benefitType: "airport-transfer",
        title: "每年機場接送 8 次",
        conditions: "正附卡合計，須符合銀行優先私人理財禮遇條件並提前預約，限松山、桃園、清泉崗及小港指定區域。",
        supplementaryCardEligible: true,
      },
      {
        benefitType: "lounge",
        title: "全球機場貴賓室每年 8 人次",
        conditions: "須符合專案資格及使用規定，正附卡共用人次。",
        supplementaryCardEligible: true,
      },
      {
        benefitType: "airport-parking",
        title: "機場周邊免費停車每年 30 天",
        conditions: "正附卡共計，限符合優惠條件者使用指定場站。",
        supplementaryCardEligible: true,
      },
      {
        benefitType: "other",
        title: "億級優先私人理財每年 2 次國內機場禮遇通關",
        conditions: "限符合億級優先私人理財資格與預約條件的貴賓。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸工具旅行平安險最高 5,000 萬元",
        conditions: "依信用卡旅遊保險條款的票款或團費支付規定及承保身分辦理。",
        insuranceTravel: 50000000,
      },
    ],
  },
  'sinopac-dual-currency': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "永豐幣倍卡",
    cardNetwork: "mastercard",
    annualFee: 3000,
    annualFeeNote: "首年免費，附卡前 6 張免費，第 7 張起每張 1,500 元。電子帳單並取消紙本，或前 12 個月消費滿 36,000 元或 12 次可減免。",
    annualFeeWaivable: "yes",
    description: "美元、日圓、歐元三種幣別共用回饋上限。海外帳款由永豐外幣帳戶扣繳。",
    sources: [
      {
        label: "幣倍卡權益及年費",
        url: "https://bank.sinopac.com/sinopacbt/personal/credit-card/introduction/bankcard/dual-currency-card.html",
      },
      {
        label: "2026 下半年幣倍卡優惠",
        url: "https://mma.sinopac.com/SinoCard/Application/ApplyCard?Branch=dacardseo&prodtype=6",
      },
      {
        label: "幣倍卡活動辦法",
        url: "https://bank.sinopac.com/sinopacBT/webevents/2003_dualcc/index.html",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "國內基本 1%，海外基本 2%",
        conditions: "限符合規定的一般消費，國外消費回饋以所選外幣計算。",
      },
      {
        benefitType: "cashback",
        title: "精選通路另加 4%，每期最多 800 元",
        conditions: "2026 下半年及 2027 上半年，須設永豐臺外幣帳戶自扣、電子或行動帳單，且前月月均資產達 10 萬元或當月為大戶、大戶 Plus。含指定外幣海外實體、訂房、旅遊與網購，正附卡及三幣別合計。",
      },
      {
        benefitType: "cashback",
        title: "新申辦指定行動支付加 2%，每月最多 200 元",
        conditions: "2026 下半年與 2027 上半年分期認定，限各期新申辦或加辦不同幣別者綁定 Apple Pay、Google Pay。與海外及精選通路回饋合計最高 8%。",
      },
      {
        benefitType: "lounge",
        title: "2027 年 U.First 貴賓室或機場餐廳最多 4 次",
        conditions: "前年度指定卡正附卡合計一般消費達 30 萬元才能申請電子票卡。當次出國全額機票或八成以上團費單筆滿 3 萬元，刷卡 90 天內每趟最多 2 次，三幣別正附卡全年合計 4 次。",
        guestPolicy: "同行者或超額使用每人每次 900 元。",
        supplementaryCardEligible: true,
      },
      {
        benefitType: "airport-parking",
        title: "機場周邊停車每年 2 次，每次最多 5 天",
        conditions: "本人當次機票全額或八成以上國外團費單筆滿 2 萬元且已入帳，刷卡 90 天內持原實體卡使用。官網 2027 活動欄與 2026 使用期限記載不一致，跨年出發前請先向永豐確認。",
        requirePhysicalCard: true,
      },
      {
        benefitType: "insurance",
        title: "公共運輸工具旅行平安險最高 2,000 萬元",
        conditions: "2027 年公告適用，需刷公共運輸全額票款或八成以上團費。",
        insuranceTravel: 20000000,
      },
    ],
  },
  'taishin-cathay-basic-titanium': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "台新國泰航空鈦金卡",
    cardNetwork: "mastercard",
    annualFee: 0,
    annualFeeNote: "一般鈦金卡正卡及附卡均免年費，與翱翔鈦金卡不同。",
    annualFeeWaivable: "yes",
    description: "免年費的國泰航空聯名卡，累積亞洲萬里通里數。2027 年起留意台新帳戶扣繳規定。",
    supplementaryCardFee: 0,
    signUpBonus: "2026/10/1 至 12/31 申辦，2027/1/15 前核卡，限申辦前 6 個月未持台新正卡者。核卡後 60 天內一般消費滿 3,000 元贈 1,000 里，滿 5 萬元另贈 2,000 里。",
    sources: [
      {
        label: "國泰航空聯名卡",
        url: "https://www.taishinbank.com.tw/TSB/personal/credit/intro/overview/cg003/card002/",
      },
      {
        label: "鈦金卡外圍停車辦法",
        url: "https://www.taishinbank.com.tw/TSB/personal/credit/intro/overview/future/d86f99d4-ca44-11e9-9959-0050568c09e3",
      },
      {
        label: "信用卡年費公告",
        url: "https://www.taishinbank.com.tw/TSB/personal/common/important-notice/TSBankImportantNotice-001351/",
      },
    ],
    benefits: [
      {
        benefitType: "miles",
        title: "國內每 30 元、國外每 25 元累積 1 里",
        conditions: "2026 年一般消費適用。2027 年須設定台新帳戶扣繳台新信用卡帳款才保有上述比例，未設定則國內外均為 30 元 1 里。",
        airlineSlug: "cathay-pacific",
      },
      {
        benefitType: "miles",
        title: "國泰航空指定購票每 5 元 1 里",
        conditions: "限國泰航空台灣官網及指定客戶聯絡中心。2027 年須於結帳日前 3 個工作日完成台新帳戶扣繳設定，未設定按一般消費計算。",
        airlineSlug: "cathay-pacific",
      },
      {
        benefitType: "flight-discount",
        title: "生日月來回機票 7 折起，最高折 3,000 元",
        conditions: "正卡人須於銀行指定的生日之前 3 個月消費期間累計刷滿 3,000 元，生日當月用專屬優惠碼完成本人單人來回機票訂位、付款及開票，限指定航線與日期。",
        airlineSlug: "cathay-pacific",
        supplementaryCardEligible: false,
      },
      {
        benefitType: "airport-parking",
        title: "機場外圍停車每年 2 次，每次最多 5 天",
        conditions: "含使用當月往前 6 個月內支付當次機票或團費合計達 3 萬元。正附卡分別計算，進出場須持卡及出國證明。",
        supplementaryCardEligible: true,
        requirePhysicalCard: true,
      },
    ],
  },
  'union-jiho': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "聯邦吉鶴卡",
    cardNetwork: "jcb",
    annualFee: 1000,
    annualFeeNote: "正附卡每張 1,000 元，首年免費。年消費滿 1 萬元或 10 次免次年年費，電子化帳單有效期間也免年費。",
    annualFeeWaivable: "yes",
    description: "日本旅遊以日幣請款累積現金回饋。行動支付與交通卡分開登錄，適用期間及上限不同。",
    supplementaryCardFee: 1000,
    sources: [
      {
        label: "吉鶴卡",
        url: "https://card.ubot.com.tw/eCard_source/html/CardDetail/cardDetail202.htm",
      },
      {
        label: "日本消費活動辦法",
        url: "https://activity.ubot.com.tw/2026JiHoCard_Q4/japan.htm",
      },
      {
        label: "吉鶴卡活動",
        url: "https://activity.ubot.com.tw/2026JiHoCard_Q4/index.htm",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "日幣一般消費 2.5%，其他外幣及國內一般消費 1%",
        conditions: "基本回饋無上限，依帳單請款幣別認定。交通卡儲值不列日幣一般消費。",
      },
      {
        benefitType: "cashback",
        title: "2026 下半年日本行動支付登錄加 1.5%",
        conditions: "日本實體店以 Apple Pay 或 Google Pay 單筆感應支付折台幣滿 100 元，每月最多 600 元。前月帳單達 3 萬元可再加 1%，每月最多 200 元。網購、交通及 QUICPay 除外。",
      },
      {
        benefitType: "cashback",
        title: "日本指定 11 家熱門商店加 3%",
        conditions: "2026/7/1 至 12/31 限指定實體商店，活動期間每戶上限 600 元，依商戶請款名稱認定。",
      },
      {
        benefitType: "cashback",
        title: "日本三大交通卡儲值登錄回饋 1.5%",
        conditions: "2026 下半年 SUICA、PASMO、ICOCA 儲值適用，每月限登錄 1 萬名，與一般日幣回饋分開計算。",
      },
      {
        benefitType: "cashback",
        title: "2027 上半年日本行動支付登錄加 2.5%",
        conditions: "2027/1/1 至 6/30 日本實體店使用 Apple Pay 或 Google Pay，每筆折台幣滿 100 元，每月上限 600 元。指定聯邦帳戶自扣另須登錄加 1%。指定熱門商店加 3% 及合格新戶日本實體消費加 4% 各限期內 600 元。",
      },
    ],
  },
  'yuanta-diamond-ipass': {
    verifiedAt: "2026-12-29T04:22:00Z",
    status: "active",
    name: "元大鑽金一卡通聯名卡",
    cardNetwork: "jcb",
    annualFee: 1800,
    annualFeeNote: "正卡 1,800 元，附卡 900 元。成功使用電子帳單或元大帳戶自動扣繳期間，正附卡均免年費。",
    annualFeeWaivable: "yes",
    description: "天燈、富士山卡面擇一。2026 年適用鑽金紅利及機場、停車與海外 Wi-Fi 禮遇。",
    supplementaryCardFee: 900,
    sources: [
      {
        label: "鑽金一卡通聯名卡",
        url: "https://yuantabank.com.tw/bank/creditCard/creditCard/in.do?id=275b98b7ce00000140e1",
      },
    ],
    benefits: [
      {
        benefitType: "cashback",
        title: "國內一般消費 1.2%，海外 2.2%",
        conditions: "至 2026/12/31 無最低消費門檻及回饋上限，每 1 點鑽金紅利相當於 1 元。",
      },
      {
        benefitType: "lounge",
        title: "環亞機場貴賓室每次優惠價 850 元",
        conditions: "2026 年使用前 3 個月內（含當月），刷當次出國機票或團費單筆滿 2 萬元且已入帳，須於刷卡後 3 個月內用畢。",
        programSlugs: ["plaza-premium"],
      },
      {
        benefitType: "airport-parking",
        title: "指定機場外圍停車每次免費 5 天",
        conditions: "2026 年使用前 3 個月內（含當月），刷當次出國機票或團費單筆滿 2 萬元且已入帳，須於刷卡後 3 個月內用畢。",
      },
      {
        benefitType: "insurance",
        title: "公共運輸工具旅行平安險最高 2,000 萬元",
        conditions: "2026 年支付至少八成團費或全程公共運輸工具票款，另享旅遊不便險最高 3 萬元。",
        insuranceTravel: 20000000,
      },
      {
        benefitType: "other",
        title: "海外行動 Wi-Fi 分享器最多免費 5 天",
        conditions: "2026 年租借期間海外累積刷滿 3 萬元，適用當次海外行程。",
      },
      {
        benefitType: "other",
        title: "市區停車每日 1 次免費 1 小時",
        conditions: "2026 年前月帳單新增一般消費達 12,888 元，當月結帳日後第 2 天至次月結帳日次日，正附卡分別計算。",
        supplementaryCardEligible: true,
      },
      {
        benefitType: "other",
        title: "道路救援每次 50 公里內免費",
        conditions: "2026 年須預先登錄車號，前月帳單新增一般消費達 12,888 元。每日 1 次，全年最多 6 次。",
      },
    ],
  },
}
