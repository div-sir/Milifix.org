import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAGE_ICONS, pageIcon } from '../src/lib/page-icon';

interface Rule { source: string; destination: string }
const { redirects, rewrites } = JSON.parse(readFileSync('vercel.json', 'utf8')) as { redirects: Rule[]; rewrites: Rule[] };

/** 只處理 vercel.json 用到的寫法：固定路徑、:name(正規式)、:name*。 */
const match = (source: string, path: string) =>
  new RegExp(
    `^${source
      .replace(/\/:\w+\*/g, '(?:/(.*))?')
      .replace(/:\w+(\(.*\))/, '$1')
      .replace(/\.(?=map|builder|dashboard|ready)/g, '\\.')}$`,
  ).exec(path);

const go = (path: string) => {
  for (const { source, destination } of redirects) {
    const hit = match(source, path);
    if (hit) return destination.replace(/:\w+\*?/, hit[1] ?? '');
  }
  return null;
};

describe('專案網址從 - 改成 .', () => {
  it('舊網址都轉到新網址，有沒有結尾斜線都一樣', () => {
    const moved = ['/burger-builder', '/traffic-dashboard', '/agent-ready'];
    for (const lang of ['', '/zh', '/ja'])
      for (const page of ['', '/festivals', '/etiquette']) moved.push(`${lang}/shrine-map${page}`);
    for (const path of moved) {
      const target = `${path.replace(/(burger|shrine|traffic|agent)-/, '$1.')}/`;
      expect(go(path), path).toBe(target);
      expect(go(`${path}/`), `${path}/`).toBe(target);
      expect(go(target), `${target} 不能再轉一次`).toBeNull();
    }
    expect(go('/burger-builder/integrations.html')).toBe('/burger.builder/integrations.html');
    expect(go('/burger-builder/i18n/en.js')).toBe('/burger.builder/i18n/en.js');
    expect(go('/shrine-map/kiyomizudera')).toBe('/zh/shrine.map/?place=kiyomizudera');
  });

  it('留在舊位置的檔案不轉：神社圖片、資料、行事曆，和要清掉舊快取的 service worker', () => {
    for (const path of [
      '/shrine-map/photos/meiji-jingu.webp',
      '/shrine-map/etiquette/torii.svg',
      '/shrine-map/calendar/festivals.ics',
      '/shrine-map/data.json',
      '/shrine-map/rail.json',
      '/shrine-map/icon.svg',
      '/burger-builder/sw.js',
    ])
      expect(go(path), path).toBeNull();
    // 不處理導覽請求，不然又會拿出舊頁
    expect(readFileSync('public/burger-builder/sw.js', 'utf8')).not.toContain('"fetch"');
    expect(readdirSync('public/burger-builder')).toEqual(['sw.js']);
  });

  it('TRAVEL 查詢頁的短網址支援結尾斜線，正式路徑不再導回舊分頁', () => {
    expect(go('/travel/')).toBe('/zh/travel/');
    for (const slug of ['airlines', 'lounges', 'programs', 'airlines/eva-air', 'programs/star-alliance']) {
      const target = '/zh/travel/' + slug;
      expect(go('/travel/' + slug)).toBe(target);
      expect(go('/travel/' + slug + '/')).toBe(target);
      expect(go(target)).toBeNull();
      expect(go(target + '/')).toBeNull();
    }
  });

  it('TRAVEL MCP 和資料檔都直接使用正式路徑', () => {
    const path = '/zh/travel/data.json';
    expect(go('/mcp/travel')).toBeNull();
    expect(go(path)).toBeNull();
    expect(existsSync(`src/pages${path}.ts`)).toBe(true);
    for (const file of ['public/agent.ready/index.html', 'public/llms.txt', 'api/shrine-map/[action].js'])
      expect(readFileSync(file, 'utf8'), file).toContain(path);
  });

  it('API 和 MCP 新舊網址都通到同一支函式', () => {
    const to = (source: string) => rewrites.find((r) => r.source === source)?.destination;
    expect(to('/api/burger.builder/v2')).toBe('/api/burger-builder/v2');
    for (const path of ['/api/burger-builder/v2/rooms', '/api/burger-builder/v2/orders', '/mcp/burger-builder', '/mcp/shrine-map']) {
      expect(to(path), path).toBeTruthy();
      expect(to(path.replace(/(burger|shrine)-/, '$1.')), path).toBe(to(path));
    }
  });
});

describe('每個專案有自己的分頁圖示', () => {
  const standalone: Record<string, string> = {
    'public/ekispell/index.html': 'ekispell',
    'public/meridiel/index.html': 'meridiel',
    'public/traffic.dashboard/index.html': 'traffic',
    'public/agent.ready/index.html': 'agent',
  };

  it('網址第一段決定圖示，語言前綴不影響', () => {
    expect(pageIcon('/zh/travel/cards/amex-gold')?.svg).toBe('/icons/travel.svg');
    expect(pageIcon('/ja/reports/')?.svg).toBe('/icons/reports.svg');
    expect(pageIcon('/shrine.map/festivals/')?.svg).toBe('/shrine-map/icon.svg');
    for (const path of ['/', '/zh/', '/privacy', '/404']) expect(pageIcon(path), path).toBeUndefined();
  });

  it('檔案都在，而且沒有兩個專案長一樣', () => {
    for (const set of Object.values(PAGE_ICONS))
      for (const file of Object.values(set)) expect(existsSync(`public${file}`), file).toBe(true);
    for (const [page, name] of Object.entries(standalone)) {
      const html = readFileSync(page, 'utf8');
      for (const file of [`/icons/${name}.svg`, `/icons/${name}-48.png`, `/icons/${name}-180.png`]) {
        expect(html, page).toContain(`href="${file}"`);
        expect(existsSync(`public${file}`), file).toBe(true);
      }
    }
    const drawings = readdirSync('public/icons').filter((f) => f.endsWith('.svg')).map((f) => readFileSync(`public/icons/${f}`, 'utf8'));
    expect(new Set(drawings).size).toBe(drawings.length);
  });
});
