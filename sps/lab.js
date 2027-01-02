import { handsOn } from '../shared/workflow.js';
// The spark plasma sintering lab: an FCT HP D-type furnace with graphite tooling. The order and the reasons follow
// published SPS methods and tooling practice (docs/SOURCES.md). A facility's own procedure always comes first.
import { buildModel, POSES, VIEWS, INFO } from './model.js';
import { run, assess, estimate, outcome } from './sim.js';

const BENCH = 'Prep bench', SPS = 'Furnace', PC = 'Control PC';

const steps = [
  {
    id: 'foil', place: BENCH, title: 'Line the die', view: 'die', mark: ['foil', 'die'],
    text: 'Cut a strip of graphite foil to line the bore and two discs for the punch faces. Roll the strip, slide it into the bore, push in the lower punch, and drop a disc onto it.',
    why: 'The foil is a barrier between sample and tooling, and it evens out the electrical and thermal contact.',
    watch: 'Gloves on. Graphite tooling is brittle and expensive: never force a punch.',
    act: {
      kind: 'choice', key: 'foil', prompt: 'Do you line it?',
      options: [
        { id: 'lined', label: 'Strip round the bore, a disc on each punch', pose: 'foil:lined' },
        { id: 'bare', label: 'No foil: it is a fiddle and the bore is polished', pose: 'foil:bare' },
      ],
    },
  },
  {
    id: 'weigh', place: BENCH, title: 'Weigh the powder', view: 'bench', pose: 'foil:{foil}',
    text: 'Work out the mass for the pellet you want: theoretical density × punch area × thickness. Weigh it out.',
    why: 'The machine cannot see the pellet; you set its thickness on the balance. Two to three millimetres is typical.',
    act: { kind: 'tap', target: 'balance', prompt: 'Weigh out the powder', fx: { part: 'balancePan', kind: 'dip', axis: 'y', amp: -0.002, secs: 0.8 } },
  },
  {
    id: 'level', place: BENCH, title: 'Fill the die', view: 'die', pose: 'foil:{foil}', mark: ['die'],
    text: 'Pour the powder into the bore onto the lower disc.',
    why: 'Current and pressure both pass through the powder bed. Where it is thicker, it is cooler and less compressed.',
    act: {
      kind: 'choice', key: 'level', prompt: 'Then?',
      options: [
        { id: 'level', label: 'Tap it level, add the top disc and punch, and press down by hand', sub: 'Both punches stand out the same amount', pose: ['filled', 'assembled'] },
        { id: 'tilted', label: 'Put the top punch straight in on the heap', pose: ['filled', 'assembled'] },
      ],
    },
  },
  {
    id: 'felt', place: BENCH, title: 'Insulate the die', view: 'die', pose: ['filled', 'assembled'], mark: ['felt'],
    text: 'A sleeve of graphite felt can be slipped round the die, with a hole cut for the sight hole.',
    why: 'A glowing die loses heat from its surface as the fourth power of temperature. Insulation keeps the temperature the same from centre to rim.',
    act: {
      kind: 'choice', key: 'felt', prompt: 'Use the felt?',
      options: [{ id: 'yes', label: 'Yes, sleeve on', pose: 'felt:yes' }, { id: 'no', label: 'No, leave the die bare', pose: 'felt:no' }],
    },
  },
  {
    id: 'open', place: SPS, title: 'Open the chamber', view: 'machine', pose: ['filled', 'assembled', 'felt:{felt}'],
    text: 'Check the chamber is at atmospheric pressure, the rams are apart and the cooling water is flowing. Release the clamps and swing the door open.',
    why: 'The rams and chamber walls are water-cooled; without flow the machine will not start, and should not.',
    act: { kind: 'tap', target: 'door', prompt: 'Open the door', pose: 'doorOpen' },
  },
  {
    id: 'centre', place: SPS, title: 'Build the stack', view: 'chamber', pose: ['filled', 'assembled', 'felt:{felt}', 'doorOpen'], mark: ['rams'],
    text: 'Stand the die on the lower spacer and bring the upper ram down by hand control until it just touches the top punch.',
    why: 'Everything from ram to ram is one column carrying thousands of amps and tens of kilonewtons. It has to be straight.',
    act: {
      kind: 'choice', key: 'centre', prompt: 'How do you place it?',
      options: [
        { id: 'centred', label: 'Centred by eye from front and side, then checked as the ram closes', pose: 'stacked:centred' },
        { id: 'off', label: 'Stood on the spacer and the ram brought down', pose: 'stacked:off' },
      ],
    },
  },
  {
    id: 'pyro', place: SPS, title: 'Check the pyrometer', view: 'chamber', pose: ['doorOpen', 'felt:{felt}', 'stacked:{centre}'], mark: ['pyro'],
    text: 'The pyrometer looks down a bore in the upper ram to the top punch, a few millimetres above the sample (on some machines, at the sight hole in the die wall instead).',
    why: 'The controller heats until the pyrometer says the set-point has been reached. If it is looking at something cooler than the sample, the sample goes over.',
    act: {
      kind: 'choice', key: 'pyro', prompt: 'Do you check its line of sight?',
      options: [
        { id: 'aligned', label: 'Yes: bore clear, spot on the punch', sub: 'And the felt cut away from any sight hole' },
        { id: 'unchecked', label: 'No: it was fine for the last user' },
      ],
    },
  },
  {
    id: 'close', place: SPS, title: 'Close and clamp', view: 'machine', pose: ['doorOpen', 'felt:{felt}', 'stacked:{centre}'],
    text: 'Wipe the door seal, close the door and tighten the clamps. Apply the minimum holding force (a few kilonewtons) so the stack cannot shift.',
    why: 'A hair or a grain of graphite on the seal is a leak.',
    act: { kind: 'tap', target: 'door', prompt: 'Close the door', pose: 'doorShut' },
  },
  {
    id: 'vac', place: PC, title: 'Pump down', view: 'machine', pose: ['doorShut', 'felt:{felt}', 'stacked:{centre}'], mark: ['pump'],
    text: 'Start the pump and watch the chamber pressure fall. Fine powders are pumped slowly at first so they are not sucked out of the die.',
    why: 'Graphite burns in air above about 400 °C, and most samples should not be heated in air under these conditions either.',
    act: {
      kind: 'choice', key: 'vac', prompt: 'When do you start heating?',
      options: [
        { id: 'wait', label: 'When the gauge is below about 10 Pa', sub: 'Ten to fifteen minutes' },
        { id: 'rush', label: 'After a minute: the pump will catch up' },
      ],
    },
  },
  {
    id: 'program', place: PC, title: 'Write the programme', view: 'pc', chart: true, pose: ['doorShut', 'felt:{felt}', 'stacked:{centre}'],
    text: ['Set the temperature, the force, the heating rate, the dwell, and what the force does afterwards.', 'The machine takes force in kilonewtons. The pressure on the powder is force over punch area: work it out for the die in the machine.'],
    why: 'Pressure and temperature together close the pores; a few minutes at temperature is usually enough. The right temperature is typically a few hundred degrees below a conventional sinter.',
    watch: 'Graphite tooling: about 100 MPa at most. And know your sample\u2019s melting or decomposition temperature.',
    act: {
      kind: 'set', prompt: 'Programme',
      fields: [
        { key: 'temp', label: 'Temperature', type: 'number', min: 300, max: 1500, step: 50, unit: '°C' },
        { key: 'force', label: 'Force', type: 'number', min: 2, max: 40, step: 1, unit: 'kN' },
        { key: 'rate', label: 'Heating rate', type: 'select', options: [{ id: 50, label: '50 °C/min' }, { id: 100, label: '100 °C/min' }, { id: 400, label: '400 °C/min' }] },
        { key: 'dwell', label: 'Dwell', type: 'select', options: [{ id: 1, label: '1 min' }, { id: 5, label: '5 min' }, { id: 20, label: '20 min' }] },
        { key: 'unload', label: 'After the dwell', type: 'select', options: [{ id: 'release', label: 'Release the load' }, { id: 'hold', label: 'Hold the load while cooling' }] },
      ],
    },
  },
  {
    id: 'measure', place: SPS, title: 'Run', view: 'chamber', chart: true, pose: ['doorShut', 'felt:{felt}', 'stacked:{centre}'],
    text: 'Start the programme. The pyrometer reads nothing until the die is at about 400 °C, so the machine heats on fixed power to there, then takes control. Watch the punch travel: it moves as the powder densifies and stops when it is done.',
    why: 'The current heats the die and punches directly (and the sample, if it conducts), which is why heating can be hundreds of degrees a minute.',
    watch: 'Stay with the machine for the whole run.',
    act: { kind: 'run', label: 'Start the programme' },
  },
  {
    id: 'finish', place: SPS, title: 'Cool, vent, press out', view: 'chamber', pose: ['doorOpen', 'removed'],
    text: ['Leave the die under vacuum until it is below about 100 °C. Vent, open the door, and lift the die out with gloves: it may still be hot inside.', 'Push the pellet out with a hand press, grind off the foil, and measure the density. Oxides usually need an anneal in air to burn off carbon and put back lost oxygen.'],
    why: 'Hot graphite let into air burns, and a hot die cracks. What comes out of an SPS is dense, black, and not yet the material you want to measure.',
    act: { kind: 'none' },
  },
  {
    id: 'result', place: PC, title: 'What your choices did to the pellet', view: 'pc', pose: ['doorShut', 'removed'],
    text: 'Here is the run, and what each decision did to it. Go back, change one thing and run again to see its effect on its own.',
    act: { kind: 'result' },
  },
];

