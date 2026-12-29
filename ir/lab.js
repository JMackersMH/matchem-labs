import { handsOn } from '../shared/workflow.js';
// The infrared lab: a Bruker ALPHA II, by ATR or as a KBr pellet. The order and the reasons follow published
// ALPHA II training guides and standard FT-IR practice (docs/SOURCES.md). A facility's own procedure comes first.
import { buildModel, POSES, VIEWS, INFO } from './model.js';
import { run, assess, estimate } from './sim.js';

const BENCH = 'Prep bench', IR = 'Spectrometer', PC = 'Instrument PC';

const background = (how) => ({
  id: 'background', place: PC, title: 'Take the background', view: 'pc',
  text: how,
  why: 'The instrument divides the sample measurement by the background. Whatever is in the beam for both cancels: the source, the optics, and the CO₂ and water vapour in the room air, as long as they have not changed in between.',
  act: {
    kind: 'choice', key: 'bg', prompt: 'Which background?',
    options: [
      { id: 'fresh', label: 'A new one, now' },
      { id: 'old', label: 'The one someone took this morning', sub: 'The software still has it loaded' },
    ],
  },
});

const scan = {
  id: 'scan', place: PC, title: 'Set the measurement', view: 'pc', chart: true,
  text: 'Choose the resolution and the number of scans, and use the same for background and sample. Solids are normally run at 4 cm⁻¹ from 4000 to 400 cm⁻¹.',
  why: 'Bands of solids are tens of wavenumbers wide, so finer resolution only adds noise. More scans average the noise down.',
  act: {
    kind: 'set', prompt: 'Settings',
    fields: [
      { key: 'res', label: 'Resolution', type: 'select', options: [{ id: 2, label: '2 cm⁻¹' }, { id: 4, label: '4 cm⁻¹' }, { id: 16, label: '16 cm⁻¹' }] },
      { key: 'scans', label: 'Scans', type: 'select', options: [{ id: 4, label: '4' }, { id: 16, label: '16' }, { id: 64, label: '64' }] },
    ],
  },
};

const measure = (view) => ({
  id: 'measure', place: IR, title: 'Measure', view, chart: true,
  text: 'Name the sample and start the measurement. The interferometer scans, and the spectrum builds as the scans are averaged.',
  why: 'Each scan is every wavelength at once. That is why a spectrum takes seconds.',
  act: { kind: 'run', label: 'Measure the sample' },
});

const result = {
  id: 'result', place: PC, title: 'What your choices did to the spectrum', view: 'pc',
  text: 'Here is your spectrum, and what each decision did to it. Go back, change one thing and measure again to see its effect on its own.',
  act: { kind: 'result' },
};

