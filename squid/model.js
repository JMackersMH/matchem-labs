// The Quantum Design MPMS3, drawn from simple shapes: the cabinet, the sample transport on its top, and (with the
// front panel off) the helium dewar, the superconducting magnet, the pickup coils and the sample chamber the rod goes
// down. The inside is a diagram: right in what is where, not to scale in the small parts.
import { collector, room, fit, tag, ROOM_INFO, vial, washBottle, tissueBox, tweezers, BENCH_Y as B } from '../shared/parts.js';

export const SAMPLE_Y = 0.55;   // the middle of the pickup coils

export function buildModel() {
  const p = collector();
  room(p);

  // ---- the cabinet
  p.group('cabinet', { pick: 'cabinet' });
  p.box('cabBase', [0.92, 0.06, 0.92], { in: 'cabinet', at: [0, 0.03, 0], mat: 'dark' });
  p.box('cabL', [0.03, 1.2, 0.9], { in: 'cabinet', at: [-0.435, 0.66, 0], mat: 'panel' });
  p.box('cabR', [0.03, 1.2, 0.9], { in: 'cabinet', at: [0.435, 0.66, 0], mat: 'panel' });
  p.box('cabBack', [0.9, 1.2, 0.03], { in: 'cabinet', at: [0, 0.66, -0.435], mat: 'panel' });
  p.box('cabTop', [0.9, 0.03, 0.9], { in: 'cabinet', at: [0, 1.275, 0], mat: 'panelGrey' });
  p.group('front', { in: 'cabinet', at: [0, 0.66, 0.435] });
  p.box('frontPanel', [0.84, 1.2, 0.03], { in: 'front', mat: 'panel' });
  p.box('frontStripe', [0.84, 0.1, 0.034], { in: 'front', at: [0, 0.4, 0], mat: 'navy' });
  p.box('frontBadge', [0.2, 0.05, 0.036], { in: 'front', at: [-0.26, 0.4, 0], mat: 'blue' });
  p.box('statusLamp', [0.04, 0.02, 0.036], { in: 'front', at: [0.34, 0.4, 0], mat: 'greenLit' });

  // ---- inside
  p.cyl('dewar', 0.3, 1.05, { at: [0, 0.63, 0], mat: 'shell', pick: 'dewar' });
  p.cyl('heliumBath', 0.285, 0.62, { at: [0, 0.42, 0], mat: 'helium', pick: 'dewar' });
  p.cyl('magnet', 0.12, 0.34, { at: [0, SAMPLE_Y, 0], mat: 'coil', pick: 'magnet' });
  p.group('coils', { at: [0, SAMPLE_Y, 0], pick: 'coils' });
  p.torus('coilTop', 0.035, 0.005, { in: 'coils', at: [0, 0.05, 0], mat: 'gold' });
  p.torus('coilMidA', 0.035, 0.005, { in: 'coils', at: [0, 0.007, 0], mat: 'gold' });
  p.torus('coilMidB', 0.035, 0.005, { in: 'coils', at: [0, -0.007, 0], mat: 'gold' });
  p.torus('coilBottom', 0.035, 0.005, { in: 'coils', at: [0, -0.05, 0], mat: 'gold' });
  p.cyl('chamber', 0.014, 1.2, { at: [0, 0.88, 0], mat: 'quartz', pick: 'chamber' });

  // ---- the sample transport and the chamber cap, on top
  p.group('transport', { at: [0, 1.29, 0], pick: 'transport' });
  p.cyl('transportBody', 0.075, 0.28, { in: 'transport', at: [0, 0.14, 0], mat: 'steel' });
  p.cyl('transportCollar', 0.05, 0.05, { in: 'transport', at: [0, 0.305, 0], mat: 'darkSteel' });
  p.box('transportCable', [0.04, 0.04, 0.2], { in: 'transport', at: [0, 0.06, -0.16], mat: 'rubber' });
  p.group('cap', { at: [0, 1.635, 0], pick: 'cap' });
  p.cyl('capBody', 0.034, 0.03, { in: 'cap', mat: 'blue' });
  p.cyl('capKnob', 0.014, 0.02, { in: 'cap', at: [0, 0.025, 0], mat: 'darkSteel' });

  // ---- the sample rod. Its origin is the sample, so 'rodIn' puts the sample in the middle of the coils.
  const bx = -1.75, bz = 0.1;
  p.group('rod', { at: [bx + 0.6, B + 0.03, bz - 0.24], rot: [0, 0, 90], pick: 'rod' });
  p.cyl('rodShaft', 0.004, 0.98, { in: 'rod', at: [0, 0.56, 0], mat: 'carbon' });
  p.cyl('rodLock', 0.012, 0.04, { in: 'rod', at: [0, 1.07, 0], mat: 'darkSteel' });
  p.cyl('rodThread', 0.005, 0.014, { in: 'rod', at: [0, 0.077, 0], mat: 'brass' });
  p.group('rodBrass', { in: 'rod', hide: true });
  p.cyl('rodBrassTube', 0.0035, 0.136, { in: 'rodBrass', at: [0, 0.002, 0], mat: 'brass' });
  p.cyl('rodCapsule', 0.0055, 0.02, { in: 'rodBrass', mat: 'plastic' });
  p.cyl('rodCapsulePowder', 0.0045, 0.012, { in: 'rodBrass', mat: 'powder' });
  p.group('rodPaddle', { in: 'rod', hide: true });
  p.box('rodPaddleQuartz', [0.006, 0.136, 0.0016], { in: 'rodPaddle', at: [0, 0.002, 0], mat: 'quartz' });
  p.box('rodPaddleXtal', [0.004, 0.004, 0.003], { in: 'rodPaddle', at: [0, 0, 0.002], mat: 'black' });
  p.sph('rodPaddleVarnish', 0.003, { in: 'rodPaddle', at: [0, -0.002, 0.0015], mat: 'varnish' });

  // ---- the prep bench
  p.group('balance', { at: [bx - 0.5, B, bz + 0.02], pick: 'balance' });
  p.rbox('balanceBody', [0.21, 0.07, 0.32], 0.012, { in: 'balance', at: [0, 0.035, 0], mat: 'cream' });
  p.cyl('balanceStem', 0.006, 0.012, { in: 'balance', at: [0, 0.074, -0.05], mat: 'gunmetal' });
  p.cyl('balancePan', 0.035, 0.003, { in: 'balance', at: [0, 0.0805, -0.05], mat: 'chrome' });
  p.box('balancePaper', [0.04, 0.0006, 0.04], { in: 'balancePan', at: [0, 0.002, 0], rot: [0, 20, 0], mat: 'paper' });
  p.box('balanceShield', [0.18, 0.19, 0.18], { in: 'balance', at: [0, 0.166, -0.05], mat: 'glass' });
  for (const [i, x, z] of [[0, -0.089, -0.139], [1, 0.089, -0.139], [2, -0.089, 0.039], [3, 0.089, 0.039]]) {
    p.box('balancePost' + i, [0.008, 0.19, 0.008], { in: 'balance', at: [x, 0.166, z], mat: 'aluminium' });
  }
  p.rbox('balanceRoof', [0.192, 0.01, 0.192], 0.004, { in: 'balance', at: [0, 0.265, -0.05], mat: 'cream' });
  p.box('balanceDoorPull', [0.006, 0.03, 0.012], { in: 'balance', at: [0.094, 0.16, -0.05], mat: 'gunmetal' });
  p.rbox('balanceDisplay', [0.13, 0.036, 0.006], 0.003, { in: 'balance', at: [0, 0.04, 0.1605], mat: 'screen' });
  p.label('balanceReadout', '20.00 mg', [0.11, 0.026], { in: 'balance', at: [0, 0.04, 0.164], ink: '#9dffb0', bg: '#0b1218', lit: true });
  for (const [i, x] of [[0, -0.085], [1, 0.085]]) p.cyl('balanceKey' + i, 0.008, 0.004, { in: 'balance', at: [x, 0.04, 0.161], rot: [90, 0, 0], mat: 'gunmetal' });
  for (const [i, x, z] of [[0, -0.08, 0.13], [1, 0.08, 0.13], [2, 0, -0.13]]) p.cyl('balanceFoot' + i, 0.012, 0.008, { in: 'balance', at: [x, 0.002, z], mat: 'rubber' });

  p.group('toolsGood', { at: [bx - 0.3, B, bz + 0.24], pick: 'toolsGood' });
  tweezers(p, 'tweezersPlastic', [0, 0, 0], 20, 'yellow', { in: 'toolsGood' });
  p.box('spatulaTi', [0.14, 0.0016, 0.006], { in: 'toolsGood', at: [0, 0.001, 0.035], rot: [0, 12, 0], mat: 'aluminium' });
  p.lathe('spatulaTiSpoon', [[0, 0], [0.006, 0.0005], [0.008, 0.002]], { in: 'spatulaTi', at: [0.075, -0.0006, 0], mat: 'aluminium' });
  p.label('toolsGoodLegend', 'SQUID ONLY', [0.07, 0.014], { in: 'toolsGood', at: [0, 0.0006, 0.06], rot: [-90, 0, 0], bg: '#2fbf5b', ink: '#ffffff' });
  p.group('toolsSteel', { at: [bx - 0.3, B, bz - 0.18], pick: 'toolsSteel' });
  tweezers(p, 'tweezersSteel', [0, 0, 0], -15, 'chrome', { in: 'toolsSteel' });
  p.box('spatulaSteel', [0.14, 0.0016, 0.006], { in: 'toolsSteel', at: [0, 0.001, 0.035], rot: [0, -8, 0], mat: 'steel' });
  p.lathe('spatulaSteelSpoon', [[0, 0], [0.006, 0.0005], [0.008, 0.002]], { in: 'spatulaSteel', at: [0.075, -0.0006, 0], mat: 'steel' });

  vial(p, 'vial', [bx - 0.14, B, bz - 0.2]);

  p.group('capsule', { at: [bx - 0.14, B, bz + 0.2], pick: 'capsule' });
  p.lathe('capsuleBody', [[0, 0.002], [0.004, 0.0005], [0.0055, 0.003], [0.0055, 0.02], [0.0049, 0.02], [0.0049, 0.004], [0, 0.003]], { in: 'capsule', mat: 'plastic' });
  p.cyl('capsulePowder', 0.0045, 0.012, { in: 'capsule', at: [0, 0.008, 0], mat: 'powder', hide: true });
  p.cyl('capsuleLid', 0.0058, 0.006, { in: 'capsule', at: [0.02, 0.003, 0], mat: 'white' });
  p.group('crystal', { at: [bx - 0.14, B, bz + 0.2], pick: 'crystal', hide: true });
  p.box('crystalDish', [0.04, 0.003, 0.04], { in: 'crystal', at: [0, 0.0015, 0], mat: 'glass' });
  p.box('crystalPiece', [0.005, 0.004, 0.004], { in: 'crystal', at: [0, 0.005, 0], mat: 'black' });

  // the sample mounting station: a ruled block the holder lies in, with the 66 mm mark
  p.group('station', { at: [bx + 0.08, B, bz + 0.2], pick: 'station' });
  p.box('stationBase', [0.2, 0.012, 0.05], { in: 'station', at: [0, 0.006, 0], mat: 'panelGrey' });
  p.box('stationStop', [0.006, 0.022, 0.05], { in: 'station', at: [-0.093, 0.011, 0], mat: 'dark' });
  for (let mm = 10; mm <= 130; mm += 10) {
    p.box('stationTick' + mm, [0.0008, 0.0122, mm % 50 === 0 ? 0.03 : 0.016], { in: 'station', at: [-0.09 + mm / 1000, 0.0061, 0.012], mat: 'dark' });
  }
  p.box('stationMark66', [0.002, 0.0124, 0.05], { in: 'station', at: [-0.024, 0.0062, 0], mat: 'red' });
  p.cyl('stationBrass', 0.0035, 0.136, { in: 'station', at: [-0.022, 0.0155, 0], rot: [0, 0, 90], mat: 'brass' });
  p.box('stationPaddle', [0.136, 0.0016, 0.006], { in: 'station', at: [-0.022, 0.0128, 0], mat: 'quartz', hide: true });
  for (const [mm, x] of [[66, -0.024], [40, -0.05]]) {
    p.group('capAt' + mm, { in: 'station', at: [x, 0.0155, 0], hide: true });
    p.cyl('capAt' + mm + 'Body', 0.0055, 0.02, { in: 'capAt' + mm, rot: [0, 0, 90], mat: 'plastic' });
    p.cyl('capAt' + mm + 'Powder', 0.0045, 0.012, { in: 'capAt' + mm, rot: [0, 0, 90], mat: 'powder' });
    p.group('xtalAt' + mm, { in: 'station', at: [x, 0.0136, 0], hide: true });
    p.box('xtalAt' + mm + 'Piece', [0.004, 0.003, 0.004], { in: 'xtalAt' + mm, at: [0, 0.0015, 0], mat: 'black' });
    p.sph('xtalAt' + mm + 'Varnish', 0.003, { in: 'xtalAt' + mm, at: [0.002, 0.0005, 0], mat: 'varnish' });
  }

  p.group('varnish', { at: [bx + 0.36, B, bz - 0.1], pick: 'varnish' });
  p.lathe('varnishBottle', [[0, 0], [0.016, 0], [0.017, 0.003], [0.017, 0.03], [0.009, 0.038], [0.009, 0.044]], { in: 'varnish', mat: 'amber' });
  p.cyl('varnishCap', 0.011, 0.016, { in: 'varnish', at: [0, 0.05, 0], mat: 'dark' });
  p.label('varnishLegend', 'GE\nVARNISH', [0.024, 0.02], { in: 'varnish', at: [0, 0.017, 0.0173], bg: '#f2efe6' });
  p.cyl('varnishStick', 0.001, 0.06, { in: 'varnish', at: [0.035, 0.001, 0.01], rot: [90, 0, 40], mat: 'card' });
  p.group('tape', { at: [bx + 0.52, B + 0.009, bz + 0.05], pick: 'tape' });
  p.torus('tapeRoll', 0.022, 0.009, { in: 'tape', mat: 'tape' });
  p.cyl('tapeCore', 0.0135, 0.018, { in: 'tape', mat: 'card' });

  detail(p, bx, bz);
  // ---- fittings: the screws, vents, plates, signs and services a real one has
  fit(p, 'fitCab', { in: 'cabinet', at: [0, 0.66, 0], size: [0.89, 1.2, 0.9] }, { plate: 'SQUID MAGNETOMETER\n7 T · 1.8 – 400 K\nliquid helium inside' });
  fit(p, 'fitPump', { in: 'pump', at: [0, 0.33, 0], size: [0.5, 0.62, 0.5] }, { vent: 'left', plate: 'HELIUM COMPRESSOR\n230 V · 2.2 kW' });
  // the bolt circle round the top flange, lifting eyes, and castors under the cabinet
  for (let k = 0; k < 12; k++) p.cyl('topBolt' + k, 0.007, 0.012, { in: 'cabinet', at: [0.2 * Math.sin(k * Math.PI / 6), 1.29, 0.2 * Math.cos(k * Math.PI / 6)], mat: 'steel' });
  for (const [k, x, z] of [[0, -0.38, -0.38], [1, 0.38, -0.38], [2, -0.38, 0.38], [3, 0.38, 0.38]]) {
    p.torus('liftEye' + k, 0.018, 0.005, { in: 'cabinet', at: [x, 1.305, z], rot: [90, 45, 0], mat: 'steel' });
  }
  tag(p, 'quenchTag', 'QUENCH VENT · KEEP CLEAR', { in: 'cabinet', at: [0, 1.2, -0.447], rot: [0, 180, 0] });
  p.label('fieldSign', 'STRONG MAGNETIC FIELD\nno pacemakers · no loose steel', [0.34, 0.09], { in: 'cabinet', at: [-0.447, 1.0, 0.1], rot: [0, -90, 0], ink: '#15191d', bg: '#ffc233', weight: 600 });
  return p.parts;
}

