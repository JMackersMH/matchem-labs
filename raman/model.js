// A Renishaw inVia confocal Raman microscope: the long spectrometer body with the laser behind it, a research
// microscope on its front inside an interlocked enclosure, and the prep bench. A teaching model: right in what is
// where and what moves, with no maker's marks. The slide and sample are drawn a little larger than life.
import { collector, room, fit, tag, table, ROOM_INFO, vial, spatula, tweezers, tissueBox, washBottle, BENCH_Y as B } from '../shared/parts.js';

const T = 0.9;

export function buildModel() {
  const p = collector();
  room(p);
  table(p, 'bay', [0, 0, -0.2], [1.7, 0.85], T);

  // ---- the spectrometer: a long low box, lasers behind
  p.group('spec', { at: [0.25, T, -0.35], pick: 'spec' });
  p.rbox('specBody', [0.95, 0.24, 0.5], 0.015, { in: 'spec', at: [0, 0.12, 0], mat: 'cream' });
  p.rbox('specStripe', [0.95, 0.04, 0.505], 0.004, { in: 'spec', at: [0, 0.2, 0], mat: 'navy' });
  for (let i = 0; i < 5; i++) p.box('specVent' + i, [0.12, 0.006, 0.004], { in: 'spec', at: [0.33, 0.05 + i * 0.018, 0.2515], mat: 'key' });
  p.label('specLegend', 'CLASS 3B LASER INSIDE', [0.3, 0.035], { in: 'spec', at: [-0.2, 0.09, 0.2512], bg: '#f2c81e' });
  p.group('laser', { at: [0.3, T, -0.56], pick: 'laser' });
  p.rbox('laserBody', [0.5, 0.09, 0.09], 0.01, { in: 'laser', at: [0, 0.3, 0], mat: 'dark' });
  p.cyl('laserNose', 0.02, 0.06, { in: 'laser', at: [-0.28, 0.3, 0], rot: [0, 0, 90], mat: 'gunmetal' });
  p.rbox('laserPsu', [0.22, 0.1, 0.2], 0.008, { at: [0.72, T + 0.05, 0.05], mat: 'panelGrey', pick: 'laser' });
  p.cyl('laserKey', 0.008, 0.02, { at: [0.66, T + 0.06, 0.155], rot: [90, 0, 0], mat: 'chrome', pick: 'laser' });
  p.sph('laserLamp', 0.008, { at: [0.76, T + 0.06, 0.152], mat: 'amber', pick: 'laser' });

  // ---- the microscope, on the left end, inside its enclosure
  p.group('scope', { at: [-0.5, T, -0.15], pick: 'scope' });
  p.rbox('scopeBase', [0.22, 0.04, 0.3], 0.01, { in: 'scope', at: [0, 0.02, 0], mat: 'cream' });
  p.rbox('scopeArm', [0.1, 0.34, 0.1], 0.015, { in: 'scope', at: [0, 0.21, -0.1], mat: 'cream' });
  p.rbox('scopeHead', [0.13, 0.09, 0.26], 0.015, { in: 'scope', at: [0, 0.37, 0.0], mat: 'cream' });
  p.cyl('scopeTube', 0.03, 0.3, { in: 'scope', at: [0.2, 0.37, -0.05], rot: [0, 0, 90], mat: 'dark' });
  p.cyl('scopeEyeL', 0.014, 0.08, { in: 'scope', at: [-0.03, 0.44, 0.13], rot: [50, 0, 0], mat: 'dark' });
  p.cyl('scopeEyeR', 0.014, 0.08, { in: 'scope', at: [0.03, 0.44, 0.13], rot: [50, 0, 0], mat: 'dark' });
  p.cyl('scopeCamera', 0.025, 0.07, { in: 'scope', at: [0, 0.45, -0.02], mat: 'gunmetal' });
  p.cyl('focusKnob', 0.03, 0.03, { in: 'scope', at: [0.07, 0.1, -0.1], rot: [0, 0, 90], mat: 'dark', pick: 'focusKnob' });
  p.cyl('focusFine', 0.016, 0.045, { in: 'scope', at: [0.075, 0.1, -0.1], rot: [0, 0, 90], mat: 'chrome', pick: 'focusKnob' });
  // the nosepiece: a turret that turns about the vertical through its centre
  p.group('turret', { in: 'scope', at: [0, 0.315, 0.04], pick: 'turret' });
  p.cyl('turretDisc', 0.05, 0.02, { in: 'turret', mat: 'gunmetal' });
  const objs = [['obj5', 0, 0.035, 0.014, 'red'], ['obj20', 120, 0.05, 0.013, 'amber'], ['obj50', 240, 0.065, 0.012, 'blue']];
  for (const [id, a, len, r, ring] of objs) {
    const x = 0.032 * Math.sin(a * Math.PI / 180), z = 0.032 * Math.cos(a * Math.PI / 180);
    p.cyl(id, r, len, { in: 'turret', at: [x, -0.01 - len / 2, z], mat: 'chrome' });
    p.cyl(id + 'Ring', r + 0.0008, 0.005, { in: 'turret', at: [x, -0.02, z], mat: ring });
  }
  // the stage, which the focus drive raises
  p.group('stage', { in: 'scope', at: [0, 0.17, 0.072], pick: 'stage' });
  p.rbox('stagePlate', [0.18, 0.012, 0.15], 0.004, { in: 'stage', mat: 'dark' });
  p.box('stageClipA', [0.05, 0.002, 0.006], { in: 'stage', at: [-0.03, 0.007, -0.02], rot: [0, 25, 0], mat: 'chrome' });
  p.cyl('stageDrive', 0.008, 0.07, { in: 'stage', at: [0.08, -0.04, 0.05], mat: 'chrome' });
  p.group('slideOn', { in: 'stage', at: [0, 0.0065, 0], hide: true });
  p.box('slideOnGlass', [0.076, 0.001, 0.026], { in: 'slideOn', at: [0, 0.0005, 0], mat: 'glass' });
  p.cyl('slideOnSample', 0.006, 0.0008, { in: 'slideOn', at: [0, 0.0014, 0], mat: 'powder' });
  p.cyl('scorch', 0.0028, 0.0004, { in: 'slideOn', at: [0, 0.002, 0], mat: 'carbon', hide: true });
  p.torus('scorchRing', 0.0036, 0.0006, { in: 'slideOn', at: [0, 0.002, 0], mat: 'varnish', hide: true });
  for (let i = 0; i < 2; i++) p.sph('wisp' + i, 0.006, { in: 'slideOn', at: [0.003 * i, 0.006, 0], mat: 'vapour', hide: true });
  p.box('siOn', [0.012, 0.0006, 0.012], { in: 'stage', at: [0, 0.0068, 0], mat: 'gunmetal', hide: true });
  p.cyl('beam', 0.0012, 0.06, { in: 'scope', at: [0, 0.21, 0.072], mat: 'laser', hide: true });
  p.sph('spot', 0.003, { in: 'scope', at: [0, 0.18, 0.072], mat: 'laser', hide: true });

  // the enclosure: a dark box with a door on the front
  p.group('hood', { at: [-0.5, T, -0.15], pick: 'hood' });
  p.box('hoodBack', [0.44, 0.56, 0.01], { in: 'hood', at: [0, 0.28, -0.2], mat: 'dark' });
  p.box('hoodL', [0.01, 0.56, 0.46], { in: 'hood', at: [-0.22, 0.28, 0.03], mat: 'dark' });
  p.box('hoodTop', [0.45, 0.01, 0.47], { in: 'hood', at: [0, 0.565, 0.03], mat: 'dark' });
  p.group('hoodDoor', { at: [-0.72, T, 0.11], pick: 'hoodDoor' });
  p.box('hoodDoorPanel', [0.44, 0.56, 0.01], { in: 'hoodDoor', at: [0.22, 0.28, 0], mat: 'ghost' });
  p.box('hoodDoorFrame', [0.44, 0.03, 0.012], { in: 'hoodDoor', at: [0.22, 0.545, 0], mat: 'dark' });
  p.box('hoodDoorFoot', [0.44, 0.03, 0.012], { in: 'hoodDoor', at: [0.22, 0.015, 0], mat: 'dark' });
  p.cyl('hoodDoorHandle', 0.008, 0.1, { in: 'hoodDoor', at: [0.4, 0.3, 0.02], mat: 'chrome' });
  p.label('hoodSign', 'LASER ON', [0.14, 0.04], { at: [-0.5, T + 0.6, 0.08], ink: '#ffffff', bg: '#5a1313', pick: 'hood' });
  p.label('hoodSignLit', 'LASER ON', [0.14, 0.04], { at: [-0.5, T + 0.6, 0.081], ink: '#ffffff', bg: '#e02424', lit: true, hide: true });

  // ---- the bench
  const bx = -1.75, bz = 0.1;
  vial(p, 'vial', [bx - 0.3, B, bz - 0.2]);
  spatula(p, 'spatula', [bx - 0.25, B + 0.001, bz + 0.3], 15);
  tweezers(p, 'tweezers', [bx + 0.3, B, bz + 0.3], -12, 'chrome', { pick: 'tweezers' });
  washBottle(p, 'ipa', [bx + 0.55, B, bz - 0.15], 'IPA');
  tissueBox(p, 'tissue', [bx + 0.64, B, bz + 0.26]);
  p.group('slides', { at: [bx - 0.5, B, bz + 0.05], pick: 'slides' });
  p.rbox('slidesBox', [0.09, 0.03, 0.04], 0.004, { in: 'slides', at: [0, 0.015, 0], mat: 'navy' });
  for (let i = 0; i < 6; i++) p.box('slidesEdge' + i, [0.076, 0.003, 0.001], { in: 'slides', at: [0, 0.0315, -0.012 + i * 0.005], mat: 'glass' });
  p.group('slide', { at: [bx - 0.05, B, bz + 0.15], pick: 'slide' });
  p.box('slideGlass', [0.076, 0.001, 0.026], { in: 'slide', at: [0, 0.0005, 0], mat: 'glass' });
  p.box('slideFrost', [0.018, 0.0011, 0.026], { in: 'slide', at: [-0.029, 0.0005, 0], mat: 'paper' });
  p.cyl('slideFlat', 0.006, 0.0008, { in: 'slide', at: [0.005, 0.0014, 0], mat: 'powder', hide: true });
  p.lathe('slideHeap', [[0, 0.005], [0.003, 0.004], [0.007, 0.001]], { in: 'slide', at: [0.005, 0, 0], mat: 'powder', hide: true });
  p.box('slideCover', [0.076, 0.001, 0.026], { in: 'slide', at: [0.01, 0.02, 0.04], rot: [0, 20, 0], mat: 'glass', hide: true });
  p.group('si', { at: [bx + 0.15, B, bz + 0.05], pick: 'si' });
  p.rbox('siBox', [0.05, 0.012, 0.05], 0.003, { in: 'si', at: [0, 0.006, 0], mat: 'dark' });
  p.box('siChip', [0.012, 0.0006, 0.012], { in: 'si', at: [0, 0.0125, 0], mat: 'gunmetal' });
  p.label('siLegend', 'Si REF', [0.04, 0.01], { in: 'si', at: [0, 0.006, 0.0256], ink: '#ffffff' });
  p.group('goggles', { at: [bx + 0.3, B, bz - 0.1], pick: 'goggles' });
  p.rbox('gogglesL', [0.05, 0.035, 0.012], 0.006, { in: 'goggles', at: [-0.03, 0.02, 0], mat: 'amber' });
  p.rbox('gogglesR', [0.05, 0.035, 0.012], 0.006, { in: 'goggles', at: [0.03, 0.02, 0], mat: 'amber' });
  p.box('gogglesArm', [0.004, 0.006, 0.1], { in: 'goggles', at: [-0.057, 0.025, -0.05], mat: 'dark' });
  p.box('gogglesArm2', [0.004, 0.006, 0.1], { in: 'goggles', at: [0.057, 0.025, -0.05], mat: 'dark' });
  // ---- fittings: the screws, vents, plates, signs and services a real one has
  fit(p, 'fitSpec', { in: 'spec', at: [0, 0.12, 0], size: [0.95, 0.24, 0.5] }, { vent: false, plate: 'RAMAN SPECTROMETER\n532 / 785 nm' });
  // the laser's warning label and key switch, the fibre from laser to spectrometer, the feet of the microscope
  p.label('laserSign', 'LASER RADIATION\nCLASS 3B · avoid exposure to the beam', [0.3, 0.06], { in: 'laser', at: [0.05, 0.3, 0.046], ink: '#15191d', bg: '#ffc233', weight: 600 });
  for (const [k, x, z] of [[0, -0.09, -0.13], [1, 0.09, -0.13], [2, -0.09, 0.13], [3, 0.09, 0.13]]) p.cyl('scopeFoot' + k, 0.014, 0.008, { in: 'scope', at: [x, 0.004, z], mat: 'rubber' });
  for (let k = 0; k < 4; k++) p.cyl('specTopScrew' + k, 0.006, 0.004, { in: 'spec', at: [(k % 2 ? 1 : -1) * 0.44, 0.242, (k < 2 ? 1 : -1) * 0.22], mat: 'steel' });
  p.label('interlockSign', 'INTERLOCKED ENCLOSURE', [0.2, 0.022], { in: 'hood', at: [0, 0.571, 0.2], rot: [-90, 0, 0], ink: '#ffffff', bg: '#b02a2a' });
  return p.parts;
}

