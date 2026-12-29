// A rotary evaporator of the lifting-head kind (Büchi Rotavapor R-300 style): a heating bath, a motor head on a
// lift that turns an inclined flask in the bath, a vertical condenser with a receiving flask, a diaphragm pump with
// its controller, and a recirculating chiller. Every hose is drawn from the thing it leaves to the thing it joins.
// A teaching model: right in what connects to what, with no maker's marks.
import { collector, room, fit, tag, table, pipe, run, ROOM_INFO, tissueBox, glovesBox, BENCH_Y as B } from '../shared/parts.js';

const T = 0.9;
const HX = 0.05, HZ = -0.1;                 // the head
const UP = T + 0.5, DOWN = T + 0.35;        // its two heights
const CX = 0.11;                            // the condenser, relative to the head

export function buildModel() {
  const p = collector();
  room(p);
  table(p, 'bay', [0, 0, -0.15], [1.5, 0.75], T);

  // ---- stand and lift
  p.group('stand', { at: [HX, T, HZ], pick: 'stand' });
  p.rbox('standBase', [0.3, 0.05, 0.36], 0.01, { in: 'stand', at: [0.03, 0.025, -0.02], mat: 'cream' });
  p.rbox('standColumn', [0.09, 0.62, 0.09], 0.01, { in: 'stand', at: [0.0, 0.33, -0.14], mat: 'cream' });
  p.label('standPanel', '⏶ ⏷   150 rpm', [0.16, 0.035], { in: 'stand', at: [0.05, 0.03, 0.161], ink: '#9dffb0', bg: '#0b1218', lit: true });

  // ---- the head: motor, the turning assembly, the condenser and receiver. It moves up and down as one.
  p.group('head', { at: [HX, UP, HZ], pick: 'head' });
  p.rbox('headBody', [0.13, 0.13, 0.2], 0.015, { in: 'head', at: [0, 0, -0.03], mat: 'navy' });
  p.group('headKnob', { in: 'head', at: [0, 0, 0.08] });
  p.cyl('headKnobGrip', 0.022, 0.02, { in: 'headKnob', rot: [90, 0, 0], mat: 'dark' });
  p.box('headKnobMark', [0.003, 0.018, 0.002], { in: 'headKnob', at: [0, 0.009, 0.011], mat: 'white' });
  p.label('headScale', '0 · · · · 280', [0.09, 0.014], { in: 'head', at: [0, 0.045, 0.0706], ink: '#ffffff' });
  p.rbox('liftHandle', [0.03, 0.03, 0.09], 0.008, { in: 'head', at: [0.02, -0.03, -0.17], mat: 'dark' });
  // the axis of rotation points down and to the left, 25 degrees below level
  p.group('rotor', { in: 'head', rot: [0, 0, 115] });
  p.cyl('duct', 0.016, 0.12, { in: 'rotor', at: [0, 0.03, 0], mat: 'glass', pick: 'duct' });
  p.cyl('ductNut', 0.028, 0.03, { in: 'rotor', at: [0, 0.075, 0], mat: 'dark', pick: 'duct' });
  p.group('spin', { in: 'rotor', at: [0, 0.09, 0] });
  p.group('bumpTrap', { in: 'spin', pick: 'bumpTrap', hide: true });
  p.lathe('bumpTrapGlass', [[0.012, 0], [0.012, 0.02], [0.035, 0.04], [0.035, 0.075], [0.012, 0.095], [0.012, 0.11]], { in: 'bumpTrap', mat: 'glass' });
  p.cyl('bumpTrapTube', 0.006, 0.06, { in: 'bumpTrap', at: [0, 0.07, 0], mat: 'glass' });
  p.cyl('trapSplash', 0.031, 0.022, { in: 'bumpTrap', at: [0, 0.052, 0], mat: 'straw', hide: true });
  p.group('evap', { in: 'spin', at: [0, 0.11, 0], pick: 'evap', hide: true });
  p.lathe('evapGlass', [[0.012, 0], [0.012, 0.035], [0.035, 0.055], [0.065, 0.1], [0.07, 0.13], [0.062, 0.165], [0.035, 0.195], [0, 0.2]], { in: 'evap', mat: 'glass' });
  p.lathe('evapLiquid', [[0.03, 0.06], [0.06, 0.1], [0.066, 0.13], [0.058, 0.165], [0.033, 0.192], [0, 0.196]], { in: 'evap', mat: 'solvent' });
  p.lathe('evapFull', [[0.011, 0.03], [0.033, 0.055], [0.062, 0.1]], { in: 'evap', mat: 'solvent', hide: true });
  p.lathe('evapResidue', [[0.05, 0.17], [0.033, 0.192], [0, 0.196]], { in: 'evap', mat: 'powder', hide: true });
  p.torus('clip', 0.017, 0.005, { in: 'spin', at: [0, 0.11, 0], mat: 'green', hide: true, pick: 'clips' });
  p.torus('clipTrap', 0.017, 0.005, { in: 'spin', at: [0, 0.0, 0], mat: 'green', hide: true, pick: 'clips' });
  // vapour path from the head into the foot of the condenser
  pipe(p, 'vapourArm', [0.04, 0.02, 0], [CX, 0.07, 0], 0.016, 'glass', { in: 'head', pick: 'condenser' });
  p.group('condenser', { in: 'head', at: [CX, 0, 0], pick: 'condenser' });
  p.lathe('condGlass', [[0.016, 0.02], [0.045, 0.06], [0.045, 0.45], [0.012, 0.48], [0.012, 0.5]], { in: 'condenser', mat: 'glass' });
  for (let i = 0; i < 9; i++) p.torus('condCoil' + i, 0.03, 0.006, { in: 'condenser', at: [0, 0.1 + i * 0.04, 0], mat: 'glass' });
  pipe(p, 'condBarbIn', [0, 0.12, -0.03], [0, 0.12, -0.05], 0.006, 'glass', { in: 'condenser' });
  pipe(p, 'condBarbOut', [0, 0.42, -0.03], [0, 0.42, -0.05], 0.006, 'glass', { in: 'condenser' });
  p.group('condTap', { in: 'condenser', at: [0, 0.49, 0], pick: 'vent' });
  p.cyl('condTapStem', 0.007, 0.04, { in: 'condTap', rot: [90, 0, 0], mat: 'white' });
  p.rbox('condTapWing', [0.04, 0.012, 0.008], 0.003, { in: 'condTap', at: [0, 0, 0.024], mat: 'white' });
  p.sph('ventHiss', 0.012, { in: 'condenser', at: [0, 0.5, 0.03], mat: 'vapour', hide: true });
  pipe(p, 'condDrain', [0, 0.02, 0], [0, -0.045, 0], 0.014, 'glass', { in: 'condenser' });
  p.torus('recvClamp', 0.02, 0.005, { in: 'condenser', at: [0, -0.045, 0], mat: 'steel' });
  p.group('receiver', { in: 'condenser', at: [0, -0.045, 0], pick: 'receiver' });
  p.lathe('receiverGlass', [[0.014, 0], [0.014, -0.03], [0.045, -0.06], [0.062, -0.1], [0.055, -0.14], [0.03, -0.16], [0, -0.162]], { in: 'receiver', mat: 'glass' });
  p.group('recvFill', { in: 'receiver', at: [0, -0.162, 0], scale: [1, 0.05, 1] });      // the condensate, rising from the bottom
  p.lathe('receiverLiquid', [[0, 0.002], [0.03, 0.004], [0.054, 0.022], [0.06, 0.05], [0, 0.05]], { in: 'recvFill', mat: 'solvent', hide: true });
  p.cyl('condSplash', 0.04, 0.03, { in: 'condenser', at: [0, 0.08, 0], mat: 'straw', hide: true });
  p.cyl('recvProduct', 0.052, 0.006, { in: 'receiver', at: [0, -0.108, 0], mat: 'straw', hide: true });
  p.sph('drip', 0.004, { in: 'condenser', at: [0, -0.02, 0], mat: 'solvent', hide: true });

  // ---- the bath
  p.group('bath', { at: [-0.25, T, HZ], pick: 'bath' });
  p.rbox('bathBody', [0.34, 0.14, 0.32], 0.02, { in: 'bath', at: [0, 0.07, 0], mat: 'cream' });
  p.lathe('bathBasin', [[0, 0.06], [0.13, 0.06], [0.135, 0.19], [0.145, 0.19], [0.145, 0.14]], { in: 'bath', mat: 'steel' });
  p.cyl('bathWater', 0.13, 0.004, { in: 'bath', at: [0, 0.18, 0], mat: 'solvent' });
  p.cyl('bathLamp', 0.006, 0.004, { in: 'bath', at: [0.1, 0.07, 0.161], rot: [90, 0, 0], mat: 'amberLit', hide: true });
  p.cyl('bathDial', 0.016, 0.012, { in: 'bath', at: [-0.1, 0.07, 0.164], rot: [90, 0, 0], mat: 'dark' });
  for (let i = 0; i < 3; i++) p.sph('steam' + i, 0.025, { in: 'bath', at: [0.06 * Math.cos(i * 2.1), 0.2, 0.06 * Math.sin(i * 2.1)], mat: 'vapour', hide: true });
  p.lathe('sunkFlask', [[0.012, 0], [0.012, 0.035], [0.035, 0.055], [0.065, 0.1], [0.07, 0.13], [0.062, 0.165], [0.035, 0.195], [0, 0.2]], { in: 'bath', at: [0.05, 0.2, 0.02], rot: [0, 30, 100], mat: 'glass', hide: true });
  p.label('bathRead', '22 °C', [0.1, 0.04], { in: 'bath', at: [0, 0.07, 0.161], ink: '#9dffb0', bg: '#0b1218', lit: true });

  // ---- pump and controller, chiller
  p.group('pump', { at: [0.56, T, -0.25], pick: 'pump' });
  p.rbox('pumpBody', [0.2, 0.18, 0.24], 0.015, { in: 'pump', at: [0, 0.09, 0], mat: 'panelGrey' });
  p.cyl('pumpBarb', 0.01, 0.04, { in: 'pump', at: [0, 0.195, 0], mat: 'steel' });
  p.cyl('pumpLamp', 0.006, 0.004, { in: 'pump', at: [0.075, 0.04, 0.121], rot: [90, 0, 0], mat: 'greenLit', hide: true });
  p.cyl('pumpDial', 0.014, 0.012, { in: 'pump', at: [-0.06, 0.04, 0.124], rot: [90, 0, 0], mat: 'dark' });
  p.label('pumpRead', '1013 mbar', [0.14, 0.045], { in: 'pump', at: [0, 0.11, 0.121], ink: '#9dffb0', bg: '#0b1218', lit: true });
  run(p, 'pumpExhaust', [[0.66, T + 0.1, -0.3], [0.72, T + 0.1, -0.45], [0.72, T + 0.6, -0.5]], 0.008, 'cable', { pick: 'pump' });
  p.group('chiller', { at: [1.0, 0, -0.62], pick: 'chiller' });
  p.rbox('chillerBody', [0.36, 0.58, 0.44], 0.015, { in: 'chiller', at: [0, 0.3, 0], mat: 'panelGrey' });
  for (let i = 0; i < 7; i++) p.box('chillerVent' + i, [0.26, 0.008, 0.004], { in: 'chiller', at: [0, 0.1 + i * 0.024, 0.221], mat: 'key' });
  p.cyl('chillerLamp', 0.006, 0.004, { in: 'chiller', at: [0.12, 0.48, 0.221], rot: [90, 0, 0], mat: 'blueLit', hide: true });
  p.label('chillerRead', '22 °C', [0.1, 0.04], { in: 'chiller', at: [0, 0.48, 0.2206], ink: '#9dffb0', bg: '#0b1218', lit: true });
  p.cyl('chillerBarbA', 0.01, 0.04, { in: 'chiller', at: [-0.05, 0.6, 0], mat: 'steel' });
  p.cyl('chillerBarbB', 0.01, 0.04, { in: 'chiller', at: [0.05, 0.6, 0], mat: 'steel' });

  // ---- hoses: vacuum from the top of the condenser to the pump, coolant from the chiller to the coil and back.
  // Each is tied to the condenser, so they follow the head when it is raised and lowered.
  p.rope('hoseVac', { in: 'condenser', at: [0, 0.5, 0], dir: [0, 1, 0] }, { in: 'pump', at: [0, 0.215, 0], dir: [0, 1, 0] }, { r: 0.008, mat: 'hoseRed', slack: 1.45, stiff: 0.7, seg: 18, pick: 'pump' });
  p.rope('hoseCoolIn', { in: 'condenser', at: [0, 0.12, -0.05], dir: [0, 0, -1] }, { in: 'chiller', at: [-0.05, 0.62, 0], dir: [0, 1, 0] }, { r: 0.008, mat: 'hose', slack: 1.32, stiff: 0.7, seg: 18, pick: 'chiller' });
  p.rope('hoseCoolOut', { in: 'condenser', at: [0, 0.42, -0.05], dir: [0, 0, -1] }, { in: 'chiller', at: [0.05, 0.62, 0], dir: [0, 1, 0] }, { r: 0.008, mat: 'hose', slack: 1.32, stiff: 0.7, seg: 18, pick: 'chiller' });
  p.rope('mains', { in: 'stand', at: [0.1, 0.03, -0.19], dir: [0, 0, -1] }, { at: [0.3, T + 0.02, -0.5], dir: [0, 0, 1] }, { r: 0.004, mat: 'cable', slack: 1.25, stiff: 0.3, seg: 8, floor: T + 0.005 });

  // ---- the bench
  const bx = -1.75, bz = 0.1;
  glovesBox(p, 'gloves', [bx + 0.6, B, bz - 0.12]);
  tissueBox(p, 'tissue', [bx + 0.64, B, bz + 0.26]);
  p.group('rbf', { at: [bx - 0.2, B, bz + 0.1], pick: 'evap' });
  p.torus('rbfRing', 0.05, 0.014, { in: 'rbf', at: [0, 0.014, 0], mat: 'card' });
  p.lathe('rbfGlass', [[0, 0.01], [0.035, 0.015], [0.062, 0.045], [0.07, 0.08], [0.065, 0.11], [0.035, 0.155], [0.012, 0.175], [0.012, 0.21]], { in: 'rbf', mat: 'glass' });
  p.lathe('rbfLiquid', [[0, 0.013], [0.034, 0.018], [0.06, 0.046], [0.067, 0.08], [0, 0.08]], { in: 'rbf', mat: 'solvent' });
  p.lathe('rbfFull', [[0.067, 0.08], [0.062, 0.11], [0.034, 0.15], [0, 0.15]], { in: 'rbf', mat: 'solvent', hide: true });
  p.group('trapOnBench', { at: [bx + 0.05, B, bz + 0.1], pick: 'bumpTrap' });
  p.lathe('trapOnBenchGlass', [[0.012, 0], [0.012, 0.02], [0.035, 0.04], [0.035, 0.075], [0.012, 0.095], [0.012, 0.11]], { in: 'trapOnBench', at: [0, 0.035, 0], rot: [0, 0, 90], mat: 'glass' });
  p.group('clips', { at: [bx + 0.25, B, bz + 0.2], pick: 'clips' });
  p.rbox('clipsBox', [0.08, 0.02, 0.06], 0.004, { in: 'clips', at: [0, 0.01, 0], mat: 'ghost' });
  for (let i = 0; i < 4; i++) p.torus('clipsItem' + i, 0.012, 0.004, { in: 'clips', at: [-0.02 + (i % 2) * 0.04, 0.012, -0.012 + Math.floor(i / 2) * 0.026], mat: i % 2 ? 'yellow' : 'green' });
  p.group('chart', { at: [bx - 0.5, B + 0.25, bz - 0.3], pick: 'chart' });
  p.box('chartBoard', [0.3, 0.36, 0.006], { in: 'chart', mat: 'paper' });
  p.label('chartText', 'SOLVENT   mbar for 40 °C\nacetone     556\nDCM         atm.\nethanol     175\nethyl acetate 240\nmethanol    337\ntoluene      77\nwater        72', [0.28, 0.34], { in: 'chart', at: [0, 0, 0.004], ink: '#1d3446', bg: '#f2efe6' });
  // ---- fittings: the screws, vents, plates, signs and services a real one has
  fit(p, 'fitChiller', { in: 'chiller', at: [0, 0.3, 0], size: [0.36, 0.58, 0.44] }, { plate: 'RECIRCULATING CHILLER\n−10 to 40 °C' });
  fit(p, 'fitPump', { in: 'pump', at: [0, 0.09, 0], size: [0.2, 0.18, 0.24] }, { vent: false, plate: 'DIAPHRAGM PUMP · 2 mbar' });
  fit(p, 'fitBath', { in: 'bath', at: [0, 0.07, 0], size: [0.34, 0.14, 0.32] }, { vent: false, screws: false });
  // the lift column's scale and stop, and the warning on the bath
  for (let k = 0; k < 9; k++) p.box('liftTick' + k, [k % 4 ? 0.012 : 0.022, 0.002, 0.001], { in: 'stand', at: [0, 0.16 + k * 0.05, -0.0945], mat: 'dark' });
  p.rbox('liftStop', [0.11, 0.02, 0.11], 0.004, { in: 'stand', at: [0, 0.645, -0.14], mat: 'dark' });
  p.cyl('liftStopScrew', 0.006, 0.03, { in: 'stand', at: [0.06, 0.645, -0.14], rot: [0, 0, 90], mat: 'steel' });
  p.label('bathSign', 'HOT WATER', [0.09, 0.02], { in: 'bath', at: [0, 0.11, 0.1605], ink: '#15191d', bg: '#ffc233', weight: 600 });
  return p.parts;
}

