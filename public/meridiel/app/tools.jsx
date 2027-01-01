/* ============================================================
   MERIDIEL — Tools bundle (loaded on demand)
   Everything here is only needed once someone opens their journal or
   opens Share, so it ships as compiled/tools.bundle.js and is loaded
   by tools-loader.js instead of being part of the initial page.
   The main bundle passes in its own UI registry, translator and
   ATLAS so both bundles share one copy of that state.
   ============================================================ */
import { exportBackup, exportCsv, previewBackup } from "./backup.js";
import { analyzeCsv, analyzeDrafts, CSV_TEMPLATE } from "./csv-import.js";
import { extractFlightsFromText, parseBoardingPass } from "./text-import.js";
import { FORMATS, FONT_FAMILIES, THEMES, drawLand, drawRoutes, drawCard, layoutFor, prepareScene } from "./share-render.js";
import {
  createShare, deleteShare, loadShareRecord, newOwnerSecret, saveShareRecord, shareUrl, toSnapshot, updateShare,
} from "./share-client.js";
import { TOOL_MESSAGES } from "./i18n-tools.js";

import { bindClub } from "../../../integrations/meridiel/runtime.js";
import { label as filmLabel } from "../../../integrations/meridiel/diary.js";
import { canShareFile, pickVideoType, record, saveBlob } from "../../../integrations/meridiel/recorder.js";
import { MotionPrint } from "../../../integrations/meridiel/story.jsx";
import { JournalLink } from "../../../integrations/meridiel/connection.jsx";
import { Journal } from "../../../integrations/meridiel/journal.jsx";
import { Reader, ReaderButton } from "../../../integrations/meridiel/reader-launch.jsx";

