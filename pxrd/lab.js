import { handsOn } from '../shared/workflow.js';
// The powder X-ray diffraction lab: a Malvern Panalytical Empyrean, a flat-plate route and a capillary route.
// The order and the reasons follow the instrument's published user procedures and standard powder-diffraction
// practice (docs/SOURCES.md). A facility's own procedure and local rules always come first.
import { buildModel, POSES, VIEWS, INFO } from './model.js';
import { run, assess, estimate } from './sim.js';

const BENCH = 'Prep bench', XRD = 'Diffractometer', PC = 'Instrument PC';

// ---- steps shared by both routes
const grind = {
  id: 'grind', place: BENCH, title: 'Grind the powder', view: 'bench', mark: ['mortar'],
  text: 'Tip a little sample into the agate mortar and grind with a circular motion, scraping the powder back to the middle as you go.',
  why: 'A powder pattern assumes millions of crystallites in every orientation. That needs crystallites of roughly 1–10 µm: fine enough to feel like flour, not sand.',
  watch: 'Wear gloves, lab coat and glasses, and check the sample\u2019s hazards first. Fine powders go in a fume hood or enclosure if they are toxic.',
  act: {
    kind: 'choice', key: 'grind', prompt: 'How do you grind it?', fx: { part: 'pestle', kind: 'stir', amp: 0.018, secs: 1.6 },
    options: [
      { id: 'short', label: 'Thirty seconds', sub: 'It still feels gritty under the pestle', pose: 'ground' },
      { id: 'good', label: 'A few minutes, until it feels like flour', sub: 'No grit, and it smears smoothly', pose: 'ground' },
      { id: 'over', label: 'Twenty minutes, as hard as you can', sub: 'To be sure', pose: 'ground' },
    ],
  },
};

const openDoors = {
  id: 'openDoors', place: XRD, title: 'Open the enclosure', view: 'machine',
  text: ['Look at the lamps first. Amber means the generator is on, which is normal: the tube stays at power all day. The red shutter lamp must be off.', 'Press the door unlock button, wait for the lock to release, then slide the doors apart.'],
  why: 'The doors are interlocked: they stay locked while the shutter is open, and opening them cannot expose you to the beam. The check is a habit that keeps it that way.',
  watch: 'Never force a door and never defeat an interlock. If the doors will not unlock, stop and find the person responsible for the instrument.',
  act: { kind: 'tap', target: 'doorButton', prompt: 'Press the door unlock button', pose: 'doorsOpen' },
};

const closeDoors = {
  id: 'closeDoors', place: XRD, title: 'Close the doors', view: 'machine', pose: 'doorsOpen',
  text: 'Slide both doors shut until they latch. Nothing of yours should be left inside: no spatulas, tissues or gloves.',
  why: 'The shutter cannot open until both door interlocks are made. A door a few millimetres short of its latch is the usual reason a scan refuses to start.',
  act: { kind: 'tap', target: 'doors', prompt: 'Slide the doors shut', pose: 'doorsShut' },
};

const scanFields = (cap) => ({
  kind: 'set', prompt: 'Set the scan',
  fields: [
    { key: 'start', label: 'Start angle', type: 'number', min: 3, max: 40, step: 1, unit: '° 2θ' },
    { key: 'end', label: 'End angle', type: 'number', min: 50, max: 140, step: 5, unit: '° 2θ' },
    { key: 'step', label: 'Step size', type: 'select', options: [{ id: 0.026, label: '0.026°' }, { id: 0.013, label: '0.013°' }, { id: 0.0066, label: '0.0066°' }] },
    { key: 'time', label: 'Counting time per step', type: 'select', options: [{ id: 10, label: '10 s' }, { id: 50, label: '50 s' }, { id: 200, label: '200 s' }] },
    ...(cap ? [] : [{ key: 'spin', label: 'Sample spinner', type: 'select', options: [{ id: 'on', label: 'On' }, { id: 'off', label: 'Off' }] }]),
    { key: 'phd', label: 'Detector energy window', type: 'select', options: [{ id: 'std', label: 'Standard' }, { id: 'fe', label: 'Fluorescence suppression' }] },
  ],
});

