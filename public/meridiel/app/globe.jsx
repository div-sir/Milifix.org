/* ============================================================
   MERIDIEL — GlobeView (globe.gl wrapper, React)
   Milifix globe + animated flight arcs.
   Supports: theme (light/dark), unified camera focus (selection
   AND flight-by-flight replay), draw-on arc entrances.
   ============================================================ */
import { UI } from "./ui-registry.js";
import { ATLAS } from "./data.js";

const { useRef, useEffect } = React;

function paletteFor(theme) {
  if (theme === "dark") {
    return {
      ocean: "#162338", land: "#81beb7", landEdge: "rgba(31,77,61,0.5)",
      // selected/focused route: a brighter, higher-contrast version of the same
      // ochre→vermilion hues (not an unrelated color) so it reads as "this one,
      // lit up" rather than a swap to a flat, washed-out highlight color.
      arcA: "#E0B158", arcB: "#E06A4F", arcSelA: "#FFDD8A", arcSelB: "#FF8B6C",
      point: "#E0B158", atmosphere: "#5E8088", emissive: "#162338",
      specular: "#13343b",
    };
  }
  return {
    ocean: "#1b4355", land: "#a2e1d7", landEdge: "rgba(31,77,61,0.55)",
    arcA: "#f0b24a", arcB: "#cd4126", arcSelA: "#F6C563", arcSelB: "#E85F42",
    point: "#be3216", atmosphere: "#8fb7cf", emissive: "#1b4355",
    specular: "#1c4a52",
  };
}

export const COUNTRIES_URL = "data/ne_110m_admin_0_countries.geojson?v=20260716j";

// Frame the latest visible route, including trips across the date line.
UI.centerOf = (flights) => {
  const f = flights.find((r) => [r.from.lat, r.to.lat, r.from.lng, r.to.lng].every(Number.isFinite));
  if (!f) return { lat: 24, lng: 124, altitude: 2.28 };
  const delta = (f.to.lng - f.from.lng + 540) % 360 - 180;
  return { lat: (f.from.lat + f.to.lat) / 2, lng: f.from.lng + delta / 2, altitude: matchMedia("(max-width: 550px)").matches ? 1.76 : 2.14 };
};

// globe.gl accepts HTML in labels. Build with textContent so airport data
// from public links and backups can never inject markup.
function tooltip(...lines) {
  const div = document.createElement("div");
  div.className = "globe-tip";
  lines.forEach((text, i) => {
    const el = document.createElement(i ? "span" : "b");
    el.textContent = text;
    div.appendChild(el);
  });
  return div.outerHTML;
}

