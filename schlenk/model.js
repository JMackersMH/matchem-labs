// A Schlenk line in a fume hood: a double glass manifold (vacuum behind, inert gas in front) with four two-way taps,
// a cold trap in a dewar between the manifold and the pump, an oil bubbler on the far end of the gas tube, a nitrogen cylinder,
// and the glassware for three jobs: a reaction flask on a stirrer, a solvent flask and cannula, and a quartz ampoule
// with a torch. A teaching model: right in what connects to what. Glassware is drawn a little larger than life.
import { collector, room, gasCylinder, pipe, run, ROOM_INFO, vial, spatula, tissueBox, glovesBox, BENCH_Y as B } from '../shared/parts.js';

const S = 0.92;            // the hood's work surface
const MY = 1.62;           // manifold height
const TAPS = [-0.3, -0.1, 0.1, 0.3];
const YT = MY + 0.03;      // the height of the two manifold tubes
const ZV = -0.40, ZG = -0.32;   // the vacuum tube (behind) and the gas tube (in front)
const TX = 0.66;           // the cold trap, at the right-hand end

// a round-bottomed Schlenk flask standing with its base at the group's origin; the side arm points back (-z)
function schlenkFlask(p, id, at, { pick = id, hide = false } = {}) {
  p.group(id, { at, pick, hide });
  p.lathe(id + 'Glass', [[0, 0], [0.02, 0.003], [0.04, 0.018], [0.047, 0.045], [0.04, 0.075], [0.02, 0.095], [0.014, 0.105], [0.014, 0.16], [0.017, 0.165]], { in: id, mat: 'glass' });
  pipe(p, id + 'Arm', [0, 0.13, -0.012], [0, 0.13, -0.13], 0.005, 'glass', { in: id });
  p.cyl(id + 'ArmTap', 0.009, 0.03, { in: id, at: [0, 0.13, -0.06], rot: [0, 0, 90], mat: 'glass' });
  p.group(id + 'ArmKey', { in: id, at: [0, 0.13, -0.06] });        // turns about the barrel (x): handle across the arm = closed
  p.cyl(id + 'ArmKeyStem', 0.006, 0.05, { in: id + 'ArmKey', at: [0.006, 0, 0], rot: [0, 0, 90], mat: 'white' });
  p.rbox(id + 'ArmKeyHandle', [0.008, 0.044, 0.014], 0.003, { in: id + 'ArmKey', at: [0.034, 0, 0], mat: 'white' });
  p.sph(id + 'ArmKeyDot', 0.003, { in: id + 'ArmKey', at: [0.039, 0.016, 0], mat: 'red' });
  p.torus(id + 'ArmKeyClip', 0.008, 0.0015, { in: id, at: [-0.017, 0.13, -0.06], rot: [0, 0, 90], mat: 'steel' });
  p.lathe(id + 'Joint', [[0.0145, 0.135], [0.0165, 0.14], [0.0165, 0.16], [0.0145, 0.164]], { in: id, mat: 'leadGlass' });
}