// The finer things: the front panel's door and display, the helium services round the cabinet, what is inside the
// dewar besides the magnet, and the rest of a magnetometry bench.
function detail(p, bx, bz) {
  // ---- the front panel (it comes off, with everything on it, for the cutaway)
  p.box('frontDoor', [0.74, 0.62, 0.006], { in: 'front', at: [0, -0.2, 0.017], mat: 'panelGrey' });
  p.cyl('frontDoorPull', 0.007, 0.2, { in: 'front', at: [0.31, -0.2, 0.03], mat: 'chrome' });
  for (let i = 0; i < 7; i++) p.box('frontVent' + i, [0.5, 0.007, 0.004], { in: 'front', at: [0, -0.47 + i * 0.022, 0.0215], mat: 'key' });
  p.rbox('frontDisplay', [0.3, 0.07, 0.008], 0.004, { in: 'front', at: [0.13, 0.4, 0.02], mat: 'dark' });
  p.label('frontReadout', '300.0 K      0 Oe', [0.27, 0.04], { in: 'front', at: [0.13, 0.4, 0.0245], ink: '#9dffb0', bg: '#0b1218', lit: true });
  p.label('frontHelium', 'He  82 %', [0.16, 0.035], { in: 'front', at: [-0.26, 0.4, 0.0186], ink: '#ffffff' });
  p.label('frontSticker', '⚠  STRONG MAGNETIC FIELD', [0.34, 0.045], { in: 'front', at: [-0.2, 0.52, 0.0158], bg: '#f2c81e' });

  // ---- on top: the transport's cooling ribs and clamp, the helium fill port
  for (let i = 0; i < 4; i++) p.torus('transportRib' + i, 0.076, 0.004, { in: 'transport', at: [0, 0.05 + i * 0.055, 0], mat: 'gunmetal' });
  p.torus('transportClamp', 0.052, 0.006, { in: 'transport', at: [0, 0.333, 0], mat: 'chrome' });
  p.cyl('transportClampKnob', 0.008, 0.035, { in: 'transport', at: [0.066, 0.333, 0], rot: [0, 0, 90], mat: 'dark' });
  p.cyl('transportGasLine', 0.006, 0.34, { in: 'transport', at: [-0.055, 0.3, -0.17], rot: [90, 0, 0], mat: 'hose' });
  p.group('fill', { at: [-0.28, 1.29, -0.25], pick: 'fill' });
  p.cyl('fillNeck', 0.045, 0.05, { in: 'fill', at: [0, 0.025, 0], mat: 'steel' });
  p.lathe('fillCap', [[0, 0.085], [0.03, 0.08], [0.048, 0.062], [0.05, 0.05], [0.045, 0.05]], { in: 'fill', mat: 'blue' });
  p.torus('fillClamp', 0.047, 0.005, { in: 'fill', at: [0, 0.05, 0], mat: 'chrome' });

  // ---- beside the cabinet: the helium gas cylinder and the compressor
  p.group('gas', { at: [-0.74, 0, -0.42], pick: 'gas' });
  p.lathe('gasBody', [[0, 0], [0.068, 0], [0.072, 0.01], [0.072, 1.08]], { in: 'gas', mat: 'tank' });
  p.lathe('gasShoulder', [[0.072, 1.08], [0.07, 1.14], [0.056, 1.21], [0.032, 1.26], [0.028, 1.3], [0, 1.3]], { in: 'gas', mat: 'tankTop' });
  p.cyl('gasValve', 0.016, 0.06, { in: 'gas', at: [0, 1.33, 0], mat: 'brass' });
  p.torus('gasWheel', 0.03, 0.005, { in: 'gas', at: [0, 1.365, 0], mat: 'red' });
  p.box('gasRegulator', [0.07, 0.045, 0.045], { in: 'gas', at: [0.055, 1.32, 0], mat: 'brass' });
  for (const [i, x, y] of [[0, 0.04, 1.375], [1, 0.1, 1.345]]) {
    p.cyl('gasGauge' + i, 0.024, 0.014, { in: 'gas', at: [x, y, 0.025], rot: [90, 0, 0], mat: 'gunmetal' });
    p.cyl('gasGaugeFace' + i, 0.021, 0.002, { in: 'gas', at: [x, y, 0.0325], rot: [90, 0, 0], mat: 'white' });
    p.box('gasGaugeNeedle' + i, [0.002, 0.016, 0.001], { in: 'gas', at: [x + 0.004, y + 0.005, 0.034], rot: [0, 0, -35 + i * 60], mat: 'red' });
  }
  p.cyl('gasHose', 0.005, 0.62, { in: 'gas', at: [0.4, 1.31, 0.08], rot: [0, 12, 90], mat: 'hose' });
  p.label('gasLegend', 'HELIUM\nCOMPRESSED GAS', [0.11, 0.07], { in: 'gas', at: [0, 0.75, 0.0735], bg: '#f4f6f7' });
  p.box('gasBracket', [0.24, 0.04, 0.03], { in: 'gas', at: [0, 0.85, -0.09], mat: 'gunmetal' });
  p.box('gasPost', [0.04, 0.95, 0.04], { in: 'gas', at: [0, 0.475, -0.1], mat: 'gunmetal' });
  p.box('gasFoot', [0.3, 0.02, 0.3], { in: 'gas', at: [0, 0.01, -0.02], mat: 'gunmetal' });
  p.torus('gasChain', 0.076, 0.004, { in: 'gas', at: [0, 0.85, 0], mat: 'chrome' });

  p.group('pump', { at: [0.9, 0, -0.52], pick: 'pump' });
  p.rbox('pumpBody', [0.5, 0.62, 0.5], 0.015, { in: 'pump', at: [0, 0.33, 0], mat: 'panelGrey' });
  p.box('pumpPlinth', [0.46, 0.04, 0.46], { in: 'pump', at: [0, 0.02, 0], mat: 'dark' });
  for (let i = 0; i < 8; i++) p.box('pumpVent' + i, [0.36, 0.008, 0.004], { in: 'pump', at: [0, 0.12 + i * 0.024, 0.251], mat: 'key' });
  p.label('pumpLegend', 'HELIUM COMPRESSOR', [0.3, 0.04], { in: 'pump', at: [0, 0.52, 0.2506], ink: '#1d3446' });
  p.cyl('pumpGauge', 0.03, 0.012, { in: 'pump', at: [0.17, 0.44, 0.252], rot: [90, 0, 0], mat: 'gunmetal' });
  p.cyl('pumpGaugeFace', 0.026, 0.002, { in: 'pump', at: [0.17, 0.44, 0.2585], rot: [90, 0, 0], mat: 'white' });
  for (const [i, z, mat] of [[0, -0.08, 'aluminium'], [1, 0.02, 'aluminium']]) {
    p.cyl('pumpLine' + i, 0.018, 0.34, { in: 'pump', at: [-0.3, 0.52, z + 0.2], rot: [0, 0, 90], mat });
    p.torus('pumpLineNut' + i, 0.02, 0.005, { in: 'pump', at: [-0.25, 0.52, z + 0.2], rot: [0, 0, 90], mat: 'brass' });
  }

  // ---- inside the dewar: the neck and its baffles, the magnet's end rings and leads, the SQUID in its shield
  p.cyl('dewarNeck', 0.11, 0.14, { at: [0, 1.215, 0], mat: 'shell', pick: 'dewar' });
  for (let i = 0; i < 3; i++) p.torus('dewarBaffle' + i, 0.06, 0.035, { at: [0, 1.17 + i * 0.045, 0], mat: 'shell', pick: 'dewar' });
  p.torus('magnetRingTop', 0.122, 0.01, { at: [0, SAMPLE_Y + 0.17, 0], mat: 'copper', pick: 'magnet' });
  p.torus('magnetRingBottom', 0.122, 0.01, { at: [0, SAMPLE_Y - 0.17, 0], mat: 'copper', pick: 'magnet' });
  for (const [i, x] of [[0, -0.1], [1, 0.1]]) p.cyl('magnetLead' + i, 0.004, 0.42, { at: [x, SAMPLE_Y + 0.38, -0.06], mat: 'copper', pick: 'magnet' });
  p.group('squid', { at: [0.19, 0.3, 0.05], pick: 'squid' });
  p.cyl('squidCan', 0.03, 0.08, { in: 'squid', mat: 'gunmetal' });
  p.cyl('squidCanCap', 0.032, 0.008, { in: 'squid', at: [0, 0.044, 0], mat: 'chrome' });
  p.cyl('squidLeads', 0.002, 0.29, { in: 'squid', at: [-0.0775, 0.125, -0.05], rot: [0, 0, 31.8], mat: 'gold' });

  // ---- the rod: its seal and lock, and the cradles it rests in on the bench
  p.torus('rodSeal', 0.0085, 0.0025, { in: 'rod', at: [0, 1.046, 0], mat: 'rubber' });
  p.torus('rodKnurl', 0.0125, 0.002, { in: 'rod', at: [0, 1.078, 0], mat: 'chrome' });
  p.cyl('rodSleeve', 0.0065, 0.03, { in: 'rod', at: [0, 0.9, 0], mat: 'white' });
  for (const [i, x] of [[0, 0.45], [1, -0.4]]) {
    p.box('rodCradle' + i, [0.02, 0.022, 0.034], { at: [bx + x, B + 0.011, bz - 0.24], mat: 'gunmetal' });
  }

  // ---- the mounting station's scale, spare capsules, swabs, solvent and wipes
  p.label('stationScale', '0      20      40      60      80      100      120 mm', [0.19, 0.008], { in: 'station', at: [0.005, 0.006, 0.0253], bg: '#eceff1' });
  p.label('stationLegend66', '66 mm', [0.03, 0.01], { in: 'station', at: [-0.024, 0.0123, 0.019], rot: [-90, 0, 0], bg: '#c8372d', ink: '#ffffff' });
  p.rbox('capsulePack', [0.06, 0.014, 0.04], 0.003, { at: [bx - 0.13, B + 0.007, bz + 0.31], mat: 'glass' });
  for (let i = 0; i < 5; i++) p.cyl('capsuleSpare' + i, 0.0045, 0.018, { at: [bx - 0.15 + i * 0.01, B + 0.006, bz + 0.31], rot: [90, 0, 0], mat: 'plastic' });
  p.lathe('swabJar', [[0, 0], [0.02, 0], [0.021, 0.003], [0.021, 0.055]], { at: [bx + 0.22, B, bz - 0.14], mat: 'glass' });
  for (const [i, rx, rz] of [[0, 8, 6], [1, -7, 10], [2, 4, -9]]) {
    p.cyl('swab' + i, 0.0012, 0.09, { at: [bx + 0.22 + i * 0.004 - 0.004, B + 0.046, bz - 0.14], rot: [rx, 0, rz], mat: 'card' });
    p.sph('swabTip' + i, 0.003, { in: 'swab' + i, at: [0, 0.045, 0], mat: 'white' });
  }
  washBottle(p, 'ipa', [bx + 0.68, B, bz - 0.12], 'IPA');
  tissueBox(p, 'tissue', [bx + 0.6, B, bz + 0.26]);
}

