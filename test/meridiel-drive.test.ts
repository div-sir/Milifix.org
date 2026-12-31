import { describe, expect, it } from 'vitest';
import { driveStore } from '../public/meridiel/app/drive.js';

const v2 = 'meridiel-flights-v2.json';
const legacy = 'meridiel-flights.json';
const initial = { id: 'old', updatedAt: 10 };
const x = { id: 'x', updatedAt: 20 };
const y = { id: 'y', updatedAt: 20 };
const gone = { id: 'old', deletedAt: 30 };

function drive() {
  let seq = 0;
  const files = new Map<string, { name: string; data: unknown }>();
  const writes: string[] = [];
  const options = { unconfirmed: false, disappeared: 0, incomplete: false };
  const request = async (url: string, init: RequestInit = {}) => {
    const { pathname, searchParams } = new URL(url);
    const id = pathname.split('/').pop()!;
    if (init.method === 'POST') {
      const parts = String(init.body).split('\r\n');
      const metadata = JSON.parse(parts[3]);
      expect(metadata).toEqual({ name: v2, parents: ['appDataFolder'] });
      if (options.unconfirmed) return Response.json({});
      const key = 'new-' + (++seq);
      files.set(key, { name: v2, data: JSON.parse(parts[7]) });
      writes.push('+' + key);
      return Response.json({ id: key });
    }
    if (init.method === 'DELETE') {
      writes.push('-' + id);
      return new Response(null, { status: files.delete(id) ? 204 : 404 });
    }
    expect(init.method).toBeUndefined();
    if (searchParams.has('spaces')) {
      expect(searchParams.get('spaces')).toBe('appDataFolder');
      const start = Number(searchParams.get('pageToken') || 0);
      const entries = Array.from(files, ([id, { name }]) => ({ id, name }));
      return Response.json({
        files: entries.slice(start, start + 1), incompleteSearch: options.incomplete,
        nextPageToken: entries.length > start + 1 ? String(start + 1) : undefined,
      });
    }
    if (options.disappeared > 0) {
      options.disappeared--;
      return new Response(null, { status: 404 });
    }
    return Response.json(files.get(id)!.data);
  };
  return { files, writes, options, a: driveStore(request), b: driveStore(request) };
}

describe('Drive snapshot synchronization', () => {
  it('merges two simultaneous writers and keeps deletions through compaction and stale saves', async () => {
    const { a, b, files, writes } = drive();
    files.set('base', { name: v2, data: [initial] });
    await Promise.all([a.save([initial, x]), b.save([gone, y])]);
    expect(files.size).toBe(2);
    expect(writes.slice(0, 2)).toEqual(['+new-1', '+new-2']);
    expect(await a.load()).toEqual([gone, x, y]);
    expect(await b.save([initial, y])).toEqual([gone, x, y]);
    expect(files.size).toBe(1);
    expect(await a.load()).toEqual([gone, x, y]);
  });

  it('pulls again before saving from an older client and never retires legacy files', async () => {
    const { a, b, files } = drive();
    files.set('original', { name: legacy, data: [initial] });
    const before = await b.load();
    await a.save([gone, x]);
    expect(await b.save([...before, y])).toEqual([gone, x, y]);
    expect(files.get('original')?.data).toEqual([initial]);
    expect(await a.load()).toEqual([gone, x, y]);
  });

  it('re-lists after a concurrent cleanup and stops after bounded retries', async () => {
    const { a, files, options, writes } = drive();
    files.set('base', { name: v2, data: [x] });
    options.disappeared = 1;
    expect(await a.load()).toEqual([x]);
    options.disappeared = 4;
    await expect(a.save([y])).rejects.toThrow('changed during read');
    expect(options.disappeared).toBe(1);
    expect(writes).toEqual([]);
  });

  it('never retires a predecessor after a bad read or unconfirmed write', async () => {
    const { a, files, options, writes } = drive();
    files.set('base', { name: v2, data: [{}] });
    await expect(a.save([x])).rejects.toThrow('invalid drive data');
    files.set('base', { name: v2, data: [initial] });
    options.incomplete = true;
    await expect(a.save([x])).rejects.toThrow('incomplete drive list');
    options.incomplete = false;
    options.unconfirmed = true;
    await expect(a.save([x])).rejects.toThrow('unconfirmed');
    expect(writes).toEqual([]);
    expect(files.get('base')?.data).toEqual([initial]);
  });
});
