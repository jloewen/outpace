// Air stages: things that hang in empty space (float), and corners about momentum and flight (quad).
{
  const A = World.add, TAU = Math.PI * 2, { sin, cos, abs, min, max, round, floor, ceil, hypot, sqrt, sign } = Math;
  const hf = v => round(v * 2) / 2, mix = (a, b, t) => a + (b - a) * t, lim = (v, a, b) => max(a, min(b, v));

  // Shapes on top of the toolkit. Everything here is clipped to the stage's volume first.
  function kit(s) {
    const V = s.vol, k = {
      box(a0, b0, h0, a1, b1, h1, m, o) {
        if (a0 > a1) [a0, a1] = [a1, a0]; if (b0 > b1) [b0, b1] = [b1, b0]; if (h0 > h1) [h0, h1] = [h1, h0];
        a0 = max(a0, V.a[0]); a1 = min(a1, V.a[1]); b0 = max(b0, V.b[0]); b1 = min(b1, V.b[1]); h0 = max(h0, V.h[0]); h1 = min(h1, V.h[1]);
        if (a1 - a0 >= 0.1 && b1 - b0 >= 0.1 && h1 - h0 >= 0.1) return s.box(a0, b0, h0, a1, b1, h1, m, o);
      },
      deco: (a0, b0, h0, a1, b1, h1, m) => k.box(a0, b0, h0, a1, b1, h1, m, { deco: true }),
      // Centred on (a,b), top at h, t thick
      slab: (a, b, h, wa, wb, t, m, o) => k.box(a - wa / 2, b - wb / 2, h - t, a + wa / 2, b + wb / 2, h, m, o),
      cube: (a, b, h, w, m, o) => k.box(a - w / 2, b - w / 2, h - w / 2, a + w / 2, b + w / 2, h + w / 2, m, o),
      // Plane coordinates (u,v) with depth w along an axis: 'a' -> (b,h), 'b' -> (a,h), 'h' -> (a,b)
      on: (ax, u0, v0, w0, u1, v1, w1, m, o) => ax === 'a' ? k.box(w0, u0, v0, w1, u1, v1, m, o) : ax === 'b' ? k.box(u0, w0, v0, u1, w1, v1, m, o) : k.box(u0, v0, w0, u1, v1, w1, m, o),
      // A picture in cells of q metres, merged into as few blocks as possible. test(x,y) gives false, true or a material
      bits(ax, u, v, w0, w1, q, nu, nv, test, m, o) {
        const g = []; for (let y = 0; y < nv; y++) for (let x = 0; x < nu; x++) { const t = test(x, y); g.push(t === true ? m : t || 0); }
        for (let y = 0; y < nv; y++) for (let x = 0; x < nu; x++) {
          const c = g[y * nu + x]; if (!c) continue; let x1 = x + 1, y1 = y + 1; while (x1 < nu && g[y * nu + x1] === c) x1++;
          grow: while (y1 < nv) { for (let i = x; i < x1; i++) if (g[y1 * nu + i] !== c) break grow; y1++; }
          for (let j = y; j < y1; j++) for (let i = x; i < x1; i++) g[j * nu + i] = 0;
          k.on(ax, u + x * q, v + y * q, w0, u + x1 * q, v + y1 * q, w1, c, o);
        }
      },
      // Flat ring centred on (u,v): inner radius R, t wide, from w0 to w1 along the axis. cut(angle) leaves gaps
      ring(ax, u, v, w0, w1, R, t, m, o = {}) { const q = o.q || t, n = ceil((R + t) / q), c = o.cut; k.bits(ax, u - n * q, v - n * q, w0, w1, q, n * 2, n * 2, (x, y) => { const X = (x + 0.5 - n) * q, Y = (y + 0.5 - n) * q, d = hypot(X, Y); return d > R - q * 0.25 && d < R + t + q * 0.1 && !(c && c(Math.atan2(Y, X))); }, m, o.deco ? o : undefined); },
      // Round-ish plate made of strips
      disc(a, b, r, h0, h1, m, o) { const P = r < 4 ? [[-1, -0.5, 0.6], [-0.5, 0.5, 1], [0.5, 1, 0.6]] : [[-1, -0.75, 0.5], [-0.75, -0.4, 0.82], [-0.4, 0.4, 1], [0.4, 0.75, 0.82], [0.75, 1, 0.5]]; for (const [p, q, w] of P) k.box(a - hf(r * w), b + hf(r * p), h0, a + hf(r * w), b + hf(r * q), h1, m, o); },
      // Ball of stacked discs; m may be a list, used band by band
      ball(a, b, h, r, m, n = r < 5 ? 3 : 5, o) { for (let i = 0; i < n; i++) { const y0 = -r + 2 * r * i / n, y1 = y0 + 2 * r / n, y = (y0 + y1) / 2; k.disc(a, b, max(1, sqrt(r * r - y * y)), h + hf(y0), h + hf(y1), Array.isArray(m) ? m[i % m.length] : m, o); } },
      hoop(a, b, h, ax = 'a', R = 3) { const r = R + 0.85, f = (v, l, x) => ax === x ? lim(v, l[0] + 0.5, l[1] - 0.5) : lim(v, l[0] + r, l[1] - r); s.hoop(f(a, V.a, 'a'), f(b, V.b, 'b'), f(h, V.h, 'h'), ax, R); },
      tree(a, b, h, z = 1) { if (a > V.a[0] + 3.2 * z && a < V.a[1] - 3.2 * z && b > V.b[0] + 3.2 * z && b < V.b[1] - 3.2 * z && h + 9 * z < V.h[1]) s.tree(a, b, h, z); },
      // Rock tapering away under a plate
      under(a, b, wa, wb, h, n, m = 'body') { for (let i = 0; i < n; i++) { const f = 0.78 - i * 0.24, d = s.int(2, 4); if (f <= 0.1) break; k.box(a - wa / 2 * f, b - wb / 2 * f, h - d, a + wa / 2 * f, b + wb / 2 * f, h, m); h -= d; } },
      // Ledges winding up a square post of half-width r, a jump and a grab apart
      ledges(a, b, r, h0, h1, step = 4, w = 4.5, m = 'alt') { const t = s.int(0, 3), d = s.pick([1, -1]); let i = 0; for (let h = h0 + step; h < h1 - 1; h += step, i++) { const q = (((t + d * i) % 4) + 4) % 4, x = [1, 0, -1, 0][q], y = [0, 1, 0, -1][q], e = r + w / 2; k.slab(a + x * e, b + y * e, h, x ? w : w + 1, y ? w : w + 1, 1, m); } },
      // A yellow lip tuned to lift someone arriving at v metres a second by `rise`, whatever the region's boost strength. Returns their flight
      kick(a, b, h, dir, size, rise, v = 26) { const up = sqrt(52 * rise), p = up / (34 + 0.8 * v); s.kicker(a, b, h, dir, size, p / s.g.lift); return fly(a + dir[0] * 5.6, b + dir[1] * 5.6, h + 1.8, dir[0] * min(v, 12 + v * 0.15), dir[1] * min(v, 12 + v * 0.15), up); }
    };
    return k;
  }

  // Follows someone through the air with the game's own gravity and drag, so hoops sit on the line they really fly
  function fly(a, b, h, va, vb, vh) {
    const f = { a, b, h, va, vb, vh, t: 0,
      tick(turn = 0) { const d = 1 / 60, q = turn * d, c = cos(q), n = sin(q), x = f.va * c - f.vb * n, y = f.va * n + f.vb * c, sp = hypot(x, y), z = sp > 12.5 ? max(12.5, sp - 0.8 * d) / sp : 1; f.va = x * z; f.vb = y * z; f.vh = max(-62, f.vh - (f.vh > 0 ? 26 : 36) * d); f.a += f.va * d; f.b += f.vb * d; f.h += f.vh * d; f.t += d; },
      go(sec, turn) { for (let n = round(sec * 60); n--;) f.tick(typeof turn === 'function' ? turn(f) : turn); return f; },
      until(test, turn) { for (let n = 420; n-- && !test(f);) f.tick(typeof turn === 'function' ? turn(f) : turn); return f; },
      get axis() { const x = abs(f.va), y = abs(f.vb), z = abs(f.vh); return z > max(x, y) * 1.2 ? 'h' : x > y ? 'a' : 'b'; },
      // Put a hoop here and take the speed it gives
      ring(k, R) { const x = f.axis; k.hoop(f.a, f.b, f.h + 0.9, x, R); if (x === 'h') f.vh += sign(f.vh) * 6; else { const v = hypot(f.va, f.vb), g = (v + 5 * min(1, sqrt(40 / v))) / v; f.va *= g; f.vb *= g; } return f; } };
    return f;
  }

  // =====================================================================================================
  // FLOATS: volume a,b 0..46, h -14..24, middle (23, 23, 5)
  // =====================================================================================================

  // Rings along a line that weaves, coils, arches or falls away
  A('float', 'Hoop slalom', { tags: ['air', 'hoop', 'flow'], w: 1.2 }, s => {
    const k = kit(s), n = s.int(4, 6), way = s.pick(['snake', 'helix', 'fall', 'arch']), R = hf(4.5 - s.hard * 1.3), q = s.r() * TAU, amp = s.num(5, 12), wav = s.num(0.7, 1.3), d = s.pick([1, -1]), prop = s.pick(['perch', 'posts', 'frames', 'stones']);
    const at = t => way === 'snake' ? [6 + 34 * t, 23 + amp * sin(q + t * TAU * wav), 13 - 16 * t] : way === 'helix' ? [23 + 14 * cos(q + d * t * 7.4), 23 + 14 * sin(q + d * t * 7.4), 17 - 24 * t] : way === 'fall' ? [5 + 32 * sqrt(t), 23 + (t - 0.5) * amp, 18 - 26 * t * t] : [5 + 36 * t, 23 + (t - 0.5) * amp * 2, -7 + 23 * sin(t * Math.PI)];
    for (let m = 0; m < n; m++) {
      const t = (m + 0.3) / (n - 0.4), p = at(t), e = at(t + 0.02), v = [0, 1, 2].map(i => abs(e[i] - p[i])), ax = v[2] > max(v[0], v[1]) * 1.4 ? 'h' : v[0] > v[1] ? 'a' : 'b', [a, b, h] = p.map(hf), o = R + 1;
      k.hoop(a, b, h, ax, R);
      if (prop === 'perch') { const w = s.int(4, 7); k.slab(a + s.pick([-7, 0, 7]), b + s.pick([-7, 7]), h - s.int(1, 4), w, w, s.int(1, 4), m % 2 ? 'top' : 'alt'); }
      else if (prop === 'posts' && ax !== 'h') for (const x of [-1, 1]) { const w = 2, u = x * (o + 1.6); ax === 'a' ? k.box(a - 1, b + u - 1, h - s.int(4, 9), a + 1, b + u + 1, h + s.int(4, 9), 'body') : k.box(a + u - 1, b - 1, h - s.int(4, 9), a + u + 1, b + 1, h + s.int(4, 9), 'body'); }
      else if (prop === 'frames') { const [u, v2, w] = ax === 'a' ? [b, h, a] : ax === 'b' ? [a, h, b] : [a, b, h], z = o + 2, f = m % 2 ? 'accent' : 'body'; k.on(ax, u - z, v2 + o, w - 1, u + z, v2 + z, w + 1, f); k.on(ax, u - z, v2 - z, w - 1, u + z, v2 - o, w + 1, f); k.on(ax, u - z, v2 - o, w - 1, u - o, v2 + o, w + 1, f); k.on(ax, u + o, v2 - o, w - 1, u + z, v2 + o, w + 1, f); }
      else { const w = s.int(5, 9), t2 = s.int(2, 5); k.slab(a, b, h - o - 1.5, w, w, t2, 'top'); k.slab(a, b, h - o - 1.5 - t2, w - 2, w - 2, s.int(1, 4), 'body'); }
    }
    if (way === 'helix') { const r = s.int(2, 4); k.box(23 - r, 23 - r, -12, 23 + r, 23 + r, 20, s.pick(['body', 'stone', 'alt'])); k.slab(23, 23, 21, r * 2 + 4, r * 2 + 4, 1, 'top'); }
  });

  // A tunnel of stacked rings to drop through. Slow air inside it keeps the bends steerable
  A('float', 'Dive well', { tags: ['air', 'hoop', 'drop'] }, s => {
    const k = kit(s), n = s.int(3, 5), R = hf(5.4 - s.hard * 1.6), look = s.pick(['collar', 'plate', 'square', 'petal']), bend = s.pick(['none', 'sway', 'curl']), amp = bend === 'none' ? 0 : s.num(3, 6), q = s.r() * TAU, legs = s.chance(0.5), end = s.pick(['pad', 'basin', 'open']), o = R + 1, m2 = s.pick(['body', 'alt', 'accent']);
    const at = t => [23 + amp * cos(q + t * (bend === 'curl' ? 5 : 0)) * (bend === 'sway' ? cos(t * 3.3) : 1), 23 + amp * sin(q + t * (bend === 'curl' ? 5 : 0)) * (bend === 'sway' ? cos(t * 3.3) : 1)].map(hf);
    for (let m = 0; m < n; m++) {
      const t = m / (n - 1), h = hf(19 - t * 24), [a, b] = at(t), W = look === 'plate' ? o + s.int(4, 9) : o + 2, e = look === 'plate' ? 1 : s.int(1, 3), c = m % 2 ? m2 : 'top';
      k.hoop(a, b, h, 'h', R);
      if (look === 'collar') k.ring('h', a, b, h - e, h + 0.5, o + 0.6, 2.5, c);
      else if (look === 'petal') for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) k.slab(a + x * (o + 4), b + y * (o + 4), h + (x ? 0 : 1.5), x ? 7 : 5, y ? 7 : 5, 1.5, c);
      else { k.box(a - W, b + o, h - e, a + W, b + W, h, c); k.box(a - W, b - W, h - e, a + W, b - o, h, c); k.box(a - W, b - o, h - e, a - o, b + o, h, c); k.box(a + o, b - o, h - e, a + W, b + o, h, c); }
    }
    if (legs && !amp) for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.box(23 + x * (o + 2.5) - 1, 23 + y * (o + 2.5) - 1, -13, 23 + x * (o + 2.5) + 1, 23 + y * (o + 2.5) + 1, 22, 'trim');
    if (amp) s.wind(23 - amp - R - 1, 23 - amp - R - 1, -9, 23 + amp + R + 1, 23 + amp + R + 1, 22, [0, 0, -17]);
    const [a, b] = at(1); if (end === 'pad' && !amp) { k.slab(a, b, -12, 10, 10, 1.5, 'body'); s.pad(a, b, -11.5, 30, 5); } else if (end !== 'open') { k.slab(a, b, -11, 16, 16, 1, 'top'); k.under(a, b, 16, 16, -12, 1); }
  });

  // One great plate, broken: hit from above, streaming off, bursting, or caught as it fell into an arch
  A('float', 'Shattered plate', { tags: ['gap'] }, s => {
    const k = kit(s), kind = s.pick(['hit', 'stream', 'burst', 'arch']), m1 = s.pick(['top', 'alt', 'stone']);
    const chunk = (a, b, h, wa, wb, t) => { k.slab(a, b, h, wa, wb, 1, m1); if (t > 1) k.slab(a + s.num(-0.5, 0.5), b, h - 1, wa * s.num(0.5, 0.8), wb * s.num(0.5, 0.8), t, 'body'); };
    if (kind === 'hit') { const n = s.int(4, 5), c = 44 / n, x = s.num(8, 38), y = s.num(8, 38), dep = s.num(8, 16); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = 1 + (i + 0.5) * c, b = 1 + (j + 0.5) * c, d = hypot(a - x, b - y), f = Math.exp(-d * d / 260), g = 0.4 + f * 5; if (d < 6 || s.chance(0.08)) continue; chunk(hf(a), hf(b), hf(8 - f * dep + s.num(-0.7, 0.7)), hf(c - g), hf(c - g), s.int(1, 4) + f * 3); } k.ball(x, y, -9, 4, s.pick(['dark', 'accent']), 3); }
    else if (kind === 'stream') { const n = s.int(10, 15), w = s.num(5, 12), q = s.r() * 6, up = s.chance(0.5); for (let m = 0; m < n; m++) { const t = (m + 0.5) / n, z = 3 + 7 * sin(t * 3.14) * s.num(0.6, 1.1); chunk(hf(4 + 38 * t), hf(23 + w * sin(q + t * 5)), hf(up ? -10 + 28 * t : 18 - 28 * t) + s.int(-1, 1), hf(z), hf(z * s.num(0.7, 1.3)), z * 0.6); } }
    else if (kind === 'burst') { const c = s.int(8, 12), n = s.int(10, 16); k.cube(23, 23, 5, c, 'body'); k.slab(23, 23, 6 + c / 2, c + 2, c + 2, 1, m1); for (let m = 0; m < n; m++) { const y = 1 - 2 * (m + 0.5) / n, r = sqrt(1 - y * y), th = m * 2.4 + s.r(), d = s.num(12, 19), w = hf(8.5 - d * 0.3 + s.num(-0.5, 1.5)); chunk(hf(23 + cos(th) * r * d), hf(23 + sin(th) * r * d), hf(5 + y * 15), w, w, w * 0.6); } }
    else { const n = s.int(9, 13), miss = s.int(3, n - 4), r = s.num(17, 20), dp = s.int(5, 10); for (let m = 0; m < n; m++) { const th = Math.PI * (m + 0.5) / n, w = 5 + s.r() * 2; if (m === miss) { chunk(23, 23, -9, 7, 7, 3); continue; } chunk(hf(23 - cos(th) * r), 23 + s.int(-1, 1), hf(-11 + sin(th) * 32), hf(w), dp, 3); } }
  });

  // Coral walls adrift, spaced to be kicked between
  A('float', 'Kick maze', { tags: ['wall', 'air'], skill: 2 }, s => {
    const k = kit(s), kind = s.pick(['pinwheel', 'comb', 'cells', 'hall']), T = 1.2;
    if (kind === 'pinwheel') { const L = s.int(2, 3), g = s.num(3.6, 4.3), len = s.int(10, 18), hh = 30 / L, d = s.pick([1, -1]); for (let l = 0; l < L; l++) { const h0 = -12 + l * hh, h1 = h0 + hh - s.int(1, 4), f = l % 2 ? -d : d; for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const p0 = -g, p1 = -g + len; if (x) k.box(23 + x * g, 23 + f * x * p0, h0, 23 + x * (g + T), 23 + f * x * p1, h1, 'wall'); else k.box(23 - f * y * p0, 23 + y * g, h0, 23 - f * y * p1, 23 + y * (g + T), h1, 'wall'); } } k.slab(23 + d * 12, 23, 20, 9, 9, 2, 'top'); k.slab(23, 23, -12, 8, 8, 1, 'top'); }
    else if (kind === 'comb') { const n = s.int(4, 6), g = s.num(6.6, 7.8), a0 = 23 - (n - 1) * g / 2, st = s.pick([0, 3, -3]); for (let m = 0; m < n; m++) { const a = a0 + m * g, sh = m % 2 ? s.int(4, 12) : -s.int(4, 12), h = s.int(-6, 2) + m * st * 0.7, l = s.int(8, 13); k.box(a - T / 2, 23 + sh - l, h - 6, a + T / 2, 23 + sh + l, h + s.int(8, 14), 'wall'); if (s.chance(0.45)) k.box(a - 3, 23 + sh - 3, h - 7, a + 3, 23 + sh + 3, h - 6, 'top'); } k.slab(a0 - 5, 23, 4, 8, 12, 2, 'top'); k.slab(a0 + (n - 1) * g + 5, 23, 4, 8, 12, 2, 'accent'); }
    else if (kind === 'cells') { const c = s.pick([8, 9]), n = 5, o = 23 - (n - 1) * c / 2, p = s.num(0.4, 0.62); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = o + i * c, y = o + j * c, h = s.int(-11, 6), t = s.int(7, 15); if (i < n - 1 && s.chance(p * 0.75)) k.box(x, y - T / 2, h, x + c, y + T / 2, h + t, 'wall'); if (j < n - 1 && s.chance(p * 0.75)) k.box(x - T / 2, y, h, x + T / 2, y + c, h + t, 'wall'); if (s.chance(0.18)) k.slab(x + c / 2, y + c / 2, s.int(-10, 16), 6, 6, 1, 'top'); } }
    else { const n = s.int(3, 4), g = s.num(7, 8.5), b0 = 23 - g / 2 - T; for (let m = 0; m < n; m++) { const l = 44 / n, a = 1 + m * l, h = s.int(-12, -2) + m * 3, t = s.int(12, 18), off = s.int(-2, 2); k.box(a + 0.5, b0 + off, h, a + l - 1, b0 + off + T, h + t, 'wall'); k.box(a + 0.5 + s.int(0, 3), b0 + g + T + off, h + s.int(0, 4), a + l - 1, b0 + g + 2 * T + off, h + t + 3, 'wall'); k.box(a + 1, b0 + off - 4, h + t - 1, a + l - 2, b0 + off, h + t, m % 2 ? 'accent' : 'top'); } k.slab(5, 23, -8, 8, 14, 2, 'top'); }
  });

  // A ship come apart in mid-air
  A('float', 'Wrecked skyship', { tags: ['gap', 'rest'] }, s => {
    const k = kit(s), rig = s.pick(['masts', 'balloon', 'freight', 'bones']), L = s.int(32, 42), W = s.int(9, 13), a0 = 23 - L / 2, cut = a0 + L * s.num(0.4, 0.62), gap = s.int(4, 9), broken = s.chance(0.75), dh = broken ? s.int(-7, 5) : 0, db = broken ? s.int(-5, 5) : 0, D = -1, hull = s.pick(['wood', 'body', 'accent']), split = broken ? [[a0, cut - gap / 2, 0, 0], [cut + gap / 2, a0 + L, dh, db]] : [[a0, a0 + L, 0, 0]], mid = 23;
    for (const [x0, x1, y, z] of split) {
      const c = mid + z, h = D + y, w = W / 2, bow = x1 > a0 + L - 1, stern = x0 < a0 + 1;
      k.box(x0, c - w, h - 1, x1 - (bow ? 4 : 0), c + w, h, 'wood'); if (bow) k.box(x1 - 4, c - w * 0.55, h - 1, x1, c + w * 0.55, h, 'wood');
      k.box(x0 + (stern ? 1 : 0), c - w + 1, h - 4, x1 - (bow ? 5 : 0), c + w - 1, h - 1, hull); k.box(x0 + (stern ? 3 : 0), c - w + 2.5, h - 7, x1 - (bow ? 9 : 0), c + w - 2.5, h - 4, hull); k.box(x0 + (stern ? 6 : 0), c - 1, h - 9, x1 - (bow ? 13 : 0), c + 1, h - 7, 'trim');
      for (const e of [-1, 1]) if (rig !== 'bones') k.box(x0, c + e * (w - 0.5) - 0.5, h, x1 - (bow ? 4 : 0) - (stern ? 0 : 2), c + e * (w - 0.5) + 0.5, h + 1.2, 'trim');
      else for (let a = x0 + 1.5; a < x1 - 4; a += 4.5) if (s.chance(0.75)) k.box(a, c + e * w - 0.6, h, a + 1.2, c + e * w + 0.6, h + s.int(3, 8), 'white');
      if (stern) { const l = s.int(6, 10), t = s.int(4, 6); k.box(x0, c - w, h, x0 + l, c + w, h + t, hull); k.box(x0 - 1, c - w - 1, h + t, x0 + l + 1, c + w + 1, h + t + 1, 'top'); k.deco(x0 + l, c - w + 1.5, h + 1.5, x0 + l + 0.2, c + w - 1.5, h + 3, 'glow'); }
      if (bow && s.chance(0.7)) k.box(x1, c - 0.7, h - 0.5, x1 + 6, c + 0.7, h + 0.8, 'wood');
      const m = (x0 + (stern ? 9 : 0) + x1 - (bow ? 5 : 0)) / 2;
      if (rig === 'masts') { const t = s.int(14, 21); k.box(m - 0.6, c - 0.6, h, m + 0.6, c + 0.6, h + t, 'wood', { thin: true }); for (let y2 = 5; y2 < t - 2; y2 += 6) { const l = W * 0.75 - y2 * 0.12; k.box(m - 0.7, c - l, h + y2 + 4.5, m + 0.7, c + l, h + y2 + 5.3, 'wood'); if (s.chance(0.75)) k.deco(m + 0.2, c - l + 1, h + y2, m + 0.6, c + l - 1, h + y2 + 4.4, 'white'); } k.slab(m, c, h + t + 0.5, 4, 4, 0.8, 'top'); }
      if (rig === 'freight') for (let n = s.int(2, 5); n--;) { const a = m + s.int(-6, 6), t = 3 * s.int(1, 3); k.box(a - 3, c - 2.5, h, a + 3, c + 2.5, h + t, s.pick(['accent', 'alt', 'leaf', 'stone'])); }
    }
    if (rig === 'balloon') { const r = s.int(5, 6), z = L * 0.34; for (const [f, y0, y1] of [[0.55, 0, 2], [0.85, 2, 5], [1, 5, 8], [0.7, 8, 10]]) k.box(23 - z * f, 23 - r * f, 11 + y0, 23 + z * f, 23 + r * f, 11 + y1, y0 === 5 ? 'accent' : 'top'); for (const x of [-0.5, 0.5]) for (const y of [-1, 1]) k.box(23 + z * x - 0.3, 23 + y * r * 0.6 - 0.3, -1, 23 + z * x + 0.3, 23 + y * r * 0.6 + 0.3, 13, 'trim', { thin: true }); k.box(23 - z - 3, 22, 15, 23 - z, 24, 22, 'accent'); }
    if (broken && s.chance(0.7)) k.hoop(cut, mid + db / 2, D + dh / 2 + 4, 'a', 3.4);
  });

  // A quiet island holding water
  A('float', 'Pond isle', { tags: ['rest', 'easy'] }, s => {
    const k = kit(s), kind = s.pick(['round', 'atoll', 'pair', 'terrace']), hut = s.pick(['hut', 'gate', 'spire', 'none']);
    const isle = (a, b, h, r, w) => { k.ring('h', a, b, h - 1.5, h, w, r - w, 'top', { q: 3 }); k.box(a - w - 1, b - w - 1, h - 1.4, a + w + 1, b + w + 1, h - 0.6, 'glass'); k.disc(a, b, r * 0.8, h - 4, h - 1.5, 'body'); k.disc(a, b, r * 0.45, h - s.int(6, 9), h - 4, 'body'); };
    const spill = (a, b, h, x, y) => { k.deco(a + x - 1.5, b + y - 1.5, -14, a + x + 1.5, b + y + 1.5, h - 0.5, 'glass'); }, lily = (a, b, h, w) => { for (let n = s.int(2, 4); n--;) { const x = a + s.num(-w, w) * 0.7, y = b + s.num(-w, w) * 0.7; k.slab(x, y, h - 0.3, 2.5, 2.5, 0.4, 'leaf'); } };
    let ca = 23, cb = 23, h = s.int(0, 6), r = 15;
    if (kind === 'round') { isle(23, 23, h, r = s.pick([15, 18]), 6); lily(23, 23, h, 6); spill(23, 23, h, s.pick([-1, 1]) * r, 0); for (let n = s.int(2, 4); n--;) { const t = s.r() * TAU; k.tree(23 + cos(t) * (r - 4), 23 + sin(t) * (r - 4), h, s.num(0.7, 1.2)); } }
    else if (kind === 'atoll') { r = 21; const g = s.r() * TAU; k.ring('h', 23, 23, h - 2, h, 15, 6, 'top', { q: 3, cut: t => abs(Math.atan2(sin(t - g), cos(t - g))) < 0.5 }); k.disc(23, 23, 15, h - 2.6, h - 0.8, 'glass'); k.disc(23, 23, 9, h - 6, h - 2.6, 'body'); k.disc(23, 23, 3.5, h - 4, h + 0.5, 'top'); spill(23, 23, h, cos(g) * 16, sin(g) * 16); if (s.chance(0.6)) k.tree(23, 23, h + 0.5, 1.2); for (let n = 3; n--;) k.tree(23 + cos(g + 1.6 + n * 1.6) * 18, 23 + sin(g + 1.6 + n * 1.6) * 18, h, s.num(0.6, 1)); }
    else if (kind === 'pair') { const d = s.int(4, 9); isle(12, 13, h, 11, 4); isle(33, 33, h + d, 12, 4); lily(12, 13, h, 4); const n = 4; for (let m = 0; m < n; m++) { const t = (m + 0.5) / n; k.slab(hf(mix(17, 27, t)), hf(mix(19, 26, t)), hf(h + d * t), 4, 4, 1, 'wood'); } spill(33, 33, h + d, -12, 0); k.tree(6, 8, h, 0.9); k.tree(40, 38, h + d, 1.1); ca = 33; cb = 33; h += d; r = 12; }
    else { const n = 3, x = s.pick([1, -1]); for (let m = 0; m < n; m++) { const y = 10 - m * 7, a = 23 + x * (m - 1) * 11, w = 8 + m; k.slab(a, 23, y, w * 2, 22 + m * 3, 1.5, 'top'); k.under(a, 23, w * 2, 22 + m * 3, y - 1.5, 2); k.slab(a, 23, y + 0.15, w * 1.1, 12, 0.6, 'glass'); k.deco(a + x * w - 0.6, 20, y - 7, a + x * w + 0.4, 26, y + 0.1, 'glass'); k.tree(a, 23 + (m % 2 ? 9 : -9), y, s.num(0.6, 1)); } h = 10; ca = 23 - x * 11; r = 8; }
    const x = lim(ca + r * 0.72, 5, 41), y = cb; if (hut === 'hut' && kind !== 'terrace') { k.box(x - 3, y - 3, h, x + 3, y + 3, h + 4, 'white'); k.box(x - 4, y - 4, h + 4, x + 4, y + 4, h + 5, 'accent'); k.box(x - 2.5, y - 2.5, h + 5, x + 2.5, y + 2.5, h + 6.5, 'accent'); k.deco(x - 3.2, y - 1, h, x - 3, y + 1, h + 2.6, 'dark'); }
    if (hut === 'gate' && kind !== 'terrace') { k.box(x - 1, y - 5, h, x + 1, y - 3.5, h + 8, 'accent'); k.box(x - 1, y + 3.5, h, x + 1, y + 5, h + 8, 'accent'); k.box(x - 1.5, y - 7.5, h + 8, x + 1.5, y + 7.5, h + 9.5, 'accent'); k.hoop(x, y, h + 4.2, 'a', 2.6); }
    if (hut === 'spire') { const t = s.int(6, 12); k.box(ca - 2, cb - 2, h - 2, ca + 2, cb + 2, h + t, 'stone'); k.slab(ca, cb, h + t + 1, 6, 6, 1, 'top'); }
  });

  // One giant block with holes driven through it
  A('float', 'Pierced cube', { tags: ['air', 'hoop'] }, s => {
    const k = kit(s), kind = s.pick(['one', 'cross', 'three', 'split', 'eaten']), Q = kind === 'split' ? s.int(24, 30) : s.int(24, 34), g = s.num(8, 11) - s.hard, H = s.int(24, 32), cut = (n, v) => { const p = s.num(0.28, 0.72) * (n - v); return [0, hf(p), hf(p + v), n]; }, X = cut(Q, g), Y = cut(Q, g), Z = cut(H, g), a0 = 23 - Q / 2, b0 = 23 - Q / 2, h0 = 5 - H / 2, first = s.pick([0, 1]);
    const hole = (i, j, l) => { const h = [j === 1 && l === 1, i === 1 && l === 1, i === 1 && j === 1]; return kind === 'one' ? h[first] : kind === 'split' ? h[2] : kind === 'cross' ? h[0] || h[first + 1] : h[0] || h[1] || h[2]; }, gone = kind === 'eaten' ? s.num(0.2, 0.4) : 0.05, sp = kind === 'split' ? s.num(6.6, 8) : 0, up = sp ? s.int(-4, 4) : 0, side = s.pick(['body', 'stone', 'dark']);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let l = 0; l < 3; l++) { if (hole(i, j, l) || (i !== 1 && j !== 1 && l !== 1 && s.chance(gone * 1.4)) || (kind === 'eaten' && s.chance(gone * 0.5))) continue; const c = (i === 1) + (j === 1) + (l === 1), x = sp ? (i === 0 ? -sp / 2 : i === 2 ? sp / 2 : 0) : 0, y = i === 2 ? up : 0; if (sp && i === 1) continue; k.box(a0 + X[i] + x, b0 + Y[j], h0 + Z[l] + y, a0 + X[i + 1] + x, b0 + Y[j + 1], h0 + Z[l + 1] + y, sp && c < 3 ? (l === 2 ? 'top' : 'wall') : l === 2 ? 'top' : c === 1 ? side : 'body'); }
    const r = hf(min(4, g / 2 - 1.4)), m = c => (c[1] + c[2]) / 2; if (!sp) { if (!(kind === 'one' && first)) for (const x of [X[1] / 2, (X[2] + Q) / 2]) k.hoop(a0 + x, b0 + m(Y), h0 + m(Z), 'a', r); if ((kind === 'one' && first) || (kind === 'cross' && !first) || kind === 'three') k.hoop(a0 + m(X), b0 + Y[1] / 2, h0 + m(Z), 'b', r); if ((kind === 'cross' && first) || kind === 'three') k.hoop(a0 + m(X), b0 + m(Y), h0 + (Z[2] + H) / 2, 'h', r); } else k.hoop(23, 23, 14, 'a', 3.4);
    if (s.chance(0.5)) for (let n = 4; n--;) { const w = s.int(2, 5), t = s.r() * TAU; k.cube(hf(23 + cos(t) * 20), hf(23 + sin(t) * 20), s.int(-8, 16), w, 'alt'); }
  });

  // Steps winding up through nothing
  A('float', 'Air stair', { tags: ['easy', 'gap'] }, s => {
    const k = kit(s), n = s.int(12, 18), turns = s.num(1, 2), d = s.pick([1, -1]), prof = s.pick(['tube', 'cone', 'bowl', 'waist']), two = s.chance(0.35), core = s.pick(['wind', 'hoops', 'post', 'shards', 'none']), look = s.pick(['slab', 'cube', 'post', 'stack']), q = s.r() * TAU, w = 5.2 - s.hard;
    const rad = t => prof === 'tube' ? 14 : prof === 'cone' ? 18 - 11 * t : prof === 'bowl' ? 7 + 11 * t : 9 + 9 * abs(2 * t - 1);
    for (let c = 0; c < (two ? 2 : 1); c++) for (let m = 0; m < n; m++) { const t = (m + 0.5) / n, th = q + d * turns * TAU * t + c * Math.PI, r = min(rad(t), 19.5), a = hf(23 + cos(th) * r), b = hf(23 + sin(th) * r), h = hf(-11 + 29 * t), rest = m % 6 === 5, z = rest ? w + 2.5 : w, mt = rest ? 'accent' : c ? 'alt' : 'top'; if (s.chance(s.hard * 0.18)) continue; if (look === 'cube') k.slab(a, b, h, z, z, z, mt); else k.slab(a, b, h, z, z, 1, mt); if (look === 'post') k.slab(a, b, h - 1, 1.6, 1.6, s.int(3, 9), 'body'); if (look === 'stack') k.slab(a, b, h - 1, z - 2, z - 2, 2, 'body'); }
    const c = prof === 'tube' || prof === 'waist' ? 1 : 0.8; if (core === 'wind') { s.wind(19.5, 19.5, -12, 26.5, 26.5, 18, [0, 0, 15]); k.ring('h', 23, 23, -13.5, -12, 3.5, 3, 'body', { q: 1.5 }); } if (core === 'hoops') for (let m = 0; m < 3; m++) k.hoop(23, 23, 14 - m * 10, 'h', 3.2 * c); if (core === 'post') { const p = s.int(3, 5) * c; k.box(23 - p / 2, 23 - p / 2, -13, 23 + p / 2, 23 + p / 2, 21, 'body'); k.slab(23, 23, 22, p + 5, p + 5, 1, 'top'); } if (core === 'shards') for (let m = 0; m < 5; m++) k.slab(23 + s.int(-1, 1), 23 + s.int(-1, 1), -8 + m * 7, 4, 4, s.int(3, 6), m % 2 ? 'stone' : 'body');
  });

  // Fans blowing up through the open air, with ledges to step out on
  A('float', 'Updraft ledges', { tags: ['wind', 'air'] }, s => {
    const k = kit(s), n = s.int(1, 3), look = s.pick(['posts', 'half', 'bare', 'hoops']), P = n === 1 ? [[23, 23]] : n === 2 ? [[12, s.int(12, 34)], [34, s.int(12, 34)]] : [[11, 12], [35, 16], [20, 36]], w = n === 1 ? 5.5 : 4.2;
    P.forEach(([a, b], m) => {
      const h0 = n === 1 ? -12 : [-12, -6, -2][m], h1 = n === 1 ? 20 : [6, 14, 20][m], sp = 14 + m * 2, d = s.pick([1, -1]), t0 = s.int(0, 3);
      k.box(a - w - 2, b - w - 2, h0 - 1.5, a + w + 2, b + w + 2, h0, 'body'); k.box(a - w, b - w, h0, a + w, b + w, h0 + 0.4, 'white'); k.deco(a - w + 1, b - 0.7, h0 + 0.4, a + w - 1, b + 0.7, h0 + 0.8, 'dark'); k.deco(a - 0.7, b - w + 1, h0 + 0.4, a + 0.7, b + w - 1, h0 + 0.7, 'dark'); k.under(a, b, w * 2, w * 2, h0 - 1.5, 1, 'trim');
      s.wind(a - w, b - w, h0 + 0.4, a + w, b + w, h1, [0, 0, sp]);
      let i = 0; for (let h = h0 + s.int(6, 8); h <= h1; h += s.int(6, 9), i++) { const q = (((t0 + d * i) % 4) + 4) % 4, x = [1, 0, -1, 0][q], y = [0, 1, 0, -1][q], l = s.int(4, 8); k.slab(a + x * (w + l / 2 + 0.3), b + y * (w + l / 2 + 0.3), h, x ? l : w * 2 - 1, y ? l : w * 2 - 1, 1, i % 2 ? 'alt' : 'top'); if (s.chance(0.5)) k.slab(a + x * (w + l - 0.5), b + y * (w + l - 0.5), h - 1, 2, 2, s.int(2, 5), 'body'); }
      if (look === 'posts') for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.box(a + x * (w + 0.6) - 0.6, b + y * (w + 0.6) - 0.6, h0, a + x * (w + 0.6) + 0.6, b + y * (w + 0.6) + 0.6, h1 + 1, 'trim');
      if (look === 'half') { k.box(a - w - 1, b - w - 1, h0, a - w, b + w, (h0 + h1) / 2 + 4, 'glass'); k.box(a - w, b - w - 1, h0, a + w, b - w, (h0 + h1) / 2, 'glass'); }
      if (look === 'hoops') k.hoop(a, b, h1 - 1, 'h', 3.4);
    });
  });

  // A garden that forgot which way is up
  A('float', 'Upside-down garden', { tags: ['gap'] }, s => {
    const k = kit(s), kind = s.pick(['one', 'steps', 'holed']), plates = kind === 'one' ? [[23, 23, s.int(28, 40), s.int(24, 38), 21]] : kind === 'steps' ? [[12, 14, 20, 24, 21], [33, 20, 20, 22, 16], [24, 37, 26, 16, 11]] : null, spots = [];
    if (plates) for (const [a, b, wa, wb, h] of plates) { k.slab(a, b, h, wa, wb, 1.5, 'stone'); k.slab(a, b, h - 1.5, wa - 1, wb - 1, 1.5, 'top'); const m = kind === 'one' ? 5 : 2; for (let n = 0; n < m; n++) spots.push([a + (kind === 'one' ? [-0.3, 0.3, -0.3, 0.3, 0][n] : [-0.25, 0.25][n]) * wa, b + (kind === 'one' ? [-0.3, -0.3, 0.3, 0.3, 0][n] : [0.22, -0.22][n]) * wb, h - 3]); }
    else { k.ring('h', 23, 23, 19.5, 21, 8, 12, 'stone', { q: 4 }); k.ring('h', 23, 23, 18, 19.5, 8, 11, 'top', { q: 4 }); k.hoop(23, 23, 20, 'h', 5); for (let n = 0; n < 6; n++) spots.push([23 + cos(n * 1.05) * 14, 23 + sin(n * 1.05) * 14, 18]); }
    for (const [x, y, h] of spots) {
      const a = hf(x), b = hf(y), c = s.pick(['tree', 'tree', 'tree', 'hill', 'house', 'lamp']);
      if (c === 'tree') { const t = s.int(6, 13), w = s.int(5, 9); k.box(a - 0.6, b - 0.6, h - t, a + 0.6, b + 0.6, h, 'wood', { thin: true }); k.slab(a, b, h - t, w, w, 2, 'leaf'); k.slab(a, b, h - t - 2, w * 0.6, w * 0.6, 2, 'leaf'); if (s.chance(0.5)) k.deco(a + w / 4, b, h - t - 3.2, a + w / 4 + 1, b + 1, h - t - 2, 'glow'); }
      else if (c === 'hill') { let w = s.int(8, 12), y2 = h; for (let i = 0; i < 3; i++) { const t = s.int(1, 3); k.slab(a, b, y2, w, w, t, 'top'); y2 -= t; w -= 3; } k.slab(a, b, y2 - 4, 7, 7, 1, 'alt'); k.box(a - 0.4, b - 0.4, y2 - 4, a + 0.4, b + 0.4, y2, 'trim', { thin: true }); }
      else if (c === 'house') { k.slab(a, b, h, 7, 7, 5, 'white'); k.slab(a, b, h - 5, 9, 9, 1, 'accent'); k.slab(a, b, h - 6, 5, 5, 1.5, 'accent'); k.deco(a - 1, b - 3.7, h - 3, a + 1, b - 3.5, h, 'dark'); k.deco(a + 3.5, b - 1, h - 3.5, a + 3.7, b + 1, h - 1.5, 'glow'); }
      else { const t = s.int(9, 18); k.box(a - 0.3, b - 0.3, h - t, a + 0.3, b + 0.3, h, 'trim', { thin: true }); k.slab(a, b, h - t, 4.5, 4.5, 0.8, 'trim'); k.deco(a - 1.5, b - 1.5, h - t - 3.6, a + 1.5, b + 1.5, h - t - 0.8, 'glow'); k.slab(a, b, h - t - 3.6, 4.5, 4.5, 0.8, 'trim'); }
    }
  });

  // Frames of light hung one under another
  A('float', 'Chandelier', { tags: ['gap', 'rest'] }, s => {
    const k = kit(s), n = s.int(2, 4), shape = s.pick(['square', 'round', 'cross']), prof = s.pick(['down', 'up', 'fat']), t = s.pick([2, 2.5, 3]), gapH = 26 / n, arm = s.pick(['accent', 'trim', 'alt', 'white']), drops = s.chance(0.7);
    k.slab(23, 23, 23.5, 5, 5, 2, 'body'); k.box(22.5, 22.5, -8, 23.5, 23.5, 22, 'trim', { thin: true });
    for (let m = 0; m < n; m++) {
      const u = n < 2 ? 0 : m / (n - 1), r = hf(prof === 'down' ? mix(18, 6, u) : prof === 'up' ? mix(6, 18, u) : 8 + 10 * sin(u * 3.14)), h = hf(15 - m * gapH), C = [];
      if (shape === 'square') { k.box(23 - r, 23 - r, h - 1, 23 + r, 23 - r + t, h, arm); k.box(23 - r, 23 + r - t, h - 1, 23 + r, 23 + r, h, arm); k.box(23 - r, 23 - r + t, h - 1, 23 - r + t, 23 + r - t, h, arm); k.box(23 + r - t, 23 - r + t, h - 1, 23 + r, 23 + r - t, h, arm); C.push([1, 1], [1, -1], [-1, 1], [-1, -1]); }
      else if (shape === 'round') { k.ring('h', 23, 23, h - 1, h, r - t, t, arm, { q: t }); C.push([1, 0], [-1, 0], [0, 1], [0, -1]); }
      else { const e = m % 2; k.box(23 - r, 23 - t / 2, h - 1, 23 + r, 23 + t / 2, h, arm); k.box(23 - t / 2, 23 - r, h - 1, 23 + t / 2, 23 - t / 2, h, arm); k.box(23 - t / 2, 23 + t / 2, h - 1, 23 + t / 2, 23 + r, h, arm); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.slab(23 + x * r, 23 + y * r, h + 0.15, 4.5, 4.5, 1.4, e ? 'top' : 'body'); C.push([1, 0], [-1, 0], [0, 1], [0, -1]); }
      if (shape !== 'cross') { k.box(23 - r + t, 22.4, h - 0.8, 23 + r - t, 23.6, h - 0.1, 'trim'); if (m % 2) k.box(22.4, 23 - r + t, h - 0.8, 23.6, 23 + r - t, h - 0.1, 'trim'); }
      for (const [x, y] of C) { const a = 23 + x * (r - t / 2), b = 23 + y * (r - t / 2); k.box(a - 0.7, b - 0.7, h, a + 0.7, b + 0.7, h + 2, 'white', { thin: true }); k.deco(a - 0.5, b - 0.5, h + 2, a + 0.5, b + 0.5, h + 3.4, 'glow'); if (drops) k.deco(a - 0.6, b - 0.6, h - 1 - s.int(2, 5), a + 0.6, b + 0.6, h - 1, 'glass'); }
    }
    k.slab(23, 23, -8, s.int(7, 10), s.int(7, 10), 1.5, 'top'); k.slab(23, 23, -9.5, 4, 4, 3, 'glass');
  });

  // Flights of stairs with nowhere to go
  A('float', 'Stair shards', { tags: ['climb', 'easy'] }, s => {
    const k = kit(s), kind = s.pick(['endless', 'scatter', 'zigzag', 'mirror']), W = s.int(5, 7), door = (a, b, h, ax) => { const u = ax === 'a' ? b : a, w = ax === 'a' ? a : b; k.on(ax, u - 2.6, h, w - 0.6, u - 1.6, h + 5, w + 0.6, 'white'); k.on(ax, u + 1.6, h, w - 0.6, u + 2.6, h + 5, w + 0.6, 'white'); k.on(ax, u - 2.6, h + 5, w - 0.6, u + 2.6, h + 6, w + 0.6, 'accent'); };
    // one flight rising r over l from p along ax, with a landing at the top
    const flight = (ax, p, q, h, r, d, m = 'top') => { const l = hf(r * 1.35), e = p + d * l; s.ramp(ax, p, h, e, h + r, q - W / 2, q + W / 2, m); const F = (x0, x1, y0, y1, c) => ax === 'a' ? k.box(x0, q - W / 2 - 0.6, y0, x1, q - W / 2, y1, c) || k.box(x0, q + W / 2, y0, x1, q + W / 2 + 0.6, y1, c) : k.box(q - W / 2 - 0.6, x0, y0, q - W / 2, x1, y1, c) || k.box(q + W / 2, x0, y0, q + W / 2 + 0.6, x1, y1, c); for (let i = 0; i < 3; i++) { const y = h + r * (i + 0.5) / 3; F(p + d * l * i / 3, p + d * l * (i + 1) / 3, y - 2.6, y + 0.5, 'body'); } return e; };
    if (kind === 'endless') { const r = s.int(5, 6), S = 23 - 13.5, E = 23 + 13.5, h0 = -9, w = W / 2 + 0.6, P = [[S, S], [E, S], [E, E], [S, E]], up = [0, 1, 2, 3].map(i => h0 + i * r); P.forEach(([a, b], i) => { k.slab(a, b, up[i], W + 1.2, W + 1.2, 1.5, i ? 'top' : 'accent'); if (i % 2) k.slab(a, b, up[i] - 1.5, 3, 3, s.int(3, 8), 'body'); }); const l = hf(r * 1.35), g = 27 - W - 1.2 - l; for (let i = 0; i < 3; i++) { const ax = i % 2 ? 'b' : 'a', from = i === 2 ? E - w : S + w, d = i === 2 ? -1 : 1, st = from + d * (g > 0 ? g / 2 : 0); flight(ax, st, i === 0 ? S : E, up[i], r, d); if (g > 1) { const q = i === 0 ? S : E; ax === 'a' ? (k.box(from, q - W / 2, up[i] - 1, st, q + W / 2, up[i], 'top'), k.box(st + d * l, q - W / 2, up[i + 1] - 1, from + d * (27 - W - 1.2), q + W / 2, up[i + 1], 'top')) : (k.box(q - W / 2, from, up[i] - 1, q + W / 2, st, up[i], 'top'), k.box(q - W / 2, st + d * l, up[i + 1] - 1, q + W / 2, from + d * (27 - W - 1.2), up[i + 1], 'top')); } } door(S, E, up[3], 'b'); if (s.chance(0.6)) k.hoop(23, 23, 4, s.pick(['a', 'b', 'h']), 4); }
    else if (kind === 'scatter') { const n = s.int(3, 5); for (let m = 0; m < n; m++) { const ax = s.pick(['a', 'b']), d = s.pick([1, -1]), r = s.int(6, 10), p = d > 0 ? s.int(5, 22) : s.int(24, 41), q = lim(6 + m * 38 / n + s.int(0, 5), 5, 40), h = s.int(-11, 6), e = flight(ax, p, q, h, r, d, m % 2 ? 'alt' : 'top'), c = lim(e + d * 3, 3, 43); ax === 'a' ? k.slab(c, q, h + r, 6, W + 1.2, 1.5, 'accent') : k.slab(q, c, h + r, W + 1.2, 6, 1.5, 'accent'); if (s.chance(0.4)) ax === 'a' ? door(c + d, q, h + r, 'a') : door(q, c + d, h + r, 'b'); } }
    else if (kind === 'zigzag') { const n = s.int(4, 5), r = 30 / n, l = hf(r * 1.35), g = W + 1.5, b0 = 23 - g / 2; for (let m = 0; m < n; m++) { const d = m % 2 ? -1 : 1, h = hf(-12 + m * r), b = m % 2 ? b0 + g : b0; flight('a', 23 - d * l / 2, b, h, hf(-12 + (m + 1) * r) - h, d); k.slab(23 + d * (l / 2 + 3), 23, hf(-12 + (m + 1) * r), 6, g * 2, 1.5, 'accent'); } k.slab(23 - l / 2 - 3, b0, -12, 6, W + 1.2, 1.5, 'accent'); k.box(23 + (n % 2 ? 1 : -1) * (l / 2 + 4) - 1, b0 - 1, hf(-12 + n * r), 23 + (n % 2 ? 1 : -1) * (l / 2 + 4) + 1, b0 + 1, 23, 'white'); }
    else { const r = s.int(8, 11), l = hf(r * 1.35), a0 = 23 - l / 2, up = 2 * r - 4; flight('a', a0, 23, -10, r, 1); k.slab(a0 - 4, 23, -10, 8, W + 4, 1.5, 'top'); k.slab(a0 + l + 4, 23, -10 + r, 8, W + 4, 1.5, 'top'); s.ramp('a', a0, min(20, -4 + up), a0 + l, min(20, -4 + up) - r + 4, 23 - W / 2, 23 + W / 2, 'alt'); k.slab(a0 - 4, 23, min(20, -4 + up) + 1, 8, W + 4, 1.5, 'alt'); door(a0 - 5, 23, -10, 'a'); door(a0 + l + 5, 23, -10 + r, 'a'); for (const y of [9, 37]) { flight('b', y > 23 ? 32 : 14, 23, -3, 5, y > 23 ? 1 : -1, 'alt'); } }
  });

  // Nets strung up to catch whatever falls
  A('float', 'Catch nets', { tags: ['rest', 'drop'] }, s => {
    const k = kit(s), kind = s.pick(['steps', 'stack', 'big', 'fan']), mesh = s.pick(['glass', 'white', 'leaf']), N = kind === 'steps' ? s.int(3, 4) : kind === 'stack' ? 3 : kind === 'big' ? 1 : 4, bounce = s.int(0, N - 1);
    for (let m = 0; m < N; m++) {
      const [a, b, h, wa, wb] = kind === 'steps' ? [9 + m * 28 / (N - 1), 23 + (m % 2 ? 9 : -9), 14 - m * 7, 15, 17] : kind === 'stack' ? [23 + [-7, 7, -4][m], 23 + [5, -6, 2][m], 13 - m * 11, 22 - m * 2, 20] : kind === 'big' ? [23, 23, 0, 38, 36] : [23 + [0, 11, 0, -11][m] * 1.1, 23 + [11, 0, -11, 0][m] * 1.1, 9 - m * 6, 14, 14], x0 = a - wa / 2, x1 = a + wa / 2, y0 = b - wb / 2, y1 = b + wb / 2, sag = kind === 'big' ? 3 : 1.5, torn = s.chance(0.25) && kind !== 'big';
      k.box(x0, y0, h - 1, x1, y0 + 1.2, h, 'wood'); k.box(x0, y1 - 1.2, h - 1, x1, y1, h, 'wood'); k.box(x0, y0 + 1.2, h - 1, x0 + 1.2, y1 - 1.2, h, 'wood'); k.box(x1 - 1.2, y0 + 1.2, h - 1, x1, y1 - 1.2, h, 'wood');
      const i = (wa + wb) / 9; k.box(x0 + 1.2, y0 + 1.2, h - 1, x1 - 1.2, y0 + i, h - 0.6, mesh); k.box(x0 + 1.2, y1 - i, h - 1, x1 - 1.2, y1 - 1.2, h - 0.6, mesh); if (!torn) k.box(x0 + 1.2, y0 + i, h - 1, x0 + i, y1 - i, h - 0.6, mesh); k.box(x1 - i, y0 + i, h - 1, x1 - 1.2, y1 - i, h - 0.6, mesh); k.box(x0 + i - 0.3, y0 + i - 0.3, h - 1 - sag, x1 - i + 0.3, y1 - i + 0.3, h - 0.6 - sag, mesh);
      const g = kind === 'big' ? 4 : 3; for (let x = x0 + g; x < x1 - 1; x += g) k.deco(x - 0.12, y0 + i, h - 0.6 - sag, x + 0.12, y1 - i, h - 0.4 - sag, 'trim'); for (let y = y0 + g; y < y1 - 1; y += g) k.deco(x0 + i, y - 0.12, h - 0.6 - sag, x1 - i, y + 0.12, h - 0.42 - sag, 'trim');
      for (const [x, y] of [[x0, y0], [x1, y1], [x0, y1], [x1, y0]]) if (s.chance(0.75)) { const t = s.int(5, 12), u = s.chance(0.6); k.box(x - 0.8, y - 0.8, u ? h : h - 1 - t, x + 0.8, y + 0.8, u ? h + t : h - 1, 'body', { thin: true }); if (u) k.slab(x, y, h + t + 1, 3, 3, 1, 'accent'); }
      if (m === bounce && !torn) s.pad(hf(a), hf(b), h - sag - 0.4, kind === 'big' ? 20 : 15, 5);
    }
    if (kind === 'big') for (const [x, y] of [[10, 23], [36, 23], [23, 9], [23, 37]]) if (s.chance(0.6)) k.slab(x, y, s.int(8, 18), 6, 6, 2, 'top');
  });

  // A hollow ball you can climb into
  A('float', 'Cage sphere', { tags: ['air', 'climb'] }, s => {
    const k = kit(s), R = s.int(14, 18), look = s.pick(['blocks', 'bands', 'ribs']), core = s.pick(['orb', 'tree', 'hoops', 'cube']), q = s.r() * TAU, open = s.num(0.5, 1), miss = s.num(0.05, 0.25), away = t => abs(Math.atan2(sin(t - q), cos(t - q))) < open, H = min(R, 17);
    if (look === 'blocks') { const n = s.int(38, 56); for (let m = 0; m < n; m++) { const y = 1 - 2 * (m + 0.5) / n, r = sqrt(1 - y * y), th = m * 2.39996; if ((away(th) && abs(y) < 0.6) || s.chance(miss)) continue; const w = s.pick([3, 4, 4, 5]); k.cube(hf(23 + cos(th) * r * R), hf(23 + sin(th) * r * R), hf(5 + y * H), w, m % 5 === 0 ? 'accent' : y > 0.4 ? 'top' : y < -0.5 ? 'body' : 'alt'); } }
    else if (look === 'bands') { const n = s.int(4, 5); for (let m = 0; m < n; m++) { const y = -0.86 + 1.72 * m / (n - 1), r = sqrt(1 - y * y) * R; k.ring('h', 23, 23, 4 + hf(y * H), 6 + hf(y * H), r - 1.5, 3, m % 2 ? 'alt' : 'top', { q: 3, cut: away }); } }
    else { const n = 4; for (let m = 0; m < n; m++) { const th = q + 0.8 + m * TAU / n; for (let i = 0; i < 9; i++) { const y = -0.95 + 1.9 * i / 8, r = sqrt(1 - y * y) * R; k.cube(hf(23 + cos(th) * r), hf(23 + sin(th) * r), hf(5 + y * H), 4, i === 4 ? 'accent' : 'body'); } } k.ring('h', 23, 23, 4, 6, R - 1, 2.5, 'top', { q: 2.5, cut: t => s.chance(0) }); k.slab(23, 23, 5 + H + 1, 9, 9, 2, 'top'); }
    if (core === 'orb') { k.ball(23, 23, 5, 4, s.pick(['glow', 'accent']), 3); k.ring('h', 23, 23, 4.5, 5.5, 5, 2, 'trim', { q: 2 }); } if (core === 'cube') { const w = s.int(6, 9); k.cube(23, 23, 4, w, 'dark'); k.slab(23, 23, 5 + w / 2, w + 1, w + 1, 1, 'glow'); } if (core === 'tree') { k.disc(23, 23, 7, -4, -2, 'top'); k.disc(23, 23, 4, -7, -4, 'body'); k.tree(23, 23, -2, 1.5); } if (core === 'hoops') { k.hoop(23, 23, 5, 'a', 4); k.hoop(23, 23, 11, 'h', 4); k.slab(23, 23, -6, 7, 7, 2, 'top'); }
  });

  // Little worlds
  A('float', 'Ringed planet', { tags: ['rest', 'air'] }, s => {
    const k = kit(s), kind = s.pick(['ringed', 'cracked', 'belts', 'moons']), R = kind === 'moons' ? s.int(5, 7) : s.int(8, 10), n = 7, pal = s.pick([['body', 'alt', 'top'], ['accent', 'top', 'alt', 'body'], ['stone', 'body'], ['top', 'leaf', 'top', 'body']]), ca = 23, cb = 23, ch = 4;
    if (kind === 'cracked') { const g = s.num(5, 8), sh = s.int(-3, 3); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const y0 = -R - 2 + (2 * R + 4) * i / 6, y1 = y0 + (2 * R + 4) / 6, y = (y0 + y1) / 2, r = sqrt((R + 2) ** 2 - y * y); k.box(ca + e * g / 2, cb - hf(r), ch + hf(y0) + e * sh, ca + e * (g / 2 + hf(r)), cb + hf(r), ch + hf(y1) + e * sh, i === 5 ? 'top' : pal[i % pal.length]); k.box(ca + e * (g / 2 + hf(r)), cb - hf(r * 0.55), ch + hf(y0) + e * sh, ca + e * (g / 2 + hf(r) + 2.5), cb + hf(r * 0.55), ch + hf(y1) + e * sh, i === 5 ? 'top' : pal[i % pal.length]); } k.ball(ca, cb, ch, 2.6, 'glow', 3); k.hoop(ca, cb, ch + 9, 'b', 2.8); }
    else k.ball(ca, cb, ch, R, pal, n);
    if (kind === 'ringed') { const tilt = s.num(0, 9), q = s.r() * TAU, m = s.int(18, 24), Q = s.num(R + 6, 19), gap = s.int(0, m); for (let i = 0; i < m; i++) { if ((i + gap) % m < 2) continue; const t = i / m * TAU; k.slab(hf(ca + cos(t) * Q), hf(cb + sin(t) * Q), hf(ch + sin(t + q) * tilt), 5, 5, 1, i % 2 ? 'accent' : 'top'); } }
    if (kind === 'belts') { k.ring('h', ca, cb, ch - 0.5, ch + 0.5, R + 3, 3, 'accent', { q: 3 }); k.ring('h', ca, cb, ch + 3.5, ch + 4.5, R + 8, 3, 'alt', { q: 3, cut: t => sin(t * 2 + R) > 0.5 }); }
    const M = kind === 'moons' ? s.int(3, 5) : s.int(0, 2); for (let m = 0; m < M; m++) { const t = m * TAU / M + s.r(), r = s.num(2.5, 4.5), d = kind === 'moons' ? 16 : 18.5; k.ball(hf(23 + cos(t) * d), hf(23 + sin(t) * d), kind === 'moons' ? s.int(-6, 14) : s.pick([-9, 15]), r, s.pick(['white', 'stone', 'accent']), 3); }
    k.slab(ca, cb, ch + (kind === 'cracked' ? -11 : R + 0.5), 7, 7, 1, 'top'); if (s.chance(0.5) && kind !== 'cracked') k.tree(ca, cb, ch + R + 0.5, 0.7);
  });

  // Train carriages that left the rails
  A('float', 'Loose carriages', { tags: ['gap', 'flow'] }, s => {
    const k = kit(s), kind = s.pick(['line', 'derail', 'pile', 'dive']), n = kind === 'pile' ? s.int(5, 6) : s.int(3, 5), W = 3, paint = s.pick([['accent', 'alt'], ['body', 'accent'], ['leaf', 'top'], ['stone', 'body']]);
    const car = (ax, c, q, h, L, type, face) => { // c along the axis, q across, h = floor top
      const B = (u0, v0, w0, u1, v1, w1, m, o) => k.on(ax, q + v0, h + w0, c + u0 * face, q + v1, h + w1, c + u1 * face, m, o), l = L / 2, p = paint[type.length % 2];
      B(-l, -W, -1, l, W, 0, 'trim'); for (const e of [-0.7, 0.7]) B(l * e - 1.5, -W + 0.5, -2.2, l * e + 1.5, W - 0.5, -1, 'dark', { deco: true });
      if (type === 'coach') { B(-l, -W, 4, l, W, 5, 'top'); for (const y of [-1, 1]) { B(-l, y * W - (y > 0 ? 0.6 : 0), 0, l, y * W + (y > 0 ? 0 : 0.6), 1.4, p); for (const x of [-1, -0.33, 0.33, 1]) B(x * (l - 0.6) - 0.6, y * W - (y > 0 ? 0.6 : 0), 1.4, x * (l - 0.6) + 0.6, y * W + (y > 0 ? 0 : 0.6), 4, p); } }
      else if (type === 'boxcar') { B(-l, -W, 4.5, l, W, 5.5, p); for (const y of [-1, 1]) for (const x of [-1, 1]) B(x > 0 ? 2.5 : -l, y * W - (y > 0 ? 0.8 : 0), 0, x > 0 ? l : -2.5, y * W + (y > 0 ? 0 : 0.8), 4.5, p); }
      else if (type === 'flat') for (let i = s.int(1, 3); i--;) { const x = s.num(-l + 2, l - 2), w = s.int(3, 5); B(x - w / 2, -W + 0.5, 0, x + w / 2, W - 0.5, s.int(1, 4), s.pick(['wood', 'accent', 'stone'])); }
      else if (type === 'tank') { B(-l + 1, -W, 1, l - 1, W, 4, p); B(-l + 1, -W + 1, 0, l - 1, W - 1, 5, p); B(-1.2, -1.2, 5, 1.2, 1.2, 6, 'trim'); }
      else { B(-l, -W, 0, -l + 4.5, W, 5.5, p); B(-l - 0.6, -W - 0.6, 5.5, -l + 5, W + 0.6, 6.4, 'top'); B(-l + 4.5, -W + 0.7, 0.4, l, W - 0.7, 4, 'dark'); B(l - 3, -0.9, 4, l - 1.2, 0.9, 7, p); for (let i = 0; i < 4; i++) B(l - 4 - i * 2.6, -1 - i * 0.4, 8 + i * 1.5, l - 1.5 - i * 2.4, 1 + i * 0.4, 9.6 + i * 1.7, 'white', { deco: true }); }
    }, types = ['engine', ...Array.from({ length: n - 1 }, () => s.pick(['coach', 'coach', 'boxcar', 'flat', 'tank']))];
    const q = s.r() * 6, up = s.pick([1, -1]);
    for (let m = 0; m < n; m++) {
      const t = n > 1 ? m / (n - 1) : 0, L = kind === 'line' ? 40 / n - 1.5 : s.int(12, 15);
      if (kind === 'line') car('a', 42 - (m + 0.5) * 42 / n, hf(23 + sin(q + t * 4) * 7), hf(2 + up * (t - 0.5) * 12), L, types[m], 1);
      else if (kind === 'derail') car(m % 2 ? 'b' : 'a', m % 2 ? 23 + (m % 4 === 1 ? 6 : -6) : lim(38 - t * 28, 9, 37), m % 2 ? lim(38 - t * 28, 5, 41) : 23 + (m % 4 ? 11 : -11), hf(8 - t * 14), L, types[m], s.pick([1, -1]));
      else if (kind === 'pile') car(m % 2 ? 'b' : 'a', 23 + s.int(-6, 6), 23 + (m % 3 - 1) * 9, -11 + m * 5.6, 15, types[n - 1 - m] === 'engine' && m < n - 1 ? 'coach' : types[n - 1 - m], 1);
      else car('b', hf(9 + 28 * t), hf(5 + 36 * t), hf(17 - 25 * t * t), 13, types[m], -1);
    }
    for (let m = s.int(2, 4); m--;) { const a = s.int(4, 30), b = s.int(3, 40), h = s.int(-12, -4); for (const e of [0, 2.4]) k.deco(a, b + e, h, a + 10, b + e + 0.4, h + 0.4, 'trim'); for (let i = 0; i < 4; i++) k.deco(a + 0.8 + i * 2.6, b - 0.6, h - 0.4, a + 1.7 + i * 2.6, b + 3.4, h, 'wood'); }
  });

  // White clouds, firm enough to stand on
  A('float', 'Cloud bank', { tags: ['rest', 'easy', 'air'] }, s => {
    const k = kit(s), kind = s.pick(['sheets', 'towers', 'anvil', 'rainbow', 'storm']);
    const cloud = (a, b, h, w, p) => { const v = w * s.num(0.6, 0.85); k.slab(a, b, h, w, v, 1.5, 'white'); k.slab(a + s.num(-1, 1), b, h - 1.5, w * 0.7, v * 0.7, 1, 'white'); for (let n = p; n--;) { const z = w * s.num(0.25, 0.42), t = s.num(1.5, 3.5) + (n ? 0 : 1); k.slab(hf(a + s.num(-0.3, 0.3) * w), hf(b + s.num(-0.26, 0.26) * v), h + hf(t), hf(z), hf(z * 0.9), hf(t), 'white'); } };
    if (kind === 'sheets') { const n = s.int(5, 8), q = s.r() * TAU; for (let m = 0; m < n; m++) { const t = q + m * 2.4, r = 5 + 11 * sqrt(m / n); cloud(hf(23 + cos(t) * r), hf(23 + sin(t) * r), hf(-9 + m * 25 / n), s.int(9, 15), s.int(0, 2)); } }
    else if (kind === 'towers') { const n = s.int(2, 3); for (let m = 0; m < n; m++) { const a = 9 + m * 28 / (n - 1), b = s.int(12, 34); let h = s.int(-12, -4), w = s.int(12, 16); while (w > 4 && h < 18) { const t = s.int(3, 5); k.slab(a + s.int(-1, 1), b + s.int(-1, 1), h + t, w, w * 0.85, t, 'white'); h += t; w -= s.int(1, 4); } } cloud(23, 23, s.int(-10, -4), 12, 1); }
    else if (kind === 'anvil') { const h = s.int(12, 16); k.slab(23, 23, h, 40, 26, 2, 'white'); k.slab(23 + s.int(-5, 5), 23, h + 2, 26, 16, 2, 'white'); k.slab(23, 23, h - 2, 20, 15, 6, 'white'); k.slab(23, 23, h - 8, 13, 11, 9, 'white'); k.slab(23, 23, h - 17, 20, 17, 3, 'white'); cloud(8, 10, h - 14, 10, 1); cloud(38, 37, h - 9, 11, 1); }
    else if (kind === 'rainbow') { const b = 22.4, cols = s.pick([['accent', 'alt', 'leaf'], ['leaf', 'accent', 'top'], ['alt', 'accent', 'body']]); cols.forEach((c, i) => { const r = 16 - i * 2; k.bits('b', 23 - 18, -6, b - 1, b + 1, 2, 18, 9, (x, y) => { const d = hypot((x + 0.5) * 2 - 18, (y + 0.5) * 2); return d > r - 0.6 && d < r + 1.4; }, c); }); cloud(6, 23, -5, 12, 3); cloud(40, 23, -5, 12, 3); cloud(23, 32, s.int(-12, -6), 11, 1); if (s.chance(0.6)) cloud(23, 9, s.int(4, 10), 10, 1); k.hoop(23, 23, 2, 'b', 4.5); }
    else { const h = s.int(10, 14); for (let m = 0; m < 4; m++) cloud(11 + (m % 2) * 24 + s.int(-2, 2), 11 + (m >> 1) * 24 + s.int(-2, 2), h + s.int(-2, 2), 19, 2); k.slab(23, 23, h, 20, 20, 2.5, 'white'); let a = s.int(16, 30), y = h - 2.5; for (let m = 0; m < 5; m++) { const x = a + s.pick([-2.5, 2.5]), t = s.int(3, 5); k.box(a - 1, 22, y - t, a + 1, 24, y, 'glow'); k.box(min(a, x) - 1, 22, y - t - 1, max(a, x) + 1, 24, y - t, 'glow'); a = x; y -= t + 1; } for (let m = 14; m--;) { const x = s.int(3, 42), z = s.int(3, 42), t = s.int(-10, 2); k.deco(x, z, t, x + 0.4, z + 0.4, t + 4, 'glass'); } cloud(a, 23, -10, 13, 0); }
  });

  // Targets, laid flat with a pad in the middle or stood up with a hole to shoot
  A('float', 'Bullseyes', { tags: ['air', 'hoop'] }, s => {
    const k = kit(s), n = s.int(3, 4), up = s.pick([1, -1]), C = s.pick([['accent', 'white', 'accent'], ['body', 'white', 'accent'], ['alt', 'dark', 'alt']]), P = [[11, 12], [34, 15], [14, 35], [35, 35]], flat = s.int(0, n - 1), q = s.int(0, 3);
    for (let m = 0; m < n; m++) {
      const [a, b] = P[(m * (up > 0 ? 1 : 3) + q) % 4], h = hf(-7 + 22 * (up > 0 ? m : n - 1 - m) / (n - 1)), r = s.int(8, 10);
      if (m === flat || s.chance(0.3)) { k.disc(a, b, r, h - 2, h - 0.5, C[0]); k.disc(a, b, r * 0.72, h - 1.8, h, C[1]); k.disc(a, b, r * 0.45, h - 1.6, h + 0.5, C[2]); if (m === flat) s.pad(a, b, h + 0.8, 24, 4); else k.slab(a, b, h + 1, 3, 3, 1, 'glow'); if (s.chance(0.6)) k.under(a, b, r, r, h - 2, 2, 'trim'); }
      else { const ax = s.pick(['a', 'b']), u = ax === 'a' ? b : a, w = ax === 'a' ? a : b, y = lim(h, -4, 14); k.ring(ax, u, y, w - 1, w + 1, 7.5, 2.5, C[0], { q: 2.5 }); k.ring(ax, u, y, w - 0.8, w + 0.8, 5, 2.5, C[1], { q: 2.5 }); k.hoop(ax === 'a' ? w : u, ax === 'a' ? u : w, y, ax, 3.4); k.on(ax, u - 2, y + 9.5, w - 2.5, u + 2, y + 11, w + 2.5, 'top'); }
    }
    for (let m = s.int(1, 2); m--;) { const a = s.int(5, 16), b = s.pick([22, 24]), h = s.int(-9, 12); k.box(a, b - 0.7, h, a + 24, b + 0.7, h + 1.2, 'wood'); k.box(a, b - 2.5, h + 0.1, a + 4, b + 2.5, h + 1.1, 'white'); k.box(a + 24, b - 1.4, h - 0.8, a + 27, b + 1.4, h + 2, 'dark'); }
  });

  // Long timbers caught mid-tumble
  A('float', 'Crossed beams', { tags: ['gap', 'climb'] }, s => {
    const k = kit(s), kind = s.pick(['straws', 'cabin', 'lattice', 'turning']), w = hf(3.2 - s.hard), mats = s.pick([['wood', 'body'], ['stone', 'alt'], ['accent', 'trim'], ['alt', 'top']]);
    const beam = (ax, u, v, w0, w1, z, m) => k.on(ax, u - z / 2, v - z / 2, w0, u + z / 2, v + z / 2, w1, m);
    if (kind === 'straws') for (let m = s.int(10, 16); m--;) { const ax = s.pick(['a', 'b', 'a', 'b', 'h']), l = s.int(16, 36), p = s.int(0, 45 - l), z = s.pick([w, w, w + 1]); if (ax === 'h') beam(ax, s.int(6, 40), s.int(6, 40), s.int(-13, -4), s.int(8, 22), z, 'trim'); else beam(ax, s.int(5, 41), hf(-11 + m * 2.1), p, p + l, z, m % 3 ? mats[0] : mats[1]); }
    else if (kind === 'cabin') { const n = s.int(6, 9), r0 = s.int(9, 16), tw = s.num(-0.9, 0.9), st = 30 / n; for (let m = 0; m < n; m++) { const r = lim(r0 + tw * m, 6, 18), h = hf(-11 + m * st); for (const e of [-1, 1]) { if (s.chance(0.1)) continue; beam(m % 2 ? 'a' : 'b', 23 + e * r, h, 23 - r - 4, 23 + r + 4, w, mats[m % 2]); } } if (s.chance(0.6)) for (let m = 0; m < 3; m++) k.hoop(23, 23, 15 - m * 10, 'h', 4); else k.slab(23, 23, -12, 14, 14, 1.5, 'top'); }
    else if (kind === 'lattice') { const c = s.pick([14, 16]), o = 23 - c, L = c * 2; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (s.chance(0.72)) beam('a', o + i * c, -8 + j * 12, o - 2, o + L + 2, w, mats[0]); if (s.chance(0.72)) beam('b', o + i * c, -8 + j * 12 + 0.1, o - 2, o + L + 2, w - 0.2, mats[1]); if (s.chance(0.5)) beam('h', o + i * c, o + j * c, -13, s.int(4, 22), w - 0.4, 'trim'); } for (let m = 4; m--;) { const h = -8 + s.int(0, 2) * 12; k.slab(o + s.int(0, 2) * c, o + s.int(0, 2) * c, h + w / 2 + 0.6, 6, 6, 1, 'top'); } }
    else { const n = s.int(9, 13), d = s.pick([1, -1]); for (let m = 0; m < n; m++) { const h = hf(-11 + m * 30 / n), t = (m * d % 4 + 4) % 4, l = 18 - m * s.num(0, 0.6), x = [1, 0, -1, 0][t], y = [0, 1, 0, -1][t]; k.box(23 - (x ? (x > 0 ? 2 : l) : w / 2), 23 - (y ? (y > 0 ? 2 : l) : w / 2), h - w * 0.7, 23 + (x ? (x > 0 ? l : 2) : w / 2), 23 + (y ? (y > 0 ? l : 2) : w / 2), h, mats[m % 2]); if (s.chance(0.5)) k.slab(23 + x * (l - 2), 23 + y * (l - 2), h + 1, 5, 5, 1, 'top'); } k.box(22, 22, -13, 24, 24, 21, 'trim', { thin: true }); }
  });

  // Blocks circling a core on crossed paths
  A('float', 'Satellites', { tags: ['air', 'gap'] }, s => {
    const k = kit(s), c = s.int(7, 11), core = s.pick(['cube', 'ball', 'stack', 'hollow']), planes = s.pick([['h', 'a'], ['h', 'b'], ['a', 'b'], ['h', 'a', 'b'], ['h', 'h']]), sat = s.pick(['cube', 'slab', 'pair']);
    if (core === 'cube') { k.cube(23, 23, 5, c, 'body'); k.slab(23, 23, 6 + c / 2, c + 1.5, c + 1.5, 1, 'top'); k.cube(23, 23, 5, c * 0.6 + 4, 'glow', { deco: true }); } else if (core === 'ball') k.ball(23, 23, 5, c / 2 + 1, ['accent', 'body'], 5); else if (core === 'stack') for (let m = 0; m < 4; m++) k.slab(23 + s.int(-1, 1), 23 + s.int(-1, 1), 1 + m * 4, c - m * 1.5, c - m * 1.5, 3, m === 3 ? 'top' : 'body'); else { for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.box(23 + x * c / 2 - 1, 23 + y * c / 2 - 1, 5 - c / 2, 23 + x * c / 2 + 1, 23 + y * c / 2 + 1, 5 + c / 2, 'trim'); k.slab(23, 23, 6.5 + c / 2, c + 3, c + 3, 1.5, 'top'); k.slab(23, 23, 5 - c / 2, c + 3, c + 3, 1.5, 'body'); k.cube(23, 23, 5, c * 0.4, 'glow', { deco: true }); }
    planes.forEach((ax, i) => { const R = i && ax === planes[0] ? 12 : 18 - i * 1.5, n = s.int(5, 8), q = s.r() * TAU, tilt = ax === 'h' ? s.num(0, 7) : 0, Hs = ax === 'h' ? 1 : 0.93; for (let m = 0; m < n * 3; m++) { const t = q + m * TAU / (n * 3), u = 23 + cos(t) * R, v = ax === 'h' ? 23 + sin(t) * R : 5 + sin(t) * R * Hs, w = ax === 'h' ? 5 + sin(t * 1 + q) * tilt : 23, [a, b, h] = ax === 'h' ? [u, v, w] : ax === 'a' ? [w, u, v] : [u, w, v]; if (m % 3) { k.cube(a, b, h, 0.8, 'glow', { deco: true }); continue; } const z = s.int(4, 6), mt = s.pick(['top', 'alt', 'accent']); if (sat === 'cube') k.cube(hf(a), hf(b), hf(h), z, mt); else k.slab(hf(a), hf(b), hf(h) + 0.5, z + 1, z + 1, 1, mt); if (sat === 'pair') k.slab(hf(a), hf(b), hf(h) - 3, z - 1, z - 1, 2.5, 'body'); } });
  });

  // Weights stopped at different points of their swing
  A('float', 'Frozen pendulums', { tags: ['gap', 'flow'] }, s => {
    const k = kit(s), kind = s.pick(['gantry', 'gantry', 'carousel']), n = kind === 'carousel' ? s.int(5, 7) : s.int(4, 6), look = s.pick(['cube', 'ball', 'plate', 'bell']), q = s.r() * TAU, ph = s.num(0.5, 1.6), swing = s.num(0.5, 1), body = s.pick(['body', 'dark', 'accent', 'stone']);
    const bob = (a, b, h, m) => { const w = 6 - s.hard; if (look === 'cube') { k.slab(a, b, h, w, w, w, body); k.slab(a, b, h + 0.6, w + 1, w + 1, 0.6, 'top'); } else if (look === 'ball') k.ball(a, b, h - 3, 3.4, [body, 'accent', 'top'], 3); else if (look === 'plate') { k.slab(a, b, h, w + 3, w + 3, 1.2, m % 2 ? 'top' : 'alt'); k.slab(a, b, h - 1.2, 3, 3, 2, body); } else { k.slab(a, b, h, 4, 4, 2, 'accent'); k.slab(a, b, h - 2, 5.5, 5.5, 2, 'accent'); k.slab(a, b, h - 4, 7.5, 7.5, 1.4, 'accent'); k.deco(a - 1, b - 1, h - 7, a + 1, b + 1, h - 5.4, 'dark'); } };
    if (kind === 'gantry') { const top = 21, w = 1.6; k.box(1, 23 - w, top, 45, 23 + w, top + 2, 'trim'); for (const a of [2, 44]) for (let i = 0; i < 4; i++) for (const e of [-1, 1]) k.box(a - 1, 23 + e * (3 + i * 3) - 1.5, top - 8 * (i + 1) + (i === 0 ? 0 : 0), a + 1, 23 + e * (3 + i * 3) + 1.5, top - 8 * i, 'body'); for (let m = 0; m < n; m++) { const a = hf(8 + m * 30 / (n - 1)), L = s.int(15, 24), th = swing * sin(q + m * ph), b = 23 + sin(th) * L * 0.85, h = top - cos(th) * L; for (let i = 1; i < 5; i++) { const t = i / 5; k.deco(a - 0.25, 23 + sin(th) * L * 0.85 * t - abs(sin(th)) * L * 0.09 - 0.25, top - cos(th) * L * (t + 0.1), a + 0.25, 23 + sin(th) * L * 0.85 * t + abs(sin(th)) * L * 0.09 + 0.25, top - cos(th) * L * (t - 0.1), 'trim'); } bob(a, hf(b), hf(h), m); } }
    else { k.box(21.5, 21.5, -13, 24.5, 24.5, 20, 'body'); k.disc(23, 23, 7, 20, 21, 'accent'); k.disc(23, 23, 4, 21, 23, 'accent'); for (let m = 0; m < n; m++) { const t = q + m * TAU / n, r = 13 + s.int(0, 4), a = hf(23 + cos(t) * r), b = hf(23 + sin(t) * r), h = s.int(-4, 11); k.box(a - 0.3, b - 0.3, h, a + 0.3, b + 0.3, 20, 'trim', { thin: true }); const x = abs(cos(t)) > abs(sin(t)); x ? (k.box(min(23, a), b - 0.6, 20, max(23, a), b + 0.6, 21.2, 'trim'), k.box(22.4, min(23, b), 20, 23.6, max(23, b), 21.1, 'trim')) : (k.box(a - 0.6, min(23, b), 20, a + 0.6, max(23, b), 21.2, 'trim'), k.box(min(23, a), 22.4, 20, max(23, a), 23.6, 21.1, 'trim')); bob(a, b, h, m); } }
  });

  // Something enormous and friendly, drifting past
  A('float', 'Sky beast', { tags: ['rest', 'flow'] }, s => {
    const k = kit(s), kind = s.pick(['whale', 'turtle', 'ray', 'serpent', 'crab']), hide = s.pick(['body', 'alt', 'stone', 'accent']), y = s.int(-2, 3);
    if (kind === 'whale') { const n = 9, L = 34, up = s.num(0, 6), pk = s.num(0.55, 0.72); for (let m = 0; m < n; m++) { const t = (m + 0.5) / n, f = sin(Math.PI * t ** (Math.log(0.5) / Math.log(pk)) * 0.94 + 0.12), w = hf(2 + 5.5 * f), a = 8 + t * L, rise = (1 - t) ** 2 * up; k.box(a - L / n / 2, 23 - w, hf(y - 4 * f + rise), a + L / n / 2, 23 + w, hf(y + 1 + 4 * f + rise), hide); if (t > 0.3) k.box(a - L / n / 2, 23 - w + 0.6, hf(y - 6 * f + rise), a + L / n / 2, 23 + w - 0.6, hf(y - 4 * f + rise), 'white'); } const t = hf(y + up + 1); k.box(3, 14, t, 8, 32, t + 1.5, hide); k.box(1, 11, t + 0.5, 4, 16, t + 2, hide); k.box(1, 30, t + 0.5, 4, 35, t + 2, hide); for (const e of [-1, 1]) { k.box(26, 23 + e * 6, y - 3, 32, 23 + e * 13, y - 2, hide); k.box(24, 23 + e * 13, y - 4, 29, 23 + e * 18, y - 3, hide); k.deco(37.5, 23 + e * 6.2, y + 0.5, 39, 23 + e * 6.9, y + 2, 'dark'); } if (s.chance(0.6)) s.wind(29, 20.5, y + 5, 34, 25.5, 23, [0, 0, 18]); else for (let i = 0; i < 3; i++) k.slab(20 + i * 6, 23, y + 6 + i, 4, 4, 2, 'top'); }
    else if (kind === 'turtle') { const r = s.int(11, 13); k.disc(23, 23, r, y - 1, y + 1.5, hide); k.disc(23, 23, r - 2.5, y + 1.5, y + 4, 'body'); k.disc(23, 23, r - 5.5, y + 4, y + 6, 'body'); k.disc(23, 23, r - 2, y - 3, y - 1, 'white'); k.box(23 + r, 20, y - 1, 23 + r + 7, 26, y + 4, 'leaf'); for (const e of [-1, 1]) { k.deco(23 + r + 4, 23 + e * 3, y + 1.5, 23 + r + 5.5, 23 + e * 3.3, y + 3, 'dark'); k.box(27, 23 + e * r * 0.9, y - 1.5, 34, 23 + e * (r + 9), y - 0.4, 'leaf'); k.box(10, 23 + e * r * 0.8, y - 1.5, 16, 23 + e * (r + 5), y - 0.4, 'leaf'); } const back = s.pick(['grove', 'house', 'pond', 'tower']); if (back === 'grove') for (let m = 3; m--;) k.tree(23 + [-4, 3, 0][m], 23 + [2, -3, 4][m], y + 6, s.num(0.6, 1)); if (back === 'house') { k.slab(23, 23, y + 11, 6, 6, 5, 'white'); k.slab(23, 23, y + 12, 8, 8, 1, 'accent'); k.slab(23, 23, y + 13.5, 4, 4, 1.5, 'accent'); } if (back === 'pond') { k.slab(23, 23, y + 6.6, 8, 8, 1, 'glass'); k.deco(21, 23 + r - 2, y - 10, 25, 23 + r - 1, y + 4, 'glass'); } if (back === 'tower') for (let m = 0; m < 3; m++) k.slab(23, 23, y + 9 + m * 3, 7 - m * 1.5, 7 - m * 1.5, 3, m % 2 ? 'accent' : 'stone'); }
    else if (kind === 'ray') { const n = 7, sp = s.num(0, 9), D = s.pick([1, -1]); for (let m = 0; m < n; m++) { const t = abs(m - 3) / 3, l = 17 - 12 * t, b = 23 + (m - 3) * 6; k.box(28 - l + t * 5, b - 3, hf(y + D * t * t * sp - 1.5 + t * 0.5), 30 - t * 4, b + 3, hf(y + D * t * t * sp + 1), m % 2 ? hide : 'top'); } k.box(20, 21, y + 1, 32, 25, y + 2.5, hide); k.box(1, 22.2, y - 0.5, 12, 23.8, y + 0.6, hide); for (const e of [-1, 1]) { k.box(30, 23 + e * 3 - 1, y - 1, 34, 23 + e * 3 + 1, y + 0.6, hide); k.deco(29, 23 + e * 2 - 0.8, y + 2.5, 30.6, 23 + e * 2 + 0.8, y + 3.6, 'glow'); } for (let i = 0; i < 3; i++) k.slab(26 - i * 9, 23 + s.int(-6, 6), y - 6 - i, 5, 5, 1.2, 'top'); }
    else if (kind === 'serpent') { const n = s.int(13, 17), q = s.r() * 6, wv = s.num(5, 9), hv = s.num(4, 8), loops = s.num(1, 1.7); for (let m = 0; m < n; m++) { const t = m / (n - 1), w = hf(2.4 + 3.6 * min(1, t * 1.8)), a = 4 + t * 35, b = 23 + sin(q + t * TAU * loops) * wv, h = y + 3 + cos(q * 2 + t * TAU * loops * 1.3) * hv; k.slab(hf(a), hf(b), hf(h), w + 0.5, w, w * 0.8, m % 3 ? hide : 'accent'); if (m === n - 1) { k.slab(hf(a) + 4, hf(b), hf(h) + 1, 7, 7, 5, hide); for (const e of [-1, 1]) { k.box(a + 1.5, b + e * 2.5 - 0.6, h + 1, a + 3, b + e * 2.5 + 0.6, h + 5, 'white'); k.deco(a + 6, b + e * 3.5, h - 1, a + 7, b + e * 3.8, h + 0.4, 'glow'); } } else if (m % 2 && w > 4) k.deco(a - 0.8, b - 0.6, h, a + 0.8, b + 0.6, h + 2, 'accent'); } }
    else { k.slab(23, 23, y + 5, 22, 16, 5, hide); k.slab(23, 23, y + 7, 16, 11, 2, 'top'); k.slab(23, 23, y, 16, 12, 2, 'white'); for (const e of [-1, 1]) { for (let i = 0; i < 3; i++) { const b = 23 + (i - 1) * 6; k.box(23 + e * 11, b - 1.2, y + 2, 23 + e * 16, b + 1.2, y + 4, hide); k.box(23 + e * 15, b - 1.2, y - 7 - i, 23 + e * 17, b + 1.2, y + 3, hide); } k.box(23 + e * 8 - 2, 31, y + 1, 23 + e * 8 + 2, 38, y + 4, hide); const c = s.int(4, 9); k.box(23 + e * 8 - 4, 38, y + 1, 23 + e * 8 + 4, 41, y + 2 + c, 'accent'); k.box(23 + e * 8 - 4, 41, y + 1, 23 + e * 8 - 1.5, 45, y + 2 + c, 'accent'); k.box(23 + e * 8 + 1.5, 41, y + 1, 23 + e * 8 + 4, 45, y + 2 + c * 0.7, 'accent'); k.box(23 + e * 4 - 0.8, 29.5, y + 5, 23 + e * 4 + 0.8, 31, y + 9, hide); k.deco(23 + e * 4 - 1.2, 29.2, y + 9, 23 + e * 4 + 1.2, 31.4, y + 11, 'dark'); } if (s.chance(0.6)) k.tree(21, 21, y + 7, 0.9); }
  });

  // What is left of something bigger still
  A('float', 'Ribcage', { tags: ['wall', 'flow'] }, s => {
    const k = kit(s), pose = s.pick(['down', 'up', 'stand']), n = s.int(5, 7), W = s.int(8, 12), bone = s.pick(['white', 'white', 'stone', 'accent']), lose = s.num(0, 0.25);
    if (pose === 'stand') { k.box(21, 21, -14, 25, 25, 20, bone); for (let m = 0; m < n; m++) { const h = hf(-9 + m * 27 / n), w = W * (0.6 + 0.4 * sin((m + 0.5) / n * 3.14)); for (const e of [-1, 1]) { if (s.chance(lose)) continue; k.box(23 + e * 2, 21.8, h - 1.5, 23 + e * w, 24.2, h, bone); k.box(23 + e * w, 21.8, h - 1.5, 23 + e * (w + 2.4), 33, h, bone); if (s.chance(0.7)) k.box(23 + e * (w - 4), 33, h - 1.5, 23 + e * (w + 2.4), 35.4, h, bone); } } k.box(18, 18, 17, 28, 29, 23, bone); for (const e of [-1, 1]) k.deco(23 + e * 2.5 - 1.2, 29, 19, 23 + e * 2.5 + 1.2, 29.3, 21.4, 'dark'); k.box(20, 25, 15, 26, 29, 17, bone); }
    else { const f = pose === 'down' ? 1 : -1, sy = pose === 'down' ? 13 : -7, bend = s.num(-5, 5); for (let m = 0; m < n; m++) { const t = (m + 0.5) / n, a = 7 + t * 30, y = hf(sy + sin(t * 3.14) * bend), w = hf(W * (0.55 + 0.45 * sin(t * 3.14))), l = hf((8 + 8 * sin(t * 3.14))); k.box(a - 15 / n, 21.2, y - 1.5, a + 15 / n - 0.8, 24.8, y + 1, bone); k.box(a - 0.8, 22.2, y + 1, a + 0.8, 23.8, y + 2.6, bone); for (const e of [-1, 1]) { if (s.chance(lose)) continue; const p = (u0, u1, y0, y1) => k.box(a - 1.1, 23 + e * u0, y + f * y0, a + 1.1, 23 + e * u1, y + f * y1, bone); p(1.8, w * 0.7, 0.8, -1); p(w * 0.7, w, 0, -l * 0.35); p(w, w + 2, -l * 0.25, -l * 0.85); if (s.chance(0.8)) p(w * 0.65, w + 1, -l * 0.85, -l); } } const y = sy; k.box(38, 18.5, y - 4, 45, 27.5, y + 3, bone); k.box(39, 19.5, y - 6.5, 46, 26.5, y - 4.6, bone); for (const e of [-1, 1]) k.deco(41, 23 + e * 4.5, y - 0.5, 43.4, 23 + e * 4.8, y + 1.7, 'dark'); for (let i = 0; i < 3; i++) k.box(4 - i * 2.4, 22 + i * 0.3, y - 1 - i, 6 - i * 2.4, 24 - i * 0.3, y + 0.5 - i, bone); if (pose === 'down') { k.slab(23, 23, -9, 20, 7, 1.5, 'top'); k.hoop(14, 23, 4, 'a', 3.4); k.hoop(30, 23, 4, 'a', 3.4); } }
  });

  // Hot-air balloons at anchor
  A('float', 'Balloon flotilla', { tags: ['air', 'rest', 'gap'] }, s => {
    const k = kit(s), n = s.int(2, 4), P = n === 2 ? [[12, 14], [33, 31]] : n === 3 ? [[10, 11], [35, 14], [20, 36]] : [[10, 10], [36, 11], [11, 36], [35, 35]], spring = s.int(0, n - 1), tie = s.chance(0.5);
    let last = null; P.forEach(([a, b], m) => {
      const r = n > 3 ? s.int(5, 6) : s.int(6, 8), look = s.pick(['ball', 'pear', 'cube', 'tall']), drop = s.int(3, 5), h = lim(s.int(4, 14), -13 + drop + r + 5, 21 - r), c = s.pick([['accent', 'white'], ['top', 'alt'], ['leaf', 'accent'], ['alt', 'body']]), w = 2.5;
      if (look === 'ball') k.ball(a, b, h, r, c, 5); else if (look === 'cube') { k.slab(a, b, h + r * 0.7, r * 1.6, r * 1.6, r * 0.7, c[0]); k.slab(a, b, h, r * 1.6 + 0.6, r * 1.6 + 0.6, 2, c[1]); k.slab(a, b, h - 2, r * 1.6, r * 1.6, r * 0.7 - 2 + 1, c[0]); k.slab(a, b, h - r * 0.7 - 1 + 0, r, r, 2, c[1]); } else if (look === 'pear') for (const [f, y0, y1] of [[0.35, -1, -0.65], [0.65, -0.65, -0.25], [1, -0.25, 0.45], [0.75, 0.45, 0.8], [0.45, 0.8, 1]]) k.slab(a, b, h + hf(y1 * r), hf(f * r) * 2, hf(f * r) * 2, hf(y1 * r) - hf(y0 * r), c[y0 === -0.25 || y0 === 0.8 ? 0 : 1]); else for (let i = 0; i < 4; i++) k.disc(a, b, r * [0.45, 0.8, 0.8, 0.5][i], h - r + i * r / 2, h - r + (i + 1) * r / 2, c[i % 2]);
      const y = h - r - drop; for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.box(a + x * w * 0.8 - 0.2, b + z * w * 0.8 - 0.2, y, a + x * w * 0.8 + 0.2, b + z * w * 0.8 + 0.2, h - r * 0.6, 'trim', { thin: true });
      k.slab(a, b, y - 0.8, w * 2 + 1, w * 2 + 1, 1, 'wood'); for (const e of [-1, 1]) { k.box(a - w - 0.5, b + e * w, y - 0.8, a + w + 0.5, b + e * (w + 0.5), y + 0.4, 'wood'); k.box(a + e * w, b - w, y - 0.8, a + e * (w + 0.5), b + w, y + 0.4, 'wood'); } if (s.chance(0.6)) for (const e of [-1, 1]) k.deco(a + e * (w + 0.6), b - 0.8, y - 3, a + e * (w + 1.8), b + 0.8, y - 1, 'stone');
      if (m === spring && h + r + 1.5 < 23) s.pad(a, b, h + r + 0.7, 13, 4);
      if (tie && last) { const [x, z, v] = last; for (let i = 1; i < 4; i++) { const t = i / 4; k.slab(hf(mix(x, a, t)), hf(mix(z, b, t)), hf(mix(v, y, t) - sin(t * 3.14) * 2), 3, 3, 0.8, 'wood'); } } last = [a, b, y];
    });
  });

  // Great rings turned across one another
  A('float', 'Gyroscope', { tags: ['air', 'hoop', 'climb'] }, s => {
    const k = kit(s), order = s.pick([['h', 'a', 'b'], ['a', 'h', 'b'], ['b', 'h', 'a'], ['a', 'b'], ['h', 'a'], ['h', 'b']]), t = s.pick([2, 2.5, 3]), core = s.pick(['hoop', 'cube', 'ball', 'plate']), gap = s.chance(0.5) ? s.num(0.3, 0.7) : 0, mats = s.pick([['accent', 'top', 'alt'], ['body', 'accent', 'top'], ['stone', 'alt', 'accent'], ['alt', 'dark', 'accent']]);
    order.forEach((ax, i) => { const R = [16.5, 12, 7.5][i] - (t - 2), q = s.r() * TAU, w = 1.2 + 0.4 * (2 - i); k.ring(ax, 23, ax === 'h' ? 23 : 5, (ax === 'h' ? 5 : 23) - w, (ax === 'h' ? 5 : 23) + w, R, t, mats[i], { q: t, cut: gap ? a => abs(Math.atan2(sin(a - q), cos(a - q))) < gap : null }); });
    const n = order.length; if (core === 'hoop') { k.hoop(23, 23, 5, s.pick(['a', 'b']), n > 2 ? 3 : 4); k.slab(23, 23, n > 2 ? -1 : -3, 5, 5, 1, 'top'); } if (core === 'cube') { k.cube(23, 23, 4.5, 6, 'body'); k.slab(23, 23, 8.5, 7, 7, 1, 'top'); } if (core === 'ball') k.ball(23, 23, 5, n > 2 ? 4 : 5, ['accent', 'glow', 'top'], 3); if (core === 'plate') { k.slab(23, 23, 3, 9, 9, 1, 'top'); s.pad(23, 23, 3.4, 18, 4); }
    k.box(21.8, 21.8, 21, 24.2, 24.2, 24, 'trim'); k.box(21.8, 21.8, -14, 24.2, 24.2, -11, 'trim');
  });

  // Two funnels, neck to neck. Fall in the top, come out fast
  A('float', 'Hourglass', { tags: ['drop', 'air', 'hoop'] }, s => {
    const k = kit(s), kind = s.pick(['glass', 'glass', 'funnel', 'horn']), S = hf(s.num(12, 17)), bend = s.num(0.95, 1.9), neck = 4.6 - s.hard, n = s.int(3, 6), c1 = s.pick(['alt', 'glass', 'top']), c2 = s.pick(['body', 'accent', 'stone']);
    const frame = (ax, u, v, w0, w1, r, t, m) => { k.on(ax, u - r - t, v - r - t, w0, u + r + t, v - r, w1, m); k.on(ax, u - r - t, v + r, w0, u + r + t, v + r + t, w1, m); k.on(ax, u - r - t, v - r, w0, u - r, v + r, w1, m); k.on(ax, u + r, v - r, w0, u + r + t, v + r, w1, m); };
    if (kind === 'horn') { const len = 6.5, d = s.pick([1, -1]); for (let m = 0; m < n + 1; m++) { const r = hf(neck + (12 - neck) * (m / n) ** 1.6), w = 23 + d * (m * len - n * len / 2); frame('a', 23, 5, w - len / 2, w + len / 2, r, 2, m % 2 ? c2 : c1 === 'glass' ? 'alt' : c1); } k.hoop(23 - d * n * len / 2, 23, 5, 'a', neck - 1); s.wind(8, 18.5, 1, 38, 27.5, 9, [-d * 20, 0, 2]); }
    else { const top = kind === 'glass' ? 4 : -4, H = (20 - top) / n; for (let m = 0; m <= n; m++) { const r = hf(neck + (S - 2.5 - neck) * (m / n) ** bend), h = hf(top + m * H); if (h < 21) frame('h', 23, 23, h - 1.5, h + 1, r, 2.5, m % 2 ? c2 : c1); if (kind === 'glass' && m) { const g = hf(top - m * 14 / n); frame('h', 23, 23, g - 1, g + 1.2, r, 2.5, m % 2 ? c2 : c1); } } k.hoop(23, 23, top, 'h', neck - 1); if (kind === 'glass') { const p = S + 0.5; for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.box(23 + x * p - 1, 23 + y * p - 1, -12, 23 + x * p + 1, 23 + y * p + 1, 21, 'wood'); k.box(23 - p - 2, 23 - p - 2, -14, 23 + p + 2, 23 + p + 2, -12, 'wood'); k.slab(23, 23, -10, 12, 12, 2, 'accent'); k.slab(23, 23, -8.5, 6, 6, 1.5, 'accent'); k.deco(22.6, 22.6, -8, 23.4, 23.4, 2, 'accent'); } else { k.hoop(23, 23, -10, 'h', 4); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (s.chance(0.7)) k.slab(23 + x * 14, 23 + y * 14, s.int(-10, 2), 7, 7, 3, 'top'); } }
  });

  // Clockwork with the clock gone
  A('float', 'Drifting gears', { tags: ['climb', 'gap'] }, s => {
    const k = kit(s), kind = s.pick(['train', 'stack', 'upright']), C = s.pick([['accent', 'alt', 'body'], ['stone', 'accent', 'trim'], ['alt', 'top', 'accent']]), q = 2;
    const gear = (ax, u, v, w, r, t, m, hub) => { const n = r + 1, spoke = s.pick([0, 1, 1]), teeth = s.pick([6, 8]); k.bits(ax, u - n * q, v - n * q, w - t / 2, w + t / 2, q, n * 2, n * 2, (x, y) => { const X = x + 0.5 - n, Y = y + 0.5 - n, d = hypot(X, Y), th = Math.atan2(Y, X); if (d < 1.3) return hub; if (d < r - 0.1) return !spoke || r < 4 || d > r - 1.9 || abs(X) < 1 || abs(Y) < 1; return d < r + 1 && cos(th * teeth) > 0.2; }, m); };
    if (kind === 'train') { let h = s.int(-9, -4); const up = s.int(5, 8); [[12, 13, 5], [32, 17, 5], [19, 35, s.int(4, 5)]].forEach(([a, b, r], i) => { gear('h', a, b, h, r, 2, C[i], 'trim'); k.box(a - 1, b - 1, h - s.int(3, 6), a + 1, b + 1, h + s.int(3, 7), 'trim', { thin: true }); h += up; }); if (s.chance(0.6)) gear('b', 38, 8, 40, 3, 2, C[1], 'dark'); }
    else if (kind === 'stack') { const n = 4; for (let m = 0; m < n; m++) gear('h', 23 + [0, 8, -7, 3][m], 23 + [0, 5, 6, -8][m], -9 + m * 8, [6, 4, 5, 4][(m + (S => S)(0)) % 4], 2, C[m % 3], 'trim'); k.box(22, 22, -13, 24, 24, 22, 'trim', { thin: true }); }
    else { const r = s.int(5, 7), ax = s.pick(['a', 'b']); gear(ax, 23, 5, 23, r, 4, C[0], 'dark'); const r2 = 9 - r; gear(ax, 23 + (r + r2) * 2 * 0.62, 5 + (r + r2) * 2 * 0.5, 23, max(3, r2), 3, C[1], 'dark'); gear('h', 23, 23, -11, 4, 2, C[2], 'trim'); k.on(ax, 21.8, 3.8, 14, 24.2, 6.2, 32, 'trim'); for (const e of [15, 31]) k.on(ax, 20, 2, e - 2, 26, 3.8, e + 2, 'top'); }
  });

  // Every one a different little face, eight bits high
  A('float', 'Pixel sprite', { tags: ['wall', 'climb', 'hoop'] }, s => {
    const k = kit(s), ax = s.pick(['a', 'b', 'h']), half = s.int(4, 5), nu = half * 2 + s.pick([0, 1]), nv = s.int(8, 10), q = min(44 / nu, (ax === 'h' ? 44 : 36) / nv, 4), g = [], th = s.int(3, 6), fill = s.num(0.5, 0.68), skin = s.pick(['accent', 'alt', 'top', 'body']), ink = s.pick(['body', 'dark', 'accent', 'white']);
    for (let y = 0; y < nv; y++) for (let x = 0; x < ceil(nu / 2); x++) { const edge = x / (nu / 2), row = y / (nv - 1), core = (1 - edge) < 0.12 || (row > 0.3 && row < 0.8 && edge > 0.45); g[y * nu + x] = g[y * nu + nu - 1 - x] = core || s.chance(row < 0.2 ? 0.45 : fill * (0.7 + 0.6 * edge)) ? (s.chance(0.2) ? ink : skin) : 0; }
    for (let y = 1; y < nv - 1; y++) for (let x = 0; x < nu; x++) { const i = y * nu + x; if (g[i] && !(g[i - 1] && x) && !(g[i + 1] && x < nu - 1) && !g[i - nu] && !g[i + nu]) g[i] = 0; } // no crumbs
    const ey = round(nv * 0.6), ex = floor(nu / 2) - 2; for (const x of [ex, nu - 1 - ex]) for (let y = 0; y < 2; y++) g[(ey - y) * nu + x] = 0; // eyes
    const u0 = 23 - nu * q / 2, v0 = ax === 'h' ? 23 - nv * q / 2 : 5 - nv * q / 2, w = ax === 'h' ? 5 : 23; k.bits(ax, u0, v0, w - th / 2, w + th / 2, q, nu, nv, (x, y) => g[y * nu + x], skin);
    for (const x of [ex, nu - 1 - ex]) { const u = u0 + x * q, v = v0 + (ey - 1) * q; k.on(ax, u + 0.2, v + 0.2, w - th / 2 + 0.6, u + q - 0.2, v + 2 * q - 0.2, w + th / 2 - 0.6, 'glow', { deco: true }); }
    if (ax !== 'h') for (let n = s.int(2, 4); n--;) { const e = s.pick([-1, 1]), u = s.num(8, 38), y = s.int(-10, 12), o = w + e * s.int(8, 13); ax === 'a' ? k.slab(o, u, y, 6, 6, 1.5, 'top') : k.slab(u, o, y, 6, 6, 1.5, 'top'); }
  });

  // Four-block pieces falling into place
  A('float', 'Block rain', { tags: ['gap', 'climb'] }, s => {
    const k = kit(s), SH = [[[1, 1, 1, 1]], [[1, 1], [1, 1]], [[1, 1, 1], [0, 1, 0]], [[1, 1, 0], [0, 1, 1]], [[0, 1, 1], [1, 1, 0]], [[1, 1, 1], [1, 0, 0]], [[1, 1, 1], [0, 0, 1]]], M = ['top', 'accent', 'alt', 'body', 'leaf', 'stone', 'accent'], kind = s.pick(['well', 'loose', 'flat']), q = kind === 'well' ? 4 : s.pick([4, 5]);
    const piece = (ax, u, v, w, i, r) => { let g = SH[i]; for (; r--;) g = g[0].map((_, x) => g.map(row => row[x]).reverse()); k.bits(ax, u, v, w - q / 2, w + q / 2, q, g[0].length, g.length, (x, y) => !!g[y][x], M[i]); };
    if (kind === 'well') { const ax = s.pick(['a', 'b']), nu = 9, u0 = 23 - nu * q / 2, H = []; for (let x = 0; x < nu; x++) H.push(s.int(1, 3)); const hole = s.int(1, nu - 3); H[hole] = H[hole + 1] = 0; k.bits(ax, u0, -13, 23 - q / 2, 23 + q / 2, q, nu, 4, (x, y) => y < H[x] && M[(x * 7 + y * 3) % 5], 'body'); for (const e of [0, 1]) k.on(ax, u0 - 1.5 + e * (nu * q + 1.5), -14, 22, u0 + e * (nu * q + 1.5), 20, 24, 'trim'); const n = s.int(3, 4); for (let m = 0; m < n; m++) piece(ax, u0 + s.int(0, nu - 4) * q, 0 + m * 7 + s.int(0, 1), 23 + s.pick([0, 0, 6, -6]), s.int(0, 6), s.int(0, 3)); }
    else { const n = s.int(6, 9), turn = s.r() * TAU; for (let m = 0; m < n; m++) { const t = turn + m * 2.4, r = 4 + 12 * sqrt((m + 0.5) / n), a = 23 + cos(t) * r, b = 23 + sin(t) * r, h = -11 + m * 29 / n; const ax = kind === 'flat' ? 'h' : s.pick(['a', 'b', 'h']); if (ax === 'h') piece('h', lim(hf(a) - q, 1, 44 - 3 * q), lim(hf(b) - q, 1, 44 - 3 * q), h, s.int(0, 6), s.int(0, 1)); else piece(ax, lim(hf(ax === 'a' ? b : a) - q, 1, 44 - 3 * q), hf(h) - 2, lim(ax === 'a' ? a : b, 4, 42), s.int(0, 6), s.int(0, 3)); } }
  });

  // A row of standing slabs, half of it already falling
  A('float', 'Domino run', { tags: ['wall', 'flow'], skill: 2 }, s => {
    const k = kit(s), kind = s.pick(['arc', 'ess', 'coil', 'fallen']), n = s.int(9, 13), w = s.int(6, 8), g = s.pick([['white', 'dark'], ['dark', 'white'], ['stone', 'glow'], ['accent', 'white']]), kickers = s.chance(0.6), h0 = s.int(6, 10), h1 = s.int(8, 17), y0 = s.int(-10, -4), rise = s.num(-0.6, 1.1), q = s.r() * TAU, d = s.pick([1, -1]);
    for (let m = 0; m < n; m++) {
      const t = m / (n - 1), th = q + d * t * (kind === 'coil' ? 7.5 : 4), r = kind === 'coil' ? 18 - 9 * t : 17, a = kind === 'arc' || kind === 'coil' ? 23 + cos(th) * r : 4 + 38 * t, b = kind === 'arc' || kind === 'coil' ? 23 + sin(th) * r : kind === 'ess' ? 23 + sin(q + t * 5) * 11 : 23, T = 1.8, H = hf(mix(h0, h1, t)), y = hf(y0 + m * rise);
      const alongA = kind === 'arc' || kind === 'coil' ? abs(sin(th)) > 0.7 : kind === 'ess' ? abs(cos(q + t * 5) * 55) < 38 : true, W = w, c = kickers && m % 2 ? 'wall' : g[0];
      if (kind === 'fallen' && m > n / 2) { const i = m - n / 2; k.slab(hf(a) + 1, 23, y + 1.8 + (n - m) * 1.9, H * 0.8, W, 1.8, g[0]); k.deco(hf(a) - 1, 22, y + 1.8 + (n - m) * 1.9, hf(a) + 1, 24, y + 2 + (n - m) * 1.9, g[1]); continue; }
      if (alongA) { k.box(a - T / 2, b - W / 2, y, a + T / 2, b + W / 2, y + H, c); if (c !== 'wall') for (let i = s.int(1, 3); i--;) k.deco(a - T / 2 - 0.15, b + [0, -1.8, 1.8][i] - 0.7, y + H * [0.5, 0.25, 0.75][i] - 0.7, a + T / 2 + 0.15, b + [0, -1.8, 1.8][i] + 0.7, y + H * [0.5, 0.25, 0.75][i] + 0.7, g[1]); }
      else { k.box(a - W / 2, b - T / 2, y, a + W / 2, b + T / 2, y + H, c); if (c !== 'wall') for (let i = s.int(1, 3); i--;) k.deco(a + [0, -1.8, 1.8][i] - 0.7, b - T / 2 - 0.15, y + H * [0.5, 0.25, 0.75][i] - 0.7, a + [0, -1.8, 1.8][i] + 0.7, b + T / 2 + 0.15, y + H * [0.5, 0.25, 0.75][i] + 0.7, g[1]); }
      if (m === 0 || m === n - 1) k.slab(hf(a), hf(b), y, 9, 9, 1.5, 'top');
    }
  });

  // Bowls of water spilling into one another
  A('float', 'Overflow', { tags: ['rest', 'wind', 'easy'] }, s => {
    const k = kit(s), kind = s.pick(['fountain', 'chain', 'moon']), rim = s.pick(['stone', 'top', 'white', 'accent']), lift = s.chance(0.6);
    const bowl = (a, b, h, r, d) => { const w = 1.6; k.box(a - r, b - r, h - d, a + r, b - r + w, h, rim); k.box(a - r, b + r - w, h - d, a + r, b + r, h, rim); k.box(a - r, b - r + w, h - d, a - r + w, b + r - w, h, rim); k.box(a + r - w, b - r + w, h - d, a + r, b + r - w, h, rim); k.box(a - r + w, b - r + w, h - d, a + r - w, b + r - w, h - 0.7, 'glass'); k.slab(a, b, h - d, r * 1.3, r * 1.3, 1.5, 'body'); };
    const fall = (a, b, w, h0, h1, up) => { k.deco(a - w, b - w, h0, a + w, b + w, h1, 'glass'); if (up) s.wind(a - w - 1.5, b - w - 1.5, h0, a + w + 1.5, b + w + 1.5, h1 + 4, [0, 0, 16]); };
    if (kind === 'fountain') { const n = s.int(2, 4), up = s.num(7.5, 10.5); let r = hf(s.num(15, 19)); for (let m = 0; m < n; m++) { const h = hf(-9 + m * up); bowl(23, 23, h, r, 2); if (m < n - 1) k.box(21.5, 21.5, h - 0.7, 24.5, 24.5, h + 7.5, 'body'); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (m && s.chance(0.8)) k.deco(23 + x * (r + 0.7) - 0.7 - abs(y) * 1.5, 23 + y * (r + 0.7) - 0.7 - abs(x) * 1.5, h - 10, 23 + x * (r + 0.7) + 0.7 + abs(y) * 1.5, 23 + y * (r + 0.7) + 0.7 + abs(x) * 1.5, h - 0.3, 'glass'); r -= s.int(4, 6); } if (lift) fall(23, 23, 1.5, 13, 21, true); }
    else if (kind === 'chain') { const n = s.int(3, 4), d = s.pick([1, -1]), r = n > 3 ? 7 : 8; for (let m = 0; m < n; m++) { const a = 9 + m * 28 / (n - 1), b = 23 + (m % 2 ? 1 : -1) * d * 8, h = 15 - m * 24 / (n - 1); bowl(hf(a), b, hf(h), r, s.int(2, 4)); const f = m < n - 1 ? hf(h - 24 / (n - 1)) : -14, x = a + r - 0.5, y = b - (m % 2 ? 1 : -1) * d * 4; k.deco(x, y - 2, f, x + 1.6, y + 2, h - 0.3, 'glass'); if (lift && m === 0) s.wind(x - 1, y - 3.5, f, x + 5, y + 3.5, h + 5, [0, 0, 16]); if (s.chance(0.5)) k.slab(hf(a), b, h - 0.4, 3, 3, 0.5, 'leaf'); } }
    else { const r = s.int(10, 14); k.ball(23, 23, 2, 7, ['stone', 'body', 'stone', 'top'], 5); for (let m = 0; m < 4; m++) { const [x, y] = [[1, 0], [0, 1], [-1, 0], [0, -1]][m], h = [14, 8, 2, -5][m]; bowl(23 + x * r, 23 + y * r, h, 5.5, 2.5); k.deco(23 + x * (r + 4) - 1, 23 + y * (r + 4) - 1, -14, 23 + x * (r + 4) + 1, 23 + y * (r + 4) + 1, h - 2.5, 'glass'); } k.slab(23, 23, 10, 6, 6, 1.4, 'top'); if (lift) s.wind(20, 20, 10, 26, 26, 21, [0, 0, 16]); }
  });

  // Blue ramps hung where a long fall can turn into speed
  A('float', 'Catch ramp', { tags: ['flow', 'drop', 'air'] }, s => {
    const k = kit(s), kind = s.pick(['swoop', 'swoop', 'twin', 'valley']), W = s.int(8, 11), ends = s.pick(['kick', 'hoop', 'flat']), prop = s.pick(['cables', 'ribs', 'keel']);
    const swoop = (ax, p, q, h, d, drop, len) => { const Y = t => h - drop * (1 - (1 - t) ** 2.4), n = 6, P = [...Array(n + 1)].map((_, i) => [p + d * len * i / n, Y(i / n)]); for (let i = 0; i < n; i++) s.ramp(ax, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], q - W / 2, q + W / 2, 'slide'); for (let i = 0; i < n; i++) { const m = (P[i][0] + P[i + 1][0]) / 2, y = P[i + 1][1], l = len / n / 2; for (const e of [-1, 1]) { const x = q + e * (W / 2 + 0.6); if (prop === 'ribs') k.on(ax, x - 0.6, y - 3, m - 1, x + 0.6, y + 4, m + 1, 'body'); else k.on(ax, x - 0.6, y - 1.5, m - l, x + 0.6, y + 1 + (P[i][1] - y), m + l, i % 2 ? 'trim' : 'body'); } if (prop === 'cables' && i % 2 === 0) for (const e of [-1, 1]) k.on(ax, q + e * (W / 2 + 0.6) - 0.3, y, m - 0.3, q + e * (W / 2 + 0.6) + 0.3, 23, m + 0.3, 'trim', { thin: true }); if (prop === 'keel') k.on(ax, q - 1.5, y - 5, m - l, q + 1.5, y - 1.5, m + l, 'body'); } return P[n]; };
    const finish = (ax, p, q, h, d) => { const dir = ax === 'a' ? [d, 0] : [0, d], l = 46 - 0, room = d > 0 ? l - p : p; if (ends === 'kick' && room > 10) k.kick(ax === 'a' ? p : q, ax === 'a' ? q : p, h, dir, W, 18, 32); else k.on(ax, q - W / 2, h - 1, p, q + W / 2, h, p + d * min(6, room), 'top'); if (ends !== 'flat') k.hoop(ax === 'a' ? p + d * min(room - 1, 9) : q, ax === 'a' ? q : p + d * min(room - 1, 9), h + 4 + (ends === 'kick' ? 5 : 0), ends === 'kick' ? 'h' : ax, ends === 'kick' ? 4.5 : 3.4); };
    const D = s.pick([1, -1]);
    if (kind === 'swoop') { const [p, y] = swoop('a', D > 0 ? 3 : 43, 23, 22, D, 28, 30); finish('a', p, 23, y, D); for (let m = s.int(1, 3); m--;) k.slab(s.int(8, 38), 23 + s.pick([-14, 14]), s.int(-8, 12), 8, 8, 2, 'top'); }
    else if (kind === 'twin') { const [p, y] = swoop('a', D > 0 ? 3 : 43, 12, 22, D, 18, 26); k.on('a', 12 - W / 2, y - 1, p, 12 + W / 2, y, p + D * 6, 'top'); const [p2, y2] = swoop('a', D > 0 ? 43 : 3, 33, 12, -D, 22, 28); finish('a', p2, 33, y2, -D); k.box(20, 18, 2, 26, 26, 4, 'accent'); }
    else { const h = -10; for (const e of [-1, 1]) { const [p, y] = swoop('a', 23 + e * 21, 23, 18, -e, 27, 17); k.box(p, 23 - W / 2, y - 1, 23, 23 + W / 2, y, 'slide'); k.box(23 + e * 21, 23 - W / 2 - 2, 17, 23 + e * 23, 23 + W / 2 + 2, 18, 'top'); } k.hoop(23, 23, 3, 'a', 4.5); k.hoop(23, 23, h + 6, 'a', 3.4); }
  });

  // Streams of moving air boxed in by frames
  A('float', 'Slipstream', { tags: ['wind', 'hoop', 'flow'] }, s => {
    const k = kit(s), kind = s.pick(['bend', 'zed', 'loop', 'climb']), r = 4.5, look = s.pick(['frames', 'rails', 'glass']), v = 20 + s.int(0, 6), c = s.pick(['accent', 'body', 'alt']);
    const P = kind === 'bend' ? [[3, 10, 10], [36, 10, 10], [36, 43, 10]] : kind === 'zed' ? [[3, 9, 14], [37, 9, 14], [37, 37, 6], [3, 37, 6]] : kind === 'loop' ? [[8, 8, 12], [38, 8, 8], [38, 38, 4], [8, 38, 0], [8, 14, -4]] : [[3, 23, -7], [23, 23, -7], [23, 23, 14], [43, 23, 14]];
    const K = [s.num(0.7, 1), s.num(0.7, 1), s.num(0.6, 1.1)]; for (const p of P) { p[0] = hf(23 + (p[0] - 23) * K[0]); p[1] = hf(23 + (p[1] - 23) * K[1]); p[2] = hf(p[2] * K[2]); }
    for (let i = 0; i < P.length - 1; i++) {
      const [a0, b0, h0] = P[i], [a1, b1, h1] = P[i + 1], ax = abs(a1 - a0) > 1 ? 'a' : abs(b1 - b0) > 1 ? 'b' : 'h', d = sign(ax === 'a' ? a1 - a0 : ax === 'b' ? b1 - b0 : h1 - h0), hh = min(h0, h1), last = i === P.length - 2;
      const lo = [min(a0, a1) - r, min(b0, b1) - r, hh - r + 0.5], hi = [max(a0, a1) + r, max(b0, b1) + r, max(h0, h1) + r]; if (ax !== 'h') { const x = ax === 'a' ? 0 : 1; if (!last) d > 0 ? hi[x] -= r * 2 : lo[x] += r * 2; }
      s.wind(...lo, ...hi, ax === 'a' ? [d * v, 0, 2 + (h1 - h0) * 0.2] : ax === 'b' ? [0, d * v, 2 + (h1 - h0) * 0.2] : [0, 0, d * 17]);
      const n = ax === 'h' ? 2 : 3; for (let m = 0; m < n; m++) { const t = (m + 0.6) / (n + 0.2), a = hf(mix(a0, a1, t)), b = hf(mix(b0, b1, t)), h = hf(mix(h0, h1, t)), [u, y, w] = ax === 'a' ? [b, h, a] : ax === 'b' ? [a, h, b] : [a, b, h], o = r + 0.6, z = o + 1.6, e = 0.9; if (look === 'frames' || m === 0) { k.on(ax, u - z, y - z, w - e, u + z, y - o, w + e, c); k.on(ax, u - z, y + o, w - e, u + z, y + z, w + e, c); k.on(ax, u - z, y - o, w - e, u - o, y + o, w + e, c); k.on(ax, u + o, y - o, w - e, u + z, y + o, w + e, c); } if (m === 1) k.hoop(a, b, h, ax, 3.4); }
      if (look === 'rails' && ax !== 'h') { const w0 = ax === 'a' ? min(a0, a1) : min(b0, b1), w1 = ax === 'a' ? max(a0, a1) : max(b0, b1), u = ax === 'a' ? b0 : a0; for (const e of [-1, 1]) k.on(ax, u + e * (r + 1.2) - 0.8, hh - r - 1.6, w0, u + e * (r + 1.2) + 0.8, hh - r - 0.4, w1, 'trim'); }
      if (look === 'glass' && ax !== 'h') { const w0 = (ax === 'a' ? min(a0, a1) : min(b0, b1)) + 6, w1 = (ax === 'a' ? max(a0, a1) : max(b0, b1)) - 6, u = ax === 'a' ? b0 : a0; k.on(ax, u - r, hh - r - 1.4, w0, u + r, hh - r - 0.4, w1, 'glass'); }
      if (last) k.slab(lim(a1, 5, 41), lim(b1, 5, 41), h1 - r - 2, 9, 9, 1.5, 'top');
    }
    const [a, b, h] = P[0]; k.slab(lim(a, 4, 42), b, h - r - 2, 8, 9, 1.5, 'top');
  });

  // A slow whirl of blocks round a bright middle
  A('float', 'Galaxy', { tags: ['gap', 'easy', 'flow'] }, s => {
    const k = kit(s), arms = s.int(2, 4), n = s.int(5, 7), d = s.pick([1, -1]), wind = s.num(1.6, 3.4), q = s.r() * TAU, lie = s.pick(['flat', 'cone', 'tilt', 'warp']), look = s.pick(['slab', 'cube', 'pile']), z = s.num(5, 10), core = s.pick(['ball', 'hole', 'tower']);
    if (core === 'ball') k.ball(23, 23, 5, 4.5, ['accent', 'glow', 'top'], 3); if (core === 'hole') { k.ring('h', 23, 23, 4, 6, 4.2, 2.5, 'dark', { q: 2.5 }); k.hoop(23, 23, 5, 'h', 3); } if (core === 'tower') { k.slab(23, 23, 16, 5, 5, 26, 'body'); k.slab(23, 23, 17, 8, 8, 1, 'top'); }
    for (let c = 0; c < arms; c++) for (let m = 0; m < n; m++) { const t = (m + 1) / n, r = 6 + 14 * t, th = q + c * TAU / arms + d * wind * t, a = 23 + cos(th) * r, b = 23 + sin(th) * r, h = hf(4 + (lie === 'cone' ? (0.5 - t) * z * 1.6 : lie === 'tilt' ? cos(th - q) * t * z : lie === 'warp' ? sin(th * 2) * t * z * 0.8 : s.num(-1, 1))), w = hf(7.5 - 4 * t - s.hard * 0.5), mt = [m % 2 ? 'top' : 'alt', 'top', 'accent', 'body'][c % 2 ? 0 : m === n - 1 ? 2 : 1]; if (look === 'cube') k.slab(hf(a), hf(b), h, w, w, w * 0.8, mt); else k.slab(hf(a), hf(b), h, w, w, 1, mt); if (look === 'pile' && m < n - 2) k.slab(hf(a), hf(b), h - 1, w - 2, w - 2, s.int(1, 4), 'body'); if (m % 2) { const u = th + 0.35 * d; k.cube(hf(23 + cos(u) * r), hf(23 + sin(u) * r), h + s.int(-1, 2), 1, 'glow', { deco: true }); } }
  });

  // Modules, trusses and dark panels
  A('float', 'Orbital station', { tags: ['climb', 'hoop'] }, s => {
    const k = kit(s), kind = s.pick(['truss', 'wheel', 'cluster']), skin = s.pick(['white', 'white', 'stone', 'alt']), y = 4;
    const pod = (ax, u, v, w0, w1, r, m = skin) => { k.on(ax, u - r, v - r * 0.6, w0, u + r, v + r * 0.6, w1, m); k.on(ax, u - r * 0.6, v - r, w0, u + r * 0.6, v + r, w1, m); }, wing = (a0, b0, a1, b1, h) => { k.box(a0, b0, h - 0.4, a1, b1, h, 'dark'); for (let i = 1; i < 4; i++) { const t = i / 4; abs(a1 - a0) > abs(b1 - b0) ? k.deco(mix(a0, a1, t) - 0.2, b0, h, mix(a0, a1, t) + 0.2, b1, h + 0.12, 'glass') : k.deco(a0, mix(b0, b1, t) - 0.2, h, a1, mix(b0, b1, t) + 0.2, h + 0.12, 'glass'); } };
    if (kind === 'truss') { k.box(2, 22, y - 1, 44, 24, y + 1, 'trim'); const n = s.int(2, 3); for (let m = 0; m < n; m++) { const a = 7 + m * 32 / (n - 1), l = s.int(12, 16), w = s.int(6, 9); for (const e of [-1, 1]) if (s.chance(0.85)) wing(a - w / 2, 23 + e * 4, a + w / 2, 23 + e * (4 + l), y + s.pick([0, 0, 3])); k.box(a - 0.6, 14, y - 0.5, a + 0.6, 32, y + 0.4, 'trim'); } const l = s.int(6, 9); pod('b', 23, y, 23 - l, 23 + l, 3); pod('h', 23, 23, y, y + s.int(8, 13), 2.5, 'accent'); k.hoop(23, 23 + l + 2, y, 'b', 3); }
    else if (kind === 'wheel') { const ax = s.pick(['h', 'h', 'a']), R = 14; k.ring(ax, 23, ax === 'h' ? 23 : 5, (ax === 'h' ? 5 : 23) - 2, (ax === 'h' ? 5 : 23) + 2, R, 4, skin, { q: 4 }); const v = ax === 'h' ? 23 : 5, w = ax === 'h' ? 5 : 23; k.on(ax, 23 - R, v - 1, w - 1, 23 + R, v + 1, w + 1, 'trim'); k.on(ax, 22, v - R, w - 1.1, 24, v + R, w + 1.1, 'trim'); pod(ax, 23, v, w - s.int(5, 9), w + s.int(5, 9), 3.4, 'accent'); for (let i = 0; i < 8; i++) { const t = i * TAU / 8 + 0.4; k.on(ax, 23 + cos(t) * 16 - 0.8, v + sin(t) * 16 - 0.8, w + 2, 23 + cos(t) * 16 + 0.8, v + sin(t) * 16 + 0.8, w + 2.3, 'glow', { deco: true }); } k.hoop(ax === 'a' ? 23 : 23 + 8, 23 + 8, ax === 'h' ? 5 : 11, ax, 3); }
    else { const N = s.int(4, 6); let [a, b, h] = [23, 23, 4]; pod('a', 23, 4, 16, 30, 4); for (let m = 0; m < N; m++) { const ax = ['b', 'h', 'a', 'b', 'h', 'a'][m], e = m % 2 ? -1 : 1, l = s.int(9, 13), r = s.pick([2.5, 3, 3.5]); if (ax === 'h') pod('h', 23 + e * 5, 23, 4, 4 + e * l, r, 'accent'); else if (ax === 'b') pod('b', 23 + (m ? 5 : -4), 4, 23, 23 + e * l * 1.4, r); else pod('a', 23, 4 + (m > 3 ? 5 : 0), 23, 23 + e * l * 1.6, r, 'body'); } wing(3, 34, 20, 41, 10); wing(27, 5, 43, 12, 0); k.box(11, 24, 8.6, 12.5, 40, 9.6, 'trim'); k.box(34, 7, -1.4, 35.5, 24, -0.4, 'trim'); k.hoop(23, 39, 4, 'b', 3.2); }
    const a = s.int(8, 14), b = s.int(8, 14); k.slab(a, b, y + 8, 7, 7, 1, skin); k.slab(a, b, y + 9.4, 4, 4, 1.4, 'dark'); k.box(a - 0.5, b - 0.5, y, a + 0.5, b + 0.5, y + 7, 'trim', { thin: true });
  });

  // Kites with block tails to climb
  A('float', 'Kites', { tags: ['wall', 'gap'] }, s => {
    const k = kit(s), kind = s.pick(['diamond', 'box', 'dragon', 'pair']), C = s.pick([['accent', 'white'], ['alt', 'accent'], ['top', 'body'], ['leaf', 'accent']]), d = s.pick([1, -1]);
    const tail = (a, b, h, n, da, wob) => { for (let m = 0; m < n; m++) { const w = m % 2 ? 4 : 5.5; k.slab(hf(a + da * m), hf(b + sin(m * 0.9) * wob), hf(h - m * 2.4), w, m % 2 ? 5.5 : 4, 1.2, m % 2 ? C[0] : 'top'); } }, sheet = (ax, u, v, w, n, q) => k.bits(ax, u - (n + 0.5) * q, v - (n + 0.5) * q, w - 0.8, w + 0.8, q, n * 2 + 1, n * 2 + 1, (x, y) => { const X = abs(x - n), Y = y - n, e = Y > 0 ? X + Y * 1.6 <= n : X * 1 + abs(Y) <= n; return e && (X === 0 || Y === 0 ? 'wall' : (x > n) === (Y > 0) ? C[0] : C[1]); }, C[0]);
    if (kind === 'diamond' || kind === 'pair') { const n = kind === 'pair' ? 3 : s.int(3, 4), q = s.pick([2.5, 2.75, 3]); sheet('a', kind === 'pair' ? s.int(12, 14) : s.int(18, 28), s.int(8, 11), d > 0 ? s.int(32, 38) : s.int(8, 14), n, q); if (kind === 'pair') { sheet('a', 34, 6, d > 0 ? 30 : 16, n, q); tail(d > 0 ? 28 : 18, 34, -4, 4, -d * 5, 3); } tail(d > 0 ? 32 : 14, kind === 'pair' ? 12 : 23, kind === 'pair' ? 0 : 3, kind === 'pair' ? 6 : 7, -d * 4, 5); k.slab(d > 0 ? 40 : 6, kind === 'pair' ? 12 : 23, 12, 6, 8, 1.2, 'top'); }
    else if (kind === 'box') { const r = s.int(6, 8), gap = s.int(5, 9), l = s.int(6, 9), y = 9; for (const w of [23 - gap / 2 - l, 23 + gap / 2]) for (const e of [0, 1]) { k.box(w, 23 - r + e * (2 * r - 1), y - r, w + l, 23 - r + 1 + e * (2 * r - 1), y + r, e ? 'wall' : C[0]); k.box(w, 23 - r + 1, y - r + e * (2 * r - 1), w + l, 23 + r - 1, y - r + 1 + e * (2 * r - 1), e ? 'top' : C[1]); } for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.box(23 - gap / 2, 23 + x * (r - 0.5) - 0.5, y + z * (r - 0.5) - 0.5, 23 + gap / 2, 23 + x * (r - 0.5) + 0.5, y + z * (r - 0.5) + 0.5, 'wood'); k.hoop(23, 23, y, 'a', min(4.2, r - 2)); tail(23 - gap / 2 - l - 3, 23, 1, 4, -3, 2); tail(23 + gap / 2 + l + 3, 23, 0, 4, 3, 4); }
    else { const n = s.int(6, 10), q = s.r() * 6; for (let m = 0; m < n; m++) { const t = m / (n - 1), a = 40 - 34 * t, b = 23 + sin(q + t * 5) * 9, h = 12 - 14 * t + sin(q * 2 + t * 6) * 4, r = 5 - 2.6 * t; k.box(a - 0.7, b - r, h - r, a + 0.7, b + r, h + r, m % 2 ? C[0] : 'wall'); k.box(a - 1.6, b - r - 1.5, h - 0.6, a + 1.6, b + r + 1.5, h + 0.6, 'wood'); k.slab(a, b, h + r + 0.8, 3.5, r * 1.4, 0.8, 'top'); } }
  });
}
