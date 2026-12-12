// Builds the CV as PDF, in the room's type and colour: Fraunces headings,
// Bricolage Grotesque text, pill section labels, the glowing dot.
//
//   node scripts/cv/build.mjs            -> public/resume/yasin-hessnawi-cv-{en,no}.pdf
//   CHROME=/path/to/chrome node scripts/cv/build.mjs
//
// Needs Chrome or Chromium (headless print to PDF) and the @fontsource-variable fonts.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CV, CONTACT } from "./cv-data.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const font = (p) => pathToFileURL(path.join(root, "node_modules/@fontsource-variable", p)).href;
const DOT = { coral: "#ff2d6b", cyan: "#16b4e6", warm: "#f09a2c", violet: "#7a63ff", green: "#14b877" };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const css = `
@font-face { font-family: "Fraunces"; src: url(${font("fraunces/files/fraunces-latin-opsz-normal.woff2")}) format("woff2"); font-weight: 100 900; font-style: normal; }
@font-face { font-family: "Fraunces"; src: url(${font("fraunces/files/fraunces-latin-opsz-italic.woff2")}) format("woff2"); font-weight: 100 900; font-style: italic; }
@font-face { font-family: "Bricolage"; src: url(${font("bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2")}) format("woff2"); font-weight: 200 800; }
@font-face { font-family: "Bricolage"; src: url(${font("bricolage-grotesque/files/bricolage-grotesque-latin-ext-opsz-normal.woff2")}) format("woff2"); font-weight: 200 800; unicode-range: U+0100-024F, U+1E00-1EFF; }
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; }
body { font: 400 8.9pt/1.4 "Bricolage", system-ui, sans-serif; color: #1b1a1f; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page { position: relative; width: 210mm; height: 297mm; padding: 13mm 16mm 14mm; background: #fffcf6; overflow: hidden; }
.page + .page { break-before: page; }
.glow { position: absolute; border-radius: 50%; pointer-events: none; }
header { position: relative; display: grid; grid-template-columns: 1fr auto; gap: 8mm; align-items: end; padding-bottom: 5mm; border-bottom: 0.6pt solid #d9d2c4; }
.mark { display: flex; align-items: center; gap: 3.4mm; }
.dot { width: 4.2mm; height: 4.2mm; border-radius: 50%; background: #050506; box-shadow: 0 0 0 1.2mm rgba(255, 174, 66, .28), 0 0 5mm rgba(255, 140, 40, .55); flex: none; }
h1 { margin: 0; font: 620 30pt/0.95 "Fraunces", Georgia, serif; letter-spacing: -0.025em; }
.role { margin: 2.6mm 0 0 7.6mm; font: italic 430 12.5pt/1.2 "Fraunces", Georgia, serif; color: #5d5850; }
.contact { margin: 0; padding: 0; list-style: none; text-align: right; font-size: 8.3pt; line-height: 1.42; color: #3b3940; }
.contact b { font-weight: 600; color: #1b1a1f; }
.label { display: inline-flex; align-items: center; gap: 2mm; height: 6.2mm; padding: 0 3.6mm; border-radius: 3.1mm; background: #050506; color: #fff4e0; font: 600 8.4pt/1 "Bricolage", sans-serif; letter-spacing: .02em; }
.label i { width: 1.7mm; height: 1.7mm; border-radius: 50%; background: #fff4e0; box-shadow: 0 0 2mm rgba(255, 220, 160, .9); }
section { margin-top: 5mm; }
.lead { margin: 2.6mm 0 0; font-size: 9.5pt; line-height: 1.5; color: #2a292f; max-width: 168mm; }
.entry { position: relative; display: grid; grid-template-columns: 1fr auto; column-gap: 6mm; margin-top: 3.4mm; padding-left: 5mm; break-inside: avoid; }
.entry::before { content: ""; position: absolute; left: 0; top: 1.55mm; width: 2.2mm; height: 2.2mm; border-radius: 50%; background: var(--dot); }
.entry h3 { margin: 0; font: 620 12pt/1.15 "Fraunces", Georgia, serif; letter-spacing: -0.01em; }
.entry .org { margin: 0.8mm 0 0; font-weight: 600; font-size: 9.1pt; }
.entry .org span { font-weight: 400; color: #6a655c; }
.entry .when { font: 500 8.2pt/1.5 ui-monospace, "SF Mono", Menlo, Consolas, monospace; color: #6a655c; white-space: nowrap; text-align: right; }
.entry ul { grid-column: 1 / -1; margin: 1.2mm 0 0; padding: 0; list-style: none; }
.entry li { position: relative; padding-left: 3.6mm; margin: 0 0 0.7mm; color: #34323a; }
.entry li::before { content: ""; position: absolute; left: 0; top: 0.62em; width: 1.2mm; height: 1.2mm; border-radius: 50%; background: #b9b2a6; }
.entry p.text { grid-column: 1 / -1; margin: 1.4mm 0 0; color: #34323a; }
.entry .tags { grid-column: 1 / -1; margin: 1.2mm 0 0; font: 500 7.6pt/1.3 ui-monospace, "SF Mono", Menlo, Consolas, monospace; color: #7d776d; }
.cols { display: grid; grid-template-columns: 1.25fr 1fr; gap: 9mm; }
.rows { margin: 3mm 0 0; padding: 0; list-style: none; }
.rows li { display: grid; grid-template-columns: 1fr auto; column-gap: 4mm; padding: 1.15mm 0; border-bottom: 0.5pt solid #e6dfd2; break-inside: avoid; }
.rows li:last-child { border-bottom: 0; }
.rows b { font-weight: 600; }
.rows small { grid-column: 1 / -1; color: #6a655c; font-size: 8.4pt; }
.rows em { font: 500 8pt/1.5 ui-monospace, Menlo, monospace; font-style: normal; color: #6a655c; }
.skills { margin: 3mm 0 0; display: grid; grid-template-columns: 19mm 1fr; gap: 1.6mm 3mm; font-size: 8.8pt; }
.skills dt { font-weight: 600; }
.skills dd { margin: 0; color: #34323a; }
.langs { display: flex; gap: 2mm; flex-wrap: wrap; margin-top: 3mm; }
.chip { display: inline-flex; align-items: center; gap: 1.6mm; height: 6mm; padding: 0 3mm; border-radius: 3mm; box-shadow: inset 0 0 0 0.6pt #cfc7b8; font-size: 8.6pt; }
.chip span { color: #6a655c; }
footer { position: absolute; left: 16mm; right: 16mm; bottom: 6mm; display: flex; justify-content: space-between; font-size: 7.8pt; color: #8a847a; }
footer b { color: #1b1a1f; font-weight: 600; }
a { color: inherit; text-decoration: none; }
`;

