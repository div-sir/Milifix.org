/* ============================================================
   MERIDIEL — Small UI components & icons
   ============================================================ */
import { wordmark } from "./pixel-type.js";
import { UI } from "./ui-registry.js";
import { LOCALES, LOCALE_LABELS, getLocale, intlLocale, fmtNum, t } from "./i18n.js";

const { useState, useEffect, useRef } = React;

/* ---------- Inline icons ---------- */
function line(path) {
  return (props) => <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={path} /></svg>;
}

function Brand({ compact = false }) {
  return (
    <div className="brand">
      <img className="mark" src="/icons/meridiel.svg" width="36" height="36" alt="" />
      {compact ? <span className="brand-label">{t("brand.tagline")}</span> : <span className="atlas-name" role="img" aria-label="Meridiel"><PixelName /></span>}
    </div>
  );
}
UI.Brand = Brand;

// The parent supplies the accessible name once for the entire word.
function PixelName({ cycle }) {
  return wordmark.map(({ letter, blocks, width }, index) => (
    <span className="pixel-letter" key={index} aria-hidden="true" style={{ "--pos": index, flex: width }}>
      {letter}
      <svg key={cycle} viewBox={`0 0 ${width} 9`} shapeRendering="crispEdges" fill="currentColor">
        <path d={blocks.map(([x,y,w,h]) => `M${x} ${y}h${w}v${h}h-${w}Z`).join("")} />
      </svg>
    </span>
  ));
}
UI.PixelName = PixelName;

function pixel(path) {
  return (props) => <svg viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" aria-hidden="true" shapeRendering="crispEdges" {...props}><path d={path} /></svg>;
}

const Icon = {
  arrow: pixel("M1 7h10V6H9V4H7V2h3v2h2v2h2v1h1v2h-1v1h-2v2h-2v2H7v-2h2v-2h2V9H1z"),
  lock: line("M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3"),
  pin: line("M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0m-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0"),
  list: line("M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"),
  bars: line("M5 20V10m7 10V4m7 16v-6"),
  swap: line("M2 8h19l-4-4M22 16H3l4 4"),
  search: line("M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6"),
  star: line("m12 2 3.1 6.4L22 9.5l-5 4.9 1.2 7L12 18l-6.2 3.4 1.2-7-5-4.9 6.9-1.1z"),
  minus: line("M5 12h14"),
  reset: line("M3 12a9 9 0 1 1 18 0 9 9 0 0 1-18 0m4 0a5 5 0 1 0 10 0 5 5 0 0 0-10 0M12 1v4m0 14v4M1 12h4m14 0h4"),
  plane: (p) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M3.5 13.5l17-6-3 9-4.5-1.5-3 4-1-4.5-5.5-1z" />
    </svg>
  ),
  planeFill: (p) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" {...p}>
      <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
    </svg>
  ),
  play: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" {...p}><path d="M7 5l12 7-12 7z" /></svg>),
  pause: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" {...p}><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>),
  share: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="18" cy="5" r="2.4"/><circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="19" r="2.4"/><path d="M8.1 10.9l7.8-4.6M8.1 13.1l7.8 4.6"/></svg>),
  plus: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...p}><path d="M12 5v14M5 12h14"/></svg>),
  x: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...p}><path d="M6 6l12 12M18 6L6 18"/></svg>),
  download: pixel("M7 1h2v7h1V6h3v2h-2v2H9v2H7v-2H5V8H3V6h3v2h1zM2 11h2v2h8v-2h2v4H2z"),
  present: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="4" width="18" height="13" rx="1"/><path d="M12 17v3M8 20h8"/></svg>),
  link: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M10 13a5 5 0 007 0l2-2a5 5 0 00-7-7l-1 1M14 11a5 5 0 00-7 0l-2 2a5 5 0 007 7l1-1"/></svg>),
  compass: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.4" {...p}><circle cx="12" cy="12" r="9"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2" strokeLinecap="round"/><path d="M15.5 8.5L13 13l-4.5 2.5L11 11z" fill="currentColor" stroke="none"/></svg>),
  globe: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.7 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.7-3.8-9S9.5 5.5 12 3z"/></svg>),
  rotate: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.3 2.3 3.5 5.1 3.5 8s-1.2 5.7-3.5 8c-2.3-2.3-3.5-5.1-3.5-8s1.2-5.7 3.5-8z"/><path d="M12 1.6v2.1M12 20.3v2.1M1.6 12h2.1M20.3 12h2.1" strokeWidth="1.3"/><path d="M21.4 7.3a10.9 10.9 0 011.4 5.6" strokeDasharray="0.9 3.4"/><path d="M23 10l.9-2.9-2.9-.5"/></svg>),
  moon: pixel("M6 1h4v2H8v5h2v2h3V8h2v4h-2v2H6v-1H4v-2H2V5h2V3h2zM6 4v1H4v5h2v2h5v-1H9v-1H7V8H6z"),
  sun: pixel("M7 0h2v3H7zM7 13h2v3H7zM0 7h3v2H0zM13 7h3v2h-3zM2 2h2v2H2zM12 12h2v2h-2zM2 12h2v2H2zM12 2h2v2h-2zM6 4h4v2h2v4h-2v2H6v-2H4V6h2zM6 6v4h4V6z"),
  logout: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>),
  chevron: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M6 9l6 6 6-6"/></svg>),
  edit: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M17 3a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg>),
  trash: (p) => (<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2m2 0-1 13a1 1 0 01-1 1H8a1 1 0 01-1-1L6 7h12z"/></svg>),
  google: (p) => (
    <svg viewBox="0 0 48 48" width="1em" height="1em" {...p}>
      <path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2 5.1-4.4 6.7v5.5h7.1c4.2-3.8 6.6-9.5 6.6-16.2z"/>
      <path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7C8.1 41.1 15.4 46 24 46z"/>
      <path fill="#FBBC05" d="M11.8 28.3c-.4-1.3-.7-2.7-.7-4.3s.2-3 .7-4.3v-5.7H4.5C3 17 2 20.4 2 24s1 7 2.5 10z"/>
      <path fill="#EA4335" d="M24 10.8c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.1 29.9 2 24 2 15.4 2 8.1 6.9 4.5 14l7.3 5.7c1.7-5.2 6.5-8.9 12.2-8.9z"/>
    </svg>
  ),
};
UI.Icon = Icon;

