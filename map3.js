// The map of a level as a small pixel picture in 3D that turns slowly, and the picture of a checkpoint where you put your launch point.
// Everything is drawn into a little grid of pixels with a depth for each one, and the page blows it up.
const Map3 = (() => {
  const DIG = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71122', '75757', '75717'], rgb = h => (255 << 24 | (h & 255) << 16 | (h >> 8 & 255) << 8 | h >> 16) >>> 0, mix = (a, b, k) => [16, 8, 0].reduce((o, s) => o | Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * k) << s, 0);
  let now = null, yaw = 0.6, was = 0, id = '', spin = 0, run = 0;
  const hexOf = (el, n, d) => { const v = getComputedStyle(el).getPropertyValue(n).trim(), m = v.match(/^#([0-9a-f]{6})$/i), r = v.match(/^rgb\((\d+), ?(\d+), ?(\d+)\)$/); return m ? parseInt(m[1], 16) : r ? r[1] << 16 | r[2] << 8 | +r[3] : d; };
  // A little screen: colours, depths, and the few shapes needed
  function grid(cv, scale) {
    const w = cv.width = Math.max(40, Math.round((cv.clientWidth || 440) / scale)), h = cv.height = Math.max(30, Math.round((cv.clientHeight || 180) / scale)), g = cv.getContext('2d'), im = g.createImageData(w, h), px = new Uint32Array(im.data.buffer), z = new Float32Array(w * h);
    const dot = (x, y, d, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x; if (d > z[i]) return; z[i] = d; px[i] = c; };
    return { w, h, px, dot, clear(c) { px.fill(c); z.fill(1e9); }, show() { g.putImageData(im, 0, 0); }, box(x, y, a, b, d, c) { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) dot(x + i, y + j, d, c); },
      line(p, q, c, fat = 1, lift = 0) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])))); if (n > 4000) return; for (let i = 0; i <= n; i++) { const f = i / n, x = Math.round(p[0] + (q[0] - p[0]) * f), y = Math.round(p[1] + (q[1] - p[1]) * f), d = p[2] + (q[2] - p[2]) * f - lift; for (let a = 0; a < fat; a++) for (let b = 0; b < fat; b++) dot(x + a, y + b, d, c); } },
      num(n, x, y, d, c) { for (const s of String(n)) { DIG[s === 'S' ? 5 : +s].split('').forEach((r, j) => { for (let i = 0; i < 3; i++) if (+r >> (2 - i) & 1) dot(x + i, y + j, d, c); }); x += 4; } } };
  }
  const MAN = [[' ##  ', ' ##  ', '###  ', ' ### ', ' ##  ', '#  # ', '#   #'], [' ##  ', ' ##  ', ' ### ', '###  ', ' ##  ', ' ##  ', ' # # ']];
  function man(G, x, y, d, f, c, edge, z = 1) { const m = MAN[f & 1]; for (const [on, col] of [[1, edge], [0, c]]) m.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '#') { const X = x + (i - 2) * z, Y = y + (j - 6) * z; if (on) G.box(X - 1, Y - 1, z + 2, z + 2, d, col); else G.box(X, Y, z, z, d - 0.5, col); } }); }
  // o = { id, c: { route, gates }, ran: [[x,y,z]], pick: n or undefined, dur: seconds for one run, still, spot: () => { p, dir }, choose: n => {} }
  function show(cv, o) {
    const R = o.c.route, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of R) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); }
    const mid = lo.map((v, a) => (v + hi[a]) / 2), rad = Math.max(30, ...R.map(p => Math.hypot(p[0] - mid[0], p[2] - mid[2]))), tall = Math.max(8, hi[1] - lo[1]), floor = lo[1] - Math.max(rad * 0.06, tall * 0.08); let len = 0; const at = [0]; for (let i = 1; i < R.length; i++) at.push(len += Math.hypot(...R[i].map((v, a) => v - R[i - 1][a])));
    if (id !== o.id) { id = o.id; yaw = 0.6; run = 0; } const el = { cv, o, R, mid, rad, tall, floor, at, len, G: null, hits: [], drag: null, C: null };
    cv.onpointerdown = e => { el.drag = [e.clientX, e.clientX]; cv.setPointerCapture?.(e.pointerId); }; cv.onpointermove = e => { if (el.drag) { yaw -= (e.clientX - el.drag[1]) * 0.012; el.drag[1] = e.clientX; draw(el); } else if (o.choose) cv.style.cursor = near(el, e) >= 0 ? 'pointer' : ''; };
    cv.onpointerup = e => { const d = el.drag; el.drag = null; if (d && Math.abs(e.clientX - d[0]) < 5 && o.choose) { const n = near(el, e); if (n >= 0) o.choose(n); } }; cv.onpointercancel = () => { el.drag = null; }; now = el; draw(el);
  }
  // As big as it can be without ever leaving the picture while it turns
  function fit(el, G, P, F) {
    const cp = Math.cos(P), sp = Math.sin(P); let X = 1, up = -1e9, dn = 1e9; for (let t = 0; t < 32; t++) { const s = Math.sin(t * Math.PI / 16), c = Math.cos(t * Math.PI / 16); for (const p of el.R) for (const Y of [p[1], el.floor]) { const x = p[0] - el.mid[0], y = Y - el.mid[1], z = p[2] - el.mid[2], b = x * s + z * c, q = F / (F + b * cp / el.rad), v = (y * cp + b * sp) * q; X = Math.max(X, Math.abs(x * c - z * s) * q); up = Math.max(up, v); dn = Math.min(dn, v); } }
    const k = Math.min((G.w / 2 - 8) / X, (G.h - 22) / Math.max(1, up - dn)); el.dy = (up + dn) / 2 * k + 5; return k;
  }
  function near(el, e) { const r = el.cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * el.G.w, y = (e.clientY - r.top) / r.height * el.G.h; let b = -1, m = 9; for (const [n, a, c, d] of el.hits) { const q = Math.hypot(a - x, c - y) + d * 1e-6; if (q < m) { m = q; b = n; } } return b; }
  function draw(el) {
    const { cv, o, R, mid, rad, tall, floor, at, len } = el; if (!el.G) { el.G = grid(cv, o.scale || 3); const f = (n, d) => hexOf(cv, n, d); el.C = { bg: f('--deep', 0x0d122b), way: f('--cyan', 0x6fe0ff), gold: f('--gold', 0xffd23f), go: f('--coral', 0xff6f57), text: f('--text', 0xf6f1e4), line: f('--line', 0x4a5aa0), raise: f('--raise', 0x2e3a72) }; }
    const G = el.G, C = el.C, P = 0.36, cp = Math.cos(P), sp = Math.sin(P), sy = Math.sin(yaw), cy = Math.cos(yaw), F = 3.4, k = el.k = el.k || fit(el, G, P, F);
    const to = p => { const x = p[0] - mid[0], y = p[1] - mid[1], z = p[2] - mid[2], a = x * cy - z * sy, b = x * sy + z * cy, d = b * cp - y * sp, s = k * F / (F + b * cp / rad); return [G.w / 2 + a * s, G.h / 2 + el.dy - (y * cp + b * sp) * s, d + rad * 2]; };
    G.clear(rgb(C.bg)); const far = d => Math.max(0, Math.min(1, (d / rad - 1) / 2)), lit = (c, d, m = 0.6) => rgb(mix(c, C.bg, far(d) * m));
    // the floor: a square of dots that turns along, so you can see that it turns
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { if (Math.hypot(i, j) > 8.2) continue; const q = to([mid[0] + i * rad / 7.4, floor, mid[2] + j * rad / 7.4]); G.dot(q[0], q[1], q[2] + rad, lit(i % 4 && j % 4 ? C.raise : C.line, q[2], 0.5)); }
    // the way, standing on a see-through wall down to the floor
    for (let i = 1; i < R.length; i++) {
      const a = R[i - 1], b = R[i], p = to(a), q = to(b), n = Math.max(1, Math.min(400, Math.ceil(Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) / 3)));
      for (let s = 0; s < n; s++) { const f = s / n, m = a.map((v, c) => v + (b[c] - v) * f), t = to(m), u = to([m[0], floor, m[2]]), x = Math.round(t[0]), c1 = lit(mix(C.way, C.bg, 0.55), t[2]), y1 = Math.round(u[1]); for (let y = Math.round(t[1]) + 2, w = 0; y <= y1; y++, w++) if (((x + y) & 1) === 0 && (w < 5 || (x & 1) === 0 && (y & 3) === 0)) G.dot(x, y, t[2] + 1, c1); }
      const d = (p[2] + q[2]) / 2; G.line(p, q, lit(C.way, d), 2);
    }
    if (o.ran) for (let i = 1; i < o.ran.length; i++) { const p = to(o.ran[i - 1]), q = to(o.ran[i]); G.line(p, q, lit(0xff4d8d, p[2], 0.4), 1, rad * 0.02); }
    // checkpoints
    el.hits = []; o.c.gates.forEach((g, n) => { const last = n === o.c.gates.length - 1; if (o.pick !== undefined ? last : !n) return; const q = to(n ? g.p : R[0]), x = Math.round(q[0]), y = Math.round(q[1]), on = o.pick === n, top = -rad * 3 + q[2] * 0.01 - (on ? rad : 0);
      if (o.pick === undefined) { G.box(x - 2, y - 2, 5, 5, q[2] - rad * 0.05, lit(0x161c3a, q[2], 0.3)); G.box(x - 1, y - 1, 3, 3, q[2] - rad * 0.06, lit(last ? C.go : C.text, q[2], 0.35)); return; }
      const w = n > 9 ? 9 : 7, h = 9, X = x - (w >> 1), Y = y - (on ? 15 : 4); if (on) G.box(x, y - 6, 1, 6, top + 0.02, rgb(C.gold)); G.box(X - 1, Y - 1, w + 2, h + 2, top + 0.02, rgb(0x0b1030)); G.box(X, Y, w, h, top + 0.01, rgb(on ? C.gold : mix(C.raise, C.text, 0.12))); G.num(n || 'S', X + (n > 9 ? 1 : 2), Y + 2, top, rgb(on ? 0x161c3a : 0xffffff)); el.hits.push([n, x, y, q[2]]); });
    // where you are launched, with a line the way you will fly
    const L = o.spot && o.spot(); if (L) { const a = to(L.p), b = to(L.p.map((v, i) => v + L.dir[i] * rad * 0.2)), t = -rad * 9; G.line([a[0], a[1], t], [b[0], b[1], t], rgb(C.go), 2); G.box(Math.round(b[0]) - 1, Math.round(b[1]) - 1, 4, 4, t, rgb(C.go)); G.box(Math.round(a[0]) - 2, Math.round(a[1]) - 2, 5, 5, t - 1, rgb(0x161c3a)); G.box(Math.round(a[0]) - 1, Math.round(a[1]) - 1, 3, 3, t - 2, rgb(0xffffff)); }
    if (o.dur) { const s = (run / o.dur % 1) * len; let i = 1; while (i < R.length - 1 && at[i] < s) i++; const f = (s - at[i - 1]) / (at[i] - at[i - 1] || 1), q = to(R[i - 1].map((v, a) => v + (R[i][a] - v) * f)); man(G, Math.round(q[0]), Math.round(q[1]) - 1, q[2] - rad * 0.12, o.still ? 0 : run * 7 | 0, rgb(C.gold), rgb(0x10163a), 2); }
    G.show();
  }
  // Twenty pictures a second while it is on screen, one full turn in half a minute
  function step(t) { const el = now; if (!el) return; if (!el.cv.isConnected) { now = null; return; } const dt = (t - was) / 1000; if (dt < 0.048) return; was = t; if (!el.cv.offsetParent) return; if (el.o.still) return; const q = Math.min(0.1, dt); run += q; if (!el.drag) yaw += q * Math.PI * 2 / 30; draw(el); }
  function loop(t) { step(t); requestAnimationFrame(loop); } requestAnimationFrame(loop);

  // ---------- the checkpoint as you come to it, with you as a dot to drag about. g = gate, s = the launch point, wide and high = metres shown ----------
  function pad(cv, g, s, B, on) {
    const G = grid(cv, 4), f = (n, d) => hexOf(cv, n, d), bg = f('--deep', 0x0d122b), gold = f('--gold', 0xffd23f), line = f('--line', 0x4a5aa0), way = f('--cyan', 0x6fe0ff), go = f('--coral', 0xff6f57), top = !!g.n[1], w = G.w, h = G.h, m = w >> 1; G.clear(rgb(bg));
    const base = h - 7, X = v => Math.round(m + v * (w / 2 - 10)), Y = v => Math.round(base - 1 - v * (h - 20)), put = (x, y, a, b, c, d = 5) => G.box(x, y, a, b, d, rgb(c));
    for (let y = 3; y < h; y += 6) for (let x = 3; x < w; x += 6) G.dot(x, y, 9, rgb(mix(bg, line, 0.55)));
    if (top) { put(4, 4, w - 8, h - 8, line, 8); put(6, 6, w - 12, h - 12, mix(bg, way, 0.16), 7); for (let y = 9; y < h - 8; y += 5) for (let x = 9 + (y % 2) * 2; x < w - 8; x += 5) G.dot(x, y, 6, rgb(mix(bg, way, 0.45))); }
    else { put(0, base, w, h - base, mix(bg, line, 0.7), 8); put(0, base, w, 1, line, 7); for (const x of [2, w - 6]) for (let y = 3, n = 0; y < base; y += 4, n++) put(x, y, 4, 4, n & 1 ? 0xffffff : way); if (!g.tall) for (let x = 6, n = 0; x < w - 6; x += 5, n++) put(x, 2, Math.min(5, w - 6 - x), 3, n & 1 ? way : 0xffffff); }
    const x = X(s.side), y = top ? Math.round(h / 2 - s.fore * (h / 2 - 12)) : Y(B.high ? s.up / B.high : 0), T = s.turn / 57.3, V = s.tilt / 57.3; if (!top) { for (let q = y + 2; q < base; q += 2) G.dot(x, q, 4, rgb(mix(bg, gold, 0.6))); if (on) G.line([x, y - 4, 2], [x + Math.sin(T) * Math.cos(V) * 12, y - 4 - Math.sin(V) * 12, 2], rgb(go), 2); }
    if (on || top) man(G, x, y, 1, 0, rgb(on ? gold : 0xffffff), rgb(0x10163a)); else man(G, x, y, 1, 0, rgb(mix(bg, 0xffffff, 0.5)), rgb(0x10163a)); G.show();
    return e => { const r = cv.getBoundingClientRect(), a = (e.clientX - r.left) / r.width * w, b = (e.clientY - r.top) / r.height * h, c = (v, l) => Math.max(l, Math.min(1, v)); return top ? { side: c((a - m) / (w / 2 - 10), -1), fore: c((h / 2 - b - 3) / (h / 2 - 12), -1) } : { side: c((a - m) / (w / 2 - 10), -1), up: c((base - 1 - b - 3) / (h - 20), 0) * B.high }; };
  }
  return { show, pad, draw: () => now && now.cv.isConnected && draw(now), step, get yaw() { return yaw; } };
})();
