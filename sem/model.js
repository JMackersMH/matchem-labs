// A Hitachi S-4800 cold field-emission SEM, drawn from simple shapes: the gun and column on the specimen chamber,
// the specimen exchange chamber (airlock) with its rod and gate valve, the operator's knobs, and the prep bench with
// stubs, the height gauge and a sputter coater. With the chamber front off you see the stage under the lens.
// A teaching model: right in what is where, not a drawing.
import { collector, room, fit, tag, ROOM_INFO, vial, washBottle, tissueBox, glovesBox, tweezers, BENCH_Y as B, DESK_Y as D } from '../shared/parts.js';

const CY = 1.0, CZ = -0.12;   // the specimen chamber's centre

export function buildModel() {
  const p = collector();
  room(p);

  // ---- the column unit
  p.group('console', { pick: 'console' });
  p.box('consoleBase', [0.98, 0.76, 0.95], { in: 'console', at: [0, 0.38, CZ], mat: 'panel' });
  p.box('consoleKick', [0.94, 0.08, 0.9], { in: 'console', at: [0, 0.04, CZ + 0.03], mat: 'dark' });
  p.box('consoleTop', [1.0, 0.03, 0.97], { in: 'console', at: [0, 0.775, CZ], mat: 'panelGrey' });

  p.group('chamber', { at: [0, CY, CZ], pick: 'chamber' });
  p.box('chBottom', [0.46, 0.03, 0.46], { in: 'chamber', at: [0, -0.2, 0], mat: 'steel' });
  p.box('chTop', [0.46, 0.03, 0.46], { in: 'chamber', at: [0, 0.2, 0], mat: 'steel' });
  p.box('chBack', [0.46, 0.4, 0.03], { in: 'chamber', at: [0, 0, -0.215], mat: 'steel' });
  p.box('chL', [0.03, 0.4, 0.46], { in: 'chamber', at: [-0.215, 0, 0], mat: 'steel' });
  p.box('chR', [0.03, 0.4, 0.46], { in: 'chamber', at: [0.215, 0, 0], mat: 'steel' });
  p.box('chFront', [0.46, 0.43, 0.03], { in: 'chamber', at: [0, 0, 0.215], mat: 'steel' });
  // inside
  p.group('stage', { at: [0, CY - 0.13, CZ], pick: 'stage' });
  p.box('stageBlock', [0.2, 0.05, 0.2], { in: 'stage', at: [0, -0.03, 0], mat: 'darkSteel' });
  p.cyl('stageTable', 0.035, 0.016, { in: 'stage', at: [0, 0.004, 0], mat: 'steel' });
  p.group('holderOnStage', { in: 'stage', at: [0, 0.012, 0], hide: true });
  p.cyl('stageHolderBase', 0.013, 0.012, { in: 'holderOnStage', at: [0, 0.006, 0], mat: 'chrome' });
  p.cyl('stageHolderStub', 0.0075, 0.006, { in: 'holderOnStage', at: [0, 0.015, 0], mat: 'steel' });
  p.cyl('stageHolderTab', 0.006, 0.0008, { in: 'holderOnStage', at: [0, 0.0184, 0], mat: 'carbon' });
  p.cyl('polePiece', 0.02, 0.09, { at: [0, CY + 0.14, CZ], rTop: 0.07, mat: 'steel', pick: 'lens' });
  p.cyl('ebeam', 0.0018, 0.19, { at: [0, CY + 0.0, CZ], mat: 'ebeam', hide: true });

  p.group('column', { at: [0, 0, CZ], pick: 'column' });
  p.cyl('columnTube', 0.1, 0.62, { in: 'column', at: [0, 1.53, 0], mat: 'panel' });
  p.cyl('lensObjective', 0.15, 0.12, { in: 'column', at: [0, 1.28, 0], mat: 'panelGrey' });
  p.cyl('lensCondenser', 0.13, 0.1, { in: 'column', at: [0, 1.6, 0], mat: 'panelGrey' });
  p.group('gun', { at: [0, 1.95, CZ], pick: 'gun' });
  p.cyl('gunHousing', 0.12, 0.22, { in: 'gun', mat: 'panelGrey' });
  p.cyl('gunCap', 0.08, 0.05, { in: 'gun', at: [0, 0.135, 0], mat: 'dark' });
  p.box('ionPumpA', [0.1, 0.14, 0.1], { in: 'gun', at: [0.2, -0.05, 0], mat: 'dark' });
  p.box('ionPumpB', [0.1, 0.14, 0.1], { in: 'gun', at: [-0.2, -0.2, 0], mat: 'dark' });
  p.group('detector', { at: [0.3, CY + 0.1, CZ], rot: [0, 0, 62], pick: 'detector' });
  p.cyl('detectorTube', 0.022, 0.16, { in: 'detector', mat: 'darkSteel' });
  p.group('edx', { at: [-0.33, CY + 0.14, CZ], rot: [0, 0, -68], pick: 'edx' });
  p.cyl('edxSnout', 0.024, 0.24, { in: 'edx', mat: 'steel' });
  p.box('edxBox', [0.1, 0.14, 0.1], { in: 'edx', at: [0, 0.18, 0], mat: 'blue' });

  // ---- the specimen exchange chamber, on the front of the chamber
  const AZ = CZ + 0.33;
  p.group('airlock', { at: [0, CY - 0.04, AZ], pick: 'airlock' });
  p.box('airlockBody', [0.18, 0.13, 0.2], { in: 'airlock', mat: 'steel' });
  p.box('airlockWindow', [0.12, 0.006, 0.12], { in: 'airlock', at: [0, 0.068, 0], mat: 'glass' });
  p.box('airlockDoor', [0.16, 0.11, 0.012], { in: 'airlock', at: [0, 0, 0.106], mat: 'darkSteel' });
  p.box('buttonPanel', [0.014, 0.11, 0.16], { in: 'airlock', at: [0.097, 0, 0], mat: 'dark' });
  p.cyl('airButton', 0.014, 0.012, { at: [0.108, CY - 0.02, AZ - 0.04], rot: [0, 0, 90], mat: 'yellow', pick: 'airButton' });
  p.cyl('evacButton', 0.014, 0.012, { at: [0.108, CY - 0.02, AZ + 0.04], rot: [0, 0, 90], mat: 'green', pick: 'evacButton' });
  p.group('gate', { at: [-0.1, CY + 0.02, AZ - 0.07], pick: 'gate' });
  p.cyl('gateHub', 0.016, 0.02, { in: 'gate', rot: [0, 0, 90], mat: 'dark' });
  p.box('gateLever', [0.016, 0.09, 0.016], { in: 'gate', at: [-0.012, 0.04, 0], mat: 'red' });
  p.group('exRod', { at: [0, CY - 0.04, AZ + 0.42], pick: 'exRod' });
  p.cyl('exRodShaft', 0.007, 0.56, { in: 'exRod', rot: [90, 0, 0], mat: 'chrome' });
  p.cyl('exRodKnob', 0.022, 0.06, { in: 'exRod', at: [0, 0, 0.3], rot: [90, 0, 0], mat: 'dark' });
  p.group('rodHolder', { in: 'exRod', at: [0, 0, -0.29], hide: true });
  p.cyl('rodHolderBase', 0.013, 0.012, { in: 'rodHolder', at: [0, -0.004, 0], mat: 'chrome' });
  p.cyl('rodHolderStub', 0.0075, 0.006, { in: 'rodHolder', at: [0, 0.005, 0], mat: 'steel' });

  // ---- the operator's knobs, on the PC desk
  p.group('knobs', { at: [1.62 - 0.36, D, 0.25 + 0.1], rot: [0, 12, 0], pick: 'knobs' });
  p.box('knobPanel', [0.22, 0.03, 0.2], { in: 'knobs', at: [0, 0.015, 0], mat: 'panelGrey' });
  for (const [i, [x, z]] of [[-0.06, -0.05], [0.06, -0.05], [-0.06, 0.05], [0.06, 0.05]].entries()) p.cyl('knob' + i, 0.02, 0.022, { in: 'knobs', at: [x, 0.041, z], mat: 'dark' });

  // ---- the prep bench
  const bx = -1.75, bz = 0.1;
  glovesBox(p, 'gloves', [bx - 0.58, B, bz - 0.14]);
  vial(p, 'vial', [bx - 0.36, B, bz - 0.18]);
  p.group('tabs', { at: [bx - 0.36, B, bz + 0.18], pick: 'tabs' });
  p.box('tabSheet', [0.07, 0.001, 0.05], { in: 'tabs', at: [0, 0.0005, 0], mat: 'white' });
  for (const [i, [x, z]] of [[-0.02, -0.012], [0, -0.012], [0.02, -0.012], [-0.02, 0.012], [0, 0.012], [0.02, 0.012]].entries()) {
    p.cyl('tabDot' + i, 0.006, 0.0006, { in: 'tabs', at: [x, 0.0013, z], mat: 'carbon' });
  }
  p.group('stub', { at: [bx - 0.2, B, bz + 0.18], pick: 'stub' });
  p.cyl('stubBody', 0.0075, 0.006, { in: 'stub', at: [0, 0.003, 0], mat: 'steel' });
  p.cyl('stubTab', 0.006, 0.0008, { in: 'stub', at: [0, 0.0064, 0], mat: 'carbon', hide: true });
  p.cyl('stubDust', 0.0042, 0.0005, { in: 'stub', at: [0, 0.007, 0], mat: 'powder', hide: true });
  p.cyl('stubHeap', 0.0052, 0.004, { in: 'stub', at: [0, 0.0088, 0], rTop: 0.001, mat: 'powder', hide: true });
  p.box('stubPiece', [0.005, 0.0035, 0.004], { in: 'stub', at: [0, 0.0085, 0], mat: 'powderCoarse', hide: true });
  p.sph('stubPaint', 0.0022, { in: 'stub', at: [0.0028, 0.0072, 0], mat: 'chrome', hide: true });
  p.group('paint', { at: [bx - 0.06, B, bz - 0.18], pick: 'paint' });
  p.lathe('paintBottle', [[0, 0], [0.012, 0], [0.013, 0.003], [0.013, 0.026], [0.008, 0.032], [0.008, 0.037]], { in: 'paint', mat: 'glass' });
  p.cyl('paintLiquid', 0.0115, 0.016, { in: 'paint', at: [0, 0.009, 0], mat: 'chrome' });
  p.cyl('paintCap', 0.009, 0.02, { in: 'paint', at: [0, 0.046, 0], mat: 'dark' });
  p.label('paintLegend', 'Ag\nPAINT', [0.018, 0.016], { in: 'paint', at: [0, 0.016, 0.0133], bg: '#f2efe6' });
  p.group('duster', { at: [bx + 0.06, B, bz - 0.16], pick: 'duster' });
  p.lathe('dusterCan', [[0, 0], [0.028, 0], [0.03, 0.004], [0.03, 0.15], [0.026, 0.162], [0.014, 0.168], [0.014, 0.176]], { in: 'duster', mat: 'teal' });
  p.cyl('dusterValve', 0.013, 0.02, { in: 'duster', at: [0, 0.186, 0], mat: 'white' });
  p.box('dusterTrigger', [0.03, 0.006, 0.012], { in: 'duster', at: [-0.012, 0.2, 0], rot: [0, 0, 18], mat: 'white' });
  p.cyl('dusterNozzle', 0.002, 0.09, { in: 'duster', at: [0.05, 0.19, 0], rot: [0, 0, -82], mat: 'red' });
  p.label('dusterLegend', 'DRY GAS\nDUSTER', [0.045, 0.04], { in: 'duster', at: [0, 0.08, 0.0305], ink: '#ffffff' });

  // the specimen holder under its height gauge
  p.group('gauge', { at: [bx + 0.02, B, bz + 0.18], pick: 'gauge' });
  p.cyl('holderBase', 0.013, 0.012, { in: 'gauge', at: [0, 0.006, 0], mat: 'chrome' });
  p.box('gaugePostA', [0.005, 0.026, 0.012], { in: 'gauge', at: [-0.024, 0.013, 0], mat: 'darkSteel' });
  p.box('gaugePostB', [0.005, 0.026, 0.012], { in: 'gauge', at: [0.024, 0.013, 0], mat: 'darkSteel' });
  p.box('gaugeBar', [0.053, 0.004, 0.012], { in: 'gauge', at: [0, 0.028, 0], mat: 'darkSteel' });
  p.group('stubOnHolder', { in: 'gauge', at: [0, 0.012, 0], hide: true });
  p.cyl('stubOnHolderBody', 0.0075, 0.006, { in: 'stubOnHolder', at: [0, 0.003, 0], mat: 'steel' });
  p.cyl('stubOnHolderTab', 0.006, 0.0008, { in: 'stubOnHolder', at: [0, 0.0064, 0], mat: 'carbon' });

  // the sputter coater
  p.group('coater', { at: [bx + 0.48, B, bz - 0.02], pick: 'coater' });
  p.rbox('coaterBase', [0.28, 0.1, 0.26], 0.01, { in: 'coater', at: [0, 0.05, 0], mat: 'cream' });
  p.box('coaterPanel', [0.2, 0.05, 0.004], { in: 'coater', at: [0, 0.05, 0.131], mat: 'dark' });
  p.cyl('coaterGlass', 0.062, 0.11, { in: 'coater', at: [0, 0.155, -0.02], mat: 'glass' });
  p.cyl('coaterLid', 0.068, 0.02, { in: 'coater', at: [0, 0.22, -0.02], mat: 'dark' });
  p.cyl('coaterTarget', 0.03, 0.004, { in: 'coater', at: [0, 0.205, -0.02], mat: 'gold' });
  p.cyl('stubInCoater', 0.0075, 0.006, { in: 'coater', at: [0, 0.106, -0.02], mat: 'steel', hide: true });

  detail(p, bx, bz);
  // ---- fittings: the screws, vents, plates, signs and services a real one has
  fit(p, 'fitConsole', { in: 'console', at: [0, 0.38, -0.12], size: [0.98, 0.76, 0.95] }, { plate: 'FIELD EMISSION SEM\n0.5 – 30 kV\nSN 4800-1169' });
  // the bolts of the chamber's side ports, the air mounts it floats on, and the column's clamp rings
  for (const [s, x] of [['L', -0.226], ['R', 0.226]]) for (let k = 0; k < 8; k++) {
    p.cyl('chBolt' + s + k, 0.006, 0.006, { in: 'chamber', at: [x, -0.12 + 0.05 * Math.cos(k * Math.PI / 4), -0.12 + 0.05 * Math.sin(k * Math.PI / 4)], rot: [0, 0, 90], mat: 'darkSteel' });
  }
  for (const [k, x, z] of [[0, -0.2, -0.2], [1, 0.2, -0.2], [2, -0.2, 0.2], [3, 0.2, 0.2]]) p.cyl('airMount' + k, 0.04, 0.03, { in: 'chamber', at: [x, -0.225, z], mat: 'rubber' });
  for (const [k, y] of [[0, 1.36], [1, 1.52], [2, 1.72]]) {
    p.torus('colRing' + k, 0.104, 0.006, { in: 'column', at: [0, y, 0], mat: 'darkSteel' });
    for (let j = 0; j < 6; j++) p.cyl('colRingBolt' + k + j, 0.005, 0.016, { in: 'column', at: [0.108 * Math.sin(j * Math.PI / 3), y, 0.108 * Math.cos(j * Math.PI / 3)], mat: 'steel' });
  }
  p.label('hvSign', 'HIGH VOLTAGE\n30 kV', [0.12, 0.05], { in: 'gun', at: [0, 0, 0.122], ink: '#15191d', bg: '#ffc233', weight: 600 });
  return p.parts;
}