function html(c) {
  const exp = c.experience.map((x) => `
    <div class="entry" style="--dot:${DOT[x.dot]}">
      <div><h3>${esc(x.role)}</h3><p class="org">${esc(x.org)} <span>· ${esc(x.place)}</span></p></div>
      <div class="when">${esc(x.when)}</div>
      <ul>${x.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
    </div>`).join("");
  const proj = c.projects.map((x) => `
    <div class="entry" style="--dot:${DOT[x.dot]}">
      <div><h3>${esc(x.title)}</h3>${x.meta ? `<p class="org"><span>${esc(x.meta)}</span></p>` : ""}</div>
      <div class="when">${esc(x.when)}</div>
      <p class="text">${esc(x.text)}</p>
      <p class="tags">${esc(x.tags)}</p>
    </div>`).join("");
  const edu = c.education.map((e) => `<li><b>${esc(e.title)}</b><em>${esc(e.when)}</em><small>${esc(e.org)} · ${esc(e.place)}${e.note ? ` — ${esc(e.note)}` : ""}</small></li>`).join("");
  const hon = c.honours.map(([t, d, n]) => `<li><b>${esc(t)}</b><em>${esc(d)}</em>${n ? `<small>${esc(n)}</small>` : ""}</li>`).join("");
  const skills = c.skills.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("");
  const langs = c.languages.map(([l, v]) => `<span class="chip">${esc(l)} <span>${esc(v)}</span></span>`).join("");
  const label = (t) => `<span class="label"><i></i>${esc(t)}</span>`;
  const foot = (n) => `<footer><span>${esc(CONTACT.name)} · CV</span><span>${esc(c.foot)} <b>${esc(CONTACT.site)}</b> · ${n}/2</span></footer>`;
  return `<!doctype html><html lang="${c.lang}"><head><meta charset="utf-8"><title>${esc(CONTACT.name)} · CV</title><style>${css}</style></head><body>
  <div class="page">
    <div class="glow" style="right:-38mm;top:-46mm;width:120mm;height:120mm;background:radial-gradient(closest-side,rgba(255,45,107,.16),rgba(255,45,107,.05) 60%,transparent)"></div>
    <div class="glow" style="left:-50mm;top:30mm;width:110mm;height:110mm;background:radial-gradient(closest-side,rgba(47,212,255,.11),transparent)"></div>
    <header>
      <div>
        <div class="mark"><i class="dot"></i><h1>${esc(CONTACT.name)}</h1></div>
        <p class="role">${esc(c.role)}</p>
      </div>
      <ul class="contact">
        <li>${esc(c.place)}</li>
        <li><b>${esc(CONTACT.phone)}</b></li>
        <li><a href="mailto:${CONTACT.email}"><b>${esc(CONTACT.email)}</b></a></li>
        <li><a href="https://${CONTACT.site}">${esc(CONTACT.site)}</a></li>
        <li><a href="https://${CONTACT.github}">${esc(CONTACT.github)}</a></li>
        <li><a href="https://www.${CONTACT.linkedin}">${esc(CONTACT.linkedin)}</a></li>
      </ul>
    </header>
    <section>${label(c.profileT)}<p class="lead">${esc(c.profile)}</p></section>
    <section>${label(c.experienceT)}${exp}</section>
    <section>${label(c.educationT)}<ul class="rows">${edu}</ul></section>
    ${foot(1)}
  </div>
  <div class="page">
    <div class="glow" style="left:-44mm;bottom:-40mm;width:120mm;height:120mm;background:radial-gradient(closest-side,rgba(255,174,66,.16),transparent)"></div>
    <section style="margin-top:0">${label(c.projectsT)}${proj}</section>
    <div class="cols">
      <section>${label(c.honoursT)}<ul class="rows">${hon}</ul>
        <div style="margin-top:5mm">${label(c.languagesT)}<div class="langs">${langs}</div></div></section>
      <section>${label(c.skillsT)}<dl class="skills">${skills}</dl></section>
    </div>
    ${foot(2)}
  </div>
  </body></html>`;
}

const chrome = process.env.CHROME || ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
const outDir = path.join(root, "public/resume"), tmp = path.join(root, "scripts/cv/out");
mkdirSync(outDir, { recursive: true }); mkdirSync(tmp, { recursive: true });
for (const [k, c] of Object.entries(CV)) {
  const file = path.join(tmp, `cv-${k}.html`);
  writeFileSync(file, html(c));
  if (!chrome) { console.log(`wrote ${file} (no Chrome found: print it to PDF by hand)`); continue; }
  const pdf = path.join(outDir, `yasin-hessnawi-cv-${k}.pdf`);
  execFileSync(chrome, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--allow-file-access-from-files", `--print-to-pdf=${pdf}`, pathToFileURL(file).href], { stdio: "ignore" });
  console.log(`wrote ${path.relative(root, pdf)}`);
}
