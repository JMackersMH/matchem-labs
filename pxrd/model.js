// The Malvern Panalytical Empyrean, drawn from simple shapes: the enclosure and its sliding doors, the vertical
// theta-theta goniometer (tube arm on the left, detector arm on the right, the sample still and flat at the centre),
// the two stages this lab uses, and the prep bench. Sizes are close to the real thing (the cabinet is about
// 1.4 m wide and 1.95 m tall, the goniometer radius is 240 mm); it is a teaching model, not a drawing.
import { collector, room, fit, tag, ROOM_INFO, vial, washBottle, tissueBox, spatula, BENCH_Y as B } from '../shared/parts.js';

const GY = 1.36;      // the goniometer axis: height
const GZ = -0.2;      // and how far back the beam plane sits

export function buildModel() {
  const p = collector();
  room(p);

  // ---- the cabinet
  p.group('cabinet', { pick: 'enclosure' });
  p.box('base', [1.4, 0.85, 1.16], { in: 'cabinet', at: [0, 0.425, 0], mat: 'panel' });
  p.box('kick', [1.36, 0.08, 1.12], { in: 'cabinet', at: [0, 0.04, 0.03], mat: 'dark' });
  p.box('stripe', [1.41, 0.05, 1.17], { in: 'cabinet', at: [0, 0.8, 0], mat: 'blue' });
  p.box('back', [1.4, 1.1, 0.04], { in: 'cabinet', at: [0, 1.4, -0.56], mat: 'inside' });
  p.box('sideL', [0.04, 1.1, 1.16], { in: 'cabinet', at: [-0.68, 1.4, 0], mat: 'panel' });
  p.box('sideR', [0.04, 1.1, 1.16], { in: 'cabinet', at: [0.68, 1.4, 0], mat: 'panel' });
  p.box('roof', [1.4, 0.06, 1.16], { in: 'cabinet', at: [0, 1.98, 0], mat: 'panel' });
  p.box('deck', [1.32, 0.02, 1.1], { in: 'cabinet', at: [0, 0.86, 0], mat: 'steel' });
  p.box('lintel', [1.4, 0.1, 0.05], { in: 'cabinet', at: [0, 1.9, 0.555], mat: 'panel' });
  p.box('sill', [1.4, 0.05, 0.05], { in: 'cabinet', at: [0, 0.875, 0.555], mat: 'panelGrey' });

  p.group('doorL', { at: [-0.335, 1.385, 0.57], pick: 'doors' });
  p.box('doorLGlass', [0.66, 0.96, 0.016], { in: 'doorL', mat: 'leadGlass' });
  p.box('doorLHandle', [0.014, 0.14, 0.024], { in: 'doorL', at: [0.3, -0.34, 0.018], mat: 'darkSteel' });
  p.group('doorR', { at: [0.335, 1.385, 0.585], pick: 'doors' });
  p.box('doorRGlass', [0.66, 0.96, 0.016], { in: 'doorR', mat: 'leadGlass' });
  p.box('doorRHandle', [0.014, 0.14, 0.024], { in: 'doorR', at: [-0.3, -0.34, 0.018], mat: 'darkSteel' });

  p.group('doorButton', { at: [0.56, 0.7, 0.582], pick: 'doorButton' });
  p.box('doorButtonPlate', [0.1, 0.1, 0.006], { in: 'doorButton', mat: 'panelGrey' });
  p.cyl('doorButtonCap', 0.026, 0.02, { in: 'doorButton', at: [0, 0, 0.01], rot: [90, 0, 0], mat: 'green' });

  p.group('lamps', { at: [0, 2.01, 0.42], pick: 'lamps' });
  p.box('lampHousing', [0.5, 0.012, 0.1], { in: 'lamps', mat: 'dark' });
  p.box('lampXray', [0.2, 0.06, 0.07], { in: 'lamps', at: [-0.12, 0.036, 0], mat: 'amberLit' });
  p.box('lampShutterOff', [0.14, 0.06, 0.07], { in: 'lamps', at: [0.14, 0.036, 0], mat: 'lampOff' });
  p.box('lampShutterOn', [0.14, 0.06, 0.07], { in: 'lamps', at: [0.14, 0.036, 0], mat: 'redLit', hide: true });

  // ---- the goniometer
  p.group('gonio', { at: [0, GY, 0], pick: 'gonio' });
  p.cyl('gonioPlate', 0.37, 0.07, { in: 'gonio', at: [0, 0, -0.5], rot: [90, 0, 0], mat: 'darkSteel' });
  p.cyl('gonioHub', 0.11, 0.1, { in: 'gonio', at: [0, 0, -0.43], rot: [90, 0, 0], mat: 'steel' });
  p.box('gonioFoot', [0.5, 0.2, 0.3], { in: 'gonio', at: [0, -0.4, -0.42], mat: 'darkSteel' });

  // the tube arm: at rest it lies along -x; turning it about z lifts the tube by theta
  p.group('tubeArm', { at: [0, GY, 0], rot: [0, 0, -10] });
  p.box('tubeCarrier', [0.34, 0.08, 0.06], { in: 'tubeArm', at: [-0.22, 0, -0.44], mat: 'steel' });
  p.group('tube', { in: 'tubeArm', at: [-0.335, 0, GZ], pick: 'tube' });
  p.box('tubeShield', [0.11, 0.17, 0.2], { in: 'tube', at: [0, 0, -0.03], mat: 'panelGrey' });
  p.box('tubeBracket', [0.08, 0.08, 0.16], { in: 'tube', at: [0, 0, -0.17], mat: 'steel' });
  p.cyl('tubeBody', 0.032, 0.2, { in: 'tube', at: [0, 0.16, -0.03], mat: 'chrome' });
  p.cyl('tubeCable', 0.012, 0.16, { in: 'tube', at: [0, 0.33, -0.03], mat: 'rubber' });
  p.box('shutterBlock', [0.03, 0.06, 0.07], { in: 'tube', at: [0.068, 0, 0], mat: 'dark' });
  p.group('optics', { in: 'tubeArm', at: [-0.2, 0, GZ], pick: 'optics' });
  p.box('opticBBHD', [0.1, 0.085, 0.1], { in: 'optics', mat: 'blue' });
  p.box('opticMirror', [0.13, 0.1, 0.1], { in: 'optics', mat: 'orange', hide: true });
  p.box('opticRail', [0.16, 0.03, 0.2], { in: 'optics', at: [0, -0.01, -0.14], mat: 'steel' });
  p.group('mask', { in: 'tubeArm', at: [-0.125, 0, GZ], pick: 'mask' });
  p.box('maskHolder', [0.016, 0.085, 0.1], { in: 'mask', mat: 'dark' });
  p.box('maskPlate', [0.004, 0.11, 0.03], { in: 'mask', at: [0, 0.03, 0], mat: 'brass' });
  p.cyl('beamIn', 0.004, 0.26, { in: 'tubeArm', at: [-0.135, 0, GZ], rot: [0, 0, 90], mat: 'beam', hide: true });

  // the detector arm, the mirror image
  p.group('detArm', { at: [0, GY, 0], rot: [0, 0, 10] });
  p.box('detCarrier', [0.34, 0.08, 0.06], { in: 'detArm', at: [0.22, 0, -0.44], mat: 'steel' });
  p.group('soller', { in: 'detArm', at: [0.135, 0, GZ], pick: 'soller' });
  p.box('sollerBody', [0.06, 0.085, 0.1], { in: 'soller', mat: 'dark' });
  p.box('sollerRail', [0.16, 0.03, 0.2], { in: 'soller', at: [0.04, -0.01, -0.14], mat: 'steel' });
  p.group('detector', { in: 'detArm', at: [0.26, 0, GZ], pick: 'detector' });
  p.box('pixcel', [0.11, 0.12, 0.15], { in: 'detector', mat: 'black' });
  p.box('pixcelWindow', [0.004, 0.05, 0.09], { in: 'detector', at: [-0.057, 0, 0], mat: 'silicon' });
  p.box('pixcelBadge', [0.06, 0.02, 0.004], { in: 'detector', at: [0, 0.03, 0.077], mat: 'blue' });
  p.box('pixcelBracket', [0.07, 0.07, 0.18], { in: 'detector', at: [0, 0, -0.16], mat: 'steel' });
  p.cyl('beamOut', 0.004, 0.2, { in: 'detArm', at: [0.1, 0, GZ], rot: [0, 0, 90], mat: 'beam', hide: true });

  // ---- the stages. The sample surface sits on the goniometer axis.
  p.group('stageFlat', { at: [0, GY, GZ], pick: 'stage' });
  p.cyl('spinnerBody', 0.06, 0.1, { in: 'stageFlat', at: [0, -0.066, 0], mat: 'steel' });
  p.cyl('spinnerCup', 0.034, 0.012, { in: 'stageFlat', at: [0, -0.012, 0], mat: 'darkSteel' });
  p.box('spinnerArm', [0.1, 0.06, 0.26], { in: 'stageFlat', at: [0, -0.1, -0.16], mat: 'darkSteel' });
  p.group('holderInStage', { in: 'stageFlat', hide: true });
  p.cyl('holderInStageRing', 0.0255, 0.008, { in: 'holderInStage', at: [0, -0.004, 0], mat: 'steel' });
  p.cyl('holderInStagePowder', 0.0135, 0.0084, { in: 'holderInStage', at: [0, -0.004, 0], mat: 'powder' });

  p.group('stageCap', { at: [0, GY, GZ], pick: 'stage', hide: true });
  p.box('capSpinnerBody', [0.1, 0.1, 0.12], { in: 'stageCap', at: [0, 0, -0.2], mat: 'steel' });
  p.cyl('capSpindle', 0.014, 0.07, { in: 'stageCap', at: [0, 0, -0.105], rot: [90, 0, 0], mat: 'darkSteel' });
  p.box('capSpinnerArm', [0.1, 0.06, 0.12], { in: 'stageCap', at: [0, -0.08, -0.2], mat: 'darkSteel' });
  p.group('capInStage', { in: 'stageCap', hide: true });
  p.cyl('capHeadInStage', 0.016, 0.03, { in: 'capInStage', at: [0, 0, -0.055], rot: [90, 0, 0], mat: 'brass' });
  p.cyl('capPinInStage', 0.003, 0.02, { in: 'capInStage', at: [0, 0, -0.03], rot: [90, 0, 0], mat: 'brass' });
  p.cyl('capGlassInStage', 0.0016, 0.085, { in: 'capInStage', at: [0, 0, 0.012], rot: [90, 0, 0], mat: 'quartz' });
  p.cyl('capPowderInStage', 0.0012, 0.05, { in: 'capInStage', at: [0, 0, 0.012], rot: [90, 0, 0], mat: 'powder' });

  // ---- the prep bench (bench top at y = B; the bench group is at x -1.75, z 0.1)
  const bx = -1.75, bz = 0.1;
  p.group('mortar', { at: [bx - 0.5, B, bz + 0.12], pick: 'mortar' });
  p.lathe('mortarBowl', [[0, 0], [0.04, 0], [0.056, 0.014], [0.064, 0.042], [0.066, 0.048], [0.06, 0.048], [0.054, 0.03], [0.04, 0.012], [0, 0.009]], { in: 'mortar', mat: 'agate' });
  p.lathe('mortarSpout', [[0.06, 0.046], [0.075, 0.05]], { in: 'mortar', mat: 'agate', seg: 3, rot: [0, 30, 0] });
  p.lathe('powderCoarse', [[0, 0.0105], [0.028, 0.012], [0.04, 0.016]], { in: 'mortar', mat: 'powderCoarse' });
  p.lathe('powderFine', [[0, 0.0115], [0.03, 0.013], [0.043, 0.019]], { in: 'mortar', mat: 'powder', hide: true });
  p.group('pestle', { at: [bx - 0.478, B + 0.074, bz + 0.12], rot: [0, 0, -22], pick: 'mortar' });
  p.lathe('pestleShaft', [[0, -0.06], [0.012, -0.058], [0.018, -0.048], [0.016, -0.036], [0.01, -0.012], [0.0085, 0.03], [0.011, 0.052], [0.008, 0.06], [0, 0.062]], { in: 'pestle', mat: 'agate' });

  vial(p, 'vial', [bx - 0.66, B, bz - 0.12], { powder: 'powderCoarse' });
  spatula(p, 'spatula', [bx - 0.4, B + 0.001, bz + 0.27], 25);

  // the three flat-plate holders, side by side
  p.group('cavity', { at: [bx - 0.22, B, bz + 0.12], pick: 'cavity' });
  p.box('prepBlock', [0.075, 0.012, 0.075], { in: 'cavity', at: [0, 0.006, 0], mat: 'steel' });
  p.cyl('cavityRing', 0.0255, 0.008, { in: 'cavity', at: [0, 0.016, 0], mat: 'chrome' });
  p.cyl('cavityWell', 0.0135, 0.0082, { in: 'cavity', at: [0, 0.016, 0], mat: 'dark' });
  p.cyl('cavityPowder', 0.0135, 0.0086, { in: 'cavity', at: [0, 0.016, 0], mat: 'powder', hide: true });
  p.group('zbg', { at: [bx - 0.1, B, bz + 0.12], pick: 'zbg' });
  p.cyl('zbgRing', 0.0255, 0.008, { in: 'zbg', at: [0, 0.004, 0], mat: 'chrome' });
  p.cyl('zbgPlate', 0.016, 0.0084, { in: 'zbg', at: [0, 0.004, 0], mat: 'silicon' });
  p.cyl('zbgPowder', 0.008, 0.0088, { in: 'zbg', at: [0, 0.004, 0], mat: 'powder', hide: true });
  p.group('slide', { at: [bx + 0.03, B, bz + 0.12], pick: 'slide' });
  p.box('slideGlass', [0.076, 0.0012, 0.026], { in: 'slide', at: [0, 0.0006, 0], mat: 'glass' });
  p.box('slidePowder', [0.024, 0.0016, 0.018], { in: 'slide', at: [0, 0.0008, 0], mat: 'powder', hide: true });

  tissueBox(p, 'tissue', [bx + 0.52, B, bz + 0.2]);
  washBottle(p, 'ipa', [bx + 0.66, B, bz - 0.16], 'IPA');

  // the capillary kit
  p.group('capBox', { at: [bx + 0.14, B, bz - 0.18], pick: 'capBox' });
  p.box('capBoxBody', [0.11, 0.014, 0.03], { in: 'capBox', at: [0, 0.007, 0], mat: 'white' });
  p.group('capillary', { at: [bx + 0.2, B + 0.004, bz + 0.12], pick: 'capillary' });
  p.cyl('capGlass', 0.0016, 0.08, { in: 'capillary', rot: [0, 0, 90], mat: 'quartz' });
  p.cyl('capFunnel', 0.0016, 0.012, { in: 'capillary', at: [0.046, 0, 0], rot: [0, 0, -90], rTop: 0.004, mat: 'quartz' });
  p.cyl('capFill', 0.0012, 0.035, { in: 'capillary', at: [-0.02, 0, 0], rot: [0, 0, 90], mat: 'powder', hide: true });
  p.sph('capSeal', 0.003, { in: 'capillary', at: [0.02, 0, 0], mat: 'wax', hide: true });
  p.group('wax', { at: [bx + 0.28, B, bz - 0.17], pick: 'wax' });
  p.cyl('waxPot', 0.022, 0.02, { in: 'wax', at: [0, 0.01, 0], mat: 'dark' });
  p.cyl('waxFill', 0.019, 0.004, { in: 'wax', at: [0, 0.02, 0], mat: 'wax' });
  p.group('gonioHead', { at: [bx + 0.36, B, bz + 0.12], pick: 'gonioHead' });
  p.cyl('headBase', 0.016, 0.03, { in: 'gonioHead', at: [0, 0.015, 0], mat: 'brass' });
  p.cyl('headArcs', 0.012, 0.012, { in: 'gonioHead', at: [0, 0.036, 0], mat: 'darkSteel' });
  p.cyl('headPin', 0.003, 0.02, { in: 'gonioHead', at: [0, 0.052, 0], mat: 'brass' });
  p.cyl('headCap', 0.0016, 0.08, { in: 'gonioHead', at: [0, 0.1, 0], mat: 'quartz', hide: true });
  p.cyl('headCapPowder', 0.0012, 0.045, { in: 'gonioHead', at: [0, 0.105, 0], mat: 'powder', hide: true });
  p.group('scope', { at: [bx + 0.5, B, bz - 0.12], pick: 'scope' });
  p.box('scopeBase', [0.1, 0.012, 0.12], { in: 'scope', at: [0, 0.006, 0], mat: 'dark' });
  p.cyl('scopePost', 0.008, 0.16, { in: 'scope', at: [0, 0.09, -0.045], mat: 'steel' });
  p.cyl('scopeTube', 0.014, 0.1, { in: 'scope', at: [0, 0.15, -0.005], rot: [55, 0, 0], mat: 'dark' });
  p.cyl('scopeEye', 0.017, 0.02, { in: 'scope', at: [0, 0.185, 0.045], rot: [55, 0, 0], mat: 'rubber' });

  detail(p, bx, bz);
  // ---- fittings: the screws, vents, plates, signs and services a real one has
  fit(p, 'fitBase', { in: 'cabinet', at: [0, 0.42, 0], size: [1.4, 0.85, 1.16] }, { plate: 'X-RAY DIFFRACTOMETER\n45 kV · 40 mA · Cu Kα\nSN 2203-0417' });
  fit(p, 'fitTop', { in: 'cabinet', at: [0, 1.4, 0], size: [1.44, 1.1, 1.16] }, { vent: false, mains: false });
  // cooling water for the tube: flow and return down the back, and the cable entry on the roof
  for (const [k, x, c] of [['In', -0.42, 'blue'], ['Out', -0.34, 'red']]) {
    p.cyl('water' + k, 0.011, 0.62, { in: 'cabinet', at: [x, 0.36, -0.6], mat: c });
    p.cyl('water' + k + 'Nut', 0.016, 0.03, { in: 'cabinet', at: [x, 0.68, -0.6], mat: 'brass' });
    p.cyl('water' + k + 'Elbow', 0.011, 0.05, { in: 'cabinet', at: [x, 0.69, -0.585], rot: [90, 0, 0], mat: 'brass' });
  }
  tag(p, 'waterTag', 'COOLING WATER', { in: 'cabinet', at: [-0.38, 0.78, -0.582], rot: [0, 180, 0] });
  p.rbox('roofGland', [0.2, 0.06, 0.14], 0.008, { in: 'cabinet', at: [0.45, 2.04, -0.42], mat: 'panelGrey' });
  for (let k = 0; k < 3; k++) p.cyl('roofGlandCable' + k, 0.01, 0.1, { in: 'cabinet', at: [0.39 + k * 0.06, 2.1, -0.42], mat: 'rubber' });
  for (const [k, x] of [[0, -0.6], [1, 0.6]]) for (const [j, z] of [[0, -0.5], [1, 0.5]]) p.cyl('lift' + k + j, 0.018, 0.03, { in: 'cabinet', at: [x, 2.025, z], mat: 'steel' });
  for (const [k, x] of [[0, -0.68], [1, 0.0], [2, 0.68]]) for (const [j, y] of [[0, 1.0], [1, 1.8]]) p.box('hinge' + k + j, [0.03, 0.09, 0.02], { in: 'cabinet', at: [x, y, 0.585], mat: 'steel' });
  return p.parts;
}

