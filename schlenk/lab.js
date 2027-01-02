// The Schlenk line lab: three bench techniques on one line. The order and the reasons follow published guides to
// Schlenk technique and university safety procedures (docs/SOURCES.md). Your own lab's procedure comes first.
import { buildModel, POSES, VIEWS, INFO } from './model.js';
import { run, assess, estimate, preview, outcome } from './sim.js';

const LINE = 'The line', HOOD = 'In the hood', NOTE = 'Notebook';

// pouring from the storage flask: it is carried over and tipped, a stream runs, and a cloud rolls off the cold metal
const fill = [
  { part: 'ln2', kind: 'visit', at: [0.5, 1.36, -0.33], rot: [0, 0, -78], secs: 3.4 },
  { part: 'ln2Stream', kind: 'flash', from: 0.32, to: 0.68, secs: 3.4 },
  ...[0, 1, 2, 3].map((i) => ({ part: 'vap' + i, kind: 'puff', from: 0.3 + i * 0.08, by: [(i - 1.5) * 0.03, -0.12, 0.05], grow: 2.2, secs: 3.4 })),
  // the cloud that boils off as it goes in, rolling over the rim and down the outside of the dewar
  { part: 'dewar', kind: 'fog', off: [0, 0.16, 0], r: 0.06, rate: 24, from: 0.3, to: 0.8, secs: 3.4, size: 0.16 },
];
const fillBath = [
  { part: 'ln2', kind: 'visit', at: [0.27, 1.22, -0.13], rot: [0, 0, 75], secs: 3.2 },
  { part: 'bathStream', kind: 'flash', from: 0.32, to: 0.68, secs: 3.2 },
  ...[0, 1, 2].map((i) => ({ part: 'bathVap' + i, kind: 'puff', from: 0.3 + i * 0.1, by: [(i - 1) * 0.03, -0.06, 0.05], grow: 2, secs: 3.2 })),
  { part: 'donor', kind: 'fog', off: [0, 0.1, 0], r: 0.07, rate: 24, from: 0.3, to: 0.8, secs: 3.2, size: 0.16 },
];
const startup = [
  {
    id: 'trap', place: LINE, title: 'Start the pump and cool the trap', view: 'start', mark: ['trap'],
    text: ['Every tap on the manifold is closed and the trap is clean and empty. Three things to do with your own hands: switch on the pump, fill the dewar from the storage flask, and raise the dewar round the trap.', 'The order is yours, and it matters more than anything else you will do today. Watch the gauge.'],
    why: 'Liquid nitrogen is colder than the boiling point of oxygen. A cold trap with air in it fills with liquid oxygen.',
    watch: 'Face shield and thermal gloves for liquid nitrogen.',
    act: {
      kind: 'do', prompt: 'Tap the parts, in the order you would do it',
      actions: [
        { id: 'pumpOn', target: 'pumpSwitch', label: 'Switch on the pump', pose: 'pumpRunning', readout: { part: 'gaugeRead', from: 1013, to: 0.04, secs: 6, log: true, unit: 'mbar' }, say: 'The pump is running. Watch the gauge fall as it empties the line.' },
        { id: 'fill', target: 'ln2', label: 'Fill the dewar with liquid nitrogen', gesture: 'pour', over: 'dewar', fx: fill, pose: 'dewarFilled' },
        { id: 'raise', target: 'dewar', label: 'Wind the jack up to raise the dewar round the trap', after: ['fill'], pose: 'dewarUp', fx: { part: 'jackKnob', kind: 'spin', axis: 'x', turns: 4, secs: 0.9 } },
      ],
      decide: [{ key: 'trap', type: 'first', map: { pumpOn: 'pumpFirst', raise: 'ln2First' } }],
      donePose: 'trap:{trap}',
    },
  },
  {
    id: 'flow', place: LINE, title: 'Turn on the gas', view: 'line', pose: 'dewarUp', mark: ['bubbler'],
    text: 'Open the nitrogen supply at the regulator, then open the needle valve a notch at a time and watch the bubbler at the other end of the line. Stop when you think the flow is right.',
    why: 'The bubbler is the line\u2019s flow meter, its non-return valve and its safety valve in one. A bubble or two a second is the working rate.',
    act: {
      kind: 'do', prompt: 'Set the gas flow',
      actions: [
        { id: 'supply', target: 'regulator', gesture: 'turn', label: 'Open the supply at the regulator', pose: 'supplyOn', readout: { part: 'regRead', from: 0, to: 0.3, secs: 1.5, places: 1, unit: 'bar' } },
        { id: 'needle', target: 'needle', gesture: 'turn', label: 'Open the needle valve a notch', after: ['supply'], optional: true, times: 0, max: 3, poses: ['flow:steady', 'flow:fast', 'flow:fast'] },
      ],
      decide: [{ key: 'flow', type: 'count', action: 'needle', map: { 0: 'none', 1: 'steady', more: 'fast' } }],
    },
  },
  {
    id: 'gauge', place: LINE, title: 'Check the vacuum', view: 'manifold', pose: ['dewarUp', 'flow:{flow}'],
    text: 'Read the gauge. A sound line is at 0.1 mbar or below within a few minutes.',
    why: 'If the empty line cannot hold a vacuum, nothing attached to it will. Leaks are usually a tap or a perished hose; fix them now.',
    act: { kind: 'tap', target: 'gauge', prompt: 'Read the gauge' },
  },
];

