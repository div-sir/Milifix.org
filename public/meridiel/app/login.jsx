/* ============================================================
   MERIDIEL — Welcome / optional Google sign-in
   Real Google sign-in via Google Identity Services (client-side,
   no backend). The Client ID and the auth/Drive plumbing live in
   store.js. Local exploration remains available
   when Google auth is not configured.
   ============================================================ */
import { UI } from "./ui-registry.js";
import { MeridielAuth } from "./store.js";
import { t } from "./i18n.js";

const { useState: useStateL } = React;

const destinations = [
  { art: "fuji", name: () => t("login.fuji"), coords: "35.36° N  138.73° E", zone: "Asia/Tokyo" },
  { art: "taipei", name: () => t("login.taipei"), coords: "25.03° N  121.56° E", zone: "Asia/Taipei" },
  { art: "alps", name: () => t("login.alps"), coords: "45.98° N  7.66° E", zone: "Europe/Zurich" },
];

function LocalTime({ zone }) {
  const [now, setNow] = useStateL(Date.now);
  React.useEffect(() => {
    const tick = setTimeout(() => setNow(Date.now()), 60000 - Date.now() % 60000);
    return () => clearTimeout(tick);
  }, [now]);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).format(now);
  return <span className="local-time">{t("login.localTime")} <time dateTime={time}>{time}</time></span>;
}

function Airfield({ index, departing, change }) {
  const { art, coords, zone, name } = destinations[index];
  const place = name();
  return (
    <section className="destination" aria-label={place}>
      <div className={"airfield scene-" + art}>
        <div className="horizon" aria-hidden="true">
          <span className="sun" />
          <span className="cloud west" /><span className="cloud east" /><span className="cloud south" />
          {destinations.map(({ art: id }) => (
            <img key={id} className={"landscape" + (art === id ? " visible" : "")} src={"art/" + id + "-sky.png"} alt="" />
          ))}
          <img className="terminal" src="art/terminal.png" alt="" />
          <img className="tower" src="art/tower.png" alt="" />
          <img className="windsock" src="art/windsock.png" alt="" />
        </div>
        <div className="runway" aria-hidden="true" />
        <button className="aircraft" onClick={() => change(1)} aria-label={t("login.takeoff")} title={t("login.takeoff")}>
          <span key={art} className={departing ? "flying" : ""}>
            <img src="art/jet.png" alt="" draggable="false" />
          </span>
        </button>
      </div>
      <div className="cover-nav">
        {[-1, 1].map((dir) => (
          <button key={dir} className="icon-btn" aria-label={dir < 0 ? t("login.prev") : t("login.next")} onClick={() => change(dir)}>
            <UI.Icon.arrow />
          </button>
        ))}
        <div className="cover-meta">
          <div className="location" aria-live="polite" aria-atomic="true"><b>{place}</b><small>{coords}</small></div>
          <LocalTime zone={zone} />
        </div>
        <a className="icon-btn" href={"art/" + art + ".webp"} download={"Meridiel-" + art + ".webp"}
          aria-label={t("login.wallpaper")} title={t("login.wallpaper")}><UI.Icon.download /></a>
      </div>
    </section>
  );
}

const skies = ["day", "dusk", "night"];

function WindowSeat() {
  const [scene, setScene] = useStateL({ index: 1 });
  const labels = [t("cover.day"), t("cover.dusk"), t("cover.night")];
  const change = (index) => setScene({ index, animate: true });
  const current = skies[scene.index];
  return (
    <div className="seat">
      <button className="porthole" aria-label={t("cover.change")} title={t("cover.change")}
        onClick={() => change((scene.index + 1) % skies.length)}>
        <span className="glass" aria-hidden="true">
          {skies.map((id) => <img key={id} src={"art/window/" + id + ".png"} alt="" draggable="false" className={id === current ? "lit" : ""} />)}
          <span key={current} className={scene.animate ? "shade sweep" : "shade"} />
        </span>
      </button>
      <div className="seat-buttons" role="group" aria-label={t("cover.change")}>
        {skies.map((id, i) => (
          <button key={id} className="icon-btn" aria-label={labels[i]} title={labels[i]}
            aria-pressed={id === current} onClick={() => change(i)}>
            {i === 0 ? <UI.Icon.sun /> : i === 2 ? <UI.Icon.moon /> :
              <svg viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" aria-hidden="true">
                <path d="M7 0h2v3H7zM2 3h2v2H2zM12 3h2v2h-2zM6 5h4v1h2v2h1v2H3V8h1V6h2zM1 11h14v1H1zM4 14h8v1H4z" />
              </svg>}
          </button>
        ))}
        <a className="icon-btn" href={"art/window/" + current + ".webp"} download={"Meridiel-12A-" + current + ".webp"}
          aria-label={t("login.wallpaper")} title={t("login.wallpaper")}><UI.Icon.download /></a>
      </div>
    </div>
  );
}

