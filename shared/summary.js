// A finished run, as something to keep: what was done, what each choice led to, and the score. It is made when the
// reader reaches the result, kept on the device (the last thirty, under "Your runs" on the labs page), and can be
// printed or saved as a page of its own. Nothing here draws or touches the page, so it runs under `node --test`.

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// wf: the workflow at its result step. when: an ISO date.
export function summaryOf(wf, when) {
  const v = wf.view(), items = (v.feedback || []).map((f) => ({ ok: !!f.ok, title: f.title, text: f.text || '' }));
  return {
    lab: wf.lab.name, labId: wf.lab.id, route: wf.route ? (wf.route.name || wf.route.label || wf.route.id) : '', when,
    mode: wf.practice ? 'Practice' : 'Guided', hints: wf.practice ? wf.hints || 0 : null,
    right: items.filter((x) => x.ok).length, total: items.length, items,
  };
}
export const sameRun = (a, b) => !!a && !!b && a.labId === b.labId && a.route === b.route && a.mode === b.mode && JSON.stringify(a.items) === JSON.stringify(b.items);
// the list of kept runs with one more at the front: the same run is not kept twice, and only the newest `most` stay
export function keepRun(list, s, most = 30) {
  const old = Array.isArray(list) ? list : [];
  if (sameRun(old[0], s)) return old;
  return [s, ...old].slice(0, most);
}
const day = (iso) => { const d = new Date(iso); return isNaN(d) ? String(iso) : d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
export function summaryBody(s, chart = '') {
  const rows = s.items.map((f) => `<li class="${f.ok ? 'ok' : 'bad'}"><b>${f.ok ? '✓' : '◆'} ${esc(f.title)}</b><span>${esc(f.text)}</span></li>`).join('');
  return `<article class="run"><h2>${esc(s.lab)}${s.route ? ' · ' + esc(s.route) : ''}</h2>
<p class="meta">${esc(day(s.when))} · ${esc(s.mode)}${s.hints != null ? ' · ' + (s.hints ? s.hints + ' hint' + (s.hints === 1 ? '' : 's') + ' used' : 'no hints') : ''}</p>
<p class="score">${s.right} of ${s.total} right</p>
${chart ? `<img alt="The data from this run" src="${chart}">` : ''}
<ul>${rows}</ul></article>`;
}
export const SUMMARY_CSS = `body{font-family:Figtree,system-ui,sans-serif;color:#1E1C19;background:#FBFAF7;max-width:760px;margin:32px auto;padding:0 20px;line-height:1.45}
h1{font-size:22px;font-weight:600}h2{font-size:20px;font-weight:600;margin:0 0 4px}.meta{color:#6E685E;margin:0 0 8px}.score{font-size:18px;font-weight:600;color:#007DB8;margin:0 0 12px}
img{max-width:100%;border:1px solid #CFC9BE;margin:0 0 12px}ul{list-style:none;padding:0;margin:0}li{border-top:1px solid #CFC9BE;padding:10px 0}li b{display:block;font-weight:600}li.bad b{color:#B45F0A}li span{color:#3A362F}
.run{border:1px solid #CFC9BE;background:#fff;padding:20px;margin:0 0 20px;break-inside:avoid}.foot{color:#6E685E;font-size:13px}
button{font:inherit;padding:8px 14px;border:1px solid #CFC9BE;background:#fff;cursor:pointer;margin:0 8px 16px 0}@media print{button,.noprint{display:none}body{background:#fff;margin:0}}`;
// a whole page for one run: opened to print, or downloaded
export function summaryPage(s, chart = '') {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(s.lab)}: run summary</title><style>${SUMMARY_CSS}</style></head>
<body><h1>Run summary</h1><button onclick="print()">Print or save as PDF</button>${summaryBody(s, chart)}
<p class="foot">A teaching simulation: the data are generated. Your facility's own procedures come first.</p></body></html>`;
}
