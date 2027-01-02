import { handsOn } from '../shared/workflow.js';
// The DSC lab: a TA Instruments Discovery DSC with Tzero pans. The order and the reasons follow published user
// guides for TA DSCs and standard thermal-analysis practice (docs/SOURCES.md). A facility's procedure comes first.
import { buildModel, POSES, VIEWS, INFO } from './model.js';
import { run, assess, estimate, outcome } from './sim.js';

const BENCH = 'Prep bench', DSC = 'Calorimeter', PC = 'Instrument PC';

const steps = [
  {
    id: 'handle', place: BENCH, title: 'Take a pan and a lid', view: 'bench', mark: ['pans', 'tweezers'],
    text: 'Take one pan and one lid from the box and put them on the balance pan.',
    why: 'A pan and lid weigh about 50 mg; your sample will weigh less than ten. Anything else you add to the pan is weighed and heated with it.',
    act: {
      kind: 'choice', key: 'handle', prompt: 'How do you pick them up?',
      options: [
        { id: 'tweezers', label: 'With tweezers, wearing gloves' },
        { id: 'fingers', label: 'With your fingers', sub: 'They are tiny and tweezers are fiddly' },
      ],
    },
  },
  {
    id: 'tare', place: BENCH, title: 'Weigh the empty pan and lid', view: 'bench',
    text: 'Close the draught shield, wait for the reading to settle, and write down the mass of the empty pan and lid together. Then tare.',
    why: 'The software wants both masses: the sample\u2019s, to give heat per gram, and the pan\u2019s, to correct for its heat capacity.',
    act: { kind: 'tap', target: 'balance', prompt: 'Weigh the pan and lid', fx: { part: 'balancePan', kind: 'dip', axis: 'y', amp: -0.002, secs: 0.8 } },
  },
  {
    id: 'mass', place: BENCH, title: 'Add the sample', view: 'pan', mark: ['pan'],
    text: 'Put the sample into the pan with a micro-spatula.',
    why: 'The signal in milliwatts grows with mass, but so does the time heat takes to cross the sample. Five to ten milligrams suits most solids.',
    act: {
      kind: 'choice', key: 'mass', prompt: 'How much?',
      options: [
        { id: 'ok', label: 'About 8 mg', pose: 'filled:ok:flat' },
        { id: 'heap', label: 'As much as the pan will hold, about 40 mg', sub: 'For a bigger signal', pose: 'filled:heap:flat' },
        { id: 'tiny', label: 'A speck, about 0.5 mg', sub: 'The sample is precious', pose: 'filled:tiny:flat' },
      ],
    },
  },
  {
    id: 'contact', place: BENCH, title: 'Spread it flat', view: 'pan', mark: ['pan'],
    text: 'The sample should sit on the base of the pan as a thin, even layer.',
    why: 'The thermocouple is under the pan. It reports what the base of the pan is doing; the sample has to keep up.',
    act: {
      kind: 'choice', key: 'contact', prompt: 'How does it sit?',
      options: [
        { id: 'flat', label: 'Spread and tamped into a thin flat layer', pose: 'filled:{mass}:flat' },
        { id: 'lump', label: 'As it fell: a lump to one side', pose: 'filled:{mass}:lump' },
      ],
    },
  },
  {
    id: 'seal', place: BENCH, title: 'Seal the pan', view: 'press', pose: 'filled:{mass}:{contact}',
    text: ['Set the lid on the pan, place the pan in the lower die of the press with tweezers, and pull the lever down once, firmly.', 'Check the base is still flat and clean, then weigh the sealed pan: that mass minus the empty pan and lid is your sample.'],
    why: 'A flat base makes full contact with the platform. A crimped lid presses the sample down; a hermetic lid is welded gas-tight.',
    watch: 'The press crushes aluminium. Fingers never go under the die.',
    act: { kind: 'tap', target: 'press', prompt: 'Pull the lever', pose: 'sealed', fx: { part: 'pressLever', kind: 'dip', axis: 'y', amp: -0.03, secs: 0.9 } },
  },
  {
    id: 'ref', place: BENCH, title: 'The reference pan', view: 'pan', pose: 'sealed',
    text: 'The calorimeter measures the difference between two platforms. Something has to go on the other one.',
    why: 'An empty pan and lid of the same type, sealed the same way and close to the same mass, cancels the heat needed to warm the sample\u2019s own pan.',
    act: {
      kind: 'choice', key: 'ref', prompt: 'What goes on the reference platform?',
      options: [
        { id: 'match', label: 'An empty pan and lid of the same type, sealed', pose: 'refReady' },
        { id: 'none', label: 'Nothing: the reference is empty anyway' },
        { id: 'other', label: 'The old open pan that is already in the cell', sub: 'It has always been there', pose: 'refReady' },
      ],
    },
  },
  {
    id: 'load', place: DSC, title: 'Load the cell', view: 'cell', pose: ['sealed', 'lidOpen'], mark: ['cell'],
    text: 'With the cell at room temperature, open the lid. Using tweezers, centre the sample pan on the front platform and the reference pan on the rear one. Close the lid.',
    why: 'Each platform has its own sensor. A pan off-centre, or sitting on a grain of spilled sample, makes poor contact.',
    watch: 'Never open the cell hot. With an autosampler, put the pans in numbered tray positions instead and note the numbers.',
    act: { kind: 'tap', target: 'cell', prompt: 'Place the pans on the platforms', pose: ['loaded', 'refLoaded:{ref}', 'lidShut'] },
  },
  {
    id: 'purge', place: DSC, title: 'Check the purge gas', view: 'machine', mark: ['n2'],
    text: 'Open the nitrogen supply and check the instrument shows about 50 mL/min through the cell.',
    why: 'Flowing dry gas gives the same atmosphere every run, removes whatever the sample gives off, and protects the sample and the cell from oxidation.',
    act: {
      kind: 'choice', key: 'purge', prompt: 'The cylinder valve is closed.',
      options: [
        { id: 'on', label: 'Open it and confirm 50 mL/min' },
        { id: 'off', label: 'Leave it: it is only a quick run' },
      ],
    },
  },
  {
    id: 'method', place: PC, title: 'Write the method', view: 'pc', chart: true,
    text: ['Enter the sample mass and the pan mass, then the method: equilibrate at 25 °C and ramp to the final temperature.', 'Choose the final temperature from what you know of the sample: past every transition you want, and safely below where it decomposes.'],
    why: 'Heat flow grows with heating rate, so fast scans show weak events; slow scans separate close ones. Ten degrees a minute is the standard starting point.',
    watch: 'If you do not know where the sample decomposes, run TGA first.',
    act: {
      kind: 'set', prompt: 'Method',
      fields: [
        { key: 'rate', label: 'Heating rate', type: 'select', options: [{ id: 2, label: '2 °C/min' }, { id: 10, label: '10 °C/min' }, { id: 40, label: '40 °C/min' }] },
        { key: 'tmax', label: 'Final temperature', type: 'select', options: [{ id: 200, label: '200 °C' }, { id: 300, label: '300 °C' }, { id: 450, label: '450 °C' }] },
      ],
    },
  },
  {
    id: 'measure', place: DSC, title: 'Run', view: 'cell', chart: true,
    text: 'Start the run. The cell heats both pans along the programmed ramp and the heat-flow difference is plotted against temperature.',
    why: 'A step is a change in heat capacity (a glass transition); a peak is a heat absorbed or released (melting, crystallising, losing water).',
    act: { kind: 'run', label: 'Start the run' },
  },
  {
    id: 'finish', place: DSC, title: 'Unload', view: 'cell', pose: ['lidOpen', 'unloaded'],
    text: 'Wait for the cell to cool below 40 °C, open the lid, take out your pan with tweezers and dispose of it. Leave the reference in place only if it is the facility\u2019s. Close the lid; close the gas if you are the last user.',
    why: 'Look at the pan: a burst lid or residue on the platform has to be reported, because the cell will need cleaning before anyone else\u2019s data can be trusted.',
    act: { kind: 'none' },
  },
  {
    id: 'result', place: PC, title: 'What your choices did to the curve', view: 'pc', pose: ['lidShut', 'unloaded'],
    text: 'Here is your heating curve, and what each decision did to it. Go back, change one thing and run again to see its effect on its own.',
    act: { kind: 'result' },
  },
];