const upright = { rot: [0, 0, 0] };
export const POSES = {
  cfgCapsule: { capsule: { show: true }, crystal: { show: false }, stationBrass: { show: true }, stationPaddle: { show: false } },
  cfgPaddle: { capsule: { show: false }, crystal: { show: true }, stationBrass: { show: false }, stationPaddle: { show: true } },
  capFilled: { capsulePowder: { show: true }, capsuleLid: { at: [0, 0.019, 0] } },
  'placed:capsule:66': { capAt66: { show: true }, capsule: { show: false } },
  'placed:capsule:40': { capAt40: { show: true }, capsule: { show: false } },
  'placed:paddle:66': { xtalAt66: { show: true }, crystal: { show: false } },
  'placed:paddle:40': { xtalAt40: { show: true }, crystal: { show: false } },
  'onRod:capsule': { rodBrass: { show: true }, stationBrass: { show: false }, capAt66: { show: false }, capAt40: { show: false } },
  'onRod:paddle': { rodPaddle: { show: true }, stationPaddle: { show: false }, xtalAt66: { show: false }, xtalAt40: { show: false } },
  capOff: { cap: { at: [0.28, 1.305, 0.28] } },
  capOn: { cap: { at: [0, 1.635, 0] } },
  rodAbove: { rod: { at: [0, 1.75, 0], ...upright } },
  rodIn: { rod: { at: [0, SAMPLE_Y, 0], ...upright } },
  cutaway: { front: { show: false } },
  closed: { front: { show: true } },
};

