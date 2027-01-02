import { handsOn } from '../shared/workflow.js';
// The Raman lab: a Renishaw inVia confocal Raman microscope. The order and the reasons follow published user
// procedures for inVia systems (docs/SOURCES.md). A facility's own procedure always comes first.
import { buildModel, POSES, VIEWS, INFO } from './model.js';
import { run, assess, estimate, preview, outcome } from './sim.js';

const BENCH = 'Prep bench', SCOPE = 'Microscope', PC = 'Instrument PC';

const steps = [
  {
    id: 'prep', place: BENCH, title: 'Put the sample on a slide', view: 'slide', mark: ['slide'],
    text: 'Put a few grains on a clean slide.',
    why: 'The laser spot is about a micron across and the plane of focus is a couple of microns deep. What matters is one flat patch, not how much sample there is.',
    act: {
      kind: 'choice', key: 'prep', prompt: 'How do you leave it?',
      options: [
        { id: 'flat', label: 'Pressed flat under a second slide, loose grains tapped off', pose: 'prep:flat' },
        { id: 'heap', label: 'As a small loose heap', pose: 'prep:heap' },
      ],
    },
  },
  {
    id: 'open', place: SCOPE, title: 'Open the enclosure', view: 'machine', pose: 'prep:{prep}',
    text: 'Sign the log book, check the laser you want is on and has warmed up, and open the enclosure door. The interlock closes the laser shutter as you do.',
    why: 'With the door shut the instrument is Class 1. The interlock is what lets you work without laser glasses: never defeat it.',
    act: { kind: 'tap', target: 'hoodDoor', prompt: 'Open the door', pose: 'doorOpen' },
  },
  {
    id: 'cal', place: SCOPE, title: 'Check the calibration with silicon', view: 'stage', pose: ['prep:{prep}', 'doorOpen', 'turret:x50'], mark: ['si'],
    text: 'Put the silicon reference on the stage, focus on it, and take a one-second spectrum. Its line should be at 520.5 cm⁻¹; if it is not, apply an offset correction (or call staff).',
    why: 'The grating and the laser both drift a little with temperature. Silicon gives one sharp line whose position everyone agrees on.',
    act: {
      kind: 'choice', key: 'cal', prompt: 'Do you run the silicon check?',
      options: [
        { id: 'check', label: 'Yes, and correct the offset', pose: ['siLoaded'] },
        { id: 'skip', label: 'No: someone will have done it this morning' },
      ],
    },
  },
  {
    id: 'load', place: SCOPE, title: 'Load your slide', view: 'stage', pose: ['prep:{prep}', 'doorOpen', 'siBack', 'turret:x5'],
    text: 'Lower the stage, turn the turret to the ×5 objective, and put your slide under the clip with the sample beneath the lens.',
    why: 'The ×50 objective works a fraction of a millimetre from the sample. Loading under it is how lenses get scratched and coated in powder.',
    act: { kind: 'tap', target: 'stage', prompt: 'Put the slide on the stage', pose: 'loaded' },
  },
  {
    id: 'obj', place: SCOPE, title: 'Find the sample, then go up in magnification', view: 'scope', pose: ['doorOpen', 'loaded', 'turret:x5'], mark: ['turret'],
    text: 'Focus on the sample in white light at ×5 and centre a flat patch. Then step up: ×20, refocus, ×50, refocus with the fine knob only.',
    why: 'The objectives are parfocal: once it is sharp at low power it is nearly sharp at high power, so you never have to hunt for focus with the lens a hair from the sample.',
    act: {
      kind: 'choice', key: 'obj', prompt: 'Which objective do you measure with?',
      options: [
        { id: 'x50', label: '×50', sub: 'Spot about 1 µm', pose: 'turret:x50' },
        { id: 'x20', label: '×20', sub: 'Spot about 2 µm', pose: 'turret:x20' },
        { id: 'x5', label: 'Stay at ×5', sub: 'Spot about 6 µm; it is in focus already', pose: 'turret:x5' },
      ],
    },
  },
  {
    id: 'door', place: SCOPE, title: 'Close the enclosure', view: 'machine', pose: ['doorOpen', 'loaded', 'turret:{obj}'],
    text: 'Close the door fully. The laser will not open onto the sample until the interlock is made.',
    why: 'Stray room light has sharp lines of its own, and the beam under the objective is the one place it is in the open.',
    act: {
      kind: 'choice', key: 'door', prompt: 'The door catches on a cable and will not quite shut.',
      options: [
        { id: 'shut', label: 'Move the cable and shut it properly', pose: 'doorShut' },
        { id: 'ajar', label: 'Leave it ajar and ask a friend to hold the interlock switch' },
      ],
    },
  },
  {
    id: 'power', place: PC, title: 'Start at low laser power', view: 'pc', chart: true, pose: ['loaded', 'turret:{obj}'],
    text: ['Set the laser power as a percentage of full. Start at 1 % or below and come up only if the signal needs it and the sample stands it.', 'All of that power lands on about a square micron.'],
    why: 'A milliwatt focused to a micron is a hundred kilowatts per square centimetre. Dark samples absorb it, heat, and change phase, oxidise or burn, and the spectrum you record is of the product.',
    act: {
      kind: 'set', prompt: 'Laser power',
      fields: [{ key: 'power', label: 'Power', type: 'select', options: [{ id: 0.1, label: '0.1 %' }, { id: 1, label: '1 %' }, { id: 10, label: '10 %' }, { id: 100, label: '100 %' }] }],
    },
  },
  {
    id: 'focus', place: PC, title: 'Focus on the signal', view: 'stage', pose: ['loaded', 'turret:{obj}', 'beamOn'],
    text: 'Open the shutter and watch the live one-second spectrum. Nudge the fine focus up and down and leave it where the bands are tallest.',
    why: 'The sharpest picture and the strongest signal are close but not always the same plane. The spectrum is what you came for.',
    act: {
      kind: 'set', prompt: 'Fine focus', live: true,
      fields: [{ key: 'focus', label: 'Stage height from the surface', type: 'number', min: -20, max: 20, step: 1, unit: 'µm' }],
    },
  },
  {
    id: 'acq', place: PC, title: 'Set the acquisition', view: 'pc', chart: true, pose: ['loaded', 'turret:{obj}'],
    text: 'Choose the exposure time for one frame and the number of frames (accumulations) to average.',
    why: 'Signal to noise grows as the square root of the total time. Splitting that time into several frames lets the software remove cosmic rays and keeps a strong band from filling the detector.',
    act: {
      kind: 'set', prompt: 'Acquisition',
      fields: [
        { key: 'exposure', label: 'Exposure', type: 'select', options: [{ id: 1, label: '1 s' }, { id: 10, label: '10 s' }, { id: 60, label: '60 s' }] },
        { key: 'acc', label: 'Accumulations', type: 'select', options: [{ id: 1, label: '1' }, { id: 3, label: '3' }, { id: 10, label: '10' }] },
      ],
    },
  },
  {
    id: 'measure', place: SCOPE, title: 'Collect', view: 'stage', chart: true, pose: ['loaded', 'turret:{obj}'],
    text: 'Start the acquisition. Afterwards look at the spot in white light: a mark where the laser sat means the sample changed.',
    why: 'A band is a vibration: its position identifies the bond and the phase, its width the order, its height (roughly) the amount.',
    act: { kind: 'run', label: 'Collect the spectrum' },
  },
  {
    id: 'finish', place: SCOPE, title: 'Unload', view: 'machine', pose: ['doorOpen', 'beamOff', 'unloaded', 'turret:x5'],
    text: 'Close the shutter, lower the stage, turn back to the ×5 objective, open the door and take your slide. Leave the laser as the facility asks, and fill in the log book.',
    why: 'Leaving the low-power objective in place protects the expensive ones from the next slide.',
    act: { kind: 'none' },
  },
  {
    id: 'result', place: PC, title: 'What your choices did to the spectrum', view: 'pc', pose: ['doorShut', 'beamOff', 'unloaded'],
    text: 'Here is your spectrum, and what each decision did to it. Go back, change one thing and collect again to see its effect on its own.',
    act: { kind: 'result' },
  },
];