// The finer things: legends and stickers, the goniometer's scale, cables and hoses, the sample changer, the beam
// knife, and what else lives on a diffraction prep bench. Nothing here is needed by a step; it is there to be
// recognised.
function detail(p, bx, bz) {
  // ---- the cabinet
  for (const [i, x] of [[0, -0.345], [1, 0.345]]) {
    p.box('baseDoor' + i, [0.66, 0.5, 0.008], { in: 'cabinet', at: [x, 0.37, 0.584], mat: 'panelGrey' });
    p.cyl('baseDoorPull' + i, 0.006, 0.16, { in: 'cabinet', at: [x * 0.16, 0.45, 0.598], mat: 'chrome' });
  }
  for (let i = 0; i < 6; i++) p.box('baseVent' + i, [0.42, 0.006, 0.004], { in: 'cabinet', at: [-0.345, 0.16 + i * 0.02, 0.59], mat: 'key' });
  p.box('doorRailTop', [1.4, 0.018, 0.03], { in: 'cabinet', at: [0, 1.875, 0.578], mat: 'gunmetal' });
  p.box('doorRailBottom', [1.4, 0.018, 0.03], { in: 'cabinet', at: [0, 0.895, 0.578], mat: 'gunmetal' });
  p.box('cabinLight', [1.1, 0.015, 0.05], { in: 'cabinet', at: [0, 1.94, 0.3], mat: 'whiteLit' });
  p.label('stickerTrefoil', '☢', [0.07, 0.07], { in: 'cabinet', at: [-0.63, 1.9, 0.5815], bg: '#f2c81e' });
  p.label('stickerCaution', 'CAUTION\nX-RAYS', [0.13, 0.065], { in: 'cabinet', at: [-0.52, 1.9, 0.5815], bg: '#f2c81e' });
  p.rbox('generatorPanel', [0.27, 0.07, 0.012], 0.005, { in: 'cabinet', at: [0.42, 1.9, 0.584], mat: 'dark' });
  p.label('generatorReadout', '45 kV    40 mA', [0.23, 0.04], { in: 'cabinet', at: [0.42, 1.9, 0.5905], ink: '#7dff9a', bg: '#0b1218', lit: true });
  p.label('lampLegendX', 'X-RAYS ON', [0.18, 0.04], { in: 'lamps', at: [-0.12, 0.036, 0.0356], ink: '#3a2a00' });
  p.label('lampLegendS', 'SHUTTER OPEN', [0.13, 0.034], { in: 'lamps', at: [0.14, 0.036, 0.0358], ink: '#ffffff' });
  p.label('doorButtonLegend', 'DOOR UNLOCK', [0.1, 0.022], { in: 'cabinet', at: [0.56, 0.632, 0.585], bg: '#eceff1' });
  p.group('estop', { at: [-0.56, 0.7, 0.582], pick: 'estop' });
  p.cyl('estopPlate', 0.042, 0.006, { in: 'estop', at: [0, 0, 0.003], rot: [90, 0, 0], mat: 'sharps' });
  p.cyl('estopStem', 0.014, 0.02, { in: 'estop', at: [0, 0, 0.014], rot: [90, 0, 0], mat: 'dark' });
  p.lathe('estopButton', [[0, 0.03], [0.02, 0.029], [0.027, 0.024], [0.027, 0.018], [0.014, 0.016]], { in: 'estop', rot: [90, 0, 0], mat: 'red' });
  p.label('estopLegend', 'EMERGENCY STOP', [0.11, 0.02], { in: 'cabinet', at: [-0.56, 0.636, 0.585], bg: '#f2c81e' });

  // ---- the goniometer: a graduated ring, the hub's bolts
  p.torus('gonioRing', 0.345, 0.005, { in: 'gonio', at: [0, 0, -0.462], rot: [90, 0, 0], mat: 'chrome' });
  for (let i = 0; i < 36; i++) {
    const a = i * 10 * Math.PI / 180;
    p.box('gonioTick' + i, [0.003, i % 3 === 0 ? 0.03 : 0.015, 0.002], { in: 'gonio', at: [0.322 * Math.cos(a), 0.322 * Math.sin(a), -0.4635], rot: [0, 0, i * 10 - 90], mat: 'white' });
  }
  for (let i = 0; i < 6; i++) {
    const a = i * 60 * Math.PI / 180;
    p.cyl('gonioBolt' + i, 0.008, 0.01, { in: 'gonio', at: [0.08 * Math.cos(a), 0.08 * Math.sin(a), -0.377], rot: [90, 0, 0], mat: 'dark' });
  }
  p.cyl('gonioCap', 0.045, 0.012, { in: 'gonio', at: [0, 0, -0.375], rot: [90, 0, 0], mat: 'chrome' });

  // ---- the tube: its warning label, cooling water, the high-tension cable
  p.label('tubeTrefoil', '☢', [0.05, 0.05], { in: 'tube', at: [0, 0.045, 0.0705], bg: '#f2c81e' });
  p.label('tubePlate', 'Cu  45 kV', [0.08, 0.024], { in: 'tube', at: [0, -0.045, 0.0705], bg: '#eceff1' });
  p.cyl('tubeWaterIn', 0.008, 0.2, { in: 'tube', at: [-0.03, -0.06, -0.21], rot: [90, 0, 0], mat: 'hose' });
  p.cyl('tubeWaterOut', 0.008, 0.2, { in: 'tube', at: [0.03, -0.06, -0.21], rot: [90, 0, 0], mat: 'hoseRed' });
  p.torus('tubeCollar', 0.033, 0.004, { in: 'tube', at: [0, 0.262, -0.03], mat: 'gunmetal' });
  p.cyl('tubeCableBend', 0.012, 0.13, { in: 'tube', at: [0, 0.455, -0.075], rot: [-50, 0, 0], mat: 'rubber' });
  p.cyl('tubeCableBack', 0.012, 0.16, { in: 'tube', at: [0, 0.497, -0.2], rot: [90, 0, 0], mat: 'rubber' });

  // ---- the optics: knobs, slots and what each module is
  p.cyl('bbhdKnob', 0.012, 0.012, { in: 'opticBBHD', at: [0, 0.048, 0.02], mat: 'chrome' });
  p.box('bbhdSlot', [0.004, 0.07, 0.08], { in: 'opticBBHD', at: [0.052, 0, 0], mat: 'dark' });
  p.label('bbhdLegend', 'BBHD', [0.07, 0.026], { in: 'opticBBHD', at: [0, 0.012, 0.0506], ink: '#ffffff' });
  p.cyl('mirrorScrewA', 0.006, 0.012, { in: 'opticMirror', at: [-0.035, 0.055, 0.02], mat: 'chrome' });
  p.cyl('mirrorScrewB', 0.006, 0.012, { in: 'opticMirror', at: [0.035, 0.055, 0.02], mat: 'chrome' });
  p.label('mirrorLegend', 'FOCUSING MIRROR', [0.11, 0.022], { in: 'opticMirror', at: [0, 0.012, 0.0506], ink: '#2a1a00' });
  p.box('divSlit', [0.01, 0.075, 0.09], { in: 'mask', at: [0.016, 0, 0], mat: 'gunmetal' });
  p.label('sollerLegend', 'SOLLER 0.04 rad', [0.055, 0.014], { in: 'soller', at: [0, 0.02, 0.0506], ink: '#ffffff' });
  for (let i = 0; i < 5; i++) p.box('sollerFoil' + i, [0.05, 0.002, 0.09], { in: 'soller', at: [0, 0.045 + i * 0.004, 0], mat: 'aluminium' });

  // ---- the detector: cooling fins, its cable, a status light
  for (let i = 0; i < 5; i++) p.box('pixcelFin' + i, [0.012, 0.1, 0.004], { in: 'detector', at: [0.061, 0, -0.06 + i * 0.03], mat: 'gunmetal' });
  p.cyl('pixcelCable', 0.008, 0.16, { in: 'detector', at: [0.03, 0.03, -0.15], rot: [90, 0, 0], mat: 'cable' });
  p.box('pixcelLed', [0.008, 0.008, 0.002], { in: 'detector', at: [-0.035, -0.045, 0.0755], mat: 'greenLit' });

  // ---- the flat-plate stage: clamp ring, height stage, and the beam knife over the sample
  p.torus('spinnerClamp', 0.031, 0.003, { in: 'stageFlat', at: [0, -0.006, 0], mat: 'chrome' });
  p.box('spinnerZ', [0.15, 0.03, 0.15], { in: 'stageFlat', at: [0, -0.13, 0], mat: 'gunmetal' });
  p.cyl('spinnerCable', 0.007, 0.2, { in: 'stageFlat', at: [0.05, -0.1, -0.12], rot: [90, 0, 0], mat: 'cable' });
  p.group('knife', { in: 'stageFlat', pick: 'knife' });
  p.box('knifePost', [0.012, 0.085, 0.012], { in: 'knife', at: [0, 0.035, -0.085], mat: 'gunmetal' });
  p.box('knifeArm', [0.012, 0.012, 0.075], { in: 'knife', at: [0, 0.072, -0.05], mat: 'gunmetal' });
  p.box('knifeBlade', [0.0015, 0.06, 0.036], { in: 'knife', at: [0, 0.038, -0.004], mat: 'chrome' });

  // ---- the capillary stage: the spinner's motor and the head's adjusters
  p.cyl('capMotor', 0.035, 0.08, { in: 'stageCap', at: [0, 0, -0.29], rot: [90, 0, 0], mat: 'dark' });
  p.box('capSlideInStage', [0.028, 0.028, 0.006], { in: 'capInStage', at: [0, 0, -0.037], mat: 'gunmetal' });
  for (const [i, x, y, rz] of [[0, 0.019, 0, 90], [1, -0.019, 0, 90], [2, 0, 0.019, 0], [3, 0, -0.019, 0]]) {
    p.cyl('capScrewInStage' + i, 0.003, 0.012, { in: 'capInStage', at: [x, y, -0.052], rot: [0, 0, rz], mat: 'chrome' });
  }

  // ---- the sample changer's magazine, on the deck
  p.group('changer', { at: [0.43, 0.87, 0.14], pick: 'changer' });
  p.rbox('changerTray', [0.2, 0.02, 0.37], 0.005, { in: 'changer', at: [0, 0.01, 0], mat: 'gunmetal' });
  const fills = ['powder', 'powderCoarse', 'cream', 'white', 'carbon'];
  for (let i = 0; i < 15; i++) {
    const x = -0.062 + (i % 3) * 0.062, z = -0.145 + Math.floor(i / 3) * 0.0725;
    p.cyl('changerRing' + i, 0.0255, 0.008, { in: 'changer', at: [x, 0.024, z], mat: 'chrome' });
    p.cyl('changerWell' + i, 0.0135, 0.0083, { in: 'changer', at: [x, 0.024, z], mat: i < 5 ? fills[i] : 'dark' });
  }

  // ---- the bench: the rest of the holder kit
  p.cyl('prepStamp', 0.012, 0.028, { in: 'cavity', at: [0.062, 0.014, -0.03], mat: 'chrome' });
  p.cyl('prepStampKnob', 0.015, 0.009, { in: 'cavity', at: [0.062, 0.0325, -0.03], mat: 'dark' });
  p.cyl('prepBackPlate', 0.0255, 0.002, { in: 'cavity', at: [0.066, 0.001, 0.04], mat: 'steel' });
  for (const [i, x] of [[0, -0.03], [1, 0.03]]) p.cyl('prepClamp' + i, 0.004, 0.012, { in: 'cavity', at: [x, 0.018, -0.03], mat: 'dark' });
  p.box('levelGlass', [0.05, 0.003, 0.05], { at: [bx - 0.22, B + 0.0015, bz - 0.03], mat: 'glass' });
  p.rbox('slideBox', [0.085, 0.03, 0.036], 0.004, { at: [bx + 0.03, B + 0.015, bz - 0.01], mat: 'white' });
  p.label('slideBoxLegend', 'MICROSCOPE SLIDES', [0.075, 0.016], { at: [bx + 0.03, B + 0.015, bz + 0.0085], bg: '#1f6fb5', ink: '#ffffff' });
  p.lathe('weighBoat', [[0, 0.0006], [0.02, 0.0006], [0.031, 0.009]], { at: [bx - 0.64, B, bz + 0.25], mat: 'ceramic', seg: 4, rot: [0, 45, 0] });
  p.lathe('weighBoatPowder', [[0, 0.004], [0.006, 0.003], [0.012, 0.001]], { at: [bx - 0.64, B, bz + 0.25], mat: 'powderCoarse' });

  // the capillary kit: spares in their box, a file to make them ring, a stick of wax
  for (let i = 0; i < 5; i++) p.cyl('capSpare' + i, 0.0013, 0.095, { in: 'capBox', at: [0, 0.0155, -0.009 + i * 0.0045], rot: [0, 0, 90], mat: 'quartz' });
  p.label('capBoxLegend', 'Ø 0.5 mm  BOROSILICATE', [0.1, 0.011], { in: 'capBox', at: [0, 0.007, 0.0152], bg: '#f4f6f7' });
  p.group('capFile', { at: [bx + 0.12, B, bz + 0.03], rot: [0, -24, 0] });
  p.box('capFileBlade', [0.1, 0.0016, 0.007], { in: 'capFile', at: [0, 0.001, 0], mat: 'gunmetal' });
  p.cyl('capFileHandle', 0.006, 0.055, { in: 'capFile', at: [-0.075, 0.006, 0], rot: [0, 0, 90], mat: 'red' });
  p.cyl('waxStick', 0.004, 0.06, { in: 'wax', at: [0.04, 0.004, 0.01], rot: [90, 0, 60], mat: 'wax' });
  p.cyl('headFlange', 0.02, 0.004, { in: 'gonioHead', at: [0, 0.002, 0], mat: 'chrome' });
  p.box('headSlide', [0.026, 0.006, 0.026], { in: 'gonioHead', at: [0, 0.045, 0], mat: 'gunmetal' });
  for (const [i, x, z, r] of [[0, 0.015, 0, [0, 0, 90]], [1, -0.015, 0, [0, 0, 90]], [2, 0, 0.015, [90, 0, 0]], [3, 0, -0.015, [90, 0, 0]]]) {
    p.cyl('headScrew' + i, 0.0025, 0.012, { in: 'gonioHead', at: [x, 0.036, z], rot: r, mat: 'chrome' });
  }
  // the alignment microscope: a second eyepiece, the focus knob, the spindle the head sits on
  p.cyl('scopeEyeB', 0.017, 0.02, { in: 'scope', at: [0.036, 0.185, 0.045], rot: [55, 0, 0], mat: 'rubber' });
  p.cyl('scopeTubeB', 0.014, 0.1, { in: 'scope', at: [0.036, 0.15, -0.005], rot: [55, 0, 0], mat: 'dark' });
  p.rbox('scopeHead', [0.08, 0.05, 0.06], 0.008, { in: 'scope', at: [0.018, 0.115, -0.035], mat: 'cream' });
  p.cyl('scopeKnob', 0.013, 0.11, { in: 'scope', at: [0.018, 0.1, -0.05], rot: [0, 0, 90], mat: 'dark' });
  p.cyl('scopeObjective', 0.016, 0.03, { in: 'scope', at: [0.018, 0.078, -0.03], mat: 'chrome' });
  p.box('scopeSpindle', [0.03, 0.022, 0.03], { in: 'scope', at: [0.018, 0.023, 0.02], mat: 'gunmetal' });

  // sharps: where broken and used capillaries go
  p.group('sharps', { at: [bx + 0.7, B, bz + 0.04], pick: 'sharps' });
  p.rbox('sharpsBody', [0.1, 0.13, 0.1], 0.008, { in: 'sharps', at: [0, 0.065, 0], mat: 'sharps' });
  p.rbox('sharpsLid', [0.106, 0.022, 0.106], 0.006, { in: 'sharps', at: [0, 0.139, 0], mat: 'red' });
  p.box('sharpsFlap', [0.05, 0.003, 0.05], { in: 'sharps', at: [0, 0.151, 0], mat: 'dark' });
  p.label('sharpsLegend', 'SHARPS', [0.08, 0.028], { in: 'sharps', at: [0, 0.075, 0.0506], ink: '#a01010' });
}

