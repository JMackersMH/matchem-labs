// What a Schlenk line does to the air in a flask, a cannula transfer, and the pump-down of an ampoule, from the
// reader's choices. The arithmetic is ideal-gas dilution: each evacuate/refill cycle leaves the fraction
// p(vacuum)/p(atmosphere) of what was there. Pressures, rates and thresholds are typical, not measured. Pure.
const BASE = { 0.2: 20, 2: 0.5, 10: 0.05 };   // mbar reached in a flask after pumping for this many minutes

export function effects(c) {
  const e = { route: c.route };
  e.lox = c.trap === 'ln2First';
  e.suckback = c.flow === 'none' || c.refill === 'fast';
  e.pv = BASE[c.pumpMin] ?? 0.5;
  e.cycles = Math.max(0, Number(c.cycles) || 0);
  let o2 = 209000 * (e.pv / 1013) ** e.cycles;          // ppm of oxygen left after the cycles
  e.afterCycles = o2;
  if (e.suckback) o2 += 3000;                           // air drawn back through the bubbler
  if (c.add === 'open') o2 += 20000;
  e.o2 = Math.max(o2, 5);                               // the gas itself is about 5 ppm
  e.lostPowder = c.open === 'fast';
  e.good = e.o2 < 100;
  return e;
}

function reaction(c) {
  const e = effects(c), x = [0], y = [Math.log10(209000)];
  let o2 = 209000;
  for (let i = 1; i <= e.cycles; i++) {
    x.push(i - 0.5); y.push(Math.log10(Math.max(o2 * e.pv / 1013, 0.01)));     // under vacuum: the same mixture, less of it
    o2 = o2 * e.pv / 1013;
    x.push(i); y.push(Math.log10(Math.max(o2, 5)));
  }
  x.push(e.cycles + 1); y.push(Math.log10(e.o2));
  return { e, data: { title: 'Oxygen left in the flask', chip: 'Calculated', xLabel: 'Evacuate / refill cycle (last point: after adding solvent)', yLabel: 'log₁₀ O₂ (ppm)', series: [{ x, y, color: '#42B8FF' }] } };
}

function cannula(c) {
  const e = effects(c), x = [], y = [];
  const flows = c.drive === 'bleed', vac = c.drive === 'vacuum';
  e.transferred = flows ? 50 : vac ? 38 : 2;
  e.airIn = c.purgeC === 'no' || vac;
  e.popped = c.drive === 'closed';
  e.drips = c.stop === 'pull';
  for (let t = 0; t <= 120; t += 2) {
    let v;
    if (flows) v = Math.min(50, 50 * (1 - Math.exp(-t / 28)) * 1.02);
    else if (vac) v = Math.min(38, 0.9 * t) + (t > 20 ? 1.5 * Math.sin(t / 3) : 0);     // fast, then boiling and spluttering
    else v = 2 * (1 - Math.exp(-t / 5));
    x.push(t); y.push(Math.max(0, v));
  }
  return { e, data: { title: 'Solvent in the receiving flask', chip: 'Simulated', xLabel: 'Time (s)', yLabel: 'Volume (mL)', yFloor: 0, series: [{ x, y, color: '#42B8FF' }] } };
}

function ampoule(c) {
  const e = effects(c), x = [], y = [];
  const mins = Number(c.pumpMin) || 2;
  const total = Math.max(mins, 0.2);
  const dirty = c.neck === 'pour', leak = dirty ? 0.03 : 0;
  let p = 1013;
  const ult = 0.02 + leak + (c.trap === 'ln2First' ? 0 : 0);
  for (let i = 0; i <= 100; i++) {
    const t = total * i / 100;
    p = ult + (1013 - ult) * Math.exp(-t / 0.12) + 2 * Math.exp(-t / 2.5);              // gas, then water coming off the walls and powder
    x.push(t); y.push(Math.log10(p));
  }
  e.sealP = p;
  e.o2 = 209000 * (p / 1013) * (e.cycles > 0 ? (0.5 / 1013) ** Math.min(e.cycles, 3) * 1e3 : 1);
  e.o2 = Math.min(209000 * p / 1013, Math.max(e.o2, 0.001));
  e.sealOk = c.seal === 'even' && !dirty;
  e.pinhole = c.seal === 'spot';
  return { e, data: { title: 'Pressure in the tube', chip: 'Simulated', xLabel: 'Pumping time (min)', yLabel: 'log₁₀ pressure (mbar)', series: [{ x, y, color: '#8A6FB5' }] } };
}

