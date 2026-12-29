// A work-up bench with three stations: a separating funnel on a ring stand, a Büchner funnel and flask with its
// vacuum trap and pump, and a hotplate and ice bath for recrystallisation. Glassware is drawn a little larger than
// life, and every hose runs from the thing it leaves to the thing it joins.
import { collector, room, fit, tag, table, pipe, run, ROOM_INFO, vial, spatula, tissueBox, glovesBox, washBottle, BENCH_Y as B } from '../shared/parts.js';

const T = 0.9;
const EX = -0.55, FX = -0.02, RX = 0.62;     // the three stations along the table

function conical(p, id, at, liquid, o = {}) {
  p.group(id, { at, ...o });
  p.lathe(id + 'Glass', [[0, 0], [0.04, 0], [0.042, 0.004], [0.014, 0.08], [0.014, 0.1], [0.017, 0.103]], { in: id, mat: 'glass' });
  if (liquid) p.lathe(id + 'Liquid', [[0, 0.003], [0.039, 0.003], [0.03, 0.035], [0, 0.035]], { in: id, mat: liquid, hide: o.empty, scale: o.empty ? [1, 0.05, 1] : [1, 1, 1] });
}
function stand(p, id, x, z) {
  p.box(id + 'Base', [0.2, 0.012, 0.14], { at: [x, T + 0.006, z + 0.05], mat: 'dark' });
  p.cyl(id + 'Rod', 0.006, 0.62, { at: [x, T + 0.31, z], mat: 'steel' });
}

