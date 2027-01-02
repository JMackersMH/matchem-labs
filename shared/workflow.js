// The step engine. A lab is an intro (steps everyone does) and routes (one list of steps each); a step may carry a
// `when` so it only shows for some choices. The engine holds where the reader is and what they chose, and says what
// the panel shows (view()). It draws nothing and imports nothing, so it runs the same in a page, in a headset and
// under `node --test`.
//
// A step's `act` is what the reader does there:
//   { kind: 'none' }                                         read and go on
//   { kind: 'tap', target, prompt, pose?, fx? }              tap a part of the model
//   { kind: 'choice', key, prompt, options: [{ id, label, sub?, pose? }], fx? }
//   { kind: 'set', prompt, fields: [{ key, label, type: 'number'|'select', ... }] }
//   { kind: 'do', prompt, actions: [{ id, target, label, times?, max?, settle?, after?, optional?, pose?, poses?,
//       finishOn?, readout?, readouts?, fx?, say? }], anyOf?, decide: [...], donePose?, live? }
//       hands-on: the reader works the parts themselves, in whatever order they choose, and what they did (which
//       first, whether they waited, how many times) sets the choices that a quiz step would have asked for
//   { kind: 'run', label }                                   start the measurement
//   { kind: 'result' }                                       the data and what the choices did to it

export function matches(when, choices) {
  if (!when) return true;
  return Object.entries(when).every(([k, allowed]) => [].concat(allowed).includes(choices[k]));
}

export class Workflow {
  constructor(lab) {
    this.lab = lab;
    this.reset();
  }

  reset() {
    this.i = 0;
    this.choices = { ...(this.lab.defaults || {}) };
    this.done = {};
    this.shown = {};        // practice: steps whose instructions the reader asked to see
    this.hints = 0;
    this.did = {};          // hands-on steps: step id -> { order, n, rushed, wait, t }
    this.clock = 0;
    this.enteredAt = 0;
    this.ran = false;
    this.running = false;
  }

  // Times are passed in by the page (seconds). Without one (tests, scripts) each event is a long time after the last.
  now(t) {
    if (t == null) { this.clock += 1000; return this.clock; }
    this.clock = Math.max(this.clock, t);
    return t;
  }

  rec(step) {
    return this.did[step.id] || { order: [], n: {}, rushed: {}, wait: {}, t: {} };
  }

  actionDone(a, rec) {
    const n = rec.n[a.id] || 0;
    if (n < (a.times ?? 1)) return false;
    return a.poses && a.finishOn != null && n > 0 ? (n - 1) % a.poses.length === a.finishOn : true;
  }

  actionOpen(act, a, rec) {
    if ((rec.n[a.id] || 0) >= (a.max ?? a.times ?? 1)) return false;
    if (act.anyOf && act.actions.some((x) => x.id !== a.id && (rec.n[x.id] || 0) > 0)) return false;
    return (a.after || []).every((id) => this.actionDone(act.actions.find((x) => x.id === id), rec));
  }

  // What the reader did on a hands-on step, turned into the choices the simulation reads.
  decide(step) {
    const act = step.act, rec = this.rec(step);
    for (const d of act.decide || []) {
      const n = rec.n[d.action] || 0;
      let v;
      if (d.type === 'first') v = d.map[rec.order.find((id) => d.map[id] !== undefined)];
      else if (d.type === 'did') v = n > 0 ? d.yes : d.no;
      else if (d.type === 'rushed') v = rec.rushed[d.action] ? d.yes : d.no;
      else if (d.type === 'count') { const c = Math.ceil(n / (d.per || 1)); v = d.map ? (d.map[c] ?? d.map.more) : c; }
      else if (d.type === 'sequence') { const at = d.want.map((id) => rec.order.indexOf(id)); v = at.every((x, i) => x >= 0 && (i === 0 || x > at[i - 1])) ? d.yes : d.no; }
      else if (d.type === 'gap') {
        // how long the reader left between doing one thing and the next (pump down, then open the gate)
        const at = rec.at || {};
        if (at[d.to] != null) v = at[d.from] == null || at[d.from] > at[d.to] ? d.otherwise : d.levels.find((l) => at[d.to] - at[d.from] < l[0])[1];
      }
      else if (d.type === 'waited') {
        const len = d.every || 1, gaps = (rec.wait[d.action] || []).filter((_, i) => i % len === (d.phase || 0) && i >= (d.skip || 0));
        v = gaps.length ? d.levels.find((l) => Math.min(...gaps) < l[0])[1] : d.otherwise;
      }
      if (v !== undefined) this.choices[d.key] = v;
    }
  }

