import { handsOn } from '../shared/workflow.js';
// The rotary evaporator lab. The order and the reasons follow manufacturers' operating guidance and university
// procedures for rotary evaporators (docs/SOURCES.md). Your own lab's procedure comes first.
import { buildModel, POSES, VIEWS, INFO } from './model.js';
import { run, assess, estimate, preview, SOLVENTS, outcome } from './sim.js';

const BENCH = 'Bench', ROTA = 'Evaporator', NOTE = 'Notebook';

const steps = [
  {
    id: 'cool', place: ROTA, title: 'Coolant and bath first', view: 'machine', mark: ['chiller', 'bath'],
    text: 'Nothing is switched on. Start what needs starting and watch the readings; the receiving flask is empty and clamped on.',
    why: 'Both the chiller and the bath take minutes to reach temperature. The condenser has to be cold before the first vapour arrives, and it is the only thing that stops your solvent leaving through the pump.',
    act: {
      kind: 'do', prompt: 'Switch on what you need',
      actions: [
        { id: 'bath', target: 'bath', label: 'Switch on the heating bath', pose: 'bathHot', readout: { part: 'bathRead', from: 22, to: 40, secs: 3, places: 0, unit: '°C' } },
        { id: 'chiller', target: 'chiller', label: 'Switch on the chiller', optional: true, pose: 'chillerOn', readout: { part: 'chillerRead', from: 22, to: 5, secs: 3, places: 0, unit: '°C' } },
      ],
      decide: [{ key: 'cool', type: 'did', action: 'chiller', yes: 'on', no: 'off' }],
    },
  },
  {
    id: 'fill', place: BENCH, title: 'The flask', view: 'bench', mark: ['evap'],
    text: 'Your product is dissolved in solvent in a round-bottomed flask. Check the flask for cracks and star marks.',
    why: 'The flask will be under vacuum, turning, at an angle. How full it is decides whether the liquid stays in it.',
    act: {
      kind: 'choice', key: 'fill', prompt: 'You have 190 mL of solution.',
      options: [
        { id: 'half', label: 'Do it in two portions in a 250 mL flask, half full each time', pose: 'fill:half' },
        { id: 'full', label: 'All of it in the 250 mL flask at once', pose: 'fill:full' },
      ],
    },
  },
  {
    id: 'trapB', place: ROTA, title: 'Bump trap', view: 'flask', pose: 'fill:{fill}', mark: ['bumpTrap'],
    text: 'A clean bump trap goes between the vapour duct and your flask.',
    why: 'Sooner or later a solution bumps or foams. The trap decides whether that costs you thirty seconds or the sample.',
    act: {
      kind: 'choice', key: 'trapB', prompt: 'Fit one?',
      options: [{ id: 'yes', label: 'Yes, clean and clipped on', pose: 'trapOn' }, { id: 'no', label: 'No: this solvent never bumps' }],
    },
  },
  {
    id: 'mount', place: ROTA, title: 'Attach the flask', view: 'flask', pose: 'fill:{fill}',
    text: 'With the head raised, push the flask onto the joint with a slight twist. Keep a hand under it.',
    why: 'Until there is a vacuum inside, nothing holds the flask on but friction.',
    act: { kind: 'tap', target: ['duct', 'bumpTrap', 'evap'], prompt: 'Fit the flask', pose: 'mounted:{trapB}' },
  },
  {
    id: 'clip', place: ROTA, title: 'Clip the joint', view: 'flask', pose: ['fill:{fill}', 'mounted:{trapB}'], mark: ['clips'],
    text: 'A plastic joint clip snaps over the two halves of the ground joint.',
    why: 'The vacuum holds the flask on while you are evaporating. The clip is for the moment you let the vacuum go.',
    act: {
      kind: 'choice', key: 'clip', prompt: 'Clip it?',
      options: [{ id: 'yes', label: 'Yes', pose: 'clip:yes' }, { id: 'no', label: 'No: the vacuum will hold it', pose: 'clip:no' }],
    },
  },
  {
    id: 'order', place: ROTA, title: 'Start in the right order', view: 'machine', pose: ['fill:{fill}', 'mounted:{trapB}', 'clip:{clip}'],
    text: 'Three things have to happen: the flask starts turning, the pressure comes down, and the flask goes into the warm bath. Do them, in the order you think is right.',
    why: 'A liquid that is still, warm and suddenly under vacuum has every reason to boil all at once.',
    act: {
      kind: 'do', prompt: 'Start the evaporator',
      actions: [
        { id: 'lower', target: 'stand', label: 'Lower the flask into the bath', pose: 'down' },
        { id: 'vac', target: 'pump', label: 'Start the pump and bring the pressure down', pose: 'pumpOn', readout: { part: 'pumpRead', from: 1013, to: 400, secs: 3, places: 0, unit: 'mbar' } },
        { id: 'spin', target: 'head', gesture: 'turn', label: 'Turn the speed knob to start the rotation', pose: 'spinning' },
      ],
      decide: [{ key: 'order', type: 'sequence', want: ['spin', 'vac', 'lower'], yes: 'spinFirst', no: 'vacFirst' }],
    },
  },
  {
    id: 'settings', place: ROTA, title: 'Bath, pressure, rotation', view: 'controls', pose: ['fill:{fill}', 'mounted:{trapB}', 'clip:{clip}', 'down'], mark: ['chart'],
    text: ['Choose the pressure so that the solvent boils about 20 °C below the bath, with the coolant another 20 °C or more below that. The solvent table on the wall gives the pressure for a 40 °C boiling point.', 'The line under the settings tells you where your solvent boils at the pressure you have chosen.'],
    why: 'The bath puts heat in, the condenser takes it out, and the pressure sets the temperature in between. Too little vacuum and nothing happens; too much and the vapour is too cold to condense.',
    act: {
      kind: 'set', prompt: 'Settings', live: true,
      fields: [
        { key: 'bath', label: 'Bath', type: 'select', options: [{ id: 30, label: '30 °C' }, { id: 40, label: '40 °C' }, { id: 60, label: '60 °C' }] },
        { key: 'pressure', label: 'Pressure', type: 'select', options: [{ id: 850, label: '850' }, { id: 240, label: '240' }, { id: 72, label: '72' }, { id: 20, label: '20 mbar' }] },
        { key: 'rpm', label: 'Rotation', type: 'select', options: [{ id: 30, label: '30 rpm' }, { id: 150, label: '150 rpm' }, { id: 280, label: '280 rpm' }] },
      ],
    },
  },
  {
    id: 'measure', place: ROTA, title: 'Evaporate', view: 'flask', chart: true, pose: ['fill:{fill}', 'mounted:{trapB}', 'clip:{clip}', 'down'],
    text: 'Watch the flask for the first minute with your hand on the lift. Solvent should run steadily off the coil; the condensing vapour should reach about two thirds of the way up it and no further.',
    why: 'If it foams or bumps, lifting the flask out of the bath or letting in a little air stops it at once.',
    act: { kind: 'run', label: 'Evaporate' },
  },
  {
    id: 'stop', place: ROTA, title: 'Stop', view: 'flask', pose: ['fill:{fill}', 'mounted:{trapB}', 'clip:{clip}', 'down', 'done'],
    text: 'The flask is dry. It is hot, wet on the outside, under vacuum, and has your product in it. Four things to do before it is in your hand.',
    why: 'Each of the four makes the next one safe.',
    act: {
      kind: 'do', prompt: 'Take the flask off',
      actions: [
        { id: 'remove', target: 'evap', gesture: 'pull', label: 'Take off the clip and the flask, a hand underneath' },
        { id: 'vent', target: 'vent', gesture: 'turn', label: 'Open the vent tap', pose: 'vented', fx: { part: 'ventHiss', kind: 'puff', by: [0, 0.02, 0.08], grow: 1.5, secs: 1 }, readout: { part: 'pumpRead', from: 240, to: 1013, secs: 2, places: 0, unit: 'mbar' } },
        { id: 'halt', target: 'head', gesture: 'turn', label: 'Turn the speed knob to zero', pose: 'stopped' },
        { id: 'lift', target: 'stand', label: 'Lift the flask out of the bath', pose: 'up' },
      ],
      decide: [{ key: 'stop', type: 'sequence', want: ['lift', 'halt', 'vent', 'remove'], yes: 'proper', no: 'yank' }],
    },
  },
  {
    id: 'finish', place: ROTA, title: 'Leave it as you found it', view: 'machine', pose: ['mounted:{trapB}', 'clip:{clip}', 'done'],
    text: 'Empty the receiving flask into the right solvent waste, rinse the bump trap, switch off the bath, and leave the pump and chiller as your lab asks.',
    why: 'The next person\u2019s product condenses over whatever you leave in the trap and the receiver.',
    act: { kind: 'none' },
  },
  {
    id: 'result', place: NOTE, title: 'What your choices did', view: 'pc', pose: ['mounted:{trapB}', 'done'],
    text: 'Here is how the evaporation went, and what each decision did. Go back, change one thing and run again to see its effect on its own.',
    act: { kind: 'result' },
  },
];

