import { handsOn } from '../shared/workflow.js';
// The SQUID magnetometry lab: a Quantum Design MPMS3, a powder-capsule route and a solid-on-quartz-paddle route.
// The order and the reasons follow Quantum Design's MPMS3 procedures and application notes and published facility
// manuals (docs/SOURCES.md). A facility's own procedure always comes first.
import { buildModel, POSES, VIEWS, INFO } from './model.js';
import { run, assess, estimate } from './sim.js';

const BENCH = 'Prep bench', SQUID = 'Magnetometer', PC = 'Instrument PC';

const tools = {
  id: 'tools', place: BENCH, title: 'Pick up the right tools', view: 'bench', mark: ['toolsGood', 'toolsSteel'],
  text: 'Put on clean gloves. There are two sets of tweezers and spatulas on the bench.',
  why: 'A SQUID detects moments a hundred million times smaller than a fridge magnet\u2019s. A speck of steel too small to see can outweigh a weak sample.',
  watch: 'Check the sample\u2019s hazards before opening the vial.',
  act: {
    kind: 'choice', key: 'tools', prompt: 'Which do you use?',
    options: [
      { id: 'good', label: 'The plastic tweezers and titanium spatula', sub: 'Kept for magnetometry only' },
      { id: 'steel', label: 'The stainless-steel set', sub: 'Stiffer, and they are stainless after all' },
    ],
  },
};

const weigh = (what) => ({
  id: 'weigh', place: BENCH, title: 'Weigh it', view: 'bench', mark: ['balance'],
  text: what,
  why: 'The magnetometer measures a moment in emu. Only the mass turns that into magnetisation per gram or susceptibility per mole, and afterwards the sample is sealed in or stuck down.',
  act: {
    kind: 'choice', key: 'weigh', prompt: 'What do you record?', fx: { part: 'balancePan', kind: 'dip', axis: 'y', amp: -0.002, secs: 0.8 },
    options: [
      { id: 'yes', label: 'The mass to 0.01 mg, in the lab book now', sub: '20.00 mg' },
      { id: 'no', label: 'Nothing: about 20 mg is close enough', sub: 'It can be weighed afterwards if needed' },
    ],
  },
});

const position = {
  id: 'position', place: BENCH, title: 'Put the sample at 66 mm', view: 'station', mark: ['station'],
  text: 'Lay the holder in the mounting station with its end against the stop. The red line is 66 mm from that end.',
  why: 'The MPMS3 finds the bottom of the chamber by touching the holder down, then lifts by a fixed distance. Only a sample 66 ± 3 mm from the end of the holder ends up inside the pickup coils.',
  act: {
    kind: 'choice', key: 'position', prompt: 'Where does the sample go?',
    options: [
      { id: '66', label: 'On the red line', sub: '66 mm from the end of the holder', pose: 'placed:{route}:66' },
      { id: '40', label: 'Nearer the end, where it is easier to reach', sub: 'About 40 mm from the end', pose: 'placed:{route}:40' },
    ],
  },
};

const onRod = {
  id: 'onRod', place: BENCH, title: 'Screw the holder onto the rod', view: 'rod',
  text: 'Screw the holder onto the end of the sample rod finger-tight, and sight along it: holder and rod should be one straight line.',
  why: 'The rod drops a metre down a tube barely wider than the holder. A bent or loose joint rubs the wall, which shows up as noise and can jam.',
  watch: 'Handle the holder with gloves: fingerprints are magnetic enough to see.',
  act: { kind: 'tap', target: 'rod', prompt: 'Attach the holder to the rod', pose: 'onRod:{route}' },
};

const openChamber = {
  id: 'openChamber', place: SQUID, title: 'Open the chamber', view: 'top', pose: 'onRod:{route}',
  text: ['In MultiVu, check the chamber is at 300 K and the field is zero, then start the install/remove sample wizard and choose Open Chamber.', 'The chamber fills with helium gas to just above atmospheric pressure. Only then lift off the cap.'],
  why: 'Opening a cold chamber pumps air straight onto 2 K surfaces, where it freezes. Venting with helium keeps a gentle flow out of the opening, so air cannot fall in.',
  watch: 'Never open the cap without the wizard. The chamber is normally under vacuum.',
  act: { kind: 'tap', target: 'cap', prompt: 'Lift off the chamber cap', pose: 'capOff' },
};