export function buildModel() {
  const p = collector();
  room(p);
  table(p, 'bay', [0, 0, -0.15], [1.8, 0.8], T);

  // ---- extraction: ring stand and separating funnel
  const FY = T + 0.4, FZ = -0.17;
  stand(p, 'exStand', EX, -0.27);
  pipe(p, 'ringArm', [EX, FY, -0.27], [EX, FY, FZ - 0.045], 0.005, 'steel');
  p.torus('ring', 0.045, 0.005, { at: [EX, FY, FZ], mat: 'steel' });
  p.group('sep', { at: [EX, FY, FZ], pick: 'sep' });
  p.lathe('sepGlass', [[0.004, -0.2], [0.004, -0.1], [0.008, -0.08], [0.046, 0.0], [0.056, 0.06], [0.046, 0.12], [0.014, 0.15], [0.014, 0.175]], { in: 'sep', mat: 'glass' });
  p.cyl('sepCock', 0.008, 0.035, { in: 'sep', at: [0, -0.095, 0], rot: [90, 0, 0], mat: 'glass', pick: 'sepTap' });
  p.group('sepKey', { in: 'sep', at: [0, -0.095, 0.022], pick: 'sepTap' });
  p.box('sepKeyWing', [0.05, 0.016, 0.01], { in: 'sepKey', mat: 'white' });
  p.group('sepStopper', { in: 'sep', at: [0, 0.175, 0], pick: 'stopper' });
  p.lathe('sepStopperBody', [[0, -0.015], [0.012, -0.015], [0.014, 0.004], [0.02, 0.006], [0.02, 0.016], [0, 0.016]], { in: 'sepStopper', mat: 'white' });
  const low = [[0.006, -0.08], [0.045, 0.0], [0.051, 0.03], [0, 0.03]], up = [[0.051, 0.03], [0.055, 0.06], [0.051, 0.09], [0, 0.09]];
  // the lower layers hang from the bottom of the bulb, so that draining them is a matter of squashing them flat
  const lowUp = low.map(([r, y]) => [r, y + 0.08]);
  p.group('lowAqG', { in: 'sep', at: [0, -0.08, 0] });
  p.group('lowOrgG', { in: 'sep', at: [0, -0.08, 0] });
  p.lathe('lowAq', lowUp, { in: 'lowAqG', mat: 'solvent', hide: true });
  p.lathe('upOrg', up, { in: 'sep', mat: 'straw', hide: true });
  p.lathe('lowOrg', lowUp, { in: 'lowOrgG', mat: 'straw', hide: true });
  p.sph('hiss', 0.012, { in: 'sep', at: [0, -0.21, 0], mat: 'vapour', hide: true });
  p.cyl('stream', 0.002, 0.075, { in: 'sep', at: [0, -0.24, 0], mat: 'solvent', hide: true });
  p.torus('sepJoint', 0.0145, 0.003, { in: 'sep', at: [0, 0.172, 0], mat: 'leadGlass' });
  p.lathe('upAq', up, { in: 'sep', mat: 'solvent', hide: true });
  p.lathe('mixed', [[0.006, -0.08], [0.045, 0.0], [0.055, 0.06], [0.051, 0.09], [0, 0.09]], { in: 'sep', mat: 'oil', hide: true });
  conical(p, 'catch', [EX, T, FZ], 'solvent', { pick: 'catch', empty: true });
  conical(p, 'second', [EX - 0.16, T, FZ + 0.08], 'straw', { pick: 'catch', empty: true });
  p.group('mgso4', { at: [EX + 0.17, T, FZ + 0.1], pick: 'mgso4' });
  p.cyl('mgso4Jar', 0.03, 0.07, { in: 'mgso4', at: [0, 0.035, 0], mat: 'white' });
  p.cyl('mgso4Lid', 0.031, 0.012, { in: 'mgso4', at: [0, 0.076, 0], mat: 'blue' });
  p.label('mgso4Tag', 'MgSO₄\nanhydrous', [0.045, 0.03], { in: 'mgso4', at: [0, 0.035, 0.0305], ink: '#1d3446' });
  p.box('spill', [0.22, 0.001, 0.16], { at: [EX, T + 0.0125, FZ + 0.05], mat: 'straw', hide: true });

  // ---- vacuum filtration: Büchner flask and funnel, trap bottle, pump
  const BZ = -0.15;
  stand(p, 'fStand', FX - 0.12, -0.27);
  p.group('bflask', { at: [FX, T, BZ], pick: 'bflask' });
  p.lathe('bflaskGlass', [[0, 0], [0.055, 0], [0.058, 0.006], [0.02, 0.11], [0.02, 0.135]], { in: 'bflask', mat: 'glass' });
  pipe(p, 'bflaskArm', [0.02, 0.115, 0], [0.06, 0.115, 0], 0.006, 'glass', { in: 'bflask' });
  p.lathe('bflaskFiltrate', [[0, 0.004], [0.054, 0.004], [0.044, 0.035], [0, 0.035]], { in: 'bflask', mat: 'solvent', hide: true, scale: [1, 0.05, 1] });
  p.group('fclamp', { hide: true });
  pipe(p, 'fclampArm', [FX - 0.12, T + 0.125, -0.27], [FX - 0.02, T + 0.125, BZ - 0.01], 0.005, 'steel', { in: 'fclamp' });
  p.torus('fclampJaw', 0.024, 0.005, { in: 'fclamp', at: [FX, T + 0.125, BZ], mat: 'steel' });
  p.group('funnel', { at: [FX, T + 0.135, BZ], pick: 'funnel' });
  p.lathe('funnelCone', [[0.012, -0.012], [0.02, -0.012], [0.03, 0.012], [0.012, 0.012]], { in: 'funnel', mat: 'rubber' });
  p.lathe('funnelBody', [[0.008, -0.06], [0.008, 0.02], [0.05, 0.035], [0.05, 0.09], [0.053, 0.09]], { in: 'funnel', mat: 'ceramic' });
  p.cyl('funnelPlate', 0.049, 0.004, { in: 'funnel', at: [0, 0.04, 0], mat: 'ceramic' });
  p.cyl('paperFit', 0.046, 0.001, { in: 'funnel', at: [0, 0.0425, 0], mat: 'paper', hide: true });
  p.lathe('paperBig', [[0, 0.0425], [0.047, 0.0425], [0.049, 0.062]], { in: 'funnel', mat: 'paper', hide: true });
  p.cyl('cake', 0.045, 0.012, { in: 'funnel', at: [0, 0.049, 0], mat: 'powder', hide: true });
  // hose from the side arm to the trap bottle, and from the trap to the pump
  p.group('trapBottle', { at: [FX + 0.22, T, BZ - 0.05], pick: 'trapBottle' });
  p.lathe('trapBottleGlass', [[0, 0], [0.04, 0], [0.042, 0.005], [0.042, 0.1], [0.02, 0.12], [0.02, 0.135]], { in: 'trapBottle', mat: 'glass' });
  p.cyl('trapBottleBung', 0.021, 0.02, { in: 'trapBottle', at: [0, 0.14, 0], mat: 'rubber' });
  pipe(p, 'trapBottleIn', [-0.01, 0.03, 0], [-0.01, 0.18, 0], 0.004, 'glass', { in: 'trapBottle' });
  pipe(p, 'trapBottleOut', [0.01, 0.11, 0], [0.01, 0.18, 0], 0.004, 'glass', { in: 'trapBottle' });
  p.group('pump', { at: [FX + 0.42, T, BZ - 0.08], pick: 'pump' });
  p.rbox('pumpBody', [0.16, 0.13, 0.2], 0.012, { in: 'pump', at: [0, 0.065, 0], mat: 'panelGrey' });
  p.cyl('pumpBarb', 0.008, 0.04, { in: 'pump', at: [-0.04, 0.145, 0], mat: 'steel' });
  p.group('pumpRocker', { in: 'pump', at: [0.03, 0.07, 0.103], rot: [15, 0, 0] });
  p.rbox('pumpRockerKey', [0.022, 0.034, 0.008], 0.003, { in: 'pumpRocker', mat: 'dark' });
  p.cyl('pumpLamp', 0.006, 0.004, { in: 'pump', at: [-0.03, 0.07, 0.101], rot: [90, 0, 0], mat: 'greenLit', hide: true });
  p.cyl('pumpLampOff', 0.006, 0.003, { in: 'pump', at: [-0.03, 0.07, 0.101], rot: [90, 0, 0], mat: 'lampOff' });
  p.cyl('pumpGauge', 0.022, 0.01, { in: 'pump', at: [0, 0.135, 0.06], mat: 'gunmetal' });
  p.cyl('pumpGaugeFace', 0.019, 0.002, { in: 'pump', at: [0, 0.141, 0.06], mat: 'white' });
  p.group('pumpGaugeNeedle', { in: 'pump', at: [0, 0.143, 0.06], rot: [0, 60, 0] });
  p.box('pumpGaugeHand', [0.002, 0.001, 0.016], { in: 'pumpGaugeNeedle', at: [0, 0, 0.008], mat: 'red' });
  // thick-walled hose: flask to trap, trap to pump. The flask end rides on a handle that the reader pulls off.
  p.group('hoseEnd', { in: 'bflask', at: [0.065, 0.115, 0] });
  p.rope('hoseA', { in: 'hoseEnd', at: [0, 0, 0], dir: [1, 0, 0] }, { in: 'trapBottle', at: [-0.01, 0.185, 0], dir: [0, 1, 0] }, { r: 0.007, mat: 'hoseRed', slack: 1.25, stiff: 0.85, seg: 12, pick: 'hose', floor: T + 0.008 });
  p.rope('hoseB', { in: 'trapBottle', at: [0.01, 0.185, 0], dir: [0, 1, 0] }, { in: 'pump', at: [-0.04, 0.17, 0], dir: [0, 1, 0] }, { r: 0.007, mat: 'hoseRed', slack: 1.3, stiff: 0.85, seg: 12, pick: 'hose', floor: T + 0.008 });
  p.rope('pumpMains', { in: 'pump', at: [0.06, 0.04, -0.1], dir: [0, 0, -1] }, { at: [FX + 0.6, T + 0.01, BZ - 0.3], dir: [0, 0, 1] }, { r: 0.004, mat: 'cable', slack: 1.3, stiff: 0.3, seg: 8, floor: T + 0.005 });
  washBottle(p, 'wash', [FX - 0.2, T, BZ + 0.15], 'cold\nEtOH');

  p.box('filterSpill', [0.2, 0.002, 0.12], { at: [FX - 0.14, T + 0.001, BZ + 0.12], rot: [0, 20, 0], mat: 'powder', hide: true });
  // ---- recrystallisation: hotplate, flask, ice bath
  p.group('hotplate', { at: [RX, T, -0.2], pick: 'hotplate' });
  p.rbox('hotplateBody', [0.2, 0.06, 0.22], 0.008, { in: 'hotplate', at: [0, 0.03, 0.01], mat: 'cream' });
  p.box('hotplateTop', [0.16, 0.008, 0.16], { in: 'hotplate', at: [0, 0.064, 0], mat: 'ceramic' });
  p.cyl('hotplateKnob', 0.014, 0.012, { in: 'hotplate', at: [0.05, 0.03, 0.125], rot: [90, 0, 0], mat: 'dark' });
  p.group('rflask', { at: [RX, T + 0.068, -0.2], pick: 'rflask' });
  p.lathe('rflaskGlass', [[0, 0], [0.045, 0], [0.047, 0.004], [0.016, 0.09], [0.016, 0.115], [0.019, 0.118]], { in: 'rflask', mat: 'glass' });
  p.lathe('rSolid', [[0, 0.012], [0.02, 0.008], [0.04, 0.004]], { in: 'rflask', mat: 'powderCoarse' });
  p.lathe('rLiquidMin', [[0, 0.003], [0.044, 0.003], [0.04, 0.02], [0, 0.02]], { in: 'rflask', mat: 'straw', hide: true });
  p.lathe('rLiquidLots', [[0, 0.003], [0.044, 0.003], [0.027, 0.06], [0, 0.06]], { in: 'rflask', mat: 'straw', hide: true });
  p.lathe('rCrystals', [[0, 0.016], [0.03, 0.012], [0.042, 0.004]], { in: 'rflask', mat: 'white', hide: true });
  p.group('ice', { at: [RX, T, 0.06], pick: 'ice' });
  p.lathe('iceBowl', [[0, 0], [0.06, 0], [0.085, 0.06], [0.09, 0.06], [0.064, -0.004]], { in: 'ice', at: [0, 0.004, 0], mat: 'steel' });
  for (let i = 0; i < 9; i++) { const a = i * 40 * Math.PI / 180; p.box('iceCube' + i, [0.02, 0.016, 0.02], { in: 'ice', at: [0.062 * Math.cos(a), 0.05, 0.062 * Math.sin(a)], rot: [0, i * 23, 0], mat: 'ln2' }); }

  // ---- the bench
  const bx = -1.75, bz = 0.1;
  vial(p, 'vial', [bx - 0.3, B, bz - 0.15]);
  spatula(p, 'spatula', [bx - 0.25, B + 0.001, bz + 0.3], 15);
  glovesBox(p, 'gloves', [bx + 0.6, B, bz - 0.12]);
  tissueBox(p, 'tissue', [bx + 0.64, B, bz + 0.26]);
  p.group('papers', { at: [bx + 0.1, B, bz + 0.1], pick: 'papers' });
  p.cyl('papersBox', 0.05, 0.02, { in: 'papers', at: [0, 0.01, 0], mat: 'navy' });
  p.cyl('papersTop', 0.046, 0.002, { in: 'papers', at: [0, 0.021, 0], mat: 'paper' });
  // ---- fittings: the screws, vents, plates, signs and services a real one has
  fit(p, 'fitPump', { in: 'pump', at: [0, 0.07, 0], size: [0.16, 0.13, 0.2] }, { vent: false, plate: 'VACUUM PUMP' });
  fit(p, 'fitHotplate', { in: 'hotplate', at: [0, 0.03, 0.01], size: [0.2, 0.06, 0.22] }, { vent: false, screws: false });
  p.label('hotplateSign', 'HOT', [0.04, 0.016], { in: 'hotplate', at: [-0.06, 0.03, 0.1205], ink: '#15191d', bg: '#ffc233', weight: 600 });
  return p.parts;
}

