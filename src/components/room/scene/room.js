/* ============================================================
   THE ROOM — a desk at night. The monitor runs the real page
   (a DOM element placed in 3D with CSS3DRenderer), and its colour
   lights the room. Diplomas hang on the wall behind the desk;
   experience is pinned to a cork board by the window.

   createRoom(opts) -> api
     opts.container   element to fill
     opts.pageEl      the monitor's page, 1280 x 720 CSS px
     opts.fonts       { serif, sans, mono } font stacks for canvas text
     opts.content     { credentials, experience, labels, photo }
     opts.onSelect    ({ kind, id }) when a frame, card, board or the screen is clicked
     opts.onPlace     (place) when the camera settles on a new place
     opts.onProgress  (0..1) while building
   api: focus(place | {kind,id}), setGlow(hex, strength), setContent(content),
        pause(bool), dispose()
   ============================================================ */
import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as P from './paint.js';

const V3 = THREE.Vector3;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));

export const PAGE_W = 1280, PAGE_H = 720;
export const LAYOUT = {
  room: { x0: -2.1, x1: 2.3, z0: 0, z1: 4.0, h: 2.55 },
  desk: { x0: -0.8, x1: 0.8, z0: 0.06, z1: 0.82, top: 0.74, t: 0.03 },
  screen: { w: 0.598, h: 0.336, cx: 0, cy: 1.085, cz: 0.335, tilt: -4 }, // 27 inch, 16:9
  window: { z0: 1.2, z1: 2.3, y0: 0.95, y1: 2.15 },                       // in the left wall
  board: { z0: 0.14, z1: 1.08, y0: 0.98, y1: 1.72 },                      // cork board, left wall
};
// where each diploma hangs on the back wall: centre x, centre y, outer width, outer height
const HANG = {
  bsc: [0, 1.74, 0.54, 0.4],
  eureka: [-0.6, 1.71, 0.4, 0.31],
  msc: [0.6, 1.71, 0.4, 0.31],
  grant: [-0.42, 2.16, 0.27, 0.205],
  laos: [0, 2.16, 0.27, 0.205],
  vgs: [0.42, 2.16, 0.27, 0.205],
};
// card centres on the board, as fractions of its width (left to right as seen) and height (top down)
const PINS = {
  title: [0.17, 0.1, 0.25, 0.075],
  green: [0.19, 0.31], safemedia: [0.5, 0.25], ta: [0.81, 0.33], sa: [0.6, 0.66], barista: [0.27, 0.7],
  photo: [0.88, 0.75],
};
const CARD = [0.215, 0.147];