const insert = {
  id: 'insert', place: SQUID, title: 'Lower the rod in', view: 'top', pose: ['onRod:{route}', 'capOff', 'rodAbove'],
  text: 'Hold the rod vertical above the opening and lower it slowly and smoothly until the top engages the transport\u2019s magnetic lock. Refit the cap.',
  why: 'Helium is flowing out the whole time the chamber is open. Be deliberate, not slow: the less time open, the less air gets in and the less helium is lost.',
  watch: 'If you feel it catch, stop and lift. Never push.',
  act: { kind: 'tap', target: 'transport', prompt: 'Lower the rod into the chamber', pose: ['rodIn', 'capOn', 'cutaway'] },
};

const purge = {
  id: 'purge', place: PC, title: 'Close and purge', view: 'inside', pose: ['onRod:{route}', 'rodIn', 'capOn', 'cutaway'], mark: ['chamber'],
  text: 'In the wizard choose Close Chamber. The system pumps the chamber out and refills it with helium several times, then seals it. It takes a few minutes.',
  why: 'Whatever air came in with the rod has to go before cooling. Oxygen is strongly paramagnetic and orders magnetically as a solid: it puts a false peak near 50 K on every curve.',
  act: {
    kind: 'choice', key: 'purge', prompt: 'The purge is running. You\u2019re short of time.',
    options: [
      { id: 'full', label: 'Wait for it to finish and seal' },
      { id: 'skip', label: 'Stop it after one cycle and start cooling', sub: 'It was only open for a moment' },
    ],
  },
};

const centre = {
  id: 'centre', place: PC, title: 'Centre the sample', view: 'coils', pose: ['onRod:{route}', 'rodIn', 'capOn', 'cutaway'], mark: ['coils'],
  text: 'Apply a small field (a few hundred to a thousand oersted) so the sample has a moment, and choose Scan for Sample Offset. The transport moves the sample through the coils and fits the response to find its centre.',
  why: 'The moment is calculated assuming the sample sits exactly in the middle of the four pickup turns. A good scan is a clean, symmetric peak with the centre close to 66 mm.',
  watch: 'The rod shortens as it cools. Leave automatic centre tracking on, or re-centre at low temperature for precise work.',
  act: {
    kind: 'choice', key: 'centre', prompt: 'How do you centre it?', fx: { part: 'rod', kind: 'dip', axis: 'y', amp: 0.05, secs: 1.8 },
    options: [
      { id: 'scan', label: 'Run the scan and check the fit before accepting', sub: 'A minute or two' },
      { id: 'skip', label: 'Type in 66 mm: that is where I mounted it', sub: 'No field, no scan' },
    ],
  },
};

const sequence = {
  id: 'sequence', place: PC, title: 'Write the sequence', view: 'pc', chart: true, pose: ['onRod:{route}', 'rodIn', 'capOn', 'closed'],
  text: ['A sequence is the list of set-points and measurements the instrument works through unattended.', 'The two standard measurements: M(T), cooled in zero field then measured warming (ZFC) and again cooling in the field (FC); and M(H), a full loop to ±7 T at one temperature.'],
  why: 'ZFC and FC agree for a simple paramagnet and split wherever the state depends on history: domains, blocking, glassiness. The loop shows saturation, coercivity and remanence.',
  watch: 'End every sequence by returning to 300 K and zero field, so the next person can load.',
  act: {
    kind: 'set', prompt: 'Set the measurement',
    fields: [
      { key: 'meas', label: 'Measurement', type: 'select', options: [{ id: 'mt', label: 'M(T), ZFC then FC' }, { id: 'mh', label: 'M(H) loop' }] },
      { key: 'field', label: 'M(T): measuring field', type: 'select', options: [{ id: 100, label: '100 Oe' }, { id: 1000, label: '1 kOe' }, { id: 10000, label: '10 kOe' }] },
      { key: 'rate', label: 'M(T): sweep rate', type: 'select', options: [{ id: 2, label: '2 K/min' }, { id: 10, label: '10 K/min' }] },
      { key: 'zero', label: 'M(T): how the field is zeroed before cooling', type: 'select', options: [{ id: 'osc', label: 'Oscillate to zero' }, { id: 'lin', label: 'Linear to zero' }] },
      { key: 'temp', label: 'M(H): temperature', type: 'select', options: [{ id: 2, label: '2 K' }, { id: 300, label: '300 K' }] },
    ],
  },
};