export const POSES = {
  'layers:ether': { lowAq: { show: true }, upOrg: { show: true }, mixed: { show: false } },
  'layers:dcm': { lowOrg: { show: true }, upAq: { show: true }, mixed: { show: false } },
  shaken: { mixed: { show: true }, lowAq: { show: false }, upOrg: { show: false }, lowOrg: { show: false }, upAq: { show: false } },
  spilt: { spill: { show: true } },
  'vent:vent': {},
  'vent:shake': { sepStopper: { at: [0.17, -0.385, 0.13], rot: [90, 0, 30] }, spill: { show: true } },
  tipped: { bflask: { at: [FX - 0.07, T + 0.055, -0.1], rot: [0, 25, 82] }, fclamp: { show: false }, filterSpill: { show: true }, bflaskFiltrate: { show: false } },
  'cock:closed': {},
  'cock:unchecked': { spill: { show: true } },
  'stopper:out': { sepStopper: { at: [0.14, -0.39, 0.1] } },
  'stopper:in': {},
  stopperOut: { sepStopper: { at: [0.14, -0.39, 0.1] } },
  cockOpen: { sepKey: { rot: [0, 0, 90] } },
  cockShut: { sepKey: { rot: [0, 0, 0] } },
  'drained:ether': { lowAq: { show: false }, upOrg: { show: true }, catchLiquid: { show: true, scale: [1, 1, 1] } },
  'drained:dcm': { lowOrg: { show: false }, upAq: { show: true }, catchLiquid: { show: true, scale: [1, 1, 1] } },
  'draining:ether': { lowAqG: { scale: [1, 0.04, 1], secs: 3 }, catchLiquid: { show: true, scale: [1, 1, 1], secs: 3 } },
  'draining:dcm': { lowOrgG: { scale: [1, 0.04, 1], secs: 3 }, catchLiquid: { show: true, scale: [1, 1, 1], secs: 3 } },
  pumpOn: { pumpLamp: { show: true }, pumpRocker: { rot: [-15, 0, 0] }, pumpGaugeNeedle: { rot: [0, -70, 0] } },
  pumpOff: { pumpLamp: { show: false }, pumpRocker: { rot: [15, 0, 0] }, pumpGaugeNeedle: { rot: [0, 60, 0] } },
  hoseOff: { hoseEnd: { at: [0.11, 0.09, 0.09], secs: 0.5 }, pumpGaugeNeedle: { rot: [0, 60, 0] } },
  'clamp:yes': { fclamp: { show: true } },
  'clamp:no': {},
  'paper:fit': { paperFit: { show: true } },
  'paper:big': { paperBig: { show: true } },
  filtered: { cake: { show: true }, bflaskFiltrate: { show: true, scale: [1, 1, 1], secs: 3 } },
  'dissolved:min': { rSolid: { show: false }, rLiquidMin: { show: true } },
  'dissolved:lots': { rSolid: { show: false }, rLiquidLots: { show: true } },
  onBench: { rflask: { at: [RX - 0.17, T, -0.02] } },
  inIce: { rflask: { at: [RX, T + 0.006, 0.06] } },
  crystals: { rCrystals: { show: true } },
};

