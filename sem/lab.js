import { handsOn } from '../shared/workflow.js';
// The scanning electron microscopy lab: a Hitachi S-4800 cold field-emission SEM, a powder route and a solid-piece
// route. The order and the reasons follow published S-4800 operating procedures (docs/SOURCES.md). A facility's own
// procedure always comes first.
import { buildModel, POSES, VIEWS, INFO } from './model.js';
import { run, assess, estimate, preview, MAGS } from './sim.js';

const BENCH = 'Prep bench', SEM = 'Microscope', PC = 'Operator\u2019s desk';

const gloves = {
  id: 'gloves', place: BENCH, title: 'Gloves on', view: 'bench',
  text: 'Put on clean gloves before touching a stub, the holder, tweezers or anything else that will go into the microscope.',
  why: 'The column runs at a vacuum a billion times thinner than air. Fingerprint grease evaporates slowly into it and is cracked by the beam into a carbon film on the sample, the apertures and the detectors.',
  watch: 'Check the sample\u2019s hazards before opening the vial. Nanopowders are handled in an enclosure.',
  act: { kind: 'tap', target: 'gloves', prompt: 'Take a pair of gloves' },
};

const tab = {
  id: 'tab', place: BENCH, title: 'Stick a carbon tab on a stub', view: 'stub',
  text: 'Peel a carbon tab from the sheet with tweezers, press it onto a clean aluminium stub, and peel off the top liner.',
  why: 'The tab is both the glue and the earth wire: it is conductive, so charge delivered by the beam can drain through it to the stub and the stage.',
  act: { kind: 'tap', target: 'tabs', prompt: 'Put a carbon tab on the stub', pose: 'tabOn' },
};

const blow = {
  id: 'blow', place: BENCH, title: 'Remove anything loose', view: 'stub', pose: 'tabOn', mark: ['duster'],
  text: 'Turn the stub on its side, tap its edge firmly on the bench, then blow across it with dry gas, pointing away from you and away from the microscope.',
  why: 'Whatever is not stuck down will come off in the vacuum or when the beam charges it. It ends up on the detectors, in the lens or in the next user\u2019s image.',
  act: {
    kind: 'choice', key: 'blow', prompt: 'Do you?', fx: { part: 'duster', kind: 'shake', axis: 'x', amp: 0.004, secs: 0.9 },
    options: [
      { id: 'yes', label: 'Tap it and blow it off', sub: 'Half the powder disappears' },
      { id: 'no', label: 'Leave it: you want plenty to look at', sub: 'It looks well stuck' },
    ],
  },
};

const coat = {
  id: 'coat', place: BENCH, title: 'Coat it, or not', view: 'coater', mark: ['coater'],
  text: 'The sputter coater lays down a thin conductive film of metal. Whether you need one depends on the sample and on how you plan to image it.',
  why: 'An insulator cannot drain the charge the beam delivers. A few nanometres of metal over the whole surface gives it a path. A conductor needs nothing; and at about 1 kV even an insulator hardly charges.',
  watch: 'Planning EDX? Use a carbon coat: a metal coat adds its own X-ray peaks to the spectrum.',
  act: {
    kind: 'choice', key: 'coat', prompt: 'What do you do?',
    options: [
      { id: 'none', label: 'No coat', sub: 'Image the surface as it is' },
      { id: 'thin', label: 'A thin coat, about 5 nm', sub: 'Tens of seconds in the coater', pose: 'inCoater' },
      { id: 'thick', label: 'A thick coat, about 50 nm', sub: 'Several minutes, to be sure', pose: 'inCoater' },
    ],
  },
};

const gauge = {
  id: 'gauge', place: BENCH, title: 'Set the height with the gauge', view: 'gauge', mark: ['gauge'],
  text: 'Screw the stub into the specimen holder, stand it under the height gauge, and adjust the holder until the highest point of the sample just clears the bar. Then lock it.',
  why: 'The microscope assumes every sample top is at this one height. It is how the stage knows the working distance, and it is the only thing that stops a tall sample being driven into the objective lens.',
  watch: 'No part of any sample may ever stand above the gauge.',
  act: {
    kind: 'choice', key: 'gauge', prompt: 'Do you check it?',
    options: [
      { id: 'yes', label: 'Adjust until it just clears the gauge, and lock it', pose: 'onHolder' },
      { id: 'no', label: 'It is a flat stub: screw it in and go', sub: 'The last one was fine', pose: 'onHolder' },
    ],
  },
};

