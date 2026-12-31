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
