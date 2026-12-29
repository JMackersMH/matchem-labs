// A secondary-electron micrograph from the reader's choices: faceted grains on a carbon tab (or a fracture surface),
// then what the microscope does to it: focus, astigmatism, charging, noise, the coat, the detector. The image is
// made up; the way each setting changes it is the way it changes on a real cold-FEG SEM, scaled so it can be seen at
// 384 x 240. Pure: it returns grey levels, no canvas, no engine.
import { rng } from '../shared/workflow.js';

export const W = 384, H = 240;
export const MAGS = [500, 2000, 10000, 30000, 100000];
const CELL = 3;   // µm: grains are placed cell by cell, so the same field is always the same field

function hash(i, j, k = 0) {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(k | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, k) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, k), b = hash(xi + 1, yi, k), c = hash(xi, yi + 1, k), d = hash(xi + 1, yi + 1, k);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function seedOf(c, keys) {
  const str = keys.map((k) => c[k]).join('|');
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Where sharp focus and zero astigmatism are for these beam conditions. Change the voltage or the working distance
// and they move, as they do on the microscope.
export function targets(c) {
  const r = rng(seedOf(c, ['sample', 'route', 'kv', 'wd']));
  const pick = (span) => Math.round((r() - 0.5) * 2 * span * 2) / 2;
  return { focus: pick(5), stigX: pick(3), stigY: pick(3) };
}

// What the choices do, as numbers.
export function effects(c) {
  const t = targets(c);
  const kv = Number(c.kv), wd = Number(c.wd), mag = Number(c.mag);
  const e = { kv, wd, mag };
  e.f = Number(c.focus) - t.focus;
  e.ax = Number(c.stigX) - t.stigX;
  e.ay = Number(c.stigY) - t.stigY;
  const insulating = c.sample !== 'conductor';
  const coated = c.coat !== 'none';
  let q = 0;
  if (insulating) {
    if (coated) q = 0;
    else q = kv <= 1 ? 0.1 : kv <= 5 ? 0.6 : 1;
    if (c.route === 'powder' && c.amount === 'heap') q += coated ? 0.3 : 0.2;   // a pile: the top grains touch nothing conductive
    if (c.route === 'bulk' && c.mount === 'glue') q += 0.35;
    if (c.route === 'bulk' && c.mount === 'tab' && !coated) q += 0.1;
  }
  e.charge = Math.min(1, q * (mag >= 10000 ? 1 : 0.7));
  e.magnetic = c.sample === 'magnetic';
  // a magnetic sample close to the lens bends the beam: some astigmatism cannot be tuned out
  e.resid = e.magnetic && wd < 8 ? 1.6 : 0;
  // the upper (through-the-lens) detector wants a short working distance, the lower (chamber) one a long one
  const weak = (c.det === 'upper' && wd >= 15) || (c.det === 'lower' && wd <= 4);
  e.noiseLive = 26 * (weak ? 1.8 : 1);
  e.noise = (c.speed === 'slow' ? 7 : 26) * (weak ? 1.8 : 1);
  e.tex = (kv <= 1 ? 1.4 : kv <= 5 ? 1 : 0.5) * (c.coat === 'thick' ? 0.25 : 1);
  e.edge = (kv <= 1 ? 0.7 : kv <= 5 ? 1 : 1.5) * (c.det === 'lower' ? 0.6 : 1);
  e.facet = c.det === 'lower' ? 1.5 : c.det === 'mix' ? 1 : 0.6;
  e.coatGrain = c.coat === 'thick';
  e.fov = 127000 / mag;                      // µm across the image: magnification is quoted for a 127 mm print
  e.px = e.fov / W;                          // µm per pixel
  const k = 0.022 * Math.sqrt(8 / wd);       // µm of blur per unit of focus error: a long working distance forgives more
  e.sx = (Math.abs(e.f + e.ax) + Math.abs(e.ay) / 2 + e.resid) * k / e.px;
  e.sy = (Math.abs(e.f - e.ax) + Math.abs(e.ay) / 2) * k / e.px;
  return e;
}

function grainsNear(c, x0, y0, x1, y1) {
  const bulk = c.route === 'bulk';
  const heap = c.amount === 'heap';
  const out = [];
  const i0 = Math.floor(x0 / CELL) - 1, i1 = Math.floor(x1 / CELL) + 1;
  const j0 = Math.floor(y0 / CELL) - 1, j1 = Math.floor(y1 / CELL) + 1;
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      // powder lies in loose clusters; a fracture surface is grains everywhere
      const cluster = bulk ? 1 : vnoise(i / 6, j / 6, 7);
      const n = bulk ? 4 : Math.floor((heap ? 5 : 2.4) * cluster * cluster + hash(i, j, 1) * 0.9);
      for (let g = 0; g < n; g++) {
        const u = hash(i, j, 10 + g), v = hash(i, j, 20 + g), w = hash(i, j, 30 + g);
        const r = bulk ? 0.9 + 1.3 * w : 0.22 * Math.exp(2.1 * w * w) * (heap ? 1.25 : 1);
        out.push({
          x: (i + u) * CELL, y: (j + v) * CELL, r,
          n: 4 + Math.floor(hash(i, j, 40 + g) * 4), phi: hash(i, j, 50 + g) * 6.283,
          tone: hash(i, j, 60 + g), id: (i * 73856093) ^ (j * 19349663) ^ g,
        });
      }
    }
  }
  return out;
}

