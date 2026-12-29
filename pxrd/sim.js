// A powder pattern from the reader's choices. The peak positions are real (Bragg's law from the lattice, Cu K-alpha
// 1 and 2); the way each preparation mistake changes the pattern follows the textbook effect (specimen displacement,
// March-Dollase preferred orientation, particle statistics, cylinder absorption), scaled to be visible. It is for
// learning what to look for, not for refinement. Pure: no page, no engine.
import { rng } from '../shared/workflow.js';

const L1 = 1.540598, L2 = 1.544426;   // Cu K-alpha1, K-alpha2 (Å)
const RG = 240;                        // goniometer radius, mm
const STRIP = 3.347;                   // the detector's active length in scanning mode, degrees 2-theta
const D2R = Math.PI / 180;

// Reflections are [h, k, l, relative intensity]. mu is the linear absorption coefficient of the solid for Cu K-alpha
// (per mm). Silicon and graphite are tabulated; the perovskite is an illustrative rock-salt-ordered cell, not a
// measured compound.
export const SAMPLES = {
  si: {
    name: 'Silicon standard', sys: 'cubic', a: 5.43119, mu: 14.8, fe: false, texture: 0,
    refl: [[1, 1, 1, 100], [2, 2, 0, 55], [3, 1, 1, 30], [4, 0, 0, 6], [3, 3, 1, 11], [4, 2, 2, 12], [5, 1, 1, 6], [4, 4, 0, 3], [5, 3, 1, 7], [6, 2, 0, 8], [5, 3, 3, 3]],
  },
  graphite: {
    name: 'Graphite flakes', sys: 'hex', a: 2.461, c: 6.708, mu: 1.04, fe: false, texture: 1,
    refl: [[0, 0, 2, 100], [1, 0, 0, 4], [1, 0, 1, 17], [1, 0, 2, 3], [0, 0, 4, 5], [1, 0, 3, 4], [1, 1, 0, 4], [1, 1, 2, 6], [0, 0, 6, 1]],
  },
  perovskite: {
    name: 'Fe/W double perovskite (illustrative)', sys: 'cubic', a: 7.92, mu: 95, fe: true, texture: 0,
    refl: [[1, 1, 1, 8], [2, 0, 0, 3], [2, 2, 0, 100], [3, 1, 1, 4], [2, 2, 2, 12], [4, 0, 0, 40], [3, 3, 1, 2], [4, 2, 0, 2], [4, 2, 2, 45], [5, 1, 1, 3], [4, 4, 0, 22], [5, 3, 1, 2], [6, 2, 0, 16], [6, 2, 2, 3], [4, 4, 4, 6], [6, 4, 2, 14], [8, 0, 0, 3]],
  },
};

export function dSpacing(s, h, k, l) {
  if (s.sys === 'hex') return 1 / Math.sqrt((4 / 3) * (h * h + h * k + k * k) / (s.a * s.a) + (l * l) / (s.c * s.c));
  return s.a / Math.sqrt(h * h + k * k + l * l);
}

// Transmission of a cylinder of given mu*R at Bragg angle theta (the usual series fit, good to mu*R of about 2.5;
// beyond that only the skin of the capillary scatters and the intensity falls roughly as 1/(mu*R)^2).
export function cylinderTransmission(muR, theta) {
  const s2 = Math.sin(theta) ** 2;
  const f = (m) => Math.exp(-(1.7133 - 0.0368 * s2) * m + (0.0927 + 0.375 * s2) * m * m);
  if (muR <= 2.5) return f(muR);
  return f(2.5) * (2.5 / muR) ** 2;
}

export function muR(c) {
  const s = SAMPLES[c.sample];
  const pack = c.fill === 'gaps' ? 0.3 : 0.55;
  const dil = c.dilute === 'yes' ? 0.25 : 1;
  return s.mu * pack * dil * (Number(c.capSize) / 2);
}

