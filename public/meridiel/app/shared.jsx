/* ============================================================
   MERIDIEL — Read-only shared atlas (milifix.com/meridiel/s/<id>)
   A visitor sees someone's globe, log and stats, with nothing to
   edit and no sign-in, plus a way to start their own atlas.
   ============================================================ */
import { UI } from "./ui-registry.js";
import { ATLAS } from "./data.js";
import { t } from "./i18n.js";
import { loadGlobeRuntime } from "./globe-runtime.js";
import { fetchShare, fromSnapshot } from "./share-client.js";

const { useState, useEffect, useLayoutEffect, useMemo } = React;

function loadTheme() {
  try { return localStorage.getItem("fa-theme") || "light"; } catch (e) { return "light"; }
}

function SharedAtlas({ id }) {
  const [state, setState] = useState({ status: "loading" }); // loading | ready | missing | error
  const [attempt, setAttempt] = useState(0);
  const [runtime, setRuntime] = useState(() => (window.Globe && window.gsap ? "ready" : "loading"));
  const [globeReady, setGlobeReady] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [mobileTab, setMobileTab] = useState("globe");
  const theme = loadTheme();

  useLayoutEffect(() => { document.documentElement.setAttribute("data-theme", theme); }, [theme]);

  useEffect(() => {
    let alive = true;
    setState({ status: "loading" });
    fetchShare(id)
      .then((data) => { if (alive) setState({ status: "ready", data }); })
      .catch((error) => { if (alive) setState({ status: error.code === "missing" ? "missing" : "error" }); });
    return () => { alive = false; };
  }, [id, attempt]);

  useEffect(() => {
    if (runtime === "ready") return;
    loadGlobeRuntime().then(() => setRuntime("ready")).catch(() => setRuntime("error"));
  }, []);

  const flights = useMemo(
    () => (state.status === "ready" ? fromSnapshot(state.data, ATLAS) : []),
    [state]
  );
  const name = state.status === "ready" ? state.data.name : "";
  useEffect(() => {
    if (name) document.title = `${t("share.cardAll", { name })} · Meridiel`;
  }, [name]);

  const selected = flights.find((f) => f.id === selectedId) || null;
  const select = (fid) => {
    setSelectedId((cur) => (cur === fid ? null : fid));
    if (window.innerWidth <= 900) setMobileTab("globe");
  };

  if (state.status === "missing" || state.status === "error") {
    return (
      <div className="login-stage">
        <div className="login-card paper-tex shared-notice" role="alert">
          <p className="login-tag">{state.status === "missing" ? t("shared.missing") : t("shared.error")}</p>
          {state.status === "error" && (
            <button type="button" className="gbtn gbtn-secondary" onClick={() => setAttempt((n) => n + 1)}>{t("loader.retry")}</button>
          )}
          <a className="gbtn gbtn-primary" href="/meridiel/">{t("shared.cta")}</a>
        </div>
      </div>
    );
  }

  return (
    <div className="app app--shared">
      <div className="stage">
        {runtime === "ready" && state.status === "ready" && (
          <UI.GlobeView
            flights={flights}
            selectedId={selectedId}
            onSelect={select}
            autoRotate={!selectedId}
            onReady={() => setTimeout(() => setGlobeReady(true), 600)}
            focusFlight={selected}
            theme={theme}
          />
        )}
        {(state.status === "loading" || runtime !== "ready" || !globeReady) && (
          <div className="loader">
            <div style={{ textAlign: "center" }}>
              {runtime === "error"
                ? <div className="lbl">{t("loader.globeError")}</div>
                : <React.Fragment><div className="spin" style={{ margin: "0 auto" }} /><div className="lbl">{t("shared.loading")}</div></React.Fragment>}
            </div>
          </div>
        )}
      </div>

      <header className="topbar">
        <div className="brand">
          <svg className="mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="12" cy="12" r="10" />
            <path d="M2 12h20M12 2c2.6 2.7 4 5.9 4 10s-1.4 7.3-4 10c-2.6-2.7-4-5.9-4-10s1.4-7.3 4-10z" />
          </svg>
          <div className="wordmark">
            <b>{name ? t("share.cardAll", { name }) : "Meridiel"}</b>
            <small>{t("shared.badge")}</small>
          </div>
        </div>
        <div className="top-actions">
          <a className="btn btn-accent" href="/meridiel/" aria-label={t("shared.cta")} title={t("shared.cta")}><UI.Icon.plus /> <span className="btn-label">{t("shared.cta")}</span></a>
        </div>
      </header>

      {state.status === "ready" && (
        <React.Fragment>
          <UI.FlightLog
            flights={flights}
            selectedId={selectedId}
            onSelect={select}
            className={mobileTab === "log" ? "" : "hidden-mobile"}
          />
          {selected ? (
            <UI.FlightDetail
              flight={selected}
              onClose={() => setSelectedId(null)}
              className={mobileTab === "stats" || mobileTab === "globe" ? "" : "hidden-mobile"}
            />
          ) : (
            <UI.StatsRail flights={flights} allFlights={flights} className={mobileTab === "stats" ? "" : "hidden-mobile"} />
          )}
          <div className="mobile-tabs" role="tablist" aria-label={t("tabs.label")}>
            <button role="tab" aria-selected={mobileTab === "log"} className={mobileTab === "log" ? "on" : ""} onClick={() => setMobileTab("log")}>{t("tabs.log")}</button>
            <button role="tab" aria-selected={mobileTab === "globe"} className={mobileTab === "globe" ? "on" : ""} onClick={() => setMobileTab("globe")}>{t("tabs.globe")}</button>
            <button role="tab" aria-selected={mobileTab === "stats"} className={mobileTab === "stats" ? "on" : ""} onClick={() => setMobileTab("stats")}>{t("tabs.stats")}</button>
          </div>
        </React.Fragment>
      )}
    </div>
  );
}
UI.SharedAtlas = SharedAtlas;