// opening a vessel to the vacuum a notch at a time: hurry, and the gauge has not settled between notches
const crack = (target, tapPose, what, notches) => ({
  kind: 'do', prompt: 'Open it to the vacuum',
  actions: [
    { id: 'toVac', target: 'taps', gesture: 'turn', label: 'Turn the manifold tap to vacuum', pose: tapPose },
    { id: 'crack', target, label: 'Open ' + what + ' a notch (three notches to fully open)', after: ['toVac'], times: 3, settle: 1.6, poses: notches,
      readouts: [{ part: 'gaugeRead', from: 60, to: 0.4, secs: 1.6, log: true, unit: 'mbar' }, { part: 'gaugeRead', from: 15, to: 0.15, secs: 1.6, log: true, unit: 'mbar' }, { part: 'gaugeRead', from: 4, to: 0.05, secs: 1.6, log: true, unit: 'mbar' }] },
  ],
  decide: [{ key: 'open', type: 'rushed', action: 'crack', yes: 'fast', no: 'slow' }],
  donePose: 'opened:{open}:' + target,
});

const shutdownStep = () => ({
  id: 'shutdown', place: LINE, title: 'Shut the line down', view: 'start', pose: ['dewarUp', 'flow:{flow}'],
  text: 'Your vessels are closed and under nitrogen. Now the line itself: the dewar has to come down and the pump has to go off.',
  why: 'A cold trap must never be left closed, and must never be open to air. That leaves one safe order.',
  act: {
    kind: 'do', prompt: 'Shut down, in the order you would do it',
    actions: [
      { id: 'lower', target: 'dewar', label: 'Wind the jack down and let the trap thaw', pose: 'dewarDown', fx: { part: 'jackKnob', kind: 'spin', axis: 'x', turns: -4, secs: 0.9 } },
      { id: 'pumpOff', target: 'pumpSwitch', label: 'Let the line up to nitrogen and switch off the pump', pose: 'pumpStopped', readout: { part: 'gaugeRead', from: 0.04, to: 1013, secs: 2, log: true, unit: 'mbar' } },
    ],
    decide: [{ key: 'shutdown', type: 'first', map: { lower: 'vent', pumpOff: 'leave' } }],
  },
});
const result = (pose) => ({
  id: 'result', place: NOTE, title: 'What your choices did', view: 'pc', pose,
  text: 'Here is what happened, and what each decision did. Go back, change one thing and run again to see its effect on its own.',
  act: { kind: 'result' },
});

