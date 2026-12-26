// A new level out of nowhere. It is put together from stretches that already work in the game's own levels, shown to you from the air
// while the test runner tries it on a thread of its own. Its run becomes the four rivals and sets the medals. One is held at a time, until you keep it or throw it away.
const Auto = (() => {
  const KEY = 'driftline-auto', SKIP = ['gate', 'turn', 'fork', 'floor', 'cliff'], CARE = { easy: [0, 32], medium: [18, 60], hard: [48, 99] }, LONG = { short: 5, medium: 8, long: 12 };
  const KINDS = [['any', 'Anything'], ['run', 'Speed'], ['down', 'Slides and drops'], ['up', 'Walls and climbs'], ['air', 'Air'], ['rails', 'Rails']];
  let m = null, def = null, on = false, A = null, t = 0, P = null, yaw = 0, turnY = 0, mid = null, job = null, state = '', part = '', info = null, demo = null, demoT = 0, tries = 0;
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.m) { m = Maker.fix(o.m); m.id = 'auto'; } } catch { }
  const store = () => { try { if (m) localStorage.setItem(KEY, JSON.stringify({ m })); else localStorage.removeItem(KEY); } catch { } };
  // Every stretch of the game's own levels, with how hard that level is and what kind of moving it asks for
  let pool = null; const parts = () => pool || (pool = Levels.list.filter(d => d.kit && d.id !== 'first').flatMap(d => { const c = Levels.catOf(d); return d.list.filter(b => !SKIP.includes(b.t) && !b.lanes).map(b => ({ b, hard: Levels.hard(d), cat: c ? c[0] : '', from: d.id })); }));
  function choose(o) {
    const [lo, hi] = CARE[o.care] || CARE.medium, fits = (q, a, z) => q.hard >= a && q.hard <= z && (o.kind === 'any' || q.cat === o.kind); let L = [];
    for (let w = 0; w < 100; w += 12) { L = parts().filter(q => fits(q, lo - w, hi + (o.care === 'easy' ? w / 3 : w))); if (new Set(L.map(q => q.b.t)).size >= 7) break; } return L;
  }
  function make(o) {
    const r = Math.random, pick = l => l[Math.floor(r() * l.length)], L = choose(o), n = LONG[o.long] || 8, kinds = [...new Set(L.map(q => q.b.t))], big = t => Object.entries(Kit.BLOCKS[t].opts).find(([k]) => k === 'n' || k === 'L');
    // One piece gives the level its character: it comes back, longer every time
    const own = kinds.filter(t => /Set pieces|Rails|Moving/.test(Kit.BLOCKS[t].group) && big(t)), star = pick(own.length ? own : kinds.filter(big)), at = n < 6 ? [0, n - 1] : n < 10 ? [0, n >> 1, n - 1] : [0, 4, 8, n - 1], seq = [], was = [];
    const vary = b => { const c = JSON.parse(JSON.stringify(b)), O = Kit.BLOCKS[b.t].opts; for (const k of ['n', 'L']) if (O[k] && r() < 0.6) { const [, a, z, s, d] = O[k], v = c[k] ?? d; c[k] = Math.max(a, Math.min(z, +(Math.round((v * (0.85 + r() * 0.3)) / s) * s).toFixed(2))); } if (O.t && r() < 0.5) c.side = r() < 0.5 ? 1 : -1; return c; };
    const stars = L.filter(q => q.b.t === star).map(q => q.b), k0 = big(star), size = b => b[k0[0]] ?? k0[1][4];
    for (let k = 0; k < n; k++) { const w = at.indexOf(k); if (w >= 0) { const b = vary(stars.slice().sort((a, c) => size(a) - size(c))[Math.min(stars.length - 1, Math.floor(w / at.length * stars.length))]), [key, [, a, z, s]] = k0; b[key] = Math.max(a, Math.min(z, +(Math.round(size(b) * (0.8 + 0.25 * w) / s) * s).toFixed(2))); seq.push(b); continue; }
      const free = kinds.filter(t => t !== star && !was.includes(t)), t = pick(free.length ? free : kinds.filter(q => q !== star)), b = vary(pick(L.filter(q => q.b.t === t)).b); was.push(t); if (was.length > 4) was.shift(); seq.push(b); }
    let side = r() < 0.5 ? 1 : -1; const list = []; seq.forEach((b, k) => { list.push(b); if (k === n - 1) return; if (k % 3 === 1 || (n < 7 && k % 2)) { list.push({ t: 'turn', side, R: pick([42, 48, 54, 58, 64, 70, 78]) }); side = -side; } else list.push({ t: 'gate' }); });
    const looks = Object.keys(Kit.LOOKS), last = m && m.look, look = pick(looks.filter(k => k !== last)), pal = pick(PALETTES.filter(p => !m || p.name !== m.pal)).name;
    return { ...Maker.fix({ id: '', name: pal + ' ' + Kit.BLOCKS[star].name.replace(/ [a-z]/g, c => c.toUpperCase()), look, pal, hard: Math.max(3, Math.min(97, Math.round(seq.reduce((s, b) => s + ((L.find(q => q.b.t === b.t) || { hard: 50 }).hard), 0) / seq.length))), seed: 1 + Math.floor(r() * 9998), list }), id: 'auto', care: o.care, kind: o.kind, long: o.long };
  }
  const build = () => { def = Maker.build(m); def.auto = true; return def; }, get = () => m && (def || build()), drop = () => { halt(); m = def = null; store(); }, halt = () => { if (job) for (const w of job) w.terminate(); job = null; };
  // Two test runners at once, a careful one and a quick one. The first to finish is enough. If neither can, the stretch that stopped them is swapped for another
  function check() {
    halt(); if (m.par) { state = 'ready'; return A.changed(); } state = 'check'; part = ''; job = []; const me = m; let left = 2, at = -1, far = 0;
    for (const seed of [-1, 1]) {
      let w; try { w = new Worker('prove.js'); } catch { state = 'ready'; return A.changed(); } job.push(w); w.onerror = () => { if (m === me && !--left) { halt(); state = 'ready'; A.changed(); } };
      w.onmessage = e => { const q = e.data; if (m !== me) return; if (!q.done) { if (q.n / q.all > far) { far = q.n / q.all; part = Math.round(far * 100) + '%'; A.changed(); } return; }
        if (q.ok) { halt(); m.par = +(q.time * (seed < 0 ? 0.8 : 0.92)).toFixed(1); m.run = line(q.rows); build(); store(); state = 'ready'; return A.changed(true); }
        at = q.at; if (--left) return; halt(); if (++tries > 8) { m = make({ care: m.care, kind: m.kind, long: m.long }); tries = 0; } else { const L = m.list, i = at >= 0 && L[at] && !SKIP.includes(L[at].t) ? at : L.findIndex(b => !SKIP.includes(b.t)), pal = choose({ care: 'easy', kind: 'any' }); m = { ...m, list: L.map((b, k) => k === i ? JSON.parse(JSON.stringify(pal[Math.floor(Math.random() * pal.length)].b)) : b) }; } build(); store(); land(); check(); };
      w.postMessage({ ...JSON.parse(JSON.stringify(m)), quick: seed });
    } A.changed();
  }
  // What the test runner did, packed small, the same way as the rivals of the other levels
  function line(rows) { const N = 22, n = rows.length, B = new Float32Array(n * N); rows.forEach((q, i) => { for (let c = 0; c < 3; c++) B[i * N + c] = q[c]; B[i * N + 8] = q[3]; B[i * N + 9] = q[4]; B[i * N + 10] = q[5]; B[i * N + 11] = q[6]; }); return [n, Replay.pack(B, n, 10)]; }
  // ---------- the flight: down from high above, along the whole way, then the test runner shows it to you ----------
  function open(api, o) { A = api; if (o || !m) { m = make(o || {}); tries = 0; build(); store(); A.fresh(); } else get(); on = true; land(); check(); }
  function land() { info = A.load(def); const R = info.route; P = [0]; for (let k = 1; k < R.length; k++) P.push(P[k - 1] + Math.hypot(...R[k].map((v, c) => v - R[k - 1][c]))); t = 0; mid = null; demo = null; yaw = info.box.yaw; turnY = 0; }
  const point = s => { const R = info.route; let k = 1; while (k < R.length - 1 && P[k] < s) k++; const f = Math.max(0, Math.min(1, (s - P[k - 1]) / (P[k] - P[k - 1] || 1))); return R[k - 1].map((v, c) => v + (R[k][c] - v) * f); };
  const nameAt = s => { const G = def.log || []; let best = '', low = 1e18; const p = point(s); for (const { b, f } of G) { if (SKIP.includes(b.t)) continue; const F = [[0, -1], [1, 0], [0, 1], [-1, 0]][f.d], a = (p[0] - f.x) * F[0] + (p[2] - f.z) * F[1], c = Math.abs((p[0] - f.x) * F[1] - (p[2] - f.z) * F[0]); if (a > -6 && c < 70 && a < low) { low = a; best = Kit.BLOCKS[b.t].name; } } return best; };
  function step(dt) {
    const C = View.C, b = info.box, all = P[P.length - 1], T = Math.max(9, Math.min(20, all / 130)), IN = 3.2, wideD = Math.max(160, Math.min(1100, b.dist * 0.9)); t += dt; let to, dist, pitch, want = null, say = '';
    if (t < IN) { const k = t / IN, e = k * k * (3 - 2 * k), p = point(0); to = b.c.map((v, i) => v + (p[i] - v) * e); dist = wideD + (52 - wideD) * e; pitch = 0.75 - 0.33 * e; const q = point(50); want = Math.atan2(-(q[0] - p[0]), -(q[2] - p[2])); if (t < dt * 1.5) yaw = want + 1.6; }
    else if (t < IN + T) { const s = (t - IN) / T * all, p = point(s), q = point(Math.min(all, s + 55)); to = p.map((v, i) => v + (q[i] - v) * 0.5); dist = 52; pitch = 0.36; if (Math.hypot(q[0] - p[0], q[2] - p[2]) > 8) want = Math.atan2(-(q[0] - p[0]), -(q[2] - p[2])) + 0.35 * Math.sin(t * 0.5); say = nameAt(s); }
    else { if (!demo && m.par) { demo = A.demo(def); demoT = 0; } if (demo) { demoT += dt; if (demoT > demo.t + 2.5) demoT = 0; const p = A.show(demo, Math.min(demoT, demo.t - 0.04)); to = [p.x, p.y, p.z]; dist = 46; pitch = 0.42; } else { to = b.c; dist = wideD; pitch = 0.55; } yaw += dt * 0.16; say = demo ? 'The test runner' : ''; }
    if (want !== null) { let d = want - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * (1 - Math.exp(-(t < IN ? 1.6 : 1.9) * dt)); }
    mid = mid ? mid.map((v, i) => v + (to[i] - v) * (1 - Math.exp(-(t < IN ? 5 : 7) * dt))) : to; const was = C.show ? C.show.dist : dist, D = was + (dist - was) * (1 - Math.exp(-3 * dt)); C.show = { abs: mid, dist: t < 0.1 ? dist : D, yaw, pitch, fov: 58, low: 0.09, quiet: true }; C.wide = (wideD + b.r) * 5 + 700; C.haze = Math.max(700, D * 3); C.slow = true; A.say(say);
    return demo && t > IN + T ? dt : 1 / 60;
  }
  function close() { on = false; View.C.show = null; View.C.wide = View.C.haze = 0; View.C.slow = false; }
  const count = () => m ? m.list.filter(b => !SKIP.includes(b.t)).length : 0;
  return { KINDS, open, close, step, get, drop, check, halt, make, count, parts: () => { return (def && def.log || []).filter(q => !SKIP.includes(q.b.t)).map(q => Kit.BLOCKS[q.b.t].name); }, get far() { return P ? Math.max(0, Math.min(1, (t - 3.2) / Math.max(9, Math.min(20, P[P.length - 1] / 130)))) : 0; }, get on() { return on; }, get m() { return m; }, get def() { return def; }, get state() { return state; }, get part() { return part; }, get t() { return t; } };
})();