// The finer things: the console's panels and vacuum display, the stage drives, the cold trap, the aperture drive,
// the gun's cable and pumps, legends on everything you press, and the rest of a stub-making bench.
function detail(p, bx, bz) {
  const AZ = CZ + 0.33;
  // ---- the console
  for (const [i, x] of [[0, -0.245], [1, 0.245]]) {
    p.box('consoleDoor' + i, [0.47, 0.56, 0.008], { in: 'console', at: [x, 0.38, CZ + 0.4795], mat: 'panelGrey' });
    p.cyl('consoleDoorPull' + i, 0.006, 0.16, { in: 'console', at: [x * 0.12, 0.45, CZ + 0.493], mat: 'chrome' });
  }
  for (let i = 0; i < 6; i++) p.box('consoleVent' + i, [0.34, 0.006, 0.004], { in: 'console', at: [-0.245, 0.16 + i * 0.02, CZ + 0.485], mat: 'key' });
  p.label('consoleBadge', 'FIELD EMISSION SEM', [0.3, 0.035], { in: 'console', at: [-0.3, 0.715, CZ + 0.4756], ink: '#1d3446' });
  p.rbox('vacPanel', [0.24, 0.014, 0.1], 0.004, { in: 'console', at: [0.33, 0.797, CZ + 0.4], mat: 'dark' });
  p.label('vacReadout', 'HIGH VAC   1.2e-4 Pa', [0.2, 0.03], { in: 'console', at: [0.33, 0.8045, CZ + 0.415], rot: [-90, 0, 0], ink: '#9dffb0', bg: '#0b1218', lit: true });
  for (const [i, x, mat] of [[0, 0.25, 'greenLit'], [1, 0.28, 'greenLit'], [2, 0.31, 'lampOff']]) p.cyl('vacLed' + i, 0.005, 0.003, { in: 'console', at: [x, 0.805, CZ + 0.372], mat });

  // ---- the chamber: blanked ports, the stage drives, the cold trap
  for (const [i, x, z] of [[0, 0.236, -0.1], [1, -0.236, 0.09]]) {
    p.cyl('port' + i, 0.06, 0.016, { in: 'chamber', at: [x, 0.05 - i * 0.1, z], rot: [0, 0, 90], mat: 'aluminium' });
    for (let k = 0; k < 8; k++) {
      const a = k * 45 * Math.PI / 180;
      p.cyl('portBolt' + i + k, 0.006, 0.006, { in: 'chamber', at: [x + Math.sign(x) * 0.009, 0.05 - i * 0.1 + 0.047 * Math.cos(a), z + 0.047 * Math.sin(a)], rot: [0, 0, 90], mat: 'dark' });
    }
  }
  p.group('stageKnobs', { at: [0.232, CY - 0.11, CZ + 0.1], pick: 'stageKnobs' });
  p.box('stagePlate', [0.02, 0.17, 0.21], { in: 'stageKnobs', at: [0.01, 0, 0], mat: 'gunmetal' });
  for (const [name, y, z] of [['X', 0.045, -0.065], ['Y', 0.045, 0], ['Z', 0.045, 0.065], ['T', -0.04, -0.033], ['R', -0.04, 0.033]]) {
    p.cyl('stageKnob' + name, 0.017, 0.034, { in: 'stageKnobs', at: [0.037, y, z], rot: [0, 0, 90], mat: 'dark' });
    p.cyl('stageKnobCap' + name, 0.019, 0.006, { in: 'stageKnobs', at: [0.057, y, z], rot: [0, 0, 90], mat: 'chrome' });
    p.label('stageKnobLegend' + name, name, [0.022, 0.02], { in: 'stageKnobs', at: [0.0206, y - 0.032, z], rot: [0, 90, 0], ink: '#ffffff' });
  }
  p.group('trap', { at: [-0.17, CY + 0.215, CZ + 0.17], pick: 'trap' });
  p.cyl('trapNeck', 0.02, 0.06, { in: 'trap', at: [0, 0.03, 0], mat: 'steel' });
  p.lathe('trapFunnel', [[0.02, 0.058], [0.024, 0.066], [0.046, 0.12], [0.05, 0.126]], { in: 'trap', mat: 'aluminium' });
  p.cyl('trapPlug', 0.022, 0.012, { in: 'trap', at: [0, 0.07, 0], mat: 'dark' });

  // ---- the column: joint flanges, the objective aperture's drive, the scan-coil connector
  for (const [i, y] of [[0, 1.4], [1, 1.5], [2, 1.72], [3, 1.84]]) p.torus('columnFlange' + i, 0.103, 0.008, { in: 'column', at: [0, y, 0], mat: 'gunmetal' });
  p.group('aperture', { at: [0.1, 1.45, CZ], pick: 'aperture' });
  p.cyl('apertureBarrel', 0.014, 0.1, { in: 'aperture', at: [0.05, 0, 0], rot: [0, 0, 90], mat: 'chrome' });
  p.cyl('apertureKnob', 0.023, 0.03, { in: 'aperture', at: [0.115, 0, 0], rot: [0, 0, 90], mat: 'dark' });
  p.cyl('apertureFine', 0.01, 0.05, { in: 'aperture', at: [0.07, 0, 0.03], rot: [90, 0, 0], mat: 'chrome' });
  p.label('apertureLegend', '1  2  3  4', [0.05, 0.012], { in: 'aperture', at: [0.05, 0.0145, 0], rot: [-90, 0, 0], bg: '#eceff1' });
  p.box('scanCoilBox', [0.06, 0.05, 0.06], { in: 'column', at: [-0.12, 1.66, 0], mat: 'dark' });
  p.cyl('scanCoilCable', 0.008, 0.3, { in: 'column', at: [-0.15, 1.5, -0.06], rot: [12, 0, 0], mat: 'cable' });

  // ---- the gun: high-tension cable, the ion pumps' magnets, the warning
  p.cyl('gunCableUp', 0.022, 0.12, { in: 'gun', at: [0, 0.22, 0], mat: 'rubber' });
  p.cyl('gunCableBend', 0.022, 0.2, { in: 'gun', at: [0, 0.33, -0.085], rot: [-55, 0, 0], mat: 'rubber' });
  p.cyl('gunCableBack', 0.022, 0.26, { in: 'gun', at: [0, 0.388, -0.29], rot: [90, 0, 0], mat: 'rubber' });
  for (const [i, x, y] of [[0, 0.2, -0.05], [1, -0.2, -0.2]]) {
    for (let k = 0; k < 4; k++) p.box('ionPumpFin' + i + k, [0.108, 0.008, 0.108], { in: 'gun', at: [x, y - 0.045 + k * 0.03, 0], mat: 'gunmetal' });
  }
  p.label('gunSticker', '⚡\nHIGH VOLTAGE', [0.085, 0.06], { in: 'gun', at: [0.2, -0.05, 0.0546], bg: '#f2c81e' });
  p.torus('detectorFlange', 0.025, 0.004, { in: 'detector', at: [0, -0.065, 0], mat: 'chrome' });
  p.box('detectorPreamp', [0.05, 0.045, 0.05], { in: 'detector', at: [0, 0.1, 0], mat: 'dark' });
  for (let k = 0; k < 4; k++) p.box('edxFin' + k, [0.104, 0.004, 0.104], { in: 'edx', at: [0, 0.135 + k * 0.03, 0], mat: 'gunmetal' });
  p.label('edxLegend', 'EDX', [0.07, 0.03], { in: 'edx', at: [0, 0.18, 0.0506], ink: '#ffffff' });

  // ---- the exchange chamber: legends on what you press and turn
  p.cyl('airlockCollar', 0.016, 0.03, { in: 'airlock', at: [0, 0, 0.125], rot: [90, 0, 0], mat: 'chrome' });
  p.label('airLegend', 'AIR', [0.032, 0.014], { in: 'airlock', at: [0.1045, 0.045, -0.04], rot: [0, 90, 0], bg: '#f4f6f7' });
  p.label('evacLegend', 'EVAC', [0.032, 0.014], { in: 'airlock', at: [0.1045, 0.045, 0.04], rot: [0, 90, 0], bg: '#f4f6f7' });
  p.label('gateLegend', 'MV1', [0.04, 0.016], { in: 'airlock', at: [-0.0905, -0.03, -0.07], rot: [0, -90, 0], bg: '#f4f6f7' });
  p.label('rodLegend', 'UNLOCK ↔ LOCK', [0.05, 0.012], { in: 'exRod', at: [0, 0.0225, 0.3], rot: [-90, 0, 0], bg: '#f4f6f7' });
  for (const [i, text, x, z] of [[0, 'MAG', -0.06, -0.05], [1, 'FOCUS', 0.06, -0.05], [2, 'STIG X', -0.06, 0.05], [3, 'STIG Y', 0.06, 0.05]]) {
    p.label('knobLegend' + i, text, [0.05, 0.013], { in: 'knobs', at: [x, 0.0306, z + 0.031], rot: [-90, 0, 0], ink: '#15191d' });
    p.box('knobMark' + i, [0.003, 0.002, 0.016], { in: 'knob' + i, at: [0, 0.0115, -0.008], mat: 'white' });
  }

  // ---- the bench: spare stubs, the powder you are taking from, tweezers, a pellet to break, solvent and wipes
  p.group('stubBox', { at: [bx - 0.58, B, bz + 0.24], pick: 'stubBox' });
  p.rbox('stubBoxBase', [0.12, 0.012, 0.09], 0.004, { in: 'stubBox', at: [0, 0.006, 0], mat: 'dark' });
  for (let i = 0; i < 12; i++) {
    p.cyl('stubSpare' + i, 0.0075, 0.006, { in: 'stubBox', at: [-0.039 + (i % 4) * 0.026, 0.015, -0.026 + Math.floor(i / 4) * 0.026], mat: 'steel' });
    if (i < 5) p.cyl('stubSpareTab' + i, 0.006, 0.0008, { in: 'stubBox', at: [-0.039 + (i % 4) * 0.026, 0.0184, -0.026 + Math.floor(i / 4) * 0.026], mat: i % 2 ? 'powder' : 'carbon' });
  }
  p.rbox('stubBoxLid', [0.122, 0.022, 0.092], 0.004, { in: 'stubBox', at: [0, 0.023, 0], mat: 'glass' });
  p.box('weighPaper', [0.07, 0.0006, 0.07], { at: [bx - 0.2, B + 0.0003, bz + 0.02], rot: [0, 12, 0], mat: 'paper' });
  p.lathe('weighPaperPowder', [[0, 0.004], [0.008, 0.003], [0.016, 0.0006]], { at: [bx - 0.2, B, bz + 0.02], mat: 'powder' });
  p.cyl('toothpick', 0.001, 0.065, { at: [bx - 0.14, B + 0.001, bz + 0.04], rot: [90, 0, 70], mat: 'card' });
  tweezers(p, 'stubTweezers', [bx - 0.2, B, bz + 0.31], 8, 'chrome');
  p.lathe('pelletDish', [[0, 0.001], [0.022, 0.001], [0.026, 0.009]], { at: [bx + 0.22, B, bz + 0.24], mat: 'glass' });
  p.cyl('pellet', 0.0065, 0.003, { at: [bx + 0.215, B + 0.0025, bz + 0.238], mat: 'powderCoarse' });
  p.box('pelletShard', [0.005, 0.003, 0.004], { at: [bx + 0.23, B + 0.0025, bz + 0.247], rot: [0, 30, 0], mat: 'powderCoarse' });
  p.box('gaugeFoot', [0.07, 0.004, 0.03], { in: 'gauge', at: [0, 0.002, 0], mat: 'dark' });
  p.label('gaugeLegend', 'MAX HEIGHT', [0.045, 0.0036], { in: 'gauge', at: [0, 0.028, 0.0062], ink: '#ffffff' });

  // the sputter coater: its gauge, timer and switch, the stage under the target, gas and vacuum lines
  p.cyl('coaterDial', 0.028, 0.01, { in: 'coater', at: [-0.07, 0.05, 0.136], rot: [90, 0, 0], mat: 'gunmetal' });
  p.cyl('coaterDialFace', 0.024, 0.002, { in: 'coater', at: [-0.07, 0.05, 0.1415], rot: [90, 0, 0], mat: 'white' });
  p.box('coaterDialNeedle', [0.002, 0.018, 0.001], { in: 'coater', at: [-0.066, 0.056, 0.143], rot: [0, 0, -35], mat: 'red' });
  p.cyl('coaterTimer', 0.015, 0.02, { in: 'coater', at: [0.015, 0.05, 0.142], rot: [90, 0, 0], mat: 'gunmetal' });
  p.box('coaterTimerMark', [0.003, 0.012, 0.002], { in: 'coater', at: [0.015, 0.056, 0.153], mat: 'white' });
  p.box('coaterSwitch', [0.022, 0.03, 0.008], { in: 'coater', at: [0.075, 0.05, 0.136], mat: 'greenLit' });
  p.label('coaterLegend', 'SPUTTER COATER', [0.2, 0.018], { in: 'coater', at: [0, 0.088, 0.1306], ink: '#1d3446' });
  p.cyl('coaterStage', 0.026, 0.005, { in: 'coater', at: [0, 0.1025, -0.02], mat: 'aluminium' });
  p.torus('coaterSeal', 0.062, 0.004, { in: 'coater', at: [0, 0.102, -0.02], mat: 'rubber' });
  p.cyl('coaterLead', 0.008, 0.05, { in: 'coater', at: [0, 0.255, -0.02], mat: 'rubber' });
  p.cyl('coaterGasLine', 0.004, 0.16, { in: 'coater', at: [0.1, 0.06, -0.2], rot: [90, 0, 0], mat: 'hose' });
  p.cyl('coaterVacLine', 0.014, 0.14, { in: 'coater', at: [-0.08, 0.05, -0.19], rot: [90, 0, 0], mat: 'cable' });

  washBottle(p, 'ipa', [bx + 0.24, B, bz - 0.2], 'IPA');
  tissueBox(p, 'tissue', [bx + 0.7, B, bz + 0.26]);
}