const reaction = [
  ...startup,
  {
    id: 'attach', place: HOOD, title: 'Charge the flask and connect it', view: 'flask', pose: ['dewarUp', 'flow:{flow}'], mark: ['flask'],
    text: 'Put a stir bar and the solid into an oven-dried Schlenk flask, close the neck with a septum, and push the hose from the manifold onto the side arm. The flask\u2019s own tap stays closed for now.',
    why: 'Glass straight from the bench carries a film of water. Flasks are dried in the oven and connected while still warm.',
    act: { kind: 'tap', target: 'flask', prompt: 'Connect the flask', pose: 'flaskOn' },
  },
  {
    id: 'open', place: LINE, title: 'Evacuate the flask', view: 'work', pose: ['dewarUp', 'flow:{flow}', 'flaskOn'], mark: ['taps'],
    text: 'Turn the manifold tap to vacuum, then open the flask\u2019s own tap a notch at a time. After each notch the gauge jumps as gas rushes out, then settles.',
    why: 'The first rush of gas out of the flask is fast enough to carry fine powder with it. The gauge tells you when the rush is over.',
    act: crack('flask', 'vacA', 'the flask\u2019s tap', ['crackF1', 'crackF2', 'crackF3']),
  },
  {
    id: 'cycles', place: LINE, title: 'Evacuate and refill, more than once', view: 'manifold', pose: ['dewarUp', 'flow:{flow}', 'flaskOn', 'vacA'],
    text: ['The flask is under vacuum. Turn the manifold tap to nitrogen to refill it, back to vacuum to pump it out again, and so on: each vacuum-then-nitrogen is one cycle. Finish on nitrogen.', 'Watch the gauge each time you pump. How long you wait, and how many cycles you do, is up to you; the chart shows the oxygen left.'],
    why: 'Each cycle dilutes what is left by the same factor. Three cycles of a hundredfold is a millionfold; no single evacuation gets near that.',
    act: {
      kind: 'do', prompt: 'Turn the tap: nitrogen, vacuum, nitrogen…', live: true,
      actions: [{ id: 'cycle', target: 'taps', gesture: 'turn', label: 'Turn the manifold tap', times: 1, max: 9, poses: ['gasA', 'vacA'], finishOn: 0,
        readouts: [{ part: 'gaugeRead', text: '0.04 mbar' }, { part: 'gaugeRead', from: 300, to: 0.05, secs: 6, log: true, unit: 'mbar' }] }],
      decide: [
        { key: 'cycles', type: 'count', action: 'cycle', per: 2 },
        { key: 'pumpMin', type: 'waited', action: 'cycle', every: 2, phase: 0, skip: 1, otherwise: 2, levels: [[2, 0.2], [5, 2], [1e12, 10]] },
      ],
    },
  },
  {
    id: 'add', place: HOOD, title: 'Add the dry solvent', view: 'flask', pose: ['dewarUp', 'flow:{flow}', 'flaskOn', 'gasA'], mark: ['syringe'],
    text: 'The flask is under nitrogen. Now 20 mL of dry, degassed solvent has to go in. There are two ways to get it there: do one.',
    why: 'Anything that opens the flask has to happen with gas flowing out, so that nothing can flow in.',
    act: {
      kind: 'do', prompt: 'Add the solvent', anyOf: true,
      actions: [
        { id: 'syringe', target: 'syringe', gesture: 'carry', over: 'flask', label: 'Inject it through the septum with a flushed syringe', fx: { part: 'syringe', kind: 'visit', at: [-0.1, 1.27, -0.2], rot: [0, 0, 0], secs: 2 } },
        { id: 'pour', target: 'flask', label: 'Take the septum out and pour it in', pose: 'septumOff' },
      ],
      decide: [{ key: 'add', type: 'first', map: { syringe: 'septum', pour: 'open' } }],
    },
  },
  {
    id: 'measure', place: HOOD, title: 'Stir, and look at the colour', view: 'flask', chart: true, pose: ['dewarUp', 'flow:{flow}', 'flaskOn', 'gasA'],
    text: 'Start the stirrer. The solid in the flask is an indicator complex that dissolves violet under inert gas and loses its colour within seconds if it meets oxygen.',
    why: 'Air-sensitive chemistry tells you how good your technique was, usually by failing.',
    act: { kind: 'run', label: 'Start stirring' },
  },
  shutdownStep(),
  result(['flow:{flow}', 'trap:{trap}']),
];