  act(step, a, t) {
    const rec = this.did[step.id] = this.rec(step);
    const n = rec.n[a.id] || 0;
    const gap = t - (rec.t[a.id] ?? this.enteredAt);
    if (a.settle && n > 0 && gap < a.settle) rec.rushed[a.id] = true;
    (rec.wait[a.id] = rec.wait[a.id] || []).push(gap);
    (rec.at = rec.at || {})[a.id] = rec.at[a.id] ?? t;      // when each thing was first done
    rec.t[a.id] = t;
    rec.n[a.id] = n + 1;
    rec.order.push(a.id);
    this.decide(step);
    this.ran = false;
    return { type: 'action', step, act: step.act, action: a, index: n, complete: this.isDone(step) };
  }

  get route() {
    return this.lab.routes.find((r) => r.id === this.choices.route) || null;
  }

  get steps() {
    const route = this.route;
    return [...this.lab.intro, ...(route ? route.steps : [])].filter((s) => matches(s.when, this.choices));
  }

  get step() {
    const s = this.steps;
    return s[Math.min(this.i, s.length - 1)];
  }

  isDone(step) {
    const a = step.act || { kind: 'none' };
    if (a.kind === 'tap') return !!this.done[step.id];
    if (a.kind === 'do') {
      const rec = this.rec(step);
      return a.anyOf ? a.actions.some((x) => (rec.n[x.id] || 0) > 0) : a.actions.every((x) => (x.optional && !(rec.n[x.id] > 0 && x.finishOn != null)) || this.actionDone(x, rec));
    }
    if (a.kind === 'choice') return this.choices[a.key] != null;
    if (a.kind === 'run') return this.ran;
    return true;
  }

  canNext() {
    return !this.running && this.i < this.steps.length - 1 && this.isDone(this.step);
  }

  canBack() {
    return !this.running && this.i > 0;
  }

  // The reader tapped a part of the model.
  tap(pick, t) {
    const step = this.step;
    const a = step.act || {};
    if (a.kind === 'do' && !this.running) {
      const rec = this.rec(step);
      const mine = a.actions.filter((x) => [].concat(x.target).includes(pick));
      const open = mine.find((x) => this.actionOpen(a, x, rec));
      if (open) return this.act(step, open, this.now(t));
      const held = mine.find((x) => (rec.n[x.id] || 0) < (x.max ?? x.times ?? 1) && !a.anyOf);
      if (held) {
        const need = a.actions.find((x) => (held.after || []).includes(x.id) && !this.actionDone(x, rec));
        return { type: 'blocked', pick, need: need ? need.label : '' };
      }
      return { type: 'look', pick };
    }
    if (a.kind === 'tap' && !this.done[step.id] && !this.running) {
      if ([].concat(a.target).includes(pick)) {
        this.done[step.id] = true;
        return { type: 'action', step, act: a };
      }
      return { type: 'miss', pick, want: [].concat(a.target)[0] };
    }
    return { type: 'look', pick };
  }