export const lab = {
  id: 'dsc',
  name: 'DSC · Discovery',
  title: 'Differential scanning calorimetry',
  maker: 'TA Instruments Discovery DSC',
  screenTitle: 'DSC',
  screenIdle: '25.0 °C · cell closed · idle',
  parts: buildModel(),
  poses: POSES,
  views: VIEWS,
  info: INFO,
  defaults: { rate: 10, tmax: 300 },
  intro: [
    {
      id: 'welcome', place: 'Before you start', title: 'Calorimetry of a few milligrams', view: 'overview',
      text: ['You will weigh a sample into an aluminium pan, seal it, load it into a model of a TA Instruments Discovery DSC and heat it. How you fill the pan decides how sharp the curve is.', 'Drag to look around and tap any part to see what it is. An arrow marks what each step is about.'],
      why: 'The instrument is precise to microwatts. The sample preparation is done with tweezers and a lever.',
      watch: 'This is a rehearsal. Your facility\u2019s procedure comes first.',
      act: { kind: 'none' },
    },
    {
      id: 'sample', place: 'Before you start', title: 'Choose a sample', view: 'bench', mark: ['vial'],
      text: 'Three materials that do different things when heated.',
      why: 'A sharp melt shows smearing; a polymer shows a glass transition, crystallisation and melting; a hydrate gives off gas.',
      act: {
        kind: 'choice', key: 'sample', prompt: 'What are you measuring?',
        options: [
          { id: 'indium', label: 'Indium', sub: 'The calibration standard: one sharp melt at 156.6 °C' },
          { id: 'pet', label: 'PET, quenched', sub: 'Glass transition, cold crystallisation, melting; decomposes above 400 °C' },
          { id: 'hydrate', label: 'Copper sulfate pentahydrate', sub: 'Loses its water in stages' },
        ],
      },
    },
    {
      id: 'route', place: 'Before you start', title: 'Which lid?', view: 'bench', mark: ['pans'],
      text: 'The same pan takes two kinds of lid, sealed with different dies.',
      why: 'A standard lid is crimped down onto the sample: good contact, but not gas-tight. A hermetic lid is cold-welded shut: it keeps volatiles in, up to its pressure limit.',
      act: {
        kind: 'choice', key: 'route', prompt: 'Which seal?',
        options: [
          { id: 'standard', label: 'Standard (crimped)', sub: 'For solids that give off nothing' },
          { id: 'hermetic', label: 'Hermetic (sealed)', sub: 'For liquids and anything volatile' },
        ],
      },
    },
  ],
  routes: [{ id: 'standard', name: 'Standard pan', steps }, { id: 'hermetic', name: 'Hermetic pan', steps }],
  run, assess, estimate, outcome,
};