const vent = {
  id: 'vent', place: SEM, title: 'Vent the exchange chamber', view: 'airlock', pose: 'onHolder',
  text: ['Check the high voltage is off and the stage is at the exchange position (HOME).', 'Press AIR on the exchange chamber and wait for the beep. Then open its door.'],
  why: 'Only this small airlock comes up to atmosphere; the specimen chamber and the gun stay under vacuum. It is vented with dry nitrogen so that no moisture gets in.',
  act: { kind: 'tap', target: 'airButton', prompt: 'Press AIR', pose: 'airlockOpen' },
};

const attach = {
  id: 'attach', place: SEM, title: 'Fit the holder to the rod', view: 'airlock', pose: ['onHolder', 'airlockOpen'],
  text: 'With the rod\u2019s knob at UNLOCK, push its two pins into the holes of the holder, then turn the knob to LOCK. Close the door, holding it by its handle.',
  why: 'LOCK grips the holder so that it cannot drop off inside the airlock. Check it with a gentle tug now, not when it is over the stage.',
  watch: 'Do not use the rod as a door handle, and do not touch its greased shaft.',
  act: { kind: 'tap', target: 'exRod', prompt: 'Lock the holder onto the rod', pose: ['holderOnRod', 'airlockShut'] },
};

const evac = {
  id: 'evac', place: SEM, title: 'Pump the exchange chamber', view: 'airlock', pose: ['onHolder', 'holderOnRod', 'airlockShut'],
  text: 'Press EVAC and wait for the beep that says the exchange chamber is at vacuum.',
  why: 'The gate valve to the specimen chamber is interlocked: it will not open until the pressures either side match.',
  act: { kind: 'tap', target: 'evacButton', prompt: 'Press EVAC' },
};

const transfer = {
  id: 'transfer', place: SEM, title: 'Open the gate valve and push the holder in', view: 'airlock', pose: ['onHolder', 'holderOnRod', 'airlockShut'],
  text: 'Open the gate valve (MV1). Push the rod in smoothly, all the way, until the holder slides onto the stage and stops.',
  why: 'The stage at the exchange position lines its dovetail up with the rod. A holder pushed only part-way sits loose and can fall to the bottom of the chamber.',
  watch: 'Watch the chamber camera as it goes in.',
  act: { kind: 'tap', target: 'gate', prompt: 'Open the gate valve', pose: ['gateOpen', 'rodIn'] },
};

const release = {
  id: 'release', place: SEM, title: 'Release, withdraw, close', view: 'airlock', pose: ['onHolder', 'holderOnRod', 'airlockShut', 'gateOpen', 'rodIn'],
  text: 'Turn the knob to UNLOCK, pull the rod all the way back out until it stops, then close the gate valve.',
  why: 'The valve closes across the path of the rod. A rod not fully withdrawn is the classic way to wreck a gate valve.',
  act: { kind: 'tap', target: 'exRod', prompt: 'Unlock and withdraw the rod', pose: ['onStage', 'rodOut', 'gateShut'] },
};

const inChamber = ['onHolder', 'holderOnRod', 'airlockShut', 'onStage'];

const beam = {
  id: 'beam', place: PC, title: 'Choose the beam conditions and turn it on', view: 'inside', pose: [...inChamber, 'beamOn'], mark: ['lens'],
  text: ['If the tip has not been flashed today, flash it. Set the accelerating voltage, raise the stage to the working distance, pick a detector, then turn the high voltage on. The emission current is usually set to 10 µA.', 'Start low: around ×500 on a fast scan, to find the sample.'],
  why: 'Voltage decides how deep the beam goes: low voltage shows the true surface and charges less; high voltage gives a finer probe but looks into the sample. A short working distance gives the best resolution; a long one gives depth of field and room for EDX.',
  watch: 'Magnetic samples stay at a long working distance, and many facilities want to know before you load one.',
  act: {
    kind: 'set', prompt: 'Beam conditions', live: true,
    fields: [
      { key: 'kv', label: 'Accelerating voltage', type: 'select', options: [{ id: 1, label: '1 kV' }, { id: 5, label: '5 kV' }, { id: 15, label: '15 kV' }] },
      { key: 'wd', label: 'Working distance', type: 'select', options: [{ id: 4, label: '4 mm' }, { id: 8, label: '8 mm' }, { id: 15, label: '15 mm' }] },
      { key: 'det', label: 'Detector', type: 'select', options: [{ id: 'upper', label: 'Upper' }, { id: 'lower', label: 'Lower' }, { id: 'mix', label: 'Mixed' }] },
    ],
  },
};