export function buildModel() {
  const p = collector();
  room(p);

  // ---- the fume hood
  p.group('hoodBox', { pick: 'hoodBox' });
  p.rbox('hoodBase', [1.6, 0.86, 0.8], 0.01, { in: 'hoodBox', at: [0, 0.43, -0.2], mat: 'cabinet' });
  p.box('hoodKick', [1.56, 0.08, 0.76], { in: 'hoodBox', at: [0, 0.04, -0.18], mat: 'dark' });
  p.box('hoodTop', [1.62, 0.06, 0.82], { in: 'hoodBox', at: [0, S - 0.03, -0.2], mat: 'benchTop' });
  p.box('hoodBack', [1.6, 1.4, 0.03], { in: 'hoodBox', at: [0, S + 0.7, -0.585], mat: 'panelGrey' });
  p.box('hoodL', [0.04, 1.4, 0.8], { in: 'hoodBox', at: [-0.8, S + 0.7, -0.2], mat: 'panel' });
  p.box('hoodR', [0.04, 1.4, 0.8], { in: 'hoodBox', at: [0.8, S + 0.7, -0.2], mat: 'panel' });
  p.box('hoodRoof', [1.64, 0.2, 0.82], { in: 'hoodBox', at: [0, S + 1.5, -0.2], mat: 'panel' });
  p.label('hoodSign', 'FUME HOOD · KEEP SASH LOW', [0.7, 0.05], { in: 'hoodBox', at: [0, S + 1.5, 0.211], ink: '#1d3446' });
  p.group('sash', { at: [0, S + 1.2, 0.19], pick: 'sash' });
  p.box('sashGlass', [1.56, 0.4, 0.008], { in: 'sash', mat: 'ghost' });
  p.box('sashRail', [1.56, 0.04, 0.02], { in: 'sash', at: [0, -0.2, 0], mat: 'steel' });
  // the lattice
  for (const [i, x] of [[0, -0.5], [1, 0], [2, 0.5]]) p.cyl('latticeV' + i, 0.006, 1.2, { in: 'hoodBox', at: [x, S + 0.6, -0.5], mat: 'steel' });
  for (const [i, y] of [[0, 0.35], [1, 0.75], [2, 1.05]]) p.cyl('latticeH' + i, 0.006, 1.4, { in: 'hoodBox', at: [0, S + y, -0.5], rot: [0, 0, 90], mat: 'steel' });

  // ---- the manifold
  p.group('manifold', { at: [0, MY, -0.36], pick: 'manifold' });
  p.cyl('manVac', 0.013, 0.95, { in: 'manifold', at: [0, 0.03, -0.04], rot: [0, 0, 90], mat: 'glass' });
  p.cyl('manGas', 0.013, 0.95, { in: 'manifold', at: [0, 0.03, 0.04], rot: [0, 0, 90], mat: 'glass' });
  p.label('manVacTag', 'VACUUM', [0.09, 0.022], { in: 'manifold', at: [-0.4, 0.07, -0.04], ink: '#ffffff', bg: '#b02a2a' });
  p.label('manGasTag', 'N₂', [0.05, 0.022], { in: 'manifold', at: [-0.4, 0.07, 0.04], ink: '#ffffff', bg: '#1f6fb5' });
  TAPS.forEach((x, i) => {
    const id = 'tap' + (i + 1);
    p.group(id, { in: 'manifold', at: [x, 0, 0], pick: 'taps' });
    p.cyl(id + 'Barrel', 0.012, 0.11, { in: id, at: [0, 0.03, 0], rot: [90, 0, 0], mat: 'glass' });
    p.group(id + 'Key', { in: id, at: [0, 0.03, 0.065] });
    p.cyl(id + 'KeyStem', 0.008, 0.03, { in: id + 'Key', rot: [90, 0, 0], mat: 'white' });
    p.rbox(id + 'KeyWing', [0.062, 0.016, 0.01], 0.004, { in: id + 'Key', at: [0, 0, 0.02], mat: 'white' });
    p.sph(id + 'KeyDot', 0.004, { in: id + 'Key', at: [0.024, 0, 0.026], mat: 'red' });
    p.torus(id + 'KeyClip', 0.0125, 0.002, { in: id, at: [0, 0.03, -0.058], rot: [90, 0, 0], mat: 'steel' });
    p.torus(id + 'Collar', 0.0125, 0.002, { in: id, at: [0, 0.03, 0.05], rot: [90, 0, 0], mat: 'leadGlass' });
    p.cyl(id + 'Nozzle', 0.006, 0.05, { in: id, at: [0, -0.005, 0], mat: 'glass' });
    // the fittings that make it a tap and not a tube: the barbs a hose grips, the flanges of the barrel, the nut
    // that holds the key in, the two short branches up into the manifold tubes, and its number
    for (let k = 0; k < 3; k++) p.torus(id + 'Barb' + k, 0.0066, 0.0013, { in: id, at: [0, -0.012 - k * 0.008, 0], mat: 'glass' });
    for (const [k, z] of [[0, -0.052], [1, 0.045]]) p.cyl(id + 'Flange' + k, 0.0145, 0.004, { in: id, at: [0, 0.03, z], rot: [90, 0, 0], mat: 'leadGlass' });
    p.cyl(id + 'KeyNut', 0.011, 0.012, { in: id, at: [0, 0.03, -0.066], rot: [90, 0, 0], mat: 'white' });
    p.cyl(id + 'KeyWasher', 0.0125, 0.002, { in: id, at: [0, 0.03, -0.059], rot: [90, 0, 0], mat: 'rubber' });
    p.label(id + 'Tag', 'T' + (i + 1), [0.036, 0.02], { in: id, at: [0, 0.075, 0.056], ink: '#ffffff', bg: '#262b30' });
  });
  // the manifold is held to the lattice by two three-finger clamps on boss heads, as it is on a real line
  for (const [i, x] of [[0, -0.2], [1, 0.2]]) {
    const c = 'manClamp' + i;
    p.group(c, { at: [x, YT, ZV], pick: 'manifold' });
    p.rbox(c + 'Boss', [0.034, 0.04, 0.034], 0.004, { in: c, at: [0, 0.02, -0.1], mat: 'darkSteel' });
    p.cyl(c + 'BossScrew', 0.004, 0.03, { in: c, at: [0.028, 0.02, -0.1], rot: [0, 0, 90], mat: 'steel' });
    p.rbox(c + 'BossWing', [0.006, 0.02, 0.012], 0.002, { in: c, at: [0.045, 0.02, -0.1], mat: 'steel' });
    p.cyl(c + 'Rod', 0.005, 0.07, { in: c, at: [0, 0, -0.058], rot: [90, 0, 0], mat: 'steel' });
    p.rbox(c + 'Yoke', [0.02, 0.05, 0.012], 0.003, { in: c, at: [0, 0, -0.022], mat: 'darkSteel' });
    for (const [k, y] of [[0, 0.019], [1, -0.019]]) {
      p.box(c + 'Jaw' + k, [0.012, 0.006, 0.04], { in: c, at: [0, y, 0], mat: 'darkSteel' });
      p.box(c + 'JawPad' + k, [0.013, 0.003, 0.032], { in: c, at: [0, y - Math.sign(y) * 0.0045, 0.002], mat: 'rubber' });
    }
    p.cyl(c + 'Screw', 0.003, 0.04, { in: c, at: [0, 0.035, -0.022], mat: 'steel' });
    p.rbox(c + 'ScrewWing', [0.018, 0.006, 0.006], 0.002, { in: c, at: [0, 0.056, -0.022], mat: 'steel' });
  }
  // boss heads where the lattice rods cross
  for (const [i, x] of [[0, -0.5], [1, 0], [2, 0.5]]) for (const [j, y] of [[0, 0.35], [1, 0.75], [2, 1.05]]) {
    p.rbox('latticeBoss' + i + j, [0.03, 0.03, 0.03], 0.004, { in: 'hoodBox', at: [x, S + y, -0.5], mat: 'darkSteel' });
    p.cyl('latticeBossScrew' + i + j, 0.0035, 0.022, { in: 'hoodBox', at: [x, S + y, -0.478], rot: [90, 0, 0], mat: 'steel' });
  }
  for (const [i, x] of [[0, -0.5], [1, 0], [2, 0.5]]) p.cyl('latticeFoot' + i, 0.016, 0.012, { in: 'hoodBox', at: [x, S + 0.006, -0.5], mat: 'darkSteel' });
  // the ground joints at the right-hand end, each with its clip
  for (const [k, z] of [['V', ZV], ['G', ZG]]) {
    p.cyl('manJoint' + k, 0.016, 0.03, { at: [0.462, YT, z], rot: [0, 0, 90], mat: 'frost', pick: 'manifold' });
    p.torus('manJointClip' + k, 0.0175, 0.003, { at: [0.462, YT, z], rot: [0, 0, 90], mat: k === 'V' ? 'red' : 'blue', pick: 'manifold' });
  }
  // hoses from the tap nozzles to the side arms: down from the nozzle, then forward over the end of the arm
  // hoses from the tap nozzles to the side arms: each hangs from its nozzle and rides on its flask's arm
  // what carelessness leaves in the line
  for (const [k, x] of [['A', -0.1], ['D', 0.3]]) [[x, YT - 0.02, -0.36], [x, YT, ZV + 0.005], [x - 0.03, YT - 0.008, ZV], [x + 0.035, YT - 0.008, ZV]].forEach((at, i) => p.sph('linePowder' + k + i, 0.007, { at, scale: [1.6, 0.5, 1], mat: 'powder', hide: true }));
  // closed left-hand ends; the gauge head on the vacuum tube and its lead
  p.sph('manVacEnd', 0.013, { at: [-0.475, YT, ZV], mat: 'glass' });
  pipe(p, 'gaugeHead', [0.4, YT, ZV], [0.4, YT + 0.07, ZV], 0.009, 'steel', { pick: 'gauge' });
  p.rope('gaugeLead', { at: [0.4, YT + 0.07, ZV], dir: [0, 1, 0] }, { at: [0.34, YT + 0.19, -0.47], dir: [1, 0, 0] }, { r: 0.003, mat: 'cable', slack: 1.5, stiff: 0.3, seg: 8 });
  // gas in: from the regulator, through the side of the hood, a needle valve, into the front tube
  p.rope('gasLine', { at: [-0.91, 1.33, -0.75], dir: [0, 1, 0] }, { at: [-0.82, YT, ZG], dir: [-1, 0, 0] }, { r: 0.006, mat: 'hose', slack: 1.3, stiff: 0.6, seg: 14, pick: 'n2' });
  pipe(p, 'gasPipe', [-0.82, YT, ZG], [-0.475, YT, ZG], 0.006, 'steel', { pick: 'n2' });
  p.torus('gasPort', 0.012, 0.004, { at: [-0.82, YT, ZG], rot: [0, 0, 90], mat: 'rubber' });
  p.cyl('needleValve', 0.012, 0.03, { at: [-0.62, YT, ZG], rot: [0, 0, 90], mat: 'brass', pick: 'needle' });
  p.group('needleValveKnob', { at: [-0.62, YT + 0.028, ZG], pick: 'needle' });
  p.cyl('needleValveGrip', 0.014, 0.03, { in: 'needleValveKnob', mat: 'dark' });
  p.box('needleValvePointer', [0.003, 0.004, 0.014], { in: 'needleValveKnob', at: [0, 0.016, 0.007], mat: 'white' });
  p.cyl('needleValveStem', 0.004, 0.02, { at: [-0.62, YT + 0.012, ZG], mat: 'chrome', pick: 'needle' });
  // the supply regulator, inside the hood where the gas line comes through the wall
  p.group('regulator', { at: [-0.73, YT, ZG], pick: 'regulator' });
  p.cyl('regulatorBody', 0.022, 0.04, { in: 'regulator', rot: [0, 0, 90], mat: 'brass' });
  // the knob is a group whose own z is its spindle, so that turning it turns it and does not tip it over; the white
  // bar on its face goes round with it
  p.group('regulatorKnob', { in: 'regulator', at: [0, 0, 0.03] });
  p.cyl('regulatorKnobBody', 0.018, 0.03, { in: 'regulatorKnob', rot: [90, 0, 0], mat: 'dark' });
  p.cyl('regulatorDial', 0.026, 0.012, { in: 'regulator', at: [0, 0.045, 0.01], rot: [90, 0, 0], mat: 'gunmetal' });
  p.cyl('regulatorFace', 0.023, 0.002, { in: 'regulator', at: [0, 0.045, 0.0165], rot: [90, 0, 0], mat: 'white' });
  p.group('regNeedle', { in: 'regulator', at: [0, 0.045, 0.018], rot: [0, 0, 120] });
  p.box('regNeedleHand', [0.002, 0.018, 0.001], { in: 'regNeedle', at: [0, 0.009, 0], mat: 'red' });
  p.box('regulatorGrip', [0.004, 0.03, 0.004], { in: 'regulatorKnob', at: [0, 0, 0.016], mat: 'white' });
  p.label('regRead', '0.0 bar', [0.07, 0.028], { in: 'regulator', at: [0, 0.095, 0.012], ink: '#9dffb0', bg: '#0b1218', lit: true });
  // the pump's switch, on the front of the hood
  p.group('pumpSwitch', { at: [0.8, S + 0.45, 0.205], pick: 'pumpSwitch' });
  p.rbox('pumpSwitchBox', [0.07, 0.1, 0.02], 0.004, { in: 'pumpSwitch', mat: 'panelGrey' });
  p.group('pumpRocker', { in: 'pumpSwitch', at: [0, -0.02, 0.012], rot: [18, 0, 0] });
  p.rbox('pumpRockerKey', [0.026, 0.04, 0.008], 0.003, { in: 'pumpRocker', mat: 'dark' });
  p.box('pumpRockerMark', [0.01, 0.002, 0.001], { in: 'pumpRocker', at: [0, 0.012, 0.0045], mat: 'white' });
  p.cyl('pumpLampOff', 0.007, 0.004, { in: 'pumpSwitch', at: [0, 0.012, 0.011], rot: [90, 0, 0], mat: 'lampOff' });
  p.cyl('pumpLamp', 0.007, 0.005, { in: 'pumpSwitch', at: [0, 0.012, 0.011], rot: [90, 0, 0], mat: 'greenLit', hide: true });
  p.label('pumpSwitchTag', 'PUMP', [0.05, 0.018], { in: 'pumpSwitch', at: [0, 0.03, 0.0105], ink: '#1d3446' });
  // a storage flask of liquid nitrogen to fill the dewars from
  p.group('ln2', { at: [0.36, S, -0.02], pick: 'ln2' });
  p.lathe('ln2Body', [[0, 0], [0.06, 0], [0.065, 0.01], [0.065, 0.17], [0.03, 0.2], [0.025, 0.24], [0.03, 0.245]], { in: 'ln2', mat: 'steel' });
  p.torus('ln2Handle', 0.03, 0.005, { in: 'ln2', at: [0.085, 0.14, 0], rot: [90, 0, 0], mat: 'dark' });
  p.label('ln2Tag', 'LIQUID N₂', [0.08, 0.025], { in: 'ln2', at: [0, 0.09, 0.0655], bg: '#f2c81e' });
  p.label('ln2Hazard', '❄ −196 °C', [0.07, 0.02], { in: 'ln2', at: [0, 0.055, 0.0655], ink: '#ffffff', bg: '#1f6fb5' });
  p.torus('ln2Collar', 0.03, 0.006, { in: 'ln2', at: [0, 0.243, 0], mat: 'dark' });
  p.torus('ln2Band', 0.0655, 0.003, { in: 'ln2', at: [0, 0.165, 0], mat: 'gunmetal' });
  p.torus('ln2Foot', 0.058, 0.005, { in: 'ln2', at: [0, 0.004, 0], mat: 'rubber' });
  p.cyl('ln2Frost', 0.0262, 0.04, { in: 'ln2', at: [0, 0.22, 0], mat: 'frost' });
  // what you see while it is poured: a stream into the dewar and the cloud that rolls off it
  pipe(p, 'ln2Stream', [TX - 0.085, S + 0.37, ZV + 0.06], [TX - 0.01, S + 0.1, ZV + 0.01], 0.011, 'white', { hide: true });
  for (let i = 0; i < 4; i++) p.sph('vap' + i, 0.03, { at: [TX + (i - 1.5) * 0.035, S + 0.25, ZV + 0.04 + (i % 2) * 0.03], mat: 'vapour', hide: true });
  pipe(p, 'bathStream', [0.19, S + 0.27, -0.14], [0.12, S + 0.08, -0.17], 0.011, 'white', { hide: true });
  for (let i = 0; i < 3; i++) p.sph('bathVap' + i, 0.03, { at: [0.06 + i * 0.04, S + 0.12, -0.13 + (i % 2) * 0.03], mat: 'vapour', hide: true });


  // ---- the cold trap, at the pump end of the vacuum tube, and its dewar on a jack
  pipe(p, 'vacToTrap', [0.475, YT, ZV], [TX, YT, ZV], 0.013, 'glass', { pick: 'manifold' });
  p.sph('vacToTrapBend', 0.013, { at: [TX, YT, ZV], mat: 'glass' });
  p.group('trap', { at: [TX, YT - 0.1, ZV], pick: 'trap' });
  p.lathe('trapBody', [[0, -0.38], [0.025, -0.37], [0.03, -0.35], [0.03, 0.02], [0.012, 0.045], [0.012, 0.06]], { in: 'trap', mat: 'glass' });
  pipe(p, 'trapInner', [0, 0.1, 0], [0, -0.3, 0], 0.008, 'glass', { in: 'trap' });
  pipe(p, 'trapOut', [0.028, 0, 0], [0.09, 0, 0], 0.008, 'glass', { in: 'trap' });
  p.lathe('trapFrost', [[0.031, -0.33], [0.031, -0.14], [0.0305, -0.1]], { in: 'trap', mat: 'frost', hide: true });
  p.torus('trapJoint', 0.013, 0.003, { in: 'trap', at: [0, 0.05, 0], mat: 'leadGlass' });
  p.sph('trapLox', 0.02, { in: 'trap', at: [0, -0.35, 0], mat: 'blueLit', hide: true });
  // thick-walled hose from the trap's side arm, out through the side of the hood, down to the pump
  p.torus('pumpPort', 0.02, 0.005, { at: [0.82, YT - 0.1, ZV], rot: [0, 0, 90], mat: 'rubber' });
  p.group('dewar', { at: [TX, S, ZV], pick: 'dewar' });
  p.lathe('dewarBody', [[0, 0], [0.065, 0], [0.07, 0.01], [0.07, 0.23], [0.06, 0.24], [0.055, 0.24], [0.055, 0.03], [0, 0.03]], { in: 'dewar', mat: 'steel' });
  p.cyl('dewarLn2', 0.054, 0.004, { in: 'dewar', at: [0, 0.04, 0], mat: 'ln2', hide: true });
  p.torus('dewarRim', 0.0625, 0.006, { in: 'dewar', at: [0, 0.24, 0], mat: 'chrome' });
  p.torus('dewarBandA', 0.0705, 0.003, { in: 'dewar', at: [0, 0.06, 0], mat: 'gunmetal' });
  p.torus('dewarBandB', 0.0705, 0.003, { in: 'dewar', at: [0, 0.18, 0], mat: 'gunmetal' });
  for (let i = 0; i < 3; i++) p.sph('wisp' + i, 0.022, { in: 'dewar', at: [0.035 * Math.cos(i * 2.1), 0.24, 0.035 * Math.sin(i * 2.1)], mat: 'vapour', hide: true });
  p.group('jack', { at: [TX, S, ZV] });
  p.box('jackBase', [0.16, 0.006, 0.16], { in: 'jack', at: [0, 0.003, 0], mat: 'steel' });
  p.box('jackTop', [0.16, 0.008, 0.16], { in: 'jack', at: [0, 0.004, 0], mat: 'steel' });
  p.box('jackLegA', [0.2, 0.006, 0.012], { in: 'jack', at: [0, 0.004, 0.07], mat: 'steel' });
  p.cyl('jackScrew', 0.004, 0.24, { in: 'jack', at: [0.02, 0.012, 0.085], rot: [0, 0, 90], mat: 'chrome' });
  p.cyl('jackKnob', 0.014, 0.012, { in: 'jack', at: [0.14, 0.012, 0.085], rot: [0, 0, 90], mat: 'dark' });
  p.box('jackLegB', [0.2, 0.006, 0.012], { in: 'jack', at: [0, 0.004, 0.07], mat: 'steel' });
  p.group('gauge', { at: [0.22, YT + 0.2, -0.47], pick: 'gauge' });
  p.rbox('gaugeBody', [0.24, 0.12, 0.03], 0.006, { in: 'gauge', at: [0, -0.012, 0], mat: 'dark' });
  p.label('gaugeLegend', 'PIRANI   VACUUM', [0.16, 0.016], { in: 'gauge', at: [0, -0.055, 0.0156], ink: '#9aa6b0' });
  p.cyl('gaugeKey', 0.005, 0.004, { in: 'gauge', at: [0.1, -0.055, 0.016], rot: [90, 0, 0], mat: 'key' });
  p.label('gaugeRead', '1013 mbar', [0.2, 0.07], { in: 'gauge', at: [0, 0, 0.0165], ink: '#9dffb0', bg: '#0b1218', lit: true });

  // ---- the bubbler, on the far end of the gas tube
  pipe(p, 'gasToBubbler', [0.475, YT, ZG], [0.53, YT, ZG], 0.013, 'glass', { pick: 'manifold' });
  p.sph('gasToBubblerBend', 0.013, { at: [0.53, YT, ZG], mat: 'glass' });
  p.group('bubbler', { at: [0.53, 1.42, ZG], pick: 'bubbler' });
  pipe(p, 'bubblerDown', [0, YT - 1.42, 0], [0, -0.035, 0], 0.006, 'glass', { in: 'bubbler' });
  p.lathe('bubblerBody', [[0, -0.05], [0.025, -0.045], [0.03, -0.02], [0.03, 0.1], [0.008, 0.125]], { in: 'bubbler', mat: 'glass' });
  p.cyl('bubblerOil', 0.028, 0.05, { in: 'bubbler', at: [0, -0.015, 0], mat: 'oil' });
  run(p, 'bubblerVent', [[0.028, 0.08, 0], [0.06, 0.08, 0], [0.06, 0.13, 0]], 0.005, 'glass', { in: 'bubbler' });
  for (let i = 0; i < 3; i++) p.sph('bubble' + i, 0.005, { in: 'bubbler', at: [0.011, -0.034, 0.005 * (i - 1)], mat: 'white', hide: true });

  gasCylinder(p, 'n2', [-1.0, 0, -0.75], 'NITROGEN\nOXYGEN-FREE');
  p.group('pump', { at: [1.05, 0, -0.7], pick: 'pump' });
  p.rbox('pumpBody', [0.26, 0.26, 0.42], 0.02, { in: 'pump', at: [0, 0.15, 0], mat: 'gunmetal' });
  p.cyl('pumpMotor', 0.09, 0.22, { in: 'pump', at: [0, 0.18, 0.3], rot: [90, 0, 0], mat: 'blue' });
  p.cyl('pumpExhaust', 0.02, 0.12, { in: 'pump', at: [0.06, 0.34, -0.1], mat: 'dark' });
  p.cyl('pumpFan', 0.07, 0.01, { in: 'pump', at: [0, 0.18, 0.415], rot: [90, 0, 0], mat: 'dark' });
  for (let i = 0; i < 4; i++) p.box('pumpFanBlade' + i, [0.12, 0.012, 0.002], { in: 'pumpFan', at: [0, 0.006, 0], rot: [0, i * 45, 0], mat: 'steel' });
  p.cyl('pumpSight', 0.016, 0.006, { in: 'pump', at: [0.131, 0.1, -0.1], rot: [0, 0, 90], mat: 'oil' });
  p.torus('pumpHandle', 0.05, 0.006, { in: 'pump', at: [0, 0.3, -0.02], rot: [90, 0, 0], mat: 'dark' });
  p.cyl('pumpInlet', 0.016, 0.05, { in: 'pump', at: [-0.05, 0.295, 0.08], mat: 'steel' });
  p.rope('pumpHose', { at: [TX + 0.085, YT - 0.1, ZV], dir: [1, 0, 0] }, { in: 'pump', at: [-0.05, 0.32, 0.08], dir: [0, 1, 0] }, { via: [[0.83, YT - 0.1, ZV]], r: 0.012, mat: 'cable', slack: 1.12, stiff: 0.9, seg: 14, pick: 'pump' });

  // ---- route 1: the reaction flask on its stirrer
  p.group('stirrer', { at: [-0.1, S, -0.2], pick: 'stirrer' });
  p.rbox('stirrerBody', [0.17, 0.06, 0.2], 0.008, { in: 'stirrer', at: [0, 0.03, 0.02], mat: 'cream' });
  p.cyl('stirrerPlate', 0.07, 0.008, { in: 'stirrer', at: [0, 0.064, 0], mat: 'ceramic' });
  p.cyl('stirrerKnob', 0.014, 0.012, { in: 'stirrer', at: [0.04, 0.03, 0.125], rot: [90, 0, 0], mat: 'dark' });
  schlenkFlask(p, 'flask', [-0.1, S + 0.068, -0.2]);
  p.group('stirBar', { in: 'flask', at: [0, 0.008, 0] });
  p.cyl('stirBarRod', 0.004, 0.03, { in: 'stirBar', rot: [0, 0, 90], mat: 'white' });
  p.lathe('flaskSolid', [[0, 0.012], [0.012, 0.01], [0.022, 0.006]], { in: 'flask', mat: 'powder', hide: true });
  p.lathe('liquidGood', [[0, 0.004], [0.02, 0.006], [0.038, 0.02], [0.044, 0.04], [0, 0.04]], { in: 'flask', mat: 'violet', hide: true });
  p.cyl('neckSplash', 0.0128, 0.05, { in: 'flask', at: [0, 0.13, 0], mat: 'violet', hide: true });
  p.lathe('liquidBad', [[0, 0.004], [0.02, 0.006], [0.038, 0.02], [0.044, 0.04], [0, 0.04]], { in: 'flask', mat: 'straw', hide: true });
  p.cyl('flaskSeptum', 0.018, 0.018, { in: 'flask', at: [0, 0.17, 0], mat: 'red', hide: true });
  p.group('syringe', { at: [-0.3, S + 0.012, 0.0], rot: [0, 30, 90], pick: 'syringe' });
  p.cyl('syringeBarrel', 0.01, 0.09, { in: 'syringe', mat: 'glass' });
  p.cyl('syringeNeedle', 0.001, 0.1, { in: 'syringe', at: [0, -0.095, 0], mat: 'chrome' });
  p.cyl('syringePlunger', 0.004, 0.07, { in: 'syringe', at: [0, 0.075, 0], mat: 'white' });
  p.cyl('syringeThumb', 0.011, 0.003, { in: 'syringe', at: [0, 0.111, 0], mat: 'white' });
  p.cyl('syringeFlange', 0.016, 0.003, { in: 'syringe', at: [0, 0.046, 0], mat: 'glass' });
  p.cyl('syringeLiquid', 0.0085, 0.06, { in: 'syringe', at: [0, -0.01, 0], mat: 'solvent' });
  p.cyl('syringeHub', 0.004, 0.012, { in: 'syringe', at: [0, -0.05, 0], mat: 'steel' });
  for (let i = 0; i < 5; i++) p.torus('syringeMark' + i, 0.0102, 0.0005, { in: 'syringe', at: [0, -0.035 + i * 0.016, 0], mat: 'dark' });

  // ---- route 2: the solvent flask and the cannula
  schlenkFlask(p, 'donor', [0.1, S + 0.012, -0.2]);
  p.torus('donorRing', 0.04, 0.012, { at: [0.1, S + 0.012, -0.2], mat: 'card' });
  p.lathe('donorLiquid', [[0, 0.004], [0.02, 0.006], [0.038, 0.02], [0.046, 0.045], [0.041, 0.07], [0, 0.07]], { in: 'donor', mat: 'solvent' });
  p.cyl('donorSeptum', 0.018, 0.018, { in: 'donor', at: [0, 0.17, 0], mat: 'red' });
  p.label('donorTag', 'DRY THF', [0.05, 0.016], { in: 'donor', at: [0, 0.06, 0.049], ink: '#1d3446' });
  p.group('cannulaFlat', { at: [0.0, S + 0.003, 0.05], pick: 'cannula' });
  p.cyl('cannulaFlatA', 0.0015, 0.3, { in: 'cannulaFlat', rot: [0, 0, 90], mat: 'chrome' });
  p.cyl('cannulaFlatB', 0.0015, 0.08, { in: 'cannulaFlat', at: [-0.15, 0, 0.04], rot: [90, 0, 0], mat: 'chrome' });
  p.cyl('cannulaFlatC', 0.0015, 0.08, { in: 'cannulaFlat', at: [0.15, 0, 0.04], rot: [90, 0, 0], mat: 'chrome' });
  p.group('cannula', { at: [0, S + 0.33, -0.2], pick: 'cannula', hide: true });
  p.cyl('cannulaTop', 0.0015, 0.2, { in: 'cannula', rot: [0, 0, 90], mat: 'chrome' });
  p.cyl('cannulaIn', 0.0015, 0.2, { in: 'cannula', at: [0.1, -0.1, 0], mat: 'chrome' });
  p.cyl('cannulaInDeep', 0.0015, 0.09, { in: 'cannula', at: [0.1, -0.245, 0], mat: 'chrome', hide: true });
  p.cyl('cannulaOut', 0.0015, 0.16, { in: 'cannula', at: [-0.1, -0.08, 0], mat: 'chrome', hide: true });
  p.cyl('bleed', 0.001, 0.05, { at: [-0.088, S + 0.27, -0.19], rot: [0, 0, -20], mat: 'chrome', hide: true });
  p.cyl('bleedHub', 0.004, 0.012, { at: [-0.078, S + 0.297, -0.19], rot: [0, 0, -20], mat: 'green', hide: true });

  p.lathe('donorFrozen', [[0, 0.004], [0.02, 0.006], [0.038, 0.02], [0.046, 0.045], [0.041, 0.07], [0, 0.07]], { in: 'donor', mat: 'kbr', hide: true });
  p.group('bath', { at: [0.1, S, -0.2], pick: 'bath', hide: true });
  p.lathe('bathBody', [[0, 0], [0.075, 0], [0.08, 0.01], [0.08, 0.1], [0.07, 0.105], [0.064, 0.1], [0.064, 0.012], [0, 0.012]], { in: 'bath', mat: 'steel' });
  p.cyl('bathLn2', 0.063, 0.004, { in: 'bath', at: [0, 0.09, 0], mat: 'ln2', hide: true });
  p.cyl('bathWater', 0.063, 0.004, { in: 'bath', at: [0, 0.09, 0], mat: 'solvent', hide: true });
  p.group('powderFunnel', { at: [-0.1, S + 0.068 + 0.165, -0.2], hide: true });
  p.lathe('powderFunnelGlass', [[0.01, -0.03], [0.01, 0.005], [0.035, 0.045]], { in: 'powderFunnel', mat: 'glass' });

  // ---- route 3: the quartz ampoule and the torch
  p.group('rack', { at: [0.42, S, 0.12] });
  p.box('rackBase', [0.14, 0.02, 0.06], { in: 'rack', at: [0, 0.01, 0], mat: 'card' });
  p.group('ampoule', { at: [0.42, S + 0.03, 0.12], rot: [0, 0, 90], pick: 'ampoule' });
  p.lathe('ampouleTube', [[0, -0.11], [0.006, -0.108], [0.008, -0.1], [0.008, 0.11]], { in: 'ampoule', mat: 'quartz' });
  p.cyl('ampoulePowder', 0.0068, 0.03, { in: 'ampoule', at: [0, -0.09, 0], mat: 'powder', hide: true });
  p.cyl('ampouleSmear', 0.0072, 0.12, { in: 'ampoule', at: [0, 0.0, 0], mat: 'powder', hide: true });
  p.group('ampouleUp', { at: [0.3, MY - 0.2, -0.36], pick: 'ampoule', hide: true });
  p.cyl('adapter', 0.012, 0.085, { in: 'ampouleUp', at: [0, 0.1375, 0], mat: 'steel' });
  p.torus('adapterNut', 0.013, 0.004, { in: 'ampouleUp', at: [0, 0.1, 0], mat: 'dark' });
  p.group('adapterKnob', { in: 'ampouleUp', at: [0.022, 0.15, 0] });
  p.cyl('adapterKnobStem', 0.004, 0.02, { in: 'adapterKnob', rot: [0, 0, 90], mat: 'chrome' });
  p.rbox('adapterKnobHandle', [0.006, 0.03, 0.01], 0.002, { in: 'adapterKnob', at: [0.012, 0, 0], mat: 'dark' });
  p.lathe('ampouleUpTube', [[0, -0.11], [0.006, -0.108], [0.008, -0.1], [0.008, 0.11]], { in: 'ampouleUp', mat: 'quartz' });
  p.cyl('ampouleUpPowder', 0.0068, 0.03, { in: 'ampouleUp', at: [0, -0.09, 0], mat: 'powder' });
  p.cyl('ampouleUpSmear', 0.0072, 0.12, { in: 'ampouleUp', at: [0, 0.0, 0], mat: 'powder', hide: true });
  p.sph('ampouleHot', 0.011, { in: 'ampouleUp', at: [0, 0.03, 0], mat: 'hot', hide: true });
  p.group('ampouleSealed', { at: [0.42, S + 0.03, 0.12], rot: [0, 0, 90], pick: 'ampoule', hide: true });
  p.lathe('ampouleSealedTube', [[0, -0.11], [0.006, -0.108], [0.008, -0.1], [0.008, 0.015], [0.004, 0.028], [0, 0.034]], { in: 'ampouleSealed', mat: 'quartz' });
  p.sph('ampouleHole', 0.0035, { in: 'ampouleSealed', at: [0.006, 0.02, 0.003], mat: 'carbon', hide: true });
  p.cyl('ampouleSealedPowder', 0.0068, 0.03, { in: 'ampouleSealed', at: [0, -0.09, 0], mat: 'powder' });
  p.group('torch', { at: [0.62, S, 0.1], rot: [0, -30, 0], pick: 'torch' });
  p.cyl('torchCan', 0.03, 0.16, { in: 'torch', at: [0, 0.08, 0], mat: 'blue' });
  p.cyl('torchNeck', 0.008, 0.05, { in: 'torch', at: [0, 0.185, 0], mat: 'brass' });
  p.cyl('torchNozzle', 0.007, 0.07, { in: 'torch', at: [0, 0.21, 0.03], rot: [70, 0, 0], mat: 'brass' });
  p.group('torchLit', { at: [0.3, MY - 0.17, -0.2], rot: [-90, 0, 0], hide: true });
  p.cyl('torchLitNozzle', 0.007, 0.08, { in: 'torchLit', at: [0, -0.04, 0], mat: 'brass' });
  p.lathe('flame', [[0.006, 0], [0.008, 0.03], [0.004, 0.09], [0, 0.13]], { in: 'torchLit', mat: 'flame' });
  p.group('funnel', { at: [0.25, S, 0.06], pick: 'funnel' });
  p.lathe('funnelGlass', [[0.004, 0.0], [0.004, 0.12], [0.02, 0.15]], { in: 'funnel', at: [0, 0, 0], rot: [0, 0, 90], mat: 'glass' });

  // ---- the bench
  const bx = -1.75, bz = 0.1;
  vial(p, 'vial', [bx - 0.3, B, bz - 0.15]);
  spatula(p, 'spatula', [bx - 0.25, B + 0.001, bz + 0.3], 15);
  glovesBox(p, 'gloves', [bx + 0.6, B, bz - 0.12]);
  tissueBox(p, 'tissue', [bx + 0.64, B, bz + 0.26]);
  p.group('grease', { at: [bx - 0.05, B, bz + 0.2], rot: [0, 25, 0], pick: 'grease' });
  p.cyl('greaseTube', 0.012, 0.09, { in: 'grease', at: [0, 0.012, 0], rot: [0, 0, 90], mat: 'white' });
  p.cyl('greaseCap', 0.008, 0.015, { in: 'grease', at: [0.052, 0.012, 0], rot: [0, 0, 90], mat: 'red' });
  p.group('septa', { at: [bx + 0.15, B, bz + 0.05], pick: 'septa' });
  p.rbox('septaBox', [0.08, 0.02, 0.06], 0.004, { in: 'septa', at: [0, 0.01, 0], mat: 'ghost' });
  for (let i = 0; i < 6; i++) p.cyl('septaItem' + i, 0.009, 0.012, { in: 'septa', at: [-0.024 + (i % 3) * 0.024, 0.01, -0.012 + Math.floor(i / 3) * 0.024], mat: 'red' });
  p.group('specs', { at: [bx + 0.32, B, bz - 0.12], pick: 'specs' });
  p.rbox('specsL', [0.05, 0.035, 0.012], 0.006, { in: 'specs', at: [-0.03, 0.02, 0], mat: 'leadGlass' });
  p.rbox('specsR', [0.05, 0.035, 0.012], 0.006, { in: 'specs', at: [0.03, 0.02, 0], mat: 'leadGlass' });
  p.box('specsArmL', [0.004, 0.006, 0.1], { in: 'specs', at: [-0.057, 0.025, -0.05], mat: 'dark' });
  p.box('specsArmR', [0.004, 0.006, 0.1], { in: 'specs', at: [0.057, 0.025, -0.05], mat: 'dark' });
  p.rope('hoseA', { at: [-0.1, MY - 0.015, -0.36], dir: [0, -1, 0] }, { in: 'flask', at: [0, 0.13, -0.105], dir: [0, 0, -1] }, { r: 0.008, mat: 'hoseRed', slack: 1.1, stiff: 0.8, hide: true });
  p.rope('hoseB', { at: [0.1, MY - 0.015, -0.36], dir: [0, -1, 0] }, { in: 'donor', at: [0, 0.13, -0.105], dir: [0, 0, -1] }, { r: 0.008, mat: 'hoseRed', slack: 1.1, stiff: 0.8, hide: true });
  return p.parts;
}