const cannula = [
  ...startup,
  {
    id: 'both', place: HOOD, title: 'Two flasks under nitrogen', view: 'flasks', pose: ['dewarUp', 'flow:{flow}'],
    text: 'The solvent flask (right) holds dry THF under nitrogen behind a septum. The receiving flask (left) has been evacuated and refilled three times and has a septum too. Both are connected to the line with their taps open to gas.',
    why: 'A cannula transfer moves liquid between two closed vessels. Both have to be at a positive pressure of inert gas before anything pierces a septum.',
    act: { kind: 'tap', target: ['flask', 'donor'], prompt: 'Check both flasks are on nitrogen', pose: 'bothOn' },
  },
  {
    id: 'purgeC', place: HOOD, title: 'Purge the cannula', view: 'flasks', pose: ['dewarUp', 'flow:{flow}', 'bothOn'], mark: ['cannula'],
    text: 'Push one end of the cannula through the septum of the solvent flask, into the gas space above the liquid. Nitrogen now blows out of its free end.',
    why: 'The cannula is a tube full of air, and so is the dead space in each septum.',
    act: {
      kind: 'choice', key: 'purgeC', prompt: 'Then?',
      options: [
        { id: 'yes', label: 'Let it blow for half a minute, then put the free end through the other septum', pose: ['cannulaIn', 'cannulaThrough'] },
        { id: 'no', label: 'Put the other end straight into the receiving flask', pose: ['cannulaIn', 'cannulaThrough'] },
      ],
    },
  },
  {
    id: 'drive', place: HOOD, title: 'Make the liquid want to move', view: 'flasks', pose: ['dewarUp', 'flow:{flow}', 'bothOn', 'cannulaIn', 'cannulaThrough'],
    text: 'Liquid flows from higher pressure to lower. Both flasks are at the same pressure now.',
    why: 'The gentle way is to let the receiver vent: close its tap and give it a bleed needle to a bubbler, so that the line pressure on the solvent flask pushes the liquid across.',
    act: {
      kind: 'choice', key: 'drive', prompt: 'How do you set up the pressure difference?',
      options: [
        { id: 'bleed', label: 'Close the receiver\u2019s tap and put a bleed needle through its septum', pose: 'bleedIn' },
        { id: 'vacuum', label: 'Turn the receiver\u2019s tap to vacuum to pull it across' },
        { id: 'closed', label: 'Close the receiver\u2019s tap and turn up the gas' },
      ],
    },
  },
  {
    id: 'measure', place: HOOD, title: 'Lower the cannula into the solvent', view: 'flasks', chart: true, pose: ['dewarUp', 'flow:{flow}', 'bothOn', 'cannulaIn', 'cannulaThrough', 'cannulaDown'],
    text: 'Push the cannula down in the solvent flask until its tip is under the liquid. Solvent climbs the needle and runs into the receiver.',
    why: 'You control the flow with the height of the tip and the gas pressure, and you can stop it at any moment.',
    act: { kind: 'run', label: 'Start the transfer' },
  },
  {
    id: 'stop', place: HOOD, title: 'Stop the transfer', view: 'flasks', pose: ['dewarUp', 'flow:{flow}', 'bothOn', 'cannulaIn', 'cannulaThrough', 'liquid:good'],
    text: 'Enough has gone across.',
    why: 'The cannula is full of flammable solvent and connects two flasks.',
    act: {
      kind: 'choice', key: 'stop', prompt: 'What do you do?',
      options: [
        { id: 'lift', label: 'Lift the tip above the liquid, let gas clear the needle, then take it out of the receiver first' },
        { id: 'pull', label: 'Pull the cannula out of the solvent flask' },
      ],
    },
  },
  shutdownStep(),
  result(['flow:{flow}', 'liquid:good']),
];

