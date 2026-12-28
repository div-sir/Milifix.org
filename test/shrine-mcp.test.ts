import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LIMITED_TYPE_LABELS } from '../src/data/limited-items';
import { KIND_LABELS, LEVEL_LABELS, SHRINES } from '../src/data/shrines';
import { OPEN_ENDED_DAYS } from '../src/lib/limited-items';
import { mcpPost } from '../src/lib/mcp-http.js';
import { shrineMapData } from '../src/lib/shrine-map-data';
import * as shrineMcp from '../src/lib/shrine-mcp.js';

const TODAY = '2026-12-27';
const data = shrineMapData(TODAY);
const url = new URL('https://milifix.com/mcp/shrine.map');

async function connect(load: () => Promise<unknown> = async () => data): Promise<Client> {
  const post = mcpPost(() => shrineMcp.createShrineServer(load), 'Test');
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(
    new StreamableHTTPClientTransport(url, {
      fetch: async (input, init) => {
        const request = new Request(input, init);
        return request.method === 'POST' ? post(request) : new Response(null, { status: 405 });
      },
    }),
  );
  return client;
}
const call = async (client: Client, name: string, args = {}): Promise<any> => client.callTool({ name, arguments: args });

afterEach(() => vi.useRealTimers());
const freeze = (): void => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T03:00:00Z`) });
};

describe('shrine map MCP', () => {
  it('offers three read-only tools', async () => {
    const { tools } = await (await connect()).listTools();
    expect(tools.map((t) => t.name)).toEqual(['search_shrines', 'get_shrine', 'list_shrine_events']);
    expect(tools.every((t) => t.annotations?.readOnlyHint)).toBe(true);
  });

  it('keeps its fixed choices in step with the site data', async () => {
    const { tools } = await (await connect()).listTools();
    const options = (tool: number, key: string): unknown =>
      (tools[tool].inputSchema.properties as Record<string, { enum?: string[] }>)[key].enum;
    expect(options(0, 'kind')).toEqual(Object.values(KIND_LABELS));
    expect(options(0, 'difficulty')).toEqual(Object.values(LEVEL_LABELS));
    expect(options(2, 'type')).toEqual(Object.values(LIMITED_TYPE_LABELS));
    expect(shrineMcp.OPEN_ENDED_DAYS).toBe(OPEN_ENDED_DAYS);
  });

  it('searches by words, area and distance', async () => {
    const client = await connect();
    const study = await call(client, 'search_shrines', { city: '京都', theme: '學業' });
    expect(study.structuredContent.places.map((p: { slug: string }) => p.slug)).toContain('kitano-tenmangu');
    expect(study.structuredContent.places.every((p: { city: string }) => p.city === '京都')).toBe(true);
    // 御守的名字也搜得到
    const ring = await call(client, 'search_shrines', { query: '戒指' });
    expect(ring.structuredContent.places[0].slug).toBe('samuhara-jinja');
    const here = SHRINES.find((s) => s.slug === 'meiji-jingu')!;
    const near = await call(client, 'search_shrines', { near: { lat: here.lat, lng: here.lng }, limit: 3 });
    expect(near.structuredContent.places[0]).toMatchObject({ slug: 'meiji-jingu', distanceKm: 0 });
    expect(near.structuredContent.places).toHaveLength(3);
  });

  it('says which areas exist when the area is unknown', async () => {
    const result = await call(await connect(), 'search_shrines', { city: '火星' });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('東京');
  });

  it('returns one place with its goods, and refuses an unknown slug', async () => {
    freeze();
    const client = await connect();
    const place = await call(client, 'get_shrine', { slug: 'shiba-daijingu' });
    expect(place.structuredContent).toMatchObject({ slug: 'shiba-daijingu', url: 'https://milifix.com/zh/shrine.map/?place=shiba-daijingu' });
    expect(place.structuredContent.events.length).toBeGreaterThan(0);
    expect((await call(client, 'get_shrine', { slug: 'nope' })).isError).toBe(true);
  });

  it('lists only what is still on within the dates', async () => {
    freeze();
    const client = await connect();
    const { structuredContent: soon } = await call(client, 'list_shrine_events', { from: '2020-01-01', limit: 50 });
    expect(soon).toMatchObject({ from: TODAY, to: '2027-01-26' });
    expect(soon.total).toBeGreaterThan(0);
    for (const e of soon.events) {
      expect(e.start <= soon.to).toBe(true);
      if (e.end) expect(e.end >= TODAY).toBe(true);
    }
    const goshuin = await call(client, 'list_shrine_events', { type: '御朱印' });
    expect(goshuin.structuredContent.events.every((e: { type: string }) => e.type === '御朱印')).toBe(true);
    expect((await call(client, 'list_shrine_events', { to: '2020-01-01' })).isError).toBe(true);
  });

  it('reports a data outage instead of failing the connection', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const client = await connect(async () => Promise.reject(new Error('down')));
    expect((await call(client, 'search_shrines')).isError).toBe(true);
    quiet.mockRestore();
  });

  it('caches the data and keeps the last copy when a refresh fails', async () => {
    let at = 0;
    const fetch = vi.fn(async () => Response.json({ v: fetch.mock.calls.length }));
    const load = shrineMcp.cachedLoader('https://x.test/data.json', { fetch, now: () => at, maxAge: 1000 });
    expect(await load()).toEqual({ v: 1 });
    expect(await load()).toEqual({ v: 1 });
    at = 2000;
    fetch.mockImplementationOnce(async () => new Response(null, { status: 500 }));
    expect(await load()).toEqual({ v: 1 });
    expect(await load()).toEqual({ v: 3 });
  });
});
