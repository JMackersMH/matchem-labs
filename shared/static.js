// Which parts of a lab never move, so that the shell can draw them together.
//
// A headset draws every separate part twice, seventy-two or ninety times a second, and a lab has five hundred of them:
// screws, wall joints, cabinet panels, pipe clips. Nearly all of them stay where they were built. Those are found here
// and the shell welds them, one piece per material, so the room costs a few dozen drawings, not hundreds.

// Every part a lab may move, show or hide: the parts its poses place, the `part` of every effect, reading and wisp of
// vapour, whatever a step has the reader carry, pour, shake, pull or turn, and (to be safe) every word in the text of
// the lab's own functions. Such a part, and all it carries, is left as it is.
export function named(lab) {
  const out = new Set(), seen = new Set();
  for (const pose of Object.values(lab.poses || {})) for (const id of Object.keys(pose || {})) out.add(id);
  (function walk(v, key, depth) {
    if (v == null || depth > 14) return;
    if (typeof v === 'string') { if (key === 'part') out.add(v); return; }
    if (typeof v === 'function') { for (const w of String(v).match(/[A-Za-z_][\w:.-]*/g) || []) out.add(w); return; }
    if (typeof v !== 'object' || seen.has(v)) return;
    seen.add(v);
    if (Array.isArray(v)) { for (const x of v) walk(x, key, depth + 1); return; }
    if (v.gesture) for (const t of [].concat(v.target || [], v.over || [])) out.add('pick:' + t);
    for (const [k, x] of Object.entries(v)) walk(x, k, depth + 1);
  })(Object.fromEntries(Object.entries(lab).filter(([k]) => k !== 'parts' && k !== 'info' && k !== 'poses')), '', 0);
  return out;
}

const SOLID = new Set(['box', 'cyl', 'sphere', 'torus', 'lathe', 'rbox']);
// The ids of the parts that can be welded: a plain solid shape, shown from the start, in an opaque material, that no
// one names and that hangs from nothing that is named or hidden. `mats` is the shell's table of materials.
export function still(lab, mats = {}) {
  const names = named(lab), by = new Map(lab.parts.map((p) => [p.id, p])), free = new Map();
  const isFree = (p) => {
    if (free.has(p.id)) return free.get(p.id);
    const ok = !p.hide && !names.has(p.id) && !(p.pick && names.has('pick:' + (p.pick === true ? p.id : p.pick))) && (!p.in || (by.has(p.in) && isFree(by.get(p.in))));
    free.set(p.id, ok);
    return ok;
  };
  const out = new Set();
  for (const p of lab.parts) {
    const m = mats[p.mat] || {};
    if (SOLID.has(p.shape) && !p.screen && m.opacity == null && !m.glow && isFree(p)) out.add(p.id);
  }
  return out;
}