export const lab = {
  id: 'sps',
  name: 'SPS · HP D',
  title: 'Spark plasma sintering',
  maker: 'FCT HP D-type furnace',
  screenTitle: 'SPS control',
  screenIdle: 'Idle · chamber at atmosphere',
  parts: buildModel(),
  poses: POSES,
  views: VIEWS,
  info: INFO,
  defaults: { temp: 1200, force: 4, rate: 100, dwell: 5, unload: 'release' },
  intro: [
    {
      id: 'welcome', place: 'Before you start', title: 'A dense pellet in twenty minutes', view: 'overview',
      text: ['You will line and fill a graphite die, build it into a model of an FCT-type spark plasma sintering furnace, and press a powder to a dense pellet with heat from a pulsed current.', 'Drag to look around and tap any part to see what it is. An arrow marks what each step is about.'],
      why: 'The machine is fast and forgiving of the sample. It is not forgiving of the tooling.',
      watch: 'This is a rehearsal. The real machine combines high current, high force, high temperature and vacuum: you need training, and your facility\u2019s procedure comes first.',
      act: { kind: 'none' },
    },
    {
      id: 'sample', place: 'Before you start', title: 'Choose a powder', view: 'bench', mark: ['vial'],
      text: 'Two materials with very different windows.',
      why: 'The sintering temperature scales with the melting point. What is gentle for an oxide is far past the melting point of a telluride.',
      act: {
        kind: 'choice', key: 'sample', prompt: 'What are you sintering?',
        options: [
          { id: 'oxide', label: 'An oxide ceramic', sub: 'Densifies around 1200 °C; reduced by graphite above about 1400 °C (illustrative)' },
          { id: 'telluride', label: 'A telluride thermoelectric', sub: 'Densifies around 420 °C; melts at 585 °C (illustrative)' },
        ],
      },
    },
    {
      id: 'route', place: 'Before you start', title: 'Which die?', view: 'bench', mark: ['die'],
      text: 'The die sets the pellet diameter, and with it how much force a given pressure needs.',
      why: 'The same 50 MPa is 3.9 kN on a 10 mm punch and 15.7 kN on a 20 mm one. Enter the wrong one and you are four times out.',
      act: {
        kind: 'choice', key: 'route', prompt: 'Punch diameter?',
        options: [{ id: 'd10', label: '10 mm', sub: 'Area 78.5 mm²' }, { id: 'd20', label: '20 mm', sub: 'Area 314 mm²' }],
      },
    },
  ],
  routes: [{ id: 'd10', name: '10 mm die', steps }, { id: 'd20', name: '20 mm die', steps }],
  run, assess, estimate, outcome,
};