function seedOf(c) {
  const str = ['sample', 'route', 'grind', 'holder', 'loadCavity', 'loadThin', 'capSize', 'dilute', 'fill', 'align', 'spin'].map((k) => c[k]).join('|');
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

// What the choices do, as numbers. Kept apart so the tests and the feedback read the same values the pattern uses.
export function effects(c) {
  const s = SAMPLES[c.sample];
  const cap = c.route === 'cap';
  const e = { cap, disp: 0, press: 0.05, scale: 1, bg: 7, hump: 0, extraWidth: 0, capShift: 0, muR: 0 };
  e.scatter = (c.grind === 'short' ? 0.4 : 0.04) * (c.spin === 'off' ? 1.8 : 1) * (cap ? 0.6 : 1);
  if (c.grind === 'over') e.extraWidth = 0.09;
  if (!cap) {
    if (c.holder === 'cavity') {
      e.disp = { back: 0, press: 0, heap: 0.3 }[c.loadCavity] ?? 0;
      e.press = { back: 0.15, press: 1, heap: 0.35 }[c.loadCavity] ?? 0.15;
    } else {
      const thick = c.loadThin === 'thick';
      e.disp = thick ? 0.25 : 0.02;
      e.press = thick ? 0.4 : 0.7;
      e.scale = thick ? 0.5 : 0.22;
      e.bg = c.holder === 'zbg' ? 2.5 : 6;
      if (c.holder === 'slide') e.hump = 22;
    }
  } else {
    const d = Number(c.capSize);
    e.muR = muR(c);
    const fillK = (c.fill === 'gaps' ? 0.3 : 0.55) * (c.dilute === 'yes' ? 0.25 : 1) / 0.55;
    e.scale = 0.9 * (d / 0.5) ** 2 * fillK * (c.fill === 'gaps' ? 0.7 : 1) * (c.align === 'eye' ? 0.7 : 1);
    e.extraWidth = Math.hypot(e.extraWidth, 0.6 * (d / RG) / D2R, c.align === 'eye' ? 0.1 : 0);
    e.capShift = e.muR > 1 ? (d / 2 / RG) / D2R * (1 - Math.exp(-(e.muR - 1) / 1.5)) : 0;
    e.bg = 4 + 5 * (d / 0.5);
    e.hump = 5 * (d / 0.5);
  }
  e.r = 1 - 0.5 * s.texture * e.press;          // March-Dollase r: below 1, plates lie flat and 00l grows
  e.fluor = s.fe ? (c.phd === 'fe' ? 10 : 70) : 0;
  e.phdLoss = c.phd === 'fe' ? 0.8 : 1;
  return e;
}

export function simulate(c) {
  const s = SAMPLES[c.sample];
  const e = effects(c);
  const rand = rng(seedOf(c));
  const start = Number(c.start), end = Number(c.end), step = Number(c.step), time = Number(c.time);
  const n = Math.max(2, Math.round((end - start) / step) + 1);
  const x = new Float64Array(n), cps = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    x[i] = start + i * step;
    const hump = e.hump * Math.exp(-0.5 * ((x[i] - 23) / 4.6) ** 2);
    cps[i] = (e.bg + e.fluor + hump + 60 / Math.pow(x[i], 1.5)) ;
  }
  const peaks = [];
  for (const [h, k, l, I] of s.refl) {
    const d = dSpacing(s, h, k, l);
    // preferred orientation about [001]
    const cosA = s.sys === 'hex' ? Math.min(1, (l / s.c) * d) : 0;
    const po = s.texture ? Math.pow(e.r * e.r * cosA * cosA + (1 - cosA * cosA) / e.r, -1.5) : 1;
    const grain = Math.exp(e.scatter * rand.normal());
    for (const [lam, w] of [[L1, 1], [L2, 0.5]]) {
      const st = lam / (2 * d);
      if (st >= 1) continue;
      const th = Math.asin(st);
      let tt = 2 * th / D2R;
      tt += (2 * e.disp * Math.cos(th) / RG) / D2R + e.capShift * Math.cos(th);
      const t = Math.tan(th);
      const inst = Math.sqrt(Math.max(0.0036, 0.004 * t * t - 0.002 * t + 0.004));
      const H = Math.hypot(inst, e.extraWidth);
      const A = e.cap ? cylinderTransmission(e.muR, th) : 1;
      const height = 4 * I * w * po * grain * e.scale * e.phdLoss * A * (0.07 / H);
      peaks.push({ tt, H, height, hkl: `${h}${k}${l}`, lam });
    }
  }
  for (const pk of peaks) {
    const i0 = Math.max(0, Math.floor((pk.tt - 25 * pk.H - start) / step));
    const i1 = Math.min(n - 1, Math.ceil((pk.tt + 25 * pk.H - start) / step));
    for (let i = i0; i <= i1; i++) {
      const u = 2 * (x[i] - pk.tt) / pk.H;
      cps[i] += pk.height * (0.5 / (1 + u * u) + 0.5 * Math.exp(-0.6931 * u * u));
    }
  }
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const counts = cps[i] * time;
    y[i] = Math.max(0, Math.round(counts + Math.sqrt(counts) * rand.normal()));
  }
  return { x, y, peaks, effects: e };
}

