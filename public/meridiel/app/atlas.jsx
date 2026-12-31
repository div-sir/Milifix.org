/* Shared view state for personal, example and public atlases. */
import { ATLAS } from "./data.js";
import { UI } from "./ui-registry.js";
import { t } from "./i18n.js";
import { defaults, filterLog } from "./journal.js";
import { loadGlobeRuntime } from "./globe-runtime.js";
const { useEffect, useMemo, useState } = React;

export function useAtlas(all) {
  const [filters, setFilters] = useState(defaults);
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState("globe");
  const [spin, setSpin] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const flights = useMemo(() => filterLog(all, filters), [all, filters]);
  const years = useMemo(() => [...new Set(all.map((f) => String(f.year)))].sort().reverse(), [all]);
  const selected = flights.find((f) => f.id === selectedId);
  const filter = (patch) => {
    setSelectedId(null);
    setFilters((prev) => ({ ...prev, ...patch }));
  };
  const select = (id) => {
    setSelectedId((cur) => cur === id ? null : id);
    setSpin(false);
    setTab("globe");
  };
  const reset = () => { filter(defaults); setTab("globe"); };
  const filtered = !!(filters.query || filters.airport || filters.year || filters.fav);
  return { all, flights, filters, years, filtered, filter, select, selected, setSelectedId, spin, setSpin, tab, setTab, reset };
}

export function MapStage({ view, theme, paused, present }) {
  const [engine, setEngine] = useState("loading");
  const [flat, setFlat] = useState(false);
  const [world, setWorld] = useState(null);
  const [phone, setPhone] = useState(() => matchMedia("(max-width: 900px)").matches);
  useEffect(() => {
    const media = matchMedia("(max-width: 900px)");
    const update = () => setPhone(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const covered = phone && view.tab !== "globe" && !present;
  const { flights, selected, spin, setSpin, select, filtered, reset } = view;
  useEffect(() => {
    if (engine !== "loading") return;
    let cancelled = false;
    loadGlobeRuntime()
      .then(() => { if (!cancelled) setEngine("ready"); })
      .catch(() => { if (!cancelled) setEngine("error"); });
    return () => { cancelled = true; };
  }, [engine]);
  const summary = useMemo(() => phone && ATLAS.statsFor(flights), [phone, flights]);
  const fallback = engine === "error";
  const isFlat = flat || fallback;
  const zoom = (factor) => {
    const { altitude } = world.pointOfView();
    world.pointOfView({ altitude: Math.min(5, Math.max(.8, altitude * factor)) }, 250);
  };
  const recenter = () => {
    view.setSelectedId(null);
    world.pointOfView(UI.centerOf(flights), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450);
  };
  const switchMap = () => {
    setWorld(null);
    if (fallback) setEngine("loading");
    setFlat(!isFlat);
  };
  return (
    <div className="stage" inert={covered ? "" : undefined}>
      {phone && !selected && !present && !!flights.length && !filtered && (
        <div className="map-summary">
          <span><b>{summary.flights}</b>{t("stat.flights")}</span>
          <span><b>{UI.fmtNum(summary.miles)}</b>{t("stat.milesFlown")}</span>
          <span><b>{summary.countries}</b>{t("stat.countries")}</span>
        </div>
      )}
      {isFlat ? (
        <div className="flat-map globe-canvas">
          <UI.LazyTool name="FlatMap" flights={selected ? [selected] : flights} theme={theme} />
        </div>
      ) : engine === "ready" && (
        <UI.GlobeView flights={flights} selectedId={selected?.id} onSelect={present ? null : select}
          autoRotate={spin} onReady={(instance) => setWorld(() => instance)} onError={() => setEngine("error")}
          focusFlight={selected} theme={theme} paused={!!paused || covered} />
      )}
      {!isFlat && !world && <div className="loader" role="status"><span className="spin" /></div>}
      {filtered && !present && (
        <button className="filter-status btn" onClick={reset}><UI.Icon.x /> {t("log.clear")} · {flights.length}/{view.all.length}</button>
      )}
      {(!present || fallback) && (
        <div className="map-controls" role="group" aria-label={t("map.view")}>
          {fallback && <span role="status">{t("loader.globeError")}</span>}
          {!isFlat && world && <>
            <button className="icon-btn" title={t("map.in")} onClick={() => zoom(.77)}><UI.Icon.plus /></button>
            <button className="icon-btn" title={t("map.out")} onClick={() => zoom(1.3)}><UI.Icon.minus /></button>
            <button className="icon-btn" title={t("map.reset")} onClick={recenter}><UI.Icon.reset /></button>
            <button className="icon-btn" title={spin ? t("top.pauseSpin") : t("top.resumeSpin")} onClick={() => setSpin(!spin)}>
              {spin ? <UI.Icon.pause /> : <UI.Icon.play />}
            </button>
          </>}
          <button className="icon-btn" onClick={switchMap}>{fallback ? t("loader.retry") : isFlat ? "3D" : "2D"}</button>
        </div>
      )}
    </div>
  );
}

export function Panels({ view, syncing, onAdd, ...detail }) {
  const { flights, selected, setSelectedId, tab, setTab, select } = view;
  const tabs = [["log", t("tabs.log"), UI.Icon.list], ["globe", t("tabs.globe"), UI.Icon.globe], ["stats", t("tabs.stats"), UI.Icon.bars]];
  return (
    <>
      <UI.FlightLog view={view} syncing={syncing} onAddFlight={onAdd} className={tab === "log" ? "" : "hidden-mobile"} />
      {selected ?
        <UI.FlightDetail key={selected.id} flight={selected} onClose={() => setSelectedId(null)}
          syncing={syncing} className="detail" {...detail} />
        : <UI.StatsRail flights={flights} onSelect={select}
            className={tab === "stats" ? "" : "hidden-mobile"} />}
      <div className="mobile-tabs" role="tablist" aria-label={t("tabs.label")}>
        {tabs.map(([id, label, Icon]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""}
            onClick={() => { setSelectedId(null); setTab(id); }}><Icon /> {label}</button>
        ))}
      </div>
    </>
  );
}