export const POSES = {
  dewarUp: { dewarLn2: { show: true, at: [0, 0.21, 0] }, trapFrost: { show: true }, wisp0: { show: true, loop: { axis: 'y', by: 0.07, secs: 2.6 } }, wisp1: { show: true, loop: { axis: 'y', by: 0.07, secs: 2.6, phase: 0.33 } }, wisp2: { show: true, loop: { axis: 'y', by: 0.07, secs: 2.6, phase: 0.66 } }, jackKnob: { spin: 0 }, dewar: { at: [TX, S + 0.2, ZV] }, jackTop: { at: [0, 0.196, 0] }, jackLegA: { at: [0, 0.1, 0.07], rot: [0, 0, 62] }, jackLegB: { at: [0, 0.1, 0.07], rot: [0, 0, -62] } },
  dewarDown: { dewar: { at: [TX, S, ZV] }, jackTop: { at: [0, 0.004, 0] }, jackLegA: { at: [0, 0.004, 0.07], rot: [0, 0, 0] }, jackLegB: { at: [0, 0.004, 0.07], rot: [0, 0, 0] }, trapFrost: { show: false } },
  powderInLine: { linePowderA0: { show: true }, linePowderA1: { show: true }, linePowderA2: { show: true }, linePowderA3: { show: true } },
  powderInLineD: { linePowderD0: { show: true }, linePowderD1: { show: true }, linePowderD2: { show: true }, linePowderD3: { show: true } },
  'opened:slow:flask': {}, 'opened:slow:ampoule': {},
  'opened:fast:flask': { linePowderA0: { show: true }, linePowderA1: { show: true }, linePowderA2: { show: true }, linePowderA3: { show: true } },
  'opened:fast:ampoule': { linePowderD0: { show: true }, linePowderD1: { show: true }, linePowderD2: { show: true }, linePowderD3: { show: true } },
  bumpedUp: { neckSplash: { show: true } },
  holed: { ampouleHole: { show: true } },
  dewarFilled: { dewarLn2: { show: true, at: [0, 0.21, 0], secs: 1.4 }, wisp0: { show: true, loop: { axis: 'y', by: 0.07, secs: 2.6 } }, wisp1: { show: true, loop: { axis: 'y', by: 0.07, secs: 2.6, phase: 0.33 } }, wisp2: { show: true, loop: { axis: 'y', by: 0.07, secs: 2.6, phase: 0.66 } } },
  pumpRunning: { pumpLamp: { show: true }, pumpRocker: { rot: [-18, 0, 0] }, pumpFan: { spin: ['y', 6] } },
  pumpStopped: { pumpLamp: { show: false }, pumpRocker: { rot: [18, 0, 0] }, pumpFan: { spin: 0 } },
  supplyOn: { regNeedle: { rot: [0, 0, -40] }, regulatorKnob: { rot: [0, 0, -120] } },      // clockwise, seen from the front, raises the pressure
  crackF1: { flaskArmKey: { rot: [30, 0, 0] } }, crackF2: { flaskArmKey: { rot: [60, 0, 0] } }, crackF3: { flaskArmKey: { rot: [90, 0, 0] } },
  crackD1: { adapterKnob: { rot: [30, 0, 0] } }, crackD2: { adapterKnob: { rot: [60, 0, 0] } }, crackD3: { adapterKnob: { rot: [90, 0, 0] } },
  donorTapOpen: { donorArmKey: { rot: [90, 0, 0] } },
  donorTapShut: { donorArmKey: { rot: [0, 0, 0] } },
  flaskTapOpen: { flaskArmKey: { rot: [90, 0, 0] } },
  'trap:pumpFirst': {},
  'trap:ln2First': { trapLox: { show: true } },
  septumOff: { flaskSeptum: { show: false } },
  donorOn: { hoseB: { show: true }, donorArmKey: { rot: [90, 0, 0] } },
  'donorTap:closed': { donorArmKey: { rot: [0, 0, 0] } },
  'donorTap:open': { donorArmKey: { rot: [90, 0, 0] } },
  vacB: { tap3Key: { rot: [0, 0, 60] } },
  gasB: { tap3Key: { rot: [0, 0, -60] } },
  frozen: { bath: { show: true }, bathLn2: { show: true }, bathWater: { show: false }, donorRing: { show: false }, donorLiquid: { show: false }, donorFrozen: { show: true } },
  thawing: { bath: { show: true }, bathLn2: { show: false }, bathWater: { show: true }, donorRing: { show: false }, donorLiquid: { show: true }, donorFrozen: { show: false } },
  bathAway: { bath: { show: false }, donorRing: { show: true }, donorLiquid: { show: true }, donorFrozen: { show: false } },
  solution: { hoseA: { show: true }, flaskSeptum: { show: true }, liquidGood: { show: true } },
  stripped: { liquidGood: { show: false }, flaskSolid: { show: true } },
  stopperOff: { flaskArmKey: { rot: [90, 0, 0] }, hoseA: { show: true }, flaskSeptum: { show: false }, powderFunnel: { show: true }, tap2Key: { rot: [0, 0, -60] } },
  stopperOn: { flaskArmKey: { rot: [90, 0, 0] }, hoseA: { show: true }, flaskSeptum: { show: true }, powderFunnel: { show: false }, flaskSolid: { show: true }, tap2Key: { rot: [0, 0, -60] } },
  lox: { trapLox: { show: true } },
  'flow:steady': { needleValveKnob: { rot: [0, 90, 0] }, bubble0: { show: true, loop: { axis: 'y', by: 0.034, secs: 0.9 } } },
  'flow:fast': { needleValveKnob: { rot: [0, 200, 0] }, bubble0: { show: true, loop: { axis: 'y', by: 0.034, secs: 0.3 } }, bubble1: { show: true, loop: { axis: 'y', by: 0.034, secs: 0.3, phase: 0.33 } }, bubble2: { show: true, loop: { axis: 'y', by: 0.034, secs: 0.3, phase: 0.66 } } },
  'flow:none': {},
  flaskOn: { flaskSolid: { show: true }, hoseA: { show: true }, flaskSeptum: { show: true } },
  vacA: { tap2Key: { rot: [0, 0, 60] } },
  gasA: { tap2Key: { rot: [0, 0, -60] } },
  'liquid:good': { liquidGood: { show: true }, flaskSolid: { show: false } },
  'liquid:bad': { liquidBad: { show: true }, flaskSolid: { show: false } },
  bothOn: { flaskArmKey: { rot: [90, 0, 0] }, donorArmKey: { rot: [90, 0, 0] }, hoseA: { show: true }, hoseB: { show: true }, flaskSeptum: { show: true }, tap2Key: { rot: [0, 0, -60] }, tap3Key: { rot: [0, 0, -60] } },
  cannulaIn: { cannulaFlat: { show: false }, cannula: { show: true } },
  cannulaThrough: { cannulaOut: { show: true } },
  bleedIn: { bleed: { show: true }, bleedHub: { show: true } },
  cannulaDown: { cannulaInDeep: { show: true } },
  transferred: { liquidGood: { show: false }, liquidBad: { show: false } },
  'neck:funnel': { ampoulePowder: { show: true } },
  'neck:pour': { ampoulePowder: { show: true }, ampouleSmear: { show: true } },
  'ampouleOn:funnel': { ampoule: { show: false }, ampouleUp: { show: true } },
  'ampouleOn:pour': { ampoule: { show: false }, ampouleUp: { show: true }, ampouleUpSmear: { show: true } },
  vacD: { tap4Key: { rot: [0, 0, 60] } },
  flameOn: { torch: { show: false }, torchLit: { show: true }, ampouleHot: { show: true } },
  sealedOff: { ampouleUp: { show: false }, ampoule: { show: false }, ampouleSealed: { show: true }, torchLit: { show: false }, torch: { show: true } },
};

