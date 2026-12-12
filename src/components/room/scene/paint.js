/* ============================================================
   PAINT — every surface in the room is painted here, on canvases,
   at load time: wood, plaster, cork, the rug, the night outside the
   window, the diplomas on the wall and the cards on the board.
   No image files, so the room loads as fast as its code.
   ============================================================ */
import * as THREE from 'three';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

export function toTex(c, o = {}) {
  const t = new THREE.CanvasTexture(c);
  if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = o.aniso || 8;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
  return t;
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgb = (c, k = 1, a = 1) => `rgba(${Math.round(Math.min(255, c[0] * k))},${Math.round(Math.min(255, c[1] * k))},${Math.round(Math.min(255, c[2] * k))},${a})`;

/* ---------------- wood ---------------- */
// planks: rows of boards, each with its own tone and drawn-out grain
export function planks({ base = '#6b4429', rows = 8, seed = 11, size = 1024, gap = true } = {}) {
  const [c, g] = cv(size, size), [r, gr] = cv(size, size), R = rng(seed), B = hex(base);
  const ph = size / rows;
  gr.fillStyle = '#8a8a8a'; gr.fillRect(0, 0, size, size);
  for (let i = 0; i < rows; i++) {
    const y0 = i * ph, k = 0.78 + R() * 0.4, off = R() * size;
    g.fillStyle = rgb(B, k); g.fillRect(0, y0, size, ph);
    // long soft streaks
    for (let s = 0; s < 70; s++) {
      const y = y0 + R() * ph, amp = 0.6 + R() * 2.2, f = 0.004 + R() * 0.01, ph0 = R() * 6.28;
      g.strokeStyle = R() < 0.5 ? rgb(B, k * (0.62 + R() * 0.2), 0.16 + R() * 0.2) : rgb(B, k * (1.12 + R() * 0.2), 0.1 + R() * 0.12);
      g.lineWidth = 0.6 + R() * 2.2;
      g.beginPath();
      for (let x = -10; x <= size + 10; x += 12) g.lineTo(x, y + Math.sin(x * f + ph0) * amp + Math.sin(x * f * 3.1 + ph0) * amp * 0.3);
      g.stroke();
    }
    // a knot now and then
    if (R() < 0.35) {
      const kx = R() * size, ky = y0 + ph * (0.3 + R() * 0.4);
      for (let q = 7; q > 0; q--) { g.strokeStyle = rgb(B, k * 0.55, 0.22); g.lineWidth = 1.2; g.beginPath(); g.ellipse(kx, ky, q * 7, q * 2.4, 0, 0, 6.28); g.stroke(); }
    }
    gr.fillStyle = `rgb(${120 + R() * 40 | 0},${120 + R() * 40 | 0},${120 + R() * 40 | 0})`; gr.fillRect(0, y0, size, ph);
    if (gap) {
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, y0, size, 2);
      // butt joints, staggered
      for (let j = 0; j < 2; j++) { const x = (off + j * size / 2) % size; g.fillRect(x, y0, 2, ph); }
      gr.fillStyle = '#c8c8c8'; gr.fillRect(0, y0, size, 2);
    }
  }
  return { map: toTex(c, { repeat: [1, 1] }), rough: toTex(r, { srgb: false, repeat: [1, 1] }) };
}

/* ---------------- plaster ---------------- */
export function plaster({ base = '#b9b3a8', seed = 5, size = 512 } = {}) {
  const [c, g] = cv(size, size), R = rng(seed), B = hex(base);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const x = R() * size, y = R() * size, rr = 6 + R() * 60;
    const grd = g.createRadialGradient(x, y, 0, x, y, rr);
    const k = R() < 0.5 ? 0.93 : 1.05;
    grd.addColorStop(0, rgb(B, k, 0.12)); grd.addColorStop(1, rgb(B, k, 0));
    g.fillStyle = grd; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  const d = g.getImageData(0, 0, size, size), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (R() - 0.5) * 14; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  g.putImageData(d, 0, 0);
  return toTex(c, { repeat: [3, 2] });
}

/* ---------------- cork ---------------- */
export function cork({ seed = 9, size = 512 } = {}) {
  const [c, g] = cv(size, size), R = rng(seed);
  g.fillStyle = '#a7774a'; g.fillRect(0, 0, size, size);
  const d = g.getImageData(0, 0, size, size), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const v = R(), k = v < 0.08 ? 0.55 : v < 0.2 ? 0.8 : v > 0.94 ? 1.25 : 1;
    p[i] *= k; p[i + 1] *= k; p[i + 2] *= k;
  }
  g.putImageData(d, 0, 0);
  for (let i = 0; i < 1400; i++) { g.fillStyle = R() < 0.5 ? 'rgba(70,40,18,0.35)' : 'rgba(220,170,110,0.25)'; const s = 1 + R() * 3; g.fillRect(R() * size, R() * size, s, s * (0.6 + R())); }
  return toTex(c, { repeat: [2, 2] });
}

