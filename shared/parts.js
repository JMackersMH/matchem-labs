// Models are plain data: a flat list of named parts (boxes, cylinders, spheres, toruses, groups), each with a parent,
// a place, a turn and a material name. The three.js page and the Godot app both build the same model from this list
// (tools/export_labs.mjs writes it to JSON), so nothing here imports an engine.
//
// Units are metres, y is up, the reader stands at +z looking toward -z. Turns are degrees, applied X then Y then Z.
// A cylinder stands along y. A torus lies flat (its axis is y).

// One palette for every lab. The first colours are the board's own (from the native XR lab's ui.gd).
export const UI = {
  ink: '#E8ECF4', dim: '#8C95AB', panel: '#10172A', head: '#151C2E', warn: '#E8801A', open: '#C9D1E2',
  gold: '#42B8FF', btn: '#1B2338', btnHot: '#0F3349', btnOff: '#151C2E', bad: '#E8801A', rule: '#2A3350', action: '#007DB8', off: '#6B7794',
};
// the same roles on the design system's light surface, for a headset board that reads like paper
export const UI_LIGHT = {
  ink: '#1E1C19', dim: '#6E685E', panel: '#FBFAF7', head: '#EFEBE3', warn: '#B45F0A', open: '#3A362F',
  gold: '#007DB8', btn: '#FFFFFF', btnHot: '#E1F1FC', btnOff: '#EFEBE3', bad: '#B45F0A', rule: '#CFC9BE', action: '#007DB8', off: '#8F897E',
};

// Two boxes whose faces lie in exactly the same plane flicker where they overlap: the graphics card cannot tell
// which is in front. This finds every such pair among the boxes that are not turned (nor inside anything turned
// or scaled), and draws the smaller box's face in by a fraction of a millimetre. Returns how many faces it moved.
export function coplanar(parts) {
  const by = new Map(parts.map((p) => [p.id, p]));
  const boxes = [];
  for (const p of parts) {
    if (p.shape !== 'box' && p.shape !== 'rbox') continue;
    let at = [...(p.at || [0, 0, 0])], skip = !!(p.rot && p.rot.some((v) => v)) || p.scale != null, q = by.get(p.in);
    while (q && !skip) { if ((q.rot && q.rot.some((v) => v)) || q.scale != null) skip = true; at = at.map((v, i) => v + (q.at || [0, 0, 0])[i]); q = by.get(q.in); }
    if (skip) continue;
    boxes.push({ p, min: at.map((v, i) => v - p.size[i] / 2), max: at.map((v, i) => v + p.size[i] / 2) });
  }
  const out = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    for (let ax = 0; ax < 3; ax++) {
      const o = [0, 1, 2].filter((k) => k !== ax);
      if (Math.min(a.max[o[0]], b.max[o[0]]) - Math.max(a.min[o[0]], b.min[o[0]]) < 0.003) continue;
      if (Math.min(a.max[o[1]], b.max[o[1]]) - Math.max(a.min[o[1]], b.min[o[1]]) < 0.003) continue;
      for (const side of ['max', 'min']) if (Math.abs(a[side][ax] - b[side][ax]) < 0.0002) out.push({ a: a.p, b: b.p, ax, side });
    }
  }
  return out;
}
export function deflicker(parts) {
  let moved = 0;
  const vol = (p) => p.size[0] * p.size[1] * p.size[2];
  for (let pass = 0; pass < 4; pass++) {
    const pairs = coplanar(parts);
    if (!pairs.length) break;
    const done = new Set();
    for (const { a, b, ax, side } of pairs) {
      const p = vol(a) <= vol(b) ? a : b;                 // the smaller one gives way
      const key = p.id + ax + side;
      if (done.has(key)) continue;
      done.add(key);
      const e = 0.0005 + 0.0002 * ((moved + pass) % 4);   // not always by the same amount, or two would meet again
      p.size = [...p.size];
      p.at = [...(p.at || [0, 0, 0])];
      if (p.size[ax] < 0.004) p.at[ax] += side === 'max' ? e : -e;      // a thin strip or plate stands proud instead
      else { p.size[ax] -= e; p.at[ax] += side === 'max' ? -e / 2 : e / 2; }
      moved++;
    }
  }
  return moved;
}

export const MATS = {
  floor: { color: '#59626b', rough: 0.55, coat: 0.25 },
  wall: { color: '#c9d1d6', rough: 0.95 },
  benchTop: { color: '#2c3338', rough: 0.4, coat: 0.5 },
  cabinet: { color: '#e4e7ea', rough: 0.5, coat: 0.3 },
  desk: { color: '#b89b74', rough: 0.5, coat: 0.3 },
  panel: { color: '#eceff1', rough: 0.45, coat: 0.35 },
  panelGrey: { color: '#aeb6bc', rough: 0.45, coat: 0.3 },
  inside: { color: '#8f999f', rough: 0.7 },
  dark: { color: '#262b30', rough: 0.45, coat: 0.35 },
  black: { color: '#111315', rough: 0.5 },
  steel: { color: '#b9c0c6', rough: 0.35, metal: 0.8, env: 1.5 },
  darkSteel: { color: '#5d666e', rough: 0.45, metal: 0.7, env: 1.5 },
  chrome: { color: '#e6eaee', rough: 0.15, metal: 1.0, env: 1.5 },
  brass: { color: '#c9a24a', rough: 0.35, metal: 0.9, env: 1.5 },
  copper: { color: '#c9764a', rough: 0.4, metal: 0.9, env: 1.5 },
  gold: { color: '#e2c15a', rough: 0.3, metal: 1.0, env: 1.5 },
  blue: { color: '#1f6fb5', rough: 0.35, coat: 0.6 },
  navy: { color: '#1d3446', rough: 0.4, coat: 0.5 },
  teal: { color: '#1d8f8a', rough: 0.5 },
  orange: { color: '#e08a2c', rough: 0.5 },
  red: { color: '#c8372d', rough: 0.5 },
  green: { color: '#2fbf5b', rough: 0.5 },
  yellow: { color: '#ffc233', rough: 0.5 },
  white: { color: '#f4f6f7', rough: 0.45, coat: 0.3 },
  rubber: { color: '#1b1d1f', rough: 0.9 },
  agate: { color: '#d9d2c4', rough: 0.25 },
  silicon: { color: '#3b4250', rough: 0.1, metal: 0.9, env: 1.5 },
  carbon: { color: '#16181a', rough: 0.8 },
  plastic: { color: '#dfe7ea', rough: 0.4, opacity: 0.75, glassy: true },
  quartz: { color: '#e8f4fa', rough: 0.05, opacity: 0.45, glassy: true },
  glass: { color: '#cfe6f2', rough: 0.05, opacity: 0.34, glassy: true },
  leadGlass: { color: '#b7cbb2', rough: 0.08, opacity: 0.3, glassy: true },
  ghost: { color: '#dfe7ea', rough: 0.3, opacity: 0.16, glassy: true },
  vapour: { color: '#ffffff', rough: 1, opacity: 0.32 },
  frost: { color: '#eef6fb', rough: 1, opacity: 0.72 },
  violet: { color: '#6a2fb5', rough: 0.2, opacity: 0.82, glassy: true },
  straw: { color: '#d8cf9a', rough: 0.2, opacity: 0.6, glassy: true },
  oil: { color: '#c9a13a', rough: 0.2, opacity: 0.75, glassy: true },
  powder: { color: '#6e5a4a', rough: 1.0 },
  powderCoarse: { color: '#4f4036', rough: 1.0 },
  wax: { color: '#8a3b2b', rough: 0.6 },
  varnish: { color: '#b5651d', rough: 0.3 },
  tape: { color: '#c98a1a', rough: 0.4, opacity: 0.8 },
  screen: { color: '#0b1218', rough: 0.4, glow: '#0b1218' },
  beam: { color: '#ff5a36', glow: '#ff5a36', opacity: 0.75 },
  ebeam: { color: '#5ad1ff', glow: '#5ad1ff', opacity: 0.7 },
  lampOff: { color: '#4a4f54', rough: 0.4 },
  amberLit: { color: '#ffb020', glow: '#ffb020' },
  redLit: { color: '#ff3b2f', glow: '#ff3b2f' },
  greenLit: { color: '#39e06b', glow: '#39e06b' },
  blueLit: { color: '#4aa8ff', glow: '#4aa8ff' },
  helium: { color: '#7fd0ff', rough: 0.2, opacity: 0.22, glassy: true },
  coil: { color: '#c9764a', rough: 0.4, metal: 0.6, opacity: 0.4 },
  shell: { color: '#dfe3e6', rough: 0.5, opacity: 0.4 },
  whiteLit: { color: '#ffffff', glow: '#fff6e0' },
  paper: { color: '#f2efe6', rough: 0.95 },
  card: { color: '#b08d5f', rough: 0.9 },
  cream: { color: '#e9e2d0', rough: 0.45, coat: 0.4 },
  aluminium: { color: '#cfd3d6', rough: 0.45, metal: 0.7, env: 1.5 },
  gunmetal: { color: '#3a4046', rough: 0.4, metal: 0.8, env: 1.5 },
  nitrile: { color: '#3d6fd1', rough: 0.7 },
  sharps: { color: '#f2c81e', rough: 0.5 },
  hose: { color: '#2b62b8', rough: 0.45, coat: 0.3 },
  hoseRed: { color: '#b8372b', rough: 0.45, coat: 0.3 },
  cable: { color: '#2a2d31', rough: 0.55, coat: 0.2 },
  amber: { color: '#7a4a14', rough: 0.15, opacity: 0.72, glassy: true },
  tank: { color: '#6b6f73', rough: 0.5, metal: 0.5 },
  tankTop: { color: '#6a4a2b', rough: 0.5, metal: 0.3 },
  ceramic: { color: '#f4f1ea', rough: 0.2, coat: 0.8 },
  skirting: { color: '#9aa3a9', rough: 0.8 },
  key: { color: '#34393e', rough: 0.7 },
  graphite: { color: '#2b2d30', rough: 0.55, metal: 0.2 },
  hot: { color: '#ff7a1a', glow: '#ff5a10' },
  flame: { color: '#7fc8ff', glow: '#5ab0ff', opacity: 0.7 },
  laser: { color: '#3dff6a', glow: '#3dff6a', opacity: 0.8 },
  solvent: { color: '#cfe6f2', rough: 0.1, opacity: 0.5, glassy: true },
  ln2: { color: '#e8f6ff', rough: 0.2, opacity: 0.6, glassy: true },
  kbr: { color: '#f7f7f2', rough: 0.4 },
  alu: { color: '#d9dcdf', rough: 0.3, metal: 0.9, env: 1.5 },
};