const ampoule = [
  ...startup,
  {
    id: 'neck', place: HOOD, title: 'Load the quartz tube', view: 'tray', pose: ['dewarUp', 'flow:{flow}'], mark: ['ampoule', 'funnel'],
    text: 'Weigh the powder (or a pressed pellet) into a clean, dry quartz tube closed at one end.',
    why: 'You will seal the tube a few centimetres above the sample. That ring of glass has to fuse to itself, with nothing in between.',
    act: {
      kind: 'choice', key: 'neck', prompt: 'How does the powder go in?',
      options: [
        { id: 'funnel', label: 'Through a long-stem funnel that reaches the bottom', pose: 'neck:funnel' },
        { id: 'pour', label: 'Tipped in from weighing paper and tapped down', pose: 'neck:pour' },
      ],
    },
  },
  {
    id: 'mount', place: LINE, title: 'Connect the tube to the line', view: 'ampoule', pose: ['dewarUp', 'flow:{flow}', 'neck:{neck}'],
    text: 'Fit the open end into the O-ring adapter on the fourth tap and tighten it by hand. Clamp the tube.',
    why: 'The adapter seals on the outside of the tube, so the tube needs a clean, round, unchipped end.',
    act: { kind: 'tap', target: 'ampoule', prompt: 'Fit the tube to the adapter', pose: 'ampouleOn:{neck}' },
  },
  {
    id: 'open', place: LINE, title: 'Evacuate the tube', view: 'work', pose: ['dewarUp', 'flow:{flow}', 'ampouleOn:{neck}'], mark: ['taps'],
    text: 'Turn the manifold tap to vacuum, then open the adapter a notch at a time, letting the gauge settle after each.',
    why: 'A narrow tube of fine powder is the easiest thing on the line to empty into the manifold.',
    act: crack('ampoule', 'vacD', 'the adapter\u2019s valve', ['crackD1', 'crackD2', 'crackD3']),
  },
  {
    id: 'pumpdown', place: LINE, title: 'Pump down', view: 'manifold', pose: ['dewarUp', 'flow:{flow}', 'ampouleOn:{neck}', 'vacD'],
    text: 'Decide how long to pump before sealing. The chart shows the pressure in the tube. Warming the tube gently with a heat gun while it pumps drives water off the walls.',
    why: 'Whatever gas is in the tube when you seal it is in your reaction: as an oxidant, and as pressure when the tube is at 900 °C.',
    act: {
      kind: 'set', prompt: 'Pumping', live: true,
      fields: [{ key: 'pumpMin', label: 'Pump for', type: 'select', options: [{ id: 0.2, label: '10 seconds' }, { id: 2, label: '2 minutes' }, { id: 10, label: '10 minutes' }] }],
    },
  },
  {
    id: 'ppe', place: HOOD, title: 'Before lighting the torch', view: 'hood', pose: ['dewarUp', 'flow:{flow}', 'ampouleOn:{neck}', 'vacD'], mark: ['torch'],
    text: 'Sealing quartz needs an oxy-gas flame at about 2000 °C, a few centimetres from a vacuum line, in a hood that has a flask of THF in it.',
    why: 'Most of the risk in this job is not the ampoule.',
    act: {
      kind: 'choice', key: 'ppe', prompt: 'What do you do first?',
      options: [
        { id: 'yes', label: 'Clear solvents and paper out of the hood, put on tinted glasses, tie back hair and sleeves' },
        { id: 'no', label: 'Light the torch: it only takes a minute' },
      ],
    },
  },
  {
    id: 'seal', place: HOOD, title: 'Seal the tube', view: 'ampoule', pose: ['dewarUp', 'flow:{flow}', 'ampouleOn:{neck}', 'vacD', 'flameOn'],
    text: 'With the tube still open to the vacuum, heat it well above the sample. Support the lower part with your other hand: when the glass softens it will come away.',
    why: 'Under vacuum the atmosphere does the work: soft glass is pushed inwards and closes on itself.',
    watch: 'Hot quartz looks exactly like cold quartz. Put the sealed ampoule down on a heat-proof surface and leave it.',
    act: {
      kind: 'choice', key: 'seal', prompt: 'How do you heat it?',
      options: [
        { id: 'even', label: 'Move the flame round and round one ring until the wall thickens and collapses, then draw the two parts apart' },
        { id: 'spot', label: 'Hold the hottest part of the flame on one spot until it goes' },
      ],
    },
  },
  {
    id: 'measure', place: HOOD, title: 'Draw it off', view: 'ampoule', chart: true, pose: ['dewarUp', 'flow:{flow}', 'ampouleOn:{neck}', 'vacD'],
    text: 'Heat, let the wall collapse, pull the ampoule away and round off its tip in the flame. Then close the tap to the stub left in the adapter.',
    why: 'A good seal is a smooth dome as thick as the tube wall, with no sharp point and no bubble.',
    act: { kind: 'run', label: 'Seal the ampoule' },
  },
  shutdownStep(),
  result(['flow:{flow}', 'sealedOff']),
];
ampoule[ampoule.length - 2] = { ...ampoule[ampoule.length - 2], pose: ['flow:{flow}', 'sealedOff'] };

