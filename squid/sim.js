// Magnetisation data from the reader's choices. The three samples are simple textbook models (a Brillouin paramagnet
// with the numbers of Gd2O3, a mean-field-shaped antiferromagnet, a ferrimagnet with a coercive field); the
// artefacts are the ones every magnetometry lab warns about, scaled so they can be seen. For learning what to look
// for, not for fitting. Pure: no page, no engine.
import { rng } from '../shared/workflow.js';

export const MASS = 0.02;   // grams: the 20.00 mg on the balance

export const SAMPLES = {
  para: { name: 'Gd₂O₃ (paramagnet)' },
  afm: { name: 'Antiferromagnet, T_N = 30 K (illustrative)' },
  ferri: { name: 'Ferrimagnet, T_C = 150 K (illustrative)' },
};

const coth = (x) => 1 / Math.tanh(x);
function brillouin(J, x) {
  if (Math.abs(x) < 1e-4) return (J + 1) * x / (3 * J);
  const a = (2 * J + 1) / (2 * J), b = 1 / (2 * J);
  return a * coth(a * x) - b * coth(b * x);
}

// The true magnetisation in emu/g. `branch` is 'zfc' or 'fc' for M(T), 'up' or 'down' (or 'virgin') for M(H).
export function magnetisation(sample, T, H, branch, hCool = 0) {
  if (sample === 'para') {
    // Gd3+: J = 7/2, g = 2; two Gd per 362.5 g/mol; a Weiss temperature of -14 K
    const Ms = 215.7;
    return Ms * brillouin(3.5, 4.702e-4 * H / (T + 14));
  }
  if (sample === 'afm') {
    const TN = 30, C = 0.012, theta = 60;
    const chiN = C / (TN + theta);
    const chi = T >= TN ? C / (T + theta) : chiN * (2 / 3 + (T / TN) ** 2 / 3);
    return chi * H;
  }
  // ferrimagnet
  const Tc = 150, Ms0 = 30;
  const Ms = T < Tc ? Ms0 * Math.sqrt(1 - (T / Tc) ** 2) : 0;
  const tail = 0.02 * H / (Math.abs(T - Tc) + 10);
  if (branch === 'zfc' || branch === 'fc') {
    const fc = Ms * H / (H + 600) + tail;
    if (branch === 'fc') return fc;
    // cooled in (nearly) zero field the domains are frozen at random; a stray cooling field aligns some of them
    let lo = 0.2 + 0.8 * (1 - Math.exp(-H / 3000));
    lo += (1 - lo) * hCool / (hCool + 40);
    const g = lo + (1 - lo) * Math.min(1, T / (0.85 * Tc)) ** 2;
    return fc * g;
  }
  if (T >= Tc) return tail;
  const Hc = 900 * (1 - T / Tc), Hw = 1500;
  const shift = branch === 'down' ? Hc : branch === 'up' ? -Hc : 0;
  return Ms * Math.tanh((H + shift) / Hw) + 2e-5 * H;
}

// What the choices do, as numbers.
export function effects(c) {
  const e = { scale: 1, noise: 1, jumps: false, steel: 0, o2: 0, bg: -3e-9, lag: 0, hCool: 0, lost: false };
  if (c.tools === 'steel') e.steel = 6e-4;                         // emu of ferromagnetic dust, saturating by ~2 kOe
  if (c.route === 'capsule' && c.pack === 'loose') { e.noise *= 8; e.jumps = true; }
  if (c.route === 'paddle') {
    if (c.fix === 'blob') e.bg = -6e-8;                            // emu/Oe of extra varnish and tape
    if (c.fix === 'grease') e.lost = true;                         // lets go on cooling
  }
  if (c.position === '40') { e.scale *= c.centre === 'scan' ? 0.55 : 0.25; e.noise *= 3; }
  else if (c.centre === 'skip') e.scale *= 0.86;
  if (c.purge === 'skip') e.o2 = 5e-4;
  if (Number(c.rate) >= 10) e.lag = 3;
  if (c.zero === 'lin') e.hCool = 25;
  return e;
}