// A small collector so a model reads as a list of lines: p.box('id', [w, h, d], { in: 'parent', at: [x, y, z] }).
export function collector() {
  const parts = [];
  const add = (o) => { parts.push(o); return o.id; };
  return {
    parts,
    group: (id, o = {}) => add({ id, shape: 'group', ...o }),
    box: (id, size, o = {}) => add({ id, shape: 'box', size, ...o }),
    cyl: (id, r, h, o = {}) => add({ id, shape: 'cyl', r, h, ...o }),
    sph: (id, r, o = {}) => add({ id, shape: 'sphere', r, ...o }),
    torus: (id, r, tube, o = {}) => add({ id, shape: 'torus', r, tube, ...o }),
    // a profile of [radius, height] points turned about y: bowls, bottles, flasks, knobs
    lathe: (id, profile, o = {}) => add({ id, shape: 'lathe', profile, ...o }),
    // a box with rounded edges: casings, mice, lids
    rbox: (id, size, radius, o = {}) => add({ id, shape: 'rbox', size, radius, ...o }),
    // flat text facing +z: panel legends, stickers, displays. ink and bg are colours; lit makes it a glowing display
    label: (id, text, size, o = {}) => add({ id, shape: 'label', text, size, ink: '#15191d', ...o }),
    // a hose or cable that hangs and moves (shared/rope.js). a and b are its ends: { at: [x, y, z], in?: a part the
    // end rides on, dir?: the way the hose leaves that end }. via: points it is tied to on the way. slack is its
    // length over the straight distance; stiff (0 to 1) is how hard it is to fold.
    rope: (id, a, b, o = {}) => add({ id, shape: 'rope', a, b, r: 0.008, mat: 'cable', slack: 1.12, stiff: 0.5, ...o }),
  };
}

export const BENCH_Y = 0.92;   // the prep bench's top surface
export const DESK_Y = 0.755;   // the PC desk's top surface
export const BENCH_X = -1.75;
export const DESK_X = 1.62;