const fpt = [
  ...startup,
  {
    id: 'fill', place: HOOD, title: 'The solvent flask', view: 'donor', pose: ['dewarUp', 'flow:{flow}'], mark: ['donor'],
    text: 'The solvent to be degassed is in a Schlenk flask, connected to the line by its side arm. Check the flask for star cracks.',
    why: 'This technique freezes and thaws a closed glass vessel. The flask and how full it is decide whether that is safe.',
    act: {
      kind: 'choice', key: 'fill', prompt: 'How full is the flask?',
      options: [
        { id: 'half', label: 'Under half full', pose: 'donorOn' },
        { id: 'full', label: 'Nearly full: there is a lot to degas', pose: 'donorOn' },
      ],
    },
  },
  {
    id: 'freezeTap', place: HOOD, title: 'Freeze', view: 'donor', pose: ['dewarUp', 'flow:{flow}', 'donorOn', 'gasB'], mark: ['donor'],
    text: 'The flask is under nitrogen with its tap open to the line. Fill a small dewar from the storage flask and raise it slowly round the flask, so the solvent freezes as a shell up the wall and not as a plug. Do whatever else you think should be done first.',
    why: 'Anything at liquid-nitrogen temperature that is open to a gas supply will condense that gas.',
    watch: 'Face shield and thermal gloves.',
    act: {
      kind: 'do', prompt: 'Freeze the solvent',
      actions: [
        { id: 'close', target: 'donor', gesture: 'turn', label: 'Close the flask\u2019s tap', optional: true, pose: 'donorTapShut' },
        { id: 'freeze', target: 'ln2', label: 'Fill the bath with liquid nitrogen and raise it round the flask', gesture: 'pour', over: 'donor', fx: fillBath, pose: 'frozen' },
      ],
      decide: [{ key: 'freezeTap', type: 'sequence', want: ['close', 'freeze'], yes: 'closed', no: 'open' }],
    },
  },
  {
    id: 'frozen', place: HOOD, title: 'Open to vacuum', view: 'donor', pose: ['dewarUp', 'flow:{flow}', 'donorOn', 'frozen', 'donorTap:{freezeTap}'], mark: ['bath'],
    text: 'The outside of the solvent froze in seconds; the middle takes a few minutes.',
    why: 'A frozen solvent has almost no vapour pressure, so the pump can take the gas above it without taking the solvent.',
    act: {
      kind: 'choice', key: 'frozen', prompt: 'When do you open the flask to vacuum?',
      options: [
        { id: 'full', label: 'When it is frozen solid right through', pose: 'vacB' },
        { id: 'part', label: 'As soon as the outside has frozen', pose: 'vacB' },
      ],
    },
  },
  {
    id: 'thaw', place: HOOD, title: 'Pump, close, thaw', view: 'donor', pose: ['dewarUp', 'flow:{flow}', 'donorOn', 'frozen', 'vacB'],
    text: 'Pump on the frozen solvent for a few minutes. Then the flask has to thaw.',
    why: 'As it melts under its own vapour, the dissolved gas comes out as bubbles into the empty space above. That is the degassing.',
    act: {
      kind: 'choice', key: 'thaw', prompt: 'How do you thaw it?',
      options: [
        { id: 'closed', label: 'Close the flask\u2019s tap, take the dewar away, let it stand, then tepid water', pose: 'thawing' },
        { id: 'gas', label: 'Turn the tap to nitrogen first, then thaw', pose: ['thawing', 'gasB'] },
        { id: 'vac', label: 'Leave it open to the pump while it thaws', pose: 'thawing' },
        { id: 'hot', label: 'Close the tap and use a heat gun to speed it up', pose: 'thawing' },
      ],
    },
  },
  {
    id: 'fptCycles', place: LINE, title: 'Repeat', view: 'donor', pose: ['dewarUp', 'flow:{flow}', 'donorOn', 'thawing'],
    text: 'Freeze, pump, close, thaw: that is one cycle. The chart shows the dissolved gas left after each.',
    why: 'Each cycle removes most of what is left. You stop when no bubbles appear on thawing.',
    act: { kind: 'set', prompt: 'Cycles', live: true, fields: [{ key: 'fptCycles', label: 'Number of cycles', type: 'number', min: 1, max: 5, step: 1 }] },
  },
  {
    id: 'measure', place: HOOD, title: 'Run the cycles', view: 'donor', chart: true, pose: ['dewarUp', 'flow:{flow}', 'donorOn', 'frozen'],
    text: 'Work through the cycles. Watch the solvent as it thaws each time: fewer bubbles every cycle.',
    why: 'Bubbling gas through a solvent removes most of the oxygen. Freeze–pump–thaw removes nearly all of it, and loses no solvent.',
    act: { kind: 'run', label: 'Run the cycles' },
  },
  {
    id: 'backfill', place: LINE, title: 'Finish', view: 'donor', pose: ['dewarUp', 'flow:{flow}', 'donorOn', 'bathAway'],
    text: 'The solvent is thawed, under its own vapour, with the tap closed.',
    why: 'A flask under vacuum is a flask pulling at every seal.',
    act: {
      kind: 'choice', key: 'backfill', prompt: 'How do you leave it?',
      options: [{ id: 'yes', label: 'Open it slowly to nitrogen, then close the tap', pose: 'gasB' }, { id: 'no', label: 'Leave it closed under vacuum so nothing can get in' }],
    },
  },
  shutdownStep(),
  result(['flow:{flow}', 'donorOn', 'bathAway']),
];

