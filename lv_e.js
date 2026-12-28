// Rails and moving things: their blocks, the Rails category, and four levels with belts, trains, lifts and ceilings in them.
(() => {
  const { add } = Kit, sin = Math.sin, cos = Math.cos, PI = Math.PI, ease = t => t * t * (3 - 2 * t), R = 'Rails', M = 'Moving';
  // Every rail starts just over the end of a floor, so running straight on puts you on it, and lets go of you over the next floor
  const on = S => { S.k(0, 18, 7); S.way(5, 0, 0); S.way(12, 0, 0); for (const e of [-1, 1]) S.deco(15, e * 2.4 - 0.3, 0, 18, e * 2.4 + 0.3, 1.6, 'glow'); };

  add('rail', 'Rail', R, 'Run onto it and ride. Hold slide to go faster downhill', { L: ['Length', 60, 300, 10, 160], D: ['Drop', 0, 120, 2, 36], x: ['Bends', 0, 40, 1, 14], n: ['How many bends', 1, 6, 1, 2], y: ['Bumps', 0, 12, 1, 0], v: ['Pull to this speed, 0 for none', 0, 70, 5, 30] }, (S, p) => {
    on(S); const N = Math.max(6, Math.round(p.L / 14)), P = [[13, 0, 0.15], [20, 0, 0.15]], f = t => [20 + p.L * t, p.x * sin(t * PI * p.n) * Math.min(1, t * 4, (1 - t) * 4), 0.15 - (p.D - 1) * ease(t) + p.y * sin(t * PI * 2 * p.n) * Math.min(1, t * 5, (1 - t) * 5)];
    for (let q = 1; q <= N; q++) P.push(f(q / N)); P.push([28 + p.L, 0, 1.15 - p.D]); S.rail(P, { pow: p.v }); S.end(20 + p.L, 28, -p.D, 9);
  });
  add('hopper', 'Rail to rail', R, 'Each one ends beside the next. Jump, and push sideways', { n: ['Rails', 2, 10, 1, 4], L: ['Length of each', 40, 120, 5, 66], z: ['How far apart', 4, 9, 0.5, 6.5], r: ['Drop each time', 1, 14, 1, 5] }, (S, p) => {
    on(S); let a = 13, b = 0, h = 0.15; for (let q = 0; q < p.n; q++) { const last = q === p.n - 1, e = a + p.L, end = h - p.r * 0.5; S.rail([[a, b, h], [a + 6, b, h - 0.1], [a + p.L * 0.5, b, h - p.r * 0.35], [e, b, end], [e + (last ? 6 : 16), b, last ? end : end + 0.3]], { side: q > 0, pow: q ? 0 : 32 }); if (q) for (let k = 1; k < 5; k++) S.way(a + 18 + (p.L - 18) * k / 4, b, h - p.r * 0.5 * k / 4);
      if (last) { a = e; h = end; break; } a = e - 6; b += (q & 1 ? -1 : 1) * p.z; h = end - p.r * 0.5; }
    S.end(a, 28, h - 1, 9, b);
  });
  add('skips', 'Broken rail', R, 'The rail stops and starts again further on. Its ends throw you, and a jump throws you further', { n: ['Gaps', 1, 6, 1, 3], g: ['Gap', 8, 40, 2, 18], L: ['Length of each', 40, 110, 5, 60], r: ['Drop each time', 4, 20, 1, 9] }, (S, p) => {
    on(S); let a = 13, h = 0.15; for (let q = 0; q <= p.n; q++) { const last = q === p.n, y = h - p.r; S.rail([[a, 0, h], [a + 6, 0, h - 0.2], [a + p.L * 0.6, 0, y], [a + p.L - 8, 0, y], [a + p.L, 0, y + (last ? 0 : 1.8)]], { pow: q ? 0 : 34 }); a += p.L; h = y; if (last) break; a += p.g; h -= 1.5; }
    S.end(a - 6, 30, h - 1, 9);
  });
  add('yard', 'Rail yard', R, 'Rails side by side with crates standing on them. Keep changing to a clear one', { n: ['Rails', 3, 6, 1, 4], c: ['Rows of crates', 2, 10, 1, 4], g: ['Between rows', 40, 90, 5, 60], D: ['Drop', 0, 80, 2, 24] }, (S, p) => {
    const z = 6, W = (p.n - 1) * z / 2, L = 50 + p.c * p.g, y = a => 0.15 - (p.D - 1) * Math.max(0, Math.min(1, (a - 20) / L)), at = k => k * z - W; S.k(0, 18, W + 5); S.way(5, 0, 0); let free = p.n >> 1; S.way(12, at(free), 0);
    for (let k = 0; k < p.n; k++) S.rail([[13, at(k), 0.15], [20, at(k), 0.15], [20 + L * 0.33, at(k), y(20 + L * 0.33)], [20 + L * 0.66, at(k), y(20 + L * 0.66)], [20 + L, at(k), y(20 + L)], [26 + L, at(k), y(20 + L)]], { side: true });
    for (let q = 0; q < p.c; q++) { const a = 20 + p.g * (q + 0.75), to = Math.max(0, Math.min(p.n - 1, free + S.pick(free === 0 ? [1] : free === p.n - 1 ? [-1] : [-1, 1]))), two = p.n > 3 && S.chance(0.5) ? to + (to > free ? 1 : -1) : -1; S.way(a - p.g * 0.45, at(free), y(a - p.g * 0.45)); S.way(a - p.g * 0.2, at(to), y(a - p.g * 0.2));
      for (let k = 0; k < p.n; k++) if (k !== to && k !== two) { const h = y(a); S.box(a, at(k) - 2.2, h - 1.4, a + 5, at(k) + 2.2, h + 4, S.pick(['accent', 'leaf', 'body'])); S.deco(a - 0.2, at(k) - 2.2, h + 1.6, a, at(k) + 2.2, h + 2.8, 'glow'); } S.way(a + 4, at(to), y(a + 4)); free = to; }
    S.way(16 + L, at(free), y(16 + L)); S.end(20 + L, 28, -p.D, W + 5);
  });
  add('limbo', 'Hop and duck', R, 'Jump the low ones, hold slide under the high ones', { n: ['How many', 2, 10, 1, 4], g: ['Between them', 36, 90, 2, 56], D: ['Drop', 0, 80, 2, 22] }, (S, p) => {
    on(S); const L = 30 + p.n * p.g, y = a => 0.15 - (p.D - 1) * ease(Math.max(0, Math.min(1, (a - 20) / L))), P = [[13, 0, 0.15], [20, 0, 0.15]]; for (let q = 1; q <= p.n * 2; q++) P.push([20 + L * q / p.n / 2, 0, y(20 + L * q / p.n / 2)]); P.push([27 + L, 0, 1.15 - p.D]); S.rail(P, { pow: 28 });
    for (let q = 0; q < p.n; q++) { const a = 20 + p.g * (q + 0.8), h = y(a); if (q & 1) { S.box(a, -4, h + 1.2, a + 1.6, 4, h + 3.4, 'accent'); S.deco(a - 0.2, -4, h + 1.2, a, 4, h + 1.8, 'glow'); for (const e of [-1, 1]) S.box(a, e * 4.6 - 0.6, h - 8, a + 1.6, e * 4.6 + 0.6, h + 3.4, 'dark'); S.box(a + 0.5, -4, h + 3.4, a + 1.1, 4, h + 8, 'glass'); } else { S.box(a, -2.4, h - 1.2, a + 1.6, 2.4, h + 0.9, 'leaf'); S.deco(a - 0.2, -2.4, h + 0.3, a, 2.4, h + 0.9, 'glow'); } }
    S.end(20 + L, 28, -p.D, 9);
  });
  add('helix', 'Helix', R, 'Round and round a tower, faster every turn', { n: ['Turns', 1, 4, 1, 2], R: ['Radius', 18, 44, 2, 28], D: ['Drop each turn', 12, 40, 2, 18], t: ['Left or right', -1, 1, 2, 1] }, (S, p) => {
    const t = p.t < 0 ? -1 : 1, a0 = 34, D = p.D * p.n; on(S); const P = [[13, 0, 0.15], [20, 0, 0.15], [28, 0, 0]], N = p.n * 14, top = 4; for (let q = 0; q <= N; q++) { const g = q / N * p.n * PI * 2; P.push([a0 + sin(g) * p.R, t * p.R * (1 - cos(g)), -D * q / N]); } P.push([a0 + 14, 0, -D - 1], [a0 + p.R + 8, 0, -D - 2]); S.rail(P, { legs: 0 });
    const r = p.R * 0.42; for (const [w, d] of [[r, r * 0.55], [r * 0.55, r]]) S.box(a0 - w, t * p.R - d, S.legs ? Math.max(S.low, -D - 60) : -D - 26, a0 + w, t * p.R + d, top + 12, 'body'); S.deco(a0 - r - 0.4, t * p.R - r * 0.6, top + 6, a0 + r + 0.4, t * p.R + r * 0.6, top + 9, 'glow');
    S.room(a0, t * p.R * 2, -p.D * (p.n - 0.5) - 5, 9, 14, 4); S.end(a0 + p.R + 2, 30, -D - 3, 9);
  });
  add('leapwall', 'Rail and wall', R, 'Off the rail, along the wall, onto the next one', { n: ['Walls', 1, 5, 1, 2], g: ['Gap', 24, 60, 2, 32], L: ['Length of each rail', 40, 100, 5, 56], r: ['Drop each time', 2, 14, 1, 8] }, (S, p) => {
    on(S); let a = 13, h = 0.15; for (let q = 0; q <= p.n; q++) { const last = q === p.n, y = h - p.r; S.rail([[a, 0, h], [a + 6, 0, h - 0.1], [a + p.L * 0.6, 0, y], [a + p.L, 0, y + (last ? 0 : 0.8)]], { pow: q ? 0 : 36 }); a += p.L; h = y; if (last) break; const s = q & 1 ? 1 : -1; S.slab(a + 4, a + p.g - 2, s * 4.6, h - 6, h + 12); S.way(a + p.g * 0.4, s * 3, h + 2.5); a += p.g; h -= 2; } S.end(a - 6, 30, h - 1, 9);
  });

  // ---------- the special rails: green loses nothing, pink gets faster and faster, yellow throws you ----------
  const KEEP = { kind: 1 }, BUILD = { kind: 2 }, SLING = (to, o) => ({ kind: 3, to, ...o }), arc = (S, a0, h0, a1, h1, up, b = 0, n = 4) => { for (let k = 1; k < n; k++) { const t = k / n; S.way(a0 + (a1 - a0) * t, b, h0 + (h1 - h0) * t + up * 4 * t * (1 - t)); } };
  add('sling', 'Slingshot', R, 'A yellow rail dives, climbs and throws you across a huge gap', { n: ['Throws', 1, 5, 1, 2], L: ['Length of each rail', 60, 160, 10, 90], g: ['Gap', 40, 150, 5, 80], y: ['Dip', 6, 50, 2, 22], r: ['Landing, up or down', -30, 20, 2, 0] }, (S, p) => {
    let a = 0, h = 0; for (let q = 0; q < p.n; q++) { S.k(a, a + 20, 8, h); if (q && q === (p.n + 1) >> 1) S.mark(a + 6, 0, h, 10, 3); else S.way(a + 6, 0, h); S.way(a + 14, 0, h); for (const e of [-1, 1]) S.deco(a + 17, e * 2.4 - 0.3, h, a + 20, e * 2.4 + 0.3, h + 2, 'glow'); const e = a + 20 + p.L, y = h + 5, to = [e + p.g + 7, 0, h + p.r];
      S.rail([[a + 15, 0, h + 0.15], [a + 22, 0, h + 0.15], [a + 20 + p.L * 0.25, 0, h - p.y * 0.55], [a + 20 + p.L * 0.5, 0, h - p.y], [a + 20 + p.L * 0.78, 0, h - p.y * 0.42], [e, 0, y]], SLING(to, { pow: 40 })); arc(S, e, y, to[0], to[2], Math.max(4, p.g * 0.08)); for (const s of [-1, 1]) S.deco(e - 1, s * 3 - 0.4, y - 4, e, s * 3 + 0.4, y + 3, 'glow');
      a = e + p.g; h += p.r; } S.end(a, 40, h, 10);
  });
  add('climber', 'Climbing rail', R, 'A green rail takes you up without costing any speed', { L: ['Length', 60, 260, 10, 140], H: ['Height', 10, 90, 5, 40], x: ['Bends', 0, 30, 1, 10] }, (S, p) => {
    on(S); const N = Math.max(6, Math.round(p.L / 14)), P = [[13, 0, 0.15], [20, 0, 0.15]]; for (let q = 1; q <= N; q++) { const t = q / N; P.push([20 + p.L * t, p.x * sin(t * PI * 2) * Math.min(1, t * 4, (1 - t) * 4), 0.15 + (p.H + 1) * ease(t)]); } P.push([28 + p.L, 0, p.H + 1.15]); S.rail(P, { ...KEEP, pow: 36 }); S.end(20 + p.L, 28, p.H, 9);
  });
  add('cannon', 'Rail cannon', R, 'A pink rail winds you up round a tower, then a yellow one fires you off', { n: ['Turns', 1, 3, 1, 2], R: ['Radius', 20, 44, 2, 28], g: ['Gap', 60, 180, 10, 120], r: ['Landing, up or down', -40, 20, 2, -10] }, (S, p) => {
    on(S); const a0 = 36, D = 9, N = p.n * 14, P = [[13, 0, 0.15], [20, 0, 0.15], [28, 0, 0]], low = -D * p.n; for (let q = 0; q <= N; q++) { const g = q / N * p.n * PI * 2; P.push([a0 + sin(g) * p.R, p.R * (1 - cos(g)), low * q / N]); } const x = a0 + p.R + 8; P.push([a0 + 14, 0, low - 0.5], [x, 0, low - 1]); S.rail(P, { ...BUILD, legs: 0, pow: 34 });
    const r = p.R * 0.4; S.box(a0 - r, p.R - r, S.legs ? Math.max(S.low, low - 60) : low - 24, a0 + r, p.R + r, 14, 'body'); S.deco(a0 - r - 0.4, p.R - r - 0.4, 7, a0 + r + 0.4, p.R + r + 0.4, 10, 'glow');
    const e = x + 50, y = low + 9, to = [e + p.g + 7, 0, low + p.r]; S.rail([[x - 1, 0, low - 1.6], [x + 10, 0, low - 3], [x + 26, 0, low - 3], [x + 40, 0, low + 2], [e, 0, y]], SLING(to, { legs: 0 })); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) S.deco(x + 14 + k * 13, s * 3.4 - 0.4, low - 5, x + 15 + k * 13, s * 3.4 + 0.4, low + 3 + k * 2, 'glow'); arc(S, e, y, to[0], to[2], Math.max(5, p.g * 0.07), 0, 6); S.end(e + p.g, 44, low + p.r, 11);
  });
  add('braid', 'Braided rails', R, 'Two rails wind round each other. Blocks stand on one, then on the other', { n: ['Crossings', 2, 10, 1, 4], g: ['Between crossings', 40, 90, 5, 60], D: ['Drop', 0, 80, 2, 26] }, (S, p) => {
    S.k(0, 18, 9); S.way(5, 0, 0); S.way(12, 4, 0); const Lg = p.n * p.g, y = t => 0.15 - (p.D - 1) * ease(t); for (const s of [-1, 1]) { const P = [[13, s * 4, 0.15], [20, s * 4, 0.15]], N = p.n * 4; for (let q = 1; q <= N; q++) { const t = q / N, g = t * p.n * PI; P.push([20 + Lg * t, s * 4 * cos(g), y(t) + s * 1.7 * sin(g) * Math.min(1, (1 - t) * 6)]); } P.push([28 + Lg, s * 4 * (p.n & 1 ? -1 : 1), y(1)]); S.rail(P, { ...KEEP, pow: 34, side: true, legs: 0 }); }
    for (let q = 0; q < p.n; q++) { const a = 20 + p.g * (q + 1), sd = k => (k & 1 ? -1 : 1); if (q < p.n - 1) { const bb = 4 * sd(q + 1) * sd(q), h = y((q + 1) / p.n); S.box(a - 2, bb - 2, h - 1.2, a + 2, bb + 2, h + 3.4, q & 1 ? 'accent' : 'leaf'); S.deco(a - 2.2, bb - 2, h + 1, a - 2, bb + 2, h + 2.2, 'glow'); S.way(a - 12, -bb * 0.7, h); S.way(a + 4, -bb, h); } }
    S.end(20 + Lg, 28, -p.D, 10);
  });
  add('ringrail', 'Rail and rings', R, 'Each yellow rail throws you through a ring onto the next rail', { n: ['Rings', 1, 6, 1, 3], L: ['Length of each rail', 40, 110, 5, 60], g: ['Gap', 30, 90, 5, 50], x: ['Side to side', 0, 16, 1, 8], r: ['Drop each time', -10, 20, 1, 5] }, (S, p) => {
    on(S); let a = 13, b = 0, h = 0.15; for (let q = 0; q <= p.n; q++) { const last = q === p.n, e = a + p.L, y = h - p.r, nb = last ? b : q & 1 ? 0 : p.x * (q & 2 ? -1 : 1), to = [e + p.g + 9, nb, y - 1.6]; S.rail([[a, b, h], [a + 8, b, h - 0.2], [a + p.L * 0.55, b, y - 3], [e, b, last ? y : y + 2]], last ? { ...KEEP } : SLING(to, { pow: q ? 0 : 38 })); if (last) { S.end(e - 6, 30, y - 1, 9, b); break; }
      const m = [e + p.g * 0.5, (b + nb) / 2, y + 4 + p.g * 0.03]; for (let k = 0; k < 12; k++) { const t = k / 12 * PI * 2; S.deco(m[0] - 0.6, m[1] + cos(t) * 7 - 1.1, m[2] + sin(t) * 7 - 1.1, m[0] + 0.6, m[1] + cos(t) * 7 + 1.1, m[2] + sin(t) * 7 + 1.1, k & 1 ? 'accent' : 'glow'); } S.way(...m); a = e + p.g; b = nb; h = y - 1.6; }
  });
  add('raildive', 'Rail dive', R, 'Off the edge, straight down a rail, and out flat at full speed', { D: ['Drop', 30, 140, 5, 70], L: ['Run out', 40, 160, 10, 80], y: ['Hill after it', 0, 30, 2, 12] }, (S, p) => {
    on(S); const w = p.D * 0.75, P = [[13, 0, 0.15], [20, 0, 0], [26, 0, -3], [26 + w * 0.3, 0, -p.D * 0.34], [26 + w * 0.62, 0, -p.D * 0.74], [26 + w, 0, -p.D * 0.97], [26 + w * 1.35, 0, -p.D - 1], [26 + w * 1.35 + p.L * 0.5, 0, -p.D - 1 + p.y], [26 + w * 1.35 + p.L, 0, -p.D], [36 + w * 1.35 + p.L, 0, -p.D + 0.2]]; S.rail(P, { ...KEEP, pow: 24, legs: 34 }); S.end(28 + w * 1.35 + p.L, 40, -p.D - 1, 10);
  });
  add('runway', 'Runway', R, 'Strips, a ramp, a rail in the air, and a throw at the end of it', { v: ['Strip speed', 36, 80, 2, 52], L: ['Length of the rail', 60, 180, 10, 110], g: ['Last gap', 50, 160, 5, 100], r: ['Landing, up or down', -30, 20, 2, 0] }, (S, p) => {
    S.k(0, 46, 8); S.way(6, 0, 0); for (const a of [6, 20]) S.boost(a, -3, a + 10, 3, 0, p.v); S.way(24, 0, 0); S.kick(36, 0, 0, 10, 0.5, [78, 0, 9.4]); S.way(62, 0, 13); const a = 70, e = a + p.L, to = [e + p.g + 7, 0, p.r]; S.rail([[a, 0, 9], [a + 14, 0, 8.6], [a + p.L * 0.4, 0, 2], [a + p.L * 0.75, 0, 4], [e, 0, 12]], SLING(to, { pow: 46 })); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) S.deco(a + p.L * k / 4, s * 3.4 - 0.4, -2, a + p.L * k / 4 + 1, s * 3.4 + 0.4, 9 - (k === 2 ? 4 : 0), 'glow'); arc(S, e, 12, to[0], to[2], p.g * 0.07, 0, 5); S.end(e + p.g, 44, p.r, 11);
  });

  // ---------- rails that ask something of you ----------
  add('ysplit', 'Forked rail', R, 'The rail splits. Lean to the side you want. Pink is faster, but has blocks on it', { n: ['Forks', 1, 6, 1, 2], L: ['Length of each', 70, 180, 10, 110], x: ['How far apart', 6, 20, 1, 10], D: ['Drop each time', 0, 40, 2, 10] }, (S, p) => {
    on(S); let a = 20, h = 0.15; const trunk = (a0, h0, first) => S.rail(first ? [[13, 0, 0.15], [20, 0, 0.15], [40, 0, 0]] : [[a0, 0, h0], [a0 + 10, 0, h0 - 0.2], [a0 + 20, 0, h0 - 0.4]], { pow: 32 }); let t = trunk(0, 0, true); a = 40; h = 0;
    for (let q = 0; q < p.n; q++) { const hot = S.pick([-1, 1]), e = a + p.L, y = h - p.D, mk = (s, o) => S.rail([[a, 0, h], [a + 9, s * p.x * 0.16, h - 0.1], [a + p.L * 0.3, s * p.x, h - p.D * 0.3 + (s === hot ? 2 : 0)], [a + p.L * 0.7, s * p.x, h - p.D * 0.7 + (s === hot ? 2 : 0)], [e - 9, s * p.x * 0.16, y + 0.1], [e, 0, y]], o), A = mk(-hot, { pow: 32 }), B = mk(hot, { kind: 2, pow: 36, side: true }); t.next = [A, B]; t.fork = true;
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) S.deco(a - 3 + k * 4, s * (2.4 + k * 1.2) - 0.5, h + 0.4, a - 2 + k * 4, s * (2.4 + k * 1.2) + 0.5, h + 2.6, s === hot ? 'hoop3' : 'glow');
      for (const f of [0.4, 0.6]) { const x = a + p.L * f, k = h - p.D * f + 2; S.box(x, hot * p.x - 2, k + (f < 0.5 ? 0.15 : -1), x + 4, hot * p.x + 2, k + (f < 0.5 ? 3 : 0.9), f < 0.5 ? 'accent' : 'leaf'); S.deco(x - 0.2, hot * p.x - 2, k + (f < 0.5 ? 0.6 : 0.2), x, hot * p.x + 2, k + (f < 0.5 ? 1.4 : 0.7), 'glow'); }
      const last = q === p.n - 1; t = last ? S.rail([[e, 0, y], [e + 10, 0, y - 0.2], [e + 22, 0, y + 0.8]], { pow: 32 }) : trunk(e, y); A.next = [t]; B.next = [t]; a = e + (last ? 22 : 20); h = y - (last ? -0.8 : 0.4); }
    S.end(a - 8, 30, h - 1, 9);
  });
  add('under', 'Hang under', R, 'Blocks lie on top of the rail. Hold slide and ride along underneath', { n: ['Blocks', 1, 8, 1, 3], g: ['Between them', 40, 90, 5, 60], z: ['Length of each block', 4, 40, 2, 16], D: ['Drop', 0, 80, 2, 24], x: ['Bends', 0, 24, 1, 6] }, (S, p) => {
    on(S); const L = 30 + p.n * p.g, f = a => { const t = Math.max(0, Math.min(1, (a - 20) / L)); return [a, p.x * sin(t * PI * 2) * Math.min(1, t * 5, (1 - t) * 5), 0.15 - (p.D - 1) * ease(t)]; }, P = [[13, 0, 0.15], [20, 0, 0.15]], N = Math.max(6, Math.round(L / 14)); for (let q = 1; q <= N; q++) P.push(f(20 + L * q / N)); P.push([28 + L, 0, 1.15 - p.D]); S.rail(P, { pow: 34 });
    for (let q = 0; q < p.n; q++) { const a = 20 + p.g * (q + 0.7); for (let k = 0; k < p.z; k += 4) { const [x, b, h] = f(a + k); S.box(x, b - 2.4, h + 0.25, x + 4.1, b + 2.4, h + 3.6, k % 8 ? 'alt' : 'accent'); } const [x, b, h] = f(a); S.deco(x - 0.3, b - 2.4, h + 0.25, x, b + 2.4, h + 1.4, 'glow'); for (const s of [-1, 1]) S.deco(x - 14, b + s * 2.4 - 0.3, h - 1.6, x - 13, b + s * 2.4 + 0.3, h + 0.4, 'glow'); }
    S.end(20 + L, 28, -p.D, 9);
  });
  add('posts', 'Leaning posts', R, 'Posts stand close beside the rail, left and right. Lean away from them', { n: ['Posts', 2, 14, 1, 6], g: ['Between them', 24, 70, 2, 40], D: ['Drop', 0, 80, 2, 20] }, (S, p) => {
    on(S); const L = 40 + p.n * p.g, y = a => 0.15 - (p.D - 1) * ease(Math.max(0, Math.min(1, (a - 20) / L))), P = [[13, 0, 0.15], [20, 0, 0.15]]; for (let q = 1; q <= p.n * 2; q++) P.push([20 + L * q / p.n / 2, 0, y(20 + L * q / p.n / 2)]); P.push([27 + L, 0, 1.15 - p.D]); S.rail(P, { pow: 30, side: true });
    let s = S.pick([-1, 1]); for (let q = 0; q < p.n; q++) { const a = 34 + p.g * (q + 0.5), h = y(a); S.box(a, s > 0 ? 0.12 : -4, h - 3, a + 1.6, s > 0 ? 4 : -0.12, h + 5, q & 1 ? 'accent' : 'leaf'); S.deco(a - 0.2, s > 0 ? 0.12 : -4, h + 1, a, s > 0 ? 4 : -0.12, h + 2.2, 'glow'); S.way(a - 12, -s * 5, h); S.way(a + 6, -s * 5, h); if (S.chance(0.7)) s = -s; }
    S.way(18 + L, 0, 1 - p.D); S.end(20 + L, 28, -p.D, 9);
  });

  // ---------- moving things. None of them ever makes you wait: there is always a way on right now ----------
  add('belts', 'Conveyor belts', M, 'Three belts side by side, each going its own way', { n: ['How many', 1, 8, 1, 4], L: ['Length of each', 18, 70, 2, 34], g: ['Gap', 0, 24, 1, 9], v: ['Speed', 6, 26, 2, 16] }, (S, p) => {
    S.k(0, 12, 10); S.way(8, 0, 0); let a = 12; for (let q = 0; q < p.n; q++) { a += q ? p.g : 0; const good = S.int(0, 2), cross = q % 3 === 2; if (cross) { const s = S.pick([-1, 1]); S.belt(a, -10, a + p.L, 10, 0, [0, s * p.v * 0.7]); S.way(a + 2, -s * 4, 0); S.way(a + p.L - 2, 0, 0); } else { for (let k = 0; k < 3; k++) S.belt(a, -10 + k * 6.8, a + p.L, -3.6 + k * 6.8, 0, [k === good ? p.v : S.pick([-0.5, -0.35, 0.4]) * p.v, 0]); S.way(a + 2, -6.8 + good * 6.8, 0); S.way(a + p.L - 2, -6.8 + good * 6.8, 0); }
      S.prop(a + p.L / 2, 0, -1.4, 2); a += p.L; } S.end(a + (p.g > 0 ? p.g : 0), 16, 0, 10);
  });
  add('crossing', 'Level crossings', M, 'Trains run straight across. Jump them, or slip between', { n: ['Tracks', 1, 8, 1, 4], g: ['Between tracks', 22, 60, 2, 36], v: ['Speed', 10, 50, 2, 26] }, (S, p) => {
    const L = 24 + p.n * p.g; S.k(0, L, 11); S.way(6, 0, 0); for (let q = 0; q < p.n; q++) { const a = 24 + q * p.g, s = q & 1 ? 1 : -1, T = 180 / p.v; for (const e of [0.8, 4.2]) S.deco(a + e - 0.2, -70, -0.05, a + e + 0.2, 70, 0.12, 'dark'); for (const e of [-1, 1]) for (const x of [-1.6, 6]) S.deco(a + x, e * 10 - 0.4, 0, a + x + 0.8, e * 10 + 0.4, 4, 'glow'); S.box(a - 0.5, 11, -1.6, a + 5.5, 74, -0.05, 'stone'); S.box(a - 0.5, -74, -1.6, a + 5.5, -11, -0.05, 'stone');
      for (const o of [0, 0.5]) S.train([0, s * 90, 0], T, q * 0.31 + o, () => { for (const w of [-1, 0, 1]) { S.box(a, w * 8 - 3.7, 0.3, a + 5, w * 8 + 3.7, 2.2, w === s ? 'accent' : 'white'); } S.box(a - 0.1, s * 11.8 - 0.2, 0.9, a + 5.1, s * 11.8 + 0.2, 1.7, 'glow'); }); S.way(a - 6, 0, 0); S.way(a + 2.5, 0, 2.4); S.way(a + 11, 0, 0); }
    S.scene(L); S.go(L, 0, 0);
  });
  add('express', 'Train ride', M, 'Hop along the posts, or ride a roof', { L: ['Length', 80, 260, 10, 140], g: ['Between posts', 10, 26, 1, 16], v: ['Train speed', 10, 50, 2, 24] }, (S, p) => {
    const a0 = 48, end = a0 + p.L; S.k(0, a0, 7); S.way(8, 0, 0); S.way(a0 - 2, 0, 0); for (let a = a0 + p.g, q = 0; a < end - 4; a += p.g + 7, q++) { S.k(a, a + 7, 3.5, 0, 0); if (q === 2 && p.L > 110) S.mark(a + 3, 0, 0, 22, 2); else S.way(a + 3.5, 0, 0); }
    const go = (p.L + 48) / 2, mid = a0 + p.L / 2, T = go * 2 / p.v; for (const s of [-1, 1]) { const b = s * 11.4; for (const [x0, x1] of [[2, a0 - 4], [end + 4, end + 46]]) { S.box(x0, b - 3.9, -6, x1, b + 3.9, 6, 'stone'); S.deco(s ? x1 - 0.1 : x1, b - 2.6, -4, x1 + 0.1, b + 2.6, 3, 'dark'); S.deco(x0 - 0.1, b - 2.6, -4, x0, b + 2.6, 3, 'dark'); S.deco(x1 - 0.6, b - 4.1, 5, x1 + 0.3, b + 4.1, 6.4, 'glow'); }
      for (const e of [-1.6, 1.6]) S.box(a0 - 4, b + e - 0.25, -5.2, end + 4, b + e + 0.25, -4.7, 'dark'); for (const o of [0, 0.5]) S.train([go, 0, 0], T, o + (s > 0 ? 0.25 : 0), () => { for (const c of [-1, 0, 1]) { S.box(mid + c * 12.4 - 6, b - 2.8, -4.6, mid + c * 12.4 + 6, b + 2.8, -0.3, c ? 'white' : 'accent'); } S.box(mid - 18, b - 2.9, -2.6, mid + 18, b + 2.9, -1.8, 'glow'); }); }
    S.k(end, end + 48, 7); S.way(end + 4, 0, 0); S.way(end + 44, 0, 0); S.scene(end + 48); S.go(end + 48, 0, 0);
  });
  add('sway', 'Swaying decks', M, 'Platforms that swing from side to side. The middle is always covered', { n: ['How many', 2, 12, 1, 5], g: ['Gap', 8, 28, 1, 13], x: ['Swing', 2, 8, 1, 6], r: ['Rise each time', -6, 3, 0.5, 0] }, (S, p) => {
    S.k(0, 12, 9); S.way(9, 0, 0); let a = 12, h = 0; for (let q = 0; q < p.n; q++) { a += p.g; h += p.r; S.glide(a, -p.x - 2, h - 1, a + 10, p.x + 2, h, [0, p.x, 0], 3.4, q * 0.3); if (q === p.n >> 1 && p.n > 4) S.mark(a + 5, 0, h, 16, 3); else S.way(a + 2, 0, h); S.way(a + 9, 0, h); a += 10; } S.end(a + p.g, 16, h + p.r, 10);
  });
  add('ceiling', 'Ceiling run', M, 'Very fast, jump and keep holding jump: you run along the roof. Or take the stones underneath', { n: ['Roofs', 1, 5, 1, 2], g: ['Gap', 50, 100, 5, 70], v: ['Strip speed', 40, 70, 5, 60] }, (S, p) => {
    let a = 0; for (let q = 0; q < p.n; q++) { S.k(a, a + 44, 9); S.boost(a + 6, -4, a + 18, 4, 0, p.v); S.boost(a + 24, -4, a + 34, 4, 0, p.v); S.way(a + 6, 0, 0); S.way(a + 40, 0, 0); a += 44; S.box(a - 6, -7, 4.3, a + p.g - 12, 7, 6, 'wall'); for (let x = a; x < a + p.g - 14; x += 8) S.deco(x, -5, 4.2, x + 3, 5, 4.3, 'glow'); for (const e of [-1, 1]) { S.box(a - 5, e * 8 - 1, S.legs ? Math.max(S.low, -60) : -14, a - 3, e * 8 + 1, 9, 'dark', { thin: true }); S.box(a - 5, Math.min(e * 8, e * 6), 6, a - 3, Math.max(e * 8, e * 6), 8, 'dark'); }
      const m = Math.max(2, Math.round(p.g / 17)); for (let k = 1; k < m; k++) { const x = a + p.g * k / m; S.k(x - 3.5, x + 3.5, 4.5, -1.5); S.way(x, 0, -1.5); } a += p.g; } S.end(a, 26, 0, 10);
  });

  // ---------- pieces that change every lap ----------
  const C = 'Changing', one = n => [n], every = [0, 1, 2, 3];
  add('shift', 'Changing road', C, 'Lap one is a plain road. Then it breaks up, then only the walls are left, then it is beams', { L: ['Length', 60, 200, 10, 110] }, (S, p) => {
    S.k(0, 14, 9); S.way(8, 0, 0); const a = 14, L = p.L, e = a + L, n = Math.max(3, Math.round(L / 22)), q = L / n; S.onLaps([0], () => { S.box(a, -8, -1.4, e, 8, 0, 'top'); }); S.wayOn([0], a + L * 0.33, 0, 0); S.wayOn([0], a + L * 0.66, 0, 0);
    S.onLaps([1], () => { for (let k = 0; k < n; k++) S.box(a + q * k + 9, -5, -1.4, a + q * (k + 1) + 0.5, 5, 0, k & 1 ? 'alt' : 'accent'); }); for (let k = 0; k < n; k++) S.wayOn([1], a + q * k + 14, 0, 0);
    S.onLaps([2], () => { for (let k = 0; k < n; k++) { const s = k & 1 ? 1 : -1, x = a + q * k; S.box(x + 1, s * 5.6 - 0.8, -6, x + q + 1, s * 5.6 + 0.8, 12, 'wall'); S.box(x + q - 2.5, -2.5, -3, x + q + 1.5, 2.5, -1.8, 'alt'); } }); for (let k = 0; k < n; k++) S.wayOn([2], a + q * (k + 0.6), (k & 1 ? 1 : -1) * 3.8, 3);
    S.onLaps([3], () => { for (let k = 0; k < n; k++) { const b = (k & 1 ? 1 : -1) * 3; S.box(a + q * k + 2, b - 1.4, -1.2, a + q * (k + 1) - 2, b + 1.4, 0, k & 1 ? 'leaf' : 'accent'); } }); for (let k = 0; k < n; k++) { S.wayOn([3], a + q * k + 4, (k & 1 ? 1 : -1) * 3, 0); S.wayOn([3], a + q * (k + 1) - 4, (k & 1 ? 1 : -1) * 3, 0); }
    S.end(e, 16, 0, 9);
  });
  add('doors', 'Moving doorways', C, 'Walls right across the road. The way through each one is somewhere else every lap', { n: ['Walls', 1, 6, 1, 3], g: ['Between them', 28, 70, 2, 44] }, (S, p) => {
    const L = 20 + p.n * p.g; S.k(0, L, 13); S.way(6, 0, 0); let was = 1; for (let q = 0; q < p.n; q++) { const x = 26 + q * p.g; S.deco(x - 0.4, -13, 9, x + 2.4, 13, 10, 'glow'); for (const l of every) { const d = S.int(0, 2), b = (d - 1) * 8.6; S.onLaps(one(l), () => { if (d > 0) S.box(x, -13, 0, x + 2, b - 4.3, 9, 'accent'); if (d < 2) S.box(x, b + 4.3, 0, x + 2, 13, 9, 'accent'); S.box(x - 0.15, b - 4.6, 0, x + 2.15, b - 4.1, 9, 'glow'); S.box(x - 0.15, b + 4.1, 0, x + 2.15, b + 4.6, 9, 'glow'); }); S.wayOn(one(l), x - 14, b * 0.6, 0); S.wayOn(one(l), x + 1, b, 0); } } S.way(L - 3, 0, 0); S.scene(L); S.go(L, 0, 0);
  });
  add('steps4', 'Changing steps', C, 'A row of blocks: level, then up and down, then side to side, then both', { n: ['Blocks', 3, 10, 1, 5], g: ['Gap', 7, 18, 1, 11], y: ['How far they move', 2, 8, 1, 4] }, (S, p) => {
    S.k(0, 14, 9); S.way(9, 0, 0); const z = 9; for (let q = 0; q < p.n; q++) { const a = 14 + p.g + q * (p.g + z), s = q & 1 ? 1 : -1; for (const l of every) { const b = l > 1 ? s * p.y * 1.1 : 0, h = l & 1 ? (q % 3 - 1) * p.y * 0.5 : 0; S.onLaps(one(l), () => { S.box(a, b - 4.5, h - 1.3, a + z, b + 4.5, h, ['top', 'alt', 'leaf', 'accent'][l]); S.box(a + 1.5, b - 3, h - 4, a + z - 1.5, b + 3, h - 1.3, 'body'); }); S.wayOn(one(l), a + z / 2, b, h); } } S.end(14 + p.g + p.n * (p.g + z), 18, 0, 10);
  });
  add('swapyard', 'Changing rail yard', C, 'Rails side by side. The crates stand on different ones every lap', { c: ['Rows of crates', 2, 8, 1, 3], g: ['Between rows', 44, 90, 2, 62], D: ['Drop', 0, 60, 2, 16] }, (S, p) => {
    const L = 50 + p.c * p.g, at = k => (k - 1) * 6, y = a => 0.15 - (p.D - 1) * Math.max(0, Math.min(1, (a - 20) / L)); S.k(0, 18, 12); S.way(5, 0, 0); S.way(12, 0, 0); for (let k = 0; k < 3; k++) S.rail([[13, at(k), 0.15], [20, at(k), 0.15], [20 + L * 0.5, at(k), y(20 + L * 0.5)], [20 + L, at(k), y(20 + L)], [26 + L, at(k), y(20 + L)]], { side: true });
    for (const l of every) { let free = 1; for (let q = 0; q < p.c; q++) { const a = 20 + p.g * (q + 0.8), to = free === 1 ? S.pick([0, 2]) : 1, h = y(a); S.wayOn(one(l), a - p.g * 0.45, at(free), y(a - p.g * 0.45)); S.wayOn(one(l), a - p.g * 0.2, at(to), y(a - p.g * 0.2)); S.onLaps(one(l), () => { for (let k = 0; k < 3; k++) if (k !== to) { S.box(a, at(k) - 2.2, h - 1.4, a + 5, at(k) + 2.2, h + 4, ['accent', 'leaf', 'body'][k]); S.box(a - 0.2, at(k) - 2.2, h + 1.6, a, at(k) + 2.2, h + 2.8, 'glow'); } }); S.wayOn(one(l), a + 4, at(to), h); free = to; } }
    S.way(18 + L, 0, y(20 + L)); S.end(20 + L, 28, -p.D, 12);
  });

  // ---------- the levels ----------
  const PAR = { railhead: 27.5, drillbit: 48, switchyard: 43.5, skyline: 49.5, livewire: 75, baggage: 29, rushhour: 40, upsidedown: 32, junction: 58, monkeybars: 59.5, oval: 43.5, figure: 70.5, speedbowl: 67, grandprix: 69.5, reshuffle: 50.5, turntable: 78.5, shapeshift: 74.5, swingshift: 50.5, slingshot: 44, monorail: 39.5, loom: 52.5, railgun: 62.5, lightspeed: 73.5, expresslane: 43.5, bobsled: 31.5, funicular: 40.5, skyhook: 41.5 };
  const L = (id, name, look, seq, over, seed = 1) => Levels.add(Kit.make({ id, name, cat: 'rails', look, seq: Kit.more(id, seq), over, seed: seed * 7 + id.length, par: PAR[id] || 40 }));
  L('railhead', 'Railhead', 'meadow', 'rail L140 D30 x0 | gaps n3 g11 | trestle L110 > | hopper n3 L70 | trestle L150 y7 D24 < | skips n2 g14 | hopper n4', { pal: 'Riviera', scenes: ['hills', 'balloons'], lamp: 'gold' });
  L('drillbit', 'Drill Bit', 'forge', 'helix n1 R30 | rail L120 D20 | helix n2 R26 D20 > | leapwall n2 | helix n3 R32 D16 < | skips n3 g20 | rail L220 D70 x22 n3', { pal: 'Saffron', scenes: ['works', 'gears'], lamp: 'dusk' });
  L('switchyard', 'Switchyard', 'docks', 'yard n3 c3 g70 | crossing n3 | yard n4 c4 > | hopper n5 L60 | yard n5 c5 g58 D34 < | express L120 | yard n5 c7 g54 D50', { pal: 'Slate', scenes: ['cargo', 'works'], sea: [0x59606a, 'blotch'], lamp: 'dawn' });
  L('skyline', 'Skyline Express', 'neon', 'roofline n3 | leapwall n3 | hopper n6 L56 z7 > | roofline n4 L80 r18 | skips n4 g24 < | limbo n5 | rail L260 D90 x30 n4', { pal: 'Harvest', scenes: ['city', 'signs'], lamp: 'neon' });
  L('livewire', 'Live Wire', 'circuit', 'limbo n4 g60 D30 | skips n4 g28 r12 | yard n5 c6 g52 D40 > | helix n2 R22 D24 t-1 | limbo n8 g50 D50 | leapwall n4 g46 r9 < | hopper n8 L50 z7.5 | yard n6 c8 g50 D60 | rail L300 D110 x34 n5', { pal: 'Noir', scenes: ['gears', 'neon'], lamp: 'odd' });
  // The special rails
  L('slingshot', 'Slingshot', 'garden', 'sling n1 g60 | gaps n3 g12 | sling n2 g90 > | raildive D50 | ringrail n3 < | hopper n3 | sling n3 g110 y34', { pal: 'Orchard', scenes: ['mills', 'hills'], lamp: 'gold' });
  L('monorail', 'Monorail', 'retro', 'climber H30 | rail L160 D24 y6 | braid n4 > | climber L180 H50 x18 | hopper n4 < | yard n4 c3 | raildive D80 y20', { pal: 'Sorbet', scenes: ['city', 'balloons'], lamp: 'dawn' });
  L('loom', 'The Loom', 'temple', 'braid n3 | ringrail n3 | braid n6 g54 > | leapwall n2 | braid n5 D50 < | ringrail n5 x14 | braid n9 g50 D60', { pal: 'Royal', scenes: ['ruins', 'lanterns'], lamp: 'dusk' });
  L('railgun', 'Railgun', 'forge', 'runway | cannon n1 | skips n3 > | cannon n2 g140 | limbo n4 < | runway v64 g140 | cannon n3 g170 r-24', { pal: 'Martian', scenes: ['works', 'peaks'], lamp: 'storm' });
  L('lightspeed', 'Light Speed', 'space', 'raildive D60 | cannon n1 | ringrail n4 g60 > | runway | climber L200 H60 | raildive D110 < | rail L300 D90 x30 n5 | sling n4 g130 y40', { pal: 'Cosmic', scenes: ['planets', 'crystals'], lamp: 'neon' });
  // Forks, hanging and leaning
  L('junction', 'Junction', 'docks', 'ysplit n1 | hopper n3 | ysplit n2 L120 > | yard n4 c3 | posts n5 < | ysplit n3 L130 x14 D16 | raildive D60 | ysplit n3 x16 L150', { pal: 'Orchard', scenes: ['cargo', 'works'], lamp: 'dawn' });
  L('monkeybars', 'Monkey Bars', 'garden', 'under n2 | posts n4 | under n3 z24 > | ysplit n2 | climber H30 | under n4 g70 z30 x14 < | posts n8 g34 | limbo n5 | under n5 z36 g80 D50', { pal: 'Lagoon', scenes: ['mills', 'balloons'], lamp: 'gold' });
  // Laps. Three rounds of the same track, or three rounds that are never the same
  const lap = (id, name, look, seq, over, laps = 3) => Levels.add(Kit.make({ id, name, cat: 'laps', look, seq, over, laps, seed: 11 + id.length, par: PAR[id] || 60 }));
  lap('oval', 'Oval', 'meadow', 'run L70 k1 >58 gaps n3 g10 >58 | slide L170 D46 | hills n2', { pal: 'Riviera', scenes: ['hills', 'balloons'], lamp: 'day' });
  lap('figure', 'Figure Eight', 'neon', 'strip L40 | leap n2 >60 walls n3 >84 | slide L180 D54 x8 >60 ringrail n2 <70 | domino n6', { pal: 'Flamingo', scenes: ['signs', 'city'], lamp: 'dusk' });
  lap('speedbowl', 'Speedbowl', 'desert', 'luge L160 D44 n2 >70 | runway >70 | posts n4 | raildive D50 >60 | stones n5 g18', { pal: 'Saffron', scenes: ['mesas', 'mills'], lamp: 'gold' });
  lap('grandprix', 'Grand Prix', 'retro', 'strip L50 >60 | gauntlet L100 | ysplit n1 >60 | under n2 | leap n2 g28 >60 slalom L120 D40 n5', { pal: 'Miami', scenes: ['city', 'town'], lamp: 'dawn' }, 3);
  lap('reshuffle', 'Reshuffle', 'blocks', 'steps4 n4 | doors n2 >58 shift L90 | slide L150 D42 >58 steps4 n5', { pal: 'Cassette', scenes: ['cargo', 'signs'], lamp: 'day' });
  lap('turntable', 'Turntable', 'candy', 'shift L80 | swapyard c2 >60 doors n2 >60 steps4 n4 y4', { pal: 'Bubblegum', scenes: ['sweets', 'balloons'], lamp: 'dawn' }, 4);
  lap('shapeshift', 'Shapeshifter', 'circuit', 'swapyard c2 g52 D24 | doors n3 g36 >60 shift L90 | steps4 n4 g12 y4 >60', { pal: 'Noir', scenes: ['gears', 'neon'], lamp: 'odd' }, 4);
  // A rail or two among other things
  L('expresslane', 'Express Lane', 'neon', 'gaps n4 L16 g11 | runway | domino n9 > | run L70 k3 | ringrail n2 | stones n5 g18 < | strip L40 | sling n2', { pal: 'Flamingo', scenes: ['signs', 'city'], lamp: 'dusk' });
  L('bobsled', 'Bobsled', 'snow', 'slide L180 D54 | raildive D60 | slide L240 D76 x12 w10 > | hills n3 | slalom L140 D44 n6 < | raildive D90 y18 | luge L180 D56 n3', { pal: 'Glacier', scenes: ['pines', 'peaks'], lamp: 'dawn' });
  L('funicular', 'Funicular', 'desert', 'walls n3 | climber H30 | terrace n3 r9 k0 > | cliffs n2 g38 | climber L160 H54 x16 < | split n2 | leapwall n2 | climber L200 H70', { pal: 'Terracotta', scenes: ['mesas', 'mills'], lamp: 'gold' });
  L('skyhook', 'Skyhook', 'candy', 'hoops k0 n6 L40 | sling n1 r10 | pads n4 g17 > | ringrail n3 | toss n2 r14 < | leap n2 g30 | sling n2 g100 r14 | hoops k0 n6 L40', { pal: 'Lagoon', scenes: ['balloons', 'isles'], lamp: 'day' });
  // Things that move
  L('baggage', 'Baggage Claim', 'blocks', 'belts n4 | gaps n4 g12 | belts n5 g12 > | hop n8 | belts n6 L40 v20 | slide L140 D40 < | sway n4 | belts n7 L30 g14 v22', { pal: 'Cassette', scenes: ['cargo', 'signs'], lamp: 'dawn' });
  L('rushhour', 'Rush Hour', 'retro', 'crossing n4 | express L130 | crossing n6 v32 g32 > | belts n3 | express L170 v30 | crawl n4 < | crossing n8 v40 g30 | rail L140 D30 | express L150 v34', { pal: 'Miami', scenes: ['city', 'town'], lamp: 'dusk' });
  L('swingshift', 'Swing Shift', 'amber', 'sway n5 | lifts n1 | sway n7 r1 > | ferry n2 | lifts n2 H12 | sway n9 g16 r1.5 < | ferry n2 g46 | belts n3 | lifts n2 H14', { scenes: ['gears', 'mills'], lamp: 'gold' });
  L('upsidedown', 'Upside Down', 'candy', 'ceiling n1 | leap n2 g26 | ceiling n2 g75 > | walls n4 | ceiling n3 g80 < | slide L180 D54 x8 | ceiling n3 g90 v70', { pal: 'Bubblegum', scenes: ['sweets', 'balloons'], lamp: 'dawn' });
})();