export const POSES = {
  'fill:half': {},
  'fill:full': { rbfFull: { show: true }, evapFull: { show: true } },
  trapOn: { trapOnBench: { show: false }, bumpTrap: { show: true } },
  'mounted:yes': { rbf: { show: false }, evap: { show: true, at: [0, 0.11, 0] } },
  'mounted:no': { rbf: { show: false }, evap: { show: true, at: [0, 0, 0] } },
  'clip:yes': { clip: { show: true } },
  'clip:no': {},
  down: { head: { at: [HX, DOWN, HZ] } },
  up: { head: { at: [HX, UP, HZ] } },
  done: { evapLiquid: { show: false }, evapFull: { show: false }, evapResidue: { show: true }, receiverLiquid: { show: true }, recvFill: { scale: [1, 1, 1] } },
  bumpCaught: { trapSplash: { show: true } },
  bumpLost: { condSplash: { show: true }, recvProduct: { show: true } },
  dropped: { evap: { show: false }, sunkFlask: { show: true } },
  bathHot: { bathLamp: { show: true }, steam0: { show: true, loop: { axis: 'y', by: 0.09, secs: 3 } }, steam1: { show: true, loop: { axis: 'y', by: 0.09, secs: 3, phase: 0.33 } }, steam2: { show: true, loop: { axis: 'y', by: 0.09, secs: 3, phase: 0.66 } } },
  chillerOn: { chillerLamp: { show: true } },
  pumpOn: { pumpLamp: { show: true } },
  spinning: { spin: { spin: ['y', 1.2] }, headKnob: { rot: [0, 0, -140] } },
  stopped: { spin: { spin: 0 }, headKnob: { rot: [0, 0, 0] } },
  vented: { condTap: { rot: [0, 0, 90] }, pumpLamp: { show: false } },
  collecting: { receiverLiquid: { show: true }, drip: { show: true, loop: { axis: 'y', by: -0.1, secs: 0.6 } } },
};