const image = {
  id: 'image', place: PC, title: 'Focus and correct astigmatism', view: 'pc', pose: [...inChamber, 'beamOn'], mark: ['knobs'],
  text: ['Find a feature with sharp edges. Go to a higher magnification than you want to capture at, and turn the focus until the image is as sharp as it gets.', 'If edges smear in one direction, and the direction flips as you pass through focus, that is astigmatism: sit at the midpoint of focus, sharpen with stigmator X, then Y, then refocus. Repeat until going through focus blurs evenly.'],
  why: 'Focus sets where the beam comes to a point; the stigmators make that point round. Any error is magnified with the image, so an image sharp at ×100k is sharp at ×30k, but not the other way round.',
  watch: 'Focus and stigmation move whenever the voltage or the working distance changes.',
  act: {
    kind: 'set', prompt: 'The live image is below. Make it sharp.', live: true,
    fields: [
      { key: 'mag', label: 'Magnification', type: 'select', options: MAGS.map((m) => ({ id: m, label: m >= 1000 ? `×${m / 1000}k` : `×${m}` })) },
      { key: 'focus', label: 'Focus', type: 'number', min: -8, max: 8, step: 0.5 },
      { key: 'stigX', label: 'Stigmator X', type: 'number', min: -6, max: 6, step: 0.5 },
      { key: 'stigY', label: 'Stigmator Y', type: 'number', min: -6, max: 6, step: 0.5 },
      { key: 'speed', label: 'Scan for the capture', type: 'select', options: [{ id: 'fast', label: 'Fast' }, { id: 'slow', label: 'Slow' }] },
    ],
  },
};

const capture = {
  id: 'capture', place: PC, title: 'Capture the image', view: 'inside', pose: [...inChamber, 'beamOn'], chart: true,
  text: 'Set brightness and contrast (or press auto), then capture. On a slow scan the image builds line by line: keep your hands off the desk until it finishes.',
  why: 'A slow scan gives each pixel more electrons, so less noise. It also gives a charging sample more time to charge, which is why the sample has to be right first.',
  act: { kind: 'run', label: 'Capture' },
};

const unload = {
  id: 'unload', place: SEM, title: 'Beam off, sample out', view: 'airlock', pose: [...inChamber, 'beamOff', 'whole', 'unloaded'],
  text: ['Turn the high voltage off and send the stage to the exchange position (HOME). Then the loading steps in reverse: open the gate valve, rod in, LOCK, rod fully out, close the gate valve, AIR, door open, take the holder off.', 'Close the door and press EVAC so the exchange chamber is left under vacuum. Save your images, fill in the log book, and take your stub with you.'],
  why: 'The next user should find the beam off, the stage home, the airlock pumped and the bench clean.',
  act: { kind: 'none' },
};

const result = {
  id: 'result', place: PC, title: 'What your choices did to the image', view: 'pc', pose: [...inChamber, 'beamOff', 'whole', 'unloaded'],
  text: 'Here is your micrograph, and what each decision did to it. Go back, change one thing and capture again to see its effect on its own.',
  act: { kind: 'result' },
};

const tail = [blow, coat, gauge, vent, attach, evac, transfer, release, beam, image, capture, unload, result];

const powder = [
  gloves,
  tab,
  {
    id: 'amount', place: BENCH, title: 'Put the powder on', view: 'stub', pose: 'tabOn', mark: ['stub'],
    text: 'Touch a tiny amount of powder onto the tab with a clean spatula or a toothpick, or press the tab lightly into a thin layer of powder on a weighing paper.',
    why: 'You will look at a few dozen grains at most. What matters is that every grain is stuck to the tab and touches it.',
    act: {
      kind: 'choice', key: 'amount', prompt: 'How much?',
      options: [
        { id: 'dust', label: 'A dusting: you can still see black tab between the grains', pose: 'loaded:dust' },
        { id: 'heap', label: 'A good heap, pressed down, so there is plenty to find', pose: 'loaded:heap' },
      ],
    },
  },
  ...tail,
];

const bulk = [
  gloves,
  tab,
  {
    id: 'mount', place: BENCH, title: 'Fix the piece to the stub', view: 'stub', pose: 'tabOn', mark: ['stub', 'paint'],
    text: 'Set the piece on the stub with the face you want to see upwards: for a sintered pellet, usually a fresh fracture surface.',
    why: 'It must not move, and charge must be able to get from its top surface down to the stub.',
    watch: 'Silver paint has to dry completely before it goes into the vacuum.',
    act: {
      kind: 'choice', key: 'mount', prompt: 'How do you fix it?',
      options: [
        { id: 'paint', label: 'On the tab, with a line of silver paint from the piece to the stub', sub: 'Left to dry for ten minutes', pose: 'bulk:paint' },
        { id: 'tab', label: 'Pressed onto the carbon tab', sub: 'Nothing else', pose: 'bulk:tab' },
        { id: 'glue', label: 'A drop of superglue', sub: 'Strong and quick', pose: 'bulk:glue' },
      ],
    },
  },
  ...tail,
];

