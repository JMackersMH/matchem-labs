import { handsOn } from '../shared/workflow.js';
// The work-up bench: liquid-liquid extraction, vacuum filtration and recrystallisation. These are the standard
// undergraduate techniques as taught in practical organic chemistry texts (docs/SOURCES.md). Your lab's own
// procedure and risk assessment come first.
import { buildModel, POSES, VIEWS, INFO } from './model.js';
import { run, assess, estimate, preview, outcome } from './sim.js';

const EX = 'Separating funnel', FI = 'Vacuum filtration', RE = 'Recrystallisation', NOTE = 'Notebook';
const result = (pose) => ({
  id: 'result', place: NOTE, title: 'What your choices did', view: 'pc', pose,
  text: 'Here is how it went, and what each decision did. Go back, change one thing and run again to see its effect on its own.',
  act: { kind: 'result' },
});

const extract = [
  {
    id: 'solvE', place: EX, title: 'Two liquids that do not mix', view: 'extract', mark: ['sep'],
    text: 'Your product is dissolved in 60 mL of water, with salts you do not want. You will pull it into an organic solvent that does not mix with water.',
    why: 'The product is four times more soluble in the organic solvent than in water. The salts stay in the water.',
    act: {
      kind: 'choice', key: 'solvE', prompt: 'Which solvent?',
      options: [{ id: 'ether', label: 'Diethyl ether', sub: 'Density 0.71 g/mL' }, { id: 'dcm', label: 'Dichloromethane', sub: 'Density 1.33 g/mL' }],
    },
  },
  {
    id: 'cock', place: EX, title: 'Fill the funnel', view: 'extract',
    text: 'The funnel sits in its ring with a flask beneath it. Pour in the aqueous solution and the first portion of solvent, once you are happy with the funnel.',
    why: 'Everyone gets this wrong once.',
    act: {
      kind: 'do', prompt: 'Get the mixture into the funnel',
      actions: [
        { id: 'check', target: 'sepTap', gesture: 'turn', label: 'Check the tap is closed', optional: true, fx: { part: 'sepKey', kind: 'shake', axis: 'y', amp: 0.002, secs: 0.6 } },
        { id: 'pour', target: 'sep', label: 'Pour in the solution and the solvent', pose: 'layers:{solvE}' },
      ],
      decide: [{ key: 'cock', type: 'sequence', want: ['check', 'pour'], yes: 'closed', no: 'unchecked' }],
      donePose: 'cock:{cock}',
    },
  },
  {
    id: 'ventE', place: EX, title: 'Shake and vent', view: 'extract', pose: 'layers:{solvE}',
    text: 'Stopper the funnel, hold the stopper in with one palm and the tap with the other hand, and invert it. Shake it three times. Whatever else it needs between shakes is up to you.',
    why: 'Mixing is what moves the product across, and mixing a volatile solvent with anything raises the pressure.',
    watch: 'Point the stem up and away from everyone, into the hood, whenever the tap is opened.',
    act: {
      kind: 'do', prompt: 'Mix the layers',
      actions: [
        { id: 'shake', target: 'sep', gesture: 'shake', label: 'Invert and shake', times: 3, pose: 'shaken', fx: [{ part: 'sep', kind: 'visit', at: [-0.47, 1.42, 0.05], rot: [0, 0, 155], secs: 2.2 }] },
        { id: 'vent', target: 'sepTap', gesture: 'turn', label: 'Open the tap to let the pressure out', optional: true, times: 0, max: 3, poses: ['cockShut'], fx: [{ part: 'sepKey', kind: 'spin', axis: 'z', turns: 0.25, secs: 0.8 }, { part: 'hiss', kind: 'puff', by: [0.03, -0.05, 0.03], grow: 2, secs: 0.9 }], say: 'A hiss of vapour from the stem.' },
      ],
      decide: [{ key: 'ventE', type: 'count', action: 'vent', map: { 0: 'shake', more: 'vent' } }],
      donePose: 'vent:{ventE}',
    },
  },
  {
    id: 'stopperE', place: EX, title: 'Let it settle, then drain', view: 'extract', pose: 'layers:{solvE}',
    text: 'The funnel is back in the ring and there is a sharp line between the layers. Run the lower layer off through the tap, slowing as the line reaches it.',
    why: 'Liquid can only leave at the bottom if air can get in at the top.',
    act: {
      kind: 'do', prompt: 'Drain the lower layer',
      actions: [
        { id: 'stopper', target: 'stopper', gesture: 'pull', label: 'Take the stopper out', optional: true, pose: 'stopperOut' },
        { id: 'drain', target: 'sepTap', gesture: 'turn', label: 'Open the tap', pose: ['cockOpen', 'draining:{solvE}'], fx: { part: 'stream', kind: 'flash', from: 0, to: 1, secs: 0.1 } },
      ],
      decide: [{ key: 'stopperE', type: 'sequence', want: ['stopper', 'drain'], yes: 'out', no: 'in' }],
    },
  },
  {
    id: 'layer', place: EX, title: 'Which layer is the product in?', view: 'extract', pose: ['layers:{solvE}', 'stopper:{stopperE}'],
    text: 'One layer is water and salts. The other is your product.',
    why: 'Which is on top depends only on density, and coloured or concentrated solutions can fool you.',
    act: {
      kind: 'choice', key: 'layer', prompt: 'What do you do?',
      options: [
        { id: 'test', label: 'Add a few drops of water and see which layer they join; keep both layers, labelled', sub: 'Until the product is in your hand' },
        { id: 'assume', label: 'Organic is on top: run the bottom layer to waste' },
      ],
    },
  },
  {
    id: 'nExt', place: EX, title: 'How many portions?', view: 'extract', pose: ['layers:{solvE}', 'stopper:{stopperE}'],
    text: 'You have 60 mL of solvent to use. You can use it in one go or split it and extract the water several times. The chart shows what each extraction takes out.',
    why: 'Each extraction takes the same fraction of what is left. Several small bites take more than one big one.',
    act: { kind: 'set', prompt: 'Extractions', live: true, fields: [{ key: 'nExt', label: 'Portions of solvent', type: 'number', min: 1, max: 4, step: 1 }] },
  },
  {
    id: 'measure', place: EX, title: 'Extract', view: 'extract', chart: true, pose: ['layers:{solvE}', 'stopper:{stopperE}'],
    text: 'Run off the layers, return the aqueous one to the funnel, and repeat with each fresh portion. Combine the organic layers.',
    why: 'Then a wash with brine pulls most of the dissolved water out of the organic layer.',
    act: { kind: 'run', label: 'Do the extractions' },
  },
  {
    id: 'dry', place: EX, title: 'Dry the organic layer', view: 'extract', pose: ['stopper:{stopperE}', 'drained:{solvE}'], mark: ['mgso4'],
    text: 'The combined organic layers look clear, and are saturated with water.',
    why: 'Water left here ends up in your product when the solvent is removed.',
    act: {
      kind: 'choice', key: 'dry', prompt: 'What next?',
      options: [
        { id: 'mgso4', label: 'Swirl with magnesium sulfate until some stays free-flowing, then filter', sub: 'Then to the rotary evaporator' },
        { id: 'skip', label: 'Straight to the rotary evaporator' },
      ],
    },
  },
  result(['stopper:{stopperE}', 'drained:{solvE}']),
];

