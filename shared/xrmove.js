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
