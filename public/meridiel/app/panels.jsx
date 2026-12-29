/* ============================================================
   MERIDIEL — Panels: Log, Rail (stats+flags), Detail, Timeline
   ============================================================ */
import { UI } from "./ui-registry.js";
import { ATLAS } from "./data.js";
import { defaults, highlights } from "./journal.js";
import { t } from "./i18n.js";
import { ALLIANCES_CHECKED, allianceSummary, alliancePageUrl } from "./alliances.js";

const { useMemo: useMemoP } = React;

/* ---------- Flight Log (left) ---------- */
function FlightLog({ view, onAddFlight, syncing, className }) {
  const { flights, selected, select, filters, filter, years } = view;
  const active = React.useRef(null);
  React.useEffect(() => {
    active.current?.scrollIntoView({ block: "nearest" });
  }, [selected?.id]);
  return (
    <section className={"panel log paper-tex " + className}>
      <div className="panel-head">
        <h3>{t("log.title")}</h3>
        <span className="count" aria-live="polite">{t("log.count", { count: UI.fmtNum(flights.length) })}</span>
      </div>
      <div className="log-filters">
        <label className="log-search"><UI.Icon.search />
          <input type="search" aria-label={t("log.search")} placeholder={t("log.search")}
            value={filters.query} onChange={(e) => filter({ query: e.target.value })} />
        </label>
        <select aria-label={t("log.year")} value={filters.year} onChange={(e) => filter({ year: e.target.value })}>
          <option value="">{t("log.all")}</option>
          {years.map((year) => <option key={year}>{year}</option>)}
        </select>
        <select aria-label={t("log.sort")} value={filters.sort} onChange={(e) => filter({ sort: e.target.value })}>
          <option value="new">{t("log.new")}</option>
          <option value="old">{t("log.old")}</option>
          <option value="far">{t("log.far")}</option>
        </select>
        {onAddFlight && (
          <button className="icon-btn" title={t("log.fav")} aria-pressed={filters.fav} onClick={() => filter({ fav: !filters.fav })}>
            <UI.Icon.star fill={filters.fav ? "currentColor" : "none"} />
          </button>
        )}
      </div>
      <div className="log-list">
        {!flights.length && <div className="log-empty">
          <p>{t("log.none")}</p>
          <button className="btn btn-ghost" onClick={() => filter(defaults)}>{t("log.clear")}</button>
        </div>}
        {flights.map((f) => (
          <button key={f.id} className={"log-row" + (f === selected ? " active" : "")}
            aria-pressed={f === selected} ref={f === selected ? active : null} onClick={() => select(f.id)}>
            <span className="lr-route">
              {f.from.code} <UI.Icon.planeFill className="arrow" /> {f.to.code}
              {f.fav && <UI.Icon.star fill="currentColor" className="lr-fav" />}
            </span>
            <time className="lr-date" dateTime={f.date}>{UI.fmtDate(f.date)}</time>
            <span className="lr-sub">{[f.flightNo, f.airline].filter(Boolean).join(" · ")}</span>
            <span className="lr-miles">{UI.fmtNum(f.miles)} {t("unit.mi")}</span>
          </button>
        ))}
        {onAddFlight && <button className="log-add-hint" onClick={onAddFlight} disabled={syncing}>
          <UI.Icon.plus /> {t("log.next")}
        </button>}
      </div>
    </section>
  );
}
UI.FlightLog = FlightLog;