export const lab = {
  id: 'rotavap',
  name: 'Rotary evaporator',
  title: 'Rotary evaporation',
  maker: 'Büchi Rotavapor R-300 style',
  screenTitle: 'Notebook',
  screenIdle: 'Bath warming · pump off',
  parts: buildModel(),
  poses: POSES,
  views: VIEWS,
  info: INFO,
  defaults: { bath: 40, pressure: 850, rpm: 150 },
  intro: [
    {
      id: 'welcome', place: 'Before you start', title: 'Taking the solvent off', view: 'overview',
      text: ['A rotary evaporator distils solvent out of a turning flask under reduced pressure, gently enough to leave the product behind. You will set one up, choose its conditions and take off 100 mL of solvent.', 'Drag to look around and tap any part to see what it is. An arrow marks what each step is about.'],
      why: 'It is the most used instrument in a synthesis lab, and the one where most product is lost.',
      watch: 'This is a rehearsal. Glass under vacuum: safety glasses, and your lab\u2019s procedure comes first.',
      act: { kind: 'none' },
    },
    {
      id: 'route', place: 'Before you start', title: 'Which solvent?', view: 'bench', mark: ['chart'],
      text: 'The solvent decides the pressure.',
      why: 'Every solvent has its own boiling point at every pressure. The settings for one are wrong for the next.',
      act: {
        kind: 'choice', key: 'route', prompt: 'What are you removing?',
        options: [
          { id: 'etoac', label: 'Ethyl acetate', sub: 'Boils at 77 °C at atmospheric pressure' },
          { id: 'water', label: 'Water', sub: 'Boils at 100 °C' },
          { id: 'dcm', label: 'Dichloromethane', sub: 'Boils at 40 °C' },
        ],
      },
    },
  ],
  routes: Object.keys(SOLVENTS).map((id) => ({ id, name: SOLVENTS[id].name, steps })),
  run, assess, estimate, preview, outcome,
};