const measure = {
  id: 'measure', place: SQUID, title: 'Measure', view: 'coils', chart: true, pose: ['onRod:{route}', 'rodIn', 'capOn', 'cutaway'],
  text: 'Run the sequence. At each point the transport vibrates the sample through the pickup coils, and the SQUID turns the current it induces into a moment.',
  why: 'The coil set cancels anything uniform or slowly drifting, including the applied field itself. Only something moving through it, the sample, gives a signal.',
  watch: 'Watch the first few points for a sensible moment and a good fit, then leave it. A full measurement takes hours.',
  act: { kind: 'run', label: 'Run the sequence' },
};

const unload = {
  id: 'unload', place: SQUID, title: 'Unload', view: 'top', pose: ['onRod:{route}', 'capOff', 'rodAbove', 'closed'],
  text: ['Wait until the system is back at 300 K and zero field. Run the wizard again: Open Chamber, lift the rod out smoothly, refit the cap, Close Chamber, and let the purge finish.', 'Unscrew the holder, recover your sample, clean the holder, and fill in the log book with the sample, the helium level and anything odd.'],
  why: 'The chamber is left sealed, clean and purged at room temperature, ready for the next user.',
  act: { kind: 'none' },
};

const result = {
  id: 'result', place: PC, title: 'What your choices did to the data', view: 'pc', pose: ['onRod:{route}', 'capOn', 'closed'],
  text: 'Here is your measurement, and what each decision did to it. Go back, change one thing and run it again to see its effect on its own.',
  act: { kind: 'result' },
};

const tail = [position, onRod, openChamber, insert, purge, centre, sequence, measure, unload, result];

const capsule = [
  {
    id: 'cfgCapsule', place: BENCH, title: 'Powder in a capsule', view: 'capsule', pose: 'cfgCapsule', mark: ['capsule'],
    text: 'Powders go in a small polymer capsule that snaps into a brass half-tube holder. It suits 5–30 mg of a polycrystalline sample.',
    why: 'The brass holder is long and uniform, so it gives almost no signal itself: the coils only see things that change along the rod. The capsule\u2019s own contribution is small and can be subtracted.',
    act: { kind: 'none' },
  },
  tools,
  weigh('Tare the empty capsule and lid on the microbalance, add powder, and weigh again. The difference is the sample mass.'),
  {
    id: 'pack', place: BENCH, title: 'Fill and close the capsule', view: 'capsule', pose: 'cfgCapsule', mark: ['capsule'],
    text: 'With the powder in, press the lid down inside the capsule until it sits on the powder.',
    why: 'In a changing field every grain feels a torque and a force. If there is room, the powder moves, and the moment changes with it.',
    act: {
      kind: 'choice', key: 'pack', prompt: 'How do you close it?', fx: { part: 'capsule', kind: 'shake', axis: 'y', amp: 0.002, secs: 0.9 },
      options: [
        { id: 'tight', label: 'Lid pushed down firmly onto the powder', sub: 'Nothing rattles when you tap it', pose: 'capFilled' },
        { id: 'loose', label: 'Lid just clicked on at the top', sub: 'Powder loose in the bottom half', pose: 'capFilled' },
      ],
    },
  },
  ...tail,
];

