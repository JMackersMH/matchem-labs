// Rotary evaporation from the reader's choices. Boiling point against pressure is the Clausius–Clapeyron equation
// with each solvent's normal boiling point and a mean heat of vaporisation; it reproduces the usual solvent-table
// figures (ethyl acetate 240 mbar and water 72 mbar for 40 °C) to within a degree or two. Rates and the thresholds
// for bumping are illustrative. Pure.
export const SOLVENTS = {
  etoac: { name: 'Ethyl acetate', tb: 77.1, dh: 34000, table: 240 },
  water: { name: 'Water', tb: 100, dh: 43000, table: 72 },
  dcm: { name: 'Dichloromethane', tb: 39.6, dh: 29000, table: 850 },
};

export function boilingPoint(solvent, mbar) {
  const s = SOLVENTS[solvent];
  return 1 / (1 / (s.tb + 273.15) - 8.314 * Math.log(mbar / 1013) / s.dh) - 273.15;
}

export function effects(c) {
  const e = {};
  e.bp = boilingPoint(c.route, Number(c.pressure));
  e.bath = Number(c.bath);
  e.dT = e.bath - e.bp;
  e.cool = c.cool === 'on' ? 5 : 22;
  e.escapes = e.dT > 0 && e.bp < e.cool + 10;                       // vapour too cold for the condenser to catch
  e.volume = c.fill === 'full' ? 190 : 100;
  const spin = { 30: 0.35, 150: 1, 280: 1.1 }[c.rpm] ?? 1;
  e.rate = Math.max(0, e.dT) * 0.45 * spin;                         // mL per minute
  e.bumped = e.dT > 35 || c.order === 'vacFirst' || c.fill === 'full' || Number(c.rpm) === 30 && e.dT > 20;
  e.caught = e.bumped && c.trapB === 'yes';
  e.dropped = c.clip === 'no';
  e.minutes = e.rate > 0 ? e.volume / e.rate : Infinity;
  return e;
}

export function simulate(c) {
  const e = effects(c), x = [], y = [];
  let v = e.volume;
  for (let t = 0; t <= 40; t += 0.5) {
    x.push(t); y.push(Math.max(0, v));
    v -= e.rate * 0.5 * (v < 15 ? 0.5 + v / 30 : 1);
    if (e.bumped && Math.abs(t - 1) < 0.01) v -= e.volume * 0.2;
  }
  return { x, y, effects: e };
}

export function estimate(c) {
  const e = effects(c), s = SOLVENTS[c.route];
  const bp = e.bp.toFixed(0);
  return `${s.name} boils at ${bp} °C at ${c.pressure} mbar. Bath ${e.bath} °C: ${e.dT > 0 ? Math.round(e.dT) + ' °C above it' : 'below it, so nothing will distil'}.`;
}

export function preview(c) { const s = simulate(c); return { title: 'Solvent left in the flask', chip: 'Predicted', xLabel: 'Time (min)', yLabel: 'Volume (mL)', yFloor: 0, series: [{ x: s.x, y: s.y, color: '#85CDFF' }] }; }

export function run(c) {
  const s = simulate(c);
  return {
    secs: 9, pose: effects(c).dT > 0 ? 'collecting' : [],
    events: effects(c).dT > 0 && effects(c).bumped ? [{ at: 0.1, title: 'It bumped', say: effects(c).caught ? 'The solution shot up the neck, into the bump trap.' : 'The solution shot up the neck and through into the condenser.', pose: effects(c).caught ? 'bumpCaught' : 'bumpLost', fx: [{ part: 'head', kind: 'shake', axis: 'x', amp: 0.004, secs: 0.6 }] }] : [],
    data: { title: 'Rotary evaporation · ' + SOLVENTS[c.route].name, chip: 'Simulated', xLabel: 'Time (min)', yLabel: 'Volume in the flask (mL)', yFloor: 0, series: [{ x: s.x, y: s.y, color: '#42B8FF' }] },
    motion: effects(c).dT > 0 ? [{ part: 'recvFill', prop: 'sy', from: 0.05, to: effects(c).escapes ? 0.15 : 1 }] : [],
  };
}

export function outcome(c) {
  const e = effects(c), boils = e.dT > 0;
  return [boils && e.bumped ? (e.caught ? 'bumpCaught' : 'bumpLost') : null, e.dropped ? 'dropped' : null].filter(Boolean);
}

