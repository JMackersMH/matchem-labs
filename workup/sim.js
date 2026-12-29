// Three work-up techniques from the reader's choices. Extraction uses the partition law (the fraction left in the
// water after n extractions with a total volume V is (1/(1 + K V / (n Vaq)))^n); recrystallisation uses a simple
// solubility curve. The numbers (K = 4, the solubilities, the losses) are illustrative. Pure.
const K = 4, V_ORG = 60, V_AQ = 60;

function extract(c) {
  const n = Math.max(1, Number(c.nExt) || 1), e = {};
  const left = (i) => (1 / (1 + K * (V_ORG / n) / V_AQ)) ** i;
  e.extracted = 1 - left(n);
  let keep = 1;
  if (c.cock === 'unchecked') keep *= 0.7;
  if (c.ventE === 'shake') keep *= 0.8;
  e.binned = c.layer === 'assume' && c.solvE === 'dcm';
  if (e.binned) keep = 0;
  e.yield = e.extracted * keep;
  e.wet = c.dry === 'skip';
  const x = [0], y = [0];
  for (let i = 1; i <= n; i++) { x.push(i); y.push(100 * (1 - left(i))); }
  return { e, data: { title: 'Product moved into the organic layer', chip: 'Calculated', xLabel: `Extraction (${V_ORG} mL of solvent in ${n} portion${n === 1 ? '' : 's'})`, yLabel: '% extracted', yFloor: 0, series: [{ x, y, color: '#42B8FF' }] } };
}

function filter(c) {
  const e = {}, mins = Number(c.dryF) || 1;
  e.leak = c.paper === 'big' || c.wet === 'no';
  e.tipped = c.clampF === 'no';
  e.suck = c.breakV === 'tap';
  e.washLoss = c.washF === 'lots' ? 0.18 : 0.02;
  e.yield = (1 - e.washLoss) * (e.leak ? 0.85 : 1) * (e.tipped ? 0.5 : 1);
  e.wetness = 60 * Math.exp(-mins / 3) + 4;
  const x = [], y = [];
  for (let t = 0; t <= 15; t += 0.25) { x.push(t); y.push(60 * Math.exp(-t / 3) + 4); }
  return { e, data: { title: 'Solvent left in the filter cake', chip: 'Simulated', xLabel: 'Time under suction (min)', yLabel: '% of cake mass', yFloor: 0, series: [{ x, y, color: '#42B8FF' }] } };
}

const sol = (T) => 2 * Math.exp(T * 0.0384);           // g per 100 mL: 2 at 0 °C, 4.3 at 20, 40 at 78
function recryst(c) {
  const e = {}, crude = 5;
  e.mL = c.hot === 'min' ? 14 : 60;
  const tEnd = c.ice === 'no' ? 20 : 0;
  e.inSolution = sol(tEnd) * e.mL / 100;
  e.washLoss = c.washR === 'warm' ? 0.6 : 0.05;
  e.mass = Math.max(0, crude * 0.95 - e.inSolution - e.washLoss);
  e.yield = e.mass / (crude * 0.95);
  e.purity = c.coolR === 'slow' ? 99.5 : 96;
  e.oiled = c.coolR === 'crash';
  const x = [], y = [], tau = c.coolR === 'slow' ? 12 : 1.5;
  for (let t = 0; t <= 45; t += 0.5) {
    const T = tEnd + (78 - tEnd) * Math.exp(-t / tau);
    x.push(t); y.push(Math.max(0, crude * 0.95 - sol(T) * e.mL / 100));
  }
  return { e, data: { title: 'Crystals out of solution', chip: 'Simulated', xLabel: 'Time since taking it off the heat (min)', yLabel: 'Mass (g)', yFloor: 0, series: [{ x, y, color: '#85CDFF' }] } };
}

const BY = { extract, filter, recryst };
const of = (c) => (BY[c.route] || extract)(c);
export const effects = (c) => of(c).e;
export function preview(c) { return of(c).data; }
export function estimate(c) {
  const e = effects(c);
  if (c.route === 'extract') return `${V_ORG} mL in ${c.nExt} portion${Number(c.nExt) === 1 ? '' : 's'} extracts ${(e.extracted * 100).toFixed(0)} % (partition coefficient ${K}).`;
  if (c.route === 'filter') return `After ${c.dryF} min the cake is about ${Math.round(e.wetness)} % solvent.`;
  return '';
}
export function run(c) {
  const r = of(c);
  return { secs: 8, data: r.data, events: c.route === 'filter' && c.clampF === 'no' ? [{ at: 0.3, title: 'The flask has gone over', say: 'The stiff hose pulled the unclamped flask onto its side.', pose: 'tipped' }] : [], pose: c.route === 'extract' ? 'drained:' + (c.solvE || 'ether') : c.route === 'filter' ? 'filtered' : 'crystals' };
}

export function outcome(c) { return c.route === 'filter' && c.clampF === 'no' ? ['tipped'] : []; }