export const lab = {
  id: 'raman',
  name: 'Raman · inVia',
  title: 'Raman microscopy',
  maker: 'Renishaw inVia confocal Raman microscope',
  screenTitle: 'Raman',
  screenIdle: 'Shutter closed · idle',
  parts: buildModel(),
  poses: POSES,
  views: VIEWS,
  info: INFO,
  defaults: { power: 1, focus: 6, exposure: 10, acc: 3 },
  intro: [
    {
      id: 'welcome', place: 'Before you start', title: 'A spectrum from a square micron', view: 'overview',
      text: ['You will put a sample on a slide, focus a laser on it through a model of a Renishaw inVia Raman microscope, and collect its spectrum. The settings that give a good spectrum are close to the ones that destroy the sample.', 'Drag to look around and tap any part to see what it is. An arrow marks what each step is about.'],
      why: 'Raman needs almost no preparation, which makes it easy to do and easy to do wrongly.',
      watch: 'This is a rehearsal. The real instrument contains a Class 3B laser: you need laser safety training, and your facility\u2019s procedure comes first.',
      act: { kind: 'none' },
    },
    {
      id: 'sample', place: 'Before you start', title: 'Choose a sample', view: 'bench', mark: ['vial'],
      text: 'Four samples that fail in different ways.',
      why: 'A strong scatterer forgives everything; a dark one burns; a coloured organic one fluoresces.',
      act: {
        kind: 'choice', key: 'sample', prompt: 'What are you measuring?',
        options: [
          { id: 'anatase', label: 'TiO₂ (anatase)', sub: 'White, robust, a very strong band at 144 cm⁻¹' },
          { id: 'magnetite', label: 'Magnetite, Fe₃O₄', sub: 'Black, a weak scatterer, oxidises when heated' },
          { id: 'pigment', label: 'An organic pigment', sub: 'Coloured: fluoresces under green light' },
          { id: 'si', label: 'A piece of silicon wafer', sub: 'One sharp line' },
        ],
      },
    },
    {
      id: 'route', place: 'Before you start', title: 'Choose the laser', view: 'machine', mark: ['laser'],
      text: 'The instrument has two lasers. Changing between them changes filters and gratings too, so it is chosen first.',
      why: 'Raman scattering falls as the fourth power of the wavelength, so green gives about five times the signal of near infrared. But green light has enough energy to excite fluorescence in many coloured and organic samples.',
      act: {
        kind: 'choice', key: 'route', prompt: 'Which laser?',
        options: [{ id: '532', label: '532 nm (green)', sub: 'Most signal' }, { id: '785', label: '785 nm (near infrared)', sub: 'Least fluorescence' }],
      },
    },
  ],
  routes: [{ id: '532', name: '532 nm', steps }, { id: '785', name: '785 nm', steps }],
  run, assess, estimate, preview, outcome,
};

