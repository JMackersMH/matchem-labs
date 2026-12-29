// Hoses and cables that hang: a chain of points held at its pins, pulled down by gravity, kept to its length and
// kept from kinking. Position-based (Verlet) dynamics, with no dependencies, so the page, the tests and the
// exporter all get the same curve. Units are metres and seconds.

// pins: [{ at: [x, y, z], seg?, slack? }, ...]: at least two. seg and slack describe the span that ENDS at that pin.
export function makeRope(pins, { seg = 10, slack = 1.12, stiff = 0.5 } = {}) {
  const pts = [], rest = [], pin = [0];
  pts.push(...pins[0].at);
  for (let k = 1; k < pins.length; k++) {
    const a = pins[k - 1].at, b = pins[k].at;
    const n = Math.max(1, pins[k].seg ?? seg), len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * (pins[k].slack ?? slack);
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      pts.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * len * 0.05, a[2] + (b[2] - a[2]) * t);
      rest.push(len / n);
    }
    pin.push(pts.length / 3 - 1);
  }
  const p = Float64Array.from(pts);
  return { n: p.length / 3, p, q: Float64Array.from(p), rest: Float64Array.from(rest), pin, stiff };
}

// Put the pinned points where their pins are now. Returns how far the furthest one moved.
export function movePins(rope, pins) {
  let far = 0;
  for (let k = 0; k < rope.pin.length; k++) {
    const i = rope.pin[k] * 3, a = pins[k].at;
    far = Math.max(far, Math.hypot(a[0] - rope.p[i], a[1] - rope.p[i + 1], a[2] - rope.p[i + 2]));
    rope.p[i] = rope.q[i] = a[0]; rope.p[i + 1] = rope.q[i + 1] = a[1]; rope.p[i + 2] = rope.q[i + 2] = a[2];
  }
  return far;
}

// One step. Returns how far the fastest point moved, so the caller can let a rope that has come to rest sleep.
export function stepRope(rope, dt, { g = 9.8, damp = 0.94, iters = 14, floor = null } = {}) {
  const { n, p, q, rest, stiff } = rope;
  const fixed = new Uint8Array(n);
  for (const i of rope.pin) fixed[i] = 1;
  let far = 0;
  for (let i = 0; i < n; i++) {
    if (fixed[i]) continue;
    const j = i * 3;
    for (let c = 0; c < 3; c++) {
      const v = (p[j + c] - q[j + c]) * damp;
      q[j + c] = p[j + c];
      p[j + c] += v - (c === 1 ? g * dt * dt : 0);
    }
  }
  const pull = (i, k, want, strength, onlyIfShort) => {
    const a = i * 3, b = k * 3;
    const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
    const d = Math.hypot(dx, dy, dz) || 1e-9;
    if (onlyIfShort && d >= want) return;
    const wa = fixed[i] ? 0 : 1, wb = fixed[k] ? 0 : 1;
    if (!(wa + wb)) return;
    const f = (d - want) / d * strength / (wa + wb);
    p[a] += dx * f * wa; p[a + 1] += dy * f * wa; p[a + 2] += dz * f * wa;
    p[b] -= dx * f * wb; p[b + 1] -= dy * f * wb; p[b + 2] -= dz * f * wb;
  };
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < n - 1; i++) pull(i, i + 1, rest[i], 1, false);
    // a hose resists being folded: points two apart are pushed back out if they come too close
    if (stiff > 0) for (let i = 0; i < n - 2; i++) pull(i, i + 2, (rest[i] + rest[i + 1]) * 0.985, stiff, true);
    if (floor != null) for (let i = 0; i < n; i++) if (!fixed[i] && p[i * 3 + 1] < floor) p[i * 3 + 1] = floor;
  }
  for (let i = 0; i < n; i++) {
    if (fixed[i]) continue;
    const j = i * 3;
    far = Math.max(far, Math.hypot(p[j] - q[j], p[j + 1] - q[j + 1], p[j + 2] - q[j + 2]));
  }
  return far;
}

// Let it fall into its resting curve at once (when a lab opens, or a part has jumped to a new place).
export function settleRope(rope, opts = {}, steps = 260) {
  for (let s = 0; s < steps; s++) if (stepRope(rope, 1 / 60, opts) < 2e-6 && s > 20) break;
  rope.q.set(rope.p);
  return rope;
}

// A push at one point (a tap on a hose): the nearest free point is given a velocity.
export function kickRope(rope, at, v) {
  let best = -1, bd = Infinity;
  for (let i = 0; i < rope.n; i++) {
    if (rope.pin.includes(i)) continue;
    const d = Math.hypot(rope.p[i * 3] - at[0], rope.p[i * 3 + 1] - at[1], rope.p[i * 3 + 2] - at[2]);
    if (d < bd) { bd = d; best = i; }
  }
  if (best >= 0) for (let c = 0; c < 3; c++) rope.q[best * 3 + c] -= v[c];
}

export function ropeLength(rope) {
  let L = 0;
  for (let i = 0; i < rope.n - 1; i++) L += Math.hypot(rope.p[i * 3 + 3] - rope.p[i * 3], rope.p[i * 3 + 4] - rope.p[i * 3 + 1], rope.p[i * 3 + 5] - rope.p[i * 3 + 2]);
  return L;
}
