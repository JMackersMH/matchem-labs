// A Bruker ALPHA II FT-IR with its diamond ATR module (and, for pellets, a transmission compartment), on an
// instrument table, with the bench kit for both ways of presenting a solid: nothing at all for ATR; a mortar, dry
// KBr, a die and a hydraulic press for a pellet. A teaching model: right in what is where, no maker's marks.
import { collector, room, fit, tag, table, ROOM_INFO, vial, washBottle, tissueBox, spatula, BENCH_Y as B } from '../shared/parts.js';

const T = 0.9;   // the instrument table's top

export function buildModel() {
  const p = collector();
  room(p);
  table(p, 'bay', [0, 0, -0.15], [1.3, 0.7], T);

  // ---- the spectrometer
  p.group('spec', { at: [0, T, -0.2], pick: 'spec' });
  p.rbox('specBody', [0.24, 0.15, 0.3], 0.015, { in: 'spec', at: [0, 0.075, 0], mat: 'cream' });
  p.rbox('specTop', [0.2, 0.012, 0.2], 0.006, { in: 'spec', at: [0, 0.156, -0.02], mat: 'panelGrey' });
  p.label('specScreen', 'READY', [0.1, 0.03], { in: 'spec', at: [0.055, 0.1, 0.1505], ink: '#9dffb0', bg: '#0b1218', lit: true });
  p.cyl('specLed', 0.006, 0.004, { in: 'spec', at: [-0.09, 0.1, 0.151], rot: [90, 0, 0], mat: 'greenLit' });
  p.cyl('specCable', 0.006, 0.3, { in: 'spec', at: [0.05, 0.03, -0.3], rot: [90, 0, 0], mat: 'cable' });

  // the ATR module on the front: a steel plate with the diamond at its centre, and the swing-over pressure arm
  p.group('atr', { at: [0, T, 0.05] });
  p.rbox('atrBlock', [0.2, 0.075, 0.2], 0.01, { in: 'atr', at: [0, 0.0375, 0], mat: 'panelGrey' });
  p.cyl('atrPlate', 0.055, 0.006, { in: 'atr', at: [0, 0.078, 0.02], mat: 'chrome', pick: 'crystal' });
  p.cyl('crystal', 0.005, 0.0064, { in: 'atr', at: [0, 0.078, 0.02], mat: 'quartz', pick: 'crystal' });
  p.lathe('atrSample', [[0, 0.0855], [0.004, 0.0845], [0.009, 0.0812]], { in: 'atr', at: [0, 0, 0.02], mat: 'powder', hide: true });
  p.lathe('atrGrains', [[0, 0.0822], [0.002, 0.0812]], { in: 'atr', at: [0.002, 0, 0.021], mat: 'powder', hide: true });
  p.box('atrSmear', [0.012, 0.0004, 0.01], { in: 'atr', at: [0.004, 0.0813, 0.022], mat: 'tape' });
  p.cyl('anvilPost', 0.012, 0.11, { in: 'atr', at: [-0.07, 0.13, -0.05], mat: 'gunmetal' });
  p.group('anvil', { in: 'atr', at: [-0.07, 0.17, -0.05], rot: [0, 80, 0], pick: 'anvil' });
  p.rbox('anvilArm', [0.03, 0.03, 0.13], 0.008, { in: 'anvil', at: [0.035, 0, 0.045], rot: [0, 45, 0], mat: 'dark' });
  p.cyl('anvilKnob', 0.02, 0.03, { in: 'anvil', at: [0.07, 0.03, 0.07], mat: 'gunmetal' });
  p.cyl('anvilTip', 0.006, 0.075, { in: 'anvil', at: [0.07, -0.05, 0.07], mat: 'chrome' });

  // the transmission compartment that replaces it for pellets
  p.group('trans', { at: [0, T, 0.05], hide: true, pick: 'trans' });
  p.rbox('transBlock', [0.2, 0.12, 0.2], 0.01, { in: 'trans', at: [0, 0.06, 0], mat: 'panelGrey' });
  p.box('transWell', [0.1, 0.004, 0.08], { in: 'trans', at: [0, 0.121, 0], mat: 'key' });
  p.group('transLid', { in: 'trans', at: [0, 0.124, -0.045], rot: [-70, 0, 0] });
  p.rbox('transLidPlate', [0.12, 0.008, 0.1], 0.004, { in: 'transLid', at: [0, 0, 0.05], mat: 'dark' });
  p.group('pelletIn', { in: 'trans', at: [0, 0.135, 0], hide: true });
  p.box('pelletInCard', [0.05, 0.075, 0.003], { in: 'pelletIn', mat: 'alu' });
  p.cyl('pelletInDisc', 0.0065, 0.0034, { in: 'pelletIn', at: [0, 0.01, 0], rot: [90, 0, 0], mat: 'quartz' });

  // ---- the bench
  const bx = -1.75, bz = 0.1;
  vial(p, 'vial', [bx - 0.62, B, bz - 0.14]);
  spatula(p, 'spatula', [bx - 0.5, B + 0.001, bz + 0.28], 18);
  washBottle(p, 'ipa', [bx - 0.62, B, bz + 0.06], 'IPA');
  tissueBox(p, 'tissue', [bx - 0.6, B, bz + 0.26]);

  p.group('mortar', { at: [bx - 0.3, B, bz + 0.16], pick: 'mortar' });
  p.lathe('mortarBowl', [[0, 0], [0.04, 0], [0.056, 0.014], [0.064, 0.042], [0.066, 0.048], [0.06, 0.048], [0.054, 0.03], [0.04, 0.012], [0, 0.009]], { in: 'mortar', mat: 'agate' });
  p.lathe('mortarMix', [[0, 0.0115], [0.03, 0.013], [0.043, 0.019]], { in: 'mortar', mat: 'kbr', hide: true });
  p.group('pestle', { at: [bx - 0.278, B + 0.074, bz + 0.16], rot: [0, 0, -22], pick: 'mortar' });
  p.lathe('pestleShaft', [[0, -0.06], [0.012, -0.058], [0.018, -0.048], [0.016, -0.036], [0.01, -0.012], [0.0085, 0.03], [0.011, 0.052], [0.008, 0.06], [0, 0.062]], { in: 'pestle', mat: 'agate' });

  p.group('kbr', { at: [bx - 0.1, B, bz - 0.12], pick: 'kbr' });
  p.lathe('kbrJar', [[0, 0], [0.03, 0], [0.032, 0.004], [0.032, 0.07], [0.026, 0.08], [0.026, 0.088]], { in: 'kbr', mat: 'glass' });
  p.cyl('kbrPowder', 0.029, 0.045, { in: 'kbr', at: [0, 0.025, 0], mat: 'kbr' });
  p.cyl('kbrLid', 0.03, 0.016, { in: 'kbr', at: [0, 0.094, 0], mat: 'dark' });
  p.label('kbrLegend', 'KBr\nIR GRADE', [0.045, 0.03], { in: 'kbr', at: [0, 0.04, 0.0325], bg: '#f2efe6' });

  p.group('desiccator', { at: [bx + 0.12, B, bz - 0.1], pick: 'desiccator' });
  p.lathe('desBase', [[0, 0], [0.085, 0], [0.095, 0.01], [0.1, 0.07], [0.104, 0.075]], { in: 'desiccator', mat: 'glass' });
  p.cyl('desGel', 0.08, 0.02, { in: 'desiccator', at: [0, 0.015, 0], mat: 'hose' });
  p.cyl('desPlate', 0.09, 0.004, { in: 'desiccator', at: [0, 0.045, 0], mat: 'ceramic' });
  p.lathe('desLid', [[0.104, 0.075], [0.1, 0.085], [0.085, 0.13], [0.05, 0.16], [0.012, 0.17], [0.012, 0.185], [0.02, 0.195], [0, 0.2]], { in: 'desiccator', mat: 'glass' });
  p.cyl('desKbr', 0.02, 0.03, { in: 'desiccator', at: [0.03, 0.062, 0.01], mat: 'kbr' });

  // the die and the press
  p.group('die', { at: [bx + 0.1, B, bz + 0.22], pick: 'die' });
  p.cyl('dieBase', 0.03, 0.012, { in: 'die', at: [0, 0.006, 0], mat: 'chrome' });
  p.cyl('dieBody', 0.024, 0.04, { in: 'die', at: [0, 0.032, 0], mat: 'steel' });
  p.cyl('diePlunger', 0.0065, 0.05, { in: 'die', at: [0, 0.07, 0], mat: 'chrome' });
  p.cyl('diePlungerHead', 0.014, 0.008, { in: 'die', at: [0, 0.097, 0], mat: 'chrome' });
  p.cyl('dieVac', 0.004, 0.03, { in: 'die', at: [0.035, 0.012, 0], rot: [0, 0, 90], mat: 'brass' });
  p.cyl('dieAnvilSpare', 0.0065, 0.006, { in: 'die', at: [0.05, 0.003, 0.03], mat: 'chrome' });

  p.group('press', { at: [bx + 0.5, B, bz + 0.02], pick: 'press' });
  p.rbox('pressBase', [0.2, 0.07, 0.22], 0.01, { in: 'press', at: [0, 0.035, 0], mat: 'blue' });
  for (const [i, x] of [[0, -0.075], [1, 0.075]]) p.cyl('pressColumn' + i, 0.014, 0.3, { in: 'press', at: [x, 0.22, 0], mat: 'chrome' });
  p.rbox('pressHead', [0.2, 0.05, 0.12], 0.008, { in: 'press', at: [0, 0.385, 0], mat: 'blue' });
  p.cyl('pressScrew', 0.012, 0.1, { in: 'press', at: [0, 0.39, 0], mat: 'chrome' });
  p.cyl('pressWheel', 0.04, 0.012, { in: 'press', at: [0, 0.445, 0], mat: 'dark' });
  p.cyl('pressRam', 0.035, 0.03, { in: 'press', at: [0, 0.085, 0], mat: 'chrome' });
  p.cyl('pressLever', 0.008, 0.3, { in: 'press', at: [0.16, 0.1, 0.06], rot: [0, 0, -65], mat: 'dark' });
  p.cyl('pressGauge', 0.035, 0.016, { in: 'press', at: [-0.05, 0.05, 0.115], rot: [90, 0, 0], mat: 'gunmetal' });
  p.cyl('pressGaugeFace', 0.03, 0.002, { in: 'press', at: [-0.05, 0.05, 0.124], rot: [90, 0, 0], mat: 'white' });
  p.box('pressNeedle', [0.002, 0.022, 0.001], { in: 'press', at: [-0.046, 0.057, 0.1255], rot: [0, 0, -30], mat: 'red' });
  p.label('pressRead', '0 t', [0.07, 0.03], { in: 'press', at: [0.05, 0.05, 0.1115], ink: '#9dffb0', bg: '#0b1218', lit: true });
  p.label('pressLegend', 'TONNES', [0.05, 0.012], { in: 'press', at: [-0.05, 0.015, 0.1105], ink: '#ffffff' });
  p.group('dieInPress', { in: 'press', at: [0, 0.1, 0], hide: true });
  p.cyl('dieInPressBody', 0.024, 0.04, { in: 'dieInPress', at: [0, 0.032, 0], mat: 'steel' });
  p.cyl('dieInPressBase', 0.03, 0.012, { in: 'dieInPress', at: [0, 0.006, 0], mat: 'chrome' });
  p.cyl('dieInPressPlunger', 0.0065, 0.03, { in: 'dieInPress', at: [0, 0.065, 0], mat: 'chrome' });

  p.group('holder', { at: [bx + 0.3, B, bz + 0.26], pick: 'holder' });
  p.box('holderCard', [0.05, 0.003, 0.075], { in: 'holder', at: [0, 0.0015, 0], mat: 'alu' });
  p.cyl('holderHole', 0.007, 0.0032, { in: 'holder', at: [0, 0.0015, -0.01], mat: 'key' });
  p.cyl('pelletClear', 0.0065, 0.001, { in: 'holder', at: [0, 0.0036, -0.01], mat: 'quartz', hide: true });
  p.cyl('pelletCloudy', 0.0065, 0.001, { in: 'holder', at: [0, 0.0036, -0.01], mat: 'kbr', hide: true });
  // ---- fittings: the screws, vents, plates, signs and services a real one has
  fit(p, 'fitSpec', { in: 'spec', at: [0, 0.07, 0], size: [0.24, 0.15, 0.3] }, { vent: false, mains: false, plate: 'FT-IR · 4000 – 400 cm⁻¹' });
  // the purge line and desiccant window at the back of the bench, and the press's gauge
  p.cyl('desiccantCap', 0.022, 0.008, { in: 'spec', at: [0.07, 0.151, -0.09], mat: 'blue' });
  p.label('desiccantLabel', 'DESICCANT', [0.05, 0.012], { in: 'spec', at: [0.07, 0.1515, -0.055], rot: [-90, 0, 0], ink: '#15191d', bg: '#d7dbde' });
  for (const [k, x] of [[0, -0.07], [1, 0.07]]) p.cyl('pressNut' + k, 0.02, 0.014, { in: 'press', at: [x, 0.42, 0], mat: 'darkSteel' });
  p.label('pressLimit', 'MAX 10 t', [0.07, 0.016], { in: 'press', at: [0, 0.39, 0.061], ink: '#ffffff', bg: '#b02a2a' });
  return p.parts;
}

