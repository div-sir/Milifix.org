import { getLocale } from './runtime.js';

const phrases = {
  journal: ['飛行手帳', 'Journal', '旅ノート'],
  map: ['航線地圖', 'Route map', '航路マップ'],
  passport: ['集章護照', 'Passport', 'パスポート'],
  headline: ['我的飛行手帳', 'My flight journal', 'わたしの旅ノート'],
  blank: ['收藏第一段旅程', 'Your first flight', '最初のフライト'],
  start: ['新增航班，就能收集機場印章、貼上旅途照片，製作自己的限動。','Log a flight to collect airport stamps, add photos and make a story.', 'フライトを追加して、空港スタンプを集め、旅の写真でストーリーを作りましょう。'],
  memories: ['旅途回憶', 'Memories', '旅の思い出'],
  story: ['製作限動', 'Make a story', 'ストーリー作成'],
  studio: ['旅行拍貼機', 'Story booth', '旅のフォトブース'],
  save: ['下載限動', 'Save PNG', '画像を保存'],
  pick: ['依序選擇 1 至 3 段航班', 'Pick 1–3 flights in order', '順番に1〜3便を選択'],
  caption: ['寫一句旅途心情', 'Add a caption', '旅のひとこと'],
  unpick: ['清空選擇', 'Clear', '選択を解除'],
  photos: ['使用我的航班照片', 'Include my flight photos', '自分の写真を使う'],
  privacy: ['圖片在本機製作，不含座位、備註或帳號。', 'Made on this device. Seats, notes and account details stay private.', '端末内で作成し、座席・メモ・アカウントは含めません。'],
  palette: ['底紙顏色', 'Paper', '台紙の色'],
  pink: ['櫻花', 'Sakura', '桜'],
  blue: ['晴空', 'Sky', '青空'],
  violet: ['薰衣草', 'Lavender', 'ラベンダー'],
  fail: ['圖片製作失敗，請重新選擇航班或關閉照片。','Could not render. Try another flight or turn off photos.','別の便を選ぶか、写真をオフにしてください。'],
  grid: ['相簿檢視','Gallery view','アルバム表示'],
  list: ['清單檢視','List view','リスト表示'],
  monthly: ['每月航班', 'Flights by month', '月ごとのフライト'],
  stamps: ['機場印章', 'Airport stamps', '空港スタンプ'],
  first: ['初次抵達或出發', 'First arrival or departure', '初めての発着'],
  play: ['播放航線', 'Play routes', '航路を再生'],
  pause: ['暫停播放', 'Pause tour', '一時停止'],
  manual: ['填寫出發地、目的地和日期', 'Enter a route and date', '出発地・到着地と日付を入力'],
  paste: ['從確認信擷取航班資料', 'Read a booking confirmation', '予約メールから読み取り'],
  import: ['用 CSV 一次加入多段航班', 'Import multiple flights from CSV', 'CSVから複数の便を読み込み'],
  more: ['顯示更多', 'Show more', 'もっと見る'],
  details: ['查看登機證', 'Boarding pass', '搭乗券を見る'],
  visit: ['相關航班', 'Flights here', '関連フライト'],
  distance: ['飛行公里', 'Kilometres', '総飛行距離 (km)'],
  places: ['國家與地區', 'Countries & regions', '国と地域'],
  next: ['下一段航班', 'Next flight', '次の便'],
  prev: ['上一段航班', 'Previous flight', '前の便'],
};
export const label = key => phrases[key][{'zh-Hant':0, en:1, ja:2}[getLocale()]];
export const route = f => f.from.code + ' → ' + f.to.code;
export const city = f => f.to.city || f.to.code;
const scenes = {
  TPE:'Taipei', TSA:'TaipeiSunset', CDG:'Paris', ORY:'Paris',
  NRT:'Tokyo', HND:'Tokyo', KIX:'KIX', ITM:'KIX', SYD:'SYD',
  SIN:'SIN', LHR:'LHR', JFK:'JFK', EWR:'JFK', HKG:'HKG', ICN:'ICN', GMP:'ICN', SFO:'SFO',
};
export function picture(f, usePhoto = true) {
  if (usePhoto && /^data:image\/(?:png|jpeg|webp);base64,/i.test(f.photo)) return f.photo;
  const scene = scenes[f.to.code];
  const seed = [...route(f)].reduce((n,c) => n + c.charCodeAt(0),0);
  return scene ? 'art/club/' + scene + '.png' : 'art/window/' + ['day','dusk','night'][seed%3] + '.png';
}

export function stampsFor(flights) {
  const stamps = new Map();
  for (const flight of flights) {
    for(const ap of [flight.from,flight.to]) {
      if (!ap.code) continue;
      if (!stamps.has(ap.code)) stamps.set(ap.code,{ ...ap, first:flight.date, ids:new Set() });
      const stamp = stamps.get(ap.code);
      if (stamp.first > flight.date) stamp.first = flight.date;
      stamp.ids.add(flight.id);
    }
  }
  return [...stamps.values()].sort((a,b) => b.first.localeCompare(a.first) || a.code.localeCompare(b.code));
}