export function create(deps) {
const { UI, t, addMessages, ATLAS, landUrl } = deps;
bindClub(deps);
// Register this bundle's strings before anything below can render them.
addMessages(TOOL_MESSAGES);
/* ---------- CSV import ----------
   Read → analyze → preview → commit. Parsing never mutates the log; only the
   confirm button hands every accepted row to onImport in one call, so a file
   with errors can't leave half an import behind. */
const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
const PREVIEW_LIMIT = 50;
// The BOM makes Excel open the template as UTF-8 (Chinese/Japanese notes).
const TEMPLATE_HREF = "data:text/csv;charset=utf-8," + encodeURIComponent("﻿" + CSV_TEMPLATE);
const STATUS_LABEL = { ok: "import.ready", warning: "import.warning", rejected: "import.rejected", duplicate: "import.duplicate" };
const STATUS_ORDER = { rejected: 0, warning: 1, duplicate: 2, ok: 3 };

/* Shared by CSV, paste and boarding-pass import: summary, per-row reasons,
   and one confirm button that commits every accepted row at once. */
function ImportPreview({ result, summary, fatalPrefix, rowLabel, resetLabel, onReset, onConfirm }) {
  const importable = result.flights.length;
  const listed = [...result.rows].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.line - b.line);
  return (
    <div className="import-preview">
      {result.fatal ? (
        <p className="import-error" role="alert">{fatalPrefix}{t(result.fatal.code, result.fatal.params)}</p>
      ) : (
        <React.Fragment>
          <p className="import-summary" role="status">{summary}</p>
          <ul className="import-rows">
            {listed.slice(0, PREVIEW_LIMIT).map((row) => {
              const route = row.record || row.raw;
              return (
                <li key={row.line} className={"import-row import-row--" + row.status}>
                  <span className="ir-badge">{t(STATUS_LABEL[row.status])}</span>
                  <span className="ir-line">{rowLabel(row)}</span>
                  {route && (route.o || route.d) && (
                    <span className="ir-route">{route.date || "????-??-??"} {route.o || "???"} → {route.d || "???"}{route.flightNo ? " · " + route.flightNo : ""}</span>
                  )}
                  {row.issues.map((issue, i) => <span key={i} className="ir-issue">{t(issue.code, issue.params)}</span>)}
                </li>
              );
            })}
          </ul>
          {listed.length > PREVIEW_LIMIT && (
            <p className="hint">{t("import.moreRows", { count: listed.length - PREVIEW_LIMIT })}</p>
          )}
          {!importable && <p className="import-error">{t("import.nothing")}</p>}
        </React.Fragment>
      )}
      <div className="import-actions">
        <button type="button" className="btn btn-ghost" onClick={onReset}>{resetLabel}</button>
        {!result.fatal && importable > 0 && (
          <button type="button" className="btn btn-solid" onClick={onConfirm}>
            <UI.Icon.plus /> {t("import.confirm", { count: importable })}
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- Paste a booking email / scan a boarding pass ----------
   Text is parsed locally; a boarding-pass screenshot is decoded with the
   browser's BarcodeDetector (PDF417/Aztec/QR) where available. */
const BARCODE_FORMATS = ["pdf417", "aztec", "qr_code", "data_matrix"];

async function readBoardingPassImage(file) {
  if (typeof window.BarcodeDetector !== "function") return { unsupported: true };
  const supported = window.BarcodeDetector.getSupportedFormats
    ? await window.BarcodeDetector.getSupportedFormats()
    : BARCODE_FORMATS;
  const formats = BARCODE_FORMATS.filter((f) => supported.includes(f));
  if (!formats.length) return { unsupported: true };
  const bitmap = await createImageBitmap(file);
  try {
    const codes = await new window.BarcodeDetector({ formats }).detect(bitmap);
    return { values: codes.map((code) => code.rawValue).filter(Boolean) };
  } finally {
    if (bitmap.close) bitmap.close();
  }
}

function PastePanel({ onImport, existingFlights, pushToast, onClose, onRead }) {
  const [text, setText] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [result, setResult] = React.useState(null);
  const imageRef = React.useRef(null);

  const preview = (drafts) => {
    if (!drafts.length) return false;
    setResult(analyzeDrafts(drafts.map((raw, i) => ({ line: i + 1, raw })), {
      airports: ATLAS.AIRPORTS,
      existing: existingFlights,
    }));
    return true;
  };

  const findInText = async () => {
    setMessage("");
    setBusy(true);
    try {
      await ATLAS.loadReferenceData({ urgent: true });
      const drafts = extractFlightsFromText(text, { airports: ATLAS.AIRPORTS, airlines: ATLAS.AIRLINE_CODES });
      if (!preview(drafts)) setMessage(t("paste.noFlights"));
    } finally { setBusy(false); }
  };

  const onImage = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setMessage("");
    setBusy(true);
    try {
      const [scan] = await Promise.all([readBoardingPassImage(file), ATLAS.loadReferenceData({ urgent: true })]);
      if (scan.unsupported) { setMessage(t("paste.unsupported")); return; }
      const drafts = scan.values.flatMap((value) => parseBoardingPass(value, { airlines: ATLAS.AIRLINE_CODES }));
      if (!preview(drafts)) setMessage(t("paste.noBarcode"));
    } catch (error) {
      console.error("Meridiel: boarding pass scan failed —", error);
      setMessage(t("paste.noBarcode"));
    } finally { setBusy(false); }
  };

  const confirm = () => {
    if (!result || !result.flights.length) return;
    onImport(result.flights);
    pushToast(t("import.done", { count: result.flights.length }));
    onClose();
  };

  if (result) {
    return (
      <div className="tab-panel import-panel">
        <ImportPreview
          result={result}
          summary={t("paste.summary", {
            ok: result.counts.ok,
            warn: result.counts.warning,
            rejected: result.counts.rejected,
            dup: result.counts.duplicate,
          })}
          fatalPrefix=""
          rowLabel={(row) => t("import.item", { n: row.line })}
          resetLabel={t("paste.again")}
          onReset={() => setResult(null)}
          onConfirm={confirm}
        />
      </div>
    );
  }

  return (
    <div className="tab-panel import-panel">
      <p className="hint">{t("paste.intro")}</p>
      <textarea
        className="paste-box"
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t("paste.placeholder")}
        aria-label={t("paste.label")}
      />
      <div className="import-actions">
        <button type="button" className="btn btn-ghost" onClick={onRead || (() => imageRef.current?.click())} disabled={busy}>
          <UI.Icon.plus /> {t("paste.scan")}
        </button>
        <button type="button" className="btn btn-solid" onClick={findInText} disabled={busy || !text.trim()}>
          {busy ? <span className="spin spin-sm" /> : <UI.Icon.plane />} {t("paste.find")}
        </button>
      </div>
      <input ref={imageRef} type="file" accept="image/*" hidden aria-label={t("paste.scan")} data-testid="meridiel-pass-input" onChange={onImage} />
      {message && <p className="import-error" role="alert">{message}</p>}
      <p className="hint" style={{ marginTop: 12 }}>{t("import.offline")}</p>
    </div>
  );
}

function ImportPanel({ onImport, existingFlights, pushToast, onClose }) {
  const [phase, setPhase] = React.useState("idle"); // idle | reading | preview
  const [fileName, setFileName] = React.useState("");
  const [result, setResult] = React.useState(null);
  const [error, setError] = React.useState("");
  const [dragging, setDragging] = React.useState(false);
  const inputRef = React.useRef(null);

  const handleFile = async (file) => {
    if (!file) return;
    setError("");
    setResult(null);
    setFileName(file.name);
    if (file.size > MAX_IMPORT_BYTES) { setPhase("idle"); setError(t("import.readFailed")); return; }
    setPhase("reading");
    try {
      const [text] = await Promise.all([file.text(), ATLAS.loadReferenceData({ urgent: true })]);
      setResult(analyzeCsv(text, { airports: ATLAS.AIRPORTS, existing: existingFlights }));
      setPhase("preview");
    } catch (e) {
      console.error("Meridiel: CSV import failed —", e);
      setPhase("idle");
      setError(t("import.readFailed"));
    }
  };

  const onPick = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    handleFile(file);
  };
  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]);
  };
  const confirm = () => {
    if (!result || !result.flights.length) return;
    onImport(result.flights);
    pushToast(t("import.done", { count: result.flights.length }));
    onClose();
  };
  const reset = () => { setPhase("idle"); setResult(null); setError(""); };

  return (
    <div className="tab-panel import-panel">
      <p className="hint"><UI.Rich text={t("import.intro")} /></p>
      <a className="import-template" href={TEMPLATE_HREF} download="meridiel-template.csv">
        <UI.Icon.download /> {t("import.template")}
      </a>

      {phase !== "preview" && (
        <button
          type="button"
          className={"import-drop" + (dragging ? " dragging" : "")}
          onClick={() => inputRef.current && inputRef.current.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          disabled={phase === "reading"}
        >
          {phase === "reading"
            ? <React.Fragment><span className="spin spin-sm" /> {t("import.reading", { file: fileName })}</React.Fragment>
            : <React.Fragment><UI.Icon.plus /> {t("import.drop")}</React.Fragment>}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        hidden
        aria-label={t("import.pick")}
        data-testid="meridiel-csv-input"
        onChange={onPick}
      />
      {error && <p className="import-error" role="alert">{error}</p>}

      {phase === "preview" && result && (
        <ImportPreview
          result={result}
          summary={t("import.summary", {
            file: fileName,
            ok: result.counts.ok,
            warn: result.counts.warning,
            rejected: result.counts.rejected,
            dup: result.counts.duplicate,
          })}
          fatalPrefix={fileName + ": "}
          rowLabel={(row) => t("import.line", { line: row.line })}
          resetLabel={t("import.another")}
          onReset={reset}
          onConfirm={confirm}
        />
      )}

      <p className="hint" style={{ marginTop: 12 }}>{t("import.offline")}</p>
    </div>
  );
}


/* ---------- Share studio: image + video from one canvas renderer ---------- */
const VIDEO_SECONDS = 12;
const VIDEO_WIDTH = 720;
const FORMAT_OPTIONS = () => [
  { value: "story", label: t("share.format.story") },
  { value: "post", label: t("share.format.post") },
  { value: "square", label: t("share.format.square") },
];
const THEME_OPTIONS = () => [
  { value: "meridiel", label: "Meridiel" },
  { value: "paper", label: t("share.theme.paper") },
  { value: "night", label: t("share.theme.night") },
  { value: "minimal", label: t("share.theme.minimal") },
];

let landPromise = null;
function loadLand() {
  if (!landPromise) {
    landPromise = fetch(landUrl)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
      .then((geo) => (geo.features || []).filter((f) => !(f.properties && f.properties.ISO_A2 === "AQ")))
      .catch((error) => {
        landPromise = null;
        console.error("Meridiel: land data for the share card failed to load —", error);
        return [];
      });
  }
  return landPromise;
}

async function loadFonts() {
  if (!document.fonts || !document.fonts.load) return;
  try {
    await Promise.all(FONT_FAMILIES.flatMap((family) => [
      document.fonts.load(`400 40px "${family}"`),
      document.fonts.load(`700 40px "${family}"`),
    ]));
  } catch (e) { /* a missing font only falls back to the next family */ }
}

/* ---------- Public share link ----------
   One link per account in this browser. The owner secret stays in localStorage; without it
   nobody (including us) can change or remove the link. */
const LINK_ERRORS = { rate: "link.rate", unavailable: "link.unavailable", input: "link.failed" };

function ShareLinkPanel({ flights, account, pushToast }) {
  const [record, setRecord] = React.useState(() => loadShareRecord(localStorage, account.shareKey));
  const [name, setName] = React.useState(() => (record && record.name) || (account && account.name) || "");
  const [busy, setBusy] = React.useState(false);
  const snapshot = React.useMemo(() => toSnapshot(flights), [flights]);
  const url = record ? shareUrl(record.id, window.location.origin) : "";

  const fail = (error) => {
    console.error("Meridiel: share link failed —", error);
    pushToast(t(LINK_ERRORS[error && error.code] || "link.failed"));
  };

  const publish = async () => {
    const shown = name.trim().slice(0, 40);
    if (!shown || !snapshot.length) return;
    setBusy(true);
    try {
      if (record) {
        try {
          await updateShare(record.id, record.owner, shown, snapshot);
          const next = { ...record, name: shown };
          saveShareRecord(localStorage, next, account.shareKey);
          setRecord(next);
          pushToast(t("link.saved"));
          return;
        } catch (error) {
          if (error.code !== "missing") throw error;
          // The link expired or was removed elsewhere: make a fresh one.
        }
      }
      const owner = newOwnerSecret();
      const { id } = await createShare(owner, shown, snapshot);
      const next = { id, owner, name: shown };
      saveShareRecord(localStorage, next, account.shareKey);
      setRecord(next);
      pushToast(t("link.saved"));
    } catch (error) { fail(error); } finally { setBusy(false); }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); pushToast(t("link.copied")); }
    catch (e) { pushToast(url); }
  };

  const remove = async () => {
    if (!record || !window.confirm(t("link.confirmDelete"))) return;
    setBusy(true);
    try {
      await deleteShare(record.id, record.owner).catch((error) => { if (error.code !== "missing") throw error; });
      saveShareRecord(localStorage, null, account.shareKey);
      setRecord(null);
      pushToast(t("link.deleted"));
    } catch (error) { fail(error); } finally { setBusy(false); }
  };

  return (
    <section className="share-link" aria-labelledby="meridiel-link-title">
      <h3 id="meridiel-link-title">{t("link.title")}</h3>
      <p className="hint">{t("link.intro", { count: snapshot.length })}</p>
      <label className="share-control">
        <span className="share-control-label">{t("link.name")}</span>
        <input className="share-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} disabled={busy} />
      </label>
      {record && (
        <div className="share-url">
          <input readOnly value={url} aria-label={t("link.title")} onFocus={(e) => e.target.select()} />
          <button type="button" className="btn btn-ghost" onClick={copy}><UI.Icon.link /> {t("link.copy")}</button>
        </div>
      )}
      <div className="import-actions">
        <button type="button" className="btn btn-solid" onClick={publish} disabled={busy || !name.trim() || !snapshot.length}>
          {busy ? <span className="spin spin-sm" /> : <UI.Icon.share />} {record ? t("link.update") : t("link.create")}
        </button>
        {record && (
          <button type="button" className="btn btn-ghost" onClick={remove} disabled={busy}><UI.Icon.trash /> {t("link.delete")}</button>
        )}
      </div>
      <p className="hint" style={{ marginTop: 8 }}>{t("link.expires", { days: 400 })}</p>
    </section>
  );
}

