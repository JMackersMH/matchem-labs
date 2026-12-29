// An infrared spectrum from the reader's choices. Band positions are the textbook ones (calcite, benzoic acid, a
// metal-oxide lattice); the artefacts are the ones every teaching lab sees: a stale background (CO2 and water
// vapour), a dirty crystal, poor contact, wet KBr, too much sample, scattering from coarse powder. Scaled to be
// visible; for learning what to look for. Pure: no page, no engine.
import { rng } from '../shared/workflow.js';

// [centre cm-1, width (FWHM), height]
export const SAMPLES = {
  carbonate: { name: 'Calcium carbonate', bands: [[1410, 90, 1.0], [874, 14, 0.55], [712, 10, 0.3], [1795, 12, 0.05], [2510, 40, 0.04]] },
  oxide: { name: 'A metal oxide', bands: [[590, 90, 1.0], [430, 70, 0.7], [3400, 350, 0.05], [1630, 60, 0.025]] },
  acid: { name: 'Benzoic acid', bands: [[2850, 520, 0.35], [1685, 25, 1.0], [1602, 10, 0.25], [1583, 10, 0.2], [1453, 10, 0.3], [1423, 18, 0.45], [1325, 18, 0.5], [1291, 20, 0.8], [1180, 12, 0.2], [1128, 10, 0.15], [1073, 8, 0.12], [1026, 8, 0.12], [934, 35, 0.3], [708, 12, 0.7], [667, 8, 0.3]] },
};

export function effects(c) {
  const atr = c.route === 'atr';
  const e = { atr, scale: 1, noise: 1, air: c.bg === 'old' ? 1 : 0, residue: 0, water: 0, slope: 0, offset: 0, saturate: false };
  if (atr) {
    e.scale = 0.5 * (c.amount === 'grains' ? 0.4 : 1) * (c.clamp === 'light' ? 0.25 : 1);
    e.residue = c.clean === 'no' ? 1 : 0;
  } else {
    e.scale = c.ratio === '10' ? 8 : 0.8;
    e.saturate = c.ratio === '10';
    e.water = c.kbrDry === 'bench' ? 1 : 0;
    e.slope = c.grindK === 'coarse' ? 0.35 : 0.03;
    e.offset = c.pressK === 'quick' ? 0.3 : 0.02;
    if (c.pressK === 'quick') e.noise = 2.5;
  }
  e.noise *= Math.sqrt(16 / Number(c.scans));
  return e;
}