export function assess(c) {
  const e = effects(c), s = SOLVENTS[c.route], out = [];
  const add = (ok, title, text) => out.push({ ok, title, text });
  if (c.fill === 'half') add(true, 'Flask half full or less', 'Room for the liquid to spread as a film and for the odd bubble.');
  else add(false, 'Flask overfilled', 'A flask more than half full, turning at an angle, has its liquid at the neck. The first bubbles carry it over. Use a bigger flask or do it in portions.');
  if (c.trapB === 'yes') add(true, 'Bump trap fitted', e.bumped ? 'It bumped, and the trap caught it: rinse it back into your flask.' : 'Not needed this time. It will be.');
  else add(!e.bumped, 'No bump trap', e.bumped ? 'It bumped, straight up the vapour duct into the condenser. That part of your product is in the receiving flask with the waste solvent, and the instrument needs cleaning.' : 'Nothing bumped this time, so nothing was lost. Fit one anyway: it is also what keeps other people\u2019s residues out of your flask.');
  if (c.clip === 'yes') add(true, 'Joint clipped', 'The flask stayed on when the vacuum was released.');
  else add(false, 'Flask in the bath', 'With no clip, the only thing holding the flask on is the vacuum. When it was released the flask slid off the joint into the water.');
  if (c.cool === 'on') add(true, 'Coolant flowing', 'Started first, so the coil was cold before any vapour reached it.');
  else add(false, 'Condenser not cooled', 'A warm coil condenses nothing. The vapour goes through the pump and out of its exhaust: into the extract if you are lucky, into the room if not.');
  if (c.order === 'spinFirst') add(true, 'Rotation, then vacuum, then the bath', 'Turning before the pressure falls, at pressure before it is warmed: the solution never sat still and superheated.');
  else add(false, 'Vacuum on a still, warm flask', 'A still liquid lowered into the bath and then put under vacuum superheats and boils all at once.');
  if (e.dT <= 0) add(false, 'Nothing distilled', `At ${c.pressure} mbar ${s.name.toLowerCase()} boils at ${e.bp.toFixed(0)} °C, above the bath at ${e.bath} °C. Lower the pressure: about ${s.table === 850 ? 'atmospheric will do for this one with a 60 °C bath' : s.table + ' mbar for a 40 °C boiling point'}.`);
  else if (e.escapes) add(false, 'Solvent pulled through the condenser', `At ${c.pressure} mbar it boils at ${e.bp.toFixed(0)} °C, colder than the condenser can condense. It evaporated, and went through the pump. Too much vacuum is as wrong as too little.`);
  else if (e.dT > 35) add(false, 'Far too much vacuum for the bath', `Boiling point ${e.bp.toFixed(0)} °C in a ${e.bath} °C bath: ${Math.round(e.dT)} °C of superheat. It boiled violently.`);
  else add(Math.abs(e.dT - 20) <= 8, `Boiling at ${e.bp.toFixed(0)} °C in a ${e.bath} °C bath`, Math.abs(e.dT - 20) <= 8 ? 'About 20 °C between bath and vapour, and 20 °C or more between vapour and coolant: the rule of thumb for a steady distillation.' : e.dT < 12 ? 'It works, slowly. A gap of about 20 °C between bath and boiling point is the usual aim.' : 'Fast, and close to bumping. A gap of about 20 °C is the usual aim.');
  if (Number(c.rpm) === 30) add(false, 'Turning too slowly', 'At a crawl the film is thin and patchy and the pool of liquid sits still: slow evaporation and more bumping.');
  else if (Number(c.rpm) === 280) add(true, 'Fast rotation', 'A good film. Faster than this and the liquid just rides round with the glass.');
  else add(true, 'Moderate rotation', 'A steady film over the whole wetted wall.');
  if (c.stop === 'proper') add(true, 'Stopped in order', 'Flask lifted out of the bath, rotation stopped, vacuum released, then the flask taken off with a hand under it.');
  else add(false, 'Stopped out of order', 'Lift, stop, vent, then remove. Twisting a flask off a joint that is still under vacuum either does not work or works suddenly: air rushes in through your product and the flask comes away in your hand, or does not stay there.');
  const lost = e.dropped || (e.bumped && !e.caught);
  if (e.dT > 0 && !e.escapes) add(!lost && e.minutes < 40, lost ? 'Product lost' : e.minutes < 40 ? `Dry in about ${Math.max(1, Math.round(e.minutes))} min` : 'Still not dry after 40 min', lost ? 'Some or all of it is somewhere other than your flask.' : e.minutes < 40 ? 'Solvent in the receiver, product in the flask.' : 'The conditions are too gentle.');
  return out;
}