// ---- hands-on: steps the reader does on the model, in their own order, in place of a question
handsOn(lab, {
  pyro: {
    text: 'The pyrometer looks down a bore in the upper ram to the top punch, a few millimetres above the sample. It was last used by someone else, on a different die.',
    act: {
      kind: 'do', prompt: 'Before closing the chamber',
      actions: [{ id: 'check', target: 'pyro', label: 'Check the bore is clear and the spot is on the punch', optional: true, say: 'A flake of graphite foil was half across the bore. Cleared: the spot is on the punch.' }],
      decide: [{ key: 'pyro', type: 'did', action: 'check', yes: 'aligned', no: 'unchecked' }],
    },
  },
  vac: {
    text: 'Start the pump and watch the chamber pressure on the front panel. When you judge the vacuum good enough, enable the heating.',
    act: {
      kind: 'do', prompt: 'Pump down, then enable heating',
      actions: [
        { id: 'pump', target: 'pump', label: 'Start the vacuum pump', readout: { part: 'readout', pre: '25 °C    3.0 kN    ', from: 1013, to: 0.05, secs: 8, log: true, unit: 'mbar' } },
        { id: 'enable', target: 'frame', label: 'Enable the heating current', after: ['pump'] },
      ],
      decide: [{ key: 'vac', type: 'gap', from: 'pump', to: 'enable', otherwise: 'rush', levels: [[5.5, 'rush'], [1e12, 'wait']] }],
    },
  },
});

// lining and insulating the die are things you do, or leave undone
handsOn(lab, {
  foil: {
    text: 'The graphite foil is on the bench beside the die. Cut a strip for the bore and a disc for each punch and line the die, or load it bare.',
    act: {
      kind: 'do', prompt: 'Line the die, or leave it bare',
      actions: [{ id: 'line', target: 'foil', label: 'Line the bore and both punches with graphite foil', optional: true, pose: 'foil:lined', fx: { part: 'foil', kind: 'dip', axis: 'y', amp: 0.04, secs: 0.7 } }],
      decide: [{ key: 'foil', type: 'did', action: 'line', yes: 'lined', no: 'bare' }],
    },
  },
  felt: {
    text: 'The graphite felt sleeve is on the bench. Slide it over the die, or leave the die bare.',
    act: {
      kind: 'do', prompt: 'Sleeve the die, or leave it bare',
      actions: [{ id: 'sleeve', target: 'felt', label: 'Slide the felt sleeve over the die', optional: true, pose: 'felt:yes' }],
      decide: [{ key: 'felt', type: 'did', action: 'sleeve', yes: 'yes', no: 'no' }],
    },
  },
});