// The operator has already driven to somewhere worth looking at: the edge of a grain in the busiest cluster nearby.
// Zooming in and out then stays on the same feature.
const centres = new Map();
function fieldCentre(c) {
  const key = c.route + '|' + c.amount;
  if (centres.has(key)) return centres.get(key);
  const gs = grainsNear(c, 20, 12, 60, 52);
  let best = null, bestScore = -1;
  for (const g of gs) {
    if (g.r < 0.5 || g.r > 1.3) continue;
    let near = 0;
    for (const o of gs) if (o !== g && Math.hypot(o.x - g.x, o.y - g.y) < 3) near++;
    if (near > bestScore) { bestScore = near; best = g; }
  }
  const at = best ? [best.x + 0.55 * best.r, best.y + 0.2 * best.r] : [40.3, 31.7];
  centres.set(key, at);
  return at;
}

export function render(c, live = false) {
  const e = effects(c);
  const rand = rng(seedOf(c, ['sample', 'route', 'mag', 'kv', 'wd', 'focus', 'stigX', 'stigY', 'speed', 'coat']) + (live ? 1 : 0));
  const g = new Float32Array(W * H);
  const px = e.px;
  const [cx, cy] = fieldCentre(c);
  const x0 = cx - e.fov / 2, y0 = cy - (px * H) / 2;
  const bulk = c.route === 'bulk';
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = x0 + i * px, y = y0 + j * px;
      g[j * W + i] = bulk ? 22 + 10 * vnoise(x / 0.4, y / 0.4, 3) : 40 + 16 * vnoise(x / 6, y / 6, 2) + 7 * vnoise(x / 0.35, y / 0.35, 3);
    }
  }
  for (const gr of grainsNear(c, x0, y0, x0 + e.fov, y0 + px * H)) {
    const a0 = Math.max(0, Math.floor((gr.x - gr.r * 1.3 - x0) / px)), a1 = Math.min(W - 1, Math.ceil((gr.x + gr.r * 1.3 - x0) / px));
    const b0 = Math.max(0, Math.floor((gr.y - gr.r * 1.3 - y0) / px)), b1 = Math.min(H - 1, Math.ceil((gr.y + gr.r * 1.3 - y0) / px));
    const sector = 6.283 / gr.n, apothem = Math.cos(sector / 2);
    for (let j = b0; j <= b1; j++) {
      for (let i = a0; i <= a1; i++) {
        const dx = x0 + i * px - gr.x, dy = y0 + j * px - gr.y;
        const d = Math.hypot(dx, dy);
        let th = Math.atan2(dy, dx) - gr.phi;
        th = ((th % 6.283) + 6.283) % 6.283;
        const k = Math.floor(th / sector);
        const R = gr.r * apothem / Math.cos(th - (k + 0.5) * sector);   // a regular polygon: faceted crystals
        if (d > R) continue;
        const t = d / R;
        let v = 92 + 46 * gr.tone;
        v += e.facet * 34 * (hash(gr.id, k, 5) - 0.5);                              // each facet catches the detector differently
        v += e.facet * 16 * Math.cos(th + gr.phi - 2.2) * t;                        // and the side facing it is brighter
        v += e.edge * 70 * Math.max(0, (t - 0.72) / 0.28) ** 2;                     // edges emit more secondaries
        v += e.tex * 26 * (vnoise((x0 + i * px) / 0.07, (y0 + j * px) / 0.07, gr.id & 255) - 0.5);   // surface steps and pits
        if (e.coatGrain && px < 0.03) v += 30 * (vnoise((x0 + i * px) / 0.02, (y0 + j * px) / 0.02, 9) - 0.5);   // a thick coat has grain of its own
        g[j * W + i] = v;
      }
    }
  }
  blur(g, e.sx, e.sy);
  if (e.charge > 0.02) {
    const q = e.charge;
    for (let j = 0; j < H; j++) {
      const shift = rand() < 0.1 * q ? Math.round((rand() - 0.5) * 16 * q) : 0;    // the beam is deflected: lines tear
      const streak = rand() < 0.16 * q ? 90 * q * rand() : 0;                       // and flare
      const row = g.subarray(j * W, (j + 1) * W);
      if (shift) row.copyWithin(Math.max(0, shift), Math.max(0, -shift), W - Math.max(0, shift));
      for (let i = 0; i < W; i++) {
        const glow = vnoise(i / 40, j / 40, 11);
        row[i] = 128 + (row[i] - 128) * (1 - 0.45 * q) + 55 * q * glow * glow * 2 + streak * (0.4 + 0.6 * vnoise(i / 25, j, 12));
      }
    }
  }
  const sigma = live ? e.noiseLive : e.noise;
  const gray = new Uint8ClampedArray(W * H);
  for (let i = 0; i < W * H; i++) gray[i] = g[i] + sigma * rand.normal();
  return { w: W, h: H, gray, effects: e };
}