export const POSES = {
  cfgAtr: { atr: { show: true }, trans: { show: false } },
  cfgKbr: { atr: { show: false }, trans: { show: true } },
  cleaned: { atrSmear: { show: false } },
  'loaded:cover': { atrSample: { show: true } },
  'loaded:grains': { atrGrains: { show: true } },
  anvilOver: { anvil: { rot: [0, 0, 0] } },
  anvilAway: { anvil: { rot: [0, 80, 0] } },
  mixed: { mortarMix: { show: true } },
  inPress: { die: { show: false }, dieInPress: { show: true } },
  'pellet:full': { die: { show: true }, dieInPress: { show: false }, pelletClear: { show: true } },
  'pellet:quick': { die: { show: true }, dieInPress: { show: false }, pelletCloudy: { show: true } },
  pelletMounted: { holder: { show: false }, pelletIn: { show: true }, transLid: { rot: [0, 0, 0] } },
};

export const VIEWS = {
  overview: { eye: [0.5, 1.7, 3.4], look: [-0.2, 1.0, 0] },
  bench: { eye: [-1.95, 1.3, 0.95], look: [-1.95, 0.96, 0.15] },
  mortar: { eye: [-2.05, 1.2, 0.72], look: [-2.03, 0.94, 0.22] },
  press: { eye: [-1.42, 1.4, 0.95], look: [-1.42, 1.05, 0.15] },
  spec: { eye: [0.22, 1.32, 0.75], look: [0, 1.0, 0.03] },
  crystal: { eye: [0.12, 1.2, 0.42], look: [0, 0.99, 0.07] },
  pc: { eye: [1.42, 1.3, 1.25], look: [1.62, 1.08, 0.15] },
};