const AZ = CZ + 0.33;
export const POSES = {
  tabOn: { stubTab: { show: true } },
  'loaded:dust': { stubDust: { show: true } },
  'loaded:heap': { stubHeap: { show: true } },
  'bulk:paint': { stubPiece: { show: true }, stubPaint: { show: true } },
  'bulk:tab': { stubPiece: { show: true } },
  'bulk:glue': { stubPiece: { show: true } },
  inCoater: { stub: { show: false }, stubInCoater: { show: true } },
  onHolder: { stub: { show: false }, stubInCoater: { show: false }, stubOnHolder: { show: true } },
  airlockOpen: { airlockDoor: { at: [0.17, 0, 0.106] } },
  airlockShut: { airlockDoor: { at: [0, 0, 0.106] } },
  holderOnRod: { stubOnHolder: { show: false }, holderBase: { show: false }, rodHolder: { show: true } },
  gateOpen: { gate: { rot: [70, 0, 0] } },
  gateShut: { gate: { rot: [0, 0, 0] } },
  rodIn: { exRod: { at: [0, CY - 0.04, AZ + 0.04] } },
  rodOut: { exRod: { at: [0, CY - 0.04, AZ + 0.42] } },
  onStage: { rodHolder: { show: false }, holderOnStage: { show: true } },
  cutaway: { chFront: { show: false }, airlock: { show: false }, airButton: { show: false }, evacButton: { show: false }, gate: { show: false }, exRod: { show: false } },
  whole: { chFront: { show: true }, airlock: { show: true }, airButton: { show: true }, evacButton: { show: true }, gate: { show: true }, exRod: { show: true } },
  beamOn: { ebeam: { show: true }, chFront: { show: false }, airlock: { show: false }, airButton: { show: false }, evacButton: { show: false }, gate: { show: false }, exRod: { show: false } },
  beamOff: { ebeam: { show: false } },
  unloaded: { holderOnStage: { show: false } },
};