// freeze-pump-thaw: each cycle removes the gas that was in the headspace and what came out of solution on thawing
function fpt(c) {
  const e = effects(c), n = Math.max(1, Number(c.fptCycles) || 1);
  let k = 0.08;                                          // fraction of dissolved gas left by one good cycle
  if (c.frozen === 'part') k = 0.35;                     // pumping on a liquid: less gas out, solvent into the trap
  if (c.thaw === 'gas') k = 0.9;                         // thawed under nitrogen: the gas goes straight back in
  if (c.thaw === 'vac') k = 0.05;
  e.left = k ** n;
  e.solventLost = (c.frozen === 'part' ? 0.15 : 0) + (c.thaw === 'vac' ? 0.4 : 0);
  e.shatterRisk = c.fill === 'full' || c.thaw === 'hot';
  e.condensed = c.freezeTap === 'open';
  e.degassed = e.left < 0.002;
  const x = [0], y = [2];
  for (let i = 1; i <= n; i++) { x.push(i); y.push(2 + Math.log10(k ** i)); }
  return { e, data: { title: 'Dissolved gas left in the solvent', chip: 'Calculated', xLabel: 'Freeze–pump–thaw cycle', yLabel: 'log₁₀ (% of the gas you started with)', series: [{ x, y, color: '#42B8FF' }] } };
}

// stripping solvent into the trap
function strip(c) {
  const e = effects(c), x = [], y = [];
  const tau = c.warm === 'water' ? 5 : c.warm === 'gun' ? 2 : 22;       // minutes; with no warmth the flask ices up
  e.bumped = c.stirS === 'off' || c.open === 'fast' || c.warm === 'gun';
  e.lost = e.bumped ? (c.open === 'fast' ? 0.35 : 0.2) : 0;
  e.minutes = tau * 4;
  e.dry = c.warm !== 'none';
  for (let t = 0; t <= 30; t += 0.5) { x.push(t); y.push(20 * Math.exp(-t / tau) * (e.bumped && t > 1 ? 0.8 : 1)); }
  return { e, data: { title: 'Solvent left in the flask', chip: 'Simulated', xLabel: 'Time (min)', yLabel: 'Volume (mL)', yFloor: 0, series: [{ x, y, color: '#42B8FF' }] } };
}

// opening a flask against a flow of gas to add a solid
function counter(c) {
  const e = effects(c);
  const inAir = c.flowUp === 'up' ? 400 : 12000;                         // ppm O2 let in while the neck is open
  const extra = c.how === 'spatula' ? 2.5 : 1;                           // a slow job, and grease on the solid
  const after = Math.max(5, inAir * extra * (c.then === 'purge' ? (0.5 / 1013) ** 3 : 1));
  e.o2 = after; e.good = after < 100; e.greasy = c.how === 'spatula';
  const x = [0, 1, 2], y = [Math.log10(5), Math.log10(inAir * extra), Math.log10(after)];
  return { e, data: { title: 'Oxygen in the flask', chip: 'Calculated', xLabel: '0 under nitrogen · 1 neck open · 2 afterwards', yLabel: 'log₁₀ O₂ (ppm)', series: [{ x, y, color: '#42B8FF' }] } };
}

const BY = { cannula, ampoule, fpt, strip, counter };
const of = (c) => (BY[c.route] || reaction)(c);
export const detail = (c) => of(c).e;   // what happened on this route, in numbers

export function preview(c) { return of(c).data; }

