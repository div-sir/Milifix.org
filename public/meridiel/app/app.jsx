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
function loadAccount() {
  return MeridielData.readJson(localStorage, "fa-account", null);
}
function loadFlights() {
  const value = MeridielData.readJson(localStorage, "fa-flights", []);
  return Array.isArray(value) ? value : [];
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
  const [account, setAccount] = useStateA(loadAccount);
  const [theme, setTheme] = useStateA(loadTheme);
  const [acctMenu, setAcctMenu] = useStateA(false);
  const [demo, setDemo] = useStateA(() => !!Journal && new URLSearchParams(location.search).get("demo") === "1");
  const [showPreview, setShowPreview] = useStateA(!!preview);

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

  const onLogin = (acct) => {
    setShowPreview(false);
    setAccount(acct);
    const result = MeridielData.writeJson(localStorage, "fa-account", acct);
    if (!result.ok) console.error("Meridiel: account cache could not be saved —", result.error);
  };
  const onExplore = () => {
    if (account) setShowPreview(false);
    else onLogin(LOCAL_ACCOUNT);
  };
  const onLogout = () => {
    MeridielAuth.signOut();
    view.reset();
    setSyncStatus("local");
    setAccount(null);
    setAcctMenu(false);
    cloudLoaded.current = false;
    try { localStorage.removeItem("fa-account"); } catch (e) {
      console.error("Meridiel: account cache could not be cleared —", e);
    }
  };

  /* ---- flights (cached in this browser + synced to Google Drive) ---- */
  const [extra, setExtra] = useStateA(loadFlights);   // user-added flights
  const [syncStatus, setSyncStatus] = useStateA("local"); // local | syncing | synced | offline | reauth | storage-full
  const [storageError, setStorageError] = useStateA(false);
  const lastSaved = useRefA(extra);
  const pendingSave = useRefA(Promise.resolve());
  const cloudLoaded = useRefA(false);
  const cloudSync = !!(account && account.mode !== "local" && MeridielAuth.enabled && MeridielStore);

  // A failed *silent* refresh (browser blocking the hidden iframe GIS needs,
  // third-party cookies off, etc.) is tagged "reauth-required" by store.js —
  // that's not "offline", it just needs one more click, so it gets its own
  // status instead of being lumped in with a real network failure.
  const statusForSyncError = (e) => {
    console.error("Meridiel: Drive sync failed —", e);
    return e && e.code === "reauth-required" ? "reauth" : "offline";
  };

  // On sign-in, pull the atlas from Drive (or seed the cloud with local data).
  useEffectA(() => {
    if (!account || !cloudSync) return;
    let cancelled = false;
    setSyncStatus("syncing");
    MeridielStore.load().then((data) => {
      if (cancelled) return;
      if (data !== null && !Array.isArray(data)) throw new Error("invalid drive data");
      cloudLoaded.current = true;
      setExtra((local) => MeridielData.mergeByFlightId(local, data || []));
    }).catch((e) => { if (!cancelled) setSyncStatus(statusForSyncError(e)); });
    return () => { cancelled = true; };
  }, [account]);

  // Never rewrite storage on the welcome page or demo. Only save after an
  // actual change or a successful Drive pull (including an empty Drive).
  useEffectA(() => {
    if (lastSaved.current === extra) return;
    lastSaved.current = extra;
    const localResult = MeridielData.writeJson(localStorage, "fa-flights", extra);
    if (!localResult.ok) {
      console.error("Meridiel: local flight save failed —", localResult.error);
      setStorageError(true);
    } else setStorageError(false);
    if (!cloudLoaded.current || !cloudSync) return;
    setSyncStatus("syncing");
    let active = true;
    // Queue writes from the current page. If another change overtakes a
    // queued snapshot, only the latest one needs to reach Drive.
    pendingSave.current = pendingSave.current
      .then(() => active && MeridielStore.save(extra))
      .then(() => { if (active) setSyncStatus("synced"); })
      .catch((e) => { if (active) setSyncStatus(statusForSyncError(e)); });
    return () => { active = false; };
  }, [extra, account]);

  // Manual reconnect: an interactive sign-in works even when the browser
  // blocks the silent refresh, since it's a real user gesture, not a hidden
  // iframe. Re-runs the same pull-from-Drive flow afterwards.
  const reconnectSync = () => {
    if (!cloudSync) return;
    setSyncStatus("syncing");
    MeridielAuth.signIn()
      .then(() => MeridielStore.load())
      .then((data) => {
        if (data !== null && !Array.isArray(data)) throw new Error("invalid drive data");
        cloudLoaded.current = true;
        setExtra((local) => MeridielData.mergeByFlightId(local, data || []));
      })
      .catch((e) => setSyncStatus(statusForSyncError(e)));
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
  const [modal, setModal] = useStateA(null);
  const [addTab, setAddTab] = useStateA("manual");
  const [drafts, setDrafts] = useStateA(null);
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
      });
      setAcctMenu(false);
      pushToast(t("sync.connected"));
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
    if (!MeridielData.writeJson(localStorage, "fa-flights", records).ok) {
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

  return (
    <div className={"app" + (Journal && !present ? " club-book" : "") + (present ? " presenting" : empty ? " is-empty" : "") + (view.selected ? " has-selection" : "")}>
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
              {...(Journal && { theme, paused: !!modal || acctMenu, openAdd, openBackup, onDemo: () => setDemo(true) })}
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
      {modal === "share" && <UI.ShareModal flights={view.flights} account={isLocal ? { name: displayName, handle: displayHandle } : account} onClose={() => setModal(null)} pushToast={pushToast} />}
      {modal === "add" && (Journal && (addTab === "scan" || addTab === "ai") ?
        <UI.LazyTool name="Reader" mode={addTab} initial={drafts} existing={flightsAll} syncing={syncing}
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
