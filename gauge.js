// The speed and stamina display. Five drawn ones and the plain bar: what they look like, and lighting them up as you go.
const Gauge = (() => {
  const LOOKS = [['corner', 'Racing corner'], ['arc', 'Speed arc'], ['wings', 'Arrow wings'], ['side', 'Beside the runner'], ['edge', 'Bottom edge'], ['bar', 'Plain bar']], TOP = 120, U = 4;
  let look = '', key = '', ticks = [], cells = [], lit = -1, was = '', g = null;
  const el = id => document.getElementById(id), rect = (x, y, w, h, c) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" class="${c}"/>`;
  // sizes = how big each dash's piece is: all 1, the last one less if only part of a dash fits
  function build(name, sizes, W) {
    const k = [name, sizes, W].join('/'); if (k === key) return; key = k; look = name; lit = -1; was = ''; el('meter').dataset.look = name; document.body.dataset.gauge = name; const s = el('gauge'); ticks = []; cells = []; if (name === 'bar') { s.innerHTML = ''; return; }
    // Everything sits on a grid of 4 px squares, and nothing is slanted: slopes and curves are steps
    let w = 292, h = 136, back = '', tick = '', stam = ''; const N = sizes.length, sum = sizes.reduce((a, b) => a + b, 0), hue = f => f > 0.72 ? 'c' : f > 0.4 ? 'b' : 'a', sn = v => Math.round(v / U) * U;
    const plate = (x, y, cw, ch) => rect(x - U, y, cw + U * 2, ch, 'd') + rect(x, y - U, cw, ch + U * 2, 'd'); // a dark box with its corners knocked off
    const blob = (x, y, cw, ch) => `<g class="px">${rect(x, y, cw, ch, 'm')}${rect(x, y, cw, U, 'l')}${rect(x, y + ch - U, cw, U, 's')}</g>`; // one lit square: light on top, shade below
    // One dash: a box that fills with squares, sideways or upward
    const cell = (x, y, cw, ch, up, k) => { x = sn(x); y = sn(y); cw = Math.max(U * 2, sn(cw)); ch = Math.max(U * 2, sn(ch)); back += plate(x, y, cw, ch); const L = up ? ch : cw, n = Math.max(1, Math.min(4, Math.floor((L + U) / (U * 4)))), P = Array.from({ length: n + 1 }, (_, i) => sn((L + U) * i / n)); for (let i = 0; i < n; i++) { const z = P[i + 1] - P[i] - U; stam += up ? blob(x, y + ch - P[i] - z, cw, z) : blob(x + P[i], y, z, ch); cells.push({ k, at: (i + 1) / n }); } };
    const row = (x, y, wide, ch, up) => { const gap = N > 6 ? U * 2 : U * 3, one = (wide - gap * (N - 1)) / sum; let a = x; sizes.forEach((z, k) => { cell(a, y, one * z, ch, up, k); a += one * z + gap; }); };
    if (name === 'arc') { const n = 25, cx = 146, cy = 116; for (let i = 0; i < n; i++) { const a = Math.PI * (1 - i / (n - 1)), x = sn(cx + Math.cos(a) * 128) - 4, y = sn(cy - Math.sin(a) * 96) - 8, big = i % 6 === 0 ? 4 : 0; back += rect(x - 4, y - 4 - big, 16, 24 + big, 'd'); tick += rect(x, y - big, 8, 16 + big, 't ' + hue(i / n)); } row(84, 116, 124, 12); }
    if (name === 'wings') { w = 620; h = 48; const per = Math.max(1, Math.round(6 / N)), n = per * N, step = Math.max(16, sn(Math.min(28, 236 / n))), T = step > 20 ? 12 : 8; for (const d of [-1, 1]) for (let i = 0; i < n; i++) { const x = 308 + d * (64 + i * step), at = (o, wd) => d > 0 ? x + o : x - o - wd; let g = ''; for (let r = 0; r < 7; r++) { const o = (3 - Math.abs(r - 3)) * U; back += rect(at(o, T) - 4, 4 + r * U, T + 8, 12, 'd'); g += rect(at(o, T), 8 + r * U, T, U, r === 0 ? 'l' : r === 6 ? 's' : 'm'); } stam += `<g class="px">${g}</g>`; cells.push({ k: Math.floor(i / per), at: (i % per + 1) / per }); } }
    if (name === 'side') { w = 120; h = 108; const high = 92, gap = N > 5 ? U * 2 : U * 3, one = (high - gap * (N - 1)) / sum; let y = 100; sizes.forEach((z, k) => { y -= one * z; cell(4, y, 12, one * z, true, k); y -= gap; }); for (let i = 0; i < 5; i++) { back += rect(32 + i * 16, 92, 16, 16, 'd'); tick += rect(36 + i * 16, 96, 8, 8, 't ' + hue(i / 5)); } }
    if (name === 'edge') { w = W; h = 76; const n = 48, q = W / n, c = sn(W / 2); back += rect(0, h - 20, W, 20, 'd'); for (let r = 0; r < 14; r++) { const y = h - 24 - r * U, z = 152 - Math.floor(r / 2) * U; back += rect(c - z, y, z * 2, U, 'd'); } for (let i = 0; i < n; i++) tick += rect(sn(i * q) + 2, h - 14, sn((i + 1) * q) - sn(i * q) - 4, 12, 't ' + hue(Math.abs(i - n / 2 + 0.5) / (n / 2))); const gap = N > 6 ? U : U * 2, one = (60 - gap * (N - 1)) / sum; for (const d of [-1, 1]) { let a = 56; sizes.forEach((z, k) => { const cw = one * z; cell(d < 0 ? c - a - cw : c + a, 16, cw, 32, true, k); a += cw + gap; }); } }
    if (name === 'corner') { w = 292; h = 124; const n = 16; for (let i = 0; i < n; i++) { const t = 12 + (i >> 1) * 8; back += rect(12 + i * 16, 72 - t, 16, t + 4, 'd'); tick += rect(16 + i * 16, 76 - t, 8, t - 4, 't ' + hue(i / n)); } }
    s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('width', w); s.setAttribute('height', h); s.innerHTML = `${back}<g>${tick}</g><g id="gStam">${stam}</g>`;
    ticks = [...s.querySelectorAll('.t')]; const f = [...s.querySelectorAll('.px')]; cells.forEach((c, i) => c.el = f[i]); g = el('gStam');
  }
  function draw(speed, fills) {
    if (look === 'bar' || !look) return; const n = ticks.length, f = Math.min(1, speed / TOP), now = Math.round(f * n); if (n && now !== lit) { lit = now; ticks.forEach((e, i) => e.classList.toggle('on', look === 'edge' ? Math.abs(i - n / 2 + 0.5) / (n / 2) < f : i < now)); }
    const q = fills.map(v => Math.round(v * 100)).join(); if (q === was) return; was = q; for (const c of cells) c.el.classList.toggle('on', (fills[c.k] || 0) >= c.at - 0.01);
  }
  const box = () => (look === 'bar' || look === 'corner' ? el('stamBar') : g || el('gauge')).getBoundingClientRect();
  return { LOOKS, build, draw, box, get part() { return look === 'bar' || look === 'corner' ? el('stamBar') : g; }, get look() { return look; } };
})();