const filter = [
  {
    id: 'clampF', place: FI, title: 'Set up the flask', view: 'filter', mark: ['bflask'],
    text: 'The Büchner flask is connected by thick-walled hose to a trap bottle, and the trap to the pump. The funnel sits in its rubber cone.',
    why: 'The trap protects the pump from your filtrate and your filtrate from the pump.',
    act: {
      kind: 'choice', key: 'clampF', prompt: 'Clamp the flask?',
      options: [{ id: 'yes', label: 'Yes, at the neck', pose: 'clamp:yes' }, { id: 'no', label: 'No: it stands up on its own', pose: 'clamp:no' }],
    },
  },
  {
    id: 'paper', place: FI, title: 'Filter paper', view: 'funnel', pose: 'clamp:{clampF}', mark: ['papers'],
    text: 'Choose a paper for the funnel.',
    why: 'The paper is the filter. Anything that gets round it has not been filtered.',
    act: {
      kind: 'choice', key: 'paper', prompt: 'Which?',
      options: [
        { id: 'fit', label: 'A disc that lies flat, covers all the holes and stops short of the wall', pose: 'paper:fit' },
        { id: 'big', label: 'A bigger one, pressed in so it comes up the sides', pose: 'paper:big' },
      ],
    },
  },
  {
    id: 'wet', place: FI, title: 'Seat the paper', view: 'funnel', pose: ['clamp:{clampF}', 'paper:{paper}'],
    text: 'Switch on the pump. Do anything else the paper needs before the mixture goes in.',
    why: 'Suction on a wet paper pulls it down onto the plate and seals it.',
    act: {
      kind: 'do', prompt: 'Get ready to pour',
      actions: [
        { id: 'wetP', target: 'wash', gesture: 'carry', over: 'funnel', label: 'Wet the paper with a little solvent', optional: true, fx: { part: 'wash', kind: 'visit', at: [-0.08, 1.2, -0.12], rot: [0, 0, -50], secs: 1.8 } },
        { id: 'pumpOn', target: 'pump', label: 'Switch on the pump', pose: 'pumpOn' },
      ],
      decide: [{ key: 'wet', type: 'did', action: 'wetP', yes: 'yes', no: 'no' }],
    },
  },
  {
    id: 'pour', place: FI, title: 'Pour', view: 'funnel', pose: ['clamp:{clampF}', 'paper:{paper}'],
    text: 'Swirl the flask of crystals and mother liquor and pour it into the middle of the paper, down a glass rod. Rinse the last crystals across with a little of the filtrate.',
    why: 'Use the filtrate, not fresh solvent, for rinsing the flask: it cannot dissolve any more product.',
    act: { kind: 'tap', target: 'funnel', prompt: 'Pour the mixture in', pose: 'filtered' },
  },
  {
    id: 'washF', place: FI, title: 'Wash the solid', view: 'funnel', pose: ['clamp:{clampF}', 'paper:{paper}', 'filtered'], mark: ['wash'],
    text: 'The cake is wet with mother liquor, which holds the impurities.',
    why: 'A wash displaces the dirty liquid. It also dissolves a little product, every time.',
    act: {
      kind: 'choice', key: 'washF', prompt: 'How do you wash it?',
      options: [
        { id: 'cold', label: 'Break the suction, cover the cake with a little ice-cold solvent, then suck it through' },
        { id: 'lots', label: 'Several good squirts of solvent from the bottle on the bench with the suction on' },
      ],
    },
  },
  {
    id: 'dryF', place: FI, title: 'Suck it dry', view: 'funnel', pose: ['clamp:{clampF}', 'paper:{paper}', 'filtered'],
    text: 'Leave the suction on and press the cake flat with a clean stopper. The chart shows the solvent left in the cake.',
    why: 'Air pulled through the cake carries the solvent away. Cracks in the cake let the air bypass it.',
    act: { kind: 'set', prompt: 'Suction', live: true, fields: [{ key: 'dryF', label: 'Time', type: 'select', options: [{ id: 1, label: '1 min' }, { id: 5, label: '5 min' }, { id: 15, label: '15 min' }] }] },
  },
  {
    id: 'measure', place: FI, title: 'Filter', view: 'filter', chart: true, pose: ['clamp:{clampF}', 'paper:{paper}', 'filtered'],
    text: 'Let it run.',
    why: 'Vacuum filtration takes minutes where gravity would take an hour, and leaves a much drier solid.',
    act: { kind: 'run', label: 'Run the filtration' },
  },
  {
    id: 'breakV', place: FI, title: 'Stop', view: 'filter', pose: ['clamp:{clampF}', 'paper:{paper}', 'filtered'], mark: ['hose'],
    text: 'The flask is under vacuum and the pump is running. Two things to do.',
    why: 'Whatever you turn off first, the vacuum in the flask will pull on the other side.',
    act: {
      kind: 'do', prompt: 'Stop the filtration',
      actions: [
        { id: 'pump', target: 'pump', label: 'Switch off the pump', pose: 'pumpOff' },
        { id: 'hose', target: 'hose', gesture: 'pull', label: 'Pull the hose off the side arm', pose: 'hoseOff' },
      ],
      decide: [{ key: 'breakV', type: 'first', map: { hose: 'hose', pump: 'tap' } }],
    },
  },
  result(['clamp:{clampF}', 'paper:{paper}', 'filtered']),
];