const measure = {
  id: 'measure', place: XRD, title: 'Measure', view: 'gonio', chart: true,
  text: ['Give the scan your sample name and start it. The shutter opens (red lamp), the tube and the detector rise together, and the pattern draws on the PC.', 'Stay nearby for the first minute to see that the first peaks look sensible, then leave it alone.'],
  why: 'Both arms move by θ, so the detector is always at 2θ to the beam while the sample stays flat and still: nothing can fall off.',
  watch: 'Do not try the doors during a scan. They are locked; if an interlock does break, the shutter closes and the scan is lost.',
  act: { kind: 'run', label: 'Start the scan' },
};

const finish = (what) => ({
  id: 'finish', place: XRD, title: 'Unload and leave it as you found it', view: 'machine', pose: ['doorsOpen', 'holderOut'],
  text: ['When the scan ends the shutter closes and the red lamp goes out. Unlock the doors, take out ' + what + ', and close the doors again.', 'Save or export the data (.xrdml), fill in the log book, recover or dispose of the sample as its hazards require, and clean everything you used.'],
  why: 'The next user\u2019s pattern should contain their sample, not yours.',
  act: { kind: 'none' },
});

const result = (cap) => ({
  id: 'result', place: PC, title: 'What your choices did to the pattern', view: 'pc', pose: 'doorsShut',
  text: cap ? 'Here is your capillary pattern, and what each decision did to it. Go back, change one thing and measure again to see its effect on its own.'
    : 'Here is your flat-plate pattern, and what each decision did to it. Go back, change one thing and measure again to see its effect on its own.',
  act: { kind: 'result' },
});