function ShareStudio({ flights, account, pushToast }) {
  const [format, setFormat] = React.useState("story");
  const [theme, setTheme] = React.useState("meridiel");
  const [year, setYear] = React.useState("all");
  const [land, setLand] = React.useState(null);
  const [busy, setBusy] = React.useState("");          // "" | "image" | "video"
  const [videoPct, setVideoPct] = React.useState(0);
  const [lastFile, setLastFile] = React.useState(null); // last exported File, for Share…
  const previewRef = React.useRef(null);
  const cancelRef = React.useRef(null);
  const [playing, setPlaying] = React.useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const position = React.useRef(1);

  React.useEffect(() => {
    let alive = true;
    Promise.all([loadLand(), loadFonts()]).then(([features]) => { if (alive) setLand(features); });
    return () => { alive = false; cancelRef.current?.abort(); };
  }, []);

  const years = React.useMemo(
    () => [...new Set(flights.map((f) => String(f.year)).filter((y) => /^\d{4}$/.test(y)))].sort().reverse(),
    [flights]
  );
  const shown = React.useMemo(
    () => (year === "all" ? flights : flights.filter((f) => String(f.year) === year)),
    [flights, year]
  );

  const card = React.useMemo(() => {
    const s = ATLAS.statsFor(shown);
    const name = (account && account.name) || "";
    const now = new Date().getFullYear();
    const stats = [
      { value: s.miles, label: t("stat.miles") },
      { value: s.countries, label: t("stat.countries") },
      { value: s.flights, label: t("stat.flights") },
      { value: s.hours, label: t("stat.hoursAloft") },
      { value: s.airports, label: t("stat.airports") },
      { value: s.laps, label: t("stat.aroundEarth"), decimals: 1, suffix: "×" },
    ];
    return {
      format, theme,
      brand: "Meridiel",
      title: year === "all" ? t("share.cardAll", { name }) : t("share.cardYear", { name, year }),
      subtitle: year === "all"
        ? t("share.subAll", { since: ATLAS.sinceOf(shown.length ? shown : flights), now, count: UI.fmtNum(s.flights) })
        : t("share.subYear", { count: UI.fmtNum(s.flights), countries: s.countries }),
      footer: "milifix.com/meridiel",
      stats,
      formatNumber: (n, d) => UI.fmtNum(n, d),
    };
  }, [shown, flights, account, format, theme, year]);

  const sceneFor = (fmt) => {
    const box = layoutFor(fmt).map;
    return prepareScene(shown, box.w / box.h);
  };

  // Live preview: a third of full size, sharpened for the screen's pixel ratio.
  React.useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas || !land) return;
    const { width, height } = FORMATS[format];
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round((width / 3) * ratio);
    canvas.height = Math.round((height / 3) * ratio);
    const ctx = canvas.getContext("2d");
    const scene = sceneFor(format);
    if (format !== "story" || !shown.length || busy === "video") {
      drawCard(ctx, card, scene, land, 1);
      return;
    }
    if (!playing) {
      drawCard(ctx, card, scene, land, position.current);
      return;
    }
    const start = performance.now() - (position.current % 1) * VIDEO_SECONDS * 1000;
    let frame, last = -100;
    function step(now) {
      if (now - last >= 60) {
        position.current = Math.max(0, now - start) / (VIDEO_SECONDS * 1000) % 1;
        drawCard(ctx, card, scene, land, position.current);
        last = now;
      }
      frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [card, land, format, playing, busy, shown]);

  // A file generated with a different selection may include private routes
  // the user has since filtered out.
  React.useEffect(() => setLastFile(null), [shown, theme, format]);

  const fileBase = `meridiel-${format}${year === "all" ? "" : "-" + year}`;

  const exportImage = async () => {
    setBusy("image");
    try {
      const { width, height } = FORMATS[format];
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      drawCard(canvas.getContext("2d"), card, sceneFor(format), land || [], 1);
      const blob = await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
      const file = new File([blob], fileBase + ".png", { type: "image/png" });
      saveBlob(blob, file.name);
      setLastFile(file);
      pushToast(t("share.saved"));
    } catch (e) {
      console.error("Meridiel: PNG export failed —", e);
      pushToast(t("share.failed"));
    } finally { setBusy(""); }
  };

  const exportVideo = async () => {
    const type = pickVideoType();
    if (!type) { pushToast(t("share.videoUnsupported")); return; }
    setBusy("video");
    setVideoPct(0);
    const controller = new AbortController();
    cancelRef.current = controller;
    const hide = () => {
      if (document.hidden) { controller.abort(); pushToast(filmLabel("interrupted")); }
    };
    document.addEventListener("visibilitychange", hide);
    try {
      const { width, height } = FORMATS[format];
      const scene = sceneFor(format);
      const file = await record({
        width: VIDEO_WIDTH, height: Math.round(height / width * VIDEO_WIDTH / 2) * 2,
        name: fileBase, duration: VIDEO_SECONDS,
        draw: (canvas, seconds) => drawCard(canvas.getContext("2d"), card, scene, land, seconds / VIDEO_SECONDS),
      }, type, controller.signal, (canvas, seconds) => {
        setVideoPct(Math.round(seconds / VIDEO_SECONDS * 100));
        const el = previewRef.current;
        el?.getContext("2d").drawImage(canvas, 0, 0, el.width, el.height);
      });
      if (controller.signal.aborted) return;
      saveBlob(file, file.name);
      setLastFile(file);
      pushToast(t("share.videoSaved"));
    } catch (e) {
      if (!controller.signal.aborted) pushToast(t("share.failed"));
    } finally {
      document.removeEventListener("visibilitychange", hide);
      cancelRef.current = null;
      setBusy("");
    }
  };

  const shareLast = async () => {
    if (!lastFile) return;
    try { await navigator.share({ files: [lastFile], title: "Meridiel" }); }
    catch (e) { if (e && e.name !== "AbortError") pushToast(t("share.failed")); }
  };

  const Segmented = ({ label, value, options, onChange }) => (
    <div className="share-control">
      <span className="share-control-label">{label}</span>
      <div className="tab-row share-tabs">
        {options.map((o) => (
          <button key={o.value} type="button" className={value === o.value ? "on" : ""} aria-pressed={value === o.value} onClick={() => onChange(o.value)} disabled={!!busy}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="share-studio">
      <Segmented label={t("share.format")} value={format} onChange={setFormat}
        options={FORMAT_OPTIONS()} />
      <Segmented label={t("share.style")} value={theme} onChange={setTheme}
        options={THEME_OPTIONS()} />
      {years.length > 0 && (
        <label className="share-control">
          <span className="share-control-label">{t("share.period")}</span>
          <select className="share-year" value={year} onChange={(e) => setYear(e.target.value)} disabled={!!busy}>
            <option value="all">{t("share.allTime")}</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
      )}

      <div className={"share-preview share-preview--" + format}>
        {land ? <canvas ref={previewRef} role="img" aria-label={card.title} /> : <span className="spin spin-sm" />}
        {format === "story" && land && shown.length>0 && <button type="button" className="icon-btn play-map-story"
          disabled={!!busy} aria-label={filmLabel(playing ? "pauseFilm" : "playFilm")} onClick={() => setPlaying(!playing)}>
          {playing ? <UI.Icon.pause/> : <UI.Icon.play/>}
        </button>}
      </div>
      {!flights.length && <p className="hint">{t("share.empty")}</p>}

      <div className="import-actions">
        <button type="button" className={format === "story" ? "btn btn-ghost" : "btn btn-solid"} onClick={exportImage} disabled={!!busy || !land || !shown.length}>
          <UI.Icon.download /> {busy === "image" ? t("share.rendering") : t("share.download")}
        </button>
        <button type="button" className={format === "story" ? "btn btn-solid" : "btn btn-ghost"} onClick={exportVideo} disabled={!!busy || !land || !shown.length}>
          <UI.Icon.play /> {busy === "video" ? t("share.recording", { pct: videoPct }) : t("share.video")}
        </button>
        {lastFile && canShareFile(lastFile) && (
          <button type="button" className="btn btn-ghost" onClick={shareLast} disabled={!!busy}>
            <UI.Icon.share /> {t("share.shareFile")}
          </button>
        )}
      </div>
      <p className="hint" style={{ marginTop: 12 }}>{t("share.hint")}</p>
      {(flights.length > 0 || loadShareRecord(localStorage, account.shareKey)) && <ShareLinkPanel flights={shown} account={account} pushToast={pushToast} />}
    </div>
  );
}

function FlatMap({ flights, theme }) {
  const ref = React.useRef(null);
  const [land, setLand] = React.useState([]);
  React.useEffect(() => {
    const ctrl = new AbortController();
    fetch(landUrl, { signal: ctrl.signal }).then((r) => r.json()).then((data) => setLand(data.features))
      .catch(() => { if (!ctrl.signal.aborted) setLand(null); });
    return () => ctrl.abort();
  }, []);
  React.useEffect(() => {
    const canvas = ref.current;
    const rect = { x: 0, y: 0, w: canvas.width, h: canvas.height };
    const ctx = canvas.getContext("2d");
    const { routes, view } = prepareScene(flights, rect.w / rect.h);
    const palette = theme === "dark" ? THEMES.night : THEMES.meridiel;
    ctx.clearRect(0, 0, rect.w, rect.h);
    drawLand(ctx, land, view, rect, palette);
    drawRoutes(ctx, routes, view, rect, palette, 1, 1.7);
  }, [flights, land, theme]);
  return <>
    <canvas width="1440" height="960" ref={ref} role="img" aria-label={t("log.count", { count: flights.length })} />
    {!land && <span role="alert">{t("tools.failed")}</span>}
  </>;
}

function BackupPanel({ records, onRestore, disabled, pushToast }) {
  const [incoming, setIncoming] = React.useState(null);
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const input = React.useRef(null);
  const preview = incoming?.records === records ? incoming.result : null;
  const download = (format) => {
    try {
      const csv = format === "csv";
      const data = csv ? exportCsv(records) : exportBackup(records, ATLAS);
      const type = csv ? "text/csv;charset=utf-8" : "application/json";
      saveBlob(new Blob([data], { type }), "meridiel-" + new Date().toISOString().slice(0, 10) + "." + format);
    } catch { setError(t("backup.failed")); }
  };
  const read = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setIncoming(null);
    setLoading(true);
    try {
      if (file.size > 32 * 1024 * 1024) throw new Error("oversize");
      setIncoming({ records, result: previewBackup(await file.text(), records, ATLAS) });
    } catch { setError(t("backup.invalid")); }
    finally { setLoading(false); }
  };
  const confirm = () => {
    if (preview && !disabled && onRestore(preview.merged)) pushToast(t("backup.done"));
  };
  return (
    <div className="backup">
      <p>{t("backup.intro")}</p>
      <div className="import-actions">
        <button className="btn btn-solid" onClick={() => download("json")}><UI.Icon.download /> {t("backup.json")}</button>
        <button className="btn btn-ghost" onClick={() => download("csv")}><UI.Icon.download /> {t("backup.csv")}</button>
      </div>
      <h3>{t("backup.restore")}</h3>
      <p>{disabled ? t("backup.wait") : t("backup.policy")}</p>
      <input type="file" accept=".json,application/json" hidden ref={input} onChange={read} data-testid="backup-input" />
      <button className="btn btn-ghost" disabled={disabled || loading} onClick={() => input.current.click()}>
        {loading ? t("tools.loading") : t("backup.select")}
      </button>
      {error && <p role="alert" className="import-error">{error}</p>}
      {preview && !disabled && <>
        <p className="import-summary" role="status">{t("backup.summary", preview.counts)}</p>
        {preview.counts.tombstones > 0 && <p>{t("backup.history", { count: preview.counts.tombstones })}</p>}
        {preview.changes.length > 0 && <ul className="import-rows">
          {preview.changes.map(({ action, flight }) => (
            <li className="import-row" key={flight.id}>
              <b>{t(`backup.${action}`)}</b> {flight.date} · {flight.o} → {flight.d} {flight.flightNo}
            </li>
          ))}
        </ul>}
        {preview.changes.length || preview.counts.tombstones
          ? <button className="btn btn-accent" onClick={confirm}>{t("backup.apply")}</button>
          : <p>{t("backup.empty")}</p>}
      </>}
    </div>
  );
}

return { Journal, JournalLink, MotionPrint, Reader, ReaderButton, ImportPanel, PastePanel, ShareStudio, FlatMap, BackupPanel };
}