/* ---------------- rug ---------------- */
export function rug({ seed = 3 } = {}) {
  const W = 1024, H = 700, [c, g] = cv(W, H), R = rng(seed);
  g.fillStyle = '#1c1d22'; g.fillRect(0, 0, W, H);
  const band = (inset, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.strokeRect(inset, inset, W - 2 * inset, H - 2 * inset); };
  band(26, 10, '#3a2a2f'); band(46, 3, '#8a5a3a'); band(62, 2, '#3a2a2f');
  const d = g.getImageData(0, 0, W, H), p = d.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, n = ((x + y) % 3 === 0 ? 6 : 0) + (R() - 0.5) * 16;
    p[i] += n; p[i + 1] += n; p[i + 2] += n;
  }
  g.putImageData(d, 0, 0);
  return toTex(c);
}

/* ---------------- night outside ---------------- */
export function night({ seed = 21 } = {}) {
  const W = 1024, H = 1024, [c, g] = cv(W, H), R = rng(seed);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#03050c'); sky.addColorStop(0.55, '#0b1630'); sky.addColorStop(0.78, '#1d2e55'); sky.addColorStop(1, '#2c3f68');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { const y = R() * H * 0.7, a = 0.25 + R() * 0.75 * (1 - y / H); g.fillStyle = `rgba(255,248,235,${a})`; const s = R() < 0.06 ? 2.2 : 1.1; g.fillRect(R() * W, y, s, s); }
  // the moon, high and to one side, with a soft halo
  const mx = W * 0.68, my = H * 0.24;
  const halo = g.createRadialGradient(mx, my, 0, mx, my, 260);
  halo.addColorStop(0, 'rgba(190,210,255,0.35)'); halo.addColorStop(1, 'rgba(190,210,255,0)');
  g.fillStyle = halo; g.fillRect(0, 0, W, H);
  g.fillStyle = '#f3f1ea'; g.beginPath(); g.arc(mx, my, 34, 0, 6.28); g.fill();
  g.fillStyle = 'rgba(180,180,190,0.35)'; g.beginPath(); g.arc(mx - 9, my - 6, 8, 0, 6.28); g.arc(mx + 10, my + 9, 5, 0, 6.28); g.fill();
  // hills and a row of spruce against the sky
  g.fillStyle = '#05070c';
  g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, H * 0.8 - Math.sin(x * 0.006) * 40 - Math.sin(x * 0.017 + 1) * 14);
  g.lineTo(W, H); g.fill();
  for (let i = 0; i < 46; i++) {
    const x = R() * W, base = H * 0.8 - Math.sin(x * 0.006) * 40 - Math.sin(x * 0.017 + 1) * 14 + 6, h = 40 + R() * 90, w = h * 0.32;
    g.beginPath(); g.moveTo(x, base - h); g.lineTo(x - w, base); g.lineTo(x + w, base); g.fill();
  }
  // a few lit windows far away
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,${190 + R() * 40 | 0},120,${0.5 + R() * 0.5})`; g.fillRect(R() * W, H * (0.84 + R() * 0.1), 3, 2); }
  return toTex(c);
}

/* ---------------- soft shadow under things ---------------- */
export function blob() {
  const [c, g] = cv(128, 128);
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,0.75)'); grd.addColorStop(0.5, 'rgba(0,0,0,0.35)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  return toTex(c, { srgb: false });
}

/* ---------------- text helpers ---------------- */
function fit(g, text, maxW, size, font, min = 10) {
  let s = size;
  for (; s > min; s -= 1) { g.font = font.replace('$', s); if (g.measureText(text).width <= maxW) break; }
  return s;
}
function wrap(g, text, maxW) {
  const words = String(text).split(/\s+/), lines = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}
function spaced(g, text, x, y, track) {
  // letter-spaced small caps, centred on x
  const chars = [...text], widths = chars.map((ch) => g.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + track * (chars.length - 1);
  let cx = x - total / 2;
  g.textAlign = 'left';
  chars.forEach((ch, i) => { g.fillText(ch, cx, y); cx += widths[i] + track; });
  g.textAlign = 'center';
}

export const SEALS = { coral: '#ff2d6b', cyan: '#2fd4ff', warm: '#e9a23b', violet: '#7a63ff', green: '#16c47e' };

/* ---------------- a diploma, a prize, a certificate ---------------- */
export function credential(cr, { fonts, labels, aspect = 1.38, name = 'Yasin Hessnawi' }) {
  const W = 1400, H = Math.round(W / aspect), [c, g] = cv(W, H), R = rng(cr.id.length * 97 + 3);
  const progress = cr.kind === 'progress';
  const ink = progress ? '#6f6a63' : '#16151a', soft = progress ? '#9a948b' : '#5d5850';
  const seal = SEALS[cr.seal] || SEALS.warm;
  // paper
  g.fillStyle = progress ? '#e9e4da' : '#f5efe3'; g.fillRect(0, 0, W, H);
  const d = g.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (R() - 0.5) * 9; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  g.putImageData(d, 0, 0);
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.75);
  vg.addColorStop(0, 'rgba(120,90,40,0)'); vg.addColorStop(1, 'rgba(120,90,40,0.13)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  // double rule border
  g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(44, 44, W - 88, H - 88);
  g.lineWidth = 1.2; g.strokeRect(58, 58, W - 116, H - 116);
  if (cr.kind === 'award') { g.strokeStyle = seal; g.lineWidth = 2; g.strokeRect(70, 70, W - 140, H - 140); }

  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = soft;
  // issuer, tracked out small caps
  const iss = cr.issuer.toUpperCase();
  g.font = `600 ${fit(g, iss, W - 260, 30, `600 $px ${fonts.sans}`, 16)}px ${fonts.sans}`;
  spaced(g, iss, W / 2, 150, 4);
  // kind
  g.fillStyle = progress ? soft : seal;
  g.font = `700 22px ${fonts.sans}`;
  spaced(g, ((labels.kinds && labels.kinds[cr.kind]) || (progress ? labels.inProgress : cr.kind)).toUpperCase(), W / 2, 200, 6);
  // title
  g.fillStyle = ink;
  const ts = fit(g, cr.title, W - 300, 108, `620 $px ${fonts.serif}`, 40);
  g.font = `620 ${ts}px ${fonts.serif}`;
  g.fillText(cr.title, W / 2, 200 + ts * 1.05);
  let y = 200 + ts * 1.05;
  if (cr.field) {
    g.fillStyle = soft;
    const fs = fit(g, cr.field, W - 320, 40, `italic 420 $px ${fonts.serif}`, 22);
    g.font = `italic 420 ${fs}px ${fonts.serif}`;
    y += fs * 1.6; g.fillText(cr.field, W / 2, y);
  }
  // awarded to
  if (progress) {
    g.setLineDash([14, 12]); g.strokeStyle = soft; g.lineWidth = 2;
    g.beginPath(); g.moveTo(W * 0.3, H * 0.7); g.lineTo(W * 0.7, H * 0.7); g.stroke(); g.setLineDash([]);
    g.font = `italic 500 64px ${fonts.serif}`; g.fillStyle = 'rgba(90,85,78,0.55)'; g.fillText(name, W / 2, H * 0.7 - 14);
  } else {
    g.fillStyle = soft; g.font = `600 20px ${fonts.sans}`; spaced(g, labels.awardedTo.toUpperCase(), W / 2, H * 0.62, 5);
    g.fillStyle = ink; g.font = `italic 500 74px ${fonts.serif}`; g.fillText(name, W / 2, H * 0.62 + 84);
    g.strokeStyle = ink; g.lineWidth = 1.2; g.beginPath(); g.moveTo(W * 0.32, H * 0.62 + 104); g.lineTo(W * 0.68, H * 0.62 + 104); g.stroke();
  }
  // date, bottom left
  g.textAlign = 'left'; g.fillStyle = soft; g.font = `600 26px ${fonts.sans}`;
  g.fillText(cr.date, 120, H - 112);
  g.strokeStyle = soft; g.lineWidth = 1; g.beginPath(); g.moveTo(120, H - 140); g.lineTo(360, H - 140); g.stroke();
  // seal, bottom right
  const sx = W - 200, sy = H - 170, sr = 70, S = hex(seal);
  if (!progress) {
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g.fillStyle = rgb(S, 0.82); g.beginPath(); g.arc(sx + Math.cos(a) * sr, sy + Math.sin(a) * sr, 12, 0, 6.28); g.fill(); }
    const sg = g.createRadialGradient(sx - 20, sy - 24, 6, sx, sy, sr);
    sg.addColorStop(0, rgb(S, 1.35)); sg.addColorStop(0.7, rgb(S, 1)); sg.addColorStop(1, rgb(S, 0.7));
    g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, sr, 0, 6.28); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, sr - 12, 0, 6.28); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(sx, sy, 10, 0, 6.28); g.fill();
  } else {
    g.setLineDash([8, 8]); g.strokeStyle = soft; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, sr, 0, 6.28); g.stroke(); g.setLineDash([]);
    g.textAlign = 'center'; g.fillStyle = soft; g.font = `620 40px ${fonts.serif}`; g.fillText((cr.date.match(/\d{4}/) || [''])[0], sx, sy + 14);
  }
  return toTex(c, { aniso: 16 });
}

/* ---------------- an index card on the board ---------------- */
export function card(ex, { fonts }) {
  const W = 760, H = 520, [c, g] = cv(W, H), R = rng(ex.id.length * 31 + 7);
  g.fillStyle = '#f7f2e6'; g.fillRect(0, 0, W, H);
  // ruled like an index card
  g.strokeStyle = 'rgba(70,120,200,0.28)'; g.lineWidth = 2;
  for (let y = 150; y < H - 20; y += 52) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.strokeStyle = 'rgba(230,60,90,0.45)'; g.beginPath(); g.moveTo(0, 104); g.lineTo(W, 104); g.stroke();
  const d = g.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (R() - 0.5) * 8; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  g.putImageData(d, 0, 0);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#6a655c'; g.font = `600 30px ${fonts.mono}`; g.fillText(ex.when, 44, 76);
  g.fillStyle = '#141318';
  const rs = fit(g, ex.role, W - 88, 66, `620 $px ${fonts.serif}`, 34);
  g.font = `620 ${rs}px ${fonts.serif}`;
  const lines = wrap(g, ex.role, W - 88).slice(0, 2);
  let y = 190; for (const l of lines) { g.fillText(l, 44, y); y += rs * 1.02; }
  g.fillStyle = '#23222a'; g.font = `650 40px ${fonts.sans}`; g.fillText(ex.org, 44, y + 34);
  g.fillStyle = '#6a655c'; g.font = `500 32px ${fonts.sans}`; g.fillText(ex.place, 44, y + 84);
  return toTex(c, { aniso: 16 });
}

export function label(text, { fonts, W = 760, H = 220, bg = '#24201b', fg = '#fff4e0', italic = true }) {
  const [c, g] = cv(W, H), R = rng(text.length * 13);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const d = g.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (R() - 0.5) * 16; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  g.putImageData(d, 0, 0);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const s = fit(g, text, W - 80, 120, `${italic ? 'italic ' : ''}560 $px ${fonts.serif}`, 30);
  g.font = `${italic ? 'italic ' : ''}560 ${s}px ${fonts.serif}`;
  g.fillText(text, W / 2, H / 2 + 6);
  return toTex(c, { aniso: 16 });
}

/* ---------------- key legends, laid out like the keyboard seen from above ---------------- */
export function legends(keys, { fonts, W = 2048 }) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const k of keys) { x0 = Math.min(x0, k.x - k.w / 2); x1 = Math.max(x1, k.x + k.w / 2); z0 = Math.min(z0, k.z - k.d / 2); z1 = Math.max(z1, k.z + k.d / 2); }
  const s = W / (x1 - x0), H = Math.ceil((z1 - z0) * s), [c, g] = cv(W, H);
  g.fillStyle = '#1d1d22'; g.fillRect(0, 0, W, H);
  for (const k of keys) {
    const kx = (k.x - x0) * s, kz = (k.z - z0) * s;
    // dished top: slightly lighter centre
    const grd = g.createRadialGradient(kx, kz, 0, kx, kz, k.d * s * 0.7);
    grd.addColorStop(0, k.tone || '#2a2a31'); grd.addColorStop(1, k.edge || '#1d1d22');
    g.fillStyle = grd; g.fillRect(kx - k.w * s / 2, kz - k.d * s / 2, k.w * s, k.d * s);
    if (!k.label) continue;
    g.fillStyle = k.ink || '#e9e4da'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const px = (k.label.length > 1 ? 0.0042 : 0.0068) * s;
    g.font = `700 ${px.toFixed(1)}px ${fonts.sans}`;
    g.fillText(k.label, kx, kz);
  }
  return { tex: toTex(c, { aniso: 16 }), x0, z0, sx: 1 / (x1 - x0), sz: 1 / (z1 - z0) };
}