export const POSES = {
  cfgFlat: { stageFlat: { show: true }, stageCap: { show: false }, opticBBHD: { show: true }, opticMirror: { show: false } },
  cfgCap: { stageFlat: { show: false }, stageCap: { show: true }, opticBBHD: { show: false }, opticMirror: { show: true } },
  ground: { powderCoarse: { show: false }, powderFine: { show: true } },
  'filled:cavity': { cavityPowder: { show: true } },
  'filled:zbg': { zbgPowder: { show: true } },
  'filled:slide': { slidePowder: { show: true } },
  doorsOpen: { doorL: { at: [-0.86, 1.385, 0.57] }, doorR: { at: [0.86, 1.385, 0.585] } },
  doorsShut: { doorL: { at: [-0.335, 1.385, 0.57] }, doorR: { at: [0.335, 1.385, 0.585] } },
  'mounted:cavity': { holderInStage: { show: true }, cavityRing: { show: false }, cavityPowder: { show: false }, cavityWell: { show: false } },
  'mounted:zbg': { holderInStage: { show: true }, zbg: { show: false } },
  'mounted:slide': { holderInStage: { show: true }, slide: { show: false } },
  capFilled: { capFill: { show: true } },
  capSealed: { capSeal: { show: true } },
  capOnHead: { capillary: { show: false }, headCap: { show: true }, headCapPowder: { show: true } },
  capMounted: { capInStage: { show: true }, gonioHead: { show: false } },
  shutterOpen: { lampShutterOn: { show: true }, lampShutterOff: { show: false }, beamIn: { show: true }, beamOut: { show: true } },
  holderOut: { holderInStage: { show: false }, capInStage: { show: false } },
};