/* ---------- Flag (pinned, same-origin circle-flags sprite) ---------- */
const FLAG_CODES = new Set("ac ad ae af ag ai al am an ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bv bw by bz ca cc cd cf cg ch ci ck cl cm cn co cp cq cr cu cv cw cx cy cz de dg dj dk dm do dz ea ec ee eg eh er es et eu fi fj fk fm fo fr fx ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu ic id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st su sv sx sy sz ta tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug uk um un us uy uz va vc ve vg vi vn vu wf ws xk xx ye yt yu za zm zw".split(" "));
const FLAG_SPRITE_URL = "data/circle-flags.svg?v=20260716k";
const FLAG_SPRITE_ID = "meridiel-flag-sprite";
let flagSpritePromise = null;

function flagSpriteReady() {
  return !!document.getElementById(FLAG_SPRITE_ID);
}

function loadFlagSprite() {
  if (flagSpriteReady()) return Promise.resolve();
  if (flagSpritePromise) return flagSpritePromise;

  flagSpritePromise = fetch(FLAG_SPRITE_URL)
    .then((response) => (response.ok ? response.text() : Promise.reject(new Error("HTTP " + response.status))))
    .then((text) => {
      if (flagSpriteReady()) return;
      const parsed = new DOMParser().parseFromString(text, "image/svg+xml");
      const svg = parsed.documentElement;
      if (svg.localName !== "svg" || parsed.querySelector("parsererror")) throw new Error("invalid flag sprite");
      svg.id = FLAG_SPRITE_ID;
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("width", "0");
      svg.setAttribute("height", "0");
      svg.style.position = "absolute";
      svg.style.overflow = "hidden";
      document.body.appendChild(document.adoptNode(svg));
    })
    .catch((error) => {
      flagSpritePromise = null;
      throw error;
    });
  return flagSpritePromise;
}

