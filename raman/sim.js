// A Raman spectrum from the reader's choices. Band positions are the standard literature ones (silicon 520.5;
// anatase 144, 197, 399, 516, 639; magnetite 668; hematite 225, 293, 411, 498, 612, 1320 cm-1). How strongly focus,
// objective, power, exposure and laser wavelength act is first-order physics scaled to be visible; damage thresholds
// are illustrative. Pure.
import { rng } from '../shared/workflow.js';

const HEMATITE = [[225, 0.8, 5], [247, 0.15, 5], [293, 1, 6], [411, 0.6, 7], [498, 0.15, 10], [612, 0.3, 9], [1320, 0.7, 30]];
export const SAMPLES = {
  si: { name: 'Silicon wafer', bands: [[520.5, 1, 2.2], [302, 0.02, 8], [960, 0.05, 30]], strength: 1, fluor: { 532: 0, 785: 0 }, burn: 9999 },
  anatase: { name: 'TiO₂ (anatase)', bands: [[144, 1, 4], [197, 0.05, 4], [399, 0.18, 10], [516, 0.16, 10], [639, 0.28, 11]], strength: 0.8, fluor: { 532: 0.02, 785: 0.01 }, burn: 9999 },
  magnetite: { name: 'Magnetite, Fe₃O₄', bands: [[668, 1, 18], [538, 0.2, 20], [306, 0.2, 20]], strength: 0.04, fluor: { 532: 0.01, 785: 0.01 }, burn: 6, burnt: HEMATITE, burntStrength: 0.12 },
  pigment: { name: 'An organic pigment', bands: [[1003, 0.5, 5], [1155, 0.6, 7], [1340, 0.5, 9], [1520, 1, 8], [1595, 0.7, 8]], strength: 0.25, fluor: { 532: 40, 785: 0.6 }, burn: 40 },
};
const OBJ = { x5: { collect: 0.04, spot: 6, dof: 60 }, x20: { collect: 0.3, spot: 1.6, dof: 8 }, x50: { collect: 1, spot: 0.8, dof: 2 } };
const LASER_MW = { 532: 50, 785: 100 };

export function effects(c) {
  const s = SAMPLES[c.sample], o = OBJ[c.obj] || OBJ.x50, wl = Number(c.route) || 532;
  const e = { wl };
  e.mW = LASER_MW[wl] * Number(c.power) / 100 * 0.3;                // about a third reaches the sample
  e.density = e.mW / (o.spot * o.spot);                             // mW per square micron, near enough
  e.burnt = e.density * (wl === 532 ? 1 : 0.5) > s.burn;
  const defocus = Number(c.focus || 0) + (c.prep === 'heap' ? 3 : 0);
  e.focus = 1 / (1 + (defocus / o.dof) ** 2);
  e.offset = c.cal === 'skip' ? 3.4 : 0;
  e.cps = 9000 * e.mW * o.collect * e.focus * (wl === 785 ? 0.21 : 1);   // counts per second for unit strength
  e.time = Number(c.exposure), e.acc = Number(c.acc);
  e.roomLight = c.door === 'ajar';
  return e;
}

