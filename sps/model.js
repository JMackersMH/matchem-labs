// A spark plasma sintering furnace of the FCT HP D type: a water-cooled vacuum chamber between two rams that both
// press the graphite die and carry the current through it, a pyrometer looking down the upper ram, the hydraulic
// cylinder above, and the bench where the die is lined, filled and assembled. A teaching model, no maker's marks.
import { collector, room, fit, tag, microbalance, ROOM_INFO, vial, spatula, glovesBox, tissueBox, BENCH_Y as B } from '../shared/parts.js';

const CY = 1.2;   // the height of the die in the chamber

export function buildModel() {
  const p = collector();
  room(p);

  p.group('frame', { pick: 'frame' });
  p.rbox('frameBase', [1.1, 0.75, 0.95], 0.02, { in: 'frame', at: [0, 0.375, -0.1], mat: 'panel' });
  p.box('frameKick', [1.06, 0.08, 0.9], { in: 'frame', at: [0, 0.04, -0.07], mat: 'dark' });
  for (const [i, x] of [[0, -0.48], [1, 0.48]]) p.box('framePost' + i, [0.1, 1.35, 0.14], { in: 'frame', at: [x, 1.42, -0.1], mat: 'panel' });
  p.rbox('frameHead', [1.1, 0.22, 0.5], 0.02, { in: 'frame', at: [0, 2.0, -0.1], mat: 'panel' });
  p.cyl('hydraulic', 0.11, 0.3, { in: 'frame', at: [0, 1.76, -0.1], mat: 'blue', pick: 'hydraulic' });
  p.cyl('hydraulicRod', 0.05, 0.12, { in: 'frame', at: [0, 1.57, -0.1], mat: 'chrome', pick: 'hydraulic' });
  for (let i = 0; i < 6; i++) p.box('frameVent' + i, [0.4, 0.008, 0.004], { in: 'frame', at: [-0.28, 0.16 + i * 0.024, 0.377], mat: 'key' });
  p.label('frameSticker', '⚡ HIGH CURRENT   ♨ HOT SURFACES', [0.5, 0.045], { in: 'frame', at: [-0.22, 0.66, 0.3756], bg: '#f2c81e' });
  p.group('estop', { at: [0.44, 0.62, 0.376], pick: 'estop' });
  p.cyl('estopPlate', 0.042, 0.006, { in: 'estop', at: [0, 0, 0.003], rot: [90, 0, 0], mat: 'sharps' });
  p.lathe('estopButton', [[0, 0.03], [0.02, 0.029], [0.027, 0.024], [0.027, 0.018], [0.014, 0.016], [0.014, 0.006]], { in: 'estop', rot: [90, 0, 0], mat: 'red' });
  p.rbox('readoutPanel', [0.34, 0.1, 0.012], 0.005, { in: 'frame', at: [0.2, 0.5, 0.378], mat: 'dark' });
  p.label('readout', '25 °C    0.0 kN    1013 mbar', [0.31, 0.04], { in: 'frame', at: [0.2, 0.5, 0.3845], ink: '#9dffb0', bg: '#0b1218', lit: true });

  // ---- the chamber: a double-walled steel vessel with a hinged door and a window
  p.group('chamber', { at: [0, CY, -0.1], pick: 'chamber' });
  p.box('chBack', [0.62, 0.72, 0.03], { in: 'chamber', at: [0, 0, -0.3], mat: 'steel' });
  p.box('chL', [0.03, 0.72, 0.6], { in: 'chamber', at: [-0.31, 0, 0], mat: 'steel' });
  p.box('chR', [0.03, 0.72, 0.6], { in: 'chamber', at: [0.31, 0, 0], mat: 'steel' });
  p.box('chTop', [0.65, 0.03, 0.63], { in: 'chamber', at: [0, 0.36, 0], mat: 'steel' });
  p.box('chBottom', [0.65, 0.03, 0.63], { in: 'chamber', at: [0, -0.36, 0], mat: 'steel' });
  p.group('door', { at: [-0.31, CY, 0.2], pick: 'door' });
  p.box('doorPlate', [0.62, 0.72, 0.03], { in: 'door', at: [0.31, 0, 0.015], mat: 'ghost' });
  p.torus('doorWindow', 0.09, 0.012, { in: 'door', at: [0.31, 0, 0.035], rot: [90, 0, 0], mat: 'gunmetal' });
  p.cyl('doorGlass', 0.085, 0.006, { in: 'door', at: [0.31, 0, 0.034], rot: [90, 0, 0], mat: 'glass' });
  p.box('doorFrameT', [0.62, 0.04, 0.035], { in: 'door', at: [0.31, 0.34, 0.016], mat: 'steel' });
  p.box('doorFrameB', [0.62, 0.04, 0.035], { in: 'door', at: [0.31, -0.34, 0.016], mat: 'steel' });
  p.box('doorFrameL', [0.04, 0.72, 0.035], { in: 'door', at: [0.02, 0, 0.016], mat: 'steel' });
  p.box('doorFrameR', [0.04, 0.72, 0.035], { in: 'door', at: [0.6, 0, 0.016], mat: 'steel' });
  p.cyl('doorHandle', 0.012, 0.16, { in: 'door', at: [0.6, 0, 0.06], mat: 'dark' });
  for (const [i, y] of [[0, 0.25], [1, -0.25]]) p.cyl('doorClamp' + i, 0.02, 0.03, { in: 'door', at: [0.6, y, 0.045], rot: [90, 0, 0], mat: 'gunmetal' });

  // the rams (electrodes) and the graphite spacers on them
  p.group('ramLow', { at: [0, CY - 0.36, -0.1], pick: 'rams' });
  p.cyl('ramLowBody', 0.07, 0.2, { in: 'ramLow', at: [0, 0.1, 0], mat: 'copper' });
  p.cyl('ramLowSpacerA', 0.06, 0.04, { in: 'ramLow', at: [0, 0.22, 0], mat: 'graphite' });
  p.cyl('ramLowSpacerB', 0.04, 0.035, { in: 'ramLow', at: [0, 0.2575, 0], mat: 'graphite' });
  p.group('ramUp', { at: [0, CY + 0.36, -0.1], pick: 'rams' });
  p.cyl('ramUpBody', 0.07, 0.2, { in: 'ramUp', at: [0, -0.1, 0], mat: 'copper' });
  p.cyl('ramUpSpacerA', 0.06, 0.04, { in: 'ramUp', at: [0, -0.22, 0], mat: 'graphite' });
  p.cyl('ramUpSpacerB', 0.04, 0.035, { in: 'ramUp', at: [0, -0.2575, 0], mat: 'graphite' });
  for (const [i, s] of [[0, 1], [1, -1]]) {
    p.cyl('waterIn' + i, 0.01, 0.3, { at: [0.2, CY + s * 0.3, -0.25], rot: [0, 0, 90], mat: 'hose' });
    p.cyl('waterOut' + i, 0.01, 0.3, { at: [-0.2, CY + s * 0.3, -0.25], rot: [0, 0, 90], mat: 'hoseRed' });
  }
  // the pyrometer, looking down a bore in the upper ram at the top punch
  p.group('pyro', { at: [0.16, 2.14, -0.1], pick: 'pyro' });
  p.cyl('pyroBody', 0.03, 0.12, { in: 'pyro', at: [0, 0.03, 0], mat: 'dark' });
  p.cyl('pyroLens', 0.022, 0.03, { in: 'pyro', at: [0, -0.04, 0], mat: 'chrome' });
  p.rope('pyroCable', { in: 'pyro', at: [0, 0.09, 0], dir: [0, 1, 0] }, { at: [0.5, 2.1, -0.32], dir: [-1, 0, 0] }, { r: 0.005, mat: 'cable', slack: 1.35, stiff: 0.3, seg: 10 });
  p.box('pyroArm', [0.2, 0.03, 0.03], { in: 'pyro', at: [-0.08, 0, 0], mat: 'gunmetal' });

  // the die in the machine: cold, and glowing
  p.group('dieIn', { at: [0, CY, -0.1], hide: true });
  p.cyl('dieInBody', 0.03, 0.045, { in: 'dieIn', mat: 'graphite' });
  p.cyl('dieInPunchUp', 0.011, 0.035, { in: 'dieIn', at: [0, 0.035, 0], mat: 'graphite' });
  p.cyl('dieInPunchLow', 0.011, 0.035, { in: 'dieIn', at: [0, -0.035, 0], mat: 'graphite' });
  p.cyl('dieInFelt', 0.038, 0.043, { in: 'dieIn', mat: 'rubber', hide: true });
  p.cyl('dieGlow', 0.031, 0.046, { in: 'dieIn', mat: 'hot', hide: true });
  p.cyl('dieGlowPunch', 0.0115, 0.11, { in: 'dieIn', mat: 'hot', hide: true });

  // what a run can leave behind: a split die, sample squeezed out past the punches, smoke
  p.group('dieShards', { in: 'dieIn', hide: true });
  p.cyl('dieHalfL', 0.03, 0.045, { in: 'dieShards', at: [-0.019, -0.002, 0], rot: [0, 0, 9], scale: [0.48, 1, 1], mat: 'graphite' });
  p.cyl('dieHalfR', 0.03, 0.045, { in: 'dieShards', at: [0.021, -0.003, 0.004], rot: [0, 12, -11], scale: [0.48, 1, 1], mat: 'graphite' });
  for (let i = 0; i < 5; i++) p.box('dieShard' + i, [0.012, 0.006, 0.009], { in: 'dieShards', at: [0.05 * Math.cos(i * 1.4), -0.05, 0.05 * Math.sin(i * 1.4)], rot: [i * 31, i * 57, 0], mat: 'graphite' });
  p.sph('meltBlob0', 0.008, { in: 'dieIn', at: [0.013, 0.024, 0.008], mat: 'gunmetal', hide: true });
  p.sph('meltBlob1', 0.007, { in: 'dieIn', at: [-0.012, -0.024, 0.009], mat: 'gunmetal', hide: true });
  p.lathe('meltDrip', [[0, -0.06], [0.004, -0.055], [0.003, -0.026]], { in: 'dieIn', at: [0.013, 0, 0.009], mat: 'gunmetal', hide: true });
  for (let i = 0; i < 3; i++) p.sph('smoke' + i, 0.03, { in: 'dieIn', at: [(i - 1) * 0.03, 0.05, 0.03], mat: 'vapour', hide: true });

  // the vacuum pump and gauge, beside the frame
  p.group('pump', { at: [0.95, 0, -0.75], pick: 'pump' });
  p.rbox('pumpBody', [0.3, 0.3, 0.45], 0.02, { in: 'pump', at: [0, 0.17, 0], mat: 'gunmetal' });
  p.cyl('pumpMotor', 0.1, 0.25, { in: 'pump', at: [0, 0.2, 0.3], rot: [90, 0, 0], mat: 'blue' });
  p.rope('pumpHose', { in: 'pump', at: [0, 0.32, -0.05], dir: [0, 1, 0] }, { in: 'chamber', at: [0.325, -0.22, -0.2], dir: [1, 0, 0] }, { r: 0.025, mat: 'cable', slack: 1.2, stiff: 1, seg: 14, pick: 'pump' });

  // ---- the bench
  const bx = -1.75, bz = 0.1;
  microbalance(p, 'balance', [bx - 0.5, B, bz + 0.02], '1.850 g');
  vial(p, 'vial', [bx - 0.26, B, bz - 0.2]);
  spatula(p, 'spatula', [bx - 0.22, B + 0.001, bz + 0.3], 15);
  glovesBox(p, 'gloves', [bx + 0.62, B, bz - 0.12]);
  tissueBox(p, 'tissue', [bx + 0.64, B, bz + 0.26]);

  p.group('die', { at: [bx + 0.0, B, bz + 0.14], pick: 'die' });
  p.lathe('dieBody', [[0.0115, 0], [0.03, 0], [0.03, 0.045], [0.0115, 0.045], [0.0115, 0]], { in: 'die', mat: 'graphite' });
  p.cyl('dieSight', 0.002, 0.012, { in: 'die', at: [0, 0.0225, 0.025], rot: [90, 0, 0], mat: 'key' });
  p.lathe('dieFoil', [[0.0112, 0.002], [0.0112, 0.043]], { in: 'die', mat: 'gunmetal', hide: true });
  p.cyl('diePowder', 0.0108, 0.012, { in: 'die', at: [0, 0.02, 0], mat: 'powder', hide: true });
  p.cyl('diePunchLow', 0.011, 0.035, { in: 'die', at: [0, 0.0, 0], mat: 'graphite', hide: true });
  p.cyl('diePunchUp', 0.011, 0.035, { in: 'die', at: [0, 0.05, 0], mat: 'graphite', hide: true });
  p.group('punches', { at: [bx + 0.12, B, bz + 0.2], pick: 'punches' });
  p.cyl('punchA', 0.011, 0.035, { in: 'punches', at: [0, 0.011, 0], rot: [0, 0, 90], mat: 'graphite' });
  p.cyl('punchB', 0.011, 0.035, { in: 'punches', at: [0.005, 0.011, 0.03], rot: [0, 20, 90], mat: 'graphite' });
  p.group('foil', { at: [bx + 0.0, B, bz - 0.14], pick: 'foil' });
  p.box('foilSheet', [0.14, 0.0006, 0.1], { in: 'foil', at: [0, 0.0003, 0], mat: 'gunmetal' });
  p.box('foilStrip', [0.07, 0.0006, 0.04], { in: 'foil', at: [0.13, 0.0003, 0.02], rot: [0, 12, 0], mat: 'gunmetal' });
  for (const [i, x] of [[0, 0.11], [1, 0.14]]) p.cyl('foilDisc' + i, 0.0108, 0.0006, { in: 'foil', at: [x, 0.0003, -0.035], mat: 'gunmetal' });
  p.group('felt', { at: [bx + 0.3, B, bz + 0.12], pick: 'felt' });
  p.lathe('feltSleeve', [[0.031, 0], [0.04, 0], [0.04, 0.043], [0.031, 0.043], [0.031, 0]], { in: 'felt', mat: 'rubber' });
  p.group('calipers', { at: [bx + 0.3, B, bz + 0.3], rot: [0, 10, 0] });
  p.box('caliperBeam', [0.18, 0.003, 0.012], { in: 'calipers', at: [0, 0.0015, 0], mat: 'steel' });
  p.box('caliperJawA', [0.006, 0.003, 0.04], { in: 'calipers', at: [-0.085, 0.0015, 0.02], mat: 'steel' });
  p.box('caliperJawB', [0.006, 0.003, 0.04], { in: 'calipers', at: [-0.05, 0.0015, 0.02], mat: 'steel' });
  p.rbox('caliperHead', [0.04, 0.008, 0.025], 0.002, { in: 'calipers', at: [-0.04, 0.004, 0], mat: 'dark' });
  // ---- fittings: the screws, vents, plates, signs and services a real one has
  fit(p, 'fitBase', { in: 'frame', at: [0, 0.38, -0.1], size: [1.1, 0.75, 0.95] }, { vent: 'left', plate: 'SPARK PLASMA SINTERING\n250 kN · 10 kA · 2200 °C' });
  fit(p, 'fitHead', { in: 'frame', at: [0, 2, -0.1], size: [1.1, 0.22, 0.5] }, { vent: false, mains: false });
  fit(p, 'fitPump', { in: 'pump', at: [0, 0.17, 0], size: [0.3, 0.3, 0.45] }, { vent: false, mains: false, plate: 'ROTARY VANE PUMP' });
  // tie-rod nuts on the frame, the water-cooling lines of the rams, the bus bars that carry the current
  for (const [k, x] of [[0, -0.48], [1, 0.48]]) for (const [j, y] of [[0, 0.77], [1, 2.125]]) {
    p.cyl('tieNut' + k + j, 0.04, 0.03, { in: 'frame', at: [x, y, -0.1], mat: 'darkSteel' });
    p.cyl('tieStud' + k + j, 0.02, 0.05, { in: 'frame', at: [x, y + 0.02, -0.1], mat: 'steel' });
  }
  for (const [k, y] of [[0, 0.9], [1, 1.52]]) {
    p.box('busBar' + k, [0.5, 0.012, 0.06], { in: 'frame', at: [0.24, y, -0.33], mat: 'copper' });
    for (let j = 0; j < 3; j++) p.cyl('busBolt' + k + j, 0.008, 0.02, { in: 'frame', at: [0.36 + j * 0.05, y, -0.33], mat: 'steel' });
    for (const [c, dz, col] of [['In', -0.03, 'blue'], ['Out', 0.03, 'red']]) p.cyl('ramWater' + k + c, 0.006, 0.3, { in: 'frame', at: [-0.2, y, -0.36 + dz], rot: [0, 0, 90], mat: col });
  }
  p.label('pinchSign', 'CRUSH HAZARD\nkeep hands clear of the rams', [0.3, 0.07], { in: 'frame', at: [0, 2.0, 0.152], ink: '#15191d', bg: '#ffc233', weight: 600 });
  return p.parts;
}