function Flag({ cc, label, size }) {
  const requested = String(cc || "").toLowerCase();
  const code = FLAG_CODES.has(requested) ? requested : "xx";
  const accessibleName = label || requested || "Unknown flag";
  const [spriteReady, setSpriteReady] = useState(flagSpriteReady);
  useEffect(() => {
    if (spriteReady) return undefined;
    let cancelled = false;
    loadFlagSprite()
      .then(() => { if (!cancelled) setSpriteReady(true); })
      .catch((error) => console.error("Meridiel: flag artwork failed to load —", error));
    return () => { cancelled = true; };
  }, [spriteReady]);
  return (
    <span className="flag" style={size ? { width: size, height: size } : null}>
      {spriteReady ? (
        <svg viewBox="0 0 512 512" role="img" aria-label={accessibleName}>
          <use href={`#flag-${code}`} />
        </svg>
      ) : (
        <span className="flag-fallback" role="img" aria-label={accessibleName}>{code.toUpperCase()}</span>
      )}
      {label && <span className="tip">{label}</span>}
    </span>
  );
}
UI.Flag = Flag;

/* ---------- SuggestField: type-ahead text field with a suggestion dropdown ----------
   Data-agnostic — the caller supplies `search(query)` returning up to a
   handful of { key, primary, secondary, commit } rows, and `getDisplay(value)`
   to render the committed value when the field isn't being edited.
   `allowFreeText`: on blur/Escape without picking a suggestion, commit the
   raw typed text instead of reverting (used for the airline field). */
