import { readFile, readdir, stat } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';

const root = new URL('../dist/', import.meta.url).pathname;
const limits = { '.js': 1_250_000, '.mjs': 1_250_000, '.css': 350_000 };
const totalLimit = 4_000_000;
// The offline pass reader is fetched only on demand. Track its UI, workers,
// WebAssembly and English OCR model together, independently of the core site.
const readerLimit = 7_200_000;
const readerScriptsLimit = 350_000;
const readerDir = join(root, 'meridiel/reader');
const meridielInitialJsLimit = 300_000;
const assets = [];

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (limits[extname(entry.name)]) assets.push({ path, size: (await stat(path)).size });
  }
}

await walk(root);
const failures = assets.filter((asset) => asset.size > limits[extname(asset.path)]);
const readerScripts = assets.filter(asset => asset.path.startsWith(readerDir + '/')).reduce((sum, asset) => sum + asset.size, 0);
const readerBytes = (await Promise.all((await readdir(readerDir)).map(async name => (await stat(join(readerDir, name))).size))).reduce((n, bytes) => n + bytes, 0);
if (readerScripts > readerScriptsLimit) failures.push({ path: readerDir + '/scripts', size: readerScripts });
if (readerBytes > readerLimit) failures.push({ path: readerDir, size: readerBytes });
const total = assets.reduce((sum, asset) => sum + asset.size, 0) - readerScripts;
if (total > totalLimit) failures.push({ path: root, size: total });

const meridielDir = join(root, 'meridiel');
const meridielHtml = await readFile(join(meridielDir, 'index.html'), 'utf8');
const initialScriptSources = [...meridielHtml.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)]
  .map((match) => match[1])
  .filter((src) => !/^https?:\/\//i.test(src));
const meridielInitialJs = (await Promise.all(initialScriptSources.map(async (src) => {
  const path = join(meridielDir, src.split('?')[0]);
  return (await stat(path)).size;
}))).reduce((sum, size) => sum + size, 0);
if (meridielInitialJs > meridielInitialJsLimit) {
  failures.push({ path: join(meridielDir, 'index.html'), size: meridielInitialJs });
}

if (failures.length) {
  for (const item of failures) console.error(`Performance budget exceeded: ${relative(root, item.path) || 'all assets'} (${item.size} bytes)`);
  process.exit(1);
}
console.log(`Core JS/CSS: ${total} / ${totalLimit}. On-demand reader: ${readerScripts} JS/CSS, ${readerBytes} bytes including models and WASM.`);
console.log(`Meridiel initial JS: ${meridielInitialJs} / ${meridielInitialJsLimit} bytes.`);
