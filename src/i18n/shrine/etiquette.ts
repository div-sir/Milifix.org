// 參拜禮儀頁的內文，圖在 public/shrine-map/etiquette/。整篇文章，三種語言各寫一份比逐句翻譯好讀；可以用 <strong>。
import type { Lang } from '../types';

export interface EtiquetteStep {
  image: 'bow-torii' | 'wash' | 'offering' | 'bow' | 'clap' | 'pray';
  /** 做幾次；標在圖的角落 */
  times?: number;
  title: string;
  text: string;
}
export interface EtiquetteSection {
  title: string;
  text?: string;
  steps?: EtiquetteStep[];
  list?: string[];
  after?: string;
}
export interface EtiquetteCopy {
  title: string;
  description: string;
  back: string;
  heading: string;
  lead: string;
  sections: EtiquetteSection[];
  action: string;
  disclaimer: string;
}

export const ETIQUETTE: Record<Lang, EtiquetteCopy> = {
  zh: {
    title: '神社參拜禮儀｜鳥居、手水舎、二拜二拍手一拜 — 日本神社地圖',
    description: '第一次參拜日本神社也不慌：鳥居、手水舎、賽錢、二拜二拍手一拜、御朱印與御守的正確順序與常見禁忌，一頁看懂。',
    back: '回神社地圖',
    heading: '神社參拜禮儀',
    lead: '不用背得很完美，順序對、心意到，就很夠了。',
    sections: [
      {
        title: '先分清楚：神社還是寺廟？',
        text: '入口有<strong>鳥居</strong>的是神社，參拜要拍手；入口是山門、供奉佛像的是寺廟，合掌默禱、不拍手。兩邊都可能有手水舎、御守與御朱印，拜法卻不同，進門先看入口就不會搞混。',
      },
      {
        title: '參拜順序（神社）',
        steps: [
          {
            image: 'bow-torii',
            times: 1,
            title: '鳥居前輕鞠躬',
            text: '進去之後靠參道兩側走，正中央是神明走的路。',
          },
          {
            image: 'wash',
            title: '手水舎淨身',
            text: '右手拿勺洗左手，換手洗右手，再用左手掌盛水漱口（嘴不碰勺子），最後再洗一次左手。把勺子立起來讓水流過握柄，用一勺水完成全部動作。',
          },
          {
            image: 'offering',
            title: '投賽錢',
            text: '硬幣輕輕放入，不要遠遠用力丟。五日圓諧音「緣」，很受歡迎。有鈴的話，接著拉動粗繩輕搖。',
          },
          {
            image: 'bow',
            times: 2,
            title: '二拜',
            text: '面向神前，深深鞠躬兩次。',
          },
          {
            image: 'clap',
            times: 2,
            title: '二拍手',
            text: '雙手在胸前合起，拍兩下。',
          },
          {
            image: 'pray',
            title: '合掌祈願',
            text: '雙手合十，在心裡道謝、說出願望。',
          },
          {
            image: 'bow',
            times: 1,
            title: '一拜',
            text: '最後再深深鞠躬一次。',
          },
        ],
        after: '離開時走出鳥居後，回頭向神社輕鞠躬。少數神社作法不同（例如出雲大社是四拍手），本站神社以基本作法為準；現場有告示或工作人員指示時，一律以現場為準。',
      },
      {
        title: '御朱印：先參拜，再排隊',
        list: ['御朱印是手寫的參拜證明，不是紀念章；先完成參拜，再去社務所。', '準備好零錢，把御朱印帳翻到空白頁再遞出。', '御朱印帳只放御朱印，不要拿來蓋車站或景點紀念章。', '受付時間常比境內開放時間短，出發前查官網，別壓線抵達。'],
      },
      {
        title: '御守、神籤、繪馬',
        list: ['御守是隨身攜帶的護身符，選一個真正想要的就好，不必領齊全套。', '神籤抽到不喜歡的結果，可以綁在境內指定處，把緣分留在神社。', '繪馬寫下願望掛在繪馬掛上；個人資訊（全名、地址）不必寫太詳細。'],
      },
      {
        title: '拍照與禮貌',
        list: ['境內多數區域可拍照，但拜殿內部、神職人員與其他參拜者特寫，先看告示、能免則免。', '降低音量、手機靜音；參道與鳥居下不要久站擺拍擋路。', '不要跨越結界、不要觸摸神像與祭器、不要把垃圾留在境內。'],
      },
    ],
    action: '回地圖挑神社',
    disclaimer: '本頁依日本政府觀光局（JNTO）與神社本廳公布的基本作法整理；各神社規定可能不同，以現場告示為準。',
  },
  en: {
    title: 'How to pray at a Japanese shrine: torii, hand washing, two bows, two claps — Shrine map',
    description: 'First visit to a Japanese shrine? The order of the torii, hand washing, offering, two bows, two claps and one bow, plus goshuin and omamori manners, on one page.',
    back: 'Back to the shrine map',
    heading: 'How to visit a shrine',
    lead: 'It does not have to be perfect. The right order and a sincere heart are enough.',
    sections: [
      {
        title: 'First: is it a shrine or a temple?',
        text: 'If there is a <strong>torii gate</strong> at the entrance, it is a shrine, and you clap when you pray. If there is a large roofed gate and Buddha statues, it is a temple: put your palms together and pray silently, without clapping. Both may have a water basin, omamori charms and goshuin stamps, so check the entrance to tell them apart.',
      },
      {
        title: 'Step by step at a shrine',
        steps: [
          {
            image: 'bow-torii',
            times: 1,
            title: 'Bow at the torii',
            text: 'Then walk along the side of the path. The center is for the deity.',
          },
          {
            image: 'wash',
            title: 'Wash your hands and mouth',
            text: 'Hold the ladle in your right hand and rinse your left, then switch. Pour water into your left palm to rinse your mouth (keep your lips off the ladle), and rinse your left hand again. Tip the ladle upright so the water runs down the handle. One scoop is enough for all of it.',
          },
          {
            image: 'offering',
            title: 'Make an offering',
            text: 'Drop your coin in gently; do not throw it. The 5-yen coin is popular because “go-en” also means a good connection. If there is a bell, shake the thick rope next.',
          },
          {
            image: 'bow',
            times: 2,
            title: 'Bow twice',
            text: 'Face the altar and bow deeply two times.',
          },
          {
            image: 'clap',
            times: 2,
            title: 'Clap twice',
            text: 'Bring your hands together at your chest and clap two times.',
          },
          {
            image: 'pray',
            title: 'Pray',
            text: 'Keep your palms together, give thanks and make your wish silently.',
          },
          {
            image: 'bow',
            times: 1,
            title: 'Bow once more',
            text: 'Finish with one more deep bow.',
          },
        ],
        after: 'As you leave, turn back after the torii and bow lightly. A few shrines do it differently (Izumo Taisha uses four claps). This page describes the standard way; always follow the signs and staff on site.',
      },
      {
        title: 'Goshuin: pray first, then line up',
        list: [
          'A goshuin is a handwritten record of your visit, not a souvenir stamp. Pray first, then go to the shrine office.',
          'Have small change ready and open your goshuin book to a blank page before handing it over.',
          'Keep the book for goshuin only; do not use it for station or sightseeing stamps.',
          'The office often closes earlier than the grounds. Check the official site and do not arrive at the last minute.',
        ],
      },
      {
        title: 'Omamori, omikuji and ema',
        list: ['An omamori is a charm you carry with you. Pick the one you really want; you do not need the full set.', 'If you do not like your omikuji fortune, you can tie it at the designated spot and leave it at the shrine.', 'Write your wish on an ema plaque and hang it on the rack. There is no need to add your full name or address.'],
      },
      {
        title: 'Photos and manners',
        list: ['Photos are fine in most areas, but check the signs before shooting inside the worship hall, and avoid close-ups of priests and other visitors.', 'Keep your voice down and your phone on silent. Do not block the path or the torii while posing.', 'Do not cross ropes or barriers, touch statues or ritual objects, or leave litter behind.'],
      },
    ],
    action: 'Pick a shrine on the map',
    disclaimer: 'Based on the standard manners published by the Japan National Tourism Organization (JNTO) and the Association of Shinto Shrines. Rules differ by shrine; follow the signs on site.',
  },
  ja: {
    title: '神社の参拝作法｜鳥居・手水舎・二拝二拍手一拝 — 日本の神社マップ',
    description: 'はじめての神社参拝でも安心。鳥居、手水舎、お賽銭、二拝二拍手一拝、御朱印とお守りの順番とマナーを1ページにまとめました。',
    back: '神社マップに戻る',
    heading: '神社の参拝作法',
    lead: '完璧に覚えなくても大丈夫。順番と気持ちが大切です。',
    sections: [
      {
        title: 'まず確認：神社？お寺？',
        text: '入口に<strong>鳥居</strong>があるのが神社で、参拝では拍手を打ちます。入口が山門で仏像をまつるのがお寺で、合掌して静かに祈り、拍手は打ちません。どちらにも手水舎、お守り、御朱印がありますが作法は異なるので、入口で見分けましょう。',
      },
      {
        title: '参拝の順番（神社）',
        steps: [
          {
            image: 'bow-torii',
            times: 1,
            title: '鳥居の前で一礼',
            text: '参道は端を歩きます。中央は神様の通り道です。',
          },
          {
            image: 'wash',
            title: '手水舎で清める',
            text: '右手で柄杓を持って左手を洗い、持ち替えて右手を洗います。左の手のひらに水を受けて口をすすぎ（柄杓に口をつけない）、もう一度左手を洗います。最後に柄杓を立てて柄に水を流します。すべて一杯の水で行います。',
          },
          {
            image: 'offering',
            title: 'お賽銭を入れる',
            text: 'そっと入れ、遠くから投げないようにします。五円玉は「ご縁」にかけて人気です。鈴があれば、続けて綱を軽く振ります。',
          },
          {
            image: 'bow',
            times: 2,
            title: '二拝',
            text: '神前に向かい、深いお辞儀を2回します。',
          },
          {
            image: 'clap',
            times: 2,
            title: '二拍手',
            text: '胸の前で手を合わせ、2回打ちます。',
          },
          {
            image: 'pray',
            title: '手を合わせて祈る',
            text: '感謝を伝え、心の中で願いごとをします。',
          },
          {
            image: 'bow',
            times: 1,
            title: '一拝',
            text: '最後に深いお辞儀を1回します。',
          },
        ],
        after: '帰るときは、鳥居を出てから振り返って一礼します。作法が異なる神社もあります（出雲大社は四拍手など）。ここでは基本の作法を紹介しています。現地の案内や神職の指示がある場合はそちらに従ってください。',
      },
      {
        title: '御朱印：参拝してから受ける',
        list: ['御朱印は参拝の証で、記念スタンプではありません。参拝を済ませてから社務所へ。', '小銭を用意し、御朱印帳は書いてもらうページを開いて渡します。', '御朱印帳は御朱印専用に。駅や観光地のスタンプは押さないようにしましょう。', '受付時間は開門時間より短いことが多いので、公式サイトを確認し、余裕をもって行きましょう。'],
      },
      {
        title: 'お守り・おみくじ・絵馬',
        list: ['お守りは身につけるもの。本当にほしいものを一つ選べば十分です。', 'おみくじの結果が気になるときは、境内の決められた場所に結んで帰れます。', '絵馬は願いごとを書いて絵馬掛けへ。氏名や住所を詳しく書く必要はありません。'],
      },
      {
        title: '写真とマナー',
        list: ['境内の多くは撮影できますが、拝殿の中は掲示を確認し、神職やほかの参拝者を大きく写すのは控えましょう。', '声は控えめに、スマートフォンはマナーモードに。参道や鳥居の下で長く撮影して通行を妨げないようにしましょう。', '結界を越えない、神像や祭具に触れない、ごみを残さない。'],
      },
    ],
    action: 'マップで神社を選ぶ',
    disclaimer: '日本政府観光局（JNTO）と神社本庁が公開している基本の作法をもとにまとめました。神社によって決まりが異なるため、現地の案内に従ってください。',
  },
};