const paddle = [
  {
    id: 'cfgPaddle', place: BENCH, title: 'A solid piece on a quartz paddle', view: 'capsule', pose: 'cfgPaddle', mark: ['crystal'],
    text: 'A crystal or a piece of pellet is stuck to a flat quartz paddle. Quartz is weakly diamagnetic and very uniform along its length, so it nearly vanishes from the measurement.',
    why: 'This is the cleanest mount for small or weak samples, and it fixes the crystal\u2019s orientation to the field, which runs along the rod.',
    act: { kind: 'none' },
  },
  tools,
  weigh('Weigh the piece on the microbalance before it goes anywhere near varnish.'),
  {
    id: 'fix', place: BENCH, title: 'Fix it to the paddle', view: 'station', pose: 'cfgPaddle', mark: ['varnish', 'tape'],
    text: 'The sample has to stay put from 400 K down to 1.8 K while being vibrated, with as little extra material as possible.',
    why: 'Everything near the sample is measured with it. A thin film of GE varnish is strong when cold and adds almost nothing.',
    watch: 'Varnish must be dry before loading: solvent in the chamber is as bad as air.',
    act: {
      kind: 'choice', key: 'fix', prompt: 'How do you fix it?',
      options: [
        { id: 'dab', label: 'A thin dab of GE varnish, left to dry', sub: 'Ten minutes under a lamp' },
        { id: 'blob', label: 'A generous blob of varnish and three turns of Kapton tape', sub: 'It is not going anywhere' },
        { id: 'grease', label: 'A touch of vacuum grease', sub: 'Quick, and easy to clean off afterwards' },
      ],
    },
  },
  ...tail,
];

export const lab = {
  id: 'squid',
  name: 'SQUID · MPMS3',
  title: 'SQUID magnetometry',
  maker: 'Quantum Design MPMS3',
  screenTitle: 'MultiVu',
  screenIdle: '300 K · 0 Oe · chamber sealed',
  parts: buildModel(),
  poses: POSES,
  views: VIEWS,
  info: INFO,
  defaults: { meas: 'mt', field: 100, rate: 2, zero: 'osc', temp: 2 },
  intro: [
    {
      id: 'welcome', place: 'Before you start', title: 'Magnetometry on the MPMS3', view: 'overview',
      text: ['You will mount a sample, load it into a model of a Quantum Design MPMS3, centre it, and measure its magnetisation against temperature or field. Small choices at the bench decide whether the data mean anything.', 'Drag to look around and tap any part to see what it is. An arrow marks what each step is about.'],
      why: 'The instrument is sensitive enough to measure your mistakes as faithfully as your sample.',
      watch: 'This is a rehearsal. The real system holds liquid helium and a 7 T magnet: you need training, and your facility\u2019s procedure comes first. Keep pacemakers, tools and cards away from a magnet at field.',
      act: { kind: 'none' },
    },
    {
      id: 'sample', place: 'Before you start', title: 'Choose a sample', view: 'bench', mark: ['vial'],
      text: 'Three kinds of magnetism, so that each mistake has somewhere to show.',
      why: 'A strong paramagnet forgives a lot. A weak antiferromagnet shows every contaminant. A ferrimagnet remembers how it was cooled.',
      act: {
        kind: 'choice', key: 'sample', prompt: 'What are you measuring?',
        options: [
          { id: 'para', label: 'Gd₂O₃', sub: 'A strong paramagnet: Curie–Weiss, no ordering above 2 K' },
          { id: 'afm', label: 'An antiferromagnet, T_N = 30 K', sub: 'A weak signal with a cusp at the Néel temperature (illustrative)' },
          { id: 'ferri', label: 'A ferrimagnet, T_C = 150 K', sub: 'ZFC and FC split, and the loop opens (illustrative)' },
        ],
      },
    },
    {
      id: 'route', place: 'Before you start', title: 'Powder or solid piece?', view: 'bench',
      text: 'How the sample is held depends on its form.',
      why: 'The ideal holder is invisible to the coils: uniform along its length, weakly magnetic, and the same every time.',
      act: {
        kind: 'choice', key: 'route', prompt: 'Which mount?',
        options: [
          { id: 'capsule', label: 'Powder in a capsule', sub: 'In the brass half-tube holder', pose: 'cfgCapsule' },
          { id: 'paddle', label: 'Solid piece on a quartz paddle', sub: 'A crystal or pellet fragment, with GE varnish', pose: 'cfgPaddle' },
        ],
      },
    },
  ],
  routes: [
    { id: 'capsule', name: 'Powder capsule', steps: capsule },
    { id: 'paddle', name: 'Quartz paddle', steps: paddle },
  ],
  run,
  assess,
  estimate,
};

