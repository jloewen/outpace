// Tower storeys and island shapes. Towers climb from the west deck (h 0) to the east deck (h 24) and back to the west deck (h 48).
// Each storey is built as two half-climbs, so a side of the tower can carry one, both, or neither.
{
  const A = World.add, { min, max, round, abs, floor, sin, cos, sign, PI } = Math, half = v => round(v * 2) / 2;

  // ---------- tower helpers ----------
  // Block that makes way for the two slide tunnels (b 0.5..11.5) and their floors
  function cut(s, a0, b0, h0, a1, b1, h1, m = 'body', o) {
    if (a0 > a1) [a0, a1] = [a1, a0]; if (b0 > b1) [b0, b1] = [b1, b0]; if (h0 > h1) [h0, h1] = [h1, h0];
    a0 = max(-34, a0); a1 = min(34, a1); b0 = max(-50, b0); b1 = min(50, b1); h0 = max(0, h0); h1 = min(48, h1); if (a1 - a0 < 0.2 || b1 - b0 < 0.2 || h1 - h0 < 0.1) return;
    if (b1 <= 0.5 || b0 >= 11.5 || (h0 >= 8.5 && h1 <= 23) || (h0 >= 32.5 && h1 <= 47)) return s.box(a0, b0, h0, a1, b1, h1, m, o);
    if (b0 < 0.5) s.box(a0, b0, h0, a1, 0.5, h1, m, o); if (b1 > 11.5) s.box(a0, 11.5, h0, a1, b1, h1, m, o);
    const lo = max(b0, 0.5), hi = min(b1, 11.5); for (const [u, v] of [[8.5, 23], [32.5, 47]]) { const x = max(h0, u), y = min(h1, v); if (y - x > 0.4) s.box(a0, lo, x, a1, hi, y, m, o); }
  }
  const deco = { deco: true }, thin = { thin: true };
  // Round-ish column or plate: 2 boxes (plus) or 3 (rounder)
  function disc(s, a, b, h0, h1, R, m, o, fine) { const p = half(R * (fine ? 0.42 : 0.58)); cut(s, a - R, b - p, h0, a + R, b + p, h1, m, o); cut(s, a - p, b - R, h0, a + p, b + R, h1, m, o); if (fine) { const q = half(R * 0.76); cut(s, a - q, b - q, h0, a + q, b + q, h1, m, o); } }
  // One half-climb. p runs from the deck you leave (-24) to the deck you reach (24), h from 0 to 24, q outward from the tunnels.
  function frame(s, up, side) {
    const D = up ? -1 : 1, H = up ? 24 : 0, B = q => side > 0 ? 12 + q : -q, f = {
      s, up, side, H, B, D, deep: side > 0 ? 12 : 24, far: side > 0 ? 38 : 50,
      box: (p0, q0, h0, p1, q1, h1, m, o) => cut(s, D * p0, B(q0), H + h0, D * p1, B(q1), H + h1, m, o),
      deco: (p0, q0, h0, p1, q1, h1, m = 'accent') => cut(s, D * p0, B(q0), H + h0, D * p1, B(q1), H + h1, m, deco),
      ramp: (p0, h0, p1, h1, q0, q1, m = 'top') => s.ramp('a', D * p0, H + h0, D * p1, H + h1, B(q0), B(q1), m),
      rise: (q0, h0, q1, h1, p0, p1, m = 'top') => s.ramp('b', B(q0), H + h0, B(q1), H + h1, D * p0, D * p1, m),
      hoop: (p, q, h, ax, r) => s.hoop(D * p, B(q), H + h, ax, r),
      plate: (p, q, h0, h1, R, m, o, fine) => disc(s, D * p, B(q), H + h0, H + h1, R, m, o, fine)
    }; return f;
  }
  // Both half-climbs. same: 1 = one side, -1 = opposite sides, 0 = either
  function halves(s, fn, same = 0, first) { const a = first || s.pick([1, -1]), b = same ? a * same : s.pick([1, -1]); fn(frame(s, 0, a), 0, a === b); fn(frame(s, 1, b), 1, a === b); }
  // n footholds climbing one half. Shapes: straight across, weaving in and out, sweeping wide, doubling back
  function trail(s, n, q0, q1, shape) {
    const k = shape || s.pick(['line', 'zig', 'sweep', 'back']), e = s.chance(0.5), out = [], m = (q0 + q1) / 2;
    for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0.5, t = (i + 1) / (n + 1); out.push({ i, t, h: half(24 * t), p: half(k === 'back' ? -16 + 32 * u - sin(u * 2 * PI) * -9 : -17 + 34 * u), q: half(k === 'zig' ? (i % 2 === (e ? 0 : 1) ? q0 : q1) : k === 'sweep' ? q0 + (q1 - q0) * sin(u * PI) : k === 'back' ? (e ? q0 + (q1 - q0) * u : q1 - (q1 - q0) * u) : m + s.num(-0.25, 0.25) * (q1 - q0)) }); }
    return out;
  }
  const count = s => 7 - round(s.hard * 2 * s.r() + s.hard * 0.6); // footholds in a half: 7 when easy, 4 to 5 when hard
  // Stairs through nodes [p, q, h]; neighbours differ along one axis. Landings are w wide.
  // A flight too steep to run becomes chunky blocks to hop up instead
  function hops(put, u0, h0, u1, h1) { const n = Math.max(2, Math.ceil(abs(h1 - h0) / 2.6)); for (let i = 0; i < n; i++) put(u0 + (u1 - u0) * i / n, h0 + (h1 - h0) * (i + 0.5) / n, u0 + (u1 - u0) * (i + 1) / n); }
  const steep = (u, h) => abs(h) > abs(u) * 0.83;
  function way(f, N, w, m = 'top', lm = 'alt') {
    const r = w / 2; N.forEach(([p, q, h], i) => { if (abs(p) < 24) f.box(p - r, q - r, h - 1, p + r, q + r, h, lm); if (!i) return; const [x, y, z] = N[i - 1]; if (abs(h - z) < 0.1) { if (abs(p - x) > w) f.box(min(p, x) + r, q - r, h - 1, max(p, x) - r, q + r, h, m); else if (abs(q - y) > w) f.box(p - r, min(q, y) + r, h - 1, p + r, max(q, y) - r, h, m); return; } if (abs(p - x) > 0.1) { const d = sign(p - x); if (steep(p - x - d * w, h - z)) hops((a, t, b) => f.box(min(a, b), q - r, t - 1.5, max(a, b), q + r, t, m), x + d * r, z, p - d * r, h); else f.ramp(x + d * r, z, p - d * r, h, q - r, q + r, m); } else { const d = sign(q - y); if (steep(q - y - d * w, h - z)) hops((a, t, b) => f.box(p - r, min(a, b), t - 1.5, p + r, max(a, b), t, m), y + d * r, z, q - d * r, h); else f.rise(y + d * r, z, q - d * r, h, p - r, p + r, m); } });
  }
  const START = (q, w) => [-24 - w / 2, q, 0], END = (q, w) => [24 + w / 2, q, 24];
  // A faster, riskier line beside the main one, q metres out
  function dare(f, q, kind) {
    const s = f.s, k = kind ?? s.int(0, 2); if (q + 10 > f.far) return;
    if (k === 0) for (let i = 0; i < 3; i++) f.hoop(-13 + i * 14, q + 4, 8 + i * 6, 'a', 3.4 - s.hard * 0.6);
    if (k === 1) { const l = s.int(9, 14), g = s.num(6.5, 8); f.box(-20, q, 1, -20 + l, q + 1, 23, 'wall'); f.box(-20, q + g + 1, 1, -20 + l, q + g + 2, 21, 'wall'); f.box(-20 + l, q + g - 1, 20, 21, q + g + 2, 21, 'top'); }
  }

  // ---------- towers ----------
  A('tower', 'Ledge monolith', { tags: ['climb', 'easy'] }, s => {
    const plan = floor(s.style * 4), seg = plan === 1 ? 1 : 4, S = [], N = [], w = s.int(10, 16); let x = s.int(3, 12), y = s.int(2, 8);
    for (let k = 0; k < seg; k++) { S.push(x); N.push(y); const h0 = k * 48 / seg, h1 = h0 + 48 / seg, u = w - (plan === 2 ? (k % 2) * 3 : 0); cut(s, -u, -x, h0, u, 12 + y, h1, plan === 3 && k % 2 ? 'stone' : 'body'); if (plan) { x = min(13, max(3, x + s.int(-3, 3))); y = min(8, max(2, y + s.int(-2, 2))); } }
    const face = (f, h) => (f.side > 0 ? N : S)[min(seg - 1, floor((f.H + h) / 48 * seg))];
    halves(s, f => {
      const n = count(s), fat = s.chance(0.4);
      for (const { p, h, i } of trail(s, n, 0, 0, s.pick(['line', 'back']))) { const F = min(face(f, h - 1), face(f, min(23, h + 1))), l = s.num(5, 8) - s.hard * 1.5, d = max(face(f, h - 1), face(f, min(23, h + 3))) + s.int(4, 6); f.box(p - l / 2, F, h - 1, p + l / 2, d, h, i % 3 ? 'top' : 'accent'); if (fat) f.deco(p - l / 4, F, h - 3, p + l / 4, d - 2, h - 1, 'trim'); }
      for (let k = s.int(2, 5); k--;) { const p = s.int(-w + 1, w - 3), h = s.int(1, 12); f.deco(p, face(f, h) - 0.5, h, p + s.pick([1, 1, 2]), max(face(f, h), face(f, h + 5)) + 0.3, h + s.int(4, 11), s.pick(['glow', 'dark', 'trim'])); }
      if (s.chance(0.6)) dare(f, 21);
    });
  });
  A('tower', 'Girder frame', { tags: ['gap', 'tech', 'climb'] }, s => {
    const P = [-20, -7, 7, 20].slice(s.chance(0.3) ? 1 : 0), lift = s.pick([6, 8]), mat = s.style < 0.5 ? 'trim' : 'dark';
    for (const side of s.pick([[1, -1], [-1], [1, -1]])) {
      const f = frame(s, 0, side), Q = side > 0 ? [1, 14] : s.pick([[1, 14], [1, 12, 24]]), e = Q[Q.length - 1];
      for (const p of P) for (const q of Q) s.box(p - 0.8, f.B(q), 0, p + 0.8, f.B(q + 1.6), 48, mat, thin);
      for (let h = lift; h < 48; h += lift) { const q = Q[(h / lift) % Q.length]; s.box(P[0], f.B(q - 0.2), h - 1, 20, f.B(q + 1.8), h, 'alt'); const p = s.pick(P); s.box(p - 1, f.B(2.6), h - 1, p + 1, f.B(e), h, 'body'); }
      for (let k = 6; k--;) { const h = s.int(2, 42), i = s.int(0, P.length - 2), u = s.chance(0.5); for (let n = 0; n < 4; n++) { const x = P[i] + 1 + (P[i + 1] - P[i] - 2) * (n + 0.5) / 4; s.deco(x - 1.6, f.B(e + 0.5), h + (u ? n : 3 - n) * 1.3, x + 1.6, f.B(e + 1), h + (u ? n : 3 - n) * 1.3 + 1.3, 'accent'); } }
    }
    halves(s, f => { for (const { p, h, i, q } of trail(s, count(s), 5, f.side > 0 ? 11 : 17)) { const l = s.num(5, 9) - s.hard * 2; f.box(p - l / 2, q - 2.5, h - 0.8, p + l / 2, q + 2.5, h, i % 2 ? 'top' : 'wood'); } if (s.chance(0.5)) dare(f, 27, 0); });
  });
  A('tower', 'World tree', { tags: ['climb', 'garden'] }, s => {
    const R = s.int(8, 12), ph = s.r() * 6, sw = s.num(0, 3.5), cx = k => half(sin(k * 1.4 + ph) * sw), top = s.storey && s.chance(0.75);
    for (let k = 0; k < 4; k++) { const r = R - (k % 2), p = half(r * 0.6), x = cx(k); cut(s, x - r, 6 - p, k * 12, x + r, 6 + p, k * 12 + 12, 'wood'); cut(s, x - p, 6 - r, k * 12, x + p, 6 + r, k * 12 + 12, 'wood'); }
    if (!s.storey) for (let k = s.int(3, 6); k--;) { const g = s.pick([-1, 1]), a = s.int(-14, 8), l = s.int(5, 14), b = g > 0 ? 12 : 0; s.box(a, b + g * 3, 0, a + s.int(3, 6), b + g * (6 + l), s.int(1, 4), 'wood'); }
    if (top) for (let k = s.int(4, 7); k--;) { const g = k % 2 ? 1 : -1, w = s.int(8, 15), b = (g > 0 ? 22 : -10) + g * s.int(3, 18), a = s.int(-10, 10), h = s.int(38, 43); cut(s, a - w, b - w * 0.7, h, a + w, b + w * 0.7, h + s.int(3, 5), 'leaf'); }
    halves(s, (f, u) => {
      const n = min(6, count(s)), w = s.num(3, 4.5);
      for (const { p, h, i, q } of trail(s, n, 11, f.side > 0 ? 16 : 20, s.pick(['line', 'zig', 'sweep']))) {
        const r = s.num(3, 5.5) - s.hard; f.box(p * 0.55 - w / 2, 0, h - 1.6, p * 0.55 + w / 2, q, h - 0.1, 'wood'); f.box(p - r, q - r, h - 1.2, p + r, q + r, h, 'leaf'); if (s.chance(0.6)) f.deco(p - r + 1, q - r + 1, h - 3, p + r - 1.5, q + r - 1, h - 1.2, 'leaf');
        if (s.chance(0.5)) { const v = q + r - 1; f.deco(p - 0.3, v, max(0, h - s.int(6, 12)), p + 0.3, v + 0.6, h - 1.2, 'leaf'); } if (s.chance(0.35)) f.deco(p + r - 2, q - 1, h, p + r - 1, q, h + 1.2, 'accent');
      }
      if (s.chance(0.5)) dare(f, f.side > 0 ? 26 : 28, 0);
    });
  });
  A('tower', 'House stack', { tags: ['climb', 'easy', 'ruin'] }, s => {
    const w = s.int(4, 8), S = s.int(2, 5), N = s.int(2, 4), roofs = [['accent', 'alt'], ['wood', 'accent'], ['trim', 'leaf']][floor(s.style * 3)]; cut(s, -w, -S, 0, w, 12 + N, 48, 'stone');
    halves(s, f => {
      const F = f.side > 0 ? N : S, back = s.chance(0.35), n = 3;
      for (let i = 0; i < n; i++) {
        const h = 2 + i * 7, p = (back ? [-12, 4, 11] : [-14, 0, 13])[i] + s.int(-1, 1), y = s.int(5, 7), z = s.int(8, 11), q = F + s.int(0, i === 1 ? 6 : 2), b = 3.4, x = p + s.int(-1, 1), m = s.pick(['body', 'white', 'alt', 'wood']);
        f.box(p - y, q, h - 1, p + y, q + z, h, 'top'); if (abs(p) + 2 > w || q > F) f.box(p - 1.5, F - 0.5, h - 2.5, p + 1.5, q + 4, h - 1, 'wood');
        f.box(x - y + 2, q + 0.5, h, x + y - 2, q + z - 4, h + b, m); f.box(x - y + 1, q, h + b, x + y - 1, q + z - 3, h + 4, roofs[i % 2]); // walk on the eaves
        if (s.chance(0.6)) f.deco(x - 1, q + z - 4.1, h, x + 1, q + z - 3.8, h + 2.5, 'dark'); f.deco(x + 1.6, q + z - 4.1, h + 1.2, x + 2.8, q + z - 3.8, h + 2.4, 'glow');
        if (s.chance(0.6)) f.deco(x - y + 2.5, q + 1, h + 4, x - y + 4, q + 2.5, h + 6.5, 'stone'); if (s.chance(0.5)) f.deco(p + y - 1.5, q + z - 1.5, h, p + y - 0.5, q + z - 0.5, h + 1.5, 'leaf');
        if (s.chance(0.4)) for (let k = 0; k < 4; k++) f.deco(p - 5 + k * 3, q + z - 0.4, h - 2.2 - (k % 2) * 0.4, p - 4 + k * 3, q + z - 0.2, h - 1, s.pick(['accent', 'white', 'leaf']));
      }
      if (s.chance(0.5)) dare(f, 21);
    });
  });
  A('tower', 'Twin shafts', { tags: ['wall', 'climb'], skill: 2 }, s => {
    const side = s.style < 0.6 ? -1 : 1, f = frame(s, 0, side), g = s.num(6.5, 8), along = side < 0 && s.chance(0.45), w = s.int(7, 10), n = s.pick([6, 6, 8]) - round(s.hard), st = 48 / n, m = s.pick(['body', 'stone', 'alt']);
    if (along) { const d = w - 2; for (const [q0, q1, c] of [[1, 1 + d, 1 + d], [1 + d + g, 1 + d + g + d, 1 + d + g]]) { s.box(-15, f.B(q0), 0, 15, f.B(q1), 48, m); s.box(-13, f.B(c - 0.3), 2, 13, f.B(c + 0.3), 46, 'wall'); }
      for (let k = 1; k <= n; k++) { const h = half(k * st) - (k === n ? 2 : 0), p = [-11, -4, 4, 11][(k * s.int(1, 3)) % 4]; s.box(p - 1.5, f.B(1 + d), h - 1, p + 1.5, f.B(1 + d + g), h, k % 3 ? 'top' : 'accent'); } s.box(-20, f.B(2 + d), 0, -15, f.B(d + g), 1.5, 'top');
      s.box(11, f.B(1 + d), 21, 24, f.B(1 + d + g), 22, 'top'); s.box(-24, f.B(1 + d), 44, -11, f.B(1 + d + g), 45, 'top');
    } else { const x = -g / 2, d = s.int(9, 14); s.box(x - w, f.B(2), 0, x, f.B(2 + d), 48, m); s.box(x + g, f.B(2), 0, x + g + w, f.B(2 + d), 48, m); s.box(x - 0.3, f.B(3), 1, x + 0.3, f.B(1 + d), 46, 'wall'); s.box(x + g - 0.3, f.B(3), 1, x + g + 0.3, f.B(1 + d), 46, 'wall');
      const lo = 2, hi = 2 + d; s.box(-21, f.B(hi), 1, x + g, f.B(hi + 4), 2, 'top'); // porch round the front
      for (let k = 1; k <= n; k++) { const h = half(k * st) - (k === n ? 2 : 0), q = k % 2 ? lo + 1.5 : hi - 1.5; s.box(x, f.B(q - 1.5), h - 1, x + g, f.B(q + 1.5), h, k % 3 ? 'top' : 'accent'); }
      s.box(x, f.B(hi), 20, 21, f.B(hi + 3), 21, 'top'); s.box(-21, f.B(hi), 44, x + g, f.B(hi + 3), 45, 'top'); }
    for (let k = s.int(5, 10); k--;) { const h = s.int(3, 44), p = s.pick([-1, 1]) * s.int(6, 9); s.deco(p - 1, f.B(1), h, p + 1, f.B(1.99), h + 2, s.pick(['glow', 'dark'])); }
    if (s.chance(0.6)) { const o = frame(s, 0, -side), h = s.int(5, 18); o.box(-13, 1, h, 13, s.int(6, 12), h + s.int(20, 28), m); o.box(-14, 0, h + 8, 14, 13, h + 9, 'trim'); }
  });
  A('tower', 'Pagoda', { tags: ['climb', 'easy', 'temple'] }, s => {
    const c = s.style < 0.45 ? 6 : s.style < 0.75 ? -19 : 30, big = c === 6 ? s.int(18, 21) : s.int(15, 17), cross = s.chance(0.35), roof = s.pick(['accent', 'wood', 'trim', 'alt']), wall = s.pick(['body', 'white', 'stone']);
    for (const u of [0, 1]) {
      const n = s.int(5, 6), st = n === 5 ? 4 : 3.5, dr = (big - s.int(7, 9)) / (n - 1), H = u * 24, D = u ? -1 : 1; let r = 0, h = 0;
      for (let i = 0; i < n; i++) {
        r = half(big - dr * i); h = H + st * (i + 1); const q = r - 4, z = cross ? half(r * 0.6) : r; cut(s, -r, c - z, h - 1, r, c + z, h, roof); if (cross) cut(s, -z, c - r, h - 1, z, c + r, h - 0.1, roof);
        const y = cross ? half(q * 0.6) : q; cut(s, -q, c - y, h - st, q, c + y, h - 1, wall);
        for (const x of [-1, 1]) for (const v of [-1, 1]) { const k = c + v * z; if (k > 0 && k < 12) continue; s.deco(x * r - 0.8, k - 0.8, h - 0.6, x * r + 0.8, k + 0.8, h + 0.7, 'glow'); if (i % 2) s.deco(x * (r - 1) - 0.5, k - v - 0.5, h - 2.6, x * (r - 1) + 0.5, k - v + 0.5, h - 1, 'accent'); }
      }
      const b = c === 6 ? -7 : c; s.box(D * (r - 4), b - 2, h - 1.2, D * 21, b + 2, h - 0.2, 'top'); if (s.chance(0.5)) dare(frame(s, u, c > 6 ? -1 : 1), 16, s.int(0, 1));
    }
  });
  A('tower', 'Lighthouse', { tags: ['climb', 'easy'] }, s => {
    const c = s.style < 0.4 ? 6 : s.style < 0.75 ? -20 : 30, R = s.int(8, 11), n = s.pick([4, 6, 8]), [m0, m1] = s.pick([['white', 'accent'], ['white', 'body'], ['alt', 'trim'], ['stone', 'white']]), lamp = s.storey, H = lamp ? 36 : 48;
    for (let k = 0; k < n; k++) { const h0 = k * H / n, r = k % 2 ? R : R + 0.4; disc(s, 0, c, h0, h0 + H / n, r, k % 2 ? m1 : m0, undefined, c !== 6); }
    if (lamp) { disc(s, 0, c, 36, 37, R + 6, 'top'); disc(s, 0, c, 37, 44, R - 4, 'glow'); for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cut(s, x * (R - 2) - 0.6, c + y * (R - 2) - 0.6, 37, x * (R - 2) + 0.6, c + y * (R - 2) + 0.6, 44, 'trim', thin); disc(s, 0, c, 44, 46, R + 2, m1); for (const g of [-1, 1]) if (c !== 6 || s.chance(0.5)) s.deco(-0.8, c + g * (R + 3), 40, 0.8, max(-50, min(50, c + g * 34)), 41.5, 'glow'); }
    else { cut(s, -R - 1, c - 3, 0, -R + 1, c + 3, 6, 'trim'); }
    const turns = s.pick([0, 0, 1]);
    for (const u of [0, 1]) {
      const v = c === 6 ? s.pick([-1, 1]) : c < 0 ? s.pick([-1, -1, 1]) : s.pick([1, 1, -1]), N = 7 + turns - round(s.hard * 1.5), D = u ? -1 : 1, w = half(4.6 - s.hard * 1.2);
      for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, an = PI * (1 - t), x = half(cos(an) * (R + 2.5)), y = half(c + v * sin(an) * (R + 2.5)), h = half(24 * (i + 1) / (N + 1)); if (u && lamp && h > 10.5 && h < 14) continue; cut(s, D * x - w / 2, y - w / 2, u * 24 + h - 1, D * x + w / 2, y + w / 2, u * 24 + h, i % 2 ? 'top' : 'alt'); if (i % 3 === 1) cut(s, D * x * 0.8 - 0.8, c + (y - c) * 0.8 - 0.8, u * 24 + h - 3, D * x * 0.8 + 0.8, c + (y - c) * 0.8 + 0.8, u * 24 + h - 1, 'trim', deco); }
      if (s.chance(0.4) && c !== 30) dare(frame(s, u, 1), 14, 0);
    }
    for (let k = s.int(2, 5); k--;) { const h = s.int(9, 32), y = c - R - 0.5; cut(s, -1, y, h, 1, y + 0.5, h + 3, 'dark', deco); }
  });
  A('tower', 'Corkscrew', { tags: ['easy', 'climb', 'flow'] }, s => {
    const w = half(5.5 - s.hard), lay = floor(s.style * 3), rail = s.pick(['accent', 'trim', 'glow']), slim = s.int(3, 7); cut(s, -slim, -2, 0, slim, 14, 48, 'body');
    halves(s, (f, u) => {
      const q = w / 2 + 1.5 + (lay === 1 ? 0 : s.int(0, 2)), r = w / 2;
      const N = lay === 0 ? [START(q, w), [-2, q, 11], [6, q, 13], END(q, w)] : lay === 1 ? [START(q, w), [16, q, 10], [16, q + w + 1, 10], [-14, q + w + 1, 20], [-14, q, 20], END(q, w)] : lay === 2 ? [START(q, w), [-15, q, 3], [-15, q + 17, 12], [14, q + 17, 14], [14, q, 23], END(q, w)] : [START(q, w), [15, q, 12], [15, -12 - q, 20], END(-12 - q, w)];
      way(f, N, w, s.pick(['top', 'top', 'wood']), 'alt');
      for (const [p, y, h] of N) if (abs(p) < 24 && h > 2) { const x = lay === 1 && h > 15 ? 12 : 0; if (y > 0) f.box(p - 1, y - 1, x, p + 1, y + 1, h - 1, 'trim', thin); }
      if (lay === 2) f.box(-9, q + 6, 0, 8, q + 11, 24, s.pick(['body', 'stone'])); if (lay === 0) for (let k = 0; k < 6; k++) f.deco(-20 + k * 7, q + r, k * 4, -19 + k * 7, q + r + 0.5, 6 + k * 3.4, rail);
      if (s.chance(0.6)) dare(f, q + (lay === 2 ? 22 : 13));
    }, lay === 3 ? 1 : 0);
  });
  A('tower', 'Broken keep', { tags: ['ruin', 'climb', 'indoor'] }, s => {
    const side = s.style < 0.7 ? -1 : 1, f = frame(s, 0, side), d = s.int(20, 28), w = s.int(15, 19), gone = s.int(0, 11), bad = s.num(0.4, 0.9), cs = w * 2 / 3;
    const col = (p0, q0, p1, q1, k) => { const e = min(abs(k - gone), 12 - abs(k - gone)) / 6, hole = (1 - e) * bad * 30 + s.num(0, 9); let a = s.int(5, 30); const gate = (k === 9 || k === 10) ? 9 : 0, z = k === 3 || k === 4; if (z) a = 16; const lo = max(gate, 0), top = min(48, a + 5 + hole); if (z) { s.box(p0, f.B(q0), 0, p1, f.B(q1), 18, 'stone'); s.box(p0, f.B(q0), 32, p1, f.B(q1), 48, 'stone'); return; } if (a > lo) s.box(p0, f.B(q0), lo, p1, f.B(q1), a, 'stone'); if (top < 44) s.box(p0, f.B(q0), top, p1, f.B(q1), gate ? 41 : 48, 'stone'); };
    for (let k = 0; k < 3; k++) { col(-w + k * cs, 1, -w + (k + 1) * cs, 3, k); col(w - 2, 3 + k * (d - 2) / 3, w, 3 + (k + 1) * (d - 2) / 3, 3 + k); col(w - (k + 1) * cs, d + 1, w - k * cs, d + 3, 6 + k); col(-w, 3 + (2 - k) * (d - 2) / 3, -w + 2, 3 + (3 - k) * (d - 2) / 3, 9 + k); }
    for (const [p, q] of [[-w - 0.5, 0.5], [w - 2.5, 0.5], [-w - 0.5, d + 0.5], [w - 2.5, d + 0.5]]) if (s.chance(0.8)) s.box(p, f.B(q), 0, p + 3, f.B(q + 3), 48, 'trim');
    for (const u of [0, 1]) { const g = frame(s, u, side), n = count(s); for (const { p, q, h, i } of trail(s, n, 7, d - 4)) { const r = s.num(3, 4.8) - s.hard, x = p * (i === 0 || i === n - 1 ? 1 : 0.62); g.box(x - r, q - r, h - 1, x + r, q + r, h, i % 2 ? 'top' : 'stone'); if (s.chance(0.4)) g.deco(x - r, q - 1, h, x - r + 1.5, q + 1, h + s.num(0.6, 1.6), 'stone'); if (s.chance(0.4)) g.deco(x + r - 0.3, q - r, h - s.int(3, 6), x + r + 0.2, q - r + 2, h, 'leaf'); } }
    for (let k = s.int(3, 8); k--;) { const p = s.int(-w, w - 4), h = s.int(4, 40); s.deco(p, f.B(d + 3), h, p + s.int(2, 5), f.B(d + 3.4), h + s.int(3, 7), 'leaf'); }
  });
  A('tower', 'Honeycomb', { tags: ['climb', 'indoor', 'easy'] }, s => {
    const w = s.int(12, 20), S = s.int(2, 5), N = s.int(2, 5), hue = s.pick([['accent', 'glow'], ['alt', 'glass'], ['wood', 'accent']]); cut(s, -w, -S, 0, w, 12 + N, 48, 'body');
    halves(s, f => {
      const F = f.side > 0 ? N : S, C = s.pick([4, 5]), cw = 40 / C, d = s.int(5, 8), lip = half(3.5 - s.hard);
      for (let c = 0; c <= C; c++) f.box(-20.5 + c * cw, F, 0, -19.5 + c * cw, F + d, 24, 'trim');
      for (let c = 0; c < C; c++) { const p0 = -19.5 + c * cw, p1 = p0 + cw - 1; for (let r = 0; r < 3; r++) { const h = r * 8 + (c % 2 ? 7.5 : 3.5); if (h > 23.5) continue; f.box(p0, F, h - 1, p1, F + d + lip, h, r % 2 ? 'top' : hue[0]); const cap = s.r(); if (cap < 0.3) f.box(p0, F + d - 1.5, h, p1, F + d - 0.5, h + (cap < 0.15 ? 7 : 3), hue[1]); else if (cap < 0.6) f.deco(p0 + 1, F + 0.1, h + 1, p1 - 1, F + 0.6, h + 5, hue[1]); else if (cap < 0.75) f.deco(p0 + 1, F + 1, h, p0 + 3, F + 3, h + 2, 'accent'); } }
      if (s.chance(0.5)) dare(f, F + d + lip + 4);
    });
  });
  A('tower', 'Twisted cubes', { tags: ['climb', 'easy'] }, s => {
    const c = s.style < 0.5 ? 6 : s.style < 0.8 ? -17 : 28, r = s.num(4, 6), w0 = s.num(8, 11), st = s.pick([0.8, 1.05, 1.57, 2.1, 2.6]) * s.pick([1, -1]), ph = s.r() * 6, puls = s.num(0, 2), kind = s.int(0, 2), ms = s.pick([['body', 'alt'], ['body', 'body', 'accent'], ['stone', 'white'], ['alt', 'body', 'trim']]);
    for (let k = 0; k < 12; k++) { const an = ph + k * st, x = half(cos(an) * r), y = half(sin(an) * r), w = half(w0 + sin(k * 1.1 + ph) * puls), v = kind === 1 && k % 3 === 0 ? w - 3 : w; cut(s, x - w, c + y - v, k * 4, x + w, c + y + v, k * 4 + 3.5, ms[k % ms.length]); cut(s, x - w, c + y - v, k * 4 + 3.5, x + w, c + y + v, k * 4 + 4, 'top'); if (kind === 2) cut(s, x - w - 0.3, c + y - v - 0.3, k * 4 + 1, x + w + 0.3, c + y + v + 0.3, k * 4 + 1.6, 'glow', deco); }
    const b = c === 6 ? -9 : c; s.box(11, b - 2, 19, 21, b + 2, 20, 'accent'); s.box(-21, b - 2, 43, -11, b + 2, 44, 'accent'); s.box(-21, b - 2, 3, -12, b + 2, 4, 'accent');
    if (s.chance(0.7)) dare(frame(s, 0, c > 6 ? -1 : 1), 14); if (s.chance(0.5)) dare(frame(s, 1, c > 6 ? -1 : 1), 14, 0);
  });
  A('tower', 'Birdcage', { tags: ['gap', 'indoor'] }, s => {
    const side = s.style < 0.65 ? -1 : 1, f = frame(s, 0, side), Q = side < 0 ? 22 : 20, R = s.int(15, 18), n = s.pick([8, 12]), bar = s.pick(['trim', 'white', 'dark']), roof = s.storey;
    for (let k = 0; k < n; k++) { const an = (k + 0.5) / n * 2 * PI, x = half(cos(an) * R), y = f.B(Q + half(sin(an) * R)); s.box(x - 0.5, y - 0.5, 0, x + 0.5, y + 0.5, roof ? 40 : 48, bar, thin); }
    for (const h of roof ? [1, 14, 28, 40] : [1, 16, 32, 47]) { const p = half(R * 0.42), z = f.B(Q); for (const v of [-1, 1]) { s.deco(-p, z + v * R - 0.6, h - 1, p, z + v * R + 0.6, h, bar); s.deco(v * R - 0.6, z - p, h - 1, v * R + 0.6, z + p, h, bar); for (const u of [-1, 1]) s.deco(u * R * 0.7 - 2.5, z + v * R * 0.7 - 2.5, h - 0.8, u * R * 0.7 + 2.5, z + v * R * 0.7 + 2.5, h - 0.2, bar); } }
    if (roof) for (let k = 0; k < 3; k++) disc(s, 0, f.B(Q), 40 + k * 2.4, 42.4 + k * 2.4, R - k * 5, k % 2 ? 'accent' : 'body');
    for (const u of [0, 1]) { const g = frame(s, u, side), m = count(s); trail(s, m, Q - 7, Q + 6).forEach(({ p, q, h, i }) => { const x = p * (i === 0 || i === m - 1 ? 1 : 0.6), l = s.num(4, 7) - s.hard; s.chance(0.5) ? g.box(x - l / 2, q - 2, h - 0.8, x + l / 2, q + 2, h, 'wood') : g.box(x - 2, q - l / 2, h - 0.8, x + 2, q + l / 2, h, 'top'); for (const v of [-1, 1]) g.deco(x + v * 1.6 - 0.15, q - 0.15, h, x + v * 1.6 + 0.15, q + 0.15, min(24, h + s.int(5, 9)), 'trim'); }); }
    if (s.chance(0.65)) { const h = s.int(11, 17), z = Q + s.int(-3, 3), m = s.pick(['accent', 'white', 'leaf']); s.box(-4, f.B(z - 3), h, 4, f.B(z + 3), h + 5, m); s.box(2, f.B(z - 2), h + 5, 6, f.B(z + 2), h + 8, m); s.deco(6, f.B(z - 0.7), h + 5.6, 7.6, f.B(z + 0.7), h + 6.8, 'glow'); s.deco(4, f.B(z - 2.2), h + 6.4, 5, f.B(z + 2.2), h + 7.2, 'dark'); s.box(-9, f.B(z - 1.5), h + 1, -4, f.B(z + 1.5), h + 3, 'alt'); } // the bird
  });
  A('tower', 'Clockwork', { tags: ['gap', 'tech'] }, s => {
    const w = s.int(3, 6); cut(s, -w, -3, 0, w, 15, 48, 'trim');
    halves(s, f => {
      const n = min(6, count(s)), T = trail(s, n, 9, f.side > 0 ? 15 : 19);
      for (const { p, q, h, i } of T) {
        const R = half(s.num(3.6, 6) - s.hard), m = s.pick(['accent', 'alt', 'body', 'wood']), z = half(R * 0.75); f.box(p - z, q - z, h - 1.4, p + z, q + z, h, m); const k = s.pick([4, 8]);
        for (let t = 0; t < k; t++) { const an = t / k * 2 * PI + (i % 2) * PI / k, x = p + cos(an) * R, y = q + sin(an) * R; f.box(x - 0.9, y - 0.9, h - 1.2, x + 0.9, y + 0.9, h - 0.2, m); }
        f.deco(p - 1, q - 1, h - 4, p + 1, q + 1, h - 1.4, 'dark'); f.deco(p - 1.2, q - 1.2, h, p + 1.2, q + 1.2, h + 0.4, 'glow'); f.box(p - 0.6, q < 9 ? 0 : 2, h - 3.4, p + 0.6, q, h - 2.4, 'trim');
      }
      if (s.chance(0.8)) { const R = s.int(8, 11), q = f.side > 0 ? 24 : 29, p = s.int(-6, 6), h = 12, m = s.pick(['accent', 'body', 'wood']), z = half(R * 0.45); // great wheel standing on edge
        for (const v of [-1, 1]) { f.box(p - z, q, h + v * R - (v > 0 ? 3 : 0), p + z, q + 2, h + v * R + (v > 0 ? 0 : 3), m); f.box(p + v * R - (v > 0 ? 3 : 0), q, h - z, p + v * R + (v > 0 ? 0 : 3), q + 2, h + z, m); for (const u of [-1, 1]) f.box(p + v * R * 0.72 - 1.9, q, h + u * R * 0.72 - 1.9, p + v * R * 0.72 + 1.9, q + 2, h + u * R * 0.72 + 1.9, m); }
        f.deco(p - R + 2, q + 0.5, h - 0.7, p + R - 2, q + 1.5, h + 0.7, 'trim'); f.deco(p - 0.7, q + 0.4, h - R + 2, p + 0.7, q + 1.4, h + R - 2, 'trim'); f.box(p - 2, 0, h - 1.5, p + 2, q + 3, h + 1.5, 'dark'); }
    });
  });
  A('tower', 'Smokestacks', { tags: ['wall', 'indoor'], skill: 2 }, s => {
    const g = s.num(6.5, 7.8), t = 1.2, mat = s.pick(['stone', 'body', 'alt']);
    halves(s, (f, u) => {
      const p0 = -12 + s.int(-2, 4), q0 = 3 + s.int(0, f.side > 0 ? 3 : 9), p1 = p0 + g + 2 * t, q1 = q0 + g + 2 * t, e = 19;
      f.box(-21, q0 + 1, 0, p1, q1 - 1, 0.8, 'top'); // grate at the bottom of the flue
      f.box(p0, q0, 5.5, p0 + t, q1, 24, mat); f.box(p1 - t, q0, 0, p1, q1, e, mat); f.box(p0, q0, 0, p1, q0 + t, 24, mat); f.box(p0, q1 - t, 0, p1, q1, 24, mat);
      f.box(p0 + t, q0 + t, 2, p1 - t, q0 + t + 0.3, 23, 'wall'); f.box(p0 + t, q1 - t - 0.3, 2, p1 - t, q1 - t, 23, 'wall');
      f.ramp(p1 - t, e, 24, 24, q0 + 2.5, q1 - 2.5, 'top');
      if (s.hard < 0.7) { const v = s.chance(0.5) ? q0 + t + 0.3 : q1 - t - 2.8; f.box(p0 + t, v, 10, p1 - t, v + 2.5, 10.8, 'accent'); }
      for (const h of [4, 21]) { f.deco(p0 - 0.4, q0 - 0.4, h - 1, p1 + 0.4, q0 - 0.01, h, 'accent'); f.deco(p0 - 0.4, q1 + 0.01, h - 1, p1 + 0.4, q1 + 0.4, h, 'accent'); }
      const n = s.int(4, 6); if (s.chance(0.6)) for (let i = 0; i < n; i++) f.box(p0 + (i % 2 ? 0 : g - 2), q1, 3.5 * (i + 1), p0 + (i % 2 ? 5 : g + 2.4), q1 + 3, 3.5 * (i + 1) + 0.8, 'wood'); // rungs up the outside
    }, s.chance(0.5) ? -1 : 1);
    for (let k = s.int(2, 5); k--;) { const a = s.int(10, 18) * (k % 2 ? 1 : -1), b = k % 3 ? s.int(-46, -28) : s.int(30, 44), r = half(s.num(2.5, 4.5)), h = s.int(18, 48); s.box(a - r, b - r, 0, a + r, b + r, h, mat); s.box(a - r - 0.5, b - r - 0.5, h - 4, a + r + 0.5, b + r + 0.5, h - 2.5, 'accent'); if (h < 44) for (let i = 0; i < 4; i++) s.deco(a - 2 + i * 1.2, b - 1.5 - i * 1.5, h + i * 3, a + 1.5 + i * 1.8, b + 2 - i * 0.6, min(48, h + 2.4 + i * 3), 'white'); }
    cut(s, -5, -2, 0, 5, 14, 48, 'trim');
  });
  A('tower', 'Cascade', { tags: ['easy', 'garden', 'climb'] }, s => {
    const w = s.int(8, 14), S = s.int(3, 6), N = s.int(2, 5), rock = s.pick(['stone', 'body']); cut(s, -w, -S, 0, w, 12 + N, 48, rock); if (s.chance(0.6)) cut(s, -w - 3, -S - 2, 12, w + 2, 12 + N + 1, 20, rock);
    halves(s, f => {
      const F = f.side > 0 ? N : S, n = count(s) + s.int(0, 1), T = trail(s, n, F + 5, f.side > 0 ? 20 : 24, s.pick(['sweep', 'zig', 'line'])), k = s.pick([1, 2.5, 4]);
      T.forEach(({ p, q, h, i }) => {
        const x = half(s.num(3.5, 5.5) - s.hard), y = half(s.num(3.5, 6) - s.hard), d = min(k, 2.5); f.box(p - x, q - y, h - d, p + x, q + y, h, i % 2 ? 'top' : 'body'); if (k > 3) f.box(p - x + 1.5, q - y + 1.5, max(0, h - 6), p + x - 1.5, q + y - 1.5, h - d, rock);
        f.deco(p - x + 1, q - y + 1, h, p + x - 1, q + y - 1, h + 0.15, 'glass'); const g = T[i - 1], z = g ? g.h : 0; f.deco(p - x + 1, q + y, max(0, h - (g ? 5 : 3)), p + x - 1.5, q + y + 0.4, h, 'glass'); f.deco(p - x + 1.4, q + y + 0.4, max(0, z - 1), p + x - 2, q + y + 1.2, z + 0.4, 'white');
        if (s.chance(0.5)) f.deco(p + x - 1.5, q - y, h, p + x, q - y + 1.5, h + s.num(1, 2.5), 'leaf');
      });
      if (s.chance(0.5)) dare(f, f.side > 0 ? 27 : 32, 0);
    });
  });
  // Hollow round shell, open where gaps say so
  function shell(s, a, b, R, h0, h1, m, W, E) { const k = R / 15, q = v => half(v * k), t = 1.5, f = (x0, y0, x1, y1, u, v) => cut(s, a + x0, b + y0, u, a + x1, b + y1, v, m); for (const g of [-1, 1]) { f(-q(7.5), g * (R - t), q(7.5), g * R, h0, h1); for (const e of [-1, 1]) { f(e * q(7), g * q(11.5), e * q(12), g * (R - t), h0, h1); f(e * q(11.5), g * q(7), e * (R - t), g * q(12), h0, h1); } } for (const [g, l] of [[-1, W], [1, E]]) for (const [u, v] of l) f(g * (R - t), -q(7.5), g * R, q(7.5), u, v); }
  A('tower', 'Silo', { tags: ['indoor', 'easy', 'climb'] }, s => {
    const side = s.style < 0.7 ? -1 : 1, c = side < 0 ? -20 : 31, R = s.int(14, 17), m = s.pick(['body', 'stone', 'alt', 'wood']), n = 14 - round(s.hard * 4), v = s.pick([1, -1]), w = half(5 - s.hard * 1.4);
    shell(s, 0, c, R, 0, 48, m, [[7, 40]], [[0, 17], [31, 48]]);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, an = PI - v * t * 2 * PI, h = half(48 * (i + 1) / (n + 1)), r = R - 1.5 - w / 2 + (i === 0 || i === n - 1 ? 0 : 0), x = half(cos(an) * r), y = c + half(sin(an) * r * 0.86); s.box(x - w / 2, y - w / 2, h - 1, x + w / 2, y + w / 2, h, i % 3 ? 'top' : 'accent'); }
    s.box(-22, c - 3, 0, -R + 1.5, c + 3, 1, 'top'); s.box(R - 1.5, c - 3, 20, 21, c + 3, 21, 'top'); s.box(-21, c - 3, 43, -R + 1.5, c + 3, 44, 'top');
    const kind = s.int(0, 2); if (kind === 0) s.box(-1, c - 1, 0, 1, c + 1, 48, 'glow', thin); if (kind === 1) for (let k = 0; k < 4; k++) s.hoop(0, c, 9 + k * 10, 'h', 3); if (kind === 2) for (let k = 0; k < 3; k++) { const h = 10 + k * 13; s.box(-3, c - 3, h, 3, c + 3, h + 1, 'wood'); s.deco(-0.3, c - 0.3, h + 1, 0.3, c + 0.3, min(48, h + 13), 'trim'); }
    const p = half(R * 0.5); for (let h = s.int(3, 7); h < 46; h += s.pick([8, 12])) for (const g of [-1, 1]) { s.deco(-p, c + g * R - 0.4, h, p, c + g * R + 0.4, h + 1.2, 'accent'); } for (let k = s.int(2, 6); k--;) { const h = s.int(4, 40); s.deco(-1.5, c + side * R - 0.35, h, 1.5, c + side * R + 0.35, h + 4, 'glass'); }
    if (s.chance(0.5)) dare(frame(s, s.int(0, 1), -side), 5);
    const o = side < 0 ? 12 : -8, H = s.int(12, 48); if (s.chance(0.5)) { s.box(-6, o, 0, 6, o + 8, H, m); s.box(-6.5, o - 0.5 + (side < 0 ? 0.5 : 0), H - 2, 6.5, o + 8, H - 1, 'accent', deco); }
  });
  A('tower', 'Tower crane', { tags: ['gap', 'hard', 'tech'], skill: 2 }, s => {
    const side = s.style < 0.5 ? -1 : 1, f = frame(s, 0, side), m = s.pick(['up', 0]) && s.pick(['accent', 'trim', 'dark']), q = s.int(4, 10), jib = s.pick([38, 41]), long = side < 0 ? 48 - s.int(0, 6) : 36, r = 3;
    for (const x of [-1, 1]) for (const y of [-1, 1]) s.box(x * r - 0.6, f.B(q + r + y * r - 0.6), 0, x * r + 0.6, f.B(q + r + y * r + 0.6), 48, m, thin);
    for (let h = 0; h < 48; h += 6) for (let k = 0; k < 3; k++) { s.deco(-r + k * 2, f.B(q - 0.3), h + k * 2, -r + k * 2 + 2, f.B(q + 0.3), h + k * 2 + 1.2, m); s.deco(-r + k * 2, f.B(q + 6 - 0.3), h + 4 - k * 2, -r + k * 2 + 2, f.B(q + 6.3), h + 5.2 - k * 2, m); }
    for (let h = 12; h < 48; h += 12) s.box(-r, f.B(q), h - 0.8, r, f.B(q + 6), h, 'wood');
    s.box(-1.5, f.B(q + 6), jib, 1.5, f.B(long), jib + 2, m); s.box(-1.5, f.B(-32), jib, 1.5, f.B(q), jib + 2, m); s.box(-4, f.B(-34), jib - 5, 4, f.B(-28), jib + 1.9, 'stone'); s.box(3, f.B(q), jib - 4, 7, f.B(q + 5), jib + 1, 'glass'); // counterweight and cab
    halves(s, (g, u) => {
      const n = s.int(4, 5), T = trail(s, n, 13, g.side > 0 ? 26 : 34, s.pick(['zig', 'sweep', 'line']));
      for (const { p, q: y, h, i } of T) {
        const k = s.int(0, 3), l = s.num(5, 8) - s.hard, d = k === 0 ? 3.5 : 1, z = k === 2 ? 2 : l / 2; g.box(p - l / 2, y - z, h - d, p + l / 2, y + z, h, ['accent', 'wood', 'stone', 'top'][k]); if (k === 1) for (const v of [-1, 1]) g.deco(p + v * l * 0.3 - 0.4, y - z, h - 1.6, p + v * l * 0.3 + 0.4, y + z, h - 1, 'trim');
        for (const [e, o] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) g.deco(p + e * (l / 2 - 0.5) - 0.12, y + o * (z - 0.5) - 0.12, h, p + e * (l / 2 - 0.5) + 0.12, y + o * (z - 0.5) + 0.12, h + 2.2, 'dark'); g.deco(p - 0.2, y - 0.2, h + 2, p + 0.2, y + 0.2, 24 + (u ? 0 : s.int(2, 10)), 'dark');
      }
    });
  });
  A('tower', 'Bookcase', { tags: ['climb', 'easy', 'indoor'] }, s => {
    const w = 20, S = s.int(1, 4), N = s.int(1, 4), wood = s.pick(['wood', 'trim', 'white']); cut(s, -w, -S, 0, w, 12 + N, 48, wood === 'white' ? 'body' : 'wood');
    halves(s, f => {
      const F = f.side > 0 ? N : S, d = s.int(8, 10), gap = 8, cols = ['accent', 'alt', 'leaf', 'body', 'stone', 'dark', 'white'];
      f.box(-w - 1, F, 5, -w, F + d - 4, 24, wood); f.box(w, F, 0, w + 1, F + d - 4, 18, wood); f.box(-w, F, 0, w, F + d, 0.8, wood);
      for (let r = 0; r < 3; r++) {
        const h = r * 8 + (r ? 0 : 0.8), left = r % 2, lo = r && left ? -w : r ? -w + gap : -w, hi = r === 1 ? w - gap : w; if (r) f.box(lo, F, h - 1, hi, F + d, h, wood);
        const sp = left ? -1 : 1, x = sp * (w - gap / 2 - 0.5), n = s.int(3, 4), t = 4 / n * 1; for (let k = 0; k < n; k++) f.box(x - 3.4 + s.r() * 0.6, F + s.num(0, 0.8), r * 8 + (k ? k * t : r ? 0 : 0.8), x + 3.4 - s.r() * 0.6, F + d - 2 + s.num(-0.6, 0.6), r * 8 + (k + 1) * t, s.pick(cols)); // a pile to climb
        let p = left ? lo + gap + 1 : lo + 1.5; const end = left ? hi - 2 : hi - gap - 2; while (p < end) { const b = half(s.num(1.5, 4)), tall = half(s.num(3, 5.8)); if (s.chance(0.82)) { f.box(p, F, h, min(end, p + b), F + s.num(2.4, 3.6), h + tall, s.pick(cols)); if (s.chance(0.4)) f.deco(p + 0.2, F + 3.2, h + tall - 1.4, min(end, p + b) - 0.2, F + 3.75, h + tall - 0.8, 'glow'); } p += b; }
      }
      if (s.chance(0.4)) dare(f, F + d + 4);
    });
  });
  A('tower', 'Bamboo scaffold', { tags: ['easy', 'climb', 'flow'] }, s => {
    const w = half(4.5 - s.hard), core = s.int(0, 2); if (core) cut(s, -9, -1.5, 0, 9, 13.5, 48, core === 1 ? 'stone' : 'body');
    halves(s, f => {
      const q = 3.5 + w / 2, z = q + w + 2, lay = s.int(0, 2), r = w / 2, N = lay === 0 ? [START(q, w), [15, q, 9], [15, z, 9], [-15, z, 18], [-15, q, 18], END(q, w)] : lay === 1 ? [START(z, w), [-4, z, 8], [8, z, 8], [8, q, 8], [-14, q, 16], [-14, z, 16], END(z, w)] : [START(q, w), [-13, q, 5], [-13, q + 15, 12], [2, q + 15, 12], [14, q + 15, 17], [14, q, 23], END(q, w)];
      way(f, N, w, 'wood', 'top'); const far = lay === 2 ? q + 15 + r + 0.6 : z + r + 0.6;
      for (const p of [-20, -10, 0, 10, 20]) { for (const y of [q - r - 1.2, far]) f.box(p - 0.4, y, 0, p + 0.4, y + 0.8, 24, 'wood', thin); if (lay !== 2) for (let k = 0; k < 3; k++) f.deco(p - 10 * (k % 2) * (p > -20) - 0.2, far + 0.8, 2 + k * 8, p + 0.2 + (p > -20 ? 0 : 0), far + 1.1, 2.4 + k * 8, 'wood'); }
      for (const h of [7, 15, 23]) f.deco(-22, far + 0.8, h, 22, far + 1.2, h + 0.5, 'wood'); for (let k = s.int(2, 5); k--;) { const p = s.int(-19, 12), h = s.int(4, 15); f.deco(p, far + 1.2, h, p + s.int(3, 7), far + 1.4, h + s.int(4, 8), s.pick(['accent', 'alt', 'white', 'leaf'])); }
      if (s.chance(0.6)) dare(f, far + 4);
    });
  });
  A('tower', 'Billboard canyon', { tags: ['wall', 'gap'], skill: 2 }, s => {
    const post = s.pick(['trim', 'dark', 'wood']); cut(s, -4, -1, 0, 4, 13, 48, 'body');
    halves(s, f => {
      const q = 2 + s.int(0, 3), g = s.num(6.5, 8.2), n = s.int(2, 3), l = 40 / n;
      for (let i = 0; i < n; i++) for (const e of [0, 1]) {
        const p = -20 + i * l + (e ? l * 0.35 : 0), p1 = min(21, p + l - (n === 2 ? 3 : 1.5)), h0 = max(0.5, i * 24 / n - 5), h1 = min(23, (i + 1) * 24 / n + s.int(0, 3)), y = e ? q + g + 1.4 : q; f.box(p, y, h0, p1, y + 1.4, h1, 'wall'); const v = e ? y + 1.4 : y - 0.4;
        f.deco(p - 0.4, v, h0 - 0.4, p1 + 0.4, v + 0.4, h1 - 1, 'white'); if (e) for (let k = s.int(3, 6); k--;) { const x = s.num(p, p1 - 4), h = s.num(h0, h1 - 4), z = s.int(2, 4); f.deco(x, v + 0.4, h, x + z, v + 0.6, h + s.int(1, 4), s.pick(['accent', 'alt', 'dark', 'glow', 'leaf'])); } f.box(p + 2, v, 0, p + 2.8, v + 0.8, h0, post, thin);
      }
      f.box(-24, q + 1.4, 1, -17, q + g + 1.4, 2, 'top'); f.box(12, q + 1.4, 20.5, 21.5, q + g + 1.4, 21.5, 'top'); if (s.hard < 0.6) f.box(-3, q + 1.4, 11, 2, q + 4.4, 12, 'accent');
    }, s.pick([0, -1]));
    if (s.storey) for (const g of [-1, 1]) s.box(-10, g > 0 ? 13 : -2, 43, 10, g > 0 ? 14 : -1, 48, 'accent');
  });
  A('tower', 'Container yard', { tags: ['climb', 'tech', 'indoor'] }, s => {
    const cols = ['accent', 'alt', 'body', 'leaf', 'trim', 'stone'], core = s.chance(0.5); if (core) cut(s, -7, -2, 0, 7, 14, 48, 'dark');
    halves(s, (f, u) => {
      const T = trail(s, 5, 7, f.side > 0 ? 14 : 18, s.pick(['line', 'zig', 'back', 'sweep']));
      T.forEach(({ p, q, h, i }) => {
        const turn = s.chance(0.45), x = turn ? 2.7 : s.pick([4.5, 6]), y = turn ? s.pick([4.5, 6]) : 2.7, m = s.pick(cols), open = s.chance(0.45), z = q - (turn ? 0 : 2);
        const lay = (a, b, t, x, y, m, open, turn) => { if (!open) return f.box(a - x, b - y, t - 4, a + x, b + y, t, m); f.box(a - x, b - y, t - 0.5, a + x, b + y, t, m); f.box(a - x, b - y, t - 4, a + x, b + y, t - 3.5, 'dark'); if (turn) { f.box(a - x, b - y, t - 3.5, a - x + 0.4, b + y, t - 0.5, m); f.box(a + x - 0.4, b - y, t - 3.5, a + x, b + y, t - 0.5, m); } else { f.box(a - x, b - y, t - 3.5, a + x, b - y + 0.4, t - 0.5, m); f.box(a - x, b + y - 0.4, t - 3.5, a + x, b + y, t - 0.5, m); } };
        lay(p, z, h, x, y, m, open, turn); for (let k = 1; k <= s.int(0, i); k++) lay(p + s.int(-1, 1), z + s.int(0, 2) - (k % 2), h - k * 4, k % 2 ? 2.7 : 5, k % 2 ? 5 : 2.7, s.pick(cols), false);
        if (!open && !turn) for (const e of [-1, 1]) f.deco(p + e * x - 0.1, z - 2, h - 3.6, p + e * x + 0.1, z + 2, h - 0.6, 'dark'); if (s.chance(0.3)) { const b = z - 1; f.deco(p - 1, b, h, p + 0.5, b + 1.5, h + 1.4, 'wood'); }
      });
      if (s.chance(0.5)) dare(f, 25);
    });
  });
  A('tower', 'Sliced tower', { tags: ['gap', 'climb'] }, s => {
    const c = s.style < 0.55 ? 6 : s.style < 0.8 ? -18 : 29, w = s.int(11, 15), d = s.int(10, 14), off = s.num(3, 5.5), t = s.pick([2.5, 3.5]), ph = s.int(0, 3), dir = s.pick([1, -1]), m = s.pick(['body', 'stone', 'alt']), two = s.chance(0.35);
    for (let k = 0; k < 6; k++) {
      const q = (((ph + k * dir) % 4) + 4) % 4, x = [1, 0, -1, 0][q] * off, y = [0, 1, 0, -1][q] * off, h = 6 + k * 8, u = q % 2 ? 0 : [1, 0, -1, 0][q], v = q % 2 ? [0, 1, 0, -1][q] : 0; // the slab slides out toward q, the step to the next stands on what it uncovers
      cut(s, x - w, c + y - d, h - t, x + w, c + y + d, h - 0.5, two && k % 2 ? 'accent' : m); cut(s, x - w, c + y - d, h - 0.5, x + w, c + y + d, h, 'top');
      const n = (((ph + (k + 1) * dir) % 4) + 4) % 4, ex = [1, 0, -1, 0][n] * off, ey = [0, 1, 0, -1][n] * off, sx = x - ex, sy = y - ey, px = x + (abs(sx) > 1 ? sign(sx) * (w - 2) : 0), py = c + y + (abs(sy) > 1 ? sign(sy) * (d - 2) : 0); if (k < 5) cut(s, px - 2, py - 2, h, px + 2, py + 2, h + 4, 'accent');
      cut(s, x * 0.3 - 2.5, c - (c === 6 ? 12 : 2), h, x * 0.3 + 2.5, c - (c === 6 ? 8 : -2), h + 8 - t, 'glow');
    }
    const b = c === 6 ? -9 : c; s.box(-22, b - 2.5, 1, -w - off - 1, b + 2.5, 2, 'top'); if (w + off < 20) s.box(w - 1, b - 2, 20.5, 21, b + 2, 21.5, 'accent');
    for (const u of [0, 1]) if (s.chance(0.5)) dare(frame(s, u, c > 6 ? -1 : 1), 14);
  });
  A('tower', 'Hourglass', { tags: ['climb', 'easy'] }, s => {
    const mode = floor(s.style * 4), c = 6, W = s.int(17, 21), T = s.int(7, 9), cross = s.chance(0.4), ms = s.pick([['body', 'top'], ['stone', 'alt'], ['body', 'accent'], ['alt', 'top']]), shrink = mode === 0 ? [1, 0] : mode === 1 ? [0, 1] : mode === 2 ? [1, 1] : s.storey ? [0, 1] : [1, 0];
    for (const u of [0, 1]) {
      const D = u ? -1 : 1, H = u * 24, side = s.pick([1, -1]), f = frame(s, u, side);
      for (let i = 0; i < 6; i++) { const k = shrink[u] ? i : 5 - i, r = half(W - (W - T) * k / 5), z = cross ? half(r * 0.65) : r, h = H + i * 4; cut(s, -r, c - z, h, r, c + z, h + 4, ms[i % 2]); if (cross) cut(s, -z, c - r, h, z, c + r, h + 3.9, ms[i % 2]); }
      if (shrink[u]) { const b = side > 0 ? 14 : -2; s.box(D * (T - 1), b - 2, H + 19, D * 21, b + 2, H + 20, 'accent'); if (s.chance(0.6)) dare(f, W - 6 + s.int(4, 8)); }
      else { const n = count(s), q = W - 6; for (const { p, h, i } of trail(s, n, 0, 0, 'line')) { const l = s.num(4.5, 6.5) - s.hard; f.box(p - l / 2, q + 1.5, h - 1, p + l / 2, q + 6, h, 'top'); f.deco(p - 0.4, q + 3, h, p + 0.4, q + 3.8, 24, 'trim'); if (h < 18) f.deco(p - 1, q - 4, h - 0.8, p + 1, q + 1.5, h - 0.2, 'wood'); } f.box(-20, q + 2.5, 23, 20, q + 4.3, 24, 'trim'); }
    }
  });
  A('tower', 'Zipper', { tags: ['gap', 'climb'] }, s => {
    const mat = s.pick(['body', 'stone', 'trim']), fat = s.pick([1, 2.5]);
    halves(s, (f, u) => {
      const n = s.hard > 0.6 ? 4 : 6, st = n === 4 ? 4.8 : 3.4, q = s.int(3, 6), z = s.int(5, 9), over = s.num(-1, 3), tilt = s.chance(0.5) ? s.int(2, 5) : 0, w = s.int(3, 5);
      f.box(-21, q, 3, -21 + w, q + z + tilt, 24, mat); f.box(21 - w, q, 0, 21, q + z + tilt, 20, mat);
      for (let i = 0; i < n; i++) { const e = i % 2, h = half(st * (i + 1)), y = q + (e ? tilt : 0); f.box(e ? -over : -21 + w, y, h - (i ? fat : 1), e ? 21 - w : over, y + z, h, e ? 'top' : 'alt'); f.deco(e ? -over - 0.2 : over - 0.8, y + z * 0.2, h - 0.8, e ? -over + 0.8 : over + 0.2, y + z * 0.8, h - 0.2, 'glow'); if (s.chance(0.3)) f.deco(e ? 6 : -9, y + 1, h, e ? 9 : -6, y + 2.5, h + 1.4, 'accent'); }
      f.box(-24, q + 1, 1.5, -21 + w, q + z - 1, 2.5, 'top'); if (s.chance(0.5)) dare(f, q + z + tilt + 5);
    });
    cut(s, -2, -1, 0, 2, 13, 48, 'trim');
  });
  A('tower', 'Torii ascent', { tags: ['gap', 'temple', 'easy'] }, s => {
    const post = s.pick(['accent', 'wood', 'white']), cap = s.pick(['trim', 'dark', 'body']), rock = s.int(0, 2); if (rock) cut(s, rock > 1 ? -14 : -6, -2, 0, rock > 1 ? 14 : 6, 14, 48, 'stone');
    halves(s, f => {
      const n = count(s) + s.int(0, 1), T = trail(s, n, 8, f.side > 0 ? 14 : 18, s.pick(['line', 'sweep', 'zig'])), wide = s.num(5, 7), d = half(3.4 - s.hard), tie = s.chance(0.6);
      for (const { p, q, h, i } of T) { const l = f.up || i % 2 ? max(0, h - 13) : 0; for (const e of [-1, 1]) f.box(p - 0.7, q + e * (wide - 1.6) - 0.7, l, p + 0.7, q + e * (wide - 1.6) + 0.7, h - 1, post, thin); f.box(p - d / 2, q - wide, h - 1, p + d / 2, q + wide, h, cap); for (const e of [-1, 1]) f.deco(p - d / 2 - 0.1, q + e * wide - 0.6, h - 0.9, p + d / 2 + 0.1, q + e * wide + 0.6, h + 0.5, post); if (tie && h > 5) f.deco(p - 0.4, q - wide + 1, h - 3, p + 0.4, q + wide - 1, h - 2.2, post); if (s.chance(0.3)) f.deco(p - 0.6, q - 0.8, h - 2.6, p + 0.6, q + 0.8, h - 1, 'glow'); }
      if (s.chance(0.5)) f.hoop(0, T[T.length >> 1].q, T[T.length >> 1].h + 5, 'a', 3.4); if (s.chance(0.4)) dare(f, f.side > 0 ? 26 : 30);
    });
  });
  A('tower', 'Giant fungus', { tags: ['gap', 'garden'] }, s => {
    const w = s.int(4, 7), cap = s.pick(['accent', 'alt', 'leaf']), big = s.chance(0.6); disc(s, 0, 6, 0, 48, w + 3, 'white'); if (big) { const h = s.storey ? 38 : 14, R = s.int(16, 21), c = s.pick([-14, 25, 6]); disc(s, 0, c === 6 ? 6 : c, h, h + 3, R, cap); disc(s, 0, c, h + 3, h + 5.5, R - 5, cap); if (c !== 6) disc(s, 0, c, h - 1, h, R - 4, 'glow', deco); }
    halves(s, f => {
      const n = min(6, count(s)), T = trail(s, n, 9, f.side > 0 ? 18 : 22, s.pick(['zig', 'sweep', 'line', 'back']));
      for (const { p, q, h, i } of T) {
        const R = half(s.num(3.8, 6) - s.hard), stem = s.chance(0.5), l = stem ? max(0, h - s.int(8, 20)) : h - 2.5; f.plate(p, q, h - 1.5, h, R, s.chance(0.75) ? cap : 'body'); f.plate(p, q, h - 2, h - 1.5, R - 1.2, 'glow', deco); if (stem) f.box(p - 0.9, q - 0.9, l, p + 0.9, q + 0.9, h - 1.5, 'white', thin); else f.box(p * 0.5 - 1, 0, h - 3, p * 0.5 + 1, q + 1, h - 1.5, 'white');
        for (let k = s.int(1, 3); k--;) { const x = p + s.num(-0.5, 0.4) * R, y = q + s.num(-0.5, 0.3) * R; f.deco(x, y, h, x + 1.2, y + 1.2, h + 0.25, 'white'); }
      }
      if (s.chance(0.4)) dare(f, f.side > 0 ? 26 : 30, 0);
    });
  });
  A('tower', 'Ferris wheel', { tags: ['gap', 'hard'], skill: 2 }, s => {
    const side = s.style < 0.6 ? -1 : 1, f = frame(s, 0, side), q = s.int(5, 8), z = s.int(7, 9), R = 20, n = s.pick([10, 12]), m = s.pick(['accent', 'white', 'trim']), B = f.B, cab = s.pick([['alt', 'body'], ['accent', 'leaf', 'alt'], ['wood', 'white']]);
    for (const y of [q - 1.2, q + z]) for (let k = 0; k < 16; k++) { const an = k / 16 * 2 * PI, x = cos(an) * R, h = 24 + sin(an) * R, u = k % 4 === 0, v = k % 8 === 0; s.box(x - (u ? (v ? 1 : 4) : k % 2 ? 2.6 : 2.4), B(y), h - (u ? (v ? 4 : 1) : 2.4), x + (u ? (v ? 1 : 4) : k % 2 ? 2.6 : 2.4), B(y + 1.2), h + (u ? (v ? 4 : 1) : 2.4), m, thin); }
    for (let k = 0; k < n; k++) { const an = -PI / 2 + k / n * 2 * PI, x = half(cos(an) * (R - 1)), h = half(24 + sin(an) * (R - 1)); s.box(x - 2.4, B(q + 0.4), h - 1, x + 2.4, B(q + z - 0.4), h, k % 2 ? 'top' : 'alt'); s.deco(x - 1.6, B(q + 1), h - 3, x + 1.6, B(q + z - 1), h - 1, cab[k % cab.length]); }
    s.box(-3, B(q - 2), 21, 3, B(q + z + 2), 24, 'dark'); s.box(3, B(q + 1), 23, 22, B(q + 4), 24, 'wood'); if (s.chance(0.6)) s.box(-18, B(q + z - 4), 23, -3, B(q + z - 1), 24, 'wood');
    for (let k = 1; k < 5; k++) for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) s.deco(u * k * 2.8 - 1.2, B(q + z + 0.2), 24 + v * k * 2.8 - 1.2, u * k * 2.8 + 1.2, B(q + z + 0.8), 24 + v * k * 2.8 + 1.2, m);
    for (const y of [q - 3.4, q + z + 2]) for (let k = 0; k < 4; k++) for (const e of [-1, 1]) if (B(y) < -0.6 || B(y) > 12) s.box(e * (2.5 + k * 2.4) - 1, B(y), 21 - k * 5.3 - 5.3, e * (2.5 + k * 2.4) + 1, B(y + 1.4), 21 - k * 5.3, 'trim');
    s.box(-24, B(q + 1), 2, -15, B(q + z - 1), 3, 'top'); const o = frame(s, 0, -side); if (s.chance(0.6)) o.box(-6, 1, 0, 6, s.int(4, 8), 48, 'body'); for (const u of [0, 1]) if (s.chance(0.5)) dare(frame(s, u, -side), 10, s.int(0, 1));
  });
  A('tower', 'Block stack', { tags: ['climb', 'easy'] }, s => {
    const c = s.style < 0.35 ? 6 : s.style < 0.7 ? -17 : 29, r = s.pick([6, 7]), L = half(r * 1.5), out = s.num(4, 6), lose = s.num(0.15, 0.4), g = c === 6 ? s.pick([-1, 1]) : c < 0 ? -1 : 1, two = s.pick([['wood', 'wood'], ['body', 'alt'], ['alt', 'accent'], ['stone', 'wood']]);
    for (let k = 0; k < 12; k++) {
      const alongA = k % 2 === 0, east = k < 6 ? (k < 1 ? -1 : 1) : k < 7 ? 1 : -1, gone = s.chance(lose) ? s.int(-1, 0) : s.chance(lose) ? 0 : 9;
      for (let j = -1; j <= 1; j++) { const pull = alongA ? j === g : j === east; if (j * (alongA ? g : east) === gone && !pull) continue; const jog = s.num(-0.6, 0.6), o0 = pull && (alongA ? east : g) < 0 ? out : 0, o1 = pull && (alongA ? east : g) > 0 ? out : 0, e = 0.15; alongA ? cut(s, -L - o0 + jog, c + j * r - r / 2 + e, k * 4, L + o1 + jog, c + j * r + r / 2 - e, k * 4 + 4, two[0]) : cut(s, j * r - r / 2 + e, c - L - o0 + jog, k * 4, j * r + r / 2 - e, c + L + o1 + jog, k * 4 + 4, two[1]); if (pull && s.chance(0.5)) alongA ? cut(s, east * (L + out - 0.5), c + j * r - 1.5, k * 4 + 1, east * (L + out + 0.8), c + j * r + 1.5, k * 4 + 3, 'accent', deco) : 0; }
    }
    const b = c + g * r, y = b > 0 && b < 14 ? 14.5 : b; s.box(L + 2, y - 2, 19, 21, y + 2, 20, 'top'); s.box(-21, y - 2, 43, -L - 2, y + 2, 44, 'top'); for (const u of [0, 1]) if (s.chance(0.5)) dare(frame(s, u, -g), c === 6 ? 14 : 5);
  });
  A('tower', 'Backbone', { tags: ['climb', 'ruin'] }, s => {
    const bone = s.pick(['white', 'white', 'stone']), R = s.int(5, 7), curl = s.pick([-1, 1, 0]);
    for (let k = 0; k < 6; k++) { disc(s, 0, 6, k * 8, k * 8 + 5, R + 3, bone); disc(s, 0, 6, k * 8 + 5, k * 8 + 8, R + 1, 'trim'); }
    halves(s, f => {
      const n = count(s), l0 = s.int(8, 12);
      for (const { p, h, i } of trail(s, n, 0, 0, s.pick(['line', 'back']))) { const w = half(s.num(3.4, 4.6) - s.hard), l = l0 + round(sin((i + 1) / (n + 1) * PI) * 7), x = p * 0.8 + (i === 0 ? -2 : i === n - 1 ? 2 : 0); f.box(x - w / 2, 0, h - 1.5, x + w / 2, l, h, bone); f.box(x - w / 2, l, h - (curl > 0 ? 0 : 3.5) - (curl > 0 ? 1.5 : 0), x + w / 2, l + 3, h - (curl < 0 ? 1 : 0.5), bone); f.box(x - w / 2 + 0.4, l + 3, h - (curl > 0 ? 1 : 7), x + w / 2 - 0.4, l + 5, h - (curl > 0 ? -2 : 3), bone); }
    }, s.pick([0, -1]));
    if (s.chance(0.55)) { const g = s.pick([-1, 1]), f = frame(s, 0, g), h = s.storey ? 34 : 9, q = s.int(20, 24); f.box(-7, q, h, 7, q + 13, h + 9, bone); f.box(-5, q + 9, h - 3.5, 5, q + 12.5, h, bone); f.box(-1, 2, h + 3, 1, q, h + 5, bone); for (const e of [-1, 1]) { f.deco(e * 3.4 - 1.6, q + 12.9, h + 3, e * 3.4 + 1.6, q + 13.3, h + 6.4, 'dark'); f.deco(e * 3.4 - 0.5, q + 13.2, h + 4.2, e * 3.4 + 0.5, q + 13.6, h + 5.2, 'glow'); } f.deco(-0.8, q + 12.9, h + 1, 0.8, q + 13.3, h + 2.2, 'dark'); for (let k = -2; k < 3; k++) f.deco(k * 2 - 0.6, q + 12.4, h - 2.8, k * 2 + 0.6, q + 12.9, h - 0.8, 'dark'); }
  });
  A('tower', 'Organ pipes', { tags: ['gap', 'climb', 'easy'] }, s => {
    const back = s.pick(['body', 'trim', 'wood']); cut(s, -13, -1, 0, 13, 13, 48, back);
    halves(s, f => {
      const n = s.pick([7, 8, 9]), st = 42 / n, rows = s.int(1, 2), wob = s.num(0, 1.6), head = s.num(6, 9), ms = s.pick([['accent', 'alt'], ['white', 'body'], ['alt', 'stone'], ['trim', 'accent', 'body']]), shape = s.int(0, 2);
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
        const t = (i + 1) / (n + 1), y = 24 * t + (i % 2 ? wob : -wob) * (i && i < n - 1 ? 1 : 0), h = half(max(1, y + r * 0)), p = -21 + (i + 0.5) * st, w = half(st * 0.86 - s.hard * 0.4) / 2, q = 3 + r * 6 + (shape === 1 ? abs(i - n / 2) * 0.8 : shape === 2 ? (i % 2) * 2 : 0), m = ms[(i + r) % ms.length];
        f.box(p - w, q, shape === 2 ? max(0, h - 9) : 0, p + w, q + 4.6, h, m); f.deco(p - w * 0.6, q + 4.6, max(0.3, h - 4), p + w * 0.6, q + 4.9, max(1, h - 1.5), 'dark'); if (h + head < 23) f.box(p - w, q, h + head, p + w, q + 4.6, 24, ms[(i + r + 1) % ms.length]);
      }
      if (s.chance(0.5)) dare(f, 5 + rows * 7 + 6);
    });
  });
  A('tower', 'Windmill', { tags: ['climb', 'easy'] }, s => {
    const side = s.style < 0.6 ? -1 : 1, f = frame(s, 0, side), B = f.B, q = s.int(9, 13), w = half(5 - s.hard), m = s.pick(['wood', 'white', 'trim']), cloth = s.pick(['accent', 'alt', 'leaf']), n = s.hard > 0.6 ? 5 : 6;
    for (let k = 0; k < 4; k++) { const r = 11 - (s.storey ? k + 1 : k * 0.5), e = side > 0 ? 12 : 0; cut(s, -r, min(e - side * 2, B(q - 1 - k * 0.5)), k * 12, r, max(e - side * 2, B(q - 1 - k * 0.5)), k * 12 + 12, k % 2 ? 'white' : 'body'); }
    for (const [x, u] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) for (let i = 0; i < n; i++) { // four sails of slats, standing as an X
      const t = (i + 0.8) / n, h = u ? 24 + 22 * t : 22 - (n - 1 - i) * (20 / n) - (i === n - 1 ? 0 : 0), d = u ? t : 1 - i / n; if (x > 0 && !u && s.chance(0.25)) continue; const a = half(x * (3 + 16 * d)); s.box(a - w / 2, B(q), h - 0.8, a + w / 2, B(q + 4), h, i % 2 ? 'top' : m); s.deco(a - 0.4, B(q + 0.4), h - 3.6, a + 0.4, B(q + 1), h - 0.8, 'trim'); s.deco(a - w / 2 + x * 0.6, B(q + 0.2), max(0, h - 3), a + w / 2 + x * 0.6, B(q + 0.4), h - 0.8, cloth); }
    s.box(-3, B(q - 2), 20, 3, B(q + 5), 23.4, 'dark'); s.box(3, B(q + 0.5), 22, 21, B(q + 3.5), 23, 'wood'); s.deco(-1.5, B(q + 5), 20.5, 1.5, B(q + 6), 23, 'glow');
    for (let k = s.int(3, 7); k--;) { const h = s.pick([10, 15, 34, 40]) + s.int(0, 3), a = s.int(-7, 6); s.deco(a, B(-13.4 + (side > 0 ? 0 : 0)), h, a + 1.5, B(-13), h + 2.5, 'glow'); } const o = frame(s, 0, -side); if (s.chance(0.6)) dare(o, 12, 1); if (s.chance(0.6)) dare(frame(s, 1, -side), 12, 0); if (s.chance(0.5)) o.box(-8, 0, 0, 8, 6, 48, 'body');
  });
  A('tower', 'Shipwreck', { tags: ['climb', 'ruin'] }, s => {
    const side = s.style < 0.7 ? -1 : 1, f = frame(s, 0, side), B = f.B, long = side < 0 ? 46 : 36, q0 = 2, w = s.int(6, 8), split = s.chance(0.35) ? s.int(14, 22) : 0, masts = s.int(1, side < 0 ? 3 : 2), hull = s.pick(['wood', 'body', 'accent']), D = 18; // ship lies along b with its deck at h 18
    const hu = (a0, b0, h0, a1, b1, h1, m, o) => { if (!split || b1 <= split || b0 >= split + 6) return s.box(a0, B(b0), h0, a1, B(b1), h1, m, o); if (b0 < split) s.box(a0, B(b0), h0, a1, B(split), h1, m, o); if (b1 > split + 6) s.box(a0, B(split + 6), h0, a1, B(b1), h1, m, o); };
    hu(-2, q0 + 3, 7, 2, long - 8, 10, 'trim'); hu(-w + 2, q0 + 1, 10, w - 2, long - 5, 14, hull); hu(-w, q0, 14, w, long - 3, 17, hull); hu(-w, q0, 17, w, long - 3, D, 'wood'); hu(-w - 0.4, q0, 15, -w, long - 3, 16, 'accent', deco); hu(w, q0, 15, w + 0.4, long - 3, 16, 'accent', deco);
    s.box(-3, B(long - 3), 15, 3, B(long), 19.5, hull); s.box(-0.8, B(long), 18, 0.8, B(min(long + 4, f.far)), 19.5, 'wood'); s.box(-w, B(q0), D, w, B(q0 + 7), D + 3.4, hull); s.box(-w - 0.5, B(q0), D + 3.4, w + 0.5, B(q0 + 8), D + 4, 'top'); s.deco(-3, B(q0 + 7), D + 0.8, 3, B(q0 + 7.2), D + 2.6, 'glow');
    s.box(-4, B(12), 0, 4, B(20), 10, 'stone'); if (s.chance(0.7)) s.box(-10, B(1), 0, -6 + s.int(0, 2), B(9), s.int(6, 13), 'stone'); if (side < 0) s.box(-7, B(28), 0, 7, B(35), 10, 'stone');
    const step = trail(s, 4, 8, 18, 'line'); for (const { p, q, i } of step) f.box(-21 + i * 3.2, q - 3, 3 + i * 4 - 1, -15.5 + i * 3.2, q + 3, 3 + i * 4, 'wood'); f.box(w + 0.5, 4, 20.5, 21.5, 8, 21.5, 'wood'); // boarding planks
    for (let k = 0; k < masts; k++) { const y = q0 + 13 + k * 11; if (split && y > split - 1 && y < split + 7) continue; const top = k ? s.int(34, 42) : 47; s.box(-0.8, B(y - 0.8), D, 0.8, B(y + 0.8), top, 'wood', thin); for (let h = D + 9, i = 0; h < top; h += 6, i++) { const l = half(13 - i * 1.6); s.box(-l, B(y - 1.6), h - 0.8, l, B(y + 1.6), h, 'wood'); s.deco(-l + 1, B(y + 0.9), h - s.num(2, 5), l * s.num(0.1, 0.9), B(y + 1.2), h - 0.8, 'white'); } if (!k) { s.box(-3, B(y - 3), 43, 3, B(y + 3), 44, 'top'); s.deco(0.8, B(y - 0.3), 45, 4, B(y + 0.3), 47, 'accent'); } }
    s.box(12, B(9), 27, 20, B(14), 28, 'wood'); s.box(-21, B(9), 43, -9, B(14), 44, 'wood'); cut(s, -2, 0, 0, 2, 12, 48, 'stone');
    s.box(-8, side > 0 ? -5 : 12.5, 0, 8, side > 0 ? -1 : 17, 48, 'stone'); s.box(-12, side > 0 ? -9 : 12.5, s.int(0, 12), 11, side > 0 ? -1 : 21, s.int(26, 40), 'stone');
  });
  A('tower', 'Pipeworks', { tags: ['climb', 'tech', 'easy'] }, s => {
    const cols = s.pick([['accent', 'alt', 'body'], ['trim', 'accent', 'stone'], ['white', 'alt', 'leaf']]); if (s.chance(0.6)) cut(s, -10, -2, 0, 10, 14, 48, s.pick(['body', 'trim', 'stone'])); else disc(s, 0, 6, 0, 48, 10, 'alt');
    halves(s, f => {
      const n = count(s) - 1, st = 24 / (n + 1), lines = s.int(2, 3), t = 2.6 - s.hard * 0.5;
      for (let j = 0; j < lines; j++) {
        const q = 4 + j * 5.5, lag = j ? s.int(-6, 6) : 0, m = cols[j]; let p = -22;
        for (let i = 0; i < n; i++) { const h = half(st * (i + 1)) - (j === 1 ? 1.5 : 0), p1 = i === n - 1 ? 21 : half(-22 + (i + 1) * 43 / n + lag * (i % 2)); if (h < 0.8) continue; f.box(p, q, max(0, h - t), p1, q + t + 0.6, h, m); if (i < n - 1) f.box(p1 - t, q, h, p1, q + t + 0.6, h + st - t, m); f.deco(p1 - t - 0.8, q - 0.25, max(0, h - t - 0.25), p1 - t - 0.2, q + t + 0.85, h - 0.01, 'dark'); if (s.chance(0.3)) f.deco((p + p1) / 2 - 0.9, q + t + 0.6, h - 1.8, (p + p1) / 2 + 0.9, q + t + 1.2, h - 0.2, 'glow'); p = p1 - t; if (j && s.chance(0.25)) break; }
      }
      if (s.chance(0.6)) { const q = 5 + lines * 5.5, p = s.int(-10, 10), h = s.int(0, 9); f.plate(p, q + 5, h, h + s.int(8, 14), 5, 'alt', undefined, true); } else if (s.chance(0.6)) dare(f, 8 + lines * 5.5);
      if (s.chance(0.5)) for (let i = 0; i < 4; i++) f.deco(-14 + i, 9 + i * 0.6, 12 + i * 2.6, -12.4 + i * 1.6, 11 + i, 14 + i * 2.6, 'white');
    });
  });
  A('tower', 'Impossible stairs', { tags: ['easy', 'indoor', 'climb'] }, s => {
    const w = half(4.5 - s.hard * 0.8), white = s.chance(0.4), m = white ? 'white' : 'body', st = s.pick(['alt', 'top', 'stone']);
    halves(s, (f, u) => {
      const q = 3 + w / 2, lay = s.int(0, 2), z = f.side > 0 ? 17 : 20, N = lay === 0 ? [START(q, w), [-16, q, 2], [-16, z, 10], [0, z, 10], [0, q, 18], [14, q, 18], END(q, w)] : lay === 1 ? [START(z - 4, w), [-13, z - 4, 5], [-13, q, 11], [6, q, 11], [6, z, 19], [15, z, 19], [15, z - 8, 19], END(z - 8, w)] : [START(q, w), [-6, q, 11], [-6, z, 19], [14, z, 19], [14, q + 4, 23], END(q + 4, w)]; way(f, N, w, st, 'accent');
      for (const [p, y, h] of N) if (abs(p) < 20 && h > 6 && s.chance(0.8)) f.box(p - w / 2, y - w / 2, max(0, h - 7), p + w / 2, y + w / 2 - w * 0.6, h - 1, m);
      for (let k = s.int(2, 4); k--;) { const p = s.int(-18, 10), y = z + 5 + s.int(0, 4), h = s.int(3, 12), d = s.pick([-1, 1]), turn = s.chance(0.4), nn = 6; f.box(p - 2, y, h - 1, p + 1, y + 4, h, 'accent'); for (let i = 0; i < nn; i++) turn ? f.deco(p + i * 1.2, y, h + i * 1.2, p + i * 1.2 + 1.2, y + 4, h + i * 1.2 + 1.2, st) : f.deco(p + i * 1.2, y, h + 7 - i * 1.2, p + i * 1.2 + 1.2, y + 4, h + 8.2 - i * 1.2, st); } // flights that go nowhere
      for (let k = 0; k < 3; k++) { const p = -12 + k * 11, y = z + 4; f.box(p - 1, y, 0, p + 1, y + 1.5, 24, m); if (k < 2) { f.box(p + 1, y, 20, p + 10, y + 1.5, 23, m); f.deco(p + 1, y + 0.1, 17.5, p + 3, y + 1.4, 20, m); f.deco(p + 8, y + 0.1, 17.5, p + 10, y + 1.4, 20, m); } }
      if (s.chance(0.4)) dare(f, z + 11, 0);
    }); cut(s, -7, -2, 0, 7, 14, 48, m);
  });
  A('tower', 'Falling blocks', { tags: ['gap', 'climb'] }, s => {
    const u = s.pick([2.5, 3]), SH = [[[0, 0, 4, 1]], [[0, 0, 2, 2]], [[0, 0, 3, 1], [1, 1, 2, 2]], [[0, 0, 3, 1], [0, 1, 1, 2]], [[0, 0, 3, 1], [2, 1, 3, 2]], [[0, 0, 2, 1], [1, 1, 3, 2]], [[1, 0, 3, 1], [0, 1, 2, 2]], [[0, 0, 1, 3], [1, 0, 2, 1]], [[0, 0, 1, 4]]], cols = ['accent', 'alt', 'body', 'leaf', 'stone', 'trim', 'white'], deep = s.int(4, 7);
    const piece = (f, k, p, q, h, m, d) => { const w = max(...SH[k].map(c => c[2])); for (const [x0, y0, x1, y1] of SH[k]) f.box(p + (x0 - w / 2) * u + 0.05, q, max(0, h - y1 * u), p + (x1 - w / 2) * u - 0.05, q + d, h - y0 * u, m); };
    halves(s, f => {
      const n = count(s); for (const { p, q, h, i } of trail(s, n, 6, f.side > 0 ? 12 : 15, s.pick(['line', 'zig', 'back']))) { const k = s.int(0, s.hard < 0.4 ? 5 : 8), m = s.pick(cols); piece(f, k, p, q, h, m, deep); if (s.chance(0.4)) for (const e of [-1, 0, 1]) f.deco(p + e * u - 0.15, q + deep / 2, h + 2.6, p + e * u + 0.15, q + deep / 2 + 0.3, min(24, h + 5 + e), 'glow'); }
      if (s.chance(0.5)) dare(f, 23);
    });
    // the wall they fell from
    for (const g of [1, -1]) { const f = frame(s, 0, g), H = Array(8).fill(0); for (let k = 0; k < 13; k++) { const w = s.int(1, 3), i = s.int(0, 8 - w), y = max(...H.slice(i, i + w)), h = s.int(1, 3); if (y + h > 11) continue; for (let j = i; j < i + w; j++) H[j] = y + h; s.box(-16 + i * 4, f.B(0), y * 4, -16 + (i + w) * 4 - 0.1, f.B(s.pick([1.5, 2.5, 3.5])), (y + h) * 4 - 0.1, s.pick(cols)); } } cut(s, -3, 0.5, 0, 3, 11.5, 48, 'trim');
  });
  A('tower', 'Lantern mobile', { tags: ['gap', 'hard', 'temple'], skill: 2 }, s => {
    const post = s.pick(['wood', 'trim', 'dark']), side = s.style < 0.5 ? -1 : 1; for (const p of [-1, 1]) cut(s, p * 3 - 1, 12.5, 0, p * 3 + 1, 14.5, 48, post); for (const p of [-1, 1]) cut(s, p * 3 - 1, -2.5, 0, p * 3 + 1, -0.5, 48, post);
    for (const h of [20.5, 44.5]) { s.box(-1.5, -40, h, 1.5, 0.5, h + 2, post); s.box(-1.5, 11.5, h, 1.5, 46, h + 2, post); } for (const [h, b] of [[18.9, -26], [18.9, 34], [42.9, -26], [42.9, 34]]) s.box(-18, b - 1, h, 18, b + 1, h + 1.6, post);
    halves(s, f => {
      const n = s.int(5, 6), k = s.int(0, 2), m = s.pick(['glow', 'accent', 'glass']);
      for (const { p, q, h, i } of trail(s, n, 11, f.side > 0 ? 22 : 26, s.pick(['zig', 'sweep', 'back']))) { const r = half(s.num(2.4, 3.6) - s.hard * 0.7), b = k === 1 ? 6 : 3.5; f.box(p - r, q - r, h - 0.8, p + r, q + r, h, 'trim'); f.box(p - r + 0.7, q - r + 0.7, h - 0.8 - b, p + r - 0.7, q + r - 0.7, h - 0.8, k === 2 && i % 2 ? 'white' : m); f.deco(p - r + 0.3, q - r + 0.3, h - 1.6 - b, p + r - 0.3, q + r - 0.3, h - 0.8 - b, 'trim'); f.deco(p - 0.6, q - 0.6, h - 4 - b, p + 0.6, q + 0.6, h - 1.6 - b, 'accent'); f.deco(p - 0.15, q - 0.15, h, p + 0.15, q + 0.15, 24, 'dark'); }
      if (s.chance(0.6)) dare(f, 28, 0);
    });
    if (s.chance(0.7)) { const b = side < 0 ? -13 : 26, h = s.storey ? 34 : 9; s.box(-5, b - 5, h, 5, b + 5, h + 8, 'accent'); s.box(-6, b - 6, h + 8, 6, b + 6, h + 9, 'trim'); s.deco(-5.3, b - 5.3, h + 3, 5.3, b + 5.3, h + 4, 'glow'); }
  });
  A('tower', 'Colosseum', { tags: ['wall', 'climb', 'ruin'] }, s => {
    const S = s.int(1, 4), N = s.int(1, 4), m = s.pick(['stone', 'body', 'white']); cut(s, -20, -S, 0, 20, 12 + N, 48, m === 'white' ? 'body' : 'trim');
    halves(s, f => {
      const F = f.side > 0 ? N : S, d = s.int(5, 7), n = 5, g = 8.6, tiers = 3, ruin = s.chance(0.5);
      for (let k = 0; k <= n; k++) if (!ruin || k < 4 || s.chance(0.6)) f.box(-21.5 + k * g - 0.8 + (k === n ? -0.7 : 0), F, 0, -21.5 + k * g + 0.8 + (k === n ? -0.7 : 0), F + d, ruin && k === n ? 12 : 24, m);
      for (let t = 1; t < tiers + (0); t++) { const h = t * 8, hole = t % 2 ? s.int(2, 4) : s.int(0, 2), x0 = -21.5 + hole * g + 0.8, x1 = x0 + g - 1.6; f.box(-22, F, h - 1, x0, F + d + 2.5, h, 'top'); f.box(x1, F, h - 1, 21, F + d + 2.5, h, 'top'); for (const x of [x0, x1]) f.box(x - 0.15 - (x === x1 ? 0.15 : 0), F + 0.5, h - 7.5, x + 0.15 + (x === x0 ? 0.15 : 0), F + d - 0.3, h + 3, 'wall');
        const e = (hole + 2 + s.int(0, 1)) % n, y = -21.5 + e * g; f.box(y + 0.8, F + d, h - 5, y + g - 0.8, F + d + 3.5, h - 4, 'accent'); }
      f.box(12, F + d - 2, 19, 21, F + d + 2, 20, 'accent'); if (!f.up) f.box(-22, F, 23, 21, F + d + 1, 24, m);
      for (let k = 0; k < n; k++) for (let t = 0; t < 3; t++) { if (s.chance(0.5)) f.deco(-21.5 + k * g + 0.8, F + 0.5, t * 8 + 5, -21.5 + k * g + 2.4, F + d - 0.5, t * 8 + 7, m); if (s.chance(0.35)) f.deco(-21.5 + k * g + 2.6, F - 0.4, t * 8 + 0.3, -21.5 + k * g + 5.8, F + 0.3, t * 8 + 4.5, s.pick(['dark', 'glow'])); }
      if (s.chance(0.3)) dare(f, F + d + 7, 0);
    });
  });
  A('tower', 'Turrets', { tags: ['climb', 'temple', 'easy'] }, s => {
    const w = s.int(9, 13), S = s.int(4, 9), N = s.int(3, 7), m = s.pick(['stone', 'body', 'alt']), roof = s.pick(['accent', 'leaf', 'trim']); cut(s, -w, -S, 0, w, 12 + N, 48, m); if (s.storey) for (const g of [-1, 1]) for (let k = -2; k <= 2; k++) s.deco(k * 4 - 1, g > 0 ? 12 + N : -S - 1.2, 44, k * 4 + 1, g > 0 ? 13.2 + N : -S, 48, m);
    halves(s, f => {
      const F = f.side > 0 ? N : S, n = min(6, count(s)), T = trail(s, n, F + 2, F + s.int(4, 9), s.pick(['line', 'zig', 'sweep']));
      for (const { p, q, h, i } of T) {
        const r = half(s.num(2.2, 3.4)), l = s.int(4, 12), c = r + 1; f.box(p - r, q - r, max(0, h - l), p + r, q + r, h - 1.5, m); f.box(p - c, q - c, h - 1.5, p + c, q + c, h, i % 2 ? 'top' : m); f.box(p * 0.8 - 1.5, F - 1, max(0, h - l + 1), p * 0.8 + 1.5, q, h - 1.5, m);
        if (s.chance(0.7)) for (const [x, y] of [[1, 1], [-1, 1], [1, 0], [-1, 0]]) f.deco(p + x * (c - 0.5) - 0.5, q + (y ? c - 1 : -0.5), h, p + x * (c - 0.5) + 0.5, q + (y ? c : 0.5), h + 1, m); f.deco(p - 0.4, q + r, h - 4.4, p + 0.4, q + r + 0.2, h - 2.2, 'dark');
        if (h - l > 1) f.deco(p - r + 1, q - r + 1, h - l - 1.5, p + r - 1, q + r - 1, h - l, roof); if (s.chance(0.3)) { f.deco(p - 0.15, q - r, h, p + 0.15, q - r + 0.3, h + 5, 'wood'); f.deco(p + 0.15, q - r, h + 3.2, p + 2.6, q - r + 0.2, h + 5, roof); }
      }
      if (s.chance(0.5)) dare(f, F + 17);
    });
  });

  // ---------- islands ----------
  const quad4 = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const plate = (s, a, b, h0, h1, R, m, o, fine = true) => { const p = half(R * (fine ? 0.42 : 0.6)), B = (x, y) => s.box(max(-s.hx, a - x), max(-s.hz, b - y), h0, min(s.hx, a + x), min(s.hz, b + y), h1, m, o); B(R, p); B(p, R); if (fine) B(half(R * 0.76), half(R * 0.76)); };
  // Skin just under the floor, following the cross
  const skin = (s, h0, h1, inset, m) => { s.box(-s.hx + inset, -15 + inset, h0, s.hx - inset, 15 - inset, h1, m); s.box(-15 + inset, -s.hz + inset, h0, 15 - inset, s.hz - inset, h1, m); };
  // The four little squares beside the lanes, the only place a pillar may stand
  const pillar = (s, x, y, h, m, w = 1.8) => s.box(x * 14 - w / 2, y * 14 - w / 2, 0, x * 14 + w / 2, y * 14 + w / 2, h, m);
  const chain = (s, a, b, h0, h1, m = 'trim') => { const n = max(2, round((h1 - h0) / 1.8)); for (let i = 0; i < n; i++) { const y = h0 + (h1 - h0) * i / n, z = h0 + (h1 - h0) * (i + 0.86) / n; i % 2 ? s.deco(a - 0.55, b - 0.2, y, a + 0.55, b + 0.2, z, m) : s.deco(a - 0.2, b - 0.55, y, a + 0.2, b + 0.55, z, m); } };
  const inX = (s, v) => max(-s.hx, min(s.hx, v)), inZ = (s, v) => max(-s.hz, min(s.hz, v));

  A('hub', 'Root ball', { tags: ['garden', 'rock'] }, s => {
    const d = s.int(2, 5); skin(s, -1 - d, -1, s.int(0, 2), 'body'); const spread = s.pick([-0.5, 0.3, 1.1]), n = s.int(5, 10);
    for (let k = 0; k < n; k++) { const an = (k + s.r() * 0.6) / n * 2 * PI, r0 = s.num(3, 12); let x = cos(an) * r0, y = sin(an) * r0, h = -1 - d, w = s.num(2, 4.5); for (let i = s.int(2, 5); i--;) { const l = s.int(2, 5), z = max(-22, h - l); s.box(inX(s, x - w / 2), inZ(s, y - w / 2), z, inX(s, x + w / 2), inZ(s, y + w / 2), h, 'wood'); h = z; if (h <= -21) break; x += cos(an) * spread * w; y += sin(an) * spread * w; w = max(1, w * 0.78); } }
    if (s.chance(0.5)) for (const [x, y] of quad4) if (s.chance(0.6)) s.deco(x * 14 - 1, y * 14 - 1, 0, x * 14 + 1, y * 14 + 1, s.num(1, 3), 'leaf');
  });
  A('hub', 'Ballast', { tags: ['tech', 'temple'] }, s => {
    const kind = s.int(0, 3), m = s.pick(['stone', 'body', 'trim']); skin(s, -3, -1, 1, 'body');
    const drop = (x, y, w, h0, h1, k) => { s.box(x - w, y - w, h0, x + w, y + w, h1, k); s.box(x - w - 0.4, y - w - 0.4, h1 - 1.6, x + w + 0.4, y + w + 0.4, h1 - 0.8, 'accent'); };
    if (kind === 0) { const w = s.int(5, 9); drop(0, 0, w, -22, -s.int(13, 16), m); for (const [x, y] of quad4) chain(s, x * (w - 1), y * (w - 1), -14, -3); }
    if (kind === 1) for (const [x, y] of quad4) { const h = -s.int(9, 17), w = s.num(2, 3.5); drop(x * 10, y * 10, w, max(-22, h - s.int(3, 6)), h, m); chain(s, x * 10, y * 10, h, -3); }
    if (kind === 2) { const ax = s.chance(0.5), n = s.int(3, 5); for (let k = 0; k < n; k++) { const t = (k - (n - 1) / 2) * 9, h = -8 - abs(k - (n - 1) / 2) * s.pick([2, -1, 3]) - 3, x = ax ? t : 0, y = ax ? 0 : t; if (abs(t) > (ax ? s.hx : s.hz) - 4) continue; drop(x, y, 2.6, max(-22, h - 5), h, k % 2 ? 'accent' : m); chain(s, x, y, h, -3); } }
    if (kind === 3) { chain(s, 0, 0, -10, -3); s.box(-1.2, -1.2, -19, 1.2, 1.2, -9, m); s.box(-6, -1.2, -12, 6, 1.2, -10.5, m); s.box(-9, -1.2, -21, 9, 1.2, -18.5, m); for (const e of [-1, 1]) { s.box(e * 9 - 1.3, -1.2, -19, e * 9 + 1.3, 1.2, -14.5, m); s.box(e * 7.6 - 0.8, -1.2, -16.5, e * 7.6 + 0.8, 1.2, -15, m); } } // an anchor
  });
  A('hub', 'Stalactites', { tags: ['rock'] }, s => {
    const st = s.pick([5, 6, 7]), law = s.int(0, 3), ph = s.r() * 6, m = s.pick(['body', 'stone', 'alt']); skin(s, -3, -1, 0, 'body');
    for (let x = -floor(s.hx / st) * st; x <= s.hx; x += st) for (let y = -floor(s.hz / st) * st; y <= s.hz; y += st) { if (abs(x) > 14 && abs(y) > 14 || abs(x) + 2 > s.hx || abs(y) + 2 > s.hz) continue; const r = Math.hypot(x / s.hx, y / s.hz), l = [18 * (1 - r), 4 + 14 * r, 9 + 8 * sin(x * 0.25 + ph), s.num(0, 18)][law] + s.num(-2, 2); if (l < 2) continue; const w = st * s.num(0.3, 0.48), z = max(-22, -3 - l), mid = -3 - l * 0.6; s.box(x - w, y - w, mid, x + w, y + w, -3, m); s.box(x - w * 0.55, y - w * 0.55, z, x + w * 0.55, y + w * 0.55, mid, m); if (s.chance(0.12)) s.deco(x - w * 0.55 - 0.1, y - w * 0.55 - 0.1, z, x + w * 0.55 + 0.1, y + w * 0.55 + 0.1, z + 0.8, 'glow'); }
  });
  A('hub', 'Inverted ziggurat', { tags: ['temple', 'ruin'] }, s => {
    const twin = s.chance(0.3), n = s.int(3, 7), band = s.pick(['accent', 'glow', 'trim']), m = s.pick(['stone', 'body', 'alt']), tall = 20 / n * s.num(0.7, 1);
    const zig = (cx, cy, W, D) => { for (let k = 0; k < n; k++) { const t = 1 - k / n, w = max(1, half(W * t)), d = max(1, half(D * t)), h1 = -1 - k * tall, h0 = h1 - tall; s.box(cx - w, cy - d, h0, cx + w, cy + d, h1 - 0.8, m); s.box(cx - w - 0.5, cy - d - 0.5, h1 - 0.8, cx + w + 0.5, cy + d + 0.5, h1, band); if (k < 3) for (let j = -1; j <= 1; j++) for (const e of [-1, 1]) s.deco(cx + j * w * 0.6 - 0.7, cy + e * d - 0.15, h0 + 0.6, cx + j * w * 0.6 + 0.7, cy + e * d + 0.15, h1 - 1.4, 'dark'); } if (s.chance(0.6)) { const z = max(-22, -1 - n * tall - 1.5); s.box(cx - 1, cy - 1, z, cx + 1, cy + 1, -1 - n * tall, 'glow'); } };
    if (twin) { const ax = s.chance(0.5), o = (ax ? s.hx : s.hz) / 2 + 2; for (const e of [-1, 1]) ax ? zig(e * o, 0, o - 3, 13) : zig(0, e * o, 13, o - 3); } else zig(0, 0, s.hx - s.int(1, 8), s.pick([14, s.hz - 2])); for (const [x, y] of quad4) if (s.chance(0.5)) { pillar(s, x, y, s.int(2, 5), m); }
  });
  A('hub', 'Thrusters', { tags: ['tech'] }, s => {
    const lay = s.int(0, 3), m = s.pick(['white', 'trim', 'body']), P = lay === 0 ? [[0, 0, 6]] : lay === 1 ? quad4.map(([x, y]) => [x * 9, y * 9, 3.5]) : lay === 2 ? [[s.hx - 6, 0, 4], [-s.hx + 6, 0, 4], [0, s.hz - 6, 4], [0, -s.hz + 6, 4]] : [[-10, 0, 4.5], [10, 0, 4.5]], slab = s.int(2, 4); skin(s, -1 - slab, -1, s.int(0, 2), m); if (s.chance(0.5)) s.box(-9, -9, -6 - slab, 9, 9, -1 - slab, 'dark');
    for (const [x, y, r] of P) { const h = -1 - slab, a = s.int(3, 5); plate(s, x, y, h - a, h, r, 'dark', undefined, false); plate(s, x, y, h - a - 3, h - a, r - 1.2, 'trim', undefined, false); plate(s, x, y, h - a - 5, h - a - 3, r + 0.6, m, undefined, false); const f = max(-22, h - a - 5 - s.int(3, 8)); s.deco(x - r * 0.6, y - r * 0.6, (f + h - a - 5) / 2, x + r * 0.6, y + r * 0.6, h - a - 4.6, 'glow'); s.deco(x - r * 0.3, y - r * 0.3, f, x + r * 0.3, y + r * 0.3, (f + h - a - 5) / 2, 'white'); }
    for (const e of [-1, 1]) for (let k = -3; k <= 3; k++) s.deco(k * 5 - 1, e * 15 - 0.2, -2.6, k * 5 + 1, e * 15 + 0.2, -1.8, 'glow');
  });
  A('hub', 'Clock belly', { tags: ['tech'] }, s => {
    skin(s, -2.5, -1, 1, 'trim'); const n = s.int(2, 5); let h = -2.5, x = 0, y = 0; for (let k = 0; k < n && h > -18; k++) {
      const R = half(k ? s.num(4, 9) : s.num(8, 13)), t = s.pick([1.5, 2, 3]), m = s.pick(['accent', 'alt', 'wood', 'body']), T = s.pick([8, 12]), z = h - s.num(1, 2.5) - t; s.box(x - 1, y - 1, z, x + 1, y + 1, h, 'dark'); plate(s, x, y, z, z + t, R, m); for (let j = 0; j < T; j++) { const an = (j + 0.5 * (k % 2)) / T * 2 * PI, u = x + cos(an) * (R + 0.4), v = y + sin(an) * (R + 0.4), w = 1.1; s.box(inX(s, u - w), inZ(s, v - w), z + 0.2, inX(s, u + w), inZ(s, v + w), z + t - 0.2, m); }
      h = z; const a = s.r() * 6; x = half(max(-8, min(8, cos(a) * 7))); y = half(max(-8, min(8, sin(a) * 7))); }
    if (s.chance(0.6)) { const l = s.int(4, 8), z = max(-22, h - l); s.box(x * 0 - 0.5, -0.5, z, 0.5, 0.5, -3, 'dark', thin); s.box(-3, -1, max(-22, z - 3), 3, 1, z, 'glow'); }
  });
  A('hub', 'Wire cube', { tags: ['tech', 'open'] }, s => {
    const n = s.int(1, 3), m = s.pick(['trim', 'accent', 'white', 'dark']), t = s.pick([1, 1.5, 2]); skin(s, -2, -1, 2, 'body');
    for (let k = 0; k < n; k++) { const w = s.hx - 2 - k * 6, d = min(14, s.hz - 2) - k * 4, h = -20 + k * 5, top = -2 - k * 1.5; if (d < 4) break; for (const [x, y] of quad4) s.box(x * w - t, y * d - t, h, x * w + t, y * d + t, top, m); for (const e of [-1, 1]) { s.box(-w + t, e * d - t, h, w - t, e * d + t, h + t * 1.4, m); s.box(e * w - t, -d + t, h, e * w + t, d - t, h + t * 1.4, m); } }
    const r = s.num(2, 4.5), c = -11, form = s.int(0, 2); if (form < 2) s.box(-r, -r, c - r, r, r, c + r, form ? 'glow' : 'accent'); else for (let k = 0; k < 5; k++) { const a = k * 1.3; s.box(cos(a) * 5 - 1.5, sin(a) * 5 - 1.5, -17 + k * 2.6, cos(a) * 5 + 1.5, sin(a) * 5 + 1.5, -15 + k * 2.6, k % 2 ? 'glow' : 'alt'); } chain(s, 0, 0, c + r, -2);
  });
  A('hub', 'Shoring', { tags: ['ruin', 'tech'] }, s => {
    const step = s.pick([7, 9]), low = -s.int(10, 20), ax = s.chance(0.5), W = ax ? s.hx - 2 : 13, D = ax ? 13 : s.hz - 2; skin(s, -2.5, -1, 0, 'wood');
    for (let x = -W; x <= W + 0.1; x += (2 * W) / round(2 * W / step)) for (const y of [-D, 0, D]) { const h = s.chance(0.75) ? low : low + s.int(3, 7); s.box(inX(s, x - 0.6), y - 0.6, h, inX(s, x + 0.6), y + 0.6, -2.5, 'wood', thin); }
    for (let h = -7; h > low; h -= 5) { for (const y of [-D, 0, D]) if (s.chance(0.75)) s.box(-W, y - 0.9, h - 0.8, W, y + 0.9, h, 'wood'); const x = s.num(-W + 3, W - 8), l = s.int(4, 9), y = s.pick([-D, 0]); s.box(x, y + 0.9, h - 0.8, x + l, y + D - 0.9, h, s.pick(['top', 'alt', 'wood'])); }
    s.box(-W + 2, -D + 2, low, s.num(0, W), D - 2, low + 1, 'stone'); for (let k = s.int(2, 6); k--;) { const x = s.num(-W, W - 3), y = s.num(-D, D - 3); s.box(x, y, low + 1, x + s.int(1, 3), y + s.int(1, 3), low + s.int(2, 4), s.pick(['accent', 'wood', 'stone'])); }
  });
  A('hub', 'Hanging gardens', { tags: ['garden', 'open'] }, s => {
    skin(s, -3, -1, 1, 'body'); const n = s.int(4, 8), tier = s.chance(0.5); for (let k = 0; k < n; k++) {
      const e = k % 4, far = e < 2 ? s.hx : s.hz, h = tier ? -5 - k * 2 : -s.int(5, 16), l = s.int(4, 9), d = s.int(3, 5), u = far - d - s.int(0, 6), v = s.int(-13 + l, 13 - l), g = e % 2 ? -1 : 1, X = e < 2 ? [g * u, v] : [v, g * u], w = e < 2 ? [d, l] : [l, d], x0 = inX(s, X[0] - w[0]), x1 = inX(s, X[0] + w[0]), y0 = inZ(s, X[1] - w[1]), y1 = inZ(s, X[1] + w[1]);
      s.box(x0, y0, h - 1.5, x1, y1, h, k % 2 ? 'wood' : 'stone'); s.box(x0 + 0.6, y0 + 0.6, h, x1 - 0.6, y1 - 0.6, h + 0.4, 'leaf'); for (const [x, y] of quad4) s.deco((x0 + x1) / 2 + x * (w[0] - 0.8) * 0.8 - 0.12, (y0 + y1) / 2 + y * (w[1] - 0.8) * 0.8 - 0.12, h, (x0 + x1) / 2 + x * (w[0] - 0.8) * 0.8 + 0.12, (y0 + y1) / 2 + y * (w[1] - 0.8) * 0.8 + 0.12, -3, 'trim');
      for (let j = s.int(2, 4); j--;) { const x = s.num(x0, x1 - 1.4), y = s.pick([y0 - 0.2, y1 - 0.6]); s.deco(x, y, max(-22, h - s.int(3, 7)), x + s.num(0.6, 1.4), y + 0.8, h - 0.2, 'leaf'); } if (s.chance(0.5)) s.deco(X[0] - 1, X[1] - 1, h + 0.4, X[0] + 1, X[1] + 1, h + s.num(1.5, 3), s.pick(['accent', 'leaf'])); }
    if (s.chance(0.6)) for (const [x, y] of quad4) if (s.chance(0.7)) { s.deco(x * 14 - 0.9, y * 14 - 0.9, 0, x * 14 + 0.9, y * 14 + 0.9, 1, 'wood'); s.deco(x * 14 - 0.6, y * 14 - 0.6, 1, x * 14 + 0.6, y * 14 + 0.6, s.num(1.8, 3), 'leaf'); }
  });
  A('hub', 'Bowl', { tags: ['temple', 'open'] }, s => {
    const R = min(s.hx, s.hz) - 1, n = s.int(3, 6), depth = s.int(9, 19), m = s.pick(['body', 'stone', 'white', 'alt']), stripe = s.pick([m, 'accent', 'trim']), ring = s.chance(0.5); let last = -1;
    for (let k = 0; k < n; k++) { const h = half(-1 - depth * (k + 1) / n), r = half(max(3, R * Math.sqrt(max(0, 1 - ((k + 0.4) / n) ** 2)))); plate(s, 0, 0, h, last, r, k % 2 ? stripe : m); last = h; } if (ring) plate(s, 0, 0, half(-depth * 0.4) - 0.5, half(-depth * 0.4) + 0.5, R + 1, 'accent');
    const tail = s.int(0, 2); if (tail) { s.box(-1.5, -1.5, max(-22, last - (tail > 1 ? 6 : 3)), 1.5, 1.5, last, tail > 1 ? 'glow' : 'trim'); }
    if (s.chance(0.5)) for (let k = 0; k < 8; k++) { const an = (k + 0.5) / 8 * 2 * PI, x = cos(an) * (R - 2), y = sin(an) * (R - 2); s.deco(x - 0.8, y - 0.8, -9 - s.int(0, 3), x + 0.8, y + 0.8, -3, 'glow'); }
  });
  A('hub', 'Moon gate', { tags: ['temple', 'open'] }, s => {
    const lay = s.int(0, 3), m = s.pick(['stone', 'white', 'accent', 'wood']), H = s.int(17, 22), full = s.chance(0.5), th = 1.8; // arches over the lanes, feet beside them
    const arch = (ax, at) => { const P = (u0, h0, u1, h1, k = m) => ax ? s.box(u0, at - th / 2, h0, u1, at + th / 2, h1, k) : s.box(at - th / 2, u0, h0, at + th / 2, u1, h1, k); for (const e of [-1, 1]) { P(e * 13.05, 0, e * 14.9, 10); P(e * 11.5, 9.05, e * 14.9, 13); P(e * 8.5, 12.5, e * 12.5, H - 2); P(e * 4.5, H - 4, e * 9, H); } P(-5, H - 2, 5, H + 1, full ? 'accent' : m); if (full) P(-1, H - 5, 1, H - 2, 'glow'); };
    if (lay === 0) arch(0, 14 * s.pick([1, -1])); if (lay === 1) { arch(0, 14); arch(0, -14); } if (lay === 2) { arch(1, 14); arch(1, -14); } if (lay === 3) { arch(1, 14); arch(0, 14); arch(1, -14); arch(0, -14); }
    let w = 14, h = -1; for (let k = s.int(2, 5); k--;) { const d = s.int(2, 4); plate(s, 0, 0, h - d, h, w, m === 'accent' ? 'body' : m, undefined, false); h -= d; w = max(3, w - s.int(2, 4)); }
  });
  A('hub', 'Canopy', { tags: ['temple', 'garden'] }, s => {
    const H = s.int(11, 15), m = s.pick(['wood', 'stone', 'white', 'trim']), kind = s.int(0, 3), r = s.pick(['accent', 'leaf', 'alt', 'body']); for (const [x, y] of quad4) { pillar(s, x, y, H, m); s.deco(x * 14 - 1.4, y * 14 - 1.4, 0, x * 14 + 1.4 - 0.4 * x, y * 14 + 1.4 - 0.4 * y, 0.8, 'trim'); }
    for (const e of [-1, 1]) { s.box(-15, e * 14 - 1, H, 15, e * 14 + 1, H + 1.4, m); s.box(e * 14 - 1, -13, H, e * 14 + 1, 13, H + 1.4, m); }
    if (kind === 0) for (let k = 0; k < 3; k++) { const o = 13 - k * 3.5, i = o - 4; for (const e of [-1, 1]) { s.box(-o, e * i, H + 1.4 + k * 1.6, o, e * o, H + 2.8 + k * 1.6, r); s.box(e * i, -i, H + 1.4 + k * 1.6, e * o, i, H + 2.8 + k * 1.6, r); } } // stepped roof round an open eye
    if (kind === 1) for (let k = -4; k <= 4; k++) s.box(k * 3 - 0.6, -13, H + 1.4, k * 3 + 0.6, 13, H + 2.2, 'wood'); if (kind === 1) for (let k = s.int(4, 9); k--;) { const x = s.num(-12, 8), y = s.num(-12, 8); s.deco(x, y, H + s.num(0.2, 1.2), x + s.int(2, 5), y + s.int(2, 5), H + 2.8, 'leaf'); }
    if (kind === 2) { plate(s, 0, 0, H + 1.4, H + 3, 13, r); plate(s, 0, 0, H + 3, H + 5, 9, r); s.box(-2, -2, H + 5, 2, 2, H + 8, 'glow'); } if (kind === 3) for (const [x, y] of quad4) if (s.chance(0.8)) s.box(x * 1, y * 1, H + 1.4, x * 13, y * 13, H + 2 + s.int(0, 3), r);
    let h = -1; for (let k = s.int(2, 4), w = 0; k--; w += s.int(2, 4)) { const d = s.int(1, 4); skin(s, h - d, h, min(12, w + 1), k % 2 ? 'body' : m === 'wood' ? 'stone' : m); h -= d; }
  });
  A('hub', 'Sail shade', { tags: ['open', 'garden'] }, s => {
    const n = s.int(2, 4), cl = ['accent', 'alt', 'white', 'leaf'], H = quad4.map(() => s.int(11, 19)); quad4.forEach(([x, y], k) => s.box(x * 14 - 0.5, y * 14 - 0.5, 0, x * 14 + 0.5, y * 14 + 0.5, H[k] + 1, 'wood', thin));
    quad4.slice(0, n).forEach(([x, y], k) => { const w = s.int(7, 12), c = s.pick(cl), h = H[k]; for (let i = 0; i < 4; i++) s.box(x * (14 - i * w / 4), y * (14 - w), max(9.5, h - i * 0.7) - 0.4, x * (14 - (i + 1) * w / 4), y * 14, max(9.5, h - i * 0.7), c, thin); });
    const ax = s.chance(0.5), k = s.int(2, 4); skin(s, -3, -1, 0, 'body'); for (let i = 0; i < k; i++) { const w = (ax ? s.hx : s.hz) - 3 - i * 5, d = 11 - i * 2.5, h = -3 - i * 3; if (w > 2 && d > 1) ax ? s.box(-w, -d, h - 3, w, d, h, i % 2 ? 'wood' : 'body') : s.box(-d, -w, h - 3, d, w, h, i % 2 ? 'wood' : 'body'); } for (const e of [-1, 1]) for (let i = -2; i < 3; i++) s.deco(ax ? i * 5 - 0.8 : e * 15 - 0.2, ax ? e * 15 - 0.2 : i * 5 - 0.8, -s.num(3, 6), ax ? i * 5 + 0.8 : e * 15 + 0.2, ax ? e * 15 + 0.2 : i * 5 + 0.8, -1, s.pick(cl));
  });
  A('hub', 'Crossed ribs', { tags: ['ruin', 'temple'] }, s => {
    const H = s.int(18, 22), m = s.pick(['stone', 'white', 'trim']), n = 5; for (const [x, y] of quad4) { const stop = s.chance(0.4) ? s.int(1, 4) : 9; for (let k = 0; k < n && k < stop; k++) { const t = k / n, u = 14 * (1 - t) + (k ? 0 : 0), h0 = k ? 9.05 + (H - 9) * (1 - (1 - t) ** 2) - 2.5 : 0, h1 = k ? 9 + (H - 9) * (1 - (1 - t - 1 / n) ** 2) : 12, w = k ? 1.6 : 1; s.box(x * u - w, y * u - w, h0, x * u + w, y * u + w, h1, m); if (k > 0 && s.chance(0.4)) s.deco(x * u - 0.2, y * u - 0.2, max(9, h0 - 4), x * u + 0.2, y * u + 0.2, h0, 'leaf'); } }
    if (s.chance(0.6)) { s.box(-3, -3, H - 1, 3, 3, H + 1, m); s.box(-1.2, -1.2, H - 5, 1.2, 1.2, H - 1, 'glow'); }
    const u = s.int(2, 3); skin(s, -1 - u, -1, 0, 'body'); for (let k = s.int(6, 12); k--;) { const a = s.chance(0.5), x = a ? s.num(-s.hx, s.hx - 6) : s.num(-15, 9), y = a ? s.num(-15, 9) : s.num(-s.hz, s.hz - 6), h = s.int(3, 13); s.box(x, y, -1 - u - h, x + s.int(3, 6), y + s.int(3, 6), -1 - u, s.pick(['stone', 'body', m])); }
  });
  A('hub', 'Hull', { tags: ['tech', 'open'] }, s => {
    const ax = s.chance(0.5), L = ax ? s.hx : s.hz, X = ax ? s.hz : s.hx, m = s.pick(['body', 'wood', 'white', 'trim']), n = s.int(3, 5), bow = s.pick([1, -1]), H = 15 / n, P = (u0, v0, h0, u1, v1, h1, k, o) => ax ? s.box(u0, v0, h0, u1, v1, h1, k, o) : s.box(v0, u0, h0, v1, u1, h1, k, o);
    for (let k = 0; k < n; k++) { const w = 15 - k * 13 / n, stern = L - k * 1.5, fore = L - k * 5; P(bow > 0 ? -stern : -fore, -w, -1 - (k + 1) * H, bow > 0 ? fore : stern, w, -1 - k * H, k === 1 ? 'accent' : m); } const o = X - 2; for (const e of [-1, 1]) P(-13, e * 15, -4, 13, e * o, -1, m);
    P(-L * 0.7, -0.8, -20, L * 0.7, 0.8, -1 - n * H, 'trim'); if (s.chance(0.6)) { P(-bow * (L - 1), -5, -14, -bow * (L - 2.5), 5, -12.5, 'dark'); P(-bow * (L - 1), -0.8, -18, -bow * (L - 2.5), 0.8, -8.5, 'dark'); } if (s.chance(0.6)) for (const e of [-1, 1]) for (let k = -3; k <= 3; k++) P(k * 6 - 0.9, e * 15 - 0.25, -3.4, k * 6 + 0.9, e * 15 + 0.25, -2, 'glow', deco);
    if (s.chance(0.5)) for (const e of [-1, 1]) for (const z of [-1, 1]) { s.box(e * 14 - 0.8, z * 14 - 0.8, 0, e * 14 + 0.8, z * 14 + 0.8, s.int(10, 22), m === 'white' ? 'accent' : 'white'); }
  });
  A('hub', 'Sleeping beast', { tags: ['rock', 'garden'] }, s => {
    const ax = s.chance(0.5), L = ax ? s.hx : s.hz, X = ax ? s.hz : s.hx, g = s.pick([1, -1]), hide = s.pick(['body', 'leaf', 'stone', 'alt']), shell = s.pick(['body', 'trim', 'accent']), kind = s.int(0, 2), P = (u0, v0, h0, u1, v1, h1, k, o) => ax ? s.box(u0, v0, h0, u1, v1, h1, k, o) : s.box(v0, u0, h0, v1, u1, h1, k, o);
    P(-L + 6, -14, -6, L - 6, 14, -1, shell); P(-L + 9, -11, -10, L - 9, 11, -6, hide); P(-L + 13, -7, -12, L - 13, 7, -10, 'white');
    const u = g * (L - 6), v = g * L, hw = s.int(4, 6); P(u - g * 2, -hw, -9.5, v, hw, -2, hide); for (const e of [-1, 1]) { P(v - g * 3.4, e * (hw - 0.1), -5.6, v - g * 1.4, e * (hw + 0.35), -3.6, 'white', deco); P(v - g * 2.9, e * (hw + 0.3), -5.2, v - g * 1.9, e * (hw + 0.5), -4.2, 'dark', deco); } P(v - g * 0.1, -hw + 0.8, -8.4, v - g * 3, hw - 0.8, -7.9, 'dark', deco); // head, eyes, mouth
    if (kind === 0) for (const [x, y] of quad4) { P(x * (L - 14) - 3, y * 11, -12, x * (L - 14) + 3, y * 15, -7, hide); P(x * (L - 14) - 4, y * 13, -14, x * (L - 14) + 4, y * min(X, 22), -11.5, hide); } // paddles
    if (kind === 1) for (const [x, y] of quad4) { P(x * (L - 13) - 3, y * 8 - 3, -s.int(17, 22), x * (L - 13) + 3, y * 8 + 3, -9, hide); } if (kind === 2) { for (let k = 0; k < 4; k++) for (const e of [-1, 1]) P(-9 + k * 6, e * (9 + (k % 2)), -12 - s.int(4, 9), -7 + k * 6, e * (7 + (k % 2)), -10, hide); }
    P(-u, -1.5, -7, -v, 1.5, -4, hide); for (let k = s.int(3, 7); k--;) { const x = s.num(-L + 8, L - 12), e = s.pick([-1, 1]); P(x, e * 14, -4.6, x + s.int(2, 4), e * 14.6, -2, s.pick(['accent', 'alt']), deco); }
  });
  A('hub', 'Mushroom stem', { tags: ['garden'] }, s => {
    const cap = s.pick(['accent', 'alt', 'leaf']), n = s.pick([8, 12, 16]), R = min(s.hx, s.hz) - 1, r = s.num(3, 6), ring = s.chance(0.6); skin(s, -3.5, -1, 0, cap); for (const [x, y] of quad4) s.box(x * 15, y * 15, -3.5, x * 19, y * 19, -1.5, cap);
    for (let k = 0; k < n; k++) { const an = k / n * 2 * PI, a = abs(cos(an)) > 0.71; const x0 = cos(an) * r, y0 = sin(an) * r; for (let j = 0; j < 2; j++) { const q0 = r + (R - r) * j / 2, q1 = r + (R - r) * (j + 1) / 2, x1 = cos(an) * q1, y1 = sin(an) * q1, u = cos(an) * q0, v = sin(an) * q0; s.deco(min(u, x1) - 0.4, min(v, y1) - 0.4, -6 + j, max(u, x1) + 0.4, max(v, y1) + 0.4, -3.5, 'white'); if (abs(sin(2 * an)) > 0.2 && j) break; } }
    plate(s, 0, 0, -15, -3.5, r, 'white'); plate(s, 0, 0, -22, -15, r + s.num(-1.5, 2.5), 'white'); if (ring) plate(s, 0, 0, -10, -9, r + 3, 'white'); for (let k = s.int(1, 4); k--;) { const an = s.r() * 6, h = -s.int(12, 19), q = r + s.num(3, 7); s.box(cos(an) * q - 0.7, sin(an) * q - 0.7, max(-22, h - 6), cos(an) * q + 0.7, sin(an) * q + 0.7, h, 'white'); s.box(cos(an) * q - 2.4, sin(an) * q - 2.4, h, cos(an) * q + 2.4, sin(an) * q + 2.4, h + 1.4, cap); }
  });
  A('hub', 'Strata', { tags: ['rock', 'open'] }, s => {
    const n = s.int(4, 8), ms = s.pick([['body', 'alt', 'stone'], ['stone', 'accent', 'body'], ['alt', 'trim'], ['body', 'top', 'trim']]), slip = s.num(0, 6), gap = s.chance(0.35) ? 1.5 : 0; let h = -1, w = s.hx, d = s.chance(0.5) ? 15 : s.hz; for (let k = 0; k < n && h > -20; k++) { const t = min(h + 22, s.num(1.5, 4.5)), x = k ? s.num(-slip, slip) : 0, y = k ? s.num(-slip, slip) : 0; s.box(inX(s, x - w), inZ(s, y - d), h - t, inX(s, x + w), inZ(s, y + d), h, ms[k % ms.length]); if (gap && k < n - 1) s.box(x - 3, y - 3, h - t - gap, x + 3, y + 3, h - t, 'glow'); h -= t + gap; w = max(4, w - s.num(0, 6)); d = max(4, d - s.num(0, 5)); }
    for (const e of [-1, 1]) s.box(-13, e * 15, -s.int(2, 5), 13, e * (s.hz - s.int(0, 2)), -1, ms[0]);
  });
  A('hub', 'Drill', { tags: ['tech', 'rock'] }, s => {
    const n = s.int(5, 9), tw = s.num(0.4, 1.4) * s.pick([1, -1]), off = s.num(1, 4), m = s.pick([['trim', 'white'], ['body', 'accent'], ['stone', 'body'], ['dark', 'accent']]), W = s.int(11, 16), H = 20 / n; skin(s, -2.5, -1, 1, m[0]);
    for (let k = 0; k < n; k++) { const t = 1 - k / n, w = max(1.2, W * t), q = max(1.2, w * (k % 2 ? 0.62 : 1)), p = k % 2 ? w : max(1.2, w * 0.62), a = k * tw, x = cos(a) * off * t, y = sin(a) * off * t; s.box(x - p, y - q, -2.5 - (k + 1) * H * 0.97, x + p, y + q, -2.5 - k * H * 0.97, m[k % 2]); }
    if (s.chance(0.5)) { const z = -s.int(6, 10); for (const [x, y] of quad4) s.box(x * 11 - 1.2, y * 11 - 1.2, z, x * 11 + 1.2, y * 11 + 1.2, -2.5, 'trim'); for (const e of [-1, 1]) { s.box(-12, e * 11 - 0.9, z - 1.5, 12, e * 11 + 0.9, z, 'trim'); s.box(e * 11 - 0.9, -10, z - 1.5, e * 11 + 0.9, 10, z, 'trim'); } }
  });
  A('hub', 'Shattered', { tags: ['ruin', 'rock'] }, s => {
    const u = s.int(2, 4), ms = ['body', 'stone', 'trim']; skin(s, -1 - u, -1, 0, 'body'); s.box(-9, -9, -1 - u - 1.5, 9, 9, -1 - u, 'glow'); const n = s.int(8, 16), pull = s.num(0.6, 1.3);
    for (let k = 0; k < n; k++) { const an = k * 2.4, r = Math.sqrt(k / n) * 17, x = cos(an) * r, y = sin(an) * r, w = s.num(1.6, 4.6) * (1 - k / n * 0.3), l = s.num(2, 7), h = -4 - u - (1 - k / n) * 10 * pull + s.num(-2, 2); s.box(inX(s, x - w), inZ(s, y - w * s.num(0.7, 1.2)), max(-22, h - l), inX(s, x + w), inZ(s, y + w), min(-3 - u, h), s.pick(ms)); }
    for (let k = s.int(6, 14); k--;) { const x = s.num(-s.hx + 1, s.hx - 1), y = s.num(-14, 14), h = -s.num(5, 18); s.deco(x - 0.5, y - 0.5, h, x + 0.5, y + 0.6, h + 1, s.pick(ms)); } for (const [x, y] of quad4) if (s.chance(0.55)) s.box(x * 14 - 0.9, y * 14 - 0.9, 0, x * 14 + 0.9, y * 14 + 0.9, s.num(1, 8), 'stone');
  });
  A('hub', 'Lantern belly', { tags: ['temple', 'open'] }, s => {
    skin(s, -2.5, -1, 1, 'wood'); const lay = s.int(0, 2), n = s.int(5, 9), c = s.pick(['glow', 'accent', 'glass']); for (let k = 0; k < n; k++) { const an = lay === 0 ? k / n * 2 * PI : k * 2.4, r = lay === 0 ? 11 : lay === 1 ? 4 + k * 1.3 : 0, ax = k % 2, x = lay === 2 ? (ax ? 0 : (k - n / 2) * 5) : cos(an) * r, y = lay === 2 ? (ax ? (k - n / 2) * 5 : 0) : sin(an) * r, w = s.num(1.6, 3), h = lay === 0 ? -7 - (k % 2) * 5 : lay === 1 ? -17 + k * 1.4 : -s.int(6, 15), t = s.num(3, 5); if (abs(x) + w > s.hx || abs(y) + w > s.hz) continue; s.box(x - w, y - w, max(-22, h - t), x + w, y + w, h, k % 3 ? c : 'accent'); s.box(x - w - 0.5, y - w - 0.5, h, x + w + 0.5, y + w + 0.5, h + 0.7, 'trim'); s.deco(x - w - 0.3, y - w - 0.3, max(-22, h - t - 0.5), x + w + 0.3, y + w + 0.3, max(-21.5, h - t), 'trim'); s.deco(x - 0.15, y - 0.15, h + 0.7, x + 0.15, y + 0.15, -2.5, 'dark'); }
    for (const [x, y] of quad4) if (s.chance(0.8)) { s.box(x * 14 - 0.4, y * 14 - 0.4, 0, x * 14 + 0.4, y * 14 + 0.4, 6, 'wood', thin); s.deco(x * 14 - 1, y * 14 - 1, 4, x * 14 + 1, y * 14 + 1, 6, 'glow'); s.deco(x * 14 - 1.3 + 0.2 * x, y * 14 - 1.3 + 0.2 * y, 6, x * 14 + 1.3 - 0.2 * x, y * 14 + 1.3 - 0.2 * y, 6.6, 'trim'); }
  });
  A('hub', 'Upside-down city', { tags: ['tech'] }, s => {
    const st = s.pick([8, 9, 10]), law = s.int(0, 2), cols = s.pick([['body', 'alt', 'trim'], ['white', 'stone', 'body'], ['dark', 'trim', 'body']]); skin(s, -2.5, -1, 0, 'dark');
    for (let x = -floor(s.hx / st) * st; x <= s.hx; x += st) for (let y = -floor(s.hz / st) * st; y <= s.hz; y += st) { if ((abs(x) > 13 && abs(y) > 13) || abs(x) + 3 > s.hx || abs(y) + 3 > s.hz || s.chance(0.12)) continue; const l = law === 0 ? 17 - Math.hypot(x, y) * 0.6 + s.num(-3, 3) : law === 1 ? s.num(4, 18) : 5 + ((abs(x) / st + abs(y) / st) % 2) * 10 + s.num(0, 3), w = st * s.num(0.28, 0.42), d = st * s.num(0.28, 0.42), z = max(-21, -2.5 - max(3, l)), m = s.pick(cols); s.box(x - w, y - d, z, x + w, y + d, -2.5, m); if (l > 9 && z > -19) s.box(x - w * 0.6, y - d * 0.6, z - 2.5, x + w * 0.6, y + d * 0.6, z, m); for (let k = 0; k < 2; k++) { const e = s.pick([-1, 1]), h = s.num(z + 1, -5); s.chance(0.5) ? s.deco(x - w * 0.7, y + e * d - 0.1, h, x + w * 0.7, y + e * d + 0.1, h + 0.9, 'glow') : s.deco(x + e * w - 0.1, y - d * 0.7, h, x + e * w + 0.1, y + d * 0.7, h + 0.9, 'glow'); } }
  });
  A('hub', 'Spillway', { tags: ['garden', 'open'] }, s => {
    skin(s, -4, -1, 1, 'stone'); for (const [x, y] of quad4) if (s.chance(0.85)) { const h = -s.int(3, 9), w = s.int(5, min(s.hx, s.hz) - 15 > 6 ? 8 : 6), X = min(s.hx, 15 + w), Y = min(s.hz, 15 + w); s.box(x * 13, y * 13, h - 2, x * X, y * Y, h, 'stone'); s.deco(x * 14, y * 14, h, x * (X - 1), y * (Y - 1), h + 0.3, 'glass'); if (s.chance(0.5)) s.deco(x * (X - 0.1), y * 15.5, -22, x * (X - 1), y * (Y - 1.5), h + 0.2, 'glass'); else s.deco(x * 15.5, y * (Y - 0.1), -22, x * (X - 1.5), y * (Y - 1), h + 0.2, 'glass'); s.deco(x * 13.6, y * 15, h, x * 14.6, y * 16.4, -1.2, 'glass'); }
    const c = s.int(0, 2); if (c === 0) { for (let k = 0; k < 4; k++) s.box(-11 + k * 2.5, -11 + k * 2.5, -4 - (k + 1) * 4, 11 - k * 2.5, 11 - k * 2.5, -4 - k * 4, k % 2 ? 'body' : 'stone'); } if (c === 1) { s.box(-12, -3, -9, 12, 3, -4, 'body'); s.box(-3, -12, -9, 3, 12, -4, 'body'); s.deco(-2, -2, -22, 2, 2, -9, 'glass'); } if (c === 2) for (const e of [-1, 1]) { s.box(e * 6, -10, -13, e * 11, 10, -4, 'stone'); s.deco(e * 7, 10, -20, e * 10, 10.6, -5, 'glass'); }
    for (const [x, y] of quad4) if (s.chance(0.5)) s.deco(x * 14 - 0.8, y * 14 - 0.8, 0, x * 14 + 0.8, y * 14 + 0.8, s.num(0.8, 2), 'leaf');
  });
  A('hub', 'Viaduct', { tags: ['ruin', 'open'] }, s => {
    const ax = s.chance(0.5), L = ax ? s.hx : s.hz, m = s.pick(['stone', 'body', 'white']), n = s.int(2, 4), st = 2 * (L - 2) / n, low = -s.int(14, 22), both = s.chance(0.4), P = (u0, v0, h0, u1, v1, h1, k, o, t = ax) => t ? s.box(u0, v0, h0, u1, v1, h1, k, o) : s.box(v0, u0, h0, v1, u1, h1, k, o); skin(s, -3, -1, 0, m);
    for (let k = 0; k <= n; k++) { const u = -L + 2 + k * st; P(max(-L, u - 1.8), -12, k % 2 || !s.chance(0.3) ? low : low + 5, min(L, u + 1.8), 12, -3, m); P(max(-L, u - 2.4), -12.6, -9, min(L, u + 2.4), 12.6, -8, 'trim'); if (k < n) { P(u + 1.8, -11, -5, u + st - 1.8, 11, -3, m); for (const e of [0, 1]) P(e ? u + st - 4.2 : u + 1.8, -11.5, -7.5, e ? u + st - 1.8 : u + 4.2, 11.5, -5, m); } }
    if (both) { const X = ax ? s.hz : s.hx; for (const e of [-1, 1]) P(e * (X - 3), -10, low + 3, e * X, 10, -3, m, undefined, !ax); }
  });
  A('hub', 'Landing legs', { tags: ['tech', 'open'] }, s => {
    const m = s.pick(['white', 'trim', 'accent']), n = s.int(3, 5), belly = s.int(0, 2), diag = s.chance(0.5); skin(s, -4, -1, 1, 'body'); if (belly === 0) { plate(s, 0, 0, -10, -4, 9, 'body'); plate(s, 0, 0, -12, -10, 6, 'glow'); } if (belly === 1) { s.box(-8, -8, -8, 8, 8, -4, 'dark'); s.box(-3, -3, -13, 3, 3, -8, 'trim'); } if (belly === 2) { plate(s, 0, 0, -6, -4, 12, 'accent'); s.box(-5, -5, -16, 5, 5, -6, 'body'); }
    for (const [i, j] of diag ? quad4 : [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const e = diag ? min(s.hx, s.hz) - 2.5 : (i ? s.hx : s.hz) - 2.5; for (let k = 0; k < n; k++) { const u = 9 + (e - 9) * (k + 0.5) / n, h = -4 - 15 * k / n; s.box(i * u - 1.6, j * u - 1.6, h - 15 / n - 1, i * u + 1.6, j * u + 1.6, h, m); } s.box(i * e - 2.5, j * e - 2.5, -22, i * e + 2.5, j * e + 2.5, -20, 'dark'); s.deco(i * e - 0.8, j * e - 0.8, -20, i * e + 0.8, j * e + 0.8, -18.5, 'glow'); }
  });
  A('hub', 'Moored balloons', { tags: ['open'] }, s => {
    const cols = ['accent', 'alt', 'white', 'leaf', 'body']; for (const [x, y] of quad4) { if (s.chance(0.2)) continue; const R = half(s.num(3, 5.5)), h = 9.5 + s.int(0, max(0, floor(s.top - 11 - R * 2))), a = x * s.num(12, 15), b = y * s.num(12, 15), c = s.pick(cols), d = s.pick(cols); s.deco(x * 14 - 0.2, y * 14 - 0.2, 0, x * 14 + 0.2, y * 14 + 0.2, h, 'wood'); s.box(x * 14 - 0.9, y * 14 - 0.9, 0, x * 14 + 0.9, y * 14 + 0.9, 1, 'trim'); const w = half(R * 0.6), g = (p, q, u, v, k) => s.box(inX(s, a - p), inZ(s, b - q), u, inX(s, a + p), inZ(s, b + q), v, k, thin); g(w, w, h, h + 1.5, d); g(R, R, h + 1.5, h + R, c); g(R, R, h + R, h + R + 1.5, d); g(R, R, h + R + 1.5, h + R * 2 - 0.5, c); g(w, w, h + R * 2 - 0.5, h + R * 2 + 0.7, d); }
    skin(s, -2.5, -1, 0, 'wood'); const k = s.int(0, 2); if (k === 0) { plate(s, 0, 0, -8, -2.5, 10, 'body'); plate(s, 0, 0, -12, -8, 6, 'alt'); } if (k === 1) for (const [x, y] of quad4) { s.box(x * 8 - 3, y * 8 - 3, -7, x * 8 + 3, y * 8 + 3, -2.5, s.pick(cols)); s.box(x * 8 - 1.5, y * 8 - 1.5, -s.int(9, 14), x * 8 + 1.5, y * 8 + 1.5, -7, 'stone'); } if (k === 2) for (let i = -2; i < 3; i++) s.box(i * 5 - 1.5, -13, -4 - abs(i) * 2 - 4, i * 5 + 1.5, 13, -2.5, i % 2 ? 'wood' : 'body');
  });
  A('hub', 'Obelisks', { tags: ['ruin', 'temple'] }, s => {
    const m = s.pick(['stone', 'dark', 'white', 'body']), n = s.int(0, 2); for (const [x, y] of quad4) { if (s.chance(0.15)) continue; const h = s.int(6, 20); pillar(s, x, y, h, m, 1.9); if (h > 9 && s.chance(0.6)) { s.box(x * 14 - 1.6, y * 14 - 1.6, h + 1, x * 14 + 1.6, y * 14 + 1.6, h + 3.5, 'glow'); } else s.deco(x * 14 - 0.6, y * 14 - 0.6, h, x * 14 + 0.6, y * 14 + 0.6, h + 1.2, 'glow'); for (let k = 2; k < h - 1; k += 2.5) s.deco(x * 13 - 0.1, y * 14 - 0.4, k, x * 13 + 0.1, y * 14 + 0.4, k + 1.2, 'glow'); }
    if (n === 0) for (let k = 0; k < 4; k++) s.box(-14 + k * 1.5, -14 + k * 1.5, -1 - (k + 1) * 4.5, 14 - k * 1.5, 14 - k * 1.5, -1 - k * 4.5 - (k ? 1.2 : 0), k % 2 ? 'body' : m); if (n === 1) { skin(s, -5, -1, 1, m); for (const [x, y] of quad4) { const h = -s.int(12, 22); s.box(x * 9 - 3, y * 9 - 3, h, x * 9 + 3, y * 9 + 3, -5, m); s.box(x * 9 - 3.4, y * 9 - 3.4, h + 2, x * 9 + 3.4, y * 9 + 3.4, h + 3, 'accent'); } } if (n === 2) { skin(s, -3, -1, 0, m); s.box(-6, -6, -22, 6, 6, -3, m); for (let k = 0; k < 4; k++) s.box(-6.4, -6.4, -7 - k * 4, 6.4, 6.4, -6 - k * 4, 'glow'); }
    if (n) s.box(-3, -3, -8, 3, 3, -3, 'body');
  });
  A('hub', 'Honeycomb belly', { tags: ['garden', 'tech'] }, s => {
    const c = s.pick([['accent', 'glow'], ['alt', 'glass'], ['wood', 'accent']]), W = 9, law = s.int(0, 2); skin(s, -2.5, -1, 0, c[0]); for (let i = -2; i <= 2; i++) for (let j = -3; j <= 3; j++) { const x = i * W + (j % 2 ? W / 2 : 0), y = j * 7.5; if ((abs(x) > 14 && abs(y) > 14) || abs(x) + 3.6 > s.hx || abs(y) + 3.4 > s.hz) continue; const l = [15 - Math.hypot(x, y) * 0.5, s.num(3, 16), 6 + (i + j + 9) % 3 * 4][law]; if (l < 2.5) continue; const z = -2.5 - l; s.box(x - 3.6, y - 2, z, x + 3.6, y + 2, -2.5, c[0]); s.box(x - 2, y - 3.4, z, x + 2, y + 3.4, -2.5, c[0]); s.deco(x - 1.7, y - 1.7, z - 0.25, x + 1.7, y + 1.7, z + 0.1, s.chance(0.7) ? c[1] : 'dark'); if (s.chance(0.25)) s.deco(x - 0.6, y - 0.6, max(-22, z - s.int(2, 5)), x + 0.6, y + 0.6, z - 0.25, c[1]); }
  });
  A('hub', 'Halo', { tags: ['tech', 'temple', 'open'] }, s => {
    const up = s.chance(0.6), n = s.int(1, 3), m = s.pick(['accent', 'white', 'trim', 'glow']); const ring = (R, h, t, w, k, o) => { const p = half(R * 0.45), q = half(R * 0.72); for (const e of [-1, 1]) { s.box(-p, e * (R - w), h, p, e * R, h + t, k, o); s.box(e * (R - w), -p, h, e * R, p, h + t, k, o); for (const g of [-1, 1]) { s.box(e * (p - 0.5), g * (q + 0.5 - w * 0.2), h, e * (q + 1), g * (R - w * 0.4), h + t, k, o); s.box(e * (q + 0.5 - w * 0.2), g * (p - 0.5), h, e * (R - w * 0.4), g * (q + 1), h + t, k, o); } } };
    if (up) { const h = s.int(12, 17); for (let k = 0; k < s.int(1, 2); k++) ring(15 - k * 5, h + k * 3, 1.5, 2.5, k ? 'glow' : m); if (s.chance(0.6)) for (const [x, y] of quad4) s.deco(x * 13.8 - 0.25, y * 13.8 - 0.25, 0, x * 13.8 + 0.25, y * 13.8 + 0.25, h + 1, 'trim'); if (s.chance(0.5)) s.hoop(0, 0, h, 'h', 4); }
    skin(s, -2.5, -1, 1, 'body'); const R = min(s.hx, s.hz) - 0.5; for (let k = 0; k < n + (up ? 0 : 1); k++) ring(R - k * 5, -6 - k * 4.5, 2, 3, k % 2 ? 'glow' : m); s.box(-3, -3, -6 - n * 4.5, 3, 3, -2.5, 'body'); if (s.chance(0.6)) s.box(-5, -5, max(-22, -8 - n * 4.5), 5, 5, -6 - n * 4.5, 'glow'); else plate(s, 0, 0, -10, -8, 8, 'trim');
  });
  A('hub', 'Boughs', { tags: ['garden'] }, s => {
    const H = quad4.map(() => s.chance(0.75) ? s.int(10, 14) : 0); quad4.forEach(([x, y], k) => { const h = H[k]; if (!h) return; s.box(x * 14 - 0.95, y * 14 - 0.95, 0, x * 14 + 0.95, y * 14 + 0.95, h, 'wood', thin); const w = s.int(5, 8), a = x * (13 + s.int(-3, 2)), b = y * (13 + s.int(-3, 2)); s.box(inX(s, a - w), inZ(s, b - w), h, inX(s, a + w), inZ(s, b + w), h + 2.5, 'leaf', thin); s.box(inX(s, a - w + 2), inZ(s, b - w + 2), h + 2.5, inX(s, a + w - 2), inZ(s, b + w - 2), h + 5, s.chance(0.3) ? 'accent' : 'leaf', thin); for (let j = s.int(1, 4); j--;) { const u = a + s.num(-w, w) * 0.8, v = b + s.num(-w, w) * 0.8; s.deco(inX(s, u - 0.2), inZ(s, v - 0.2), max(9.2, h - s.int(1, 4)), inX(s, u + 0.2), inZ(s, v + 0.2), h, 'leaf'); } });
    const d = s.int(3, 6), kind = s.int(0, 1); skin(s, -1 - d, -1, 0, 'body'); if (kind) { let h = -1 - d, w = 12; while (w > 3 && h > -20) { const l = s.int(2, 4); s.box(-w, -w * 0.8, h - l, w, w * 0.8, h, 'body'); h -= l; w -= s.int(2, 4); } } for (const [x, y] of quad4) for (let k = s.int(1, 3); k--;) { const u = x * s.num(5, 14), v = y * s.num(5, 14), l = s.int(4, 21 - d - 1); s.box(u - 0.9, v - 0.9, -1 - d - l, u + 0.9, v + 0.9, -1 - d, 'wood'); s.box(u - 0.5 + x, v - 0.5, max(-22, -d - l - 4), u + 0.5 + x, v + 0.5, -d - l + 1, 'wood'); }
  });
  A('hub', 'Giant palm', { tags: ['temple', 'ruin'] }, s => {
    const ax = s.chance(0.5), g = s.pick([1, -1]), z = s.pick([1, -1]), m = s.pick(['stone', 'body', 'white', 'alt']), L = ax ? s.hx : s.hz, X = ax ? s.hz : s.hx, P = (u0, v0, h0, u1, v1, h1, k = m, o) => ax ? s.box(u0, v0, h0, u1, v1, h1, k, o) : s.box(v0, u0, h0, v1, u1, h1, k, o); // a stone hand holds the island up
    P(-9, -12, -8, 9, 12, -4); s.box(-13, -13, -4, 13, 13, -1, 'body'); P(-g * 4, -6, -22, g * 9, 6, -8); P(-g * 5, -7, -17, g * 10, 7, -15, s.pick(['accent', 'glow', 'trim']));
    for (let k = 0; k < 4; k++) { const v = -11 + k * 6, l = [L - 4, L - 1, L - 2, L - 5][k]; P(-g * 9, v, -7, -g * l, v + 4.4, -3.5); P(-g * (l - 4), v + 0.2, -3.5, -g * l, v + 4.2, -1.2); if (s.chance(0.85)) P(-g * (l + 0.2), v + 1, -3, -g * (l - 0.2), v + 3.4, -1.6, 'white', deco); }
    P(0, z * 12, -7, g * 5, z * min(X - 1, 20), -3.5); P(0.5 * g, z * (min(X - 1, 20) - 4), -3.5, g * 4.5, z * min(X - 1, 20), -1.2); skin(s, -1.2, -1, 0.5, 'trim');
  });
}
