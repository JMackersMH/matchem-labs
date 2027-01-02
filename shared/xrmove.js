// Getting about in a headset, as plain arithmetic (no three.js) so the tests can check it: where a thrown arc lands,
// where the floor of the play space has to go for the reader's head to arrive there, and what a snap turn does.

// The path of a ball thrown from `from` along `dir` (a unit vector): points down to the floor (y = 0), and where it
// lands. speed and g are metres and seconds; with the defaults, pointing level from 1.2 m lands about 2.7 m away.
export function arc(from, dir, { speed = 5.5, g = 9.8, step = 0.04, max = 60 } = {}) {
  const pts = [[...from]];
  let [x, y, z] = from;
  let vy = dir[1] * speed;
  const vx = dir[0] * speed, vz = dir[2] * speed;
  for (let i = 0; i < max; i++) {
    const nx = x + vx * step, ny = y + vy * step - 0.5 * g * step * step, nz = z + vz * step;
    if (ny <= 0) {
      const k = y / (y - ny);          // the part of this step that is above the floor
      const land = [x + (nx - x) * k, 0, z + (nz - z) * k];
      pts.push(land);
      return { pts, land };
    }
    x = nx; y = ny; z = nz;
    vy -= g * step;
    pts.push([x, y, z]);
  }
  return { pts, land: null };           // thrown at the ceiling: it never came down in time
}

// Is a spot on the floor somewhere you may stand? bounds: { x: [min, max], z: [min, max] }
export const inBounds = (p, bounds) => !!p && p[0] >= bounds.x[0] && p[0] <= bounds.x[1] && p[2] >= bounds.z[0] && p[2] <= bounds.z[1];

// The play space is a floor (rig) the reader stands somewhere on. To put their head over `land`, the floor moves
// by the difference between the landing spot and where the head is now. Height does not change.
export function rigAfterTeleport(rig, head, land) {
  return [rig[0] + land[0] - head[0], rig[1], rig[2] + land[2] - head[2]];
}

// A snap turn swings the floor about the reader's head, so they turn on the spot. turn is in radians, positive to
// the left (anticlockwise seen from above), as three.js has it. Returns the floor's new place and heading.
export function rigAfterTurn(rig, yaw, head, turn) {
  const c = Math.cos(turn), s = Math.sin(turn);
  const dx = rig[0] - head[0], dz = rig[2] - head[2];
  return { at: [head[0] + dx * c + dz * s, rig[1], head[2] - dx * s + dz * c], yaw: yaw + turn };
}

// What the two buttons of one controller mean, so the page and the tests agree:
//   trigger alone              press (a button on the board, or a tap on a part), on release
//   grip alone                 turn: hold a tap or a knob and twist the wrist
//   grip and trigger together  grab: pick the thing up; let either go to put it down
// A tracked hand has only a pinch, which stands for both.
export function intent({ trigger, grip, hand = false }) {
  if (hand) return trigger ? 'grab' : 'none';
  if (trigger && grip) return 'grab';
  if (grip) return 'turn';
  if (trigger) return 'press';
  return 'none';
}

// The heading (three.js yaw: 0 looks down -z, positive turns left) of a direction on the floor.
export const yawOf = (dx, dz) => Math.atan2(-dx, -dz);

// Choosing which way to face after a teleport: while aiming, the thumbstick's direction is read as a compass
// needle laid on the landing spot, forward being the way the arc was thrown. A stick still pointing more or less
// forward (within `dead` radians) means "leave me facing as I am". Returns the turn to make, or 0.
export function facingTurn(arcYaw, stickX, stickY, headYaw, dead = 25 * Math.PI / 180) {
  const a = Math.atan2(stickX, -stickY);            // clockwise from forward
  if (Math.abs(a) < dead) return 0;
  let t = arcYaw - a - headYaw;
  while (t > Math.PI) t -= 2 * Math.PI;
  while (t < -Math.PI) t += 2 * Math.PI;
  return t;
}

// A fingertip pressing a panel: it was in front of the surface last frame, is at or just through it now, and is
// inside the panel. zBefore and zNow are distances in front of the surface (metres); u, v are 0..1 across and down.
export function poked(zBefore, zNow, u, v, { skin = 0.004, depth = 0.05 } = {}) {
  return zBefore > skin && zNow <= skin && zNow > -depth && u >= 0 && u <= 1 && v >= 0 && v <= 1;
}

// Walking with the thumbstick: a step along the way the head faces (fwd, a unit vector on the floor), kept inside
// the room. Returns how far the floor moves in x and z.
export function stride(head, fwd, stickX, stickY, dt, bounds, speed = 1.4) {
  const dx = (fwd[0] * -stickY + -fwd[2] * stickX) * speed * dt;
  const dz = (fwd[2] * -stickY + fwd[0] * stickX) * speed * dt;
  const x = Math.min(bounds.x[1], Math.max(bounds.x[0], head[0] + dx));
  const z = Math.min(bounds.z[1], Math.max(bounds.z[0], head[2] + dz));
  return [x - head[0], z - head[2]];
}