function blur(g, sx, sy) {
  const pass = (sigma, horizontal) => {
    if (sigma < 0.3) return;
    const s = Math.min(sigma, 14), r = Math.ceil(3 * s);
    const kern = new Float32Array(2 * r + 1);
    let sum = 0;
    for (let i = -r; i <= r; i++) { kern[i + r] = Math.exp(-0.5 * (i / s) ** 2); sum += kern[i + r]; }
    for (let i = 0; i < kern.length; i++) kern[i] /= sum;
    const n = horizontal ? W : H, m = horizontal ? H : W;
    const line = new Float32Array(n);
    for (let a = 0; a < m; a++) {
      for (let b = 0; b < n; b++) line[b] = horizontal ? g[a * W + b] : g[b * W + a];
      for (let b = 0; b < n; b++) {
        let v = 0;
        for (let i = -r; i <= r; i++) v += kern[i + r] * line[Math.min(n - 1, Math.max(0, b + i))];
        if (horizontal) g[a * W + b] = v; else g[b * W + a] = v;
      }
    }
  };
  pass(sx, true);
  pass(sy, false);
}

function caption(c, e) {
  const m = e.mag >= 1000 ? `x${(e.mag / 1000).toFixed(e.mag >= 10000 ? 0 : 1)}k` : `x${e.mag}`;
  const det = { upper: 'SE(U)', lower: 'SE(L)', mix: 'SE(M)' }[c.det];
  const want = e.fov / 4;
  const p = Math.pow(10, Math.floor(Math.log10(want)));
  const len = [5, 2, 1].map((k) => k * p).find((v) => v <= want) || p;
  return {
    caption: `S-4800 ${e.kv.toFixed(1)}kV ${e.wd.toFixed(1)}mm ${m} ${det}`,
    bar: { frac: len / e.fov, label: len >= 1 ? `${len} µm` : `${Math.round(len * 1000)} nm` },
  };
}