export const VIEWS = {
  overview: { eye: [0.5, 1.75, 3.9], look: [-0.1, 1.15, 0] },
  bench: { eye: [-2.1, 1.3, 0.95], look: [-2.1, 0.95, 0.2] },
  holders: { eye: [-1.85, 1.2, 0.72], look: [-1.85, 0.93, 0.2] },
  capKit: { eye: [-1.48, 1.2, 0.72], look: [-1.48, 0.95, 0.12] },
  machine: { eye: [0.25, 1.5, 2.5], look: [0, 1.3, 0] },
  gonio: { eye: [0.12, 1.52, 1.12], look: [0, 1.36, -0.2] },
  stage: { eye: [0.1, 1.5, 0.5], look: [0, 1.36, -0.2] },
  pc: { eye: [1.42, 1.3, 1.25], look: [1.62, 1.08, 0.15] },
};

export const INFO = {
  ...ROOM_INFO,
  enclosure: { name: 'Enclosure', text: 'A fully shielded cabinet. The X-ray tube can only fire a beam into it while both doors are shut and the interlocks are made.' },
  doors: { name: 'Sliding doors', text: 'Lead-glass doors with safety interlocks. They are locked while the shutter is open; unlock them with the button, never by force.' },
  doorButton: { name: 'Door unlock button', text: 'Press and wait for the lock to release before sliding the doors. It will not release while the shutter is open.' },
  lamps: { name: 'Warning lamps', text: 'The amber lamp is lit whenever the generator is on (X-rays are being made inside the tube). The red lamp is lit only while the shutter is open and a beam is in the enclosure.' },
  gonio: { name: 'Goniometer', text: 'A vertical theta-theta goniometer, 240 mm radius. The sample stays flat and still; the tube and the detector each rise by theta, so the detector sees 2-theta.' },
  tube: { name: 'X-ray tube and shield', text: 'A sealed copper tube (Cu K-alpha, 1.5406 Å), normally run at 45 kV and 40 mA. The shutter sits at its window.' },
  optics: { name: 'Incident-beam optics (PreFIX)', text: 'A swappable, pre-aligned module. Blue here: Bragg-Brentano HD for flat plates. Orange: the focusing mirror used with capillaries.' },
  mask: { name: 'Beam mask and slits', text: 'The mask sets the beam width across the sample and the divergence slit its length along it. Both must keep the beam on the powder, not the holder.' },
  soller: { name: 'Soller slits and anti-scatter slit', text: 'Thin parallel foils that limit axial divergence (0.04 rad is common), which sharpens the low-angle peak shapes.' },
  detector: { name: 'PIXcel detector', text: 'A solid-state strip detector. In scanning line mode its roughly 3.3° window sweeps along 2-theta, so every step is counted by many strips.' },
  stage: { name: 'Sample stage', text: 'Flat plates go in the reflection-transmission spinner; capillaries go on the capillary spinner. Changing a stage is a job for trained users or staff.' },
  mortar: { name: 'Agate mortar and pestle', text: 'For grinding by hand to a fine, flour-like powder. Agate is hard and does not shed into the sample.' },
  vial: { name: 'Sample vial', text: 'Your sample as made. Check its hazards before you open it.' },
  spatula: { name: 'Spatula', text: 'For moving powder. Clean it with solvent and a tissue between samples.' },
  cavity: { name: 'Cavity holder on its preparation block', text: 'A steel ring with a 27 mm well. Filled from the back against the block, the measured face is flat and at the right height with little pressing.' },
  zbg: { name: 'Zero-background holder', text: 'A silicon crystal cut so that it gives no peaks and almost no background. For a few milligrams, as a thin even smear.' },
  slide: { name: 'Glass slide', text: 'Quick and cheap, but glass is amorphous and adds a broad hump around 20–30° 2-theta.' },
  tissue: { name: 'Lint-free tissues', text: 'For wiping the holder rim and for cleaning up.' },
  ipa: { name: 'Isopropanol wash bottle', text: 'For cleaning holders and tools, and for wetting a smear mount. Check your sample does not react with or dissolve in it.' },
  capBox: { name: 'Capillaries', text: 'Thin-walled borosilicate glass tubes, 0.3 to 1.0 mm across, with a funnel at the open end. Very fragile, and sharps when broken.' },
  capillary: { name: 'Capillary', text: 'About 80 mm long with a 0.01 mm wall. Drawn much fatter here than life so you can see it.' },
  wax: { name: 'Wax', text: 'Seals the capillary and fixes it in the brass pin. Air-sensitive samples are flame-sealed instead.' },
  gonioHead: { name: 'Goniometer head', text: 'Holds the capillary on the spinner. Two slides and two arcs let you bring the capillary onto the rotation axis.' },
  scope: { name: 'Alignment microscope', text: 'Used to watch the capillary while it turns.' },
  estop: { name: 'Emergency stop', text: 'Cuts the high voltage at once. For emergencies only: restarting the generator afterwards is a job for the person responsible for the instrument.' },
  changer: { name: 'Sample changer magazine', text: 'Fifteen numbered positions for 27 mm holders. A robot arm moves each to the spinner in turn, so a batch can run overnight. Note which sample is in which number.' },
  knife: { name: 'Beam knife', text: 'A blade just above the sample that blocks air-scattered X-rays from reaching the detector, which lowers the background at low angle.' },
  sharps: { name: 'Sharps bin', text: 'Used and broken capillaries are glass sharps. They go in here, never in the general waste.' },
  bench: { name: 'Prep bench', text: 'Where the sample is ground and mounted. Keep it clean: stray powder ends up in the next person\u2019s pattern.' },
  pc: { name: 'Instrument PC', text: 'Runs Data Collector, which sets up and starts scans. Your data draws here as it is measured.' },
};