  // The reader pressed a button of the panel (the page's or the headset board's: the same ids).
  press(id, t) {
    const step = this.step;
    const a = step.act || { kind: 'none' };
    if (id === 'next') {
      if (!this.canNext()) return { type: 'none' };
      if (a.kind === 'do') this.decide(step);
      this.enteredAt = this.now(t);
      this.i += 1;
      return { type: 'step' };
    }
    if (id === 'back') {
      if (!this.canBack()) return { type: 'none' };
      this.enteredAt = this.now(t);
      this.i -= 1;
      return { type: 'step' };
    }
    if (id === 'restart') {
      if (this.running) return { type: 'none' };
      this.reset();
      return { type: 'step' };
    }
    if (id === 'mode:practice' || id === 'mode:guided') {
      // practice: the same procedure with the instructions, the arrows and the checklists taken away
      const practice = id === 'mode:practice';
      if (practice === !!this.practice) return { type: 'none' };
      this.practice = practice;
      this.shown = {};
      this.hints = 0;
      return { type: 'step' };
    }
    if (id === 'hint') {
      if (!this.practice || this.shown[step.id]) return { type: 'none' };
      this.shown[step.id] = true;
      this.hints += 1;
      return { type: 'step' };
    }
    if (this.running) return { type: 'none' };
    if (id.startsWith('do:') && a.kind === 'do') {
      const x = a.actions.find((y) => y.id === id.slice(3));
      if (!x || !this.actionOpen(a, x, this.rec(step))) return { type: 'none' };
      return this.act(step, x, this.now(t));
    }
    if (id === 'redo' && a.kind === 'do') {
      delete this.did[step.id];
      for (const d of a.decide || []) { if (this.lab.defaults && d.key in this.lab.defaults) this.choices[d.key] = this.lab.defaults[d.key]; else delete this.choices[d.key]; }
      this.enteredAt = this.now(t);
      this.ran = false;
      return { type: 'step' };
    }
    if (id.startsWith('opt:') && a.kind === 'choice') {
      const option = a.options.find((o) => o.id === id.slice(4));
      if (!option) return { type: 'none' };
      const before = this.steps.length;
      if (a.key === 'route' && this.choices.route !== option.id) { this.done = {}; this.did = {}; }   // another route: nothing on it is done yet
      this.choices[a.key] = option.id;
      this.done[step.id] = true;
      this.ran = false;
      return { type: 'action', step, act: a, option, rerouted: this.steps.length !== before };
    }
    if (id.startsWith('f:') && a.kind === 'set') {
      const [, key, dir] = id.split(':');
      const f = a.fields.find((x) => x.key === key && x.type === 'number');
      if (!f) return { type: 'none' };
      const v = this.choices[key] + Number(dir) * f.step;
      this.choices[key] = Math.min(f.max, Math.max(f.min, Math.round(v / f.step) * f.step));
      this.ran = false;
      return { type: 'change', key };
    }
    if (id.startsWith('s:') && a.kind === 'set') {
      const [, key, opt] = id.split(':');
      const f = a.fields.find((x) => x.key === key && x.type === 'select');
      if (!f || !f.options.some((o) => String(o.id) === opt)) return { type: 'none' };
      const hit = f.options.find((o) => String(o.id) === opt);
      this.choices[key] = hit.id;
      this.ran = false;
      return { type: 'change', key };
    }
    if (id === 'run' && a.kind === 'run') {
      this.running = true;
      return { type: 'run' };
    }
    return { type: 'none' };
  }

  finishRun() {
    this.running = false;
    this.ran = true;
  }