export const VIEWS = {
  overview: { eye: [0.6, 1.7, 3.6], look: [-0.2, 1.0, 0] },
  bench: { eye: [-2.1, 1.3, 0.95], look: [-2.1, 0.96, 0.15] },
  capsule: { eye: [-1.85, 1.12, 0.62], look: [-1.86, 0.93, 0.28] },
  station: { eye: [-1.68, 1.14, 0.66], look: [-1.68, 0.93, 0.3] },
  rod: { eye: [-1.2, 1.22, 0.62], look: [-1.32, 0.95, -0.12] },
  top: { eye: [0.55, 2.0, 1.5], look: [0, 1.6, 0] },
  inside: { eye: [0.35, 1.0, 1.9], look: [0, 0.75, 0] },
  coils: { eye: [0.2, 0.72, 0.75], look: [0, 0.56, 0] },
  pc: { eye: [1.42, 1.3, 1.25], look: [1.62, 1.08, 0.15] },
};

export const INFO = {
  ...ROOM_INFO,
  cabinet: { name: 'MPMS3 cabinet', text: 'Houses the liquid-helium dewar, the 7 T superconducting magnet, the SQUID sensor and the electronics. The front panel is drawn removed in some steps so you can see inside.' },
  dewar: { name: 'Helium dewar', text: 'A vacuum-insulated vessel of liquid helium at 4.2 K. It keeps the magnet and the SQUID superconducting and cools the sample chamber down to 1.8 K.' },
  magnet: { name: 'Superconducting magnet', text: 'A solenoid giving up to ±7 T along the vertical axis. Superconducting magnets trap flux: after a high field, “zero” can be tens of oersted out unless the field is oscillated down or the magnet is reset.' },
  coils: { name: 'Pickup coils', text: 'A second-order gradiometer: one turn, two turns the other way, one turn. A moment moving through it induces a current that the SQUID turns into a voltage; uniform fields and drifts cancel.' },
  chamber: { name: 'Sample chamber', text: 'A narrow tube down the middle of the magnet, held in low-pressure helium gas. The sample must hang in the middle of the pickup coils.' },
  transport: { name: 'Sample transport', text: 'A linear motor that grips the top of the rod with a magnetic lock and moves the sample through the coils: a slow stroke for DC scans, a fast vibration for VSM.' },
  cap: { name: 'Chamber cap', text: 'Seals the top of the sample chamber. It only comes off after the software has brought the chamber up to atmospheric pressure with helium gas.' },
  rod: { name: 'Sample rod', text: 'A carbon-fibre rod about a metre long. The sample holder screws onto its end. Keep it straight and clean, and never lay it where it can roll.' },
  balance: { name: 'Microbalance', text: 'Reads to 0.01 mg or better. Every result is divided by the sample mass, so the mass is as important as the measurement.' },
  toolsGood: { name: 'Non-magnetic tools', text: 'Plastic tweezers and a titanium or plastic spatula, kept for magnetometry only.' },
  toolsSteel: { name: 'Steel tools', text: 'Ordinary stainless-steel tweezers and spatula. They shed ferromagnetic particles too small to see.' },
  vial: { name: 'Sample vial', text: 'Your sample as made.' },
  capsule: { name: 'Powder capsule', text: 'A small polymer capsule with a tight lid, made to snap into the brass holder. Its own signal is small, weakly diamagnetic and well known.' },
  crystal: { name: 'Solid sample', text: 'A crystal or a piece of sintered pellet, a few millimetres across at most.' },
  station: { name: 'Sample mounting station', text: 'A ruled block. Lay the holder against the stop and the red line shows 66 mm from its end: where the sample must be, to within 3 mm.' },
  varnish: { name: 'GE varnish', text: 'A thin lacquer that holds samples at low temperature and adds very little signal. It must dry before it goes in the chamber.' },
  tape: { name: 'Kapton tape', text: 'Polyimide tape that survives 2 K. Useful in small amounts; every extra layer adds diamagnetic background.' },
  fill: { name: 'Helium fill port', text: 'Where liquid helium is transferred into the dewar (on systems without a recondenser, every week or so). Only trained staff do this.' },
  gas: { name: 'Helium gas cylinder', text: 'Supplies the clean helium gas that floods the sample chamber when it is opened and refills it during the purge.' },
  pump: { name: 'Helium compressor', text: 'On systems with a recondenser, this drives the cryocooler that turns boiled-off helium back into liquid, so the dewar rarely needs filling. It is why the room hums.' },
  squid: { name: 'SQUID sensor', text: 'The superconducting quantum interference device itself. It sits in a superconducting shield away from the magnet, joined to the pickup coils by superconducting wire.' },
  ipa: { name: 'Isopropanol wash bottle', text: 'For cleaning holders and tools before and after. Let everything dry before it goes near the chamber.' },
  tissue: { name: 'Lint-free wipes', text: 'For cleaning holders, the rod and the bench. Fibres left on a holder are measured with the sample.' },
  bench: { name: 'Prep bench', text: 'Keep it clean and free of anything magnetic. Dust from a steel tool is enough to spoil a weak sample.' },
  pc: { name: 'Instrument PC', text: 'Runs MultiVu, which controls temperature, field and the measurement sequence. Your data draws here as it is measured.' },
};
