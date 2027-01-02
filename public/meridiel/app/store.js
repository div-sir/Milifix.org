/* ============================================================
   MERIDIEL — Google auth + Drive appData storage
   Fully client-side, no backend. Flights are saved as JSON
   snapshots in the user's own Google Drive "application data
   folder" (hidden; only this app can read it), so signing in with
   the same Google account on any device restores the same atlas.

   Requires, in the Google Cloud project for this Client ID:
     1. Google Drive API enabled (APIs & Services → Library).
     2. The scope .../auth/drive.appdata added on the OAuth consent
        screen (sensitive; fine for personal use in Testing mode
        with yourself as a test user).
   ============================================================ */
  var CLIENT_ID = "827299294563-uika95bhd5g8foi4ins9jo5f3oi2hqgp.apps.googleusercontent.com";
  var SCOPES = "openid email profile https://www.googleapis.com/auth/drive.appdata";
  import { driveStore } from "./drive.js";

  var TOKEN_CACHE_KEY = "fa-gtoken";

  var tokenClient = null;
  var pending = null; // { resolve, reject } for the in-flight token request
  var authEpoch = 0;

  function now() { return Date.now(); }

  // The access token only ever lived in a JS variable, so a plain page
  // reload threw it away and forced a fresh silent refresh every single
  // time. Google's silent ("prompt: none") refresh depends on a hidden
  // iframe that many browsers now block by default (Safari ITP, Chrome's
  // third-party-cookie phase-out), so on an affected browser *every* reload
  // could show "offline"/"reconnect" even though the user is genuinely
  // signed in. This is caching in localStorage rather than sessionStorage
  // because on mobile — especially a page added to the home screen — every
  // reopen is a fresh browsing context with its own sessionStorage, so a
  // session-scoped cache bought nothing there; it kept re-triggering the
  // same fragile silent refresh on every single open. localStorage survives
  // across those relaunches, so silent refresh is only needed once per real
  // token expiry (~1hr) instead of once per app open.
  function loadCachedToken() {
    try {
      var t = JSON.parse(localStorage.getItem(TOKEN_CACHE_KEY) || "null");
      if (t && t.access_token && t.expires_at > now()) return t;
      if (t) cacheToken(null);
    } catch (e) { /* corrupt cache — ignore */ }
    return null;
  }
  function cacheToken(t) {
    try {
      if (t) localStorage.setItem(TOKEN_CACHE_KEY, JSON.stringify(t));
      else localStorage.removeItem(TOKEN_CACHE_KEY);
    } catch (e) { /* storage full/private mode — fine, just won't persist */ }
  }
  var token = null; // only verified credentials for this page

  // Google Identity Services is third-party code and most visitors never use
  // it. Inject it only when auth is actually requested. Cache concurrent loads
  // but clear failures so a later click can retry after a transient outage.
  var gisPromise = null;
  function gisReady() {
    return !!(window.google && window.google.accounts && window.google.accounts.oauth2);
  }
  function loadGis() {
    if (gisReady()) return Promise.resolve();
    if (gisPromise) return gisPromise;

    gisPromise = new Promise(function (resolve, reject) {
      var src = "https://accounts.google.com/gsi/client";
      var existing = document.querySelector('script[data-meridiel-gis="true"]');
      var script = existing || document.createElement("script");
      var timeout = setTimeout(function () { fail(new Error("gis-load-timeout")); }, 8000);
      function cleanup() {
        clearTimeout(timeout);
        script.removeEventListener("load", onLoad);
        script.removeEventListener("error", onError);
      }
      function done() { cleanup(); resolve(); }
      function fail(error) { cleanup(); script.remove(); reject(error); }
      function onLoad() {
        if (gisReady()) done();
        else fail(new Error("gis-not-loaded"));
      }
      function onError() { fail(new Error("gis-load-failed")); }

      script.addEventListener("load", onLoad, { once: true });
      script.addEventListener("error", onError, { once: true });
      if (!existing) {
        script.src = src;
        script.async = true;
        script.dataset.meridielGis = "true";
        document.head.appendChild(script);
      }
    }).catch(function (error) {
      gisPromise = null;
      throw error;
    });
    return gisPromise;
  }

  function ensureClient() {
    if (tokenClient) return tokenClient;
    if (!(window.google && window.google.accounts && window.google.accounts.oauth2)) return null;
    var epoch = authEpoch;
    var client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      callback: function (resp) {
        if (epoch !== authEpoch || tokenClient !== client || !pending) return;
        var p = pending; pending = null;
        if (resp && resp.access_token) {
          p.resolve({
            access_token: resp.access_token,
            expires_at: now() + ((resp.expires_in || 3600) - 60) * 1000,
          });
        } else {
          p.reject(resp || new Error("no-token"));
        }
      },
      error_callback: function (err) {
        if (epoch !== authEpoch || tokenClient !== client || !pending) return;
        var p = pending; pending = null;
        p.reject(err || new Error("oauth-error"));
      },
    });
    tokenClient = client;
    return tokenClient;
  }

  // interactive=true → may show account chooser / consent.
  // interactive=false → silent refresh (fails if interaction is required).
  async function requestToken(interactive) {
    var epoch = authEpoch;
    await loadGis();
    checkAuthEpoch(epoch);
    return new Promise(function (resolve, reject) {
      var client = ensureClient();
      if (!client) { reject(new Error("gis-not-loaded")); return; }
      if (pending) { reject(new Error("auth-busy")); return; }
      // A blocked silent prompt can leave Google without a callback. Retire
      // that client so a late response cannot settle the next login attempt.
      const timer = setTimeout(() => {
        if (pending !== request) return;
        tokenClient = null;
        pending = null;
        reject(reauth());
      }, interactive ? 120000 : 12000);
      const request = {
        resolve: value => { clearTimeout(timer); resolve(value); },
        reject: error => { clearTimeout(timer); reject(error); },
      };
      pending = request;
      try {
        client.requestAccessToken(interactive ? {} : { prompt: "none" });
      } catch (e) {
        pending = null;
        request.reject(e);
      }
    });
  }

  function checkAuthEpoch(epoch) {
    if (epoch !== authEpoch) throw new Error("signed-out");
  }

  function signOut(clearCache = true) {
    authEpoch++;
    token = null;
    tokenClient = null;
    if (clearCache) cacheToken(null);
    if (pending) {
      const request = pending;
      pending = null;
      request.reject(new Error("signed-out"));
    }
  }

  function reauth() {
    return Object.assign(new Error("reauth-required"), { code: "reauth-required" });
  }

  // Only bind a token after checking Google's stable subject. This includes
  // cached credentials after a reload, silent refresh, and the 401 retry.
  async function verify(candidate, expected, epoch) {
    checkAuthEpoch(epoch);
    const r = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: "Bearer " + candidate.access_token },
      signal: AbortSignal.timeout(15000),
    });
    if (r.status === 401) throw reauth();
    if (!r.ok) throw new Error("userinfo " + r.status);
    const profile = await r.json();
    checkAuthEpoch(epoch);
    if (typeof profile.sub !== "string" || !profile.sub || (expected && profile.sub !== expected)) {
      throw reauth();
    }
    token = { ...candidate, sub: profile.sub };
    cacheToken(token);
    return profile;
  }

  async function signIn(expected) {
    const epoch = authEpoch;
    return verify(await requestToken(true), expected, epoch);
  }

  async function getToken(sub, epoch) {
    checkAuthEpoch(epoch);
    if (!sub) throw reauth();
    if (!token) {
      const cached = loadCachedToken();
      if (cached) {
        if (cached.sub && cached.sub !== sub) throw reauth();
        await verify(cached, sub, epoch);
      }
    }
    if (!token || token.expires_at <= now()) {
      try {
        await verify(await requestToken(false), sub, epoch);
      } catch {
        checkAuthEpoch(epoch);
        throw reauth();
      }
    }
    if (token.sub !== sub) throw reauth();
    return token.access_token;
  }

  function forAccount(sub) {
    const epoch = authEpoch;
    return driveStore(async (url, opts = {}) => {
      for (let attempt = 0; attempt < 2; attempt++) {
        const access = await getToken(sub, epoch);
        checkAuthEpoch(epoch);
        const headers = { ...opts.headers, Authorization: "Bearer " + access };
        const response = await fetch(url, { ...opts, headers, cache: "no-store", signal: AbortSignal.timeout(45000) });
        checkAuthEpoch(epoch);
        if (response.status !== 401) return response;
        token = null;
        cacheToken(null);
      }
      throw reauth();
    });
  }

  export const MeridielAuth = { enabled: !!CLIENT_ID, clientId: CLIENT_ID, signIn, signOut };
  export const MeridielStore = { forAccount };