export const VIEWS = {
  overview: { eye: [0.7, 1.75, 3.7], look: [-0.1, 1.15, 0] },
  bench: { eye: [-2.1, 1.3, 0.95], look: [-2.1, 0.96, 0.15] },
  stub: { eye: [-1.98, 1.1, 0.6], look: [-2.0, 0.93, 0.28] },
  gauge: { eye: [-1.72, 1.08, 0.58], look: [-1.73, 0.94, 0.28] },
  coater: { eye: [-1.3, 1.35, 0.85], look: [-1.3, 1.05, 0.08] },
  airlock: { eye: [0.55, 1.35, 1.25], look: [0, 0.97, 0.35] },
  inside: { eye: [0.22, 1.12, 0.62], look: [0, 0.98, -0.12] },
  column: { eye: [0.9, 1.6, 2.3], look: [0, 1.4, -0.1] },
  pc: { eye: [1.42, 1.3, 1.3], look: [1.6, 1.05, 0.2] },
};

export const INFO = {
  ...ROOM_INFO,
  console: { name: 'Column unit', text: 'Carries the column and chamber on an anti-vibration mount, with the vacuum pumps underneath.' },
  gun: { name: 'Cold field-emission gun', text: 'A sharp tungsten tip at room temperature, in ultra-high vacuum kept by ion pumps. Gas slowly settles on the tip, so it is “flashed” (briefly heated) to clean it, usually by the first user of the day.' },
  column: { name: 'Column', text: 'Condenser lenses, apertures, scan coils and stigmators that shape the beam, then the objective lens that focuses it to a nanometre spot on the sample.' },
  lens: { name: 'Objective lens pole piece', text: 'The bottom of the lens, a few millimetres above the sample. Its magnetic field reaches down to the sample, and the upper detector sits above it. Nothing must ever touch it.' },
  chamber: { name: 'Specimen chamber', text: 'Always under high vacuum. Samples go in and out through the exchange chamber, never by venting this.' },
  stage: { name: 'Stage', text: 'Moves the sample in X, Y, Z, tilt and rotation. Z sets the working distance; the “exchange” position lines it up with the rod.' },
  detector: { name: 'Lower secondary-electron detector', text: 'An Everhart–Thornley detector on the chamber wall. It sees the sample from the side, which gives a shadowed, three-dimensional look.' },
  edx: { name: 'EDX detector', text: 'Collects characteristic X-rays for elemental analysis. It needs a longer working distance (about 15 mm on this instrument) and a higher voltage than imaging.' },
  airlock: { name: 'Specimen exchange chamber', text: 'A small airlock. It is vented (AIR) and pumped (EVAC) on its own, so the main chamber stays under vacuum.' },
  airButton: { name: 'AIR button', text: 'Vents the exchange chamber with dry nitrogen. Wait for the beep before opening the door.' },
  evacButton: { name: 'EVAC button', text: 'Pumps the exchange chamber down. Wait for the beep before opening the gate valve.' },
  gate: { name: 'Gate valve (MV1)', text: 'The valve between the exchange chamber and the specimen chamber. It will only open when the exchange chamber is pumped down.' },
  exRod: { name: 'Specimen exchange rod', text: 'Carries the holder through the gate valve onto the stage. Turn the knob to LOCK to grip the holder and UNLOCK to release it. Do not touch the greased shaft.' },
  knobs: { name: 'Control knobs', text: 'Magnification, focus (coarse and fine), stigmator X and Y, brightness and contrast. Used far more than the mouse.' },
  gloves: { name: 'Gloves', text: 'Skin oils outgas in the vacuum and deposit under the beam. Everything that goes inside is handled with gloves.' },
  vial: { name: 'Sample vial', text: 'Your sample as made.' },
  tabs: { name: 'Carbon tabs', text: 'Double-sided conductive carbon adhesive discs. They hold the sample and give charge a path to the stub.' },
  stub: { name: 'Specimen stub', text: 'An aluminium stub that screws into the specimen holder. Drawn larger than life.' },
  paint: { name: 'Silver paint', text: 'Conductive paint, for fixing solid pieces and making a path from the top of a sample down to the stub. It must dry fully.' },
  duster: { name: 'Dry gas duster', text: 'For blowing loose particles off the stub. Use it at the prep bench, well away from the microscope.' },
  gauge: { name: 'Specimen holder and height gauge', text: 'The stub screws into the holder, and the holder\u2019s height is adjusted until the highest point of the sample just clears the bar of the gauge.' },
  coater: { name: 'Sputter coater', text: 'Puts a few nanometres of metal (often gold–palladium or platinum) on an insulating sample so that charge can drain away.' },
  stageKnobs: { name: 'Stage drives', text: 'X and Y move the sample under the beam, Z sets the working distance, T tilts and R rotates. Check the tilt is zero and the height is safe before coming close to the lens.' },
  trap: { name: 'Anti-contamination cold trap', text: 'Filled with liquid nitrogen for long or high-resolution sessions. Its cold surface, close to the sample, catches hydrocarbon vapour before the beam can cook it onto the surface.' },
  aperture: { name: 'Objective aperture drive', text: 'Selects one of four apertures that limit the beam’s angle, trading current against depth of field. Its alignment is part of setting up the beam: leave it alone until you have been shown.' },
  stubBox: { name: 'Stub box', text: 'Spare and finished stubs under a lid. Label yours, and store them covered: dust and fingerprints are both sample.' },
  ipa: { name: 'Isopropanol wash bottle', text: 'For cleaning stubs, tweezers and the holder. Everything must be dry before it goes into the vacuum.' },
  tissue: { name: 'Lint-free wipes', text: 'For cleaning tools and the bench. Ordinary tissue sheds fibres that show up at ×1000.' },
  bench: { name: 'Prep bench', text: 'Where stubs are made. Kept apart from the microscope so that loose powder stays out of it.' },
  pc: { name: 'Operator\u2019s display', text: 'Shows the live image and the microscope controls. Your micrograph appears here.' },
};
