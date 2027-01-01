// The toolkit the levels are built with. The first eleven live in lv_a.js, lv_b.js and lv_c.js; the rest are put together from blocks (kit.js) in lv_d.js.
// A level is laid like track: a cursor walks forward, every section builds in its own frame (a = forward, b = right, h = up)
// and then moves the cursor on. Along the way it records gates to pass and the route a runner would take.
const Levels = (() => {
  const list = [], P = World.PAT, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // turning right steps through these
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function site(K, all, z, def) {
    let seed = def.seed | 0; const alts = [], r = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const f = { x: 0, y: 0, z: 0, d: 0 }, later = [], gates = [], route = [], keep = []; let strings = 0;
    const zone3 = (...e) => { const p = S.at(e[0], e[1], e[2]), q = S.at(e[3], e[4], e[5]); return { lo: p.map((v, n) => Math.min(v, q[n])), hi: p.map((v, n) => Math.max(v, q[n])) }; };
    const S = {
      ...World.tools(r), P, f, gates, route, keep, clamp, alts, dry: def.dry, reseed(v) { seed = v | 0; }, // alts = other ways past the same stretch: { at: route index where it leaves, r: points }
      at(a, b, h) { const F = DIR[f.d]; if (def.mirror) b = -b; return [f.x + F[0] * a - F[1] * b, f.y + h, f.z + F[1] * a + F[0] * b]; },
      dir(a, b, h) { const F = DIR[f.d]; if (def.mirror) b = -b; return [F[0] * a - F[1] * b, h, F[1] * a + F[0] * b]; },
      get yaw() { const F = DIR[f.d]; return Math.atan2(-F[0], -F[1]); },
      get low() { return (def.sea ?? def.low ?? -200) - f.y; }, // how far down the ground, sea or lava is from here
      // ---------- blocks ----------
      box(a0, b0, h0, a1, b1, h1, m = 'body', o = {}) {
        const p = S.at(a0, b0, h0), q = S.at(a1, b1, h1), lo = p.map((v, n) => Math.min(v, q[n])), hi = p.map((v, n) => Math.max(v, q[n])), n = lo.map((v, k) => Math.max(1, Math.ceil((hi[k] - v) / 90))); if (hi.some((v, k) => v - lo[k] < 0.05)) return;
        const dir = o.dir && [S.dir(...o.dir, 0)[0], S.dir(...o.dir, 0)[2]]; // big things are cut into pieces no wider than a cell
        for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) { const e = (a, t, c) => lo[a] + (hi[a] - lo[a]) * t / c; K.block(e(0, i, n[0]), e(1, j, n[1]), e(2, k, n[2]), e(0, i + 1, n[0]), e(1, j + 1, n[1]), e(2, k + 1, n[2]), m, dir ? { ...o, dir } : o); }
      },
      // A platform that glides go = [a, b, h] either side of where you put it, once every T seconds. ph = where in its swing it starts, 0 to 1
      glide(a0, b0, h0, a1, b1, h1, go, T, ph = 0) { const was = all.boxes.length; S.box(a0, b0, h0, a1, b1, h1, 'accent'); S.box(a0 + 0.8, b0 + 0.8, h0 - 1, a1 - 0.8, b1 - 0.8, h0, 'glow'); for (const b of all.boxes.splice(was)) (all.movers || (all.movers = [])).push(Object.assign(b, { o: [b.x, b.y, b.z], go: S.dir(...go), T, ph, m: null })); },
      // A block that follows a drawn way: there and back, or always on (then it starts again at the beginning). z = half its size
      tram(z, P, T, ph, round) { const w = P.map(q => S.at(...q)), at = []; let l = 0; w.forEach((q, n) => { if (n) l += Math.hypot(...q.map((v, a) => v - w[n - 1][a])); at.push([...q.map((v, a) => v - w[0][a]), l]); }); const [a, b, h] = P[0], was = all.boxes.length; S.box(a - z, b - z, h - 1, a + z, b + z, h, 'accent'); S.box(a - z + 0.8, b - z + 0.8, h - 2, a + z - 0.8, b + z - 0.8, h - 1, 'glow'); for (const q of all.boxes.splice(was)) (all.movers || (all.movers = [])).push(Object.assign(q, { o: [q.x, q.y, q.z], go: [0, 0, 0], T, ph, m: null, path: at, round, s0: -1 })); },
      // Something that keeps going one way for good: from go behind to go ahead of where you put it in T seconds, and round again. build lays its boxes
      train(go, T, ph, build) { const was = all.boxes.length, d0 = all.deco.length; build(); all.deco.length = d0; for (const b of all.boxes.splice(was)) (all.movers || (all.movers = [])).push(Object.assign(b, { o: [b.x, b.y, b.z], go: S.dir(...go), T, ph, m: null, saw: true, rel: true, s0: -1 })); },
      // A floor that carries you along at v = [forward, right] meters a second. Its arrows show which way, and how fast
      belt(a0, b0, a1, b1, h, v) {
        const was = all.boxes.length, d = S.dir(v[0], v[1], 0), p = S.at(a0, b0, h), q = S.at(a1, b1, h); S.box(a0, b0, h - 1.4, a1, b1, h, 'dark'); for (const b of all.boxes.slice(was)) Object.assign(b, { go: [0, 0, 0], rel: true, m: [d[0] / 120, 0, d[2] / 120] });
        for (const e of [b0, b1]) S.deco(a0, e - 0.25, h - 1.5, a1, e + 0.25, h + 0.06, 'glow'); (all.belts || (all.belts = [])).push({ lo: [Math.min(p[0], q[0]), h + f.y, Math.min(p[2], q[2])], hi: [Math.max(p[0], q[0]), 0, Math.max(p[2], q[2])], v: [d[0], d[2]] });
      },
      // A rail through the given points, smoothed. o.pow = it brings you up to that speed. o.side = not the main way, so no lights along it. o.legs = how far apart its posts are
      rail(pts, o = {}) {
        const { R, vols } = World.railOf(pts.map(p => S.at(...p)), { ...o, to: o.to && S.at(...o.to) }), P = R.P, L = R.S; (all.rails || (all.rails = [])).push(R); for (const v of vols) { v.id = 5e8 + strings++; all.vols.push(v); }
        const every = o.legs ?? 26; for (let n = 0, w = o.side ? 1e9 : 0, g = 12; n < P.length; n++) { const p = P[n]; if (L[n] >= w || (n === P.length - 1 && !o.side)) { route.push(p.slice()); w = L[n] + 14; } if (every && L[n] >= g && L[n] < R.len - 4) { g = L[n] + every; const y = S.legs ? (def.sea ?? def.low ?? p[1] - 60) - 1 : p[1] - 16; K.block(p[0] - 0.35, Math.max(y, p[1] - 120), p[2] - 0.35, p[0] + 0.35, p[1] - 0.6, p[2] + 0.35, 'dark', { deco: true }); } }
        return R;
      },
      deco(a0, b0, h0, a1, b1, h1, m = 'accent') { S.box(a0, b0, h0, a1, b1, h1, m, { deco: true }); },
      // Slope forward from (a0,h0) to (a1,h1), b0..b1 wide
      ramp(a0, h0, a1, h1, b0, b1, m = 'top', o = {}) {
        const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 45)); for (let k = 0; k < n; k++) { const e = (x, y, t) => x + (y - x) * t / n, w = (b0 + b1) / 2, p = S.at(e(a0, a1, k), w, e(h0, h1, k)), q = S.at(e(a0, a1, k + 1), w, e(h0, h1, k + 1)), ax = DIR[f.d][0] ? 0 : 1; K.slope(ax, p[ax ? 2 : 0], p[1], q[ax ? 2 : 0], q[1], p[ax ? 0 : 2], Math.abs(b1 - b0), m, o); }
      },
      // Slope sideways from (b0,h0) to (b1,h1), a0..a1 wide
      cross(b0, h0, b1, h1, a0, a1, m = 'top', o = {}) { const w = (a0 + a1) / 2, p = S.at(w, b0, h0), q = S.at(w, b1, h1), ax = DIR[f.d][0] ? 1 : 0; K.slope(ax, p[ax ? 2 : 0], p[1], q[ax ? 2 : 0], q[1], p[ax ? 0 : 2], Math.abs(a1 - a0), m, o); },
      // A blue slide with an easy lip and a long run-out. bend(t) = sideways shift
      slide(a0, h0, a1, h1, o = {}) {
        const lip = o.lip ?? 0.08, run = o.run ?? 0.3, w = o.w || 10, n = o.n || Math.max(8, Math.round((a1 - a0) / 6)), area = 1 - (lip + run) / 2, prof = t => (t < lip ? t * t / (2 * lip) : t < 1 - run ? t - lip / 2 : area - (1 - t) * (1 - t) / (2 * run)) / area, y = t => h0 + (h1 - h0) * prof(t), bend = o.bend || (() => 0);
        for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, b = (o.b || 0) + bend((t0 + t1) / 2), wd = (o.wide ? o.wide((t0 + t1) / 2) : w) / 2; if (o.skip && o.skip((t0 + t1) / 2)) continue; S.ramp(a0 + (a1 - a0) * t0, y(t0), a0 + (a1 - a0) * t1, y(t1), b - wd, b + wd, 'slide'); if (o.rail) for (const s of [-1, 1]) S.box(a0 + (a1 - a0) * t0, b + s * wd, Math.min(y(t0), y(t1)) - 2, a0 + (a1 - a0) * t1, b + s * (wd + 1), Math.max(y(t0), y(t1)) + (o.rail === true ? 0.8 : o.rail), o.railM || 'trim'); }
        S.way(a0, (o.b || 0) + bend(0), h0); for (const t of [0.25, 0.5, 0.75, 1]) S.way(a0 + (a1 - a0) * t, (o.b || 0) + bend(t), y(t)); return t => y(t);
      },
      // Curved ramp with a yellow lip: 20 m long, 11.2 m high. Your speed becomes height
      launch(a, b, h, wide = 10, pow = 1) { const p = S.at(a, b, h), F = DIR[f.d], ax = F[0] ? 0 : 1; K.launch(ax, p[ax ? 2 : 0], F[0] + F[1], p[1], p[ax ? 0 : 2], wide, pow); S.way(a, b, h); S.way(a + 19, b, h + 11); },
      // Where a launch lip should throw you. land = touch down there, otherwise fly through it
      aim(a0, b, h0, a1, to, land) { const w = zone3(a0, b - 7, h0, a1, b + 7, h0 + 14); all.vols.push({ id: 5e8 + strings++, type: 'aim', ...w, to: S.at(...to), land: !!land }); },
      // Speed ramp: steep, striped, and only climbable if you arrive fast enough. Holds your speed all the way up
      rush(a0, a1, H, b0, b1, o = {}) {
        const L = a1 - a0, lip = o.lip ?? 0.25, area = 1 - lip, prof = o.easy ? t => t : t => (t < lip ? t * t / (2 * lip) : t < 1 - lip ? t - lip / 2 : area - (1 - t) * (1 - t) / (2 * lip)) / area, h0 = o.h || 0, n = Math.round(L / 2.8), b = (b0 + b1) / 2, w = (b1 - b0) / 2, F = S.dir(1, 0, 0), R = S.dir(0, 1, 0);
        if (!o.easy) { for (let k = 0; k < n; k++) { const x = a0 + L * k / n, y = a0 + L * (k + 1) / n, u = h0 + H * prof(k / n), v = h0 + H * prof((k + 1) / n); S.ramp(x, u, y, v, b0, b1, k % 3 ? 'accent' : 'white'); for (const s of [-1, 1]) S.deco(x, b + s * (w + 0.3) - 0.3, u - 0.6, y, b + s * (w + 0.3) + 0.3, v + 0.5, 'glow'); }
          for (const s of [-1, 1]) S.deco(a0 - 0.5, b + s * (w + 1) - 0.6, h0, a0 + 0.7, b + s * (w + 1) + 0.6, h0 + 9, 'accent'); S.deco(a0 - 0.5, b0 - 1.6, h0 + 9, a0 + 0.7, b1 + 1.6, h0 + 10.6, 'glow'); }
        all.vols.push({ id: 5e8 + strings++, type: 'rush', ...zone3(a0, b0, h0, a1, b1, h0 + H), o: S.at(a0, b, h0), F: [F[0], F[2]], R: [R[0], R[2]], L, H, w: w - 0.3, prof, min: Levels.slow && !o.easy ? 1e9 : o.min || 28, easy: !!o.easy });
        if (!o.easy) for (const t of [0, 0.25, 0.5, 0.75, 1]) S.way(a0 + L * t, b, h0 + H * prof(t));
      },
      // A real curve: a quarter circle of radius R, with an arrow board you can read from the straight before it.
      // tier 1 = easy (wide, with a run-off strip outside), 2 = tighter, 3 = hard. The cursor comes out at the far end, turned
      curve(turn, R, o = {}) {
        const tier = o.tier || 1, wi = o.wi || o.w || 11, wo = o.wo || o.w || 11, off = o.off ?? [0, 9, 4, 0][tier], hue = 'hoop' + tier, deep = o.deep || 9, st = 2.5, arc = (r, g) => [Math.sin(g) * r, turn * (R - Math.cos(g) * r)];
        const sector = (ri, ro, m, h0, h1) => { for (let a = 0; a < ro; a += st) { const e = Math.min(ro, a + st), yo = Math.sqrt(Math.max(0, ro * ro - a * a)), yi = e < ri ? Math.sqrt(ri * ri - e * e) : 0; if (yo - yi > 0.1) S.box(a, turn * (R - yo), h0, e, turn * (R - yi), h1, m); } };
        sector(R - wi, R + wo, o.m || 'top', -2, 0); if (off) sector(R + wo, R + wo + off, o.edge || 'alt', -2, -0.02); sector(R - wi + 2, R + wo - 2, o.under || 'body', -deep, -2);
        if (o.legs !== false) for (let k = 1; k < 4; k++) { const [a, b] = arc(R, k * Math.PI / 8); S.box(a - 3, b - 3, def.sea !== undefined ? S.low - 1 : -70, a + 3, b + 3, -deep, 'stone'); }
        const N = Math.round(R / 3); for (let k = 0; k < N; k++) { const g = (k + 0.5) / N * Math.PI / 2; for (const [r, m, s] of [[R - wi + 0.6, 'white', 0.6], [R + wo - 0.6, tier > 1 ? hue : 'white', tier > 1 ? 0.8 : 0.6]]) { const [a, b] = arc(r, g); S.deco(a - s, b - s, 0, a + s, b + s, 0.25, m); } if (k % 2 && tier > 1) { const [a, b] = arc(R, g); S.deco(a - 0.7, b - 0.7, 0, a + 0.7, b + 0.7, 0.06, hue); } }
        // An easy corner has one sign. The tighter it gets, the more there is to read: colored edge and floor marks, then more signs
        // Arrow on a board: rows of boxes. ax 0 faces the straight, ax 1 faces along it
        const board = (a, b, h, u, ax, n) => { const put = (x0, x1, y0, y1, d0, d1, m) => ax ? S.deco(a + x0, b + turn * d0, y0, a + x1, b + turn * d1, y1, m) : S.deco(a + d0, b + turn * x0, y0, a + d1, b + turn * x1, y1, m), W = (4 + n * 4) * u; put(-W, W, h - 5.6 * u, h + 5.6 * u, 0.2, 1.2, 'dark');
          for (let q = 0; q < n; q++) for (let r = -4; r <= 4; r++) { const x = (q - (n - 1) / 2) * 7 * u, t = (4.5 - Math.abs(r)) * 1.05 * u; if (n === 1) put(Math.abs(r) <= 1 ? -6 * u : 0, t + 0.4 * u, h + (r - 0.5) * u, h + (r + 0.5) * u, -0.3, 0.2, hue); else put(x - 4 * u + t, x + t, h + (r - 0.5) * u, h + (r + 0.5) * u, -0.3, 0.2, hue); } };
        const far = R + wo + off + 7; board(far, 0, 15, 1.9, 0, tier); S.box(far + 0.3, -1.5, -30, far + 1.1, 1.5, 5, 'stone', { deco: true });
        if (tier > 2) for (const g of [0.55, 0.95]) { const [a, b] = arc(R + wo + off + 3, g); board(a, b, 5.5, 0.62, 0, tier); } // smaller ones round the outside
        const L = zone3(-8, turn * -(wo + off), -3, R + wo + off, turn * (R + 6), 14); all.vols.push({ id: 5e8 + strings++, type: 'turn', ...L, R, tier, o: S.at(0, 0, 0), F: S.dir(1, 0, 0), side: S.dir(0, turn, 0) });
        for (let k = 1; k < 6; k++) S.way(...arc(R, k * Math.PI / 12), 0); for (let k = 0; k < 10; k++) for (const r of [R + wo + off, R - wi]) keep.push(S.at(...arc(r, k * Math.PI / 18), 0)); keep.push(S.at(far, -14, 0), S.at(far, 14, 0));
        S.go(R, turn * R, 0, turn);
      },
      // A jet stream along a0..a1. mid(a) = [sideways, height] of its center line; gates = targets at { a, b, h }
      stream(a0, a1, mid, gates) { const F = S.dir(1, 0, 0), R = S.dir(0, 1, 0), z = zone3(a0 - 3, -24, -22, a1, 24, mid(a1)[1] + 24); all.vols.push({ id: 5e8 + strings++, type: 'stream', ...z, v: [F[0] * 44, 0, F[2] * 44], o: S.at(0, 0, 0), F: [F[0], F[2]], R: [R[0], R[2]], a0: a0 - 3, a1, mid, gates }); },
      // Walls in here never floor you: hit one fast and the speed goes up it. still = it just stops you, and you slide on down
      soft(a0, b0, h0, a1, b1, h1, still) { all.vols.push({ id: 5e8 + strings++, type: 'soft', still, ...zone3(a0, b0, h0, a1, b1, h1) }); },
      // A surf ramp: smooth, steep at the top and nearly flat at the bottom, so it catches you. at(t) = [a, b, h] of its top edge for t from 0 to 1, side = which way it faces, w = how wide.
      // surfY(w, k) = how far below the top edge it is, k of the way across
      surfY: (w, k) => -w * (1.25 * k - 0.525 * k * k),
      surf(at, side, w, len, m = 'slide') {
        const N = Math.max(4, Math.round(len / 9)), J = 7, unit = v => { const l = Math.hypot(...v) || 1; return v.map(k => k / l); }, sub = (p, q) => p.map((v, n) => v - q[n]), X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], G = [];
        for (let i = 0; i <= N; i++) { const e = at(i / N), r = []; for (let j = 0; j <= J; j++) r.push(S.at(e[0], e[1] + side * w * j / J, e[2] + S.surfY(w, j / J))); G.push(r); }
        for (let i = 0; i < N; i++) for (let j = 0; j < J; j++) {
          let q = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]], rim = (j ? 0 : 1) | (i === N - 1 ? 2 : 0) | (j === J - 1 ? 4 : 0) | (i ? 0 : 8); const F = unit(sub(q[1], q[0]).map((v, n) => v + q[2][n] - q[3][n])), c0 = sub(q[3], q[0]).map((v, n) => v + q[2][n] - q[1][n]), k = c0[0] * F[0] + c0[1] * F[1] + c0[2] * F[2], C = unit(c0.map((v, n) => v - F[n] * k)); let U = X(F, C); if (U[1] < 0) U = U.map(v => -v);
          const mid = [0, 1, 2].map(n => (q[0][n] + q[1][n] + q[2][n] + q[3][n]) / 4 - U[n] * 0.5), hw = (Math.hypot(...sub(q[3], q[0])) + Math.hypot(...sub(q[2], q[1]))) / 4 + 0.03, hl = (Math.hypot(...sub(q[1], q[0])) + Math.hypot(...sub(q[2], q[3]))) / 4 + 0.03;
          const n = X(sub(q[1], q[0]), sub(q[2], q[0])); if (n[1] < 0) { q = [q[3], q[2], q[1], q[0]]; rim = (rim & 4 ? 1 : 0) | (rim & 2) | (rim & 1 ? 4 : 0) | (rim & 8); }
          K.solid(mid, [hw, 0.5, hl], [C, U, F], { kind: 'surf', quad: q, rim, top: j === 0, m: j === 0 ? 'white' : j === J - 1 ? 'accent' : j === 3 ? 'top' : i >> 1 & 1 ? m : 'slide' });
        }
      },
      rope(a, b, h, len, bar) { const o = S.at(a, b, h); all.vols.push({ id: 5e8 + strings++, type: 'rope', o, len, bar: !!bar, ...zone3(a - 3, b - 3, h - len - 3, a + 3, b + 3, h) }); S.box(a - 1.4, b - 1.4, h, a + 1.4, b + 1.4, h + 1.2, 'dark'); },
      // A door. Go in at (a, b, h) and you come out at to, just as fast and facing the same way. sky = whose colors the sky takes on
      door(a, b, h, to, sky, w = 5, high = 13) { const p = S.at(a, b, h), q = S.at(...to), F = S.dir(1, 0, 0); all.vols.push({ id: 5e8 + strings++, type: 'door', ...zone3(a - 0.2, b - w, h - 1.5, a + 3, b + w, h + high), F: [F[0], F[2]], off: q.map((v, n) => v - p[n]), sky }); },
      balloon(a, b, h, r = 2.4) { all.vols.push({ id: 5e8 + strings++, type: 'balloon', o: S.at(a, b, h), r, ...zone3(a - r - 14, b - r - 14, h - r - 14, a + r + 14, b + r + 14, h + r + 14) }); },
      // A ramp that only sends you the way it points. It adds nothing: how far you fly is up to the speed you bring
      lift(a, b, h, L = 12, H = 5, wide = 9) { const n = 4, y = t => H * t * t; for (let q = 0; q < n; q++) S.ramp(a + L * q / n, h + y(q / n), a + L * (q + 1) / n, h + y((q + 1) / n), b - wide / 2, b + wide / 2, q === n - 1 ? 'alt' : 'top'); },
      // Two ways up, side by side: a speed ramp straight ahead, and a slower way beside it
      climb(H, o) {
        const w = o.w, n = route.length; o.floor(0, o.foot, w, 0); S.rush(o.foot - 1, o.top, H, -w + 2, w - 2); o.floor(o.top - 0.5, o.len, w, H); S.way(o.top + 4, 0, H);
        const fast = route.splice(n), F = { ...f }, p = S.at(0, o.side, 0); f.x = p[0]; f.z = p[2]; S.way(4, 0, 0); o.slow(); Object.assign(f, F); const slow = route.splice(n); keep.push(...slow); route.push(...(Levels.slow ? slow : fast)); keep.push(...fast);
      },
      // Low kicker, 10 m long and 5 m high, for hops
      kick(a, b, h, wide = 8, pow = 0.6, to) { if (to) S.aim(a + 3, b, h, a + 13, to, true); S.ramp(a, h, a + 6, h + 1.5, b - wide / 2, b + wide / 2, 'slide'); S.ramp(a + 6, h + 1.5, a + 10, h + 5, b - wide / 2, b + wide / 2, 'up', { kind: 'launch', pow }); S.way(a, b, h); S.way(a + 9, b, h + 5); },
      pad(a, b, h, rise = 14, size = 5) { S.box(a - size / 2 - 0.5, b - size / 2 - 0.5, h - 1.5, a + size / 2 + 0.5, b + size / 2 + 0.5, h - 0.25, 'white'); S.box(a - size / 2, b - size / 2, h - 1, a + size / 2, b + size / 2, h, 'up', { kind: 'pad', pow: Math.sqrt(52 * rise) }); },
      // The inside of a kick shaft: a pad to start you off, and ledges to grab or rest on, so skill is speed rather than a wall you can't pass
      shaft(a, half, H, w = 7) { S.soft(a - 13, -half - 1, -1, a + 11, half + 1, H + 6); S.pad(a, 0, 0.6, 17, 4); S.way(a - 6, 0, 0); S.way(a, 0, 0.6); let s = 1; for (let h = 10; h < H - 5; h += 9) { S.box(a - w / 2, s * half, h - 1.2, a + w / 2, s * (half - 2.6), h, 'white'); S.way(a, s * (half - 2), h); s = -s; } },
      boost(a0, b0, a1, b1, h, pow = 32, dir = [1, 0]) { S.box(a0, b0, h - 0.4, a1, b1, h + 0.12, 'boost', { kind: 'boost', dir, pow }); },
      wall(a0, b0, h0, a1, b1, h1) { S.box(a0, b0, h0, a1, b1, h1, 'wall'); },
      wind(a0, b0, h0, a1, b1, h1, v, bare) {
        const p = S.at(a0, b0, h0), q = S.at(a1, b1, h1); all.vols.push({ id: 5e8 + strings++, type: 'wind', lo: p.map((x, n) => Math.min(x, q[n])), hi: p.map((x, n) => Math.max(x, q[n])), v: S.dir(v[0], v[1], v[2]) }); if (bare) return;
        const n = clamp((a1 - a0) * (b1 - b0) * (h1 - h0) / 150 | 0, 8, 60), L = Math.hypot(...v) || 1; for (let m = 0; m < n; m++) { const c = [S.num(a0, a1), S.num(b0, b1), S.num(h0, h1)], q = v.map(x => 0.2 + Math.abs(x) / L * 4); S.deco(c[0], c[1], c[2], c[0] + q[0], c[1] + q[1], c[2] + q[2], 'white'); }
      },
      // A string of hoops through the given points. tier = 1..3 or n => tier. cap = top speed along it
      hoops(pts, o = {}) {
        const Q = pts.map(p => S.at(...p)), str = 'L' + strings++, unit = (a, b) => { const v = b.map((x, n) => x - a[n]), l = Math.hypot(...v) || 1; return v.map(x => x / l); };
        Q.forEach((p, n) => { const tier = typeof o.tier === 'function' ? o.tier(n, Q.length) : o.tier || (n === Q.length - 1 ? 2 : 1); all.vols.push({ id: 5e8 + strings++, type: 'hoop', x: p[0], y: p[1], z: p[2], d: o.dir ? S.dir(...o.dir) : Q.length > 1 ? unit(Q[Math.max(0, n - 1)], Q[Math.min(Q.length - 1, n + 1)]) : S.dir(1, 0, 0), rad: o.rad || 4.4, tier, cap: (typeof o.cap === 'function' ? o.cap(n, Q.length) : o.cap) || 80, str, next: Q[n + 1], prev: Q[n - 1] }); S.way(...pts[n].map((v, k) => k === 2 ? v - 0.9 : v)); });
      },
      tree(a, b, h, k = 1) { const t = S.num(3, 6) * k, w = S.num(4, 7) * k; S.box(a - 0.5 * k, b - 0.5 * k, h, a + 0.5 * k, b + 0.5 * k, h + t, 'wood', { thin: true }); S.box(a - w / 2, b - w / 2, h + t, a + w / 2, b + w / 2, h + t + 2.4 * k, 'leaf', { thin: true }); S.box(a - w / 4, b - w / 4, h + t + 2.4 * k, a + w / 4, b + w / 4, h + t + 4 * k, 'leaf', { thin: true }); },
      // ---------- layout ----------
      way(a, b, h) { route.push(S.at(a, b, h)); },
      go(a, b, h, turn = 0) { const p = S.at(a, b, h); f.x = p[0]; f.y = p[1]; f.z = p[2]; f.d = (f.d + (def.mirror ? -turn : turn) + 4) % 4; S.way(0, 0, 0); },
      // Scenery, kept only if it stays clear of the route. fn builds it with the cursor standing at that spot
      far(a, b, h, radius, fn) { later.push({ f: { x: 0, y: 0, z: 0, d: f.d }, p: S.at(a, b, h), radius, fn }); },
      // Scenery sprinkled along a stretch
      // Builds something and takes it away again, so everything after it stays exactly where it was
      unseen(fn) { return s => { const n = all.boxes.length, d = all.deco.length; fn(s); all.boxes.length = n; all.deco.length = d; }; },
      sprinkle(n, a0, a1, b0, b1, radius, fn) { for (let k = 0; k < n; k++) S.far(S.num(a0, a1), S.num(b0, b1) * S.pick([1, -1]), 0, radius, fn); },
      // A checkpoint on solid ground, 14 m long. The first one is the start, the last the finish.
      // Two kinds: a sky gate (tall) stands wherever the section before it throws you into the air, and counts at any height;
      // a ground gate is just its frame. What you see is exactly what counts
      gate(kind = 'check', o = {}) {
        const w = o.w || 9, len = o.len || 14, m = kind === 'check' ? 'glow' : 'white', n = gates.length, c = S.at(6, 0, 0), k = kind === 'finish' ? 1.35 : 1;
        const thrown = v => v.type === 'aim' ? Math.hypot(v.to[0] - c[0], v.to[2] - c[2]) : v.type === 'hoop' ? Math.hypot(v.x - c[0], v.z - c[2]) : v.type === 'stream' || v.type === 'rush' ? Math.hypot((v.lo[0] + v.hi[0]) / 2 - c[0], (v.lo[2] + v.hi[2]) / 2 - c[2]) - 30 : 1e9;
        const tall = n > 0 && (o.tall ?? def.tall ?? def.sky ?? all.vols.some(v => thrown(v) < 100)), W = tall ? o.side || 20 : w + 2, up = tall ? o.up || 400 : 14 * k - 4;
        if (!o.bare) S.box(0, -w, -2, len, w, 0, o.m || 'top');
        gates.push({ kind, tall, p: S.at(6, 0, 4), stand: S.at(3, 0, 0.05), near: true, n: S.dir(1, 0, 0), side: W + 1, up, yaw: S.yaw, route: route.length }); S.way(2, 0, 0); S.way(6, 0, 0);
        const c1 = kind === 'check' ? m : 'white', c2 = kind === 'check' ? 'white' : 'dark', H = tall ? Math.min(up, 60) : 12 * k, step = tall ? 4 : 2 * k, r = tall ? 1.6 : 0.9;
        for (const s of [-1, 1]) for (let y = tall ? -8 : 0, q = 0; y < H; y += step, q++) S.box(6 - r, s * W - r, y, 6 + r, s * W + r, Math.min(H, y + step), q & 1 ? c2 : c1, { deco: true });
        if (!tall) for (let q = 0; q < 10; q++) { const b0 = -W - 0.9 + (2 * W + 1.8) * q / 10, b1 = -W - 0.9 + (2 * W + 1.8) * (q + 1) / 10; S.deco(5, b0, 12 * k, 7, b1, 14 * k, q & 1 ? c2 : c1); if (kind !== 'check') S.deco(5, b0, 14 * k, 7, b1, 16 * k, q & 1 ? c1 : c2); }
        if (kind !== 'check') for (let q = 0; q < 6; q++) S.deco(5.5, -w + q * w / 3, 0.01, 6.5, -w + (q + 1) * w / 3, 0.08, q & 1 ? 'dark' : 'white');
        if (n && kind === 'check') S.deco(-0.4, -w, -1.4, 0, w, -0.4, 'glow'); if (!o.stay) S.go(len, 0, 0);
      },
      // A small ground gate in the middle of a section, standing in the gap you are meant to take. w = half width.
      // stand = where you come back to, if just in front of it won't do. high = clearance, for stretches you cross in the air
      mark(a, b, h, w = 4, o = {}) {
        const H = o.tall ? 44 : o.high || 10, at = o.stand || [a - (o.back || 6), b, h + (o.drop || 0)], b0 = b; b = o.mid ?? b; // mid = the middle of the gate, when the way runs to one side of it
         gates.push({ kind: 'check', mark: true, tall: !!o.tall, p: S.at(a, b, h + 4), stand: S.at(at[0], at[1], at[2] + 0.05), near: !o.stand, n: S.dir(1, 0, 0), side: w + 1, up: o.tall ? 400 : H - 3, yaw: S.yaw, route: route.length }); S.way(a, b0, h);
        for (const s of [-1, 1]) for (let q = 0; q < H / 2; q++) S.deco(a - 0.6, b + s * (w + 0.3) - 0.45, h + q * 2, a + 0.6, b + s * (w + 0.3) + 0.45, h + q * 2 + 2, q & 1 ? 'white' : 'glow');
        if (!o.tall) for (let q = 0; q < 6; q++) S.deco(a - 0.6, b - w - 0.75 + (2 * w + 1.5) * q / 6, h + H, a + 0.6, b - w - 0.75 + (2 * w + 1.5) * (q + 1) / 6, h + H + 1, q & 1 ? 'white' : 'glow');
      },
      // A checkpoint you fall through. The cursor stays put; h is its height, and you wait on a ledge at (a,b) if you come back
      // A patch of ground as world x0, z0, x1, z1
      zone(a0, b0, a1, b1, a = 0) { const p = S.at(a0 + a, b0, 0), q = S.at(a1 + a, b1, 0); return [Math.min(p[0], q[0]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[2], q[2])]; },
      drop(h, ledge, o = {}) { const R = o.R || 24; gates.push({ zones: [S.zone(-R - 1, -R - 1, R + 1, R + 1, o.a || 0)], kind: o.kind || 'check', p: S.at(o.a || 0, o.b || 0, h), stand: S.at(ledge[0], ledge[1], ledge[2] + 0.05), near: false, n: [0, -1, 0], side: o.side || 60, up: 0, yaw: S.yaw, route: route.length }); },      sea(m, tile = 90, pad = 420) { S.seaOf = { m, tile, pad }; }
    };
    // Boxes that are only there on some laps. laps = numbers from 0 to 3, and round again after the fourth
    S.onLaps = (laps, build) => { const was = all.boxes.length, d0 = all.deco.length; build(); all.deco.length = d0; for (const b of all.boxes.splice(was)) (all.movers || (all.movers = [])).push(Object.assign(b, { o: [b.x, b.y, b.z], go: [0, 0, 0], T: 1, ph: 0, m: null, laps })); };
    S.wayOn = (laps, a, b, h) => { const p = S.at(a, b, h); p.laps = laps; route.push(p); };
    // The same lap over and over: the way and its gates are written down once for each lap, so the clock, the rivals and the lights need not know about laps
    const lapped = () => {
      const N = def.laps || 1; if (N < 2 && !route.some(p => p.laps)) return 0; const R0 = route.splice(0), G0 = gates.splice(0), one = R0.length;
      for (let L = 0; L < N; L++) { const at = [], base = route.length; R0.forEach((p, n) => { at[n] = route.length; if (!p.laps || p.laps.includes(L & 3)) route.push(p.slice()); }); at[one] = route.length; if (L === 0) lapped.one = route.length;
        G0.forEach((g, n) => { if (!n && L) gates.push({ ...g, kind: 'lap', home: true, tall: false, side: 26, up: 70, lap: L, route: base + 1 }); else gates.push({ ...g, lap: L, route: Math.min(at[Math.min(g.route, one)], route.length - 1) }); }); }
      if (N > 1) { const g = G0[0]; for (const p of R0.slice(0, 3)) route.push(p.slice()); gates.push({ ...g, kind: 'finish', home: true, lap: N - 1, side: 26, up: 70, tall: false, route: route.length - 2 }); } return lapped.one;
    };
    S.finish = () => {
      // Scenery last, once the whole route is known
      const one = lapped(), dense = []; for (let n = 1; n < route.length; n++) { const a = route[n - 1], b = route[n], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = Math.max(1, Math.ceil(l / 12)); for (let k = 0; k < m; k++) dense.push(a.map((v, q) => v + (b[q] - v) * k / m)); }
      for (const g of later) { if (dense.some(p => Math.hypot(p[0] - g.p[0], p[2] - g.p[2]) < g.radius + 16) || keep.some(p => Math.hypot(p[0] - g.p[0], p[2] - g.p[2]) < g.radius + 16)) continue; Object.assign(f, { x: g.p[0], y: g.p[1], z: g.p[2], d: g.f.d }); g.fn(S); }
      if (S.seaOf) { const xs = route.map(p => p[0]), zs = route.map(p => p[2]), { tile, pad } = S.seaOf, y = def.sea, m = z && z.sea !== undefined && z.sea !== null && z.sea !== false ? [z.sea, S.seaOf.m[1], z.sea] : S.seaOf.m; for (let x = Math.min(...xs) - pad; x < Math.max(...xs) + pad; x += tile) for (let zz = Math.min(...zs) - pad; zz < Math.max(...zs) + pad; zz += tile) K.block(x, y - 3, zz, x + tile, y, zz + tile, m); }
      if (def.open) gates.forEach(g => { g.dead = -8; }); else
      // Falling this far below the stretch you're on sends you back to the last gate
      gates.forEach((g, n) => { const e = gates[Math.min(n + 1, gates.length - 1)]; let lo = Infinity; for (let k = Math.max(0, g.route - 1); k <= Math.min(route.length - 1, e.route + 1); k++) lo = Math.min(lo, route[k][1]); for (const w of alts) if (w.at >= g.route - 1 && w.at <= e.route) for (const p of w.r) lo = Math.min(lo, p[1]); g.dead = Math.max(lo - (def.fall || 42), def.sea !== undefined ? def.sea + 1.2 : -1e9); });
      // The last hoop of a string turns halfway toward the platform it throws you at
      for (const v of all.vols) if (v.type === 'hoop' && v.str && !v.next && v.prev && Math.abs(v.d[1]) < 0.8) { const i = route.findIndex(r => Math.hypot(r[0] - v.x, r[1] + 0.9 - v.y, r[2] - v.z) < 2), r = route[i + 1]; if (i < 0 || !r) continue; const e = [r[0] - v.x, 0, r[2] - v.z], l = Math.hypot(...e); if (l < 4) continue; const q = v.d.map((x, n) => x + e[n] / l), m = Math.hypot(...q); if (m > 0.5) v.d = q.map(x => x / m); }
      let len = 0; for (let n = 1; n < route.length; n++) len += Math.hypot(...route[n].map((v, k) => v - route[n - 1][k]));
      if (Levels.monument) Levels.monument(S, def, dense, keep); const find = def.dry || !Levels.nook ? null : Levels.nook(def, K, all, dense);
      // Lights along the line, wherever the level isn't already leading you by the hand
      const lights = [], busy = q => gates.some(g => Math.hypot(g.p[0] - q[0], g.p[2] - q[2]) < 5 && Math.abs(g.p[1] - q[1]) < 9) || all.vols.some(v => v.type === 'hoop' ? Math.hypot(v.x - q[0], v.y - q[1], v.z - q[2]) < 12 : (v.type === 'stream' || v.type === 'rush' || v.type === 'wind') && q.every((x, n) => x > v.lo[n] - 1 && x < v.hi[n] + 1));
      if (!def.free) route.forEach((q, n) => { const l = lights[lights.length - 1]; if (n < 2 || (l && Math.hypot(l.x - q[0], l.y - q[1] - 1.1, l.z - q[2]) < 9) || busy(q)) return; lights.push({ x: q[0], y: q[1] + 1.1, z: q[2], route: n }); }); if (alts.length) { for (const w of alts) { let l = null; for (const q of w.r) if (!busy(q) && !(l && Math.hypot(l[0] - q[0], l[1] - q[1], l[2] - q[2]) < 9)) { l = q; lights.push({ x: q[0], y: q[1] + 1.1, z: q[2], route: w.at }); } } lights.sort((p, q) => p.route - q.route); }
      return { def, gates, route, alts, lights, find, length: Math.round(len), laps: def.laps || 1, one: one || route.length };
    };
    return S;
  }
  const ready = def => { def.make = (K, all, z) => { const S = site(K, all, z, def); if (Kit.LAST[def.id]) { const g = S.gate; S.gate = (k, o) => { if (k === 'finish') Kit.tail(S, def); return g(k, o); }; } def.build(S); return S.finish(); }; return def; };
  // Levels that are darker, hazier or wetter than their colors, most with a lit path to follow: hour, air (1 = usual, less = hazier), what comes down, path
  const HOURS = Object.fromEntries('skyline night 1 - 1|livewire dark 1 - 1|firefly night .8 sparks 1|railgun dark 1 - 1|lightspeed night 1.1 - 1|meteor dark .8 embers 1|abbey mist .6 - 1|whiteout mist .5 snow 1|bamboo night .8 sparks 1|moonwalk dark 1.1 - 1|works dusk .7 embers 1|meltdown night .8 embers 1|shapeshift dark .9 - 1|harbour storm .7 rain 1|expresslane night 1 - 1|clock night .9 - 1|leaves gold 1 leaves 0|bobsled mist .75 snow 0|kites day 1.2 petals 0|well dark .8 - 1|rushhour night 1 rain 1'.split('|').map(t => { const [id, hour, air, drops, path] = t.split(' '); return [id, { hour, air: +air, drops: drops === '-' ? '' : drops, path: +path }]; }));
  const add = def => { list.push(ready(Object.assign(def, HOURS[def.id]))); };
  // The same level with a twist: ~m = left and right swapped, ~g = low gravity
  const twists = {}, twist = id => { const m = /^([a-z]+)~([mg])$/.exec(id || ''), b = m && list.find(d => d.id === m[1]); if (!b) return null; if (twists[id]) return twists[id]; const d = Object.create(b); Object.assign(d, { id, base: b, name: b.name + (m[2] === 'm' ? ', mirrored' : ', low gravity'), ...(m[2] === 'm' ? { mirror: true } : { light: true }) }); return twists[id] = ready(d); };
  // The menu's categories: id, name, what it practices, and which of the eleven hand-built levels leads it
  const CATS = [['run', 'Speed', 'Running, short jumps, long gaps and dash jumps', 'first highrise baggage rushhour upsidedown dunes rooftops domino overdrive piano checkmate train morning harbour bridge stones snake expresslane redline'], ['down', 'Slides', 'Slopes, bends and long falls', 'coaster leaves drain haul pinball falls hourglass well meteor sugar whiteout bobsled drop luge'], ['up', 'Walls', 'Wall runs, wall jumps and ways up', 'bean scaffold swingshift clock steps abbey aqueduct crane shelves pipeline canyon funicular meltdown bamboo'], ['surf', 'Surf', 'Ramps too steep to stand on. Lean into them and carry your speed', 'ripple driftwood kelp breaker glider undertow slipstream riptide longwave maelstrom'], ['air', 'Air', 'Hoops, pads and wind', 'kites flight drums toadstools stunt orbit corkscrew firefly bounce popcorn moonwalk skyhook halo jelly'], ['rails', 'Rails', 'Riding rails and hopping from one to the next', 'railhead slingshot monorail drillbit loom switchyard skyline railgun lightspeed junction monkeybars livewire'], ['laps', 'Laps', 'Round and round the same track. A rail takes you from the end back to the start', 'oval figure speedbowl grandprix'], ['shift', 'Changing laps', 'Every lap the track rearranges itself', 'reshuffle turntable shapeshift'], ['route', 'Big maps', 'Pick your own way through', 'playhouse nightshift dragon crossroads works fleet']].map(c => [c[0], c[1], c[2], c[3].split(' ')]);
  // How hard each level is, 0 to 99, from how much the test runner stumbles when it is careful and when it is fast. Levels are listed in this order
  const HARD = { ripple: 8, driftwood: 24, kelp: 42, breaker: 38, glider: 46, undertow: 38, slipstream: 62, riptide: 72, longwave: 78, maelstrom: 90, highrise: 26, scaffold: 44, nightshift: 67, first: 0, railhead: 10, drillbit: 30, switchyard: 36, skyline: 45, livewire: 80, baggage: 18, rushhour: 40, upsidedown: 45, swingshift: 35, harbour: 27, redline: 70, whiteout: 60, haul: 58, meltdown: 72, drop: 46, halo: 85, bounce: 64, playhouse: 28, dunes: 4, toadstools: 20, coaster: 32, overdrive: 12, flight: 14, domino: 7, pipeline: 34, checkmate: 21, dragon: 23, drums: 42, morning: 27, crossroads: 29, stunt: 22, leaves: 24, luge: 68, bridge: 37, aqueduct: 33, canyon: 61, kites: 12, shelves: 36, pinball: 40, rooftops: 5, falls: 52, well: 42, corkscrew: 56, crane: 42, drain: 38, works: 62, snake: 63, popcorn: 65, orbit: 38, abbey: 55, sugar: 59, firefly: 60, moonwalk: 62, bamboo: 79, fleet: 81, hourglass: 60, jelly: 85, bean: 22, steps: 28, train: 22, stones: 60, piano: 13, meteor: 64, clock: 26, slingshot: 18, monorail: 24, loom: 38, railgun: 56, lightspeed: 64, expresslane: 34, bobsled: 36, funicular: 34, skyhook: 50, junction: 30, monkeybars: 40, oval: 6, figure: 28, speedbowl: 42, grandprix: 48, reshuffle: 20, turntable: 38, shapeshift: 50 }, hard = d => d.hard ?? HARD[d.id.split('~')[0]] ?? 50, grade = d => hard(d) < 34 ? 1 : hard(d) < 67 ? 2 : 3;
  for (const c of CATS) c.levels = () => list.filter(d => c[3].includes(d.id)).sort((a, b) => hard(a) - hard(b));
  const order = () => CATS.flatMap(c => c.levels()), catOf = d => CATS.find(c => c.levels().includes(d));
  // Layout numbers. Raise a level's number when its shape changes: older times and replays are then marked instead of compared
  const REV = { abbey: 4, aqueduct: 2, bamboo: 3, bean: 4, bounce: 2, bridge: 2, canyon: 4, clock: 4, coaster: 3, corkscrew: 2, crane: 3, crossroads: 3, domino: 4, dragon: 2, drain: 3, drums: 2, dunes: 3, expresslane: 2, falls: 2, firefly: 2, first: 2, fleet: 2, flight: 2, funicular: 2, glider: 2, highrise: 2, jelly: 2, junction: 2, kites: 3, leaves: 2, lightspeed: 2, longwave: 2, luge: 2, meltdown: 2, meteor: 2, moonwalk: 3, morning: 2, nightshift: 2, orbit: 3, oval: 2, overdrive: 2, piano: 3, pinball: 2, pipeline: 2, popcorn: 2, railgun: 2, railhead: 3, ripple: 2, rooftops: 4, shelves: 3, skyline: 2, slingshot: 2, slipstream: 2, snake: 2, steps: 5, stones: 5, stunt: 3, sugar: 2, switchyard: 2, toadstools: 2, train: 3, upsidedown: 2, works: 4 }, rev = d => d && d.mine ? 1 : (REV[d && (d.base || d).id] || 1) + 4; // + 1: version 3.34 made you turn by strafing and built every speed up more slowly. + 1: version 3 changed how everything moves. + 1: version 3.2 made stamina scarce
  // Colors to win: bronze, silver, gold, prism, all three stars. Each a different mood, and never those the level comes with
  const MOOD = ['Toybox,Bubblegum,Lagoon,Citrus,Glacier,Cartridge,Mint Chip,Riviera,Pocket,Orchard,Porcelain,Miami', 'Sunbaked,Grape Soda,Harvest,Matcha,Terracotta,Royal,Cassette,Flamingo,Saffron,Slate,Martian,Sorbet', 'Synthwave,Amber,Cosmic,Noir,Midnight,Phosphor'].map(s => s.split(','));
  // Medals are wider apart on the easy levels: 1 is the usual, more is more time
  const slack = d => { const h = d.mine ? 50 : hard(d); return h <= 18 ? 1.7 : h <= 30 ? 1.35 : 1; };
  const looks = d => {
    if (d.endless) return ['Toybox', 'Harvest', 'Midnight', 'Hologram', 'Inferno']; if (d.mine || d.hall) return []; const b = d.base || d, n = list.indexOf(b), W = PALETTES.won.map(p => p.name), at = (l, k) => { while (l[k % l.length] === b.pal) k++; return l[k % l.length]; };
    return [at(MOOD[0], n * 5 + 1), at(MOOD[1], n * 7 + 3), at(MOOD[2], n * 5 + 2), W[n % 6], W[(n + 2 + n % 3) % 6]];
  };
  return { slack, looks, twist, list, add, ready, CATS, order, catOf, rev, grade, hard, HARD };
})();