// ---- the flat-plate route
const flat = [
  {
    id: 'cfgFlat', place: XRD, title: 'Flat plate: reflection geometry', view: 'gonio', pose: 'cfgFlat', mark: ['stage', 'optics'],
    text: ['The powder is a flat layer at the centre of the goniometer and the beam reflects off its surface (Bragg–Brentano geometry). The instrument carries the reflection-transmission spinner and the Bragg–Brentano optics.', 'It is the bright, quick, everyday geometry, and it has one hard rule: the sample surface must be flat and exactly on the reference plane of the holder.'],
    why: 'The diverging beam is refocused onto the detector only by a surface on the goniometer axis. A surface that is high, low or rough moves and broadens every peak.',
    act: { kind: 'none' },
  },
  grind,
  {
    id: 'holder', place: BENCH, title: 'Choose a holder', view: 'holders', mark: ['cavity', 'zbg', 'slide'],
    text: 'Three ways to present a flat layer of powder. Which is right depends mostly on how much sample you have.',
    why: 'The beam footprint is wide at low angle. A deep 27 mm well full of powder keeps the beam on sample; a few milligrams cannot fill it, so they go as a thin layer on something that gives no pattern of its own.',
    act: {
      kind: 'choice', key: 'holder', prompt: 'Which holder?',
      options: [
        { id: 'cavity', label: 'Cavity holder, 27 mm', sub: 'About half a gram or more of powder' },
        { id: 'zbg', label: 'Zero-background silicon plate', sub: 'A few milligrams' },
        { id: 'slide', label: 'Glass microscope slide', sub: 'A few milligrams, and whatever is to hand' },
      ],
    },
  },
  {
    id: 'loadCavity', when: { holder: 'cavity' }, place: BENCH, title: 'Fill the cavity holder', view: 'holders', mark: ['cavity'],
    text: 'The holder is a steel ring. The face that will be measured must end up flat, level with the rim, and not squashed.',
    why: 'Back-loading forms the measured face against the flat preparation block, so it is flush by construction and the grains at that face were never pressed directly.',
    watch: 'Height error is the commonest fault in flat-plate data: 0.1 mm moves a peak at 28° by about 0.05°.',
    act: {
      kind: 'choice', key: 'loadCavity', prompt: 'How do you fill it?', fx: { part: 'spatula', kind: 'dip', axis: 'y', amp: 0.03, secs: 1.0 },
      options: [
        { id: 'back', label: 'Back-load it', sub: 'Ring face-down on the block, fill from behind, press lightly, clip on the back plate, turn over', pose: 'filled:cavity' },
        { id: 'press', label: 'Fill from the front and press hard with a slide', sub: 'A smooth, shiny, flush face', pose: 'filled:cavity' },
        { id: 'heap', label: 'Fill from the front and leave it slightly heaped', sub: 'So that none is wasted', pose: 'filled:cavity' },
      ],
    },
  },
  {
    id: 'loadThin', when: { holder: ['zbg', 'slide'] }, place: BENCH, title: 'Make a thin layer', view: 'holders', mark: ['zbg', 'slide'],
    text: 'Put a little powder in the middle of the plate with a drop of isopropanol (or a trace of grease), spread it, and let it dry.',
    why: 'On a flat plate the powder sits on top of the reference plane, so the layer must be thin for the height error to be small.',
    watch: 'Check the solvent does not dissolve or react with the sample.',
    act: {
      kind: 'choice', key: 'loadThin', prompt: 'How much, and how?', fx: { part: 'spatula', kind: 'dip', axis: 'y', amp: 0.03, secs: 1.0 },
      options: [
        { id: 'thin', label: 'A dusting, spread to a thin even film', sub: 'You can almost see the plate through it', pose: 'filled:{holder}' },
        { id: 'thick', label: 'A good heap, patted roughly flat', sub: 'More sample, more signal', pose: 'filled:{holder}' },
      ],
    },
  },
  {
    id: 'wipe', place: BENCH, title: 'Clean the rim', view: 'holders',
    text: 'Wipe stray powder from the rim and the underside of the holder with a tissue, without touching the sample face.',
    why: 'The holder registers on its rim. A grain trapped under it lifts the whole sample, and loose powder ends up in the spinner.',
    act: { kind: 'tap', target: 'tissue', prompt: 'Take a tissue and wipe the rim', fx: { part: 'tissueTop', kind: 'dip', axis: 'y', amp: 0.02, secs: 0.8 } },
  },
  openDoors,
  {
    id: 'mount', place: XRD, title: 'Put the holder on the stage', view: 'stage', pose: 'doorsOpen',
    text: 'Slide the holder into the spinner until it seats fully and sits level. With a sample changer, load it into a numbered position instead and note the number.',
    why: 'The stage holds the rim of the holder against a fixed reference surface. Half-seated is the same as too high.',
    watch: 'Keep it level on the way in. Spilt powder inside the enclosure has to be cleaned up before anyone else measures.',
    act: { kind: 'tap', target: 'stage', prompt: 'Place the holder on the stage', pose: 'mounted:{holder}' },
  },
  closeDoors,
  {
    id: 'scan', place: PC, title: 'Set up the scan in Data Collector', view: 'pc', chart: true,
    text: ['Check the software is connected and that the optics it lists are the ones fitted: here the Bragg–Brentano module, 0.04 rad Soller slits, a mask and divergence slit that keep the beam on a 27 mm sample, and the PIXcel in scanning line mode.', 'Then choose the range, the step and the counting time. A typical survey scan is 10–90° in 0.013° steps.'],
    why: 'Step size sets how many points define each peak (aim for five or more across the width); counting time sets the noise; the range must cover the peaks you need.',
    watch: 'Samples containing iron or cobalt fluoresce under copper radiation. The detector\u2019s energy window can reject most of it.',
    act: scanFields(false),
  },
  measure,
  finish('the holder'),
  result(false),
];