export const INFO = {
  ...ROOM_INFO,
  spec: { name: 'FT-IR spectrometer', text: 'Inside: an infrared source, an interferometer and a detector. It measures all wavelengths at once and a Fourier transform turns the interferogram into a spectrum.' },
  crystal: { name: 'Diamond ATR crystal', text: 'The beam reflects inside the diamond and an evanescent wave reaches about a micrometre into whatever is pressed against it. Hard, inert, and easy to clean; never scrape it with metal.' },
  anvil: { name: 'Pressure arm', text: 'Swings over the crystal and presses a solid onto it. Good, even contact is the whole of ATR sample preparation.' },
  trans: { name: 'Transmission compartment', text: 'The beam passes straight through a pellet held in its path. Close the lid: room air in the beam shows up as water and CO₂ lines.' },
  vial: { name: 'Sample vial', text: 'Your sample as made. A few milligrams is plenty for either method.' },
  spatula: { name: 'Spatula', text: 'Use plastic or a clean micro-spatula near the diamond, and never scrape the crystal.' },
  ipa: { name: 'Isopropanol', text: 'On a wipe, never squirted onto the crystal. Let it dry before the background: isopropanol has an IR spectrum too.' },
  tissue: { name: 'Lint-free wipes', text: 'For cleaning the crystal, the anvil tip and the die.' },
  mortar: { name: 'Agate mortar and pestle', text: 'For grinding sample and KBr together until the mix is a fine, uniform flour.' },
  kbr: { name: 'Potassium bromide', text: 'Transparent across the mid-infrared, and soft enough to flow into a glassy disc under pressure. It is hygroscopic: wet KBr adds a broad water band at 3400 cm⁻¹.' },
  desiccator: { name: 'Desiccator', text: 'Where dried KBr lives. KBr straight from an open jar has already taken up water from the air.' },
  die: { name: 'Pellet die, 13 mm', text: 'Powder is pressed between two polished anvils inside the barrel. The side port lets a pump pull air out so the pellet is clear.' },
  press: { name: 'Hydraulic press', text: 'Applies eight to ten tonnes to the die. Keep fingers out, centre the die, and release the load slowly.' },
  holder: { name: 'Pellet holder', text: 'A card that holds the 13 mm disc in the beam.' },
  bench: { name: 'Prep bench', text: 'ATR needs almost none of this. A KBr pellet needs all of it, dry.' },
  pc: { name: 'Instrument PC', text: 'Runs the acquisition software: background first, then the sample, ratioed to give the spectrum.' },
};
