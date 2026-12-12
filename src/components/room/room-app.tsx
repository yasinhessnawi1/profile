"use client";

// The home page. Two ways to see the same content:
//  - the room: a desk at night, the monitor runs the projects, diplomas hang on
//    the wall and experience is pinned to the board (three.js, loaded lazily);
//  - the page: everything as one readable page (phones, no WebGL, "Read as page").
// The boot script picks one before the first paint (html[data-mode]).
import "./room.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ACCENTS, CONTENT, type Copy, type Lang, type ProjectId } from "./content";
import { MonitorPage, ORDER, type Tab } from "./monitor-page";
import { PageView } from "./page-view";
import { mix } from "./color";

type Place = "desk" | "screen" | "wall" | "board";
type Sel = { kind: "cred" | "exp"; id: string } | null;
type RoomApi = {
  focus(p: Place | { kind: string; id: string }, o?: { panel?: number }): void;
  setPanel(px: number): void;
  setGlow(hex: string, k?: number): void;
  setContent(c: unknown): void;
  skipIntro(): void;
  pause(v: boolean): void;
  dispose(): void;
};

const FONTS = {
  serif: '"Fraunces Variable", "Iowan Old Style", Georgia, serif',
  sans: '"Bricolage Grotesque Variable", system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
};
const SEAL: Record<string, string> = { coral: "#ff2d6b", cyan: "#2fd4ff", warm: "#ffae42", violet: "#8a74ff", green: "#19e08c" };

const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch {} },
};

const sceneContent = (L: Copy) => ({
  credentials: L.credentials,
  experience: L.experience,
  labels: { experienceT: L.room.experienceT, awardedTo: L.room.awardedTo, inProgress: L.room.inProgress, kinds: L.room.kinds },
  photo: CONTENT.portrait.src,
});

export function RoomApp({ locale }: { locale: Lang }) {
  const [lang, setLang] = useState<Lang>(locale);
  const [mode, setMode] = useState<"room" | "page" | null>(null);
  const L = CONTENT[lang];

  useEffect(() => { setMode(document.documentElement.dataset.mode === "room" ? "room" : "page"); }, []);

  const switchMode = useCallback((m: "room" | "page", remember = true) => {
    document.documentElement.dataset.mode = m;
    if (remember) store.set("room-mode", m);
    setMode(m);
    if (m === "page") window.scrollTo(0, 0);
  }, []);
  const switchLang = useCallback((l: Lang) => {
    setLang(l);
    document.documentElement.lang = l === "no" ? "nb" : "en";
    const u = new URL(window.location.href);
    u.pathname = l === "no" ? "/no" : "/";
    window.history.replaceState(window.history.state, "", u.toString());
  }, []);

  return (
    <>
      <PageView L={L} lang={lang} onLang={switchLang} onRoom={() => switchMode("room")} />
      {mode === "room" ? <Room L={L} lang={lang} onLang={switchLang} onPage={(remember) => switchMode("page", remember)} /> : null}
    </>
  );
}

