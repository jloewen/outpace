// Colossal landmarks, 150-500 m across, built from big voxels. Islands make way for them.
// A landmark is a curve swept with a brush or a solid carved by a formula, then twisted, cut and eroded, so no two match.
const Mega = (() => {
  const GI = 5, GK = 7;                     // one possible landmark per 5 x 5 cells and 7 levels
  const PI2 = Math.PI * 2, abs = Math.abs, hyp = Math.hypot;
  const vox = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);

  const unvox = v => [(v >> 20) - 512, ((v >> 10) & 1023) - 512, (v & 1023) - 512]; // three coordinates in one number

  // ---------- curves: t 0..1 -> [x, y, z] in units of R ----------
  const CURVES = {
    Ring: () => t => [Math.cos(t * PI2), 0, Math.sin(t * PI2)],
    Knot: q => { const a = q.int(2, 4), b = q.pick([3, 5, 7].filter(n => n % a)), w = q.num(0.25, 0.5); return t => { const p = t * PI2, r = 0.62 + w * Math.cos(b * p) * 0.7; return [r * Math.cos(a * p), w * Math.sin(b * p), r * Math.sin(a * p)]; }; },
    Helix: q => { const n = q.num(2, 5), g = q.num(-0.6, 0.6), w = q.num(0.35, 0.7); return t => { const r = w * (1 + g * (t * 2 - 1)); return [r * Math.cos(n * t * PI2), t * 2 - 1, r * Math.sin(n * t * PI2)]; }; },
    Weave: q => { const a = q.int(1, 3), b = q.int(2, 5), c = q.int(1, 4), p = q.r() * 6; return t => [Math.sin(a * t * PI2 + p), Math.sin(b * t * PI2) * 0.6, Math.cos(c * t * PI2)]; },
    Whirl: q => { const n = q.num(1.5, 3.5), h = q.num(-0.5, 0.8); return t => [t * Math.cos(n * t * PI2), h * (1 - t) * (1 - t), t * Math.sin(n * t * PI2)]; },
    Crown: q => { const n = q.int(4, 9), h = q.num(0.2, 0.5); return t => [Math.cos(t * PI2), h * abs(((t * n) % 1) * 2 - 1) - h / 2, Math.sin(t * PI2)]; },
    Coaster: q => { const n = q.int(2, 4), w = q.num(0.3, 0.45); return t => { const p = t * n * PI2; return [(t * 2 - 1) * 0.9 + w * Math.sin(p), w * (1 - Math.cos(p)) - w, (t - 0.5) * 0.7]; }; }
  };
  // ---------- solids: (x, y, z in units of R) -> true where solid. k = one voxel in the same units ----------
  const SOLIDS = {
    Shell: (q, k) => { const w = Math.max(k, 0.08), n = q.int(2, 6), m = q.int(2, 5), s = q.num(-0.3, 0.5); return (x, y, z) => abs(hyp(x, y, z) - 0.9) < w * 0.7 && Math.sin(Math.atan2(z, x) * n) * Math.cos(y * m * 2) > -s; },
    Sponge: (q, k) => { const h = 0.62, hole = q.num(0.28, 0.4), hit = (a, b, s) => abs(((a / s + 99.5) % 1) - 0.5) < hole / 2 && abs(((b / s + 99.5) % 1) - 0.5) < hole / 2, S = [h * 2, h * 2 / q.int(2, 3)]; return (x, y, z) => Math.max(abs(x), abs(y), abs(z)) < h && !S.some(s => hit(x, y, s) || hit(y, z, s) || hit(x, z, s)); },
    Gyroid: (q, k) => { const f = q.num(4, 7.5), b = q.chance(0.5), w = Math.max(0.22, k * f * 0.55); return (x, y, z) => (b ? hyp(x, y, z) < 0.88 : Math.max(abs(x), abs(y), abs(z)) < 0.66) && abs(Math.sin(f * x) * Math.cos(f * y) + Math.sin(f * y) * Math.cos(f * z) + Math.sin(f * z) * Math.cos(f * x)) < w; },
    Ziggurat: (q, k) => { const n = q.int(4, 8), up = q.pick([1, -1, 0]), hollow = q.chance(0.6); return (x, y, z) => { if (abs(y) > 0.8) return false; const l = Math.floor((y + 0.8) / 1.6 * n) / n, w = up ? 0.85 * (up > 0 ? 1 - l : l + 1 / n) : 0.85 * abs(l * 2 - 1 + 1 / n) + 0.08, m = Math.max(abs(x), abs(z)); return m < w && (!hollow || m > w - k * 1.6); }; },
    Frames: (q, k) => { const n = q.int(2, 4), a = q.num(0, 0.8); return (x, y, z) => { for (let m = 0; m < n; m++) { const s = 0.62 * (1 - m * 0.27), c = Math.cos(a * m), d = Math.sin(a * m), X = abs(x * c - z * d), Z = abs(x * d + z * c), Y = abs(y); if (X < s + k / 2 && Y < s + k / 2 && Z < s + k / 2 && (X > s - k) + (Y > s - k) + (Z > s - k) >= 2) return true; } return false; }; },
    Funnel: (q, k) => { const w = q.num(0.18, 0.4), c = q.num(0.3, 0.7), n = q.int(3, 9), s = q.num(1, 7), o = q.num(-0.6, 0.4); return (x, y, z) => abs(y) < 0.95 && abs(hyp(x, z) - w * Math.sqrt(1 + y * y / (c * c))) < k * 0.8 && Math.sin(Math.atan2(z, x) * n + y * s) > o; },
    Sea: (q, k) => { const a = q.num(0.08, 0.22), f = q.num(3, 6), g = q.num(3, 6), h = q.int(1, 3); return (x, y, z) => { if (hyp(x, z) > 0.95) return false; for (let m = 0; m < h; m++) if (abs(y - (m - (h - 1) / 2) * 0.55 - a * Math.sin(f * x + m) * Math.cos(g * z)) < k * 0.6) return true; return false; }; },
    Planet: (q, k) => { const r = q.num(0.35, 0.5), n = q.int(1, 3), b = q.int(2, 5); return (x, y, z) => { const d = hyp(x, y, z), e = hyp(x, z); if (d < r) return d > r - k * 1.7 && abs(Math.sin(y * b * 4)) > 0.2; for (let m = 0; m < n; m++) if (abs(y) < k * 0.6 && abs(e - 0.62 - m * 0.16) < Math.max(k, 0.05)) return true; return false; }; },
    Cathedral: (q, k) => { const n = q.int(2, 4), h = q.num(0.5, 0.9), w = q.num(0.3, 0.6); return (x, y, z) => { if (abs(x) > 0.95 || abs(z) > w + k || y < -h || y > h) return false; const u = abs(((x / 1.9 + 0.5) * n * 2) % 2 - 1), arch = y < h * 0.2 ? w : w * Math.sqrt(Math.max(0, 1 - ((y - h * 0.2) / (h * 0.8)) ** 2)); return abs(abs(z) - arch) < k * 0.7 && u > 0.55 || (abs(y - h) < k && abs(z) < w * 0.35); }; },
    Canyon: (q, k) => { const f = q.num(2, 5), g = q.num(3, 7), w = q.num(0.16, 0.3), h = q.num(0.4, 0.7); return (x, y, z) => { if (abs(x) > 0.95 || abs(y) > h) return false; const m = 0.22 * Math.sin(f * x), s = z < m ? -1 : 1, d = abs(z - m) - w - 0.05 * Math.sin(g * x + s + Math.floor(y * 5)); return d > 0 && d < k * 1.5 && Math.sin(x * g * 1.7 + s * 2 + Math.floor(y * 4) * 1.3) > -0.55; }; },
    Honey: (q, k) => { const s = q.num(0.24, 0.36), d = q.num(0.1, 0.3); return (x, y, z) => { if (abs(z) > d || hyp(x, y) > 0.92) return false; const r = Math.round(y / (s * 0.86)), X = x / s + (r & 1) * 0.5, cx = abs(X - Math.round(X)), cy = abs(y / (s * 0.86) - r); return Math.max(cx, cx * 0.5 + cy * 0.86) > 0.5 - k / s * 0.75; }; },
    Discs: (q, k) => { const n = q.int(4, 9), w = Array.from({ length: n }, () => q.num(0.25, 0.9)), o = w.map(() => [q.num(-0.2, 0.2), q.num(-0.2, 0.2)]), c = q.chance(0.6); return (x, y, z) => { const m = Math.round((y + 0.85) / 1.7 * (n - 1)); if (m < 0 || m >= n) return false; const e = hyp(x - o[m][0], z - o[m][1]); return (abs(y + 0.85 - m * 1.7 / (n - 1)) < k * 0.5 && e < w[m] && (!c || e > w[m] * 0.45)) || (hyp(x, z) < k * 1.1 && abs(y) < 0.85); }; },
    Blob: (q, k) => { const B = Array.from({ length: q.int(4, 8) }, () => [q.num(-0.55, 0.55), q.num(-0.45, 0.45), q.num(-0.55, 0.55), q.num(0.12, 0.3)]), t = q.num(0.7, 1.3); return (x, y, z) => { let s = 0; for (const b of B) s += b[3] * b[3] / ((x - b[0]) ** 2 + (y - b[1]) ** 2 + (z - b[2]) ** 2 + 0.002); return s > t && s < t * (1.5 + k * 6); }; }
  };
  const C1 = Object.keys(CURVES), C2 = Object.keys(SOLIDS), MATS = ['top', 'body', 'alt', 'stone', 'white', 'accent', 'dark', 'wood', 'leaf', 'glass'];

  const size = t => { const q = t.pick([8, 8, 10, 12, 14]); return { q, R: t.num(11, 18.5) * q }; };
  function* make(t, { q, R }) { // a generator, so the work can be spread over frames // -> { name, q (voxel size), cells: Map 'i,j,k' -> [[x,y,z], ...] } around the origin
    const k = q / R, set = new Set(), kinds = [], ang = [t.r() * PI2, t.pick([0, 0, 0.35, 0.8, 1.57, t.r() * 3]), t.r() * PI2];
    const ca = ang.map(Math.cos), sa = ang.map(Math.sin), turn = ([x, y, z], b) => { if (b) { let X = x * ca[0] + z * sa[0], Z = z * ca[0] - x * sa[0]; x = X; z = Z; X = x * ca[1] + y * sa[1]; y = y * ca[1] - x * sa[1]; x = X; return [x * ca[2] + z * sa[2], y, z * ca[2] - x * sa[2]]; } let X = x * ca[2] - z * sa[2], Z = z * ca[2] + x * sa[2]; x = X; z = Z; X = x * ca[1] - y * sa[1]; y = y * ca[1] + x * sa[1]; x = X; return [x * ca[0] - z * sa[0], y, z * ca[0] + x * sa[0]]; };
    const twist = t.chance(0.35) ? t.num(-1.4, 1.4) : 0, cut = t.chance(0.35) ? [t.num(-1, 1), t.num(-1, 1), t.num(-1, 1), t.num(0.1, 0.6)] : null, rot = t.chance(0.45) ? t.num(0.06, 0.3) : 0, band = t.chance(0.2) ? t.int(2, 4) : 0, seed = t.int(1, 9999);
    const noise = (x, y, z) => { const n = Math.sin(x * 12.99 + y * 78.23 + z * 37.72 + seed) * 43758.5; return n - Math.floor(n); };
    const keep = (x, y, z) => !(cut && x * cut[0] + y * cut[1] + z * cut[2] > cut[3]) && !(rot && noise(x >> 1, y >> 1, z >> 1) < rot) && !(band && ((y % band) + band) % band === 0);
    const parts = t.chance(0.25) ? 2 : 1;
    for (let p = 0; p < parts; p++) {
      const s = p ? t.num(0.35, 0.6) : 1, N = Math.ceil(R / q * 1.05);
      if (t.chance(0.4)) { // sweep a brush along a curve
        const n = t.pick(C1), f = CURVES[n](t), thick = t.num(0.6, 1.9), flat = t.chance(0.4), both = t.chance(0.3), rung = t.chance(0.3) ? t.int(5, 12) : 0, S = 520; kinds.push(n);
        for (let m = 0; m <= S; m++) { if (m % 30 === 0) yield; const u = m / S, a = f(u), g = both ? [[...a], [-a[0], a[1], -a[2]]] : [a]; if (both && rung && m % Math.round(S / rung) === 0) for (let w = 1; w < 14; w++) g.push([a[0] * (1 - w / 7), a[1], a[2] * (1 - w / 7)]); for (const b of g) { const c = turn(b, 0).map(v => v * s * R / q), T = Math.ceil(thick); for (let x = -T; x <= T; x++) for (let y = flat ? 0 : -T; y <= (flat ? 0 : T); y++) for (let z = -T; z <= T; z++) { const X = Math.round(c[0]) + x, Y = Math.round(c[1]) + y, Z = Math.round(c[2]) + z; if (hyp(X - c[0], flat ? 0 : Y - c[1], Z - c[2]) <= thick) set.add(vox(X, Y, Z)); } } }
      } else {
        const n = t.pick(C2), f = SOLIDS[n](t, k / s), M = Math.ceil(N * s); kinds.push(n);
        for (let x = -M; x <= M; x++) for (let y = -M; y <= M; y++) { if (y % 12 === 0) yield; for (let z = -M; z <= M; z++) { let [X, Y, Z] = turn([x * k / s, y * k / s, z * k / s], 1); if (twist) { const c = Math.cos(twist * Y), d = Math.sin(twist * Y); [X, Z] = [X * c - Z * d, X * d + Z * c]; } if (f(X, Y, Z)) set.add(vox(x, y, z)); } }
      }
    }
    const list = []; let done = 0; for (const v of set) { if (++done % 1500 === 0) yield; const [x, y, z] = unvox(v); if (keep(x, y, z)) list.push(v); }
    return { kinds, q, R, list, mats: [t.pick(MATS), t.pick(MATS), t.pick(MATS)], skin: t.pick(['layers', 'one', 'patches', 'rings']), layer: t.int(2, 6) };
  }

  // Bind to one world: which landmark voxels fall in which cell
  function bind(stream, tools, C, L, isHome, often = () => 1) {
    let memo = new Map(); const cellKey = (i, j, k) => ((i + 4096) * 8192 + j + 4096) * 8192 + k + 4096;
    function at(a, b, c) {
      const id = cellKey(a, b, c); let m = memo.get(id); if (m !== undefined) return m; m = null; const t = tools(stream(a, b, c, 800));
      if (t.chance(0.5 * often())) {
        const z = size(t), q = z.q; m = { ...z, abc: [a, b, c] }; m.x = Math.round((a * GI + GI / 2 + t.num(-1, 1)) * C / q) * q; m.y = Math.round((c * GK + GK / 2 + t.num(-1.5, 1.5)) * L / q) * q; m.z = Math.round((b * GI + GI / 2 + t.num(-1, 1)) * C / q) * q; }
      if (memo.size > 1500) memo.clear(); memo.set(id, m); return m;
    }
    // Voxels are only worked out when somebody comes near, and only the most recent landmarks are held
    let held = [];
    function* work(m) {
        const o = yield* make(tools(stream(...m.abc, 801)), m), q = m.q, cells = new Map(); let done = 0;
        for (const v of o.list) { if (++done % 1500 === 0) yield; const [x, y, z] = unvox(v); const i = Math.floor((m.x + x * q) / C + 0.5), k = Math.floor((m.y + y * q) / L + 0.5), j = Math.floor((m.z + z * q) / C + 0.5); if (isHome(i, j, k) || isHome(i - 1, j, k) || isHome(i, j - 1, k)) continue; const e = cellKey(i, j, k), l = cells.get(e); l ? l.push(v) : cells.set(e, [v]); }
        o.list = null; Object.assign(m, o); m.cells = cells; m.job = null; held.push(m); if (held.length > 110) held.shift().cells = null;
    }
    function fill(m) { m.job = m.job || work(m); while (!m.cells) m.job.next(); }
    // Get ahead of the builder: true once every landmark that could touch cells around here is worked out
    function ready(i, j, k, until) {
      const a = Math.floor(i / GI), b = Math.floor(j / GI), c = Math.floor(k / GK);
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const m = at(a + x, b + y, c + z); if (!m || m.cells || Math.abs(m.x - i * C) > m.R * 1.2 + C * 2.5 || Math.abs(m.z - j * C) > m.R * 1.2 + C * 2.5 || Math.abs(m.y - k * L) > m.R * 1.2 + L * 4.5) continue; m.job = m.job || work(m); while (m.job && !m.cells) { m.job.next(); if (performance.now() > until && !m.cells) return false; } }
      return true;
    }
    function near(i, j, k) { const a = Math.floor(i / GI), b = Math.floor(j / GI), c = Math.floor(k / GK), e = cellKey(i, j, k); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const m = at(a + x, b + y, c + z); if (!m || Math.abs(m.x - i * C) > m.R * 1.2 + C / 2 || Math.abs(m.z - j * C) > m.R * 1.2 + C / 2 || Math.abs(m.y - k * L) > m.R * 1.2 + L / 2) continue; if (!m.cells) fill(m); const l = m.cells.get(e); if (l && l.length > 2) return { m, l }; } return null; }
    // Merge a cell's voxels into bars. clear(x0,y0,z0,x1,y1,z1) says whether a spot is free
    function boxes(i, j, k, put, clear) {
      const n = near(i, j, k); if (!n) return false; const { m } = n, l = n.l.map(unvox), q = m.q, has = new Map(), mat = (x, y, z) => m.mats[m.skin === 'one' ? 0 : m.skin === 'layers' ? Math.abs(Math.floor(y / m.layer)) % 3 : m.skin === 'rings' ? Math.abs(Math.floor(Math.hypot(x, z) / m.layer)) % 3 : (Math.abs(Math.floor(x / 4) * 7 + Math.floor(y / 3) * 5 + Math.floor(z / 4) * 3) % 5) % 3];
      const P = v => [m.x + v[0] * q - q / 2, m.y + v[1] * q - q / 2, m.z + v[2] * q - q / 2];
      for (const v of l) { const [x, y, z] = P(v); if (clear(x, y, z, x + q, y + q, z + q)) has.set(vox(...v), mat(...v)); }
      l.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
      for (const v of l) { const mt = has.get(vox(...v)); if (!mt) continue; const run = (w, d) => { let e = 1; for (;;) { for (let p = 0; p < w[0]; p++) for (let r = 0; r < w[1]; r++) for (let s = 0; s < w[2]; s++) if (has.get(vox(v[0] + (d === 0 ? e : p), v[1] + (d === 1 ? e : r), v[2] + (d === 2 ? e : s))) !== mt) return e; e++; } };
        const nz = run([1, 1, 1], 2), nx = run([1, 1, nz], 0), ny = run([nx, 1, nz], 1); for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) has.delete(vox(v[0] + x, v[1] + y, v[2] + z)); const [x, y, z] = P(v); put(x, y, z, x + nx * q, y + ny * q, z + nz * q, mt); }
      return m;
    }
    return { near, boxes, at, fill, ready, clear: () => { memo = new Map(); held = []; } };
  }
  return { make, bind, GI, GK, CURVES, SOLIDS };
})();