const atr = [
  {
    id: 'cfgAtr', place: IR, title: 'ATR: press it on and measure', view: 'spec', pose: 'cfgAtr', mark: ['crystal', 'anvil'],
    text: 'Attenuated total reflectance needs no preparation: the solid is pressed onto a small diamond and the beam, reflecting inside the diamond, samples the first micrometre of it.',
    why: 'It is quick, uses a few milligrams, and you get the sample back. The whole method rests on two things: a clean crystal and good contact.',
    act: { kind: 'none' },
  },
  {
    id: 'clean', place: IR, title: 'Clean the crystal', view: 'crystal', pose: 'cfgAtr', mark: ['crystal'],
    text: 'Put a few drops of isopropanol on a lint-free wipe, wipe the diamond and the tip of the anvil, and let them dry.',
    why: 'Anything on the crystal when the background is taken is subtracted from every spectrum after it; anything left by the last user is added to yours.',
    watch: 'Solvent goes on the wipe, not on the instrument. Never scrape the diamond with a metal spatula.',
    act: {
      kind: 'choice', key: 'clean', prompt: 'It looks clean already.',
      options: [
        { id: 'ipa', label: 'Wipe it anyway, crystal and anvil, and let it dry', pose: 'cleaned' },
        { id: 'no', label: 'Leave it: the last user will have cleaned up' },
      ],
    },
  },
  background('With the crystal clean, dry and bare, and the anvil swung away, collect a background.'),
  {
    id: 'load', place: IR, title: 'Put the sample on', view: 'crystal', mark: ['crystal'],
    text: 'Tip a little powder onto the middle of the plate so that it covers the diamond.',
    why: 'Only what touches the 2 mm crystal is measured.',
    act: {
      kind: 'choice', key: 'amount', prompt: 'How much?',
      options: [
        { id: 'cover', label: 'A small heap that covers the crystal', sub: 'A few milligrams', pose: 'loaded:cover' },
        { id: 'grains', label: 'A few grains', sub: 'The sample is precious', pose: 'loaded:grains' },
      ],
    },
  },
  {
    id: 'clamp', place: IR, title: 'Clamp it', view: 'crystal', mark: ['anvil'],
    text: 'Swing the pressure arm over the crystal and bring the anvil down onto the powder.',
    why: 'The evanescent wave dies away within about a micrometre of the diamond. Air gaps between powder and crystal are gaps in the spectrum.',
    act: {
      kind: 'choice', key: 'clamp', prompt: 'How hard?',
      options: [
        { id: 'firm', label: 'Down until the clutch clicks', sub: 'The powder is crushed flat onto the diamond', pose: 'anvilOver' },
        { id: 'light', label: 'Just resting on the powder', sub: 'So as not to damage anything', pose: 'anvilOver' },
      ],
    },
  },
  scan,
  measure('crystal'),
  {
    id: 'finish', place: IR, title: 'Clean up', view: 'crystal', pose: ['anvilAway', 'cleaned'],
    text: 'Lift the anvil, recover or brush off the powder, and clean the crystal and the anvil tip with isopropanol on a wipe until a quick scan shows a flat line.',
    why: 'The next background is taken on whatever you leave behind.',
    act: { kind: 'none' },
  },
  result,
];