// a warm bath steams a little
lab.mist = [{ part: 'bathWater', r: 0.1, rate: 2.2, rise: true, size: 0.12, dense: 0.15 }];

// two more things done by hand where there was a question
handsOn(lab, {
  trapB: {
    text: 'The bump trap is on the bench beside the evaporator. Fit it between the flask and the vapour duct, or leave it off.',
    act: {
      kind: 'do', prompt: 'Fit the bump trap, or carry on without it',
      actions: [{ id: 'fit', target: 'bumpTrap', label: 'Fit the bump trap and clip it on', optional: true, pose: 'mounted:yes' }],
      decide: [{ key: 'trapB', type: 'did', action: 'fit', yes: 'yes', no: 'no' }],
    },
  },
  clip: {
    text: 'The flask is on the joint, held only by your hand. The joint clips are on the bench.',
    act: {
      kind: 'do', prompt: 'Clip the joint, or trust the vacuum to hold it',
      actions: [{ id: 'clip', target: 'clips', label: 'Put a clip on the joint', optional: true, pose: 'clip:yes', fx: { part: 'clips', kind: 'dip', axis: 'y', amp: 0.04, secs: 0.6 } }],
      decide: [{ key: 'clip', type: 'did', action: 'clip', yes: 'yes', no: 'no' }],
    },
  },
});