function Room({ L, lang, onLang, onPage }: { L: Copy; lang: Lang; onLang(l: Lang): void; onPage(remember?: boolean): void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [pageEl] = useState(() => { const d = document.createElement("div"); d.className = "mp-host"; return d; });
  const api = useRef<RoomApi | null>(null);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [place, setPlace] = useState<Place>("desk");
  const [sel, setSel] = useState<Sel>(null);
  const [tab, setTab] = useState<Tab>("projects");
  const [project, setProject] = useState<ProjectId>(ORDER[0]);
  const [hint, setHint] = useState(true);
  const glow = useRef<[string, number]>(["#dfe6ff", 1]);
  const placeRef = useRef(place); placeRef.current = place;

  const panelPx = () => (window.innerWidth < 760 ? Math.round(Math.min(window.innerHeight * 0.46, 420)) + 84 : 420);

  const go = useCallback((p: Place) => {
    setSel(null); setPlace(p); setHint(false);
    api.current?.focus(p, { panel: 0 });
  }, []);
  const open = useCallback((s: NonNullable<Sel>) => {
    setSel(s); setPlace(s.kind === "cred" ? "wall" : "board"); setHint(false);
    api.current?.focus(s, { panel: panelPx() });
  }, []);
  const close = useCallback(() => {
    setSel((s) => { if (s) api.current?.focus(s.kind === "cred" ? "wall" : "board", { panel: 0 }); return null; });
  }, []);

  const onSelect = useRef<(h: { kind: string | null; id?: string }) => void>(() => {});
  onSelect.current = (h) => {
    setHint(false);
    if (h.kind === "cred" || h.kind === "exp") open({ kind: h.kind, id: h.id as string });
    else if (h.kind === "board") { if (sel) close(); else go("board"); }
    else if (h.kind === "screen") go("screen");
    else if (h.kind === "dbl") go(placeRef.current === "desk" ? "screen" : "desk");
    else if (sel) close();
  };

  // build the room once
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        await Promise.all([
          document.fonts.load(`620 40px ${FONTS.serif}`), document.fonts.load(`italic 500 40px ${FONTS.serif}`),
          document.fonts.load(`600 20px ${FONTS.sans}`), document.fonts.load(`700 20px ${FONTS.sans}`),
        ]);
      } catch {}
      const { createRoom } = await import("./scene/room");
      if (dead || !stageRef.current) return;
      const a = (await createRoom({
        container: stageRef.current, pageEl, fonts: FONTS, content: sceneContent(L),
        onProgress: (p: number) => setProgress(p),
        onSelect: (h: { kind: string | null; id?: string }) => onSelect.current(h),
      })) as RoomApi;
      if (dead) { a.dispose(); return; }
      api.current = a;
      a.setGlow(glow.current[0], glow.current[1]);
      setReady(true);
    })().catch((e) => { console.error(e); if (!dead) onPage(false); });
    return () => { dead = true; api.current?.dispose(); api.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // language: repaint the frames and cards
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } api.current?.setContent(sceneContent(L)); }, [L]);

  // the page sets the colour of the room
  const onAccent = useCallback((hex: string, k: number) => {
    const c = mix("#e6ecff", hex, 0.62);
    glow.current = [c, k];
    api.current?.setGlow(c, k);
  }, []);
  const onTouch = useCallback(() => { setHint(false); if (placeRef.current !== "screen") go("screen"); }, [go]);

  // keys: Esc steps back, arrows step through the frames or cards
  const items = sel ? (sel.kind === "cred" ? L.credentials.map((c) => c.id) : L.experience.map((x) => x.id)) : [];
  const step = useCallback((d: number) => {
    if (!sel) return;
    const i = items.indexOf(sel.id), n = items.length;
    open({ kind: sel.kind, id: items[(i + d + n) % n] });
  }, [sel, items, open]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") { if (sel) close(); else if (place !== "desk") go("desk"); }
      else if (sel && (e.key === "ArrowRight" || e.key === "ArrowDown")) { e.preventDefault(); step(1); }
      else if (sel && (e.key === "ArrowLeft" || e.key === "ArrowUp")) { e.preventDefault(); step(-1); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [sel, place, close, go, step]);
  useEffect(() => { const t = setTimeout(() => setHint(false), 11000); return () => clearTimeout(t); }, []);
  useEffect(() => { const r = () => { if (sel) api.current?.setPanel(panelPx()); }; window.addEventListener("resize", r); return () => window.removeEventListener("resize", r); }, [sel]);
  useEffect(() => { const v = () => api.current?.pause(document.hidden); document.addEventListener("visibilitychange", v); return () => document.removeEventListener("visibilitychange", v); }, []);

  const cred = sel?.kind === "cred" ? L.credentials.find((c) => c.id === sel.id) : null;
  const exp = sel?.kind === "exp" ? L.experience.find((x) => x.id === sel.id) : null;
  const acc = cred ? SEAL[cred.seal] : exp ? (ACCENTS as Record<string, string>)[exp.pin] : "#ff2d6b";

  return (
    <div className={`room${ready ? " is-ready" : ""}`} aria-label="Yasin Hessnawi's room">
      <div className="room-stage" ref={stageRef} />
      {createPortal(
        <MonitorPage L={L} lang={lang} tab={tab} setTab={setTab} project={project} setProject={setProject} onAccent={onAccent} onTouch={onTouch} />,
        pageEl,
      )}
      <div className="room-load" role="progressbar" aria-label={L.room.loading} aria-valuenow={Math.round(progress * 100)} style={{ ["--p" as string]: progress }}>
        <i /><span>{L.room.loading}</span>
      </div>

      <div className="room-hud">
        <a className="room-mark" href={lang === "no" ? "/no" : "/"} onClick={(e) => { e.preventDefault(); go("desk"); }}>
          <i className="lr-dot" aria-hidden="true" />
          <span><b>Yasin Hessnawi</b><small>{L.room.role} · {L.ui.brand.split(" · ")[1]}</small></span>
        </a>
        <div className="room-tools">
          <button type="button" className="lr-pill" aria-pressed={lang === "en"} onClick={() => onLang("en")}>EN</button>
          <button type="button" className="lr-pill" aria-pressed={lang === "no"} onClick={() => onLang("no")}>NO</button>
          <a className="lr-pill ring" href={CONTENT.cv(lang)}>{L.room.cv} ↓</a>
          <button type="button" className="lr-pill ring" onClick={() => onPage(true)}><span className="opt">{L.room.readPage}</span><span className="opt-short" aria-hidden="true">{L.room.pageShort}</span></button>
        </div>
        <p className={`room-hint${hint ? "" : " is-off"}`}>{L.room.hint}</p>
        <nav className="room-places" aria-label="Places">
          {(["desk", "screen", "wall", "board"] as Place[]).map((p) => (
            <button key={p} type="button" className="lr-pill" aria-pressed={place === p && !sel} onClick={() => go(p)}>{L.room.places[p]}</button>
          ))}
        </nav>
        <aside className={`rp${sel ? " is-on" : ""}`} style={{ ["--acc" as string]: acc }} aria-hidden={!sel} aria-live="polite">
          {cred ? (
            <>
              <p className="rp-kicker">{L.room.kinds[cred.kind as keyof typeof L.room.kinds]} · {cred.date}</p>
              <h2>{cred.title}</h2>
              {cred.field ? <p className="rp-sub">{cred.field}</p> : null}
              <p className="rp-meta">{cred.issuer}</p>
              <div className="rp-body"><p>{cred.note}</p></div>
            </>
          ) : exp ? (
            <>
              <p className="rp-kicker">{L.room.experienceT} · {exp.when}</p>
              <h2>{exp.role}</h2>
              <p className="rp-meta">{exp.org} <span>· {exp.place}</span></p>
              <div className="rp-body"><ul>{exp.points.map((p) => <li key={p}>{p}</li>)}</ul></div>
            </>
          ) : null}
          <div className="rp-nav">
            <button type="button" className="lr-pill ring" onClick={() => step(-1)} aria-label={L.room.prev}>←</button>
            <button type="button" className="lr-pill ring" onClick={() => step(1)} aria-label={L.room.next}>→</button>
            <span className="rp-count">{sel ? `${items.indexOf(sel.id) + 1} / ${items.length}` : ""}</span>
            <span className="grow" />
            <button type="button" className="lr-pill" onClick={close}>{L.ui.close}</button>
          </div>
        </aside>
      </div>
    </div>
  );
}