function seedOf(c) {
  const str = ['sample', 'route', 'clean', 'bg', 'amount', 'clamp', 'kbrDry', 'ratio', 'grindK', 'pressK', 'res', 'scans'].map((k) => c[k]).join('|');
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function simulate(c) {
  const s = SAMPLES[c.sample], e = effects(c), rand = rng(seedOf(c));
  const res = Number(c.res);
  const bands = s.bands.map((b) => [...b]);
  if (e.residue) bands.push([2920, 22, 0.12], [2851, 16, 0.08], [1736, 22, 0.1], [1160, 40, 0.06]);
  if (e.water) bands.push([3440, 380, 0.45], [1640, 70, 0.15]);
  const x = [], y = [];
  for (let v = 4000; v >= 400; v -= 2) {
    let a = 0;
    for (const [c0, w, h] of bands) {
      const W = Math.hypot(w, res * 0.9);
      const u = 2 * (v - c0) / W;
      a += h * (w / W) * (0.6 / (1 + u * u) + 0.4 * Math.exp(-0.6931 * u * u));
    }
    a *= e.scale * (e.atr ? Math.min(2.5, 1000 / v) : 1);     // the evanescent wave reaches deeper at long wavelength
    a += e.offset + e.slope * (v / 4000) ** 2;
    if (e.air) {
      a += 0.05 * (Math.exp(-0.5 * ((v - 2361) / 9) ** 2) + 0.8 * Math.exp(-0.5 * ((v - 2338) / 9) ** 2)) + 0.03 * Math.exp(-0.5 * ((v - 668) / 4) ** 2);
      const comb = Math.sin(v * 0.9) * Math.sin(v * 0.37);
      if ((v > 3500 && v < 3950) || (v > 1350 && v < 1900)) a += 0.018 * comb * comb;
    }
    let sigma = 0.002 * e.noise * (e.atr && v > 1900 && v < 2300 ? 3 : 1);     // diamond itself absorbs here
    if (e.saturate && a > 2.6) { a = 2.6; sigma = 0.12; }                      // no light reaches the detector
    x.push(v);
    y.push(a + sigma * rand.normal());
  }
  return { x, y, effects: e };
}

export function estimate(c) {
  const secs = Math.round(Number(c.scans) * (Number(c.res) <= 2 ? 1.6 : 0.9));
  return `${c.scans} scans at ${c.res} cm⁻¹: about ${secs} s for the background and the same again for the sample.`;
}

export function run(c) {
  const sim = simulate(c);
  return {
    secs: 6,
    data: { title: 'FT-IR · ' + SAMPLES[c.sample].name + (c.route === 'atr' ? ' (ATR)' : ' (KBr pellet)'), chip: 'Simulated', xLabel: 'Wavenumber (cm⁻¹)', yLabel: 'Absorbance', xReverse: true, yFloor: -0.05, series: [{ x: sim.x, y: sim.y, color: '#42B8FF' }] },
  };
}

export function assess(c) {
  const e = effects(c), out = [];
  const add = (ok, title, text) => out.push({ ok, title, text });
  if (c.bg === 'fresh') add(true, 'Fresh background', 'Taken minutes before the sample, with the beam path as it will be for the sample, so the room\u2019s CO₂ and water vapour cancel.');
  else add(false, 'Stale background', 'The air in the beam has changed since this morning. The doublet at 2350 cm⁻¹ is CO₂ and the forest of sharp lines near 3700 and 1600 cm⁻¹ is water vapour: neither is your sample. Take a new background.');
  if (e.atr) {
    if (c.clean === 'ipa') add(true, 'Clean crystal', 'Wiped with solvent and left to dry before the background, so nothing but your sample is on the diamond.');
    else add(false, 'Someone else\u2019s sample', 'The C–H bands near 2920 and 2850 cm⁻¹ and the carbonyl at 1735 cm⁻¹ belong to what the last user left on the crystal. Clean it and the anvil tip before the background, every time.');
    if (c.amount === 'cover') add(true, 'Crystal covered', 'The whole of the small diamond is under sample.');
    else add(false, 'Too little sample', 'A few grains leave most of the crystal bare. The bands are weak; add enough to cover it.');
    if (c.clamp === 'firm') add(true, 'Good contact', 'The evanescent wave only reaches about a micrometre: a powder has to be pressed hard against the crystal.');
    else add(false, 'Poor contact', 'Resting the anvil on a powder leaves air between grains and crystal. The bands are a quarter of what they should be and the noise shows. Clamp until it clicks.');
    add(true, 'ATR intensities', 'Bands at low wavenumber look stronger than in a transmission spectrum, because the wave penetrates further at long wavelength. Use the ATR correction before comparing with a library.');
  } else {
    if (c.kbrDry === 'dry') add(true, 'Dry KBr', 'From the oven or desiccator, and worked quickly.');
    else add(false, 'Wet KBr', 'The broad band at 3440 cm⁻¹ and the one at 1640 cm⁻¹ are water the KBr took up from the air. They sit exactly where O–H and N–H information would be.');
    if (c.ratio === '1') add(true, 'About 1 % sample', 'A milligram or two in 200 mg of KBr keeps the strongest band below an absorbance of one.');
    else add(false, 'Far too much sample', 'At 10 % the strong bands absorb everything: flat, noisy tops with no shape or position. Dilute to about 1 %.');
    if (c.grindK === 'fine') add(true, 'Ground fine', 'Particles smaller than the wavelength do not scatter the beam.');
    else add(false, 'Scattering baseline', 'Coarse particles scatter short wavelengths out of the beam: the baseline climbs towards 4000 cm⁻¹ and band shapes distort. Grind until the mix is a smooth flour.');
    if (c.pressK === 'full') add(true, 'A clear pellet', 'Full load, held, with the air pumped out: the KBr flows into a glassy disc.');
    else add(false, 'A cloudy pellet', 'Too little load for too short a time leaves a white, opaque disc that throws away most of the light: a raised, noisy baseline.');
  }
  if (Number(c.scans) < 16) add(false, 'Few scans', 'Noise falls as the square root of the number of scans. Four is quick but rough; sixteen to thirty-two is usual.');
  else add(true, 'Enough scans', 'The noise is well below the bands.');
  if (Number(c.res) > 4) add(false, 'Resolution too coarse', 'At 16 cm⁻¹ close bands merge (the aromatic pair near 1600 cm⁻¹, for one). Solids are usually run at 4 cm⁻¹.');
  return out;
}
