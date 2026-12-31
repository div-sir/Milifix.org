/* ============================================================
   MERIDIEL — Modals: Share card, Add flight, Present overlay
   ============================================================ */
import { localDate } from "./journal.js";
import { flightKey, normalizeDate } from "./flight-utils.js";
import { UI } from "./ui-registry.js";
import { ATLAS } from "./data.js";
import { addMessages, t, getLocale, intlLocale } from "./i18n.js";
import { AIRPORT_ALIASES } from "./airport-aliases.js";
import { loadTools, peekTools } from "./tools-loader.js";
import { COUNTRIES_URL } from "./globe.jsx";


/* ---------- On-demand tools (import panels, share studio) ----------
   They live in compiled/tools.bundle.js; this wrapper loads it the first
   time one is shown and then renders the requested component. */
import { MapStage } from "./atlas.jsx";
import { wordmark } from "./pixel-type.js";
const toolDeps = () => ({ UI, t, getLocale, intlLocale, addMessages, ATLAS, MapStage, wordmark, localDate, landUrl: COUNTRIES_URL });

function LazyTool({ name, ...props }) {
  const [tools, setTools] = React.useState(peekTools);
  const [failed, setFailed] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);
  React.useEffect(() => {
    if (tools) return undefined;
    let alive = true;
    setFailed(false);
    loadTools(toolDeps())
      .then((loaded) => { if (alive) setTools(loaded); })
      .catch((error) => {
        console.error("Meridiel: tools failed to load —", error);
        if (alive) setFailed(true);
      });
    return () => { alive = false; };
  }, [attempt]);
  if (failed) {
    return (
      <div className="tool-loading">
        <p className="import-error" role="alert">{t("tools.failed")}</p>
        <button type="button" className="btn btn-ghost" onClick={() => setAttempt((n) => n + 1)}>{t("loader.retry")}</button>
      </div>
    );
  }
  if (!tools) return <div className="tool-loading" role="status"><span className="spin spin-sm" /> {t("tools.loading")}</div>;
  const Tool = tools[name];
  return <Tool {...props} />;
}

UI.LazyTool = LazyTool;

UI.BackupModal = function BackupModal({ onClose, ...props }) {
  const ref = React.useRef(null);
  UI.useDialog(ref);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal paper-tex" ref={ref} tabIndex={-1} role="dialog" aria-modal="true"
        aria-labelledby="backup-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 id="backup-title">{t("menu.backup")}</h2>
          <button className="icon-btn" onClick={onClose} aria-label={t("common.close")}><UI.Icon.x /></button>
        </div>
        <div className="modal-body"><LazyTool name="BackupPanel" {...props} /></div>
      </div>
    </div>
  );
};

/* ---------- Share modal ---------- */
function ShareModal({ flights, account, onClose, pushToast }) {
  const dialogRef = React.useRef(null);
  UI.useDialog(dialogRef);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal paper-tex share-modal" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="meridiel-share-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 id="meridiel-share-title">{t("share.title")}</h2>
          <button className="icon-btn" onClick={onClose} style={{ width: 32, height: 32 }} title={t("common.close")} aria-label={t("common.close")}><UI.Icon.x /></button>
        </div>
        <div className="modal-body">
          <LazyTool name="ShareStudio" flights={flights} account={account} pushToast={pushToast} />
        </div>
      </div>
    </div>
  );
}
UI.ShareModal = ShareModal;

/* ---------- Add / Edit Flight modal ----------
   Pass `initial` (an existing flight) to edit it in place; omit it to add a new one. */

// The OpenFlights merge can add thousands of airports/airlines at runtime, so
// rebuilding lowercase "haystacks" for the whole dataset on every keystroke
// gets expensive. Cache an index per dataset and only rebuild it once the
// dataset's size actually changes (i.e. once, right after the async merge
// lands) rather than on every render/keystroke.
let airportIndexCache = null, airportIndexSize = -1;
function airportIndex() {
  const codes = Object.keys(ATLAS.AIRPORTS);
  if (airportIndexCache && airportIndexSize === codes.length) return airportIndexCache;
  airportIndexCache = codes.map((code) => {
    const a = ATLAS.AIRPORTS[code];
    return { code, codeLower: code.toLowerCase(), hay: `${code} ${a.city} ${a.name} ${a.country} ${AIRPORT_ALIASES[code] || ""}`.toLowerCase() };
  });
  airportIndexSize = codes.length;
  return airportIndexCache;
}

let airlineIndexCache = null, airlineIndexSize = -1;
function airlineIndex() {
  const list = ATLAS.AIRLINES;
  if (airlineIndexCache && airlineIndexSize === list.length) return airlineIndexCache;
  airlineIndexCache = list.map((a) => ({ a, codeLower: a.code.toLowerCase(), nameLower: a.name.toLowerCase() }));
  airlineIndexSize = list.length;
  return airlineIndexCache;
}