// ---- hands-on: steps the reader does on the model, in their own order, in place of a question
handsOn(lab, {
  mass: {
    text: 'The pan is on the balance, tared. Each tap on the vial adds a little sample with the micro-spatula. Watch the balance and stop when you have what you want.',
    act: {
      kind: 'do', prompt: 'Add the sample',
      actions: [{ id: 'scoop', target: 'vial', label: 'Add some sample', times: 1, max: 5,
        poses: ['filled:tiny:flat', 'filled:ok:flat', 'filled:ok:flat', 'filled:heap:flat', 'filled:heap:flat'],
        readouts: ['0.52', '4.31', '8.21', '22.64', '40.30'].map((m) => ({ part: 'balanceReadout', text: m + ' mg' })) }],
      decide: [{ key: 'mass', type: 'count', action: 'scoop', map: { 1: 'tiny', 2: 'ok', 3: 'ok', more: 'heap' } }],
    },
  },
  purge: {
    text: 'The instrument display shows the purge gas flow through the cell. The nitrogen cylinder is behind the instrument.',
    act: {
      kind: 'do', prompt: 'Check the purge gas',
      actions: [
        { id: 'open', target: 'n2', label: 'Open the nitrogen cylinder', optional: true, readout: { part: 'dscScreen', pre: '25.0 °C   N₂ ', from: 0, to: 50, secs: 2, places: 0, unit: 'mL/min' } },
        { id: 'read', target: 'dsc', label: 'Read the display and carry on' },
      ],
      decide: [{ key: 'purge', type: 'sequence', want: ['open', 'read'], yes: 'on', no: 'off' }],
    },
  },
});

// how you pick the pan up is what you pick it up with
handsOn(lab, {
  handle: {
    text: 'Take one pan and one lid from the box and put them on the balance pan. The tweezers are beside the box.',
    act: {
      kind: 'do', prompt: 'Pick up a pan and a lid', anyOf: true,
      actions: [
        { id: 'tweezers', target: 'tweezers', label: 'With the tweezers, wearing gloves', fx: { part: 'tweezers', kind: 'dip', axis: 'y', amp: 0.05, secs: 0.7 } },
        { id: 'fingers', target: 'pans', label: 'Straight from the box with your fingers', fx: { part: 'pans', kind: 'shake', axis: 'x', amp: 0.004, secs: 0.5 } },
      ],
      decide: [{ key: 'handle', type: 'first', map: { tweezers: 'tweezers', fingers: 'fingers' } }],
    },
  },
});