export const VIEWS = {
  overview: { eye: [0.6, 1.8, 3.6], look: [-0.2, 1.2, 0] },
  hood: { eye: [0.1, 1.55, 1.9], look: [0, 1.3, -0.3] },
  manifold: { eye: [0.05, 1.72, 0.85], look: [0.05, 1.62, -0.36] },
  trap: { eye: [0.35, 1.5, 0.75], look: [0.64, 1.3, -0.38] },
  bubbler: { eye: [0.3, 1.6, 0.55], look: [0.56, 1.48, -0.34] },
  donor: { eye: [0.15, 1.3, 0.6], look: [0.1, 1.1, -0.24] },
  flask: { eye: [-0.05, 1.3, 0.6], look: [-0.1, 1.12, -0.22] },
  flasks: { eye: [0.0, 1.4, 0.75], look: [0.0, 1.15, -0.22] },
  ampoule: { eye: [0.55, 1.5, 0.6], look: [0.32, 1.38, -0.3] },
  tray: { eye: [0.42, 1.25, 0.7], look: [0.42, 0.96, 0.1] },
  work: { eye: [0.05, 1.52, 1.15], look: [0.08, 1.36, -0.3] },
  line: { eye: [0, 1.72, 1.05], look: [0, 1.55, -0.36] },
  start: { eye: [0.3, 1.62, 1.3], look: [0.5, 1.4, -0.3] },
  bench: { eye: [-1.9, 1.3, 0.95], look: [-1.85, 0.96, 0.15] },
  pc: { eye: [1.42, 1.3, 1.25], look: [1.62, 1.08, 0.15] },
};

