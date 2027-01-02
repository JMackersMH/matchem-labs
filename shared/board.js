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
  ctx.setTransform(xr.px || BOARD_PX, 0, 0, xr.px || BOARD_PX, 0, 0);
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
    ctx.fillText(xr.wrist ? 'On your wrist' : xr.dragging ? 'Stick: further or nearer' : xr.pinned ? 'Pinned here · grip to move' : 'Grip the board to move it', PAD + 56, BOARD_BAR / 2 + 1);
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
  if (xr.tabs) {         // the whiteboard: the step in hand, or the whole method to page through
    const tab = (id, label, x, w, on) => {
      ctx.fillStyle = on ? C.action : C.head;
      ctx.fillRect(x, 6, w, BOARD_BAR - 12);
      ctx.fillStyle = on ? '#FFFFFF' : C.ink;
      ctx.font = '600 22px Figtree, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, BOARD_BAR / 2 + 1);
      ctx.textAlign = 'left';
      hits.push({ id, x, y: 0, w, h: BOARD_BAR });
    };
    tab('wall:step', 'This step', W - PAD - 2 * 220 - 12, 220, !xr.method);
    tab('wall:method', 'The whole method', W - PAD - 220, 220, !!xr.method);
  }
  ctx.translate(0, BOARD_BAR);
  if (xr.method) { drawMethod(ctx, v, xr.method, hits); return hits; }
  if (xr.teach) { drawTeach(ctx, xr, hits); return hits; }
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
    if (room() > 40) text('Kept under "Your runs" on the labs page, on this headset.', 22, C.dim);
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


// The controls, learnt by doing: what the first visit to a headset shows. Each line is ticked when the wearer has
// done it once. `o` is their settings (walking or jumping), `ar` whether the lab stands in their own room (where
// they walk on their own feet, so there is nothing to learn about moving).
export function teachList(o = {}, ar = false) {
  const list = [['press', 'Press a button', 'Point at "I can press" below and pull the trigger (front finger).']];
  if (!ar) {
    list.push(o.move === 'smooth' ? ['jump', 'Walk', 'Push the stick of your other hand the way you want to go.'] : ['jump', 'Jump to a spot', 'Push a stick forward, aim the arc at the floor, let go.']);
    list.push(['turn', 'Turn round', 'Flick a stick left or right.']);
  }
  list.push(['move', 'Move this board', 'Point at it, hold the grip (middle finger) and move your hand.']);
  list.push(['grab', 'Pick something up', 'Point at a small thing. Hold grip and trigger together; let go to put it back.']);
  return list.map(([id, title, how]) => ({ id, title, how }));
}
function drawTeach(ctx, xr, hits) {
  const W = BOARD_W, H = BOARD_H - BOARD_BAR, rows = teachList(xr.opt, !!xr.ar), did = xr.teach.did;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = C.ink;
  ctx.font = '600 44px Figtree, system-ui, sans-serif';
  ctx.fillText('The controls', PAD, 66);
  ctx.fillStyle = C.dim;
  ctx.font = '400 28px Figtree, system-ui, sans-serif';
  ctx.fillText('Try each one. It is ticked when you have done it.', PAD, 118);
  let y = 164;
  for (const r of rows) {
    const ok = !!did[r.id];
    ctx.fillStyle = ok ? C.btnHot : C.btn;
    ctx.fillRect(PAD, y, W - 2 * PAD, 136);
    ctx.strokeStyle = ok ? C.gold : C.rule; ctx.lineWidth = ok ? 4 : 2;
    ctx.strokeRect(PAD + 2, y + 2, W - 2 * PAD - 4, 132);
    ctx.strokeStyle = ok ? C.action : C.dim; ctx.lineWidth = 4;
    ctx.strokeRect(PAD + 24, y + 42, 52, 52);
    if (ok) { ctx.fillStyle = C.action; ctx.font = '700 44px Figtree, system-ui, sans-serif'; ctx.fillText('✓', PAD + 32, y + 70); }
    ctx.fillStyle = C.ink;
    ctx.font = '600 34px Figtree, system-ui, sans-serif';
    ctx.fillText(r.title, PAD + 104, y + 46);
    ctx.fillStyle = C.dim;
    ctx.font = '400 25px Figtree, system-ui, sans-serif';
    wrap(ctx, r.how, W - 2 * PAD - 128).slice(0, 2).forEach((l, i) => ctx.fillText(l, PAD + 104, y + 88 + i * 30));
    y += 150;
  }
  const btn = (id, label, by, primary) => {
    ctx.fillStyle = primary ? C.action : C.btn;
    ctx.fillRect(PAD, by, W - 2 * PAD, 84);
    ctx.strokeStyle = C.rule; ctx.lineWidth = 2; ctx.strokeRect(PAD + 1, by + 1, W - 2 * PAD - 2, 82);
    ctx.fillStyle = primary ? '#FFFFFF' : C.ink;
    ctx.font = '600 32px Figtree, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, W / 2, by + 43);
    ctx.textAlign = 'left';
    hits.push({ id, x: PAD, y: by + BOARD_BAR, w: W - 2 * PAD, h: 84 });
  };
  if (!did.press) btn('teach:press', 'I can press', y + 6, false);
  ctx.fillStyle = C.dim;
  ctx.font = '400 24px Figtree, system-ui, sans-serif';
  const notes = ['Grip alone, then twist your wrist: turns a tap or a knob.', 'Y or B hides this board. X or A brings it to you.', 'With no controllers: pinch finger and thumb to press.'];
  notes.forEach((t, i) => ctx.fillText(t, PAD, y + 124 + i * 34));
  const all = rows.every((r) => did[r.id]);
  btn('teach:done', all ? 'Start the job' : 'Skip the rest and start', H - 112, true);
}

