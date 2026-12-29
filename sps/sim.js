// A spark plasma sintering run from the reader's choices: the temperature programme and a densification curve
// (first-order approach to full density, thermally activated, proportional to pressure), plus the ways a run goes
// wrong: overpressure, melting, a pyrometer looking at the wrong thing, graphite burning in a poor vacuum, a pellet
// cracked on cooling. The numbers are illustrative, chosen to behave like a typical oxide and a low-melting
// telluride. Pure.
export const SAMPLES = {
  oxide: { name: 'An oxide ceramic', ts: 1200, melt: 9999, reduce: 1400, brittle: true },
  telluride: { name: 'A telluride thermoelectric', ts: 420, melt: 585, reduce: 9999, brittle: false },
};
export const DIES = { d10: 10, d20: 20 };   // punch diameter, mm

export function pressure(c) {
  const d = DIES[c.route] || 10;
  return Number(c.force) * 1000 / (Math.PI * d * d / 4);   // kN over mm2 = GPa; x1000 = MPa
}

export function effects(c) {
  const s = SAMPLES[c.sample];
  const P = pressure(c), set = Number(c.temp), rate = Number(c.rate);
  const e = { P, set };
  e.overshoot = rate >= 400 ? 60 : rate >= 100 ? 10 : 2;
  e.pyroError = c.pyro === 'unchecked' ? 90 : 0;                  // the sample is this much hotter than the reading
  e.trueMax = set + e.overshoot + e.pyroError;
  e.dieBroke = P > 100;
  e.melted = e.trueMax >= s.melt;
  e.reduced = e.trueMax >= s.reduce;
  e.burnt = c.vac === 'rush';
  e.stuck = c.foil === 'bare';
  e.cracked = s.brittle && c.unload === 'hold';
  e.penalty = (c.level === 'tilted' ? 5 : 0) + (c.centre === 'off' ? 3 : 0) + (c.felt === 'no' && set >= 1000 ? 3 : 0);
  return e;
}

export function simulate(c) {
  const s = SAMPLES[c.sample], e = effects(c);
  const rate = Number(c.rate) / 60, dwell = Number(c.dwell) * 60, set = e.set;
  const tRamp = (set - 25) / rate, tCool = (set - 25) / 2.5, total = tRamp + dwell + tCool;
  const n = 400, dt = total / n;
  const t = [], T = [], rho = [];
  let r = 0.55, broke = false;
  for (let i = 0; i <= n; i++) {
    const time = i * dt;
    let temp;
    if (time < tRamp) temp = 25 + rate * time;
    else if (time < tRamp + dwell) temp = set + e.overshoot * Math.exp(-(time - tRamp) / 40);
    else temp = Math.max(25, set - 2.5 * (time - tRamp - dwell));
    const trueT = temp + (temp > 400 ? e.pyroError : 0);
    if (e.dieBroke && time > 20) broke = true;
    if (!broke) {
      const theta = (trueT + 273) / (s.ts + 273);
      const k = 0.009 * Math.exp(12 * (theta - 1)) * Math.max(e.P, 1) / 50;
      r += k * (1 - r) * dt;
      if (trueT >= s.melt) r = Math.min(1, r + 0.02);
    }
    t.push(time / 60);
    T.push(temp);
    rho.push(Math.min(r, 1));
  }
  const final = Math.max(0.5, Math.min(0.999, r) - e.penalty / 100);
  return { t, T, rho, final, effects: e, minutes: total / 60 };
}

export function estimate(c) {
  const sim = simulate(c);
  return `${c.force} kN on a ${DIES[c.route]} mm punch is ${pressure(c).toFixed(0)} MPa. The run takes about ${Math.round(sim.minutes)} min, most of it cooling.`;
}

export function run(c) {
  const sim = simulate(c);
  const top = Math.max(...sim.T);
  return {
    secs: 12, pose: 'hot', events: events(c),
    data: {
      title: 'SPS · ' + SAMPLES[c.sample].name, chip: 'Simulated', xLabel: 'Time (min)', yLabel: 'Temperature (°C)', yFloor: 0,
      series: [{ name: 'Pyrometer temperature', color: '#A08A5C', x: sim.t, y: sim.T }, { name: 'Relative density (top of axis = 100 %)', color: '#42B8FF', x: sim.t, y: sim.rho.map((v) => v * top) }],
    },
    motion: [{ part: 'ramUp', prop: 'y', from: 1.2 + 0.347, to: 1.2 + 0.341 }],
  };
}

