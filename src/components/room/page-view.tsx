"use client";

// The whole site as one readable page, in the room's type and colour. Always
// server-rendered, so the content is there for search engines and screen readers;
// it is what phones, browsers without WebGL and "Read as page" show.
import { useState } from "react";
import { ACCENTS, CONTENT, type Copy, type Lang } from "./content";
import { ORDER } from "./monitor-page";
import { lamp } from "./color";

export const years = (y: string, l: Lang) => (l === "no" ? y.replace("now", "nå") : y);
const PIN = ACCENTS as Record<string, string>;
const SEAL: Record<string, string> = { coral: "#ff2d6b", cyan: "#1aa9d6", warm: "#c98a2a", violet: "#6a55e8", green: "#12a86c" };

type Err = { name?: string; email?: string; message?: string };

function Contact({ L }: { L: Copy }) {
  const c = L.contact;
  const [errs, setErrs] = useState<Err>({});
  const [sent, setSent] = useState<null | "api" | "mailto">(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget, d = Object.fromEntries(new FormData(f)) as Record<string, string>;
    const next: Err = {
      name: d.name.trim() ? undefined : c.vName,
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim()) ? undefined : c.vEmail,
      message: d.message.trim() ? undefined : c.vMsg,
    };
    setErrs(next);
    const bad = (["name", "email", "message"] as const).find((k) => next[k]);
    if (bad) { (f.elements.namedItem(bad) as HTMLElement).focus(); return; }
    let ok = false;
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) });
      ok = r.ok && ((await r.json()) as { ok?: boolean }).ok === true;
    } catch {}
    if (!ok) {
      const subj = encodeURIComponent(`Hello from ${d.name.trim()}`);
      const body = encodeURIComponent(`${d.message.trim()}\n\n${d.name.trim()} <${d.email.trim()}>`);
      window.location.href = `mailto:${CONTENT.email}?subject=${subj}&body=${body}`;
    }
    setSent(ok ? "api" : "mailto"); f.reset();
  }
  return (
    <form className="pv-form" noValidate onSubmit={submit}>
      <label>{c.name}<input name="name" autoComplete="name" placeholder={c.namePh} maxLength={200} aria-invalid={!!errs.name} /></label>
      {errs.name ? <small role="alert" style={{ color: "var(--lr-coral)" }}>{errs.name}</small> : null}
      <label>{c.email}<input name="email" type="email" autoComplete="email" placeholder={c.emailPh} maxLength={320} aria-invalid={!!errs.email} /></label>
      {errs.email ? <small role="alert" style={{ color: "var(--lr-coral)" }}>{errs.email}</small> : null}
      <label>{c.message}<textarea name="message" rows={5} placeholder={c.messagePh} maxLength={5000} aria-invalid={!!errs.message} /></label>
      {errs.message ? <small role="alert" style={{ color: "var(--lr-coral)" }}>{errs.message}</small> : null}
      <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
      <div><button className="pv-btn" type="submit">{c.send} →</button></div>
      <p role="status" hidden={!sent} style={{ color: "var(--lr-dim-2)", margin: 0 }}>{sent === "api" ? c.sentApi : c.sent}</p>
    </form>
  );
}