export async function createRoom(opts) {
  const { container, pageEl, fonts } = opts;
  let content = opts.content;
  const onSelect = opts.onSelect || (() => {}), onPlace = opts.onPlace || (() => {}), onProgress = opts.onProgress || (() => {});
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const low = !!opts.low || coarse;
  const R = LAYOUT.room, D = LAYOUT.desk, S = LAYOUT.screen;
  let dirty = true, raf = 0, paused = false, last = performance.now(), slow = 0, frames0 = 0, disposed = false;

  /* ---------------- renderers ---------------- */
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  let dprCap = low ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dprCap));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'room-gl';
  container.appendChild(renderer.domElement);

  const css = new CSS3DRenderer();
  css.domElement.className = 'room-css';
  container.appendChild(css.domElement);

  RectAreaLightUniformsLib.init();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#020203');
  const cssScene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.03, 40);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.03;

  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };
  const std = (o) => keep(new THREE.MeshStandardMaterial(o));
  const add = (m, parent = scene) => { m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const boxM = (w, h, d, m, r = 0) => new THREE.Mesh(keep(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d)), m);
  const at = (mesh, x, y, z) => { mesh.position.set(x, y, z); return mesh; };

  onProgress(0.05); await frame();

  /* ---------------- materials ---------------- */
  const floorT = P.planks({ base: '#5c3a22', rows: 8, seed: 4 });
  for (const t of [floorT.map, floorT.rough]) { t.repeat.set((R.x1 - R.x0) / 1.15, (R.z1 - R.z0) / 1.15); keep(t); }
  const deskT = P.planks({ base: '#7b5234', rows: 3, seed: 17, gap: false });
  for (const t of [deskT.map, deskT.rough]) { t.repeat.set(1.4, 1); keep(t); }
  const plasterT = keep(P.plaster({}));
  onProgress(0.2); await frame();

  const M = {
    floor: std({ map: floorT.map, roughnessMap: floorT.rough, roughness: 0.78, color: '#cfc3b6' }),
    wall: std({ map: plasterT, color: '#7d786f', roughness: 0.95 }),
    ceil: std({ color: '#6f6b65', roughness: 1 }),
    paint: std({ color: '#c8c3b8', roughness: 0.6 }),
    wood: std({ map: deskT.map, roughnessMap: deskT.rough, roughness: 0.55, color: '#ffffff' }),
    oak: std({ color: '#8a6440', roughness: 0.6 }),
    metal: std({ color: '#141416', roughness: 0.38, metalness: 0.7 }),
    alu: std({ color: '#8d8f94', roughness: 0.32, metalness: 0.85 }),
    plastic: std({ color: '#0b0b0d', roughness: 0.45 }),
    rubber: std({ color: '#121214', roughness: 0.9 }),
    ceramic: std({ color: '#ece6da', roughness: 0.28 }),
    coffee: std({ color: '#1a0d06', roughness: 0.15 }),
    leather: std({ color: '#2c1d17', roughness: 0.7 }),
    paper: std({ color: '#efe8da', roughness: 0.9 }),
    terracotta: std({ color: '#a65a3a', roughness: 0.85 }),
    leaf: std({ color: '#3f6e48', roughness: 0.6 }),
    leaf2: std({ color: '#5b8a5a', roughness: 0.6 }),
    frameBlack: std({ color: '#121212', roughness: 0.42 }),
    frameOak: std({ color: '#7a5636', roughness: 0.55 }),
    frameBrass: std({ color: '#b08a48', roughness: 0.32, metalness: 0.9 }),
    mat: std({ color: '#f1ece3', roughness: 0.95 }),
    glass: keep(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.08, depthWrite: false })),
    cork: std({ map: keep(P.cork({})), roughness: 0.95, color: '#d8c4ad' }),
    rug: std({ map: keep(P.rug({})), roughness: 1, color: '#cfcfcf' }),
    screenOff: std({ color: '#030304', roughness: 0.18, metalness: 0.1, emissive: '#000000' }),
    shade: std({ color: '#efe2c8', roughness: 0.8, emissive: '#ffb468', emissiveIntensity: 0.55, side: THREE.DoubleSide }),
    bulb: keep(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd7a0').multiplyScalar(6) })),
    lightStrip: keep(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a8').multiplyScalar(1.6) })),
    blob: keep(new THREE.MeshBasicMaterial({ color: '#000000', alphaMap: keep(P.blob()), transparent: true, depthWrite: false, opacity: 0.85 })),
    string: std({ color: '#c0262f', roughness: 0.7 }),
  };

  const blob = (w, d, x, y, z, op = 0.85) => {
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, d)), op === 0.85 ? M.blob : (() => { const c = M.blob.clone(); c.opacity = op; return keep(c); })());
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; scene.add(m); return m;
  };

  /* ---------------- shell ---------------- */
  const W = R.x1 - R.x0, Dp = R.z1 - R.z0, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2;
  {
    const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(W, Dp)), M.floor);
    floor.rotation.x = -Math.PI / 2; floor.position.set(cx, 0, cz); floor.receiveShadow = true; scene.add(floor);
    const ceil = new THREE.Mesh(keep(new THREE.PlaneGeometry(W, Dp)), M.ceil);
    ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, R.h, cz); scene.add(ceil);
    const wallMat = (w, h) => { const t = plasterT.clone(); t.repeat.set(w / 1.6, h / 1.6); t.needsUpdate = true; keep(t); const m = M.wall.clone(); m.map = t; return keep(m); };
    const back = new THREE.Mesh(keep(new THREE.PlaneGeometry(W, R.h)), wallMat(W, R.h));
    back.position.set(cx, R.h / 2, R.z0); back.receiveShadow = true; scene.add(back);
    const right = new THREE.Mesh(keep(new THREE.PlaneGeometry(Dp, R.h)), wallMat(Dp, R.h));
    right.rotation.y = -Math.PI / 2; right.position.set(R.x1, R.h / 2, cz); right.receiveShadow = true; scene.add(right);
    const front = new THREE.Mesh(keep(new THREE.PlaneGeometry(W, R.h)), wallMat(W, R.h));
    front.rotation.y = Math.PI; front.position.set(cx, R.h / 2, R.z1); scene.add(front);
    // left wall with the window cut out; local x runs along -z
    const wn = LAYOUT.window, sh = new THREE.Shape();
    sh.moveTo(-R.z1, 0); sh.lineTo(-R.z0, 0); sh.lineTo(-R.z0, R.h); sh.lineTo(-R.z1, R.h); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(-wn.z1, wn.y0); hole.lineTo(-wn.z0, wn.y0); hole.lineTo(-wn.z0, wn.y1); hole.lineTo(-wn.z1, wn.y1); hole.closePath();
    sh.holes.push(hole);
    const lg = keep(new THREE.ShapeGeometry(sh));
    const lt = plasterT.clone(); lt.repeat.set(1 / 1.6, 1 / 1.6); lt.needsUpdate = true; keep(lt);
    const lm = M.wall.clone(); lm.map = lt; keep(lm);
    const left = new THREE.Mesh(lg, lm); left.rotation.y = Math.PI / 2; left.position.set(R.x0, 0, 0); left.receiveShadow = true; scene.add(left);
    // window reveal, sill, frame, glass, and the night outside
    const t = 0.24, ww = wn.z1 - wn.z0, wh = wn.y1 - wn.y0, wz = (wn.z0 + wn.z1) / 2, wy = (wn.y0 + wn.y1) / 2;
    add(at(boxM(t, 0.01, ww, M.paint), R.x0 - t / 2, wn.y0 - 0.005, wz));
    add(at(boxM(t, 0.01, ww, M.paint), R.x0 - t / 2, wn.y1 + 0.005, wz));
    add(at(boxM(t, wh, 0.01, M.paint), R.x0 - t / 2, wy, wn.z0 - 0.005));
    add(at(boxM(t, wh, 0.01, M.paint), R.x0 - t / 2, wy, wn.z1 + 0.005));
    add(at(boxM(0.3, 0.03, ww + 0.12, M.paint, 0.006), R.x0 + 0.03, wn.y0 - 0.015, wz)); // sill
    const fx = R.x0 - 0.16;
    for (const [w, h, y, z] of [[0.05, wh, wy, wn.z0 + 0.025], [0.05, wh, wy, wn.z1 - 0.025], [ww, 0.05, wn.y0 + 0.025, wz], [ww, 0.05, wn.y1 - 0.025, wz], [0.035, wh, wy, wz], [ww, 0.035, wy + 0.18, wz]]) {
      add(at(boxM(0.05, h, w, M.paint), fx, y, z));
    }
    const pane = new THREE.Mesh(keep(new THREE.PlaneGeometry(ww, wh)), M.glass); pane.rotation.y = Math.PI / 2; pane.position.set(fx + 0.005, wy, wz); scene.add(pane);
    const sky = new THREE.Mesh(keep(new THREE.PlaneGeometry(3.2, 2.6)), keep(new THREE.MeshBasicMaterial({ map: keep(P.night({})), color: new THREE.Color(1.15, 1.15, 1.2) })));
    sky.rotation.y = Math.PI / 2; sky.position.set(R.x0 - 1.1, wy + 0.25, wz); scene.add(sky);
    // skirting
    add(at(boxM(W, 0.09, 0.014, M.paint), cx, 0.045, R.z0 + 0.007));
    add(at(boxM(0.014, 0.09, Dp, M.paint), R.x1 - 0.007, 0.045, cz));
    add(at(boxM(0.014, 0.09, Dp, M.paint), R.x0 + 0.007, 0.045, cz));
    // rug
    const rugM = new THREE.Mesh(keep(new THREE.PlaneGeometry(2.3, 1.6)), M.rug); rugM.rotation.x = -Math.PI / 2; rugM.position.set(0.15, 0.004, 1.15); rugM.receiveShadow = true; scene.add(rugM);
  }
  onProgress(0.35); await frame();

  /* ---------------- desk ---------------- */
  {
    const top = add(at(boxM(D.x1 - D.x0, D.t, D.z1 - D.z0, M.wood, 0.005), 0, D.top - D.t / 2, (D.z0 + D.z1) / 2));
    top.castShadow = true;
    const lg = 0.035;
    for (const x of [D.x0 + 0.06, D.x1 - 0.06]) {
      for (const z of [D.z0 + 0.05, D.z1 - 0.05]) add(at(boxM(lg, D.top - D.t, lg, M.metal), x, (D.top - D.t) / 2, z));
      add(at(boxM(lg, 0.05, D.z1 - D.z0 - 0.1, M.metal), x, D.top - D.t - 0.025, (D.z0 + D.z1) / 2));
    }
    add(at(boxM(D.x1 - D.x0 - 0.12, 0.05, lg, M.metal), 0, D.top - D.t - 0.025, D.z0 + 0.05));
    blob(1.9, 1.0, 0, 0.003, (D.z0 + D.z1) / 2, 0.6);
  }

  /* ---------------- monitor ---------------- */
  const tilt = THREE.MathUtils.degToRad(S.tilt);
  const mon = new THREE.Group(); mon.position.set(S.cx, S.cy, S.cz); mon.rotation.x = tilt; scene.add(mon);
  const scrN = new V3(0, 0, 1).applyAxisAngle(new V3(1, 0, 0), tilt);
  const scrC = new V3(S.cx, S.cy, S.cz);
  let screenMesh;
  {
    const bez = 0.008, dep = 0.024, chin = 0.018;
    add(at(boxM(S.w + 2 * bez, S.h + 2 * bez + chin, dep, M.plastic, 0.005), 0, -chin / 2, -dep / 2 - 0.001), mon);
    screenMesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(S.w, S.h)), M.screenOff);
    screenMesh.position.z = 0.0008; screenMesh.userData = { kind: 'screen', id: 'screen' }; mon.add(screenMesh);
    add(at(boxM(0.09, 0.12, 0.014, M.alu, 0.004), 0, -0.05, -dep - 0.008), mon);
    const neckH = S.cy - S.h / 2 - D.top + 0.06;
    const neck = add(at(boxM(0.06, neckH, 0.014, M.alu, 0.004), S.cx, D.top + neckH / 2, S.cz - dep - 0.045));
    neck.rotation.x = THREE.MathUtils.degToRad(6);
    add(at(boxM(0.25, 0.008, 0.19, M.alu, 0.003), S.cx, D.top + 0.004, S.cz - 0.06));
    blob(0.42, 0.32, S.cx, D.top + 0.0015, S.cz - 0.05);
  }
  // the page itself, a real DOM element on the panel
  const pageObj = new CSS3DObject(pageEl);
  pageObj.position.copy(scrC).addScaledVector(scrN, 0.0012);
  pageObj.rotation.x = tilt;
  pageObj.scale.setScalar(S.w / PAGE_W);
  cssScene.add(pageObj);

  /* ---------------- keyboard ---------------- */
  const keyMeshes = {}, keyState = [];
  {
    const u = 0.0185, cap = 0.0162, kz0 = 0.6, kx0 = 0, ky = D.top + 0.012;
    const rows = [
      [['Escape', 1, 'esc'], ['Digit1', 1, '1'], ['Digit2', 1, '2'], ['Digit3', 1, '3'], ['Digit4', 1, '4'], ['Digit5', 1, '5'], ['Digit6', 1, '6'], ['Digit7', 1, '7'], ['Digit8', 1, '8'], ['Digit9', 1, '9'], ['Digit0', 1, '0'], ['Minus', 1, '-'], ['Equal', 1, '='], ['Backspace', 2, 'back']],
      [['Tab', 1.5, 'tab'], ...'QWERTYUIOP'.split('').map((c) => ['Key' + c, 1, c]), ['BracketLeft', 1, '['], ['BracketRight', 1, ']'], ['Backslash', 1.5, '\\']],
      [['CapsLock', 1.75, 'caps'], ...'ASDFGHJKL'.split('').map((c) => ['Key' + c, 1, c]), ['Semicolon', 1, ';'], ['Quote', 1, "'"], ['Enter', 2.25, 'enter']],
      [['ShiftLeft', 2.25, 'shift'], ...'ZXCVBNM'.split('').map((c) => ['Key' + c, 1, c]), ['Comma', 1, ','], ['Period', 1, '.'], ['Slash', 1, '/'], ['ShiftRight', 2.75, 'shift']],
      [['ControlLeft', 1.25, 'ctrl'], ['MetaLeft', 1.25, ''], ['AltLeft', 1.25, 'alt'], ['Space', 6.25, ''], ['AltRight', 1.25, 'alt'], ['MetaRight', 1.25, ''], ['ContextMenu', 1.25, ''], ['ControlRight', 1.25, 'ctrl']],
    ];
    const keys = [];
    rows.forEach((row, ri) => {
      let x = -7.5 * u;
      for (const [code, w, lab] of row) {
        const kw = w * u - (u - cap), kx = x + (w * u) / 2;
        keys.push({ code, x: kx0 + kx, z: kz0 - 2 * u + ri * u, w: kw, d: cap, label: lab, tone: code === 'Escape' ? '#ff4d7e' : code === 'Enter' ? '#3a332c' : undefined, edge: code === 'Escape' ? '#d01e55' : undefined, ink: code === 'Escape' ? '#1a0008' : undefined });
        x += w * u;
      }
    });
    const leg = P.legends(keys, { fonts }); keep(leg.tex);
    const caseM = add(at(boxM(15 * u + 0.016, 0.012, 5 * u + 0.016, M.plastic, 0.004), kx0, D.top + 0.006, kz0));
    caseM.rotation.x = 0.03;
    const topMat = std({ map: leg.tex, roughness: 0.55 });
    const sideMat = std({ color: '#141418', roughness: 0.55 });
    const escSide = std({ color: '#d01e55', roughness: 0.5 });
    for (const k of keys) {
      const g = new THREE.BoxGeometry(k.w, 0.009, k.d); keep(g);
      // map each cap's top face into the legend atlas
      const uv = g.attributes.uv, pos = g.attributes.position;
      for (let i = 8; i < 12; i++) {
        const px = pos.getX(i) + k.x, pz = pos.getZ(i) + k.z;
        uv.setXY(i, (px - leg.x0) * leg.sx, 1 - (pz - leg.z0) * leg.sz);
      }
      const side = k.code === 'Escape' ? escSide : sideMat;
      const m = new THREE.Mesh(g, [side, side, topMat, side, side, side]);
      m.position.set(k.x, ky + 0.0045, k.z); m.castShadow = true; m.receiveShadow = true;
      m.userData.y0 = m.position.y; scene.add(m);
      keyMeshes[k.code] = keyState.length;
      keyState.push({ mesh: m, amt: 0, goal: 0 });
    }
    blob(0.4, 0.17, kx0, D.top + 0.0015, kz0, 0.75);
  }

  /* ---------------- desk things ---------------- */
  {
    // mouse and pad
    add(at(boxM(0.25, 0.003, 0.21, M.rubber, 0.001), 0.36, D.top + 0.0015, 0.6));
    const mouse = add(new THREE.Mesh(keep(new THREE.SphereGeometry(0.5, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2)), M.plastic));
    mouse.scale.set(0.062, 0.034, 0.11); mouse.position.set(0.37, D.top + 0.003, 0.62); mouse.rotation.y = -0.12;
    blob(0.09, 0.14, 0.37, D.top + 0.0035, 0.62, 0.7);
    // mug, with coffee
    const prof = [[0, 0], [0.036, 0], [0.04, 0.004], [0.041, 0.09], [0.037, 0.09], [0.036, 0.008], [0, 0.008]].map(([x, y]) => new THREE.Vector2(x, y));
    const mug = add(new THREE.Mesh(keep(new THREE.LatheGeometry(prof, 40)), M.ceramic)); mug.position.set(-0.47, D.top, 0.55);
    const handle = add(new THREE.Mesh(keep(new THREE.TorusGeometry(0.024, 0.0065, 12, 24, Math.PI)), M.ceramic));
    handle.position.set(-0.47 + 0.041, D.top + 0.047, 0.55); handle.rotation.z = -Math.PI / 2;
    const cof = new THREE.Mesh(keep(new THREE.CircleGeometry(0.0362, 32)), M.coffee); cof.rotation.x = -Math.PI / 2; cof.position.set(-0.47, D.top + 0.075, 0.55); scene.add(cof);
    blob(0.14, 0.14, -0.47, D.top + 0.0015, 0.55);
    // notebook and pen
    const nb = add(at(boxM(0.15, 0.014, 0.21, M.leather, 0.003), -0.36, D.top + 0.007, 0.28)); nb.rotation.y = 0.22;
    const pages = add(at(boxM(0.144, 0.01, 0.205, M.paper), -0.36 + 0.004, D.top + 0.007, 0.28)); pages.rotation.y = 0.22;
    const band = add(at(boxM(0.004, 0.0152, 0.212, std({ color: '#c0262f', roughness: 0.6 })), -0.36 + 0.05, D.top + 0.007, 0.28)); band.rotation.y = 0.22;
    const pen = add(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 12)), M.metal)); pen.rotation.set(0, 0.6, Math.PI / 2); pen.position.set(-0.22, D.top + 0.0046, 0.32);
    blob(0.26, 0.28, -0.36, D.top + 0.0015, 0.28, 0.6);
    // books, lying flat at the back left corner
    const bcol = ['#26324a', '#6b2b2b', '#c9b98f', '#2f3d2c'];
    let by = D.top;
    [[0.24, 0.035, 0.17], [0.22, 0.028, 0.16], [0.2, 0.04, 0.15], [0.17, 0.022, 0.12]].forEach(([w, h, d], i) => {
      const b = add(at(boxM(w, h, d, std({ color: bcol[i], roughness: 0.75 }), 0.002), -0.6, by + h / 2, 0.2)); b.rotation.y = (i % 2 ? 0.08 : -0.06) + i * 0.02; by += h;
    });
    blob(0.32, 0.26, -0.6, D.top + 0.0015, 0.2, 0.7);
    // succulent in a terracotta pot
    const potP = [[0, 0], [0.042, 0], [0.05, 0.07], [0.054, 0.072], [0.054, 0.08], [0.046, 0.08], [0.045, 0.072], [0, 0.072]].map(([x, y]) => new THREE.Vector2(x, y));
    const pot = add(new THREE.Mesh(keep(new THREE.LatheGeometry(potP, 32)), M.terracotta)); pot.position.set(0.6, D.top, 0.22);
    const soil = new THREE.Mesh(keep(new THREE.CircleGeometry(0.045, 24)), M.coffee); soil.rotation.x = -Math.PI / 2; soil.position.set(0.6, D.top + 0.071, 0.22); scene.add(soil);
    const leafG = keep(new THREE.SphereGeometry(1, 12, 8));
    const RN = P.rng(77);
    for (let ring = 0; ring < 3; ring++) {
      const n = 7 - ring, rad = 0.04 - ring * 0.012, lift = 0.075 + ring * 0.012;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.4;
        const lf = add(new THREE.Mesh(leafG, ring === 2 ? M.leaf2 : M.leaf));
        lf.scale.set(0.011, 0.006, 0.026 - ring * 0.004);
        lf.position.set(0.6 + Math.cos(a) * rad * 0.7, D.top + lift, 0.22 + Math.sin(a) * rad * 0.7);
        lf.rotation.set(-0.6 + ring * 0.25 + RN() * 0.1, -a + Math.PI / 2, 0);
      }
    }
    blob(0.15, 0.15, 0.6, D.top + 0.0015, 0.22);
    // phone, face down
    add(at(boxM(0.072, 0.008, 0.15, std({ color: '#1d1f24', roughness: 0.3, metalness: 0.4 }), 0.006), -0.2, D.top + 0.004, 0.72)).rotation.y = -0.3;
  }
  onProgress(0.5); await frame();

  /* ---------------- chair ---------------- */
  {
    const g = new THREE.Group(); g.position.set(-0.5, 0, 1.34); g.rotation.y = 0.75; scene.add(g);
    const fab = std({ color: '#1b1c20', roughness: 0.85 });
    add(at(boxM(0.48, 0.07, 0.46, fab, 0.03), 0, 0.47, 0), g);
    const back = add(at(boxM(0.46, 0.5, 0.06, fab, 0.03), 0, 0.8, 0.22), g); back.rotation.x = -0.12;
    add(at(boxM(0.04, 0.32, 0.03, M.metal), 0, 0.6, 0.24), g);
    add(at(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.022, 0.026, 0.3, 16)), M.alu), 0, 0.3, 0), g);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2, arm = add(at(boxM(0.3, 0.025, 0.04, M.metal, 0.008), Math.cos(a) * 0.15, 0.07, Math.sin(a) * 0.15), g);
      arm.rotation.y = -a;
      add(at(new THREE.Mesh(keep(new THREE.SphereGeometry(0.025, 12, 8)), M.rubber), Math.cos(a) * 0.29, 0.027, Math.sin(a) * 0.29), g);
    }
    blob(0.8, 0.8, -0.5, 0.006, 1.34, 0.7);
  }

  /* ---------------- bookcase and floor lamp ---------------- */
  {
    const bx0 = 1.05, bx1 = 1.95, bz = 0.17, bd = 0.32, bh = 1.92, t = 0.022;
    const bc = new THREE.Group(); scene.add(bc);
    add(at(boxM(t, bh, bd, M.oak), bx0 + t / 2, bh / 2, bz), bc);
    add(at(boxM(t, bh, bd, M.oak), bx1 - t / 2, bh / 2, bz), bc);
    add(at(boxM(bx1 - bx0, t, bd, M.oak), (bx0 + bx1) / 2, bh - t / 2, bz), bc);
    add(at(boxM(bx1 - bx0, 0.012, 0.01), (bx0 + bx1) / 2, bh / 2, bz - bd / 2 + 0.005), bc).material = M.oak;
    const shelves = [0.06, 0.5, 0.92, 1.34];
    const RB = P.rng(31), pal = ['#7a2a2a', '#26324a', '#c9b98f', '#2f3d2c', '#a8763a', '#1d1d22', '#e6dccb', '#5a4a6a', '#8f3b1f'];
    for (const sy of shelves) {
      add(at(boxM(bx1 - bx0 - 2 * t, t, bd - 0.01, M.oak), (bx0 + bx1) / 2, sy + t / 2, bz), bc);
      let x = bx0 + t + 0.01;
      const stop = sy === 0.92 ? bx0 + 0.5 : bx1 - t - 0.02;
      while (x < stop) {
        const w = 0.018 + RB() * 0.03, h = 0.2 + RB() * 0.13, d = 0.17 + RB() * 0.07;
        if (x + w > stop) break;
        const b = add(at(boxM(w, h, d, std({ color: pal[(RB() * pal.length) | 0], roughness: 0.7 }), 0.002), x + w / 2, sy + t + h / 2, bz + 0.02), bc);
        if (RB() < 0.08) { b.rotation.z = 0.18; b.position.x += 0.02; }
        x += w + 0.002;
      }
    }
    // a vase and a small plant on the third shelf, a plant on top
    const vase = add(new THREE.Mesh(keep(new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.06, 0.08], [0.035, 0.18], [0.04, 0.2], [0, 0.2]].map(([a, b]) => new THREE.Vector2(a, b)), 32)), std({ color: '#1f3b44', roughness: 0.25 }))); vase.position.set(bx0 + 0.66, 0.92 + t, bz + 0.02);
    const pot2 = add(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.075, 0.06, 0.15, 24)), M.ceramic)); pot2.position.set(bx0 + 0.3, bh + 0.075, bz);
    const lfG = keep(new THREE.SphereGeometry(1, 10, 8)), RP = P.rng(5);
    for (let i = 0; i < 22; i++) {
      const a = RP() * 6.28, r = 0.02 + RP() * 0.1, hgt = 0.12 + RP() * 0.22;
      const l = add(new THREE.Mesh(lfG, RP() < 0.5 ? M.leaf : M.leaf2)); l.scale.set(0.03, 0.006, 0.065);
      l.position.set(bx0 + 0.3 + Math.cos(a) * r, bh + hgt, bz + Math.sin(a) * r); l.rotation.set(-0.5 - RP() * 0.6, -a, 0.2);
    }
    blob(1.1, 0.55, (bx0 + bx1) / 2, 0.006, bz + 0.05, 0.8);
    // floor lamp in the corner
    const lx = 2.05, lz = 0.62;
    add(at(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.13, 0.14, 0.02, 32)), M.metal), lx, 0.01, lz));
    add(at(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.009, 0.009, 1.45, 12)), M.metal), lx, 0.73, lz));
    const shade = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.13, 0.19, 0.24, 40, 1, true)), M.shade); shade.position.set(lx, 1.52, lz); scene.add(shade);
    const bulb = new THREE.Mesh(keep(new THREE.SphereGeometry(0.03, 16, 12)), M.bulb); bulb.position.set(lx, 1.46, lz); scene.add(bulb);
    blob(0.5, 0.5, lx, 0.006, lz);
  }
  onProgress(0.62); await frame();

  /* ---------------- diplomas ---------------- */
  const frames = {}; // id -> { group, paper, w, h }
  const paperMeshes = [];
  function buildFrames() {
    for (const cr of content.credentials) {
      const slot = HANG[cr.id]; if (!slot) continue;
      const [x, y, w, h] = slot, depth = 0.022, mould = cr.kind === 'degree' || cr.kind === 'progress' ? 0.026 : 0.018;
      const g = new THREE.Group(); g.position.set(x, y, R.z0 + 0.004); scene.add(g);
      const fm = cr.kind === 'award' ? M.frameBrass : cr.kind === 'certificate' ? M.frameOak : M.frameBlack;
      add(at(boxM(w, mould, depth, fm, 0.003), 0, h / 2 - mould / 2, depth / 2), g);
      add(at(boxM(w, mould, depth, fm, 0.003), 0, -h / 2 + mould / 2, depth / 2), g);
      add(at(boxM(mould, h - 2 * mould, depth, fm, 0.003), -w / 2 + mould / 2, 0, depth / 2), g);
      add(at(boxM(mould, h - 2 * mould, depth, fm, 0.003), w / 2 - mould / 2, 0, depth / 2), g);
      const back = add(at(boxM(w - 0.01, h - 0.01, 0.004, M.mat), 0, 0, 0.004), g);
      back.castShadow = false;
      const iw = w - 2 * mould - (cr.kind === 'certificate' ? 0.03 : 0.05), ih = h - 2 * mould - (cr.kind === 'certificate' ? 0.03 : 0.05);
      const paperMat = std({ roughness: 0.9, color: '#e2dccf' });
      const paper = new THREE.Mesh(keep(new THREE.PlaneGeometry(iw, ih)), paperMat);
      paper.position.z = 0.0075; paper.receiveShadow = true; g.add(paper);
      paper.userData = { kind: 'cred', id: cr.id };
      const glass = new THREE.Mesh(keep(new THREE.PlaneGeometry(w - 2 * mould, h - 2 * mould)), M.glass); glass.position.z = depth - 0.003; g.add(glass);
      frames[cr.id] = { group: g, paper, w, h, iw, ih, normal: new V3(0, 0, 1) };
      paperMeshes.push(paper);
    }
    // picture light over the bachelor's diploma
    const bar = add(at(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 16)), M.frameBrass), 0, 1.99, 0.09));
    bar.rotation.z = Math.PI / 2;
    add(at(boxM(0.02, 0.02, 0.09, M.frameBrass), 0, 2.0, 0.045));
    const strip = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.32, 0.006)), M.lightStrip); strip.rotation.x = Math.PI / 2; strip.position.set(0, 1.977, 0.09); scene.add(strip);
  }
  function paintFrames() {
    for (const cr of content.credentials) {
      const f = frames[cr.id]; if (!f) continue;
      const old = f.paper.material.map;
      f.paper.material.map = P.credential(cr, { fonts, labels: content.labels, aspect: f.iw / f.ih });
      f.paper.material.needsUpdate = true;
      if (old) old.dispose();
    }
  }
  buildFrames(); paintFrames();
  onProgress(0.75); await frame();

  /* ---------------- the board ---------------- */
  const B = LAYOUT.board, bw = B.z1 - B.z0, bh = B.y1 - B.y0, bcz = (B.z0 + B.z1) / 2, bcy = (B.y0 + B.y1) / 2;
  const boardN = new V3(1, 0, 0);
  const cards = {}; // id -> { mesh, group }
  let boardMesh, titleMesh, photoMat;
  // board coordinates: u from the left edge as seen from the room (largest z), v from the top
  const bpos = (u, v, off = 0) => new V3(R.x0 + 0.02 + off, B.y1 - v * bh, B.z1 - u * bw);
  {
    const fr = 0.03, d = 0.022;
    add(at(boxM(d, fr, bw + 2 * fr, M.oak), R.x0 + d / 2, B.y1 + fr / 2, bcz));
    add(at(boxM(d, fr, bw + 2 * fr, M.oak), R.x0 + d / 2, B.y0 - fr / 2, bcz));
    add(at(boxM(d, bh, fr, M.oak), R.x0 + d / 2, bcy, B.z0 - fr / 2));
    add(at(boxM(d, bh, fr, M.oak), R.x0 + d / 2, bcy, B.z1 + fr / 2));
    boardMesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(bw, bh)), M.cork);
    boardMesh.rotation.y = Math.PI / 2; boardMesh.position.set(R.x0 + 0.014, bcy, bcz); boardMesh.receiveShadow = true;
    boardMesh.userData = { kind: 'board', id: 'board' }; scene.add(boardMesh);
    // a clip lamp above it
    add(at(boxM(0.05, 0.03, 0.08, M.metal, 0.006), R.x0 + 0.025, B.y1 + 0.4, bcz));
    add(at(boxM(0.4, 0.012, 0.012, M.metal), R.x0 + 0.22, B.y1 + 0.4, bcz));
    const cone = new THREE.Mesh(keep(new THREE.ConeGeometry(0.06, 0.1, 24, 1, true)), std({ color: '#141416', roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }));
    cone.position.set(R.x0 + 0.43, B.y1 + 0.36, bcz); cone.rotation.z = -2.5; scene.add(cone);
    const cb = new THREE.Mesh(keep(new THREE.SphereGeometry(0.016, 12, 8)), M.bulb); cb.position.set(R.x0 + 0.415, B.y1 + 0.335, bcz); scene.add(cb);
  }
  const pinHead = keep(new THREE.SphereGeometry(0.0075, 14, 10)), pinNeedle = keep(new THREE.CylinderGeometry(0.0009, 0.0009, 0.012, 6));
  const pinMats = {}; for (const [k, v] of Object.entries(P.SEALS)) pinMats[k] = std({ color: v, roughness: 0.3 });
  const pinAt = (p, color) => {
    const h = new THREE.Mesh(pinHead, pinMats[color] || pinMats.coral); h.position.copy(p).add(new V3(0.013, 0, 0)); scene.add(h);
    const n = new THREE.Mesh(pinNeedle, M.alu); n.rotation.z = Math.PI / 2; n.position.copy(p).add(new V3(0.006, 0, 0)); scene.add(n);
    return h;
  };
  const strings = [];
  function buildBoard() {
    const RC = P.rng(12);
    for (const ex of content.experience) {
      const pp = PINS[ex.id]; if (!pp) continue;
      const c = bpos(pp[0], pp[1], 0.004 + RC() * 0.002);
      const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(CARD[0], CARD[1])), std({ roughness: 0.92 }));
      m.rotation.set(0, Math.PI / 2, (RC() - 0.5) * 0.09); m.position.copy(c); m.castShadow = true; m.receiveShadow = true;
      m.userData = { kind: 'exp', id: ex.id }; scene.add(m);
      const pinP = c.clone().add(new V3(0, CARD[1] / 2 - 0.016, 0));
      cards[ex.id] = { mesh: m, pin: pinAt(pinP, ex.pin), pinP };
    }
    const tp = PINS.title, tc = bpos(tp[0], tp[1], 0.005);
    titleMesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(tp[2], tp[3])), std({ roughness: 0.9 }));
    titleMesh.rotation.set(0, Math.PI / 2, 0.03); titleMesh.position.copy(tc); titleMesh.castShadow = true; scene.add(titleMesh);
    pinAt(tc.clone().add(new V3(0, 0, tp[2] / 2 - 0.02)), 'warm'); pinAt(tc.clone().add(new V3(0, 0, -tp[2] / 2 + 0.02)), 'warm');
    // a polaroid
    const ph = PINS.photo, pc = bpos(ph[0], ph[1], 0.006);
    photoMat = std({ roughness: 0.6 });
    const pol = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.105, 0.125)), photoMat);
    pol.rotation.set(0, Math.PI / 2, -0.07); pol.position.copy(pc); pol.castShadow = true; scene.add(pol);
    pinAt(pc.clone().add(new V3(0, 0.05, 0)), 'cyan');
    // red string through the pins, oldest to newest
    const order = [...content.experience].sort((a, b) => (a.start < b.start ? -1 : 1)).map((e) => cards[e.id]).filter(Boolean);
    for (let i = 0; i < order.length - 1; i++) {
      // the string runs behind the cards, so it never covers what they say
      const a = order[i].pinP.clone().setX(R.x0 + 0.016), b = order[i + 1].pinP.clone().setX(R.x0 + 0.016);
      const mid = a.clone().lerp(b, 0.5); mid.y -= 0.035 + a.distanceTo(b) * 0.08;
      const tube = new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 24, 0.0011, 5, false)), M.string);
      scene.add(tube); strings.push(tube);
    }
  }
  function paintBoard() {
    for (const ex of content.experience) {
      const c = cards[ex.id]; if (!c) continue;
      const old = c.mesh.material.map; c.mesh.material.map = P.card(ex, { fonts }); c.mesh.material.needsUpdate = true; if (old) old.dispose();
    }
    const old = titleMesh.material.map; titleMesh.material.map = P.label(content.labels.experienceT, { fonts }); titleMesh.material.needsUpdate = true; if (old) old.dispose();
  }
  function paintPhoto() {
    const W = 420, H = 500, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#18181c'; g.fillRect(24, 24, W - 48, W - 48);
    g.fillStyle = '#2b2a30'; g.textAlign = 'center'; g.font = `italic 500 44px ${fonts.serif}`; g.fillText('Yasin', W / 2, H - 34);
    const tex = P.toTex(c, { aniso: 16 }); keep(tex); photoMat.map = tex; photoMat.needsUpdate = true;
    if (!content.photo) return;
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height);
      g.filter = 'saturate(0.85) contrast(1.05)';
      g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 24, 24, W - 48, W - 48);
      g.filter = 'none';
      tex.needsUpdate = true; dirty = true;
    };
    img.src = content.photo;
  }
  buildBoard(); paintBoard(); paintPhoto();
  onProgress(0.88); await frame();

  /* ---------------- lights ---------------- */
  scene.add(new THREE.HemisphereLight('#26324a', '#0b0806', 0.08));
  // the screen: a soft panel of light whose colour follows the page
  const glow = { color: new THREE.Color('#bcd6ff'), goal: new THREE.Color('#bcd6ff'), k: 1, kGoal: 1 };
  const screenLight = new THREE.RectAreaLight('#ffffff', 9, S.w, S.h);
  screenLight.position.copy(scrC).addScaledVector(scrN, 0.004);
  screenLight.lookAt(scrC.clone().addScaledVector(scrN, 1));
  scene.add(screenLight);
  // a spill light in front of the screen for shadows of the things on the desk
  const spill = new THREE.SpotLight('#ffffff', 1.2, 3.5, 1.2, 1, 2);
  spill.position.copy(scrC).addScaledVector(scrN, 0.06); spill.target.position.copy(scrC).addScaledVector(scrN, 1).setY(0.4);
  spill.castShadow = !low; spill.shadow.mapSize.set(1024, 1024); spill.shadow.bias = -0.0004; spill.shadow.radius = 6;
  scene.add(spill, spill.target);
  // moonlight through the window
  const wn = LAYOUT.window, wz = (wn.z0 + wn.z1) / 2, wy = (wn.y0 + wn.y1) / 2;
  const moonArea = new THREE.RectAreaLight('#7f9fe0', 2.2, wn.z1 - wn.z0, wn.y1 - wn.y0);
  moonArea.position.set(R.x0 - 0.02, wy, wz); moonArea.lookAt(R.x0 + 1, wy, wz); scene.add(moonArea);
  const moon = new THREE.DirectionalLight('#8aa6ff', 0.55);
  moon.position.set(R.x0 - 2.2, 3.4, wz + 0.6); moon.target.position.set(0.2, 0.2, 1.2);
  moon.castShadow = !low; moon.shadow.mapSize.set(1024, 1024); moon.shadow.camera.left = -2.5; moon.shadow.camera.right = 2.5; moon.shadow.camera.top = 2.5; moon.shadow.camera.bottom = -2.5; moon.shadow.bias = -0.0006; moon.shadow.radius = 4;
  scene.add(moon, moon.target);
  // the picture light over the diplomas
  const pic = new THREE.SpotLight('#ffcf96', 0.55, 3, 1.05, 0.95, 2);
  pic.position.set(0, 1.99, 0.2); pic.target.position.set(0, 1.55, 0);
  pic.castShadow = !low; pic.shadow.mapSize.set(1024, 1024); pic.shadow.bias = -0.0005; pic.shadow.radius = 5;
  scene.add(pic, pic.target);
  const gal = new THREE.SpotLight('#ffd2a0', 0.75, 4, 0.85, 0.95, 2);
  gal.position.set(0.3, 2.45, 0.9); gal.target.position.set(0, 1.95, 0); scene.add(gal, gal.target);
  // the clip lamp over the board
  const clip = new THREE.SpotLight('#ffd09a', 0.7, 3.5, 1.1, 0.95, 2);
  clip.position.set(R.x0 + 0.42, B.y1 + 0.34, bcz); clip.target.position.set(R.x0, bcy - 0.12, bcz);
  clip.castShadow = !low; clip.shadow.mapSize.set(1024, 1024); clip.shadow.bias = -0.0004; clip.shadow.radius = 4;
  scene.add(clip, clip.target);
  // the floor lamp
  const lamp = new THREE.PointLight('#ffb468', 1.6, 6, 2); lamp.position.set(2.05, 1.46, 0.62); scene.add(lamp);

  /* ---------------- post ---------------- */
  const size = new THREE.Vector2();
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: low ? 0 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.55, 0.9);
  if (!low) composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grain = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec4 c = texture2D(tDiffuse, vUv);
        vec2 d = vUv - 0.5; d.x *= uRes.x / uRes.y;
        c.rgb *= 1.0 - smoothstep(0.35, 1.25, length(d)) * 0.55;
        float n = h(floor(vUv * uRes) + uTime) - 0.5;
        c.rgb += n * 0.045 * (0.25 + c.rgb);
        gl_FragColor = c;
      }`,
  });
  composer.addPass(grain);

  /* ---------------- camera ---------------- */
  const ROOM_MIN = new V3(R.x0 + 0.22, 0.3, 0.3), ROOM_MAX = new V3(R.x1 - 0.22, R.h - 0.18, R.z1 - 0.2);
  const HOME = { target: scrC.clone().add(new V3(0, -0.1, 0)), yaw: 0.4, pitch: 0.17, dist: 1.72, yawR: [-0.75, 1.15], pitchR: [-0.22, 0.62], distR: [0.6, 2.6] };
  const START = { target: HOME.target.clone(), yaw: -0.22, pitch: 0.1, dist: 1.0 };
  const cam = { target: HOME.target.clone(), yaw: HOME.yaw, pitch: HOME.pitch, dist: HOME.dist };
  let goal = { ...HOME, target: HOME.target.clone() };
  let place = 'desk', glide = null, panelSide = 0, lastFocus = 'desk', settled = true; // px reserved on the right (or bottom) for the detail panel
  const vw = () => container.clientWidth || 1, vh = () => container.clientHeight || 1;
  function fovY() { const a = vw() / vh(); let f = THREE.MathUtils.degToRad(38); if (a < 1.5) f = 2 * Math.atan(Math.tan(f / 2) * 1.5 / a); return f; }
  function fitDist(w, h, margin = 1.18, rx = 0, ry = 0) {
    // distance at which a w x h rectangle fills the part of the view not covered by the panel
    const th = Math.tan(fovY() / 2), aspect = vw() / vh();
    const fh = Math.max(0.2, (vh() - ry) / vh()), fw = Math.max(0.2, (vw() - rx) / vw());
    return Math.max((h * margin) / (2 * th * fh), (w * margin) / (2 * th * aspect * fw));
  }
  function viewOnPlane(center, normal, w, h, o = {}) {
    const narrow = vw() < 760;
    const rx = narrow ? 0 : panelSide, ry = narrow ? panelSide : 0;
    const dist = fitDist(w, h, o.margin || 1.2, rx, ry);
    const yaw = Math.atan2(normal.x, normal.z), pitch = Math.asin(clamp(normal.y, -1, 1)) + (o.pitch || 0);
    const target = center.clone();
    const visH = 2 * dist * Math.tan(fovY() / 2), visW = visH * vw() / vh();
    if (rx) target.add(new V3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar((rx / 2 / vw()) * visW));
    if (ry) target.y -= (ry / 2 / vh()) * visH;
    return { target, yaw, pitch, dist, yawR: [yaw - 0.7, yaw + 0.7], pitchR: [-0.3, 0.5], distR: [Math.max(0.25, dist * 0.45), dist * 2.2] };
  }
  const GALLERY_C = new V3(0, 1.9, 0), BOARD_C = new V3(R.x0, bcy, bcz);
  function viewFor(p) {
    if (p === 'desk') return { ...HOME, target: HOME.target.clone() };
    if (p === 'screen') return viewOnPlane(scrC, scrN, S.w, S.h, { margin: vw() < 760 ? 1.04 : 1.3 });
    if (p === 'wall') { const v = viewOnPlane(GALLERY_C, new V3(0, 0, 1), 1.75, 0.95, { margin: 1.15 }); v.yaw += 0.12; v.pitch = -0.04; return v; }
    if (p === 'board') { const v = viewOnPlane(BOARD_C, boardN, bw + 0.1, bh + 0.08, { margin: 1.12 }); v.yaw -= 0.1; return v; }
    if (p && p.kind === 'cred' && frames[p.id]) { const f = frames[p.id], c = f.group.getWorldPosition(new V3()); return viewOnPlane(c, f.normal, f.w, f.h, { margin: 1.5 }); }
    if (p && p.kind === 'exp' && cards[p.id]) { const m = cards[p.id].mesh; return viewOnPlane(m.position.clone(), boardN, CARD[0], CARD[1], { margin: 2.3 }); }
    return null;
  }
  function focus(p, o = {}) {
    const v = viewFor(p); if (!v) return;
    if (o.panel !== undefined) panelSide = o.panel;
    goal = viewFor(p) || v; glide = null;
    place = typeof p === 'string' ? p : p.kind === 'cred' ? 'wall' : 'board';
    lastFocus = p; dirty = true; settled = false;
  }

  function placeCamera() {
    const cp = Math.cos(cam.pitch);
    const e = new V3(Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp).multiplyScalar(cam.dist).add(cam.target);
    e.clamp(ROOM_MIN, ROOM_MAX);
    camera.position.copy(e); camera.lookAt(cam.target);
  }

  /* ---------------- input ---------------- */
  const dom = renderer.domElement;
  let drag = null, down = null, hover = null;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pickables = () => [screenMesh, boardMesh, ...paperMeshes, ...Object.values(cards).map((c) => c.mesh)];
  function pick(e) {
    const r = dom.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables(), false)[0];
    return hit ? hit.object.userData : null;
  }
  const onDown = (e) => {
    if (e.button) return;
    glide = null;
    down = { x: e.clientX, y: e.clientY, t: performance.now() };
    drag = { x: e.clientX, y: e.clientY, yaw: goal.yaw, pitch: goal.pitch };
    dom.setPointerCapture(e.pointerId); container.classList.add('is-drag');
  };
  const onMove = (e) => {
    if (drag) {
      goal.yaw = clamp(drag.yaw - (e.clientX - drag.x) * 0.0042, goal.yawR[0], goal.yawR[1]);
      goal.pitch = clamp(drag.pitch + (e.clientY - drag.y) * 0.0032, goal.pitchR[0], goal.pitchR[1]);
      dirty = true; return;
    }
    if (coarse) return;
    const h = pick(e), key = h && (h.kind === 'cred' || h.kind === 'exp' || h.kind === 'board' || h.kind === 'screen') ? h.kind + ':' + h.id : null;
    if (key !== hover) { hover = key; dom.style.cursor = key ? 'pointer' : ''; setHover(h); }
  };
  const onUp = (e) => {
    container.classList.remove('is-drag');
    const moved = down ? Math.hypot(e.clientX - down.x, e.clientY - down.y) : 99;
    const quick = down && performance.now() - down.t < 600;
    drag = null; down = null;
    if (moved < 6 && quick) { const h = pick(e); onSelect(h ? { kind: h.kind, id: h.id } : { kind: null }); }
  };
  const onWheel = (e) => {
    const sc = e.target.closest && e.target.closest('[data-scroll]');
    if (sc && sc.scrollHeight > sc.clientHeight + 2) return;
    e.preventDefault(); glide = null;
    goal.dist = clamp(goal.dist * Math.exp(e.deltaY * 0.0011), goal.distR[0], goal.distR[1]); dirty = true;
  };
  const onDbl = (e) => { if (e.target !== dom) return; onSelect({ kind: 'dbl' }); };
  // pinch on touch screens
  const touches = new Map(); let pinch = null;
  const onTouchDown = (e) => { if (e.pointerType !== 'touch') return; touches.set(e.pointerId, e); if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), dist: goal.dist }; drag = null; } };
  const onTouchMove = (e) => { if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, e); if (pinch && touches.size === 2) { const [a, b] = [...touches.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); goal.dist = clamp(pinch.dist * pinch.d / Math.max(1, d), goal.distR[0], goal.distR[1]); dirty = true; } };
  const onTouchUp = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; };
  dom.addEventListener('pointerdown', onDown); dom.addEventListener('pointermove', onMove);
  dom.addEventListener('pointerup', onUp); dom.addEventListener('pointercancel', onUp);
  container.addEventListener('wheel', onWheel, { passive: false });
  dom.addEventListener('dblclick', onDbl);
  dom.addEventListener('pointerdown', onTouchDown); dom.addEventListener('pointermove', onTouchMove);
  dom.addEventListener('pointerup', onTouchUp); dom.addEventListener('pointercancel', onTouchUp);

  // keys on the desk follow the real keyboard
  const onKey = (e, on) => { const i = keyMeshes[e.code]; if (i === undefined) return; keyState[i].goal = on ? 1 : 0; dirty = true; };
  const kd = (e) => onKey(e, true), ku = (e) => onKey(e, false), kb = () => { keyState.forEach((k) => (k.goal = 0)); dirty = true; };
  window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true); window.addEventListener('blur', kb);

  // hover: frames and cards lean out a few millimetres
  let hovered = null;
  function setHover(h) {
    if (hovered) { hovered.goal = 0; }
    hovered = null;
    if (!h) return;
    const obj = h.kind === 'cred' && frames[h.id] ? frames[h.id].group : h.kind === 'exp' && cards[h.id] ? cards[h.id].mesh : null;
    if (!obj) return;
    if (!obj.userData.lift) obj.userData.lift = { amt: 0, goal: 0, base: obj.position.clone(), n: h.kind === 'cred' ? new V3(0, 0, 1) : boardN.clone() };
    obj.userData.lift.goal = 1; hovered = obj.userData.lift; lifts.add(obj); dirty = true;
  }
  const lifts = new Set();

  /* ---------------- size ---------------- */
  function resize() {
    const w = vw(), h = vh();
    renderer.setSize(w, h, false); css.setSize(w, h);
    renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
    renderer.getDrawingBufferSize(size);
    composer.setSize(w, h); composer.setPixelRatio(renderer.getPixelRatio());
    grain.uniforms.uRes.value.set(size.x, size.y);
    camera.aspect = w / h; camera.fov = THREE.MathUtils.radToDeg(fovY()); camera.updateProjectionMatrix();
    if (lastFocus && !glide) { const v = viewFor(lastFocus); if (v) goal = v; }
    dirty = true;
  }
  const ro = new ResizeObserver(resize); ro.observe(container);
  resize();

  /* ---------------- loop ---------------- */
  function tick(now) {
    raf = 0; if (disposed || paused) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    let moving = false;
    if (glide) {
      glide.t += dt; const k = smoother(Math.min(1, glide.t / glide.dur));
      cam.yaw = START.yaw + (HOME.yaw - START.yaw) * k; cam.pitch = START.pitch + (HOME.pitch - START.pitch) * k; cam.dist = START.dist + (HOME.dist - START.dist) * k;
      goal.yaw = cam.yaw; goal.pitch = cam.pitch; goal.dist = cam.dist;
      if (k >= 1) glide = null; moving = true;
    } else {
      const r = 1 - Math.exp(-dt * 3.6), rt = 1 - Math.exp(-dt * 3.2);
      for (const k of ['yaw', 'pitch', 'dist']) { const d = goal[k] - cam[k]; if (Math.abs(d) > 1e-4) { cam[k] += d * r; moving = true; } else cam[k] = goal[k]; }
      if (cam.target.distanceToSquared(goal.target) > 1e-8) { cam.target.lerp(goal.target, rt); moving = true; } else cam.target.copy(goal.target);
    }
    if (!moving && !settled) { settled = true; onPlace(place); }
    // keys
    for (const k of keyState) { const d = k.goal - k.amt; if (Math.abs(d) > 0.004) { k.amt += d * (1 - Math.exp(-dt * 38)); moving = true; } else k.amt = k.goal; k.mesh.position.y = k.mesh.userData.y0 - k.amt * 0.0035; }
    // hover lifts
    for (const o of lifts) { const L = o.userData.lift, d = L.goal - L.amt; if (Math.abs(d) > 0.002) { L.amt += d * (1 - Math.exp(-dt * 12)); moving = true; } else { L.amt = L.goal; if (!L.goal) lifts.delete(o); } o.position.copy(L.base).addScaledVector(L.n, L.amt * 0.008); }
    // screen colour
    if (!glow.color.equals(glow.goal) || Math.abs(glow.k - glow.kGoal) > 0.002) {
      glow.color.lerp(glow.goal, 1 - Math.exp(-dt * 2.6)); glow.k += (glow.kGoal - glow.k) * (1 - Math.exp(-dt * 2.6));
      if (Math.abs(glow.color.r - glow.goal.r) + Math.abs(glow.color.g - glow.goal.g) + Math.abs(glow.color.b - glow.goal.b) < 0.003) glow.color.copy(glow.goal);
      moving = true;
    }
    screenLight.color.copy(glow.color); screenLight.intensity = 10 * glow.k;
    spill.color.copy(glow.color); spill.intensity = 1.1 * glow.k;
    M.screenOff.emissive.copy(glow.color).multiplyScalar(0.02 * glow.k);
    if (moving || dirty) {
      placeCamera();
      grain.uniforms.uTime.value = (now / 1000) % 100;
      composer.render(); css.render(cssScene, camera);
      dirty = false; frames0++;
      // adapt: if frames are slow, trade pixels for speed (once or twice)
      if (dt > 0 && dt < 0.1) { slow = slow * 0.92 + (dt > 0.034 ? 1 : 0) * 0.08; if (frames0 > 60 && slow > 0.6 && dprCap > 1) { dprCap = Math.max(1, dprCap - 0.5); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dprCap)); resize(); slow = 0; frames0 = 0; } }
    }
    if (moving) kick();
  }
  function kick() { if (!raf && !paused && !disposed) raf = requestAnimationFrame(tick); }
  const iv = setInterval(() => { if (dirty) kick(); }, 32);

  onProgress(1);
  if (!reduced && !opts.noIntro) {
    glide = { t: 0, dur: 5.5 };
    cam.yaw = START.yaw; cam.pitch = START.pitch; cam.dist = START.dist;
  }
  placeCamera(); kick();

  /* ---------------- api ---------------- */
  const api = {
    focus,
    place: () => place,
    setPanel(px) { panelSide = px; if (lastFocus) { const v = viewFor(lastFocus); if (v) { goal = v; dirty = true; settled = false; } } },
    setGlow(hexStr, k = 1) { glow.goal.set(hexStr); glow.kGoal = k; dirty = true; kick(); },
    setContent(c) {
      content = c; paintFrames(); paintBoard(); dirty = true; kick();
    },
    pause(v) { paused = v; if (!v) { last = performance.now(); dirty = true; kick(); } },
    skipIntro() { if (glide) { glide.t = glide.dur; dirty = true; kick(); } },
    kick() { dirty = true; kick(); },
    dispose() {
      disposed = true; cancelAnimationFrame(raf); clearInterval(iv); ro.disconnect();
      window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true); window.removeEventListener('blur', kb);
      container.removeEventListener('wheel', onWheel);
      scene.traverse((o) => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); } });
      disposables.forEach((d) => d.dispose && d.dispose());
      composer.dispose && composer.dispose(); rt.dispose(); pmrem.dispose(); renderer.dispose();
      if (pageEl.parentNode && pageEl.parentNode !== container) { /* CSS3D wrapper */ }
      renderer.domElement.remove(); css.domElement.remove();
    },
  };
  return api;
}
