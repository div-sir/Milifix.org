/* ============================================================
   MERIDIEL — Main App
   ============================================================ */
import "./components.jsx";
import "./globe.jsx";
import "./panels.jsx";
import "./modals.jsx";
import "../../../integrations/meridiel/photo.jsx";
import "./login.jsx";
import "./shared.jsx";
import { sharedIdFrom } from "./share-client.js";
import { ATLAS } from "./data.js";
import { MeridielData } from "./model.js";
import { MeridielAuth, MeridielStore } from "./store.js";
import { MapStage, Panels, useAtlas } from "./atlas.jsx";
import { loadTheme } from "./theme.js";
import { UI } from "./ui-registry.js";
import { getLocale, setLocale, t } from "./i18n.js";

const { useState: useStateA, useEffect: useEffectA, useLayoutEffect: useLayoutEffectA, useMemo: useMemoA, useRef: useRefA } = React;

/* ---------- persisted helpers ---------- */
const readLocal = (key, fallback = null) => MeridielData.readJson(localStorage, key, fallback);
const scopeOf = account => account.mode === "local" ? "local" : "google:" + account.sub;

// Old installations had one browser-wide log and share secret. Keep them
// intact, and only bind them to a scope after an explicit ownership check.
function openSession(account, guest) {
  if (!account) return {};
  const scope = scopeOf(account);
  let owner = readLocal("fa-legacy-owner");
  const hint = readLocal("fa-legacy-email");
  const legacy = readLocal("fa-flights", []);
  const target = account.email || account.name;
  const hasLegacy = (Array.isArray(legacy) && legacy.length) || readLocal("fa-share");
  const scopedKey = "fa-flights:" + scope;
  if (!owner && hasLegacy && (!hint || hint === account.email) &&
      !readLocal(scopedKey) && !readLocal("fa-share:" + scope) &&
      window.confirm(t("sync.claim", { target }))) {
    if (MeridielData.writeJson(localStorage, "fa-legacy-owner", scope).ok) owner = scope;
  }
  const suffix = owner === scope ? "" : ":" + scope;
  const key = "fa-flights" + suffix;
  const stored = readLocal(key, []);
  let records = Array.isArray(stored) ? stored : [];
  if (guest?.length && window.confirm(t("sync.copy", { target }))) {
    records = MeridielData.mergeByFlightId(guest, records);
  }
  return { account, key, shareKey: "fa-share" + suffix, records, imported: records !== stored };
}

function initialSession() {
  const account = readLocal("fa-account");
  if (account && account.mode !== "local" && !account.sub) {
    if (account.email) MeridielData.writeJson(localStorage, "fa-legacy-email", account.email);
    return {};
  }
  return openSession(account);
}

