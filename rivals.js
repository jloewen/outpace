// The four rivals, one for each medal. Each level keeps one or two recorded lines (rivals_d.js), and every rival runs one of them at exactly the time of their medal.
const Rivals = (() => {
  const C = (body, trim, o) => ({ body, trim, eye: 0xffffff, cut: 0, trail: 0, ...o });
  // In the order of the medals: Prism, Gold, Silver, Bronze
  const WHO = [
    { name: 'Mother', medal: 'Prism', tint: 0xc77bff, look: C(0x3b2a7a, 0xff8ae2, { hat: 'council', h1: 0xc77bff, h2: 0xffffff, face: 'more', back: 'god', b1: 0xc77bff, b2: 0x6fe0ff, cut: 6, s1: 0xc77bff, s2: 0x6fe0ff, pat: 6 }) },
    { name: 'Gilded Gary', medal: 'Gold', tint: 0xffc62b, look: C(0x5a3a10, 0xffc62b, { hat: 'crown', face: 'drawer', f1: 0xffc62b, f2: 0xe23b3b, h1: 0xffc62b, h2: 0xe23b3b, cut: 8, s1: 0xe23b3b, s2: 0xffc62b, pat: 4 }) },
    { name: 'Uncle Fork', medal: 'Silver', tint: 0xc9d1dc, look: C(0x4d5872, 0xc9d1dc, { hat: 'top', face: 'apple', h1: 0xc9d1dc, h2: 0x2f8dff, cut: 1, s1: 0xc9d1dc, s2: 0x2f8dff, pat: 1 }) },
    { name: 'Damp Kevin', medal: 'Bronze', tint: 0xd0824a, look: C(0x6b4630, 0xd0824a, { hat: 'tap', back: 'fount', h1: 0xc4532b, h2: 0xe0c08a, cut: 2, s1: 0xc4532b, s2: 0xe0c08a }) }
  ];
  const RATE = 5, OUT = 10, N = 22, FINE = 10, kept = new Map();
  // The line that needs the least speeding up or slowing down
  function lines(id) { const D = id && id.line ? [0, ...id.line] : Rivals.DATA[id.id || id]; if (!D) return []; const L = []; for (let i = 1; i < D.length; i += 2) L.push({ n: D[i], rows: Replay.unpack(D[i + 1], D[i], FINE) }); return L; }
  // Stretched to last T seconds. Slower means slower on the ground first, so that jumps still look like jumps
  function fit(L, T) {
    const { rows: R, n } = L, h = 1 / RATE, on = i => R[i * N + 8] === 2 || R[i * N + 9] & 1 ? 1 : 0, k = T / ((n - 1) * h); let g = k, a = k; if (k > 1.15) { let G = 0; for (let i = 0; i < n - 1; i++) G += on(i) * h; const A = (n - 1) * h - G; a = 1.15; g = G > 0.5 ? (T - A * a) / G : 9; if (g > 2.4) { g = 2.4; a = (T - G * g) / Math.max(0.1, A); } if (G <= 0.5) g = a = k; }
    const w = []; for (let i = 0; i < n - 1; i++) w.push(on(i) ? g : a); const s = w.map((_, i) => { let q = 0, m = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 2, i + 2); j++) { q += w[j]; m++; } return q / m; }), all = s.reduce((q, v) => q + v, 0) * h, at = [0]; for (let i = 0; i < n - 1; i++) at.push(at[i] + s[i] * h * T / all);
    const m = Math.round(T * OUT) + 1, O = new Float32Array(m * N), V = (i, c) => (R[Math.min(n - 1, i + 1) * N + c] - R[Math.max(0, i - 1) * N + c]) / 2, step = T / (m - 1); let i = 0;
    for (let j = 0; j < m; j++) { const t = j === m - 1 ? T : j * step; while (i < n - 2 && at[i + 1] <= t) i++; const f = Math.max(0, Math.min(1, (t - at[i]) / (at[i + 1] - at[i]))), q = f < 0.5 ? i : i + 1, f2 = f * f, f3 = f2 * f, door = Math.hypot(R[i * N + N] - R[i * N], R[i * N + N + 1] - R[i * N + 1], R[i * N + N + 2] - R[i * N + 2]) > 45; for (let c = 0; c < N; c++) O[j * N + c] = R[q * N + c]; if (!door) for (let c = 0; c < 3; c++) { const p0 = R[i * N + c], p1 = R[(i + 1) * N + c], d = p1 - p0, lim = v => Math.abs(v - d) > Math.abs(d) * 0.6 + 0.05 ? d : v; O[j * N + c] = (2 * f3 - 3 * f2 + 1) * p0 + (f3 - 2 * f2 + f) * lim(V(i, c)) + (3 * f2 - 2 * f3) * p1 + (f3 - f2) * lim(V(i + 1, c)); } O[j * N + 21] = t; }
    for (let j = 0; j < m; j++) { const a = Math.max(0, j - 1), b = Math.min(m - 1, j + 1), d = (b - a) * step; const far = Math.hypot(O[b * N] - O[a * N], O[b * N + 1] - O[a * N + 1], O[b * N + 2] - O[a * N + 2]) > 30 && j; for (let c = 0; c < 3; c++) O[j * N + 3 + c] = far ? O[(j - 1) * N + 3 + c] : (O[b * N + c] - O[a * N + c]) / d; const x = O[j * N + 3], z = O[j * N + 5], l = Math.hypot(x, z) || 1; O[j * N + 12] = x / l; O[j * N + 13] = z / l; O[j * N + 14] = O[j * N + 8] === 3 ? 0.5 : -1; O[j * N + 18] = 1; O[j * N + 17] = 1; }
    return { rows: O, n: m, hz: 1 / step };
  }
  // Rival k (0 Prism to 3 Bronze) on level d, as a recording like any other. T is the time to beat
  function get(d, k, T) {
    const key = d.id + (d.line ? d.line[1].slice(0, 40) : '') + k; if (kept.has(key)) return kept.get(key); if (!has(d)) return null; const L = lines(d).sort((a, b) => Math.abs(Math.log(T * RATE / (a.n - 1))) - Math.abs(Math.log(T * RATE / (b.n - 1))))[0], o = { ...fit(L, T), t: T, rev: Levels.rev(d), ev: [], rags: {}, who: WHO[k] }; if (kept.size > 8) kept.clear(); kept.set(key, o); return o;
  }
  const has = d => !!(d.line || !d.mine && Rivals.DATA[d.id] && Rivals.DATA[d.id][0] === Levels.rev(d));
  // When this recording goes through each gate, for the counter while you watch it
  function splits(t, gates) { const S = [0]; let j = 1; for (let n = 1; n < gates.length; n++) { const g = gates[n], side = i => [0, 1, 2].reduce((s, c) => s + (t.rows[i * N + c] - g.p[c]) * g.n[c], 0), near = i => Math.hypot(t.rows[i * N] - g.p[0], t.rows[i * N + 1] - g.p[1], t.rows[i * N + 2] - g.p[2]) < 70; let i = j; while (i < t.n && !(side(i - 1) <= 0 && side(i) > 0 && near(i))) i++; if (i >= t.n) S.push(n === gates.length - 1 ? t.t : 0); else { S.push(t.rows[i * N + 21]); j = i; } } return S; }
  return { WHO, DATA: {}, get, has, splits };
})();
