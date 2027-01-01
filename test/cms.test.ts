import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// cms.ts 的 fail-fast / memoization 分支依賴 import.meta.env，同一測試檔
// 難以在不同測試間動態切換，因此把讀取抽出的 src/lib/cms-env 整支 mock，
// 用一個可變物件讓每個測試獨立控制 isProd / isFailFast（見 src/lib/cms-env.ts
// 的說明）。
const envState = { isProd: false, isFailFast: false };

vi.mock('../src/lib/cms-env', () => ({
  getCmsUrl: () => 'http://cms.test',
  isProd: () => envState.isProd,
  isFailFast: () => envState.isFailFast,
  isAllowEmpty: () => !envState.isFailFast,
}));

// 用小型假資料取代真實 post-translations.json，測試不依賴實際內容。
vi.mock('../src/data/post-translations.json', () => ({
  default: {
    'has-en': { en: { title: 'EN Title', description: 'EN desc', content: { en: true } } },
    'partial-ja': { ja: { title: '' } }, // 空字串視為未翻譯，應 fallback
  },
}));

/** 每次都用全新模組實例，避免 requestCache 等模組狀態跨測試污染。 */
async function loadCms() {
  vi.resetModules();
  return import('../src/lib/cms');
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  envState.isProd = false;
  envState.isFailFast = false;
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('isRetryableStatus', () => {
  it('treats 408/429/5xx as retryable, other 4xx as not', async () => {
    const { isRetryableStatus } = await loadCms();
    expect(isRetryableStatus(408)).toBe(true);
    expect(isRetryableStatus(429)).toBe(true);
    expect(isRetryableStatus(500)).toBe(true);
    expect(isRetryableStatus(503)).toBe(true);
    expect(isRetryableStatus(404)).toBe(false);
    expect(isRetryableStatus(401)).toBe(false);
  });
});

describe('fetchCollection retry / fail-fast behavior', () => {
  it('retries on 5xx and succeeds once the server recovers', async () => {
    envState.isFailFast = true; // 開 fail-fast 才會有 MAX_ATTEMPTS 次嘗試
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, 500))
      .mockResolvedValueOnce(jsonResponse({}, 500))
      .mockResolvedValueOnce(jsonResponse({ docs: [{ id: '1', slug: 'a' }] }));
    vi.stubGlobal('fetch', fetchMock);

    const cms = await loadCms();
    const promise = cms.getPosts();
    // 兩次重試延遲（1500ms、3000ms）需靠 fake timer 推進，不實際等待
    await vi.advanceTimersByTimeAsync(10_000);
    const result = await promise;

    expect(result).toEqual([{ id: '1', slug: 'a' }]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it.each(['seconds', 'date', 'missing'])('backs off on HTTP 429 with a %s Retry-After', async kind => {
    envState.isFailFast = true;
    vi.setSystemTime(new Date('2027-01-01T00:00:00Z'));
    const headers = new Headers();
    if (kind !== 'missing') headers.set('retry-after', kind === 'seconds' ? '15' : 'Fri, 01 Jan 2027 00:00:15 GMT');
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 429, headers }))
      .mockResolvedValueOnce(jsonResponse({ docs: [{ id: '1' }] }));
    vi.stubGlobal('fetch', fetchMock);
    const cms = await loadCms();
    const result = cms.getPosts();
    await vi.advanceTimersByTimeAsync((kind === 'missing' ? 10_000 : 15_000) - 1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toEqual([{ id: '1' }]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('stops instead of retrying before a long Retry-After has elapsed', async () => {
    envState.isFailFast = true;
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 503, headers: { 'retry-after': '120' } }));
    vi.stubGlobal('fetch', fetchMock);
    const cms = await loadCms();
    await expect(cms.getPosts()).rejects.toThrow(/HTTP 503/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not retry a 404 — fails immediately even with attempts remaining', async () => {
    envState.isFailFast = true;
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}, 404));
    vi.stubGlobal('fetch', fetchMock);

    const cms = await loadCms();
    await expect(cms.getPosts()).rejects.toThrow(/posts/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('fail-fast mode throws (with the collection name) instead of swallowing the error', async () => {
    envState.isFailFast = true;
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('boom')));

    const cms = await loadCms();
    const promise = cms.getPosts();
    // 先掛一個空 catch 避免 advanceTimersByTimeAsync 期間 reject 被視為
    // unhandled rejection（下方 expect().rejects 才是真正的斷言）。
    promise.catch(() => {});
    await vi.advanceTimersByTimeAsync(20_000);
    await expect(promise).rejects.toThrow(/posts/);
  });

  it.each([404, 503])('fails a strict KONBINI build on HTTP %i for lists and details', async status => {
    envState.isFailFast = true;
    const fetchMock = vi.fn(async () => jsonResponse({}, status));
    vi.stubGlobal('fetch', fetchMock);
    const cms = await loadCms();
    const checks = [
      cms.getKonbiniChains(), cms.getKonbiniProducts(), cms.getApprovedKonbiniReviews(),
      cms.getKonbiniProduct('milk'), cms.getKonbiniChain('store'),
    ].map(p => expect(p).rejects.toThrow(/konbini-/));
    await vi.advanceTimersByTimeAsync(20_000);
    await Promise.all(checks);
    expect(fetchMock).toHaveBeenCalledTimes(5 * (status === 404 ? 1 : 4));
  });

  it('accepts a successful empty collection, including the TRAVEL empty state', async () => {
    envState.isFailFast = true;
    vi.stubGlobal('fetch', async () => jsonResponse({ docs: [], totalDocs: 0, page: 1, hasNextPage: false }));
    const cms = await loadCms();
    expect(await cms.getKonbiniProducts()).toEqual([]);
    expect(await cms.getKonbiniProduct('milk')).toBeNull();
    expect(await cms.getCardDirectory()).toEqual([]);
  });

  it('allows the explicit offline fallback for KONBINI', async () => {
    vi.stubGlobal('fetch', async () => jsonResponse({}, 503));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const cms = await loadCms();
    expect(await cms.getKonbiniProducts()).toEqual([]);
    expect(await cms.getKonbiniProduct('milk')).toBeNull();
  });

  it.each(['headers', 'body'])('keeps the 30s deadline through the %s and retries reads', async phase => {
    envState.isFailFast = true;
    const mock = vi.fn().mockImplementationOnce((_url: string, { signal }: RequestInit) => {
      const stalled = new Promise((_, reject) => signal!.addEventListener('abort', () => reject(signal!.reason)));
      return phase === 'headers' ? stalled : { ok: true, json: () => stalled };
    }).mockResolvedValueOnce(jsonResponse({ docs: [{ id: 'ok' }] }));
    vi.stubGlobal('fetch', mock);
    const cms = await loadCms();
    const pending = cms.getPosts();
    const signal = mock.mock.calls[0][1].signal;
    await vi.advanceTimersByTimeAsync(29_999);
    expect(signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(signal.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(1500);
    expect(await pending).toEqual([{ id: 'ok' }]);
    expect(mock).toHaveBeenCalledTimes(2);
  });

  it.each(['{', '{}'])('rejects malformed Payload data %s without replaying it', async body => {
    envState.isFailFast = true;
    const mock = vi.fn(async () => new Response(body));
    vi.stubGlobal('fetch', mock);
    const cms = await loadCms();
    await expect(cms.getPosts()).rejects.toThrow(/invalid/);
    expect(mock).toHaveBeenCalledTimes(1);
  });

  it('lenient mode (dev / CMS_ALLOW_EMPTY) returns [] and warns instead of throwing', async () => {
    envState.isFailFast = false;
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const cms = await loadCms();
    const result = await cms.getPosts();

    expect(result).toEqual([]);
    expect(warnSpy).toHaveBeenCalled();
  });

  it('lenient mode returns null (not []) for a single-doc fetch', async () => {
    envState.isFailFast = false;
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    const cms = await loadCms();
    const result = await cms.getPost('missing-slug');

    expect(result).toBeNull();
  });

  it.each([[100, 100], [101, 100], [1001, 1000]])('loads %i unique records at page size %i', async (total, limit) => {
    envState.isFailFast = true;
    const mock = vi.fn(async (url: string) => {
      const params = new URL(url).searchParams;
      expect(params.get('limit')).toBe(String(limit));
      const page = Number(params.get('page') ?? 1);
      const offset = (page - 1) * limit;
      const docs = Array.from({ length: Math.min(limit, total - offset) }, (_, i) => ({ id: offset + i + 1 }));
      const more = page * limit < total;
      return jsonResponse({ docs, page, totalDocs: total, hasNextPage: more, nextPage: more ? page + 1 : null });
    });
    vi.stubGlobal('fetch', mock);
    const cms = await loadCms();
    const docs = await (limit === 1000 ? cms.getApprovedKonbiniReviews() : cms.getPosts());
    expect(new Set(docs.map(d => d.id)).size).toBe(total);
    expect(docs.at(-1)?.id).toBe(total);
    expect(mock).toHaveBeenCalledTimes(Math.ceil(total / limit));
  });

  it.each([
    { page: 1, docs: [{ id: 2 }] },
    { nextPage: 2, hasNextPage: true, docs: [{ id: 2 }] },
    { hasNextPage: false, docs: [{ id: 2 }] },
    { docs: [{ id: 1 }] },
    { docs: [] },
    { totalDocs: 2, docs: [{ id: 2 }] },
  ])('fails closed on inconsistent or stalled pagination %j', async next => {
    envState.isFailFast = true;
    const mock = vi.fn().mockResolvedValueOnce(jsonResponse({ docs: [{ id: 1 }], totalDocs: 3, nextPage: 2 }))
      .mockResolvedValueOnce(jsonResponse(next));
    vi.stubGlobal('fetch', mock);
    const cms = await loadCms();
    await expect(cms.getPosts()).rejects.toThrow(/posts.*pagination/);
    expect(mock).toHaveBeenCalledTimes(2);
  });

  it('keeps the explicit single-document lookup limited to one request', async () => {
    const mock = vi.fn(async () => jsonResponse({ docs: [{ id: 'first' }], totalDocs: 2, hasNextPage: true }));
    vi.stubGlobal('fetch', mock);
    const cms = await loadCms();
    expect(await cms.getPost('slug')).toEqual({ id: 'first' });
    expect(mock).toHaveBeenCalledTimes(1);
  });
});

describe('fetchJson memoization (PROD only)', () => {
  it('dedupes concurrent requests for the same URL into a single HTTP call', async () => {
    envState.isProd = true;
    envState.isFailFast = false;
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ docs: [{ id: '1', slug: 'a' }] }));
    vi.stubGlobal('fetch', fetchMock);

    const cms = await loadCms();
    const [a, b] = await Promise.all([cms.getWorks(), cms.getWorks()]);

    expect(a).toEqual(b);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not memoize outside PROD — each call re-fetches', async () => {
    envState.isProd = false;
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ docs: [] }));
    vi.stubGlobal('fetch', fetchMock);

    const cms = await loadCms();
    await Promise.all([cms.getWorks(), cms.getWorks()]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('localizedPost', () => {
  it('returns the original zh fields untouched for lang=zh', async () => {
    const cms = await loadCms();
    const post = { id: '1', slug: 'has-en', title: '中文標題', description: '中文摘要', date: '2026-01-01', draft: false, content: { zh: true } };
    expect(cms.localizedPost(post, 'zh')).toEqual({
      title: '中文標題',
      description: '中文摘要',
      content: { zh: true },
    });
  });

  it('uses the translation for lang=en when present', async () => {
    const cms = await loadCms();
    const post = { id: '1', slug: 'has-en', title: '中文標題', description: '中文摘要', date: '2026-01-01', draft: false, content: { zh: true } };
    expect(cms.localizedPost(post, 'en')).toEqual({
      title: 'EN Title',
      description: 'EN desc',
      content: { en: true },
    });
  });

  it('falls back to the zh title when the translation field is blank', async () => {
    const cms = await loadCms();
    const post = { id: '1', slug: 'partial-ja', title: '中文標題', description: '中文摘要', date: '2026-01-01', draft: false, content: { zh: true } };
    expect(cms.localizedPost(post, 'ja').title).toBe('中文標題');
  });

  it('falls back to zh entirely when there is no translation entry at all', async () => {
    const cms = await loadCms();
    const post = { id: '1', slug: 'no-translation', title: '中文標題', description: '中文摘要', date: '2026-01-01', draft: false, content: { zh: true } };
    expect(cms.localizedPost(post, 'en')).toEqual({
      title: '中文標題',
      description: '中文摘要',
      content: { zh: true },
    });
  });
});
