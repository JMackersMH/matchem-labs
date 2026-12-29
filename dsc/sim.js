// A DSC heating curve from the reader's choices. Transition temperatures and enthalpies are the textbook ones
// (indium; PET; copper sulfate pentahydrate, simplified); what mass, contact, heating rate, the reference pan and
// the purge do to the curve follows standard thermal-analysis teaching, scaled to be visible. Pure.
import { rng } from '../shared/workflow.js';

// events: step = [T, dCp J/gK]; peaks = [T, dH J/g (+ endotherm), intrinsic width K]
export const SAMPLES = {
  indium: { name: 'Indium standard', cp: 0.24, step: null, peaks: [[156.6, 28.5, 0.6]] },
  pet: { name: 'PET (quenched)', cp: 1.2, step: [78, 0.35], peaks: [[135, -30, 6], [250, 42, 7]], decomp: 400 },
  hydrate: { name: 'Copper sulfate pentahydrate', cp: 1.1, step: null, peaks: [[95, 180, 7], [118, 200, 7], [245, 85, 8]] },
};
const MASS = { ok: 8.2, heap: 40, tiny: 0.5 };

export function effects(c) {
  const mass = MASS[c.mass] ?? 8.2, rate = Number(c.rate);
  const e = { mass, rate };
  e.tau = 2 + 0.45 * mass * (c.contact === 'lump' ? 3 : 1);        // seconds for heat to get through the sample
  e.lag = e.tau * rate / 60;                                        // kelvin of smearing
  e.noise = 0.02 / mass * (c.purge === 'off' ? 3 : 1);              // W/g
  e.noRef = c.ref === 'none';
  e.badRef = c.ref === 'other';
  e.greasy = c.handle === 'fingers';
  e.hermetic = c.route === 'hermetic';
  e.burst = e.hermetic && c.sample === 'hydrate' && Number(c.tmax) >= 300;
  e.cooked = c.sample === 'pet' && Number(c.tmax) > 400;
  e.oxidise = c.purge === 'off' && c.sample === 'pet';
  return e;
}