/* ---------- Alliances: where the segments (and miles) went ---------- */
function AllianceBreakdown({ flights }) {
  const sum = useMemoP(() => allianceSummary(flights, ATLAS.AIRLINE_CODES), [flights]);
  if (!sum.rows.length) return null;
  const unsorted = sum.other + sum.unknown;
  return (
    <>
      <div className="section-label">{t("alliance.title")}</div>
      <ul className="alliance-list">
        {sum.rows.map((r) => {
          const pct = Math.round(r.share * 100);
          return (
            <li key={r.id} className={"alliance-row alliance-" + r.id}>
              <div className="alliance-head">
                <span className="alliance-name">{r.name}</span>
                <span className="alliance-meta">
                  {t("alliance.segments", { count: UI.fmtNum(r.segments) })} · {UI.fmtNum(r.miles)} {t("unit.mi")}
                </span>
              </div>
              <div className="alliance-bar" role="img" aria-label={t("alliance.share", { pct })}>
                <i style={{ width: Math.max(2, pct) + "%" }} />
              </div>
              <div className="alliance-foot">
                <span>{t("alliance.share", { pct })}</span>
                <a href={alliancePageUrl(r)} target="_blank" rel="noopener">{t("alliance.more")} ↗</a>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="alliance-note">
        {unsorted > 0 && <>{t("alliance.unsorted", { count: UI.fmtNum(unsorted) })}<br /></>}
        {t("alliance.checked", { date: ALLIANCES_CHECKED })}
      </p>
    </>
  );
}

/* ---------- Stats + Flag wall (right rail) ---------- */
function StatsRail({ flights, onSelect, className }) {
  const s = useMemoP(() => ATLAS.statsFor(flights), [flights]);
  const { longest, busiest } = useMemoP(() => highlights(flights), [flights]);
  const countries = useMemoP(() => ATLAS.countryList(flights), [flights]);
  return (
    <section className={"panel rail paper-tex " + (className || "")}>
      <div className="panel-head">
        <h3>{t("rail.title")}</h3>
        {!!flights.length && <span className="count">{t("rail.since", { year: ATLAS.sinceOf(flights) })}</span>}
      </div>
      <div className="panel-body">
        <div className="stat-grid">
          <div className="stat">
            <span className="v"><UI.StatNum value={s.miles} /></span>
            <span className="k">{t("stat.milesFlown")}</span>
          </div>
          <div className="stat">
            <span className="v"><UI.StatNum value={s.hours} /><small> {t("stat.hrs")}</small></span>
            <span className="k">{t("stat.inAir")}</span>
          </div>
          <div className="stat">
            <span className="v"><UI.StatNum value={s.countries} /></span>
            <span className="k">{t("stat.countries")}</span>
          </div>
          <div className="stat">
            <span className="v"><UI.StatNum value={s.airports} /></span>
            <span className="k">{t("stat.airports")}</span>
          </div>
          <div className="stat wide">
            <div>
              <span className="v"><UI.StatNum value={s.flights} /></span>
              <span className="k">{t("stat.segmentsLogged")}</span>
            </div>
            <div style={{ textAlign: "right" }}>
              <span className="v"><UI.StatNum value={s.laps} decimals={1} /></span>
              <span className="k">{t("stat.aroundEarthSuffix")}</span>
            </div>
          </div>
        </div>

        {longest && <>
          <div className="section-label">{t("rail.long")}</div>
          <button className="longest" onClick={() => onSelect(longest.id)}>
            <span>{longest.o} → {longest.d}</span>
            <small>{UI.fmtNum(longest.km)} {t("unit.km")}</small>
            <UI.Icon.arrow />
          </button>
          <div className="section-label">{t("rail.frequent")}</div>
          {busiest.map((p) => (
            <div className="airport-bar" key={p.code}>
              <b>{p.code}</b><span>{p.city}</span>
              <i><i style={{ width: (100 * p.visits / busiest[0].visits) + "%" }} /></i>
              <small>{UI.fmtNum(p.visits)}</small>
            </div>
          ))}
        </>}

        <div className="section-label">{t("rail.passport", { count: countries.length })}</div>
        <div className="flagwall">
          {countries.map((c) => (
            <span className="country" key={c.country}><UI.Flag cc={c.cc} label={c.country} size={22} />{c.country}</span>
          ))}
        </div>
        <AllianceBreakdown flights={flights} />
      </div>
    </section>
  );
}
UI.StatsRail = StatsRail;

/* ---------- Flight Detail (replaces rail when a flight is picked) ---------- */
function FlightDetail({ flight, onClose, onEdit, onDelete, onSetPhoto, onFav, onReturn, syncing, className }) {
  if (!flight) return null;
  const f = flight;
  const remove = () => {
    if (window.confirm(t("detail.confirmDelete", { from: f.from.code, to: f.to.code }))) {
      onDelete(f.id);
    }
  };
  return (
    <section className={"panel rail " + (className || "")} style={{ background: "var(--paper)" }}>
      <div className="panel-head" style={{ background: "var(--paper-3)" }}>
        <h3>{t("detail.title")}</h3>
        <div style={{ display: "flex", gap: 6 }}>
          {onFav && <button className="icon-btn icon-btn-sm" aria-pressed={!!f.fav} title={t("detail.favourite")}
            disabled={syncing} onClick={() => onFav(f.id)}><UI.Icon.star fill={f.fav ? "currentColor" : "none"} /></button>}
          {/* A shared (read-only) atlas passes no edit handlers. */}
          {onEdit && (
            <button className="icon-btn icon-btn-sm" onClick={() => onEdit(f)} title={t("detail.edit")} aria-label={t("detail.edit")} disabled={syncing}>
              <UI.Icon.edit />
            </button>
          )}
          {onDelete && (
            <button className="icon-btn icon-btn-sm" onClick={remove} title={t("detail.delete")} aria-label={t("detail.delete")} disabled={syncing}>
              <UI.Icon.trash />
            </button>
          )}
          <button className="icon-btn icon-btn-sm" onClick={onClose} title={t("common.close")} aria-label={t("common.close")}>
            <UI.Icon.x />
          </button>
        </div>
      </div>
      <div className="panel-body">
        <div className="detail-hero">
          <div className="detail-route">
            <div className="detail-ap">
              <span className="code" role="img" aria-label={f.from.code}>{Array.from(f.from.code, (letter, i) => <b key={i}>{letter}</b>)}</span>
              <span className="city">{f.from.city}</span>
            </div>
            <div className="detail-mid">
              <span className="plane"><UI.Icon.planeFill /></span>
              <span className="line" />
              <span style={{ fontFamily: "var(--mono)", fontSize: 10 }}>{UI.fmtNum(f.miles)} {t("unit.mi")}</span>
            </div>
            <div className="detail-ap to">
              <span className="code" role="img" aria-label={f.to.code}>{Array.from(f.to.code, (letter, i) => <b key={i}>{letter}</b>)}</span>
              <span className="city">{f.to.city}</span>
            </div>
          </div>
        </div>

        {onReturn && <button className="btn btn-ghost return-btn" disabled={syncing} onClick={() => onReturn(f)}>
          <UI.Icon.swap /> {t("detail.return")}
        </button>}
        {onSetPhoto && (
          <figure className="detail-photo">
            <UI.ImageSlotMaybe flight={f} onSetPhoto={onSetPhoto} disabled={syncing} />
          </figure>
        )}

        <div className="detail-rows">
          <div className="drow"><span className="k">{t("detail.date")}</span><span className="vv">{UI.fmtDate(f.date)}</span></div>
          <div className="drow"><span className="k">{t("detail.airline")}</span><span className="vv">{f.airline}</span></div>
          {f.flightNo && <div className="drow"><span className="k">{t("detail.flight")}</span><span className="vv">{f.flightNo}</span></div>}
          <div className="drow"><span className="k">{t("detail.aircraft")}</span><span className="vv">{f.craft}</span></div>
          {f.reg && <div className="drow"><span className="k">{t("detail.registration")}</span><span className="vv">{f.reg}</span></div>}
          <div className="drow"><span className="k">{t("detail.flightTime")}</span><span className="vv">{UI.fmtDur(f.dur)}</span></div>
          <div className="drow"><span className="k">{t("detail.distance")}</span><span className="vv">{UI.fmtNum(f.km)} {t("unit.km")} · {UI.fmtNum(f.miles)} {t("unit.mi")}</span></div>
          <div className="drow"><span className="k">{t("detail.seat")}</span><span className="vv">{f.seat}</span></div>
          <div className="drow">
            <span className="k">{t("detail.route")}</span>
            <span className="vv" style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <UI.Flag cc={f.from.cc} size={20} /> → <UI.Flag cc={f.to.cc} size={20} />
            </span>
          </div>
        </div>
        {f.notes && <div className="detail-notes">{f.notes}</div>}
      </div>
    </section>
  );
}
UI.FlightDetail = FlightDetail;

/* Resize + compress a picked image client-side (no upload, no server) so a
   photo stays small enough to live comfortably inside the synced flight
   JSON (Drive appData + localStorage), however many flights get one. */
function compressImageFile(file, maxDim, quality) {
  maxDim = maxDim || 1280; quality = quality || 0.72;
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode failed"));
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          const scale = maxDim / Math.max(w, h);
          w = Math.round(w * scale); h = Math.round(h * scale);
        }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* Photo slot: click to add, or shows the photo with change/remove controls.
   Fully client-side — the compressed image is just a field on the flight,
   so it rides along with everything else that syncs to Drive/localStorage. */
function ImageSlotMaybe({ flight, onSetPhoto, disabled }) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const inputRef = React.useRef(null);

  const pick = () => inputRef.current && inputRef.current.click();

  const onFile = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    setBusy(true);
    compressImageFile(file)
      .then((dataUrl) => onSetPhoto(flight.id, dataUrl))
      .catch(() => setError(t("photo.readError")))
      .finally(() => setBusy(false));
  };

  const remove = (e) => {
    e.stopPropagation();
    onSetPhoto(flight.id, null);
  };

  if (flight.photo) {
    return (
      <React.Fragment>
        <img className="detail-photo-img" src={flight.photo} alt="" />
        <div className="detail-photo-tools">
          <button type="button" className="icon-btn icon-btn-sm" title={t("photo.change")} aria-label={t("photo.change")} onClick={pick} disabled={disabled}>
            <UI.Icon.edit />
          </button>
          <button type="button" className="icon-btn icon-btn-sm" title={t("photo.remove")} aria-label={t("photo.remove")} onClick={remove} disabled={disabled}>
            <UI.Icon.trash />
          </button>
        </div>
        <input ref={inputRef} type="file" accept="image/*" hidden onChange={onFile} />
      </React.Fragment>
    );
  }

  return (
    <button type="button" className="detail-photo-add" onClick={pick} disabled={busy || disabled}>
      <UI.Icon.plus />
      <span>{busy ? t("photo.processing") : error || t("photo.add", { city: flight.to.city })}</span>
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={onFile} />
    </button>
  );
}
UI.ImageSlotMaybe = ImageSlotMaybe;