  // What the panel shows now. Plain data: the page turns it into HTML, the headset board into a drawing.
  view() {
    const step = this.step;
    const a = step.act || { kind: 'none' };
    const steps = this.steps;
    const v = {
      lab: this.lab.name,
      id: step.id,
      place: step.place || '',
      title: step.title,
      n: this.i + 1,
      total: this.route ? steps.length : null,
      text: [].concat(step.text || []),
      why: step.why || '',
      watch: step.watch || '',
      kind: a.kind,
      prompt: a.prompt || '',
      done: this.isDone(step),
      running: this.running,
      canBack: this.canBack(),
      canNext: this.canNext(),
      last: this.i >= steps.length - 1 && !!this.route,
      options: [],
      todo: [],
      fields: [],
      feedback: null,
      note: '',
    };
    if (a.kind === 'choice') {
      v.options = a.options.map((o) => ({ id: 'opt:' + o.id, label: o.label, sub: o.sub || '', chosen: this.choices[a.key] === o.id }));
    }
    if (a.kind === 'do') {
      const rec = this.rec(step);
      v.todo = a.actions.map((x) => {
        const n = rec.n[x.id] || 0, open = this.actionOpen(a, x, rec);
        return { id: 'do:' + x.id, label: x.label, how: HOW[x.gesture] || '', n, times: x.times ?? 1, many: (x.max ?? x.times ?? 1) > 1, done: n > 0 && this.actionDone(x, rec), optional: !!x.optional, open };
      });
      v.canRedo = rec.order.length > 0;
      if (a.live && this.lab.estimate) v.note = this.lab.estimate(this.choices);
    }
    if (a.kind === 'set') {
      v.fields = a.fields.map((f) => f.type === 'number'
        ? { key: f.key, label: f.label, type: 'number', value: fmt(this.choices[f.key], f) + (f.unit ? ' ' + f.unit : '') }
        : { key: f.key, label: f.label, type: 'select',
            options: f.options.map((o) => ({ id: 's:' + f.key + ':' + o.id, label: o.label, chosen: this.choices[f.key] === o.id })) });
      if (this.lab.estimate) v.note = this.lab.estimate(this.choices);
    }
    if (a.kind === 'run') {
      v.runLabel = this.running ? (this.lab.busy || 'Measuring…') : this.ran ? 'Measure again' : a.label || 'Start';
      if (this.lab.estimate) v.note = this.lab.estimate(this.choices);
    }
    if (a.kind === 'result') {
      const items = this.lab.assess(this.choices);
      v.feedback = items;
      v.score = items.filter((x) => x.ok).length + ' of ' + items.length + ' right' + (this.practice ? ' · practice · ' + (this.hints ? this.hints + ' hint' + (this.hints === 1 ? '' : 's') + ' used' : 'no hints') : '');
    }
    v.practice = !!this.practice;
    v.canMode = this.i === 0;
    const blind = v.practice && !this.shown[step.id] && !['none', 'result'].includes(a.kind);
    v.canHint = blind;
    if (blind) {
      v.text = [];
      v.why = '';
      v.watch = '';
      v.options = v.options.map((o) => ({ ...o, sub: '' }));
      if (a.kind === 'do') { v.progress = v.todo.filter((t) => t.done).length + ' done'; v.todo = []; v.prompt = 'Do this step on the model'; }
      if (a.kind === 'tap') v.prompt = 'Do this step on the model';
    }
    return v;
  }
}

function fmt(value, f) {
  const places = f.step >= 1 ? 0 : f.step >= 0.1 ? 1 : f.step >= 0.01 ? 2 : 3;
  return Number(value).toFixed(places);
}

// A small seeded random source, so a simulated measurement is the same each time it is drawn (and in the tests).
export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.normal = () => {
    const u = Math.max(next(), 1e-12);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * next());
  };
  return next;
}

// Every lab must pass this before it is shown: ids are unique, taps point at real parts, poses move real parts.
// Replace or remove steps by id, in the introduction and every route: { stepId: { act, text, ... } | null }.
// It is how a lab's quiz steps are turned into hands-on ones without rewriting the route around them.
const HOW = { turn: 'hold the grip on it and twist', pour: 'grip and trigger to pick it up, then tip it over', carry: 'grip and trigger to pick it up, carry it across', shake: 'grip and trigger to pick it up, then shake', pull: 'grip and trigger, then pull it away' };

export function handsOn(lab, patches) {
  const fix = (steps) => steps.flatMap((s) => (s.id in patches ? (patches[s.id] === null ? [] : [{ ...s, ...patches[s.id] }]) : [s]));
  lab.intro = fix(lab.intro);
  for (const r of lab.routes) r.steps = fix(r.steps);
  return lab;
}