// ---- the capillary route
const cap = [
  {
    id: 'cfgCap', place: XRD, title: 'Capillary: transmission geometry', view: 'gonio', pose: 'cfgCap', mark: ['stage', 'optics'],
    text: ['The powder is sealed in a thin glass tube that spins on the goniometer axis, and the beam passes through it (Debye–Scherrer geometry). The instrument carries the capillary spinner and a focusing mirror.', 'It needs only a few milligrams, protects air-sensitive samples, and all but removes preferred orientation. It is slower, and the beam has to get through the sample.'],
    why: 'A spinning cylinder shows the beam every orientation and has no surface to set at a height. Its weakness is absorption: a heavy sample in a fat capillary lets nothing through.',
    watch: 'Stages and optics are changed by trained users or staff only. Ask for the capillary configuration; do not swap it yourself unless you have been signed off.',
    act: { kind: 'none' },
  },
  grind,
  {
    id: 'capSize', place: BENCH, title: 'Choose the capillary', view: 'capKit', mark: ['capBox'],
    text: 'Borosilicate glass capillaries come in diameters from 0.3 to 1.0 mm. Wider holds more sample and scatters more; narrower absorbs less and gives sharper peaks.',
    why: 'What matters is μR: the sample\u2019s linear absorption coefficient (allowing for packing, about half solid) times the capillary radius. Aim for about 1 or less; above about 3 the centre of the capillary is in shadow.',
    watch: 'With copper radiation, compounds of heavy elements (and of iron or cobalt) absorb very strongly: work out μR before you fill anything.',
    act: {
      kind: 'choice', key: 'capSize', prompt: 'Which diameter?',
      options: [
        { id: '0.3', label: '0.3 mm', sub: 'Least absorption, least sample, fiddly to fill' },
        { id: '0.5', label: '0.5 mm', sub: 'The usual starting point' },
        { id: '0.7', label: '0.7 mm', sub: 'More sample in the beam' },
        { id: '1.0', label: '1.0 mm', sub: 'Easy to fill, light-element samples only' },
      ],
    },
  },
  {
    id: 'dilute', place: BENCH, title: 'Dilute, or not', view: 'bench', mark: ['mortar'],
    text: 'A strongly absorbing sample can be ground together with a light, amorphous filler (ground silica glass is common), about one part sample to three of filler by volume.',
    why: 'Dilution lowers the absorption of the mixture in proportion, and an amorphous filler adds no peaks, only a little background.',
    act: {
      kind: 'choice', key: 'dilute', prompt: 'Dilute this sample?',
      options: [
        { id: 'no', label: 'No, pack it neat' },
        { id: 'yes', label: 'Yes, 1 : 3 with amorphous silica', sub: 'Grind them together until uniform' },
      ],
    },
  },
  {
    id: 'fill', place: BENCH, title: 'Fill the capillary', view: 'capKit', mark: ['capillary'],
    text: 'Scoop a little powder into the funnel, then make it fall: tap the closed end on the bench, or stroke the capillary gently with a file so it vibrates. Repeat little and often.',
    why: 'You need a dense, continuous column 20–30 mm long, so that powder is in the beam for the whole turn of the spinner.',
    watch: 'The wall is 0.01 mm thick. Hold it near the funnel, never squeeze it, and treat a broken one as sharps.',
    act: {
      kind: 'choice', key: 'fill', prompt: 'When do you stop?', fx: { part: 'capillary', kind: 'shake', axis: 'y', amp: 0.004, secs: 1.2 },
      options: [
        { id: 'packed', label: 'When there is 25 mm of evenly packed powder', sub: 'Tapped down after every small addition', pose: 'capFilled' },
        { id: 'gaps', label: 'When powder has reached the bottom', sub: 'Pushed in two big loads, with a couple of gaps', pose: 'capFilled' },
      ],
    },
  },
  {
    id: 'seal', place: BENCH, title: 'Seal it', view: 'capKit', pose: 'capFilled',
    text: 'Score and snap off the funnel above the powder, and close the end with a bead of wax or glue. Air-sensitive samples are filled in a glovebox, plugged with grease and flame-sealed as soon as they come out.',
    why: 'An open capillary spills powder into the spinner, and lets air and moisture at the sample for the hours a scan takes.',
    act: { kind: 'tap', target: 'wax', prompt: 'Seal the end with wax', pose: 'capSealed' },
  },
  {
    id: 'head', place: BENCH, title: 'Fix it in the goniometer head', view: 'capKit', pose: ['capFilled', 'capSealed'],
    text: 'Push the capillary into the brass pin of the goniometer head and fix it with a touch of wax, with the packed length where the beam will be.',
    why: 'The head has two slides and two arcs. They are what let you bring the capillary onto the spinner\u2019s axis in the next step.',
    act: { kind: 'tap', target: 'gonioHead', prompt: 'Mount the capillary in the goniometer head', pose: 'capOnHead' },
  },
  {
    id: 'align', place: BENCH, title: 'Align the capillary', view: 'capKit', pose: 'capOnHead', mark: ['scope'],
    text: 'Watch the capillary through the alignment microscope while turning it by hand. Adjust one slide, turn it a quarter, adjust the other, then the arcs, and repeat until it turns without moving.',
    why: 'The beam at the sample is narrow. A capillary that precesses moves in and out of it on every turn.',
    act: {
      kind: 'choice', key: 'align', prompt: 'How well do you align it?', fx: { part: 'gonioHead', kind: 'spin', axis: 'y', turns: 2, secs: 1.6 },
      options: [
        { id: 'scope', label: 'Under the microscope, until it does not wobble at all', sub: 'Five patient minutes' },
        { id: 'eye', label: 'By eye: it looks straight enough', sub: 'Thirty seconds' },
      ],
    },
  },
  openDoors,
  {
    id: 'mountCap', place: XRD, title: 'Put the head on the spinner', view: 'stage', pose: ['doorsOpen', 'capOnHead'],
    text: 'Screw or clip the goniometer head onto the capillary spinner without knocking the capillary, and check it still turns true.',
    watch: 'Keep fingers and tools clear of the optics either side: they are aligned, and expensive.',
    why: 'The capillary now lies along the goniometer axis, in the middle of the focused beam.',
    act: { kind: 'tap', target: 'stage', prompt: 'Mount the head on the capillary spinner', pose: 'capMounted' },
  },
  closeDoors,
  {
    id: 'scanCap', place: PC, title: 'Set up the scan in Data Collector', view: 'pc', chart: true,
    text: ['Check the software is connected and lists what is fitted: the focusing mirror, the capillary spinner (spinning on), and the PIXcel in scanning line mode.', 'Capillaries hold little sample, so count for longer than you would a flat plate. Transmission also lets you start at lower angle.'],
    why: 'Step size sets how many points define each peak; counting time sets the noise; the range must cover the peaks you need.',
    watch: 'Samples containing iron or cobalt fluoresce under copper radiation. The detector\u2019s energy window can reject most of it.',
    act: scanFields(true),
  },
  { ...measure, id: 'measureCap', why: 'The capillary spins on the goniometer axis while the detector sweeps 2θ around it: every crystallite gets its turn in the diffracting position.' },
  finish('the goniometer head (capillaries go in the sharps bin when you are done with them)'),
  result(true),
];