export function estimate(c) {
  const secs = (Number(c.end) - Number(c.start)) * Number(c.time) / STRIP;
  const pts = Math.round((Number(c.end) - Number(c.start)) / Number(c.step));
  const m = Math.round(secs / 60);
  const t = m >= 90 ? `${(m / 60).toFixed(1)} h` : m >= 1 ? `${m} min` : `${Math.round(secs)} s`;
  return `${pts.toLocaleString('en-GB')} points. On the real instrument this scan takes about ${t} (the strip detector counts ${STRIP}° at once).`;
}

export function run(c) {
  const sim = simulate(c);
  const cap = c.route === 'cap';
  const a = Number(c.start) / 2, b = Number(c.end) / 2;
  return {
    secs: 12,
    pose: 'shutterOpen',
    data: {
      title: 'Data Collector · ' + SAMPLES[c.sample].name, chip: 'Simulated',
      xLabel: '2θ (°), Cu Kα', yLabel: 'Counts', yFloor: 0,
      series: [{ x: sim.x, y: sim.y, color: '#42B8FF' }],
    },
    motion: [{ part: 'tubeArm', prop: 'rz', from: -a, to: -b }, { part: 'detArm', prop: 'rz', from: a, to: b }],
    spin: cap ? [{ part: 'capInStage', prop: 'rz', rps: 1 }] : c.spin === 'on' ? [{ part: 'holderInStage', prop: 'ry', rps: 0.5 }] : [],
  };
}

