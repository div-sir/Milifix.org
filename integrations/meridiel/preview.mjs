// Serve exactly the same generated assets as production, on loopback.
import { cp, mkdir, readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import process from 'node:process';
import console from 'node:console';
import { preview } from 'vite';
import { connectorPlugin } from './server.mjs';
import { execFileSync } from 'node:child_process';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../..');
const dir = resolve(root, '.astro/meridiel-photo');
const site = join(dir, 'meridiel');
execFileSync(process.execPath,[join(root,'scripts/build-meridiel.mjs')]);
const config = JSON.parse(await readFile(join(root,'vercel.json'),'utf8'));
const headers = config.headers.find(rule=>rule.source==='/meridiel/(.*)').headers;
await mkdir(dir, { recursive: true });
await cp(join(root, 'public/meridiel'), site, { recursive: true });
await cp(join(root, 'public/icons'), join(dir, 'icons'), { recursive: true });
if (process.argv.includes('--build')) process.exit(0);
const server = await preview({
  configFile: false, root, publicDir: false,
  plugins: [connectorPlugin(),{
    name:'meridiel-reader-headers',
    configurePreviewServer(server) {
      server.middlewares.use((req,res,next)=>{
        if(req.url.startsWith('/meridiel/reader/')){
          // Only the two dedicated workers need to compile WebAssembly.
          res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'");
        } else if(req.url.startsWith('/meridiel/')){
          for(const {key,value} of headers) res.setHeader(key,value.replace('; upgrade-insecure-requests',''));
        }
        next();
      });
    },
  }],
  build: { outDir: dir }, preview: { host: '127.0.0.1', port: 4397, strictPort: true },
});
console.log(server.resolvedUrls.local[0]+'meridiel/');