export function checkLab(lab) {
  const errors = [];
  const partIds = new Set(lab.parts.map((p) => p.id));
  const picks = new Set(lab.parts.map((p) => (p.pick === true ? p.id : p.pick)).filter(Boolean));
  for (const [name, pose] of Object.entries(lab.poses || {})) {
    for (const id of Object.keys(pose)) if (!partIds.has(id)) errors.push('pose ' + name + ' moves ' + id + ', which is not a part');
  }
  const all = [...lab.intro, ...lab.routes.flatMap((r) => r.steps)];
  for (const r of lab.routes) {
    const ids = [...lab.intro, ...r.steps].map((s) => s.id);
    for (const id of new Set(ids)) if (ids.filter((x) => x === id).length > 1) errors.push('route ' + r.id + ' has two steps called ' + id);
  }
  // a settings step's fields are numbers to step, or a pick from listed options: anything else cannot be drawn
  for (const st of all) for (const fl of ((st.act || {}).kind === 'set' ? st.act.fields || [] : [])) {
    if (fl.type !== 'number' && !(fl.type === 'select' && Array.isArray(fl.options) && fl.options.length)) errors.push('step ' + st.id + ': field ' + fl.key + " must be type 'number', or type 'select' with options");
  }
  const usePose = (where, names) => {
    for (const n of [].concat(names || [])) {
      // a name like 'mounted:{holder}' is filled in from the reader's choices; some pose must start with its stem
      const ok = n.includes('{') ? Object.keys(lab.poses).some((k) => k.startsWith(n.slice(0, n.indexOf('{')))) : !!lab.poses[n];
      if (!ok) errors.push(where + ' uses pose ' + n + ', which is not defined');
    }
  };
  for (const s of new Set(all)) {
    if (!s.title || !s.text) errors.push('step ' + s.id + ' needs a title and text');
    if (s.view && !lab.views[s.view]) errors.push('step ' + s.id + ' looks from ' + s.view + ', which is not a view');
    usePose('step ' + s.id, s.pose);
    for (const h of [].concat(s.mark || [])) if (!picks.has(h)) errors.push('step ' + s.id + ' marks ' + h + ', which cannot be tapped');
    const a = s.act || { kind: 'none' };
    if (a.kind === 'tap') {
      for (const t of [].concat(a.target)) if (!picks.has(t)) errors.push('step ' + s.id + ' asks for a tap on ' + t + ', which cannot be tapped');
      usePose('step ' + s.id, a.pose);
    }
    if (a.kind === 'do') {
      const ids = (a.actions || []).map((x) => x.id);
      if (!ids.length) errors.push('step ' + s.id + ' has nothing to do');
      for (const x of a.actions || []) {
        if (!x.label) errors.push('action ' + x.id + ' of ' + s.id + ' needs a label');
        for (const t of [].concat(x.target)) if (!picks.has(t)) errors.push('action ' + x.id + ' of ' + s.id + ' is on ' + t + ', which cannot be tapped');
        usePose('action ' + x.id, [].concat(x.pose || [], x.poses || []));
        for (const id of x.after || []) if (!ids.includes(id)) errors.push('action ' + x.id + ' waits for ' + id + ', which is not an action');
        for (const r of [].concat(x.readout || [], x.readouts || [])) if (r && !partIds.has(r.part)) errors.push('action ' + x.id + ' writes on ' + r.part + ', which is not a part');
        for (const fx of [].concat(x.fx || [])) if (!partIds.has(fx.part)) errors.push('action ' + x.id + ' animates ' + fx.part + ', which is not a part');
      }
      for (const d of a.decide || []) {
        for (const id of [].concat(d.action || [], d.want || [], Object.keys(d.type === 'first' ? d.map : {}))) if (!ids.includes(id)) errors.push('step ' + s.id + ' decides on ' + id + ', which is not an action');
        if (!d.key) errors.push('step ' + s.id + ' has a decision with no key');
      }
      usePose('step ' + s.id, a.donePose);
    }
    if (a.kind === 'choice') {
      if (!a.options || a.options.length < 2) errors.push('step ' + s.id + ' needs at least two options');
      for (const o of a.options || []) usePose('option ' + o.id, o.pose);
    }
    if (a.kind === 'set') {
      for (const f of a.fields) if (lab.defaults[f.key] === undefined) errors.push('field ' + f.key + ' has no default');
    }
    for (const fx of [].concat(a.fx || [])) if (!partIds.has(fx.part)) errors.push('step ' + s.id + ' animates ' + fx.part + ', which is not a part');
  }
  for (const id of Object.keys(lab.info || {})) if (!picks.has(id)) errors.push('info for ' + id + ', which cannot be tapped');
  for (const p of picks) if (!(lab.info || {})[p]) errors.push(p + ' can be tapped but has no description');
  return errors;
}
