// A capability for one open journal tab. Never use an MCP bearer as a tab key.
// Keys and codes are random opaque values. Only their digests go into Redis.
import { createHash, randomBytes } from 'node:crypto';
import { settings, redis, limited } from './meridiel-share.js';

export const minutes = 30;
export const secret = () => randomBytes(32).toString('base64url');
export const digest = value => createHash('sha256').update(value).digest('base64url');
export const key = (type, id) => 'meridiel:connect:' + type + ':' + id;

export function connection(env, fetchImpl = fetch) {
  const config = settings(env);
  if (!config) return null;
  const send = (...args) => redis(config, fetchImpl, ...args);
  return {
    limited: (request, scope, max) => limited(config, fetchImpl, request, 'connect:' + scope, max),
    async get(name) {
      return JSON.parse(await send('GET', name) ?? 'null');
    },
    async put(name, data, ttl) {
      if (await send('SET', name, JSON.stringify(data), 'EX', String(ttl), 'NX') !== 'OK')
        throw new Error('Session collision');
    },
    // Atomic consume/update. A retry cannot resurrect a revoked session or
    // overwrite another client's request. The original expiry never moves.
    async change(name, before, after, ttl) {
      if (before === null) return await send('SET',name,JSON.stringify(after),'EX',String(ttl),'NX') === 'OK';
      return !!await send('EVAL', `
        if redis.call("GET",KEYS[1]) ~= ARGV[1] then return 0 end
        if ARGV[2] == "" then redis.call("DEL",KEYS[1])
        else redis.call("SET",KEYS[1],ARGV[2],"KEEPTTL") end
        return 1`, '1', name, JSON.stringify(before), after == null ? '' : JSON.stringify(after));
    },
    async close(id) {
      await send('DEL', key('tab',id), key('job',id));
    },
  };
}

export const json = (data, status = 200, headers) => Response.json(data, {
  status, headers: { 'Cache-Control':'no-store', ...headers },
});
export const error = (name, status = 400) => json({error:name}, status);
export const bearer = request => request.headers.get('authorization')?.match(/^Bearer ([\w.-]+)$/i)?.[1] || '';

export async function openTab(db, write) {
  const owner = secret();
  const id = digest(owner);
  const pin = randomBytes(10).toString('hex').toUpperCase();
  const expires = Date.now() + minutes * 60000;
  await db.put(key('tab',id), {write, expires}, minutes * 60);
  await db.put(key('pin',digest(pin)), {id}, 300);
  return json({owner, pin, expires}, 201);
}

export async function current(db, id) {
  const tab = await db.get(key('tab',id));
  return tab && tab.expires > Date.now() ? tab : null;
}
