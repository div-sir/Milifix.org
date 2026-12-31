import { describe, expect, it } from 'vitest';
import { MAX_SHARED_FLIGHTS, newShareId, parseShareRequest, readShare, writeShare } from '../src/lib/meridiel-share.js';

const env = { KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 'token' } as NodeJS.ProcessEnv;
const OWNER = 'a'.repeat(32);
const TPE = { code: 'TPE', city: 'Taipei', country: 'Taiwan', cc: 'tw', lat: 25.08, lng: 121.23 };
const NRT = { code: 'NRT', city: 'Tokyo', country: 'Japan', cc: 'jp', lat: 35.77, lng: 140.39 };
const flights = [{ month: '2025-03', airline: 'EVA Air', from: TPE, to: NRT }];

// Minimal in-memory Redis speaking the Upstash REST shape for the commands used.
function fakeRedis() {
  const hashes = new Map<string, Map<string, string>>();
  const counters = new Map<string, number>();
  const ttl = new Map<string, number>();
  const options = { failExpiry: false };
  const fetchImpl = async (_url: string, init: { body: string }) => {
    const [cmd, script, keys, key, action, owner, data, seconds] = JSON.parse(init.body) as string[];
    let result: unknown = null;
    if (cmd === 'HGET') result = hashes.get(script)?.get(keys) ?? null;
    else if (cmd !== 'EVAL' || keys !== '1') throw new Error('unexpected non-atomic write');
    else if (key.startsWith('meridiel:limit:')) {
      result = (counters.get(key) ?? 0) + 1;
      counters.set(key, result as number);
    } else {
      const stored = hashes.get(key);
      if (action === 'create' && stored) result = 'collision';
      else if (action !== 'create' && !stored) result = 'missing';
      else if (stored && stored.get('owner') !== owner) result = 'owner';
      else if (action === 'delete') {
        hashes.delete(key);
        ttl.delete(key);
        result = 'ok';
      } else if (options.failExpiry) result = 'unavailable';
      else {
        const next = JSON.parse(data);
        if (stored) next.createdAt = JSON.parse(stored.get('data')!).createdAt;
        hashes.set(key, new Map([['owner', owner], ['data', JSON.stringify(next)]]));
        ttl.set(key, Number(seconds));
        result = 'ok';
      }
    }
    return new Response(JSON.stringify({ result }), { status: 200 });
  };
  return { fetchImpl: fetchImpl as unknown as typeof fetch, hashes, ttl, options };
}

const post = (body: unknown, headers: Record<string, string> = {}) => new Request('https://milifix.com/api/meridiel/share', {
  method: 'POST',
  headers: { 'content-type': 'application/json', origin: 'https://milifix.com', ...headers },
  body: JSON.stringify(body),
});
const get = (id: string) => new Request(`https://milifix.com/api/meridiel/share?id=${id}`);

describe('Meridiel share payload', () => {
  it('accepts only the public fields', () => {
    expect(parseShareRequest({ action: 'create', owner: OWNER, name: 'Steven', flights }).success).toBe(true);
    for (const extra of [{ notes: 'secret' }, { seat: '14A' }, { photo: 'data:image/jpeg;base64,AAA' }, { date: '2025-03-14' }]) {
      const bad = [{ ...flights[0], ...extra }];
      expect(parseShareRequest({ action: 'create', owner: OWNER, name: 'S', flights: bad }).success, JSON.stringify(extra)).toBe(false);
    }
    expect(parseShareRequest({ action: 'create', owner: OWNER, name: 'S', flights, email: 'x@y.z' }).success).toBe(false);
  });

  it('rejects bad owners, names, months and oversized logs', () => {
    expect(parseShareRequest({ action: 'create', owner: 'short', name: 'S', flights }).success).toBe(false);
    expect(parseShareRequest({ action: 'create', owner: OWNER, name: '   ', flights }).success).toBe(false);
    expect(parseShareRequest({ action: 'create', owner: OWNER, name: 'S', flights: [{ ...flights[0], month: '2025-13' }] }).success).toBe(false);
    const many = Array.from({ length: MAX_SHARED_FLIGHTS + 1 }, () => flights[0]);
    expect(parseShareRequest({ action: 'create', owner: OWNER, name: 'S', flights: many }).success).toBe(false);
  });

  it('strips control characters from text', () => {
    const r = parseShareRequest({ action: 'create', owner: OWNER, name: ' Ste\u0007ven ', flights });
    expect(r.success && 'name' in r.data && r.data.name).toBe('Steven');
  });

  it('makes ids from an unambiguous alphabet', () => {
    expect(newShareId(Buffer.alloc(10, 0))).toBe('aaaaaaaaaa');
    expect(newShareId()).toMatch(/^[abcdefghjkmnpqrstuvwxyz23456789]{10}$/);
  });
});