function LoginGate({ preview, returning, theme, onToggleTheme, onLogin, onExplore, onDemo, onLanguage }) {
  const [step, setStep] = useStateL("signin"); // signin | connecting
  const [error, setError] = useStateL("");
  const [signingName, setSigningName] = useStateL("");
  const [{ index, departing }, change] = React.useReducer((state, dir) => ({
    index: (state.index + dir + destinations.length) % destinations.length,
    departing: true,
  }), { index: 0, departing: false });
  const photo = !preview || preview === "photo";
  const cabin = !photo && preview !== "airport";
  const realAuth = MeridielAuth.enabled;

  // Build an account object from a Google userinfo payload.
  const acctFromProfile = (p) => {
    const nm = (p.name || p.email || "Explorer").trim();
    return {
      name: nm,
      email: p.email || "",
      handle: p.email ? "@" + p.email.split("@")[0] : "",
      initial: (nm[0] || "?").toUpperCase(),
      picture: p.picture || "",
      mode: "google",
      sub: p.sub,
    };
  };

  // Real Google sign-in (token with Drive scope → userinfo), via store.js.
  const realSignIn = () => {
    setError("");
    setSigningName("");
    setStep("connecting");
    MeridielAuth.signIn().then((p) => {
      setSigningName(p.name || p.email || "");
      onLogin(acctFromProfile(p));
    }).catch((err) => {
      setStep("signin");
      const cancelled = err && (err.type === "popup_closed" || err.type === "popup_failed_to_open");
      setError(cancelled ? t("login.cancelled") : t("login.failed"));
    });
  };

  // Entry point for the "Sign in with Google" button.
  const onSignInClick = () => {
    if (realAuth) {
      realSignIn();
      return;
    }
    setError(t("login.unavailable"));
  };

  return (
    <main className={photo ? "welcome photo-club" : cabin ? "welcome cabin" : "welcome"}>
      <header className="welcome-head">
        <UI.Brand compact />
        <button className="demo-link" onClick={onDemo} disabled={step === "connecting"}>
          {t("login.demo")}
        </button>
        {preview ? (
          <a className="start-link compare" href={cabin ? "?cover=airport" : "?cover=window"}>
            <UI.Icon.swap /> {cabin ? t("cover.airport") : t("cover.window")}
          </a>
        ) : <button className="start-link" onClick={onExplore} disabled={step === "connecting"}>{t("login.start")} <UI.Icon.arrow /></button>}
        <div className="site-settings">
          <UI.LanguageSelect compact onChange={onLanguage} />
          <button className="icon-btn" onClick={onToggleTheme} title={t("theme.toggle")} aria-label={t("theme.toggle")}>
            {theme === "dark" ? <UI.Icon.moon /> : <UI.Icon.sun />}
          </button>
        </div>
      </header>
      <section className="cover" aria-labelledby="cover-title">
        {cabin && <div className="seat-tag">
          <b>12A</b> {t("cover.window")} <i aria-hidden="true" /><UI.Icon.planeFill />
        </div>}
        <h1 className="departures" aria-label="Meridiel"><UI.PixelName cycle={index} /></h1>
        {cabin && <WindowSeat />}
        {photo && <UI.PhotoClub />}
        <div className="cover-copy">
          <h2 id="cover-title">{t("login.head")}<span className="title-gap" />{t("login.accent")}</h2>
          {!photo && <p>{t("login.tag")}</p>}
          {step === "signin" ? (
            <>
              <div className="cover-actions">
                <button className="btn btn-accent" onClick={onExplore}>{returning ? t("cover.return") : t("login.explore")} <UI.Icon.arrow /></button>
                {!returning && <button className="btn btn-ghost" onClick={onSignInClick}><UI.Icon.google /> {t("login.google")}</button>}
              </div>
              {error && <div role="alert" className="login-err">{error}</div>}
              {!returning && <div className="cover-note">
                <UI.Icon.lock /> {t("login.note")}
                <a href="/privacy" target="_blank" rel="noopener">{t("login.privacyLink")}</a>
              </div>}
            </>
          ) : (
            <div className="login-connecting" role="status">
              <div className="spin" />
              {signingName ? t("login.signingAs", { name: signingName }) : t("login.signingIn")}
            </div>
          )}
        </div>
      </section>
      {!cabin && !photo && <Airfield index={index} departing={departing} change={change} />}
    </main>
  );
}
UI.LoginGate = LoginGate;