const strip = [
  ...startup,
  {
    id: 'trapS', place: LINE, title: 'Where the solvent will go', view: 'trap', pose: ['dewarUp', 'flow:{flow}', 'solution'], mark: ['trap'],
    text: 'The flask holds your product in 20 mL of solvent. All of that solvent is about to be pumped through the line and frozen in the trap.',
    why: 'The trap is the only thing between the solvent and the pump oil.',
    act: {
      kind: 'choice', key: 'trapS', prompt: 'Before you start?',
      options: [{ id: 'check', label: 'Check the trap has room and top up the liquid nitrogen' }, { id: 'skip', label: 'It was fine when the line was started' }],
    },
  },
  {
    id: 'stirS', place: HOOD, title: 'Stir', view: 'flask', pose: ['dewarUp', 'flow:{flow}', 'solution'], mark: ['stirrer'],
    text: 'Close the flask\u2019s tap to the line while you set up.',
    why: 'Liquids under vacuum superheat. Stirring gives the vapour somewhere to form.',
    act: {
      kind: 'choice', key: 'stirS', prompt: 'Stirrer?',
      options: [{ id: 'on', label: 'On, fast' }, { id: 'off', label: 'Off: it will only splash' }],
    },
  },
  {
    id: 'open', place: LINE, title: 'Apply the vacuum', view: 'work', pose: ['dewarUp', 'flow:{flow}', 'solution'], mark: ['taps'],
    text: 'Turn the manifold tap to vacuum, then open the flask\u2019s own tap a notch at a time. Let the gauge (and the foam) settle after each notch.',
    why: 'The flask\u2019s tap is your throttle: the finest control on the line.',
    act: crack('flask', 'vacA', 'the flask\u2019s tap', ['crackF1', 'crackF2', 'crackF3']),
  },
  {
    id: 'warm', place: HOOD, title: 'Keep it from freezing', view: 'flask', pose: ['dewarUp', 'flow:{flow}', 'solution', 'vacA'],
    text: 'As the solvent evaporates the flask gets cold enough to frost.',
    why: 'Evaporation takes heat. If nothing puts it back, the solvent cools until it barely evaporates at all.',
    act: {
      kind: 'choice', key: 'warm', prompt: 'What do you do?',
      options: [
        { id: 'water', label: 'Stand the flask in a bowl of room-temperature water' },
        { id: 'none', label: 'Nothing: leave it to pump' },
        { id: 'gun', label: 'Play a heat gun over it' },
      ],
    },
  },
  {
    id: 'measure', place: HOOD, title: 'Pump to dryness', view: 'flask', chart: true, pose: ['dewarUp', 'flow:{flow}', 'solution', 'vacA'],
    text: 'Leave it pumping until the solid is dry and the gauge is back to its base pressure.',
    why: 'The gauge tells you when it is done: while solvent is still coming off, the line cannot reach its base pressure.',
    act: { kind: 'run', label: 'Pump' },
  },
  {
    id: 'endS', place: LINE, title: 'Take the flask off', view: 'flask', pose: ['dewarUp', 'flow:{flow}', 'solution', 'stripped', 'vacA'],
    text: 'The flask is dry and under vacuum.',
    why: 'What is in the flask is now a fine, dry, air-sensitive powder.',
    act: {
      kind: 'choice', key: 'endS', prompt: 'What do you do?',
      options: [
        { id: 'backfill', label: 'Turn the tap slowly to nitrogen, close the flask\u2019s tap, then take off the hose', pose: 'gasA' },
        { id: 'pull', label: 'Pull the hose off the side arm' },
      ],
    },
  },
  shutdownStep(),
  result(['flow:{flow}', 'solution', 'stripped']),
];

const counter = [
  ...startup,
  {
    id: 'flowUp', place: LINE, title: 'A flask under nitrogen, to be opened', view: 'bubbler', pose: ['dewarUp', 'flow:{flow}', 'stopperOn'], mark: ['bubbler'],
    text: 'The reaction flask has been cycled and is on the nitrogen line. A solid that is stable in air for a minute has to go in through the neck.',
    why: 'If gas is flowing out of an open neck fast enough, air cannot get in against it. This is working under counterflow.',
    act: {
      kind: 'choice', key: 'flowUp', prompt: 'Before taking the stopper out?',
      options: [
        { id: 'up', label: 'Turn the gas up until the bubbler is running hard' },
        { id: 'same', label: 'Leave the flow as it is' },
      ],
    },
  },
  {
    id: 'how', place: HOOD, title: 'Add the solid', view: 'flask', pose: ['dewarUp', 'flow:{flow}', 'stopperOff'],
    text: 'Stopper out. You can feel the gas on your hand above the neck; the bubbler slows because gas now has an easier way out.',
    why: 'The neck should be open for seconds, and the ground joint has to stay clean.',
    act: {
      kind: 'choice', key: 'how', prompt: 'How does the solid go in?',
      options: [
        { id: 'funnel', label: 'Tipped through a powder funnel sitting in the neck' },
        { id: 'spatula', label: 'A spatula at a time, straight through the joint' },
      ],
    },
  },
  {
    id: 'then', place: LINE, title: 'Stopper back in', view: 'flask', pose: ['dewarUp', 'flow:{flow}', 'stopperOn'],
    text: 'Wipe the joint, regrease it if it needs it, replace the stopper and turn the gas back down.',
    why: 'Counterflow keeps most of the air out, not all of it.',
    act: {
      kind: 'choice', key: 'then', prompt: 'And then?',
      options: [
        { id: 'purge', label: 'Three gentle evacuate/refill cycles before going on' },
        { id: 'carry', label: 'Carry straight on' },
      ],
    },
  },
  {
    id: 'measure', place: HOOD, title: 'What got in', view: 'flask', chart: true, pose: ['dewarUp', 'flow:{flow}', 'stopperOn'],
    text: 'Work out what the atmosphere in the flask is now.',
    why: 'You cannot see oxygen. You can only reason about when it could have got in.',
    act: { kind: 'run', label: 'Work it out' },
  },
  shutdownStep(),
  result(['flow:{flow}', 'stopperOn']),
];

