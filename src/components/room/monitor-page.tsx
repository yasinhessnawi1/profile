"use client";

// The page on the monitor: 1280 x 720 CSS px, placed in the room by CSS3DRenderer.
// It is real DOM, so links, focus and scrolling behave like any page.
import { useEffect, useRef, useState } from "react";
import { CONTENT, type Copy, type Lang, type ProjectId } from "./content";
import { lamp } from "./color";

export type Tab = "projects" | "about" | "notes" | "contact";
const TOUR_MS = 7000;
export const ORDER = [...CONTENT.order].sort((a, b) => CONTENT.P[a].featured - CONTENT.P[b].featured);

const titleClass = (t: string) => (t.length > 22 ? "mp-title is-xlong" : t.length > 11 ? "mp-title is-long" : "mp-title");

export function MonitorPage({
  L, lang, tab, setTab, project, setProject, onAccent, onTouch,
}: {
  L: Copy; lang: Lang; tab: Tab; setTab: (t: Tab) => void;
  project: ProjectId; setProject: (p: ProjectId) => void;
  onAccent: (hex: string, k: number) => void; onTouch: () => void;
}) {
  const order = ORDER;
  const [touring, setTouring] = useState(true);
  const listRef = useRef<HTMLOListElement>(null);
  const facts = CONTENT.P[project], copy = L.projects[project];
  const idx = order.indexOf(project);

  // the tour: step through the projects until someone touches the page
  useEffect(() => {
    if (!touring || tab !== "projects") return;
    const t = setTimeout(() => setProject(order[(idx + 1) % order.length]), TOUR_MS);
    return () => clearTimeout(t);
  }, [touring, tab, idx, order, setProject]);

  useEffect(() => {
    const row = listRef.current?.querySelector<HTMLElement>(`[data-id="${project}"]`);
    if (row && listRef.current) {
      const l = listRef.current, top = row.offsetTop - l.clientHeight / 2 + row.clientHeight / 2;
      l.scrollTo({ top, behavior: "smooth" });
    }
  }, [project]);

  // the room takes its light from what is on screen
  useEffect(() => {
    if (tab === "projects") onAccent(facts.accent, 1);
    else onAccent(tab === "contact" ? "#ff2d6b" : tab === "notes" ? "#2fd4ff" : "#ffae42", 0.8);
  }, [tab, facts.accent, onAccent]);

  const stop = () => { if (touring) setTouring(false); onTouch(); };
  const cat = L.ui.filters[facts.cat];

  return (
    <div className="mp" style={lamp(tab === "projects" ? facts.accent : tab === "contact" ? "#ff2d6b" : tab === "notes" ? "#2fd4ff" : "#ffae42")} onPointerDown={stop} lang={lang === "no" ? "nb" : "en"}>
      <header className="mp-bar">
        <span className="mp-mark"><i className="lr-dot" aria-hidden="true" />Yasin Hessnawi</span>
        <nav className="mp-nav" aria-label={L.room.places.screen}>
          {(["projects", "about", "notes", "contact"] as Tab[]).map((t) => (
            <button key={t} type="button" className="mp-tab" aria-pressed={tab === t} onClick={() => setTab(t)}>{L.room.tabs[t]}</button>
          ))}
        </nav>
        <a className="mp-ring" href={CONTENT.cv(lang)}>{L.room.cv} ↓</a>
      </header>
      <main className="mp-screens">
        <section className={`mp-screen${tab === "projects" ? " is-on" : ""}`} aria-label={L.room.tabs.projects}>
          <div className="mp-lamp" style={{ left: -380, top: 250, width: 860, height: 860 }} />
          <div className="mp-proj" key={project}>
            <p className="mp-kicker"><b>{String(idx + 1).padStart(2, "0")}</b> / {String(order.length).padStart(2, "0")} · {cat}{facts.years ? ` · ${lang === "no" ? facts.years.replace("now", "nå") : facts.years}` : ""}</p>
            <h1 className={titleClass(copy.title)}>{copy.title}</h1>
            <p className="mp-hook">{copy.hook}</p>
            {copy.body ? <p className="mp-body">{copy.body}</p> : null}
            <div className="mp-foot">
              {facts.links.map((l) => (
                <a key={l.href} className="mp-link" href={l.href} target="_blank" rel="noopener noreferrer"><i />{L.ui.links[l.k]} ↗</a>
              ))}
              {facts.tags.slice(0, facts.links.length ? 4 : 6).map((t) => <span key={t} className="mp-tag">{t}</span>)}
            </div>
          </div>
          <ol className="mp-list" ref={listRef} data-scroll>
            {order.map((id, i) => (
              <li key={id}>
                <button type="button" data-id={id} className={`mp-row${touring && id === project ? " is-touring" : ""}`} aria-pressed={id === project} onClick={() => { setTouring(false); setProject(id); }}>
                  <em>{String(i + 1).padStart(2, "0")}</em>
                  <span>{L.projects[id].title}</span>
                  <i style={{ background: CONTENT.P[id].accent }} />
                  {touring && id === project ? <b className="mp-prog" key={`${id}-${i}`} /> : null}
                </button>
              </li>
            ))}
          </ol>
        </section>

        <section className={`mp-screen${tab === "about" ? " is-on" : ""}`} aria-label={L.room.tabs.about}>
          <div className="mp-lamp" style={{ left: 560, top: -260, width: 900, height: 900, opacity: 0.55 }} />
          <div className="mp-about">
            <div>
              <h1 className="mp-big">{lang === "no" ? <>Hei, jeg er <em>Yasin.</em></> : <>Hi, I&apos;m <em>Yasin.</em></>}</h1>
              <p className="mp-p">{L.bio}</p>
              <span className="mp-open"><i />{L.ui.open}</span>
              <div className="mp-chips" style={{ marginTop: 34 }}>
                {[...L.about.toolkit[1][1], ...L.about.toolkit[0][1].slice(0, 3)].map((t) => <span key={t} className="mp-tag">{t}</span>)}
              </div>
            </div>
            <div className="mp-stats">
              {L.about.stats.slice(0, 4).map(([b, s]) => (
                <div key={b} className="mp-stat"><b>{b}</b><span>{s}</span></div>
              ))}
              <div className="mp-chips">
                {L.about.languages.map((l) => <span key={l} className="mp-tag">{l}</span>)}
              </div>
            </div>
          </div>
        </section>

        <section className={`mp-screen${tab === "notes" ? " is-on" : ""}`} aria-label={L.room.tabs.notes}>
          <div className="mp-lamp" style={{ left: -260, top: 220, width: 800, height: 800, opacity: 0.5 }} />
          <div className="mp-notes">
            <div>
              <h1>{L.notesT.title}</h1>
              <p className="mp-p">{L.notesT.sub}</p>
            </div>
            <ol data-scroll>
              {L.notes.map((n) => (
                <li key={n.slug}>
                  <a className="mp-note" href={n.href}>
                    <span>{n.title}</span>
                    <em className={n.level === "m" ? "is-m" : ""}>{n.level === "m" ? "M.Sc" : "B.Eng"}</em>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={`mp-screen${tab === "contact" ? " is-on" : ""}`} aria-label={L.room.tabs.contact}>
          <div className="mp-lamp" style={{ left: 700, top: 150, width: 760, height: 760 }} />
          <div className="mp-contact">
            <h1 className="mp-big">{L.contact.title}</h1>
            <p className="mp-p" style={{ maxWidth: 760 }}>{L.contact.body}</p>
            <div className="mp-mail">
              <a className="mp-link" href={`mailto:${CONTENT.email}`}><i />{CONTENT.email}</a>
              <a className="mp-ring" href={CONTENT.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
              <a className="mp-ring" href={CONTENT.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