export const lab = {
  id: 'sem',
  name: 'SEM · Hitachi S-4800',
  title: 'Scanning electron microscopy',
  maker: 'Hitachi S-4800',
  screenTitle: 'S-4800',
  screenIdle: 'HV off · stage at exchange position',
  busy: 'Capturing…',
  parts: buildModel(),
  poses: POSES,
  views: VIEWS,
  info: INFO,
  defaults: { kv: 5, wd: 8, det: 'upper', mag: 2000, focus: 0, stigX: 0, stigY: 0, speed: 'fast' },
  intro: [
    {
      id: 'welcome', place: 'Before you start', title: 'Imaging on the S-4800', view: 'overview',
      text: ['You will mount a sample on a stub, load it through the airlock of a model of a Hitachi S-4800 field-emission SEM, set up the beam, focus, and capture an image. The preparation decides whether there is anything worth focusing on.', 'Drag to look around and tap any part to see what it is. An arrow marks what each step is about.'],
      why: 'A good micrograph is mostly a well-made stub.',
      watch: 'This is a rehearsal. The real microscope needs training, and your facility\u2019s procedure comes first. The exchange steps in particular vary between instruments.',
      act: { kind: 'none' },
    },
    {
      id: 'sample', place: 'Before you start', title: 'Choose a sample', view: 'bench', mark: ['vial'],
      text: 'Three materials that the microscope treats very differently.',
      why: 'Whether a sample conducts decides how it is prepared. Whether it is magnetic decides how close it may go to the lens.',
      act: {
        kind: 'choice', key: 'sample', prompt: 'What are you imaging?',
        options: [
          { id: 'insulator', label: 'An insulating oxide', sub: 'The usual ceramic: it charges under the beam' },
          { id: 'conductor', label: 'A metallic or semiconducting material', sub: 'It drains its own charge' },
          { id: 'magnetic', label: 'A magnetic, insulating oxide', sub: 'It charges, and the lens pulls on it' },
        ],
      },
    },
    {
      id: 'route', place: 'Before you start', title: 'Powder or solid piece?', view: 'bench',
      text: 'Both end up on the same kind of stub.',
      why: 'Powders show grain size and shape. A fracture surface of a pellet shows how the grains have sintered together.',
      act: {
        kind: 'choice', key: 'route', prompt: 'Which form?',
        options: [
          { id: 'powder', label: 'Loose powder', sub: 'A dusting on a carbon tab' },
          { id: 'bulk', label: 'A solid piece', sub: 'A fragment of sintered pellet, fracture surface up' },
        ],
      },
    },
  ],
  routes: [
    { id: 'powder', name: 'Powder', steps: powder },
    { id: 'bulk', name: 'Solid piece', steps: bulk },
  ],
  run,
  assess,
  estimate,
  preview,
};

// ---- hands-on: steps the reader does on the model, in their own order, in place of a question
handsOn(lab, {
  blow: {
    text: 'The powder is on the tab. Whatever is not stuck to it will come off in the vacuum. The air duster is on the bench.',
    act: {
      kind: 'do', prompt: 'Finish the stub',
      actions: [
        { id: 'blow', target: 'duster', label: 'Tap the stub on its side and blow it off', optional: true, say: 'A small cloud of loose powder leaves the stub.' },
        { id: 'look', target: 'stub', label: 'Look at the stub and move on' },
      ],
      decide: [{ key: 'blow', type: 'sequence', want: ['blow', 'look'], yes: 'yes', no: 'no' }],
    },
  },
  evac: {
    title: 'Pump the airlock, then open the gate',
    text: 'Press EVAC and watch the airlock pressure fall on the vacuum display. When you judge it ready, open the gate valve and push the rod in.',
    why: 'The gate valve is all that separates the airlock from the specimen chamber and the gun. Whatever is in the airlock when it opens goes into the chamber.',
    act: {
      kind: 'do', prompt: 'Evacuate, then transfer',
      actions: [
        { id: 'evac', target: 'evacButton', label: 'Press EVAC', readout: { part: 'vacReadout', pre: 'AIRLOCK   ', from: 100000, to: 0.002, secs: 7, log: true, unit: 'Pa' } },
        { id: 'gate', target: 'gate', label: 'Open the gate valve and push the rod in', pose: ['gateOpen', 'rodIn'] },
      ],
      decide: [{ key: 'gateWait', type: 'gap', from: 'evac', to: 'gate', otherwise: 'early', levels: [[5, 'early'], [1e12, 'ok']] }],
    },
  },
  transfer: null,
});
