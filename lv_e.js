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

  // ---------- the levels ----------
  const PAR = { railhead: 21, drillbit: 32, switchyard: 28, skyline: 29.5, livewire: 45, baggage: 18, rushhour: 26, upsidedown: 16.5, swingshift: 42 };
  const L = (id, name, look, seq, over, seed = 1) => Levels.add(Kit.make({ id, name, cat: 'rails', look, seq, over, seed: seed * 7 + id.length, par: PAR[id] || 40 }));
  L('railhead', 'Railhead', 'meadow', 'rail L140 D30 x0 | gaps n3 g11 | rail L180 D44 x16 n2 > | hopper n3 L70 | rail L160 D30 x10 n3 y3 < | skips n2 g14 | hopper n4', { pal: 'Riviera', scenes: ['hills', 'balloons'], lamp: 'gold' });
  L('drillbit', 'Drill Bit', 'forge', 'helix n1 R30 | rail L120 D20 | helix n2 R26 D20 > | leapwall n2 | helix n3 R32 D16 < | skips n3 g20 | rail L220 D70 x22 n3', { pal: 'Saffron', scenes: ['works', 'gears'], lamp: 'dusk' });
  L('switchyard', 'Switchyard', 'docks', 'yard n3 c3 g70 | crossing n3 | yard n4 c4 > | hopper n5 L60 | yard n5 c5 g58 D34 < | express L120 | yard n5 c7 g54 D50', { pal: 'Slate', scenes: ['cargo', 'works'], sea: [0x59606a, 'blotch'], lamp: 'dawn' });
  L('skyline', 'Skyline Express', 'neon', 'rail L200 D50 x24 n3 | leapwall n3 | hopper n6 L56 z7 > | rail L240 D60 x20 n4 y6 | skips n4 g24 < | limbo n5 | rail L260 D90 x30 n4', { pal: 'Synthwave', scenes: ['city', 'signs'], lamp: 'neon' });
  L('livewire', 'Live Wire', 'circuit', 'limbo n4 g60 D30 | skips n4 g28 r12 | yard n5 c6 g52 D40 > | helix n2 R22 D24 t-1 | limbo n8 g50 D50 | leapwall n4 g46 r9 < | hopper n8 L50 z7.5 | yard n6 c8 g50 D60 | rail L300 D110 x34 n5', { pal: 'Grape Soda', scenes: ['gears', 'neon'], lamp: 'odd' });
  // Things that move
  L('baggage', 'Baggage Claim', 'blocks', 'belts n4 | gaps n4 g12 | belts n5 g12 > | hop n8 | belts n6 L40 v20 | slide L90 D26 < | sway n4 | belts n7 L30 g14 v22', { pal: 'Cassette', scenes: ['cargo', 'signs'], lamp: 'dawn' });
  L('rushhour', 'Rush Hour', 'retro', 'crossing n4 | express L130 | crossing n6 v32 g32 > | belts n3 | express L170 v30 | crawl n4 < | crossing n8 v40 g30 | rail L140 D30 | express L150 v34', { pal: 'Terracotta', scenes: ['city', 'town'], lamp: 'dusk' });
  L('swingshift', 'Swing Shift', 'amber', 'sway n5 | lifts n1 | sway n7 r1 > | ferry n2 | lifts n2 H12 | sway n9 g16 r1.5 < | ferry n2 g46 | belts n3 | lifts n2 H14', { scenes: ['gears', 'mills'], lamp: 'gold' });
  L('upsidedown', 'Upside Down', 'candy', 'ceiling n1 | leap n2 g26 | ceiling n2 g75 > | walls n4 | ceiling n3 g80 < | slide L120 D36 x8 | ceiling n3 g90 v70', { pal: 'Bubblegum', scenes: ['sweets', 'balloons'], lamp: 'dawn' });
})();