// The room every lab shares: floor, two walls, an island prep bench on the left with cupboards and a service spine
// (sockets, a reagent shelf), and the instrument PC on the right. The monitor's face is the part called 'screen':
// the page draws the live data on it.
export function room(p, { benchX = BENCH_X, deskX = DESK_X, deskZ = 0.25 } = {}) {
  p.box('floor', [9, 0.02, 7], { at: [0, -0.01, 0.6], mat: 'floor' });
  p.box('wall', [9, 3, 0.05], { at: [0, 1.5, -1.7], mat: 'wall' });
  p.box('wallLeft', [0.05, 3, 7], { at: [-3.05, 1.5, 0.6], mat: 'wall' });
  p.box('skirting', [9, 0.1, 0.02], { at: [0, 0.05, -1.665], mat: 'skirting' });
  p.box('skirtingLeft', [0.02, 0.1, 7], { at: [-3.015, 0.05, 0.6], mat: 'skirting' });
  for (let i = 0; i < 5; i++) p.box('floorSeam' + i, [9, 0.001, 0.006], { at: [0, 0.0006, -1.2 + i * 1.2], mat: 'skirting' });

  // ---- the room's finish: what makes it a lab and not a box. Wall panels with their joints, a coved floor edge,
  // a walkway line, a door, a vent, and the things every lab has on the wall.
  for (let i = 0; i < 7; i++) p.box('roomWallJoint' + i, [0.008, 2.9, 0.003], { at: [-2.4 + i * 1.2, 1.55, -1.6735], mat: 'panelGrey' });
  for (let i = 0; i < 5; i++) p.box('roomWallJointLeft' + i, [0.003, 2.9, 0.008], { at: [-3.0235, 1.55, -0.6 + i * 1.2], mat: 'panelGrey' });
  p.box('roomWallCap', [9, 0.012, 0.004], { at: [0, 2.2, -1.673], mat: 'panelGrey' });
  p.box('roomWallCapLeft', [0.004, 0.012, 7], { at: [-3.023, 2.2, 0.6], mat: 'panelGrey' });
  p.cyl('roomCove', 0.045, 9, { at: [0, 0, -1.675], rot: [0, 0, 90], mat: 'skirting' });
  p.cyl('roomCoveLeft', 0.045, 7, { at: [-3.025, 0, 0.6], rot: [90, 0, 0], mat: 'skirting' });
  p.box('roomWalkLine', [7.2, 0.001, 0.05], { at: [0.7, 0.0012, 1.5], mat: 'yellow' });
  p.box('roomWalkLineLeft', [0.05, 0.001, 2.45], { at: [-2.9, 0.0012, 2.7], mat: 'yellow' });
  // the door, in the left wall beyond the walkway
  p.group('roomDoor', { at: [-3.02, 0, 2.9], rot: [0, 90, 0] });
  p.box('roomDoorFrame', [1.06, 2.12, 0.03], { in: 'roomDoor', at: [0, 1.06, 0], mat: 'darkSteel' });
  p.box('roomDoorLeaf', [0.94, 2.04, 0.04], { in: 'roomDoor', at: [0, 1.03, 0.004], mat: 'panel' });
  p.box('roomDoorKick', [0.94, 0.22, 0.004], { in: 'roomDoor', at: [0, 0.12, 0.027], mat: 'steel' });
  p.box('roomDoorGlass', [0.18, 0.6, 0.006], { in: 'roomDoor', at: [0.27, 1.5, 0.024], mat: 'navy' });
  p.rbox('roomDoorPlate', [0.05, 0.2, 0.008], 0.003, { in: 'roomDoor', at: [-0.38, 1.02, 0.027], mat: 'steel' });
  p.cyl('roomDoorHandleStem', 0.009, 0.05, { in: 'roomDoor', at: [-0.38, 1.04, 0.05], rot: [90, 0, 0], mat: 'chrome' });
  p.cyl('roomDoorHandle', 0.009, 0.13, { in: 'roomDoor', at: [-0.325, 1.04, 0.072], rot: [0, 0, 90], mat: 'chrome' });
  p.label('roomDoorSign', 'LAB COATS AND EYE PROTECTION BEYOND THIS POINT', [0.5, 0.07], { in: 'roomDoor', at: [-0.1, 1.72, 0.027], ink: '#ffffff', bg: '#1f6fb5' });
  p.box('roomDoorCloser', [0.3, 0.05, 0.05], { in: 'roomDoor', at: [0.25, 2.02, 0.05], mat: 'steel' });
  // a low extract grille and, by the door, what you reach for in a hurry
  p.group('roomVent', { at: [-3.02, 0.32, 0.9], rot: [0, 90, 0] });
  p.box('roomVentFrame', [0.62, 0.34, 0.012], { in: 'roomVent', mat: 'panel' });
  for (let i = 0; i < 9; i++) p.box('roomVentSlat' + i, [0.56, 0.012, 0.016], { in: 'roomVent', at: [0, -0.13 + i * 0.0325, 0.006], rot: [28, 0, 0], mat: 'panelGrey' });
  p.group('roomWallKit', { at: [-3.02, 0, 1.9], rot: [0, 90, 0] });
  p.rbox('roomFirstAid', [0.3, 0.24, 0.1], 0.01, { in: 'roomWallKit', at: [0, 1.5, 0.05], mat: 'green' });
  p.label('roomFirstAidLabel', '+  FIRST AID', [0.24, 0.07], { in: 'roomWallKit', at: [0, 1.5, 0.101], ink: '#ffffff' });
  p.cyl('roomExtinguisher', 0.065, 0.42, { in: 'roomWallKit', at: [0.5, 0.75, 0.08], mat: 'red' });
  p.sph('roomExtinguisherTop', 0.065, { in: 'roomWallKit', at: [0.5, 0.96, 0.08], scale: [1, 0.6, 1], mat: 'red' });
  p.cyl('roomExtinguisherNeck', 0.02, 0.06, { in: 'roomWallKit', at: [0.5, 1.02, 0.08], mat: 'steel' });
  p.box('roomExtinguisherLever', [0.03, 0.02, 0.12], { in: 'roomWallKit', at: [0.5, 1.06, 0.1], mat: 'black' });
  p.cyl('roomExtinguisherHose', 0.012, 0.3, { in: 'roomWallKit', at: [0.575, 0.86, 0.08], mat: 'rubber' });
  p.label('roomExtinguisherLabel', 'CO₂', [0.09, 0.07], { in: 'roomWallKit', at: [0.5, 0.78, 0.1455], ink: '#ffffff' });
  p.box('roomExtinguisherBracket', [0.16, 0.05, 0.02], { in: 'roomWallKit', at: [0.5, 0.86, 0.01], mat: 'darkSteel' });
  p.label('roomExtinguisherSign', 'FIRE EXTINGUISHER', [0.26, 0.08], { in: 'roomWallKit', at: [0.5, 1.4, 0.004], ink: '#ffffff', bg: '#b02a2a' });
  p.rbox('roomEyewash', [0.2, 0.3, 0.09], 0.01, { in: 'roomWallKit', at: [-0.45, 1.35, 0.045], mat: 'white' });
  p.label('roomEyewashLabel', 'EYE WASH', [0.17, 0.05], { in: 'roomWallKit', at: [-0.45, 1.44, 0.0905], ink: '#ffffff', bg: '#2a8f4f' });
  for (const [i, dx] of [[0, -0.045], [1, 0.045]]) p.cyl('roomEyewashBottle' + i, 0.03, 0.15, { in: 'roomWallKit', at: [-0.45 + dx, 1.29, 0.1], mat: 'plastic' });

  // service trunking along the back wall with its sockets, a clock, and the board every lab writes on
  p.box('roomTrunk', [7.4, 0.09, 0.045], { at: [0.7, 1.12, -1.652], mat: 'white' });
  p.box('roomTrunkLine', [7.4, 0.003, 0.002], { at: [0.7, 1.12, -1.629], mat: 'panelGrey' });
  for (let i = 0; i < 6; i++) {
    const x = -2.3 + i * 1.2;
    p.rbox('roomTrunkSocket' + i, [0.15, 0.075, 0.01], 0.004, { at: [x, 1.12, -1.627], mat: 'white' });
    for (const [j, dx] of [[0, -0.037], [1, 0.037]]) p.box('roomTrunkHoles' + i + j, [0.03, 0.026, 0.002], { at: [x + dx, 1.113, -1.6215], mat: 'key' });
  }
  p.group('roomClock', { at: [-2.5, 2.45, -1.672] });
  p.cyl('roomClockFace', 0.15, 0.02, { in: 'roomClock', rot: [90, 0, 0], mat: 'white' });
  p.torus('roomClockRim', 0.15, 0.01, { in: 'roomClock', at: [0, 0, 0.01], rot: [90, 0, 0], mat: 'dark' });
  for (let k = 0; k < 12; k++) p.box('roomClockTick' + k, [0.006, 0.02, 0.002], { in: 'roomClock', at: [0.125 * Math.sin(k * Math.PI / 6), 0.125 * Math.cos(k * Math.PI / 6), 0.011], rot: [0, 0, -k * 30], mat: 'dark' });
  p.box('roomClockHour', [0.008, 0.07, 0.002], { in: 'roomClock', at: [0.03, 0.018, 0.012], rot: [0, 0, -60], mat: 'dark' });
  p.box('roomClockMinute', [0.005, 0.11, 0.002], { in: 'roomClock', at: [-0.027, 0.047, 0.013], rot: [0, 0, 30], mat: 'dark' });
  // the piped gases: a panel on the back wall with a regulator and an isolating valve for each, fed from above
  p.group('roomGas', { at: [-0.62, 1.55, -1.672] });
  p.rbox('roomGasPlate', [0.56, 0.44, 0.012], 0.008, { in: 'roomGas', mat: 'steel' });
  for (const [k, x, name, c] of [[0, -0.14, 'N₂', 'yellow'], [1, 0.14, 'Ar', 'blue']]) {
    p.cyl('roomGasDrop' + k, 0.008, 1.2, { in: 'roomGas', at: [x, 0.78, 0.02], mat: 'copper' });
    for (const [j, y] of [[0, 0.5], [1, 1.1]]) p.box('roomGasClip' + k + j, [0.03, 0.012, 0.03], { in: 'roomGas', at: [x, y, 0.014], mat: 'steel' });
    p.rbox('roomGasValve' + k, [0.04, 0.04, 0.035], 0.006, { in: 'roomGas', at: [x, 0.14, 0.022], mat: 'brass' });
    p.rbox('roomGasLever' + k, [0.075, 0.014, 0.012], 0.004, { in: 'roomGas', at: [x + 0.025, 0.14, 0.046], mat: c });
    p.cyl('roomGasReg' + k, 0.032, 0.04, { in: 'roomGas', at: [x, 0.02, 0.03], rot: [90, 0, 0], mat: 'brass' });
    p.cyl('roomGasRegKnob' + k, 0.022, 0.03, { in: 'roomGas', at: [x, 0.02, 0.065], rot: [90, 0, 0], mat: 'black' });
    for (const [j, dx] of [[0, -0.055], [1, 0.055]]) {
      p.cyl('roomGasDial' + k + j, 0.026, 0.016, { in: 'roomGas', at: [x + dx, 0.075, 0.03], rot: [90, 0, 0], mat: 'steel' });
      p.cyl('roomGasDialFace' + k + j, 0.022, 0.002, { in: 'roomGas', at: [x + dx, 0.075, 0.039], rot: [90, 0, 0], mat: 'white' });
      p.box('roomGasNeedle' + k + j, [0.002, 0.017, 0.001], { in: 'roomGas', at: [x + dx + 0.004, 0.08, 0.0405], rot: [0, 0, j ? -40 : 25], mat: 'red' });
    }
    p.cyl('roomGasOut' + k, 0.006, 0.09, { in: 'roomGas', at: [x, -0.07, 0.03], mat: 'brass' });
    p.cyl('roomGasBarb' + k, 0.008, 0.02, { in: 'roomGas', at: [x, -0.125, 0.03], mat: 'steel' });
    p.label('roomGasName' + k, name, [0.07, 0.03], { in: 'roomGas', at: [x, -0.185, 0.0065], ink: '#ffffff', bg: '#262b30' });
  }
  p.label('roomGasSign', 'PIPED GASES · close at the wall when you leave', [0.5, 0.024], { in: 'roomGas', at: [0, 0.2, 0.0065], ink: '#15191d', bg: '#d7dbde', weight: 500 });
  // on the back wall where the whiteboard used to be: the lab's rules
  p.group('roomRules', { at: [-1.75, 1.8, -1.672] });
  p.box('roomRulesFrame', [0.62, 0.84, 0.012], { in: 'roomRules', mat: 'steel' });
  p.label('roomRulesText', 'IN THIS LABORATORY\n\nLab coat and eye protection\nGloves for the job in hand\nNo food or drink\nLog every session\nLeave it as you found it\nIf in doubt, stop and ask', [0.58, 0.8], { in: 'roomRules', at: [0, 0, 0.0065], ink: '#1d3446', weight: 500 });
  // The whiteboard: a tall one on a stand with castors, at the side of the room where it can be walked up to. The
  // shell draws the step in hand on it (BOARD_COPY says where); it is turned to face the middle of the room.
  p.group('roomBoard', { at: [3.1, 0, 0.75], rot: [0, -58, 0] });
  p.box('roomBoardFrame', [1.08, 1.5, 0.024], { in: 'roomBoard', at: [0, 1.25, 0], mat: 'steel' });
  p.box('roomBoardFace', [1.02, 1.44, 0.004], { in: 'roomBoard', at: [0, 1.25, 0.012], mat: 'white' });
  p.box('roomBoardBack', [1.04, 1.46, 0.004], { in: 'roomBoard', at: [0, 1.25, -0.0135], mat: 'panelGrey' });
  p.box('roomBoardTray', [0.8, 0.012, 0.06], { in: 'roomBoard', at: [0, 0.49, 0.04], mat: 'steel' });
  p.box('roomBoardTrayLip', [0.8, 0.02, 0.004], { in: 'roomBoard', at: [0, 0.5, 0.069], mat: 'steel' });
  for (const [k, x, c] of [[0, -0.2, 'blue'], [1, -0.05, 'red'], [2, 0.1, 'green']]) p.cyl('roomBoardPen' + k, 0.008, 0.12, { in: 'roomBoard', at: [x, 0.506, 0.045], rot: [0, 0, 90], mat: c });
  p.rbox('roomBoardRubber', [0.1, 0.03, 0.045], 0.006, { in: 'roomBoard', at: [0.28, 0.512, 0.04], mat: 'dark' });
  for (const [k, x] of [[0, -0.5], [1, 0.5]]) {
    p.box('roomBoardLeg' + k, [0.03, 2.0, 0.03], { in: 'roomBoard', at: [x * 1.11, 1.04, 0], mat: 'gunmetal' });
    p.box('roomBoardFoot' + k, [0.04, 0.03, 0.56], { in: 'roomBoard', at: [x * 1.11, 0.075, 0], mat: 'gunmetal' });
    p.cyl('roomBoardPivot' + k, 0.02, 0.03, { in: 'roomBoard', at: [x * 1.095, 1.25, 0], rot: [0, 0, 90], mat: 'steel' });
    p.rbox('roomBoardKnob' + k, [0.02, 0.05, 0.05], 0.008, { in: 'roomBoard', at: [x * 1.16, 1.25, 0], mat: 'black' });
    for (const [j, z] of [[0, -0.25], [1, 0.25]]) {
      p.sph('roomBoardCastor' + k + j, 0.03, { in: 'roomBoard', at: [x * 1.11, 0.03, z], mat: 'black' });
      p.box('roomBoardCastorFork' + k + j, [0.02, 0.03, 0.05], { in: 'roomBoard', at: [x * 1.11, 0.055, z], mat: 'steel' });
    }
  }
  p.box('roomBoardStretcher', [1.11, 0.03, 0.03], { in: 'roomBoard', at: [0, 0.3, 0], mat: 'gunmetal' });
  p.label('roomBoardHead', 'THE STEP IN HAND', [0.5, 0.04], { in: 'roomBoard', at: [0, 2.02, 0.001], ink: '#ffffff', bg: '#262b30' });
  // a stool beside the desk and a bin at the end of the bench
  p.group('roomStool', { at: [deskX + 0.85, 0, deskZ + 0.55] });
  p.cyl('roomStoolSeat', 0.17, 0.05, { in: 'roomStool', at: [0, 0.6, 0], mat: 'dark' });
  p.cyl('roomStoolLift', 0.022, 0.5, { in: 'roomStool', at: [0, 0.33, 0], mat: 'chrome' });
  p.cyl('roomStoolCollar', 0.035, 0.12, { in: 'roomStool', at: [0, 0.14, 0], mat: 'dark' });
  p.torus('roomStoolRing', 0.2, 0.01, { in: 'roomStool', at: [0, 0.24, 0], mat: 'chrome' });
  for (let k = 0; k < 5; k++) {
    const a = k * 72 * Math.PI / 180;
    p.box('roomStoolLeg' + k, [0.03, 0.025, 0.28], { in: 'roomStool', at: [0.14 * Math.sin(a), 0.07, 0.14 * Math.cos(a)], rot: [0, k * 72, 0], mat: 'dark' });
    p.sph('roomStoolCastor' + k, 0.025, { in: 'roomStool', at: [0.28 * Math.sin(a), 0.025, 0.28 * Math.cos(a)], mat: 'black' });
    if (k < 3) p.cyl('roomStoolSpoke' + k, 0.006, 0.2, { in: 'roomStool', at: [0.1 * Math.sin(k * 2.094), 0.24, 0.1 * Math.cos(k * 2.094)], rot: [90, k * 120, 0], mat: 'chrome' });
  }
  p.group('roomBin', { at: [benchX - 1.0, 0, 0.3] });
  p.lathe('roomBinBody', [[0, 0], [0.13, 0], [0.15, 0.4], [0.155, 0.42], [0.14, 0.42]], { in: 'roomBin', mat: 'panelGrey' });
  p.cyl('roomBinLid', 0.152, 0.02, { in: 'roomBin', at: [0, 0.43, 0], mat: 'yellow' });
  p.box('roomBinPedal', [0.08, 0.015, 0.06], { in: 'roomBin', at: [0, 0.02, 0.16], mat: 'dark' });
  p.label('roomBinLabel', 'LAB WASTE\nno sharps · no solvents', [0.16, 0.07], { in: 'roomBin', at: [0, 0.26, 0.146], ink: '#15191d', bg: '#ffc233', weight: 600 });

  // ---- the prep bench
  p.group('bench', { at: [benchX, 0, 0.1], pick: 'bench' });
  p.box('benchPlinth', [1.46, 0.1, 0.6], { in: 'bench', at: [0, 0.05, -0.02], mat: 'dark' });
  p.box('benchBody', [1.5, 0.76, 0.66], { in: 'bench', at: [0, 0.48, 0], mat: 'cabinet' });
  p.rbox('benchTop', [1.6, 0.04, 0.76], 0.008, { in: 'bench', at: [0, BENCH_Y - 0.02, 0], mat: 'benchTop' });
  for (let i = 0; i < 3; i++) {
    const x = -0.5 + i * 0.5;
    p.box('benchDrawer' + i, [0.47, 0.14, 0.012], { in: 'bench', at: [x, 0.77, 0.336], mat: 'panel' });
    p.box('benchDoor' + i, [0.47, 0.54, 0.012], { in: 'bench', at: [x, 0.41, 0.336], mat: 'panel' });
    p.cyl('benchDrawerPull' + i, 0.006, 0.14, { in: 'bench', at: [x, 0.77, 0.352], rot: [0, 0, 90], mat: 'chrome' });
    p.cyl('benchDoorPull' + i, 0.006, 0.12, { in: 'bench', at: [x + 0.19, 0.6, 0.352], mat: 'chrome' });
  }
  // the service spine along the back edge: sockets below, a shelf above
  p.box('benchSpine', [1.56, 0.3, 0.05], { in: 'bench', at: [0, BENCH_Y + 0.15, -0.345], mat: 'cabinet' });
  p.rbox('benchShelf', [1.56, 0.022, 0.17], 0.006, { in: 'bench', at: [0, BENCH_Y + 0.311, -0.29], mat: 'benchTop' });
  for (const [i, x] of [[0, -0.45], [1, 0.45]]) {
    p.rbox('socket' + i, [0.15, 0.085, 0.012], 0.004, { in: 'bench', at: [x, BENCH_Y + 0.16, -0.316], mat: 'white' });
    for (const [j, dx] of [[0, -0.037], [1, 0.037]]) {
      p.box('socketHoles' + i + j, [0.03, 0.028, 0.002], { in: 'bench', at: [x + dx, BENCH_Y + 0.152, -0.309], mat: 'key' });
      p.box('socketSwitch' + i + j, [0.012, 0.016, 0.004], { in: 'bench', at: [x + dx, BENCH_Y + 0.19, -0.308], mat: 'cream' });
    }
  }
  // service outlets on the spine: nitrogen, vacuum, water, each with its coloured handle and a hose barb
  for (const [i, x, c, text] of [[0, -0.14, 'yellow', 'N₂'], [1, 0, 'white', 'VAC'], [2, 0.14, 'blue', 'H₂O']]) {
    p.cyl('turret' + i, 0.016, 0.03, { in: 'bench', at: [x, BENCH_Y + 0.1, -0.305], rot: [90, 0, 0], mat: 'steel' });
    p.cyl('turretBarb' + i, 0.005, 0.035, { in: 'bench', at: [x, BENCH_Y + 0.085, -0.28], rot: [50, 0, 0], mat: 'brass' });
    p.rbox('turretHandle' + i, [0.012, 0.045, 0.012], 0.004, { in: 'bench', at: [x, BENCH_Y + 0.135, -0.3], mat: c });
    p.label('turretLabel' + i, text, [0.04, 0.016], { in: 'bench', at: [x, BENCH_Y + 0.175, -0.3195], ink: '#15191d', bg: '#d7dbde' });
  }
  p.label('benchAsset', 'BENCH 2 · PREP', [0.16, 0.022], { in: 'bench', at: [-0.55, 0.868, 0.3305], ink: '#ffffff', bg: '#262b30' });
  // on the shelf: solvent bottles and a box of gloves
  const sy = BENCH_Y + 0.322;
  for (const [i, x, cap, text] of [[0, -0.62, 'red', 'IPA'], [1, -0.5, 'blue', 'EtOH'], [2, -0.38, 'dark', 'H₂O']]) {
    p.lathe('shelfBottle' + i, [[0, 0], [0.04, 0], [0.042, 0.004], [0.042, 0.11], [0.03, 0.135], [0.016, 0.142], [0.016, 0.16]], { in: 'bench', at: [x, sy, -0.29], mat: i === 2 ? 'plastic' : 'amber' });
    p.cyl('shelfBottleCap' + i, 0.019, 0.022, { in: 'bench', at: [x, sy + 0.166, -0.29], mat: cap });
    p.label('shelfBottleLabel' + i, text, [0.05, 0.036], { in: 'bench', at: [x, sy + 0.06, -0.2475], bg: '#f2efe6' });
  }
  p.rbox('shelfGloves', [0.24, 0.07, 0.12], 0.006, { in: 'bench', at: [0.5, sy + 0.035, -0.29], mat: 'nitrile' });
  p.label('shelfGlovesLabel', 'NITRILE GLOVES  M', [0.2, 0.04], { in: 'bench', at: [0.5, sy + 0.035, -0.2295], ink: '#ffffff' });
  p.cyl('shelfRoll', 0.05, 0.2, { in: 'bench', at: [0.1, sy + 0.05, -0.29], rot: [0, 0, 90], mat: 'paper' });
  p.cyl('shelfRollCore', 0.018, 0.202, { in: 'bench', at: [0.1, sy + 0.05, -0.29], rot: [0, 0, 90], mat: 'card' });

  // ---- the instrument PC
  p.group('desk', { at: [deskX, 0, deskZ] });
  p.rbox('deskTop', [1.1, 0.03, 0.62], 0.006, { in: 'desk', at: [0, DESK_Y - 0.015, 0], mat: 'desk' });
  for (const [i, x, z] of [[0, -0.5, -0.27], [1, 0.5, -0.27], [2, -0.5, 0.27], [3, 0.5, 0.27]]) {
    p.box('deskLeg' + i, [0.04, DESK_Y - 0.03, 0.04], { in: 'desk', at: [x, (DESK_Y - 0.03) / 2, z], mat: 'darkSteel' });
  }
  p.box('deskRail', [0.96, 0.05, 0.02], { in: 'desk', at: [0, DESK_Y - 0.07, -0.27], mat: 'darkSteel' });
  p.rbox('pcTower', [0.18, 0.4, 0.42], 0.01, { in: 'desk', at: [0.36, 0.2, -0.02], mat: 'dark' });
  p.box('pcTowerFront', [0.14, 0.3, 0.004], { in: 'desk', at: [0.36, 0.22, 0.192], mat: 'gunmetal' });
  p.cyl('pcTowerLed', 0.006, 0.004, { in: 'desk', at: [0.36, 0.36, 0.195], rot: [90, 0, 0], mat: 'greenLit' });
  p.group('pc', { in: 'desk', at: [0, DESK_Y, -0.12], rot: [0, -18, 0], pick: 'pc' });
  p.rbox('monitorFoot', [0.24, 0.012, 0.18], 0.005, { in: 'pc', at: [0, 0.006, 0], mat: 'dark' });
  p.box('monitorNeck', [0.05, 0.16, 0.03], { in: 'pc', at: [0, 0.09, -0.03], mat: 'dark' });
  p.rbox('monitorBack', [0.56, 0.36, 0.03], 0.01, { in: 'pc', at: [0, 0.33, -0.017], mat: 'dark' });
  p.box('screen', [0.52, 0.325, 0.006], { in: 'pc', at: [0, 0.33, 0.002], mat: 'screen', screen: true });
  p.cyl('monitorLed', 0.003, 0.002, { in: 'pc', at: [0.25, 0.158, 0.0], rot: [90, 0, 0], mat: 'blueLit' });
  p.group('keyboard', { in: 'desk', at: [-0.05, DESK_Y, 0.14], rot: [0, -8, 0] });
  p.rbox('keyboardBody', [0.38, 0.014, 0.13], 0.005, { in: 'keyboard', at: [0, 0.007, 0], mat: 'dark' });
  for (let r = 0; r < 5; r++) p.box('keyRow' + r, [r === 4 ? 0.2 : 0.35, 0.004, 0.017], { in: 'keyboard', at: [0, 0.016, -0.046 + r * 0.023], mat: 'key' });
  p.rbox('mouse', [0.055, 0.03, 0.095], 0.013, { in: 'desk', at: [0.26, DESK_Y + 0.013, 0.16], mat: 'dark' });
  p.box('mouseMat', [0.2, 0.003, 0.18], { in: 'desk', at: [0.27, DESK_Y + 0.0015, 0.16], mat: 'gunmetal' });
  // the log book every instrument has
  p.group('logbook', { in: 'desk', at: [0.38, DESK_Y, -0.15], rot: [0, -8, 0], pick: 'logbook' });
  p.box('logbookCover', [0.2, 0.022, 0.28], { in: 'logbook', at: [0, 0.011, 0], mat: 'navy' });
  p.box('logbookPages', [0.19, 0.018, 0.27], { in: 'logbook', at: [0.004, 0.011, 0], mat: 'paper' });
  p.label('logbookLabel', 'LOG BOOK', [0.13, 0.04], { in: 'logbook', at: [0, 0.0225, -0.05], rot: [-90, 0, 0], bg: '#f2efe6' });
  p.cyl('logbookPen', 0.004, 0.14, { in: 'logbook', at: [0.13, 0.004, 0.02], rot: [90, 0, 12], mat: 'blue' });
}