const kbr = [
  {
    id: 'cfgKbr', place: IR, title: 'A KBr pellet: transmission', view: 'spec', pose: 'cfgKbr', mark: ['trans'],
    text: 'About one per cent of sample is ground into dry potassium bromide and pressed into a clear disc, and the beam passes through it.',
    why: 'It gives true transmission intensities, comparable with older library spectra, and reaches 400 cm⁻¹ cleanly. It takes ten minutes of careful, dry work.',
    act: { kind: 'none' },
  },
  {
    id: 'dry', place: BENCH, title: 'Get the KBr', view: 'bench', mark: ['kbr', 'desiccator'],
    text: 'You need about 200 mg of spectroscopic-grade KBr.',
    why: 'KBr pulls water out of the air within minutes, and water absorbs strongly in the infrared.',
    act: {
      kind: 'choice', key: 'kbrDry', prompt: 'From where?',
      options: [
        { id: 'dry', label: 'From the desiccator, dried in the oven', sub: 'And the lid goes straight back on' },
        { id: 'bench', label: 'From the jar on the bench', sub: 'It is the same chemical' },
      ],
    },
  },
  {
    id: 'ratio', place: BENCH, title: 'Weigh out the sample', view: 'mortar', mark: ['mortar'],
    text: 'Add the sample to the KBr in the mortar.',
    why: 'Absorbance grows with the amount of sample in the beam. The strongest band should stay below about one.',
    act: {
      kind: 'choice', key: 'ratio', prompt: 'How much sample to 200 mg of KBr?',
      options: [
        { id: '1', label: 'One or two milligrams', sub: 'About 1 %', pose: 'mixed' },
        { id: '10', label: 'Twenty milligrams', sub: 'About 10 %, for a strong signal', pose: 'mixed' },
      ],
    },
  },
  {
    id: 'grindK', place: BENCH, title: 'Grind them together', view: 'mortar', pose: 'mixed', mark: ['mortar'],
    text: 'Grind the mix in the agate mortar, scraping it back to the middle, and work quickly.',
    why: 'Particles larger than the wavelength (a few micrometres) scatter the beam instead of absorbing it.',
    act: {
      kind: 'choice', key: 'grindK', prompt: 'For how long?', fx: { part: 'pestle', kind: 'stir', amp: 0.018, secs: 1.5 },
      options: [
        { id: 'fine', label: 'A minute or two, to a smooth uniform flour' },
        { id: 'coarse', label: 'A few turns to mix it', sub: 'The longer it is out, the wetter it gets' },
      ],
    },
  },
  {
    id: 'pressK', place: BENCH, title: 'Press the pellet', view: 'press', pose: ['mixed', 'inPress'], mark: ['press'],
    text: 'Spread the mix evenly between the two anvils of the die, put the plunger in, centre the die in the press, connect the pump to the side port, and apply the load.',
    why: 'Under about eight tonnes KBr flows like a very stiff liquid and fuses into a glass. Trapped air and too little time leave it white.',
    watch: 'Safety glasses on, guard closed, fingers out. Release the load slowly.',
    act: {
      kind: 'choice', key: 'pressK', prompt: 'How do you press it?', fx: { part: 'pressLever', kind: 'dip', axis: 'y', amp: -0.04, secs: 1.2 },
      options: [
        { id: 'full', label: 'Eight to ten tonnes, under vacuum, held for two minutes', pose: 'pellet:full' },
        { id: 'quick', label: 'A couple of tonnes for a few seconds', sub: 'It has formed a disc', pose: 'pellet:quick' },
      ],
    },
  },
  {
    id: 'mount', place: IR, title: 'Put the pellet in the beam', view: 'spec', pose: 'pellet:{pressK}',
    text: 'Ease the pellet out of the die with tweezers, sit it in the holder, slide the holder into the compartment and close the lid.',
    why: 'Fingerprints are an infrared sample too, and an open lid lets room air into the beam.',
    act: { kind: 'tap', target: 'trans', prompt: 'Put the holder in the compartment', pose: 'pelletMounted' },
  },
  background('The background for a pellet is the empty compartment with the lid closed (or, better, a blank pellet of the same KBr). Take it before the pellet goes in.'),
  scan,
  measure('spec'),
  {
    id: 'finish', place: BENCH, title: 'Clean up', view: 'press', pose: ['pellet:{pressK}', 'pelletMounted'],
    text: 'Wash the die and anvils with water, then isopropanol, and dry them at once: KBr corrodes steel. Wipe the mortar, and put the KBr back in the desiccator.',
    why: 'A die left with KBr on it is pitted by the next morning, and pitted anvils make cloudy pellets for everyone.',
    act: { kind: 'none' },
  },
  result,
];

export const lab = {
  id: 'ir',
  name: 'FT-IR · ALPHA II',
  title: 'Infrared spectroscopy',
  maker: 'Bruker ALPHA II',
  screenTitle: 'FT-IR',
  screenIdle: 'Ready · no background',
  parts: buildModel(),
  poses: POSES,
  views: VIEWS,
  info: INFO,
  defaults: { res: 4, scans: 16 },
  intro: [
    {
      id: 'welcome', place: 'Before you start', title: 'Infrared spectra of solids', view: 'overview',
      text: ['You will measure the infrared spectrum of a powder on a model of a Bruker ALPHA II, either directly on the diamond ATR crystal or as a KBr pellet. Most of what goes wrong is in the spectrum for everyone to see.', 'Drag to look around and tap any part to see what it is. An arrow marks what each step is about.'],
      why: 'An IR spectrum records everything in the beam: your sample, the last user\u2019s, the air, and the water in your KBr.',
      watch: 'This is a rehearsal. Your facility\u2019s procedure comes first.',
      act: { kind: 'none' },
    },
    {
      id: 'sample', place: 'Before you start', title: 'Choose a sample', view: 'bench', mark: ['vial'],
      text: 'Three solids with very different spectra.',
      why: 'Sharp, strong bands show saturation and resolution; low-wavenumber lattice bands show how ATR and transmission differ.',
      act: {
        kind: 'choice', key: 'sample', prompt: 'What are you measuring?',
        options: [
          { id: 'carbonate', label: 'Calcium carbonate', sub: 'The carbonate bands at 1410, 874 and 712 cm⁻¹: also what a carbonate impurity looks like' },
          { id: 'oxide', label: 'A metal oxide', sub: 'Broad metal–oxygen lattice bands below 700 cm⁻¹' },
          { id: 'acid', label: 'Benzoic acid', sub: 'An organic solid with many sharp bands' },
        ],
      },
    },
    {
      id: 'route', place: 'Before you start', title: 'ATR or pellet?', view: 'overview',
      text: 'Two ways to put a solid in the beam.',
      why: 'ATR is the everyday method. A pellet is for when you need true transmission intensities or a clean view below 600 cm⁻¹.',
      act: {
        kind: 'choice', key: 'route', prompt: 'Which method?',
        options: [
          { id: 'atr', label: 'Diamond ATR', sub: 'Press the powder onto the crystal', pose: 'cfgAtr' },
          { id: 'kbr', label: 'KBr pellet', sub: 'Grind with KBr and press a disc', pose: 'cfgKbr' },
        ],
      },
    },
  ],
  routes: [{ id: 'atr', name: 'ATR', steps: atr }, { id: 'kbr', name: 'KBr pellet', steps: kbr }],
  run, assess, estimate,
};

