// Blocks where the speed has to come from you: surf ramps, plain ramps, balloons, ropes, and platforms with a slow way round.
(() => {
  const { add } = Kit, sin = Math.sin, PI = Math.PI, G = 'Momentum';

  add('plat', 'One platform', 'Running', 'A single platform in whatever size and shape you want', { g: ['Gap before it', 0, 60, 1, 10], L: ['Length', 3, 120, 1, 16], w: ['Width', 2, 80, 1, 12], r: ['Higher or lower', -40, 14, 1, 0], x: ['To the side', -40, 40, 1, 0], k: ['Shape: flat, ring, diamond, steps to the middle', 0, 3, 1, 0] }, (S, p) => {
    S.k(0, 4, 5); S.way(3, 0, 0); const a = 4 + p.g, h = p.r, w = p.w / 2, b = p.x, L = p.L; if (p.k === 1 && L > 9 && p.w > 9) { const t = Math.max(2.5, Math.min(L, p.w) * 0.22); for (const q of [[a, b - w, a + t, b + w], [a + L - t, b - w, a + L, b + w], [a + t, b - w, a + L - t, b - w + t], [a + t, b + w - t, a + L - t, b + w]]) S.box(q[0], q[1], h - 2, q[2], q[3], h, 'top'); S.way(a + t / 2, b, h); S.way(a + L / 2, b + w - t / 2, h); }
    else if (p.k === 2 && L > 6 && p.w > 6) { const N = Math.min(14, Math.ceil(L / 3)); for (let q = 0; q < N; q++) { const t = Math.max(1.4, w * (1 - Math.abs((q + 0.5) / N * 2 - 1))); S.box(a + q * L / N, b - t, h - 2, a + (q + 1) * L / N, b + t, h, q & 1 ? 'alt' : 'top'); } S.way(a + 1, b, h); }
    else { S.k(a, a + L, w, h, b); S.way(a + Math.min(1.5, L / 2), b, h); if (p.k === 3 && L > 12 && p.w > 8) for (let q = 0; q < 3; q++) S.box(a + L * (0.25 + q * 0.09), b - w * (0.7 - q * 0.2), h, a + L * (0.75 - q * 0.09), b + w * (0.7 - q * 0.2), h + 1.2 * (q + 1), q & 1 ? 'alt' : 'accent'); }
    S.way(a + L - Math.min(1, L / 3), b, h); S.end(a + L + 8, 6, h, 5); });

  add('surf', 'Surf ramps', G, 'Too steep to stand on. Press into the slope to stay up, let go to drop and gain speed', { n: ['How many', 1, 6, 1, 2], L: ['Length of each', 40, 200, 10, 90], D: ['Drop of each', 0, 70, 2, 22], x: ['Bend', 0, 40, 2, 0], u: ['Upturn at the end', 0, 14, 1, 3], g: ['Gap', 8, 40, 2, 16], w: ['Size', 6, 14, 1, 9] }, (S, p) => {
    S.k(0, 14, 9); S.way(6, 0, 0); S.way(12, 3, 0); let a = 17, h = 2, side = 1; const tan = 1.15;
    for (let q = 0; q < p.n; q++) {
      const N = Math.max(3, Math.round(p.L / 14)), at = t => [a + p.L * t, -side * p.x * sin(t * PI), h - p.D * Math.min(1, t * 1.25) * (2 - Math.min(1, t * 1.25)) * (1 - 0) + (t > 0.72 ? p.u * ((t - 0.72) / 0.28) ** 2 : 0)], face = (t, k = 0.5) => { const e = at(t); return [e[0], e[1] + side * p.w * k, e[2] - tan * p.w * k]; };
      for (let k = 0; k < N; k++) S.surf(...at(k / N), ...at((k + 1) / N), { w: p.w, tan, m: ['slide', 'leaf', 'alt'][q % 3] });
      for (let k = 0; k <= 5; k++) { if (!k && q && q === p.n >> 1) { const e = at(0); S.box(e[0] - 7, e[1] - 4, e[2] - 1.4, e[0] + 0.5, e[1] + 4, e[2] + 0.2, 'top'); S.mark(e[0] - 3, e[1], e[2] + 0.2, 26, 2); } S.way(...face(0.04 + k * 0.186)); } // a stand at the head of the middle ramp, to start again from
      for (const t of [0.2, 0.8]) { const e = at(t); S.box(e[0] - 1.5, e[1] - 1.5, e[2] - 34, e[0] + 1.5, e[1] + 1.5, e[2] - 4, 'stone'); }
      const e = at(1); a = e[0] + p.g; h = e[2] - 2; if (q < p.n - 1) side = -side;
    }
    S.end(a + 4, 30, h - tan * p.w * 0.5 - 7, 16);
  });

  add('plain', 'Plain ramps', G, 'Ramps that add nothing. How far you fly is up to the speed you bring', { n: ['How many', 1, 6, 1, 2], g: ['Gap', 8, 80, 1, 20], H: ['Height', 2, 9, 0.5, 4], r: ['Landing height', -20, 4, 1, -3], w: ['Width', 6, 18, 1, 11], s: ['Slow way round', 0, 1, 1, 1] }, (S, p) => {
    let a = 0, h = 0; for (let q = 0; q < p.n; q++) { S.k(a, a + 22, p.w / 2, h); S.way(a + 6, 0, h); S.lift(a + 22, 0, h, 13, p.H, p.w); S.way(a + 28, 0, h + p.H * 0.2); S.way(a + 34, 0, h + p.H); const b = (q & 1 ? -1 : 1) * (p.w / 2 + 7);
      if (p.s) { const m = Math.max(2, Math.round((p.g + 22) / 9)); for (let k = 0; k < m; k++) { const x = a + 14 + (p.g + 24) * k / m, y = h + p.r * k / m; S.box(x, b - 2, y - 1.2, x + 4, b + 2, y, k & 1 ? 'alt' : 'top'); S.prop(x + 2, b, y - 1.2, 0.7); } }
      a += 36 + p.g; h += p.r; if (p.s && q === p.n >> 1 && p.n > 1) S.mark(a + 4, 0, h, 16, 4); } S.end(a, 26, h, 11);
  });

  add('spread', 'Far apart', G, 'Big gaps for anyone quick, and small steps down the side for anyone who is not', { n: ['How many', 2, 10, 1, 4], g: ['Gap', 14, 80, 1, 26], L: ['Length of each', 10, 40, 1, 20], x: ['Side to side', 0, 14, 1, 5], r: ['Rise each time', -10, 2, 0.5, -1], s: ['Slow way round', 0, 1, 1, 1] }, (S, p) => {
    S.k(0, 16); S.way(12, 0, 0); let a = 16, h = 0, was = 0; for (let q = 0; q < p.n; q++) { const s = q & 1 ? -1 : 1, b = s * p.x, m = p.s ? Math.ceil(p.g / 8) : 0; for (let k = 0; k < m; k++) { const t = (k + 0.5) / m, x = a - 3 + (p.g + 6) * t, y = h + p.r * t - 2.2 * sin(t * PI), c = was + (b - was) * t + s * (11 + 3 * sin(t * PI)); S.box(x - 1.8, c - 1.8, y - 1, x + 1.8, c + 1.8, y, 'stone'); S.prop(x, c, y - 1, 0.6); }
      a += p.g; h += p.r; S.k(a, a + p.L, 7, h, b); S.box(a, b + s * 6, h - 1.2, a + 8, b + s * 14, h, 'stone'); S.box(a + p.L - 8, b - s * 14, h - 1.2, a + p.L, b - s * 6, h, 'stone'); if (p.s && q === p.n >> 1) S.mark(a + p.L / 2, b, h, 18, 3); else S.way(a + 3, b, h); S.way(a + p.L - 2, b * 0.8, h); was = b; a += p.L; } S.end(a + p.g, 24, h + p.r, 12);
  });

  add('balls', 'Balloons', G, 'Jump off one and it floats away. It never changes your speed', { n: ['How many', 2, 14, 1, 6], g: ['Gap', 9, 26, 1, 15], x: ['Side to side', 0, 10, 1, 3], r: ['Rise each time', -3, 4, 0.5, 0.5], z: ['Size', 1.6, 4, 0.2, 2.8] }, (S, p) => {
    S.k(0, 14); S.way(11, 0, 0); let a = 14, h = 0; for (let q = 0; q < p.n; q++) { a += p.g; h += p.r; const b = p.x * [1, -1, 0.4, -0.6][q % 4]; S.balloon(a, b, h - p.z + 0.4, p.z); if (q === p.n >> 1 && p.n > 5) S.mark(a, b, h, 18, p.z); else S.way(a, b, h + 0.4); } S.end(a + p.g, 22, h - 1, 12);
  });

  add('swings', 'Ropes and swings', G, 'Fly into one to hang on, jump to let go. You leave with whatever swing you have', { n: ['How many', 1, 8, 1, 3], g: ['Between them', 18, 46, 1, 30], l: ['Rope length', 8, 24, 1, 15], x: ['Side to side', 0, 10, 1, 0], k: ['Bars', 0, 1, 1, 0] }, (S, p) => {
    S.k(0, 16); S.way(8, 0, 0); S.way(14, 0, 0); let a = 16 + p.g * 0.45; for (let q = 0; q < p.n; q++) { const b = p.x * (q & 1 ? -1 : 1); S.rope(a, b, p.l + 1.5, p.l, p.k); for (const e of [-1, 1]) { S.box(a - 0.7, b + e * 9 - 0.7, S.legs ? Math.max(S.low, -50) : -20, a + 0.7, b + e * 9 + 0.7, p.l + 2.4, 'wood', { thin: true }); } S.box(a - 0.6, b - 9, p.l + 2.4, a + 0.6, b + 9, p.l + 3.6, 'wood', { thin: true }); if (q === p.n >> 1 && p.n > 2) S.mark(a, b, 0, 26, 4); else S.way(a, b, -0.5); S.way(a + p.g * 0.45, b * 0.4, 3); a += p.g; } S.end(a - p.g * 0.35, 24, -2, 12);
  });
})();