export const ROOM_INFO = {
  bench: { name: 'Prep bench', text: 'Where the sample is prepared and mounted. Keep it clean: what is left on it ends up in the next person\u2019s data.' },
  logbook: { name: 'Log book', text: 'Every session is written up: who, what sample, what settings, and anything odd. It is how the next user, and the person who looks after the instrument, know what happened.' },
};

// ---- bench items several labs share. Each takes an id prefix and a place on the bench.
export function vial(p, id, at, { powder = 'powder', pick = id } = {}) {
  p.group(id, { at, pick });
  p.lathe(id + 'Glass', [[0, 0], [0.012, 0], [0.0125, 0.002], [0.0125, 0.036], [0.0095, 0.041], [0.0095, 0.047]], { in: id, mat: 'glass' });
  p.cyl(id + 'Powder', 0.0108, 0.016, { in: id, at: [0, 0.009, 0], mat: powder });
  p.cyl(id + 'Cap', 0.0115, 0.011, { in: id, at: [0, 0.0505, 0], mat: 'dark' });
  p.cyl(id + 'Label', 0.0127, 0.014, { in: id, at: [0, 0.026, 0], mat: 'paper' });
}

export function washBottle(p, id, at, text, { pick = id } = {}) {
  p.group(id, { at, pick });
  p.lathe(id + 'Bottle', [[0, 0], [0.027, 0], [0.029, 0.004], [0.029, 0.08], [0.02, 0.1], [0.013, 0.106], [0.013, 0.116]], { in: id, mat: 'plastic' });
  p.cyl(id + 'Liquid', 0.0265, 0.05, { in: id, at: [0, 0.027, 0], mat: 'helium' });
  p.cyl(id + 'Cap', 0.016, 0.016, { in: id, at: [0, 0.122, 0], mat: 'red' });
  p.cyl(id + 'Spout', 0.0028, 0.035, { in: id, at: [0, 0.146, 0], mat: 'red' });
  p.cyl(id + 'Nozzle', 0.0028, 0.05, { in: id, at: [0.022, 0.158, 0], rot: [0, 0, -62], mat: 'red' });
  p.label(id + 'Label', text, [0.04, 0.03], { in: id, at: [0, 0.045, 0.0296], bg: '#f2efe6' });
}

