// Bundle the Meridiel React surface into one ordered browser script.
//
// React, ReactDOM and globe.gl remain vendored UMD runtimes for now.
// Application components are ES modules during the build: Vite resolves their
// imports, compiles JSX, and emits one classic IIFE. This removes the fragile
// six-script window.X component chain without mixing the persistence/data
// migration into the same change.
import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { buildClub } from './build-meridiel-club.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.join(__dirname, '../public/meridiel/app');
const OUT_DIR = path.join(APP_DIR, 'compiled');
const LEGACY_OUTPUTS = ['components.js', 'globe.js', 'panels.js', 'modals.js', 'login.js', 'app.js'];

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await Promise.all(LEGACY_OUTPUTS.map((name) => rm(path.join(OUT_DIR, name), { force: true })));

  await buildClub();
  const common = {
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    esbuild: {
      jsx: 'transform',
      jsxFactory: 'React.createElement',
      jsxFragment: 'React.Fragment',
    },
  };
  const libBuild = (entry, name, fileName, define) => build({
    ...common,
    define: define || {},
    build: {
      lib: { entry: path.join(APP_DIR, entry), formats: ['iife'], name, fileName: () => fileName },
      outDir: OUT_DIR,
      emptyOutDir: false,
      minify: 'esbuild',
      sourcemap: false,
      target: 'es2020',
      rollupOptions: { output: { extend: false } },
    },
  });

  // Import panels + share studio load on demand; build them first so the
  // main bundle can carry their content hash as the cache-busting version.
  await libBuild('tools.jsx', 'MeridielTools', 'tools.bundle.js');
  const toolsHash = createHash('sha256')
    .update(await readFile(path.join(OUT_DIR, 'tools.bundle.js')))
    .digest('hex')
    .slice(0, 12);
  await libBuild('app.jsx', 'MeridielApp', 'app.bundle.js', { __TOOLS_VERSION__: JSON.stringify(toolsHash) });

  // Refresh only URLs whose contents changed, including the tools hash
  // embedded in the main bundle. Avoid touching index.html on no-op builds.
  const index = path.join(APP_DIR, '../index.html');
  const source = await readFile(index, 'utf8');
  let html = source;
  for (const [tag, asset] of source.matchAll(/(?:href|src)="((?:app|vendor)\/[^"?]+\.(?:css|js))\?v=[\w-]+"/g)) {
    const bytes = await readFile(path.join(APP_DIR, '..', asset));
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
    html = html.replace(tag, tag.replace(/\?v=[\w-]+/, '?v=' + hash));
  }
  if (html !== source) await writeFile(index, html);

  console.log(`[build-meridiel] app.jsx -> compiled/app.bundle.js, tools.jsx -> compiled/tools.bundle.js (v=${toolsHash})`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
