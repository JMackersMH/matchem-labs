// A TA Instruments Discovery DSC on its table, with its nitrogen purge and cooler, and the bench kit: microbalance,
// Tzero pans and lids, the sealing press. Inside the cell two raised platforms carry the sample pan (front) and the
// reference pan (rear). A teaching model: right in what is where, no maker's marks. Pans are drawn larger than life.
import { collector, room, fit, tag, table, gasCylinder, microbalance, ROOM_INFO, vial, spatula, tweezers, tissueBox, BENCH_Y as B } from '../shared/parts.js';

const T = 0.9;

export function buildModel() {
  const p = collector();
  room(p);
  table(p, 'bay', [0, 0, -0.15], [1.3, 0.7], T);

  p.group('dsc', { at: [0, T, -0.2], pick: 'dsc' });
  p.rbox('dscBody', [0.42, 0.26, 0.5], 0.02, { in: 'dsc', at: [0, 0.13, 0], mat: 'cream' });
  p.rbox('dscFront', [0.42, 0.1, 0.02], 0.008, { in: 'dsc', at: [0, 0.07, 0.255], mat: 'navy' });
  p.label('dscScreen', '25.0 °C   N₂ 0 mL/min', [0.26, 0.05], { in: 'dsc', at: [0, 0.075, 0.2656], ink: '#9dffb0', bg: '#0b1218', lit: true });
  for (let i = 0; i < 6; i++) p.box('dscVent' + i, [0.004, 0.012, 0.3], { in: 'dsc', at: [0.2105, 0.06 + i * 0.03, -0.02], mat: 'key' });
  // the cell, on top
  p.group('cell', { in: 'dsc', at: [-0.06, 0.26, 0.08], pick: 'cell' });
  p.cyl('cellRing', 0.075, 0.02, { in: 'cell', at: [0, 0.01, 0], mat: 'gunmetal' });
  p.lathe('cellWell', [[0.05, 0.02], [0.05, 0.004], [0, 0.004]], { in: 'cell', mat: 'alu' });
  p.cyl('platS', 0.012, 0.008, { in: 'cell', at: [0, 0.008, 0.02], mat: 'chrome' });
  p.cyl('platR', 0.012, 0.008, { in: 'cell', at: [0, 0.008, -0.02], mat: 'chrome' });
  p.cyl('cellPanS', 0.0085, 0.005, { in: 'cell', at: [0, 0.0145, 0.02], mat: 'alu', hide: true });
  p.cyl('cellPanR', 0.0085, 0.005, { in: 'cell', at: [0, 0.0145, -0.02], mat: 'alu', hide: true });
  p.cyl('burstLid', 0.0082, 0.0008, { in: 'cell', at: [0.024, 0.006, 0.034], rot: [25, 0, 12], mat: 'alu', hide: true });
  for (let i = 0; i < 6; i++) p.sph('cellResidue' + i, 0.0028, { in: 'cell', at: [0.02 * Math.cos(i * 1.1), 0.006, 0.02 + 0.02 * Math.sin(i * 1.1)], mat: 'cream', hide: true });
  p.torus('cellTar', 0.03, 0.006, { in: 'cell', at: [0, 0.006, 0], mat: 'carbon', hide: true });
  p.cyl('cellTarS', 0.011, 0.002, { in: 'cell', at: [0, 0.013, 0.02], mat: 'carbon', hide: true });
  p.group('cellLid', { in: 'cell', at: [0, 0.02, 0] });
  p.lathe('cellLidDome', [[0, 0.03], [0.03, 0.028], [0.052, 0.014], [0.056, 0]], { in: 'cellLid', mat: 'chrome' });
  p.cyl('cellLidKnob', 0.01, 0.02, { in: 'cellLid', at: [0, 0.04, 0], mat: 'dark' });
  // the autosampler tray beside the cell
  p.cyl('tray', 0.09, 0.012, { in: 'dsc', at: [0.11, 0.266, -0.1], mat: 'gunmetal', pick: 'tray' });
  for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180; p.cyl('trayWell' + i, 0.009, 0.0125, { in: 'dsc', at: [0.11 + 0.07 * Math.cos(a), 0.2665, -0.1 + 0.07 * Math.sin(a)], mat: i % 4 === 0 ? 'alu' : 'key', pick: 'tray' }); }

  gasCylinder(p, 'n2', [-0.85, 0, -0.75], 'NITROGEN\nOXYGEN-FREE');
  p.rope('n2Line', { at: [-0.76, 1.33, -0.75], dir: [0, 1, 0] }, { in: 'dsc', at: [-0.15, 0.2, -0.25], dir: [0, 0, -1] }, { r: 0.005, mat: 'hose', slack: 1.4, stiff: 0.5, seg: 16, pick: 'n2' });
  p.group('cooler', { at: [0.95, 0, -0.75], pick: 'cooler' });
  p.rbox('coolerBody', [0.4, 0.55, 0.5], 0.015, { in: 'cooler', at: [0, 0.295, 0], mat: 'panelGrey' });
  for (let i = 0; i < 8; i++) p.box('coolerVent' + i, [0.3, 0.008, 0.004], { in: 'cooler', at: [0, 0.1 + i * 0.024, 0.251], mat: 'key' });
  p.label('coolerLegend', 'REFRIGERATED COOLER', [0.3, 0.035], { in: 'cooler', at: [0, 0.46, 0.2506], ink: '#1d3446' });
  p.rope('coolerHose', { in: 'cooler', at: [-0.12, 0.57, 0.05], dir: [0, 1, 0] }, { in: 'dsc', at: [0.15, 0.12, -0.25], dir: [0, 0, -1] }, { r: 0.02, mat: 'cable', slack: 1.15, stiff: 1, seg: 14, pick: 'cooler' });

  // ---- the bench
  const bx = -1.75, bz = 0.1;
  microbalance(p, 'balance', [bx - 0.5, B, bz + 0.02], '8.214 mg');
  vial(p, 'vial', [bx - 0.26, B, bz - 0.2]);
  spatula(p, 'spatula', [bx - 0.2, B + 0.001, bz + 0.3], 15);
  tweezers(p, 'tweezers', [bx - 0.02, B, bz + 0.3], -12, 'chrome', { pick: 'tweezers' });
  tissueBox(p, 'tissue', [bx + 0.66, B, bz + 0.26]);

  p.group('pans', { at: [bx - 0.2, B, bz + 0.02], pick: 'pans' });
  p.rbox('pansBox', [0.14, 0.014, 0.09], 0.004, { in: 'pans', at: [0, 0.007, 0], mat: 'navy' });
  for (let i = 0; i < 10; i++) {
    const x = -0.052 + (i % 5) * 0.026, z = -0.02 + Math.floor(i / 5) * 0.04;
    p.lathe('pansPan' + i, [[0, 0.0148], [0.0075, 0.0148], [0.0085, 0.019]], { in: 'pans', at: [x, 0, z], mat: 'alu' });
  }
  p.label('pansLegend', 'Tzero PANS + LIDS', [0.12, 0.012], { in: 'pans', at: [0, 0.007, 0.0456], ink: '#ffffff' });

  // the pan you are filling
  p.group('pan', { at: [bx + 0.02, B, bz + 0.16], pick: 'pan' });
  p.lathe('panCup', [[0, 0.0006], [0.0075, 0.0006], [0.0085, 0.0048]], { in: 'pan', mat: 'alu' });
  p.cyl('panFlat', 0.0068, 0.0012, { in: 'pan', at: [0, 0.0014, 0], mat: 'powder', hide: true });
  p.lathe('panHeap', [[0, 0.007], [0.003, 0.0055], [0.0068, 0.001]], { in: 'pan', mat: 'powder', hide: true });
  p.sph('panLump', 0.0026, { in: 'pan', at: [0.002, 0.0032, 0.001], mat: 'powder', hide: true });
  p.cyl('panLid', 0.0082, 0.0008, { in: 'pan', at: [0.025, 0.0004, 0], mat: 'alu' });
  p.group('refPan', { at: [bx + 0.02, B, bz + 0.26], pick: 'refPan', hide: true });
  p.cyl('refPanBody', 0.0085, 0.005, { in: 'refPan', at: [0, 0.0025, 0], mat: 'alu' });

  // the Tzero press: a lever that brings the upper die down onto the pan in the lower die
  p.group('press', { at: [bx + 0.38, B, bz + 0.06], pick: 'press' });
  p.rbox('pressBase', [0.16, 0.03, 0.24], 0.008, { in: 'press', at: [0, 0.015, 0], mat: 'panelGrey' });
  p.box('pressColumn', [0.05, 0.22, 0.05], { in: 'press', at: [0, 0.14, -0.07], mat: 'panelGrey' });
  p.rbox('pressHead', [0.07, 0.05, 0.16], 0.008, { in: 'press', at: [0, 0.24, -0.01], mat: 'panelGrey' });
  p.cyl('pressRam', 0.014, 0.1, { in: 'press', at: [0, 0.17, 0.04], mat: 'chrome' });
  p.cyl('pressDieUp', 0.018, 0.02, { in: 'press', at: [0, 0.115, 0.04], mat: 'dark' });
  p.cyl('pressDieDown', 0.018, 0.025, { in: 'press', at: [0, 0.0425, 0.04], mat: 'dark' });
  p.group('pressLever', { in: 'press', at: [0, 0.27, -0.03], rot: [-35, 0, 0] });
  p.cyl('pressLeverBar', 0.009, 0.26, { in: 'pressLever', at: [0, 0, 0.13], rot: [90, 0, 0], mat: 'chrome' });
  p.sph('pressLeverKnob', 0.02, { in: 'pressLever', at: [0, 0, 0.27], mat: 'dark' });
  // ---- fittings: the screws, vents, plates, signs and services a real one has
  fit(p, 'fitDsc', { in: 'dsc', at: [0, 0.13, 0], size: [0.42, 0.26, 0.5] }, { vent: false, plate: 'DSC · −90 to 550 °C\npurge N₂ 50 mL/min' });
  fit(p, 'fitCooler', { in: 'cooler', at: [0, 0.29, 0], size: [0.4, 0.55, 0.5] }, { plate: 'REFRIGERATED COOLER\nR-404A' });
  // the purge gas fittings at the back of the cell, each with its nut and tag
  for (const [k, x, text] of [[0, -0.14, 'PURGE'], [1, -0.07, 'BASE']]) {
    p.cyl('port' + k, 0.008, 0.03, { in: 'dsc', at: [x, 0.2, -0.262], rot: [90, 0, 0], mat: 'brass' });
    p.cyl('portNut' + k, 0.012, 0.01, { in: 'dsc', at: [x, 0.2, -0.258], rot: [90, 0, 0], mat: 'steel' });
    tag(p, 'portTag' + k, text, { in: 'dsc', at: [x, 0.235, -0.252], rot: [0, 180, 0] });
  }
  p.label('hotSign', 'HOT SURFACE', [0.1, 0.022], { in: 'dsc', at: [0, 0.261, 0.2], rot: [-90, 0, 0], ink: '#15191d', bg: '#ffc233', weight: 600 });
  return p.parts;
}