function seedOf(c) {
  const str = ['sample', 'route', 'prep', 'cal', 'obj', 'focus', 'power', 'exposure', 'acc'].map((k) => c[k]).join('|');
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function simulate(c, { quick = false } = {}) {
  const s = SAMPLES[c.sample], e = effects(c), rand = rng(seedOf(c));
  const bands = e.burnt && s.burnt ? s.burnt : s.bands;
  const strength = e.burnt && s.burnt ? s.burntStrength : e.burnt ? s.strength * 0.15 : s.strength;
  const time = quick ? 1 : e.time, acc = quick ? 1 : e.acc;
  const x = [], y = [];
  let saturated = false, peak = 0;
  for (let w = 100; w <= 1800; w += 1) {
    let sig = 0;
    for (const [w0, a, g] of bands) sig += a * g * g / ((w - w0 - e.offset) ** 2 + g * g);
    let counts = e.cps * strength * sig * time;
    let bg = 30 + e.cps * time * 0.004;                                                   // dark + stray
    bg += e.cps * time * (s.fluor[e.wl] || 0) * (0.5 + 0.5 * Math.exp(-(((w - 1400) / 900) ** 2)));
    if (e.burnt && !s.burnt) bg += e.cps * time * 0.3 * (Math.exp(-(((w - 1350) / 80) ** 2)) + Math.exp(-(((w - 1590) / 60) ** 2)));   // char: D and G
    if (e.roomLight) bg += 400 * time * (Math.exp(-(((w - 1120) / 3) ** 2)) + 0.6 * Math.exp(-(((w - 480) / 3) ** 2))) + 150 * time;
    let v = counts + bg;
    v += Math.sqrt(Math.max(v, 1) / acc) * rand.normal() + 4 * rand.normal() / Math.sqrt(acc);
    if (v > 65000) { v = 65000; saturated = true; }
    peak = Math.max(peak, counts);
    x.push(w);
    y.push(v);
  }
  let cosmic = false;
  if (!quick && acc < 3) {                              // one or two frames: cosmic rays are not removed
    const n = time >= 10 ? 2 : 1;
    for (let i = 0; i < n; i++) { const k = 50 + Math.floor(rand.next() * 1600); y[k] = Math.min(65000, y[k] + 2500 + 4000 * rand.next()); if (acc === 2) y[k] = (y[k] + y[k - 1]) / 2 + 1200; }
    cosmic = true;
  }
  const noise = Math.sqrt((peak + 30 + e.cps * time * (s.fluor[e.wl] || 0)) / acc) + 4;
  return { x, y, effects: e, saturated, cosmic, snr: peak / noise };
}

export function preview(c) {
  const sim = simulate(c, { quick: true });
  return { title: 'Live · 1 s frames', chip: 'Live', xLabel: 'Raman shift (cm⁻¹)', yLabel: 'Counts', yFloor: 0, series: [{ x: sim.x, y: sim.y, color: '#85CDFF' }] };
}

export function estimate(c) {
  const e = effects(c);
  return `${e.mW.toFixed(e.mW < 1 ? 2 : 1)} mW at the sample; ${e.time} s × ${e.acc} = ${e.time * e.acc} s of collection.`;
}

export function run(c) {
  const sim = simulate(c);
  const burnt = sim.effects.burnt;
  return { secs: 8, pose: 'beamOn', events: burnt ? [{ at: 0.2, title: 'The sample is changing', say: 'A dark spot is growing where the laser sits, and a wisp of smoke.', pose: 'scorched', fx: [0, 1].map((i) => ({ part: 'wisp' + i, kind: 'puff', from: i * 0.3, by: [0.004, 0.03, 0], grow: 2.5, secs: 2.5 })) }] : [], data: { title: 'Raman · ' + SAMPLES[c.sample].name + ' · ' + sim.effects.wl + ' nm', chip: 'Simulated', xLabel: 'Raman shift (cm⁻¹)', yLabel: 'Counts', yFloor: 0, series: [{ x: sim.x, y: sim.y, color: sim.effects.wl === 532 ? '#85CDFF' : '#8A6FB5' }] } };
}

export function outcome(c) { return effects(c).burnt ? ['scorched'] : []; }

export function assess(c) {
  const s = SAMPLES[c.sample], sim = simulate(c), e = sim.effects, out = [];
  const add = (ok, title, text) => out.push({ ok, title, text });
  if (c.prep === 'flat') add(true, 'Flat sample', 'The whole laser spot is in focus at once.');
  else add(false, 'Loose heap', 'On a heap of loose grains the surface is at a different height everywhere: wherever you focus, most of the spot is out of focus, and grains can jump onto the lens.');
  if (c.cal === 'check') add(true, 'Silicon checked first', 'The 520.5 cm⁻¹ line was where it should be, so your peak positions can be trusted, and its height told you the instrument is aligned.');
  else add(false, 'No calibration check', `The scale had drifted: every band is ${e.offset.toFixed(1)} cm⁻¹ high. That is more than the difference between many phases, and you would not know.`);
  if (c.obj === 'x50') add(true, '×50 objective', 'The smallest spot and the most light collected.');
  else add(c.obj === 'x20', c.obj === 'x20' ? '×20 objective' : 'Stayed at ×5', c.obj === 'x20' ? 'A third of the signal of the ×50, but a gentler power density and an easier focus: a sound choice for a fragile sample.' : 'The ×5 is for finding the sample. Its small aperture collects a few per cent of what the ×50 does.');
  const f = Number(c.focus || 0);
  if (Math.abs(f) < 1) add(true, 'In focus', 'Focused where the live signal was highest.');
  else add(false, `${Math.abs(f)} µm out of focus`, 'A confocal instrument rejects light from outside the focal plane, which is the point of it, and why the signal falls so fast when the surface is not in that plane. Focus on the live spectrum, not just the picture.');
  if (c.door === 'ajar') add(false, 'Room light in the spectrum', 'With the door ajar the interlock should have stopped you; with it defeated, fluorescent room lighting adds its own sharp mercury lines and a raised background. And an open Class 3B beam is an eye hazard.');
  else add(true, 'Enclosure closed', 'No room light in, no laser light out.');
  if (e.burnt && s.burnt) add(false, 'You measured what the laser made', `At ${e.density.toFixed(0)} mW/µm² the dark magnetite heated and oxidised under the beam. The spectrum is hematite (225, 293, 411 cm⁻¹): a real, sharp, convincing spectrum of the wrong phase. Dark oxides need well under 1 mW.`);
  else if (e.burnt) add(false, 'Sample burnt', 'The spot charred the sample: the broad bands near 1350 and 1590 cm⁻¹ are amorphous carbon. Start at the lowest power and look at the spot afterwards.');
  else if (s.burn < 1000) add(true, 'Gentle enough', `${e.mW.toFixed(2)} mW through this objective left the sample as it was. Check by looking at the spot afterwards and by repeating the spectrum.`);
  if ((s.fluor[e.wl] || 0) > 5) add(false, 'Swamped by fluorescence', 'The green laser excites fluorescence thousands of times stronger than the Raman signal: a huge sloping background and its noise. A 785 nm laser has too little energy to excite it.');
  else if (c.sample === 'pigment') add(true, '785 nm avoids the fluorescence', 'Weaker scattering (it falls as the fourth power of wavelength), but a background you can see through.');
  if (sim.saturated) add(false, 'Detector saturated', 'The flat tops at 65 000 counts are the CCD full. Shorten the exposure and take more accumulations instead.');
  if (sim.cosmic) add(false, 'Cosmic ray spikes', 'The one-pixel-wide spikes are cosmic rays hitting the CCD. With three or more accumulations the software recognises and removes them; with one it cannot tell them from a band.');
  else add(true, `${e.acc} accumulations`, 'Enough frames for cosmic rays to be removed.');
  if (!sim.saturated) add(sim.snr > 20, sim.snr > 20 ? 'A clean spectrum' : 'Noisy', sim.snr > 20 ? `Signal to noise about ${Math.round(sim.snr)}.` : `Signal to noise only about ${Math.max(1, Math.round(sim.snr))}. More time helps as its square root; more power helps directly, if the sample will stand it.`);
  return out;
}