export const POSES = {
  'prep:flat': { slideFlat: { show: true } },
  'prep:heap': { slideHeap: { show: true } },
  doorOpen: { hoodDoor: { rot: [0, -110, 0] } },
  doorShut: { hoodDoor: { rot: [0, 0, 0] } },
  siLoaded: { siOn: { show: true }, siChip: { show: false } },
  siBack: { siOn: { show: false }, siChip: { show: true } },
  loaded: { slide: { show: false }, slideOn: { show: true } },
  'turret:x5': { turret: { rot: [0, 0, 0] } },
  'turret:x20': { turret: { rot: [0, -120, 0] } },
  'turret:x50': { turret: { rot: [0, -240, 0] } },
  beamOn: { beam: { show: true }, spot: { show: true }, hoodSignLit: { show: true } },
  beamOff: { beam: { show: false }, spot: { show: false }, hoodSignLit: { show: false } },
  scorched: { scorch: { show: true }, scorchRing: { show: true } },
  unloaded: { slideOn: { show: false }, slide: { show: true } },
};

export const VIEWS = {
  overview: { eye: [0.4, 1.75, 3.3], look: [-0.3, 1.05, 0] },
  bench: { eye: [-1.9, 1.3, 0.95], look: [-1.85, 0.96, 0.15] },
  slide: { eye: [-1.8, 1.08, 0.6], look: [-1.8, 0.93, 0.25] },
  machine: { eye: [-0.1, 1.6, 1.7], look: [-0.1, 1.15, -0.2] },
  scope: { eye: [-0.3, 1.35, 0.75], look: [-0.5, 1.15, -0.1] },
  stage: { eye: [-0.38, 1.2, 0.35], look: [-0.5, 1.1, -0.08] },
  pc: { eye: [1.42, 1.3, 1.25], look: [1.62, 1.08, 0.15] },
};