export const POSES = {
  'filled:ok:flat': { panFlat: { show: true } },
  'filled:tiny:flat': { panLump: { show: true } },
  'filled:heap:flat': { panHeap: { show: true } },
  'filled:ok:lump': { panLump: { show: true } },
  'filled:tiny:lump': { panLump: { show: true } },
  'filled:heap:lump': { panHeap: { show: true } },
  sealed: { panLid: { at: [0, 0.0052, 0] }, panFlat: { show: false }, panHeap: { show: false }, panLump: { show: false } },
  refReady: { refPan: { show: true } },
  lidOpen: { cellLid: { at: [-0.12, 0.02, 0.02] } },
  lidShut: { cellLid: { at: [0, 0.02, 0] } },
  loaded: { cellPanS: { show: true }, pan: { show: false }, refPan: { show: false } },
  'refLoaded:match': { cellPanR: { show: true } },
  'refLoaded:none': { cellPanR: { show: false } },
  'refLoaded:other': { cellPanR: { show: true } },
  burst: { burstLid: { show: true }, cellResidue0: { show: true }, cellResidue1: { show: true }, cellResidue2: { show: true }, cellResidue3: { show: true }, cellResidue4: { show: true }, cellResidue5: { show: true } },
  cooked: { cellTar: { show: true }, cellTarS: { show: true } },
  unloaded: { cellPanS: { show: false }, cellPanR: { show: false } },
};