function seedOf(c) {
  const str = ['sample', 'route', 'tools', 'pack', 'fix', 'position', 'purge', 'centre', 'meas', 'field', 'rate', 'zero', 'temp'].map((k) => c[k]).join('|');
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function simulate(c) {
  const e = effects(c);
  const rand = rng(seedOf(c));
  const mt = c.meas === 'mt';
  const H0 = Number(c.field), T0 = Number(c.temp);
  let slip = 1;
  // the moment the instrument reports (emu) for a true temperature, field and branch
  const measure = (T, H, branch, cold) => {
    let m = e.lost && cold ? 0 : magnetisation(c.sample, T, H, branch, e.hCool) * MASS;
    m *= e.scale;
    if (e.jumps && rand() < 0.04) slip *= 1 + 0.12 * (rand() - 0.5);   // loose grains shift and turn
    m *= slip;
    m += e.steel * Math.tanh(H / 1500);
    m += e.bg * H;
    if (cold) m += e.o2 * (H / 1000) * Math.exp(-0.5 * ((T - 50) / 7) ** 2);
    m += (1.5e-6 + 0.002 * Math.abs(m)) * e.noise * rand.normal();
    return m;
  };
  const series = [];
  if (mt) {
    const n = 150;
    const zx = [], zy = [], fx = [], fy = [];
    for (let i = 0; i < n; i++) {
      const T = 2 + (298 * i) / (n - 1);
      zx.push(T);
      zy.push(measure(Math.max(1.8, T - e.lag), H0, 'zfc', true));     // warming: the sample lags below the thermometer
    }
    for (let i = n - 1; i >= 0; i--) {
      const T = 2 + (298 * i) / (n - 1);
      fx.push(T);
      fy.push(measure(T + e.lag, H0, 'fc', true));                     // cooling: it lags above
    }
    series.push({ name: 'ZFC (warming)', color: '#42B8FF', x: zx, y: zy }, { name: 'FC (cooling)', color: '#42B8FF', x: fx, y: fy });
  } else {
    const cold = T0 < 100, max = 70000, n = 60;
    const x = [], y = [];
    const leg = (a, b, branch, pts) => { for (let i = 0; i < pts; i++) { const H = a + (b - a) * i / (pts - 1); x.push(H / 1000); y.push(measure(T0, H, branch, cold)); } };
    leg(0, max, 'virgin', n / 2);
    leg(max, -max, 'down', n * 1.5);
    leg(-max, max, 'up', n * 1.5);
    series.push({ name: `M(H) at ${T0} K`, color: '#42B8FF', x, y });
  }
  const perGram = c.weigh === 'yes';
  if (perGram) for (const s of series) s.y = s.y.map((v) => v / MASS);
  return { series, perGram, effects: e, mt };
}

export function estimate(c) {
  if (c.meas === 'mt') {
    const h = (2 * 298 / Number(c.rate) + 60) / 60;
    return `Zero-field cool, then measure warming and cooling at ${Number(c.field).toLocaleString('en-GB')} Oe. On the real instrument: about ${h.toFixed(1)} h.`;
  }
  return `A full loop to ±7 T at ${c.temp} K. On the real instrument: about 2–3 h.`;
}

export function run(c) {
  const sim = simulate(c);
  return {
    secs: 13,
    pose: 'cutaway',
    data: {
      title: 'MultiVu · ' + SAMPLES[c.sample].name, chip: 'Simulated',
      xLabel: sim.mt ? 'Temperature (K)' : 'Field (kOe)',
      yLabel: sim.perGram ? 'M (emu/g)' : 'Moment (emu): mass not recorded',
      series: sim.series,
    },
    shake: [{ part: 'rod', prop: 'y', amp: 0.012, hz: 2.2 }],
  };
}

export function assess(c) {
  const e = effects(c);
  const out = [];
  const add = (ok, title, text) => out.push({ ok, title, text });
  const weak = c.sample === 'afm';

  if (c.tools === 'good') add(true, 'Non-magnetic tools', 'Nothing ferromagnetic went near the sample.');
  else add(false, 'Ferromagnetic contamination', 'Steel tools leave iron-rich dust on the sample. It adds a moment that saturates by a couple of kOe and barely changes with temperature: a kink through zero field in M(H) and an offset in M(T)' + (weak ? ', a large fraction of this weak sample\u2019s signal.' : '. On a weak sample it would dominate.'));

  if (c.weigh === 'yes') add(true, 'Mass recorded', 'With 20.00 mg noted, the moment becomes emu per gram and, from the formula mass, per mole.');
  else add(false, 'No mass, no magnetisation', 'The instrument measures a moment in emu. Without the mass it cannot be turned into a susceptibility or a moment per formula unit, and the sample is now inside a capsule or under varnish. Weigh first, always.');

  if (c.route === 'capsule') {
    if (c.pack === 'tight') add(true, 'Powder held still', 'Pressed down under the lid, the grains cannot move when the field changes.');
    else add(false, 'Loose powder', 'Grains free to shift and turn in the field give sudden steps and noise, worst on field sweeps. Pack the capsule so nothing can move.');
  } else {
    if (c.fix === 'dab') add(true, 'A thin dab of varnish', 'Holds at 2 K and adds almost nothing to the signal.');
    if (c.fix === 'blob') add(!weak, 'A lot of varnish and tape', 'It will hold, but everything on the holder is measured too: a diamagnetic slope added to M(H). ' + (weak ? 'For this weak sample it matters; measure the bare holder or use less.' : 'For a strong sample it hardly shows; for a weak one, measure the bare holder or use less.'));
    if (c.fix === 'grease') add(false, 'The sample fell off', 'Vacuum grease alone lets go as it contracts on cooling. Everything measured cold is just the empty holder, and the sample is now at the bottom of the chamber: tell the instrument\u2019s owner before anyone else loads.');
  }

  if (c.position === '66') add(true, 'Mounted at 66 mm', 'Inside the window the transport can reach, so the sample can be centred in the coils.');
  else add(false, 'Mounted in the wrong place', 'The sample must be 66 ± 3 mm from the end of the holder. At 40 mm the transport cannot bring it to the middle of the coils: the fit is poor and the moment reads far too low.');

  if (c.purge === 'full') add(true, 'Chamber purged', 'Air was pumped out and replaced with clean helium before cooling.');
  else add(false, 'Air left in the chamber', 'Oxygen condenses on the sample and holder and is strongly magnetic: the bump near 50 K in M(T) is solid oxygen, not your sample. Water ice can also jam the rod. Always let the purge finish.');

  if (c.centre === 'scan') add(c.position === '66', 'Centred with a scan', c.position === '66' ? 'A clean, symmetric response in a small field put the sample exactly in the middle of the coils.' : 'The scan was right to try, but it could not find a good centre with the sample mounted where it was.');
  else add(false, 'Not centred', 'A millimetre or two off centre costs several per cent of the moment, and the rod shortens as it cools. Run the centring scan every time.');

  if (c.meas === 'mt') {
    if (Number(c.rate) >= 10) add(false, 'Swept too fast', 'At 10 K/min the sample lags the thermometer by a few kelvin, in opposite directions on warming and cooling: the two curves separate at every sharp feature even where nothing is irreversible. Sweep slowly, or settle at each point.');
    else add(true, 'Slow sweep', 'At 2 K/min the sample keeps up with the thermometer.');
    if (c.zero === 'lin' && Number(c.field) <= 100) add(false, 'Not really zero-field cooled', 'After high fields a superconducting magnet holds tens of oersted of trapped flux. Set to zero linearly, the “zero-field” cool happened in a field comparable to the measuring field' + (c.sample === 'ferri' ? ': the ZFC curve sits well above where it should.' : '. For a sample with history dependence the ZFC curve would be wrong.') + ' Oscillate the field to zero (or reset the magnet) first.');
    else if (c.zero === 'lin') add(true, 'Trapped flux small against the field', 'The remanent field of a few tens of oersted is negligible against the measuring field here. At 100 Oe it would not be.');
    else add(true, 'Field oscillated to zero', 'The trapped flux was removed before the zero-field cool.');
  } else if (Number(c.temp) > 100 && c.sample !== 'para') {
    add(true, 'Loop above the ordering temperature', 'At 300 K this sample is a paramagnet: a straight line through the origin. That is correct, but the interesting loop is at low temperature.');
  }
  return out;
}