function seedOf(c) {
  const str = ['sample', 'route', 'handle', 'mass', 'contact', 'ref', 'purge', 'rate', 'tmax'].map((k) => c[k]).join('|');
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function simulate(c) {
  const s = SAMPLES[c.sample], e = effects(c), rand = rng(seedOf(c));
  const beta = e.rate / 60, tmax = Number(c.tmax);
  const x = [], y = [];
  let peaks = s.peaks.map((p) => [...p]);
  if (c.sample === 'hydrate') {
    // an open (crimped) pan lets the water go as it likes: early and broad. A sealed one holds it back.
    peaks = e.hermetic ? [[112, 180, 4], [128, 200, 4], [258, 85, 6]] : [[88, 180, 14], [112, 200, 14], [240, 85, 12]];
  }
  for (let T = 25; T <= tmax + 1e-9; T += 0.5) {
    let q = -s.cp * beta;                                           // exo up: a heat capacity is a negative offset
    if (s.step) q -= s.step[1] * beta / (1 + Math.exp(-(T - s.step[0] - e.lag) / (1.5 + e.lag / 2)));
    for (const [T0, dH, w0] of peaks) {
      const w = Math.hypot(w0, e.lag);
      q -= dH * beta / (w * 2.5066) * Math.exp(-0.5 * ((T - T0 - 0.8 * e.lag) / w) ** 2);
    }
    if (e.noRef) q += -0.9 - 0.0035 * (T - 25);                     // the pan's own heat capacity, uncancelled
    if (e.badRef) q += -0.25 - 0.001 * (T - 25);
    if (e.greasy) q -= 0.12 * Math.exp(-0.5 * ((T - 70) / 18) ** 2);
    if (c.purge === 'off') q += 0.05 * Math.sin(T / 17) + 0.03 * Math.sin(T / 5.3);
    if (e.oxidise && T > 230) q += 0.5 * (1 - Math.exp(-(T - 230) / 60));
    if (e.burst && T > 205) q += (T < 209 ? -6 : 0) + 0.6 * rand.normal();
    if (e.cooked && T > 400) q += 1.5 * (T - 400) / 50 + 0.3 * rand.normal();
    x.push(T);
    y.push(q + e.noise * rand.normal());
  }
  return { x, y, effects: e };
}

export function estimate(c) {
  return `25 to ${c.tmax} °C at ${c.rate} °C/min: about ${Math.round((Number(c.tmax) - 25) / Number(c.rate))} min of heating, plus cooling.`;
}

export function run(c) {
  const sim = simulate(c);
  const fx = effects(c);
  const events = [];
  if (fx.burst) events.push({ at: (205 - 25) / (Number(c.tmax) - 25), title: 'A sharp tick from the cell', say: 'The sealed pan has burst.' });
  if (fx.cooked) events.push({ at: (400 - 25) / (Number(c.tmax) - 25), title: 'A smell of burning', say: 'The sample is decomposing in the cell.' });
  return { secs: 10, pose: 'lidShut', events, data: { title: 'DSC · ' + SAMPLES[c.sample].name, chip: 'Simulated', xLabel: 'Temperature (°C)', yLabel: 'Heat flow (W/g), exo up', series: [{ x: sim.x, y: sim.y, color: '#42B8FF' }] } };
}

export function outcome(c) {
  const e = effects(c);
  return [e.burst ? 'burst' : null, e.cooked ? 'cooked' : null].filter(Boolean);
}

export function assess(c) {
  const e = effects(c), out = [];
  const add = (ok, title, text) => out.push({ ok, title, text });
  if (c.handle === 'tweezers') add(true, 'Tweezers only', 'Nothing but sample went into the pan.');
  else add(false, 'Fingerprints', 'Skin oil on a pan is a few micrograms of sample that melts and evaporates around 50–90 °C: a small false endotherm, and a wrong pan mass.');
  if (c.mass === 'ok') add(true, 'About 8 mg', 'Enough for a clear signal, little enough for heat to reach all of it together.');
  else if (c.mass === 'heap') add(false, 'Far too much sample', `With 40 mg the middle of the sample lags the pan by ${e.lag.toFixed(0)} K at this rate: transitions are smeared, shifted to higher temperature and merge together. More sample is not more signal per gram.`);
  else add(false, 'Too little sample', 'Half a milligram gives a heat flow close to the instrument\u2019s noise, and a weighing error of several per cent on top.');
  if (c.contact === 'flat') add(true, 'Thin, flat layer', 'The whole sample is one short step from the pan base.');
  else add(false, 'Poor thermal contact', 'A lump touches the pan at a point. Heat has to creep through it, which broadens and delays every peak.');
  if (c.ref === 'match') add(true, 'Matched reference pan', 'An empty pan and lid of the same type cancel the sample pan\u2019s own heat capacity.');
  else if (c.ref === 'none') add(false, 'No reference pan', 'With nothing on the reference platform the instrument is measuring your pan as well as your sample: a large, sloping offset that buries the glass transition.');
  else add(false, 'Mismatched reference', 'A different kind of pan has a different mass and seal. The baseline is offset and sloped by the difference.');
  if (c.purge === 'on') add(true, 'Nitrogen purge on', 'A steady, dry, inert atmosphere: a flat baseline and no oxidation.');
  else add(false, 'No purge', 'Still air in the cell convects and changes as it heats: a wandering baseline' + (e.oxidise ? ', and the rising exotherm above 230 °C is the polymer oxidising.' : '. An organic sample would start to oxidise.'));
  if (e.rate === 10) add(true, '10 °C/min', 'The usual compromise between signal (which grows with rate) and resolution (which falls with it).');
  else if (e.rate > 10) add(false, 'Heated fast', 'At 40 °C/min peaks are tall but broad and shifted up in temperature, and neighbours merge. Use it to find weak transitions, not to measure temperatures.');
  else add(true, 'Heated slowly', 'At 2 °C/min neighbouring events separate and temperatures are closest to equilibrium, at the price of a signal five times smaller.');
  if (e.burst) add(false, 'The sealed pan burst', 'Water driven off inside a hermetic pan has nowhere to go. Past its pressure limit the pan ruptured: the spike near 205 °C, noise after it, and salt on the cell. For dehydration use a pinhole lid, or stop below the limit.');
  else if (c.sample === 'hydrate') add(true, e.hermetic ? 'Sealed pan held' : 'Open pan: water leaves freely', e.hermetic ? 'Sealing holds the water in, so dehydration is pushed to higher temperature and sharpens. It held because you stopped below its pressure limit.' : 'In a crimped (not gas-tight) pan the water leaves as soon as it can: broad endotherms starting well below 100 °C.');
  if (e.cooked) add(false, 'Heated past decomposition', 'Above about 400 °C the polymer decomposes. The products condense on the cell and the lid, and every later run carries them. Know the limit (from TGA) and stop 50 °C short.');
  return out;
}