export const POSES = {
  'foil:lined': { dieFoil: { show: true }, diePunchLow: { show: true } },
  'foil:bare': { diePunchLow: { show: true } },
  filled: { diePowder: { show: true } },
  assembled: { diePunchUp: { show: true }, punches: { show: false } },
  'felt:yes': { felt: { show: false }, dieInFelt: { show: true } },
  'felt:no': {},
  doorOpen: { door: { rot: [0, -105, 0] } },
  doorShut: { door: { rot: [0, 0, 0] } },
  'stacked:centred': { die: { show: false }, dieIn: { show: true, at: [0, CY, -0.1] }, ramUp: { at: [0, CY + 0.347, -0.1] } },
  'stacked:off': { die: { show: false }, dieIn: { show: true, at: [0.018, CY, -0.085] }, ramUp: { at: [0, CY + 0.347, -0.1] } },
  hot: { dieGlow: { show: true }, dieGlowPunch: { show: true } },
  broke: { dieInBody: { show: false }, dieGlow: { show: false }, dieGlowPunch: { show: false }, dieInFelt: { show: false }, dieShards: { show: true } },
  melted: { meltBlob0: { show: true }, meltBlob1: { show: true }, meltDrip: { show: true } },
  removed: { dieIn: { show: false }, ramUp: { at: [0, CY + 0.36, -0.1] } },
};

