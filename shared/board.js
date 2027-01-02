// The headset's board: the step panel drawn on a canvas that hangs in the room, with buttons a ray can press.
// The layout follows the native XR lab's Board (app/ui/board.gd): a head with the title, a chip that says where you
// are, the body, then buttons two to a row. It returns the buttons' rectangles so the page can tell which was hit.
import { UI, UI_LIGHT } from './parts.js';

let C = UI;        // the board's colours: dark, or the light surface when the reader asks for it

export const BOARD_W = 1024;        // the layout's own units; the canvas is BOARD_PX times as many pixels each way,
export const BOARD_H = 1456;        // so the text is still sharp when the board is held close
export const BOARD_PX = 2;
export const BOARD_BAR = 56;        // the strip along the top that the board is moved by
const PAD = 36;

export function wrap(ctx, text, maxW) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > maxW) { lines.push(line); line = word; }
    else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export function drawBoard(ctx, v, chartCanvas, note, xr = {}) {
  const hits = [];
  C = xr.light ? UI_LIGHT : UI;
  const W = BOARD_W, H = BOARD_H - BOARD_BAR;
  ctx.setTransform(BOARD_PX, 0, 0, BOARD_PX, 0, 0);
  ctx.clearRect(0, 0, W, BOARD_H);
  ctx.fillStyle = C.panel;
  ctx.fillRect(0, 0, W, BOARD_H);
  // the bar the board is moved by: hold it with the grip or the trigger and put the board where you like
  ctx.fillStyle = xr.dragging ? C.btnHot : C.btn;
  ctx.fillRect(0, 0, W, BOARD_BAR);
  ctx.fillStyle = C.dim;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) ctx.fillRect(PAD + i * 14, 20 + j * 12, 6, 6);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '500 22px Figtree, system-ui, sans-serif';
  if (!xr.plain) {       // on a screen the board is only the whiteboard's copy: nothing there to grip or wear
    ctx.fillText(xr.wrist ? 'On your wrist' : 'Grip the board to move it', PAD + 56, BOARD_BAR / 2 + 1);
    const bar = (id, label, x, w) => {
      ctx.fillStyle = C.head;
      ctx.fillRect(x, 8, w, BOARD_BAR - 16);
      ctx.strokeStyle = C.rule; ctx.lineWidth = 2; ctx.strokeRect(x + 1, 9, w - 2, BOARD_BAR - 18);
      ctx.fillStyle = C.ink;
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, BOARD_BAR / 2 + 1);
      ctx.textAlign = 'left';
      hits.push({ id, x, y: 0, w, h: BOARD_BAR });
    };
    bar('board:wrist', xr.wrist ? 'Put in the room' : 'Put on my wrist', W - PAD - 200, 200);
    if (!xr.wrist) bar('board:here', 'Bring here', W - PAD - 200 - 12 - 150, 150);
    if (xr.kit) bar('xr:settings', xr.settings ? 'Back to steps' : 'Settings', W - PAD - 200 - 12 - 150 - 12 - 170, 170);
  }
  ctx.translate(0, BOARD_BAR);
  if (xr.settings) { drawSettings(ctx, xr, hits); return hits; }
  ctx.fillStyle = C.head;
  ctx.fillRect(0, 0, W, 96);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = C.ink;
  ctx.font = '600 38px Figtree, system-ui, sans-serif';
  ctx.fillText(v.lab, PAD, 50);
  ctx.textAlign = 'right';
  ctx.fillStyle = C.dim;
  ctx.font = '30px Figtree, system-ui, sans-serif';
  ctx.fillText(v.total ? `Step ${v.n} of ${v.total}` : `Step ${v.n}`, W - PAD, 50);
  ctx.textAlign = 'left';

  let y = 124;
  const navTop = H - 132;
  const room = () => navTop - 16 - y;
  const text = (str, size, color, weight = '400', lead = 1.32) => {
    ctx.font = `${weight} ${size}px Figtree, system-ui, sans-serif`;
    ctx.fillStyle = color;
    for (const l of wrap(ctx, str, W - 2 * PAD)) {
      if (room() < size) return;
      ctx.fillText(l, PAD, y + size / 2);
      y += size * lead;
    }
  };
  const button = (id, label, x, w, h, opts = {}) => {
    ctx.fillStyle = opts.off ? C.btnOff : opts.on ? C.btnHot : opts.primary ? C.action : C.btn;
    ctx.fillRect(x, y, w, h);
    if (opts.on) { ctx.strokeStyle = C.gold; ctx.lineWidth = 4; ctx.strokeRect(x + 2, y + 2, w - 4, h - 4); }
    ctx.strokeStyle = C.rule; ctx.lineWidth = 2; if (!opts.on) ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = opts.off ? C.off : opts.primary ? '#FFFFFF' : C.ink;
    ctx.font = `${opts.weight || '500'} ${opts.size || 30}px Figtree, system-ui, sans-serif`;
    const lines = wrap(ctx, label, w - 32).slice(0, 2);
    lines.forEach((l, i) => ctx.fillText(l, x + 16, y + h / 2 + (i - (lines.length - 1) / 2) * (opts.size || 30) * 1.15));
    if (!opts.off) hits.push({ id, x, y: y + BOARD_BAR, w, h });
  };

  if (v.place) {
    ctx.font = '600 24px Figtree, system-ui, sans-serif';
    const w = ctx.measureText(v.place).width + 32;
    ctx.fillStyle = C.btn;
    ctx.fillRect(PAD, y, w, 40);
    ctx.fillStyle = C.dim;
    ctx.fillText(v.place, PAD + 16, y + 21);
    y += 60;
  }
  text(v.title, 46, C.ink, '700', 1.2);
  y += 8;
  for (const t of v.text) { text(t, 30, C.ink); y += 10; }
  const long = v.options.length > 2 || (v.todo || []).length > 2 || v.fields.length > 3 || v.feedback || chartCanvas;
  if (v.why && !long) { text('Why: ' + v.why, 26, C.dim); y += 8; }
  if (v.watch && !long) { text('Watch out: ' + v.watch, 26, C.warn); y += 8; }

  if (v.kind === 'tap') {
    text(v.done ? 'Done' : v.prompt + ' (point and pull the trigger)', 30, v.done ? C.open : C.gold, '600');
  }
  if (v.canMode && room() > 80) {
    button('mode:guided', 'Guided', PAD, (W - 2 * PAD - 12) / 2, 60, { on: !v.practice, size: 26 });
    button('mode:practice', 'Practice', PAD + (W - 2 * PAD + 12) / 2, (W - 2 * PAD - 12) / 2, 60, { on: v.practice, size: 26 });
    y += 72;
  }
  if (v.canHint && room() > 80) { button('hint', 'Show me this step (a hint)', PAD, W - 2 * PAD, 60, { size: 26 }); y += 72; }
  if (v.kind === 'do') {
    text((v.prompt || 'Do it on the model') + (v.todo.length ? ' (work the parts with your hands, or press here)' : ''), 28, C.gold, '600');
    y += 6;
    for (const o of v.todo) {
      if (room() < 76) break;
      button(o.id, o.label + (o.many && o.n ? '  ×' + o.n : '') + (o.done ? '  · done' : o.how ? '  · ' + o.how : ''), PAD, W - 2 * PAD, 68, { on: o.done, off: !o.open, size: 26 });
      y += 76;
    }
    if (v.progress) text(v.progress, 26, C.dim);
    if (v.canRedo && room() > 70) { button('redo', 'Undo and do this step again', PAD, W - 2 * PAD, 56, { size: 22 }); y += 64; }
  }
  if (v.kind === 'choice') {
    text(v.prompt, 30, C.gold, '600');
    y += 6;
    for (const o of v.options) {
      if (room() < 84) break;
      button(o.id, o.label, PAD, W - 2 * PAD, 78, { on: o.chosen, size: 28 });
      y += 88;
    }
  }
  if (v.kind === 'set') {
    if (v.prompt) text(v.prompt, 30, C.gold, '600');
    for (const f of v.fields) {
      if (room() < 70) break;
      ctx.fillStyle = C.dim;
      ctx.font = '26px Figtree, system-ui, sans-serif';
      ctx.fillText(f.label, PAD, y + 32);
      const x0 = 360;
      if (f.type === 'number') {
        button(`f:${f.key}:-1`, '−', x0, 90, 64, { size: 40 });
        ctx.fillStyle = C.ink;
        ctx.font = '600 30px Figtree, system-ui, sans-serif';
        ctx.fillText(f.value, x0 + 110, y + 32);
        button(`f:${f.key}:1`, '+', W - PAD - 90, 90, 64, { size: 40 });
      } else {
        const w = (W - PAD - x0 - (f.options.length - 1) * 8) / f.options.length;
        f.options.forEach((o, i) => button(o.id, o.label, x0 + i * (w + 8), w, 64, { on: o.chosen, size: 22 }));
      }
      y += 74;
    }
  }
  if (v.note) { y += 4; text(v.note, 24, C.dim); }
  if (v.kind === 'run') { y += 6; button('run', v.runLabel, PAD, W - 2 * PAD, 84, { primary: true, off: v.running, weight: '700', size: 34 }); y += 96; }
  if (chartCanvas && room() > 220) {
    const h = Math.min(room() - (v.feedback ? Math.min(v.feedback.length, 8) * 40 + 50 : 0), (W - 2 * PAD) * chartCanvas.height / chartCanvas.width);
    if (h > 160) {
      const w = h * chartCanvas.width / chartCanvas.height;
      ctx.drawImage(chartCanvas, (W - w) / 2, y, w, h);
      y += h + 14;
    }
  }
  if (v.feedback) {
    text(v.score, 30, C.gold, '700');
    for (const f of v.feedback) text((f.ok ? '' : '◆ ') + f.title, 26, f.ok ? C.open : C.bad, '500', 1.45);
  }
  if (note && room() > 90) {
    y += 8;
    text(note.title, 26, C.gold, '700');
    if (note.text) text(note.text, 24, C.dim);
  }

  y = navTop;
  const bw = (W - 3 * PAD) / 2;
  button('back', 'Back', PAD, bw, 92, { off: !v.canBack, size: 34 });
  if (v.last) button('restart', 'Start again', 2 * PAD + bw, bw, 92, { primary: true, size: 34 });
  else button('next', 'Next', 2 * PAD + bw, bw, 92, { primary: true, off: !v.canNext, weight: '700', size: 34 });
  return hits;
}