export function estimate(c) {
  const e = effects(c);
  if (c.route === 'ampoule') return `Pumping for ${c.pumpMin} min reaches about ${ampoule(c).e.sealP.toFixed(2)} mbar.`;
  if (c.route === 'fpt') { const l = fpt(c).e.left * 100; return `After ${c.fptCycles} cycle${Number(c.fptCycles) === 1 ? '' : 's'}: about ${l >= 0.01 ? l.toPrecision(2) : '< 0.01'} % of the dissolved gas is left.`; }
  if (c.route === 'strip') return `About ${Math.round(strip(c).e.minutes)} min to dryness.`;
  if (c.route === 'counter' || c.route === 'cannula') return '';
  const ppm = e.afterCycles;
  return `Each cycle keeps ${(e.pv / 1013 * 100).toPrecision(2)} % of the air: after ${e.cycles} cycle${e.cycles === 1 ? '' : 's'}, about ${ppm >= 1 ? ppm.toPrecision(2) : '< 1'} ppm O₂ (the gas itself carries about 5).`;
}

export function run(c) {
  const r = of(c);
  const out = { secs: c.route === 'reaction' ? 8 : 9, data: r.data };
  if (c.route === 'reaction') { out.pose = r.e.good ? 'liquid:good' : 'liquid:bad'; out.spin = [{ part: 'stirBar', prop: 'ry', rps: 3 }]; }
  if (c.route === 'cannula') out.pose = 'liquid:good';
  if (c.route === 'ampoule') out.pose = 'flameOn';
  if (c.route === 'fpt') out.pose = 'thawing';
  if (c.route === 'strip') { out.pose = 'stripped'; out.spin = [{ part: 'stirBar', prop: 'ry', rps: c.stirS === 'off' ? 0 : 3 }]; }
  if (c.route === 'counter') out.pose = 'stopperOn';
  if (c.route === 'strip' && r.e.bumped) out.events = [{ at: 0.08, title: 'It bumped', say: 'The solution boiled up the neck and into the hose.', pose: 'bumpedUp', fx: [{ part: 'flask', kind: 'shake', axis: 'x', amp: 0.004, secs: 0.6 }] }];
  if (c.route === 'ampoule' && c.seal === 'spot') out.events = [{ at: 0.6, title: 'A hiss', say: 'The soft spot has been sucked in: there is a hole in the tube.' }];
  return out;
}

function common(c, e, add) {
  if (c.trap === 'pumpFirst') add(true, 'Trap cooled under vacuum', 'Pump on and line closed first, then the dewar raised. There was never air in a cold trap.');
  else add(false, 'Liquid oxygen hazard', 'A trap in liquid nitrogen that is open to air condenses liquid oxygen, pale blue, at −183 °C. With grease or solvent it is a contact explosive, and it boils to a thousand times its volume when the trap warms. If you ever see blue liquid in a trap: sash down, leave the pump running and the dewar on, clear the lab and get help. Never cool a trap that is not under vacuum.');
  if (c.flow === 'steady') add(true, 'A bubble or two a second', 'Enough to show the line is above atmospheric pressure, with gas in hand for refilling a flask.');
  else if (c.flow === 'fast') add(false, 'Gas roaring through the bubbler', 'It empties the cylinder, splashes oil out, and tells you nothing more. A bubble or two a second is the working rate; turn it up only while refilling.');
  else add(false, 'No flow through the bubbler', 'With no gas flowing, refilling an evacuated flask pulls the line below atmospheric pressure and sucks oil, and then air, back through the bubbler into the manifold.');
}
function shutdown(c, add) {
  if (c.shutdown === 'vent') add(true, 'Shut down in order', 'Vessels isolated, dewar lowered, line let up to nitrogen, pump off, trap emptied into solvent waste once it has thawed in the hood.');
  else add(false, 'Pump off with the trap still cold', 'A trap left in liquid nitrogen with the pump off cryopumps whatever leaks in, air included; and a cold trap full of frozen solvent that is closed off and then warms is a sealed vessel building pressure. Lower the dewar and vent the line whenever the pump stops.');
}