const recryst = [
  {
    id: 'hot', place: RE, title: 'Dissolve it hot', view: 'recryst', mark: ['rflask'],
    text: 'Five grams of crude solid, about 5 % impurity, in a conical flask on the hotplate with a boiling stick. Bring some solvent to the boil in a second flask and add it to the solid.',
    why: 'Recrystallisation works on the difference between how much the solvent holds hot and how much it holds cold. Every extra millilitre keeps product in solution at the end.',
    watch: 'Flammable solvent: a hotplate, never a flame, and no more heat than keeps it boiling gently.',
    act: {
      kind: 'choice', key: 'hot', prompt: 'How much solvent?',
      options: [
        { id: 'min', label: 'A little at a time, boiling between additions, until it has just dissolved', pose: 'dissolved:min' },
        { id: 'lots', label: 'Plenty, to be sure it all dissolves', pose: 'dissolved:lots' },
      ],
    },
  },
  {
    id: 'coolR', place: RE, title: 'Cool', view: 'recryst', pose: 'dissolved:{hot}',
    text: 'Everything has dissolved and the solution is clear. Take it off the heat.',
    why: 'Crystals that grow slowly have time to reject molecules that do not fit.',
    act: {
      kind: 'choice', key: 'coolR', prompt: 'How do you cool it?',
      options: [
        { id: 'slow', label: 'Stand it on the bench, covered, and leave it alone', sub: 'Scratch the glass or add a seed crystal if nothing appears', pose: 'onBench' },
        { id: 'crash', label: 'Straight into the ice bath', pose: 'inIce' },
      ],
    },
  },
  {
    id: 'ice', place: RE, title: 'Finish in ice', view: 'recryst', pose: ['dissolved:{hot}', 'onBench', 'crystals'], mark: ['ice'],
    text: 'There are crystals in the flask and it is at room temperature.',
    why: 'The solvent still holds some of your compound. It holds less at 0 °C.',
    act: {
      kind: 'choice', key: 'ice', prompt: 'Before filtering?',
      options: [{ id: 'yes', label: 'Fifteen minutes in the ice bath', pose: 'inIce' }, { id: 'no', label: 'Filter it now' }],
    },
  },
  {
    id: 'measure', place: RE, title: 'Let it crystallise', view: 'recryst', chart: true, pose: ['dissolved:{hot}', 'inIce'],
    text: 'Watch the mass of crystals as the flask cools.',
    why: 'The curve flattens when the solution has given up all it will at that temperature.',
    act: { kind: 'run', label: 'Cool and crystallise' },
  },
  {
    id: 'washR', place: FI, title: 'Collect and wash', view: 'funnel', pose: ['dissolved:{hot}', 'inIce', 'crystals', 'clamp:yes', 'paper:fit', 'filtered'], mark: ['wash'],
    text: 'Collect the crystals on the Büchner funnel (the vacuum filtration job covers how). Then wash them.',
    why: 'The wash has to remove mother liquor without redissolving crystals.',
    act: {
      kind: 'choice', key: 'washR', prompt: 'With what?',
      options: [{ id: 'cold', label: 'A few millilitres of ice-cold solvent' }, { id: 'warm', label: 'Solvent from the flask that is still warm on the hotplate' }],
    },
  },
  result(['dissolved:{hot}', 'inIce', 'crystals', 'clamp:yes', 'paper:fit', 'filtered']),
];