export const INFO = {
  ...ROOM_INFO,
  spec: { name: 'Spectrometer', text: 'Laser light goes out to the microscope; scattered light comes back, a filter removes the laser line, a grating spreads what is left and a cooled CCD records it. About one photon in ten million is Raman scattered.' },
  laser: { name: 'Laser', text: 'A single wavelength, here 532 nm (green) or 785 nm (near infrared). Class 3B: the open beam can damage an eye instantly. Keyed power supply.' },
  scope: { name: 'Microscope', text: 'An ordinary research microscope used both ways: it focuses the laser to a micron-sized spot and collects the scattered light through the same objective.' },
  turret: { name: 'Objectives', text: '×5, ×20 and ×50. Higher magnification means a smaller spot, more light collected, and a much shorter distance between lens and sample.' },
  stage: { name: 'Stage', text: 'Holds the slide and moves it in x and y. The focus knob raises the stage towards the objective.' },
  focusKnob: { name: 'Focus', text: 'Coarse and fine. Always focus by lowering the stage away from the lens, or by raising it while watching from the side.' },
  hood: { name: 'Enclosure', text: 'Makes the instrument Class 1: with the door shut no laser light can reach you. It also keeps room light, which has its own sharp lines, out of the spectrum.' },
  hoodDoor: { name: 'Enclosure door', text: 'Interlocked. Open it and the laser shutter closes; the laser cannot be opened onto the sample until it is shut.' },
  vial: { name: 'Sample', text: 'A few grains are plenty: the laser spot is about a micron across.' },
  spatula: { name: 'Spatula', text: 'For a few grains of powder, and for pressing them flat.' },
  tweezers: { name: 'Tweezers', text: 'For the silicon reference and small solid samples.' },
  ipa: { name: 'Isopropanol', text: 'For cleaning slides. Not for objectives: those are cleaned only by facility staff.' },
  tissue: { name: 'Lint-free wipes', text: 'For slides and the bench.' },
  slides: { name: 'Glass slides', text: 'Glass has a broad, weak Raman and fluorescence signal of its own, so the sample should be thick enough that the laser never reaches it. For thin samples use a metal or CaF₂ slide.' },
  slide: { name: 'Your slide', text: 'The sample should be flat, so that all of the spot is in focus at once.' },
  si: { name: 'Silicon reference', text: 'A chip of silicon wafer. Its single sharp line at 520.5 cm⁻¹ is the standard check of the wavenumber scale and of the instrument\u2019s throughput.' },
  goggles: { name: 'Laser safety glasses', text: 'Needed only if the enclosure is open with the interlock overridden, which is for trained staff. They are specific to a wavelength.' },
  bench: { name: 'Prep bench', text: 'Where the sample is put on a slide.' },
  pc: { name: 'Instrument PC', text: 'Shows the live microscope image, controls the laser power, grating and exposure, and collects the spectrum.' },
};