export function tissueBox(p, id, at, { pick = id } = {}) {
  p.group(id, { at, pick });
  p.rbox(id + 'Box', [0.13, 0.07, 0.11], 0.005, { in: id, at: [0, 0.035, 0], mat: 'teal' });
  p.box(id + 'Slot', [0.07, 0.002, 0.03], { in: id, at: [0, 0.0705, 0], mat: 'key' });
  p.lathe(id + 'Top', [[0, 0], [0.022, 0.002], [0.016, 0.02], [0.006, 0.034], [0, 0.036]], { in: id, at: [0, 0.07, 0], mat: 'white', seg: 7 });
  p.label(id + 'Label', 'LINT-FREE WIPES', [0.11, 0.03], { in: id, at: [0, 0.035, 0.0556], ink: '#ffffff' });
}

export function glovesBox(p, id, at, { pick = id } = {}) {
  p.group(id, { at, pick });
  p.rbox(id + 'Box', [0.13, 0.07, 0.24], 0.005, { in: id, at: [0, 0.035, 0], mat: 'nitrile' });
  p.box(id + 'Slot', [0.06, 0.002, 0.12], { in: id, at: [0, 0.0705, 0], mat: 'key' });
  p.lathe(id + 'Top', [[0, 0], [0.024, 0.003], [0.018, 0.016], [0.008, 0.024], [0, 0.025]], { in: id, at: [0, 0.07, 0.01], mat: 'nitrile', seg: 6 });
  p.label(id + 'Label', 'GLOVES', [0.11, 0.035], { in: id, at: [0.0656, 0.035, 0], rot: [0, 90, 0], ink: '#ffffff' });
}