export const lab = {
  id: 'workup',
  name: 'Work-up bench',
  title: 'Work-up techniques',
  maker: 'Separating funnel, Büchner filtration, recrystallisation',
  screenTitle: 'Notebook',
  screenIdle: 'Nothing recorded yet',
  parts: buildModel(),
  poses: POSES,
  views: VIEWS,
  info: INFO,
  defaults: { nExt: 1, dryF: 1 },
  intro: [
    {
      id: 'welcome', place: 'Before you start', title: 'Getting the product out', view: 'overview',
      text: ['Making a compound is half the job. Here are three of the techniques for isolating and purifying it, each with the mistakes that cost yield.', 'Drag to look around and tap any part to see what it is. An arrow marks what each step is about.'],
      why: 'A reaction that went in 95 % yield can leave the bench at 40 %.',
      watch: 'This is a rehearsal. Flammable solvents, glass under vacuum and pressure: your lab\u2019s procedure and risk assessment come first.',
      act: { kind: 'none' },
    },
    {
      id: 'route', place: 'Before you start', title: 'Choose a technique', view: 'overview',
      text: 'Three stations along the bench.',
      why: 'They are usually done in this order: extract, crystallise, filter.',
      act: {
        kind: 'choice', key: 'route', prompt: 'Which?',
        options: [
          { id: 'extract', label: 'Liquid–liquid extraction', sub: 'Separating funnel' },
          { id: 'filter', label: 'Vacuum filtration', sub: 'Büchner funnel and flask' },
          { id: 'recryst', label: 'Recrystallisation', sub: 'Hot solvent, slow cooling' },
        ],
      },
    },
  ],
  routes: [{ id: 'extract', name: 'Extraction', steps: extract }, { id: 'filter', name: 'Vacuum filtration', steps: filter }, { id: 'recryst', name: 'Recrystallisation', steps: recryst }],
  run, assess, estimate, preview, outcome,
};

// the ice bath breathes a little cold vapour
lab.mist = [{ part: 'ice', r: 0.06, rate: 1.4, size: 0.09, dense: 0.18, at: [0, 0.07, 0] }];

handsOn(lab, {
  ice: {
    text: 'Crystals have come out at room temperature. The ice bath is beside you. Stand the flask in it for a quarter of an hour, or go straight to the filter.',
    act: {
      kind: 'do', prompt: 'Chill it first, or filter now',
      actions: [{ id: 'chill', target: 'ice', label: 'Stand the flask in the ice bath for fifteen minutes', optional: true, pose: 'inIce' }],
      decide: [{ key: 'ice', type: 'did', action: 'chill', yes: 'yes', no: 'no' }],
    },
  },
});