// ---- the lab in your own room (AR). The lab stays where it is; the reader's floor (the rig) is moved, turned and
// scaled so that the lab's anchor point A lands on the spot P of their room, turned by phi, at 1/k of its size.
// A lab point L is seen at  U = P + Rot(phi)·(L − A)/k ;  so the rig, which maps U to L, is:
const rotY = (v, a) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
export function arRig(A, P, phi, k = 1) {
  const r = rotY(P, -phi);
  return { at: [A[0] - k * r[0], A[1] - k * r[1], A[2] - k * r[2]], yaw: -phi, scale: k };
}
// where a lab point is seen in the room, for a given placement (the inverse of the rig: used by the checks)
export function arSeen(L, A, P, phi, k = 1) {
  const d = rotY([(L[0] - A[0]) / k, (L[1] - A[1]) / k, (L[2] - A[2]) / k], phi);
  return [P[0] + d[0], P[1] + d[1], P[2] + d[2]];
}
// The turn that makes the lab's front (its +z side) face the reader, who looks along fwd.
export const arFacing = (fwd) => Math.atan2(-fwd[0], -fwd[2]);
// Dragging the lab about with a hand: it follows the hand from where the drag began (c0 to c), turning with the
// hand by dpsi about the hand itself, and rising with it only when lift is allowed (a model on a table).
export function arDrag(P0, phi0, c0, c, dpsi = 0, lift = false) {
  const d = rotY([P0[0] - c0[0], 0, P0[2] - c0[2]], dpsi);
  return { P: [c[0] + d[0], lift ? P0[1] + c[1] - c0[1] : P0[1], c[2] + d[2]], phi: phi0 + dpsi };
}

// ---- turning the board by hand, without passing on the hand's tremor
// A small window in which turning is ignored: the board's reference direction only follows the hand once the hand
// has turned more than `dead` away from it, and then trails it by exactly that much. Returns how far (0..1) to
// move the reference towards the hand this frame.
export const followPast = (angle, dead) => (angle > dead ? (angle - dead) / angle : 0);
// A soft snap to upright: held within `full` of vertical the board is simply vertical; out to `none` the pull
// fades away smoothly; beyond that the angle is entirely yours. Returns the pull (1 = upright, 0 = as held).
export function uprightPull(tilt, full = 4 * Math.PI / 180, none = 12 * Math.PI / 180) {
  if (tilt <= full) return 1;
  if (tilt >= none) return 0;
  const t = (tilt - full) / (none - full);
  return 1 - t * t * (3 - 2 * t);
}

// ---- a steady hand. Tracking jitters by a millimetre or a fraction of a degree even when the hand is still, and
// at the end of a two-metre pointer that is a visible shake. What is shown (the controller, the pointer) follows the
// tracked pose through this: when the pose has barely moved it is followed only a little each frame (the jitter is
// averaged away); once it has moved by more than `fast` it is followed at once (no lag on a real movement).
// diff is how far the shown pose is from the tracked one; returns how much of that gap to close this frame (0..1).
export function steady(diff, slow, fast, dt = 1 / 72, least = 0.14) {
  const t = Math.min(1, Math.max(0, (diff - slow) / (fast - slow)));
  const a = least + (1 - least) * t * t * (3 - 2 * t);
  return 1 - Math.pow(1 - a, dt * 72);           // the same feel at 72, 90 or 120 frames a second
}

// ---- controller labels that keep out of the way
// Is the wearer looking at a thing? head and at are points, fwd the unit direction the head faces. True when the
// thing is within `reach` metres and within `cone` radians of straight ahead.
export function lookingAt(head, fwd, at, cone = 22 * Math.PI / 180, reach = 0.9) {
  const d = [at[0] - head[0], at[1] - head[1], at[2] - head[2]], len = Math.hypot(...d);
  if (len < 1e-6 || len > reach) return false;
  return (d[0] * fwd[0] + d[1] * fwd[1] + d[2] * fwd[2]) / len >= Math.cos(cone);
}
// Which of a controller's buttons a finger is on, by the label's name. A standard controller reports a touch for
// the trigger, stick and face buttons before they are pressed; a light squeeze stands for a touch on the grip.
const TIP_BUTTON = { trigger: 0, grip: 1, stick: 3, a: 4, b: 5 };
export function fingerOn(name, pad) {
  if (!pad || !pad.buttons) return false;
  const b = pad.buttons[TIP_BUTTON[name]];
  if (b && (b.touched || b.pressed || b.value > 0.05)) return true;
  return name === 'stick' && !!pad.axes && Math.hypot(pad.axes[2] || 0, pad.axes[3] || 0) > 0.15;
}
// A short look does not count: the time looked at builds while the wearer keeps looking and drains (three times as
// fast) when they look away, so a glance past the controller shows nothing and a brief wobble off it is forgiven.
export const dwell = (t, looking, dt, most = 1.2) => (looking ? Math.min(most, t + dt) : Math.max(0, t - 3 * dt));