export function assess(c) {
  const e = effects(c), out = [];
  const add = (ok, title, text) => out.push({ ok, title, text });
  if (c.route === 'extract') {
    if (c.cock === 'closed') add(true, 'Tap checked closed', 'With a flask underneath as well, in case.');
    else add(false, 'Poured straight through', 'The tap was open. About a third of your mixture ran out of the stem onto the bench before you saw it.');
    if (c.ventE === 'vent') add(true, 'Vented after every shake', 'Inverted, tap opened with the stem pointing up and away into the hood, again and again until it stopped hissing.');
    else add(false, 'Not vented', 'Shaking a volatile solvent builds pressure in seconds, more if a bicarbonate wash is making carbon dioxide. The stopper blew out and took some of the contents with it.');
    if (c.stopperE === 'out') add(true, 'Stopper out to drain', 'Air can get in at the top, so liquid can leave at the bottom.');
    else add(false, 'Stopper left in', 'With the stopper in, draining pulls a vacuum above the liquid: it slows, stops, then glugs air up through the stem and remixes the layers.');
    if (c.layer === 'test') add(true, 'Checked which layer is which', 'A few drops of water join the aqueous layer: no need to remember densities. And both layers kept until the product is isolated.');
    else add(!e.binned, e.binned ? 'Product down the drain' : 'Assumed the organic layer is on top', e.binned ? 'Dichloromethane is denser than water: the organic layer was the bottom one, and it went into the waste.' : 'Right this time, because ether floats. Chlorinated solvents sink. Check, and keep everything.');
    add(Number(c.nExt) >= 3, `${c.nExt} extraction${Number(c.nExt) === 1 ? '' : 's'}: ${(e.extracted * 100).toFixed(0)} %`, Number(c.nExt) >= 3 ? 'The same solvent in several small portions takes out more than one large one.' : 'The same 60 mL split into three portions would have taken out 92 %.');
    if (c.dry === 'mgso4') add(true, 'Dried over magnesium sulfate', 'Added until some stayed free-flowing, then filtered off.');
    else add(false, 'Not dried', 'An organic layer that has been shaken with water is wet. Evaporate it like that and the water stays with your product.');
    if (!e.binned) add(e.yield > 0.9, `${(e.yield * 100).toFixed(0)} % of the product recovered`, e.yield > 0.9 ? 'In the organic layer, dry, ready for the rotary evaporator.' : 'The rest is in the water, on the bench or in the hood.');
  } else if (c.route === 'filter') {
    if (c.clampF === 'yes') add(true, 'Flask clamped', 'A Büchner flask with a funnel on top and a stiff hose on the side wants to fall over.');
    else add(false, 'Flask tipped over', 'The hose pulled the unclamped flask over as you poured. Half the solid is on the bench.');
    if (c.paper === 'fit') add(true, 'Paper lies flat', 'Covering every hole, not touching the wall.');
    else add(false, 'Paper too big', 'Paper folded up the wall leaves channels at the crease. Solid goes round the edge and through the holes into the filtrate.');
    if (c.wet === 'yes') add(true, 'Paper wetted and sucked down', 'Sealed to the plate before any solid arrived.');
    else add(false, 'Poured onto dry paper', 'A dry paper lifts and floats when the liquid lands on it, and the first of the solid goes underneath.');
    if (c.washF === 'cold') add(true, 'Washed with a little ice-cold solvent', 'With the suction broken, so the wash soaks through the whole cake, then sucked dry.');
    else add(false, 'Washed generously', 'Room-temperature solvent, and plenty of it, dissolves product: about a fifth of the cake went into the filtrate.');
    if (c.breakV === 'hose') add(true, 'Vacuum broken at the hose', 'Hose off the side arm first, then the pump off.');
    else add(false, 'Pump switched off first', 'Switching off the source with the flask still under vacuum pulls back whatever is in the line: water from an aspirator, oil or old filtrate from a pump. The trap bottle caught it this time.');
    add(e.wetness < 15, `Sucked dry for ${c.dryF} min`, e.wetness < 15 ? 'Air drawn through the cake has taken most of the solvent. Finish it in a desiccator or vacuum oven before weighing.' : `Still about ${Math.round(e.wetness)} % solvent: a yield weighed now would be nonsense. Press it flat and keep the suction on.`);
    add(e.yield > 0.9, `${(e.yield * 100).toFixed(0)} % of the solid collected`, e.yield > 0.9 ? 'On the paper, washed.' : 'The rest is in the filtrate or on the bench.');
  } else {
    if (c.hot === 'min') add(true, 'Minimum of hot solvent', 'Added in small portions to the boiling mixture until the solid had just dissolved, plus a little.');
    else add(false, 'Far too much solvent', `Whatever the solvent can hold when cold stays in it. In ${e.mL} mL that is ${e.inSolution.toFixed(1)} g of your 5 g. Boil some off and try again.`);
    if (c.coolR === 'slow') add(true, 'Cooled slowly', 'Left alone to reach room temperature. Slow growth builds an ordered lattice that leaves the impurities in solution.');
    else add(false, 'Crashed out in ice', 'Plunged hot into ice, the solid comes out all at once as a fine powder (or an oil) with the impurities and solvent trapped in it.');
    if (c.ice === 'yes') add(true, 'Ice bath at the end', 'Once crystals had grown, the last of the product was coaxed out at 0 °C.');
    else add(false, 'Filtered at room temperature', 'The solvent holds twice as much at 20 °C as at 0 °C. Those crystals were still in the mother liquor.');
    if (c.washR === 'cold') add(true, 'Washed with ice-cold solvent', 'A small volume, just to rinse the mother liquor off the crystals.');
    else add(false, 'Washed with warm solvent', 'The same solvent that dissolved it hot will dissolve it warm.');
    add(e.yield > 0.8 && e.purity > 99, `${e.mass.toFixed(1)} g, ${e.purity} % pure`, e.yield > 0.8 && e.purity > 99 ? 'A good recovery of clean crystals. Check with a melting point.' : e.purity > 99 ? 'Clean, but much of it stayed in solution.' : 'More came out, less of it is your compound.');
  }
  return out;
}