// a spatula: a flat blade with a spoon at one end. The part called `id` is the blade (the labs animate it).
export function spatula(p, id, at, rotY, { mat = 'steel', pick = id } = {}) {
  p.box(id, [0.15, 0.0016, 0.006], { at, rot: [0, rotY, 0], mat, pick });
  p.lathe(id + 'Spoon', [[0, 0], [0.006, 0.0005], [0.008, 0.002]], { in: id, at: [0.08, -0.0006, 0], mat });
  p.box(id + 'Flat', [0.022, 0.0012, 0.009], { in: id, at: [-0.08, 0, 0], mat });
}

// tweezers: two prongs joined at the back
export function tweezers(p, id, at, rotY, mat, { in: parent, pick } = {}) {
  p.group(id, { in: parent, at, rot: [0, rotY, 0], ...(pick ? { pick } : {}) });
  p.box(id + 'A', [0.12, 0.004, 0.0016], { in: id, at: [0, 0.003, 0.004], rot: [0, 3.2, 0], mat });
  p.box(id + 'B', [0.12, 0.004, 0.0016], { in: id, at: [0, 0.003, -0.004], rot: [0, -3.2, 0], mat });
  p.box(id + 'Join', [0.012, 0.0045, 0.016], { in: id, at: [-0.06, 0.003, 0], mat });
}