/* ---------- theme toggle: circular reveal from the click point, matching the rest of milifix.org ---------- */
function setThemeTransitionOrigin(ev) {
  const x = ev && Number.isFinite(ev.clientX) && ev.clientX >= 0 ? ev.clientX : window.innerWidth / 2;
  const y = ev && Number.isFinite(ev.clientY) && ev.clientY >= 0 ? ev.clientY : window.innerHeight / 2;
  document.documentElement.style.setProperty("--theme-vt-x", x + "px");
  document.documentElement.style.setProperty("--theme-vt-y", y + "px");
}
function supportsThemeViewTransition() {
  return typeof document.startViewTransition === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Opt-in comparison links can preview a cover without signing out.
const coverParam = new URLSearchParams(location.search).get("cover");
const preview = ["airport", "window"].includes(coverParam) || (coverParam === "photo" && UI.PhotoClub)
  ? coverParam : null;

function PhotoJournal(props) { return <UI.LazyTool name="Journal" {...props} />; }
const Journal = !preview || preview === "photo" ? PhotoJournal : null;

function App() {
  const [session, switchSession] = useStateA(() => ({ ...initialSession(), preview: !!preview, demo: !!Journal && new URLSearchParams(location.search).get("demo") === "1" }));
  useEffectA(() => {
    const changed = (event) => {
      if (event.key !== "fa-account" && event.key !== null) return;
      MeridielAuth.signOut(false);
      switchSession({});
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  // Remount the entire atlas, including open editors and queued effects.
  return <AtlasSession key={session.account ? scopeOf(session.account) : "welcome"}
    session={session} switchSession={switchSession} />;
}

function AtlasSession({ session, switchSession }) {
  const ALL = ATLAS.FLIGHTS;
  const LOCAL_ACCOUNT = { name: "Explorer", handle: "Local atlas", initial: "E", mode: "local" };

  /* ---- language: t() reads a module-level locale, so bumping this state
     re-renders the whole tree in the new language ---- */
  const [locale, setLocaleState] = useStateA(getLocale);
  useLayoutEffectA(() => {
    document.documentElement.lang = locale;
    document.title = "Meridiel — " + t("brand.tagline");
    document.querySelector('meta[name="description"]').content = t("login.tag");
  }, [locale]);
  const changeLocale = (next) => setLocaleState(setLocale(next));

  /* ---- auth + theme ---- */
  const { account } = session;
  const [theme, setTheme] = useStateA(loadTheme);
  const [acctMenu, setAcctMenu] = useStateA(false);
  const [demo, setDemo] = useStateA(!!session.demo);
  const [showPreview, setShowPreview] = useStateA(!!session.preview);

  // useLayoutEffect (not useEffect) so the DOM attribute flips synchronously —
  // required for the view-transition screenshot below to capture the new theme.
  useLayoutEffectA(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("fa-theme", theme); } catch (e) {
      console.error("Meridiel: theme preference could not be saved —", e);
    }
  }, [theme]);

  const toggleTheme = (ev) => {
    setThemeTransitionOrigin(ev);
    const next = theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("portfolio-theme", next); } catch { /* Keep the session setting. */ }
    const flip = () => setTheme(next);
    if (supportsThemeViewTransition()) {
      document.startViewTransition(() => ReactDOM.flushSync(flip));
    } else {
      flip();
    }
  };

  const onLogin = (acct, review = null) => {
    const next = openSession(acct, account?.mode === "local" && acct.mode === "google" ? extra : null);
    const result = MeridielData.writeJson(localStorage, "fa-account", acct);
    if (!result.ok) console.error("Meridiel: account cache could not be saved —", result.error);
    switchSession({ ...next, review });
  };
  const onExplore = () => {
    if (account) setShowPreview(false);
    else onLogin(LOCAL_ACCOUNT);
  };
  const onLogout = () => {
    MeridielAuth.signOut();
    switchSession({});
    try { localStorage.removeItem("fa-account"); } catch (e) {
      console.error("Meridiel: account cache could not be cleared —", e);
    }
  };

  const [link, setLink] = useStateA(null);
  const [extra, setExtra] = useStateA(session.records || []);
  const [syncStatus, setSyncStatus] = useStateA("local");
  const [storageError, setStorageError] = useStateA(false);
  const [retry, setRetry] = useStateA(0);
  const lastSaved = useRefA(session.imported ? null : extra);
  const lastSynced = useRefA(null);
  const pendingSave = useRefA(Promise.resolve());
  const cloudLoaded = useRefA(false);
  const cloudSync = account?.mode === "google" && !!account.sub && MeridielAuth.enabled;
  const drive = useMemoA(() => cloudSync ? MeridielStore.forAccount(account.sub) : null, [account]);

  const statusForSyncError = (e) => {
    console.error("Meridiel: Drive sync failed —", e);
    return e && e.code === "reauth-required" ? "reauth" : "offline";
  };

  useEffectA(() => {
    if (lastSaved.current === extra) return;
    lastSaved.current = extra;
    const result = MeridielData.writeJson(localStorage, session.key, extra);
    setStorageError(!result.ok);
  }, [extra]);

  // Login, reconnect and edits use the same read-merge-save operation.
  // A cloud result is cached locally without queuing it for another upload.
  useEffectA(() => {
    if (!drive || lastSynced.current === extra) return;
    setSyncStatus("syncing");
    let active = true;
    pendingSave.current = pendingSave.current
      .then(() => active && drive.save(extra))
      .then((merged) => {
        if (!active) return;
        cloudLoaded.current = true;
        lastSynced.current = merged;
        setExtra(current => current === extra ? merged : current);
        setSyncStatus("synced");
      })
      .catch((e) => { if (active) setSyncStatus(statusForSyncError(e)); });
    return () => { active = false; };
  }, [extra, drive, retry]);

  const reconnectSync = () => {
    if (!cloudSync) return;
    setSyncStatus("syncing");
    MeridielAuth.signIn(account.sub)
      .then(() => setRetry(n => n + 1))
      .catch(() => setSyncStatus("reauth"));
  };

  // Hydrate every flight so its embedded from/to are always present — an
  // older-schema or partially-synced record with only o/d codes would
  // otherwise crash any panel/stat that reads f.from.country etc.
  const flightsAll = useMemoA(() => {
    const removed = MeridielData.deletedIds(extra);
    const bundled = ALL.filter((f) => !removed.has(f.id));
    return [...bundled, ...MeridielData.activeRecords(extra)]
      .map((f) => ATLAS.hydrateFlight(f));
  }, [extra]);

  const view = useAtlas(flightsAll);
  const [modal, setModal] = useStateA(session.review ? "add" : null);
  const [addTab, setAddTab] = useStateA(session.review ? "scan" : "manual");
  const [drafts, setDrafts] = useStateA(session.review || null);
  const [returnOf, setReturnOf] = useStateA(null);
  const openAdd = (tab = "manual", outbound = null) => {
    setReturnOf(outbound);
    setAddTab(tab);
    setModal("add");
  };
  const [editingFlight, setEditingFlight] = useStateA(null);
  const [present, setPresent] = useStateA(false);
  const [pushToast, toastNode] = UI.useToast();

  const connectGoogle = () => {
    if (!MeridielAuth.enabled) {
      pushToast(t("sync.notConfigured"));
      return;
    }
    setSyncStatus("syncing");
    MeridielAuth.signIn().then((profile) => {
      const name = (profile.name || profile.email || "Explorer").trim();
      onLogin({
        name,
        email: profile.email || "",
        handle: profile.email ? "@" + profile.email.split("@")[0] : "",
        initial: (name[0] || "?").toUpperCase(),
        picture: profile.picture || "",
        mode: "google",
        sub: profile.sub,
      });
      setAcctMenu(false);
    }).catch((error) => {
      console.error("Meridiel: Google connection failed —", error);
      setSyncStatus("local");
      pushToast(t("sync.connectFailed"));
    });
  };

  // Shared by manual add, edit, and CSV import so every path stores the
  // same record shape.
  const flightFields = (form) => {
    const A = ATLAS.AIRPORTS[form.o], B = ATLAS.AIRPORTS[form.d];
    const km = ATLAS.distKm(A, B);
    return {
      date: form.date, o: form.o, d: form.d,
      airline: form.airline || t("add.personal"), craft: form.craft || "—", seat: form.seat || "—",
      flightNo: form.flightNo || "", reg: form.reg || "", notes: form.notes || "",
      from: { code: form.o, ...A }, to: { code: form.d, ...B },
      km, miles: Math.round(km * 0.621371), dur: ATLAS.durMin(km),
      year: +form.date.slice(0, 4),
      updatedAt: Date.now(),
    };
  };

  // The very first flight gets a small celebration: the globe just lit up.
  const celebrateFirst = () => {
    if (!flightsAll.length) setTimeout(() => pushToast(t("add.firstFlight")), 400);
  };

  const addFlight = (form) => {
    const f = { id: MeridielData.createId(), ...flightFields(form) };
    celebrateFirst();
    view.reset();
    setExtra((e) => [...e, f]);
  };

  // One state update for the whole file: either every accepted row lands or
  // (if the tab closes mid-read) none do.
  const importFlights = (forms) => {
    const records = forms.map((form) => ({ id: MeridielData.createId(), ...flightFields(form) }));
    if (!records.length) return;
    celebrateFirst();
    view.reset();
    setExtra((e) => [...e, ...records]);
  };

  const updateFlight = (id, form) => {
    setExtra((e) => e.map((f) => f.id !== id ? f : { ...f, ...flightFields(form) }));
  };

  const deleteFlight = (id) => {
    setExtra((e) => MeridielData.markDeleted(e, id));
    view.setSelectedId(null);
  };

  // dataUrl (a compressed photo) or null to remove — synced to Drive/local
  // cache the same as everything else in `extra`, since it's just a field
  // on the flight object.
  const setFlightPhoto = (id, dataUrl) => {
    setExtra((e) => e.map((f) => (f.id !== id ? f : { ...f, photo: dataUrl || undefined, updatedAt: Date.now() })));
  };

  const toggleFavourite = (id) => {
    setExtra((e) => e.map((f) => f.id === id ? { ...f, fav: !f.fav, updatedAt: Date.now() } : f));
  };

  const startPresent = () => {
    view.setSelectedId(null);
    view.setSpin(!matchMedia("(prefers-reduced-motion: reduce)").matches);
    setAcctMenu(false);
    setPresent(true);
  };
  const openBackup = () => { setAcctMenu(false); setModal("backup"); };
  const restore = (records) => {
    // Commit only when the merged log fits. A failed restore must leave
    // the previous records untouched, including the Drive copy.
    if (!MeridielData.writeJson(localStorage, session.key, records).ok) {
      pushToast(t("backup.quota"));
      return false;
    }
    view.reset();
    setExtra(records);
    setModal(null);
    return true;
  };

  useEffectA(() => {
    const onKey = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented || document.querySelector('dialog[open]')) return;
      if (modal) setModal(null);
      else if (acctMenu) setAcctMenu(false);
      else if (present) setPresent(false);
      else view.setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, acctMenu, present]);

  if (demo) return <UI.SharedAtlas demo Journal={Journal} onBack={() => setDemo(false)} onStart={(legs) => {
    setDemo(false);
    // Signing into a new local journal remounts the session. Carry only the
    // explicitly selected sample drafts across for a second review.
    if (!account && Array.isArray(legs)) return onLogin(LOCAL_ACCOUNT, legs);
    onExplore();
    if (Array.isArray(legs)) { setDrafts(legs); openAdd("scan"); }
  }} />;
  if (!account || showPreview) {
    return <UI.LoginGate preview={preview} returning={!!account} theme={theme} onToggleTheme={toggleTheme} onLogin={onLogin} onDemo={() => setDemo(true)} onExplore={onExplore} onLanguage={changeLocale} />;
  }

  // The local explorer's placeholder identity follows the UI language; a
  // Google account keeps the real name.
  const isLocal = account.mode === "local";
  const displayName = isLocal ? t("account.explorer") : account.name;
  const displayHandle = isLocal ? t("account.localHandle") : account.handle;
  const displayInitial = isLocal ? displayName[0] : (account.initial || account.name[0]);

  const liveStats = present && ATLAS.statsFor(view.flights);
  const presentCountries = present && ATLAS.countryList(view.flights);
  const empty = !flightsAll.length;
  const Workspace = Journal || Panels;
  const syncing = syncStatus === "syncing";

  // A pairing code only links the tab. Never service a journal request
  // until the account is verified and this tab has a durable local copy.
  const accessIssue = storageError ? "storage"
    : !cloudSync || (syncStatus === "synced" && cloudLoaded.current) ? null
    : syncStatus === "local" ? "syncing" : syncStatus;
  const retryAccess = () => {
    if (storageError) {
      setStorageError(!MeridielData.writeJson(localStorage, session.key, extra).ok);
    } else if (accessIssue === "reauth") {
      reconnectSync();
    } else if (accessIssue === "offline") {
      setRetry(n => n + 1);
    }
  };
  return (
    <div className={"app" + (Journal && !present ? " club-book" : "") + (present ? " presenting" : empty ? " is-empty" : "") + (view.selected ? " has-selection" : "")}>
      {link && <UI.LazyTool name="JournalLink" link={link} setLink={setLink} records={extra} storageKey={session.key}
        busy={!!accessIssue || (modal && modal !== "add")} flightFields={flightFields} apply={setExtra} pushToast={pushToast} />}
      {(!Journal || present) && <MapStage view={view} theme={theme} paused={!!modal || acctMenu} present={present} />}
      {present ? (
        /* ---------- PRESENT MODE ---------- */
        <React.Fragment>
          <div className="present-ui present-title">
            <b>{t("present.title", { name: displayName })}</b>
            <small>{ATLAS.sinceOf(view.flights)} — {new Date().getFullYear()}</small>
          </div>

          {/* countries visited so far */}
          <div className="present-ui present-flags">
            <div className="pf-label">{t("present.flags", { count: presentCountries.length })}</div>
            {presentCountries.map((c) => (
              <UI.Flag key={c.country} cc={c.cc} label={c.country} />
            ))}
          </div>

          <div className="present-ui present-stats">
            <div className="ps"><div className="v">{UI.fmtNum(liveStats.miles)}</div><div className="k">{t("stat.miles")}</div></div>
            <div className="ps"><div className="v">{liveStats.countries}</div><div className="k">{t("stat.countries")}</div></div>
            <div className="ps"><div className="v">{liveStats.flights}</div><div className="k">{t("stat.flights")}</div></div>
            <div className="ps"><div className="v">{liveStats.laps}×</div><div className="k">{t("stat.aroundEarth")}</div></div>
          </div>
          <div className="present-exit">
            <button className="icon-btn" onClick={toggleTheme} title={t("theme.toggle")} aria-label={t("theme.toggle")} style={{ marginRight: 8, color: "#F3EAD6", borderColor: "rgba(243,234,214,0.35)" }}>
              {theme === "dark" ? <UI.Icon.sun /> : <UI.Icon.moon />}
            </button>
            <button className="btn btn-solid" onClick={() => setPresent(false)}><UI.Icon.x /> {t("present.exit")}</button>
          </div>
        </React.Fragment>
      ) : (
        /* ---------- NORMAL MODE ---------- */
        <React.Fragment>
          {/* Top bar */}
          <header className="topbar">
            <UI.Brand />
            {link && <button className="ai-signal" onClick={() => openAdd("ai")} aria-label="AI connector">AI {link.linked ? "●" : "…"}</button>}
            <div className="account-control">
              <button
                type="button"
                className="top-owner btn-like"
                onClick={() => setAcctMenu((v) => !v)}
                aria-label={t("account.menu")}
                aria-expanded={acctMenu}
                aria-controls="meridiel-account-menu"
              >
                <span className="avatar">{account.picture ? <img src={account.picture} alt="" referrerPolicy="no-referrer" /> : displayInitial}</span>
                <span className="who">
                  <b>{displayName}</b>
                  <small>{displayHandle}</small>
                </span>
                <UI.Icon.chevron className="caret" />
              </button>
              {acctMenu && (
                <div id="meridiel-account-menu" className="acct-menu paper-tex" onClick={(e) => e.stopPropagation()}>
                  <div className="am-head">
                    <div className="am-av">{account.picture ? <img src={account.picture} alt="" referrerPolicy="no-referrer" /> : displayInitial}</div>
                    <div className="am-id">
                      <b>{displayName}</b>
                      <small>{account.email || displayHandle}</small>
                    </div>
                  </div>
                  {cloudSync ? (
                    <div className={"am-sync am-sync--" + (storageError ? "storage-full" : syncStatus)}>
                      {storageError ? t("sync.storageFullCloud")
                        : syncStatus === "synced" ? t("sync.synced")
                        : syncStatus === "syncing" ? (
                            <React.Fragment>
                              <span className="am-sync-spin" /> {t("sync.syncing")}
                            </React.Fragment>
                          )
                        : syncStatus === "reauth" ? (
                            <button type="button" className="am-sync-reconnect" onClick={reconnectSync}>
                              {t("sync.reconnect")}
                            </button>
                          )
                        : syncStatus === "offline" ? (
                            <button type="button" className="am-sync-reconnect" onClick={reconnectSync}>
                              {t("sync.offline")} · {t("sync.reconnect")}
                            </button>
                          )
                        : t("sync.browser")}
                    </div>
                  ) : (
                    <div className={"am-sync " + (storageError ? "am-sync--storage-full" : "am-sync--local")}>
                      {storageError ? t("sync.storageFullLocal") : t("sync.localOnly")}
                    </div>
                  )}
                  {account.mode === "local" && (
                    <button className="am-item" onClick={connectGoogle}>
                      <UI.Icon.google /> {t("sync.connect")}
                    </button>
                  )}
                  <button className="am-item" onClick={openBackup}>
                    <UI.Icon.download /> {t("menu.backup")}
                  </button>
                  <button className="am-item" onClick={() => { setAcctMenu(false); setModal("share"); }}>
                    <UI.Icon.share /> {t("menu.share")}
                  </button>
                  <button className="am-item" onClick={startPresent}>
                    <UI.Icon.present /> {t("menu.present")}
                  </button>
                  <button className="am-item" onClick={(e) => toggleTheme(e)}>
                    {theme === "dark" ? <UI.Icon.sun /> : <UI.Icon.moon />}
                    {theme === "dark" ? t("theme.light") : t("theme.dark")}
                  </button>
                  <div className="am-lang">
                    <UI.LanguageSelect onChange={changeLocale} />
                  </div>
                  <button className="am-item" onClick={onLogout}>
                    <UI.Icon.logout /> {isLocal ? t("menu.home") : t("menu.signOut")}
                  </button>
                </div>
              )}
            </div>

            <div className="top-actions">
              <button className="icon-btn top-action-secondary" title={t("theme.toggle")} onClick={toggleTheme}>
                {theme === "dark" ? <UI.Icon.sun /> : <UI.Icon.moon />}
              </button>
              {!empty && <button className="icon-btn top-action-secondary" onClick={startPresent} title={t("menu.present")}><UI.Icon.present /></button>}
              {!empty && <button className="btn btn-ghost top-action-secondary" title={t("menu.share")} onClick={() => setModal("share")}><UI.Icon.share /> <span className="btn-label">{t("top.share")}</span></button>}
              <button className="btn btn-accent" title={t("top.addFlight")} aria-label={t("top.addFlight")} onClick={() => openAdd()}><UI.Icon.plus /> <span className="btn-label">{t("top.addFlight")}</span></button>
            </div>
          </header>

          {storageError && <button className="storage-warning" role="alert" onClick={openBackup}>
            {cloudSync ? t("sync.storageFullCloud") : t("sync.storageFullLocal")} · {t("menu.backup")}
          </button>}
          {empty && !Journal ? (
            <section className="onboard-card paper-tex" aria-labelledby="meridiel-onboard-title">
              <div className="onboard-airport" aria-hidden="true">
                <img src="art/tower.png" alt="" /><img src="art/jet.png" alt="" />
              </div>
              <div className="onboard-content">
                <h2 id="meridiel-onboard-title">{t("onboard.title")}</h2>
                <p>{t("onboard.body")}</p>
                <div className="onboard-actions">
                  <button className="btn btn-accent" onClick={() => openAdd()}><UI.Icon.plus /> {t("onboard.manual")}</button>
                  <button className="btn btn-ghost" onClick={() => openAdd("paste")}><UI.Icon.list /> {t("onboard.paste")}</button>
                  <button className="btn btn-ghost" onClick={() => openAdd("import")}><UI.Icon.download /> {t("onboard.csv")}</button>
                </div>
                <button className="backup-link" onClick={openBackup}>{t("menu.backup")}</button>
              </div>
            </section>
          ) : (
            <Workspace view={view} syncing={syncing} onAdd={() => openAdd()}
              {...(Journal && { theme, paused: !!modal || acctMenu, openAdd, openBackup, onDemo: () => { setLink(null); setDemo(true); } })}
              onEdit={(f) => { setEditingFlight(f); setModal("edit"); }}
              onDelete={deleteFlight} onSetPhoto={setFlightPhoto}
              onFav={toggleFavourite} onReturn={(f) => openAdd("manual", f)} />
          )}
        </React.Fragment>
      )}

      {/* click-away for account menu */}
      {acctMenu && <div style={{ position: "fixed", inset: 0, zIndex: 29 }} onClick={() => setAcctMenu(false)} />}

      {/* Modals */}
      {modal === "backup" && <UI.BackupModal records={extra} onRestore={restore} disabled={syncing || (cloudSync && !cloudLoaded.current)}
        onClose={() => setModal(null)} pushToast={pushToast} />}
      {modal === "share" && <UI.ShareModal flights={view.flights} account={{ ...account, name: displayName, handle: displayHandle, shareKey: session.shareKey }} onClose={() => setModal(null)} pushToast={pushToast} />}
      {modal === "add" && (Journal && (addTab === "scan" || addTab === "ai") ?
        <UI.LazyTool name="Reader" access={{link, setLink, issue: accessIssue, retryAccess}} mode={addTab} initial={drafts} existing={flightsAll} syncing={syncing}
          onClose={() => { setDrafts(null); setModal(null); }}
          onSave={importFlights} pushToast={pushToast} /> :
        <UI.AddFlightModal
          onRead={Journal ? () => openAdd("scan") : null}
          onClose={() => setModal(null)}
          onSubmit={addFlight}
          onImport={importFlights}
          existingFlights={flightsAll}
          pushToast={pushToast}
          returnOf={returnOf}
          initialTab={addTab}
          defaultOrigin={flightsAll.length ? ATLAS.homeOf(flightsAll) : ""}
        />
      )}
      {modal === "edit" && editingFlight && (
        <UI.AddFlightModal
          initial={editingFlight}
          existingFlights={flightsAll}
          onClose={() => { setModal(null); setEditingFlight(null); }}
          onSubmit={(form) => updateFlight(editingFlight.id, form)}
          pushToast={pushToast}
        />
      )}

      {toastNode}
    </div>
  );
}

// milifix.com/meridiel/s/<id> (or ?s=<id>) opens someone's shared atlas
// read-only; everything else is the visitor's own atlas.
const sharedId = sharedIdFrom(window.location);
ReactDOM.createRoot(document.getElementById("root")).render(
  sharedId ? <UI.SharedAtlas id={sharedId} /> : <App />
);