// what is left to see on the line afterwards
export function outcome(c) {
  const r = of(c), out = [];
  if (c.trap === 'ln2First') out.push('trap:ln2First');
  if (c.open === 'fast') out.push(c.route === 'ampoule' ? 'powderInLineD' : 'powderInLine');
  if (c.route === 'strip' && r.e.bumped) out.push('bumpedUp');
  if (c.route === 'ampoule' && c.seal === 'spot') out.push('holed');
  return out;
}

export function assess(c) {
  const r = of(c), e = r.e, out = [];
  const add = (ok, title, text) => out.push({ ok, title, text });
  common(c, e, add);
  if (c.route === 'reaction') {
    if (c.open === 'slow') add(true, 'Tap opened slowly to vacuum', 'The powder stayed in the flask.');
    else add(false, 'Powder in the manifold', 'Opening a flask of fine powder straight to full vacuum lifts it up the hose in the rush of gas. It is now in the tap and the line, and your stoichiometry is a guess.');
    add(e.afterCycles < 50, `${e.cycles} cycle${e.cycles === 1 ? '' : 's'}, ${c.pumpMin} min each`, e.afterCycles < 50 ? `Each cycle left ${(e.pv / 1013 * 100).toPrecision(2)} % of what was there. Three proper cycles take air to parts per billion; what remains is the purity of the gas.` : `That leaves about ${e.afterCycles.toPrecision(2)} ppm of oxygen. One long pump is not the same as three cycles: the dilution multiplies each time, while a single evacuation is limited by the base pressure, the hose and what desorbs from the glass.`);
    if (c.refill === 'slow') add(true, 'Refilled slowly, watching the bubbler', 'The bubbler never stopped, so the line never went below atmospheric pressure.');
    else if (c.refill === 'fast') add(false, 'Refilled too fast', 'Flipping the tap to gas with an evacuated flask behind it takes gas faster than the cylinder supplies it: the bubbler runs backwards and pulls oil and air into the line.');
    if (c.add === 'septum') add(true, 'Solvent added through the septum', 'Under a slight positive pressure of nitrogen, with a flushed syringe: nothing got in.');
    else add(false, 'Stopper out, gas off', 'Opening the neck with no gas flowing out of it lets air fall straight in: about ten per cent of the gas in the flask was air again.');
    add(e.good, e.good ? 'The solution is violet' : 'The solution lost its colour', e.good ? `About ${e.o2 < 10 ? '5' : e.o2.toPrecision(2)} ppm of oxygen in the flask: the indicator complex survived.` : `About ${e.o2.toPrecision(2)} ppm of oxygen was enough to oxidise the indicator complex. Whatever you make in this flask has met air.`);
  } else if (c.route === 'cannula') {
    if (c.purgeC === 'yes') add(true, 'Cannula purged', 'Nitrogen from the solvent flask swept the air out of the needle before its other end went into the receiving flask.');
    else add(false, 'Cannula not purged', 'A cannula is a tube full of air. Pushed straight through both septa, that air is delivered into the receiving flask with the first of the solvent.');
    if (c.drive === 'bleed') add(true, 'Pushed by gas, vented through a bleed needle', 'A little more pressure on the solvent flask than on the receiver, and somewhere for the displaced gas to go. The flow is steady and you stop it by lifting the cannula.');
    else if (c.drive === 'vacuum') add(false, 'Pulled by vacuum', 'It moves, fast, but the solvent boils in the cannula and the receiver, some of it goes into the trap, and a receiver under vacuum pulls air in through every puncture in its septum.');
    else add(false, 'Nowhere for the gas to go', 'With the receiving flask closed, the first few millilitres compress the gas in it and the flow stops. Turn up the pressure to force it and the weakest thing gives: a septum or a stopper leaves the flask.');
    if (c.stop === 'lift') add(true, 'Stopped by lifting the cannula', 'Out of the liquid, gas follows the solvent through and clears the needle. Then the receiver end comes out first.');
    else add(false, 'Pulled out while still full', 'A cannula pulled from the flask with liquid in it drips, or siphons, flammable solvent over the hood, and the open tip is drawing air.');
    add(e.transferred >= 45 && !e.airIn, `${Math.round(e.transferred)} mL transferred${e.airIn ? ', with air' : ''}`, e.transferred >= 45 ? (e.airIn ? 'All of it arrived, but not air-free.' : 'All of it, dry and air-free.') : 'Not what you set out to move.');
  } else if (c.route === 'fpt') {
    if (c.fill === 'half') add(true, 'Flask under half full', 'Room for the solvent to expand and for the gas to collect, and a thin enough layer to freeze and thaw evenly.');
    else add(false, 'Overfilled flask', 'A flask more than half full is the usual one to shatter: the plug of frozen solvent thaws from the outside and the liquid has nowhere to go.');
    if (c.freezeTap === 'closed') add(true, 'Flask closed before freezing', 'Nothing can condense into a closed flask.');
    else add(false, 'Frozen while open to the gas line', 'A flask at −196 °C that is open to the line is a cold trap: it condenses argon or oxygen from the line as a liquid, which becomes a thousand volumes of gas inside a closed flask when it thaws. Close the tap before the flask goes near liquid nitrogen.');
    if (c.frozen === 'full') add(true, 'Frozen solid before pumping', 'A solid has almost no vapour pressure, so the pump removes the gas and leaves the solvent.');
    else add(false, 'Pumped while still partly liquid', 'The liquid boils under vacuum: solvent goes into the trap, the flask bumps, and less of the gas is removed.');
    if (c.thaw === 'closed') add(true, 'Thawed closed, under static vacuum', 'With the tap closed and no gas above it, the dissolved gas bubbles out as the solvent melts. That gas is what the next pump removes.');
    else if (c.thaw === 'gas') add(false, 'Thawed under nitrogen', 'Letting gas back in before thawing puts gas straight back into the solvent. The cycle achieved almost nothing.');
    else if (c.thaw === 'vac') add(false, 'Thawed open to the pump', `Very well degassed, and about ${Math.round(e.solventLost * 100)} % of the solvent is now in the trap.`);
    else add(false, 'Thawed with a heat gun', 'Heating a frozen, closed flask fast melts the outside first and cracks the glass by thermal shock. Let it stand in air, then tepid water.');
    add(e.degassed, `${c.fptCycles} cycle${Number(c.fptCycles) === 1 ? '' : 's'}: ${e.left * 100 >= 0.01 ? (e.left * 100).toPrecision(2) : '< 0.01'} % of the gas left`, e.degassed ? 'Three cycles is the usual minimum; the sign you are done is that no more bubbles appear on thawing.' : 'Not degassed yet. Repeat until no bubbles appear as it thaws: three cycles at least.');
    if (c.backfill === 'yes') add(true, 'Backfilled with nitrogen', 'Left under a slight positive pressure of inert gas, ready to use.');
    else add(false, 'Left under static vacuum', 'A flask under vacuum pulls air in through its tap and septum for as long as it stands. Fill it with nitrogen when you have finished.');
  } else if (c.route === 'strip') {
    if (c.stirS === 'on') add(true, 'Stirring throughout', 'A moving liquid boils smoothly from its surface.');
    else add(false, 'Not stirred', 'A still liquid under vacuum superheats and then boils all at once.');
    if (c.open === 'slow') add(true, 'Vacuum applied gradually', 'Opened a little at a time, backing off whenever it started to foam.');
    else add(false, 'Opened straight to vacuum', 'The solution boiled up the neck and into the hose: about a third of your product is in the manifold.');
    if (c.warm === 'water') add(true, 'Tepid water bath', 'Evaporation cools the flask; a bath at room temperature puts the heat back, and no more.');
    else if (c.warm === 'none') add(false, 'No bath', 'Evaporation chills the flask until it frosts over and the solvent all but stops leaving. It will take most of an hour, and ice on the joints is water waiting to get in.');
    else add(false, 'Heat gun', 'Local heat on a flask under vacuum makes it bump, and cooks whatever has already dried on the wall.');
    if (c.trapS === 'check') add(true, 'Trap checked first', 'Room in the trap, and the dewar topped up: the solvent will end up there and not in the pump oil.');
    else add(false, 'Trap not checked', 'Twenty millilitres of solvent is going into the trap. If it is already half full, or the nitrogen runs low, it goes on into the pump.');
    if (c.endS === 'backfill') add(true, 'Backfilled before disconnecting', 'The dry solid is under nitrogen.');
    else add(false, 'Hose pulled off under vacuum', 'Air rushed into the evacuated flask, through your air-sensitive solid, and blew some of it about.');
    add(!e.bumped && e.dry, e.bumped ? `About ${Math.round(e.lost * 100)} % lost by bumping` : e.dry ? 'A dry solid, all of it' : 'Still wet', e.bumped ? 'What bumped is on the walls, in the hose or in the line.' : e.dry ? 'Solvent in the trap, product in the flask.' : 'Give it warmth and time.');
  } else if (c.route === 'counter') {
    if (c.flowUp === 'up') add(true, 'Gas turned up first', 'A strong flow out of the neck keeps air from falling in while it is open.');
    else add(false, 'Opened at the idling flow', 'A bubble a second is not enough to hold back air at an open neck: about one per cent of oxygen got in.');
    if (c.how === 'funnel') add(true, 'Added through a powder funnel', 'Quick, and the joint stayed clean.');
    else add(false, 'Spatula over a greased joint', 'Slow, so the neck was open for longer, and solid on the grease means a joint that does not seal and grease in the reaction.');
    if (c.then === 'purge') add(true, 'Cycled afterwards', 'Three gentle evacuate/refill cycles put right whatever got in.');
    else add(c.flowUp === 'up' && c.how === 'funnel', 'Carried straight on', c.flowUp === 'up' && c.how === 'funnel' ? 'For many reactions that is good enough; for the most sensitive, cycle the flask again.' : 'Whatever came in while the neck was open is still there.');
    add(e.good, `About ${e.o2 < 10 ? '5' : e.o2.toPrecision(2)} ppm O₂ in the flask`, e.good ? 'As good as the gas.' : 'Not an inert atmosphere any more.');
  } else {
    if (c.neck === 'funnel') add(true, 'Clean neck', 'The powder went to the bottom through a long funnel. The glass where the seal will be is bare.');
    else add(false, 'Powder on the walls', 'Powder left on the glass where you seal ends up inside the seal: it will not fuse cleanly, it leaks or cracks, and what was on it reacts with the quartz or decomposes in the flame.');
    if (c.open === 'slow') add(true, 'Opened slowly to vacuum', 'The powder stayed at the bottom.');
    else add(false, 'Powder lifted up the tube', 'Opening to full vacuum at once fluidises a fine powder: it is now up the walls, in the adapter and in the line.');
    add(e.sealP < 0.1, `Sealed at ${e.sealP.toFixed(2)} mbar`, e.sealP < 0.1 ? 'Low enough that the gas left in is negligible, and the tube will not burst when heated: gas at 1 bar sealed in a tube is at about 4 bar at 900 °C.' : 'Pumped too briefly. The first seconds remove the air; the long tail is water leaving the walls and the powder, and it needs minutes. What is left will react with your sample at temperature.');
    if (c.ppe === 'yes') add(true, 'Ready for the flame', 'Tinted glasses, sash down between you and the work, nothing flammable in the hood.');
    else add(false, 'Flame next to solvent', 'A torch in a hood with a flask of THF is how hood fires start. Clear the hood first. And hot quartz is bright enough in the ultraviolet to burn your eyes.');
    if (c.seal === 'even') add(!(c.neck === 'pour'), c.neck === 'pour' ? 'Seal is doubtful' : 'A sound seal', c.neck === 'pour' ? 'Heated evenly, but through a layer of powder.' : 'Heated all round until the wall thickened and collapsed inwards under the vacuum, then drawn apart and the tip rounded off. The seal is as thick as the wall.');
    else add(false, 'A hole sucked in', 'Heating one spot until it runs lets the atmosphere push that spot in: a thin bubble, then a hole, and air in the tube. Turn the flame round the tube and let the whole ring soften together.');
  }
  shutdown(c, add);
  return out;
}