// The whole method, on the whiteboard: every step of the job in order, the ones done ticked, the one in hand marked,
// a page at a time. In practice the steps still to come are not given away.
function drawMethod(ctx, v, m, hits) {
  const W = BOARD_W, H = BOARD_H - BOARD_BAR;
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
  ctx.fillText(`Page ${m.page + 1} of ${m.pages}`, W - PAD, 50);
  ctx.textAlign = 'left';
  let y = 120;
  if (!m.rows.length) { ctx.fillStyle = C.dim; ctx.font = '30px Figtree, system-ui, sans-serif'; ctx.fillText('Choose what to do first: the steps are listed here after that.', PAD, y + 20); }
  for (const r of m.rows) {
    if (r.now) { ctx.fillStyle = C.btnHot; ctx.fillRect(PAD - 12, y, W - 2 * PAD + 24, 84); ctx.fillStyle = C.action; ctx.fillRect(PAD - 12, y, 8, 84); }
    ctx.fillStyle = r.done ? C.action : r.now ? C.ink : C.dim;
    ctx.font = '600 30px Figtree, system-ui, sans-serif';
    ctx.fillText(r.done ? '✓' : String(r.n), PAD + 10, y + 43);
    ctx.fillStyle = r.hidden ? C.off : r.done ? C.dim : C.ink;
    ctx.font = `${r.now ? '700' : '500'} 30px Figtree, system-ui, sans-serif`;
    let t = r.hidden ? 'Still to come' : r.title;
    while (t.length > 4 && ctx.measureText(t).width > W - 2 * PAD - 300) t = t.slice(0, -2).trimEnd() + '…';
    ctx.fillText(t, PAD + 74, y + 43);
    if (r.place && !r.hidden) { ctx.textAlign = 'right'; ctx.fillStyle = C.dim; ctx.font = '400 24px Figtree, system-ui, sans-serif'; ctx.fillText(r.place, W - PAD, y + 43); ctx.textAlign = 'left'; }
    ctx.fillStyle = C.rule;
    ctx.fillRect(PAD, y + 90, W - 2 * PAD, 2);
    y += 94;
  }
  y = H - 132;
  const bw = (W - 3 * PAD) / 2;
  const btn = (id, label, x, off) => {
    ctx.fillStyle = off ? C.btnOff : C.btn;
    ctx.fillRect(x, y, bw, 92);
    ctx.strokeStyle = C.rule; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, bw - 2, 90);
    ctx.fillStyle = off ? C.off : C.ink;
    ctx.font = '500 34px Figtree, system-ui, sans-serif';
    ctx.fillText(label, x + 16, y + 46);
    if (!off) hits.push({ id, x, y: y + BOARD_BAR, w: bw, h: 92 });
  };
  btn('wall:page:-1', 'Earlier steps', PAD, m.page <= 0);
  btn('wall:page:1', 'Later steps', 2 * PAD + bw, m.page >= m.pages - 1);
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
    row('Frame rate', 'A readout over the board.', [['xr:set:fps:1', 'Show', o.fps], ['xr:set:fps:0', 'Hide', !o.fps]], true);
    row('Board stays', 'With you, or where you put it.', [['xr:set:pin:0', 'With me', !o.pin], ['xr:set:pin:1', 'Pinned', o.pin]], true);
    row('The controls', 'A half-minute run through.', [['xr:teach', 'Show me', false]], true);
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
