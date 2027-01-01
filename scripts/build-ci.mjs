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

async function build(directory) {
  const server = createServer((req, res) => {
    const docs = req.url.split('?')[0] === '/api/credit-cards' ? directory : [];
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