export const VIEWS = {
  overview: { eye: [0.4, 1.75, 3.3], look: [0, 1.05, 0] },
  bench: { eye: [-1.9, 1.3, 0.95], look: [-1.9, 1.0, 0.1] },
  extract: { eye: [-0.45, 1.45, 0.75], look: [-0.55, 1.2, -0.17] },
  filter: { eye: [0.15, 1.35, 0.7], look: [0.1, 1.05, -0.17] },
  funnel: { eye: [0.05, 1.3, 0.25], look: [-0.02, 1.08, -0.15] },
  recryst: { eye: [0.75, 1.3, 0.75], look: [0.6, 1.0, -0.1] },
  pc: { eye: [1.42, 1.3, 1.25], look: [1.62, 1.08, 0.15] },
};

export const INFO = {
  ...ROOM_INFO,
  sep: { name: 'Separating funnel', text: 'A stoppered, tapped vessel for shaking two liquids that do not mix and then running them off one at a time. Supported in a ring, never held by a clamp on its stem.' },
  sepTap: { name: 'Tap', text: 'Closed when the wings are across the stem. Check it before anything goes in.' },
  stopper: { name: 'Stopper', text: 'Held in with your palm while shaking; taken out before draining.' },
  catch: { name: 'Conical flasks', text: 'One for each layer, labelled. Nothing is thrown away until the product is in your hand.' },
  mgso4: { name: 'Drying agent', text: 'Anhydrous magnesium sulfate takes up the water left in an organic layer. Add it until some stays free-flowing like snow in a snow globe, then filter it off.' },
  bflask: { name: 'Büchner flask', text: 'A thick-walled flask with a side arm, built to take vacuum. Top-heavy with a funnel on it, so it is clamped.' },
  funnel: { name: 'Büchner funnel', text: 'A flat perforated plate that carries a disc of filter paper. A rubber cone seals it into the flask.' },
  trapBottle: { name: 'Vacuum trap', text: 'An empty bottle between the flask and the vacuum source. If the flask overfills or the source sucks back, it happens here.' },
  hose: { name: 'Vacuum hose', text: 'Thick-walled so it does not collapse. Pulling it off the side arm is how you break the vacuum.' },
  pump: { name: 'Vacuum pump', text: 'A small diaphragm pump (or a water aspirator on older benches).' },
  wash: { name: 'Wash bottle', text: 'Ice-cold solvent for washing the solid on the filter: enough to displace the mother liquor, not enough to dissolve the crystals.' },
  hotplate: { name: 'Hotplate', text: 'For heating flammable solvents: no flames. A conical flask, not a beaker, to keep the vapour in.' },
  rflask: { name: 'Conical flask', text: 'The crude solid and the recrystallisation solvent.' },
  ice: { name: 'Ice bath', text: 'For the last few degrees, once crystals have already formed at room temperature.' },
  vial: { name: 'Crude product', text: 'What you are purifying.' },
  spatula: { name: 'Spatula', text: 'For scraping the solid off the filter paper.' },
  gloves: { name: 'Gloves', text: 'And safety glasses, always.' },
  tissue: { name: 'Wipes', text: 'For the bench.' },
  papers: { name: 'Filter papers', text: 'Discs to fit the funnel: a little smaller than the plate, covering every hole.' },
  bench: { name: 'Bench', text: 'Sample and consumables.' },
  pc: { name: 'Lab PC', text: 'Stands in for your notebook.' },
};