// ---- hands-on: steps the reader does on the model, in their own order, in place of a question
handsOn(lab, {
  weigh: {
    text: 'The capsule is about to be filled with roughly 20 mg of powder. Fill it; the balance is beside you.',
    act: {
      kind: 'do', prompt: 'Fill the capsule',
      actions: [
        { id: 'weigh', target: 'balance', label: 'Weigh the powder and write the mass down', optional: true, readout: { part: 'balanceReadout', from: 0, to: 20.37, secs: 1.6, places: 2, unit: 'mg' } },
        { id: 'fill', target: 'capsule', label: 'Put the powder in the capsule' },
      ],
      decide: [{ key: 'weigh', type: 'sequence', want: ['weigh', 'fill'], yes: 'yes', no: 'no' }],
    },
  },
  purge: {
    text: 'The rod is in and the chamber is capped, full of room air. Each tap on the pump runs one cycle: pump the chamber out, flush it with helium. Seal it and start cooling when you judge it clean.',
    act: {
      kind: 'do', prompt: 'Purge the sample chamber',
      actions: [{ id: 'cycle', target: 'pump', label: 'Run a pump-and-flush cycle', times: 1, max: 4,
        readouts: [{ part: 'frontReadout', text: 'PURGE 1   8 Torr He' }, { part: 'frontReadout', text: 'PURGE 2   8 Torr He' }, { part: 'frontReadout', text: 'PURGED    5 Torr He' }, { part: 'frontReadout', text: 'PURGED    5 Torr He' }],
        says: ['One cycle: most of the air has gone, not all.', 'Two cycles.', 'Three cycles: the sequence is complete and the chamber sealed.', 'A fourth cycle changes nothing.'] }],
      decide: [{ key: 'purge', type: 'count', action: 'cycle', map: { 1: 'skip', 2: 'skip', more: 'full' } }],
    },
  },
  centre: {
    text: 'The measurement needs to know where the sample is along the rod. You mounted it at 66 mm; the instrument can also find it for itself, by moving the sample through the coils at a small field.',
    act: {
      kind: 'do', prompt: 'Set the sample position',
      actions: [
        { id: 'scan', target: 'coils', label: 'Run a centring scan through the coils', optional: true, readout: { part: 'frontReadout', text: 'CENTRE 64.8 mm  fit OK' }, say: 'The fit puts the sample at 64.8 mm, not 66: the rod has contracted and you were a little out.' },
        { id: 'enter', target: 'pc', label: 'Accept the position and carry on' },
      ],
      decide: [{ key: 'centre', type: 'sequence', want: ['scan', 'enter'], yes: 'scan', no: 'skip' }],
    },
  },
});

// choosing tools is picking them up
handsOn(lab, {
  tools: {
    text: 'Two sets of tools are on the bench: plastic tweezers with a titanium spatula, and a stainless-steel set. Pick up the set you will use.',
    act: {
      kind: 'do', prompt: 'Pick up your tools', anyOf: true,
      actions: [
        { id: 'good', target: 'toolsGood', label: 'The plastic tweezers and titanium spatula', fx: { part: 'toolsGood', kind: 'dip', axis: 'y', amp: 0.05, secs: 0.7 } },
        { id: 'steel', target: 'toolsSteel', label: 'The stainless-steel set', fx: { part: 'toolsSteel', kind: 'dip', axis: 'y', amp: 0.05, secs: 0.7 } },
      ],
      decide: [{ key: 'tools', type: 'first', map: { good: 'good', steel: 'steel' } }],
    },
  },
});