export const lab = {
  id: 'schlenk',
  xrKit: true,          // the headset kit (walking, settings, sounds, a controller in the hand...) is being tried here first
  name: 'Schlenk line',
  title: 'Schlenk line techniques',
  maker: 'A double-manifold glass vacuum/inert-gas line',
  screenTitle: 'Notebook',
  screenIdle: 'Line closed · pump off',
  parts: buildModel(),
  poses: POSES,
  views: VIEWS,
  info: INFO,
  defaults: { cycles: 1, pumpMin: 0.2, fptCycles: 1 },
  intro: [
    {
      id: 'welcome', place: 'Before you start', title: 'Chemistry with the air taken out', view: 'overview',
      text: ['A Schlenk line is two glass tubes: one pumped to vacuum, one fed with inert gas. A tap connects your flask to either. You will start the line up, do one job on it, and shut it down.', 'Drag to look around and tap any part to see what it is. An arrow marks what each step is about.'],
      why: 'There is no instrument here to stop you: everything depends on doing things in the right order.',
      watch: 'This is a rehearsal. A real line combines vacuum, cryogens, glass and flammable solvents. You need hands-on training from someone who uses that line, and your lab\u2019s procedure comes first.',
      act: { kind: 'none' },
    },
    {
      id: 'tour', place: 'Before you start', title: 'Follow the gas', view: 'hood', mark: ['manifold'],
      text: ['Nitrogen comes from the cylinder on the left, through a needle valve, into the front tube of the manifold, and leaves through the oil bubbler on the right.', 'The back tube runs through the cold trap, also on the right, and out to the pump. Four taps join the two tubes, each with a hose to a vessel.'],
      why: 'If you can say where the gas is going with every tap as it stands, you can work a Schlenk line.',
      act: { kind: 'none' },
    },
    {
      id: 'route', place: 'Before you start', title: 'Choose a job', view: 'hood',
      text: 'Six things the line is used for every day.',
      why: 'Each starts and ends the same way. The line is started up and shut down in the same order whatever you do in between.',
      act: {
        kind: 'choice', key: 'route', prompt: 'What are you doing?',
        options: [
          { id: 'reaction', label: 'Set up a reaction under nitrogen', sub: 'Evacuate/refill cycles, then add dry solvent' },
          { id: 'cannula', label: 'Cannula transfer', sub: 'Move dry solvent from one flask to another' },
          { id: 'ampoule', label: 'Seal a quartz ampoule', sub: 'Evacuate a tube of powder and seal it with a torch' },
          { id: 'fpt', label: 'Freeze–pump–thaw', sub: 'Degas a solvent' },
          { id: 'strip', label: 'Remove solvent under vacuum', sub: 'Pump a solution to dryness into the trap' },
          { id: 'counter', label: 'Add a solid under counterflow', sub: 'Open a flask against a stream of nitrogen' },
        ],
      },
    },
  ],
  routes: [{ id: 'reaction', name: 'Reaction under nitrogen', steps: reaction }, { id: 'cannula', name: 'Cannula transfer', steps: cannula }, { id: 'ampoule', name: 'Quartz ampoule', steps: ampoule },
    { id: 'fpt', name: 'Freeze–pump–thaw', steps: fpt }, { id: 'strip', name: 'Solvent removal', steps: strip }, { id: 'counter', name: 'Counterflow addition', steps: counter }],
  run, assess, estimate, preview, outcome,
};

// liquid nitrogen is never still: wherever its surface shows, cold vapour spills over the rim and sinks
lab.mist = [
  { part: 'dewarLn2', r: 0.05, rate: 8, size: 0.13, dense: 0.45, at: [0, 0.12, 0] },
  { part: 'bathLn2', r: 0.06, rate: 8, size: 0.13, dense: 0.45, at: [0, 0.03, 0] },
  { part: 'ln2Frost', r: 0.012, rate: 1.6, size: 0.055, dense: 0.24, at: [0, 0.03, 0] },
];