export function PageView({ L, lang, onLang, onRoom }: { L: Copy; lang: Lang; onLang(l: Lang): void; onRoom(): void }) {
  const [first, ...rest] = L.hero.split(", ");
  const nav: [string, string][] = [["projects", L.room.projectsT], ["experience", L.room.experienceT], ["diplomas", L.room.places.wall], ["about", L.about.title], ["notes", L.room.tabs.notes], ["contact", L.room.tabs.contact]];
  const prog = (id: string) => (L.projects as Record<string, { results?: string[]; highlights?: string[] }>)[id];
  return (
    <div className="pv" lang={lang === "no" ? "nb" : "en"}>
      <header className="pv-bar">
        <a className="pv-mark" href={lang === "no" ? "/no" : "/"}><i className="lr-dot" aria-hidden="true" />Yasin Hessnawi</a>
        <nav className="pv-nav" aria-label="Sections">
          {nav.map(([id, t]) => <a key={id} className="lr-pill" href={`#${id}`}>{t}</a>)}
        </nav>
        <div className="pv-tools">
          <button type="button" className="lr-pill" aria-pressed={lang === "en"} onClick={() => onLang("en")}>EN</button>
          <button type="button" className="lr-pill" aria-pressed={lang === "no"} onClick={() => onLang("no")}>NO</button>
          <button type="button" className="lr-pill ring needs-gl opt" onClick={onRoom}>{L.room.enterRoom}</button>
        </div>
      </header>

      <main>
        <section className="pv-hero">
          <div className="pv-lamp" style={{ ...lamp("#ff2d6b"), left: "-12%", top: "-30%", width: 720, height: 720, background: "radial-gradient(closest-side, rgba(255,45,107,.38), rgba(255,45,107,.12) 55%, transparent)" }} />
          <div className="pv-lamp" style={{ right: "-14%", top: "10%", width: 640, height: 640, background: "radial-gradient(closest-side, rgba(47,212,255,.26), rgba(47,212,255,.08) 55%, transparent)" }} />
          <div className="pv-wrap">
            <p className="pv-kicker">{L.ui.brand}</p>
            <h1 className="pv-h1">{first}{rest.length ? <>, <em>{rest.join(", ")}</em></> : null}</h1>
            <p className="pv-lead">{L.bio}</p>
            <div className="pv-cta">
              <button type="button" className="pv-btn needs-gl" onClick={onRoom}>{L.room.enterRoom} →</button>
              <a className="pv-btn ghost" href={CONTENT.cv(lang)}>{L.about.resume} ↓</a>
              <a className="pv-btn ghost" href="#contact">{L.room.tabs.contact}</a>
            </div>
          </div>
        </section>

        <section className="pv-sec" id="projects">
          <div className="pv-wrap">
            <p className="pv-kicker">{L.ui.count(ORDER.length)}</p>
            <h2 className="pv-h2">{L.room.projectsT}</h2>
            <div className="pv-grid">
              {ORDER.map((id) => {
                const f = CONTENT.P[id], p = L.projects[id], extra = prog(id), list = extra.results || extra.highlights;
                return (
                  <article key={id} className="pv-card" style={lamp(f.accent)}>
                    <span className="meta">{L.ui.filters[f.cat]}{f.years ? ` · ${years(f.years, lang)}` : ""}</span>
                    <h3>{p.title}</h3>
                    {p.meta ? <span className="meta" style={{ marginTop: 6 }}>{p.meta}</span> : null}
                    <p className="hook">{p.hook}</p>
                    {p.body ? <p className="body">{p.body}</p> : null}
                    {list ? <ul>{list.map((r) => <li key={r}>{r}</li>)}</ul> : null}
                    <div className="foot">
                      {f.links.map((l) => <a key={l.href} className="pv-tag link" href={l.href} target="_blank" rel="noopener noreferrer">{L.ui.links[l.k]} ↗</a>)}
                      {f.tags.map((t) => <span key={t} className="pv-tag">{t}</span>)}
                    </div>
                  </article>
                );
              })}
            </div>
            <p style={{ marginTop: 22, color: "var(--lr-dim)" }}>
              {L.ui.smaller}: {L.smaller.map(([a, b]) => (b ? `${a} (${b})` : a)).join(" · ")}
            </p>
          </div>
        </section>

        <section className="pv-sec" id="experience">
          <div className="pv-wrap">
            <h2 className="pv-h2">{L.room.experienceT}</h2>
            <ol className="pv-tl">
              {L.experience.map((x) => (
                <li key={x.id} style={lamp(PIN[x.pin] || "#ff2d6b")}>
                  <span className="when">{x.when}</span>
                  <h3>{x.role}</h3>
                  <p className="org">{x.org} <span>· {x.place}</span></p>
                  <ul>{x.points.map((p) => <li key={p}>{p}</li>)}</ul>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="pv-sec" id="diplomas">
          <div className="pv-wrap">
            <h2 className="pv-h2">{L.room.credentialsT}</h2>
            <div className="pv-wall">
              {L.credentials.map((c) => (
                <figure key={c.id} style={{ margin: 0, ["--acc" as string]: SEAL[c.seal] }}>
                  <div className={`pv-cred${c.kind === "progress" ? " is-progress" : ""}`}>
                    <div className="paper">
                      <p className="iss">{c.issuer}</p>
                      <p className="kind">{L.room.kinds[c.kind as keyof typeof L.room.kinds]}</p>
                      <h3>{c.title}</h3>
                      {c.field ? <p className="field">{c.field}</p> : null}
                      <p className="date">{c.date}</p>
                    </div>
                  </div>
                  <figcaption className="pv-note">{c.note}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="pv-sec" id="about">
          <div className="pv-wrap">
            <h2 className="pv-h2">{L.about.title}</h2>
            <div className="pv-two">
              <div>
                <p className="pv-h3">{L.room.educationT}</p>
                {L.about.eduItems.map((e) => (
                  <p key={e.role} style={{ margin: "0 0 14px" }}><b>{e.role}</b><br /><span style={{ color: "var(--lr-dim-2)" }}>{e.org} · {e.when}</span>{e.text ? <><br /><span style={{ color: "var(--lr-dim)" }}>{e.text}</span></> : null}</p>
                ))}
                <p className="pv-h3" style={{ marginTop: 26 }}>{L.about.languagesT}</p>
                <div className="pv-chips">{L.about.languages.map((l) => <span key={l} className="pv-tag">{l}</span>)}</div>
              </div>
              <div>
                {L.about.toolkit.map(([h, items]) => (
                  <div key={h}>
                    <p className="pv-h3">{h}</p>
                    <div className="pv-chips">{items.map((i) => <span key={i} className="pv-tag">{i}</span>)}</div>
                  </div>
                ))}
                <p style={{ color: "var(--lr-dim)", margin: 0 }}>{L.about.sdd}</p>
              </div>
            </div>
            <div className="pv-stats">
              {L.about.stats.map(([b, s]) => <div key={b} className="pv-stat"><b>{b}</b><span>{s}</span></div>)}
            </div>
          </div>
        </section>

        <section className="pv-sec" id="notes">
          <div className="pv-wrap">
            <h2 className="pv-h2">{L.notesT.title}</h2>
            <p style={{ margin: "-18px 0 26px", color: "var(--lr-dim-2)", maxWidth: "40em" }}>{L.notesT.sub} {L.notesT.english}</p>
            <ul className="pv-notes">
              {L.notes.map((n) => (
                <li key={n.slug}><a href={n.href}><span>{n.title}</span><small>{n.level === "m" ? L.notesT.masters : L.notesT.bachelor}</small></a></li>
              ))}
            </ul>
          </div>
        </section>

        <section className="pv-sec" id="contact">
          <div className="pv-wrap pv-two">
            <div>
              <h2 className="pv-h2">{L.contact.title}</h2>
              <p style={{ color: "var(--lr-dim-2)", marginTop: -14 }}>{L.contact.body}</p>
              <div className="pv-cta">
                <a className="pv-btn" href={`mailto:${CONTENT.email}`}>{CONTENT.email}</a>
                <a className="pv-btn ghost" href={CONTENT.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
                <a className="pv-btn ghost" href={CONTENT.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              </div>
            </div>
            <Contact L={L} />
          </div>
        </section>
      </main>

      <footer className="pv-foot">
        <div className="pv-wrap">
          <span>© {new Date().getFullYear()} Yasin Hessnawi · {L.ui.footer}</span>
          <span><a href={CONTENT.cv(lang)}>{L.about.resume}</a> · <button type="button" className="needs-gl" onClick={onRoom} style={{ background: "none", border: 0, color: "inherit", font: "inherit", cursor: "pointer", padding: 0, textDecoration: "underline" }}>{L.room.enterRoom}</button></span>
        </div>
      </footer>
    </div>
  );
}