export const lab = {
  id: 'pxrd',
  name: 'PXRD · Empyrean',
  title: 'Powder X-ray diffraction',
  maker: 'Malvern Panalytical Empyrean',
  screenTitle: 'Data Collector',
  screenIdle: 'Connected · no scan running',
  parts: buildModel(),
  poses: POSES,
  views: VIEWS,
  info: INFO,
  defaults: { start: 10, end: 90, step: 0.013, time: 50, spin: 'on', phd: 'std' },
  intro: [
    {
      id: 'welcome', place: 'Before you start', title: 'Powder diffraction on the Empyrean', view: 'overview',
      text: ['You will prepare a powder, mount it, set up a scan and measure it on a model of a Malvern Panalytical Empyrean. The choices you make at the bench decide how good the pattern is.', 'Drag to look around and tap any part to see what it is. An arrow marks what each step is about.'],
      why: 'Most bad powder patterns are made at the bench, not at the diffractometer.',
      watch: 'This is a rehearsal. On the real instrument you need training and authorisation, and your facility\u2019s procedure and local radiation rules come first.',
      act: { kind: 'none' },
    },
    {
      id: 'sample', place: 'Before you start', title: 'Choose a sample', view: 'bench', mark: ['vial'],
      text: 'Three powders that behave differently, so that each mistake has somewhere to show.',
      why: 'Crystallite shape decides how much the loading method matters; composition decides how strongly the sample absorbs and whether it fluoresces.',
      act: {
        kind: 'choice', key: 'sample', prompt: 'What are you measuring?',
        options: [
          { id: 'si', label: 'Silicon standard', sub: 'Equant grains, light element: the well-behaved case' },
          { id: 'graphite', label: 'Graphite flakes', sub: 'Plate-shaped crystallites that love to lie flat' },
          { id: 'perovskite', label: 'Fe/W double perovskite oxide', sub: 'Heavy, strongly absorbing, and iron fluoresces under Cu radiation (illustrative pattern)' },
        ],
      },
    },
    {
      id: 'route', place: 'Before you start', title: 'Flat plate or capillary?', view: 'overview',
      text: 'The same instrument measures a powder two ways. The preparation is completely different.',
      why: 'Flat plate (reflection) is quick and bright but sensitive to surface height and to crystallites lying flat. Capillary (transmission) needs little sample and suits air-sensitive or plate-like powders, but the beam has to get through.',
      act: {
        kind: 'choice', key: 'route', prompt: 'Which route?',
        options: [
          { id: 'flat', label: 'Flat plate (reflection)', sub: 'A holder or slide on the spinner stage', pose: 'cfgFlat' },
          { id: 'cap', label: 'Capillary (transmission)', sub: 'A sealed glass capillary on the capillary spinner', pose: 'cfgCap' },
        ],
      },
    },
  ],
  routes: [
    { id: 'flat', name: 'Flat plate', steps: flat },
    { id: 'cap', name: 'Capillary', steps: cap },
  ],
  run,
  assess,
  estimate,
};