function GlobeView({ flights, selectedId, onSelect, autoRotate = true, onReady, onError, focusFlight = null, theme = "light", paused = false }) {
  // While a modal covers the stage there is nothing to see, so the WebGL loop
  // stops entirely instead of burning CPU/battery (and starving the modal's
  // own frames on slow phones).
  const pausedRef = useRef(paused);
  const elRef = useRef(null);
  const globeRef = useRef(null);
  const flightsRef = useRef(flights);
  const selRef = useRef(selectedId);
  const focusRef = useRef(focusFlight ? focusFlight.id : null);
  const palRef = useRef(paletteFor(theme));
  const flyTween = useRef(null);

  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isHot = (d) => d.id === selRef.current || d.id === focusRef.current;

  // GSAP-driven camera that travels the great-circle arc origin → destination,
  // arcing high in the middle and zooming in on landing.
  const flyAlongArc = (from, to, km) => {
    const world = globeRef.current;
    if (!world) return;
    world.controls().autoRotate = false;
    if (flyTween.current) flyTween.current.kill();

    if (reduced) {
      world.pointOfView({ lat: to.lat, lng: to.lng, altitude: 1.5 }, 0);
      return;
    }

    const toRad = (d) => d * Math.PI / 180;
    const φ1 = toRad(from.lat), λ1 = toRad(from.lng);
    const φ2 = toRad(to.lat),   λ2 = toRad(to.lng);
    const cosD = Math.sin(φ1)*Math.sin(φ2) + Math.cos(φ1)*Math.cos(φ2)*Math.cos(λ2-λ1);
    const angDist = Math.acos(Math.max(-1, Math.min(1, cosD)));

    // camera altitude envelope: rise over the arc, zoom in on arrival
    const dist = km || 8000;
    const startAlt = 1.8;
    const endAlt   = 1.38;
    const peakBump = Math.min(2.0, dist / 7000); // taller bump for longer routes
    const durationSec = Math.min(3.2, Math.max(1.65, dist / 4400));

    // A single eased scalar is enough to drive the great-circle flight.
    const start = performance.now();
    let frame;
    const tick = now => {
        const p = Math.min(1, Math.max(0, (now - start) / (durationSec * 1000)));
        const t = p < .5 ? 2*p*p : 1 - 2*(1-p)*(1-p);
        let lat, lng;
        if (angDist < 0.001) {
          lat = from.lat; lng = from.lng;
        } else {
          const sinD = Math.sin(angDist);
          const A = Math.sin((1 - t) * angDist) / sinD;
          const B = Math.sin(t * angDist) / sinD;
          const x = A*Math.cos(φ1)*Math.cos(λ1) + B*Math.cos(φ2)*Math.cos(λ2);
          const y = A*Math.cos(φ1)*Math.sin(λ1) + B*Math.cos(φ2)*Math.sin(λ2);
          const z = A*Math.sin(φ1) + B*Math.sin(φ2);
          lat = Math.atan2(z, Math.sqrt(x*x + y*y)) * 180 / Math.PI;
          // unwrap longitude to avoid 180°/-180° flip
          const rawLng = Math.atan2(y, x) * 180 / Math.PI;
          const prev = world.pointOfView().lng;
          let diff = rawLng - prev;
          if (diff > 180) diff -= 360;
          if (diff < -180) diff += 360;
          lng = prev + diff;
        }
        // altitude: starts at startAlt, peaks mid-flight, settles at endAlt
        const altitude = startAlt + (endAlt - startAlt) * t + peakBump * Math.sin(t * Math.PI);
        world.pointOfView({ lat, lng, altitude }, 0);
        if (p < 1) frame = requestAnimationFrame(tick);
    };
    flyTween.current = { kill() { cancelAnimationFrame(frame); } };
    frame = requestAnimationFrame(tick);
  };

  // A flight's from/to should always carry valid coordinates (embedded at
  // add-time), but if one somehow doesn't — an older-schema record, a
  // partial sync — re-derive it from the current airport database via its
  // code rather than just dropping the flight outright. Losing a whole
  // route from the globe because of a recoverable data gap was worse than
  // the crash this was meant to prevent.
  const repairEndpoint = (point, code) => {
    if (point && isFinite(point.lat) && isFinite(point.lng)) return point;
    const a = code && ATLAS.AIRPORTS[code];
    return a ? { code, ...a } : null;
  };
  const sanitizeFlight = (f) => {
    if (!f) return null;
    const from = repairEndpoint(f.from, f.o || (f.from && f.from.code));
    const to = repairEndpoint(f.to, f.d || (f.to && f.to.code));
    if (!from || !to) {
      return null;
    }
    return from === f.from && to === f.to ? f : { ...f, from, to };
  };

  // The init effect runs before the data effect, even on a static atlas.
  const applyFlights = (world, list) => {
    const valid = (list || []).map(sanitizeFlight).filter(Boolean);
    world.arcsData(valid);
    const seen = {};
    const pts = [];
    valid.forEach((f) => {
      [f.from, f.to].forEach((p) => {
        if (p && !seen[p.code]) { seen[p.code] = 1; pts.push(p); }
      });
    });
    world.pointsData(pts);
  };

  // ---- init once ----
  useEffect(() => {
    if (!window.Globe || !elRef.current) return;
    const P = palRef.current;
    let world;
    try {
      world = Globe({ rendererConfig: { antialias: true }, animateIn: !reduced })(elRef.current)
        .backgroundColor("rgba(0,0,0,0)")
        .width(elRef.current.clientWidth).height(elRef.current.clientHeight)
        .showAtmosphere(true).atmosphereColor(P.atmosphere)
        .atmosphereAltitude(0.11).showGraticules(true);
    } catch {
      onError();
      return;
    }

    // ocean sphere
    const mat = world.globeMaterial();
    mat.color.set(P.ocean);
    mat.shininess = 4;
    if (mat.specular) mat.specular.set(P.specular);
    if (mat.emissive) { mat.emissive.set(P.emissive); mat.emissiveIntensity = 0.6; }

    // Newer three.js (r155+) changed lighting intensities — boost lights so the
    // Phong globe reads clearly without depending on a global THREE.
    try {
      const existing = world.lights ? world.lights() : [];
      if (existing && existing.length) {
        existing.forEach((l) => {
          l.intensity = l.type === "AmbientLight" ? 2.2 : 3.0;
          if (l.color) l.color.set(l.type === "AmbientLight" ? 0xffffff : 0xfff1da);
        });
        const dir = existing.find((l) => l.type === "DirectionalLight");
        if (dir) {
          const rim = new dir.constructor(0x9fc6cf, 1.4);
          rim.position.set(-1, -0.5, -0.9);
          world.lights([...existing, rim]);
        } else { world.lights(existing); }
      }
    } catch (e) { /* noop */ }

    // arcs — hotter (selected / currently-flying) arcs are brighter, thicker,
    // and dash faster, like a plane actively tracing the route.
    world
      .arcStartLat((d) => d.from.lat)
      .arcStartLng((d) => d.from.lng)
      .arcEndLat((d) => d.to.lat)
      .arcEndLng((d) => d.to.lng)
      .arcColor((d) =>
        isHot(d)
          ? [palRef.current.arcSelA, palRef.current.arcSelB]
          : [palRef.current.arcA, palRef.current.arcB]
      )
      .arcStroke((d) => (isHot(d) ? 1.4 : 0.68))
      // altitude: longer routes arc much higher so transoceanic paths are visible
      .arcAltitude((d) => {
        const km = d.km || Math.round((d.miles || 0) * 1.60934);
        return Math.min(0.46, Math.max(0.075, km / 29000));
      })
      // non-hot: solid static line; hot: a short bright pulse chases along the
      // route (from → to) on a loop, so the selected flight reads as "in motion".
      .arcDashLength((d) => (isHot(d) && !reduced ? 0.55 : 1))
      .arcDashGap((d) => (isHot(d) && !reduced ? 0.45 : 0))
      .arcDashInitialGap(0)
      .arcDashAnimateTime((d) => (isHot(d) && !reduced ? 1600 : 0))
      .arcsTransitionDuration(reduced ? 0 : 440)
      .arcLabel((d) => tooltip(`${d.from.code} → ${d.to.code}`, `${d.from.city} – ${d.to.city}`, `${UI.fmtNum(d.miles)} mi · ${d.year}`))
      .onArcClick((d) => onSelectRef.current?.(d.id));

    // airport points
    world
      .pointLat((d) => d.lat)
      .pointLng((d) => d.lng)
      .pointColor(() => palRef.current.point)
      .pointAltitude(0.012)
      .pointRadius((d) => (focusRef.current && (d.code === focusEnd(0) || d.code === focusEnd(1)) ? 0.4 : 0.22))
      .pointsMerge(false)
      .pointsTransitionDuration(reduced ? 0 : 440)
      .pointLabel((d) => tooltip(d.code, `${d.city}, ${d.country}`))
      .onPointClick((d) => {
        // clicking an airport highlights the first connected flight
        const match = flightsRef.current.find(
          (f) => (f.from && f.from.code) === d.code || (f.to && f.to.code) === d.code
        );
        if (match) onSelectRef.current?.(match.id);
      });

    function focusEnd(i) {
      const f = flightsRef.current.find((x) => x.id === focusRef.current);
      if (!f) return null;
      const p = i === 0 ? f.from : f.to;
      return p ? p.code : null;
    }

    // rings for the focused endpoints
    world
      .ringColor(() => (t) => `rgba(210,154,60,${Math.sqrt(1 - t)})`)
      .ringMaxRadius(4)
      .ringPropagationSpeed(2.2)
      .ringRepeatPeriod(900);

    // controls
    const controls = world.controls();
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.42;
    controls.enableDamping = true;
    controls.dampingFactor = 0.12;
    controls.minDistance = 180;
    controls.maxDistance = 600;
    controls.addEventListener("start", () => {
      controls.autoRotate = false;
      if (flyTween.current) flyTween.current.kill();
    });
    let resumeT;
    controls.addEventListener("end", () => {
      clearTimeout(resumeT);
      resumeT = setTimeout(() => { controls.autoRotate = autoRotateRef.current; }, 2600);
    });

    world.pointOfView(UI.centerOf(flightsRef.current), 0);

    // Vintage land polygons are a pinned same-origin asset. Browser/CDN caching
    // now handles repeat visits without duplicating ~500 KB in localStorage or
    // making the globe depend on GitHub Raw being reachable at runtime.
    const drawLand = (features) => {
      world
        .polygonsData(features.filter((f) => f.properties && f.properties.ISO_A2 !== "AQ"))
        .polygonCapColor(() => palRef.current.land)
        .polygonSideColor(() => "rgba(31,77,61,0.25)")
        .polygonStrokeColor(() => palRef.current.landEdge)
        .polygonAltitude(0.008);
    };
    const ctrl = new AbortController();
    fetch(COUNTRIES_URL, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
      .then((geo) => drawLand(geo.features))
      .catch(() => { if (!ctrl.signal.aborted) onError(); });

    globeRef.current = world;
    onReady && onReady(world);

    const renderer = world.renderer();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    const onVis = () => {
      if (document.hidden || pausedRef.current) world.pauseAnimation();
      else world.resumeAnimation();
    };
    document.addEventListener("visibilitychange", onVis);

    const ro = new ResizeObserver(() => {
      if (!elRef.current) return;
      world.width(elRef.current.clientWidth).height(elRef.current.clientHeight);
    });
    ro.observe(elRef.current);

    return () => {
      ro.disconnect();
      ctrl.abort();
      clearTimeout(resumeT);
      flyTween.current?.kill();
      world.pauseAnimation();
      world._destructor?.();
      renderer.dispose();
      renderer.forceContextLoss?.();
      globeRef.current = null;
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
    const world = globeRef.current;
    if (!world) return;
    try {
      if (paused || document.hidden) world.pauseAnimation && world.pauseAnimation();
      else world.resumeAnimation && world.resumeAnimation();
    } catch (e) { /* older globe.gl without pause support — keep rendering */ }
  }, [paused]);

  // keep autoRotate intent in a ref for the resume timer
  const autoRotateRef = useRef(autoRotate);
  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (globeRef.current) globeRef.current.controls().autoRotate = autoRotate;
  }, [autoRotate]);

  // ---- theme change: re-tint globe ----
  useEffect(() => {
    palRef.current = paletteFor(theme);
    const world = globeRef.current;
    if (!world) return;
    const P = palRef.current;
    const mat = world.globeMaterial();
    mat.color.set(P.ocean);
    if (mat.specular) mat.specular.set(P.specular);
    if (mat.emissive) mat.emissive.set(P.emissive);
    world.atmosphereColor(P.atmosphere);
    world
      .arcColor(world.arcColor())
      .pointColor(() => P.point)
      .polygonCapColor(() => P.land)
      .polygonStrokeColor(() => P.landEdge);
  }, [theme]);

  // ---- flights change ----
  useEffect(() => {
    flightsRef.current = flights;
    const world = globeRef.current;
    if (!world) return;
    applyFlights(world, flights);
    if (!focusFlight) world.pointOfView(UI.centerOf(flights), reduced ? 0 : 420);
  }, [flights]);

  // ---- highlight (selection) recolor without moving camera ----
  useEffect(() => {
    selRef.current = selectedId;
    const world = globeRef.current;
    if (!world) return;
    world.arcColor(world.arcColor()).arcStroke(world.arcStroke())
         .arcDashLength(world.arcDashLength()).arcDashGap(world.arcDashGap())
         .arcDashAnimateTime(world.arcDashAnimateTime());
  }, [selectedId]);

  // ---- focus change: recolor + rings + CAMERA ZOOM (selection or replay) ----
  useEffect(() => {
    focusRef.current = focusFlight ? focusFlight.id : null;
    const world = globeRef.current;
    if (!world) return;

    // re-trigger arc + point accessors so the hot styling applies
    world.arcColor(world.arcColor()).arcStroke(world.arcStroke())
         .arcDashLength(world.arcDashLength()).arcDashGap(world.arcDashGap())
         .arcDashAnimateTime(world.arcDashAnimateTime())
         .pointRadius(world.pointRadius());

    const focus = sanitizeFlight(focusFlight);
    if (focus) {
      world.ringsData(reduced ? [] : [focus.from, focus.to]);
      flyAlongArc(focus.from, focus.to, focus.km);
    } else {
      flyTween.current?.kill();
      world.ringsData([]);
      world.pointOfView(UI.centerOf(flightsRef.current), reduced ? 0 : 420);
    }
  }, [focusFlight]);

  return <div ref={elRef} className="globe-canvas" />;
}

UI.GlobeView = GlobeView;