function SuggestField({ id, value, onCommit, getDisplay, search, placeholder, minChars = 1, allowFreeText = false }) {
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const dirty = useRef(false);

  const results = editing && query.trim().length >= minChars ? search(query) : [];
  const open = editing && results.length > 0;

  const stopEditing = () => { dirty.current = false; setEditing(false); setQuery(""); };
  const commit = (v) => { onCommit(v); stopEditing(); };
  const finishEditing = () => {
    if (dirty.current) {
      const text = query.trim();
      const exact = results.find((r) => r.key.toUpperCase() === text.toUpperCase());
      onCommit(exact ? exact.commit : allowFreeText ? text : "");
    }
    stopEditing();
  };

  const onKeyDown = (e) => {
    // Escape that only closes the suggestions (or ends editing) is marked
    // handled, so the page-level Escape doesn't also close the dialog.
    if (!open) { if (e.key === "Escape" && editing) { e.preventDefault(); stopEditing(); } return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveIdx((i) => Math.min(i + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveIdx((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); const r = results[activeIdx]; if (r) commit(r.commit); else finishEditing(); }
    else if (e.key === "Escape") { e.preventDefault(); stopEditing(); }
  };

  return (
    <div className="suggest-field">
      <input
        type="text" id={id} autoComplete="off" role="combobox" aria-autocomplete="list"
        aria-expanded={open} aria-controls={open ? id + "-list" : undefined}
        aria-activedescendant={open ? id + "-" + activeIdx : undefined}
        value={editing ? query : getDisplay(value)}
        placeholder={placeholder}
        onFocus={(e) => { setEditing(true); setQuery(""); setActiveIdx(0); e.target.select(); }}
        onBlur={finishEditing}
        onChange={(e) => { dirty.current = true; setEditing(true); setQuery(e.target.value); setActiveIdx(0); }}
        onKeyDown={onKeyDown}
      />
      {open && (
        <div className="suggest-list" id={id + "-list"} role="listbox">
          {results.map((r, i) => (
            <div
              key={r.key} id={id + "-" + i} role="option" aria-selected={i === activeIdx}
              className={"suggest-item" + (i === activeIdx ? " active" : "")}
              onMouseDown={(e) => { e.preventDefault(); commit(r.commit); }}
              onMouseEnter={() => setActiveIdx(i)}
            >
              <span className="suggest-primary">{r.primary}</span>
              {r.secondary && <span className="suggest-secondary">{r.secondary}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
UI.SuggestField = SuggestField;

/* ---------- Animated number (GSAP count-up) ---------- */
function StatNum({ value, suffix = "", decimals = 0 }) {
  const ref = useRef(null);
  const prev = useRef(0);
  useEffect(() => {
    const obj = { n: prev.current };
    const el = ref.current;
    if (!el) return;
    let tween;
    if (window.gsap && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      tween = window.gsap.to(obj, {
        n: value, duration: 1.1, ease: "power2.out",
        onUpdate: () => { el.textContent = fmt(obj.n, decimals) + suffix; },
      });
    } else { el.textContent = fmt(value, decimals) + suffix; }
    prev.current = value;
    return () => tween?.kill();
  }, [value, getLocale()]);
  return <span ref={ref}>{fmt(value, decimals) + suffix}</span>;
}
function fmt(n, d) {
  return fmtNum(d ? n : Math.round(n), d);
}
UI.StatNum = StatNum;

/* ---------- Toast system ---------- */
function useToast() {
  const [toasts, setToasts] = useState([]);
  const push = (msg) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  };
  const node = (
    <div className="toast-wrap" role="status" aria-live="polite">
      {toasts.map((t) => <div key={t.id} className="toast">{t.msg}</div>)}
    </div>
  );
  return [push, node];
}
UI.useToast = useToast;

/* ---------- Format helpers ---------- */
UI.fmtDur = (min) => {
  const h = Math.floor(min / 60), m = min % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
};
UI.fmtDate = (iso) => {
  // Shared atlases carry only the month ("YYYY-MM").
  if (/^\d{4}-\d{2}$/.test(iso)) {
    return new Date(iso + "-01T00:00:00").toLocaleDateString(intlLocale(), { month: "short", year: "numeric" });
  }
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(intlLocale(), { day: "2-digit", month: "short", year: "numeric" });
};
UI.fmtNum = fmtNum;

/* ---------- Rich: render a translated string's <b>…</b> spans as React
   elements. Only <b> is recognised and everything else stays text, so a
   string never becomes innerHTML. ---------- */
function Rich({ text }) {
  const parts = String(text).split(/<b>(.*?)<\/b>/g);
  return parts.map((part, i) => (i % 2 ? <b key={i}>{part}</b> : <React.Fragment key={i}>{part}</React.Fragment>));
}
UI.Rich = Rich;

/* ---------- Language picker ---------- */
function LanguageSelect({ onChange, className, compact = false }) {
  return (
    <label className={"lang-select " + (className || "")}>
      {compact ? <b aria-hidden="true">{{ "zh-Hant": "中", ja: "日", en: "EN" }[getLocale()]}</b> : <Icon.globe aria-hidden="true" />}
      <span className="sr-only">{t("common.language")}</span>
      <select value={getLocale()} onChange={(e) => onChange(e.target.value)} aria-label={t("common.language")}>
        {LOCALES.map((code) => <option key={code} value={code}>{LOCALE_LABELS[code]}</option>)}
      </select>
      <Icon.chevron aria-hidden="true" />
    </label>
  );
}
UI.LanguageSelect = LanguageSelect;

/* ---------- Dialog behaviour ----------
   Shared by every modal: moves focus into the dialog when it opens, keeps
   Tab inside it, hides the rest of the page from keyboard and screen
   readers (`inert`), stops the page behind from scrolling, and hands focus
   back to whatever opened it on close. The toast region stays live so
   errors shown while the dialog is open are still read out. */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useDialog(dialogRef) {
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const opener = document.activeElement;
    const layer = dialog.closest(".backdrop") || dialog;
    const siblings = layer.parentElement ? [...layer.parentElement.children] : [];
    const hidden = siblings.filter((el) => el !== layer && !el.inert && !el.classList.contains("toast-wrap"));
    hidden.forEach((el) => { el.inert = true; });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!dialog.contains(document.activeElement)) dialog.focus({ preventScroll: true });

    const onKeyDown = (e) => {
      if (e.key !== "Tab") return;
      const items = [...dialog.querySelectorAll(FOCUSABLE)].filter((el) => el.tabIndex >= 0 && (el.offsetParent !== null || el === document.activeElement));
      if (!items.length) { e.preventDefault(); dialog.focus(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === dialog)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
    };
    dialog.addEventListener("keydown", onKeyDown);
    return () => {
      dialog.removeEventListener("keydown", onKeyDown);
      hidden.forEach((el) => { el.inert = false; });
      document.body.style.overflow = prevOverflow;
      const target = opener?.isConnected && opener !== document.body ? opener : document.querySelector(".top-owner");
      target?.focus({ preventScroll: true });
    };
  }, []);
}
UI.useDialog = useDialog;
