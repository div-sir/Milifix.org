import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, transform } from 'esbuild';
import { makeArt } from '../integrations/meridiel/art.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const site = resolve(root,'public/meridiel');
export async function buildClub(){
  const parts = await Promise.all(['photo','journal','actions'].map(name =>
    readFile(join(root,'integrations/meridiel',name+'.css'),'utf8')));
  const {code} = await transform(parts.join('\n'),{loader:'css',minify:true,target:'es2020'});
  await writeFile(join(site,'app/compiled/club.css'),code);
  await makeArt(join(site, 'art/club'));
  // These assets are fetched only when reading a pass. No third-party CDN.
  const reader = join(site, 'reader');
  await mkdir(reader,{recursive:true});
  await build({
    entryPoints: {desk:join(root,'integrations/meridiel/reader.jsx')},
    bundle:true, outdir:reader, format:'esm', target:'es2020', minify:true,
    tsconfigRaw:{compilerOptions:{jsx:'react'}},
  });
  const styles = await readFile(join(root,'integrations/meridiel/reader.css'),'utf8');
  await writeFile(join(reader,'desk.css'),(await transform(styles,{loader:'css',minify:true})).code);
  for (const file of [
    'zxing-wasm/dist/reader/zxing_reader.wasm','zxing-wasm/LICENSE',
    'tesseract.js/dist/worker.min.js','tesseract.js/dist/worker.min.js.LICENSE.txt',
    'tesseract.js/dist/tesseract.esm.min.js','tesseract.js/LICENSE.md',
    'tesseract.js-core/tesseract-core-lstm.js','tesseract.js-core/tesseract-core-lstm.wasm',
    '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
  ]) await cp(join(root,'node_modules',file),join(reader,file.split('/').pop()));
  await build({entryPoints:[join(root,'integrations/meridiel/barcode-worker.js')],outfile:join(reader,'barcode.js'),bundle:true,target:'es2020',minify:true});
}
