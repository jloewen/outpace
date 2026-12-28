// Blocks where the speed has to come from you: surf ramps, plain ramps, balloons, ropes, and platforms with a slow way round.
(() => {
  const { add } = Kit, sin = Math.sin, PI = Math.PI, G = 'Momentum';

  add('plat', 'One platform', 'Running', 'A single platform in whatever size and shape you want', { g: ['Gap before it', 0, 60, 1, 10], L: ['Length', 3, 120, 1, 16], w: ['Width', 2, 80, 1, 12], r: ['Higher or lower', -40, 14, 1, 0], x: ['To the side', -40, 40, 1, 0], k: ['Shape: flat, ring, diamond, steps to the middle', 0, 3, 1, 0] }, (S, p) => {
    S.k(0, 4, 5); S.way(3, 0, 0); const a = 4 + p.g, h = p.r, w = p.w / 2, b = p.x, L = p.L; if (p.k === 1 && L > 9 && p.w > 9) { const t = Math.max(2.5, Math.min(L, p.w) * 0.22); for (const q of [[a, b - w, a + t, b + w], [a + L - t, b - w, a + L, b + w], [a + t, b - w, a + L - t, b - w + t], [a + t, b + w - t, a + L - t, b + w]]) S.box(q[0], q[1], h - 2, q[2], q[3], h, 'top'); S.way(a + t / 2, b, h); S.way(a + L / 2, b + w - t / 2, h); }
    else if (p.k === 2 && L > 6 && p.w > 6) { const N = Math.min(14, Math.ceil(L / 3)); for (let q = 0; q < N; q++) { const t = Math.max(1.4, w * (1 - Math.abs((q + 0.5) / N * 2 - 1))); S.box(a + q * L / N, b - t, h - 2, a + (q + 1) * L / N, b + t, h, q & 1 ? 'alt' : 'top'); } S.way(a + 1, b, h); }
    else { S.k(a, a + L, w, h, b); S.way(a + Math.min(1.5, L / 2), b, h); if (p.k === 3 && L > 12 && p.w > 8) for (let q = 0; q < 3; q++) S.box(a + L * (0.25 + q * 0.09), b - w * (0.7 - q * 0.2), h, a + L * (0.75 - q * 0.09), b + w * (0.7 - q * 0.2), h + 1.2 * (q + 1), q & 1 ? 'alt' : 'accent'); }
    S.way(a + L - Math.min(1, L / 3), b, h); S.end(a + L + 8, 6, h, 5); });

  add('surf', 'Surf ramps', G, 'Big smooth ramps that carry you along. Press into the slope to climb, away from it to drop', { n: ['How many', 1, 6, 1, 2], L: ['Length of each', 60, 400, 10, 180], D: ['Drop of each', 0, 120, 2, 44], x: ['Bend', 0, 60, 2, 0], u: ['Upturn at the end', 0, 14, 1, 3], g: ['Gap', 6, 40, 2, 12], w: ['Size', 12, 40, 1, 24] }, (S, p) => {
    S.k(0, 16, 9); S.way(6, 0, 0); S.way(13, 0, 0); let a = 15, f = -1.5, side = 1; const w = p.w, Y = S.surfY(w, 0.5); // f = height of the riding line, half way down the face
    for (let q = 0; q < p.n; q++) {
      const mid = -side * w / 2, at = t => [a + p.L * t, mid - side * p.x * sin(t * PI) ** 2, f - Y - p.D * t * (2 - t) * 0.8 - p.D * 0.2 * t + (t > 0.8 ? p.u * ((t - 0.8) / 0.2) ** 2 : 0)], line = t => { const e = at(t); return [e[0], e[1] + side * w / 2, e[2] + Y]; };
      S.surf(at, side, w, p.L, ['slide', 'leaf', 'alt'][q % 3]);
      if (q && q === p.n >> 1) { const e = line(0); S.box(e[0] - 9, e[1] - 6, e[2] - 0.2, e[0] - 1, e[1] + 6, e[2] + 1, 'top'); S.mark(e[0] - 4, e[1], e[2] + 1, 30, 2); } // a stand at the head of the middle ramp, to start again from
      const M = Math.max(5, Math.round(p.L / 26)); for (let k = 0; k <= M; k++) S.way(...line(0.02 + k * 0.96 / M));
      for (const t of [0.12, 0.5, 0.88]) { const e = at(t), y = S.surfY(w, 0.3); S.box(e[0] - 2, e[1] + side * w * 0.3 - 2, e[2] + y - 60, e[0] + 2, e[1] + side * w * 0.3 + 2, e[2] + y - 3, 'stone'); }
      const e = line(1); a = e[0] + p.g; f = e[2] - 3; side = -side;
    }
    S.end(a + 2, 40, f - 5, 18);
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
// Every level hides one thing to wear, in a place the way through it never shows: under a platform, down a few steps at its side.
// Nothing here may touch the way through, so it looks for a spot with room all round. Gives where the thing is
Levels.nook = (def, K, all, dense) => {
  if (def.mine || def.hall || def.endless || def.auto || !Levels.HARD[def.id.split('~')[0]] && def.id.split('~')[0] !== 'first' && !def.par) return null;
  let s = 7; for (const c of def.id.split('~')[0]) s = (s * 31 + c.charCodeAt(0)) >>> 0; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, B = all.boxes, movers = all.movers || [];
  const free = (lo, hi) => { for (const L of [B, all.deco]) for (const b of L) { const r = b.r || Math.hypot(...b.h); if (b.x + r < lo[0] || b.x - r > hi[0] || b.y + r < lo[1] || b.y - r > hi[1] || b.z + r < lo[2] || b.z - r > hi[2]) continue; const e = [0, 1, 2].map(a => Math.abs(b.A[0][a]) * b.h[0] + Math.abs(b.A[1][a]) * b.h[1] + Math.abs(b.A[2][a]) * b.h[2]); if (b.x + e[0] > lo[0] && b.x - e[0] < hi[0] && b.y + e[1] > lo[1] && b.y - e[1] < hi[1] && b.z + e[2] > lo[2] && b.z - e[2] < hi[2]) return false; }
    for (const v of all.vols) if (v.lo && v.type !== 'door' ? v.hi[0] > lo[0] && v.lo[0] < hi[0] && v.hi[1] > lo[1] && v.lo[1] < hi[1] && v.hi[2] > lo[2] && v.lo[2] < hi[2] : v.type === 'hoop' && Math.hypot(v.x - (lo[0] + hi[0]) / 2, v.y - (lo[1] + hi[1]) / 2, v.z - (lo[2] + hi[2]) / 2) < 12) return false; return true; };
  const away = (p, r) => dense.every(q => Math.hypot(q[0] - p[0], (q[1] - p[1]) * 1.2, q[2] - p[2]) > r) && movers.every(b => Math.hypot(b.x - p[0], b.y - p[1], b.z - p[2]) > r + 14);
  const slab = (p, h, t = 0.8) => [[p[0] - h, p[1] - t, p[2] - h], [p[0] + h, p[1], p[2] + h]], room = (p, h, up) => free([p[0] - h - 0.6, p[1] - 1.4, p[2] - h - 0.6], [p[0] + h + 0.6, p[1] + up, p[2] + h + 0.6]);
  const make = (steps, c, dir) => { for (const p of steps) { const [a, b] = slab(p, 1.7); K.block(...a, ...b, 'dark'); } const [a, b] = slab(c, 4.4, 1); K.block(...a, ...b, 'dark'); K.block(c[0] - 1, c[1], c[2] - 1, c[0] + 1, c[1] + 0.9, c[2] + 1, 'white'); for (const e of [-1, 1]) { const x = c[0] + dir[0] * -3.4 + dir[2] * e * 3, z = c[2] + dir[2] * -3.4 + dir[0] * e * 3; K.block(x - 0.5, c[1], z - 0.5, x + 0.5, c[1] + 4.2, z + 0.5, 'glow'); } return [c[0], c[1] + 0.9, c[2]]; };
  const lo = Math.floor(dense.length * 0.18), hi = Math.floor(dense.length * 0.86), tries = Array.from({ length: 260 }, () => lo + Math.floor(rnd() * (hi - lo)));
  for (const n of tries) {
    const p = dense[n], b = B.find(b => !b.kind && !b.quad && !b.step && Math.abs(b.A[1][1]) > 0.999 && Math.abs(b.y + b.h[1] - p[1]) < 0.6 && b.h[1] < 5 && Math.abs(p[0] - b.x) < b.h[0] - 1 && Math.abs(p[2] - b.z) < b.h[2] - 1 && Math.min(b.h[0], b.h[2]) > 5 && Math.max(Math.abs(b.A[0][0]), Math.abs(b.A[0][2])) > 0.999); if (!b) continue; const top = b.y + b.h[1];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]].sort(() => rnd() - 0.5)) {
      const e = dx ? b.h[0] : b.h[2], long = dx ? b.h[2] : b.h[0], t0 = (rnd() - 0.5) * Math.max(0, long - 6), at = (out, along, y) => [b.x + dx * (e + out) + dz * along, y, b.z + dz * (e + out) + dx * along], w = rnd() < 0.5 ? 1 : -1, deep = 2 * b.h[1];
      const A = at(4.6, t0, top - 4), C = at(4.6, t0 + w * 7, top - 8 - deep * 0.4), D = at(-5.5, t0 + w * 7, top - 12 - deep);
      if (![A, C].every(q => away(q, 7.5) && room(q, 1.7, 3.5)) || !away(D, 11) || !room(D, 4.4, 6)) continue; return make([A, C], D, [dx, 0, dz]);
    }
  }
  for (const n of tries) { const p = dense[n], q = dense[Math.min(dense.length - 1, n + 1)], l = Math.hypot(q[0] - p[0], q[2] - p[2]); if (l < 2) continue; const w = rnd() < 0.5 ? 1 : -1, sx = -(q[2] - p[2]) / l * w, sz = (q[0] - p[0]) / l * w, at = (o, y) => [p[0] + sx * o, p[1] + y, p[2] + sz * o]; for (const far of [1, 1.3, 1.6, 2.4, 3.2]) { const A = at(12 * far, -5), C = at(21 * far, -11), D = at(33 * Math.min(far, 1.6) + (far > 1.6 ? 21 * (far - 1.6) : 0), -17); if ([A, C].every(q => away(q, 7.5) && room(q, 1.7, 3.5)) && away(D, 11) && room(D, 4.4, 6)) return make([A, C], D, [sx > 0.7 ? 1 : sx < -0.7 ? -1 : 0, 0, sz > 0.7 ? 1 : sz < -0.7 ? -1 : 0]); } }
  // Nowhere under the way through: behind the start, then, and lower
  { const p = dense[0], q = dense[3], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, x = -(q[0] - p[0]) / l, z = -(q[2] - p[2]) / l; for (const from of [10, 16, 24, 34, 46]) for (const side of [0, 14, -14, 26, -26, 40, -40]) for (const up of [0, -8, 8]) { const at = (o, y) => [p[0] + x * o + z * side, p[1] + y + up, p[2] + z * o - x * side], A = at(from, -3), C = at(from + 8, -7), D = at(from + 19, -11); if ([A, C].every(q => room(q, 1.7, 3.5)) && room(D, 4.4, 6)) return make([A, C], D, [x > 0.7 ? 1 : x < -0.7 ? -1 : 0, 0, z > 0.7 ? 1 : z < -0.7 ? -1 : 0]); } }
  // The playhouse, full of toys from wall to wall: a hut on one of them, its door away from the way through
  for (const b of B) {
    if (b.kind || b.quad || Math.abs(b.A[1][1]) < 0.999 || Math.min(b.h[0], b.h[2]) < 4.6) continue; const x = b.x, z = b.z, y = b.y + b.h[1]; let m = 1e9, at = 0; for (const q of dense) { const e = Math.hypot(q[0] - x, q[2] - z); if (e < m) { m = e; at = q[1]; } } if (m < 15 || m > 80 || Math.abs(y - at) > 16) continue;
    const soft = all.vols; all.vols = soft.filter(v => v.type !== 'soft'); const ok = free([x - 4.6, y + 0.3, z - 4.6], [x + 4.6, y + 6.2, z + 4.6]); all.vols = soft; if (!ok) continue;
    K.block(x - 4, y, z - 4, x + 4, y + 5, z - 3, 'dark'); K.block(x - 4, y, z - 3, x - 3, y + 5, z + 4, 'dark'); K.block(x + 3, y, z - 3, x + 4, y + 5, z + 4, 'dark'); K.block(x - 4.5, y + 5, z - 4.5, x + 4.5, y + 6, z + 4.5, 'accent'); return [x, y, z];
  }
  return null;
};