// The settings page of the board: how you move, how you turn, your height, which hand, and where to go.
function drawSettings(ctx, xr, hits) {
  const W = BOARD_W, o = xr.opt;
  let y = 44, col = 0;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = C.ink;
  ctx.font = '600 44px Figtree, system-ui, sans-serif';
  ctx.fillText('Settings', PAD, y + 22);
  y += 84;
  // a setting: its name, a few words, and its choices. Half-width ones sit two to a line.
  const row = (label, note, buttons, half = false) => {
    if (!half && col) { y += 162; col = 0; }
    const x0 = PAD + (half ? col * ((W - 2 * PAD + 24) / 2) : 0), wAll = half ? (W - 2 * PAD - 24) / 2 : W - 2 * PAD;
    ctx.fillStyle = C.ink;
    ctx.font = '600 30px Figtree, system-ui, sans-serif';
    ctx.fillText(label, x0, y + 16);
    ctx.fillStyle = C.dim;
    ctx.font = '400 23px Figtree, system-ui, sans-serif';
    ctx.fillText(note, x0, y + 50);
    const w = (wAll - (buttons.length - 1) * 12) / buttons.length;
    buttons.forEach(([id, text, on], i) => {
      const x = x0 + i * (w + 12), by = y + 76;
      ctx.fillStyle = on ? C.btnHot : C.btn;
      ctx.fillRect(x, by, w, 64);
      ctx.strokeStyle = on ? C.gold : C.rule;
      ctx.lineWidth = on ? 4 : 2;
      ctx.strokeRect(x + 2, by + 2, w - 4, 60);
      ctx.fillStyle = C.ink;
      ctx.font = '500 28px Figtree, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(text, x + w / 2, by + 33);
      ctx.textAlign = 'left';
      hits.push({ id, x, y: by + BOARD_BAR, w, h: 64 });
    });
    if (half && !col) col = 1; else { y += 162; col = 0; }
  };
  const common = () => {
    row('Main hand', 'Board goes on the other wrist.', [['xr:set:hand:right', 'Right', o.hand === 'right'], ['xr:set:hand:left', 'Left', o.hand === 'left']], true);
    row('Sounds', 'Clicks, grabs and jumps.', [['xr:set:sound:1', 'On', o.sound], ['xr:set:sound:0', 'Off', !o.sound]], true);
    row('Board', 'Light or dark.', [['xr:set:board:light', 'Light', o.board === 'light'], ['xr:set:board:dark', 'Dark', o.board !== 'light']], true);
    row('Button labels', 'Look at a hand, touch a button.', [['xr:set:tips:1', 'On', o.tips], ['xr:set:tips:0', 'Off', !o.tips]], true);
    row('Sharpness', 'From the next time you enter.', [['xr:set:sharp:standard', 'Standard', o.sharp !== 'high'], ['xr:set:sharp:high', 'High', o.sharp === 'high']], true);
  };
  const foot = (text) => {
    if (col) { y += 162; col = 0; }
    ctx.fillStyle = C.dim;
    ctx.font = '400 24px Figtree, system-ui, sans-serif';
    ctx.fillText(text, PAD, y + 10);
  };
  if (xr.ar) {
    // in your own room: how big the lab is, where it stands, and nothing about jumping or walking
    const a = xr.ar;
    row('The lab in your room', 'Full size on your floor, or a model on a table.', [['xr:ar:full', 'Full size', !a.mini], ['xr:ar:mini', 'Table-top model', a.mini]]);
    row('Where it stands', a.moving ? 'Hold the grip and move your hand. Add the trigger to turn it.' : 'Move it by hand, or bring the step in hand to where you are.',
      [['xr:ar:move', a.moving ? 'Done moving' : 'Move it by hand', a.moving], ['xr:ar:here', a.mini ? 'Bring it to me' : 'Bring this step to me', false]]);
    if (a.mini) row('Size of the model', 'About 1/' + Math.round(a.k) + ' of full size.', [['xr:ar:size:0', 'Smaller', false], ['xr:ar:size:1', 'Bigger', false]]);
    common();
    foot('Walk about your room to reach things. Y or B hides this board; X or A brings it.');
    return;
  }
  row('Moving', 'Jump with the stick, or glide.', [['xr:set:move:teleport', 'Jump', o.move === 'teleport'], ['xr:set:move:smooth', 'Walk', o.move === 'smooth']], true);
  row('Turning', 'Stick left or right.', [['xr:set:turn:snap', 'In steps', o.turn === 'snap'], ['xr:set:turn:smooth', 'Smoothly', o.turn === 'smooth']], true);
  row('Fade on jumps', 'A blink of black on moves.', [['xr:set:blink:1', 'On', o.blink], ['xr:set:blink:0', 'Off', !o.blink]], true);
  const cm = Math.round((o.height + (o.seated ? 0.4 : 0)) * 100);
  row('Your height', cm ? `Raised ${cm} cm` : 'As you stand', [['xr:height:-1', 'Lower', false], ['xr:height:1', 'Higher', false], ['xr:set:seated:' + (o.seated ? 0 : 1), 'Seated', o.seated]], true);
  common();
  if (xr.stations && xr.stations.length) row('Go to', 'Takes you straight there.', xr.stations.map(([view, name]) => ['xr:go:' + view, name, false]));
  foot('Y or B hides and shows this board. X or A brings it in front of you.');
}
