import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

const root = new URL('../public/meridiel/', import.meta.url);

describe('Meridiel loading strategy', () => {
  it('serves its display fonts from the Meridiel origin', async () => {
    const styles = await readFile(new URL('app/styles.css', root), 'utf8');

    expect(styles).not.toContain('fonts.googleapis.com');
    expect(styles).not.toContain('fonts.gstatic.com');
    expect(styles).toContain("url('../fonts/jost-latin-400-normal.woff2')");
    expect(styles).toContain("url('../fonts/space-mono-latin-400-normal.woff2')");
    expect(styles).toContain("url('../fonts/dm-serif-display-latin-400-normal.woff2')");
    for (const weight of [400, 500, 600, 700]) {
      const file = `fonts/space-grotesk-latin-${weight}-normal.woff2`;
      expect(styles).toContain(`url('../${file}')`);
      expect((await readFile(new URL(file, root))).subarray(0, 4).toString()).toBe('wOF2');
    }
    expect(styles.match(/font-display: swap/g)?.length).toBe(14);
  });

  it('serves flags from a pinned same-origin sprite', async () => {
    const [components, sprite] = await Promise.all([
      readFile(new URL('app/components.jsx', root), 'utf8'),
      readFile(new URL('data/circle-flags.svg', root), 'utf8'),
    ]);
    const ids = [...sprite.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);

    expect(components).toContain('data/circle-flags.svg');
    expect(components).not.toContain('cdn.jsdelivr.net/gh/HatScripts');
    expect(components).toContain('fetch(FLAG_SPRITE_URL)');
    expect(components).toContain('new DOMParser()');
    expect(components).toContain('href={`#flag-${code}`}');
    expect(sprite).toContain('id="flag-tw"');
    expect(sprite).toContain('id="flag-us"');
    expect(sprite.match(/id="flag-[a-z]{2}"/g)?.length).toBeGreaterThan(240);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('serves pinned land geometry from Meridiel instead of GitHub Raw', async () => {
    const [globe, geoText] = await Promise.all([
      readFile(new URL('app/globe.jsx', root), 'utf8'),
      readFile(new URL('data/ne_110m_admin_0_countries.geojson', root), 'utf8'),
    ]);
    const geo = JSON.parse(geoText);

    expect(globe).toContain('data/ne_110m_admin_0_countries.geojson');
    expect(globe).not.toContain('raw.githubusercontent.com/vasturiano');
    expect(globe).not.toContain('LAND_CACHE_KEY');
    expect(geo.type).toBe('FeatureCollection');
    expect(geo.features.length).toBeGreaterThan(150);
  });

  it('loads Google Identity Services only when authentication is requested', async () => {
    const [html, store] = await Promise.all([
      readFile(new URL('index.html', root), 'utf8'),
      readFile(new URL('app/store.js', root), 'utf8'),
    ]);

    expect(html).not.toMatch(/<script[^>]+src=["'][^"']*accounts\.google\.com\/gsi\/client/i);
    expect(store).toContain('function loadGis()');
    expect(store).toContain('https://accounts.google.com/gsi/client');
    expect(store).toContain('await loadGis()');
  });

  it('loads global reference data only from the add-flight workflow', async () => {
    const [data, modals] = await Promise.all([
      readFile(new URL('app/data.js', root), 'utf8'),
      readFile(new URL('app/modals.jsx', root), 'utf8'),
    ]);

    expect(data).toContain('function loadReferenceData(options)');
    expect(data).toContain('data/openflights-airports.dat');
    expect(data).toContain('data/openflights-airlines.dat');
    expect(data).not.toContain('raw.githubusercontent.com/jpatokal/openflights');
    expect(data).not.toMatch(/^\s*loadFullAirportDatabase\(\);\s*$/m);
    expect(data).not.toMatch(/^\s*loadFullAirlineDatabase\(\);\s*$/m);
    expect(modals).toContain('ATLAS.loadReferenceData()');
  });

  it('relies on immutable HTTP caching instead of duplicating reference data in localStorage', async () => {
    const data = await readFile(new URL('app/data.js', root), 'utf8');

    expect(data).not.toContain('localStorage.getItem(AIRPORTS_CACHE_KEY)');
    expect(data).not.toContain('localStorage.getItem(AIRLINES_CACHE_KEY)');
    expect(data).not.toContain('localStorage.setItem(AIRPORTS_CACHE_KEY)');
    expect(data).not.toContain('localStorage.setItem(AIRLINES_CACHE_KEY)');
    expect(data).toContain('LEGACY_REFERENCE_CACHE_KEYS.forEach((key) => localStorage.removeItem(key))');
  });

  it('keeps the share and import tools out of the initial document', async () => {
    const html = await readFile(new URL('index.html', root), 'utf8');
    expect(html).not.toMatch(/<script[^>]+src=["'][^"']*(html2canvas|tools\.bundle)/i);
    expect(html).toContain('class="boot-shell"');
  });

  it('keeps the 3D runtime off the welcome screen', async () => {
    const html = await readFile(new URL('index.html', root), 'utf8');
    const loader = await readFile(new URL('app/globe-runtime.js', root), 'utf8');
    expect(html).not.toMatch(/<script[^>]+src=["'][^"']*(globe\.gl|gsap)/i);
    expect(loader).toContain('vendor/globe.gl.min.js');
    expect(loader).toContain('vendor/gsap.min.js');
    expect(loader).toContain('Promise.all');
  });

  it('loads the share and import tools on demand, versioned by content hash', async () => {
    const [modals, loader, build, app] = await Promise.all([
      readFile(new URL('app/modals.jsx', root), 'utf8'),
      readFile(new URL('app/tools-loader.js', root), 'utf8'),
      readFile(new URL('../../scripts/build-meridiel.mjs', root), 'utf8'),
      readFile(new URL('app/app.jsx', root), 'utf8'),
    ]);
    expect(modals).toContain('loadTools(toolDeps())');
    expect(modals).not.toMatch(/from "\.\/(csv-import|text-import|share-render)\.js"/);
    expect(app).not.toMatch(/from "\.\/(csv-import|text-import|share-render|tools)\.jsx?"/);
    expect(loader).toContain('compiled/tools.bundle.js?v=" + __TOOLS_VERSION__');
    expect(build).toContain("__TOOLS_VERSION__: JSON.stringify(toolsHash)");
  });

  it('renders share images on a canvas instead of shipping html2canvas', async () => {
    const tools = await readFile(new URL('app/tools.jsx', root), 'utf8');
    expect(tools).toContain('drawCard(');
    expect(tools).not.toContain('html2canvas');
    await expect(readFile(new URL('vendor/html2canvas.min.js', root))).rejects.toThrow();
  });

  it('does not promise a share link it cannot deliver', async () => {
    const source = await readFile(new URL('app/modals.jsx', root), 'utf8');
    expect(source).not.toContain('#shared');
    expect(source).not.toContain('Copy link');
    expect(source).not.toContain('reopens this exact atlas');
  });

  it('ships the React surface as one component bundle', async () => {
    const html = await readFile(new URL('index.html', root), 'utf8');
    const compiledScripts = [...html.matchAll(/<script\b[^>]*\bsrc="app\/compiled\/([^?"']+)/g)].map((match) => match[1]);
    expect(compiledScripts).toEqual(['app.bundle.js']);
    expect(html).toContain('href="app/cover.css?v=');
    expect(html).not.toMatch(/app\/(data|model|store)\.js/);
  });

  it('keeps UI components off the window global', async () => {
    const names = ['components', 'globe', 'panels', 'modals', 'login', 'app'];
    const sources = await Promise.all(names.map((name) => readFile(new URL(`app/${name}.jsx`, root), 'utf8')));
    expect(sources.join('\n')).not.toMatch(/window\.(Icon|Flag|GlobeView|FlightLog|ShareModal|LoginGate)/);
  });

  it('keeps app data, persistence, and auth off the window global', async () => {
    const names = ['data', 'model', 'store', 'globe', 'panels', 'modals', 'login', 'app'];
    const sources = await Promise.all(names.map((name) => {
      const extension = ['data', 'model', 'store'].includes(name) ? 'js' : 'jsx';
      return readFile(new URL(`app/${name}.${extension}`, root), 'utf8');
    }));
    expect(sources.join('\n')).not.toMatch(/window\.(ATLAS|MeridielData|MeridielAuth|MeridielStore)/);
  });

  it('reuses the vendored React runtime instead of bundling a second copy', async () => {
    const bundle = await readFile(new URL('app/compiled/app.bundle.js', root), 'utf8');
    expect(bundle).not.toContain('react-jsx-runtime');
    expect(bundle).not.toContain('node_modules/react');
    expect(bundle).toContain('React.createElement');
  });
});