// ---- hands-on: steps the reader does on the model, in their own order, in place of a question
handsOn(lab, {
  clean: {
    text: 'The diamond and the anvil tip are in front of you, looking clean. Isopropanol and lint-free wipes are on the bench.',
    act: {
      kind: 'do', prompt: 'Get the crystal ready',
      actions: [
        { id: 'wipe', target: 'ipa', label: 'Wipe the crystal and anvil with isopropanol and let it dry', optional: true, pose: 'cleaned', say: 'The wipe comes away with a faint smear on it.' },
        { id: 'look', target: 'crystal', label: 'Look at the crystal and move on' },
      ],
      decide: [{ key: 'clean', type: 'sequence', want: ['wipe', 'look'], yes: 'ipa', no: 'no' }],
    },
  },
  clamp: {
    text: 'Swing the anvil over the sample and wind it down. Each tap is a turn of the knob. The live signal on the spectrometer shows how well the powder is pressed against the diamond.',
    act: {
      kind: 'do', prompt: 'Clamp the sample',
      actions: [{ id: 'wind', target: 'anvil', gesture: 'turn', label: 'Wind the anvil down a turn', times: 1, max: 4, pose: 'anvilOver',
        readouts: [{ part: 'specScreen', text: 'SIGNAL ▂' }, { part: 'specScreen', text: 'SIGNAL ▂▄' }, { part: 'specScreen', text: 'SIGNAL ▂▄▆█' }, { part: 'specScreen', text: 'SIGNAL ▂▄▆█' }],
        says: ['The tip is resting on the powder.', 'Pressing. The bands are growing.', 'Click: the clutch has slipped. That is full pressure.', 'It only clicks again.'] }],
      decide: [{ key: 'clamp', type: 'count', action: 'wind', map: { 1: 'light', 2: 'light', more: 'firm' } }],
    },
  },
  pressK: {
    text: 'The die is in the press with the vacuum line on. Each pull of the lever adds about two tonnes; the gauge shows the load. Stop when you judge it enough, then let it stand under load.',
    act: {
      kind: 'do', prompt: 'Press the pellet',
      actions: [{ id: 'pump', target: 'press', label: 'Pull the lever', times: 1, max: 5, fx: { part: 'pressLever', kind: 'dip', axis: 'y', amp: -0.03, secs: 0.6 },
        readouts: [2, 4, 6, 8, 10].map((t) => ({ part: 'pressRead', text: t + ' t' })) }],
      decide: [{ key: 'pressK', type: 'count', action: 'pump', map: { 1: 'quick', 2: 'quick', 3: 'quick', more: 'full' } }],
    },
  },
});
