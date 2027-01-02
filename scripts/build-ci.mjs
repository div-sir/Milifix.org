import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

// Exercise the normal Payload reader, review overlay and local issuer artwork.
// Never include test data in the production build.
const cards = [
  ['ctbc-ana-infinite', '中國信託', '中國信託 ANA 無限卡'],
  ['ctbc-cal-dignity-infinite', '中國信託', '中國信託中華航空鼎尊無限卡'],
  ['hsbc-traveller', '匯豐銀行', '匯豐旅人御璽卡'],
  ['fubon-costco-world', '台北富邦', '富邦 Costco 聯名世界卡'],
  ['fubon-amiles-classic', '台北富邦', '富邦 a miles 航空卡普卡'],
  ['taishin-flygo', '台新銀行', '台新 Richart 卡（原 FlyGo）'],
  ['taishin-jko', '台新銀行', '台新街口聯名卡'],
  ['amex-eva-platinum', '美國運通', '美國運通長榮航空簽帳白金卡'],
].map(([slug, bank, name]) => ({ id: slug, slug, bank, name, cardNetwork: 'visa', tags: [], benefits: [] }));

// Minimal relationship graph for the directory, deep links and empty-result tests.
const guides = {
  airlines: [
    ['china-airlines', '中華航空', 'CI', 'skyteam'],
    ['eva-air', '長榮航空', 'BR', 'star-alliance'],
    ['ana', '全日空', 'NH', 'star-alliance'],
    ['brussels-airlines', 'Brussels Airlines', 'SN', 'star-alliance'],
    ['starlux', '星宇航空', 'JX', 'none'],
  ].map(([slug, name, iataCode, alliance]) => ({ id: slug, slug, name, iataCode, alliance })),
  programs: [
    ['star-alliance', '星空聯盟', 'airline-alliance'],
    ['skyteam', '天合聯盟', 'airline-alliance'],
    ['priority-pass', 'Priority Pass', 'lounge-network'],
    ['marriott-bonvoy', '萬豪旅享家', 'hotel-program'],
  ].map(([slug, name, programType]) => ({ id: slug, slug, name, programType, summary: name })),
  lounges: [
    { slug: 'plaza-premium-tpe-t1-c', name: '環亞貴賓室 T1 C區', airportCode: 'TPE', airport: '桃園國際機場', terminal: '第一航廈', network: 'Priority Pass' },
    { slug: 'eva-the-club-tpe-t2', name: '長榮 The Club 貴賓室 T2', airportCode: 'TPE', airport: '桃園國際機場', terminal: '第二航廈', network: '長榮航空' },
    { slug: 'ana-suite-hnd', name: 'ANA Suite Lounge 羽田', airportCode: 'HND', airport: '東京羽田機場', terminal: '第三航廈（國際線）', network: '全日空' },
  ].map(l => ({ ...l, id: l.slug })),
};

async function build(directory) {
  const server = createServer((req, res) => {
    const collection = req.url.split('?')[0].split('/').pop();
    const docs = collection === 'credit-cards' ? directory : directory.length ? guides[collection] ?? [] : [];
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ docs, totalDocs: docs.length, page: 1, hasNextPage: false, nextPage: null }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const CMS_URL = 'http://127.0.0.1:' + server.address().port;
    const child = spawn('npm', ['run', 'build'], {
      stdio: 'inherit', env: { ...process.env, CMS_URL, CMS_ALLOW_EMPTY: '1' },
    });
    const [code] = await once(child, 'exit');
    assert.equal(code, 0);
    const data = JSON.parse(await readFile('dist/zh/travel/data.json', 'utf8'));
    assert.deepEqual(data.cards.map(c => c.slug).sort(), directory.map(c => c.slug).sort());
  } finally {
    server.close();
  }
}

await build([]);
const empty = await readFile('dist/zh/travel/index.html', 'utf8');
assert.match(empty, /class="travel-empty"[^>]*><p>查無結果。<\/p>/);
assert.doesNotMatch(empty, /id="card-grid"/);
await build(cards);
