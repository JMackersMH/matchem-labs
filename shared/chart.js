// The instrument PC's screen: a line chart that draws itself as the measurement runs, or an image that scans in.
// One canvas, shown in the panel and used as the texture of the monitor in the room.
import { UI } from './parts.js';

export class Chart {
  constructor(w = 960, h = 600) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d');
    this.data = null;
    this.onDraw = null;
    this.idle('No measurement yet');
  }

  idle(text, title = '') {
    this.data = null;
    const { ctx, canvas: c } = this;
    ctx.fillStyle = '#0B1020';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = UI.head;
    ctx.fillRect(0, 0, c.width, 54);
    ctx.fillStyle = UI.ink;
    ctx.font = '600 26px Figtree, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(title || 'Instrument PC', 24, 28);
    ctx.fillStyle = UI.dim;
    ctx.font = '28px Figtree, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, c.width / 2, c.height / 2);
    if (this.onDraw) this.onDraw();
  }

  set(data) {
    this.data = data;
    this.draw(0);
  }

  // p is how far through the measurement we are, 0 to 1.
  draw(p = 1) {
    const d = this.data;
    if (!d) return;
    const { ctx, canvas: c } = this;
    ctx.fillStyle = '#0B1020';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = UI.head;
    ctx.fillRect(0, 0, c.width, 54);
    ctx.fillStyle = UI.ink;
    ctx.font = '600 26px Figtree, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(d.title || '', 24, 28);
    if (d.chip) {
      ctx.font = '600 18px Figtree, system-ui, sans-serif';
      const w = ctx.measureText(d.chip).width + 24;
      ctx.fillStyle = '#1B2338';
      ctx.fillRect(c.width - w - 16, 14, w, 28);
      ctx.fillStyle = '#8C95AB';
      ctx.fillText(d.chip, c.width - w - 4, 29);
    }
    if (d.pixels && !d.image) {
      // a micrograph arrives as plain grey levels (so the simulation stays engine-free); make it a canvas once
      const im = document.createElement('canvas');
      im.width = d.pixels.w;
      im.height = d.pixels.h;
      const ictx = im.getContext('2d');
      const id = ictx.createImageData(im.width, im.height);
      for (let i = 0, j = 0; i < d.pixels.gray.length; i++, j += 4) { id.data[j] = id.data[j + 1] = id.data[j + 2] = d.pixels.gray[i]; id.data[j + 3] = 255; }
      ictx.putImageData(id, 0, 0);
      d.image = im;
    }
    if (d.image) this.drawImage(d, p);
    else this.drawLines(d, p);
    if (this.onDraw) this.onDraw();
  }

  drawImage(d, p) {
    const { ctx, canvas: c } = this;
    const top = 62, foot = 46;
    const h = c.height - top - foot, w = Math.min(c.width - 16, h * d.image.width / d.image.height);
    const x0 = (c.width - w) / 2;
    ctx.imageSmoothingEnabled = true;
    const rows = Math.max(1, Math.round(d.image.height * Math.min(1, p)));
    ctx.drawImage(d.image, 0, 0, d.image.width, rows, x0, top, w, h * rows / d.image.height);
    if (p < 1) {
      ctx.fillStyle = UI.open;
      ctx.fillRect(x0, top + h * rows / d.image.height, w, 2);
    }
    // the data bar under a micrograph: what it was taken with, and a scale bar
    ctx.fillStyle = '#000';
    ctx.fillRect(x0, top + h, w, foot - 6);
    ctx.fillStyle = '#fff';
    ctx.font = '22px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.caption || '', x0 + 12, top + h + (foot - 6) / 2);
    if (d.bar) {
      const bw = w * d.bar.frac;
      ctx.fillRect(x0 + w - bw - 14, top + h + 26, bw, 4);
      ctx.textAlign = 'right';
      ctx.fillText(d.bar.label, x0 + w - 14, top + h + 12);
    }
  }

  drawLines(d, p) {
    const { ctx, canvas: c } = this;
    const L = 104, R = 26, T = 84, B = 84;
    const W = c.width - L - R, H = c.height - T - B;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, total = 0;
    for (const s of d.series) {
      total += s.x.length;
      for (let i = 0; i < s.x.length; i++) {
        if (s.x[i] < x0) x0 = s.x[i];
        if (s.x[i] > x1) x1 = s.x[i];
        if (s.y[i] < y0) y0 = s.y[i];
        if (s.y[i] > y1) y1 = s.y[i];
      }
    }
    if (d.yMin != null) y0 = Math.min(y0, d.yMin);
    if (d.yFloor != null) y0 = d.yFloor;
    if (!(y1 > y0)) y1 = y0 + 1;
    const pad = (y1 - y0) * 0.06;
    y1 += pad;
    if (d.yFloor == null) y0 -= pad;
    const X = (v) => (d.xReverse ? L + (x1 - v) / (x1 - x0 || 1) * W : L + (v - x0) / (x1 - x0 || 1) * W);   // spectroscopists read wavenumber right to left
    const Y = (v) => T + H - (v - y0) / (y1 - y0) * H;

    ctx.strokeStyle = '#1B2338';
    ctx.lineWidth = 1;
    ctx.fillStyle = UI.dim;
    ctx.font = '22px Figtree, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const t of ticks(x0, x1, 8)) {
      ctx.beginPath(); ctx.moveTo(X(t), T); ctx.lineTo(X(t), T + H); ctx.stroke();
      ctx.fillText(label(t), X(t), T + H + 8);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const t of ticks(y0, y1, 6)) {
      ctx.beginPath(); ctx.moveTo(L, Y(t)); ctx.lineTo(L + W, Y(t)); ctx.stroke();
      ctx.fillText(label(t), L - 8, Y(t));
    }
    if (y0 < 0 && y1 > 0) {
      ctx.strokeStyle = '#34405E';
      ctx.beginPath(); ctx.moveTo(L, Y(0)); ctx.lineTo(L + W, Y(0)); ctx.stroke();
    }
    ctx.strokeStyle = '#34405E';
    ctx.strokeRect(L, T, W, H);
    ctx.fillStyle = UI.ink;
    ctx.font = '24px Figtree, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(d.xLabel || '', L + W / 2, c.height - 12);
    ctx.save();
    ctx.translate(24, T + H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = 'middle';
    ctx.fillText(d.yLabel || '', 0, 0);
    ctx.restore();

    // the series draw one after another, as the instrument measures them
    let budget = Math.round(total * Math.min(1, Math.max(0, p)));
    let lx = L + 12;
    ctx.save();
    ctx.beginPath();
    ctx.rect(L, T, W, H);
    ctx.clip();
    for (const s of d.series) {
      const n = Math.min(s.x.length, budget);
      budget -= n;
      if (n < 1) continue;
      ctx.strokeStyle = s.color || UI.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        if (i === 0) ctx.moveTo(X(s.x[i]), Y(s.y[i]));
        else ctx.lineTo(X(s.x[i]), Y(s.y[i]));
      }
      ctx.stroke();
      if (s.dots) {
        ctx.fillStyle = s.color || UI.gold;
        const every = Math.max(1, Math.floor(s.x.length / 60));
        for (let i = 0; i < n; i += every) { ctx.beginPath(); ctx.arc(X(s.x[i]), Y(s.y[i]), 3.5, 0, 7); ctx.fill(); }
      }
    }
    ctx.restore();
    ctx.font = '21px Figtree, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const s of d.series) {
      if (!s.name) continue;
      ctx.fillStyle = s.color || UI.gold;
      ctx.fillRect(lx, T - 16, 22, 4);
      ctx.fillStyle = UI.ink;
      ctx.fillText(s.name, lx + 28, T - 14);
      lx += 44 + ctx.measureText(s.name).width;
    }
  }
}

export function ticks(a, b, want) {
  const span = b - a;
  if (!(span > 0)) return [a];
  const raw = span / want;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 5, 10].map((k) => k * mag).find((s) => span / s <= want) || 10 * mag;
  const out = [];
  for (let t = Math.ceil(a / step - 1e-9) * step; t <= b + step * 1e-9; t += step) out.push(Math.abs(t) < step * 1e-9 ? 0 : t);
  return out;
}

function label(t) {
  const a = Math.abs(t);
  if (a === 0) return '0';
  if (a >= 100000 || a < 0.001) return t.toExponential(1).replace('e+', 'e');
  if (a >= 100) return String(Math.round(t));
  return String(Number(t.toPrecision(3)));
}
