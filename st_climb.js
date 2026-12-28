// Corner stages about going up and down by skill: ledges, kicks, shafts, spirals, drops.
{
  const A = World.add, V = 46, E4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), half = v => Math.round(v * 2) / 2, low2 = v => Math.floor(v * 2) / 2, mod = (a, n) => ((a % n) + n) % n;
  // How high to build, given the air there is; and how high one ledge sits above the last
  const goal = (s, k = 1) => Math.floor(s.top * s.num(s.top > 30 ? 0.42 : 0.62, 0.84) * k), rise = s => half(s.num(2.8, 3.6) + s.hard);

  // ---------- shared pieces ----------
  // The same toolkit turned and mirrored about a point, so one grammar can face any way
  function turn(s, ox, oy, rot = 0, flip = false) {
    rot &= 3; const [p, q, m, n] = [[1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0]][rot], k = flip ? -1 : 1, odd = rot & 1;
    const X = (u, v) => ox + p * u * k + q * v, Y = (u, v) => oy + m * u * k + n * v, dir = d => [p * d[0] * k + q * d[1], m * d[0] * k + n * d[1]], swap = ax => ax === 'h' || !odd ? ax : ax === 'a' ? 'b' : 'a';
    const T = {
      X, Y, box: (u0, v0, h0, u1, v1, h1, m2, o) => s.box(X(u0, v0), Y(u0, v0), h0, X(u1, v1), Y(u1, v1), h1, m2, o), deco: (u0, v0, h0, u1, v1, h1, m2) => s.deco(X(u0, v0), Y(u0, v0), h0, X(u1, v1), Y(u1, v1), h1, m2),
      ramp(ax, p0, h0, p1, h1, q0, q1, m2, o) { const c = ax === 'a' ? [p0, q0, p1, q1] : [q0, p0, q1, p1], x0 = X(c[0], c[1]), y0 = Y(c[0], c[1]), x1 = X(c[2], c[3]), y1 = Y(c[2], c[3]); swap(ax) === 'a' ? s.ramp('a', x0, h0, x1, h1, y0, y1, m2, o) : s.ramp('b', y0, h0, y1, h1, x0, x1, m2, o); },
      kicker: (u, v, h, d, size, pow) => s.kicker(X(u, v), Y(u, v), h, dir(d), size, pow), boost: (u0, v0, u1, v1, h, d, pow) => s.boost(X(u0, v0), Y(u0, v0), X(u1, v1), Y(u1, v1), h, dir(d), pow),
      hoop: (u, v, h, ax, size) => s.hoop(X(u, v), Y(u, v), h, swap(ax), size), wind(u0, v0, h0, u1, v1, h1, w) { const d = dir(w), a = [X(u0, v0), X(u1, v1)], b = [Y(u0, v0), Y(u1, v1)]; s.wind(Math.min(...a), Math.min(...b), h0, Math.max(...a), Math.max(...b), h1, [d[0], d[1], w[2]]); },
      tree: (u, v, h, k2) => s.tree(X(u, v), Y(u, v), h, k2), crown: (u, v, h, w) => crown(s, X(u, v), Y(u, v), h, w), floor: (u0, v0, u1, v1, hole) => { const a = [X(u0, v0), X(u1, v1)], b = [Y(u0, v0), Y(u1, v1)]; base(s, Math.min(...a), Math.min(...b), Math.max(...a), Math.max(...b), hole); }
    }; return T;
  }
  // A spot, a facing and a mirror for something U long and W wide
  function seat(s, U, W, floor = true, far = 9) {
    const rot = s.int(0, 3), flip = s.chance(0.5), ea = (rot & 1 ? W : U) / 2, eb = (rot & 1 ? U : W) / 2, at = e => low2(e + s.num(0, Math.max(0, Math.min(far, V - 2 * e))));
    const cx = at(ea), cy = at(eb), T = turn(s, cx, cy, rot, flip); if (floor) base(s, cx - ea, cy - eb, cx + ea, cy + eb); return Object.assign(T, { cx, cy, ea, eb });
  }
  // Slab with a rectangular hole
  function holed(s, x0, y0, x1, y1, a0, b0, a1, b1, h0, h1, m) { s.box(x0, y0, h0, x1, b0, h1, m); s.box(x0, b1, h0, x1, y1, h1, m); s.box(x0, b0, h0, a0, b1, h1, m); s.box(a1, b0, h0, x1, b1, h1, m); }
  // Floor at h = 0 and a way onto it from the island
  function base(s, x0, y0, x1, y1, hole) {
    hole ? holed(s, x0, y0, x1, y1, ...hole, -1, 0, 'top') : s.box(x0, y0, -1, x1, y1, 0, 'top');
    if (!hole) keel(s, x0, y0, x1, y1);
    const w = s.int(4, 6), k = s.int(0, 3); if (x0 < 0.5 && y0 < s.edgeB - 3) return; if (y0 < 0.5 && x0 < s.edgeA - 3) return;
    if (k === 0 && x0 < 9 && y0 < 9) { s.box(0, 0, -1, x1, y0, 0, 'top'); s.box(0, y0, -1, x0, y1, 0, 'top'); return; }
    if (k === 1) { const n = Math.max(1, Math.round(Math.hypot(x0, y0) / 6)); for (let m = 0; m < n; m++) { const t = (m + 0.5) / n, x = half(x0 * t + 2), y = half(y0 * t + 2); s.box(x - 2, y - 2, -s.int(2, 6), x + 2, y + 2, m & 1 ? 0.5 : 0, 'alt'); } return; }
    const leg = (X0, Y0, X1, put) => { const m = half(s.num(X0 + w / 2, Math.max(X0 + w / 2, Math.min(X1 - w / 2, X0 + 12)))); put(0, 0, m + w / 2, w); if (Y0 > w) put(m - w / 2, w, m + w / 2, Y0); };
    k === 2 ? leg(x0, y0, x1, (a, b, c, d) => s.box(a, b, -1, c, d, 0, 'top')) : leg(y0, x0, y1, (a, b, c, d) => s.box(b, a, -1, d, c, 0, 'top'));
  }
  // What hangs under a floor
  function keel(s, x0, y0, x1, y1, t = -1) {
    const k = s.int(0, 5), w = x1 - x0, d = y1 - y0, b = s.bottom; if (w < 5 || d < 5) return;
    if (k === 1) s.box(x0 + 1, y0 + 1, t - s.int(2, 6), x1 - 1, y1 - 1, t, 'body');
    if (k === 2) { let i = 1, h = t; for (let m = s.int(2, 4); m-- && Math.min(w, d) - 2 * i > 3;) { const e = Math.max(b, h - s.int(2, 4)); if (e >= h) break; s.box(x0 + i, y0 + i, e, x1 - i, y1 - i, h, m & 1 ? 'body' : 'trim'); h = e; i += s.int(1, 3); } }
    if (k === 3) for (const [x, y] of [[x0 + 1, y0 + 1], [x1 - 3, y0 + 1], [x0 + 1, y1 - 3], [x1 - 3, y1 - 3]]) s.box(x, y, -s.int(8, 14), x + 2, y + 2, t, 'body');
    if (k === 4) for (let m = s.int(3, 5); m--;) { const q = s.int(3, Math.min(7, w - 2, d - 2)), x = s.int(x0 + 1 | 0, x1 - q - 1), y = s.int(y0 + 1 | 0, y1 - q - 1); s.box(x, y, t - s.int(2, 11) - m * 0.2, x + q, y + q, t, 'body'); }
    if (k === 5) { s.box(x0 + w * 0.2, y0 + 0.5, t - 2, x0 + w * 0.35, y1 - 0.5, t, 'trim'); s.box(x0 + w * 0.65, y0 + 0.5, t - 2, x0 + w * 0.8, y1 - 0.5, t, 'trim'); }
  }
  // What tops a thing: x, y the middle of its roof, h the roof, w how wide it is
  function crown(s, x, y, h, w) {
    const room = s.top - h, k = s.int(0, 8);
    if (k === 0 && room > 7) s.tree(x + w * s.num(-0.2, 0.2), y + w * s.num(-0.2, 0.2), h, lim(Math.min(room / 9, w / 6), 0.6, 1.5));
    if (k === 1 && room > 5) s.hoop(x, y, h + 4.2, 'h', lim(w / 2 - 0.5, 2, 3.4));
    if (k === 2 && room > 5.2) { const r = w / 2 - 0.7; for (const [a, b] of [[-r, -r], [r, -r], [-r, r], [r, r]]) s.box(x + a - 0.4, y + b - 0.4, h, x + a + 0.4, y + b + 0.4, h + 4, 'trim', { thin: true }); s.box(x - w / 2 - 0.6, y - w / 2 - 0.6, h + 4, x + w / 2 + 0.6, y + w / 2 + 0.6, h + 5, 'accent'); }
    if (k === 3 && room > 6) { s.deco(x - 0.4, y - 0.4, h, x + 0.4, y + 0.4, h + 3.5, 'dark'); s.deco(x - 1.4, y - 1.4, h + 3.5, x + 1.4, y + 1.4, h + 5.8, 'glow'); }
    if ((k === 4 || k === 5) && room > 5.5) { const q = [0, 1, 2, 3].map(m => m + s.int(0, 3)).map(m => E4[m & 3]).find(([a, b]) => { const u = x + a * (w / 2 + 10), v = y + b * (w / 2 + 10); return u > 0 && u < V && v > 0 && v < V && x - 3 > 0 && x + 3 < V && y - 3 > 0 && y + 3 < V; }); if (q) s.kicker(x + q[0] * w / 2, y + q[1] * w / 2, h, q, Math.min(6, w), s.num(0.65, 0.95)); }
    if (k === 6 && room > 3 && w > 5) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.box(x + a * w / 2, y + b * w / 2, h, x + a * (w / 2 - 1.4), y + b * (w / 2 - 1.4), h + s.num(1, 2.6), 'alt');
    if (k === 7 && room > 6 && w > 6) { s.box(x - w / 4, y - w / 4, h, x + w / 4, y + w / 4, h + 3, 'alt'); s.box(x - w / 8, y - w / 8, h + 3, x + w / 8, y + w / 8, h + 5.5, 'accent'); }
    if (k === 8 && room > 7) s.hoop(x, y, h + 3.8, s.pick(['a', 'b']), 2.6);
  }

  // ---------- stairs, ramps and spirals ----------
  // Flights folded back and forth over each other, round a fin or in an open well, some with the middle knocked out
  A('quad', 'Switchback fin', { tags: ['climb', 'easy', 'flow'] }, s => {
    const H = goal(s), L = s.int(13, 22), w = s.int(4, 6), t = s.pick([0, 0, 2, 4, 6]), cut = s.pick([0, 0, 1, 2]), W = 2 * w + t, sl = Math.min(s.num(0.42, 0.74), (s.top - 4) / (2 * L)), T = seat(s, L + 2 * w, W), mat = s.pick(['top', 'alt', 'stone']);
    const len = k => Math.max(9, L - cut * k), lane = k => k & 1 ? [t / 2, W / 2] : [-W / 2, -t / 2]; let h = 0, k = 0, d = 1, l = 0;
    for (; k < 14; k++) {
      const up = half(h + sl * len(k)), v = lane(k), nx = len(k + 1) / 2; if (k > 1 && up > H) break; d = k & 1 ? -1 : 1; l = len(k) / 2; const g = k && s.chance(0.12 + s.hard * 0.4) ? s.num(2, 3.6) : 0, at = u => h + (up - h) * (u * d + l) / (2 * l);
      if (g) { T.ramp('a', -d * l, h, -d * g, at(-d * g), ...v, mat); T.ramp('a', d * g, at(d * g), d * l, up, ...v, mat); } else T.ramp('a', -d * l, h, d * l, up, ...v, mat);
      T.box(d * l, -W / 2, up - 1, d * (l + w), W / 2, up, 'top'); if (nx < l) T.box(d * nx, lane(k + 1)[0], up - 1, d * l, lane(k + 1)[1], up, 'top');
      if (s.chance(0.3)) T.box(d * (l + w - 1.5), -W / 2 + 0.5, up, d * (l + w - 0.5), W / 2 - 0.5, up + 1.2, 'accent'); h = up;
    }
    if (t) T.box(-l, -t / 2, 0, l, t / 2, Math.min(s.top, h + s.int(1, 5)), 'body'); else for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T.box(u * (L / 2 + w - 1.4), v * (W / 2 - 1.4), 0, u * (L / 2 + w - 0.6), v * (W / 2 - 0.6), h - 0.5, 'trim', { thin: true });
    T.crown(d * (l + w / 2), 0, h, w);
  });
  // A square ramp winding up a core, narrowing, widening or straight, with pieces missing
  A('quad', 'Corkscrew ramp', { tags: ['climb', 'flow', 'tall'] }, s => {
    const H = goal(s), w = s.int(4, 6), R = s.int(9, 14), mode = s.pick([0, 0, -1, 1]), step = mode * s.num(0.4, 1.1), sl = s.num(0.24, 0.5), flip = s.chance(0.5), q0 = s.int(0, 3), c = low2(16 + s.num(0, 12)), core = s.int(0, 4);
    const rad = m => half(lim((mode > 0 ? w + 4 : R) + step * m, w + 3, 15.5)), F = m => turn(s, c, c, q0 + (flip ? m : -m), flip); let h = 0, m = 0; const r0 = Math.max(rad(0), rad(1)); base(s, c - r0 - 1, c - r0 - 1, c + r0 + 1, c + r0 + 1);
    for (; m < 40; m++) {
      const r = rad(m), ra = rad(m - 1), rb = rad(m + 1), u0 = -(ra - w), u1 = rb - w, up = half(h + Math.max(sl * (u1 - u0), 1.5)); if (up > H && m > 3) break; const T = F(m), gone = m > 1 && s.chance(0.08 + s.hard * 0.3);
      if (!gone) T.ramp('a', u0, h, u1, up, r - w, r, 'top'); else for (const t of [0.33, 0.67]) { const u = u0 + (u1 - u0) * t; T.box(u - 1.5, r - w + 0.5, h + (up - h) * t - 1, u + 1.5, r - 0.5, h + (up - h) * t, 'alt'); }
      T.box(u1, r - w, up - 1, rb, r, up, s.chance(0.2) ? 'accent' : 'top'); h = up;
    }
    const rm = Math.min(rad(0), rad(m)) - w - 0.05;
    if (core === 0) s.box(c - rm, c - rm, 0, c + rm, c + rm, h - 0.2, 'body');
    if (core === 1) { let y = 0, i = 0; while (y < h - 1) { const e = Math.min(h - 0.5, y + s.int(3, 9)), q = i++ & 1 ? rm : rm * 0.55; s.box(c - q, c - q, y, c + q, c + q, e, i & 1 ? 'body' : 'alt'); y = e; } }
    if (core === 2) s.wind(c - rm, c - rm, 0, c + rm, c + rm, h + 2, [0, 0, 17]);
    if (core === 3) { for (const [a, b] of E4) s.box(c + a * rm * 0.6 - 0.7, c + b * rm * 0.6 - 0.7, 0, c + a * rm * 0.6 + 0.7, c + b * rm * 0.6 + 0.7, h + 3, 'trim', { thin: true }); s.box(c - rm, c - rm, h + 2, c + rm, c + rm, h + 3, 'accent'); }
    if (core === 4) for (let y = 5; y < h; y += 9) s.hoop(c, c, y, 'h', Math.min(3, rm - 0.8));
  });
  // A staircase that wanders: every landing picks a new way to turn
  A('quad', 'Wandering stair', { tags: ['climb', 'flow', 'tall'] }, s => {
    const H = goal(s), w = s.int(4, 7), leg = s.int(7, 12), sl = s.num(0.45, 0.75), style = s.int(0, 2), rail = s.chance(0.5), mat = s.pick(['top', 'stone', 'alt', 'white']); let x = w / 2 + s.int(1, 5), y = w / 2 + s.int(1, 5), h = 0, q = s.int(0, 1), n = 0; const spin = s.pick([[1, 0, -1], [1, 1, 0], [-1, -1, 0], [1, 1, 1, 0], [0, 1, -1, 0]]);
    base(s, x - w / 2 - 1, y - w / 2 - 1, x + w / 2 + 1, y + w / 2 + 1);
    for (; n < 16; n++) {
      const l = half(leg * s.num(0.8, 1.2)), up = half(l * sl), fits = d => { const [a, b] = E4[d & 3], u = x + a * (w + l), v = y + b * (w + l); return u > w / 2 && u < V - w / 2 && v > w / 2 && v < V - w / 2; }; if (h + up > H && n > 1) break;
      let d = q; if (n) { d = [s.pick(spin), 1, -1, 0].map(k => q + k + 4).find(fits); if (d === undefined) break; } else if (!fits(d)) d ^= 1; q = d & 3; const [a, b] = E4[q], ax = a ? 'a' : 'b', p = (a ? x : y), o = a ? y : x, g = a || b, p0 = p + g * w / 2, p1 = p0 + g * l, gap = s.chance(0.15 + s.hard * 0.4) ? s.num(0.2, 0.32) : 0, put = (t0, t1) => s.ramp(ax, p0 + (p1 - p0) * t0, h + up * t0, p0 + (p1 - p0) * t1, h + up * t1, o - w / 2, o + w / 2, mat);
      if (gap) { put(0, 0.5 - gap); put(0.5 + gap, 1); const m = (p0 + p1) / 2; s.chance(0.6) && (a ? s.box(m - 1, o - 1.2, h + up / 2 - 3, m + 1, o + 1.2, h + up / 2 - 1, 'body') : s.box(o - 1.2, m - 1, h + up / 2 - 3, o + 1.2, m + 1, h + up / 2 - 1, 'body')); } else put(0, 1);
      x += a * (w + l); y += b * (w + l); h += up; const e = w / 2 + (s.chance(0.25) ? 1 : 0), X0 = Math.max(0, x - e), Y0 = Math.max(0, y - e), X1 = Math.min(V, x + e), Y1 = Math.min(V, y + e); s.box(X0, Y0, h - 1, X1, Y1, h, 'top');
      if (style === 0) s.box(x - 1.5, y - 1.5, Math.max(-14, h - s.int(8, 40)), x + 1.5, y + 1.5, h - 1, 'body'); if (style === 1) { s.box(x - w / 2 + 0.5, y - w / 2 + 0.5, h - 3, x + w / 2 - 0.5, y + w / 2 - 0.5, h - 1, 'body'); s.box(x - 1.5, y - 1.5, h - 6, x + 1.5, y + 1.5, h - 3, 'trim'); }
      if (rail) for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) if (s.chance(0.6)) s.deco(x + i * (w / 2 - 0.9), y + j * (w / 2 - 0.9), h, x + i * (w / 2 - 0.1), y + j * (w / 2 - 0.1), h + 1.6, 'accent');
    }
    crown(s, x, y, h, w);
  });
  // Parking decks joined by ramps: run up through the inside, or up the outside if you're quick
  A('quad', 'Parking lot', { tags: ['easy', 'flow', 'indoor'] }, s => {
    const sh = half(s.num(6.5, 8)), w = s.int(6, 8), L = s.int(34, 42), n = lim(Math.floor(goal(s) / sh), 2, 9), D = s.int(8, 16), W = Math.min(40, w + D), T = seat(s, L, W), rl = Math.ceil(sh / 0.6), v1 = -W / 2 + w, well = D > 11 && s.chance(0.5), shrink = s.pick([0, 0, 1.5]), cars = s.chance(0.7);
    for (let k = 0; k < n; k++) {
      const d = k & 1 ? -1 : 1, h = k * sh, up = h + sh, e = L / 2, far = W / 2 - shrink * k, r0 = d * (e - 6 - rl), r1 = d * (e - 6); if (far - v1 < 6) break;
      T.ramp('a', r0, h, r1, up, -W / 2, v1, 'alt'); T.box(r1, -W / 2, up - 1, d * e, v1, up, 'top'); // ramp lane: ramp, then a landing the rest of the way
      if (k & 1 || k === 0) T.box(-d * e, -W / 2, up - 1, Math.sign(-d) * Math.max(0, e - 6 - rl) || 0, v1, up, 'top');
      if (well) { const g = (far + v1) / 2; T.box(-e, v1, up - 1, e, g - 2.5, up, 'top'); T.box(-e, g + 2.5, up - 1, e, far, up, 'top'); T.box(-e, g - 2.5, up - 1, -4, g + 2.5, up, 'top'); T.box(4, g - 2.5, up - 1, e, g + 2.5, up, 'top'); } else T.box(-e, v1, up - 1, e, far, up, 'top');
      for (const u of [-e + 1, e - 2]) T.box(u, far - 2, h, u + 1, far - 1, up - 1, 'body', { thin: true }); T.box(-1, far - 2, h, 0.5, far - 1, up - 1, 'body', { thin: true });
      T.deco(-e, far - 0.4, up, e, far, up + 0.9, k & 1 ? 'accent' : 'trim'); if (cars) for (let m = s.int(0, 2); m--;) { const u = half(s.num(-e + 4, e - 8)), c = s.pick(['accent', 'white', 'leaf']); T.box(u, far - 4, up, u + 4.5, far - 1.8, up + 1.2, c); T.deco(u + 1, far - 3.8, up + 1.2, u + 3.6, far - 2, up + 2, 'dark'); }
    }
  });
  // Arcades stacked on arcades, joined by side stairs or by stubs on the piers
  A('quad', 'Stacked aqueduct', { tags: ['climb', 'gap', 'flow'] }, s => {
    const H = goal(s), sh = s.int(6, 9), n = lim(Math.floor(H / sh), 2, 8), w = s.int(4, 6), L = s.int(30, 44), stairs = s.chance(0.6), side = stairs ? 4 : 3, T = seat(s, L, w + side * 2, false), sp = s.int(8, 12), v0 = -w / 2, v1 = w / 2, thin = s.pick([0, 0, 2, 4]); T.floor(-L / 2, v0 - side, L / 2, v1 + side); let e0 = -L / 2, e1 = L / 2;
    for (let k = 0; k < n; k++) {
      const h = k * sh, up = h + sh, d = k & 1 ? -1 : 1, rl = Math.ceil(sh / 0.68); if (e1 - e0 < rl + 6) break; const m0 = e0, m1 = e1, gap = k && s.chance(0.3 + s.hard * 0.4) ? s.num(5, 9) : 0, mid = half(s.num(m0 + 8, m1 - 8));
      for (let u = m0 + 1; u <= m1 - 2.4; u += sp) { if (gap && Math.abs(u + 1.2 - mid) < gap / 2) continue; T.box(u, v0 + 0.5, h, u + 2.4, v1 - 0.5, up - 1, k & 1 ? 'stone' : 'body'); if (u + sp <= m1 - 2.4 && !gap) { T.deco(u + 2.4, v0 + 0.7, up - 2.6, u + 4, v1 - 0.7, up - 1, 'trim'); T.deco(u + sp - 1.6, v0 + 0.7, up - 2.6, u + sp, v1 - 0.7, up - 1, 'trim'); } }
      if (gap) { T.box(m0, v0, up - 1, mid - gap / 2, v1, up, 'top'); T.box(mid + gap / 2, v0, up - 1, m1, v1, up, 'top'); } else T.box(m0, v0, up - 1, m1, v1, up, 'top');
      const s0 = d > 0 ? m1 - rl - 1 : m0 + rl + 1, s1 = d > 0 ? m1 - 1 : m0 + 1, q0 = k & 1 ? v0 - side : v1, q1 = k & 1 ? v0 : v1 + side;
      if (stairs) T.ramp('a', s0, h, s1, up, q0, q1, 'alt'); else for (let j = 1; j * 3 < sh; j++) { const u = (s0 + s1) / 2 + (j & 1 ? -2.5 : 2.5) * d; T.box(u - 1.7, q0, h + j * sh / Math.ceil(sh / 3) - 1, u + 1.7, q1, h + j * sh / Math.ceil(sh / 3), 'accent'); }
      e0 += s.num(0, thin) | 0; e1 -= s.num(0, thin) | 0;
    }
  });

  // ---------- shafts and insides ----------
  // Kick shafts standing on each other's shoulders, each handing you to the next
  A('quad', 'Chimney walk', { tags: ['climb', 'wall', 'tall', 'hard'], skill: 2 }, s => {
    const g = s.int(6, 8), P = g + 2, S = half(s.num(8.5, 11) + s.hard * 3), n = lim(Math.floor((goal(s) + 4) / S), 1, 8), N = Math.floor(V / P), low = s.chance(0.6 - s.hard * 0.5), turnP = s.num(0.3, 0.9), side = s.num(0.1, 0.8), bm = s.pick(['body', 'stone', 'alt']);
    let i = s.int(0, 1), j = s.int(0, 1), q = s.int(0, 1), from = -1; base(s, i * P, j * P, i * P + P, j * P + P);
    for (let k = 0; k < n; k++) {
      const ok = d => { const [a, b] = E4[d & 3]; return i + a >= 0 && i + a < N && j + b >= 0 && j + b < N; }; if (k && s.chance(turnP)) q += s.pick([1, 3]); while (!ok(q)) q++; q &= 3;
      const T = turn(s, (i + 0.5) * P, (j + 0.5) * P, (4 - q) & 3 ? q : 0), h = k * S, r = P / 2, door = f => h + (f === from || (!k && (f === 2 || f === 3)) ? 4 : 0), back = (q + 2) & 3;
      T.box(r - 1, -r, door(q), r, r, h + S, 'wall'); T.box(-r, -r, door(back), 1 - r, r, h + S + s.int(3, 5), 'wall'); // facing pair: you leave over the front one
      for (const v of [1, -1]) if (s.chance(side)) { const f = (q + (v > 0 ? 1 : 3)) & 3; T.box(1 - r, v * r, Math.max(door(f), h + (s.chance(0.4) ? S * 0.5 : 0)), r - 1, v * (r - 1), h + S - 1, bm); }
      if (low) T.box(1 - r, -r + 1.2, h + S / 2 - 1, 3.4 - r, r - 1.2, h + S / 2, 'accent');
      i += E4[q][0]; j += E4[q][1]; from = back; const X = i * P, Y = j * P; s.box(X, Y, h + S - 1, X + P, Y + P, h + S, 'top');
      if (k === n - 1) crown(s, X + P / 2, Y + P / 2, h + S, P - 1);
    }
  });
  // A ring of thick wall with the way up on the inside
  A('quad', 'Hollow silo', { tags: ['climb', 'indoor', 'tall'] }, s => {
    const H = goal(s), R = s.int(9, 15), k = half(R * 0.45), m = half(R * 0.8), c = low2(R + 1 + s.num(0, V - 2 * R - 2)), nd = lim(Math.round(H / s.num(8, 16)), 2, 5), door = s.int(0, 3), r = rise(s), dl = half(s.num(3, 4.5)), way = s.pick([1, -1]), hop = R < 11 && s.chance(0.4) ? 2 : 1, mats = s.pick([['body', 'stone'], ['body', 'alt'], ['stone', 'glass'], ['alt', 'body']]), F = [0, 1, 2, 3].map(q => turn(s, c, c, q)), slit = s.num(0, 0.5), t0 = s.int(0, 7);
    base(s, c - R - 1, c - R - 1, c + R + 1, c + R + 1); const p0 = 2 * door + 1;
    for (let d = 0; d < nd; d++) { const h0 = Math.round(d * H / nd), h1 = Math.round((d + 1) * H / nd), o = d & 1 ? 0.6 : 0; for (let q = 0; q < 4; q++) { const T = F[q], y = d ? h0 + (s.chance(slit) ? 4 : 0) : q === door || q === (door + 2) % 4 ? 4.5 : 0; T.box(-k, R - 1.5, y, k, R - 0.6 + o, h1, mats[d & 1]); T.box(k, k, h0, m + o, m + o, h1, mats[(d + (R & 1)) & 1]); } }
    for (let j = 0; (j + 1) * r < H; j++) { const p = mod(p0 + way * hop * j, 8), T = F[p >> 1], h = (j + 1) * r; if (p & 1) T.box(k - dl + 0.5, k - dl + 0.5, h - 1, k + 0.4, k + 0.4, h, 'top'); else T.box(-dl / 2, R - 1.5 - dl, h - 1, dl / 2, R - 1.4, h, j % 5 ? 'top' : 'accent'); }
    const roof = s.int(0, 3); if (roof === 0) holed(s, c - R, c - R, c + R, c + R, c - k - 1, c - k - 1, c + k + 1, c + k + 1, H, H + 1, 'accent'); if (roof === 1) s.hoop(c, c, H + 1, 'h', 3.4); if (roof === 2) s.wind(c - 2.5, c - 2.5, 0, c + 2.5, c + 2.5, H + 1, [0, 0, 15]);
    if (roof === 3) { s.box(c - 1.5, c - 1.5, 0, c + 1.5, c + 1.5, H + 2, 'trim'); s.box(c - 3.5, c - 3.5, H + 2, c + 3.5, c + 3.5, H + 3, 'accent'); }
  });
  // Rooms piled up with a hole in every ceiling
  A('quad', 'Stacked rooms', { tags: ['climb', 'indoor'] }, s => {
    const sh = half(s.num(5, 6.5)), n = lim(Math.floor(goal(s) / sh), 2, 9), slip = s.pick([0, 2, 4]); let w = s.int(13, 22), d = s.int(13, 22), x = low2(s.num(2, 14)), y = low2(s.num(2, 14)), q = s.int(0, 3); const grow = s.pick([0, 0, -1, 1]); base(s, x - 1, y - 1, x + w + 1, y + d + 1);
    for (let k = 0; k < n; k++) {
      const h = k * sh, up = h + sh, z = half(s.num(4.5, 6)); q = (q + s.int(1, 3)) & 3; const hx = q & 1 ? x + w - z - 1.5 : x + 1.5, hy = q & 2 ? y + d - z - 1.5 : y + 1.5, mat = k & 1 ? 'alt' : 'body', kinds = [0, 1, 2, 3].map(() => s.int(0, 4)); if (!k) { kinds[0] = s.pick([0, 2]); kinds[2] = s.pick([0, 2]); }
      kinds.forEach((t, m) => { const wall = (p0, p1, z0, z1, mt = mat) => m < 2 ? s.box(m ? x + w - 1 : x, y + p0, h + z0, m ? x + w : x + 1, y + p1, h + z1, mt) : s.box(x + 1 + p0, m & 1 ? y + d - 1 : y, h + z0, x + p1 - 1, m & 1 ? y + d : y + 1, h + z1, mt), l = m < 2 ? d : w, top = sh - 1; if (t === 1) wall(0, l, 0, top); if (t === 2 || t === 0) { wall(0, 2.5, 0, top); wall(l - 2.5, l, 0, top); } if (t === 3) { wall(0, l * 0.35, 0, top); wall(l * 0.65, l, 0, top); } if (t === 4) { wall(0, l, 0, 1.2); wall(0, l, top - 1, top); } });
      s.box(hx + 0.4, hy + 0.4, h, hx + 2.9, hy + 2.9, h + half(sh / 2), 'wood'); holed(s, x - 0.5, y - 0.5, x + w + 0.5, y + d + 0.5, hx, hy, hx + z, hy + z, up - 1, up, 'top'); if (k && s.chance(0.35)) s.box(x + w + 0.5, y + 3, h - 1, x + w + 3.5, y + 8, h, 'accent');
      if (k === n - 1) { crown(s, x + w - z - 3 - (q & 1 ? w / 2 - 3 : -1), y + d / 2, up, 6); break; }
      const nw = lim(w + grow * 2 + s.int(-1, 1), 12, 24), nd = lim(d + grow * 2 + s.int(-1, 1), 12, 24), nx = lim(x + s.int(-slip, slip), 1, V - nw - 4), ny = lim(y + s.int(-slip, slip), 1, V - nd - 1); // the hole must open into the next room
      x = lim(nx, hx + z + 1.5 - nw, hx - 1.5); y = lim(ny, hy + z + 1.5 - nd, hy - 1.5); w = nw; d = nd;
    }
  });
  // Climb the outside, drop down the middle, and get fired out of the bottom
  A('quad', 'Drop shaft', { tags: ['drop', 'climb', 'flow', 'tall'], skill: 2 }, s => {
    const b = s.int(8, 11), t = 2, O = b + 2 * t, H = Math.min(goal(s), 62), r = rise(s), U = O + 21, T = seat(s, U, O + 8, false), cu = -U / 2 + 4 + O / 2, F = 13, way = s.pick([1, -1]), q0 = s.int(0, 3), X = T.X(cu, 0), Y = T.Y(cu, 0), o = O / 2, bm = s.pick(['body', 'stone', 'alt']); T.floor(cu - o - 4, -o - 4, cu + o + 4, o + 4, [X - o, Y - o, X + o, Y + o]);
    for (const v of [-1, 1]) T.box(cu - o, v * o, -F, cu + o, v * (o - t), H + (v > 0 ? s.pick([0, 0, 3]) : 0), bm); T.box(cu - o, -b / 2, -F, cu - o + t, b / 2, H, bm); T.box(cu + o - t, -b / 2, -F + 5, cu + o, b / 2, H, bm);
    T.box(cu - o, -o, -14, cu + o + 7, o, -F, 'stone'); T.boost(cu - 2, -2.5, cu + o + 5, 2.5, -F, [1, 0], 30); T.kicker(cu + o + 6, 0, -F, [1, 0], 7, 1);
    const n = Math.floor((H - 0.5) / r), wide = s.pick([4, 5, 7]); for (let j = 1; j <= n; j++) { const G = turn(s, X, Y, q0 + way * j); G.box(-wide / 2, o, j * r - 1, wide / 2, o + 3.4, j * r, j % 4 ? 'top' : 'accent'); }
    let y = H - s.int(5, 8), f = s.int(0, 3); while (y > -F + 6) { const G = turn(s, X, Y, f); G.box(-b / 2, b / 2 - s.num(3, b * 0.42), y - 1, b / 2, b / 2, y, 'accent'); y -= s.int(6, 10) + (s.hard * 4 | 0); f += s.pick([1, 2, 3]); }
    if (s.chance(0.6)) s.hoop(X, Y, H + 2.5, 'h', 3.4); else if (s.top - H > 6) { for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) s.box(X + i * (o - 1.4), Y + j * (o - 1.4), H, X + i * (o - 0.6), Y + j * (o - 0.6), H + 5, 'trim', { thin: true }); holed(s, X - o, Y - o, X + o, Y + o, X - 2.5, Y - 2.5, X + 2.5, Y + 2.5, H + 5, H + 6, 'accent'); }
  });
  // Parallel fins with slots cut through them: kick up between two, slip through, and again
  A('quad', 'Slotted fins', { tags: ['wall', 'climb', 'hard'], skill: 2 }, s => {
    const g = half(s.num(6, 8)), n = s.int(3, 5), L = s.int(14, 30), t = 1.5, U = L, W = n * (g + t) + 5, T = seat(s, U, W), H = goal(s), sw = s.int(5, 7), st = Math.min((H - 5) / n, 13), flat = s.chance(0.4); let v = -W / 2 + g * 0.6, last = 0;
    for (let m = 0; m < n; m++) {
      const y = Math.round((m + 0.6) * st), top = flat ? H + 2 : Math.min(s.top - 1, y + s.int(6, 12)), half0 = L / 2 - (s.chance(0.5) ? 0 : s.int(1, 3)), u = half(s.num(-half0 + 2, half0 - sw - 2));
      T.box(-half0, v, m ? 0 : 3.6, half0, v + t, y, 'wall'); T.box(-half0, v, y, u, v + t, top, 'body'); T.box(u + sw, v, y, half0, v + t, top, 'body'); if (top - y - 5 > 0.5) T.box(u, v, y + 5, u + sw, v + t, top, 'accent');
      T.box(u - 1, v + t, y - 1, u + sw + 1, v + t + 2.2, y, 'top'); if (y - last > 7 && s.hard < 0.7) { const p = half(s.num(-half0 + 1, half0 - 6)); T.box(p, v - 2.4, (y + last) / 2 - 1, p + 5, v, (y + last) / 2, 'alt'); } last = y; v += g + t;
    }
    T.box(-L / 2 + 1, v - 1.5, last + 2, L / 2 - 1, v + 1.5, last + 3, 'top'); T.box(-1.5, v - 1, 0, 1.5, v + 1, last + 2, 'body'); T.crown(0, v, last + 3, 5);
  });

  // ---------- rock, towers and stacks ----------
  // Rock terraces from a height map: corner peaks, gorges, bowls, ridges
  A('quad', 'Cliff steps', { tags: ['climb', 'easy', 'tall'] }, s => {
    const n = s.int(5, 6), c = s.pick([6, 7]), H = goal(s), r = rise(s), f = s.int(0, 5), px = s.r(), py = s.r(), h = [], rough = s.num(0, 0.35), cave = s.num(0, 0.4), veg = s.chance(0.5); const shape = (x, y) => [(x + y) / 2, Math.max(x, y), 1 - Math.hypot(x - 0.3 - px * 0.6, y - 0.3 - py * 0.6) * 1.1, Math.abs(x - y) * 1.3, x * 0.9 + 0.1 * y, Math.max(0, 1 - 2.4 * Math.min(Math.hypot(x - 0.8, y - 0.2), Math.hypot(x - 0.2, y - 0.85)))][f];
    for (let i = 0; i < n; i++) { h.push([]); for (let j = 0; j < n; j++) { const near = Math.max(i ? h[i - 1][j] : 0, j ? h[i][j - 1] : 0), want = H * lim(shape(i / (n - 1), j / (n - 1)) + (s.r() - 0.5) * rough, 0, 1); h[i].push(i + j ? half(Math.min(want, near + r * (s.top > 30 ? s.int(1, 3) : 1))) : 0); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const y = h[i][j], x0 = i * c, y0 = j * c; if (y < 0.6) { if (i + j < 3 || s.chance(0.6)) s.box(x0, y0, -s.int(1, 3), x0 + c, y0 + c, 0, 'top'); continue; } const lift = y > 9 && i + j > 2 && s.chance(cave) ? y - s.int(4, 8) : -s.int(2, 12); s.box(x0, y0, lift, x0 + c, y0 + c, y - 1, (i * 3 + j) % 5 ? 'body' : 'stone'); s.box(x0, y0, y - 1, x0 + c, y0 + c, y, 'top'); if (veg && s.chance(0.12) && y < s.top - 9) s.tree(x0 + c / 2, y0 + c / 2, y, 0.8); }
  });
  // Tiers turned on a lathe: vase, hourglass, funnel, mushroom, bulb. Steps hang outside wherever it overhangs
  A('quad', 'Turned tower', { tags: ['climb', 'tall'] }, s => {
    const r = rise(s), n = lim(Math.floor(goal(s) / r), 4, 18), lo = s.int(3, 5), hi = s.int(8, 13), f = s.pick([t => 1 - t, t => t, t => Math.abs(2 * t - 1), t => Math.sin(t * Math.PI), t => 1 - (t * 2.99 % 1), t => t > 0.65 ? 1 : 0.1, t => Math.round(t * 9) & 1, t => 0.5 + 0.5 * Math.sin(t * 9), t => t < 0.3 ? 1 : t > 0.7 ? 0.7 : 0]), R = []; for (let m = 0; m < n; m++) R.push(half(lo + (hi - lo) * f(m / (n - 1)))); const c = low2(hi + 3.5 + s.num(0, V - 2 * hi - 7)), mats = s.pick([['body'], ['body', 'alt'], ['stone', 'body', 'trim'], ['body', 'body', 'accent']]), b = R[0] + 4; base(s, c - Math.min(b, c), c - Math.min(b, c), Math.min(V, c + b), Math.min(V, c + b)); let q = s.int(0, 3);
    for (let m = 0; m < n; m++) {
      const w = R[m]; s.box(c - w, c - w, m * r, c + w, c + w, (m + 1) * r, mats[m % mats.length]); const nx = m + 1 < n ? R[m + 1] : 0; if (w - nx >= 2) { if (s.chance(0.5)) q = s.int(0, 3); continue; }
      const o = Math.max(w, nx), T = turn(s, c, c, q), y = (m + 1) * r, v = m & 1 ? 3 : -3; T.box(v - 2, o - 0.2, y - 1, v + 2, o + 3.3, y, 'top'); if (o - w > 0.5) T.box(v - 0.7, w - 0.1, y - 1.8, v + 0.7, o + 2, y - 1, 'trim');
    }
    crown(s, c, c, n * r, 2 * R[n - 1]);
  });
  // Stepped pyramids, straight, crossed or shoved off-center
  A('quad', 'Ziggurat', { tags: ['easy', 'climb', 'flow'] }, s => {
    const big = s.top > 30 && s.chance(0.6), th = big ? half(s.num(4, 6)) : half(s.num(2.5, 4)), dr = Math.max(half(s.num(2.5, 4)), half(th / 0.78)), R = s.int(12, 17), n = Math.min(Math.floor((R - 2.5) / dr) + 1, Math.floor((s.top - 6) / th)), style = s.int(0, 2), c = low2(R + dr + s.num(0, V - 2 * R - 2 * dr)), q0 = s.int(0, 3), ramps = s.pick([1, 1, 2, 4]); base(s, c - R - dr, c - R - dr, c + R + dr, c + R + dr); let x = c, y = c, h = 0, w = R;
    const sx = s.pick([-1, 0, 1]), sy = s.pick([-1, 1]), mats = s.pick([['body'], ['body', 'alt'], ['stone', 'body']]);
    for (let m = 0; m < n; m++) { w = R - m * dr; const ex = style === 1 && !(m & 1) ? 2.5 : 0, ey = style === 1 && m & 1 ? 2.5 : 0; if (style === 2 && m) { x += sx * (dr - 0.6); y += sy * (dr - 0.6); } s.box(x - w - ex, y - w - ey, h, x + w + ex, y + w + ey, h + th - 0.6, mats[m % mats.length]); s.box(x - w - ex - (style ? 0 : 0.3), y - w - ey - (style ? 0 : 0.3), h + th - 0.6, x + w + ex + (style ? 0 : 0.3), y + w + ey + (style ? 0 : 0.3), h + th, 'top'); h += th; }
    if (!style) for (let m = 0; m < ramps; m++) turn(s, c, c, q0 + m * (ramps === 2 ? 2 : 1)).ramp('b', R + dr, 0, w, h + 0.1, -3, 3, 'alt'); else for (let m = 1; m < n; m += 2) { const T = turn(s, x, y, q0 + m); T.box(w + 0.1 + (n - m) * 0.2, -1.5, m * th, w + 2.5, 1.5, m * th + th / 2, 'accent'); }
    if (s.top - h > 8 && s.chance(0.6)) { const e = w - 0.8; for (const [a, b] of [[-e, -e], [e, -e], [-e, e], [e, e]]) s.box(x + a - 0.6, y + b - 0.6, h, x + a + 0.6, y + b + 0.6, h + 4.5, 'white', { thin: true }); s.box(x - w, y - w, h + 4.5, x + w, y + w, h + 6, 'accent'); } else crown(s, x, y, h, 2 * w);
  });
  // Flat stones balanced on little ones. Every slab leaves an edge you can reach
  A('quad', 'Balanced stones', { tags: ['climb', 'tall'] }, s => {
    const H = goal(s), n = 24, big = s.int(14, 22), lean = s.pick([0, 0, 1]); let x0 = s.int(1, 9), y0 = s.int(1, 9), x1 = x0 + big, y1 = y0 + s.int(12, big), h = 0; base(s, x0 - 1, y0 - 1, x1 + 1, y1 + 1); let k = 0;
    for (; k < n && h < H; k++) {
      const gap = half(s.num(1.5, 2.8)), t = half(s.num(1, 2.2)), up = Math.min(5, gap + t); if (h + up > s.top - 3) break; const w = s.int(8, 19), d = s.int(8, 19), q = s.int(0, 3), e = s.num(2.5, 4.5); // edge q of the slab below stays open
      let a0 = lim(half((x0 + x1) / 2 - w / 2 + s.num(-4, 4) + lean), 0, V - w), b0 = lim(half((y0 + y1) / 2 - d / 2 + s.num(-4, 4)), 0, V - d); if (q === 0) a0 = Math.max(0, Math.min(a0, half(x1 - e - w))); if (q === 2) a0 = Math.min(V - w, Math.max(a0, half(x0 + e))); if (q === 1) b0 = Math.max(0, Math.min(b0, half(y1 - e - d))); if (q === 3) b0 = Math.min(V - d, Math.max(b0, half(y0 + e)));
      const c0 = Math.max(a0, x0), c1 = Math.min(a0 + w, x1), e0 = Math.max(b0, y0), e1 = Math.min(b0 + d, y1), cx = (c0 + c1) / 2, cy = (e0 + e1) / 2, p = Math.min(3, (c1 - c0) / 2, (e1 - e0) / 2); if (p > 0.5) s.box(cx - p / 2, cy - p / 2, h, cx + p / 2, cy + p / 2, h + gap, 'accent');
      s.box(a0, b0, h + gap, a0 + w, b0 + d, h + gap + t, s.pick(['body', 'stone', 'alt', 'top'])); x0 = a0; y0 = b0; x1 = a0 + w; y1 = b0 + d; h += gap + t;
    }
    crown(s, (x0 + x1) / 2, (y0 + y1) / 2, h, Math.min(x1 - x0, y1 - y0) - 2);
  });
  // Falling-block pieces dropped in a heap, a wall or a tower
  A('quad', 'Block pile', { tags: ['climb', 'easy', 'gap'] }, s => {
    const c = 4, z = half(s.num(3, 4)), n = s.int(5, 9), H = [], x0 = s.int(0, V - n * c > 9 ? 9 : V - n * c), y0 = s.int(0, V - n * c > 9 ? 9 : V - n * c), max = Math.floor((s.top - 3) / z), want = Math.floor(goal(s) / z), f = s.int(0, 3), N = Math.min(34, s.int(9, 13) + (want > 6 ? want : 0)); for (let i = 0; i < n * n; i++) H.push(0); base(s, x0, y0, x0 + n * c, y0 + n * c);
    // pieces as [x, y, w, d, layer, layers] parts
    const P = [[[0, 0, 4, 1, 0, 1]], [[0, 0, 2, 2, 0, 1]], [[0, 0, 3, 1, 0, 1], [0, 1, 1, 1, 0, 1]], [[0, 0, 3, 1, 0, 1], [1, 1, 1, 1, 0, 1]], [[0, 0, 2, 1, 0, 1], [1, 1, 2, 1, 0, 1]], [[0, 0, 1, 1, 0, 3]], [[0, 0, 1, 1, 0, 2], [1, 0, 1, 1, 0, 1]], [[0, 0, 1, 1, 0, 2], [1, 0, 2, 1, 1, 1]], [[0, 0, 3, 1, 1, 1], [1, 0, 1, 1, 0, 1]], [[0, 0, 3, 3, 0, 1]], [[0, 0, 1, 1, 0, 2], [2, 0, 1, 1, 0, 2], [0, 0, 3, 1, 2, 1]]], fx = s.r() * (n - 1), fy = s.r() * (n - 1), mats = ['body', 'alt', 'accent', 'leaf', 'stone', 'white'];
    for (let k = 0; k < N; k++) {
      let best = null; const shape = s.pick(P), sw = s.chance(0.5), mx = s.chance(0.5), part = shape.map(([a, b, w, d, l, t]) => sw ? [b, a, d, w, l, t] : [a, b, w, d, l, t]), W = Math.max(...part.map(p => p[0] + p[2])), D = Math.max(...part.map(p => p[1] + p[3])); if (W > n || D > n) continue; const Q = part.map(p => mx ? [W - p[0] - p[2], ...p.slice(1)] : p);
      for (let t = 0; t < 5; t++) { const i = s.int(0, n - W), j = s.int(0, n - D); let b = 0, m = 1e9; for (const [a, e, w, d, l] of Q) for (let u = 0; u < w; u++) for (let v = 0; v < d; v++) { const y = H[(i + a + u) * n + j + e + v]; b = Math.max(b, y - l); m = Math.min(m, y - l); } const top = b + Math.max(...Q.map(p => p[4] + p[5])); if (top > max || (!i && !j)) continue; const cu = i + W / 2 - fx, cv = j + D / 2 - fy, sc = (b - m) * 1.5 + [Math.hypot(cu, cv) * 1.2 - b * 0.3, -b * 0.8 + Math.hypot(cu, cv), Math.abs(cu) * 2 - b * 0.2, b * 0.8][f]; if (!best || sc < best.sc) best = { sc, i, j, b }; }
      if (!best) continue; const mt = mats[k % 6]; for (const [a, e, w, d, l, t] of Q) { const X = x0 + (best.i + a) * c, Y = y0 + (best.j + e) * c; s.box(X, Y, (best.b + l) * z, X + w * c, Y + d * c, (best.b + l + t) * z, mt); for (let u = 0; u < w; u++) for (let v = 0; v < d; v++) H[(best.i + a + u) * n + best.j + e + v] = best.b + l + t; }
    }
  });
  // Two towers that keep handing you across: ledges on one, a bridge, ledges on the other
  A('quad', 'Twin towers', { tags: ['climb', 'gap', 'tall'] }, s => {
    const H = goal(s), r = rise(s), w = s.int(7, 11), d = s.int(6, 10), g = s.int(7, 11) + (s.hard * 4 | 0), U = 2 * w + g, T = seat(s, U, d + 8), v0 = -d / 2, mats = s.pick([['body', 'body'], ['body', 'alt'], ['stone', 'body'], ['alt', 'stone']]), at = [-(g + w) / 2, (g + w) / 2]; let i = s.int(0, 1), lv = 1; const N = Math.max(4, Math.floor(H / r));
    while (lv < N) {
      const cnt = s.pick([1, 3, 3]), out = i ? 1 : -1; for (let j = 0; j < cnt && lv < N; j++, lv++) { const u = at[i] + out * ((cnt - j) & 1 ? w / 4 : -w / 4); T.box(u - w / 4 + 0.2, v0 - 3.2, lv * r - 1, u + w / 4 - 0.2, v0, lv * r, 'top'); }
      if (lv >= N) break; const y = lv * r, k = s.int(0, 3), a = -g / 2 - w / 2 + 0.2, b = g / 2 + w / 2 - 0.2; if (k === 0) T.box(a, v0 - 3, y - 1, b, v0 - 0.1, y, 'wood'); if (k === 1) { const e = s.num(2.5, 3.5) + s.hard; T.box(a, v0 - 3, y - 1, -e, v0 - 0.1, y, 'wood'); T.box(e, v0 - 3, y - 1, b, v0 - 0.1, y, 'wood'); } if (k === 2) { T.box(a, v0 - 3, y - 1, -g / 2, v0 - 0.1, y, 'top'); T.box(g / 2, v0 - 3, y - 1, b, v0 - 0.1, y, 'top'); T.box(-1.5, v0 - 3, y - 0.5, 1.5, v0 - 0.1, y + 0.5, 'accent'); T.deco(-0.3, v0 - 1.8, y + 0.5, 0.3, v0 - 1.3, y + 14 > s.top ? s.top : y + 14, 'dark'); } if (k === 3) { T.box(a, v0 - 3, y - 1, -g / 2, v0 - 0.1, y, 'top'); T.box(g / 2, v0 - 3, y - 1, b, v0 - 0.1, y, 'top'); T.hoop(0, v0 - 1.5, y + 2.6, 'a', 2.6); }
      lv++; i ^= 1;
    }
    const top = N * r; for (const m of [0, 1]) { const y = m === i ? top : lim(top + s.int(-8, 6), 8, s.top - 4), sb = s.chance(0.4) ? s.int(1, 2) : 0, hw = w / 2, cut = Math.round(y * 0.6); T.box(at[m] - hw, v0, 0, at[m] + hw, d / 2, sb ? cut : y, mats[m]); if (sb) T.box(at[m] - hw, v0, cut, at[m] + hw - sb, d / 2 - sb, y, mats[m]); for (let z = 6 + s.int(0, 3); z < y - 2; z += s.int(8, 13)) T.deco(at[m] - hw - 0.15, d / 2 - 0.5, z, at[m] + hw + 0.15, d / 2 + 0.15, z + 1.2, 'trim'); T.crown(at[m], 0, y, Math.min(w, d) - 2); }
  });
  // Columns pushed up out of the ground like pistons: snakes, spirals, ripples, cones
  A('quad', 'Piston field', { tags: ['climb', 'gap', 'easy', 'tall'] }, s => {
    const n = s.int(3, 5), p = s.pick(n > 4 ? [7, 8] : [7, 8, 9]), c = s.num(3.6, 4.6), H = goal(s), r = rise(s), f = s.int(0, 5), st = s.int(0, 3), O = s.int(0, V - n * p > 6 ? 6 : V - n * p), ord = [], k0 = (n - 1) / 2, fx = s.int(0, 1), fy = s.int(0, 1), w = s.num(0.7, 1.6);
    if (f === 0) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) ord[i * n + (i & 1 ? n - 1 - j : j)] = i * n + j; if (f === 1) { let x = 0, y = 0, q = 1, m = 0; const seen = {}; for (; m < n * n; m++) { ord[x * n + y] = m; seen[x + ',' + y] = 1; const [a, b] = E4[q & 3]; if (x + a < 0 || x + a >= n || y + b < 0 || y + b >= n || seen[(x + a) + ',' + (y + b)]) q += 3; x += E4[q & 3][0]; y += E4[q & 3][1]; } }
    const step = Math.min(r, H / (n * n)); base(s, O, O, O + n * p, O + n * p);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const a = fx ? n - 1 - i : i, b = fy ? n - 1 - j : j; let h = f < 2 ? (ord[i * n + j] + 0.7) * step : f === 2 ? (a + b + 0.6) * Math.min(r, H / (2 * n)) : f === 3 ? (n - Math.max(Math.abs(i - k0), Math.abs(j - k0)) * 2 + 0.4) * r * 0.8 : f === 4 ? H * 0.5 * (1 + Math.sin(i * w + fx) * Math.cos(j * w + fy)) : (Math.max(Math.abs(i - k0), Math.abs(j - k0)) * 2 + 0.6) * r * 0.8; h = lim(half(h), 1, s.top - 4); const x = O + (i + 0.5) * p, y = O + (j + 0.5) * p, e = c / 2;
      if (st === 0) s.box(x - e, y - e, 0, x + e, y + e, h, (i + j) & 1 ? 'body' : 'alt'); else if (st === 1) { s.box(x - e, y - e, h - 1.6, x + e, y + e, h, 'accent'); if (h > 1.7) s.box(x - 0.9, y - 0.9, 0, x + 0.9, y + 0.9, h - 1.6, 'white', { thin: true }); if (h > 4) s.box(x - e + 0.4, y - e + 0.4, 0, x + e - 0.4, y + e - 0.4, h * 0.45, 'body'); } else if (st === 2) { const b2 = Math.max(0, h - s.int(4, 9)); s.box(x - e, y - e, b2, x + e, y + e, h, (i ^ j) & 1 ? 'body' : 'stone'); if (b2 > 2 && s.chance(0.5)) s.deco(x - 0.2, y - 0.2, 0, x + 0.2, y + 0.2, b2, 'dark'); } else { s.box(x - e + 0.6, y - e + 0.6, 0, x + e - 0.6, y + e - 0.6, h - 1, 'body'); s.box(x - e, y - e, h - 1, x + e, y + e, h, 'top'); }
    }
  });
  // A big cube pulled apart: pieces missing, pieces shrunk, a stair of gaps through it
  A('quad', 'Exploded cube', { tags: ['climb', 'gap'] }, s => {
    const n = s.int(3, 4), c = s.int(4, 6), g = half(s.num(1.5, 3)), p = c + g, vp = half(s.num(3.8, 4.6)), t = vp - half(s.num(0.5, 1.6)), L = lim(Math.floor(goal(s) / vp), 3, 13), O = s.int(0, V - n * p > 8 ? 8 : V - n * p), den = s.num(0.28, 0.6) * Math.min(1, 7 / L), mode = s.int(0, 2), mats = ['body', 'alt', 'accent', 'leaf', 'stone', 'white']; let i = s.int(0, n - 1), j = s.int(0, n - 1), ban = -1; base(s, O, O, O + n * p - g, O + n * p - g); const twist = s.chance(0.3) ? s.num(0.3, 0.9) : 0;
    for (let l = 0; l < L; l++) { const here = i * n + j, o = twist ? Math.sin(l * 0.7) * twist * g : 0; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const id = a * n + b; if (id === ban || (id !== here && !s.chance(den))) continue; const x = lim(O + a * p + o, 0, V - c), y = lim(O + b * p - o, 0, V - c), k = id === here ? 0 : s.pick([0, 0, 0.5, 1]); s.box(x + k, y + k, l * vp + vp - t, x + c - k, y + c - k, l * vp + vp, mats[mode === 0 ? l % 6 : mode === 1 ? (a + b + l) % 3 : s.int(0, 5)]); } ban = here; const nx = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n); [i, j] = s.pick(nx); }
  });

  // ---------- frames and hung things ----------
  // Poles and planks, with a way up through the missing boards
  A('quad', 'Scaffold', { tags: ['climb', 'easy', 'tall'] }, s => {
    const p = s.int(6, 8), nx = s.int(2, 4), ny = s.int(1, 3), sw = s.chance(0.5), X = sw ? ny : nx, Y = sw ? nx : ny, h = half(s.num(3.5, 4.5)), N = lim(Math.floor(goal(s) / h), 3, 15), x0 = s.int(1, 7), y0 = s.int(1, 7), fill = s.num(0.15, 0.5), top = {}; base(s, x0 - 1, y0 - 1, x0 + X * p + 1, y0 + Y * p + 1); let i = s.int(0, X - 1), j = s.int(0, Y - 1), ban = '';
    const max = {}, plank = (a, b, l, m) => { s.box(x0 + a * p, y0 + b * p, l * h - 0.6, x0 + a * p + p, y0 + b * p + p, l * h, m); top[a + ',' + b] = l; }, tarp = s.pick(['accent', 'glass', 'alt']); for (let a = 0; a < X; a++) for (let b = 0; b < Y; b++) max[a + ',' + b] = N * s.num(0.35, 1);
    for (let l = 1; l <= N; l++) { const here = i + ',' + j; for (let a = 0; a < X; a++) for (let b = 0; b < Y; b++) { const id = a + ',' + b; if (id === ban || (id !== here && (l > max[id] || !s.chance(fill)))) continue; plank(a, b, l, id === here && l === N ? 'accent' : (a + b + l) % 4 ? 'wood' : 'top'); } const nx2 = E4.map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < X && b < Y), [ni, nj] = s.pick(nx2.length ? nx2 : [[i, j]]);
      if (l < N && s.chance(0.55 - s.hard * 0.5)) { const a = ni - i, b = nj - j, cx = x0 + (i + 0.5) * p, cy = y0 + (j + 0.5) * p; if (a) s.ramp('a', cx - a * p / 2, l * h, cx + a * p / 2, (l + 1) * h, cy - 1.4, cy + 1.4, 'wood'); else if (b) s.ramp('b', cy - b * p / 2, l * h, cy + b * p / 2, (l + 1) * h, cx - 1.4, cx + 1.4, 'wood'); } ban = here; i = ni; j = nj; }
    for (let a = 0; a <= X; a++) for (let b = 0; b <= Y; b++) { const t = Math.max(...[[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([u, v]) => top[(a + u) + ',' + (b + v)] || 0)); if (t) s.box(x0 + a * p - 0.35, y0 + b * p - 0.35, 0, x0 + a * p + 0.35, y0 + b * p + 0.35, Math.min(s.top, t * h + s.pick([0.4, 1.5, 3])), 'trim', { thin: true }); }
    for (let m = s.int(1, 5); m--;) { const l = s.int(1, N - 1), a = s.int(0, X - 1), t = s.int(1, 2); if (s.chance(0.5)) s.deco(x0 + a * p + 0.4, y0 + Y * p + 0.4, l * h, x0 + a * p + p - 0.4, y0 + Y * p + 0.6, Math.min(s.top, (l + t) * h), tarp); else s.deco(x0 + X * p + 0.4, y0 + 0.4, l * h, x0 + X * p + 0.6, y0 + p - 0.4, Math.min(s.top, (l + t) * h), tarp); }
  });
  // Beams laid crosswise like a log pile, tapering, twisting or pinched
  A('quad', 'Log lattice', { tags: ['climb', 'gap', 'tall'] }, s => {
    const r = half(s.num(3.2, 4) + s.hard * 0.6), n = lim(Math.floor(goal(s) / r), 4, 15), D = s.int(14, 24), th = half(s.num(1, 1.8)), bw = half(s.num(1.5, 2.6)), f = s.pick([t => 1, t => 1 - t * 0.55, t => 0.55 + 0.45 * Math.abs(2 * t - 1), t => 0.6 + t * 0.4, t => 0.6 + 0.4 * Math.sin(t * Math.PI)]), over = s.int(0, 4), slip = s.chance(0.4) ? s.num(0.6, 2) : 0, c = low2(D / 2 + over + 2 + s.num(0, V - D - 2 * over - 4)), m1 = s.pick(['wood', 'body', 'alt']), m2 = s.pick(['wood', 'stone', 'top']), three = s.chance(0.5); base(s, c - D / 2, c - D / 2, c + D / 2, c + D / 2);
    for (let l = 0; l < n; l++) { const e = half(D / 2 * f(l / (n - 1))), h = (l + 1) * r, ox = half(Math.sin(l * 0.9) * slip), rows = [-1, 1]; if ((three || e > 9) && l % 3) rows.push(0); for (const q of rows) { const y = c + ox + q * (e - bw / 2), a0 = c + ox - e - over * s.num(0.2, 1), a1 = c + ox + e + over * s.num(0.2, 1), cut = q === 0 && s.chance(0.4), put = (u0, u1) => l & 1 ? s.box(y - bw / 2, u0, h - th, y + bw / 2, u1, h, m2) : s.box(u0, y - bw / 2, h - th, u1, y + bw / 2, h, m1); if (cut) { put(a0, c + ox - 2.5); put(c + ox + 2.5, a1); } else put(a0, a1); }
      const e0 = l ? half(D / 2 * f((l - 1) / (n - 1))) : e, i = Math.min(e, e0) - bw / 2; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (l < 1 || (l + a + b) % 3) s.box(c + a * i - 0.5, c + b * i - 0.5, h - r, c + a * i + 0.5, c + b * i + 0.5, h - th, 'trim', { thin: true }); }
    crown(s, c, c, n * r, D * 0.4);
  });
  // Lift cars stuck at every height in their open shafts
  A('quad', 'Stuck elevators', { tags: ['climb', 'gap', 'tall'] }, s => {
    const c = s.int(5, 6), g = s.int(2, 4) + (s.hard * 2 | 0), p = c + g, lay = s.pick([[[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [1, 1], [2, 0]], [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1]], [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]]]).map(([a, b]) => [a * p, b * p]), flip = s.chance(0.5), W = Math.max(...lay.map(q => q[0])) + c, D = Math.max(...lay.map(q => q[1])) + c, fw = flip ? D : W, fd = flip ? W : D, x0 = s.int(1, Math.min(8, V - fw - 1)), y0 = s.int(1, Math.min(8, V - fd - 1)), r = rise(s), N = Math.max(4, Math.floor(goal(s) / r)), loop = lay.length === 4 && Math.abs(lay[3][0]) < 1 || lay.length === 6; base(s, x0 - 1, y0 - 1, x0 + fw + 1, y0 + fd + 1);
    const P = lay.map(([a, b]) => flip ? [x0 + b, y0 + a] : [x0 + a, y0 + b]), n = P.length, last = Array(n).fill(0), kind = s.int(0, 2);
    for (let l = 1; l <= N; l++) { const q = loop ? (l - 1) % n : (() => { const m = (l - 1) % (2 * n - 2); return m < n ? m : 2 * n - 2 - m; })(), [x, y] = P[q], h = l * r, room = kind && s.chance(0.5) && h - last[q] > r * 1.9; s.box(x + 0.4, y + 0.4, h - 1, x + c - 0.4, y + c - 0.4, h, l === N ? 'accent' : l & 1 ? 'top' : 'alt'); if (room && kind === 1 && h - 1 - last[q] > 6) { s.box(x + 0.4, y + 0.4, h - 5, x + c - 0.4, y + c - 0.4, h - 4.4, 'trim'); s.deco(x + 0.5, y + 0.5, h - 4.4, x + 0.8, y + c - 0.5, h - 1, 'glass'); } if (kind === 2) s.deco(x + c / 2 - 0.6, y + c / 2 - 0.6, h - 2.4, x + c / 2 + 0.6, y + c / 2 + 0.6, h - 1, 'dark'); last[q] = h; }
    P.forEach(([x, y], q) => { const t = Math.min(s.top - 1, last[q] + s.int(4, 9)); for (const [a, b] of [[0, 0], [c, 0], [0, c], [c, c]]) s.box(x + a - 0.3, y + b - 0.3, 0, x + a + 0.3, y + b + 0.3, t, 'dark', { thin: true }); s.box(x - 0.5, y - 0.5, t, x + c + 0.5, y + c + 0.5, Math.min(s.top, t + 1), 'body'); s.deco(x + c / 2 - 0.15, y + c / 2 - 0.15, last[q], x + c / 2 + 0.15, y + c / 2 + 0.15, t, 'dark'); });
  });
  // Planters hung on cables from a roof with a hole in it
  A('quad', 'Hanging garden', { tags: ['climb', 'gap'] }, s => {
    const H = goal(s), r = rise(s), W = s.int(22, 32), D = s.int(22, 32), x0 = s.int(0, V - W > 9 ? 9 : V - W), y0 = s.int(0, V - D > 9 ? 9 : V - D), tiers = lim(Math.round(H / 26), 1, 3), th = H / tiers, sup = s.int(0, 2), n = s.int(4, 7), way = s.pick([1, -1]), cx = x0 + W / 2, cy = y0 + D / 2; base(s, x0, y0, x0 + W, y0 + D); let a = s.r() * 6.28;
    for (let k = 0; k < tiers; k++) {
      const y = half(k * th), top = half((k + 1) * th), N = Math.max(2, Math.ceil((top - y) / r) - 1), st = (top - y) / (N + 1); let hx = 0, hy = 0; for (let m = 1; m <= N; m++) { a += way * 6.28 / n * s.num(0.8, 1.2); const w = half(s.num(3.6, 5.2) - s.hard * 0.6), x = half(cx + Math.cos(a) * (W / 2 - 6)), z = half(cy + Math.sin(a) * (D / 2 - 6)), h = half(y + m * st); s.box(x - w / 2, z - w / 2, h - half(s.num(1, 2)), x + w / 2, z + w / 2, h, m & 1 ? 'top' : 'alt'); s.deco(x - w / 2 + 0.2, z - 0.15, h, x - w / 2 + 0.5, z + 0.15, top - 1, 'dark'); s.deco(x + w / 2 - 0.5, z - 0.15, h, x + w / 2 - 0.2, z + 0.15, top - 1, 'dark'); if (s.chance(0.6)) s.deco(x - w / 2 - 0.4, z - w / 2 - 0.4, h - 1.8, x + w / 2 * s.r(), z - w / 2 + 0.7, h + 0.5, 'leaf'); hx = x; hy = z; }
      const e = 3.4; a += way * 6.28 / n; const nx = lim(half(cx + Math.cos(a) * (W / 2 - 6)), x0 + 4.5, x0 + W - 4.5), nz = lim(half(cy + Math.sin(a) * (D / 2 - 6)), y0 + 4.5, y0 + D - 4.5); holed(s, x0, y0, x0 + W, y0 + D, lim(half((hx + nx) / 2), x0 + 4, x0 + W - 4) - e, lim(half((hy + nz) / 2), y0 + 4, y0 + D - 4) - e, lim(half((hx + nx) / 2), x0 + 4, x0 + W - 4) + e, lim(half((hy + nz) / 2), y0 + 4, y0 + D - 4) + e, top - 1, top, 'top');
      if (sup === 0) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s.box(x0 + (i ? W - 2.2 : 0.2), y0 + (j ? D - 2.2 : 0.2), y, x0 + (i ? W - 0.2 : 2.2), y0 + (j ? D - 0.2 : 2.2), top - 1, 'body'); if (sup === 1) { s.box(x0 + W - 1.7, y0 + 0.2, y, x0 + W - 0.2, y0 + D * s.num(0.4, 0.9), top - 1, 'body'); s.box(x0 + 0.2, y0 + D - 1.7, y, x0 + W * s.num(0.4, 0.8), y0 + D - 0.2, top - 1, 'stone'); } if (sup === 2) s.box(cx - 2, cy - 2, y, cx + 2, cy + 2, top - 1, 'body');
      for (let m = s.int(2, 6); m--;) { const x = s.num(x0 + 1, x0 + W - 3), z = s.pick([y0 - 0.3, y0 + D - 0.3]); s.deco(Math.max(0, x), Math.max(0, z), top - s.num(2, 6), x + s.num(1, 2.5), Math.max(0, z) + 0.6, top + 0.3, 'leaf'); }
    }
    if (s.top - H > 9) for (let m = s.int(1, 3); m--;) s.tree(cx + s.num(-3, 3), cy + s.num(-3, 3), H, s.num(0.7, 1));
  });
  // A tower crane, level or luffing, with its loads hung at climbing height
  A('quad', 'Tower crane', { tags: ['climb', 'gap', 'tall'] }, s => {
    const r = rise(s), H = goal(s, 0.9), U = s.int(34, 44), T = seat(s, U, 12, false, 14), mu = -U / 2 + s.int(8, 11), luff = s.chance(0.4) ? s.num(0.3, 0.6) : 0, tip = U / 2, jy = luff ? Math.max(9, Math.floor(Math.min(H * 0.7, s.top - 3 - luff * (tip - mu - 2)))) : H, jib = u => luff ? jy + (u - mu - 2) * luff : jy, cols = [mu + 6.5, mu + 13.5, mu + 20.5].filter(u => u < tip - 2.5), sway = s.num(0, 1.8); T.floor(-U / 2, -6, mu + s.int(6, 14), 6);
    for (const [a, b] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) T.box(mu + a - 0.4, b - 0.4, 0, mu + a + 0.4, b + 0.4, jy - 1.2, 'accent', { thin: true }); for (let y = r * 2; y < jy - 4; y += r * 2) T.box(mu - 2.4, -2.4, y - 0.6, mu + 2.4, 2.4, y, 'trim');
    if (luff) T.ramp('a', mu + 2, jy, tip, jib(tip), -1.5, 1.5, 'accent'); else { T.box(mu + 2.4, -1.5, jy - 1.2, tip, 1.5, jy, 'accent'); for (let u = mu + 4; u < tip - 3; u += 5) T.deco(u, -0.9, jy - 2.4, u + 3, 0.9, jy - 1.2, 'trim'); } T.box(-U / 2, -1.5, jy - 1.2, mu + 2.4, 1.5, jy, 'accent'); T.box(-U / 2 + 0.5, -2.4, jy - 5, -U / 2 + 4.5, 2.4, jy - 1.2, 'stone'); // counterweight
    T.box(mu - 2.2, 1.6, jy, mu + 2.2, 4.8, jy + 3.2, 'glass'); if (s.top - jy > 8) { T.box(mu - 1, -1, jy, mu + 1, 1, jy + 6, 'accent', { thin: true }); if (!luff) T.deco(mu + 1, -0.2, jy + 4, (mu + tip) / 2, 0.2, jy + 4.4, 'dark'); T.deco(-U / 2 + 2, -0.2, jy + 4, mu - 1, 0.2, jy + 4.4, 'dark'); }
    let y = 0, k = 0; const last = {}; while (k < 26) { const m = k % (2 * cols.length - 2 || 1), c = cols[m < cols.length ? m : 2 * cols.length - 2 - m], h = half(y + r); if (h > jib(c) - 3.2) break; const w = half(s.num(4, 5.5)), v = half(Math.sin(k * 1.7) * sway), kind = s.int(0, 3), t = kind === 1 ? 2.6 : 1; T.box(c - w / 2, v - (kind === 1 ? 1.4 : w / 2), h - t, c + w / 2, v + (kind === 1 ? 1.4 : w / 2), h, kind === 1 ? s.pick(['alt', 'accent', 'leaf']) : 'wood'); if (last[c]) T.deco(last[c][0] - 0.12, last[c][1] - 0.12, last[c][2], last[c][0] + 0.12, last[c][1] + 0.12, h - t, 'dark'); last[c] = [c, v, h]; y = h; k++; }
    for (const c in last) T.deco(last[c][0] - 0.12, last[c][1] - 0.12, last[c][2], last[c][0] + 0.12, last[c][1] + 0.12, jib(+c) - (luff ? 1.8 : 2.4), 'dark'); if (!luff && s.chance(0.5)) T.hoop(tip - 4, 0, jy + 3.4, 'a', 2.4);
  });
  // Giant chain links standing on end, one through the next
  A('quad', 'Great chain', { tags: ['climb', 'tall', 'gap'], skill: 2 }, s => {
    const n = s.top > 30 ? s.int(1, 3) : s.int(2, 4), b = half(s.num(1.6, 2.1)), W = s.int(6, 7), L = s.int(8, 9), P = L - 2 * b, spots = s.pick([[[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 1], [2, 0], [3, 1]], [[0, 0], [1, 0], [1, 1], [0, 1]]]), g = 9.5, o = s.int(4, 7), rows = Math.max(...spots.slice(0, n).map(q => q[1])), cols = Math.max(...spots.slice(0, n).map(q => q[0])), H = goal(s), m1 = s.pick(['stone', 'accent', 'body']), m2 = s.pick(['alt', 'white', m1]); base(s, o - 4, o - 4, Math.min(V, o + cols * g + 4), Math.min(V, o + rows * g + 4));
    for (let k = 0; k < n; k++) {
      const x = o + spots[k][0] * g, y = o + spots[k][1] * g, tall = H * (k ? s.num(0.5, 1) : 1), start = k && s.chance(0.4) ? s.int(3, 6) : -1; let m = 0; for (; start + m * P + L < Math.max(tall, 12) && m < 16; m++) { const T = turn(s, x, y, (m + k) & 1), h = start + m * P, w = W / 2, d = b / 2, mt = m & 1 ? m2 : m1; T.box(-w, -d, h, w, d, h + b, mt); T.box(-w, -d, h + L - b, w, d, h + L, mt); T.box(-w, -d, h + b, -w + b, d, h + L - b, mt); T.box(w - b, -d, h + b, w, d, h + L - b, mt); }
      const top = start + (m - 1) * P + L; if (k === 0) { s.box(x - 3, y - 3, top, x + 3, y + 3, top + 1, 'top'); crown(s, x, y, top + 1, 6); }
    }
  });
  // Pipes that turn every which way, like the old screen saver
  A('quad', 'Pipe maze', { tags: ['climb', 'gap', 'tall'] }, s => {
    const c = s.pick([5, 6, 7]), vz = half(s.num(3.4, 4.4)), N = Math.floor((V - 3) / c), H = Math.floor(goal(s) / vz), t = half(s.num(1, 1.4)) * 2, n = s.int(2, 4), seen = {}, mats = ['accent', 'alt', 'white', 'leaf', 'body'], up = s.num(0.4, 0.65), P = (i, j, k) => [i * c + 1.5, j * c + 1.5, k * vz]; base(s, 0, 0, s.int(8, 20), s.int(8, 20));
    for (let q = 0; q < n; q++) {
      let i = q ? s.int(0, N) : 1, j = q ? s.int(0, N) : 1, k = q ? s.int(0, 2) : 0; const m = mats[q % 5], len = q ? s.int(10, 22) : 60; let flat = 0, path = [[i, j, k]], d = null; seen[[i, j, k]] = 1;
      for (let z = 0; z < len; z++) { const go = [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0]].map(e => [e, s.r()]).sort((a, b) => a[1] - b[1]).map(e => e[0]); const w = flat > 0 && s.chance(up) ? [[0, 0, 1], ...go] : d && d[2] === 0 && s.chance(0.45) ? [d, ...go] : go, e = w.find(([a, b, h]) => { const x = i + a, y = j + b, u = k + h; return x >= 0 && y >= 0 && x <= N && y <= N && u <= H && !seen[[x, y, u]] && !seen[[x, y, u + 1]] ; }); if (!e || k >= H) break; flat = e[2] ? 0 : flat + 1; i += e[0]; j += e[1]; k += e[2]; d = e; seen[[i, j, k]] = 1; path.push([i, j, k]); }
      let a = 0; const r = t / 2; while (a < path.length - 1) { let b = a + 1; const e = path[b].map((v, x) => v - path[a][x]); while (b + 1 < path.length && path[b + 1].every((v, x) => v - path[b][x] === e[x])) b++; const p = P(...path[a]), o = P(...path[b]); s.box(Math.min(p[0], o[0]) - r, Math.min(p[1], o[1]) - r, Math.min(p[2], o[2]) - 0, Math.max(p[0], o[0]) + r, Math.max(p[1], o[1]) + r, Math.max(p[2], o[2]) + t, m); a = b; if (s.chance(0.45)) s.box(o[0] - r - 0.3, o[1] - r - 0.3, o[2] - 0.3, o[0] + r + 0.3, o[1] + r + 0.3, o[2] + t + 0.3, 'trim'); }
      if (!q) { const p = P(...path[path.length - 1]); s.box(Math.max(0, p[0] - 3), Math.max(0, p[1] - 3), p[2] + t, Math.min(V, p[0] + 3), Math.min(V, p[1] + 3), p[2] + t + 1, 'top'); }
    }
  });
  // Tables on stilts, each a jump above the last, legs all the way down
  A('quad', 'Stilt tables', { tags: ['climb', 'gap', 'easy', 'tall'] }, s => {
    const r = rise(s), n = lim(Math.floor(goal(s) / r), 4, 18), P = [], round = s.chance(0.4), mats = s.pick([['wood'], ['top', 'alt'], ['wood', 'accent', 'white']]), lg = s.pick(['wood', 'trim', 'dark']); let x = s.int(5, 9), y = s.int(5, 9), a = s.r() * 1.5; base(s, 0, 0, s.int(10, 26), s.int(10, 26));
    for (let k = 1; k <= n; k++) {
      const w = half(s.num(5.5, 10) - s.hard * 1.5), d = half(s.num(5.5, 10) - s.hard * 1.5); let best = null; for (let t = 0; t < 7; t++) { const e = s.num(4, 7) + (P[0] ? P[P.length - 1].w / 2 : 0), b = round ? a + s.num(0.5, 1.1) : s.r() * 6.28, X = half(lim(x + Math.cos(b) * e * 1.2, w / 2, V - w / 2)), Y = half(lim(y + Math.sin(b) * e * 1.2, d / 2, V - d / 2)); let sc = s.r(); for (const p of P.slice(-6)) { const ox = Math.min(X + w / 2, p.x + p.w / 2) - Math.max(X - w / 2, p.x - p.w / 2), oy = Math.min(Y + d / 2, p.y + p.d / 2) - Math.max(Y - d / 2, p.y - p.d / 2); if (ox > 0 && oy > 0) sc += ox * oy / 8; } if (!best || sc < best.sc) best = { sc, X, Y, b }; }
      x = best.X; y = best.Y; a = best.b; const h = k * r; P.push({ x, y, w, d }); s.box(x - w / 2, y - d / 2, h - 1, x + w / 2, y + d / 2, h, k === n ? 'accent' : mats[k % mats.length]); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.box(x + i * (w / 2 - 0.9) - 0.4, y + j * (d / 2 - 0.9) - 0.4, x > 12 || y > 12 ? -s.int(4, 14) : 0, x + i * (w / 2 - 0.9) + 0.4, y + j * (d / 2 - 0.9) + 0.4, h - 1, lg, { thin: true }); if (s.chance(0.3)) s.deco(x - 0.6, y - 0.6, h, x + 0.6, y + 0.6, h + 1.2, s.pick(['glow', 'leaf', 'white']));
    }
    crown(s, x, y, n * r, 5);
  });

  // ---------- places with a face ----------
  // Buildings round a court, balconies all the way up
  A('quad', 'Balcony court', { tags: ['climb', 'gap', 'tall'] }, s => {
    const cs = s.int(11, 15), dp = s.int(4, 7), c = low2(cs / 2 + dp + 1 + s.num(0, V - cs - 2 * dp - 2)), H = goal(s), r = rise(s), set = s.pick([[0, 2], [1, 3], [0, 1], [0, 1, 2], [0, 1, 2, 3], [3, 0, 1], [0, 1, 2, 3]]), n = set.length, w = cs / 2 + (n > 2 ? 0 : s.int(0, 3)), bd = half(s.num(2.6, 3.6)), lit = s.pick(['glow', 'dark', 'glass']), rail = s.chance(0.6), N = Math.max(3, Math.floor(H / r)), hs = set.map(() => lim(half(N * r + s.int(-3, 6)), 8, s.top - 3)); base(s, c - cs / 2 - dp - 1, c - cs / 2 - dp - 1, c + cs / 2 + dp + 1, c + cs / 2 + dp + 1); hs[N % n] = N * r + 1;
    set.forEach((q, k) => { const T = turn(s, c, c, q), f = cs / 2, m = ['body', 'alt', 'stone', 'body'][k], arch = q > 0 && s.chance(0.5) || n > 3 && q > 1; if (arch) { T.box(-w, f, 4.5, w, f + dp, hs[k], m); T.box(-w, f, 0, 3 - w, f + dp, 4.5, m); T.box(w - 3, f, 0, w, f + dp, 4.5, m); } else T.box(-w, f, 0, w, f + dp, hs[k], m); for (let z = arch ? 6 : 3; z < hs[k] - 3; z += Math.max(4, hs[k] / 6)) for (const u of [-0.6, 0.1]) if (s.chance(0.7)) T.deco(u * w, f - 0.12, z, u * w + 2, f + 0.5, z + 2.2, lit); if (s.top - hs[k] > 7) T.crown(0, f + dp / 2, hs[k], dp); });
    let side = 1; for (let j = 0; j < N; j++) { const T = turn(s, c, c, set[j % n]), h = (j + 1) * r, bw = half(s.num(2, 3.2)), u = n > 2 ? half(s.num(-1.5, 1.5)) : side * half(s.num(0.5, 3)), f = cs / 2; if (j % n === n - 1) side = -side; T.box(u - bw, f - bd, h - 1, u + bw, f - 0.05, h, j & 1 ? 'top' : 'accent'); if (rail) { T.deco(u - bw, f - bd, h, u - bw + 0.3, f - 0.3, h + 0.9, 'trim'); T.deco(u + bw - 0.3, f - bd, h, u + bw, f - 0.3, h + 0.9, 'trim'); } }
  });
  // Bookshelves for giants: walk the shelf, climb the books, up through the gap
  A('quad', 'Giant bookcase', { tags: ['climb', 'easy', 'indoor'] }, s => {
    const sh = half(s.num(5.5, 7)), n = lim(Math.floor(goal(s) / sh), 2, 11), L = s.int(20, 36), D = 7, two = s.chance(0.35), T = seat(s, L, two ? 25 : D + 5), v0 = two ? -12 : -3.5, back = s.int(0, 2), step = s.pick([0, 0, 1]), cols = ['accent', 'alt', 'leaf', 'white', 'body', 'dark'];
    const shelf = (v, dir, N, tw) => { const F = (u0, a, h0, u1, b, h1, m) => T.box(u0, dir > 0 ? v + a : v - a, h0, u1, dir > 0 ? v + b : v - b, h1, m); // a = depth from the open front
      const e = L / 2, wd = 1.2; F(-e, 0.2, 0, -e + wd, D, N * sh + 1, 'wood'); F(e - wd, 0.2, 0, e, D, N * sh + 1, 'wood'); if (back === 1) F(-e + wd, D - 0.6, 0, e - wd, D, N * sh, 'trim');
      for (let k = 0; k < N; k++) { const h = k * sh, up = h + sh, d = (k + tw) & 1 ? -1 : 1, gap = s.num(4.5, 6), q0 = -e + wd + (d < 0 ? gap : 0), q1 = e - wd - (d > 0 ? gap : 0); F(q0, 0, up - 1, q1, D - 0.6, up, 'wood'); const u = d * (e - wd - 1.6); F(u - 1.5, 1.5, h, u + 1.5, D - 0.8, h + half(sh * 0.52), s.pick(cols)); // books by the gap to climb
        for (let m = s.int(1, 3); m--;) { let b = s.num(-e + 7, e - 10); if (s.chance(0.7)) for (let j = s.int(2, 3); j--;) { const w = half(s.num(1, 2)); F(b, D - 3.6, h, b + w - 0.1, D - 0.8, h + s.num(2.4, sh - 1.8), s.pick(cols)); b += w; } else F(b, D - 3.6, h, b + 4, D - 0.8, h + s.num(1, 2), s.pick(cols)); } } };
    shelf(v0, 1, n, 0); if (two) shelf(12, -1, Math.max(2, n - s.int(0, 2)), step); T.crown(0, v0 + 3.2, n * sh, 6);
  });
  // A chest of drawers with some pulled out
  A('quad', 'Open drawers', { tags: ['climb', 'easy', 'tall'] }, s => {
    const rh = half(s.num(3.2, 4) + s.hard * 0.6), n = lim(Math.floor((goal(s) - 1) / rh), 3, 16), cols = s.int(2, 4), cw = s.int(5, 7), W = cols * cw + 2, D = s.int(7, 12), both = s.chance(0.4), T = seat(s, W, D + (both ? 12 : 6)), v0 = both ? -D / 2 : -(D + 6) / 2 + 6, top = 1.5 + n * rh, m1 = s.pick(['wood', 'body', 'stone']), m2 = s.pick(['alt', 'top', 'accent']); T.box(-W / 2, v0, 1.5, W / 2, v0 + D, top, m1); for (const [a, b] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) T.box(a * W / 2, v0 + (b ? D : 0), 0, a * (W / 2 - 1.6), v0 + (b ? D - 1.6 : 1.6), 1.5, 'trim'); T.box(-W / 2 - 0.5 < -23 ? -W / 2 : -W / 2 + 0.3, v0 + 0.5, top, W / 2 - 0.3, v0 + D - 0.5, top + 1, 'accent');
    for (const f of both ? [-1, 1] : [-1]) { const y0 = f < 0 ? v0 : v0 + D, out = (c, k, d, m) => { const u = -W / 2 + 1 + c * cw, h = 1.5 + k * rh; T.box(u + 0.3, y0, h + 0.3, u + cw - 0.3, y0 + f * d, h + rh - 0.2, m); T.deco(u + cw / 2 - 0.8, y0 + f * d, h + rh / 2 - 0.3, u + cw / 2 + 0.8, y0 + f * (d + 0.5), h + rh / 2 + 0.3, 'dark'); if (d > 2.5) T.deco(u + 0.8, y0 + f * 0.1, h + rh - 0.4, u + cw - 0.8, y0 + f * (d - 0.6), h + rh - 0.12, 'dark'); }; let c = s.int(0, cols - 1), was = -1;
      for (let k = 0; k < n; k++) { for (let j = 0; j < cols; j++) { if (j === c) out(j, k, half(s.num(3, 5)), m2); else if (j !== was && s.chance(0.25)) out(j, k, half(s.num(1.5, 4)), 'alt'); else out(j, k, 0.3, k & 1 ? 'alt' : m2); } was = c; c = cols === 2 ? 1 - c : lim(c + s.pick([-1, 1]), 0, cols - 1); if (c === was) c += c ? -1 : 1; } }
    T.crown(0, v0 + D / 2, top + 1, Math.min(D - 1, W) - 1);
  });
  // A mill with its sails stopped mid-turn: climb the body or run up a sail
  A('quad', 'Windmill', { tags: ['climb', 'tall'] }, s => {
    const top0 = goal(s, 1), hh = Math.max(11, Math.round(top0 * 0.62)), len = Math.min(18, hh - 1.5, s.top - hh - 1), bw = s.int(9, 13), W = bw + 10, T = seat(s, 2 * len + 1 > 28 ? 2 * Math.ceil(len) : 28, W), r = rise(s), v0 = -W / 2 + 5, vc = v0 + bw / 2, x = s.chance(0.6), n = s.int(2, 4), H = hh + 4; let e = bw / 2;
    for (let k = 0; k < n; k++) { T.box(-e, vc - e, Math.round(k * H / n), e, vc + e, Math.round((k + 1) * H / n), k & 1 ? 'white' : 'body'); if (k < n - 1) e -= s.pick([0.5, 1]); } T.box(-e - 0.8, vc - e - 0.8, H, e + 0.8, vc + e + 0.8, H + 1.5, 'accent'); if (H + 5 < s.top) T.box(-e + 1.2, vc - e + 1.2, H + 1.5, e - 1.2, vc + e - 1.2, H + 4, 'accent');
    const f = v0 - 0.5, c = 3; T.box(-2, f - 2.6, hh - 2, 2, vc - e + 0.1, hh + 2, 'trim'); if (x) for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (let k = 0; k * c < len * 0.72 - 3; k++) { const u = 2 + k * c, y = 1.5 + k * c; T.box(a * u, f - 2.6, hh + b * y - (b > 0 ? 0 : 1.2) + (b > 0 ? 0 : 0), a * (u + c + 0.6), f, hh + b * y + (b > 0 ? 1.2 : 0), 'wood'); T.deco(a * (u + 0.5), f - 1.6, hh + b * y + (b > 0 ? 1.2 : -1.2), a * (u + c), f - 1.2, hh + b * (y + 3.6), 'white'); }
    else { T.box(-len, f - 2.4, hh - 0.7, -2, f, hh + 0.7, 'wood'); T.box(2, f - 2.4, hh - 0.7, len, f, hh + 0.7, 'wood'); T.box(-0.8, f - 2.4, hh + 2, 0.8, f, hh + len, 'wood'); T.box(-0.8, f - 2.4, hh - len, 0.8, f, hh - 2, 'wood'); T.deco(3, f - 1.5, hh + 0.7, len, f - 1.1, hh + 4, 'white'); T.deco(-len, f - 1.5, hh - 4, -3, f - 1.1, hh - 0.7, 'white'); T.deco(-4, f - 1.5, hh + 3, -0.8, f - 1.1, hh + len, 'white'); T.deco(0.8, f - 1.5, hh - len, 4, f - 1.1, hh - 3, 'white'); }
    const q0 = s.int(0, 2), way = s.pick([1, -1]); let q = q0; const F = [0, 1, 3].map(m => turn(s, T.X(0, vc), T.Y(0, vc), 0)); void F; for (let j = 1; j * r < H + 1; j++) { const y = j * r, b = bw / 2, u = 2.6; const spot = [[[b, vc - u], [b + 3.2, vc + u]], [[-u, vc + b], [u, vc + b + 3.2]], [[-b - 3.2, vc - u], [-b, vc + u]]][q]; T.box(spot[0][0], spot[0][1], y - 1, spot[1][0], spot[1][1], y, 'top'); q = q === 1 ? (way > 0 ? 2 : 0) : 1; if (q === 1 && j > 1 && s.chance(0.4)) q = 1; if (j % 4 === 3) q = 1; }
  });
  // Walls, corner towers and a keep
  A('quad', 'Keep', { tags: ['climb', 'easy', 'gap'] }, s => {
    const W = s.int(26, 38), t = 3.5, c = low2(W / 2 + s.num(0, V - W)), hw = half(s.num(5, 8)), H = goal(s), e = W / 2, tw = s.int(6, 8), sl = Math.ceil(hw / 0.62), r = rise(s), gate = s.int(2, 3), mt = s.pick(['stone', 'body', 'alt']), ruin = s.num(0, 0.3); base(s, c - e, c - e, c + e, c + e);
    for (let q = 0; q < 4; q++) { const T = turn(s, c, c, q === gate ? gate : q), door = q === ((gate - 1) & 3) || q === ((gate + 1) & 3) && s.chance(0.3); const lo = tw - e, hi = e - tw; if (door) { T.box(lo, e - t, 0, -3, e, hw, mt); T.box(3, e - t, 0, hi, e, hw, mt); if (s.chance(0.7)) T.box(-3, e - t, 4.5, 3, e, hw, 'accent'); } else if (s.chance(ruin)) { T.box(lo, e - t, 0, -2, e, hw, mt); T.box(-2, e - t, 0, hi, e, hw - 3, mt); } else T.box(lo, e - t, 0, hi, e, hw, mt); for (let u = lo + 0.5; u < hi - 1; u += 3) if (!s.chance(ruin)) T.deco(u, e - 0.9, hw, u + 1.4, e - 0.1, hw + 1.1, mt);
      const th = q ? half(lim(hw + s.num(2, 12), 0, s.top - 4)) : half(lim(hw + 3, 0, s.top - 4)); T.box(e - tw, e - tw, 0, e, e, th, q & 1 ? 'body' : 'stone'); if (th - hw > 4.5) for (let y = hw + r, k = 0; y < th - 1; y += r, k++) T.box(e - tw - 2.6, e - tw + (k & 1 ? 0.3 : 3.2), y - 1, e - tw, e - tw + (k & 1 ? 2.9 : 5.8), y, 'top'); if (s.top - th > 5 && s.chance(0.5)) { T.box(e - tw + 0.8, e - tw + 0.8, th, e - 0.8, e - 0.8, th + 1.6, 'accent'); T.box(e - tw + 2.2, e - tw + 2.2, th + 1.6, e - 2.2, e - 2.2, th + 3.4, 'accent'); } }
    { const T = turn(s, c, c, (gate + 2) & 3); T.ramp('a', -sl / 2 - 1, 0, sl / 2 - 1, hw, e - t - 4, e - t, 'top'); } const k = lim(s.int(7, 11), 6, W - 2 * t - 11), G = Math.max(hw + 4, H), n = Math.floor((G - 0.5) / r), q0 = s.int(0, 3), way = s.pick([1, -1]); s.box(c - k / 2, c - k / 2, 0, c + k / 2, c + k / 2, G, 'body'); for (let j = 1; j <= n; j++) turn(s, c, c, q0 + way * j).box(-2, k / 2, j * r - 1, 2, k / 2 + 3, j * r, j % 3 ? 'top' : 'accent'); crown(s, c, c, G, k - 1);
  });
  // A climbing wall: colored holds, a couple of routes, an overhang
  A('quad', 'Hold wall', { tags: ['climb', 'tall'] }, s => {
    const H = goal(s), lay = s.int(0, 2), L = lay === 1 ? s.int(16, 24) : s.int(18, 30), t = 3, o = s.pick([0, 0, 2]), T = seat(s, L, lay ? L : 15, true, lay ? 6 : 9), W = lay ? L : 15, P = [], over = Math.round(H * s.num(0.4, 0.7)), top = H + 1;
    if (lay === 0) P.push([0, -W / 2 + 6, 0]); if (lay === 1) P.push([0, L / 2 - t, 0], [1, L / 2 - t, 0]); if (lay === 2) P.push([0, L / 2 - t, 0], [2, L / 2 - t, 0]); // [turn, distance to the face]
    P.forEach(([q, f], k) => { const F = turn(s, T.cx, T.cy, 0), G = lay ? turn(s, T.cx, T.cy, q + (T.ea === T.eb ? 0 : 0)) : T; void F; const e = L / 2 - (lay === 1 && k ? t : 0), hh = k ? half(H * s.num(0.6, 1)) : H; G.box(-L / 2, f, 0, e, f + t, o ? over : hh, 'body'); if (o) G.box(-L / 2, f - o, over, e, f + t, hh, 'alt'); if (lay === 0) G.box(-L / 2 + 1, f + t, hh - 1, L / 2 - 1, f + t + 4, hh, 'top');
      for (let z = s.int(2, 3); z--;) { let u = s.num(-L / 3, L / 4), y = 0, d = s.pick([1, -1]); const m = ['accent', 'leaf', 'alt'][z % 3], j = s.num(0.8, 1) + s.hard * 0.15, w = half(s.num(2, 3.2) - s.hard * 0.5); while (y < hh - 3.5) { y += half(s.num(2.4, 3.6) * j); u += d * s.num(2.8, 5); if (u > e - 2 || u < -L / 2 + 2) { d = -d; u += d * 6; } if (s.chance(0.25)) d = -d; const ff = o && y > over - 0.5 ? f - o : f; if (y < hh - 0.8) G.box(half(u) - w / 2, ff - s.num(1.6, 2.6), y - 1, half(u) + w / 2, ff + 0.1, y, m); } } });
    void top; s.chance(0.6) && T.crown(0, P[0][1] + t / 2, H, 4);
  });
  // Doorways, each taller than the last: hop from lintel to lintel
  A('quad', 'Gate ladder', { tags: ['climb', 'gap', 'easy'] }, s => {
    const r = rise(s), t = half(s.num(2, 3)), lay = s.int(0, 2), H = Math.min(goal(s), 50), gate = (T, u, v, span, h, m) => { T.box(u - t / 2, v - span / 2, 0, u + t / 2, v - span / 2 + 2, h - 2, m); T.box(u - t / 2, v + span / 2 - 2, 0, u + t / 2, v + span / 2, h - 2, m); T.box(u - t / 2 - 0.3, v - span / 2 - 0.6, h - 2, u + t / 2 + 0.3, v + span / 2 + 0.6, h, 'top'); }, mats = s.pick([['body'], ['stone', 'body'], ['alt', 'accent']]);
    if (lay < 2) { const g = s.int(5, 6) + (s.hard * 2 | 0), n = lim(Math.floor(H / r), 3, Math.floor(42 / g)), sp0 = s.int(6, 9), gr = lay ? s.num(1.5, 3.5) : 0, S = Math.ceil(sp0 + gr * n + 4), T = seat(s, n * g + 2, Math.min(44, S)); for (let k = 0; k < n; k++) { const sp = Math.min(S - 1.6, half(sp0 + (lay ? gr * k : s.num(0, 3)))); gate(T, -n * g / 2 + g / 2 + k * g, lay ? 0 : half(s.num(-(S - sp - 1.4) / 2, (S - sp - 1.4) / 2)), sp, 3 + (k + 0.3) * r - (k ? 0 : 1), mats[k % mats.length]); } }
    else { const R = s.int(11, 15), c = low2(R + 6.5 + s.num(0, V - 2 * R - 13)), n = lim(Math.floor(H / r), 4, 12), way = s.pick([1, -1]), a0 = s.int(0, 7); base(s, c - R - 5, c - R - 5, c + R + 5, c + R + 5); for (let k = 0; k < n; k++) { const q = mod(a0 + way * k, 8), rr = R - (k > 7 ? 7 : 0), T = turn(s, c, c, q >> 1), sp = 7; if (q & 1) gate(T, half(rr * 0.75), half(rr * 0.75), sp, 3 + k * r, mats[k % mats.length]); else gate(T, rr, 0, sp, 3 + k * r, mats[k % mats.length]); } if (s.chance(0.5)) s.box(c - 2, c - 2, 0, c + 2, c + 2, 3 + n * r > s.top - 1 ? s.top - 1 : 3 + n * r, 'body'); }
  });

  // ---------- living and mechanical ----------
  // Trunks with ledges, big leaf roofs and plank bridges between them
  A('quad', 'Treehouse', { tags: ['climb', 'gap', 'tall'] }, s => {
    const H = goal(s), r = rise(s), n = s.int(1, 3), spots = s.pick([[[10, 10], [27, 12], [19, 30]], [[10, 12], [12, 32], [31, 30]], [[14, 12], [34, 14], [32, 34]], [[17, 17], [36, 19], [17, 36]]]), top = []; base(s, spots[0][0] - 9 < 0 ? 0 : spots[0][0] - 9, spots[0][1] - 9 < 0 ? 0 : spots[0][1] - 9, spots[0][0] + 7, spots[0][1] + 7); const hut = s.chance(0.6), way = s.pick([1, -1]);
    for (let k = 0; k < n; k++) {
      const [x, y] = spots[k], t = s.int(3, 5) / 2 + (H > 30 ? 0.5 : 0), Ht = Math.max(12, half(H * (k ? s.num(0.55, 1.05) : 1))), F = q => turn(s, x, y, q), root = k ? -s.int(4, 13) : 0; s.box(x - t, y - t, root, x + t, y + t, Ht, 'wood'); if (!k || s.chance(0.5)) for (let q = 0; q < 4; q++) if (s.chance(0.7)) F(q).box(-1, t, root, 1, t + s.int(1, 3), root + s.int(1, 3), 'wood');
      const w = s.int(5, 7), cap = Math.min(s.top, Ht + 7); s.box(x - w, y - w, Ht - 1, x + w, y + w, Ht + 2.5, 'leaf'); const ox = s.int(-2, 2), oy = s.int(-2, 2); if (cap - Ht > 5) s.box(x - w + 2 + ox, y - w + 2 + oy, Ht + 2.5, x + w - 2 + ox, y + w - 2 + oy, Ht + 5.5, 'leaf'); if (cap - Ht > 6.9) s.box(x - 2 + ox, y - 2 + oy, Ht + 5.5, x + 2 + ox, y + 2 + oy, Ht + 7, 'leaf');
      const N = Math.floor((Ht - 1.5) / r), q0 = s.int(0, 3); for (let j = 1; j <= N; j++) { const T = F(q0 + way * j), h = j * r, far = Ht - h < 5.5, l = far ? w + 3 - t : s.num(3, 4.4); if (far) { T.box(-0.8, t, h - 1.4, 0.8, t + l - 2, h - 0.4, 'wood'); T.box(-2.2, t + l - 4, h - 1.5, 2.2, t + l + 0.4, h, 'leaf'); } else { T.box(-2.2, t, h - 0.8, 2.2, t + l, h, j % 5 ? 'top' : 'accent'); if (s.chance(0.3)) T.deco(-1.6, t + l - 0.9, h - 2.6, -1, t + l - 0.3, h - 0.8, 'glow'); } }
      top.push([x, y, Ht, N, q0]); if (k) { const [a, b, h2] = top[k - 1], y1 = r * Math.max(2, Math.floor(Math.min(Ht, h2) * s.num(0.35, 0.7) / r)) + 0.1; if (Math.abs(x - a) > Math.abs(y - b)) { const m = (y + b) / 2; s.box(Math.min(a, x) + 1, m - 1.3, y1 - 0.6, Math.max(a, x) - 1, m + 1.3, y1, 'wood'); } else { const m = (x + a) / 2; s.box(m - 1.3, Math.min(b, y) + 1, y1 - 0.6, m + 1.3, Math.max(b, y) - 1, y1, 'wood'); } }
    }
    if (hut) { const [x, y, Ht] = top[0]; const h = half(Ht * 0.5); holed(s, x - 5, y - 5, x + 5, y + 5, x - 2.6, y - 2.6, x + 2.6, y + 2.6, h - 0.8, h, 'alt'); }
  });
  // A great backbone: over in an arch, up in a hook, or swaying
  A('quad', 'Backbone', { tags: ['climb', 'tall', 'flow'] }, s => {
    const H = goal(s), f = s.int(0, 3), sp = half(s.num(3.6, 4.2)), v = s.int(16, 21), T = seat(s, 44, 16, false, 10), wv = half(s.num(4, 5)), rib = s.num(2.6, 4.4), g = t => f === 0 ? [-v * Math.cos(t * Math.PI), H * Math.sin(t * Math.PI) - 1] : f === 1 ? t < 0.6 ? [-12 + 3 * Math.sin(t * 5), H * t / 0.6 * 0.8] : [-12 + 3 * Math.sin(3) + (1 - Math.cos((t - 0.6) * 5.2)) * 12, H * 0.8 + H * 0.2 * Math.sin((t - 0.6) * 5.2)] : f === 2 ? [Math.sin(t * 6.28 + 0.4) * 13 - 4, H * t] : [-19 + 38 * t, H * t * (0.8 + 0.2 * Math.cos(t * 9))];
    const start = g(0); T.floor(-22, -7, lim(start[0] + 5, -14, 10), 7); let [pu, ph] = start, k = 0, L = 0; for (let q = 1; q <= 400; q++) { const [u, h] = g(q / 400); if (Math.hypot(u - pu, h - ph) < sp) continue; const dir = Math.abs(h - ph) / sp, w = half(wv - L * 0.05), y = half(h); if (y + 1 > s.top || y < -11) break; const a = lim(half(u), -22 + w / 2, 22 - w / 2);
      T.box(a - w / 2, -2, y - Math.max(2, Math.min(3.6, sp * dir)), a + w / 2, 2, y, k % 4 === 3 ? 'accent' : 'white'); for (const m of [-1, 1]) { const o = dir > 0.6 ? (k & 1 ? 1.4 : -1.4) * m : 0, l = rib * (0.7 + 0.3 * Math.sin(k * 0.6 + 1)); T.box(a + o - 1.2, m * 2, y - 1.6, a + o + 1.2, m * (2 + l), y - 0.4, 'white'); if (dir < 0.75 && y > 4) T.deco(a + o - 0.8, m * (2 + l), y - 5, a + o + 0.8, m * (3 + l), y - 1, 'alt'); } pu = u; ph = h; k++; L++; }
    if (f && ph < s.top - 9) { const a = lim(half(pu), -18, 18); T.box(a - 4, -3.5, half(ph), a + 4, 3.5, half(ph) + 4, 'white'); T.box(a + 1, -4, half(ph) + 1.5, a + 4.2, -1.6, half(ph) + 3.4, 'dark'); T.box(a + 1, 1.6, half(ph) + 1.5, a + 4.2, 4, half(ph) + 3.4, 'dark'); }
  });
  // Two strands winding round nothing, rungs between
  A('quad', 'Double helix', { tags: ['climb', 'gap', 'tall', 'flow'] }, s => {
    const H = goal(s), R = s.num(7, 11), st = s.pick([1, 2, 2, 3]), c = low2(R + 3 + s.num(0, V - 2 * R - 6)), da = s.num(0.55, 0.8) * 9 / R * s.pick([1, -1]), up = s.num(1.5, 2.6) + s.hard * 0.6, n = Math.min(38, Math.floor(H / up)), rung = s.int(3, 5), a0 = s.r() * 6.28, lean = s.num(-0.12, 0.12), mid = s.int(0, 3), w0 = s.num(3, 4.2) - s.hard * 0.4, cone = s.pick([0, 0, 0.5, -0.4]); base(s, c - 6, c - 6, c + 6, c + 6); const cube = s.chance(0.5);
    for (let k = 0; k < n; k++) for (let m = 0; m < st; m++) { const t = k / n, a = a0 + da * k + m * 6.283 / st, rr = R * (1 - Math.max(0, cone) * t + Math.min(0, cone) * (1 - t)), x = half(lim(c + Math.cos(a) * rr + lean * k, w0 / 2, V - w0 / 2)), y = half(lim(c + Math.sin(a) * rr, w0 / 2, V - w0 / 2)), h = half((k + 0.7) * up), e = w0 / 2; s.box(x - e, y - e, h - (cube ? w0 * 0.8 : 1), x + e, y + e, h, ['top', 'accent', 'alt'][m]);
      if (st > 1 && m === 0 && k % rung === rung - 1) { const b = Math.cos(a), d = Math.sin(a); if (Math.abs(b) > 0.86) s.box(c - rr + e, c - 0.7, h - 1.4, c + rr - e, c + 0.7, h - 0.4, 'white'); else if (Math.abs(d) > 0.86) s.box(c - 0.7, c - rr + e, h - 1.4, c + 0.7, c + rr - e, h - 0.4, 'white'); else for (const q of [-0.5, 0, 0.5]) s.box(c + b * rr * q - 1.3, c + d * rr * q - 1.3, h - 1.4, c + b * rr * q + 1.3, c + d * rr * q + 1.3, h - 0.4, 'white'); } }
    if (mid === 0) s.wind(c - 2.5, c - 2.5, 0, c + 2.5, c + 2.5, n * up, [0, 0, 16]); if (mid === 1 && st === 1) s.box(c - 1.5, c - 1.5, 0, c + 1.5, c + 1.5, n * up + 1, 'body'); if (mid === 2) for (let y = 7; y < n * up; y += 10) s.hoop(c, c, y, 'h', 2.8);
  });
  // A great wheel standing on its edge, half of it below the deck
  A('quad', 'Big wheel', { tags: ['climb', 'gap', 'tall'] }, s => {
    const R = s.top < 30 ? s.int(11, 15) : s.int(14, 20), T = seat(s, 2 * R + 6, 14, false, 6), hc = Math.round(lim(s.num(-1, s.top > 30 ? goal(s) - R : s.top - R - 3), R - 12, s.top - R - 4)), n = Math.round(R * 1.5), ng = Math.round(R * 6.28 / s.num(6, 8)), a0 = s.r(), sp = s.pick([2, 4, 4]), out = s.chance(0.5), m1 = s.pick(['accent', 'white', 'alt']); T.floor(-R - 3, 2.8, R + 3, 7);
    for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * 6.283, ch = 6.283 * R / n, u = Math.cos(a) * R, h = hc + Math.sin(a) * R, x = Math.max(1, Math.abs(Math.sin(a)) * ch / 2 + 0.4), y = Math.max(0.8, Math.abs(Math.cos(a)) * ch / 2 + 0.3); T.box(half(u - x), -2.4, half(h - y), half(u + x), 0.4, half(h + y), k & 1 ? m1 : 'body'); }
    for (let k = 0; k < ng; k++) { const a = a0 + k / ng * 6.283, q = out ? R + 0.5 : R - 3, u = half(Math.cos(a) * q), h = half(hc + Math.sin(a) * q - 2); if (h < -12 || h > s.top - 4) continue; T.box(u - 2, -5.4, h - 1, u + 2, 2.6, h, 'top'); T.deco(u - 0.2, -0.8, h, u + 0.2, -0.4, h + 3, 'dark'); if (s.chance(0.4)) T.deco(u - 2, -5.4, h, u - 1.6, 2.4, h + 0.9, 'accent'); }
    T.box(-2.5, -3.4, hc - 2.5, 2.5, 2.6, hc + 2.5, 'accent'); T.box(-R + 1, -1.6, hc - 0.6, -2.5, -0.4, hc + 0.6, 'trim'); T.box(2.5, -1.6, hc - 0.6, R - 1, -0.4, hc + 0.6, 'trim'); if (sp > 2) { T.box(-0.6, -1.6, hc + 2.5, 0.6, -0.4, hc + R - 1, 'trim'); T.box(-0.6, -1.6, hc - R + 1, 0.6, -0.4, hc - 2.5, 'trim'); }
    for (const d of [-1, 1]) { T.box(d * 6, 3, hc > 3 ? 0 : -13, d * 3.4, 5.4, Math.max(hc - 1, 1), 'stone'); } T.box(-6, 2.8, Math.max(hc - 1, 1), 6, 5.8, Math.max(hc - 1, 1) + 1.4, 'stone');
  });
  // Organ pipes, rank behind rank, some of them blowing
  A('quad', 'Organ', { tags: ['climb', 'easy', 'tall', 'flow'] }, s => {
    const pw = s.int(3, 5), n = lim(s.int(6, 11), 5, Math.floor(42 / pw)), rows = s.int(2, 3), H = goal(s), U = n * pw, T = seat(s, U + 2, rows * pw + 9), f = s.int(0, 4), v0 = -(rows * pw + 9) / 2 + 7, r = Math.min(rise(s), H / (n * 0.9)), mid = (n - 1) / 2, blow = s.int(0, 2), keys = s.chance(0.6), mats = s.pick([['body', 'alt'], ['accent', 'white'], ['stone', 'body'], ['white', 'trim']]);
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const e = Math.abs(i - mid), y = [i + j * 1.5, j & 1 ? j * n * 0.7 + (n - 1 - i) : j * n * 0.7 + i, mid - e + j * mid, e + j * mid * 0.9, (i % 4) * 0.8 + j * 3][f], h = lim(half((y + 0.8) * r), 1.5, s.top - 3), u = -U / 2 + i * pw, v = v0 + j * pw, k = 0.15; T.box(u + k, v + k, 0, u + pw - k, v + pw - k, h, mats[(i + j) & 1]); if (!j && h > 5) T.deco(u + pw * 0.3, v - 0.1, 1.5, u + pw * 0.7, v + 0.6, 3, 'dark'); if (blow && s.chance(0.12 * blow) && s.top - h > 8) T.wind(u + 0.5, v + 0.5, h, u + pw - 0.5, v + pw - 0.5, Math.min(s.top, h + s.int(8, 14)), [0, 0, 15]); }
    if (keys) { T.box(-6, v0 - 3.5, 0, 6, v0 - 1.5, 1.8, 'wood'); for (let i = 0; i < 8; i++) T.deco(-5.8 + i * 1.45, v0 - 5, 1, -4.5 + i * 1.45, v0 - 3.5, 1.4, i % 3 ? 'white' : 'dark'); }
  });
  // Vents that lift you from deck to deck, if you steer
  A('quad', 'Vent stack', { tags: ['flow', 'climb', 'tall', 'easy'] }, s => {
    const up = s.int(8, 12), n = lim(Math.floor(goal(s) / up), 1, 8), R = s.int(9, 13), c = low2(R + 6 + s.num(0, V - 2 * R - 12)), k0 = s.int(3, 5), way = s.pick([1, -1]) * 6.283 / k0, a0 = s.r() * 6.28, w = s.int(4, 5), duct = s.chance(0.6), at = m => [half(c + Math.cos(a0 + way * m) * R), half(c + Math.sin(a0 + way * m) * R)]; const [bx, by] = at(0); base(s, Math.max(0, bx - 6), Math.max(0, by - 6), Math.min(V, bx + 6), Math.min(V, by + 6));
    for (let m = 0; m <= n; m++) { const [x, y] = at(m), h = m * up, [p, q] = at(m + 1), d = Math.hypot(p - x, q - y), ux = (p - x) / d, uy = (q - y) / d, vx = half(x + ux * 2.2), vy = half(y + uy * 2.2); if (m) { s.box(x - 5, y - 5, h - 1, x + 5, y + 5, h, 'top'); const z = s.int(2, 4); s.box(x - z, y - z, h - 1 - s.int(2, 5), x + z, y + z, h - 1, 'body'); } if (m === n) { crown(s, x, y, h, 9); break; }
      const g = w / 2; holed(s, vx - g - 0.6, vy - g - 0.6, vx + g + 0.6, vy + g + 0.6, vx - g, vy - g, vx + g, vy + g, h, h + 0.5, 'trim'); s.deco(vx - g, vy - g, h, vx + g, vy + g, h + 0.12, 'dark'); s.wind(vx - g, vy - g, h, vx + g, vy + g, h + up + 1, [ux * 3, uy * 3, 16]); if (s.hard < 0.6) { const X = half(x - ux * 2 - uy * 4), Y = half(y - uy * 2 + ux * 4); s.box(X - 1.5, Y - 1.5, h, X + 1.5, Y + 1.5, h + half(up * 0.4), 'alt'); }
      if (duct) { const e = half(up * 0.5); s.box(x - 0.9, y - 0.9, h - 6 < -14 ? -13 : h - 6, x + 0.9, y + 0.9, h - 5, 'trim'); void e; } }
  });

  // ---------- down, then up ----------
  // Terraces sunk below the deck round a floor that throws you back out
  A('quad', 'Sunken quarry', { tags: ['drop', 'flow', 'easy'] }, s => {
    const n = s.int(3, 4), ds = 13 / n, rw = s.int(3, 4), fl = s.int(6, 8), R = fl + n * rw, c = low2(R + s.num(0, V - 2 * R)), way = s.int(0, 3), q0 = s.int(0, 3), broken = s.num(0, 0.35), F = -13; const X0 = c - R; if (X0 > 0.4) base(s, X0 - 2 < 0 ? 0 : X0 - 2, X0 - 2 < 0 ? 0 : X0 - 2, X0 + 0, X0 + 0);
    s.box(c - fl, c - fl, F - 1, c + fl, c + fl, F, 'top'); for (let k = 0; k < n; k++) { const o = R - k * rw, i = o - rw, h = -k * ds, m = k ? k & 1 ? 'alt' : 'stone' : 'top', lo = Math.max(-14, h - ds - 0.5); for (let q = 0; q < 4; q++) if (!k || !s.chance(broken)) turn(s, c, c, q).box(-o, i, lo, i, o, h, m); }
    const T = turn(s, c, c, q0); if (way === 0 || way === 3) { T.ramp('a', -R, 0.1, -fl + 1, F + 0.1, -3.5, 3.5, 'slide'); T.boost(-fl + 1.5, -2.5, -2.5, 2.5, F, [1, 0], 32); T.kicker(-2, 0, F, [1, 0], 7, 1); } if (way === 1) s.wind(c - 4, c - 4, F, c + 4, c + 4, 6, [0, 0, 20]);
    const H = goal(s), r = rise(s); if (way === 2) { const w = s.int(2, 3); s.box(c - w, c - w, F, c + w, c + w, H, 'body'); for (let j = 0, y = F + r; y < H - 1; y += r, j++) turn(s, c, c, q0 + j).box(-2, w, y - 1, 2, w + 3, y, j & 1 ? 'top' : 'accent'); crown(s, c, c, H, 2 * w); }
    else { const m = Math.min(14, Math.floor(H / r) - 1), a0 = s.r() * 6.28, w = s.int(4, 6); for (let j = 0; j < m; j++) { const a = a0 + j * 0.95, rr = R - 3, x = half(c + Math.cos(a) * rr), y = half(c + Math.sin(a) * rr), h = half((j + 1) * r); if (way !== 1 && s.chance(0.15)) continue; s.box(lim(x - w / 2, 0, V - w), lim(y - w / 2, 0, V - w), h - s.int(1, 3), lim(x - w / 2, 0, V - w) + w, lim(y - w / 2, 0, V - w) + w, h, j % 4 ? 'top' : 'accent'); } }
  });
  // Slide down a trench, hit the kicker, and see how many shelves up the far wall you can make
  A('quad', 'Plunge and fly', { tags: ['drop', 'flow', 'tall'], skill: 2 }, s => {
    const w = s.int(6, 8), up0 = s.pick([0, 0, 6]), sl = s.num(0.62, 0.8), F = -s.int(9, 12), run = Math.ceil((up0 - F) / sl), U = 46, kick = -U / 2 + 4 + run + 5, W = w + s.int(4, 10), T = seat(s, U, W, false), H = goal(s, 1.1), r = rise(s), e = -U / 2, far = Math.max(kick + 16, 16), walls = s.int(0, 2), fw = s.int(9, W), m1 = s.pick(['body', 'stone', 'alt']); T.floor(e, -W / 2, e + 4, W / 2); if (run + 9 + 16 > U - 4) { /* always fits: 28 + 25 */ }
    if (up0) { T.box(e + 0.2, W / 2 - 3.2, 0, e + 3.8, W / 2 - 0.2, 3, 'alt'); T.box(e, -w / 2, up0 - 1, e + 4, w / 2, up0, 'top'); T.box(e + 0.5, -w / 2 + 0.5, 0, e + 1.5, w / 2 - 0.5, up0 - 1, 'body'); }
    const a1 = Math.min(e + 4 + run, far - 21); T.ramp('a', e + 4, up0, a1, F, -w / 2, w / 2, 'slide'); T.box(a1, -w / 2, F - 1, far, w / 2, F, 'stone'); T.boost(a1 + 0.5, -2.5, far - 16.5, 2.5, F, [1, 0], 34); T.kicker(far - 16, 0, F, [1, 0], w - 0.5, 1); if (walls) for (const v of [-1, 1]) if (walls > 1 || v > 0) for (let k = 0; k < 3; k++) { const u0 = e + 5 + k * 9, u1 = u0 + s.int(6, 8); T.box(u0, v * (w / 2 + 0.1), s.int(-14, F), u1, v * Math.min(W / 2, w / 2 + s.int(2, 4)), up0 - k * 2 + s.int(0, 5), k & 1 ? 'stone' : 'body'); }
    T.box(far + 3, -fw / 2, F, Math.min(U / 2, far + 5), fw / 2, H, 'wall'); if (U / 2 > far + 5.4) T.box(far + 5, -fw / 2, F - 1, U / 2, fw / 2, H - 1, m1); let q = s.pick([1, -1]); for (let y = r; y < H - 1; y += r) { T.box(far - 0.2, q > 0 ? 0.6 : -fw / 2, y - 1, far + 3, q > 0 ? fw / 2 : -0.6, y, 'top'); q = -q; } T.box(far + 0.5, -fw / 2, H - 0.8, far + 3, fw / 2, H, 'accent');
    T.crown(Math.min(U / 2 - 3, far + 4.5), 0, H, 4);
  });
  // Two rock faces and the kicks between them, there and back, higher each time
  A('quad', 'Kick canyon', { tags: ['wall', 'climb', 'hard', 'tall'], skill: 2 }, s => {
    const g = half(s.num(6.4, 8)), t = s.int(3, 6), L = s.int(20, 36), W = g + 2 * t + 1, T = seat(s, L, W), H = goal(s), r = half(s.num(3.6, 4.6)), n = Math.max(3, Math.floor(H / r)), segs = s.int(3, 5), sl = L / segs, rest = s.hard < 0.5 ? 2 : 3, taper = s.chance(0.5);
    for (const v of [-1, 1]) for (let k = 0; k < segs; k++) { const h = lim(half(H * s.num(0.65, 1) * (taper ? 0.5 + 0.5 * k / (segs - 1) : 1) + 3), 6, s.top - 1), lift = k && k < segs - 1 && s.chance(0.25) ? 5 : 0; T.box(-L / 2 + k * sl, v * (g / 2 + 0.6), lift, -L / 2 + (k + 1) * sl, v * (W / 2 - s.int(0, t - 2)), h, (k + (v > 0)) & 1 ? 'body' : 'stone'); }
    const span = L - 7, m = Math.max(2, Math.round(span / 5.5)); for (let k = 0; k < n; k++) { const z = k % (2 * m), p = (z < m ? z : 2 * m - z) / m, u = half(-L / 2 + 3.5 + p * span), v = k & 1 ? 1 : -1, h = k * r; T.box(u - 3.5, v * (g / 2 - 0.2), h, u + 3.5, v * (g / 2 + 0.6), Math.min(s.top, h + 7.5), 'wall'); if (k % (rest + 1) === rest) T.box(u - 1.6, -g / 2 - 0.5, h + 0.5, u + 1.6, g / 2 + 0.5, h + 1.5, 'top'); }
  });
}