// ---- keeping pace
// A running count of how fast the headset is drawing. Feed it each frame's time in milliseconds; once a second it
// gives a new reading (and returns true): frames a second, the slowest frame of that second, and for how many
// seconds in a row the rate has been well under what the headset asked for.
export function pace(p, ms, target = 72) {
  p.n++; p.sum += ms; p.worst = Math.max(p.worst, ms);
  if (p.sum < 1000) return false;
  p.fps = Math.round(p.n * 1000 / p.sum);
  p.peak = Math.round(p.worst);
  p.slow = p.fps < 0.88 * target ? p.slow + 1 : 0;
  p.n = 0; p.sum = 0; p.worst = 0;
  return true;
}
export const newPace = () => ({ n: 0, sum: 0, worst: 0, fps: 0, peak: 0, slow: 0, soft: 0 });

// ---- the board, held
// While the board is gripped, the stick of that hand sends it away (forward) or brings it nearer (back): its
// distance along the hand, in metres, after dt seconds. A small dead zone; never nearer than a forearm or further
// than three metres.
export function reach(len, stickY, dt, near = 0.3, far = 3) {
  if (Math.abs(stickY) < 0.2) return len;
  return Math.min(far, Math.max(near, len * Math.exp(-stickY * 1.5 * dt)));
}
// ---- the whole method, as the whiteboard lists it: which page of rows holds step i, and the rows of a page
export function methodPage(steps, now, page, per = 12) {
  const pages = Math.max(1, Math.ceil(steps.length / per));
  const at = page == null ? Math.floor(Math.max(0, now) / per) : Math.min(pages - 1, Math.max(0, page));
  return { page: at, pages, rows: steps.slice(at * per, at * per + per) };
}

// ---- turning a tap with the wrist
// Rotations here are a part's three angles in radians, applied as the shell applies them (x, then y, then z, each
// about the part's own turned axes), or quaternions as [x, y, z, w].
export function eulerQuat([x, y, z]) {
  const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2), s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
  return [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 + s1 * s2 * c3, c1 * c2 * c3 - s1 * s2 * s3];
}
export const quatMul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export function quatTurn(v, q) {
  const [x, y, z] = quatMul(quatMul(q, [v[0], v[1], v[2], 0]), [-q[0], -q[1], -q[2], q[3]]);
  return [x, y, z];
}
// How a part gets from one rotation to another: about which axis (in its parent's frame) and by what angle, signed
// by the right-hand rule. When only one of the three angles changes, that is the turn exactly, however far it goes
// (`comp` says which); otherwise it is the shortest single turn between the two (`comp` -1). Null if they are the same.
export function turnPlan(r0, r1) {
  const diff = [0, 1, 2].filter((i) => Math.abs(r1[i] - r0[i]) > 1e-4);
  if (!diff.length) return null;
  if (diff.length === 1) {
    const i = diff[0];
    const axis = i === 0 ? [1, 0, 0] : i === 1 ? quatTurn([0, 1, 0], eulerQuat([r0[0], 0, 0])) : quatTurn([0, 0, 1], eulerQuat([r0[0], r0[1], 0]));
    return { axis, angle: r1[i] - r0[i], comp: i };
  }
  const a = eulerQuat(r0);
  let d = quatMul(eulerQuat(r1), [-a[0], -a[1], -a[2], a[3]]);
  if (d[3] < 0) d = d.map((x) => -x);
  const s = Math.hypot(d[0], d[1], d[2]);
  if (s < 1e-6) return null;
  return { axis: [d[0] / s, d[1] / s, d[2] / s], angle: 2 * Math.atan2(s, d[3]), comp: -1 };
}
// How far a rotation q turns about a given unit axis (the rest of it, any tilt, is left out), in -pi..pi.
export function twistAbout(q, axis) {
  let a = 2 * Math.atan2(q[0] * axis[0] + q[1] * axis[1] + q[2] * axis[2], q[3]);
  if (a > Math.PI) a -= 2 * Math.PI;
  if (a < -Math.PI) a += 2 * Math.PI;
  return a;
}
// A tap's key under the hand. `hand` is how far the wrist has turned since it took hold, `want` the turn the step
// needs (both signed the same way round). The key goes with the hand, geared so that a comfortable 80 degrees of
// wrist is always enough, and meets a stop a little past each end: it cannot be wound on, and it can be turned the
// wrong way only a little. The step is done once the key is six tenths of the way, and at least 20 degrees.
export function turnFollow(hand, want, slack = 15 * Math.PI / 180) {
  const size = Math.abs(want), gear = Math.max(1, size / (80 * Math.PI / 180));
  const lo = Math.min(0, want) - slack, hi = Math.max(0, want) + slack;
  const shown = Math.min(hi, Math.max(lo, hand * gear));
  const far = shown * Math.sign(want);
  return { shown, done: size > 1e-3 && far >= Math.min(size, Math.max(20 * Math.PI / 180, 0.6 * size)), stopped: shown <= lo || shown >= hi };
}