// an instrument table: a top on four legs with a low shelf. Its top surface is at height h.
export function table(p, id, at, [w, d], h = 0.9) {
  p.group(id, { at });
  p.rbox(id + 'Top', [w, 0.04, d], 0.008, { in: id, at: [0, h - 0.02, 0], mat: 'benchTop' });
  for (const [i, x, z] of [[0, -1, -1], [1, 1, -1], [2, -1, 1], [3, 1, 1]]) {
    p.box(id + 'Leg' + i, [0.05, h - 0.04, 0.05], { in: id, at: [x * (w / 2 - 0.05), (h - 0.04) / 2, z * (d / 2 - 0.05)], mat: 'gunmetal' });
  }
  p.box(id + 'Shelf', [w - 0.12, 0.02, d - 0.12], { in: id, at: [0, 0.2, 0], mat: 'panelGrey' });
  p.box(id + 'Rail', [w - 0.1, 0.06, 0.02], { in: id, at: [0, h - 0.08, d / 2 - 0.05], mat: 'gunmetal' });
  // what a real bench frame has: a back rail and side rails under the top, stretchers at shelf height, levelling
  // feet, corner brackets, an edge strip, and a power strip along the back with its lead down a leg
  p.box(id + 'RailBack', [w - 0.1, 0.06, 0.02], { in: id, at: [0, h - 0.08, -(d / 2 - 0.05)], mat: 'gunmetal' });
  for (const [i, x] of [[0, -1], [1, 1]]) {
    p.box(id + 'RailSide' + i, [0.02, 0.06, d - 0.1], { in: id, at: [x * (w / 2 - 0.05), h - 0.08, 0], mat: 'gunmetal' });
    p.box(id + 'Stretcher' + i, [0.03, 0.03, d - 0.1], { in: id, at: [x * (w / 2 - 0.05), 0.19, 0], mat: 'gunmetal' });
  }
  for (const [i, x, z] of [[0, -1, -1], [1, 1, -1], [2, -1, 1], [3, 1, 1]]) {
    const lx = x * (w / 2 - 0.05), lz = z * (d / 2 - 0.05);
    p.cyl(id + 'Foot' + i, 0.022, 0.012, { in: id, at: [lx, 0.006, lz], mat: 'rubber' });
    p.cyl(id + 'FootStud' + i, 0.008, 0.02, { in: id, at: [lx, 0.02, lz], mat: 'steel' });
    p.box(id + 'Bracket' + i, [0.07, 0.05, 0.004], { in: id, at: [lx - x * 0.05, h - 0.085, lz + z * 0.027], mat: 'steel' });
    for (const [j, dx] of [[0, -0.02], [1, 0.02]]) p.cyl(id + 'BracketBolt' + i + j, 0.004, 0.004, { in: id, at: [lx - x * 0.05 + dx, h - 0.085, lz + z * 0.031], rot: [90, 0, 0], mat: 'darkSteel' });
  }
  p.box(id + 'Edge', [w - 0.02, 0.006, 0.004], { in: id, at: [0, h - 0.02, d / 2 + 0.001], mat: 'steel' });
  p.rbox(id + 'Power', [0.42, 0.045, 0.05], 0.006, { in: id, at: [w / 2 - 0.34, h - 0.135, -(d / 2 - 0.085)], mat: 'white' });
  for (let k = 0; k < 4; k++) p.box(id + 'PowerSocket' + k, [0.05, 0.03, 0.002], { in: id, at: [w / 2 - 0.47 + k * 0.075, h - 0.135, -(d / 2 - 0.059)], mat: 'key' });
  p.box(id + 'PowerSwitch', [0.022, 0.016, 0.006], { in: id, at: [w / 2 - 0.155, h - 0.135, -(d / 2 - 0.058)], mat: 'red' });
  p.cyl(id + 'PowerLead', 0.005, h - 0.16, { in: id, at: [w / 2 - 0.085, (h - 0.16) / 2 + 0.01, -(d / 2 - 0.085)], mat: 'rubber' });
  p.rbox(id + 'Crate', [0.36, 0.2, 0.28], 0.01, { in: id, at: [-(w / 2 - 0.32), 0.31, 0.02], mat: 'plastic' });
  p.box(id + 'CrateLid', [0.37, 0.012, 0.29], { in: id, at: [-(w / 2 - 0.32), 0.416, 0.02], mat: 'blue' });
  p.label(id + 'CrateLabel', 'SPARES', [0.12, 0.04], { in: id, at: [-(w / 2 - 0.32), 0.31, 0.161], bg: '#f2efe6' });
}

// Where on the whiteboard (in the frame of the part 'roomBoard') the shell draws its copy of the step board.
export const BOARD_COPY = { w: 1.0, at: [0, 1.25, 0.0145] };

// A device tag: the small dark plate with white letters that names a thing on a plant drawing.
export function tag(p, id, text, o = {}) {
  p.label(id, text, [0.014 + 0.0105 * text.length, 0.022], { ink: '#ffffff', bg: '#262b30', ...o });
}

// The fittings a casing has on the faces nobody models: screws at the corners of its side panels, a louvred vent,
// a rating plate, a mains inlet at the back with its lead to the floor, feet. box is { in, at: [x, y, z],
// size: [w, h, d] } in the same frame as the casing part itself.
export function fit(p, id, box, { screws = true, vent = 'right', plate = '', mains = true, feet = false, ventY = 0.25, lead = true } = {}) {
  const { at: [x, y, z], size: [w, h, d] } = box;
  const o = box.in ? { in: box.in } : {};
  const m = Math.min(0.05, w / 6, h / 6, d / 6);
  if (screws) for (const [i, sx] of [[0, -1], [1, 1]]) for (const [j, sy, sz] of [[0, -1, -1], [1, 1, -1], [2, -1, 1], [3, 1, 1]]) {
    p.cyl(id + 'Screw' + i + j, 0.006, 0.004, { ...o, at: [x + sx * (w / 2 + 0.001), y + sy * (h / 2 - m), z + sz * (d / 2 - m)], rot: [0, 0, 90], mat: 'steel' });
  }
  if (vent) {
    const sx = vent === 'left' ? -1 : 1, vy = y - h / 2 + h * ventY, vh = Math.min(0.2, h * 0.3), vd = Math.min(0.34, d * 0.55), n = Math.max(3, Math.round(vh / 0.028));
    p.box(id + 'VentBack', [0.002, vh + 0.02, vd + 0.02], { ...o, at: [x + sx * (w / 2 + 0.001), vy, z], mat: 'dark' });
    for (let k = 0; k < n; k++) p.box(id + 'VentSlat' + k, [0.008, 0.008, vd], { ...o, at: [x + sx * (w / 2 + 0.004), vy - vh / 2 + (k + 0.5) * vh / n, z], rot: [0, 0, sx * 30], mat: 'panelGrey' });
  }
  if (plate) {
    const sx = vent === 'left' ? 1 : -1;       // on the side the vent is not
    p.label(id + 'Plate', plate, [Math.min(0.2, d * 0.45), Math.min(0.09, h * 0.2)], { ...o, at: [x + sx * (w / 2 + 0.002), y - h / 2 + Math.min(0.12, h * 0.3) + 0.03, z - d / 4], rot: [0, sx * 90, 0], ink: '#15191d', bg: '#d7dbde', weight: 500 });
  }
  if (mains) {
    const by = Math.min(y - h / 2 + 0.12, y), bz = z - d / 2;
    p.rbox(id + 'Inlet', [0.07, 0.05, 0.016], 0.004, { ...o, at: [x + w / 4, by, bz - 0.008], mat: 'black' });
    p.box(id + 'InletSwitch', [0.02, 0.014, 0.006], { ...o, at: [x + w / 4 - 0.018, by, bz - 0.019], mat: 'red' });
    p.rbox(id + 'InletPlug', [0.034, 0.028, 0.03], 0.005, { ...o, at: [x + w / 4 + 0.014, by, bz - 0.03], mat: 'rubber' });
    p.label(id + 'InletLabel', '230 V ~ 50 Hz', [0.07, 0.014], { ...o, at: [x + w / 4, by + 0.04, bz - 0.001], rot: [0, 180, 0], ink: '#15191d', bg: '#d7dbde', weight: 500 });
    // and its lead, hanging from the plug to the nearest socket in the trunking on the back wall
    const by2 = new Map(p.parts.map((q) => [q.id, q]));
    let wx = x + w / 4 + 0.014, wz = bz - 0.045, turned = false;
    for (let q = by2.get(box.in); q; q = by2.get(q.in)) { if ((q.rot && q.rot.some((v) => v)) || q.scale != null) turned = true; wx += (q.at || [0, 0, 0])[0]; wz += (q.at || [0, 0, 0])[2]; }
    if (lead && !turned && wz > -1.3) {
      const i = Math.max(0, Math.min(5, Math.round((wx + 2.3) / 1.2)));
      p.sockets = p.sockets || {};
      const side = (p.sockets[i] = (p.sockets[i] || 0) + 1) % 2 ? -1 : 1;
      const sx = -2.3 + i * 1.2 + side * 0.037;
      p.rbox(id + 'WallPlug', [0.038, 0.038, 0.03], 0.006, { at: [sx, 1.113, -1.606], mat: 'black' });
      p.rope(id + 'Lead', { ...(box.in ? { in: box.in } : {}), at: [x + w / 4 + 0.014, by, bz - 0.045], dir: [0, 0, -1] }, { at: [sx, 1.113, -1.59], dir: [0, 0, 1] }, { r: 0.0045, mat: 'rubber', slack: 1.3, floor: 0.012 });
    }
  }
  if (feet) for (const [j, fx, fz] of [[0, -1, -1], [1, 1, -1], [2, -1, 1], [3, 1, 1]]) {
    p.cyl(id + 'Foot' + j, Math.min(0.02, w / 10), 0.014, { ...o, at: [x + fx * (w / 2 - m), y - h / 2 - 0.007, z + fz * (d / 2 - m)], mat: 'rubber' });
  }
}