export const VIEWS = {
  overview: { eye: [0.5, 1.7, 3.4], look: [-0.2, 1.0, 0] },
  bench: { eye: [-2.0, 1.3, 0.95], look: [-2.0, 0.96, 0.15] },
  pan: { eye: [-1.75, 1.1, 0.6], look: [-1.75, 0.93, 0.24] },
  press: { eye: [-1.3, 1.35, 0.9], look: [-1.37, 1.02, 0.16] },
  cell: { eye: [0.12, 1.5, 0.55], look: [-0.06, 1.17, -0.12] },
  machine: { eye: [0.4, 1.5, 1.5], look: [0, 1.05, -0.2] },
  pc: { eye: [1.42, 1.3, 1.25], look: [1.62, 1.08, 0.15] },
};

export const INFO = {
  ...ROOM_INFO,
  dsc: { name: 'Differential scanning calorimeter', text: 'Heats a sample pan and an empty reference pan at exactly the same rate and measures the difference in heat flowing to each. That difference is what the sample absorbed or released.' },
  cell: { name: 'DSC cell', text: 'A small silver furnace with two raised platforms: the sample pan sits on the front one, the reference on the rear. Each has its own thermocouple. Anything that boils over or decomposes in here contaminates it for everyone.' },
  tray: { name: 'Autosampler tray', text: 'Numbered positions for sample pans and a few for reference pans. The arm loads each in turn; note which number is which.' },
  n2: { name: 'Nitrogen purge', text: 'A steady 50 mL/min of dry nitrogen sweeps the cell: it gives a stable, reproducible atmosphere, carries off anything evolved, and stops samples oxidising.' },
  cooler: { name: 'Refrigerated cooler', text: 'Lets the cell start below room temperature and cool at a controlled rate.' },
  balance: { name: 'Microbalance', text: 'Every heat is divided by the sample mass. Weigh the empty pan and lid, then the sealed pan: the difference, to 0.01 mg, is the sample.' },
  vial: { name: 'Sample vial', text: 'Your sample. Know what it does when heated before you choose the temperature range.' },
  spatula: { name: 'Micro-spatula', text: 'For putting a few milligrams into a 5 mm pan.' },
  tweezers: { name: 'Tweezers', text: 'Pans and lids are handled with tweezers only. Skin oil is a sample with a heat capacity and a boiling range of its own.' },
  tissue: { name: 'Lint-free wipes', text: 'For the bench and the press dies.' },
  pans: { name: 'Tzero pans and lids', text: 'Thin aluminium pans with very flat bases, made to tight mass tolerances so that sample and reference pans match. Aluminium is good to about 600 °C.' },
  pan: { name: 'Sample pan', text: 'Drawn several times life size. The sample should cover the base as a thin, flat layer.' },
  refPan: { name: 'Reference pan', text: 'An empty pan and lid of the same type, sealed the same way. Its job is to cancel the heat capacity of the sample\u2019s own pan.' },
  press: { name: 'Sealing press', text: 'Pulling the lever crimps the lid onto the pan in the die. Different die sets make a standard (crimped) or a hermetic (gas-tight) seal. Fingers stay out.' },
  bench: { name: 'Prep bench', text: 'Where pans are weighed, filled and sealed.' },
  pc: { name: 'Instrument PC', text: 'Runs the control software: sample and pan masses, the method, and the heat-flow curve as it is measured.' },
};
