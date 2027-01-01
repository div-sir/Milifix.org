import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleRoom, roomAvailability } from '../src/lib/burger-rooms.js';
import { FEEDBACK_LABELS, feedbackMail } from '../src/lib/shrine-feedback.js';
import { ratings } from '../public/burger.builder/feedback.js';

const room = 'a'.repeat(32);
const amy = 'b'.repeat(32);
const sam = 'c'.repeat(32);
let store: Map<string, string> | null;

/** 只模擬房間用到的兩段 Lua：限流計數，以及房間的讀寫 */
const redis = async (_url: string, init: RequestInit): Promise<Response> => {
  const [, script, , , action, member, items, expiresAt, , capacity] = JSON.parse(String(init.body));
  if (script.includes("'INCR'")) return Response.json({ result: 1 });
  if (action === 'create') store ??= new Map([['expiresAt', expiresAt]]);
  if (!store) return Response.json({ result: ['missing'] });
  if (action === 'save') {
    if (!store.has(member) && store.size > Number(capacity)) return Response.json({ result: ['full'] });
    store.set(member, items);
  }
  if (action === 'remove') store.delete(member);
  return Response.json({ result: [...store].flat() });
};
const call = async (action: string, member: string, extra: object = {}) => {
  const response = await handleRoom(
    new Request('https://milifix.com/api/burger-builder/v2/rooms', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://milifix.com' },
      body: JSON.stringify({ action, room, member, ...extra }),
    }),
  );
  return { status: response.status, body: await response.json() };
};

beforeEach(async () => {
  store = null;
  vi.stubEnv('BURGER_KV_REST_API_URL', 'https://redis.example');
  vi.stubEnv('BURGER_KV_REST_API_TOKEN', 'test');
  vi.stubGlobal('fetch', redis);
  await call('create', amy);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Burger Builder group rooms', () => {
  it('reports the member limit separately from the per-member item limit', async () => {
    expect(await roomAvailability().json()).toMatchObject({
      maxMembers: 20, maxItemsPerMember: 30, maxItems: 20, lifetimeHours: 24,
    });
  });

  it.each([20, 21, 30, 31])('validates a single order with %i items', async n => {
    const { status, body } = await call('save', amy, { items: Array.from({ length: n }, () => ({})) });
    expect(status).toBe(n > 30 ? 422 : 200);
    if (status === 200) expect(body.items).toHaveLength(n);
  });

  it('admits 20 members, allows edits at capacity and refuses the 21st', async () => {
    for (let i = 0; i < 20; i++) {
      const id = i.toString(16).padStart(32, '0');
      expect((await call('save', id, { items: [{}] })).status).toBe(200);
    }
    expect((await call('save', '0'.repeat(32), { items: [{}, {}] })).status).toBe(200);
    expect((await call('save', amy, { items: [{}] }))).toMatchObject({ status: 409, body: { error: 'full' } });
  });

  it('keeps every item a member sends and combines equal items across members', async () => {
    await call('save', amy, {
      items: [
        { name: 'Amy', recipe: { bun: 'Protein Style', burgerQuantity: 2 } },
        { name: 'Amy', side: 'fries', recipe: { fries: 'Regular fries', burgerQuantity: 3 } },
        { name: 'Amy', side: 'drink', recipe: { drink: 'Vanilla Shake', drinkQuantity: 2 } },
      ],
    });
    const { status, body } = await call('save', sam, { items: [{ recipe: { fries: 'Regular fries' } }] });
    expect(status).toBe(200);
    expect(body.englishTicket.split('\n')).toEqual([
      '2 × Double-Double, Protein Style', '  • Raw whole onion',
      '1 × Double-Double', '  • Raw whole onion',
      '4 × Regular fries', '2 × Regular Vanilla Shake',
    ]);
    expect(body.items.map((item: { name?: string; own: boolean }) => [item.name, item.own])).toEqual([
      ['Amy', false], ['Amy', false], ['Amy', false], [undefined, true],
    ]);
  });

  it('replaces and removes all items of one member', async () => {
    await call('save', amy, { items: [{}, { side: 'fries', recipe: { fries: 'Regular fries' } }] });
    expect((await call('save', amy, { items: [{ recipe: { patties: 1, cheese: 1 } }] })).body.items).toHaveLength(1);
    expect((await call('remove', amy)).body).toMatchObject({ items: [], englishTicket: '' });
  });

  it('still accepts a single item and reads rooms that stored one', async () => {
    expect((await call('save', amy, { item: { recipe: { bun: 'Protein Style' } } })).status).toBe(200);
    store!.set('older-member', JSON.stringify({ name: 'Old', recipe: {} }));
    const { body } = await call('read', sam);
    expect(body.items.map((item: { recipeName: string }) => item.recipeName)).toEqual([
      'Double-Double, Protein Style', 'Double-Double',
    ]);
  });

  it('rejects empty, oversized and invalid saves without storing them', async () => {
    const before = store!.size;
    for (const extra of [
      {}, { items: [] }, { items: Array(31).fill({}) }, { items: [{ side: 'fries' }] },
      { items: [{}, { recipe: { bun: 'No bun', patties: 0, cheese: 0, onions: [], vegetables: [] } }] },
    ]) expect((await call('save', amy, extra)).status, JSON.stringify(extra).slice(0, 80)).toBe(422);
    expect(store!.size).toBe(before);
  });

  it('limits a room to 20 people, who can still update their own items', async () => {
    for (let n = 0; n < 20; n++) await call('save', n.toString(16).padStart(32, '0'), { items: [{}] });
    expect((await call('save', amy, { items: [{}] })).status).toBe(409);
    expect((await call('save', '0'.repeat(32), { items: [{}, {}] })).status).toBe(200);
  });
});

it('uses the same ratings as the shrine map survey and names the site in the mail', () => {
  expect(ratings.map(([, zh]) => zh)).toEqual(FEEDBACK_LABELS);
  expect(feedbackMail({ rating: 5, message: '', page: '/burger.builder/' }).subject).toBe('漢堡配置器評價：5/5 超爛');
});