// ---- hands-on: steps the reader does on the model, in their own order, in place of a question
handsOn(lab, {
  grind: {
    text: 'Tip the powder into the agate mortar and grind it with the pestle. Each tap on the mortar is about a minute of steady grinding; rub a pinch between your fingers after each and stop when you judge it right.',
    act: {
      kind: 'do', prompt: 'Grind the powder',
      actions: [{ id: 'grind', target: 'mortar', gesture: 'shake', label: 'Grind for a minute', times: 1, max: 6, pose: 'ground', fx: { part: 'pestle', kind: 'stir', axis: 'y', amp: 0.012, secs: 1.4 },
        says: ['Still gritty: you can feel the grains.', 'Smoother. A few grains still catch.', 'Like flour: nothing to feel between your fingers.', 'Still like flour.', 'The powder is warm and starting to cake on the pestle.', 'Caked and smeared: you are damaging the crystallites.'] }],
      decide: [{ key: 'grind', type: 'count', action: 'grind', map: { 1: 'short', 2: 'short', 3: 'good', 4: 'good', more: 'over' } }],
    },
  },
  fill: {
    text: 'Push the open end of the capillary into the powder, turn it upright and tap it so the powder falls to the closed end. Each tap on the capillary is one load tapped down.',
    act: {
      kind: 'do', prompt: 'Fill the capillary',
      actions: [{ id: 'tapDown', target: 'capillary', label: 'Load and tap down', times: 1, max: 6, pose: 'capFilled',
        says: ['Powder has reached the bottom.', 'About 8 mm, with a gap part-way up.', 'About 15 mm. The gap has closed.', '25 mm of evenly packed powder.', '30 mm, evenly packed.', '35 mm: more than the beam will ever see.'] }],
      decide: [{ key: 'fill', type: 'count', action: 'tapDown', map: { 1: 'gaps', 2: 'gaps', 3: 'gaps', more: 'packed' } }],
    },
  },
  align: {
    text: 'The capillary is on the goniometer head. Turn the head and watch the capillary: if it wobbles as it turns, it is not on the axis. The alignment microscope and the two adjusting screws are there if you want them.',
    act: {
      kind: 'do', prompt: 'Check the capillary runs true',
      actions: [
        { id: 'turn', target: 'gonioHead', gesture: 'turn', label: 'Turn the head and watch the capillary', say: 'By eye it looks straight. By eye you could not see 0.2 mm.' },
        { id: 'scope', target: 'scope', label: 'Align it under the microscope', optional: true, after: ['turn'], say: 'It was precessing by a quarter of a millimetre. Adjusted until it does not move as it turns.' },
      ],
      decide: [{ key: 'align', type: 'did', action: 'scope', yes: 'scope', no: 'eye' }],
    },
  },
});

// choosing a holder is picking one up
handsOn(lab, {
  holder: {
    text: 'Three holders are on the bench: a cavity holder, a zero-background silicon plate and a glass slide. Pick up the one this sample calls for.',
    act: {
      kind: 'do', prompt: 'Pick up a holder', anyOf: true,
      actions: [
        { id: 'cavity', target: 'cavity', label: 'The cavity holder, 27 mm', fx: { part: 'cavity', kind: 'dip', axis: 'y', amp: 0.05, secs: 0.7 } },
        { id: 'zbg', target: 'zbg', label: 'The zero-background silicon plate', fx: { part: 'zbg', kind: 'dip', axis: 'y', amp: 0.05, secs: 0.7 } },
        { id: 'slide', target: 'slide', label: 'The glass microscope slide', fx: { part: 'slide', kind: 'dip', axis: 'y', amp: 0.05, secs: 0.7 } },
      ],
      decide: [{ key: 'holder', type: 'first', map: { cavity: 'cavity', zbg: 'zbg', slide: 'slide' } }],
    },
  },
});