describe('Meridiel share API', () => {
  it('creates, reads, updates and deletes a link, storing only the owner hash', async () => {
    const r = fakeRedis();
    const created = await writeShare(post({ action: 'create', owner: OWNER, name: 'Steven', flights }), { fetchImpl: r.fetchImpl, env, now: 1000 });
    expect(created.status).toBe(201);
    const { id } = await created.json();
    const stored = r.hashes.get(`meridiel:share:${id}`)!;
    expect(stored.get('owner')).not.toBe(OWNER);
    expect(stored.get('owner')).toMatch(/^[a-f0-9]{64}$/);
    expect(r.ttl.get(`meridiel:share:${id}`)).toBe(400 * 86400);

    const read = await readShare(get(id), { fetchImpl: r.fetchImpl, env });
    expect(read.status).toBe(200);
    const body = await read.json();
    expect(body).toMatchObject({ id, name: 'Steven', flights, createdAt: 1000 });
    expect(JSON.stringify(body)).not.toContain(OWNER);
    expect(body.owner).toBeUndefined();

    const updated = await writeShare(post({ action: 'update', id, owner: OWNER, name: 'Steve', flights }), { fetchImpl: r.fetchImpl, env, now: 2000 });
    expect(updated.status).toBe(200);
    const after = await (await readShare(get(id), { fetchImpl: r.fetchImpl, env })).json();
    expect(after).toMatchObject({ name: 'Steve', createdAt: 1000, updatedAt: 2000 });

    const deleted = await writeShare(post({ action: 'delete', id, owner: OWNER }), { fetchImpl: r.fetchImpl, env });
    expect(deleted.status).toBe(200);
    expect((await readShare(get(id), { fetchImpl: r.fetchImpl, env })).status).toBe(404);
  });

  it('never leaves an unbounded share or replaces a snapshot on expiry failure', async () => {
    const r = fakeRedis();
    const opts = { fetchImpl: r.fetchImpl, env };
    const create = { action: 'create', owner: OWNER, name: 'Original', flights };
    r.options.failExpiry = true;
    expect((await writeShare(post(create), opts)).status).toBe(503);
    expect(r.hashes.size).toBe(0);
    r.options.failExpiry = false;
    const { id } = await (await writeShare(post(create), opts)).json();
    r.options.failExpiry = true;
    expect((await writeShare(post({ ...create, id, action: 'update', name: 'New' }), opts)).status).toBe(503);
    expect((await (await readShare(get(id), opts)).json()).name).toBe('Original');
    expect(r.ttl.get('meridiel:share:' + id)).toBe(400 * 86400);
  });

  it('does not resurrect a share when a delete races with an update', async () => {
    const r = fakeRedis();
    const opts = { fetchImpl: r.fetchImpl, env };
    const create = { action: 'create', owner: OWNER, name: 'Original', flights };
    const { id } = await (await writeShare(post(create), opts)).json();
    await Promise.all([
      writeShare(post({ id, action: 'delete', owner: OWNER }), opts),
      writeShare(post({ ...create, id, action: 'update' }), opts),
    ]);
    expect(r.hashes.size).toBe(0);
    expect((await writeShare(post({ ...create, id, action: 'update' }), opts)).status).toBe(404);
  });

  it('refuses updates and deletes without the owner secret', async () => {
    const r = fakeRedis();
    const { id } = await (await writeShare(post({ action: 'create', owner: OWNER, name: 'S', flights }), { fetchImpl: r.fetchImpl, env })).json();
    const intruder = 'b'.repeat(32);
    expect((await writeShare(post({ action: 'update', id, owner: intruder, name: 'X', flights }), { fetchImpl: r.fetchImpl, env })).status).toBe(403);
    expect((await writeShare(post({ action: 'delete', id, owner: intruder }), { fetchImpl: r.fetchImpl, env })).status).toBe(403);
    expect((await (await readShare(get(id), { fetchImpl: r.fetchImpl, env })).json()).name).toBe('S');
  });

  it('rejects other origins, bad ids, wrong content types and missing storage', async () => {
    const r = fakeRedis();
    const body = { action: 'create', owner: OWNER, name: 'S', flights };
    expect((await writeShare(post(body, { origin: 'https://evil.example' }), { fetchImpl: r.fetchImpl, env })).status).toBe(403);
    expect((await readShare(get('../etc'), { fetchImpl: r.fetchImpl, env })).status).toBe(422);
    const plain = new Request('https://milifix.com/api/meridiel/share', { method: 'POST', headers: { 'content-type': 'text/plain', origin: 'https://milifix.com' }, body: '{}' });
    expect((await writeShare(plain, { fetchImpl: r.fetchImpl, env })).status).toBe(415);
    expect((await writeShare(post(body), { fetchImpl: r.fetchImpl, env: {} as NodeJS.ProcessEnv })).status).toBe(503);
  });

  it('rate-limits link creation per visitor', async () => {
    const r = fakeRedis();
    const body = { action: 'create', owner: OWNER, name: 'S', flights };
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await writeShare(post(body, { 'x-vercel-forwarded-for': '203.0.113.9' }), { fetchImpl: r.fetchImpl, env })).status);
    expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
  });
});