export const INFO = {
  ...ROOM_INFO,
  hoodBox: { name: 'Fume hood', text: 'The line lives in a hood: solvents, the pump exhaust, and anything that goes wrong are behind the sash.' },
  sash: { name: 'Sash', text: 'Kept as low as you can work with. It is also your blast shield.' },
  manifold: { name: 'Double manifold', text: 'Two glass tubes. The back one is connected through the cold trap to the vacuum pump; the front one carries inert gas and ends in the bubbler.' },
  taps: { name: 'Two-way taps', text: 'Each tap connects its hose to the vacuum, to the gas, or to neither, by turning the key. It must never connect both at once: that pumps the gas supply straight into the trap.' },
  trap: { name: 'Cold trap', text: 'Sits between the manifold and the pump. Cooled in liquid nitrogen, it freezes solvent vapour before it reaches the pump oil. At that temperature it will also condense oxygen from air, as a pale blue liquid that explodes in contact with organics.' },
  dewar: { name: 'Dewar', text: 'Liquid nitrogen, at −196 °C, raised round the trap on a lab jack only once the trap is under vacuum.' },
  gauge: { name: 'Vacuum gauge', text: 'A good line with an oil pump reaches about 0.01–0.1 mbar. If it does not, there is a leak: find it before you trust the line.' },
  bubbler: { name: 'Oil bubbler', text: 'The gas outlet. Gas leaving through the oil shows the flow and keeps the line a touch above atmospheric pressure; the oil stops air diffusing back. It is also the pressure relief for the whole line.' },
  needle: { name: 'Needle valve', text: 'Sets how fast gas flows into the manifold. A quarter turn at a time.' },
  regulator: { name: 'Regulator', text: 'Brings the supply down to a fraction of a bar. Glass is not a pressure vessel.' },
  pumpSwitch: { name: 'Pump switch', text: 'The pump lives under the hood; its switch is here.' },
  ln2: { name: 'Liquid nitrogen flask', text: 'A storage dewar to fill the working dewars from. Pour slowly: it boils violently on warm metal. Face shield and thermal gloves.' },
  n2: { name: 'Inert gas', text: 'Nitrogen (or argon, for chemistry that reacts with nitrogen). The regulator is set to a fraction of a bar: glass is not a pressure vessel.' },
  pump: { name: 'Rotary vane pump', text: 'Pulls the vacuum. Its oil is ruined by solvent vapour, which is what the trap is for.' },
  stirrer: { name: 'Magnetic stirrer', text: 'Spins the stir bar in the flask.' },
  flask: { name: 'Schlenk flask', text: 'A flask with a side arm and tap, so it can be evacuated and filled with gas through the hose while the neck is closed by a stopper or septum.' },
  syringe: { name: 'Syringe', text: 'For adding small volumes through a septum. Flushed with inert gas three times before use.' },
  donor: { name: 'Solvent flask', text: 'Dry, degassed solvent stored under nitrogen behind a septum.' },
  bath: { name: 'Bath', text: 'A small dewar of liquid nitrogen to freeze the flask, swapped for a bowl of tepid water to thaw it.' },
  cannula: { name: 'Cannula', text: 'A long double-tipped steel needle. Gas pressure pushes liquid from one flask to another through it without either being opened.' },
  ampoule: { name: 'Quartz tube', text: 'Fused silica, closed at one end. It softens only above about 1600 °C, so it needs a hydrogen–oxygen or oxy-gas torch, and it survives being quenched.' },
  torch: { name: 'Torch', text: 'For sealing glass. An oxy-gas flame for quartz. No solvents or other flammables in the hood while it is lit.' },
  funnel: { name: 'Long-stem funnel', text: 'Delivers powder to the bottom of the tube and keeps the neck clean.' },
  vial: { name: 'Solid reagent', text: 'An air-sensitive solid.' },
  spatula: { name: 'Spatula', text: 'For solids.' },
  gloves: { name: 'Gloves', text: 'Nitrile for chemistry; thermal gloves and a face shield for liquid nitrogen.' },
  tissue: { name: 'Wipes', text: 'For joints and spills.' },
  grease: { name: 'Vacuum grease', text: 'A thin, even band on a ground-glass joint, turned until it is clear with no streaks. Too much ends up in the reaction.' },
  septa: { name: 'Rubber septa', text: 'Self-sealing stoppers for needles. Each puncture is a small leak: replace tired ones.' },
  specs: { name: 'Didymium glasses', text: 'Filter the bright sodium flare from hot glass so you can see what the glass is doing. For quartz, darker welding shades.' },
  bench: { name: 'Bench', text: 'Greasing and weighing happen here.' },
  pc: { name: 'Lab PC', text: 'Here it stands in for your notebook: it plots what the gauge and the bubbler are telling you.' },
};
