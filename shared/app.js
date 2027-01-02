// The shell every lab runs in: it builds the model from its parts list, shows the step panel, lets the reader orbit
// and tap, plays the measurement, and in a headset swaps the panel for a board in the room that a ray can press.
// A lab supplies data (parts, poses, views, steps) and three functions (run, assess, estimate): see pxrd/lab.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MATS, UI, checkParts, deflicker, BOARD_COPY } from './parts.js';
import { Workflow, checkLab } from './workflow.js';
import { Chart } from './chart.js';
import { drawBoard, BOARD_W, BOARD_H, BOARD_PX, BOARD_BAR } from './board.js';
import { arc, inBounds, rigAfterTeleport, rigAfterTurn, intent, yawOf, facingTurn, poked, stride, arRig, arFacing, arDrag, followPast, uprightPull, steady, lookingAt, fingerOn, dwell, pace, newPace, reach, methodPage, turnPlan, turnFollow, twistAbout } from './xrmove.js';
import { still } from './static.js';
import { summaryOf, keepRun, summaryPage } from './summary.js';
import { makeRope, movePins, stepRope, settleRope, kickRope } from './rope.js';

const DEG = Math.PI / 180;
const ICON = {
  theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  hand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11V5a1.500 1.500 0 0 1 3 0v5"/><path d="M12 10V7.500a1.500 1.500 0 0 1 3 0V11"/><path d="M15 10.500a1.500 1.500 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-4.700-2.300L4 15.500a1.600 1.600 0 0 1 2.500-2L9 16"/></svg>',
  alarm: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.500 14.500 8 8 14.500 1.500 8Z" fill="currentColor"/></svg>',
};
// Light or dark, as the design system has it: the person's choice, remembered under vd-theme where storage allows.
function theme(set) {
  let t = set;
  try { if (!t) t = localStorage.getItem('vd-theme'); } catch (e) { /* no storage here */ }
  if (t !== 'light' && t !== 'dark') t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  try { if (set) localStorage.setItem('vd-theme', t); } catch (e) { /* no storage here */ }
  return t;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function startLab(lab, opts = {}) {
  deflicker(lab.parts);        // faces that share a plane are drawn a hair apart, or they flicker
  const problems = [...checkParts(lab.parts), ...checkLab(lab)];
  if (problems.length) console.error('[lab] ' + problems.join('\n[lab] '));

  // ---------------------------------------------------------------- the page
  const app = document.getElementById('app');
  app.innerHTML = `
    <header id="top">
      <a class="home quiet" href="${opts.home || '../index.html'}">Labs</a>
      <span class="name">${esc(lab.name)}</span>
      <span class="count" id="count"></span>
      <button class="neutral sm" data-b="whiteboard" id="wbBtn">Whiteboard</button>
      <button class="neutral sm" data-b="restart">Restart</button>
      <button class="icon sm" data-b="theme" aria-label="Light or dark">${ICON.theme}</button>
    </header>
    <main id="view"><div id="toast" hidden></div><div id="hint">Drag to look around · pinch or scroll to zoom · tap a part to see what it is</div></main>
    <section id="panel" aria-live="polite"></section>`;
  const viewEl = app.querySelector('#view');
  const panelEl = app.querySelector('#panel');
  const toastEl = app.querySelector('#toast');
  const countEl = app.querySelector('#count');

  const wf = new Workflow(lab);
  const chart = new Chart();
  chart.canvas.className = 'chart';
  let lastRun = null;       // the last finished measurement's chart data
  let liveData = null;

  // ---------------------------------------------------------------- the scene
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !!window.__keepBuffer });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.xr.enabled = true;
  viewEl.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const GROUND = { light: '#EFEBE3', dark: '#0B1020' };      // the design system's rail and page
  const ACCENT = { light: '#007DB8', dark: '#42B8FF' };      // action, and the accent step that reads on night navy
  let look = theme();
  scene.background = new THREE.Color(GROUND[look]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4a5660, 0.62));
  const sun = new THREE.DirectionalLight(0xffffff, 1.85);
  sun.position.set(2.2, 4.6, 3.2);
  // one soft shadow map for the whole room: it is what sits the small things on the bench
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -3.4, right: 3.0, top: 2.6, bottom: -2.6, near: 0.5, far: 12 });
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 3;
  scene.add(sun);

  // ---- reflections: what glass, steel and lacquer mirror is the lab itself. The room is photographed in all six
  // directions from a point in front of the instrument and that picture becomes the environment. The room the reader
  // sees has no ceiling and only two walls (so they can look in); the rest, with its light panels and a window, is
  // built here on a layer only that photograph sees.
  const ENV_LAYER = 3;       // not 1 or 2: in a headset those are the left and the right eye
  const shell = new THREE.Group();
  {
    const wallMat = new THREE.MeshStandardMaterial({ color: '#c9d1d6', roughness: 0.95 });
    const lightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 6.8, 6.3) });      // far brighter than white: these are lamps
    const skyMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 4.2, 5.6) });
    const add = (g, m, x, y, z, rx = 0, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); shell.add(o); return o; };
    add(new THREE.PlaneGeometry(9, 7), new THREE.MeshStandardMaterial({ color: '#e6e9eb', roughness: 0.95 }), 0, 3, 0.6, Math.PI / 2);          // ceiling
    add(new THREE.PlaneGeometry(9, 3), wallMat, 0, 1.5, 4.1, 0, Math.PI);                                                                    // the wall behind the reader
    add(new THREE.PlaneGeometry(7, 3), wallMat, 4.5, 1.5, 0.6, 0, -Math.PI / 2);                                                             // the right-hand wall
    // a tiled ceiling with light panels let into it, as a clean lab has
    const gridMat = new THREE.MeshBasicMaterial({ color: '#b4bcc2' });
    for (let x = -4.2; x < 4.5; x += 0.6) add(new THREE.PlaneGeometry(0.012, 7), gridMat, x, 2.995, 0.6, Math.PI / 2);
    for (let z = -1.5; z < 4.1; z += 0.6) add(new THREE.PlaneGeometry(9, 0.012), gridMat, 0, 2.995, z, Math.PI / 2);
    for (const x of [-2.4, 0, 2.4]) for (const z of [-0.6, 1.2, 3.0]) {
      add(new THREE.PlaneGeometry(1.26, 0.66), gridMat, x, 2.992, z, Math.PI / 2);
      add(new THREE.PlaneGeometry(1.2, 0.6), lightMat, x, 2.99, z, Math.PI / 2);
    }
    add(new THREE.PlaneGeometry(2.6, 1.3), skyMat, 4.49, 1.75, 0.2, 0, -Math.PI / 2);                                                        // a window
    for (const dz of [-0.65, 0.65]) add(new THREE.PlaneGeometry(0.06, 1.3), wallMat, 4.48, 1.75, 0.2 + dz, 0, -Math.PI / 2);                 // its mullions
    const jointMat = new THREE.MeshStandardMaterial({ color: '#aeb6bc', roughness: 0.8 });
    for (let x = -3.6; x < 4.5; x += 1.2) add(new THREE.PlaneGeometry(0.008, 2.9), jointMat, x, 1.55, 4.095, 0, Math.PI);                     // panel joints, behind
    for (let z = -0.6; z < 4.1; z += 1.2) if (Math.abs(z - 0.2) > 1.4) add(new THREE.PlaneGeometry(0.008, 2.9), jointMat, 4.495, 1.55, z, 0, -Math.PI / 2);
    add(new THREE.PlaneGeometry(9, 0.1), jointMat, 0, 0.05, 4.09, 0, Math.PI);                                                                // skirting
    add(new THREE.PlaneGeometry(7, 0.1), jointMat, 4.49, 0.05, 0.6, 0, -Math.PI / 2);
    shell.traverse((o) => o.layers.set(ENV_LAYER));
    scene.add(shell);
  }
  const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: false });
  const cubeCam = new THREE.CubeCamera(0.05, 30, cubeRT);
  cubeCam.position.set(0.15, 1.45, 1.05);
  cubeCam.layers.enable(ENV_LAYER);
  let roomEnv = null, envTimer = 0;
  function captureEnv() {
    if (renderer.xr.isPresenting) return;                 // never stall a headset frame for this
    const shadows = renderer.shadowMap.autoUpdate;
    const arrow = marker.visible;
    marker.visible = false;
    cubeCam.update(renderer, scene);
    marker.visible = arrow;
    const next = pmrem.fromCubemap(cubeRT.texture);
    if (roomEnv) roomEnv.dispose();
    roomEnv = next;
    scene.environment = roomEnv.texture;
    scene.environmentIntensity = 1.0;
    renderer.shadowMap.autoUpdate = shadows;
  }
  // the picture is retaken a moment after the scene changes (a door opened, a dewar raised), not every frame
  function envSoon(ms = 900) { clearTimeout(envTimer); envTimer = setTimeout(captureEnv, ms); }

  const camera = new THREE.PerspectiveCamera(50, 1, 0.02, 60);
  const rig = new THREE.Group();   // in a headset the reader's floor; on a screen it stays at the origin
  rig.add(camera);
  scene.add(rig);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  controls.minDistance = 0.12;
  controls.maxDistance = 8;
  controls.maxPolarAngle = Math.PI * 0.52;

  // ---- materials and parts
  const matCache = new Map();
  function material(name, bothSides = false) {
    const key = name + (bothSides ? '|2' : '');
    if (matCache.has(key)) return matCache.get(key);
    const m = MATS[name] || MATS.white;
    const fine = m.coat || m.glassy;   // lacquer, epoxy, glass: a clear glossy layer over the colour, which is what mirrors the room
    const mat = new (fine ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({
      color: m.color, roughness: m.rough ?? 0.6, metalness: m.metal ?? 0,
      transparent: m.opacity != null && m.opacity < 1, opacity: m.opacity ?? 1,
      emissive: m.glow || '#000000', emissiveIntensity: m.glow ? 1.4 : 0,
    });
    if (fine) { mat.clearcoat = m.glassy ? 1 : m.coat; mat.clearcoatRoughness = m.glassy ? 0.04 : 0.18; }
    mat.envMapIntensity = m.env ?? (m.glassy ? 1.8 : 1);
    if (mat.transparent) mat.depthWrite = false;
    if (m.glassy) {
      // Glass is mostly see-through, but its reflections are not: without this a highlight on a 28 %-opaque flask
      // would be drawn at 28 % strength. The brighter the reflection at a point, the more opaque that point is.
      mat.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'vec3 shine = totalSpecular;\n#ifdef USE_CLEARCOAT\n shine += (clearcoatSpecularDirect + clearcoatSpecularIndirect) * material.clearcoat;\n#endif\n diffuseColor.a = clamp(diffuseColor.a + dot(shine, vec3(0.45)), 0.0, 1.0);\n#include <opaque_fragment>');
      };
    }
    if (bothSides) mat.side = THREE.DoubleSide;
    matCache.set(key, mat);
    return mat;
  }
  // a label: its text drawn once on a small canvas
  const labels = new Map();   // label part id -> { paint(text), base, now }: displays whose reading changes
  function setLabel(id, text) {
    const l = labels.get(id);
    if (l && l.now !== text) { l.paint(text); l.now = text; }
  }
  function labelMaterial(p) {
    const cw = 512, ch = Math.max(16, Math.round(cw * p.size[1] / p.size[0]));
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const x = c.getContext('2d');
    let tex = null;
    const paint = (text) => {
      const lines = String(text).split('\n');
      x.clearRect(0, 0, cw, ch);
      if (p.bg) { x.fillStyle = p.bg; x.fillRect(0, 0, cw, ch); }
      const longest = Math.max(...lines.map((l) => l.length), 1);
      const px = Math.min(ch * 0.74 / lines.length, cw * 1.45 / longest);
      x.font = `${p.weight || 700} ${px}px system-ui, "Segoe UI Symbol", sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillStyle = p.ink;
      lines.forEach((l, i) => x.fillText(l, cw / 2, ch / 2 + (i - (lines.length - 1) / 2) * px * 1.08));
      if (tex) tex.needsUpdate = true;
    };
    paint(p.text);
    labels.set(p.id, { paint, base: p.text, now: p.text });
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const opts = { map: tex, transparent: !p.bg, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
    return p.lit ? new THREE.MeshBasicMaterial(opts) : new THREE.MeshStandardMaterial({ ...opts, roughness: 0.8 });
  }
  const screenTex = new THREE.CanvasTexture(chart.canvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 4;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });

  const ropeParts = [];
  const nodes = new Map();   // part id -> Object3D
  const base = new Map();    // part id -> { pos, rot, show }: how the model starts
  const root = new THREE.Group();
  scene.add(root);
  for (const p of lab.parts) {
    let o;
    if (p.shape === 'group') o = new THREE.Group();
    else {
      let g;
      if (p.shape === 'box') g = new THREE.BoxGeometry(...p.size);
      else if (p.shape === 'cyl') g = new THREE.CylinderGeometry(p.rTop ?? p.r, p.r, p.h, p.r > 0.2 ? 48 : 24);
      else if (p.shape === 'sphere') g = new THREE.SphereGeometry(p.r, 24, 16);
      else if (p.shape === 'torus') { g = new THREE.TorusGeometry(p.r, p.tube, 12, 40); g.rotateX(Math.PI / 2); }
      else if (p.shape === 'lathe') g = new THREE.LatheGeometry(p.profile.map(([r, y]) => new THREE.Vector2(r, y)), p.seg || 32);
      else if (p.shape === 'rbox') g = new RoundedBoxGeometry(p.size[0], p.size[1], p.size[2], 3, Math.min(p.radius, Math.min(...p.size) / 2 - 1e-4));
      else if (p.shape === 'label') g = new THREE.PlaneGeometry(p.size[0], p.size[1]);
      else if (p.shape === 'rope') g = new THREE.BufferGeometry();
      o = new THREE.Mesh(g, p.screen ? screenMat : p.shape === 'label' ? labelMaterial(p) : material(p.mat, p.shape === 'lathe'));
      const md = MATS[p.mat] || {};
      const solid = p.shape !== 'label' && md.opacity == null && !md.glow && !p.screen;
      o.castShadow = solid && p.id !== 'floor' && p.id !== 'wall' && p.id !== 'wallLeft';
      o.receiveShadow = solid;
      if (MATS[p.mat] && MATS[p.mat].opacity != null && MATS[p.mat].opacity < 0.5) o.userData.soft = true;
      if (MATS[p.mat] && MATS[p.mat].opacity != null) o.renderOrder = 2;
    }
    o.name = p.id;
    if (p.at) o.position.set(...p.at);
    if (p.rot) o.rotation.set(p.rot[0] * DEG, p.rot[1] * DEG, p.rot[2] * DEG);
    if (p.scale) o.scale.set(...p.scale);
    o.visible = !p.hide;
    if (p.pick) o.userData.pick = p.pick === true ? p.id : p.pick;
    if (p.shape === 'rope') { o.frustumCulled = false; o.castShadow = true; o.userData.rope = true; ropeParts.push({ p, o }); }
    (p.in ? nodes.get(p.in) : root).add(o);
    nodes.set(p.id, o);
    base.set(p.id, { pos: o.position.clone(), rot: o.rotation.clone(), scale: o.scale.clone(), show: o.visible });
  }
  // ---- welding. A headset draws every separate part twice, many times a second, and most of a lab's five hundred
  // parts never move. Those (static.js finds them) are drawn as one piece per material. Each part itself stays in
  // the model, unseen, on a layer of its own: it still answers a pointer, is still measured, and comes back as
  // itself (`lift`) for as long as it has to look different from its neighbours: glowing, pulsing, or faded.
  const HID_LAYER = 4;
  const welds = [];
  {
    root.updateMatrixWorld(true);
    const ok = opts.weld === false || /[?&]weld=0/.test(location.search) ? new Set() : still(lab, MATS), buckets = new Map();
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const roomTop = new Set();
    for (const p of lab.parts) { if (p.id === 'bench') break; if (!p.in) roomTop.add(p.id); }
    const byId = new Map(lab.parts.map((p) => [p.id, p]));
    for (const p of lab.parts) {
      if (!ok.has(p.id)) continue;
      const m = nodes.get(p.id);
      let top = p; while (top.in) top = byId.get(top.in);
      const cls = roomTop.has(top.id) ? (/^(floor|roomWalkLine)/.test(top.id) ? 'floor' : 'room') : '';
      const key = m.material.uuid + '|' + cls + '|' + (m.castShadow ? 1 : 0) + (m.receiveShadow ? 1 : 0);
      if (!buckets.has(key)) buckets.set(key, { cls, list: [] });
      buckets.get(key).list.push(m);
    }
    const rel = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
    for (const { cls, list } of buckets.values()) {
      if (list.length < 2) continue;
      let nv = 0, ni = 0;
      for (const m of list) { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni);
      const w = { cls, out: new Set(), dirty: false, full: null, mesh: null };
      let vo = 0, io = 0;
      for (const m of list) {
        const g = m.geometry, gp = g.attributes.position, gn = g.attributes.normal, gu = g.attributes.uv;
        rel.multiplyMatrices(inv, m.matrixWorld);
        nm.getNormalMatrix(rel);
        const flip = rel.determinant() < 0;
        for (let i = 0; i < gp.count; i++) {
          v.fromBufferAttribute(gp, i).applyMatrix4(rel).toArray(pos, (vo + i) * 3);
          v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize().toArray(nor, (vo + i) * 3);
          if (gu) { uv[(vo + i) * 2] = gu.getX(i); uv[(vo + i) * 2 + 1] = gu.getY(i); }
        }
        const n = g.index ? g.index.count : gp.count;
        for (let k = 0; k < n; k += 3) {
          const a = g.index ? g.index.getX(k) : k, b = g.index ? g.index.getX(k + 1) : k + 1, c = g.index ? g.index.getX(k + 2) : k + 2;
          idx[io + k] = vo + a; idx[io + k + 1] = vo + (flip ? c : b); idx[io + k + 2] = vo + (flip ? b : c);
        }
        m.userData.weld = { w, start: io, count: n };
        m.userData.lifted = 0;
        m.layers.set(HID_LAYER);
        vo += gp.count; io += n;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      w.full = idx.slice();
      w.mesh = new THREE.Mesh(g, list[0].material);
      w.mesh.castShadow = list[0].castShadow;
      w.mesh.receiveShadow = list[0].receiveShadow;
      w.mesh.userData.welded = true;
      w.mesh.raycast = () => {};            // the parts themselves answer a pointer
      w.mesh.name = 'welded:' + cls;
      root.add(w.mesh);
      welds.push(w);
    }
  }
  function lift(m) {
    const k = m.userData.weld;
    if (!k || m.userData.lifted++) return;
    m.layers.set(0); k.w.out.add(m); k.w.dirty = true;
  }
  function drop(m) {
    const k = m.userData.weld;
    if (!k || m.userData.loose || !m.userData.lifted || --m.userData.lifted) return;
    m.layers.set(HID_LAYER); k.w.out.delete(m); k.w.dirty = true;
  }
  // a part that turns out to move after all (a run spins it, a hand picks it up) leaves the weld for good
  function unweld(o) {
    if (o) o.traverse((m) => { if (m.userData.weld && !m.userData.loose) { if (!m.userData.lifted) lift(m); m.userData.loose = true; } });
    return o;
  }
  const live = (id) => unweld(nodes.get(id));
  function flushWelds() {
    for (const w of welds) {
      if (!w.dirty) continue;
      const ix = w.mesh.geometry.index;
      ix.array.set(w.full);
      for (const m of w.out) ix.array.fill(0, m.userData.weld.start, m.userData.weld.start + m.userData.weld.count);
      ix.needsUpdate = true;
      w.dirty = false;
    }
  }
  // ---- hoses and cables: each is a simulated rope whose ends ride on whatever they are plugged into
  const RING = 8, v3 = new THREE.Vector3(), v3b = new THREE.Vector3();
  function ropePins(p) {
    const end = (e, last) => {
      const n = e.in ? nodes.get(e.in) : null;
      const at = v3.set(...e.at);
      if (n) n.localToWorld(at);
      const out = [{ at: at.toArray() }];
      if (e.dir) {
        const d = v3b.set(...e.dir);
        if (n) d.transformDirection(n.matrixWorld); else d.normalize();
        out.push({ at: [at.x + d.x * 0.035, at.y + d.y * 0.035, at.z + d.z * 0.035], seg: 1, slack: 1 });
      }
      return last ? out.reverse() : out;
    };
    const a = end(p.a, false), b = end(p.b, true), via = (p.via || []).map((at) => ({ at }));
    const pins = [...a, ...via, ...b];
    if (p.b.dir) pins[pins.length - 1] = { ...pins[pins.length - 1], seg: 1, slack: 1 };
    return pins;
  }
  const SUB = 3;   // skin rings per rope segment: the curve through the points is smoothed (Catmull-Rom), so bends are round
  function ropeSkin(r) {
    const { n, p } = r.rope, pos = r.pos, nor = r.nor, m = (n - 1) * SUB + 1;
    const T = new THREE.Vector3(), N = new THREE.Vector3(0, 0, 1), B = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3();
    const at = (u, out) => {
      const i = Math.min(n - 2, Math.floor(u)), t = u - i;
      const a = Math.max(0, i - 1) * 3, b = i * 3, c = (i + 1) * 3, d = Math.min(n - 1, i + 2) * 3;
      const t2 = t * t, t3 = t2 * t;
      for (let k = 0; k < 3; k++) {
        out.setComponent(k, 0.5 * (2 * p[b + k] + (p[c + k] - p[a + k]) * t + (2 * p[a + k] - 5 * p[b + k] + 4 * p[c + k] - p[d + k]) * t2 + (3 * p[b + k] - p[a + k] - 3 * p[c + k] + p[d + k]) * t3));
      }
      return out;
    };
    for (let i = 0; i < m; i++) {
      const u = i / SUB;
      at(u, P);
      at(Math.min(n - 1, u + 0.05), T).sub(at(Math.max(0, u - 0.05), Q)).normalize();
      B.crossVectors(T, N);
      if (B.lengthSq() < 1e-6) B.set(1, 0, 0);
      B.normalize();
      N.crossVectors(B, T).normalize();           // carried along the rope, so the skin does not twist
      for (let k = 0; k < RING; k++) {
        const an = k / RING * Math.PI * 2, c = Math.cos(an), sn = Math.sin(an), j = (i * RING + k) * 3;
        const nx = N.x * c + B.x * sn, ny = N.y * c + B.y * sn, nz = N.z * c + B.z * sn;
        nor[j] = nx; nor[j + 1] = ny; nor[j + 2] = nz;
        pos[j] = P.x + nx * r.p.r; pos[j + 1] = P.y + ny * r.p.r; pos[j + 2] = P.z + nz * r.p.r;
      }
    }
    r.o.geometry.attributes.position.needsUpdate = true;
    r.o.geometry.attributes.normal.needsUpdate = true;
  }
  const ropeOpts = (r) => ({ floor: r.p.floor ?? 0.012 });
  function buildRopes() {
    root.updateMatrixWorld(true);
    for (const r of ropeParts) {
      r.rope = settleRope(makeRope(ropePins(r.p), { seg: r.p.seg || 12, slack: r.p.slack, stiff: r.p.stiff }), ropeOpts(r));
      const n = (r.rope.n - 1) * SUB + 1, idx = [];
      r.pos = new Float32Array(n * RING * 3);
      r.nor = new Float32Array(n * RING * 3);
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < RING; k++) {
        const a = i * RING + k, b = i * RING + (k + 1) % RING, c = a + RING, d = b + RING;
        idx.push(a, c, b, b, c, d);
      }
      r.o.geometry.setAttribute('position', new THREE.BufferAttribute(r.pos, 3));
      r.o.geometry.setAttribute('normal', new THREE.BufferAttribute(r.nor, 3));
      r.o.geometry.setIndex(idx);
      r.awake = 0;
      r.seen = r.o.visible;
      ropeSkin(r);
    }
  }
  function tickRopes(dt) {
    if (!ropeParts.length) return;
    root.updateMatrixWorld(true);
    for (const r of ropeParts) {
      if (!r.o.visible) { r.seen = false; continue; }
      const moved = movePins(r.rope, ropePins(r.p));
      // an end that has jumped (a step entered, a hose that has just appeared) is not a swing: fall straight into place
      if (!r.seen || moved > 0.06) { settleRope(r.rope, ropeOpts(r), 200); r.seen = true; r.awake = 0; ropeSkin(r); continue; }
      if (moved > 1e-6) r.awake = 120;
      if (r.awake <= 0) continue;
      const h = Math.min(dt, 1 / 30) / 2;
      const far = Math.max(stepRope(r.rope, h, ropeOpts(r)), stepRope(r.rope, h, ropeOpts(r)));
      r.awake = far > 1.5e-5 ? Math.max(r.awake, 20) : r.awake - 1;
      ropeSkin(r);
    }
  }
  // a tap on a hose gives it a push away from the reader
  function nudgeRope(o, point, dir) {
    const r = ropeParts.find((x) => x.o === o);
    if (!r) return;
    kickRope(r.rope, point.toArray(), [dir.x * 0.012, dir.y * 0.012 + 0.004, dir.z * 0.012]);
    r.awake = 200;
  }

  const pickOf = (o) => { for (let n = o; n; n = n.parent) if (n.userData.pick) return n.userData.pick; return null; };
  const pickNodes = (pick) => [...nodes.values()].filter((o) => o.userData.pick === pick);

  // ---- tweens: everything that moves does so through this list
  const tweens = [];
  function tween(secs, onUpdate, onDone, pose = false) {
    const t = { t: 0, secs: Math.max(secs, 0.001), onUpdate, onDone, pose };
    tweens.push(t);
    return t;
  }
  const ease = (k) => k * k * (3 - 2 * k);
  function tick(dt) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i];
      t.t += dt;
      const k = Math.min(1, t.t / t.secs);
      t.onUpdate(k);
      if (k >= 1) { tweens.splice(i, 1); if (t.onDone) t.onDone(); }
    }
  }

  const ambient = new Map();
  let stirredSoon = () => {};          // set by the loop: the model has changed, so its shadows are redrawn
  function tickAmbient(dt) {
    for (const m of ambient.values()) {
      if (m.spin) m.o.rotation[m.spin[0]] += m.spin[1] * 2 * Math.PI * dt;
      if (m.loop) { m.t += dt; const k = (m.t / m.loop.secs) % 1; m.o.position.copy(m.origin); m.o.position[m.loop.axis] += m.loop.by * k; }
    }
  }

  let aftermath = false;
  // After a run, and on the result step, the model shows what the choices led to (lab.outcome names the poses).
  function showOutcome(animate) {
    if (!lab.outcome || aftermath) return;
    const s = wf.step, kind = (s.act || {}).kind, i = wf.steps.findIndex((x) => (x.act || {}).kind === 'run');
    if (kind === 'result' || (wf.ran && i >= 0 && wf.i >= i)) { applyPose(lab.outcome(wf.choices), animate); aftermath = true; }
  }

  function applyPose(names, animate) {
    for (const raw of [].concat(names || [])) {
      const name = raw.replace(/\{(\w+)\}/g, (_, k) => wf.choices[k]);
      const pose = lab.poses[name];
      if (!pose) continue;
      for (const [id, to] of Object.entries(pose)) {
        const o = live(id);
        if (!o) continue;
        if (to.show != null) o.visible = to.show;
        // things that keep moving while this pose holds: a turning flask (spin: [axis, turns a second]), bubbles
        // rising again and again (loop: { axis, by, secs, phase })
        if (to.spin !== undefined || to.loop !== undefined) {
          const m = ambient.get(id) || { o, origin: o.position.clone(), t: 0 };
          if (to.spin !== undefined) m.spin = to.spin || null;
          if (to.loop !== undefined) { m.loop = to.loop || null; m.t = (to.loop && to.loop.phase || 0) * (to.loop ? to.loop.secs : 1); }
          ambient.set(id, m);
        }
        if (to.scale) {
          const s1 = new THREE.Vector3(...to.scale);
          if (!animate) o.scale.copy(s1);
          else { const s0 = o.scale.clone(); tween(to.secs || 1.6, (k) => o.scale.lerpVectors(s0, s1, ease(k)), null, true); }
        }
        const p1 = to.at ? new THREE.Vector3(...to.at) : null;
        const r1 = to.rot ? to.rot.map((d) => d * DEG) : null;
        if (!animate) {
          if (p1) o.position.copy(p1);
          if (r1) o.rotation.set(...r1);
        } else if (p1 || r1) {
          const p0 = o.position.clone(), r0 = [o.rotation.x, o.rotation.y, o.rotation.z];
          // one angle changing is that turn exactly, however far; several changing at once go as one turn about one
          // axis (stepping each angle separately would swing the part about axes it does not have)
          const plan = r1 && turnPlan(r0, r1), q0 = o.quaternion.clone(), q1 = r1 && new THREE.Quaternion().setFromEuler(new THREE.Euler(...r1));
          tween(to.secs || 0.8, (k) => {
            const e = ease(k);
            if (p1) o.position.lerpVectors(p0, p1, e);
            if (plan && plan.comp >= 0) o.rotation.set(r0[0] + (r1[0] - r0[0]) * e, r0[1] + (r1[1] - r0[1]) * e, r0[2] + (r1[2] - r0[2]) * e);
            else if (plan) { if (k >= 1) o.rotation.set(...r1); else o.quaternion.slerpQuaternions(q0, q1, e); }
          }, null, true);
        }
      }
    }
  }

  // Put the model in the state the steps so far leave it in. Going back, or changing an earlier choice, is then
  // never out of step with the room.
  function syncScene(animateEnter) {
    for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].pose) tweens.splice(i, 1);   // the camera keeps flying
    for (const [id, b] of base) {
      const o = nodes.get(id);
      o.position.copy(b.pos);
      o.rotation.copy(b.rot);
      o.scale.copy(b.scale);
      o.visible = b.show;
    }
    ambient.clear();
    aftermath = false;
    stirredSoon();
    for (const [id, l] of labels) setLabel(id, l.base);
    const steps = wf.steps;
    for (let j = 0; j <= wf.i && j < steps.length; j++) {
      const s = steps[j];
      const a = s.act || {};
      applyPose(s.pose, animateEnter && j === wf.i);
      if (a.kind === 'do') {
        const seen = {};
        for (const id of wf.rec(s).order) {
          const x = a.actions.find((y) => y.id === id), k = seen[id] || 0;
          seen[id] = k + 1;
          applyPose(poseOf(x, k), false);
          const r = readoutOf(x, k);
          if (r) setLabel(r.part, readText(r, 1));
        }
        if (wf.isDone(s)) applyPose(a.donePose, false);
      }
      if (a.kind === 'tap' && wf.done[s.id]) applyPose(a.pose, false);
      if (a.kind === 'choice' && wf.choices[a.key] != null) {
        const o = a.options.find((x) => x.id === wf.choices[a.key]);
        if (o) applyPose(o.pose, false);
      }
    }
    showOutcome(false);
  }

  const poseOf = (x, k) => (x.poses ? x.poses[k % x.poses.length] : x.pose);
  const readoutOf = (x, k) => (x.readouts ? x.readouts[k % x.readouts.length] : x.readout);
  // a display's reading part-way (k from 0 to 1) through a change
  function readText(r, k) {
    if (r.text != null) return r.text;
    const v = r.log ? r.from * (r.to / r.from) ** k : r.from + (r.to - r.from) * k;
    const t = r.places != null ? v.toFixed(r.places) : v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v >= 1 ? v.toFixed(2) : v.toPrecision(2);
    return (r.pre || '') + t + (r.unit ? ' ' + r.unit : '') + (r.post || '');
  }

  // ---- vapour. Soft puffs that drift and fade: the fog that pours off liquid nitrogen and sinks, the steam that
  // rises off a hot bath. A lab lists its sources (lab.mist: [{ part, r, rate, rise?, at? }]) and they give off
  // vapour whenever that part is showing; an action can add a burst (fx kind 'fog').
  const puffTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)'); grad.addColorStop(0.5, 'rgba(255,255,255,0.35)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const puffs = [];
  for (let i = 0; i < 56; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    sp.visible = false;
    sp.raycast = () => {};                  // vapour is never in the way of a pointer
    scene.add(sp);
    puffs.push({ sp, life: 0, age: 0, v: new THREE.Vector3(), size: 0.1, rise: false, dense: 0.3 });
  }
  let puffNext = 0;
  function puff(at, { r = 0.04, rise = false, size = 0.11, dense = 0.32, life = 2.0 } = {}) {
    const p = puffs[puffNext++ % puffs.length];
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r;
    p.sp.position.set(at.x + Math.cos(a) * d, at.y, at.z + Math.sin(a) * d);
    const out = 0.025 + Math.random() * 0.05;
    p.v.set(Math.cos(a) * out, rise ? 0.07 + Math.random() * 0.05 : 0.03, Math.sin(a) * out);
    p.life = life * (0.75 + Math.random() * 0.5); p.age = 0; p.rise = rise; p.size = size * (0.7 + Math.random() * 0.6); p.dense = dense;
    p.sp.visible = true;
  }
  const mistAt = new THREE.Vector3();
  const showing = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const mists = (lab.mist || []).map((m) => ({ ...m, node: nodes.get(m.part), owed: 0 })).filter((m) => m.node);
  function tickMist(dt) {
    for (const m of mists) {
      if (!showing(m.node)) { m.owed = 0; continue; }
      m.owed += (m.rate || 5) * dt;
      while (m.owed >= 1) {
        m.owed -= 1;
        m.node.getWorldPosition(mistAt);
        if (m.at) mistAt.add(new THREE.Vector3(...m.at));
        puff(mistAt, m);
      }
    }
    for (const p of puffs) {
      if (!p.sp.visible) continue;
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) { p.sp.visible = false; continue; }
      // cold vapour lifts a moment, then rolls over the rim and falls; steam just climbs and thins
      if (!p.rise) p.v.y -= 0.11 * dt;
      p.v.x *= 1 - 0.6 * dt; p.v.z *= 1 - 0.6 * dt;
      p.sp.position.addScaledVector(p.v, dt);
      const s = p.size * (0.45 + 1.5 * k);
      p.sp.scale.set(s, s, s);
      p.sp.material.opacity = p.dense * Math.sin(Math.PI * Math.min(1, k * 1.15)) * (1 - k * 0.3);
    }
  }

  // A short flourish on a part when the reader does something: stirring a pestle, tapping a capillary.
  function playFx(list, then) {
    const fxs = [].concat(list || []);
    if (!fxs.length) { then(); return; }
    let left = fxs.length;
    for (const fx of fxs) {
      const o = live(fx.part);
      const p0 = o.position.clone(), r0 = o.rotation.clone(), s0 = o.scale.clone(), v0 = o.visible;
      let fogged = 0;
      const secs = fx.secs || 1.4, amp = fx.amp || 0.01, ax = fx.axis || 'y';
      if (fx.kind === 'fog') hiss(o, secs * ((fx.to ?? 1) - (fx.from ?? 0)) + 0.6); else if (fx.kind === 'puff') hiss(o, 0.9, 0.12);
      tween(secs, (k) => {
        const w = Math.sin(Math.PI * k);
        if (fx.kind === 'stir') {
          o.position.set(p0.x + Math.cos(k * secs * 9) * amp * w, p0.y, p0.z + Math.sin(k * secs * 9) * amp * w);
        } else if (fx.kind === 'shake') {
          o.position[ax] = p0[ax] + Math.sin(k * secs * 38) * amp * w;
        } else if (fx.kind === 'spin') {
          o.rotation[ax] = r0[ax] + k * (fx.turns || 1) * 2 * Math.PI;
        } else if (fx.kind === 'dip') {
          o.position[ax] = p0[ax] + w * amp;
        } else if (fx.kind === 'flash') {
          // there only for part of the time: a stream of liquid while a flask is tipped
          o.visible = k >= (fx.from ?? 0.25) && k <= (fx.to ?? 0.75);
        } else if (fx.kind === 'fog') {
          // a burst of vapour from where the part is, for as long as the action lasts
          const due = Math.floor(Math.max(0, Math.min(k, fx.to ?? 1) - (fx.from ?? 0)) * (fx.secs || 1.4) * (fx.rate || 30));
          for (; fogged < due; fogged++) {
            o.getWorldPosition(mistAt);
            if (fx.off) mistAt.add(new THREE.Vector3(...fx.off));
            puff(mistAt, { r: fx.r ?? 0.05, rise: !!fx.rise, size: fx.size ?? 0.14, dense: fx.dense ?? 0.4, life: fx.life ?? 2.2 });
          }
        } else if (fx.kind === 'puff') {
          // a puff of vapour: appears, drifts, swells and is gone
          const j = Math.max(0, (k - (fx.from ?? 0)) / (1 - (fx.from ?? 0)));
          o.visible = k >= (fx.from ?? 0) && k < 1;
          const by = fx.by || [0, 0.08, 0];
          o.position.set(p0.x + by[0] * j, p0.y + by[1] * j, p0.z + by[2] * j);
          o.scale.setScalar(0.4 + (fx.grow || 1.6) * j);
        } else if (fx.kind === 'visit') {
          // carried somewhere, tipped, and put back: pouring from a flask, a syringe to a septum
          const e = ease(Math.min(1, k * 3.3, (1 - k) * 3.3));
          if (fx.at) o.position.set(p0.x + (fx.at[0] - p0.x) * e, p0.y + (fx.at[1] - p0.y) * e, p0.z + (fx.at[2] - p0.z) * e);
          if (fx.rot) o.rotation.set(r0.x + (fx.rot[0] * DEG - r0.x) * e, r0.y + (fx.rot[1] * DEG - r0.y) * e, r0.z + (fx.rot[2] * DEG - r0.z) * e);
        }
      }, () => {
        o.position.copy(p0);
        o.rotation.copy(r0);
        o.scale.copy(s0);
        o.visible = v0;
        if (--left === 0) then();
      });
    }
  }

  // ---- the camera: each step has a place to look from
  function flyTo(name, instant) {
    const v = lab.views[name];
    if (!v) return;
    if (renderer.xr.isPresenting) { standAt(v, name); return; }
    const p1 = new THREE.Vector3(...v.eye), t1 = new THREE.Vector3(...v.look);
    if (camera.aspect < 0.9) p1.sub(t1).multiplyScalar(1 + (0.9 - camera.aspect) * 0.5).add(t1);   // narrow screens stand back a little
    if (instant) { camera.position.copy(p1); controls.target.copy(t1); controls.update(); return; }
    const p0 = camera.position.clone(), t0 = controls.target.clone();
    tween(0.9, (k) => {
      const e = ease(k);
      camera.position.lerpVectors(p0, p1, e);
      controls.target.lerpVectors(t0, t1, e);
    });
  }

  // ---- the marker: a gold arrow over what the step is about, and a glow on it
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 20), new THREE.MeshBasicMaterial({ color: ACCENT[look], depthTest: false, transparent: true }));
  marker.rotation.x = Math.PI;
  marker.renderOrder = 10;
  marker.visible = false;
  scene.add(marker);
  let marked = [];          // pick ids the arrow cycles over
  // in a headset, what a controller is aimed at lights up a little before you press or grab it
  const hovered = [], hoverMats = new Map();
  let hoverKey = '';
  function clearHover() { unfade(); for (const [m, own] of hovered) { m.material = own; drop(m); } hovered.length = 0; hoverKey = ''; }
  // ---- seeing through what your head is in. Lean or walk into a cabinet, a bench or a flask and, instead of the
  // inside of its walls cutting across your view, it turns to a faint ghost of itself until you are out again.
  // (Each part is tested in its own frame, so a long thin thing at an angle is not mistaken for a big box.)
  const faded = [], fadeMats = new Map(), fadeV = new THREE.Vector3(), fadeS = new THREE.Vector3();
  function unfade() { for (const [m, own] of faded) { m.material = own; drop(m); } faded.length = 0; }
  // What stays solid however close your head comes: anything a step has you carry, pour, shake, pull or turn, and
  // anything small enough to pick up (a vial, a flask, a spatula, a dewar, a tap).
  const handled = new Set();
  for (const r of lab.routes) for (const st of [...lab.intro, ...r.steps]) for (const x of ((st.act || {}).actions || [])) if (x.gesture) for (const t of [].concat(x.target, x.over || [])) handled.add(t);
  function keepSolid(m) {
    const pick = pickOf(m);
    if (!pick) return false;
    if (handled.has(pick)) return true;
    const node = pickNodes(pick).find((n) => n.isGroup);
    return !!node && isHandy(node);
  }
  function tickFade() {
    const head = camera.getWorldPosition(new THREE.Vector3());
    const inside = [];
    for (const m of meshesShown()) {
      if (m.userData.rope) continue;
      if (m.userData.keep == null) m.userData.keep = keepSolid(m);
      if (m.userData.keep) continue;                 // something you reach for and pick up never fades as you lean in
      const g = m.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      m.getWorldScale(fadeS);
      const pad = 0.07;                              // a little before the head is truly inside: the view's near edge gets there first
      m.worldToLocal(fadeV.copy(head));
      const b = g.boundingBox;
      if (fadeV.x > b.min.x - pad / fadeS.x && fadeV.x < b.max.x + pad / fadeS.x && fadeV.y > b.min.y - pad / fadeS.y && fadeV.y < b.max.y + pad / fadeS.y
        && fadeV.z > b.min.z - pad / fadeS.z && fadeV.z < b.max.z + pad / fadeS.z) inside.push(m);
    }
    if (inside.length === faded.length && inside.every((m, i) => faded[i] && faded[i][0] === m)) return;
    unfade();
    for (const m of inside) {
      const own = m.material;
      if (!fadeMats.has(own)) {
        const g = own.clone();
        g.transparent = true; g.opacity = Math.min(own.opacity, 0.14); g.depthWrite = false; g.side = THREE.DoubleSide;
        if (g.isMeshPhysicalMaterial) g.clearcoat = 0;
        fadeMats.set(own, g);
      }
      faded.push([m, own]);
      m.material = fadeMats.get(own);
      lift(m);
    }
  }
  let fadeFrame = 0;
  function setHover(picks) {
    const key = picks.join('|');
    if (key === hoverKey) return;
    clearHover();
    hoverKey = key;
    for (const pick of picks) for (const n of pickNodes(pick)) n.traverse((m) => {
      if (!m.isMesh || !m.material.isMeshStandardMaterial || m.material.map || glowing.some((g) => g[0] === m)) return;
      if (!hoverMats.has(m.material)) { const g = m.material.clone(); g.emissive = new THREE.Color('#0b6a9c'); g.emissiveIntensity = 0.55; hoverMats.set(m.material, g); }
      hovered.push([m, m.material]);
      m.material = hoverMats.get(m.material);
      lift(m);
    });
  }
  const glowing = [];       // [mesh, its own material]
  function setMarks(picks) {
    clearHover();
    for (const [m, own] of glowing) { m.material = own; drop(m); }
    glowing.length = 0;
    marked = [].concat(picks || []);
    for (const pick of marked) {
      for (const n of pickNodes(pick)) {
        n.traverse((m) => {
          if (!m.isMesh || !m.material.isMeshStandardMaterial || m.material.map) return;   // not the screen, not a label
          const g = m.material.clone();
          g.emissive = new THREE.Color(ACCENT.dark);
          glowing.push([m, m.material]);
          m.material = g;
          lift(m);
        });
      }
    }
  }
  const box = new THREE.Box3(), tmp = new THREE.Vector3(), camPos = new THREE.Vector3();
  function visibleBox(o, out) {
    out.makeEmpty();
    (function walk(n) {
      if (!n.visible) return;
      if (n.isMesh) { n.geometry.computeBoundingBox(); out.union(new THREE.Box3().copy(n.geometry.boundingBox).applyMatrix4(n.matrixWorld)); }
      for (const c of n.children) walk(c);
    })(o);
    return out;
  }
  function updateMarks(time) {
    const pulse = 0.25 + 0.25 * Math.sin(time * 5);
    for (const [m] of glowing) m.material.emissiveIntensity = pulse;
    const target = marked.map((p) => pickNodes(p).find((n) => shown(n))).find(Boolean);
    if (!target) { marker.visible = false; return; }
    visibleBox(target, box);
    if (box.isEmpty()) { marker.visible = false; return; }
    box.getCenter(tmp);
    camera.getWorldPosition(camPos);
    const s = THREE.MathUtils.clamp(camPos.distanceTo(tmp) * 0.045, 0.012, 0.12);
    marker.scale.set(s, s, s);
    marker.position.set(tmp.x, box.max.y + s * (0.75 + 0.2 * Math.sin(time * 4)), tmp.z);
    marker.visible = true;
  }
  const shown = (o) => { for (let n = o; n && n !== scene; n = n.parent) if (!n.visible) return false; return true; };

  // ---- tapping parts
  const raycaster = new THREE.Raycaster();
  raycaster.layers.enable(HID_LAYER);       // welded parts are unseen but still there to point at
  function meshesShown() {
    const out = [];
    (function walk(n) { if (!n.visible || n.userData.welded) return; if (n.isMesh) out.push(n); for (const c of n.children) walk(c); })(root);
    return out;
  }
  function pickAlong(ray, quiet = false) {
    raycaster.ray.copy(ray);
    const all = raycaster.intersectObjects(meshesShown(), false);
    if (!quiet && all[0] && all[0].object.userData.rope) nudgeRope(all[0].object, all[0].point, ray.direction);
    const hits = all.map((h) => ({ pick: pickOf(h.object), soft: !!h.object.userData.soft })).filter((h) => h.pick);
    if (!hits.length) return null;
    const a = wf.step.act || {};
    if (a.kind === 'tap') {
      const want = hits.find((h) => [].concat(a.target).includes(h.pick));
      if (want) return want.pick;
    }
    return (hits.find((h) => !h.soft) || hits[0]).pick;
  }
  function tapped(pick, how = {}) {
    const ev = wf.tap(pick, performance.now() / 1000);
    const info = lab.info[pick] || { name: pick, text: '' };
    if (ev.type === 'action') { afterAction(ev, how); return; }
    if (ev.type === 'blocked') { toast(info.name, 'Not yet.' + (ev.need ? ' First: ' + ev.need.toLowerCase() + '.' : '')); return; }
    if (ev.type === 'miss') {
      const want = lab.info[ev.want] || { name: ev.want };
      toast(info.name, 'Not this one for the current step. Look for the ' + want.name.toLowerCase() + ' (the arrow).');
      return;
    }
    toast(info.name, info.text);
  }
  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  // what the pointer rests on: its name tag shows (looked up a few times a second, not on every move)
  let hoverPick = null, hoverAt = 0;
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.buttons || performance.now() - hoverAt < 90) return;
    hoverAt = performance.now();
    const r = renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    hoverPick = pickAlong(raycaster.ray.clone(), true);
  });
  renderer.domElement.addEventListener('pointerleave', () => { hoverPick = null; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
    const r = renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const onWall = boardHit(raycaster.ray.clone());
    if (onWall && onWall.wall) { if (onWall.id) press(onWall.id); return; }
    const pick = pickAlong(raycaster.ray.clone());
    if (pick) tapped(pick); else toastEl.hidden = true;
  });

  let toastTimer = 0;
  function toast(title, text) {
    toastEl.innerHTML = `<b>${esc(title)}</b>${text ? '<span>' + esc(text) + '</span>' : ''}`;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 9000);
    boardNote = { title, text };
    boardDirty = true;
    const hint = document.getElementById('hint');
    if (hint) hint.remove();
  }
  toastEl.addEventListener('click', () => { toastEl.hidden = true; });

  // ---------------------------------------------------------------- the panel
  function render() {
    const v = wf.view();
    countEl.textContent = v.total ? `Step ${v.n} of ${v.total}` : `Step ${v.n}`;
    let h = '';
    if (v.canMode) h += `<div class="seg mode" role="group" aria-label="Mode"><button class="${v.practice ? '' : 'on'}" data-b="mode:guided">Guided</button><button class="${v.practice ? 'on' : ''}" data-b="mode:practice">Practice</button></div>`;
    if (v.place) h += `<div class="label">${esc(v.place)}${v.practice ? ' · Practice' : ''}</div>`;
    h += `<h2>${esc(v.title)}</h2>`;
    for (const t of v.text) h += `<p>${esc(t)}</p>`;
    if (v.canMode && v.practice) h += '<p class="note">Practice: the same procedure with the instructions, arrows and checklists taken away. You can ask for a step\u2019s instructions; each time counts as a hint.</p>';
    const live = !!(wf.step.act && wf.step.act.live);
    const reasons = (v.why ? `<p class="why"><b>Why</b>${esc(v.why)}</p>` : '') + (v.watch ? `<p class="watch"><b>${ICON.alarm}Watch out</b>${esc(v.watch)}</p>` : '');
    if (!live) h += reasons;
    if (live) h += '<div class="chartSlot"></div>';
    if (v.kind === 'tap') {
      h += `<div class="act ${v.done ? 'ok' : ''}">${v.done ? 'Done' : ICON.hand + esc(v.prompt)}</div>`;
    }
    if (v.kind === 'do') {
      h += `<div class="prompt">${ICON.hand}${esc(v.prompt || 'Do it on the model')}</div><div class="options">`;
      for (const o of v.todo) h += `<button class="opt task ${o.done ? 'on' : ''}" data-b="${esc(o.id)}" ${o.open ? '' : 'disabled'}><span>${esc(o.label)}${o.many && o.n ? ' <i>&times;' + o.n + '</i>' : ''}</span><small>${o.done ? 'Done' : o.optional && !o.n ? 'If you think it is needed' : ''}</small></button>`;
      h += '</div>';
      if (v.progress) h += `<p class="note">${esc(v.progress)}</p>`;
      if (v.canRedo) h += '<button class="quiet sm redo" data-b="redo">Undo and do this step again</button>';
    }
    if (v.canHint) h += '<button class="outlined sm hintBtn" data-b="hint">Show me this step (a hint)</button>';
    if (v.kind === 'choice') {
      h += `<div class="prompt">${esc(v.prompt)}</div><div class="options">`;
      for (const o of v.options) h += `<button class="opt ${o.chosen ? 'on' : ''}" data-b="${esc(o.id)}"><span>${esc(o.label)}</span>${o.sub ? '<small>' + esc(o.sub) + '</small>' : ''}</button>`;
      h += '</div>';
    }
    if (v.kind === 'set') {
      if (v.prompt) h += `<div class="prompt">${esc(v.prompt)}</div>`;
      h += '<div class="fields">';
      for (const f of v.fields) {
        h += `<div class="field"><label>${esc(f.label)}</label>`;
        if (f.type === 'number') h += `<div class="stepper"><button data-b="f:${f.key}:-1" aria-label="less">&minus;</button><output>${esc(f.value)}</output><button data-b="f:${f.key}:1" aria-label="more">+</button></div>`;
        else h += '<div class="seg">' + f.options.map((o) => `<button class="${o.chosen ? 'on' : ''}" data-b="${esc(o.id)}">${esc(o.label)}</button>`).join('') + '</div>';
        h += '</div>';
      }
      h += '</div>';
    }
    if (v.note) h += `<p class="note">${esc(v.note)}</p>`;
    if (v.kind === 'run') h += `<button class="run primary" data-b="run" ${v.running ? 'disabled' : ''}>${esc(v.runLabel)}</button>`;
    if (showsChart() && !live) h += '<div class="chartSlot"></div>';
    if (live) h += reasons;
    if (v.feedback) {
      h += `<div class="score">${esc(v.score)}</div><ul class="feedback">`;
      for (const f of v.feedback) h += `<li class="${f.ok ? 'ok' : 'bad'}"><b>${f.ok ? '' : ICON.alarm}${esc(f.title)}</b><span>${esc(f.text)}</span></li>`;
      h += '</ul>';
      h += '<div class="keep"><button class="neutral sm" data-b="summary:print">Print or save as PDF</button><button class="neutral sm" data-b="summary:save">Download the summary</button><a class="quiet" href="' + (opts.runs || (opts.home || '../index.html').replace(/[^/]*$/, 'runs.html')) + '">Your runs</a></div>';
    }
    h += `<nav><button class="neutral" data-b="back" ${v.canBack ? '' : 'disabled'}>Back</button>`;
    h += v.last ? '<button class="primary" data-b="restart">Start again</button>' : `<button class="primary" data-b="next" ${v.canNext ? '' : 'disabled'}>Next</button>`;
    h += '</nav>';
    const keep = panelEl.scrollTop;
    panelEl.innerHTML = h;
    const slot = panelEl.querySelector('.chartSlot');
    if (slot) slot.appendChild(chart.canvas);
    panelEl.scrollTop = panelEl.dataset.step === v.id ? keep : 0;
    panelEl.dataset.step = v.id;
    boardDirty = true;
  }
  const showsChart = () => { const s = wf.step, k = (s.act || {}).kind; return k === 'run' || k === 'result' || !!(s.act && s.act.live) || !!s.chart; };
  panelEl.addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b && !b.disabled) press(b.dataset.b); });
  app.querySelector('#top').addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b) press(b.dataset.b); });

  function press(id) {
    const hint = document.getElementById('hint');
    if (hint && wf.i > 0) hint.remove();
    if (id === 'whiteboard') {
      if (!lab.views.whiteboard) return;
      atWhiteboard = !atWhiteboard;
      flyTo(atWhiteboard ? 'whiteboard' : (wf.step.view || Object.keys(lab.views)[0]));
      const b = document.getElementById('wbBtn');
      if (b) b.textContent = atWhiteboard ? 'Back to the step' : 'Whiteboard';
      return;
    }
    if (id === 'theme') {
      look = theme(look === 'dark' ? 'light' : 'dark');
      scene.background.set(GROUND[look]);
      marker.material.color.set(ACCENT[look]);
      return;
    }
    if (id.startsWith('summary:')) {
      // the finished run as a page of its own, with its chart: opened to print, or saved as a file
      const sum = summaryOf(wf, new Date().toISOString());
      let pic = '';
      try { pic = lastRun || showsChart() ? chart.canvas.toDataURL('image/png') : ''; } catch (e) { /* no picture */ }
      const page = summaryPage(sum, pic);
      if (id === 'summary:print') { const w = window.open('', '_blank'); if (w) { w.document.write(page); w.document.close(); } }
      else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([page], { type: 'text/html' }));
        a.download = `${lab.id}-run-summary.html`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      return;
    }
    if (id.startsWith('wall:')) {
      const [, what, by] = id.split(':');
      if (what === 'step') { wallMethod = false; wallPage = null; }
      if (what === 'method') { wallMethod = true; wallPage = null; }
      if (what === 'page') wallPage = methodPage(wf.steps, wf.i, wallPage).page + +by;
      boardDirty = true;
      return;
    }
    if (id.startsWith('teach:')) {
      if (id === 'teach:press') teachDid('press');
      else { teach = null; opt.taught = true; saveOpt(); boardDirty = true; }
      return;
    }
    if (id === 'xr:teach') { teach = { did: {} }; settings = false; boardDirty = true; return; }
    if (id === 'board:wrist') { if (wrist) boardHere(); else boardToWrist(); boardPlaced = true; return; }
    if (id === 'board:here') { boardHere(); boardPlaced = true; return; }
    if (id.startsWith('xr:')) {
      const [, what, key, val] = id.split(':');
      if (what === 'settings') settings = !settings;
      if (what === 'set') {
        opt[key] = val === '1' || val === '0' ? val === '1' : val;
        if (key === 'sharp') sharpen();
        if (key === 'seated') rig.position.y = floorY();
        if (key === 'hand') { if (wrist) boardToWrist(); else boardHere(); }
        if (key === 'pin') { pin.set = false; if (!opt.pin) { boardWanted(); boardGoal.set = false; } }
      }
      if (what === 'height') { opt.height = Math.max(-0.3, Math.min(0.6, +(opt.height + 0.1 * +key).toFixed(2))); rig.position.y = floorY(); }
      if (what === 'ar') {
        if (key === 'full') arPlace(false);
        if (key === 'mini') arPlace(true);
        if (key === 'here') arPlace(ar.mini);
        if (key === 'move') ar.moving = !ar.moving;
        if (key === 'size') { ar.k = Math.max(3, Math.min(20, ar.k * (val === '1' ? 0.8 : 1.25))); arApply(); }
      }
      if (what === 'go') { settings = false; blink(() => { stoodAt = null; boardPlaced = false; standAt(lab.views[key], key); }); }
      saveOpt();
      boardDirty = true;
      return;
    }
    const ev = wf.press(id, performance.now() / 1000);
    if (ev.type === 'step') enterStep(true);
    else if (ev.type === 'action') afterAction(ev);
    else if (ev.type === 'change') { refreshScreen(); render(); }
    else if (ev.type === 'run') startRun();
  }

  function afterAction(ev, how = {}) {
    setMarks([]);
    render();
    if (ev.action) {
      const x = ev.action, r = readoutOf(x, ev.index);
      // a thing carried there by hand is not flown there again, and a key turned by hand is not twirled again
      playFx([].concat(x.fx || []).filter((f) => !(how.carried && f.kind === 'visit') && !(how.turned && f.part === how.turned && (f.kind === 'spin' || f.kind === 'shake'))), () => {
        applyPose(poseOf(x, ev.index), true);
        if (r) { if (r.text != null) setLabel(r.part, r.text); else tween(r.secs || 1, (k) => setLabel(r.part, readText(r, k)), null, true); }
        if (ev.complete) applyPose(ev.act.donePose, true);
        const say = x.says ? x.says[Math.min(ev.index, x.says.length - 1)] : x.say;
        if (say) toast(x.label, say);
        envSoon(1800);
        refreshScreen();
        setMarks(marksFor(wf.step));
        render();
      });
      return;
    }
    playFx(ev.act.fx, () => {
      if (ev.act.kind === 'tap') applyPose(ev.act.pose, true);
      else syncScene(false);
      refreshScreen();
      setMarks(marksFor(wf.step));
      render();
    });
  }
  const marksFor = (s) => {
    if (wf.practice && !wf.shown[s.id]) return [];
    const a = s.act || {};
    if (a.kind === 'tap') return wf.done[s.id] ? [] : [].concat(a.target);
    if (a.kind === 'do') { const rec = wf.rec(s); return [...new Set(a.actions.filter((x) => wf.actionOpen(a, x, rec) && !(wf.actionDone(x, rec) && !x.optional && x.finishOn == null)).flatMap((x) => [].concat(x.target)))]; }
    return s.mark || [];
  };

  function refreshScreen() {
    const s = wf.step, a = s.act || {};
    if (a.live && lab.preview) { liveData = lab.preview(wf.choices); chart.set(liveData); chart.draw(1); return; }
    if ((a.kind === 'result' || a.kind === 'run') && lastRun && wf.ran) { chart.set(lastRun); chart.draw(1); return; }
    // a choice made after the run (shutting a line down, say) clears it: the result is then drawn from the choices as they stand
    if (a.kind === 'result') { lastRun = lab.run(wf.choices).data; chart.set(lastRun); chart.draw(1); return; }
    if (!wf.running) chart.idle(lab.screenIdle || 'Ready', lab.screenTitle || lab.name);
  }

  function enterStep(animate) {
    if (atWhiteboard) { atWhiteboard = false; const b = document.getElementById('wbBtn'); if (b) b.textContent = 'Whiteboard'; }
    syncScene(animate);
    const s = wf.step;
    if (s.view) flyTo(s.view, !animate);
    setMarks(marksFor(s));
    refreshScreen();
    render();
    envSoon();
    toastEl.hidden = true;
    boardNote = null;
    // a finished run is kept on this device (the last thirty): "Your runs" on the labs page lists them
    if ((s.act || {}).kind === 'result') {
      try {
        const list = keepRun(JSON.parse(localStorage.getItem('vd-runs') || '[]'), summaryOf(wf, new Date().toISOString()));
        localStorage.setItem('vd-runs', JSON.stringify(list));
      } catch (e) { /* no storage here */ }
    }
  }

  // ---- the measurement: the model moves, the data draws itself on the PC and in the panel
  const spinning = [];
  function startRun() {
    const run = lab.run(wf.choices);
    render();
    applyPose(run.pose, true);
    chart.set(run.data);
    const starts = (run.motion || []).map((m) => ({ m, o: live(m.part) }));
    spinning.length = 0;
    for (const s of run.spin || []) spinning.push({ o: live(s.part), prop: s.prop, rate: s.rps * 2 * Math.PI });
    const shakes = (run.shake || []).map((s) => ({ s, o: live(s.part), y0: nodes.get(s.part).position[s.prop] }));
    const pending = [...(run.events || [])].sort((a, b) => a.at - b.at);
    tween(run.secs, (k) => {
      // what goes wrong, goes wrong where the reader can see it: a flask that bumps, a die that cracks
      while (pending.length && k >= pending[0].at) {
        const ev = pending.shift();
        playFx(ev.fx, () => {});
        applyPose(ev.pose, true);
        if (ev.say) toast(ev.title || 'Look', ev.say);
      }
      for (const { m, o } of starts) setProp(o, m.prop, m.from + (m.to - m.from) * (m.sweeps ? tri(k * m.sweeps) : k));
      for (const { s, o, y0 } of shakes) o.position[s.prop] = y0 + Math.sin(k * run.secs * 2 * Math.PI * s.hz) * s.amp;
      chart.draw(k);
    }, () => {
      spinning.length = 0;
      wf.finishRun();
      lastRun = run.data;
      syncScene(false);
      chart.draw(1);
      render();
    });
  }
  const tri = (x) => { const f = x % 2; return f < 1 ? f : 2 - f; };
  function setProp(o, prop, v) {
    if (prop[0] === 's') o.scale[prop[1]] = v;
    else if (prop[0] === 'r') o.rotation[prop[1]] = v * DEG;
    else o.position[prop] = v;
  }

  // ---------------------------------------------------------------- the headset
  // In VR the step panel becomes a board (the native lab's board: a title, rows, buttons a ray presses) that the
  // reader can move, or wear on the left wrist. They get about by teleporting (thumbstick forward: an arc; let go to
  // jump) and snap turns (thumbstick left or right), and work the parts with their hands:
  //   trigger alone              press a button on the board, or tap a part
  //   grip alone                 hold a tap or a knob and twist the wrist to turn it
  //   grip and trigger together  pick a thing up; let either go to put it down
  // A tracked hand has only a pinch, which presses, and holds on a part that can be worked.
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = BOARD_W * BOARD_PX;
  boardCanvas.height = BOARD_H * BOARD_PX;
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const BOARD_M = 0.62;          // its width in the room, metres
  // drawn after everything else and over it: a board pushed into a cabinet is still whole and readable
  const board = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_M, BOARD_M * BOARD_H / BOARD_W), new THREE.MeshBasicMaterial({ map: boardTex, depthTest: false, depthWrite: false, toneMapped: false, transparent: true }));
  board.renderOrder = 999;      // the very last thing drawn: glass, walls and cabinets never cover it
  board.visible = false;
  rig.add(board);                // it belongs to the reader's floor, so it comes along on a teleport
  // ---- keeping pace: a small readout over the board's corner (Settings, Frame rate) of how fast the headset is
  // drawing and the slowest frame of the last second. If the rate stays well under what the headset asked for, the
  // edges of the view are drawn more coarsely, a step at a time, until it keeps up.
  const perf = newPace();
  const fpsCanvas = document.createElement('canvas');
  fpsCanvas.width = 512; fpsCanvas.height = 64;
  const fpsTex = new THREE.CanvasTexture(fpsCanvas);
  fpsTex.colorSpace = THREE.SRGBColorSpace;
  const fpsTag = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.03), new THREE.MeshBasicMaterial({ map: fpsTex, depthTest: false, depthWrite: false, toneMapped: false, transparent: true }));
  fpsTag.renderOrder = 1000;
  fpsTag.position.set(-0.62 / 2 + 0.12, 0.62 * BOARD_H / BOARD_W / 2 + 0.02, 0);
  fpsTag.visible = false;
  board.add(fpsTag);
  function paintFps(target) {
    const x = fpsCanvas.getContext('2d'), slow = perf.fps < 0.88 * target;
    x.clearRect(0, 0, 512, 64);
    x.fillStyle = slow ? '#8a5a00' : '#262b30';
    x.fillRect(0, 0, 512, 64);
    x.fillStyle = '#ffffff';
    x.font = '600 30px Figtree, system-ui, sans-serif';
    x.textBaseline = 'middle';
    x.fillText(`${perf.fps} of ${target} fps · slowest ${perf.peak} ms${perf.soft ? ' · edges softened' : ''}`, 14, 34);
    fpsTex.needsUpdate = true;
  }
  function tickPace(ms) {
    const session = renderer.xr.getSession(), target = Math.round((session && session.frameRate) || 72);
    if (!pace(perf, ms, target)) return;
    if (perf.slow >= 3 && perf.soft < 1) { perf.soft += 0.5; perf.slow = 0; try { renderer.xr.setFoveation(perf.soft); } catch (e) { /* not on this browser */ } }
    fpsTag.visible = kit && opt.fps;
    if (fpsTag.visible) paintFps(target);
  }
  let boardHits = [], boardDirty = true, boardNote = null, boardPlaced = false, wrist = false, stoodAt = null, settings = false;
  // ---- the controls, learnt by doing: on the first visit the board opens on five things to try (board.js,
  // teachList), each ticked as it is done. Settings, "The controls" brings it back.
  let teach = null;
  function teachDid(what) {
    if (!teach || teach.did[what]) return;
    teach.did[what] = true;
    boardDirty = true;
    sfx('done');
  }
  // ---- the headset kit: comfort and convenience. Every lab has it (it was tried on the Schlenk line first); a lab
  // can still turn it off with xrKit: false.
  const kit = lab.xrKit !== false;
  const opt = { move: 'teleport', turn: 'snap', blink: true, seated: false, height: 0, hand: 'right', sound: true, board: 'light', tips: true, sharp: 'high', fps: false, pin: false, taught: false };
  try { Object.assign(opt, JSON.parse(localStorage.getItem('vd-xr') || '{}')); } catch (e) { /* no storage here */ }
  const saveOpt = () => { try { localStorage.setItem('vd-xr', JSON.stringify(opt)); } catch (e) { /* no storage here */ } };
  // How finely the headset draws. Its usual setting is below what its screens can show, which is what makes small
  // text soft; "high" draws about twice the pixels. It can only be changed between visits to the headset.
  const sharpen = () => { try { if (!renderer.xr.isPresenting) renderer.xr.setFramebufferScaleFactor(kit && opt.sharp === 'high' ? 1.4 : 1); } catch (e) { /* not on this browser */ } };
  sharpen();
  const floorY = () => (kit ? opt.height + (opt.seated ? 0.4 : 0) : 0);
  const stations = [[['hood', 'machine', 'overview'].find((v) => lab.views[v]), 'Instrument'], ['bench', 'Bench'], ['pc', 'PC']].filter(([v]) => v && lab.views[v]);
  const boardSide = () => (kit && opt.hand === 'left' ? -1 : 1);     // the board keeps to the side of the hand you do not work with
  // a blink of black over a jump or a turn
  const shade = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  shade.renderOrder = 2000;
  shade.visible = false;
  camera.add(shade);
  function blink(fn, secs = 0.09) {
    if (!kit || !opt.blink || !renderer.xr.isPresenting) { fn(); return; }
    shade.visible = true;
    tween(secs, (k) => { shade.material.opacity = k; }, () => {
      fn();
      tween(secs * 1.5, (k) => { shade.material.opacity = 1 - k; }, () => { shade.visible = false; });
    });
  }
  // while walking, the edge of the view is darkened: less of the world slides past the corner of the eye
  const tunnel = new THREE.Mesh(new THREE.RingGeometry(0.17, 1.5, 40), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  tunnel.position.z = -0.3;
  tunnel.renderOrder = 1999;
  tunnel.visible = false;
  camera.add(tunnel);
  // sounds, made on the spot: a click, a grab, a let-go, a done, a jump
  let audio = null;
  function sfx(kind) {
    if (!kit || !opt.sound || !renderer.xr.isPresenting) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime, g = audio.createGain();
      g.connect(audio.destination);
      const tone = (type, f0, f1, secs, vol, at = 0) => {
        const o = audio.createOscillator(), e = audio.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, t + at);
        o.frequency.exponentialRampToValueAtTime(f1, t + at + secs);
        e.gain.setValueAtTime(vol, t + at);
        e.gain.exponentialRampToValueAtTime(0.0001, t + at + secs);
        o.connect(e); e.connect(g);
        o.start(t + at); o.stop(t + at + secs + 0.02);
      };
      if (kind === 'click') tone('triangle', 1100, 700, 0.05, 0.12);
      if (kind === 'grab') tone('sine', 260, 150, 0.09, 0.3);
      if (kind === 'drop') tone('sine', 170, 110, 0.08, 0.22);
      if (kind === 'notch') tone('square', 520, 480, 0.025, 0.05);
      if (kind === 'done') { tone('sine', 660, 660, 0.09, 0.16); tone('sine', 990, 990, 0.14, 0.16, 0.08); }
      if (kind === 'jump') { tone('sine', 520, 180, 0.16, 0.14); tone('triangle', 240, 90, 0.18, 0.08); }
    } catch (e) { /* no sound on this browser */ }
  }
  // ---- the sound of the room, made here and not recorded: the ventilation's low rush everywhere; a motor's hum
  // from whatever is turning (a pump's fan, a stirrer, a rotating flask, an instrument at work), heard from where it
  // stands; and the hiss of gas or cold vapour when something is poured or vented. Settings, Sounds turns it all off.
  const amb = { on: false, room: null, hums: new Map(), noise: null, frame: 0 };
  const ambV = new THREE.Vector3(), ambF = new THREE.Vector3();
  function ambNoise() {
    if (amb.noise) return amb.noise;
    const b = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = 0.96 * last + 0.04 * (Math.random() * 2 - 1); d[i] = last * 6; }     // soft, low-weighted noise
    amb.noise = b;
    return b;
  }
  const ambAt = (o) => { const p = audio.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 0.6; p.rolloffFactor = 1.4; o.getWorldPosition(ambV); p.positionX.value = ambV.x; p.positionY.value = ambV.y; p.positionZ.value = ambV.z; p.connect(audio.destination); return p; };
  function ambStart() {
    if (!kit || !opt.sound || amb.on) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const src = audio.createBufferSource(), lp = audio.createBiquadFilter(), g = audio.createGain();
      src.buffer = ambNoise(); src.loop = true;
      lp.type = 'lowpass'; lp.frequency.value = 260;
      g.gain.value = 0.0001; g.gain.setTargetAtTime(0.05, audio.currentTime, 1.5);
      src.connect(lp); lp.connect(g); g.connect(audio.destination);
      src.start();
      amb.room = { src, g };
      amb.on = true;
    } catch (e) { /* no sound on this browser */ }
  }
  function ambStop() {
    if (!amb.on) return;
    try {
      amb.room.g.gain.setTargetAtTime(0.0001, audio.currentTime, 0.1); amb.room.src.stop(audio.currentTime + 0.5);
      for (const h of amb.hums.values()) { h.g.gain.setTargetAtTime(0.0001, audio.currentTime, 0.1); for (const o of h.osc) o.stop(audio.currentTime + 0.5); }
    } catch (e) { /* already stopped */ }
    amb.hums.clear(); amb.room = null; amb.on = false;
  }
  // a hiss from a part for a few seconds: a pour of liquid nitrogen, a vent, a puff
  function hiss(o, secs = 2, vol = 0.22) {
    if (!amb.on || !o) return;
    try {
      const src = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain(), t = audio.currentTime;
      src.buffer = ambNoise(); src.loop = true;
      bp.type = 'highpass'; bp.frequency.value = 1800;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.15); g.gain.setValueAtTime(vol, t + Math.max(0.2, secs - 0.4)); g.gain.linearRampToValueAtTime(0.0001, t + secs + 0.3);
      src.connect(bp); bp.connect(g); g.connect(ambAt(o));
      src.start(t); src.stop(t + secs + 0.4);
    } catch (e) { /* no sound on this browser */ }
  }
  function tickAmb() {
    if (!amb.on) { if (kit && opt.sound && renderer.xr.isPresenting) ambStart(); return; }
    if (!opt.sound) { ambStop(); return; }
    if (++amb.frame % 12) return;
    try {
      const L = audio.listener, t = audio.currentTime;
      camera.getWorldPosition(ambV); camera.getWorldDirection(ambF);
      if (L.positionX) { L.positionX.value = ambV.x; L.positionY.value = ambV.y; L.positionZ.value = ambV.z; L.forwardX.value = ambF.x; L.forwardY.value = ambF.y; L.forwardZ.value = ambF.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
      else { L.setPosition(ambV.x, ambV.y, ambV.z); L.setOrientation(ambF.x, ambF.y, ambF.z, 0, 1, 0); }
      // what is turning now, and so humming
      const turning = new Map();
      for (const [id, m] of ambient) if (m.spin && showing(m.o)) turning.set(id, m.o);
      for (const sp of spinning) if (sp.o) turning.set(sp.o.name, sp.o);
      for (const [id, o] of turning) {
        if (amb.hums.has(id) || amb.hums.size >= 4) continue;
        const g = audio.createGain(), lp = audio.createBiquadFilter(), osc = [];
        lp.type = 'lowpass'; lp.frequency.value = 520;
        const base = 46 + (id.length * 7) % 18;                      // each motor has its own note
        for (const [type, f, v] of [['sawtooth', base, 0.5], ['sine', base * 2.01, 0.6], ['triangle', base * 3.98, 0.2]]) {
          const o2 = audio.createOscillator(), e = audio.createGain();
          o2.type = type; o2.frequency.value = f; e.gain.value = v;
          o2.connect(e); e.connect(lp); o2.start(); osc.push(o2);
        }
        g.gain.value = 0.0001; g.gain.setTargetAtTime(0.09, t, 0.4);
        lp.connect(g); g.connect(ambAt(o));
        amb.hums.set(id, { g, osc });
      }
      for (const [id, h] of amb.hums) if (!turning.has(id)) { h.g.gain.setTargetAtTime(0.0001, t, 0.25); for (const o2 of h.osc) o2.stop(t + 1.2); amb.hums.delete(id); }
    } catch (e) { /* no sound on this browser */ }
  }
  chart.onDraw = () => { screenTex.needsUpdate = true; boardDirty = true; };

  const headPos = () => camera.getWorldPosition(new THREE.Vector3());
  const headFwd = () => { const f = camera.getWorldDirection(new THREE.Vector3()).setY(0); return f.lengthSq() < 1e-6 ? new THREE.Vector3(0, 0, -1) : f.normalize(); };
  // in front of the reader and to their left, below eye level, turned to face them
  function boardHere() {
    const at = headPos(), fwd = headFwd(), left = new THREE.Vector3(fwd.z, 0, -fwd.x);
    // a panel you point at belongs about a metre away: nearer than that and people reach for it instead
    const u = rig.scale.x;          // the reader's own metres (they are a giant beside a table-top model)
    const p = at.clone().addScaledVector(fwd, (kit ? 1.0 : 0.62) * u).addScaledVector(left, (kit ? 0.55 : 0.5) * boardSide() * u).setY(ar.on ? at.y - 0.25 * u : Math.max(0.95, at.y - 0.3));
    rig.updateMatrixWorld(true);
    if (board.parent !== rig) rig.add(board);
    board.scale.setScalar(kit ? 1.25 : 1);
    board.position.copy(rig.worldToLocal(p.clone()));
    wrist = false;
    boardTurned = false;
    boardDirty = true;
    pin.set = false;
    boardWanted();
    boardGoal.set = false;
    boardInRoom();
  }
  // the board is never left inside a wall, under the floor or above the ceiling
  // Where the reader wants the board (set when it is placed, brought or let go of), in their own floor's frame.
  // What is drawn may sit nearer than that: see boardClear.
  const boardWant = { pos: new THREE.Vector3(), scale: 1, set: false };
  function boardWanted() { boardWant.pos.copy(board.position); boardWant.scale = kit ? 1.25 : 1; boardWant.set = true; }
  // the board is never left inside a wall, under the floor or above the ceiling
  function boardInRoom() {
    if (wrist || board.parent !== rig) return;
    if (!ar.on) {                                  // in your own room there are no lab walls to keep it out of
      rig.updateMatrixWorld(true);
      const p = rig.localToWorld(boardWant.pos.clone());
      const q = p.clone();
      q.x = Math.min(4.35, Math.max(-2.9, q.x)); q.z = Math.min(3.95, Math.max(-1.55, q.z)); q.y = Math.min(2.4, Math.max(0.75, q.y));
      if (q.distanceToSquared(p) > 1e-6) boardWant.pos.copy(rig.worldToLocal(q));
    }
    boardClear();
  }
  // Nor inside a bench, a cabinet or the instrument, nor behind one. Lines are drawn from the reader's eyes to the
  // middle, corners and edges of the board where they want it; if anything stands in the way of one, the board is
  // brought straight towards them until it is a hand's breadth in front of that thing, and made smaller by the
  // same amount, so it looks the same size and sits in the same direction. When the way is clear it goes back.
  const clearPts = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]];
  const probe = new THREE.Object3D();          // stands where the board is wanted while the lines of sight are tried
  rig.add(probe);
  const boardGoal = { pos: new THREE.Vector3(), scale: 1, set: false };     // where the board is gliding to
  let boardTurned = false;        // the reader has set its angle by hand: it is theirs until the board is brought or placed afresh
  function boardClear() {
    if (wrist || board.parent !== rig || !boardWant.set || (pinned() && pin.set) || [...held.values()].some((h) => h.kind === 'board')) return 1;
    const head = headPos(), u = rig.scale.x, hM = BOARD_M * BOARD_H / BOARD_W;
    probe.position.copy(boardWant.pos);
    probe.scale.setScalar(boardWant.scale);
    rig.updateMatrixWorld(true);
    const centre = probe.getWorldPosition(new THREE.Vector3());
    if (boardTurned) probe.quaternion.copy(board.quaternion); else probe.lookAt(head.x, head.y - 0.05 * u, head.z);
    probe.updateMatrixWorld(true);
    const dc = centre.distanceTo(head);
    let k = 1;
    const w = new THREE.Vector3(), all = meshesShown();
    for (const [x, y] of clearPts) {
      probe.localToWorld(w.set(x * BOARD_M / 2, y * hM / 2, 0));
      const len = w.distanceTo(head);
      raycaster.set(head, w.sub(head).normalize());
      raycaster.far = len + 0.03 * u;
      const hit = raycaster.intersectObjects(all, false).find((h) => h.object !== wallBoard);
      if (hit) k = Math.min(k, (hit.distance - 0.1 * u) / len);
    }
    raycaster.far = Infinity;
    k = Math.max(k, Math.min(1, 0.42 * u / dc));       // but never nearer than a forearm: closer than that it cannot be read
    boardGoal.pos.copy(rig.worldToLocal(head.clone().lerp(centre, k)));
    boardGoal.scale = boardWant.scale * k;
    if (!boardGoal.set) { board.position.copy(boardGoal.pos); board.scale.setScalar(boardGoal.scale); boardFace(1); }       // the first time, it is simply there
    boardGoal.set = true;
    return k;
  }
  // every frame the board eases towards its place and turns to face the reader: no jumps, no twitching
  const faceQ = new THREE.Quaternion(), faceM = new THREE.Matrix4(), faceP = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), invQ = new THREE.Quaternion();
  function boardFace(rate) {
    // upright, turned towards the head: worked out in the room and brought into the board's parent's frame
    const head = headPos();
    board.parent.updateMatrixWorld(true);
    faceP.copy(board.position).applyMatrix4(board.parent.matrixWorld);
    faceM.lookAt(new THREE.Vector3(head.x, faceP.y, head.z), faceP, UP);       // turned towards the reader, and upright
    faceQ.setFromRotationMatrix(faceM);
    faceQ.premultiply(board.parent.getWorldQuaternion(invQ).invert());
    board.quaternion.slerp(faceQ, rate);
  }
  // Pinned (Settings, Board stays): the board keeps its place in the room. Jump, turn or walk and it stays where it
  // was put, neither following nor coming forward, until it is gripped and moved or brought with X or A.
  const pin = { set: false, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scale: 1 };
  const pinned = () => kit && opt.pin && !wrist && board.parent === rig;
  function tickBoard(dt) {
    if (wrist || board.parent !== rig) return;
    if (pinned() && pin.set && ![...held.values()].some((h) => h.kind === 'board')) {
      rig.updateMatrixWorld(true);
      board.position.copy(rig.worldToLocal(fadeV.copy(pin.pos)));
      board.quaternion.copy(rig.getWorldQuaternion(invQ).invert().multiply(pin.quat));
      board.scale.setScalar(pin.scale / rig.scale.x);
      return;
    }
    const dragged = [...held.values()].some((h) => h.kind === 'board');
    if (!dragged && boardGoal.set) {
      const a = 1 - Math.exp(-dt * 7);
      board.position.lerp(boardGoal.pos, a);
      board.scale.setScalar(board.scale.x + (boardGoal.scale - board.scale.x) * a);
    }
    if (!dragged && !boardTurned) boardFace(1 - Math.exp(-dt * 6));       // until its angle has been set by hand, it faces the reader
    // once it has come to rest where it was put, a pinned board is fixed there
    if (pinned() && !pin.set && !dragged && boardGoal.set && board.position.distanceTo(boardGoal.pos) < 0.004) {
      board.updateMatrixWorld(true);
      board.getWorldPosition(pin.pos); board.getWorldQuaternion(pin.quat); pin.scale = board.scale.x * rig.scale.x; pin.set = true; boardDirty = true;
    }
  }
  function boardToWrist() {
    const off = kit && opt.hand === 'left' ? 'right' : 'left';
    const c = rays.find((r) => r.userData.hand === off) || rays[0];
    c.add(board);
    board.scale.setScalar(0.5);
    board.position.set(0.02, 0.16, -0.06);
    board.rotation.set(-55 * DEG, 20 * DEG, 0);
    wrist = true;
    boardDirty = true;
  }
  function standAt(v, name) {
    if (ar.on) return;                             // in your own room you walk; the lab is not moved under you
    if (name && name === stoodAt) return;          // the same place: the reader stays where they have walked to
    stoodAt = name || null;
    const eye = new THREE.Vector3(...v.eye), look = new THREE.Vector3(...v.look);
    const fwd = look.clone().sub(eye).setY(0);
    if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1);
    fwd.normalize();
    // stand a comfortable arm's length back from what the step looks at, never closer than the page's camera
    const dist = Math.max(0.55, Math.min(1.6, eye.clone().setY(0).distanceTo(look.clone().setY(0))));
    const at = look.clone().setY(0).addScaledVector(fwd, -dist);
    rig.position.set(at.x, floorY(), at.z);
    rig.rotation.set(0, Math.atan2(-fwd.x, -fwd.z), 0);
    rig.updateMatrixWorld(true);
    if (!boardPlaced && !wrist && !(pinned() && pin.set)) {
      // until the reader has put it somewhere themselves: to the left of the place, at reading height
      const left = new THREE.Vector3(fwd.z, 0, -fwd.x);
      const p = at.clone().addScaledVector(fwd, kit ? 1.0 : 0.62).addScaledVector(left, (kit ? 0.55 : 0.5) * boardSide()).setY(1.25 + floorY());
      board.position.copy(rig.worldToLocal(p.clone()));
      boardWanted();
      boardGoal.set = false;
      boardTurned = false;
    }
    boardInRoom();
  }

  // the button on the board that a pointer rests on is lit
  const btnGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#007DB8', transparent: true, opacity: 0.22, depthTest: false, depthWrite: false, toneMapped: false }));
  btnGlow.renderOrder = 1000;
  btnGlow.visible = false;
  board.add(btnGlow);
  function lightButton(r) {
    btnGlow.visible = !!r;
    if (!r) return;
    const hM = BOARD_M * BOARD_H / BOARD_W;
    btnGlow.position.set(((r.x + r.w / 2) / BOARD_W - 0.5) * BOARD_M, (0.5 - (r.y + r.h / 2) / BOARD_H) * hM, 0.0005);
    btnGlow.scale.set(r.w / BOARD_W * BOARD_M, r.h / BOARD_H * hM, 1);
  }
  // The whiteboard on its stand has a board of its own, on a screen as well as in a headset: the step in hand with
  // its buttons (pressed there with a pointer or a click), or the whole method, listed and paged through.
  let wallBoard = null, wallCanvas = null, wallTex = null, wallHits = [], wallMethod = false, wallPage = null;
  function drawWall() {
    const list = wf.steps.map((st, i) => ({ n: i + 1, title: st.title, place: st.place || '', done: i < wf.i, now: i === wf.i, hidden: wf.practice && i > wf.i }));
    const method = wallMethod ? methodPage(wf.route ? list : [], wf.i, wallPage) : null;
    wallHits = drawBoard(wallCanvas.getContext('2d'), wf.view(), showsChart() ? chart.canvas : null, boardNote, { plain: true, light: true, px: 1, tabs: true, method });
    wallTex.needsUpdate = true;
  }
  if (nodes.get('roomBoard')) {
    const ww = BOARD_COPY.w, wh = ww * BOARD_H / BOARD_W;
    wallCanvas = document.createElement('canvas');
    wallCanvas.width = BOARD_W; wallCanvas.height = BOARD_H;
    wallTex = new THREE.CanvasTexture(wallCanvas);
    wallTex.colorSpace = THREE.SRGBColorSpace;
    wallTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    wallBoard = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshBasicMaterial({ map: wallTex, toneMapped: false }));
    wallBoard.position.fromArray(BOARD_COPY.at);
    nodes.get('roomBoard').add(wallBoard);
    // and a place to stand in front of it: a view like any other, a station in a headset, a button on the page
    scene.updateMatrixWorld(true);
    const mid = wallBoard.getWorldPosition(new THREE.Vector3()), out = wallBoard.getWorldDirection(new THREE.Vector3());
    lab.views.whiteboard = { eye: [mid.x + out.x * 1.75, mid.y + 0.12, mid.z + out.z * 1.75], look: mid.toArray() };
    stations.push(['whiteboard', 'Whiteboard']);
  }
  let atWhiteboard = false;
  // The headset's own controllers, as the maker's published models (MIT, vendored under vendor/xr-profiles), with
  // buttons that move as they are pressed. If they cannot be loaded, a plain stand-in shape is shown instead.
  const realModels = kit
    ? import('three/addons/webxr/XRControllerModelFactory.js').then(({ XRControllerModelFactory }) => {
      const f = new XRControllerModelFactory();
      f.setPath(new URL('../vendor/xr-profiles', import.meta.url).href);
      return f;
    }).catch(() => null)
    : Promise.resolve(null);
  const rays = [];
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.009, 14, 10), new THREE.MeshBasicMaterial({ color: UI.gold, depthTest: false }));
  dot.renderOrder = 12;
  dot.visible = false;
  scene.add(dot);
  const dot2 = dot.clone();
  scene.add(dot2);
  // the teleport arc and where it lands
  const ARC_N = 62;
  const arcLine = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(ARC_N * 3), 3)), new THREE.LineBasicMaterial({ color: UI.gold, transparent: true, opacity: 0.9 }));
  arcLine.frustumCulled = false;
  arcLine.visible = false;
  scene.add(arcLine);
  const landRing = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.2, 40), new THREE.MeshBasicMaterial({ color: UI.gold, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthTest: false }));
  landRing.rotation.x = -Math.PI / 2;
  landRing.renderOrder = 9;
  landRing.visible = false;
  scene.add(landRing);
  const landArrow = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 3), new THREE.MeshBasicMaterial({ color: UI.gold, depthTest: false }));
  landArrow.renderOrder = 9;
  landArrow.visible = false;
  scene.add(landArrow);
  const WALK = { x: [-2.85, 4.3], z: [-1.45, 3.9] };       // the room's floor, a step in from its walls
  const DOWNWARD = new THREE.Vector3(0, -1, 0);
  // a spot is free when nothing stands on it: a bench, a cabinet and a cylinder are not floor
  function spotFree(p) {
    raycaster.set(new THREE.Vector3(p[0], 2.3, p[2]), DOWNWARD);
    raycaster.far = 2.25;
    const hit = raycaster.intersectObjects(meshesShown(), false)[0];
    raycaster.far = Infinity;
    return !hit;
  }
  function aimTeleport(c) {
    const ray = controllerRay(c);
    const a = arc(ray.origin.toArray(), ray.direction.toArray());
    const pos = arcLine.geometry.attributes.position;
    for (let i = 0; i < ARC_N; i++) { const p = a.pts[Math.min(i, a.pts.length - 1)]; pos.setXYZ(i, p[0], p[1], p[2]); }
    pos.needsUpdate = true;
    const ok = inBounds(a.land, WALK) && spotFree(a.land);
    arcLine.visible = true;
    arcLine.material.color.set(ok ? UI.gold : UI.bad);
    landRing.visible = !!a.land;
    if (a.land) { landRing.position.set(a.land[0], 0.01, a.land[2]); landRing.material.color.set(ok ? UI.gold : UI.bad); }
    c.userData.land = ok ? a.land : null;
    // which way you will face: the stick is a compass needle on the landing spot
    const pad = c.userData.pad, d = ray.direction;
    c.userData.turn = kit && pad && pad.axes ? facingTurn(yawOf(d.x, d.z), pad.axes[2], pad.axes[3], yawOf(headFwd().x, headFwd().z)) : 0;
    landArrow.visible = ok && c.userData.turn !== 0;
    if (landArrow.visible) {
      const yaw = yawOf(headFwd().x, headFwd().z) + c.userData.turn;
      landArrow.position.set(a.land[0] - Math.sin(yaw) * 0.3, 0.02, a.land[2] - Math.cos(yaw) * 0.3);
      landArrow.rotation.set(-Math.PI / 2, 0, yaw, 'YXZ');
      landArrow.rotation.y = yaw;
    }
  }
  function teleport(land, turn = 0) {
    const h = headPos();
    rig.position.fromArray(rigAfterTeleport(rig.position.toArray(), h.toArray(), land));
    stoodAt = '(walked)';
    if (turn) { rig.updateMatrixWorld(true); snapTurn(turn); }
    boardInRoom();
  }
  function snapTurn(turn) {
    const r = rigAfterTurn(rig.position.toArray(), rig.rotation.y, headPos().toArray(), turn);
    rig.position.fromArray(r.at);
    rig.rotation.y = r.yaw;
    boardInRoom();
  }
  // ---------------------------------------------------------------- the lab in your own room (AR)
  // Passthrough: the room's walls and floor are put away and the bench and instrument stand in the reader's own
  // room, full size on the floor, or as a model on a table (the reader made a giant: their floor is scaled up).
  // The lab itself never moves; the reader's floor does (arRig).
  const roomNodes = [];
  for (const p of lab.parts) { if (p.id === 'bench') break; if (!p.in && nodes.get(p.id)) roomNodes.push([p.id, nodes.get(p.id)]); }
  for (const w of welds) if (w.cls) roomNodes.push([w.cls + '~welded', w.mesh]);
  const ar = { on: false, want: false, placed: false, mini: false, moving: false, A: [0, 0, 0], P: [0, 0, -1], phi: 0, k: 1, frames: 0 };
  const stepSpot = () => { const v = lab.views[wf.step.view] || Object.values(lab.views)[0]; return [v.look[0], 0, v.look[2]]; };
  function arApply() {
    const r = arRig(ar.A, ar.P, ar.phi, ar.k);
    rig.position.fromArray(r.at);
    rig.rotation.set(0, r.yaw, 0);
    rig.scale.setScalar(r.scale);
    rig.updateMatrixWorld(true);
  }
  // put the lab in front of the reader: full size with the step in hand an arm's length away on the floor, or the
  // whole lab as a model at about table height
  function arPlace(mini = ar.mini) {
    ar.mini = mini;
    ar.k = mini ? 8 : 1;
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).setY(0);
    if (f.lengthSq() < 1e-6) f.set(0, 0, -1);
    f.normalize();
    const h = camera.position;          // the head, in the reader's own room
    ar.A = mini ? [0.1, 0, 0.1] : stepSpot();
    ar.P = mini ? [h.x + f.x * 0.6, Math.max(0.4, h.y - 0.75), h.z + f.z * 0.6] : [h.x + f.x * 0.95, 0, h.z + f.z * 0.95];
    ar.phi = arFacing([f.x, 0, f.z]);
    ar.placed = true;
    arApply();
    for (const [id, n] of roomNodes) n.visible = mini && /^(floor|roomWalkLine)/.test(id);     // a model keeps its floor as a base
    boardHere();
  }
  function arDragStart(c) {
    const yaw = yawOf(...(() => { const d = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion); return [d.x, d.z]; })());
    held.set(c, { kind: 'lab', c0: c.position.toArray(), yaw0: yaw, P0: [...ar.P], phi0: ar.phi });
    buzz(c);
  }
  function arDragTick(c, h) {
    const d = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion);
    let dpsi = c.userData.trigger ? yawOf(d.x, d.z) - h.yaw0 : 0;       // it turns with the hand only while the trigger is held too
    if (dpsi > Math.PI) dpsi -= 2 * Math.PI;
    if (dpsi < -Math.PI) dpsi += 2 * Math.PI;
    const r = arDrag(h.P0, h.phi0, h.c0, c.position.toArray(), dpsi, ar.mini);
    ar.P = r.P; ar.phi = r.phi;
    arApply();
  }

  // The thumbsticks. Forward aims a jump and letting go makes it (turn the stick while aiming to choose which way
  // you will face); left or right turns you, in steps of 30 degrees or smoothly. With walking chosen, the stick of
  // the hand you do not work with glides you about instead. Y or B hides and shows the board; X or A brings it.
  function tickSticks(dt = 1 / 72) {
    let aiming = false, gliding = 0;
    for (const c of rays) {
      const pad = c.userData.pad;
      if (!pad || !pad.axes || pad.axes.length < 4) { c.userData.aim = false; continue; }
      if (kit && pad.buttons) {
        const hide = !!(pad.buttons[5] && pad.buttons[5].pressed), bring = !!(pad.buttons[4] && pad.buttons[4].pressed);
        if (hide && !c.userData.wasHide) { board.visible = !board.visible; sfx('click'); }
        if (bring && !c.userData.wasBring) { board.visible = true; boardHere(); boardPlaced = true; sfx('click'); }
        c.userData.wasHide = hide; c.userData.wasBring = bring;
      }
      if (held.has(c) || ar.on) { c.userData.aim = false; continue; }
      const sx = pad.axes[2], sy = pad.axes[3], push = Math.hypot(sx, sy);
      const walks = kit && opt.move === 'smooth' && c.userData.hand === (opt.hand === 'left' ? 'right' : 'left');
      if (walks) {
        if (push > 0.15) {
          const f = headFwd(), h = headPos();
          const [dx, dz] = stride(h.toArray(), [f.x, 0, f.z], sx, sy, dt, WALK);
          rig.position.x += dx; rig.position.z += dz;
          stoodAt = '(walked)';
          teachDid('jump');
          gliding = Math.max(gliding, Math.min(1, push));
        }
        continue;
      }
      if (!c.userData.aim && sy < -0.6 && !aiming) c.userData.aim = true;
      if (c.userData.aim) {
        if (push > (kit ? 0.3 : 0) && (kit || sy <= -0.3)) { aiming = true; aimTeleport(c); continue; }
        c.userData.aim = false;
        const land = c.userData.land, turn = c.userData.turn || 0;
        if (land) { sfx('jump'); buzz(c); blink(() => teleport(land, turn)); teachDid('jump'); }
        continue;
      }
      if (kit && opt.turn === 'smooth') {
        if (Math.abs(sx) > 0.2) { rig.updateMatrixWorld(true); snapTurn(-sx * 1.6 * dt); teachDid('turn'); gliding = Math.max(gliding, Math.abs(sx) * 0.8); }
        continue;
      }
      if (Math.abs(sx) > 0.7 && !c.userData.turned) { c.userData.turned = true; const t = sx > 0 ? -30 * DEG : 30 * DEG; blink(() => snapTurn(t), 0.05); teachDid('turn'); }
      if (Math.abs(sx) < 0.3) c.userData.turned = false;
    }
    if (!aiming) { arcLine.visible = false; landRing.visible = false; landArrow.visible = false; }
    tunnel.visible = gliding > 0 || tunnel.material.opacity > 0.02;
    tunnel.material.opacity += ((gliding > 0 ? 0.85 : 0) - tunnel.material.opacity) * Math.min(1, dt * 8);
    if (kit) tickPoke();
  }
  // a fingertip (the front of a controller) pushed through a button on the board presses it
  const pokeV = new THREE.Vector3();
  function tickPoke() {
    if (!board.visible) return;
    const hM = BOARD_M * BOARD_H / BOARD_W;
    for (const c of rays) {
      const ray = controllerRay(c);
      board.updateMatrixWorld(true);
      board.worldToLocal(pokeV.copy(ray.origin).addScaledVector(ray.direction, 0.03));
      const z = pokeV.z * board.scale.x, u = pokeV.x / BOARD_M + 0.5, v = 0.5 - pokeV.y / hM;
      const before = c.userData.pokeZ;
      c.userData.pokeZ = z;
      if (before == null || held.has(c) || !poked(before, z, u, v)) continue;
      const x = u * BOARD_W, y = v * BOARD_H;
      const b = boardHits.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      if (b) { buzz(c, 30); sfx('click'); press(b.id); }
    }
  }

  // With the controllers put down, the headset tracks bare hands: each is drawn as a jointed hand in a blue lab
  // glove (the open generic hand model, MIT, vendored under vendor/xr-profiles/generic-hand), so a pinch is seen
  // to be made by fingers and not by a line in the air.
  const handModels = [];
  if (kit) {
    const glove = new THREE.MeshStandardMaterial({ color: '#3f74b8', roughness: 0.62 });
    import('three/addons/webxr/XRHandModelFactory.js').then(({ XRHandModelFactory }) => {
      const f = new XRHandModelFactory();
      f.setPath(new URL('../vendor/xr-profiles/generic-hand/', import.meta.url).href);
      for (let i = 0; i < 2; i++) {
        const hand = renderer.xr.getHand(i);
        const model = f.createHandModel(hand, 'mesh');
        model.userData.glove = glove;
        hand.add(model);
        rig.add(hand);
        handModels.push(model);
      }
    }).catch(() => { /* no hand models on this browser: the pinch still works */ });
  }
  function tickHands() {
    for (const m of handModels) {
      if (m.userData.gloved || !m.children.length) continue;
      m.traverse((o) => { if (o.isMesh) { o.material = m.userData.glove; o.frustumCulled = false; m.userData.gloved = true; } });
    }
  }

  for (let i = 0; i < 2; i++) {
    const c = renderer.xr.getController(i);
    const beam = new THREE.CylinderGeometry(0.0012, 0.0032, 2.5, 8, 1, true);
    beam.rotateX(-Math.PI / 2);
    beam.translate(0, 0, -1.25);
    const line = new THREE.Mesh(beam, new THREE.MeshBasicMaterial({ color: UI.gold, transparent: true, opacity: 0.85 }));
    // what is shown of the hand (its pointer, its controller) follows the tracked pose through a jitter filter
    const aim = new THREE.Group();
    aim.add(line);
    rig.add(aim);
    c.userData.aim = aim;
    c.userData.beam = line;
    rig.add(c);
    if (kit) {
      // a plain controller in the hand: a handle, a ring, a trigger and a grip button that move when pressed
      const grip = renderer.xr.getControllerGrip(i);
      const dark = new THREE.MeshStandardMaterial({ color: '#2b3038', roughness: 0.55 }), pale = new THREE.MeshStandardMaterial({ color: '#c9d1e2', roughness: 0.5 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.075, 6, 14), dark);
      body.position.set(0, -0.03, 0.035); body.rotation.x = 1.05;
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.023, 0.03, 20), dark);
      head.position.set(0, 0.004, -0.012); head.rotation.x = 0.35;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.014, 12), pale);
      stick.position.set(0, 0.024, -0.008); stick.rotation.x = 0.35;
      const trig = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.03), pale);
      trig.position.set(0, -0.012, -0.04);
      const squeeze = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.03, 0.02), pale);
      squeeze.position.set(0.02, -0.03, 0.02);
      const face1 = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.004, 12), pale), face2 = face1.clone();
      face1.position.set(-0.011, 0.021, 0.004); face1.rotation.x = 0.35;
      face2.position.set(0.011, 0.024, -0.002); face2.rotation.x = 0.35;
      const prim = new THREE.Group(), vis = new THREE.Group();
      prim.add(body, head, stick, trig, squeeze, face1, face2);
      vis.add(prim);
      rig.add(vis);
      // what each button does, in a word, beside it (Settings can turn these off)
      const tips = new THREE.Group();
      const tip = (name, text, x, y, z) => {
        const w = 0.009 + 0.0048 * text.length, h = 0.01;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), labelMaterial({ id: 'tip:' + i + name, text, size: [w, h], ink: '#ffffff', bg: '#262b30', lit: true }));
        m.material.depthTest = false;
        m.material.transparent = true;
        m.material.opacity = 0;
        m.renderOrder = 998;
        m.position.set(x, y, z);
        m.userData.x = x;
        m.userData.name = name;
        tips.add(m);
        return m;
      };
      tip('trigger', 'Press', 0, -0.03, -0.085);
      tip('grip', 'Grab · turn', 0.07, -0.04, 0.03);
      tip('stick', 'Move', 0, 0.07, -0.03);
      tip('a', 'Menu', -0.05, 0.05, 0.03);
      tip('b', 'Hide', 0.055, 0.055, -0.005);
      vis.add(tips);
      c.userData.tips = tips;
      rig.add(grip);
      c.userData.model = { grip, vis, prim, trig, squeeze, real: null };
      realModels.then((f) => {
        if (!f) return;
        const real = f.createControllerModel(grip);      // it listens to the grip for which controller this is
        vis.add(real);
        c.userData.model.real = real;
      });
    }
    Object.assign(c.userData, { trigger: false, grip: false, hand: '', isHand: false, pad: null, tap: null });
    const what = () => intent({ trigger: c.userData.trigger, grip: c.userData.grip, hand: c.userData.isHand });
    // a button going down: on the board first (its bar moves it, its buttons press), then on the parts
    const btnDown = (which) => {
      c.userData[which] = true;
      if (held.has(c)) { if (what() === 'grab' && held.get(c).kind === 'turn') { held.delete(c); grabAlong(c); } return; }
      const ray = controllerRay(c);
      const hit = boardHit(ray);
      if (hit) {
        if (!wrist && !hit.wall && ((hit.bar && !hit.id) || which === 'grip')) dragBoard(c);      // the grip takes hold of the board anywhere; its top bar works with either button
        else if (hit.id && which === 'trigger') { sfx('click'); press(hit.id); }
        return;
      }
      if (ar.on && ar.moving) { if (which === 'grip') arDragStart(c); return; }
      const w = what();
      if (w === 'grab') { c.userData.tap = null; grabAlong(c); }
      else if (w === 'turn') turnAlong(c);
      else if (w === 'press') c.userData.tap = pickAlong(ray);       // pressed when the trigger comes up, unless the grip joins it
    };
    const btnUp = (which) => {
      c.userData[which] = false;
      const h = held.get(c);
      if (h && h.kind === 'lab') { if (which === 'grip') held.delete(c); return; }
      if (h) { release(c); c.userData.tap = null; return; }
      if (which === 'trigger' && c.userData.tap) { const pick = c.userData.tap; c.userData.tap = null; if (!c.userData.grip) { sfx('click'); tapped(pick); } }
    };
    c.addEventListener('selectstart', () => btnDown('trigger'));
    c.addEventListener('squeezestart', () => btnDown('grip'));
    c.addEventListener('selectend', () => btnUp('trigger'));
    c.addEventListener('squeezeend', () => btnUp('grip'));
    c.addEventListener('connected', (e) => {
      const src = e.data || {};
      c.userData.pad = src.gamepad || null;
      c.userData.hand = src.handedness || '';
      c.userData.isHand = !!src.hand;
      if (c.userData.model) {
        c.userData.model.vis.visible = !src.hand;
        // the grip button and its label sit on the outside of each hand
        const side = src.handedness === 'left' ? -1 : 1;
        c.userData.model.squeeze.userData.side = side;
        if (!c.userData.model.anchored) for (const m of c.userData.tips.children) m.position.x = m.userData.x * side;
      }
      line.visible = src.targetRayMode !== 'gaze';
    });
    c.addEventListener('disconnected', () => { release(c); Object.assign(c.userData, { trigger: false, grip: false, pad: null, tap: null, aim: false }); });
    rays.push(c);
  }
  // ---- hands on the parts (headset only)
  const held = new Map();       // controller -> what it is holding: a part, a tap being turned, or the board
  const openAction = (pick) => {
    const a = wf.step.act || {};
    if (a.kind !== 'do' || wf.running) return null;
    const rec = wf.rec(wf.step);
    return a.actions.find((x) => [].concat(x.target).includes(pick) && wf.actionOpen(a, x, rec)) || null;
  };
  const buzz = (c, ms = 40) => { try { const h = c.userData.pad && c.userData.pad.hapticActuators; if (h && h[0]) h[0].pulse(0.6, ms); } catch (e) { /* no haptics */ } };
  const rollOf = (c) => new THREE.Euler().setFromQuaternion(c.getWorldQuaternion(new THREE.Quaternion()), 'ZXY').z;
  // small enough to pick up: a vial, a flask, a spatula, a dewar; not a bench or an instrument
  const sizeBox = new THREE.Box3(), sizeV = new THREE.Vector3(), handy = new Map();
  const isHandy = (node) => {
    if (!handy.has(node)) { sizeBox.setFromObject(node); sizeBox.getSize(sizeV); handy.set(node, !sizeBox.isEmpty() && Math.max(sizeV.x, sizeV.y, sizeV.z) < 0.5); }
    return handy.get(node);
  };
  for (const n of nodes.values()) if (n.isGroup && n.userData.pick && isHandy(n)) unweld(n);     // anything that can be picked up is its own piece
  function hold(c, h) {
    held.set(c, { roll: rollOf(c), last: c.getWorldPosition(new THREE.Vector3()), travel: 0, fired: false, ...h });
    buzz(c);
    sfx(h.kind === 'turn' ? 'notch' : 'grab');
  }
  // ---- a tap under the hand. The key of whatever is gripped goes round with the wrist, about its own spindle and
  // the same way round as the wearer sees their hand go. Where it has to end up comes from the pose the step will
  // apply next; the step is done when the key is most of the way there. Turned the wrong way it moves a little and
  // stops. Let go early and it goes back. A thing that turns but has no key to show (no pose turns it) keeps the old
  // rule: every 35 degrees of wrist, either way, is a notch.
  function turnKey(x) {
    const names = [].concat(poseOf(x, (wf.rec(wf.step).n || {})[x.id] || 0) || []), found = [];
    for (const raw of names) {
      const pose = lab.poses[raw.replace(/\{(\w+)\}/g, (_, k) => wf.choices[k])];
      for (const [id, to] of Object.entries(pose || {})) {
        const o = to.rot && nodes.get(id);
        if (!o) continue;
        const r0 = [o.rotation.x, o.rotation.y, o.rotation.z], plan = turnPlan(r0, to.rot.map((d) => d * DEG));
        if (plan && Math.abs(plan.angle) > 2 * DEG) found.push({ id, o, r0, q0: o.quaternion.clone(), plan, shown: 0 });
      }
    }
    return found.find((k) => k.id === x.turns) || found.find((k) => !/needle$|hand$/i.test(k.id)) || found[0] || null;
  }
  const turnQ = new THREE.Quaternion(), turnA = new THREE.Vector3(), turnF = new THREE.Vector3();
  function turnStart(c, h) {
    const x = openAction(h.pick);
    h.key = (x && turnKey(x)) || null;
    h.hand = 0;
    c.getWorldQuaternion(h.prev = h.prev || new THREE.Quaternion());
    if (!h.key) return;
    unweld(h.key.o);
    h.key.o.parent.updateMatrixWorld(true);
    turnA.set(...h.key.plan.axis).transformDirection(h.key.o.parent.matrixWorld);
    // Which way round the wearer sees it turn. A spindle pointing back at the hand is seen from its other end. One
    // that stands upright and is pointed at from the side is taken as seen from above, as a knob on top of a valve is.
    let along = turnA.dot(turnF.set(0, 0, -1).applyQuaternion(h.prev));
    if (Math.abs(along) < 0.3 && Math.abs(turnA.y) > 0.7) along = -turnA.y;
    h.key.sense = along < -0.3 ? -1 : 1;
  }
  function turnShow(key, angle) {
    key.shown = angle;
    if (key.plan.comp >= 0) { const r = key.r0.slice(); r[key.plan.comp] += angle; key.o.rotation.set(...r); }
    else key.o.quaternion.copy(turnQ.setFromAxisAngle(turnA.set(...key.plan.axis), angle)).multiply(key.q0);
    stirredSoon();
  }
  function tickTurn(c, h, dt) {
    if (h.key === undefined) turnStart(c, h);
    c.getWorldQuaternion(bq);
    turnF.set(0, 0, -1).applyQuaternion(bq);
    turnQ.copy(h.prev).invert().premultiply(bq);                    // how the hand has turned since the last frame
    h.hand += twistAbout([turnQ.x, turnQ.y, turnQ.z, turnQ.w], [turnF.x, turnF.y, turnF.z]);
    h.prev.copy(bq);
    if (h.wait > 0) { h.wait -= dt; if (h.wait <= 0) h.key = undefined; return; }       // the pose settles, then the next notch
    if (!h.key) {
      if (Math.abs(h.hand) > 35 * DEG) { h.hand = 0; if (openAction(h.pick)) { buzz(c); sfx('notch'); tapped(h.pick); } }
      return;
    }
    const f = turnFollow(h.hand * h.key.sense, h.key.plan.angle);
    turnShow(h.key, f.shown);
    if (f.stopped && !h.atStop) buzz(c, 30);
    h.atStop = f.stopped;
    if (f.done && openAction(h.pick)) {
      const id = h.key.id;
      h.key = null; h.wait = 1.0;
      buzz(c, 80); sfx('notch');
      tapped(h.pick, { turned: id });
    }
  }
  // grip alone: something that turns
  function turnAlong(c) {
    const pick = pickAlong(controllerRay(c));
    const x = pick && openAction(pick);
    if (x && x.gesture === 'turn') hold(c, { kind: 'turn', pick, x });
  }
  // grip and trigger: pick the thing up
  function grabAlong(c) {
    const pick = pickAlong(controllerRay(c));
    if (!pick) return;
    const x = openAction(pick);
    if (x && x.gesture === 'turn') { hold(c, { kind: 'turn', pick, x }); return; }
    const node = pickNodes(pick).find((n) => n.isGroup) || null;      // only a part that is one piece can be carried
    if (!node || !(x && x.gesture ? true : isHandy(node))) {
      if (c.userData.isHand) tapped(pick);                            // a pinch on a part that is only pressed
      return;
    }
    unweld(node);
    c.updateMatrixWorld(true);
    node.updateMatrixWorld(true);
    hold(c, { kind: 'part', pick, x: x && x.gesture ? x : null, node,
      home: { pos: node.position.clone(), quat: node.quaternion.clone() },
      start: node.getWorldPosition(new THREE.Vector3()),
      offset: new THREE.Matrix4().copy(handOf(c).matrixWorld).invert().multiply(node.matrixWorld) });
    teachDid('grab');
    // something out of reach comes to the hand
    const h = held.get(c);
    if (kit && h && h.kind === 'part' && h.start.distanceTo(c.getWorldPosition(new THREE.Vector3())) > 0.3) {
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
      h.offset.decompose(p, q, sc);
      // its own origin is rarely its middle: bring the middle of it to just in front of the hand
      const mid = new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3()).sub(h.start);
      const want = new THREE.Vector3(0, -0.02, -0.16).sub(mid.applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion()).invert()));
      h.pull = { t: 0, from: p, to: want, q, sc };
    }
  }
  function dragBoard(c) {
    c.updateMatrixWorld(true);
    board.updateMatrixWorld(true);
    // held by a point out along the hand, not rigidly: the hand's small tremors and twists are not passed on to it
    const ref = c.getWorldQuaternion(new THREE.Quaternion());
    hold(c, { kind: 'board', arm: c.worldToLocal(board.getWorldPosition(new THREE.Vector3())), ref, rel: ref.clone().invert().multiply(board.getWorldQuaternion(new THREE.Quaternion())) });
    boardDirty = true;
    teachDid('move');
  }
  function fire(c, h) {
    if (!h.x || !openAction(h.pick)) return;
    h.fired = true;
    buzz(c, 80);
    sfx('done');
    tapped(h.pick, { carried: h.kind === 'part' });
  }
  function release(c) {
    const h = held.get(c);
    if (!h) return;
    held.delete(c);
    if (h.kind === 'lab') return;
    if (h.kind === 'board') { boardPlaced = true; boardTurned = true; boardDirty = true; pin.set = false; boardWanted(); boardGoal.pos.copy(board.position); boardGoal.scale = board.scale.x; boardInRoom(); return; }
    if (h.kind === 'turn' && h.key) {            // let go before the step was done: the key goes back
      const key = h.key, from = key.shown;
      tween(0.25, (k) => turnShow(key, from * (1 - ease(k))));
    }
    if (h.kind !== 'part') return;
    if (!h.fired) sfx('drop');
    const g = h.x && h.x.gesture;
    const moved = h.node.getWorldPosition(new THREE.Vector3()).distanceTo(h.start);
    if (!h.fired && g === 'pull' && moved > 0.08) fire(c, h);
    if (!h.fired && g === 'carry' && nearTarget(h) < 0.3) fire(c, h);
    if (!h.fired && g && h.travel < 0.04) fire(c, h);                 // picked up and put straight down still counts
    if (!g && h.travel < 0.04) tapped(h.pick);                        // and on any other part it is a tap
    // let go: an unused part goes back where it was; after an action the model is put in its true state
    if (h.fired) { syncScene(false); setMarks(marksFor(wf.step)); }
    else {
      const p0 = h.node.position.clone(), q0 = h.node.quaternion.clone();
      tween(0.25, (k) => { h.node.position.lerpVectors(p0, h.home.pos, ease(k)); h.node.quaternion.slerpQuaternions(q0, h.home.quat, ease(k)); });
    }
  }
  const nearTarget = (h) => {
    const t = h.x && h.x.over && (pickNodes(h.x.over)[0] || nodes.get(h.x.over));
    return t ? h.node.getWorldPosition(new THREE.Vector3()).setY(0).distanceTo(t.getWorldPosition(new THREE.Vector3()).setY(0)) : 0;
  };
  const gm = new THREE.Matrix4(), gs = new THREE.Vector3(), gi = new THREE.Matrix4();
  function follow(c, o, offset) {
    gm.multiplyMatrices(handOf(c).matrixWorld, offset);
    if (o.parent) { o.parent.updateMatrixWorld(true); gm.premultiply(gi.copy(o.parent.matrixWorld).invert()); }
    const s = o.scale.clone();
    gm.decompose(o.position, o.quaternion, gs);
    o.scale.copy(s);
  }
  const bq = new THREE.Quaternion(), bn = new THREE.Vector3(), ZERO = new THREE.Vector3();
  function tickHeld(dt = 1 / 72) {
    for (const [c, h] of held) {
      if (h.kind === 'turn') {
        tickTurn(c, h, dt);
        continue;
      }
      if (h.kind === 'board') {
        // The hand's direction is read through a small window: turns of less than 3.5 degrees from where it last
        // settled are ignored (tremor), larger ones are followed. Position and angle both hang off that.
        c.getWorldQuaternion(bq);
        h.ref.slerp(bq, followPast(h.ref.angleTo(bq), 3.5 * DEG));
        // that hand's stick sends it further off or brings it nearer
        if (kit && c.userData.pad && c.userData.pad.axes && h.arm.lengthSq() > 1e-6) h.arm.setLength(reach(h.arm.length(), c.userData.pad.axes[3] || 0, dt));
        const want = c.getWorldPosition(new THREE.Vector3()).add(h.arm.clone().multiplyScalar(rig.scale.x).applyQuaternion(h.ref));
        board.position.lerp(rig.worldToLocal(want), 1 - Math.exp(-dt * 10));
        // its angle is the hand's, with a soft snap to upright when held close to upright
        bq.copy(h.ref).multiply(h.rel);
        bn.set(0, 0, 1).applyQuaternion(bq);
        if (Math.abs(bn.y) < 0.9) {
          faceM.lookAt(bn.setY(0).normalize(), ZERO, UP);
          faceQ.setFromRotationMatrix(faceM);
          bq.slerp(faceQ, uprightPull(bq.angleTo(faceQ)));
        }
        bq.premultiply(board.parent.getWorldQuaternion(invQ).invert());
        board.quaternion.slerp(bq, 1 - Math.exp(-dt * 12));
        continue;
      }
      if (h.kind === 'lab') { arDragTick(c, h); continue; }
      if (h.pull) {
        h.pull.t = Math.min(1, h.pull.t + dt / 0.2);
        h.offset.compose(new THREE.Vector3().lerpVectors(h.pull.from, h.pull.to, ease(h.pull.t)), h.pull.q, h.pull.sc);
        if (h.pull.t >= 1) h.pull = null;
      }
      follow(c, h.node, h.offset);
      const now = c.getWorldPosition(new THREE.Vector3());
      h.travel += now.distanceTo(h.last);
      h.last.copy(now);
      const g = h.x && h.x.gesture;
      if (g === 'shake' && h.travel > 0.7) { h.travel = 0.05; fire(c, h); }
      if (g === 'pour' && !h.fired) {
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(h.node.getWorldQuaternion(new THREE.Quaternion()));
        if (up.y < 0.55 && nearTarget(h) < 0.3) fire(c, h);          // tipped past about 55 degrees, over what it fills
      }
    }
  }

  // Once the real controller model is there, the stand-in goes and each label moves to the button it names: found
  // by the button's name in the model, then set a little way out from the controller's middle.
  const TIP_NODES = { trigger: ['xr_standard_trigger_pressed_value', 'trigger'], grip: ['xr_standard_squeeze_pressed_value', 'squeeze'], stick: ['xr_standard_thumbstick_pressed_value', 'thumbstick'], a: ['a_button', 'x_button'], b: ['b_button', 'y_button'] };
  function anchorTips(c) {
    const m = c.userData.model;
    m.anchored = true;
    m.prim.visible = false;
    m.real.traverse((o) => { o.castShadow = false; });
    m.vis.updateMatrixWorld(true);
    const mid = m.vis.worldToLocal(new THREE.Box3().setFromObject(m.real).getCenter(new THREE.Vector3()));
    for (const t of c.userData.tips.children) {
      let node = null;
      for (const n of TIP_NODES[t.userData.name] || []) node = node || m.real.getObjectByName(n);
      if (!node) continue;
      const p = m.vis.worldToLocal(node.getWorldPosition(new THREE.Vector3()));
      const out = p.clone().sub(mid);
      if (out.lengthSq() < 1e-8) out.set(0, 1, 0);
      t.position.copy(p).addScaledVector(out.normalize(), 0.032);
    }
  }
  // the button labels turn to face the reader, and hide while a hand is busy holding something
  const tipQ = new THREE.Quaternion(), tipC = new THREE.Quaternion(), tipV = new THREE.Vector3(), tipP = new THREE.Vector3();
  function tickTips(dt = 1 / 72) {
    camera.getWorldQuaternion(tipC);
    for (const c of rays) {
      const t = c.userData.tips;
      if (!t) continue;
      t.visible = kit && opt.tips && !held.has(c);
      if (!t.visible) continue;
      // A label shows only for a button a finger is resting on, and only while the wearer is looking at that
      // controller: the rest of the time the hands are bare. It fades in and out.
      // (and only after they have kept looking for a little over half a second: a glance past it shows nothing)
      c.userData.looked = dwell(c.userData.looked || 0, lookingAt(headPos().toArray(), camera.getWorldDirection(tipV).toArray(), t.getWorldPosition(tipP).toArray(), 22 * DEG, 0.9 * rig.scale.x), dt);
      const looked = c.userData.looked >= 0.6;
      t.getWorldQuaternion(tipQ).invert();
      for (const m of t.children) {
        const want = looked && fingerOn(m.userData.name, c.userData.pad) ? 1 : 0;
        m.material.opacity += (want - m.material.opacity) * 0.25;
        m.visible = m.material.opacity > 0.03;
        if (m.visible) m.quaternion.copy(tipQ).multiply(tipC);
      }
    }
  }
  // Each frame the shown pointer and controller close some of the gap to the tracked pose: little when the hand is
  // still (under a millimetre, a quarter of a degree), all of it once the hand really moves.
  function tickSteady(dt) {
    for (const c of rays) {
      const a = c.userData.aim;
      a.position.lerp(c.position, steady(a.position.distanceTo(c.position), 0.0008, 0.012, dt));
      a.quaternion.slerp(c.quaternion, steady(a.quaternion.angleTo(c.quaternion), 0.25 * DEG, 3 * DEG, dt));
      a.updateMatrixWorld(true);
      const m = c.userData.model;
      if (!m) continue;
      m.vis.position.lerp(m.grip.position, steady(m.vis.position.distanceTo(m.grip.position), 0.0008, 0.012, dt));
      m.vis.quaternion.slerp(m.grip.quaternion, steady(m.vis.quaternion.angleTo(m.grip.quaternion), 0.25 * DEG, 3 * DEG, dt));
    }
  }
  // the hand as the wearer sees it (steadied) in a headset; as tracked otherwise
  const handOf = (c) => (renderer.xr.isPresenting && c.userData.aim ? c.userData.aim : c);
  const m4 = new THREE.Matrix4();
  function controllerRay(c0) {
    const c = handOf(c0);
    c.updateMatrixWorld(true);
    m4.identity().extractRotation(c.matrixWorld);
    const ray = new THREE.Ray();
    ray.origin.setFromMatrixPosition(c.matrixWorld);
    ray.direction.set(0, 0, -1).applyMatrix4(m4);
    return ray;
  }
  function boardHit(ray) {
    raycaster.ray.copy(ray);
    let h = board.visible ? raycaster.intersectObject(board, false)[0] : null;
    let wall = false;
    if (!h && wallBoard && wallBoard.parent.visible) {
      // the copy on the whiteboard counts only if nothing stands between the pointer and it
      h = raycaster.intersectObject(wallBoard, false)[0];
      if (h) { const first = raycaster.intersectObjects(meshesShown(), false)[0]; if (first && first.object !== wallBoard && first.distance < h.distance - 0.01) h = null; }
      wall = !!h;
    }
    if (!h) return null;
    const x = h.uv.x * BOARD_W, y = (1 - h.uv.y) * BOARD_H;
    const b = (wall ? wallHits : boardHits).find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    return { id: b ? b.id : null, rect: b || null, point: h.point, bar: y <= BOARD_BAR && !wall, wall };
  }
  renderer.xr.addEventListener('sessionstart', () => {
    // a headset draws everything twice at a high frame rate: the lacquer layer is dropped there, glass keeps its shine
    for (const [k, m] of matCache) if (m.isMeshPhysicalMaterial && !(MATS[k.split('|')[0]] || {}).glassy) { m.userData.coat = m.clearcoat; m.clearcoat = 0; }
    renderer.shadowMap.autoUpdate = false;    // shadows stay, but their map is redrawn only while something moves
    renderer.shadowMap.needsUpdate = true; stirredSoon();
    Object.assign(perf, newPace()); fpsTag.visible = false;
    try { renderer.xr.setFoveation(0); } catch (e) { /* not on this browser */ }
    controls.enabled = false;
    camera.near = 0.06;                       // nothing is held closer than this, and distant faces sort far more cleanly
    board.visible = true;
    camera.position.set(0, 0, 0);
    camera.rotation.set(0, 0, 0);
    ar.on = ar.want; ar.want = false; ar.placed = false; ar.frames = 0; ar.moving = false;
    if (ar.on) {
      // your own room shows wherever nothing is drawn: no backdrop, no lab walls, and you start on the settings page
      scene.userData.bg = scene.background; scene.background = null;
      for (const [, n] of roomNodes) n.visible = false;
      settings = true; boardPlaced = true;
      boardDirty = true;
      return;
    }
    teach = kit && !opt.taught ? { did: {} } : null;
    camera.layers.enable(ENV_LAYER);          // in a headset you stand in the room: it has its ceiling and all four walls
    stoodAt = null;
    boardPlaced = false;
    if (wrist) boardHere();
    standAt(lab.views[wf.step.view] || Object.values(lab.views)[0], wf.step.view || '(first)');
    boardDirty = true;
  });
  renderer.xr.addEventListener('sessionend', () => {
    for (const m of matCache.values()) if (m.userData.coat != null) m.clearcoat = m.userData.coat;
    for (const c of [...held.keys()]) release(c);
    camera.layers.disable(ENV_LAYER);
    camera.near = 0.02; camera.updateProjectionMatrix();
    sharpen();
    renderer.shadowMap.autoUpdate = true;
    envSoon(300);
    controls.enabled = true;
    board.visible = false;
    dot.visible = false;
    dot2.visible = false;
    arcLine.visible = false;
    landRing.visible = false;
    if (ar.on) { ar.on = false; scene.background = scene.userData.bg; for (const [, n] of roomNodes) n.visible = true; syncScene(false); }
    rig.position.set(0, 0, 0);
    rig.rotation.set(0, 0, 0);
    rig.scale.setScalar(1);
    shade.visible = false; tunnel.visible = false; landArrow.visible = false; settings = false; teach = null; ambStop(); clearHover();
    boardDirty = true;                        // the whiteboard's copy goes back to its paper look
    flyTo(wf.step.view || Object.keys(lab.views)[0], true);
    resize();
  });
  // the headset blurs the edge of what it draws to save work; the board sits off to one side, so that is turned off
  try { renderer.xr.setFoveation(0); } catch (e) { /* not on this browser */ }
  if (navigator.xr && navigator.xr.isSessionSupported) {
    navigator.xr.isSessionSupported('immersive-vr').then((ok) => {
      if (!ok) return;
      const b = VRButton.createButton(renderer, { optionalFeatures: ['local-floor', 'hand-tracking'] });
      b.id = 'vrButton';
      viewEl.appendChild(b);
    }).catch(() => {});
    // the same lab in your own room, where the headset can show the room
    if (kit) navigator.xr.isSessionSupported('immersive-ar').then((ok) => {
      if (!ok) return;
      const b = document.createElement('button');
      b.id = 'arButton';
      b.textContent = 'ENTER AR';
      b.addEventListener('click', () => {
        if (renderer.xr.isPresenting) return;
        navigator.xr.requestSession('immersive-ar', { optionalFeatures: ['local-floor', 'hand-tracking'] }).then((session) => {
          ar.want = true;
          renderer.xr.setSession(session);
        }).catch(() => { ar.want = false; });
      });
      viewEl.appendChild(b);
    }).catch(() => {});
  }

  // ---------------------------------------------------------------- the loop
  function resize() {
    if (renderer.xr.isPresenting) return;
    const w = viewEl.clientWidth, h = viewEl.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);   // the stylesheet sizes the canvas; a pixel width here would pin the layout open
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? Math.min(72, 2 * Math.atan(Math.tan(25 * DEG) / Math.max(w / h, 0.55)) / DEG) : 50;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(viewEl);
  resize();

  const clock = new THREE.Clock();
  let xrFrame = 0, stirred = 24, boardDrawn = -1;
  stirredSoon = () => { stirred = 24; };
  renderer.setAnimationLoop(() => {
    const rawDt = clock.getDelta(), dt = Math.min(rawDt, 0.1);
    tick(dt);
    tickAmbient(dt);
    tickRopes(dt);
    if (held.size) tickHeld(dt);
    for (const s of spinning) s.o.rotation[s.prop[1]] += s.rate * dt;
    // the board is a big picture to send to the headset: while a chart is being drawn live it is redrawn at most
    // about twelve times a second, not every frame
    if (boardDirty && (renderer.xr.isPresenting || wallBoard) && (!renderer.xr.isPresenting || clock.elapsedTime - boardDrawn > 0.08)) {
      boardDrawn = clock.elapsedTime;
      if (wallBoard) drawWall();
      if (renderer.xr.isPresenting) boardHits = drawBoard(boardCanvas.getContext('2d'), wf.view(), showsChart() ? chart.canvas : null, boardNote, { wrist, dragging: [...held.values()].some((h) => h.kind === 'board'), kit, settings, opt, teach, pinned: pinned() && pin.set, light: kit && opt.board === 'light', stations: ar.on ? [] : stations, ar: ar.on ? ar : null });
      boardTex.needsUpdate = true;
      boardDirty = false;
    }
    if (!renderer.xr.isPresenting) controls.update();
    else {
      if (ar.on && !ar.placed && ++ar.frames > 4) arPlace(false);
      tickSteady(dt);
      tickAmb();
      tickHands();
      tickSticks(dt);
      for (const c of rays) if (c.userData.model) { const m = c.userData.model; if (m.real && m.real.children.length && !m.anchored) anchorTips(c); m.trig.rotation.x = c.userData.trigger ? 0.35 : 0; c.userData.model.squeeze.position.x = (c.userData.grip ? 0.016 : 0.02) * (c.userData.model.squeeze.userData.side || 1); }
      tickPace(rawDt * 1000);
      // shadows are redrawn only while something is moving (and once more when it stops), not on a timer
      if (tweens.length || held.size || ambient.size || spinning.length || ropeParts.some((r) => r.awake > 0)) stirred = 24;
      if (stirred > 0 && (++xrFrame % 12 === 0 || stirred === 1)) renderer.shadowMap.needsUpdate = true;
      if (stirred > 0) stirred--; else xrFrame++;
      if (xrFrame % 30 === 11) boardClear();          // you walked, or something moved: keep the board in front of things
      tickBoard(dt);
      // each pointer stops where it meets the board, with a dot there: you can see what you are pointing at
      let lit = null;
      rays.forEach((c, i) => {
        const d = i ? dot2 : dot, beam = c.userData.beam;
        const ray = controllerRay(c);
        const hit = boardHit(ray);
        d.visible = !!hit && beam.visible;
        if (hit) { d.position.copy(hit.point); d.scale.setScalar(rig.scale.x); if (!lit && hit.rect && !hit.wall) lit = hit.rect; }
        beam.scale.z = hit ? Math.max(0.02, hit.point.distanceTo(ray.origin) / rig.scale.x / 2.5) : 1;
      });
      lightButton(lit);
      btnGlow.material.opacity = 0.2 + 0.08 * Math.sin(clock.elapsedTime * 5);
      tickTips(dt);
      // the board thins out as your head nears it, so it never blocks the view of what is behind it up close
      {
        const hM = BOARD_M * BOARD_H / BOARD_W;
        board.worldToLocal(fadeV.copy(headPos()));
        const dx = Math.max(0, Math.abs(fadeV.x) - BOARD_M / 2), dy = Math.max(0, Math.abs(fadeV.y) - hM / 2);
        const d = Math.hypot(dx, dy, fadeV.z) * board.scale.x;                 // metres from the head to the nearest point of the board
        const [d0, d1] = wrist ? [0.1, 0.24] : [0.14, 0.4];                   // faintest at d0 and nearer, solid from d1 out
        const t = Math.min(1, Math.max(0, (d - d0) / (d1 - d0)));
        board.material.opacity = 0.1 + 0.9 * t * t * (3 - 2 * t);
      }
    }
    tickTags();
    tickMist(dt);
    if (++fadeFrame % 4 === 0) tickFade();
    scene.updateMatrixWorld();
    updateMarks(clock.elapsedTime);
    flushWelds();
    renderer.render(scene, camera);
  });

  // ---- name tags: every part a step asks for carries a small dark plate with its name, as on a plant drawing.
  // They turn to face whoever is looking.
  const tags = [];
  {
    const wanted = new Set();
    for (const r of lab.routes) for (const st of [...lab.intro, ...r.steps]) {
      const a = st.act || {};
      if (a.kind === 'tap') wanted.add([].concat(a.target)[0]);
      if (a.kind === 'do') for (const x of a.actions) wanted.add([].concat(x.target)[0]);
    }
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3(), top = new THREE.Vector3(), ws = new THREE.Vector3();
    for (const pick of wanted) {
      const info = lab.info[pick];
      const all = pickNodes(pick);
      if (!info || !info.name || !all.length || tags.length >= 30) continue;
      const host = all.find((n) => n.isGroup) || all[0];
      box.makeEmpty();
      host.traverse((o) => { if (o.isMesh && !o.userData.rope) box.expandByObject(o); });
      if (box.isEmpty()) continue;
      const text = info.name.toUpperCase().slice(0, 24);
      const w = 0.012 + 0.0078 * text.length, h = 0.018;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), labelMaterial({ id: 'tag:' + pick, text, size: [w, h], ink: '#ffffff', bg: '#262b30', lit: true }));
      m.material.side = THREE.DoubleSide;
      top.set((box.min.x + box.max.x) / 2, box.max.y + 0.028, (box.min.z + box.max.z) / 2);
      host.add(m);
      m.position.copy(host.worldToLocal(top.clone()));
      host.getWorldScale(ws);
      m.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
      tags.push({ m, host, pick });
    }
  }
  const tq = new THREE.Quaternion(), cq = new THREE.Quaternion();
  // A tag shows only when it is wanted: on the parts the step in hand is about (not in practice, where finding
  // them is the exercise, until a hint is asked for), and on whatever the pointer or a controller is aimed at.
  const stepPicks = (st) => {
    const a = st.act || {};
    if (wf.practice && !wf.shown[st.id]) return [];
    if (a.kind === 'tap') return [].concat(a.target);
    if (a.kind === 'do') return a.actions.flatMap((x) => [].concat(x.target));
    return [];
  };
  // What pulses under the pointer: only what can be worked. The parts the step in hand is about; in practice, where
  // that would give the step away, any part the job uses at some point; and anything that can be picked up or
  // turned. A bench top, a wall or a cabinet does not answer, so it does not light.
  const routePicks = new Map();
  function workable(pick) {
    if (handled.has(pick) || stepPicks(wf.step).includes(pick)) return true;
    const node = pickNodes(pick).find((n) => n.isGroup);
    if (node && isHandy(node)) return true;
    if (!wf.practice || !wf.route) return false;
    if (!routePicks.has(wf.route.id)) routePicks.set(wf.route.id, new Set(wf.route.steps.flatMap((st) => { const a = st.act || {}; return a.kind === 'tap' ? [].concat(a.target) : a.kind === 'do' ? a.actions.flatMap((x) => [].concat(x.target)) : []; })));
    return routePicks.get(wf.route.id).has(pick);
  }
  let tagFrame = 0;
  const xrAim = [null, null];
  function tickTags() {
    if (renderer.xr.isPresenting && rays.length) {
      const k = ++tagFrame % 8;                     // each controller's aim is looked up every eighth frame, in turn
      if (k === 0 || k === 4) { const c = rays[k / 4]; xrAim[k / 4] = held.has(c) || boardHit(controllerRay(c)) ? null : pickAlong(controllerRay(c), true); }
    }
    const want = new Set(stepPicks(wf.step));
    if (kit) setHover((renderer.xr.isPresenting ? xrAim.filter(Boolean) : hoverPick ? [hoverPick] : []).filter(workable));
    const pulse = 0.4 + 0.3 * Math.sin(clock.elapsedTime * 4.5);       // a soft, slow pulse: this is the one you are on
    for (const [m] of hovered) m.material.emissiveIntensity = pulse;
    if (renderer.xr.isPresenting) { for (const p of xrAim) if (p) want.add(p); } else if (hoverPick) want.add(hoverPick);
    camera.getWorldQuaternion(cq);
    for (const t of tags) {
      t.m.visible = want.has(t.pick);
      if (t.m.visible) t.m.quaternion.copy(t.host.getWorldQuaternion(tq).invert()).multiply(cq);
    }
  }

  buildRopes();
  enterStep(false);
  captureEnv();
  // xr: the headset's own functions, so that a check can drive them without a headset
  const xr = { rays, board, held, rig, opt, kit, tickSteady, realModels, anchorTips, tickFade, faded, keepSolid, workable, tickBoard, boardGoal, wallBoard: () => wallBoard, boardClear, boardWant, lightButton, btnGlow, tickTips, ar, arPlace, arApply, arDragStart, roomNodes, blink, tickPoke, boardInRoom, pickAlong, standAt, boardHere, boardToWrist, aimTeleport, teleport, snapTurn, tickSticks, grabAlong, turnAlong, dragBoard, release, tickHeld, boardHit, controllerRay,
    drawWall: () => { drawWall(); return { canvas: wallCanvas, hits: wallHits }; }, pin, handModels, teach: () => teach, teachDid, turnAlong, openAction, hold,
    drawBoard: () => { boardHits = drawBoard(boardCanvas.getContext('2d'), wf.view(), showsChart() ? chart.canvas : null, boardNote, { wrist, dragging: false, kit, settings, opt, teach, light: kit && opt.board === 'light', stations: ar.on ? [] : stations, ar: ar.on ? ar : null }); boardTex.needsUpdate = true; return { canvas: boardCanvas, hits: boardHits }; } };
  window.__lab = { lab, wf, press, tapped, nodes, camera, controls, chart, renderer, problems, flyTo, xr, welds, scene };
  return window.__lab;
}