export function preview(c) {
  const im = render(c, true);
  return { title: 'S-4800 · live (fast scan)', chip: 'Simulated', pixels: im, ...caption(c, im.effects) };
}

export function run(c) {
  const im = render(c, false);
  return {
    secs: 7,
    pose: 'beamOn',
    data: { title: 'S-4800 · captured image', chip: 'Simulated', pixels: im, ...caption(c, im.effects) },
  };
}

export function estimate(c) {
  const e = effects(c);
  const fov = e.fov >= 10 ? e.fov.toFixed(0) : e.fov.toFixed(2);
  return `Field of view ${fov} µm across; one pixel of this small preview is ${e.px >= 1 ? e.px.toFixed(1) + ' µm' : Math.round(e.px * 1000) + ' nm'}.`;
}

export function assess(c) {
  const e = effects(c);
  const out = [];
  const add = (ok, title, text) => out.push({ ok, title, text });
  const insulating = c.sample !== 'conductor';
  const coated = c.coat !== 'none';

  if (c.route === 'powder') {
    if (c.amount === 'dust') add(true, 'A thin dusting', 'Every grain touches the conductive tab, so charge can drain and nothing is free to move.');
    else add(false, 'Too much powder', 'In a heap, the upper grains touch only other grains. They charge' + (coated ? ' even under a coat, which cannot reach between them,' : '') + ' and they are loose. Less is better: you only ever look at a few grains.');
    if (c.blow === 'yes') add(true, 'Loose powder removed', 'Anything that survives a tap and a puff of dry gas will stay put in the vacuum.');
    else add(false, 'Loose powder taken into the column', 'Unstuck grains come off in the vacuum and under the beam. They contaminate the chamber and the detectors' + (e.magnetic ? ', and magnetic grains are pulled straight up into the objective lens, which is an expensive repair. For magnetic powders this step is not optional.' : '.'));
  } else {
    if (c.mount === 'paint') add(true, 'Conductive path to the stub', 'Silver paint from the piece down to the stub gives charge a way out and holds the piece firmly. It was left to dry, so it does not outgas.');
    if (c.mount === 'tab') add(!insulating || coated, 'Carbon tab only', insulating ? 'It holds, but the top of a tall insulating piece is a long way from the tab. A line of silver paint up the side makes the connection the coat alone may not.' : 'Fine for a conductive piece.');
    if (c.mount === 'glue') add(false, 'Superglue', 'Glue is an insulator and outgasses for hours in the vacuum: charging, drift and a contaminated chamber. Use a carbon tab or silver paint.');
    if (c.blow === 'yes') add(true, 'Debris blown off', 'Fracture dust is loose powder too.');
    else add(false, 'Fracture debris left on', 'Loose fragments come off in the vacuum and under the beam' + (e.magnetic ? ', and magnetic ones are pulled into the objective lens.' : '.'));
  }

  if (!insulating) {
    if (coated) add(c.coat !== 'thick', c.coat === 'thick' ? 'Coated thickly without need' : 'Coated without need', 'A conductor does not charge. A coat only covers the real surface' + (c.coat === 'thick' ? ', and at high magnification a thick one shows its own grain.' : '.'));
    else add(true, 'No coat needed', 'A conductive sample drains its own charge.');
  } else if (c.coat === 'none') {
    if (e.kv <= 1) add(true, 'Uncoated at low voltage', 'Near 1 kV roughly as many electrons leave the surface as arrive, so an insulator barely charges and you see its true surface. The price is a noisier, lower-resolution image.');
    else add(false, 'Charging', `An uncoated insulator at ${e.kv} kV collects charge faster than it can drain: bright flares, torn scan lines, drifting and flattened contrast. Coat it, or drop to about 1 kV.`);
  } else if (c.coat === 'thin') add(true, 'Thin conductive coat', 'A few nanometres of metal drains the charge and adds secondary-electron signal without hiding the surface. (For EDX use carbon instead: metal coats add their own X-ray lines.)');
  else add(false, 'Coat too thick', 'Tens of nanometres of metal bury the fine surface texture, and above about ×30k the coat\u2019s own grain is what you image.');

  if (c.gauge === 'yes') add(true, 'Height set with the gauge', 'The top of the sample is at the standard height, so the working distance the software reports is true and nothing can touch the lens.');
  else add(false, 'Height not checked', 'The stage assumes the sample top is at the gauge height. Too tall, and a short working distance drives the sample into the objective lens; too short, and the working distance is wrong. Check every sample, every time.');

  if (e.magnetic) {
    if (e.wd >= 8) add(true, 'Magnetic sample kept away from the lens', 'At a long working distance the lens field at the sample is weak. Tell the facility staff before loading anything magnetic: many have a separate procedure.');
    else add(false, 'Magnetic sample close to the lens', 'This objective lens puts a strong field at the sample. A magnetic sample distorts the beam (astigmatism you cannot tune out) and can be pulled off the stub into the lens. Use 8 mm or more, and check the facility\u2019s rule.');
  }

  if ((c.det === 'upper' && e.wd >= 15) || (c.det === 'lower' && e.wd <= 4)) add(false, 'Detector and working distance mismatched', 'The upper detector collects up through the lens and needs a short working distance; the lower one sits in the chamber and needs a longer one. The image is noisy because few electrons reach the detector you chose.');
  else add(true, 'Detector suits the working distance', c.det === 'lower' ? 'The lower detector gives a more three-dimensional, shadowed image.' : 'The upper detector gives the sharpest surface detail.');

  const visible = Math.max(e.sx, e.sy) > 1.2;
  if (Math.abs(e.f) <= 0.75) add(true, 'In focus', 'Focused at this magnification or above.');
  else add(false, 'Out of focus', visible ? 'The whole image is soft. Go one or two magnification steps above where you will capture, focus there, then come back down.' : 'You cannot see it at this magnification, but the focus is off: zoom in and the image falls apart. Always focus above the magnification you capture at.');
  const astig = Math.hypot(e.ax, e.ay);
  if (astig <= 1 && !e.resid) add(true, 'Astigmatism corrected', 'Going through focus, the image sharpens and softens evenly in all directions.');
  else if (astig <= 1) add(false, 'Astigmatism from the sample', 'The stigmators are set as well as they can be; the stretch that remains comes from the magnetic sample in the lens field.');
  else add(false, 'Astigmatic', 'Edges are sharp in one direction and smeared in the other, and the smear swaps direction as you go through focus. Set focus to the midpoint, sharpen with stigmator X, then Y, then refocus; repeat.');

  if (c.speed === 'slow') add(true, 'Slow scan for the capture', 'A long dwell on each pixel averages out the noise.');
  else add(false, 'Captured on the fast scan', 'Fast scans are for finding and focusing. The capture is grainy because each pixel got very few electrons.' + (e.charge > 0.3 ? ' (On a charging sample, a fast scan or frame integration can be the lesser evil.)' : ''));
  if (c.gateWait === 'early') add(false, 'Gate opened on a poor vacuum', 'The airlock was still at a hundred pascals or more when the gate opened. The chamber pressure jumped, the gun valve closed to protect the tip, and everyone waits while it pumps back down. Watch the airlock reading reach the 10⁻² Pa range first.');
  else if (c.gateWait === 'ok') add(true, 'Airlock pumped before the gate opened', 'The chamber barely noticed the transfer.');
  return out;
}