// a compressed-gas cylinder on its stand, with a two-gauge regulator
export function gasCylinder(p, id, at, text, { pick = id } = {}) {
  p.group(id, { at, pick });
  p.lathe(id + 'Body', [[0, 0], [0.068, 0], [0.072, 0.01], [0.072, 1.08]], { in: id, mat: 'tank' });
  p.lathe(id + 'Shoulder', [[0.072, 1.08], [0.07, 1.14], [0.056, 1.21], [0.032, 1.26], [0.028, 1.3], [0, 1.3]], { in: id, mat: 'tankTop' });
  p.cyl(id + 'Valve', 0.016, 0.06, { in: id, at: [0, 1.33, 0], mat: 'brass' });
  p.torus(id + 'Wheel', 0.03, 0.005, { in: id, at: [0, 1.365, 0], mat: 'red' });
  p.box(id + 'Regulator', [0.07, 0.045, 0.045], { in: id, at: [0.055, 1.32, 0], mat: 'brass' });
  for (const [i, x, y] of [[0, 0.04, 1.375], [1, 0.1, 1.345]]) {
    p.cyl(id + 'Gauge' + i, 0.024, 0.014, { in: id, at: [x, y, 0.025], rot: [90, 0, 0], mat: 'gunmetal' });
    p.cyl(id + 'GaugeFace' + i, 0.021, 0.002, { in: id, at: [x, y, 0.0325], rot: [90, 0, 0], mat: 'white' });
    p.box(id + 'GaugeNeedle' + i, [0.002, 0.016, 0.001], { in: id, at: [x + 0.004, y + 0.005, 0.034], rot: [0, 0, -35 + i * 60], mat: 'red' });
  }
  p.label(id + 'Legend', text, [0.11, 0.07], { in: id, at: [0, 0.75, 0.0735], bg: '#f4f6f7' });
  p.box(id + 'Post', [0.04, 0.95, 0.04], { in: id, at: [0, 0.475, -0.1], mat: 'gunmetal' });
  p.box(id + 'Bracket', [0.24, 0.04, 0.03], { in: id, at: [0, 0.85, -0.09], mat: 'gunmetal' });
  p.box(id + 'Foot', [0.3, 0.02, 0.3], { in: id, at: [0, 0.01, -0.02], mat: 'gunmetal' });
  p.torus(id + 'Chain', 0.076, 0.004, { in: id, at: [0, 0.85, 0], mat: 'chrome' });
}

// a microbalance with its draught shield. The pan is the part called id + 'Pan'.
export function microbalance(p, id, at, readout, { pick = id } = {}) {
  p.group(id, { at, pick });
  p.rbox(id + 'Body', [0.21, 0.07, 0.32], 0.012, { in: id, at: [0, 0.035, 0], mat: 'cream' });
  p.cyl(id + 'Stem', 0.006, 0.012, { in: id, at: [0, 0.074, -0.05], mat: 'gunmetal' });
  p.cyl(id + 'Pan', 0.035, 0.003, { in: id, at: [0, 0.0805, -0.05], mat: 'chrome' });
  p.box(id + 'Shield', [0.18, 0.19, 0.18], { in: id, at: [0, 0.166, -0.05], mat: 'glass' });
  for (const [i, x, z] of [[0, -0.089, -0.139], [1, 0.089, -0.139], [2, -0.089, 0.039], [3, 0.089, 0.039]]) {
    p.box(id + 'Post' + i, [0.008, 0.19, 0.008], { in: id, at: [x, 0.166, z], mat: 'aluminium' });
  }
  p.rbox(id + 'Roof', [0.192, 0.01, 0.192], 0.004, { in: id, at: [0, 0.265, -0.05], mat: 'cream' });
  p.rbox(id + 'Display', [0.13, 0.036, 0.006], 0.003, { in: id, at: [0, 0.04, 0.1605], mat: 'screen' });
  p.label(id + 'Readout', readout, [0.11, 0.026], { in: id, at: [0, 0.04, 0.164], ink: '#9dffb0', bg: '#0b1218', lit: true });
  for (const [i, x, z] of [[0, -0.08, 0.13], [1, 0.08, 0.13], [2, 0, -0.13]]) p.cyl(id + 'Foot' + i, 0.012, 0.008, { in: id, at: [x, 0.002, z], mat: 'rubber' });
}

// a line-chart helper for the simulations: n points of f(x) from a to b
export function sweep(a, b, n, f) {
  const x = [], y = [];
  for (let i = 0; i < n; i++) { const v = a + (b - a) * i / (n - 1); x.push(v); y.push(f(v)); }
  return { x, y };
}

// The checks a model must pass before either engine builds it.
export function checkParts(parts) {
  const errors = [];
  const ids = new Set();
  for (const p of parts) {
    if (!p.id) errors.push('a part has no id');
    if (ids.has(p.id)) errors.push('two parts are called ' + p.id);
    ids.add(p.id);
    if (p.in && !ids.has(p.in)) errors.push(p.id + ' is inside ' + p.in + ', which is not defined before it');
    if (p.shape !== 'group' && p.shape !== 'label' && !MATS[p.mat]) errors.push(p.id + ' has no known material (' + p.mat + ')');
    if (p.shape === 'label' && !(p.text && Array.isArray(p.size) && p.size.length === 2)) errors.push(p.id + ' needs text and a size');
    if (p.shape === 'lathe' && !(Array.isArray(p.profile) && p.profile.length >= 2)) errors.push(p.id + ' needs a profile');
    if (p.shape === 'rbox' && !(Array.isArray(p.size) && p.size.length === 3 && p.radius > 0)) errors.push(p.id + ' needs a size and a radius');
    if (p.shape === 'box' && !(Array.isArray(p.size) && p.size.length === 3)) errors.push(p.id + ' needs a size');
    if ((p.shape === 'cyl') && !(p.r >= 0 && p.h > 0)) errors.push(p.id + ' needs r and h');
    if (p.shape === 'rope') for (const e of [p.a, p.b]) {
      if (!(e && Array.isArray(e.at))) errors.push(p.id + ' needs two ends');
      else if (e.in && !ids.has(e.in)) errors.push(p.id + ' is tied to ' + e.in + ', which is not defined before it');
    }
  }
  return errors;
}

// A straight tube between two points (in its parent's space), and a run of them through a list of points with a
// ball at each bend, so that hoses and glass lines visibly meet what they join.
export function pipe(p, id, a, b, r, mat, o = {}) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d) || 1e-6;
  const u = d.map((v) => v / len), deg = 180 / Math.PI;
  const rot = [Math.atan2(u[2], u[1]) * deg, 0, -Math.asin(Math.max(-1, Math.min(1, u[0]))) * deg];
  p.cyl(id, r, len, { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rot, mat, ...o });
}
export function run(p, id, pts, r, mat, o = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    pipe(p, id + 'Seg' + i, pts[i], pts[i + 1], r, mat, o);
    if (i > 0) p.sph(id + 'Bend' + i, r, { at: pts[i], mat, ...o });
  }
}
