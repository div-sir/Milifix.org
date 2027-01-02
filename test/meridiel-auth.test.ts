import { afterEach, describe, expect, it, vi } from 'vitest';

const cacheKey = 'fa-gtoken';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('Meridiel Google session', () => {
  it('clears the cached token and ignores an old Google reply after sign-out', async () => {
    const storage = new Map([[cacheKey, JSON.stringify({
      access_token: 'previous-test-token',
      expires_at: Date.now() + 60_000,
    })]]);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
    const callbacks: ((value: { access_token: string }) => void)[] = [];
    const requestAccessToken = vi.fn();
    vi.stubGlobal('window', { google: { accounts: { oauth2: {
      initTokenClient: ({ callback }: { callback: typeof callbacks[number] }) => {
        callbacks.push(callback);
        return { requestAccessToken };
      },
    } } } });
    const googleProfile = vi.fn().mockResolvedValue(Response.json({ name: 'Test', sub: 'A' }));
    vi.stubGlobal('fetch', googleProfile);
    const { MeridielAuth } = await import('../public/meridiel/app/store.js');

    const previous = expect(MeridielAuth.signIn()).rejects.toThrow('signed-out');
    await vi.waitFor(() => expect(callbacks).toHaveLength(1));
    MeridielAuth.signOut();
    await previous;
    expect(storage.has(cacheKey)).toBe(false);

    const next = MeridielAuth.signIn();
    await vi.waitFor(() => expect(callbacks).toHaveLength(2));
    callbacks[0]({ access_token: 'late-test-token' });
    expect(storage.has(cacheKey)).toBe(false);
    expect(googleProfile).not.toHaveBeenCalled();
    callbacks[1]({ access_token: 'current-test-token' });
    await expect(next).resolves.toEqual({ name: 'Test', sub: 'A' });
    MeridielAuth.signOut();
    expect(storage.has(cacheKey)).toBe(false);
  });

  it('checks cached credentials and the refreshed identity before a Drive retry', async () => {
    const storage = new Map([[cacheKey, JSON.stringify({
      sub: 'A', access_token: 'cached', expires_at: Date.now() + 60_000,
    })]]);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
    vi.stubGlobal('window', { google: { accounts: { oauth2: {
      initTokenClient: ({ callback }: { callback: (value: { access_token: string }) => void }) => ({
        requestAccessToken: () => callback({ access_token: 'other' }),
      }),
    } } } });
    const requests: string[] = [];
    vi.stubGlobal('fetch', async (url: string, init: { headers: { Authorization: string } }) => {
      if (url.endsWith('/userinfo')) return Response.json({ sub: init.headers.Authorization === 'Bearer cached' ? 'A' : 'B' });
      requests.push(init.headers.Authorization);
      return new Response(null, { status: 401 });
    });
    const { MeridielStore, MeridielAuth } = await import('../public/meridiel/app/store.js');
    const drive = MeridielStore.forAccount('A');
    await expect(drive.save([{ id: 'private' }])).rejects.toMatchObject({ code: 'reauth-required' });
    expect(requests).toEqual(['Bearer cached']);
    expect(storage.has(cacheKey)).toBe(false);
    MeridielAuth.signOut();
    await expect(drive.load()).rejects.toThrow('signed-out');
  });
});

it('retires a stalled silent Google prompt and ignores its callback during reconnect',async()=>{
  vi.useFakeTimers();
  try {
    const replies:((result:{access_token:string})=>void)[]=[];
    vi.stubGlobal('window',{google:{accounts:{oauth2:{
      initTokenClient:({callback}:{callback:typeof replies[number]})=>{
        replies.push(callback);
        return {requestAccessToken:vi.fn()};
      },
    }}}});
    vi.stubGlobal('localStorage',{getItem:()=>null,setItem:vi.fn()});
    const fetcher=vi.fn().mockResolvedValue(Response.json({sub:'A'}));
    vi.stubGlobal('fetch',fetcher);
    const {MeridielAuth,MeridielStore}=await import('../public/meridiel/app/store.js');
    const stalled=expect(MeridielStore.forAccount('A').save([])).rejects.toMatchObject({code:'reauth-required'});
    await vi.advanceTimersByTimeAsync(13000);
    await stalled;
    const reconnect=MeridielAuth.signIn('A');
    await vi.advanceTimersByTimeAsync(0);
    expect(replies).toHaveLength(2);
    replies[0]({access_token:'expired'});
    await vi.advanceTimersByTimeAsync(0);
    expect(fetcher).not.toHaveBeenCalled();
    replies[1]({access_token:'verified'});
    await expect(reconnect).resolves.toMatchObject({sub:'A'});
  } finally {
    vi.useRealTimers();
  }
});
