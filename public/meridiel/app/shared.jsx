/* ============================================================
   MERIDIEL — Read-only shared atlas (milifix.com/meridiel/s/<id>)
   A visitor sees someone's globe, log and stats, with nothing to
   edit and no sign-in, plus a way to start their own atlas.
   ============================================================ */
import { loadTheme } from "./theme.js";
import { UI } from "./ui-registry.js";
import { ATLAS } from "./data.js";
import { t } from "./i18n.js";
import { MapStage, Panels, useAtlas } from "./atlas.jsx";
import { fetchShare, fromSnapshot } from "./share-client.js";

const { useState, useEffect, useLayoutEffect, useMemo } = React;

// Sample data is only ever passed to this read-only surface.
function examples() {
  const legs = [
    ["2024-04", "TPE", "NRT", "EVA Air"], ["2024-04", "NRT", "SFO", "ANA"],
    ["2024-05", "SFO", "JFK", "Delta Air Lines"], ["2024-05", "JFK", "LHR", "British Airways"],
    ["2024-06", "LHR", "HKG", "Cathay Pacific"], ["2024-06", "HKG", "TPE", "Cathay Pacific"],
    ["2025-03", "TPE", "ICN", "Korean Air"], ["2025-03", "ICN", "KIX", "Korean Air"],
    ["2025-03", "KIX", "TPE", "China Airlines"], ["2025-09", "TPE", "SIN", "Singapore Airlines"],
    ["2025-09", "SIN", "SYD", "Qantas"], ["2025-10", "SYD", "TPE", "China Airlines"],
  ];
  const point = (code) => ({ code, ...ATLAS.AIRPORTS[code] });
  return { flights: legs.map(([month, o, d, airline]) => ({ month, from: point(o), to: point(d), airline })) };
}

function SharedAtlas({ id, demo, onBack, onStart, Journal }) {
  const [state, setState] = useState(() => demo ? { status: "ready", data: examples() } : { status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const theme = loadTheme();

  useLayoutEffect(() => { document.documentElement.setAttribute("data-theme", theme); }, [theme]);

  useEffect(() => {
    if (demo) return;
    let alive = true;
    setState({ status: "loading" });
    fetchShare(id)
      .then((data) => { if (alive) setState({ status: "ready", data }); })
      .catch((error) => { if (alive) setState({ status: error.code === "missing" ? "missing" : "error" }); });
    return () => { alive = false; };
  }, [id, attempt]);

  const flights = useMemo(
    () => (state.status === "ready" ? fromSnapshot(state.data, ATLAS) : []),
    [state]
  );
  const name = state.status === "ready" ? state.data.name : "";
  useEffect(() => {
    if (name) document.title = `${t("share.cardAll", { name })} · Meridiel`;
  }, [name]);

  const view = useAtlas(flights);
  useEffect(() => {
    const escape = (event) => {
      if (event.key !== "Escape" || document.querySelector('dialog[open]')) return;
      if (view.selected) view.setSelectedId(null);
      else if (demo) onBack();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [view.selected, onBack]);

  if (state.status === "missing" || state.status === "error") {
    return (
      <div className="notice-stage">
        <div className="paper-tex shared-notice" role="alert">
          <p>{state.status === "missing" ? t("shared.missing") : t("shared.error")}</p>
          {state.status === "error" && (
            <button type="button" className="btn btn-ghost" onClick={() => setAttempt((n) => n + 1)}>{t("loader.retry")}</button>
          )}
          <a className="btn btn-accent" href="/meridiel/">{t("shared.cta")}</a>
        </div>
      </div>
    );
  }

  return (
    <div className={"app app--shared" + (Journal ? " club-book" : "") + (view.selected ? " has-selection" : "")}>
      <header className="topbar">
        {demo ? <>
          <button className="icon-btn demo-back" title={t("demo.exit")} onClick={onBack}><UI.Icon.arrow /></button>
          <UI.Brand /><span className="sample-label">{t("demo.name")}</span>
          <button className="btn btn-accent demo-start" onClick={() => onStart()}>{t("demo.start")} <UI.Icon.arrow /></button>
        </> : <>
          <div className="brand">
            <div className="wordmark">
              <b>{name ? t("share.cardAll", { name }) : "Meridiel"}</b>
              <small>{t("shared.badge")}</small>
            </div>
          </div>
          <div className="top-actions">
            <a className="btn btn-accent" href="/meridiel/" aria-label={t("shared.cta")} title={t("shared.cta")}><UI.Icon.plus /> <span className="btn-label">{t("shared.cta")}</span></a>
          </div>
        </>}
      </header>
      {Journal ? <Journal view={view} theme={theme} onStart={onStart} /> : state.status === "ready" ? <>
        <MapStage view={view} theme={theme} />
        <Panels view={view} />
      </> : <div className="loader" role="status">{t("shared.loading")}</div>}
    </div>
  );
}
UI.SharedAtlas = SharedAtlas;
