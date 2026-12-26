// The speed and stamina display. Five drawn ones and the plain bar: what they look like, and lighting them up as you go.
const Gauge = (() => {
  const LOOKS = [['corner', 'Racing corner'], ['arc', 'Speed arc'], ['wings', 'Arrow wings'], ['side', 'Beside the runner'], ['edge', 'Bottom edge'], ['bar', 'Plain bar']], TOP = 120, DARK = '#161c3a';
  let look = '', key = '', ticks = [], cells = [], lit = -1, was = '', g = null;
  const el = id => document.getElementById(id), rect = (x, y, w, h, c) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" class="${c}"/>`;
  // sizes = how big each dash's piece is: all 1, the last one less if only part of a dash fits
  function build(name, sizes, W) {
    const k = [name, sizes, W].join('/'); if (k === key) return; key = k; look = name; lit = -1; was = ''; el('meter').dataset.look = name; document.body.dataset.gauge = name; const s = el('gauge'); ticks = []; cells = []; if (name === 'bar') { s.innerHTML = ''; return; }
    let w = 290, h = 134, back = '', tick = '', stam = ''; const N = sizes.length, sum = sizes.reduce((a, b) => a + b, 0), hue = f => f > 0.72 ? 'c' : f > 0.4 ? 'b' : 'a';
    const cell = (x, y, cw, ch, up, k) => { back += rect(x - 3, y - 3, cw + 6, ch + 6, 'd'); stam += rect(x, y, cw, ch, 'e') + rect(x, y, cw, ch, 'sf'); cells.push({ k, x, y, w: cw, h: ch, up }); };
    const row = (x, y, wide, ch, up) => { const gap = Math.min(8, wide / N * 0.3), one = (wide - gap * (N - 1)) / sum; let a = x; sizes.forEach((z, k) => { cell(a, y, one * z, ch, up, k); a += one * z + gap; }); };
    if (name === 'arc') { const n = 25, cx = 145, cy = 116; for (let i = 0; i < n; i++) { const a = Math.PI * (1 - i / (n - 1)), t = `transform="translate(${(cx + Math.cos(a) * 124).toFixed(1)} ${(cy - Math.sin(a) * 92).toFixed(1)}) rotate(${(90 - a * 180 / Math.PI).toFixed(1)})"`; back += `<g ${t}>${rect(-5, -13, 10, 26, 'd')}</g>`; tick += `<g ${t}>${rect(-3, -11, 6, 22, 't ' + hue(i / n))}</g>`; } row(88, 114, 114, 11); }
    if (name === 'wings') { w = 620; h = 44; const per = Math.max(1, Math.round(12 / N)), n = per * N, step = Math.min(17, 220 / n); for (const d of [-1, 1]) for (let i = 0; i < n; i++) { const x = 310 + d * (62 + i * step), z = Math.min(1, step / 13); stam += `<path class="ch" d="M${x.toFixed(1)} 8h${(d * 9 * z).toFixed(1)}l${(d * 14 * z).toFixed(1)} 14l${(-d * 14 * z).toFixed(1)} 14h${(-d * 9 * z).toFixed(1)}l${(d * 14 * z).toFixed(1)} -14z"/>`; cells.push({ k: Math.floor(i / per), at: (i % per + 1) / per }); } }
    if (name === 'side') { w = 118; h = 104; const high = 92, gap = Math.min(7, high / N * 0.3), one = (high - gap * (N - 1)) / sum; let y = 98; sizes.forEach((z, k) => { y -= one * z; cell(4, y, 12, one * z, true, k); y -= gap; }); for (let i = 0; i < 5; i++) { back += rect(29 + i * 14, 90, 13, 9, 'd'); tick += rect(31 + i * 14, 92, 9, 5, 't ' + hue(i / 5)); } }
    if (name === 'edge') { w = W; h = 74; const n = 60, q = W / n, c = W / 2; back += rect(0, h - 20, W, 20, 'd') + `<path class="d" d="M${c - 150} ${h - 20}l24 -52h252l24 52z"/>`; for (let i = 0; i < n; i++) tick += rect(i * q + 2, h - 14, q - 4, 11, 't ' + hue(Math.abs(i - n / 2 + 0.5) / (n / 2))); const gap = Math.min(6, 54 / N * 0.3), one = (54 - gap * (N - 1)) / sum; for (const d of [-1, 1]) { let a = 56; sizes.forEach((z, k) => { const cw = one * z, x = d < 0 ? c - a - cw : c + a; stam += rect(x, 14 + a / 10, cw, 32 - a / 10, 'e') + rect(x, 14 + a / 10, cw, 32 - a / 10, 'sf'); cells.push({ k, x, y: 14 + a / 10, w: cw, h: 32 - a / 10, up: true }); a += cw + gap; }); } }
    if (name === 'corner') { w = 290; h = 124; const n = 16; for (let i = 0; i < n; i++) { const t = 12 + i * 3.4; back += rect(24 + i * 15, 70 - t, 12, t, 'd'); tick += rect(26 + i * 15, 72 - t, 8, t - 4, 't ' + hue(i / n)); } row(162, 86, 98, 28, true); back = `<g transform="translate(124 62) skewX(-12) translate(-124 -62)">${back}`; stam += '</g>'; }
    s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('width', w); s.setAttribute('height', h); s.innerHTML = name === 'corner' ? `${back}<g>${tick}</g><g id="gStam">${stam.replace(/<\/g>$/, '')}</g></g>` : `${back}<g>${tick}</g><g id="gStam">${stam}</g>`;
    ticks = [...s.querySelectorAll('.t')]; const f = [...s.querySelectorAll('.sf,.ch')]; cells.forEach((c, i) => c.el = f[i]); g = el('gStam');
  }
  function draw(speed, fills) {
    if (look === 'bar' || !look) return; const n = ticks.length, f = Math.min(1, speed / TOP), now = Math.round(f * n); if (n && now !== lit) { lit = now; ticks.forEach((e, i) => e.classList.toggle('on', look === 'edge' ? Math.abs(i - n / 2 + 0.5) / (n / 2) < f : i < now)); }
    const q = fills.map(v => Math.round(v * 100)).join(); if (q === was) return; was = q;
    for (const c of cells) { const v = fills[c.k] || 0; if (c.at) c.el.classList.toggle('on', v >= c.at - 0.01); else if (c.up) { c.el.setAttribute('y', (c.y + c.h * (1 - v)).toFixed(1)); c.el.setAttribute('height', (c.h * v).toFixed(1)); } else c.el.setAttribute('width', (c.w * v).toFixed(1)); if (!c.at) c.el.classList.toggle('full', v > 0.995); }
  }
  const box = () => (look === 'bar' ? el('stamBar') : g || el('gauge')).getBoundingClientRect();
  return { LOOKS, build, draw, box, get part() { return look === 'bar' ? el('stamBar') : g; }, get look() { return look; } };
})();