// What the choices did to the data: one line per thing that matters, right or wrong.
export function assess(c) {
  const s = SAMPLES[c.sample];
  const e = effects(c);
  const out = [];
  const add = (ok, title, text) => out.push({ ok, title, text });

  if (c.grind === 'good') add(true, 'Ground fine', 'A flour-like powder puts enough crystallites in the beam for the relative intensities to be trusted.');
  else if (c.grind === 'short') add(false, 'Too coarse', 'With gritty powder only a few large crystallites diffract into the detector, so peak heights are a lottery: compare the relative intensities with the reference. Grind for longer and keep the spinner on.');
  else add(false, 'Ground too hard for too long', 'Heavy grinding strains and damages crystallites: the peaks have broadened and dropped. Grind until it stops feeling gritty, then stop.');

  if (!e.cap) {
    if (c.holder === 'slide') add(false, 'Glass slide', 'The broad hump around 20–30° is the glass, not your sample. A zero-background plate gives a flat baseline for a small sample.');
    else if (c.holder === 'zbg') add(true, 'Zero-background plate', 'Right for a few milligrams: a flat, low baseline. The thin layer gives fewer counts, so count for longer.');
    else add(true, 'Cavity holder', 'Right when you have plenty of powder: the strongest signal.');

    if (c.holder === 'cavity') {
      if (c.loadCavity === 'back') add(true, 'Back-loaded', 'The measured face formed against the flat block: on the reference plane, and barely pressed.');
      if (c.loadCavity === 'press') {
        if (s.texture > 0) add(false, 'Pressed hard: preferred orientation', 'Pressing the face made the flakes lie flat. The 00l peaks are several times too strong and the rest too weak, so the intensities no longer match the reference. Back-load instead.');
        else add(true, 'Pressed flush', 'The height is right. With plate- or needle-shaped crystallites pressing would have forced them to lie flat; this sample is forgiving, but back-loading is the safer habit.');
      }
      if (c.loadCavity === 'heap') add(false, 'Surface too high', `The powder stood about ${e.disp} mm proud of the holder. Every peak is shifted to higher angle (about ${shiftAt(e.disp, 28).toFixed(2)}° at 28°, less at high angle), which corrupts lattice parameters. The face must be flush with the rim.`);
    } else {
      if (c.loadThin === 'thin') add(true, 'Thin, even smear', 'A thin layer sits almost on the reference plane, so the peak positions are good.' + (s.texture > 0 ? ' Flakes still tend to lie flat in a smear: expect the 00l peaks to be strong.' : ''));
      else add(false, 'Layer too thick and lumpy', `A thick layer on a flat plate sits above the reference plane (about ${e.disp} mm here), so the peaks shift to higher angle, and a rough surface costs intensity at low angle.`);
    }
    if (c.spin === 'off') add(false, 'Spinner off', 'Spinning brings many more crystallites into the diffracting condition. Without it the intensities are less reliable.');
    else add(true, 'Spinner on', 'Better particle statistics for free.');
  } else {
    const m = e.muR;
    if (m <= 1.5) add(true, `Absorption fine (μR ≈ ${m.toFixed(1)})`, 'The beam gets through the whole capillary, so intensities and positions are reliable.');
    else if (m <= 3) add(false, `Absorbing (μR ≈ ${m.toFixed(1)})`, 'Usable only with an absorption correction: the low-angle peaks are weakened more than the high-angle ones. A thinner capillary or dilution would bring μR down towards 1.');
    else add(false, `Far too absorbing (μR ≈ ${m.toFixed(1)})`, 'Almost nothing gets through: only the skin of the capillary diffracts, the pattern is weak and the peaks are shifted. Use a thinner capillary, dilute with an amorphous filler, or measure this sample as a flat plate (or with Mo radiation).');
    if (c.dilute === 'yes' && s.mu < 20) add(false, 'Diluted without need', 'This sample hardly absorbs. Dilution just threw away three quarters of the signal.');
    if (c.dilute === 'yes' && s.mu >= 20) add(true, 'Diluted', 'Mixing with an amorphous, light filler cut the absorption fourfold, at the cost of some signal.');
    if (c.fill === 'packed') add(true, 'Well packed', 'A dense, continuous column 20–30 mm long keeps powder in the beam for the whole scan.');
    else add(false, 'Gaps in the column', 'The beam was sometimes passing through empty glass: weak, unreliable intensity. Tap little and often until the column is continuous.');
    if (c.align === 'scope') add(true, 'Aligned on the axis', 'No wobble: the capillary stays in the beam and the peaks stay sharp.');
    else add(false, 'Capillary wobbles', 'Off the rotation axis, the capillary sweeps in and out of the beam: broader, weaker peaks. Align it under the microscope until it turns without moving.');
  }

  if (s.fe) {
    if (c.phd === 'fe') add(true, 'Fluorescence suppressed', 'Iron fluoresces under copper radiation. Raising the detector\u2019s lower energy level rejects most of it and the background drops.');
    else add(false, 'High background: iron fluorescence', 'Cu Kα excites Fe K fluorescence, which the detector counts as a high, flat background that buries weak peaks. Use the detector\u2019s fluorescence-suppression levels (or a Co tube).');
  } else if (c.phd === 'fe') add(false, 'Suppression not needed', 'Nothing here fluoresces under copper radiation; the narrower energy window only cost you counts.');

  const top = Math.max(...simulate(c).y);
  if (top < 2000) add(false, 'Too few counts', `The strongest peak has about ${top.toLocaleString('en-GB')} counts. Weak peaks are lost in the noise: count for longer per step.`);
  else add(true, 'Enough counts', `The strongest peak has about ${top.toLocaleString('en-GB')} counts.`);
  if (Number(c.step) > 0.02) add(false, 'Step too coarse', 'With peaks about 0.07° wide, 0.026° steps put only two or three points across each. Aim for at least five.');
  return out;
}

export function shiftAt(disp, twoTheta) {
  return (2 * disp * Math.cos(twoTheta / 2 * D2R) / RG) / D2R;
}