const smoke = [0, 1, 2].map((i) => ({ part: 'smoke' + i, kind: 'puff', from: i * 0.15, by: [(i - 1) * 0.04, 0.16, 0.02], grow: 2.2, secs: 2.4 }));
function events(c) {
  const e = effects(c), ev = [];
  if (e.dieBroke) ev.push({ at: 0.05, title: 'Crack', say: `The die has split: ${e.P.toFixed(0)} MPa is more than graphite takes.`, pose: 'broke', fx: [{ part: 'dieIn', kind: 'shake', axis: 'x', amp: 0.006, secs: 0.5 }] });
  if (e.burnt) ev.push({ at: 0.25, title: 'Smoke in the chamber', say: 'The graphite is burning in what is left of the air.', fx: smoke });
  if (e.melted && !e.dieBroke) ev.push({ at: 0.45, title: 'The sample has melted', say: 'Liquid is squeezing out past the punches.', pose: 'melted' });
  return ev;
}
// what is left to see when the chamber is opened
export function outcome(c) {
  const e = effects(c);
  return [e.dieBroke ? 'broke' : null, e.melted && !e.dieBroke ? 'melted' : null].filter(Boolean);
}

export function assess(c) {
  const s = SAMPLES[c.sample], sim = simulate(c), e = sim.effects, out = [];
  const add = (ok, title, text) => out.push({ ok, title, text });
  if (c.foil === 'lined') add(true, 'Die lined with graphite foil', 'The sample comes out as a pellet wrapped in foil, which grinds off, and the bore is undamaged.');
  else add(false, 'No foil', 'Hot powder under pressure bonds to bare graphite. The pellet has to be broken out and the bore is scored: a die that cost more than the sample is scrap.');
  if (c.level === 'level') add(true, 'Level and pre-pressed', 'An even bed gives an even current and an even density.');
  else add(false, 'Uneven powder bed', 'Poured in and left sloping, the bed is thicker on one side: the punch tilts, the pellet is wedge-shaped and one side is less dense.');
  if (c.felt === 'yes') add(true, 'Felt sleeve on', 'The die wall stays close to the temperature of the middle.');
  else add(e.set < 1000, 'No felt', e.set < 1000 ? 'Below about 1000 °C the die radiates little, so it matters less.' : 'A bare die at this temperature glows its heat away from the outside: the rim of the pellet is cooler and less dense than its centre.');
  if (c.centre === 'centred') add(true, 'Stack centred', 'Current and force go straight down the axis.');
  else add(false, 'Stack off-centre', 'An off-axis die carries the current unevenly (a hot side and a cold side) and loads the punches in bending, which is how they snap.');
  if (c.pyro === 'aligned') add(true, 'Pyrometer on target', 'It is reading the graphite next to the sample.');
  else add(false, 'Pyrometer not checked', `Looking past the target it sees cooler graphite, so the controller kept adding power: the sample ran about ${e.pyroError} °C hotter than the number on the screen.`);
  if (c.vac === 'wait') add(true, 'Pumped down first', 'A few pascals before any heat: the graphite and the sample are protected.');
  else add(false, 'Heated in a poor vacuum', 'Graphite starts to burn in air above about 400 °C. The die and felt are eroded, and the sample was heated in what was left of the air.');
  if (e.dieBroke) add(false, `Die fractured at ${e.P.toFixed(0)} MPa`, `Ordinary graphite tooling is good for about 100 MPa. ${c.force} kN on a ${DIES[c.route]} mm punch is ${e.P.toFixed(0)} MPa: the die split as the load came on and the run stopped. Always convert force to pressure for the die you are using.`);
  else if (e.P < 20) add(false, `Only ${e.P.toFixed(0)} MPa`, 'Too little pressure: contact is poor, the current arcs, and densification is slow. 30–80 MPa is the usual range for graphite.');
  else add(true, `${e.P.toFixed(0)} MPa`, 'Within what graphite tooling takes, and enough to drive densification.');
  if (e.melted) add(false, 'The sample melted', `It reached about ${Math.round(e.trueMax)} °C and melts at ${s.melt} °C. Liquid squeezes out past the punches, welds the tooling together and can short the die. Stay well below the melting point, and remember the overshoot.`);
  else if (e.reduced) add(false, 'Reduced by the graphite', 'Very hot oxide in contact with carbon under vacuum loses oxygen: the pellet is dark, conducting and off-stoichiometry right through. Sinter cooler, or expect a long anneal in air.');
  if (Number(c.rate) >= 400) add(false, 'Heated too fast', `At 400 °C/min the controller overshot by about ${e.overshoot} °C and the centre and rim were never at the same temperature. 50–100 °C/min is already fast.`);
  if (e.cracked) add(false, 'Cracked on cooling', 'Holding full load while a brittle ceramic cools and shrinks inside a die that shrinks differently puts it in tension. Release the load at the end of the dwell.');
  else if (c.unload === 'release') add(true, 'Load released before cooling', 'The pellet cools free of stress.');
  if (!e.dieBroke && !e.melted) {
    const pct = (sim.final * 100).toFixed(0);
    add(sim.final >= 0.95, `${pct} % dense`, sim.final >= 0.95 ? 'Close to full density. Measure it (Archimedes) after grinding off the foil, and anneal oxides in air to put back the oxygen and burn off carbon.' : 'Still porous. A higher temperature, more pressure or a longer dwell would close it up: watch where the density curve flattens.');
  }
  return out;
}