export const VIEWS = {
  overview: { eye: [0.8, 1.8, 3.8], look: [-0.2, 1.15, 0] },
  bench: { eye: [-2.0, 1.3, 0.95], look: [-2.0, 0.96, 0.15] },
  die: { eye: [-1.68, 1.12, 0.62], look: [-1.7, 0.94, 0.2] },
  machine: { eye: [0.5, 1.6, 2.3], look: [0, 1.25, -0.1] },
  chamber: { eye: [0.25, 1.4, 1.0], look: [0, 1.2, -0.1] },
  pc: { eye: [1.42, 1.3, 1.25], look: [1.62, 1.08, 0.15] },
};

export const INFO = {
  ...ROOM_INFO,
  frame: { name: 'Press frame and power supply', text: 'The cabinet holds a transformer that delivers thousands of amps at a few volts, pulsed, through the rams and the die. The frame carries the pressing force.' },
  hydraulic: { name: 'Hydraulic cylinder', text: 'Presses the upper ram down. The machine controls force in kilonewtons: the pressure on your powder is that force divided by the punch area.' },
  estop: { name: 'Emergency stop', text: 'Cuts the current and holds the hydraulics. Know where it is before you start.' },
  chamber: { name: 'Vacuum chamber', text: 'Water-cooled steel. Sintering is done under vacuum or inert gas, because graphite burns in air above about 400 °C.' },
  door: { name: 'Chamber door', text: 'Clamped and sealed during a run, with a window to see the die glow. It will not open under vacuum, and should not be opened until the die is below about 100 °C.' },
  rams: { name: 'Rams and graphite spacers', text: 'Water-cooled electrodes that press the die and carry the current into it. Stepped graphite spacers spread the load and keep the heat away from the rams.' },
  pyro: { name: 'Pyrometer', text: 'Reads temperature from the glow, down a bore in the upper ram to just above the sample (or at a sight hole in the die wall). It reads nothing below about 400 °C, and only what it is pointed at.' },
  pump: { name: 'Vacuum pump', text: 'Takes the chamber to a few pascals before any current flows.' },
  balance: { name: 'Balance', text: 'The powder mass sets the pellet thickness: mass = density × area × thickness.' },
  vial: { name: 'Powder', text: 'Your powder, already the right phase. SPS densifies; it is fast enough that it barely changes grain size.' },
  spatula: { name: 'Spatula', text: 'For loading and levelling the powder in the die.' },
  gloves: { name: 'Gloves', text: 'Graphite gets everywhere, and fine powders are a hazard. Gloves and a dust mask or an enclosure for loading.' },
  tissue: { name: 'Wipes', text: 'For graphite dust on the bench and the chamber seal.' },
  die: { name: 'Graphite die', text: 'A thick-walled graphite cylinder with a polished bore. The small hole in its wall is a sight hole for temperature. Graphite conducts, stays strong when hot, and breaks if overloaded: about 100 MPa is the limit for ordinary grades.' },
  punches: { name: 'Graphite punches', text: 'Two pistons that close the bore. They must slide freely and stand out equally at both ends.' },
  foil: { name: 'Graphite foil', text: 'Flexible graphite sheet, cut into a strip to line the bore and discs for the punch faces. It stops the sample bonding to the die and evens out the current.' },
  felt: { name: 'Graphite felt', text: 'An insulating sleeve round the die. Above about 1000 °C the die loses most of its heat by glowing; the felt keeps the outside as hot as the middle.' },
  bench: { name: 'Prep bench', text: 'Where the die is lined, filled and assembled. Keep graphite dust under control.' },
  pc: { name: 'Control PC', text: 'Sets the temperature, force and time programme and plots temperature and punch travel: you watch the powder densify.' },
};