export const VIEWS = {
  overview: { eye: [0.5, 1.75, 3.3], look: [0, 1.1, 0] },
  bench: { eye: [-1.9, 1.3, 0.95], look: [-1.9, 1.0, 0.1] },
  machine: { eye: [0.05, 1.55, 1.5], look: [0, 1.35, -0.1] },
  flask: { eye: [-0.3, 1.45, 0.75], look: [-0.15, 1.25, -0.1] },
  condenser: { eye: [0.5, 1.7, 0.85], look: [0.16, 1.6, -0.1] },
  controls: { eye: [0.4, 1.3, 0.8], look: [0.45, 1.05, -0.2] },
  pc: { eye: [1.42, 1.3, 1.25], look: [1.62, 1.08, 0.15] },
};

export const INFO = {
  ...ROOM_INFO,
  stand: { name: 'Stand and lift', text: 'Raises and lowers the whole head, so the flask can be dipped into the bath and lifted clear in a second if it starts to bump.' },
  head: { name: 'Rotary drive', text: 'Turns the flask. Rotation spreads the liquid as a thin film over the warm glass, which is where the evaporation happens, and keeps the liquid moving so it does not bump.' },
  duct: { name: 'Vapour duct', text: 'The glass tube through the drive that the vapour travels along. The flask or bump trap fits its ground joint.' },
  bumpTrap: { name: 'Bump trap', text: 'A bulb between your flask and the instrument. If the solution bumps or foams, it lands here, where you can rinse it back, and not in the condenser, where it is lost and everyone else gets it.' },
  evap: { name: 'Evaporating flask', text: 'A round-bottomed flask (never a flat-bottomed or cracked one under vacuum), at most half full.' },
  clips: { name: 'Joint clips', text: 'Plastic clips that hold a ground joint together. Vacuum holds the flask on while it is running; the clip holds it when the vacuum is let go.' },
  condenser: { name: 'Condenser', text: 'A glass coil with coolant flowing through it. Vapour condenses on the coil and runs down into the receiving flask. The vacuum is drawn from the top, beyond the coil.' },
  vent: { name: 'Vent tap', text: 'Lets air in at the top of the condenser to release the vacuum.' },
  receiver: { name: 'Receiving flask', text: 'Collects the condensed solvent, held on a ball joint by a clamp. Empty it into solvent waste when you finish.' },
  bath: { name: 'Heating bath', text: 'Water, set 20 °C above the temperature you want the solvent to boil at. It supplies the heat that evaporation takes away.' },
  pump: { name: 'Vacuum pump and controller', text: 'A diaphragm pump that holds the pressure you set. Lower pressure means a lower boiling point. Its exhaust goes to the fume extract.' },
  chiller: { name: 'Recirculating chiller', text: 'Pumps coolant round the condenser coil, 20 °C or more below the temperature of the vapour.' },
  chart: { name: 'Solvent table', text: 'The pressure at which each common solvent boils at 40 °C.' },
  gloves: { name: 'Gloves', text: 'And safety glasses: this is glass under vacuum.' },
  tissue: { name: 'Wipes', text: 'For joints and drips.' },
  bench: { name: 'Bench', text: 'Where the flask is filled.' },
  pc: { name: 'Lab PC', text: 'Stands in for your notebook: it plots what is left in the flask.' },
};