// ---- hands-on: steps the reader does on the model, in their own order, in place of a question
handsOn(lab, {
  cal: {
    text: 'The silicon reference chip is on the bench. Its one sharp line should sit at 520.5 cm⁻¹.',
    act: {
      kind: 'do', prompt: 'Before your own sample',
      actions: [{ id: 'si', target: 'si', label: 'Put the silicon chip on the stage and take a one-second spectrum', optional: true, pose: 'siLoaded', say: 'The line is at 523.9 cm⁻¹: the scale has drifted. Offset corrected to 520.5.' }],
      decide: [{ key: 'cal', type: 'did', action: 'si', yes: 'check', no: 'skip' }],
    },
  },
  obj: {
    text: 'The sample is in focus in white light under the ×5 objective. Each tap on the nosepiece turns it to the next objective up (×20, then ×50); refocus with the fine knob after each. Stop where you want to measure.',
    act: {
      kind: 'do', prompt: 'Choose the objective by turning the turret',
      actions: [{ id: 'turn', target: 'turret', gesture: 'turn', label: 'Turn to the next objective', optional: true, times: 0, max: 2, poses: ['turret:x20', 'turret:x50'], says: ['×20: spot about 2 µm.', '×50: spot about 1 µm, and the lens a fraction of a millimetre from the sample.'] }],
      decide: [{ key: 'obj', type: 'count', action: 'turn', map: { 0: 'x5', 1: 'x20', more: 'x50' } }],
    },
  },
  door: {
    text: 'Close the enclosure door. The laser will not open onto the sample until the interlock is made.',
    act: {
      kind: 'do', prompt: 'Close the enclosure',
      actions: [{ id: 'push', target: 'hoodDoor', label: 'Push the door shut', times: 1, max: 2, poses: ['doorOpen', 'doorShut'],
        says: ['The door catches on a cable and springs back a little. A friend offers to hold the interlock switch down for you.', 'Cable moved out of the way. The door is shut and the interlock made.'] }],
      decide: [{ key: 'door', type: 'count', action: 'push', map: { 1: 'ajar', more: 'shut' } }],
    },
  },
});

// pressing the sample flat is something you do
handsOn(lab, {
  prep: {
    text: 'A little powder is on the slide as a loose heap. A second slide is beside it. Press the heap flat and tap off the loose grains, or measure it as it is.',
    act: {
      kind: 'do', prompt: 'Press it flat, or leave the heap',
      actions: [{ id: 'press', target: 'slide', label: 'Press it flat under a second slide and tap off the loose grains', optional: true, pose: 'prep:flat', fx: { part: 'slide', kind: 'shake', axis: 'y', amp: 0.003, secs: 0.6 } }],
      decide: [{ key: 'prep', type: 'did', action: 'press', yes: 'flat', no: 'heap' }],
    },
  },
});
