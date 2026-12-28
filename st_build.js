// Places and objects: buildings, machines, creatures and giant household things, all corner stages.
// Each one picks a plan first (what kind of place), then its parts, damage and crown, then the measurements.
{
  const A = World.add, TAU = Math.PI * 2, lim = (v, a, b) => Math.max(a, Math.min(b, v)), half = v => Math.round(v * 2) / 2;
  const FOUR = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

  // ---------- helpers ----------
  // The same toolkit seen from a turned and shifted spot: u forward, v sideways. q = quarter turns
  function F(s, ca, cb, q = 0, dh = 0) {
    const c = [1, 0, -1, 0][q & 3], n = [0, 1, 0, -1][q & 3], X = (u, v) => ca + u * c - v * n, Y = (u, v) => cb + u * n + v * c, D = d => [d[0] * c - d[1] * n, d[0] * n + d[1] * c];
    return {
      s, box: (u0, v0, h0, u1, v1, h1, m, k) => s.box(X(u0, v0), Y(u0, v0), h0 + dh, X(u1, v1), Y(u1, v1), h1 + dh, m, k),
      deco: (u0, v0, h0, u1, v1, h1, m) => s.deco(X(u0, v0), Y(u0, v0), h0 + dh, X(u1, v1), Y(u1, v1), h1 + dh, m),
      ramp(ax, p0, h0, p1, h1, q0, q1, m, k) { const U = ax === 'u', P = p => U ? (c ? ca + p * c : cb + p * n) : (c ? cb + p * c : ca - p * n), Q = p => U ? (c ? cb + p * c : ca - p * n) : (c ? ca + p * c : cb + p * n); s.ramp(U === (c !== 0) ? 'a' : 'b', P(p0), h0 + dh, P(p1), h1 + dh, Q(q0), Q(q1), m, k); },
      kicker: (u, v, h, d, size, pow) => s.kicker(X(u, v), Y(u, v), h + dh, D(d), size, pow), pad: (u, v, h, rise, size) => s.pad(X(u, v), Y(u, v), h + dh, rise, size),
      boost: (u0, v0, u1, v1, h, d, pow) => s.boost(X(u0, v0), Y(u0, v0), X(u1, v1), Y(u1, v1), h + dh, D(d), pow),
      hoop: (u, v, h, ax, size) => s.hoop(X(u, v), Y(u, v), h + dh, ax === 'h' ? 'h' : (ax === 'u') === (c !== 0) ? 'a' : 'b', size),
      wind(u0, v0, h0, u1, v1, h1, v) { const a = [X(u0, v0), X(u1, v1)], b = [Y(u0, v0), Y(u1, v1)], d = D(v); s.wind(Math.min(...a), Math.min(...b), h0 + dh, Math.max(...a), Math.max(...b), h1 + dh, [d[0], d[1], v[2]]); },
      tree: (u, v, h, k) => s.tree(X(u, v), Y(u, v), h + dh, k), at: (u, v, q2 = 0, d2 = 0) => F(s, X(u, v), Y(u, v), q + q2, dh + d2)
    };
  }
  // Block standing on h, centerd on (u,v)
  const put = (o, u, v, h, wu, wv, t, m, k) => o.box(u - wu / 2, v - wv / 2, h, u + wu / 2, v + wv / 2, h + t, m, k);
  // Rounded slab, and the same standing on edge (facing v)
  const rounds = r => r < 2 ? [[r, r]] : r < 6 ? [[r, r * 0.55], [r * 0.55, r]] : [[r, r * 0.42], [r * 0.42, r], [r * 0.76, r * 0.76]];
  const disc = (o, u, v, r, h0, h1, m, k) => { for (const [x, y] of rounds(r)) o.box(u - x, v - y, h0, u + x, v + y, h1, m, k); };
  const coin = (o, u, v, h, r, t, m, k) => { for (const [x, y] of rounds(r)) o.box(u - x, v, h - y, u + x, v + t, h + y, m, k); };
  // Eight-piece ring. skip(n) leaves a piece out
  const ring = (o, u, v, r, w, h0, h1, m, skip) => { const k = r * 0.45, d = r * 0.86; for (let n = 0; n < 8; n++) { if (skip && skip(n)) continue; const f = o.at(u, v, n >> 1); n & 1 ? f.box(k, k, h0, d, d, h1, m) : f.box(r - w, -k, h0, r, k, h1, m); } };
  // Ramps winding up a square core of half-width r, landing at each corner. Returns the height reached
  function coil(o, r, w, h0, h1, m, up = 3, q = 0, d = 1, skip) { let h = h0, n = 0; up = Math.min(up, r * 1.4); while (h < h1 - 0.4 && n < 60) { const t = Math.min(h1, h + up), f = o.at(0, 0, q - d * n); if (!skip || !skip(n)) f.ramp('u', -d * r, h, d * r, t, r, r + w, m); f.box(d * r, r, t - 1, d * (r + w), r + w, t, m); h = t; n++; } return n; }
  // Ledges sticking out of a square core, going round it
  function ledges(o, r, h0, n, st, w, dp, m, q = 0, d = 1, per = 1) { for (let i = 0; i < n; i++) { const f = o.at(0, 0, q + d * Math.floor(i / per)), u = -(i % per - (per - 1) / 2) * d * 2 * r / per, h = half(h0 + (i + 1) * st); f.box(u - w / 2, r, h - 1, u + w / 2, r + dp, h, typeof m === 'function' ? m(i) : m); } }
  // The ground a place stands on: ragged, cut or square, with paths and patches, over one of several undersides.
  // tight = things stand right out to the edge, so keep it whole
  function ground(s, e, f = e, m = 'top', deep = s.pick(['body', 'body', 'stone', 'trim']), tight = false) {
    e = Math.min(46, e); f = Math.min(46, f); const t = s.pick([1, 1, 2, 3]), k = s.int(0, 5), g = Math.min(e, f), edge = tight || g < 24 ? 0 : s.int(0, 3);
    if (edge === 0) s.box(0, 0, -t, e, f, 0, m); else if (edge === 1) { const c = s.int(4, 8); s.box(0, 0, -t, e, f - c, 0, m); s.box(0, 0, -t, e - c, f, 0, m); }
    else if (edge === 2) { const c = s.int(3, 5); s.box(0, 0, -t, e - c, f - c, 0, m); for (let n = 0; n < 3; n++) { const l = (f - c) / 3, r = (e - c) / 3; s.box(e - c, n * l + s.int(0, 2), -t, e - s.int(0, c - 1), (n + 1) * l - s.int(0, 2), 0, m); s.box(n * r + s.int(0, 2), f - c, -t, (n + 1) * r - s.int(0, 2), f - s.int(0, c - 1), 0, m); } }
    else { const c = s.int(5, 9); s.box(0, 0, -t, e, f - c, 0, m); s.box(0, 0, -t, e - c, f, 0, m); s.box(e - c, f - c, -t - 1.5, e, f, -1.5, m); }
    const p = s.int(0, 3); if (p === 1) { const y = s.int(3, 9), w = s.int(3, 5); s.deco(0, y, 0, e * 0.55, y + w, 0.05, 'alt'); s.deco(e * 0.55 - w, 0, 0, e * 0.55, y, 0.05, 'alt'); } else if (p === 2) for (let n = 0; n < 3; n++) { const w = s.int(5, 11), d = s.int(5, 11); if (w + 6 > e || d + 6 > f) continue; const x = s.num(0, e - w - 5), y = s.num(0, f - d - 5); s.deco(x, y, 0, x + w, y + d, 0.05 + n * 0.05, ['leaf', 'alt', 'trim'][n]); }
    if (k === 0) { let x = s.int(2, 4), h = -t; for (let n = s.int(2, 3); n-- && g - x * 2 > 5;) { const d = s.int(2, 4); s.box(x, x, h - d, e - x, f - x, h, deep); h -= d; x += s.int(3, 6); } }
    else if (k === 1) for (const [x, y] of [[3, 3], [e - 7, 3], [3, f - 7], [e - 7, f - 7]]) s.box(x, y, -s.int(8, 14), x + 4, y + 4, -t, deep);
    else if (k === 2) { const x = e / 2, y = f / 2, w = Math.min(s.int(4, 7), g / 2 - 4.5); s.box(x - w, y - w, -14, x + w, y + w, -t - 2, deep); s.box(x - w - 4, y - w - 4, -t - 2, x + w + 4, y + w + 4, -t, deep); }
    else if (k === 3) { for (let n = 0; n < 3; n++) { const y = 3 + n * (f - 9) / 2; s.box(1, y, -t - 2.5, e - 1, y + 3, -t, deep); } s.box(e / 2 - 2, 3, -t - 5, e / 2 + 2, f - 3, -t - 2.5, deep); }
    else if (k === 4) for (let n = s.int(4, 8); n--;) { const w = s.int(2, 5), x = s.num(1, e - w - 1), y = s.num(1, f - w - 1); s.deco(x, y, -t - s.int(2, 10), x + w, y + w, -t, n & 1 ? deep : 'leaf'); }
    else s.box(1.5, 1.5, -t - 2, e - 1.5, f - 1.5, -t, 'trim');
  }
  const skin = s => s.pick([['stone', 'top'], ['body', 'alt'], ['alt', 'accent'], ['white', 'accent'], ['body', 'top'], ['stone', 'accent'], ['top', 'trim'], ['wood', 'alt']]);
  const paint = s => s.pick(['accent', 'alt', 'body', 'leaf', 'white', 'top']);
  // Rows of dark panes on the face v (looking toward -v)
  const panes = (o, u0, u1, v, h0, h1, su, sh, m = 'dark') => { for (let h = h0; h + 1.6 <= h1; h += sh) for (let u = u0; u + 1.4 <= u1; u += su) o.deco(u, v - 0.15, h, u + 1.4, v + 0.1, h + 1.6, m); };
  // Blocks along a sloping line, for cables, arms and struts
  const strut = (o, u0, v0, h0, u1, v1, h1, w, n, m, solid) => { for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, u = u0 + (u1 - u0) * t, v = v0 + (v1 - v0) * t, h = h0 + (h1 - h0) * t, x = Math.max(w, Math.abs(u1 - u0) / n * 1.05) / 2, y = Math.max(w, Math.abs(v1 - v0) / n * 1.05) / 2, z = Math.max(w, Math.abs(h1 - h0) / n * 1.05) / 2; o[solid ? 'box' : 'deco'](u - x, v - y, h - z, u + x, v + y, h + z, m); } };

  // ---------- temples and ruins ----------
  // Whole, pushed into a corner, wound with a road, split by a canyon, or a pair
  A('quad', 'Step pyramid', { tags: ['temple', 'climb', 'place'] }, s => {
    const T = s.top, kind = s.int(0, 4), [m1, m2] = skin(s), tall = T > 30, mat = m => m % 2 ? m2 : m1, st = s.pick([2, 3, 3, 4]), d = Math.max(Math.ceil(st / 0.8), s.int(3, 5));
    const crown = (o, h, r) => {
      const c = s.int(0, 4), room = T - h;
      if (c === 0 && r >= 4.5) { for (const [x, y] of FOUR) put(o, x * (r - 1), y * (r - 1), h, 1.5, 1.5, 4, 'stone'); put(o, 0, 0, h + 4, 2 * r + 1, 2 * r + 1, 1, m2); put(o, 0, 0, h + 5, r, r, 1.5, 'accent'); }
      else if (c === 1) { put(o, 0, 0, h, 3, 3, 1.5, m2); put(o, 0, 0, h + 1.5, 2, 2, Math.min(room - 3, s.int(4, 9)), 'accent'); }
      else if (c === 2) o.tree(0, 0, h, Math.min(1.1, room / 9.5));
      else if (c === 3) for (const [x, y] of FOUR) { put(o, x * (r - 1), y * (r - 1), h, 1.6, 1.6, 2, 'stone'); o.deco(x * (r - 1) - 0.6, y * (r - 1) - 0.6, h + 2, x * (r - 1) + 0.6, y * (r - 1) + 0.6, h + 3.4, 'glow'); }
      else o.hoop(0, 0, h + 6, 'h', 3);
    };
    const pile = (o, R, n, gap, stairs) => {
      for (let m = 0; m < n; m++) { const r = R - m * d; if (gap) { o.box(-r, -r, m * st, -gap / 2, r, (m + 1) * st, mat(m)); o.box(gap / 2, -r, m * st, r, r, (m + 1) * st, mat(m)); } else o.box(-r, -r, m * st, r, r, (m + 1) * st, mat(m)); }
      for (const q of stairs) o.at(0, 0, q).ramp('u', -R - d, 0, -(R - (n - 1) * d), n * st, -Math.min(4, R - (n - 1) * d - 0.5), Math.min(4, R - (n - 1) * d - 0.5), 'alt');
      crown(gap ? o.at((gap / 2 + R - (n - 1) * d) / 2, 0) : o, n * st, gap ? 3 : R - (n - 1) * d);
      if (gap) o.box(-gap / 2, -2.5, n * st - 1, gap / 2, 2.5, n * st, 'wood');
    };
    if (kind === 1) {
      const e = s.int(36, 45), n = Math.min((T - 9) / st | 0, (e - 12) / d | 0), y = s.int(n * d, e - 7); s.box(0, 0, -2, e, e, 0, m2); s.box(4, 4, -s.int(6, 12), e - 4, e - 4, -2, 'body');
      for (let m = 0; m < n; m++) s.box((m + 1) * d, (m + 1) * d, m * st, e, e, (m + 1) * st, mat(m)); s.ramp('a', 0, 0, n * d, n * st, y, y + 6, 'alt'); const r = (e - n * d) / 2; crown(F(s, e - r, e - r), n * st, Math.min(6, r));
    } else if (kind === 2) {
      const w = 5, r0 = s.int(14, 17), c = r0 + w + 0.5, up = s.pick([3, 3.5, 4]), o = F(s, c, c), q = s.int(0, 3), g = s.pick([1, -1]), turns = tall ? (r0 - 2) / w | 0 : 1; ground(s, c * 2, c * 2, m2);
      let h = 0; for (let t = 0; t < turns; t++) { const r = r0 - t * w; o.box(-r, -r, h, r, r, h + up * 4, mat(t)); coil(o, r, w, h, h + up * 4, 'top', up, q, g); h += up * 4; } crown(o, h, Math.min(5, r0 - (turns - 1) * w));
    } else if (kind === 4) {
      const R = 10, n = Math.min(3, (T - 9) / st | 0), b = s.pick([[34, 34], [34, 12], [34, 23]]); ground(s, 46, Math.max(24, b[1] + 11), m2); const e = 11.5, k = Math.min(n, 1 + (R - 3) / d | 0);
      pile(F(s, e, e), R - 2, Math.min(k, 1 + (R - 5) / d | 0), 0, []); pile(F(s, b[0], b[1]), R, k, 0, [b[1] > 20 ? s.int(0, 1) : 0]); strut(F(s, 0, 0), e, e, st * 2 + 0.5, b[0], b[1], st * 2 + 2.5, 2.5, 5, 'wood', 1);
    } else {
      const R = Math.min(s.int(15, 20), 23 - d), n = Math.min((T - 9) / st | 0, 1 + (R - 4) / d | 0), c = R + d; ground(s, c * 2, c * 2, m2);
      pile(F(s, c, c), R, n, kind === 3 ? 6.5 : 0, s.pick([[0], [0, 1], [0, 2], [1], [0, 1, 2, 3]]));
    }
  });

  // Columns snapped off in rising steps, so the ruin is its own staircase
  A('quad', 'Fallen colonnade', { tags: ['ruin', 'temple', 'climb'] }, s => {
    const plan = s.int(0, 4), H = Math.min(s.int(9, 15) + (s.top > 30 ? s.int(0, 12) : 0), s.top - 7), w = s.pick([2, 2.5, 3]), m1 = s.pick(['stone', 'white', 'alt', 'body']), m2 = s.pick(['accent', 'trim', 'top', 'white']), P = [], join = [];
    const o = F(s, 0, 0); let e = 40, f = 40; const add = (x, y) => P.push({ x, y }) - 1;
    if (plan === 0) { const nx = s.int(3, 5), ny = s.int(3, 4), g = s.num(6.5, 8); let first = P.length; for (let i = 0; i < nx; i++) add(5 + i * g, 5); for (let i = 1; i < ny; i++) add(5 + (nx - 1) * g, 5 + i * g); for (let i = nx - 2; i >= 0; i--) add(5 + i * g, 5 + (ny - 1) * g); for (let i = ny - 2; i > 0; i--) add(5, 5 + i * g); P.forEach((_, i) => join.push([i, (i + 1) % P.length])); e = 9 + (nx - 1) * g; f = 9 + (ny - 1) * g; }
    else if (plan === 1) { const n = s.int(4, 6), g = 36 / (n - 1), b = s.int(9, 14); for (const y of [5, 5 + b]) for (let i = 0; i < n; i++) { const k = add(5 + i * g, y); if (i) join.push([k - 1, k]); } for (let i = 0; i < n; i++) if (s.chance(0.5)) join.push([i, i + n]); e = 46; f = 10 + b; }
    else if (plan === 2) { const n = s.int(7, 11), R = s.num(12, 16.5), q = s.r(); for (let i = 0; i < n; i++) { add(R + 5 + Math.cos((i + q) / n * TAU) * R, R + 5 + Math.sin((i + q) / n * TAU) * R); join.push([i, (i + 1) % n]); } e = f = R * 2 + 10; }
    else if (plan === 3) { const nx = s.int(3, 4), ny = s.int(3, 4), g = s.num(8, 11); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = add(5 + i * g, 5 + j * g); if (i && s.chance(0.6)) join.push([k - 1, k]); if (j && s.chance(0.3)) join.push([k - nx, k]); } e = 10 + (nx - 1) * g; f = 10 + (ny - 1) * g; }
    else { const n = s.int(3, 5), g = Math.min(s.num(7, 8.5), 37 / n); for (let i = n; i > 0; i--) { const k = add(5 + i * g, 5); if (i < n) join.push([k - 1, k]); } for (let i = 0; i <= n; i++) { const k = add(5, 5 + i * g); join.push([k - 1, k]); } e = f = 10 + n * g; }
    e = Math.min(46, e); f = Math.min(46, f); ground(s, e, f, s.pick(['top', 'stone', 'alt'])); s.box(2, 2, 0, e - 1, f - 1, 0.5, m1);
    const near = P.slice().sort((p, q) => p.x + p.y - q.x - q.y), k = s.int(2, 4), sad = s.num(0.1, 0.45); P.forEach(p => { const i = near.indexOf(p); p.h = i < k ? Math.min(H, half((i + 1) * s.num(3, 4))) : s.chance(sad) ? s.int(2, H - 2) : H; });
    for (const p of P) { put(o, p.x, p.y, 0.5, w + 1.2, w + 1.2, 0.8, m2); put(o, p.x, p.y, 1.3, w, w, p.h - 1.3, m1); if (p.h === H) put(o, p.x, p.y, H, w + 1.5, w + 1.5, 1, m2); }
    const full = p => p.h === H, roof = s.pick([0, 0.4, 0.8]);
    for (const [i, j] of join) { const p = P[i], q = P[j]; if (!full(p) || !full(q) || !s.chance(0.85)) continue; if (Math.abs(p.x - q.x) < 0.1 || Math.abs(p.y - q.y) < 0.1) { const x = [Math.min(p.x, q.x), Math.max(p.x, q.x)], y = [Math.min(p.y, q.y), Math.max(p.y, q.y)]; s.box(x[0] - w / 2, y[0] - w / 2, H + 1, x[1] + w / 2, y[1] + w / 2, H + 2.5, m1); if (s.chance(roof)) s.box(x[0] - w / 2 - 0.7, y[0] - w / 2 - 0.7, H + 2.5, x[1] + w / 2 + 0.7, y[1] + w / 2 + 0.7, H + 3.5, m2); } else strut(o, p.x, p.y, H + 1.7, q.x, q.y, H + 1.7, 2, 3, m1, 1); }
    for (let n = s.int(1, 3); n--;) { const x = s.num(9, e - 11), y = s.num(8, f - 9), l = s.num(3, 5), t = s.chance(0.5); put(o, x, y, 0.5, t ? l : w, t ? w : l, w, m1); put(o, x + (t ? l + 0.8 : 0.7), y + (t ? 0.7 : l + 0.8), 0.5, t ? l : w, t ? w : l, w, m1); }
    // What it was built for: an idol, only its feet, or an altar
    const c = o.at(e / 2, f / 2, s.int(0, 3)), what = s.int(0, 3), z = Math.min(H + 4, s.top - 4);
    if (what === 0) { put(c, 0, 0, 0.5, 6, 6, 3, m2); put(c, 0, 0, 3.5, 3, 4, z * 0.4, 'accent'); put(c, 0, 0, 3.5 + z * 0.4, 2.5, 2.5, 2.5, 'accent'); c.box(0, 2, 2.5 + z * 0.3, 4, 3.5, 3.5 + z * 0.4, 'accent'); }
    else if (what === 1) for (const y of [-2.5, 2.5]) { c.box(-2, y - 1.5, 0.5, 4, y + 1.5, 2.5, 'accent'); c.box(-2, y - 1.5, 2.5, 1, y + 1.5, y > 0 ? 9 : 6, 'accent'); }
    else if (what === 2) { put(c, 0, 0, 0.5, 5, 3, 2, m2); c.hoop(0, 0, 8, 'u', 3); }
  });

  // Piers and arches carrying a channel that still runs, back down to the island
  A('quad', 'Aqueduct end', { tags: ['ruin', 'climb', 'wall', 'tall'] }, s => {
    const T = s.top, tiers = T > 60 ? s.int(1, 3) : 1, th = s.int(11, 15), m1 = s.pick(['stone', 'body', 'alt', 'white']), n = s.int(3, 5), g = s.num(7.5, 10), w = s.int(4, 6), v = s.int(6, 30), len = Math.min(46, 3 + n * g), dry = s.chance(0.3), hole = s.chance(0.6) ? s.int(1, n - 1) : -1;
    ground(s, s.int(16, 30), Math.min(46, v + w + s.int(4, 10)), 'top'); const o = F(s, 0, v);
    for (let t = 0; t < tiers; t++) { const h0 = t ? t * th : -14, h1 = (t + 1) * th - 2, gone = t && t === tiers - 1 ? s.int(1, 2) : 0;
      for (let i = gone; i <= n; i++) { const u = 1.5 + i * g; if (u > 44) continue; const stub = t === tiers - 1 && i === hole; o.box(u - 1.5, 0, h0, u + 1.5, w, stub ? h1 - s.int(3, 6) : h1, i % 2 ? m1 : 'stone'); if (stub) continue; if (i < n && i + 1 !== hole && u + g < 45) { o.box(u + 1.5, 0.3, h1 - 2, u + 3, w - 0.3, h1, m1); o.box(u + g - 3, 0.3, h1 - 2, u + g - 1.5, w - 0.3, h1, m1); } }
      if (t < tiers - 1) o.box(0, -0.5, h1, len, w + 0.5, h1 + 2, m1); }
    const H = tiers * th - 2, seg = (u0, u1) => { if (u1 - u0 < 2) return; o.box(u0, -0.5, H, u1, w + 0.5, H + 1, m1); if (!dry) o.box(u0, 0.8, H + 1, u1, w - 0.8, H + 1.2, 'glass'); o.box(u0, -0.5, H + 1, u1, 0.6, H + 2.2, m1); o.box(u0, w - 0.6, H + 1, u1, w + 0.5, H + 2.2, m1); };
    const from = tiers > 1 ? g * s.int(1, 2) : 0; if (hole > 0) { seg(from, 1.5 + (hole - 1) * g + 1.5); seg(1.5 + (hole + 1) * g - 1.5, len); } else seg(from, len);
    if (!dry) o.deco(len - 0.6, 1, H - s.int(8, 14), Math.min(46, len + 0.6), w - 1, H + 1, 'glass');
    // Way up: fallen blocks and ledges on the piers. Way down: the old sluice, polished into a slide
    const steps = Math.floor(H / 4), side = v > 14 ? -1 : 1, y0 = side > 0 ? w : -5; for (let i = 0; i < steps; i++) { const u = 2 + g * (i % 2 ? 1 : 0) + (i % 4 > 1 ? 3 : 0); o.box(u - 2, y0 + (side > 0 ? 0 : 1), (i + 1) * 4 - 1, u + 3, y0 + (side > 0 ? 4 : 5), (i + 1) * 4, i % 2 ? 'accent' : 'top'); }
    if (tiers === 1) { const f = side > 0 ? -5.5 : w + 1; if (v + f > 0 && v + f + 4.5 < 46) { o.ramp('u', Math.min(44, len), H + 0.8, 16, 1.6, f, f + 4.5, 'slide'); o.ramp('u', 16, 1.6, 10, 0.2, f, f + 4.5, 'slide'); } }
    else o.hoop(len - 6, w / 2, Math.min(T - 5, H + 5), 'u', 3);
  });

  // Rings of seats sunk below the island, with a stage and what is left of its backdrop
  A('quad', 'Sunk amphitheater', { tags: ['ruin', 'place', 'flow'] }, s => {
    const n = s.int(4, 6), d = s.int(3, 4), dep = s.pick([1.5, 2]), c = 23, R = 22, round = s.chance(0.5), m1 = s.pick(['stone', 'white', 'body']), m2 = s.pick(['top', 'alt', 'accent']), o = F(s, c, c, s.pick([0, 1])), pit = R - n * d;
    const seat = (r, h, m) => { const k = round ? r * 0.55 : r - d; // open on the +u side, where the stage is
      o.box(-r, -k, h - 2.5, -r + d, k, h, m); for (const z of [-1, 1]) { o.box(-k, z * (r - d), h - 2.5, r - (round ? r * 0.25 : 0), z * r, h, m); if (round) o.box(-r * 0.82, z * k, h - 2.5, -k, z * r * 0.82, h, m); } };
    for (let i = 0; i < n; i++) seat(R - i * d, -i * dep, i % 2 ? m2 : m1); const low = -n * dep; o.box(-pit - 1, -pit - 1, low - 2, pit + 1, pit + 1, low, 'top');
    s.box(0, 0, -1, c - R + 2, 24, 0, 'top'); s.box(0, 0, -1, 24, c - R + 2, 0, 'top'); // apron to the island
    for (const y of s.pick([[0], [-pit * 0.8, pit * 0.8]])) o.ramp('u', -R, 0.3, -pit, low + 0.3, y - 2, y + 2, s.chance(0.4) ? 'slide' : 'alt');
    // Stage and backdrop
    const sw = s.int(9, 13), sh = low + 2, bh = s.int(8, 12) + (s.top > 30 ? s.int(0, 16) : 0), bays = s.int(3, 5), bw = sw * 2 / bays; o.box(pit - 2, -sw, low, R, sw, sh, 'wood'); o.box(pit + 4, -sw, Math.max(-14, sh - 8), R, sw, sh - 2, 'body');
    for (let f = 0; f * 7 < bh - 4; f++) { const h = sh + f * 7; for (let i = 0; i <= bays; i++) if (!f || s.chance(0.75)) put(o, R - 4, -sw + 1 + i * (sw * 2 - 2) / bays, h, 1.8, 1.8, 6, m1); for (let i = 0; i < bays; i++) if (s.chance(f ? 0.6 : 0.85)) o.box(R - 6, -sw + i * bw, h + 6, R, -sw + (i + 1) * bw, h + 7, i % 2 ? m2 : m1); }
    if (s.chance(0.6)) o.kicker(pit - 5 > -pit + 4 ? -pit + 5 : -pit + 1, 0, low, [-1, 0], 5, 0.8); else put(o, 0, 0, low, 4, 4, 2, 'accent');
  });

  // A giant's head and shoulders, up to the chin in the ground
  A('quad', 'Buried colossus', { tags: ['ruin', 'object', 'climb'] }, s => {
    const T = s.top, m1 = s.pick(['stone', 'body', 'alt', 'white']), m2 = s.pick(['accent', 'trim', 'leaf', 'top']), big = T > 30 ? s.num(1, 1.7) : 1, w = s.int(7, 9) * big | 0, H = Math.min(T - 7, s.int(12, 15) * big | 0), q = s.pick([1, 2]), o = F(s, 22, 24, q), dig = s.int(0, 1), pose = s.int(0, 2);
    ground(s, 46, 46, s.pick(['top', 'alt', 'stone'])); const Z = -dig * 2, dp = w * 0.9;
    o.box(-dp, -w, Z, dp - 2, w, H * 0.28, m1); o.box(-dp, -w, H * 0.28, dp - 5, w, H * 0.42, 'dark'); for (let n = 0; n < 4; n++) if (s.chance(0.75)) o.box(dp - 5, -w + 1 + n * w / 2, H * 0.36, dp - 3, -w + n * w / 2 + w / 2 - 0.4, H * 0.42, 'white'); // jaw, mouth, teeth
    o.box(-dp, -w, H * 0.42, dp - 2, w, H * 0.62, m1); o.box(-dp, -w, H * 0.62, dp - 4, w, H * 0.8, m1); o.box(-dp, -w - 0.5, H * 0.8, dp, w + 0.5, H, m1); // cheeks, eye line, brow
    o.box(dp - 4, -1.8, H * 0.46, dp + 2, 1.8, H * 0.8, m2); for (const z of [-1, 1]) { o.deco(dp - 4, z * w * 0.55 - 1.4, H * 0.65, dp - 3.4, z * w * 0.55 + 1.4, H * 0.76, s.chance(0.8) ? 'glow' : 'dark'); o.box(-3, z * w, H * 0.42, 1, z * (w + 2), H * 0.7, m1); }
    if (pose !== 1) for (const z of [-1, 1]) o.box(-dp - 1, z * w, Z, dp - 5, z * (w + s.int(6, 9)), s.int(2, 4), m1); // shoulders
    if (pose !== 0) { const u = Math.min(20, dp + 7), y = s.pick([-1, 1]) * 11; put(o, u - 2, y, 0, 5, 7, s.int(3, 5), m1); for (let f = 0; f < 4; f++) if (s.chance(0.85)) put(o, u - 1, y - 2.7 + f * 1.8, 3, 1.9, 1.5, s.int(4, 8), m1); } // a hand coming up
    const hat = s.int(0, 4), h = H; // crown, hair, moss garden, hat, broken skull
    if (hat === 0) { o.box(-dp, -w, h, dp - 1, w, h + 1.5, m2); for (const [x, y] of [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]]) put(o, x > 0 ? dp - 2.2 : -dp + 1.2, y * (w - 1.2), h + 1.5, 2.4, 2.4, 3, m2); }
    else if (hat === 1) for (let n = 0; n < 5; n++) o.box(-dp - 1, -w + n * w * 0.4, h, dp - 1 - (n % 2) * 2, -w + (n + 1) * w * 0.4, h + 1 + (n * 7 % 3), m2);
    else if (hat === 2) { o.box(-dp + 1, -w + 1, h, dp - 3, w - 1, h + 0.5, 'leaf'); o.tree(-2, 0, h + 0.5, Math.min(1.1, (T - h - 1) / 9.5)); o.deco(dp - 1, w * 0.2, h * 0.5, dp + 0.6, w * 0.5, h + 0.5, 'leaf'); }
    else if (hat === 3) { disc(o, 0, 0, w + 3, h, h + 1, m2); disc(o, 0, 0, w - 2, h + 1, h + 5, m2); }
    else { o.box(-dp, -w, h, 0, 0, h + 3, m1); o.box(-dp, 0, h, -2, w, h + 1.5, m1); }
    for (let n = 0; n < Math.max(1, H / 4 - 2); n++) { const z = n % 2 ? -1 : 1; o.box(-dp - 3, z * 3 - 2, (n + 1) * 3.6 - 1, -dp, z * 3 + 2, (n + 1) * 3.6, 'leaf'); } // ledges up the back of the head
  });

  // ---------- buildings ----------
  // One arch, one shaft, four faces, each stopped at a different time
  A('quad', 'Clock tower', { tags: ['city', 'tall', 'climb'] }, s => {
    const T = s.top, H = Math.min(T - 8, T > 30 ? s.int(24, Math.min(52, T - 9)) : 15), r = s.int(4, 6), [m1, m2] = skin(s), c = s.int(17, 23), o = F(s, c, c, s.int(0, 3)), way = s.int(0, 2), e = c + r + s.int(7, 14);
    ground(s, e, e, s.pick(['top', 'stone'])); const arch = s.chance(0.6);
    if (arch) { for (const y of [-1, 1]) o.box(-r - 2, y * 3, 0, r + 2, y * (r + 3), 7, m1); o.box(-r - 2, -r - 3, 7, r + 2, r + 3, 9, m2); } else { o.box(-r - 2, -r - 2, 0, r + 2, r + 2, 4, m2); o.box(-r, -r, 4, r, r, 9, m1); }
    o.box(-r, -r, 9, r, r, H - 6, m1); const face = r + 1.5; o.box(-face, -face, H - 6, face, face, H + 3, m2); // shaft, then the clock room
    const both = s.chance(0.6); for (let q = 0; q < 4; q++) if (both || q % 2 === 0) { const f = o.at(0, 0, q), a = s.int(0, 7), b = s.int(0, 7), y = H - 1.5, D = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]]; coin(f, 0, face, y, 4.2, 0.4, 'white');
      const hand = (k, l, m) => { const [x, z] = D[k]; if (x && z) for (let i = 0; i < 3; i++) f.box(x * i * l / 3.6 - 0.8, face + 0.4, y + z * i * l / 3.6 - 0.5, x * i * l / 3.6 + 0.8, face + 1.8, y + z * i * l / 3.6 + 0.5, m); else f.box(Math.min(0, x * l) - 0.5, face + 0.4, y + Math.min(0, z * l) - 0.5, Math.max(0, x * l) + 0.5, face + 1.8, y + Math.max(0, z * l) + 0.5, m); }; hand(a, 3.8, 'trim'); hand(b, 2.6, 'accent'); }
    // Belfry
    const top = s.int(0, 2), h = H + 3; if (top < 2) { for (const [x, y] of FOUR) put(o, x * (face - 1), y * (face - 1), h, 1.5, 1.5, 3, m1); o.deco(-1.2, -1.2, h + 0.8, 1.2, 1.2, h + 2.8, 'glow'); put(o, 0, 0, h + 3, face * 2 + 1, face * 2 + 1, 0.8, m2); if (top) put(o, 0, 0, h + 3.8, face, face, 1.1, m1); } else { for (const [x, y] of FOUR) put(o, x * (face - 1), y * (face - 1), h, 2, 2, 1.5, m1); o.tree(0, 0, h, 0.5); }
    // Outside route: ramps, ledges, or gears big enough to stand on
    const lo = arch ? 9 : 4; if (way === 0) coil(o, r, 3.5, lo, H - 7.5, 'top', 3.5, s.int(0, 3), s.pick([1, -1]), n => n % 5 === 3);
    else if (way === 1) ledges(o, r, lo, Math.max(1, (H - 7 - lo) / 3.6 | 0), 3.6, 5, 3, 'accent', s.int(0, 3), s.pick([1, -1]), 1);
    else for (let n = 0; n * 4 < H - 9 - lo; n++) { const f = o.at(0, 0, n), y = lo + 2 + n * 4; f.box(-3, r, y - 1, 3, r + 3, y + 1, 'accent'); f.box(-1, r, y - 3, 1, r + 2.8, y - 1, 'accent'); f.deco(-1, r + 3, y - 0.8, 1, r + 3.3, y + 0.8, 'dark'); }
    const y = arch ? 7 : 4; for (let n = 0; n * 3.5 < lo - 3; n++) o.box(r + 2, -r + n * 4 - 1, 0, r + 6, -r + n * 4 + 3, half((n + 1) * lo / 3), 'body'); // plinth steps
    if (H > 24) o.deco(r, -2, 14, r + 0.4, 2, 18, 'glow');
  });

  // Domes with a slit, and a telescope long enough to run up
  A('quad', 'Observatory', { tags: ['place', 'tech', 'climb', 'easy'] }, s => {
    const c = 22.5, r = s.int(8, 11), wall = s.int(4, 7), o = F(s, c, c, s.int(0, 3)), [m1, m2] = skin(s), T = s.top, z = s.pick([0, 2.5, 5]); ground(s, 44, 44, s.pick(['top', 'stone', 'alt']));
    if (z) { disc(o, 0, 0, r + 4, 0, z, 'stone'); for (const q of [s.int(0, 1), s.int(2, 3)]) o.at(0, 0, q).ramp('u', -r - 3.9 - z * 1.35, 0, -r - 3.9, z, -3, 3, 'top'); }
    disc(o, 0, 0, r, z, z + wall, m1); let h = z + wall; o.deco(-r - 0.2, -1.4, z, -r + 0.2, 1.4, z + 3.4, 'dark'); const n = T > 30 ? 4 : 3, top = Math.min(T - 9, h + r * 0.8), dh = (top - h) / n;
    disc(o, 0, 0, r + 1, h, h + 0.8, m2); h += 0.8; for (let i = 0; i < n; i++) { const k = r * Math.cos((i + 0.35) / n * 1.35); disc(o, 0, 0, k, h, h + dh, i % 2 ? m2 : 'white'); h += dh; }
    // Telescope poking through the slit
    const L = Math.min(16, 45 - c, c - 1), up = Math.min(L * 0.7, T - h - 3), bw = s.num(1.5, 2.2); o.box(-3, -bw - 1.2, h, 2, bw + 1.2, h + 1, 'dark'); o.ramp('u', -2, h + 1, L - 3, h + 1 + up * (L - 1) / L, -bw, bw, 'accent'); o.box(L - 4, -bw - 0.7, h + up - 1.3, L, bw + 0.7, h + up + 1.6, 'trim'); o.deco(L, -bw, h + up - 0.7, L + 0.3, bw, h + up + 1, 'glow');
    // Outbuildings: small domes, dishes, stone markers
    const k = s.int(1, 3); for (let i = 0; i < k; i++) { const [x, y] = FOUR[(i + s.int(0, 1)) % 4], R = s.int(3, 4), a = x * 17, b = y * 17, hh = s.int(3, 5); disc(o, a, b, R, 0, hh, m1); disc(o, a, b, R - 1, hh, hh + 2, m2); }
    const marks = s.int(3, 6); for (let i = 0; i < marks; i++) { const a = (i + 0.5) / marks * TAU, x = Math.cos(a) * (r + 7.5), y = Math.sin(a) * (r + 7.5); put(o, x, y, 0, 2, 2, half(2 + i * (h - 8) / marks), 'stone'); }
  });

  // Lamp, gallery and a painted shaft on its own rock
  A('quad', 'Lighthouse', { tags: ['tall', 'climb', 'place', 'nature'] }, s => {
    const T = s.top, H = Math.min(T - 9, T > 30 ? s.int(22, 46) : s.int(13, 15)), c = s.int(20, 26), o = F(s, c, c, s.int(0, 3)), r = s.num(4, 5.5), m1 = s.pick(['white', 'alt', 'stone']), m2 = s.pick(['accent', 'body', 'trim']), rock = s.pick(['stone', 'body', 'trim']), way = s.int(0, 2);
    // Rock: a heap of slabs reaching up out of the drop
    s.box(0, 0, -1, c - 4, 9, 0, 'top'); s.box(0, 0, -1, 9, c - 4, 0, 'top'); const base = s.int(2, 4); disc(o, 0, 0, c - 6 > 17 ? 17 : c - 6, -8, 0, rock); o.box(-10, -8, -14, 7, 9, -8, rock); disc(o, s.int(-2, 2), s.int(-2, 2), 11, 0, base / 2, rock); disc(o, 0, 0, 8.5, base / 2, base, 'top');
    for (let n = s.int(2, 5); n--;) { const a = s.r() * TAU, d = s.num(12, 17), w = s.int(3, 6); put(o, Math.cos(a) * d, Math.sin(a) * d, -6, w, w, s.int(6, 10), rock); }
    const bands = Math.max(3, Math.round(H / s.pick([3, 4, 6]))), dh = (H - base) / bands, slim = s.num(0.15, 0.4); for (let i = 0; i < bands; i++) disc(o, 0, 0, r * (1 - slim * i / bands), base + i * dh, base + (i + 1) * dh, i % 2 ? m2 : m1);
    const g = r + 1.5; disc(o, 0, 0, g, H, H + 0.8, 'trim'); put(o, 0, 0, H + 0.8, 3, 3, 3.6, 'glow'); for (const [x, y] of FOUR) put(o, x * 2.2, y * 2.2, H + 0.8, 0.7, 0.7, 3.6, 'trim', { thin: true }); disc(o, 0, 0, r, H + 4.4, H + 5.4, m2); put(o, 0, 0, H + 5.4, 2.5, 2.5, 1.2, m2);
    const beam = o.at(0, 0, s.int(0, 3)); beam.deco(2.2, -0.8, H + 1.9, 9, 0.8, H + 3.1, 'glow'); beam.deco(9, -1.5, H + 1.4, 16, 1.5, H + 3.6, 'glow');
    if (way === 0) ledges(o, r - 0.4, base, (H - base - 1) / 3.3 | 0, 3.3, 4, 3, 'wood', s.int(0, 3), s.pick([1, -1])); else if (way === 1) coil(o, r, 3, base, H - 2, 'wood', 3.2, s.int(0, 3), s.pick([1, -1]), n => s.hard > 0.4 && n % 4 === 2); else { ledges(o, r - 0.4, base, (H - base - 1) / 4 | 0, 4, 2.5, 2.5, 'accent', 0, 1, 1); o.wind(-r - 5, -3, base, -r, 3, H + 2, [0, 0, 15]); }
    // Keeper's house, or a jetty with a boat
    if (s.chance(0.6)) { const f = o.at(0, 0, s.int(0, 3)); f.box(9, -4, 0, 15, 4, 4, m1); f.box(8.5, -4.6, 4, 15.5, 4.6, 5, m2); f.box(10, -2.5, 5, 14, 2.5, 6.5, m2); f.deco(8.9, -1, 0, 9.1, 1, 2.8, 'dark'); } else { const f = o.at(0, 0, 0), l = Math.min(19.5, 45 - c); f.box(9, -2, -2.5, l, 2, -2, 'wood'); f.box(l - 6, 3, -5, l, 6, -3.5, m2); }
  });

  // Sails you can climb, on a mill with its fields round it
  A('quad', 'Windmill', { tags: ['place', 'climb', 'nature', 'easy'] }, s => {
    const T = s.top, two = s.chance(0.25), [m1, m2] = s.pick([['white', 'accent'], ['stone', 'wood'], ['alt', 'trim'], ['body', 'white']]), big = T > 30 && !two ? s.num(1.2, 2.1) : 1, field = s.int(30, 44); ground(s, 45, two ? 45 : field + 1, s.pick(['top', 'leaf']));
    const mill = (cx, cy, q, k, most) => {
      const o = F(s, cx, cy, q), H = Math.min(T - 9, 13 * k), r = 5 * Math.sqrt(k), n = s.int(3, 4), gal = s.int(1, n - 1); for (let i = 0; i < n; i++) disc(o, 0, 0, r - i * 0.6 * Math.sqrt(k), H * i / n, H * (i + 1) / n, i % 2 ? m2 : m1); disc(o, 0, 0, r + 2.2, H * gal / n - 0.8, H * gal / n, 'wood');
      const c = r - n * 0.55 * Math.sqrt(k); put(o, 0, 0, H, c * 2 + 1, c * 2 + 1, 3, m2); put(o, 0, 0, H + 3, c * 2 - 1, c + 1, 1, m1); const y = H + 1.2, L = Math.min(y - 1.5, T - y - 0.6, most), v = r + 1.6; o.box(-1, c, y - 1, 1, v + 1.4, y + 1, 'trim');
      if (s.chance(0.5)) for (let f = 0; f < 4; f++) { const [x, z] = [[1, 0], [0, 1], [-1, 0], [0, -1]][f], u0 = x * 2, h0 = z * 2; o.box(Math.min(x, x * L) - (z ? 0.5 : 0), v, y + Math.min(z, z * L) - (x ? 0.5 : 0), Math.max(x, x * L) + (z ? 0.5 : 0), v + 1, y + Math.max(z, z * L) + (x ? 0.5 : 0), 'wood'); if (x) o.box(Math.min(u0, x * L), v, y + (x > 0 ? 0.5 : -2.8), Math.max(u0, x * L), v + 0.8, y + (x > 0 ? 2.8 : -0.5), 'white'); else o.box(z > 0 ? -2.8 : 0.5, v, y + Math.min(h0, z * L), z > 0 ? -0.5 : 2.8, v + 0.8, y + Math.max(h0, z * L), 'white'); }
      else for (const [x, z] of FOUR) for (let i = 1; i < 4; i++) { const d = i * L * 0.24; o.box(x * d - 1.6, v, y + z * d - 1.2, x * d + 1.6, v + 1.4, y + z * d + 1.2, i % 2 ? 'white' : m2); }
      const k2 = Math.floor(H * gal / n / 3); for (let i = 0; i < k2; i++) o.box(-r - 5 + i * 0.5, -5 + i * 4, 0, -r - 1 + i * 0.5, -1 + i * 4, (i + 1) * 3, i % 2 ? 'accent' : 'alt'); ledges(o, r * 0.8, H * gal / n, Math.max(0, (H - H * gal / n) / 3.6 | 0), 3.4, 3.5, 2.8, 'wood', 1, 1); o.deco(-r - 0.15, -1, 0, -r + 0.2, 1, 2.8, 'dark');
    };
    if (two) { mill(12, 13, s.int(0, 3), 1, 10.5); mill(32, 32, s.int(0, 3), 1, 11); s.box(17, 17, 5, 27, 20, 6, 'wood'); } else mill(s.int(17, 22), s.int(16, 20), s.int(0, 3), big, 15);
    const rows = s.int(3, 6); if (!two) for (let i = 0; i < rows; i++) s.box(33, 3 + i * (field - 6) / rows, 0, 43, 5.5 + i * (field - 6) / rows, i % 2 ? 0.5 : 1.2, i % 2 ? 'leaf' : 'accent'); for (let i = s.int(1, 3); i--;) { const x = s.int(2, 38), y = s.int(1, 4); s.box(x, y, 0, x + 3.5, y + 3.5, s.int(2, 3), 'accent'); }
  });

  // Curtain walls to run, towers to climb, a gate and a way in through the hole
  A('quad', 'Castle ward', { tags: ['place', 'climb', 'wall'] }, s => {
    const T = s.top, e = s.int(34, 44), f = s.int(36, 44), H = s.int(7, 9), w = 3.5, [m1, m2] = s.pick([['stone', 'trim'], ['body', 'alt'], ['white', 'accent'], ['alt', 'trim']]), o = F(s, 0, 0), gate = s.int(7, Math.min(14, f - 13 - H * 1.35 | 0)), hole = s.int(0, 2), hh = T > 30 ? s.int(18, 34) : 15, flag = s.pick(['accent', 'leaf']); ground(s, e + 1, f + 1, 'top', 'stone', true);
    const wall = (x0, y0, x1, y1, broken) => { const along = x1 - x0 > y1 - y0, l = along ? x1 - x0 : y1 - y0, cut = broken ? l * s.num(0.4, 0.6) : 0, part = (p, q, h) => { along ? s.box(x0 + p, y0, 0, x0 + q, y1, h, m1) : s.box(x0, y0 + p, 0, x1, y0 + q, h, m1); if (h < H) return; for (let k = p + 1; k < q - 1.5; k += 4) { const ou = along ? y0 > 20 ? y1 - 1 : y0 : x0 > 20 ? x1 - 1 : x0; along ? s.box(x0 + k, ou, h, x0 + k + 1.8, ou + 1, h + 1.3, m2) : s.box(ou, y0 + k, h, ou + 1, y0 + k + 1.8, h + 1.3, m2); } }; if (!broken) return part(0, l, H); part(0, cut - 3, H); part(cut - 3, cut, 4); part(cut + 6, l, H); s.box((along ? x0 + cut + 1 : x0 - 1), (along ? y0 - 1 : y0 + cut + 1), 0, (along ? x0 + cut + 4 : x0 + 2), (along ? y0 + 2 : y0 + cut + 4), 1.4, m1); };
    wall(1, 1, 1 + w, gate - 0.5, false); wall(1, gate + 6.5, 1 + w, f, false); s.box(1, gate - 0.5, H - 1, 1 + w, gate + 6.5, H, m2); // front, with the gate
    wall(e - w, 1, e, f, hole === 1); wall(1 + w, 1, e - w, 1 + w, hole === 0); wall(1 + w, f - w, e - w, f, hole === 2);
    const tw = [[3, 3], [e - 3, 3], [e - 3, f - 3], [3, f - 3]], miss = s.int(0, 5), style = s.int(0, 2); tw.forEach(([x, y], n) => { if (n === miss) return; const h = H + s.int(2, 6), r = 3; x = lim(x, 3.6, 42.4); y = lim(y, 3.6, 42.4); s.box(x - r, y - r, 0, x + r, y + r, h, m1); if (style === 0) { put(o, x, y, h, 7, 7, 1, m2); for (const [a, b] of FOUR) put(o, x + a * 2.4, y + b * 2.4, h + 1, 1.5, 1.5, 1.3, m1); } else if (style === 1) { put(o, x, y, h, 6.8, 6.8, 1, flag); put(o, x, y, h + 1, 4, 4, 1.5, flag); put(o, x, y, h + 2.5, 1.6, 1.6, 1.5, flag); } else { s.deco(x - 0.2, y - 0.2, h, x + 0.2, y + 0.2, h + 5, 'wood'); s.deco(x, y - 0.1, h + 3, x + 3, y + 0.1, h + 5, flag); } });
    s.ramp('b', gate + 8, 0, gate + 8 + H * 1.35, H, 1 + w, 5 + w, 'wood'); // up to the wall walk
    // The keep: square, stepped, or two towers and a bridge
    const kx = e - 14, ky = lim(f / 2 + 2, 12, f - 13), kind = s.int(0, 2), ko = o.at(kx, ky);
    if (kind === 0) { ko.box(-5, -5, 0, 5, 5, hh - 5, m1); put(ko, 0, 0, hh - 5, 12, 12, 1, m2); for (let q = 0; q < 4; q++) ko.at(0, 0, q).box(-1.2, 4.5, hh - 4, 1.2, 6, hh - 2.4, m1); ledges(ko, 5, 0, (hh - 7) / 3.4 | 0, 3.4, 4, 3, 'wood', s.int(0, 3), 1); s.deco(kx - 0.2, ky - 0.2, hh - 4, kx + 0.2, ky + 0.2, hh + 3, 'wood'); s.deco(kx, ky - 0.1, hh, kx + 4, ky + 0.1, hh + 3, flag); }
    else if (kind === 1) for (let i = 0, h = 0; h < hh - 4 && i < 8; i++) { const r = Math.max(2.5, 7 - i * 1.3), t = 4; ko.box(-r + (i % 2 ? 0.7 : 0), -r, h, r, r - (i % 2 ? 0 : 0.7), h + t, i % 2 ? m2 : m1); h += t; }
    else { for (const z of [-1, 1]) { ko.box(-3, z * 4, 0, 3, z * 9, hh - 4 + z * 2, m1); put(ko, 0, z * 6.5, hh - 4 + z * 2, 7, 6, 1, m2); } ko.box(-1.5, -4, hh - 9, 1.5, 4, hh - 8, 'wood'); ledges(ko.at(0, -6.5), 3, 0, (hh - 8) / 3.6 | 0, 3.6, 3.5, 2.6, 'wood', 2, 1); }
  });

  // A block of flat, stepped and garden roofs over narrow streets
  A('quad', 'Rooftop run', { tags: ['city', 'flow', 'gap'] }, s => {
    const n = s.pick([2, 3, 3]), street = 3.5 + s.hard * 2 + s.r(), W = (46 - street * (n - 1)) / n, plan = s.int(0, 3), T = s.top, up = T > 30 ? s.num(3, 6) : s.num(1.5, 3), hs = [], m = ['body', 'alt', 'stone', 'white', 'accent', 'wood']; s.box(0, 0, -2, 46, 46, 0, s.pick(['stone', 'top', 'trim']));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const k = plan === 0 ? i + j : plan === 1 ? [0, 1, 2, 7, 8, 3, 6, 5, 4][(i * 3 + j) % 9] * 0.6 : plan === 2 ? Math.abs(i - 1) + Math.abs(j - 1) + 0.5 : s.num(0, 3), h = lim(half(4 + k * up), 3.5, T - 7), x = i * (W + street), y = j * (W + street), a = x + s.pick([0.2, 1]), b = y + s.pick([0, 1]), a1 = x + W - s.int(0, 1), b1 = y + W - s.int(0, 1), c = m[s.int(0, 5)]; hs.push([a, b, a1, b1, h]);
      if (plan === 3 && i + j === n - 1 && i === 1 && s.chance(0.6)) { s.tree((a + a1) / 2, (b + b1) / 2, 0, 1.2); put(F(s, 0, 0), (a + a1) / 2, b + 2, 0, 5, 2, 1, 'wood'); hs.pop(); continue; } // a square with a tree
      s.box(a, b, 0, a1, b1, h, c); const o = F(s, (a + a1) / 2, (b + b1) / 2, s.int(0, 3)), w = (a1 - a) / 2, d = (b1 - b) / 2, r = Math.min(w, d), kind = s.int(0, 5);
      if (kind === 0) { s.box(a, b, h, a1, b + 0.8, h + 1, 'trim'); s.box(a, b1 - 0.8, h, a1, b1, h + 1, 'trim'); put(o, r - 3, 0, h, 2, 2, 3, 'stone'); }
      else if (kind === 1) { s.box(a - 0.5 < 0 ? 0 : a - 0.5, b, h, a1, b1, h + 1, 'accent'); s.box(a + w * 0.4, b, h + 1, a1 - w * 0.4, b1, h + 2.4, 'accent'); s.box(a + w * 0.75, b, h + 2.4, a1 - w * 0.75, b1, h + 3.6, 'accent'); }
      else if (kind === 2) { for (const [x2, y2] of FOUR) o.box(x2 * 1.5 - 0.3, y2 * 1.5 - 0.3, h, x2 * 1.5 + 0.3, y2 * 1.5 + 0.3, h + 2, 'trim', { thin: true }); disc(o, 0, 0, 2.6, h + 2, h + 5, 'wood'); }
      else if (kind === 3) { s.box(a + 1, b + 1, h, a1 - 1, b1 - 1, h + 0.4, 'leaf'); o.deco(-r + 2, -2, h + 0.4, -r + 3.6, 2, h + 1.6, 'accent'); o.tree(r - 3, 0, h + 0.4, 0.5); }
      else if (kind === 4) { put(o, 0, 0, h, r, r * 1.2, 2.6, 'white'); o.deco(-r * 0.4, -r * 0.5, h + 2.6, r * 0.4, r * 0.5, h + 2.9, 'glass'); }
      else { put(o, -1, 1, h, 3, 3, 1.4, 'trim'); o.deco(1, -r + 1, h, 1.3, -r + 1.3, h + 4, 'dark'); }
      if (h > 5) for (let z = 3; z < h - 2; z += 4) for (let q = 1.5; q < W - 3; q += 3.4) s.deco(a - 0.12, b + q, z, a + 0.1, b + q + 1.4, z + 1.8, s.chance(0.25) ? 'glow' : 'dark');
      if (s.chance(0.35) && i) s.box(a - 2.5, b + 2, 3, a, b + 6, 3.4, s.pick(['accent', 'white', 'leaf']));
    }
    // Planks and washing lines across the streets
    for (let i = 0; i < hs.length - 1; i++) { const p = hs[i], q = hs[i + 1], y = [Math.max(p[1], q[1]), Math.min(p[3], q[3])]; if (q[1] > p[3] && Math.abs(q[4] - p[4]) < (q[1] - p[3]) * 0.75 && s.chance(0.6)) s.ramp('b', p[3], p[4], q[1], q[4], p[0] + 2, p[0] + 4.5, 'wood'); else if (q[1] > p[3] && s.chance(0.5)) for (let k = 0; k < 3; k++) s.deco(p[0] + 5, p[3] + 0.5 + k * street / 3.4, Math.min(p[4], q[4]) - 2.5, p[0] + 5.2, p[3] + 0.5 + k * street / 3.4 + 0.8, Math.min(p[4], q[4]) - 1, paint(s)); }
    const last = hs[hs.length - 1]; if (last[4] + 11 < T && W > 11) s.hoop((last[0] + last[2]) / 2, (last[1] + last[3]) / 2, last[4] + 7, s.pick(['a', 'b']), 3);
  });

  // Little houses piled on each other the way no architect would allow
  A('quad', 'House pile', { tags: ['city', 'climb', 'tall'] }, s => {
    const T = s.top, piles = s.int(1, 3), spots = s.pick([[[13, 13], [32, 30], [33, 11]], [[14, 28], [32, 14], [33, 34]], [[20, 20], [36, 36], [9, 36]]]), tops = []; ground(s, 45, 45, s.pick(['top', 'stone']));
    for (let p = 0; p < piles; p++) {
      const [cx, cy] = spots[p], most = T > 30 ? s.int(5, 9 - piles) : 3; let h = 0, x = cx, y = cy, w = s.int(9, 12), d = s.int(9, 12);
      for (let i = 0; i < most && h < T - 8; i++) {
        const t = s.int(4, 5), o = F(s, x, y, s.int(0, 3)), c = s.pick(['body', 'alt', 'white', 'accent', 'wood', 'stone']); put(o, 0, 0, h, w, d, t, c); put(o, 0, 0, h + t, w + 1.6, d + 1.6, 0.6, s.pick(['trim', 'accent', 'wood', 'leaf']));
        o.deco(-w / 2 - 0.12, -0.9, h, -w / 2 + 0.1, 0.9, h + 2.6, 'dark'); o.deco(w / 2 - 0.1, -1, h + 1.6, w / 2 + 0.12, 1, h + 3, 'glow'); if (d > 7) o.deco(w / 2 - 0.1, 2, h + 1.6, w / 2 + 0.12, 3.6, h + 3, 'dark');
        const v = s.int(0, 3); if (v === 0) o.box(-2, d / 2, h + 1, 2, d / 2 + 3, h + 1.5, 'wood'); else if (v === 1) { o.box(-3, -d / 2 - 2.6, h + t - 1.2, 1, -d / 2, h + t - 0.6, 'accent'); } else if (v === 2 && i < most - 1) o.box(w / 2, -2, h + t - 3, w / 2 + 3.5, 2, h + t - 2.4, 'top');
        h += t + 0.6; const dx = s.pick([-3, -2, 2, 3]), dy = s.pick([-3, -2, 0, 2, 3]); x = lim(x + dx, 8, 38); y = lim(y + dy, 8, 38); w = lim(w + s.int(-3, 2), 7, 12); d = lim(d + s.int(-3, 2), 7, 12);
      }
      const o = F(s, x, y), kind = s.int(0, 2); if (kind === 0) { put(o, 0, 0, h, 5, 5, 1.4, 'accent'); put(o, 0, 0, h + 1.4, 2.5, 5, 1.2, 'accent'); } else if (kind === 1) { put(o, 1, 1, h, 1.5, 1.5, 3, 'stone'); o.deco(0.7, 0.7, h + 3.4, 1.8, 1.8, h + 4.6, 'white'); } else o.tree(0, 0, h, 0.55); tops.push([x, y, h]);
    }
    s.box(3, 1, 0, 7, 5, 2.5, 'wood'); if (tops[1]) { const [p, q] = tops, h = Math.min(p[2], q[2]) - 6; if (h > 5) strut(F(s, 0, 0), p[0], p[1], h, q[0], q[1], h, 2.2, 5, 'wood', 1); }
  });

  // Tiers of wide eaves, each a jump and a grab above the last
  A('quad', 'Eave tower', { tags: ['temple', 'tall', 'climb'] }, s => {
    const T = s.top, n = T > 60 ? s.int(5, 9) : 3, c = s.int(18, 23), o = F(s, c, c, s.int(0, 3)), th = Math.min(s.pick([4.5, 5, 5.5]), (T - 9) / n), r0 = s.num(6, 8), shrink = Math.min(s.num(0.5, 1), (r0 - 3) / n), m1 = s.pick(['white', 'wood', 'alt', 'body']), m2 = s.pick(['accent', 'trim', 'leaf', 'top']), drift = s.chance(0.3) ? s.num(0.5, 1) : 0, open = s.chance(0.4);
    ground(s, c * 2, c * 2, s.pick(['top', 'stone'])); put(o, 0, 0, 0, r0 * 2 + 7, r0 * 2 + 7, 1, 'stone'); let h = 1, dx = 0;
    for (let i = 0; i < n; i++) {
      const r = r0 - i * shrink, f = o.at(dx, 0), t = half(th); if (open && i % 2) for (const [x, y] of FOUR) put(f, x * (r - 1), y * (r - 1), h, 1.4, 1.4, t - 0.8, 'wood'); else f.box(-r, -r, h, r, r, h + t - 0.8, m1);
      f.box(-r - 2.8, -r - 2.8, h + t - 0.8, r + 2.8, r + 2.8, h + t, m2); for (const [x, y] of FOUR) if (i < 6) put(f, x * (r + 2.4), y * (r + 2.4), h + t, 1.4, 1.4, 0.8, m2); if (!(open && i % 2)) { f.deco(-1, -r - 0.1, h, 1, -r + 0.1, h + 2.6, 'dark'); f.deco(-r - 0.1, -1.2, h + 1.4, -r + 0.1, 1.2, h + 2.8, 'glow'); }
      // A step to the next eave: a lantern block, or a bracket
      if (i < n - 1) { const g = f.at(0, 0, i + s.int(0, 1)); g.box(-1.2, r + 0.2, h + t, 1.2, r + 2.4, h + t + 1.8, 'stone'); } h += t; dx += drift * (i % 2 ? -1 : 1);
    }
    const top = s.int(0, 2), f = o.at(dx, 0); if (top === 0) { put(f, 0, 0, h, 3, 3, 1.5, m1); put(f, 0, 0, h + 1.5, 1.4, 1.4, 4, 'accent'); } else if (top === 1) { put(f, 0, 0, h, 5, 5, 1.2, m2); f.hoop(0, 0, h + 5.6, 'h', 2.6); } else { put(f, 0, 0, h, 6, 4, 2, m2); put(f, 0, 0, h + 2, 7.5, 1.5, 1, m2); }
    // Forecourt: gate, lanterns, bell frame
    const g = s.int(0, 2), k = F(s, 0, 0); if (g === 0) { for (const y of [c - 4, c + 4]) put(k, 3, y, 0, 1.4, 1.4, 6, 'accent'); k.box(2.2, c - 6.5, 6, 3.8, c + 6.5, 7.2, 'accent'); k.deco(2.6, c - 5, 4.6, 3.4, c + 5, 5.4, 'accent'); } else if (g === 1) for (let i = 0; i < 4; i++) { const [x, y] = FOUR[i]; if (s.chance(0.7)) { put(o, x * (c - 3), y * (c - 3), 0, 2, 2, 2.4, 'stone'); o.deco(x * (c - 3) - 0.8, y * (c - 3) - 0.8, 2.4, x * (c - 3) + 0.8, y * (c - 3) + 0.8, 3.8, 'glow'); } } else for (let i = s.int(2, 4); i--;) k.tree(s.int(3, 6), 4 + i * 7, 0, s.num(0.6, 1));
  });

  // ---------- docks, works and stations ----------
  // A portal crane, a gantry, or a tower crane over the thing it is building
  A('quad', 'Dock crane', { tags: ['city', 'tech', 'climb', 'tall'] }, s => {
    const T = s.top, kind = s.int(0, 2), c1 = s.pick(['accent', 'body', 'alt']), col = () => s.pick(['accent', 'alt', 'body', 'leaf', 'white']), q = s.int(0, 3), crate = (o, u, v, h, l, w) => { put(o, u, v, h, l, w, 4, col()); };
    const hook = (o, u, v, h0, h1, l, w) => { o.deco(u - 0.2, v - 0.2, h0 + 4, u + 0.2, v + 0.2, h1, 'dark'); o.deco(u - 1.5, v - 0.3, h0 + 4, u + 1.5, v + 0.3, h0 + 5, 'dark'); crate(o, u, v, h0, l, w); };
    if (kind === 0) {
      const M = T > 30 ? s.int(24, 42) : 16, o = F(s, 23, 23, q), L = 21; ground(s, 44, 44, s.pick(['stone', 'top'])); for (const [x, y] of FOUR) put(o, x * 6, y * 5, 0, 2, 2, 8, 'trim'); o.box(-8, -7, 8, 8, 7, 9.5, c1); put(o, -1, 0, 9.5, 8, 8, 4.5, 'alt'); o.deco(2.9, -3, 11, 3.2, 3, 13, 'glass');
      o.box(-2, -1.5, 14, 1, 1.5, M, c1); o.box(-9, -1.5, M, L, 1.5, M + 1.6, c1); o.box(-11, -2.5, M - 2, -7, 2.5, M + 2.4, 'dark'); o.box(-1.5, -1, M + 1.6, 0.5, 1, M + 6, c1); strut(o, 0, 0, M + 5.6, L - 1, 0, M + 2, 0.5, 6, 'dark'); strut(o, -1, 0, M + 5.6, -9, 0, M + 2.6, 0.5, 3, 'dark');
      ledges(o.at(-0.5, 0), 1.5, 14, Math.max(0, (M - 15) / 3.6 | 0), 3.6, 4, 3, 'top', s.int(0, 3), 1); const d = s.int(4, Math.max(5, M - 7)); hook(o, L - 4, 0, d, M, 5, 9); if (s.chance(0.6)) hook(o, L - 13, 0, Math.min(M - 6, d + 3), M, 4, 4);
      crate(o, -14, s.int(-8, 8), 0, 9, 4.5); const y = s.pick([-14, 14]); crate(o, 4, y, 0, 10, 4.5); if (s.chance(0.7)) crate(o, 3, y, 4, 8, 4.5); crate(o, -9, y * 0.75, 0, 4.5, 4.5);
    } else if (kind === 1) {
      const H = Math.min(T - 6, T > 30 ? s.int(18, 34) : 16), o = F(s, 23, 23, q % 2); ground(s, 46, 46, 'stone'); for (const x of [-19, 19]) { for (const y of [-7, 7]) { strut(o, x, y * 1.5, 1, x, y * 0.45, H - 1, 1.8, 5, c1, 1); } for (let h = 4; h < H - 3; h += 4) o.box(x - 1.6, -7 + h * 4 / H, h - 0.8, x + 1.6, 7 - h * 4 / H, h, 'trim'); }
      o.box(-22, -3.4, H, 22, -1.2, H + 2, c1); o.box(-22, 1.2, H, 22, 3.4, H + 2, c1); const t = s.int(-10, 10); o.box(t - 3, -4, H + 2, t + 3, 4, H + 4.5, 'alt'); hook(o, t, 0, s.int(6, Math.max(7, H - 7)), H, 10, 4.5);
      let n = 0; for (let x = -12; x <= 12; x += 12) for (const y of [-14, 0, 14]) { if (y === 0 && Math.abs(x - t) < 9) continue; const k = s.int(0, y ? 2 : 1); for (let i = 0; i < k && n < 11; i++, n++) crate(o, x + s.num(-1, 1), y, i * 4, 10, 4.5); }
    } else {
      const o = F(s, 23, 23, q), fl = T > 30 ? s.int(4, 7) : 3, M = Math.min(T - 7, fl * 5 + 6), W = s.int(9, 11); ground(s, 45, 45, 'top', 'stone'); const cut = s.int(0, 3);
      for (let k = 0; k <= fl; k++) { const d = k === fl ? s.int(3, 7) : 0, f = o.at(-4, 0, k + cut); if (k) { f.box(-W, -W, k * 5 - 0.8, W - d, 2 + d / 2, k * 5, 'stone'); f.box(-W, 2 + d / 2, k * 5 - 0.8, 2, W - d, k * 5, 'stone'); } if (k < fl) for (const [x, y] of FOUR) if (k < fl - 1 || s.chance(0.7)) put(f, x * (W - 1.2), y * (W - 1.2), k * 5, 1.4, 1.4, 4.2, k === fl - 1 ? 'trim' : 'stone'); if (k < fl) f.box(4, 4, k * 5, 8, 8, k * 5 + 2, k % 2 ? 'wood' : 'accent'); }
      o.box(11, -1.5, 0, 14, 1.5, M, c1); o.box(-19, -1.2, M, 20, 1.2, M + 1.6, c1); o.box(16, -2.2, M - 2.4, 20, 2.2, M + 1, 'dark'); put(o, 12.5, 0, M + 1.6, 3, 3, 2.6, 'glass'); put(o, 12.5, 0, M + 4.2, 1.4, 1.4, 2, c1); strut(o, 12, 0, M + 6, -17, 0, M + 2, 0.5, 6, 'dark'); for (let h = 6; h < M - 3; h += 7) o.box(14, -2, h - 0.8, 17, 2, h, 'top'); hook(o, -16, 0, Math.max(2, M - s.int(8, 13)), M, 3.5, 7);
    }
  });

  // Four kinds of hull run aground, whole or broken in two
  A('quad', 'Beached ship', { tags: ['object', 'ruin', 'climb'] }, s => {
    const kind = s.int(0, 3), T = s.top, L = 42, B = s.int(5, 6), q = s.int(0, 3), o = F(s, 23, 23, q), H = s.int(6, 8), hull = s.pick(['body', 'accent', 'wood', 'white', 'alt']), low = s.pick(['trim', 'accent', 'dark', 'stone']), deck = s.pick(['wood', 'top', 'alt']), split = s.chance(0.4), gap = split ? s.int(5, 7) : 0, sag = split ? s.int(-2, 3) : 0, slip = split ? s.pick([-3, 0, 3]) : 0;
    ground(s, 46, 46, s.pick(['top', 'alt', 'stone'])); const half1 = o.at(0, 0), half2 = o.at(0, slip, 0, 0), cut = s.int(-4, 4);
    // Hull as slices narrowing to the bow, each with a darker keel below
    const slice = (f, u0, u1, k, h, up) => { f.box(u0, -B * k, 2, u1, B * k, h + up - 0.6, hull); f.box(u0, -B * k * 0.75, 0, u1, B * k * 0.75, 2, low); f.box(u0, -B * k + 0.8, h + up - 0.6, u1, B * k - 0.8, h + up, deck); };
    slice(half1, -21, -13, 0.88, H, kind === 0 ? 3 : 0); slice(half1, -13, cut - gap / 2, 1, H, 0); slice(half2, cut + gap / 2, 11, 1, H, sag); slice(half2, 11, 16, 0.78, H, sag + 0.5); slice(half2, 16, 20, 0.45, H, sag + 1); half2.box(20, -1, H + sag - 1, 22.5, 1, H + sag + 1.5, low);
    if (split) { half1.deco(cut - gap / 2 - 0.1, -B + 0.8, 2.6, cut - gap / 2 + 0.15, B - 0.8, H - 1.2, 'dark'); half1.box(cut - 1.5, -B - 3, 0, cut + 1.5, -B + 1, 2.4, hull); half1.box(cut - 1, 0, 0, cut + 2, 3, 1.3, 'wood'); } else if (s.chance(0.4)) for (let i = 0; i < 4; i++) half1.deco(-12 + i * 5, B - 0.2, 3.5, -10.4 + i * 5, B + 0.12, 4.8, 'dark');
    if (kind === 0) { // tall ship
      half1.box(-21, -B * 0.88, H + 3, -16, B * 0.88, H + 5.5, hull); half1.box(-20.8, -B * 0.8, H + 5.5, -16.4, B * 0.8, H + 6, deck); half1.deco(-21.3, -3, H + 0.6, -21, 3, H + 2.4, 'glow'); const masts = s.int(2, 3), M = Math.min(T - 3, T > 30 ? s.int(24, 34) : 21);
      for (let i = 0; i < masts; i++) { const u = [-9, 9, 0][i], f = u > cut ? half2 : half1; if (Math.abs(u - cut) < gap / 2 + 1) continue; const m = i === 2 && s.chance(0.5) ? H + 5 : M - i * 2; put(f, u, 0, H, 1.4, 1.4, m - H, 'wood', { thin: true }); const k = Math.floor((m - H - 3) / 4.5); for (let j = 0; j < k; j++) { const y = H + 4 + j * 4.5, w = 6.5 - j * 0.9; f.box(u - 0.9, -w, y - 0.8, u + 1.1, w, y, 'wood'); if (s.chance(0.6)) f.deco(u + 0.4, -w + 0.8, y - 4, u + 0.8, w - 0.8, y - 0.8, 'white'); } put(f, u, 0, m, 2.8, 2.8, 0.8, 'accent'); }
      half2.ramp('u', 20, H + sag + 1.5, 22.6, H + sag + 3, -0.6, 0.6, 'wood');
    } else if (kind === 1) { // steamer
      let h = H; for (let i = 0; i < 2; i++) { half1.box(-19 + i * 1.5, -B + 1 + i, h, Math.min(cut - gap / 2 - 1, 2) - i * 2, B - 1 - i, h + 3.2, 'white'); for (let u = -17; u < cut - gap / 2 - 4; u += 3) half1.deco(u, B - 1.1 - i, h + 1, u + 1.4, B - 0.88 - i, h + 2.2, 'dark'); h += 3.2; } const k = s.int(1, 3); for (let i = 0; i < k; i++) if (-15 + i * 6 < cut - gap / 2 - 5) { const t = Math.min(T - h - 2, s.int(5, 8)); put(half1, -14 + i * 6, 0, h, 3.4, 3.4, t * 0.7, 'accent'); put(half1, -14 + i * 6, 0, h + t * 0.7, 3.4, 3.4, t * 0.3, 'dark'); } half2.box(8, -3, H + sag, 11, 3, H + sag + 2.4, 'wood'); put(half2, 14, 0, H + sag + 0.5, 1, 1, 8, 'wood', { thin: true }); half2.box(13, -2.5, H + sag + 5, 15, 2.5, H + sag + 5.6, 'wood');
    } else if (kind === 2) { // freighter: bridge at the stern, cargo stacked forward
      half1.box(-20, -B + 1, H, -14, B - 1, H + 8, 'white'); half1.box(-20.5, -B - 0.5, H + 8, -13, B + 0.5, H + 9, 'accent'); half1.deco(-14.2, -B + 1.6, H + 5.6, -13.85, B - 1.6, H + 7.2, 'glass'); put(half1, -18, 0, H + 9, 2.4, 2.4, Math.min(4, T - H - 11), 'dark'); for (let u = -10; u < 13; u += 7) { const f = u > cut ? half2 : half1, b = H + (u > cut ? sag : 0); if (Math.abs(u - cut) < gap / 2 + 3) continue; for (const v of [-2.6, 2.6]) { const n = s.int(0, 2); for (let i = 0; i < n; i++) put(f, u, v, b + i * 3, 6, 4.6, 3, paint(s)); } }
    } else { // submarine: a round back and a tower
      for (const [f, a, b, y] of [[half1, -20, cut - gap / 2, 0], [half2, cut + gap / 2, 14, sag]]) f.box(a, -B * 0.55, H + y, b, B * 0.55, H + y + 1.6, hull); const f = cut > 3 ? half1 : half2, u = cut > 3 ? -4 : 8, y = H + (cut > 3 ? 0 : sag) + 1.6; f.box(u - 4, -2, y, u + 4, 2, y + 5.5, low); f.box(u - 1, -5.5, y + 2.6, u + 2, 5.5, y + 3.2, low); put(f, u + 2, 0, y + 5.5, 1, 1, 4.5, 'trim', { thin: true }); f.box(u + 1.2, -0.7, y + 10, u + 3.6, 0.7, y + 11, 'trim'); half1.box(-22.5, -1, 1, -20, 1, H + 6, hull); half1.box(-23, -7, 4, -20, 7, 5, low);
    }
    // Ways aboard: a gangplank, crates, an anchor
    const side = s.pick([-1, 1]), u = s.int(-13, -9); o.ramp('v', side * Math.min(22, B + H * 1.45), 0, side * B, H, u, u + 4, 'wood'); const k = s.int(1, 3); for (let i = 0; i < k; i++) put(o, 2 + i * 5, -side * (B + 5 + (i % 2) * 4), 0, 4, 4, 2 + i * 1.6, i % 2 ? 'accent' : 'wood');
    if (kind < 3 && s.chance(0.6)) { const a = o.at(17, side * 13); a.box(-0.8, -0.8, 0, 0.8, 0.8, 7, 'dark'); a.box(-0.8, -4, 0, 0.8, 4, 1.6, 'dark'); for (const y of [-1, 1]) a.box(-0.8, y * 4, 0, 0.8, y * 5.4, 3.4, 'dark'); a.box(-0.8, -2.4, 5, 0.8, 2.4, 6, 'dark'); }
  });

  // Boxes, boxes, boxes: some shut, some open at both ends
  A('quad', 'Container yard', { tags: ['city', 'climb', 'wall', 'easy'] }, s => {
    const T = s.top, rows = s.int(3, 4), lane = s.num(3, 6.5), W = 5, h1 = 4.5, m = ['accent', 'alt', 'body', 'leaf', 'white', 'trim'], o = F(s, 0, 0), plan = s.int(0, 3), most = T > 30 ? s.int(4, 7) : 3; ground(s, 46, Math.min(46, rows * (W + lane) + 2), 'stone', 'trim', true); let n = 0;
    for (let r = 0; r < rows; r++) { const v = 2 + r * (W + lane); if (v + W > 45.5) break; for (let c = 0; c < 3; c++) {
      const k = lim(plan === 0 ? r + c : plan === 1 ? (r === 1 ? 0 : 2 + (r + c) % 3) : plan === 2 ? most - Math.abs(r - 1) * 2 - c : s.int(0, most), 0, most), g = s.num(0, 1.5);
      for (let i = 0; i < k && n < 34; i++, n++) { const u = 2 + c * 14.5 + (i ? s.pick([0, 0, 1.5, -1]) : 0) + g * 0.3, col = s.pick(m), l = s.pick([13, 13, 13, 6.5]), y = i * h1, tw = i && s.chance(0.18); if (tw) { put(o, u + 6, lim(v + 2.5, 6.6, 39), y, 5, 13, h1, col); continue; } if (i < 2 && s.chance(0.28)) { o.box(u, v, y + h1 - 0.5, u + l, v + W, y + h1, col); o.box(u, v, y, u + l, v + W, y + 0.4, col); o.box(u, v, y + 0.4, u + l, v + 0.4, y + h1 - 0.5, col); if (l > 10) { o.box(u + l - 2, v + W - 0.4, y + 0.4, u + l, v + W, y + h1 - 0.5, col); } } else { o.box(u, v, y, u + l, v + W, y + h1, col); if (s.chance(0.5)) o.deco(u - 0.1, v + 0.6, y + 0.5, u + 0.1, v + W - 0.6, y + h1 - 0.5, 'dark'); } } } }
    // Straddle carrier over one lane, or a forklift's half-finished stair
    if (s.chance(0.5) && lane > 4.5) { const u = s.int(14, 30), v = 2 + W, H = Math.min(T - 5, (most > 3 ? 3 : 2) * h1 + 3); for (const x of [u, u + 6]) for (const y of [v + 0.2, v + lane - 1.2]) o.box(x, y, 0, x + 1, y + 1, H, 'accent'); o.box(u - 1, v - 1, H, u + 8, v + lane + 1, H + 1.5, 'accent'); put(o, u + 1.5, v + lane / 2, H + 1.5, 3, 3, 2.5, 'glass'); } else for (let i = 0; i < 3; i++) put(o, 6 + i * 3.4, 2 + W + lane / 2, 0, 2.6, Math.min(2.6, lane - 0.6), (i + 1) * 1.4, 'wood');
  });

  // Saw-tooth sheds, chimneys, tanks, and pipes wide enough to run along
  A('quad', 'Old works', { tags: ['city', 'tech', 'climb', 'flow'] }, s => {
    const T = s.top, o = F(s, 0, 0), plan = s.int(0, 2), H = s.int(6, 9), n = s.int(2, 4), [m1, m2] = s.pick([['body', 'accent'], ['stone', 'accent'], ['alt', 'trim'], ['white', 'body']]), W = s.int(18, 26), v0 = plan === 1 ? 14 : 2, tw = s.int(7, 8), len = n * tw; ground(s, 46, 46, s.pick(['stone', 'top']), 'trim');
    const open = s.chance(0.5); if (open) { o.box(5, v0, 0, 6.5, v0 + W, H, m1); o.box(5 + len - 1.5, v0, 0, 5 + len, v0 + W * 0.35, H, m1); o.box(5, v0 + W - 1, 0, 5 + len, v0 + W, H, m1); o.box(5, v0, H - 1, 5 + len, v0 + W, H, m2); for (let i = 1; i < n; i++) put(o, 5 + i * tw, v0 + W * 0.4, 0, 1.2, 1.2, H - 1, 'trim'); } else o.box(5, v0, 0, 5 + len, v0 + W, H, m1);
    for (let i = 0; i < n; i++) { const u = 5 + i * tw; o.ramp('u', u + 0.1, H + 0.2, u + tw - 1.2, H + 4.4, v0 + 0.5, v0 + W - 0.5, m2); o.box(u + tw - 1.2, v0 + 0.5, H, u + tw - 0.6, v0 + W - 0.5, H + 4.4, 'glass'); } // roof teeth
    for (let i = 0; i < 4 && !open; i++) o.deco(4.88, v0 + 2 + i * W / 4, 2, 5.1, v0 + 4.4 + i * W / 4, 5, s.chance(0.4) ? 'glow' : 'dark');
    const cx = plan === 2 ? 40 : 38, ch = s.int(1, 3), tops = []; for (let i = 0; i < ch; i++) { const v = lim(v0 + 4 + i * 11, 4, 41), h = Math.min(T - 3, (T > 30 ? s.int(18, 40) : s.int(14, 20)) - i * 3), r = 2.6; put(o, cx, v, 0, r * 2 + 1.5, r * 2 + 1.5, 4, 'stone'); for (let k = 0, y = 4; y < h - 1; k++) { const t = Math.min(h - y, 5); put(o, cx, v, y, r * 2 - (k % 2 ? 0.6 : 0), r * 2 - (k % 2 ? 0.6 : 0), t, k % 2 ? 'white' : m2); y += t; } put(o, cx, v, h, r * 2 + 1, r * 2 + 1, 0.8, 'dark'); tops.push([v, h]); ledges(o.at(cx, v), r, 4, Math.max(0, (h - 8) / 4 | 0), 4, 3, 2.4, 'trim', s.int(0, 3), 1); if (s.chance(0.5)) o.wind(cx - 2, v - 2, h + 0.9, cx + 2, v + 2, Math.min(T, h + 14), [0, 0, 15]); }
    // Pipe run: out of the shed, over the yard, into a tank
    const py = lim(v0 + W + 3, 4, 42), ph = s.int(4, 6); if (v0 + W < 40) { o.box(3, py - 1.2, ph - 2, 36, py + 1.2, ph, 'alt'); for (const u of [5, 19, 33]) o.box(u, py - 0.6, 0, u + 1.2, py + 0.6, ph - 2, 'trim'); o.box(10, v0 + W, ph - 2, 12.4, py - 1.2, ph, 'alt'); if (py < 38) { disc(o, 30, Math.min(41, py + 5), 4, 0, ph + 3, 'white'); disc(o, 30, Math.min(41, py + 5), 3, ph + 3, ph + 4, m2); } } else { disc(o, 9, 6.5, 4, 0, ph, 'white'); disc(o, 19, 6.5, 4, 0, ph + 2.5, 'white'); o.box(12, 5.5, ph - 1.4, 16, 7.5, ph, 'alt'); }
    o.ramp('v', Math.max(0, v0 - 2) + 0, 0.6, Math.max(0, v0 - 2) + 12, H, 1, 4.6, 'wood'); o.boost(1.3, Math.max(0, v0 - 2), 4.3, Math.max(0, v0 - 2) + 0.1, 0.3, [0, 1], 24);
  });

  // Track, a train to run along the top of, and a roof over the platform
  A('quad', 'Last stop', { tags: ['city', 'place', 'flow', 'easy'] }, s => {
    const o = F(s, 0, 0), T = s.top, end = s.int(0, 2), v = s.int(9, 13), two = s.chance(0.5), over = s.chance(0.5), cars = s.int(2, 3), m1 = s.pick(['accent', 'body', 'white', 'alt']), m2 = s.pick(['white', 'accent', 'trim']), L = 46; ground(s, over ? 32 : 46, two ? 42 : 34, 'stone', 'body');
    const line = v => { for (const y of [v - 1.4, v + 1.4]) o.deco(0.5, y - 0.2, 0.3, L, y + 0.2, 0.7, 'trim'); for (let u = 1; u < L - 1; u += 3) o.deco(u, v - 2.4, 0, u + 1, v + 2.4, 0.3, 'wood'); if (over) o.box(32, v - 2.6, -1.4, 46, v + 2.6, 0, 'wood'); };
    const train = (v, u0, n, eng) => { for (let i = 0; i < n; i++) { const u = u0 + i * 13; if (u + 12 > 46) break; if (eng && i === n - 1) { o.box(u, v - 2.4, 1, u + 4, v + 2.4, 5.6, m1); o.box(u + 4, v - 1.8, 1, u + 11, v + 1.8, 4, 'dark'); put(o, u + 9, v, 4, 1.6, 1.6, 2.4, 'dark'); o.box(u - 0.4, v - 2.8, 5.6, u + 4.5, v + 2.8, 6.2, m2); o.box(u + 11, v - 2.2, 0.7, u + 12, v + 2.2, 2.2, m2); } else if (s.chance(0.3)) { o.box(u, v - 2.4, 1, u + 12, v + 2.4, 2.2, 'wood'); put(o, u + 3.5, v, 2.2, 4, 4, 2.6, paint(s)); put(o, u + 9, v, 2.2, 3, 3.4, 1.8, paint(s)); } else { o.box(u, v - 2.4, 1, u + 12, v + 2.4, 5, m1); o.box(u + 0.4, v - 2, 5, u + 11.6, v + 2, 5.6, m2); for (let k = 0; k < 4; k++) o.deco(u + 1.2 + k * 2.8, v - 2.55, 2.8, u + 3 + k * 2.8, v - 2.3, 4.2, 'glass'); } o.deco(u + 1, v - 2.2, 0.4, u + 11, v + 2.2, 1, 'dark'); if (i < n - 1) o.box(u + 12, v - 0.6, 1.2, u + 13, v + 0.6, 2, 'trim'); } };
    line(v); if (two) line(v + 21); train(v, s.int(3, 8), cars, s.chance(0.6)); if (two && s.chance(0.7)) train(v + 21, s.int(1, 18), s.int(1, 2), false);
    // Platform with a canopy, a footbridge, and one more thing
    const p0 = v + 4, p1 = two ? v + 17 : Math.min(33, v + 17), pm = (p0 + p1) / 2, ch = s.int(6, 7); o.box(3, p0, 0, 30, p1, 1, 'alt'); for (let u = 6; u <= 28; u += 11) put(o, u, pm, 1, 1, 1, ch - 1, 'trim'); const kind = s.int(0, 2); if (kind === 0) o.box(4, p0 - 1, ch, 30, p1 + 1, ch + 0.8, m1); else if (kind === 1) { o.box(4, p0 - 1, ch, 30, pm - 1, ch + 0.8, m1); o.box(4, pm + 1, ch, 30, p1 + 1, ch + 0.8, m1); o.box(4, pm - 1, ch - 0.4, 30, pm + 1, ch + 0.4, 'glass'); } else for (let u = 4; u < 29; u += 9) o.box(u, p0 - 1, ch + (u % 2), u + 8, p1 + 1, ch + 0.8 + (u % 2), u % 2 ? m1 : m2);
    const bu = s.int(33, 37), bh = Math.min(T - 8, 9); if (!over && s.chance(0.75)) { o.box(bu, 1, bh, bu + 5, p1, bh + 1, 'wood'); o.box(bu, 1, 0, bu + 5, 3.5, bh, 'stone'); o.box(bu, p1 - 2.5, 0, bu + 5, p1, bh, 'stone'); o.box(bu, p0, 1, bu + 5, p0 + 2, 4.5, 'alt'); o.box(bu + 4.4, 1, bh + 1, bu + 5, p1, bh + 2, 'trim'); }
    if (end === 0) { const c = o.at(17, pm); put(c, 0, 0, ch + 0.8, 1, 1, 3, 'trim'); coin(c, 0, -0.5, ch + 5.8, 2.4, 1, 'white'); c.deco(-0.2, -0.8, ch + 5.6, 0.2, -0.5, ch + 7.4, 'dark'); c.deco(0, -0.8, ch + 5.6, 1.6, -0.5, ch + 6, 'dark'); } else if (end === 1) { const x = o.at(6, two ? 3 : p1 - 3); for (const [a, b] of FOUR) put(x, a * 1.8, b * 1.8, 0, 0.7, 0.7, 7, 'wood', { thin: true }); disc(x, 0, 0, 3, 7, 11, m1); } else { put(o, 4, v - 5, 0, 1, 1, 8, 'white', { thin: true }); o.box(3, v - 5.5, 6.6, 9, v - 4.5, 7.6, 'accent'); o.hoop(24, v, 9.5, 'u', 2.8); }
  });

  // A bank of seats under a roof, the pitch in front of it
  A('quad', 'Grandstand', { tags: ['place', 'climb', 'flow'] }, s => {
    const T = s.top, plan = s.int(0, 3), rows = s.int(5, 8), dp = s.pick([2, 2.5]), up = s.pick([1.2, 1.5]), m1 = s.pick(['accent', 'alt', 'body', 'white']), m2 = s.pick(['white', 'top', 'stone']); ground(s, 46, 46, s.pick(['top', 'leaf']));
    const stand = (f, half2, n, roof) => { const D = n * dp; for (let i = 0; i < n; i++) f.box(i * dp, -half2, 0, (i + 1) * dp, half2, 1 + i * up, i % 2 ? m1 : m2); f.ramp('u', -0.6, 0.4, D - dp, 1.1 + (n - 1) * up, -1.7, 1.7, 'stone'); const h = 1 + (n - 1) * up; f.box(D, -half2, 0, D + 1, half2, h + 1.5, 'trim');
      if (roof && h + 9 < T) { const ps = [-half2 + 1, 0, half2 - 1]; for (const v of ps) f.box(D - 0.5, v - 0.6, h + 1.5, D + 0.7, v + 0.6, h + 7, 'trim'); if (roof === 1) f.box(D - n * dp * 0.8, -half2 - 0.8, h + 7, D + 1, half2 + 0.8, h + 8, m1); else for (let i = 0; i < 3; i++) f.box(D - n * dp * 0.8, -half2 + i * half2 * 0.68, h + 6 + (i === 1 ? 1.6 : 0), D + 1, -half2 + i * half2 * 0.68 + half2 * 0.64, h + 7 + (i === 1 ? 1.6 : 0), i === 1 ? m2 : m1); } };
    const D = rows * dp; stand(F(s, 45 - D, 23, 0), plan === 1 ? 13 : 18, rows, s.int(0, 2)); if (plan === 1 || plan === 2) stand(F(s, 19, 45 - (rows - 2) * dp, 1), plan === 2 ? 8 : 12, rows - 2, s.int(0, 2)); if (plan === 3) stand(F(s, 14, 44 - 4 * dp, 1), 9, 4, 0);
    // Floodlights
    for (let i = s.int(1, 3); i--;) { const [x, y] = [[3, 43], [43, 2.5], [3, 3]][i], h = Math.min(T - 5, s.int(14, 20)); if (plan === 1 && !i) continue; s.box(x - 0.8, y - 0.8, 0, x + 0.8, y + 0.8, h, 'trim'); s.box(x - 2.5, y - 2.5 < 0 ? 0 : y - 2.5, h, x + 2.5 > 46 ? 46 : x + 2.5, y + 2.5 > 46 ? 46 : y + 2.5, h + 1, 'trim'); s.deco(x - 1.8, y - 1.8, h + 1, x + 1.8, y + 1.8, h + 2.6, 'glow'); for (let k = 1; k * 4 < h - 2; k++) s.box(x + (x > 20 ? -3.4 : 0.8), y - 1.5 < 0 ? 0 : y - 1.5, k * 4 - 0.6, x + (x > 20 ? -0.8 : 3.4), y + 1.5, k * 4, 'alt'); }
    // The game: goals to dive through, hurdles, or a bouncing ball
    const g = s.int(0, 2), pw = 45 - D; if (g === 0) for (const y of [8, 34]) { if (y > 30 && plan) continue; for (const x of [pw / 2 - 4, pw / 2 + 4]) s.box(x - 0.4, y - 0.4, 0, x + 0.4, y + 0.4, 5, 'white'); s.box(pw / 2 - 4.4, y - 0.4, 5, pw / 2 + 4.4, y + 0.4, 5.8, 'white'); } else if (g === 1) for (let i = 0; i < 4; i++) { s.box(5, 6 + i * 7, 0.6, pw - 6, 6.8 + i * 7, 1.4, i % 2 ? 'white' : 'accent'); for (const x of [5, pw - 6.6]) s.box(x, 6.1 + i * 7, 0, x + 0.6, 6.7 + i * 7, 0.6, 'trim'); } else { disc(F(s, 0, 0), pw / 2, 16, 2.6, 0.6, 4.6, 'white'); disc(F(s, 0, 0), pw / 2, 16, 1.6, 0, 5.2, 'white'); s.deco(pw / 2 - 0.9, 15.1, 5.2, pw / 2 + 0.9, 16.9, 5.4, 'dark'); }
    for (const y of [2, 22, 40]) if (y < 40 || !plan) s.deco(3, y, 0, pw - 3, y + 0.4, 0.22, 'white'); s.deco(2.8, 2, 0, 3.2, 40, 0.2, 'white');
  });

  // ---------- creatures and bones ----------
  // Ribs to run through, a spine to run along. On its belly, on its back, or half swallowed by the ground
  A('quad', 'Leviathan ribs', { tags: ['nature', 'ruin', 'flow', 'climb'] }, s => {
    const pose = s.int(0, 2), q = s.int(0, 1), o = F(s, 23, 23, q + s.pick([0, 2])), T = s.top, n = s.int(5, 8), g = 26 / n, H = Math.min(T - 6, s.int(9, 13) + (T > 30 ? s.int(0, 8) : 0)), W = s.int(7, 11), bone = s.pick(['white', 'white', 'stone', 'alt']), t = s.num(1.4, 2), head = s.int(0, 2), sink = pose === 2 ? 4 : 0;
    ground(s, 46, 46, s.pick(['top', 'alt', 'stone', 'leaf']));
    const spine = pose === 1 ? 0 : H - sink; for (let i = 0; i < n; i++) {
      const u = -12 + (i + 0.5) * g, k = 0.6 + 0.4 * Math.sin((i + 0.7) / n * Math.PI), h = H * k, w = W * k, lost = s.chance(0.12) ? s.pick([-1, 1]) : 0;
      if (pose === 1) { for (const z of [-1, 1]) { if (z === lost) continue; o.box(u - t / 2, z * 1.5, 0, u + t / 2, z * w * 0.7, 1.8, bone); o.box(u - t / 2, z * w * 0.7, 0.6, u + t / 2, z * (w + t * 0.4), h * 0.55, bone); o.box(u - t / 2, z * (w - t * 0.6), h * 0.55, u + t / 2, z * (w - t * 0.6 - 2), h * (0.75 + (i % 3) * 0.08), bone); } continue; }
      for (const z of [-1, 1]) { if (z === lost) { o.box(u - t / 2, z * (w - t), 0, u + t / 2, z * w, h * 0.35, bone); continue; } o.box(u - t / 2, z * (w - t), 0, u + t / 2, z * w, h * 0.68 - sink, bone); o.box(u - t / 2, z * w * 0.5, h * 0.68 - sink - 0.8, u + t / 2, z * (w - 0.5), h * 0.9 - sink, bone); o.box(u - t / 2, 0, h - sink - 1.4, u + t / 2, z * w * 0.62, h - sink, bone); }
      o.box(u - g * 0.32, -1.6, h - sink - 1, u + g * 0.32, 1.6, h - sink + 1.2, bone); if (s.chance(0.5)) o.box(u - 0.6, -0.6, h - sink + 1.2, u + 0.6, 0.6, h - sink + 2.8, bone);
    }
    if (pose === 1) for (let i = 0; i < n; i++) put(o, -12 + (i + 0.5) * g, 0, 0, g * 0.7, 3, 2.4, bone);
    // Tail: vertebrae stepping down, so it doubles as the stairs
    const e = pose === 1 ? 2.4 : H * 0.72 - sink; for (let i = 0; i < 3; i++) { const y = Math.max(1.6, e * (1 - (i + 0.6) / 3.2)); put(o, -14 - i * 3, (i * i) * 0.5 * (n % 2 ? 1 : -1), y - 1.6, 2.4, 2.6 - i * 0.4, 1.6, bone); if (y > 4) put(o, -14 - i * 3, i * i * 0.5 * (n % 2 ? 1 : -1), 0, 1, 1, y - 1.6, bone); }
    // Skull: long jaw, beaked, or horned; always open enough to run into
    const hy = pose === 1 ? 0 : 0, sk = s.int(4, 5); o.box(13.5, -sk, hy, 21, -sk + 1.6, hy + 2.6, bone); o.box(13.5, sk - 1.6, hy, 21, sk, hy + 2.6, bone); o.box(13.5, -sk, hy + 6, 18, sk, hy + 9.5, bone); o.box(18, -sk * 0.65, hy + 6, 22.8, sk * 0.65, hy + 8.4, bone); for (const z of [-1, 1]) { o.deco(15, z * (sk - 0.1) - 0.15, hy + 7, 17, z * (sk - 0.1) + 0.25, hy + 8.7, 'dark'); o.box(13.5, z * sk, hy + 2.6, 15, z * (sk - 1.4), hy + 6, bone); for (let i = 0; i < 2; i++) o.deco(18.6 + i * 2, z * sk * 0.6 - 0.4, hy + 4.8, 19.6 + i * 2, z * sk * 0.6 + 0.4, hy + 6, 'white'); if (head === 1) { o.box(14, z * sk, hy + 8, 15.6, z * (sk + 3), hy + 9.4, bone); o.box(14, z * (sk + 1.6), hy + 9.4, 15.6, z * (sk + 3), hy + 13, bone); } }
    if (head === 2) o.box(14, -1, hy + 9.5, 17, 1, hy + 13, bone); if (pose !== 1 && s.chance(0.5)) o.boost(-10, -2, -2, 2, 0, [1, 0], 26); if (T > 30 && pose === 0) o.hoop(-4, 0, H + 7, 'u', 3.2);
  });

  // A standing skeleton: long neck, sail back, plates or a great jaw
  A('quad', 'Standing bones', { tags: ['nature', 'object', 'climb'] }, s => {
    const T = s.top, kind = s.int(0, 3), q = s.int(0, 3), o = F(s, 23, 23, q), k = T > 30 ? s.num(1, 1.6) : 1, B = Math.round((kind === 3 ? 9 : 8) * k), bone = s.pick(['white', 'stone', 'alt', 'white']), c = kind === 3 ? 2 : 0; ground(s, 46, 46, s.pick(['top', 'stone', 'leaf']));
    if (s.chance(0.6)) { o.box(-13, -8, 0, 13, 8, 0.6, 'trim'); } // museum plinth
    for (let u = -7; u <= 7; u += 3.5) o.box(u - 1.4, -1.8, B, u + 1.4, 1.8, B + 2.2, bone); o.box(-8.4, -0.8, B + 0.3, 8.4, 0.8, B + 1.4, bone); // back
    for (let u = -4; u <= 5; u += 3) for (const z of [-1, 1]) { const d = 4.4 - Math.abs(u) * 0.3; o.box(u - 0.6, z * 0.8, B + 0.2, u + 0.6, z * d, B + 1.4, bone); o.box(u - 0.6, z * (d - 1.1), B - 3.8 * k, u + 0.6, z * d, B + 0.2, bone); }
    const legs = kind === 3 ? [-1] : [-6.5, 6.5]; for (const u of legs) for (const z of [-1, 1]) { const st = s.int(-1, 1) * 1.5; put(o, u, z * 4, B * 0.5, 2.6, 2, B * 0.5 + 0.6, bone); put(o, u + st, z * 4, 0.6, 2, 1.8, B * 0.5 - 0.4, bone); put(o, u + st + 0.8, z * 4, 0, 4.4, 3, 1, bone); } o.box(-7.5, -4.6, B + 0.6, -5.5, 4.6, B + 2, bone); if (kind < 3) o.box(5.5, -4.6, B + 0.6, 7.5, 4.6, B + 2, bone);
    let h = B + 2; const tl = s.int(3, 5), curl = s.pick([-1, 0, 1]); for (let i = 0; i < tl; i++) { h -= (B + 0.5) / tl; put(o, -10.5 - i * (11 / tl), curl * i * i * 0.6, Math.max(0, h - 1.6), 11 / tl - 0.4, 3 - i * 0.4, 1.6, bone); } // tail down to the floor
    if (kind === 0) { // long neck, steps to the sky
      const N = T > 30 ? s.int(5, 9) : 3, up = Math.min(3.4, (T - B - 9) / N); let u = 9, y = B + 2; const lean = s.num(0.4, 1.6); for (let i = 0; i < N; i++) { u = Math.min(17, u + lean); y += up; o.box(u - 1.5, -1.5, y - 1.8, u + 1.5, 1.5, y, bone); o.box(u - 0.8 - lean * 0.5, -0.7, y - up, u + 0.6, 0.7, y - 1.8, bone); } o.box(u - 1.5, -2, y, u + 5, 2, y + 2, bone); o.box(u - 1.5, -2.2, y + 2, u + 2.5, 2.2, y + 3.8, bone); for (const z of [-1, 1]) o.deco(u, z * 2.2 - 0.1, y + 2.3, u + 1.4, z * 2.2 + 0.1, y + 3.4, 'dark');
    } else { const big = kind === 3 ? 1.4 : 1, y = kind === 3 ? B + 4 : B - 0.5; if (kind === 3) for (let i = 0; i < 2; i++) put(o, 9 + i * 1.6, 0, B + 1 + i * 1.6, 2.4, 3, 2, bone); else put(o, 10, 0, B, 3, 2.6, 1.8, bone);
      o.box(11, -2.6 * big, y, 14 + big, 2.6 * big, y + 3.4 * big, bone); o.box(14 + big, -1.8 * big, y, 18 + 2 * big, 1.8 * big, y + 2.2 * big, bone); o.box(12.5, -1.6 * big, y - 2.6 * big, 17 + 2 * big, 1.6 * big, y - 1.4 * big, bone); o.box(11, -1.6 * big, y - 2.6 * big, 12.5, 1.6 * big, y, bone); for (const z of [-1, 1]) o.deco(12.4, z * 2.6 * big - 0.1, y + 1.4, 14, z * 2.6 * big + 0.1, y + 2.8, 'dark'); for (let i = 0; i < 3; i++) o.deco(14.8 + i * 1.6, -1.5 * big, y - 0.9, 15.5 + i * 1.6, 1.5 * big, y, 'white');
      if (kind === 1) for (let i = 0; i < 6; i++) { const p = [2.5, 4.5, 6, 6, 4.5, 2.5][i] * Math.min(k, 1.25); o.box(-7.6 + i * 2.6, -0.6, B + 2.2, -5.4 + i * 2.6, 0.6, B + 2.2 + Math.min(p, T - B - 4), 'accent'); } // sail
      else if (kind === 2) { for (let i = 0; i < 5; i++) for (const z of [-1, 1]) if ((i + (z > 0)) % 2) o.box(-8 + i * 3.2, z * 1.2 - 0.5, B + 2.2, -5.4 + i * 3.2, z * 1.2 + 0.5, B + 4.6 + (i === 2 ? 1.4 : 0), 'accent'); o.box(10.2, -4.6, y + 1, 11.2, 4.6, y + 6, 'accent'); for (const z of [-1, 1]) o.box(14, z * 1.6 - 0.5, y + 3, 15.2, z * 1.6 + 0.5, y + 6.4, bone); }
      else for (const z of [-1, 1]) { o.box(5, z * 2, B - 0.6, 8, z * 3, B + 0.4, bone); o.box(7.2, z * 2, B - 2.6, 8.2, z * 3, B - 0.6, bone); } }
    for (let i = 0; i < 2; i++) put(o, -14 + i * 2, 12 * (curl || 1), 0, 4, 4, 2 + i * 2.6, 'stone'); // rocks to start from
  });

  // Palm up, reaching, pointing, or a pair cupped together
  A('quad', 'Giant hand', { tags: ['object', 'climb', 'ruin'] }, s => {
    const T = s.top, kind = s.int(0, 3), q = s.pick([1, 2]), o = F(s, 23, 23, q), m = s.pick(['stone', 'body', 'alt', 'white', 'top']), cuff = s.pick(['accent', 'trim', 'leaf', 'dark']), k = T > 30 ? s.num(1, 1.5) : 1, piece = s.pick([0.1, 0.3, 0]); if (s.chance(0.6)) ground(s, 30, 30); else { s.box(0, 0, -1, 16, 16, 0, 'top'); s.box(6, 6, -9, 14, 14, -1, 'body'); }
    // One finger as three blocks, curling by `curl` meters of height per joint
    const flat = (f, u, v, h, w, l, curl) => { for (let i = 0; i < 3; i++) { if (i === 2 && s.chance(piece)) return; f.box(u, v - w / 2, h - w * 0.9, u + l, v + w / 2, h, m); if (i === 2) f.deco(u + l * 0.45, v - w * 0.32, h, u + l - 0.2, v + w * 0.32, h + 0.12, 'white'); u += l; h += curl; } };
    const tall = (f, u, v, h, w, l, lean) => { for (let i = 0; i < 3; i++) { if (i === 2 && s.chance(piece)) return; f.box(u - w / 2, v - w / 2, h, u + w / 2, v + w / 2, h + l, m); u += lean; h += l; } };
    if (kind === 0) { // offering something
      const H = s.int(5, 8) * k | 0; o.box(-10, -3.6, -14, -3, 3.6, H - 4, m); o.box(-11, -4.4, H - 9, -2, 4.4, H - 6, cuff); o.box(-9, -7, H - 4, 6, 7, H, m); for (let i = 0; i < 4; i++) flat(o, 6, -5.2 + i * 3.5, H, 2.9, [3.6, 4.4, 4.6, 3.8][i], s.pick([0.6, 1.2, 1.8, 2.4])); flat(o.at(-3, 7, 1), 0, 0, H + 0.5, 3.2, 3.2, 1);
      for (let i = 1; i * 3.4 < H; i++) o.box(-9 + i * 3, -11 + (i % 2), i * 3.4 - 1.2, -5 + i * 3, -7, i * 3.4, 'leaf'); const g = s.int(0, 4), c = o.at(-1, 0); if (g === 0) { disc(c, 0, 0, 3.6, H, H + 1.4, 'accent'); disc(c, 0, 0, 4.4, H + 1.4, H + 5, 'accent'); disc(c, 0, 0, 3.2, H + 5, H + 6.6, 'accent'); } else if (g === 1) c.tree(0, 0, H, Math.min(1.5, (T - H) / 9.5)); else if (g === 2) { put(c, 0, 0, H, 6, 7, 4, 'white'); put(c, 0, 0, H + 4, 7.4, 8.4, 1, 'accent'); put(c, 0, 0, H + 5, 4, 8.4, 1.4, 'accent'); c.deco(-3.2, -1, H, -2.9, 1, H + 2.6, 'dark'); } else if (g === 3) c.pad(0, 0, H + 0.5, 15, 4); else c.hoop(0, 0, H + 6, 'u', 3);
    } else if (kind === 1) { // reaching for the sky
      const H = Math.min(T - 21, s.int(1, 4)) + (T > 30 ? s.int(4, 20) : 0), w = 11; o.box(-2.5, -3.5, -14, 3.5, 3.5, H, m); o.box(-3.5, -4.5, H - 4, 4.5, 4.5, H - 1.5, cuff); o.box(-2.5, -w / 2, H, 3, w / 2, H + 8, m); const l = [3.2, 4, 4.3, 3.6], b = s.num(0, 1.4); for (let i = 0; i < 4; i++) tall(o, 0, -4.2 + i * 2.8, H + 8, 2.4, l[i] * s.pick([1, 1, 0.75]), b * s.pick([1, 1, 0])); for (let i = 0; i < 3; i++) o.box(-1.5, 5 + i * 1.8, H + 2.5 + i * 2.6, 2, 7.6 + i * 1.8, H + 5.4 + i * 2.6, m);
      ledges(o.at(0.5, 0), 3.5, -1, Math.max(1, (H + 1) / 3.6 | 0), 3.4, 4.5, 3, 'leaf', s.int(0, 3), 1); o.box(-6, -5, H + 3, -2.5, 0, H + 4, 'leaf'); if (H < 5) put(o, -7, 3, 0, 4, 5, 2.6, 'stone');
    } else if (kind === 2) { // pointing the way
      const H = s.int(6, 10) * k | 0; o.box(-9, -3.4, -14, -2, 3.4, H - 6, m); o.box(-10, -4.2, H - 11, -1, 4.2, H - 8, cuff); o.box(-9, -5.5, H - 6, 2, 5.5, H, m); flat(o, 2, 4, H, 3, 6, s.pick([0, 0.8, 1.4])); for (let i = 0; i < 3; i++) { o.box(2, -5.4 + i * 3, H - 3, 5, -2.9 + i * 3, H - 0.3, m); o.box(0, -5.4 + i * 3, H - 6, 4.4, -2.9 + i * 3, H - 3, m); } tall(o, -4, -4, H, 2.8, 2.6, 0.4); for (let i = 1; i * 3.4 < H + 1; i++) o.box(-14 + (i % 2) * 0.5, -6 + i * 2.6, i * 3.4 - 1.2, -9, -2.4 + i * 2.6, i * 3.4, 'leaf'); if (H + 6 < T) o.hoop(18.5, 4, H + 5, 'u', 3);
    } else { // cupped pair with water in them
      const H = s.int(4, 7); for (const z of [-1, 1]) { const f = o.at(0, z * 6); f.box(-10, -2.6, -14, -5, 2.6, H - 2, m); f.box(-10.6, -3.2, H - 6, -4.4, 3.2, H - 4, cuff); f.box(-9, -5, H - 2, 6, 5, H, m); for (let i = 0; i < 4; i++) flat(f, 6, -3.7 + i * 2.5, H + 0.6, 2.2, 2.6, 1.7); f.box(-9, z * 5, H - 1, 7, z * 7, H + 3.5, m); f.box(-7, z * 2.2, H + 0.5, -3, z * 4.8, H + 4, m); } o.box(-8.6, -10, H, 5.9, 10, H + 0.5, 'glass'); disc(o, -1, 0, 3, H + 0.5, H + 1, 'leaf'); o.deco(-1.8, -0.8, H + 1, -0.2, 0.8, H + 2.2, 'accent'); put(o, -12, 0, 0, 4, 6, 2.5, 'stone'); if (H + 11 < T) o.hoop(0, 0, H + 8, 'h', 3.4);
    }
  });

  // An old tortoise with a village on its back
  A('quad', 'Shellback', { tags: ['nature', 'city', 'climb', 'easy'] }, s => {
    const T = s.top, o = F(s, 23, 23, s.int(0, 3)), r = s.int(12, 15), leg = s.int(3, 5), skinM = s.pick(['leaf', 'body', 'alt', 'top']), sh = s.pick([['trim', 'stone'], ['accent', 'trim'], ['wood', 'alt'], ['body', 'leaf']]), out = s.chance(0.7), swim = s.chance(0.3);
    s.box(0, 0, -1, 20, 9, 0, 'top'); s.box(0, 0, -1, 9, 20, 0, 'top'); if (swim) s.box(5, 5, -3, 45, 45, -1.2, 'glass'); else ground(s, 45, 45, 'top'); const step = s.int(-1, 1);
    for (const [x, y] of FOUR) if (swim) o.box(x * 7, y * (r - 4), leg - 3, x * 13, y * Math.min(22, r + 7), leg - 1.4, skinM); else { put(o, x * 9 + step * y, y * (r - 4), 0, 5, 5, leg + 1, skinM); put(o, x * 9 + step * y + 1.6, y * (r - 4), 0, 5, 5.6, 1.4, skinM); }
    disc(o, 0, 0, r, leg, leg + 2, 'white'); const tiers = s.int(2, 4), dh = s.pick([2, 2.5, 3]); let h = leg + 2, R = r + 1; for (let i = 0; i < tiers; i++) { disc(o, 0, 0, R, h, h + dh, sh[i % 2]); h += dh; R -= s.num(1.5, 3); }
    if (out) { const n = s.int(0, 2) * 1.5; o.box(r - 3, -2, leg, r + 4, 2, leg + 3, skinM); o.box(r + 2, -1.8, leg + 1, r + 5, 1.8, leg + 4 + n, skinM); o.box(r + 2, -3, leg + 3 + n, Math.min(22.5, r + 8.5), 3, leg + 7 + n, skinM); for (const z of [-1, 1]) o.deco(r + 5, z * 3 - 0.12, leg + 5 + n, r + 6.4, z * 3 + 0.12, leg + 6.4 + n, 'dark'); } else o.box(r - 1, -3, leg, r + 1.6, 3, leg + 3, 'dark'); o.box(-r - 4, -1, leg, -r + 1, 1, leg + 1.4, skinM);
    // On top: houses, a wood, a tower, or a bath
    const what = s.int(0, 3), R2 = R + 1; if (what === 0) for (let i = 0; i < 4; i++) { const [x, y] = FOUR[i], f = o.at(x * R2 * 0.5, y * R2 * 0.5), t = s.int(3, 5); if (s.chance(0.2)) continue; put(f, 0, 0, h, 3.6, 3.6, t, i % 2 ? 'white' : 'alt'); put(f, 0, 0, h + t, 4.6, 4.6, 0.8, 'accent'); put(f, 0, 0, h + t + 0.8, 2.6, 4.6, 0.8, 'accent'); f.deco(-0.6, -1.95, h, 0.6, -1.7, h + 2, 'dark'); }
    else if (what === 1) for (let i = s.int(2, 4); i--;) o.tree(s.num(-R2 + 2, R2 - 2) * 0.7, s.num(-R2 + 2, R2 - 2) * 0.7, h, Math.min(s.num(0.7, 1.3), (T - h) / 9.5)); else if (what === 2) { const t = Math.min(T - h - 3, T > 30 ? s.int(12, 28) : 7); put(o, 0, 0, h, 5, 5, t, 'white'); put(o, 0, 0, h + t, 7, 7, 1, 'accent'); ledges(o, 2.5, h, Math.max(1, (t - 1) / 3.4 | 0), 3.4, 4, 2.6, 'wood', 0, 1); } else { ring(o, 0, 0, R2 - 0.5, 1.4, h, h + 1.4, 'stone', n => n === 5); disc(o, 0, 0, R2 - 2, h, h + 0.5, 'glass'); if (h + 9 < T) o.hoop(0, 0, h + 6, 'h', 3); }
    // Up the side by scutes and moss steps
    const f = o.at(0, 0, s.pick([1, 3])); for (let i = 0; i * 3 < leg + 1; i++) f.box(r + 1 + (1 - i) * 1.4, -4 + i * 3, i * 3, r + 4 + (1 - i) * 1.4, i * 3, (i + 1) * 2.6, 'stone');
  });

  // Faces stacked on faces; ears, beaks and wings are the ladder
  A('quad', 'Totem stand', { tags: ['tall', 'climb', 'wall', 'ruin'] }, s => {
    const T = s.top, n = s.int(1, 4), where = s.pick([[[16, 16], [32, 28], [30, 10], [12, 33]], [[12, 12], [20, 20], [28, 28], [36, 36]], [[14, 24], [24, 14], [34, 24], [24, 34]]]), m = [s.pick(['wood', 'stone', 'body']), 'accent', 'alt', 'leaf', 'top', 'white']; ground(s, n > 2 ? 44 : 38, n > 2 ? 44 : 38);
    for (let p = 0; p < n; p++) {
      const [x, y] = where[p], most = Math.min(T - 5, n > 2 ? s.int(10, T > 30 ? 34 : 18) : T > 30 ? s.int(24, 56) : 18), base = s.int(1, 3), r = s.num(2.4, 3.4) + (n < 2 ? 0.8 : 0), o = F(s, x, y, s.int(0, 3)); put(o, 0, 0, 0, r * 2 + 3, r * 2 + 3, base, 'stone'); let h = base, i = 0;
      while (h + 4 < most && i < 12) { const t = s.pick([4, 4.5, 5]), f = o.at(0, 0, n > 2 ? 0 : i % 2 ? s.int(0, 3) : 0), c = m[s.int(0, 5)], kind = s.int(0, 5), w = r + (i % 2 ? 0.4 : 0); f.box(-w, -w, h, w, w, h + t, c); for (const z of [-1, 1]) { f.deco(w - 0.1, z * w * 0.5 - 0.7, h + t * 0.5, w + 0.2, z * w * 0.5 + 0.7, h + t * 0.5 + 1.3, 'white'); f.deco(w + 0.1, z * w * 0.5 - 0.3, h + t * 0.5 + 0.3, w + 0.35, z * w * 0.5 + 0.4, h + t * 0.5 + 1, 'dark'); }
        if (kind === 0) for (const z of [-1, 1]) f.box(-1.2, z * w, h + t - 1.4, 1.6, z * (w + s.int(3, 5)), h + t - 0.4, 'accent'); else if (kind === 1) f.box(w, -1, h + t * 0.25, w + 3.4, 1, h + t * 0.25 + 1.3, 'accent'); else if (kind === 2) { f.box(w, -w * 0.8, h, w + 2.6, w * 0.8, h + 1, c); f.deco(w, -w * 0.7, h + 1, w + 0.2, w * 0.7, h + 1.8, 'dark'); } else if (kind === 3) { for (const z of [-1, 1]) { f.box(-0.8, z * w, h + 0.6, 1.2, z * (w + 2.6), h + 1.8, c); f.box(-0.8, z * (w + 1.4), h + 1.8, 1.2, z * (w + 2.6), h + 3.6, c); } } else if (kind === 4) f.box(-w - 0.9, -w - 0.9, h + t - 1, w + 0.9, w + 0.9, h + t, 'trim'); else f.box(w, -w, h + t - 1.6, w + 2.4, w, h + t - 0.8, c); h += t; i++; }
      const c = s.int(0, 2); if (c === 0) { put(o, 0, 0, h, 1.6, r * 2 + 6, 2, 'accent'); put(o, 0, 0, h + 2, 1.6, 2, 2, 'accent'); } else if (c === 1) for (const [a, b] of FOUR) put(o, a * r * 0.7, b * r * 0.7, h, 1.2, 1.2, 1.6 + (a + b), 'accent'); else put(o, 0, 0, h, r * 2 + 3, r * 2 + 3, 1, 'top');
    }
    if (n > 1 && s.chance(0.4)) { const [a, b] = where, h = 7; strut(F(s, 0, 0), a[0], a[1], h, b[0], b[1], h, 1.6, 6, 'wood', 1); } if (n < 3) for (let i = s.int(2, 4); i--;) put(F(s, 0, 0), s.int(5, 34), s.pick([4, 33]), 0, 3, 3, s.int(1, 3), 'stone');
  });

  // Sitting, kneeling, waving, or fallen apart
  A('quad', 'Resting robot', { tags: ['tech', 'object', 'climb', 'toy'] }, s => {
    const T = s.top, k = T > 30 ? s.num(1, 1.9) : 1, S = v => half(v * k), pose = s.int(0, 3), q = s.int(0, 3), m1 = s.pick(['body', 'accent', 'white', 'alt', 'top']), m2 = s.pick(['trim', 'stone', 'accent', 'dark']), headless = pose === 3 || s.chance(0.15), room = Math.min(17, 21 / k); ground(s, 45, 45, s.pick(['top', 'stone', 'leaf'])); const o = F(s, 23, 23, q), B = pose === 1 ? 5 : pose === 3 ? 0 : 1, bx = pose === 3 ? -5 : -7;
    const b = (u0, v0, h0, u1, v1, h1, m) => o.box(lim(S(u0), -22.5, 22.5), lim(S(v0), -22.5, 22.5), S(h0), lim(S(u1), -22.5, 22.5), lim(S(v1), -22.5, 22.5), S(h1), m), d = (u0, v0, h0, u1, v1, h1, m) => o.deco(S(u0), S(v0), S(h0), S(u1), S(v1), S(h1), m);
    b(bx - 3.5, -4, B, bx + 3.5, 4, B + 2.5, m2); b(bx - 4, -5, B + 2.5, bx + 4, 5, B + 11, m1); d(bx + 4, -3, B + 5, bx + 4.3, 3, B + 9.5, m2); const lamp = s.int(0, 2); if (lamp === 0) d(bx + 4.2, -1.2, B + 6, bx + 4.6, 1.2, B + 8.4, 'glow'); else if (lamp === 1) for (let i = 0; i < 3; i++) d(bx + 4.2, -2 + i * 1.5, B + 7, bx + 4.6, -1 + i * 1.5, B + 8, i === 1 ? 'glow' : 'accent'); else for (let i = 0; i < 3; i++) d(bx + 4.2, -2, B + 5.6 + i * 1.2, bx + 4.6, 2, B + 6.1 + i * 1.2, 'dark');
    // Legs
    if (pose === 1) { b(bx - 3, -4.5, 0, bx + 6, -1.5, 3, m2); b(bx, 1.5, 3, bx + 8, 4.5, 6, m2); b(bx + 5, 1.2, 0, bx + 8, 4.8, 3, m1); b(bx + 4.6, 1, 0, bx + 10.5, 5, 1.2, m2); b(bx - 7, -4.8, 0, bx - 3, -1.2, 2, m1); } else for (const z of [-1, 1]) { const up = s.chance(0.4), y = z * 3.6; if (up && pose !== 3) { b(bx + 3, y - 1.4, 1, bx + 9, y + 1.4, 4, m2); b(bx + 6.5, y - 1.4, 4, bx + 9, y + 1.4, 6.4, m1); b(bx + 8.4, y - 1.4, 0, bx + 11, y + 1.4, 4.4, m2); b(bx + 8, y - 1.8, 0, bx + 13, y + 1.8, 1.4, m1); } else { b(bx + 3.5, y - 1.5, 0, bx + 9, y + 1.5, 3, m2); b(bx + 9, y - 1.8, 0, bx + 14, y + 1.8, 3.2, m1); b(bx + 14, y - 1.8, 0, bx + 16, y + 1.8, 5, m2); } }
    // Arms: down, out as a ledge, or up in the air
    const top = B + 11; for (const z of [-1, 1]) { const a = pose === 2 && z > 0 ? 2 : s.int(0, 1), v = z * 6.6; b(bx - 2, v - 1.6, top - 3.4, bx + 2, v + 1.6, top + 0.4, m2); if (a === 0) { b(bx - 1.5, v - 1.3, B + 4, bx + 1.5, v + 1.3, top - 3.4, m1); b(bx - 1.5, v - 1.3, B + 1.6, bx + 6, v + 1.3, B + 4, m2); b(bx + 6, v - 1.8, B + 1.2, bx + 8.5, v + 1.8, B + 4.4, m1); } else if (a === 1) { b(bx + 2, v - 1.3, top - 3, bx + 8, v + 1.3, top - 0.6, m1); b(bx + 8, v - 1.8, top - 3.4, bx + 11.5, v + 1.8, top - 1, m2); } else { b(bx - 1.3, v - 1.2, top + 0.4, bx + 1.3, v + 1.2, top + 6, m1); b(bx - 1.8, v - 1.8, top + 6, bx + 1.8, v + 1.8, top + 8, m2); for (const y of [-1.1, 1.1]) b(bx - 0.6, v + y - 0.5, top + 8, bx + 0.6, v + y + 0.5, top + 9.6, m1); } }
    // Head: on its shoulders or rolled away
    const hd = s.int(0, 2), hu = headless ? 9 : bx, hv = headless ? s.pick([-8, 9]) : 0, y = headless ? 0 : top + 1; if (!headless) b(bx - 1.2, -1.2, top, bx + 1.2, 1.2, top + 1, m2); else { b(bx - 1.2, -1.2, top, bx + 1.2, 1.2, top + 1, 'dark'); d(bx - 0.2, 0.5, top + 1, bx + 0.2, 0.9, top + 3.4, 'glow'); } b(hu - 2.8, hv - 3, y, hu + 2.8, hv + 3, y + 4.6, m1); const eye = headless ? 'dark' : 'glow'; if (hd === 0) d(hu + 2.8, hv - 2.2, y + 2, hu + 3.1, hv + 2.2, y + 3.4, eye); else for (const z of [-1, 1]) d(hu + 2.8, hv + z * 1.4 - 0.8, y + 2, hu + 3.2, hv + z * 1.4 + 0.8, y + 3.6, eye); if (hd < 2) { b(hu - 0.5, hv - 0.5, y + 4.6, hu + 0.5, hv + 0.5, y + 6.2, m2); b(hu - 1.1, hv - 1.1, y + 6.2, hu + 1.1, hv + 1.1, y + 7.4, 'accent'); } else for (const z of [-1, 1]) b(hu - 1, hv + z * 3, y + 1, hu + 1, hv + z * 4.2, y + 6.4, m2);
    // What it left lying about
    const c = s.int(1, 3); for (let i = 0; i < c; i++) { const u = lim(S(bx) - 9 + i * 6, -19, 18), v = i % 2 ? 17 : -17, w = s.int(3, 5); put(o, u, v, 0, w, w, s.int(2, 4), i % 2 ? 'accent' : 'stone'); } if (k > 1.3) ledges(o.at(S(bx), 0, 2), S(4.2), S(1), Math.max(1, S(9) / 3.8 | 0), 3.8, 5, 3, 'leaf', 1, 1, 9);
    if (S(top + 8) + 6 < T) o.hoop(S(bx) + 9, 0, S(top) + 4, 'u', 3);
  });

  // ==NEXT==
}