// Airport suggestions: match the code prefix or a substring of city/name/country.
function searchAirports(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const starts = [], contains = [];
  airportIndex().forEach((entry) => {
    if (entry.codeLower.startsWith(q)) starts.push(entry.code);
    else if (entry.hay.includes(q)) contains.push(entry.code);
  });
  return [...starts, ...contains].slice(0, 8).map((code) => {
    const a = ATLAS.AIRPORTS[code];
    return { key: code, primary: `${code} — ${a.city}`, secondary: a.country, commit: code };
  });
}

// Airline suggestions: match a 2–3 letter IATA code, or a substring of the name.
// Selecting one fills the airline's real name; free typing is still allowed.
function searchAirlines(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const byCode = [], byName = [];
  airlineIndex().forEach((entry) => {
    if (entry.codeLower.startsWith(q)) byCode.push(entry.a);
    else if (entry.nameLower.includes(q)) byName.push(entry.a);
  });
  return [...byCode, ...byName].slice(0, 8).map((a) => (
    { key: a.code, primary: a.name, secondary: a.code, commit: a.name }
  ));
}

function AddFlightModal({ onClose, onSubmit, onImport, existingFlights, pushToast, initial, initialTab, defaultOrigin, returnOf, onRead }) {
  const dialogRef = React.useRef(null);
  UI.useDialog(dialogRef);
  const isEdit = !!initial;
  const [tab, setTab] = React.useState(initialTab || "manual");
  const [, setReferenceDataVersion] = React.useState(0);
  React.useEffect(() => {
    let cancelled = false;
    ATLAS.loadReferenceData().then(() => {
      if (!cancelled) setReferenceDataVersion((version) => version + 1);
    });
    return () => { cancelled = true; };
  }, []);
  const [form, setForm] = React.useState(() => (
    initial
      ? {
          o: initial.o, d: initial.d, date: initial.date, airline: initial.airline, craft: initial.craft, seat: initial.seat,
          flightNo: initial.flightNo || "", reg: initial.reg || "", notes: initial.notes || "",
        }
      : {
          o: returnOf?.d || defaultOrigin || "", d: returnOf?.o || "",
          date: returnOf?.date || localDate(), airline: returnOf?.airline || "",
          craft: "", seat: "", flightNo: "", reg: "", notes: "",
        }
  ));
  // Only route and date are needed; the rest waits behind "More details",
  // which opens by itself when editing a flight that already has them.
  const filled = (v) => !!v && v !== "—";
  const [showAdvanced, setShowAdvanced] = React.useState(
    !!(initial && [initial.craft, initial.seat, initial.reg, initial.notes].some(filled))
  );
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setVal = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const dateRef = React.useRef(null);
  const openDatePicker = () => {
    try { dateRef.current.showPicker(); } catch (e) { dateRef.current.focus(); }
  };

  const route = form.o !== form.d && ATLAS.AIRPORTS[form.o] && ATLAS.AIRPORTS[form.d]
    ? ATLAS.distKm(ATLAS.AIRPORTS[form.o], ATLAS.AIRPORTS[form.d]) : null;

  const submit = () => {
    if (!ATLAS.AIRPORTS[form.o] || !ATLAS.AIRPORTS[form.d]) { pushToast(t("add.invalidAirport")); return; }
    if (form.o === form.d) { pushToast(t("add.sameAirport")); return; }
    if (!normalizeDate(form.date)) { pushToast(t("add.dateRequired")); return; }
    const key = flightKey(form);
    if (existingFlights.some((f) => f.id !== initial?.id && flightKey(f) === key)) {
      pushToast(t("add.duplicate"));
      return;
    }
    onSubmit({ ...form, flightNo: form.flightNo.trim().toUpperCase() });
    pushToast(isEdit ? t("add.updated") : t("add.added"));
    onClose();
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal paper-tex" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="meridiel-flight-title" onClick={(e) => e.stopPropagation()} style={{ width: "min(520px, 94vw)" }}>
        <div className="modal-head">
          <h2 id="meridiel-flight-title">{isEdit ? t("add.titleEdit") : t("add.titleAdd")}</h2>
          <button className="icon-btn" onClick={onClose} style={{ width: 32, height: 32 }} title={t("common.close")} aria-label={t("common.close")}><UI.Icon.x /></button>
        </div>
        <div className="modal-body">
          {onRead && !returnOf && tab === "manual" && <LazyTool name="ReaderButton" onClick={onRead} />}
          {!isEdit && (
            <div className="tab-row">
              <button className={tab === "manual" ? "on" : ""} aria-pressed={tab === "manual"} onClick={() => setTab("manual")}>{t("add.tabManual")}</button>
              <button className={tab === "paste" ? "on" : ""} aria-pressed={tab === "paste"} onClick={() => setTab("paste")}>{t("add.tabPaste")}</button>
              <button className={tab === "import" ? "on" : ""} aria-pressed={tab === "import"} onClick={() => setTab("import")}>{t("add.tabImport")}</button>
            </div>
          )}

          {(isEdit || tab === "manual") && (
            <div className="tab-panel">
              <div className="field-row route-row">
                <div className="field">
                  <label htmlFor="flight-from">{t("add.from")}</label>
                  <UI.SuggestField id="flight-from"
                    value={form.o}
                    onCommit={setVal("o")}
                    getDisplay={(code) => (ATLAS.AIRPORTS[code] ? `${code} — ${ATLAS.AIRPORTS[code].city}` : code)}
                    search={searchAirports}
                    placeholder={t("add.airportPlaceholder")}
                  />
                </div>
                <button type="button" className="icon-btn" title={t("add.swap")}
                  onClick={() => setForm((v) => ({ ...v, o: v.d, d: v.o }))}><UI.Icon.swap /></button>
                <div className="field">
                  <label htmlFor="flight-to">{t("add.to")}</label>
                  <UI.SuggestField id="flight-to"
                    value={form.d}
                    onCommit={setVal("d")}
                    getDisplay={(code) => (ATLAS.AIRPORTS[code] ? `${code} — ${ATLAS.AIRPORTS[code].city}` : code)}
                    search={searchAirports}
                    placeholder={t("add.airportPlaceholder")}
                  />
                </div>
              </div>
              {route != null && <p className="route-info" role="status">
                {UI.fmtNum(route)} {t("unit.km")} · {t("add.route")} {UI.fmtDur(ATLAS.durMin(route))}
              </p>}
              <div className="field field-date" onClick={openDatePicker}>
                <label>{t("add.date")}</label>
                <input ref={dateRef} aria-label={t("add.date")} type="date" required min="1900-01-01" value={form.date} onChange={set("date")} />
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="flight-airline">{t("add.airline")}</label>
                  <UI.SuggestField id="flight-airline"
                    value={form.airline}
                    onCommit={setVal("airline")}
                    getDisplay={(v) => v}
                    search={searchAirlines}
                    placeholder={t("add.airlinePlaceholder")}
                    allowFreeText
                  />
                </div>
                <div className="field">
                  <label htmlFor="flight-flightNo">{t("add.flightNo")}</label>
                  <input id="flight-flightNo" placeholder={t("add.flightNoPlaceholder")} value={form.flightNo} onChange={set("flightNo")} />
                </div>
              </div>

              <button type="button" className="advanced-toggle" aria-expanded={showAdvanced} onClick={() => setShowAdvanced((v) => !v)}>
                <UI.Icon.chevron className={"advanced-toggle-chev" + (showAdvanced ? " open" : "")} />
                {t("add.advanced")}
              </button>
              <div className={"advanced-collapse" + (showAdvanced ? " open" : "")}>
                <div className="advanced-collapse-inner">
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor="flight-aircraft">{t("add.aircraft")}</label>
                      <input id="flight-aircraft" placeholder={t("add.aircraftPlaceholder")} value={form.craft} onChange={set("craft")} tabIndex={showAdvanced ? 0 : -1} />
                    </div>
                    <div className="field">
                      <label htmlFor="flight-seat">{t("add.seat")}</label>
                      <input id="flight-seat" placeholder={t("add.seatPlaceholder")} value={form.seat} onChange={set("seat")} tabIndex={showAdvanced ? 0 : -1} />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="flight-registration">{t("add.registration")}</label>
                    <input id="flight-registration" placeholder={t("add.registrationPlaceholder")} value={form.reg} onChange={set("reg")} tabIndex={showAdvanced ? 0 : -1} />
                  </div>
                  <div className="field">
                    <label htmlFor="flight-notes">{t("add.notes")}</label>
                    <textarea id="flight-notes" rows={2} placeholder={t("add.notesPlaceholder")} value={form.notes} onChange={set("notes")} tabIndex={showAdvanced ? 0 : -1} />
                  </div>
                </div>
              </div>

              <button className="btn btn-solid" style={{ width: "100%", justifyContent: "center", marginTop: 4 }} onClick={submit}>
                {isEdit ? <React.Fragment><UI.Icon.edit /> {t("add.save")}</React.Fragment> : <React.Fragment><UI.Icon.plus /> {t("add.submit")}</React.Fragment>}
              </button>
            </div>
          )}

          {!isEdit && tab === "paste" && (
            <LazyTool name="PastePanel" onRead={onRead} onImport={onImport} existingFlights={existingFlights} pushToast={pushToast} onClose={onClose} />
          )}

          {!isEdit && tab === "import" && (
            <LazyTool name="ImportPanel" onImport={onImport} existingFlights={existingFlights} pushToast={pushToast} onClose={onClose} />
          )}
        </div>
      </div>
    </div>
  );
}
UI.AddFlightModal = AddFlightModal;
