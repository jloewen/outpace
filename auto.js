// A new level out of nowhere. It is put together from stretches that already work in the game's own levels, shown to you from the air
// while the test runner tries it on a thread of its own. Its run becomes the four rivals and sets the medals. One is held at a time, until you keep it or throw it away.
const Auto = (() => {
  const KEY = 'driftline-auto', SKIP = ['gate', 'turn', 'fork', 'floor', 'cliff'], CARE = { easy: [0, 32], medium: [18, 60], hard: [48, 99] }, LONG = { short: 5, medium: 8, long: 12 };
  const KINDS = [['any', 'Anything'], ['run', 'Speed'], ['down', 'Slides and drops'], ['up', 'Walls and climbs'], ['air', 'Air'], ['rails', 'Rails']];
  // The sliders: key, name, least, most, step, unit. 100% is the level as it was made
  const MODS = [['n', 'Length', 1, 40, 1, ' pieces'], ['size', 'Size of each piece', 10, 500, 5, '%'], ['gap', 'Gaps', 0, 500, 5, '%'], ['wide', 'Width', 15, 600, 5, '%'], ['tall', 'Height', 0, 600, 5, '%'], ['twist', 'Swerving', 0, 600, 5, '%'], ['turns', 'Corners', 0, 200, 5, '%'], ['climb', 'Climb or drop', -60, 60, 2, ' m'], ['speed', 'Speed of strips and trains', 20, 500, 5, '%'], ['dress', 'Scenery', 0, 250, 10, '%']];
  let from = '', hold = null, tuning = false, wait = 0, late = 0, dirty = false;
  let m = null, def = null, on = false, A = null, t = 0, P = null, yaw = 0, turnY = 0, mid = null, job = null, state = '', part = '', info = null, demo = null, demoT = 0, tries = 0;
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.m) { m = Maker.fix(o.m); m.id = 'auto'; } } catch { }
  const store = () => { if (from) return; try { if (m) localStorage.setItem(KEY, JSON.stringify({ m })); else localStorage.removeItem(KEY); } catch { } };
  // Every stretch of the game's own levels, with how hard that level is and what kind of moving it asks for
  let pool = null; const parts = () => pool || (pool = Levels.list.filter(d => d.kit && d.id !== 'first').flatMap(d => { const c = Levels.catOf(d); return d.list.filter(b => !SKIP.includes(b.t) && !b.lanes).map(b => ({ b, hard: Levels.hard(d), cat: c ? c[0] : '', from: d.id })); }));
  function choose(o) {
    const [lo, hi] = CARE[o.care] || CARE.medium, fits = (q, a, z) => q.hard >= a && q.hard <= z && (o.kind === 'any' || q.cat === o.kind); let L = [];
    for (let w = 0; w < 100; w += 12) { L = parts().filter(q => fits(q, lo - w, hi + (o.care === 'easy' ? w / 3 : w))); if (new Set(L.map(q => q.b.t)).size >= 7) break; } return L;
  }
  function make(o) {
    const r = Math.random, pick = l => l[Math.floor(r() * l.length)], L = choose(o), n = LONG[o.long] || 8, kinds = [...new Set(L.map(q => q.b.t))], big = t => Object.entries(Kit.BLOCKS[t].opts).find(([k]) => k === 'n' || k === 'L');
    // One piece gives the level its character: it comes back, longer every time
    const own = kinds.filter(t => /Set pieces|Rails|Moving/.test(Kit.BLOCKS[t].group) && big(t)), star = o.star && Kit.BLOCKS[o.star] && big(o.star) ? o.star : pick(own.length ? own : kinds.filter(big)), at = n < 6 ? [0, n - 1] : n < 10 ? [0, n >> 1, n - 1] : [0, 4, 8, n - 1], seq = [], was = [];
    const vary = b => { const c = JSON.parse(JSON.stringify(b)), O = Kit.BLOCKS[b.t].opts; for (const k of ['n', 'L']) if (O[k] && r() < 0.6) { const [, a, z, s, d] = O[k], v = c[k] ?? d; c[k] = Math.max(a, Math.min(z, +(Math.round((v * (0.85 + r() * 0.3)) / s) * s).toFixed(2))); } if (O.t && r() < 0.5) c.side = r() < 0.5 ? 1 : -1; return c; };
    let stars = L.filter(q => q.b.t === star).map(q => q.b); if (!stars.length) stars = parts().filter(q => q.b.t === star).map(q => q.b); if (!stars.length) stars = [{ t: star }]; const k0 = big(star), size = b => b[k0[0]] ?? k0[1][4];
    for (let k = 0; k < n; k++) { const w = at.indexOf(k); if (w >= 0) { const b = vary(stars.slice().sort((a, c) => size(a) - size(c))[Math.min(stars.length - 1, Math.floor(w / at.length * stars.length))]), [key, [, a, z, s]] = k0; b[key] = Math.max(a, Math.min(z, +(Math.round(size(b) * (0.8 + 0.25 * w) / s) * s).toFixed(2))); seq.push(b); continue; }
      const free = kinds.filter(t => t !== star && !was.includes(t)), t = pick(free.length ? free : kinds.filter(q => q !== star)), b = vary(pick(L.filter(q => q.b.t === t)).b); was.push(t); if (was.length > 4) was.shift(); seq.push(b); }
    let side = r() < 0.5 ? 1 : -1; const list = []; seq.forEach((b, k) => { list.push(b); if (k === n - 1) return; if (k % 3 === 1 || (n < 7 && k % 2)) { list.push({ t: 'turn', side, R: pick([42, 48, 54, 58, 64, 70, 78]) }); side = -side; } else list.push({ t: 'gate' }); });
    const looks = Object.keys(Kit.LOOKS), last = m && m.look, look = Kit.LOOKS[o.look] ? o.look : pick(looks.filter(k => k !== last)), pal = PALETTES.some(p => p.name === o.pal) ? o.pal : pick(PALETTES.filter(p => !m || p.name !== m.pal)).name;
    return { ...Maker.fix({ id: '', name: pal + ' ' + Kit.BLOCKS[star].name.replace(/ [a-z]/g, c => c.toUpperCase()), look, pal, hard: Math.max(3, Math.min(97, Math.round(seq.reduce((s, b) => s + ((L.find(q => q.b.t === b.t) || { hard: 50 }).hard), 0) / seq.length))), seed: 1 + Math.floor(r() * 9998), list, ...(r() < 0.3 ? pick([{ hour: 'night', path: 1 }, { hour: 'dark', path: 1 }, { hour: 'mist', air: 0.6, path: 1 }, { hour: 'storm', drops: 'rain', air: 0.75 }, { hour: 'dusk', drops: 'embers' }, { hour: 'night', drops: 'sparks', air: 0.8, path: 1 }]) : {}), ...(o.hour ? { hour: o.hour, path: /night|dark/.test(o.hour) ? 1 : 0 } : {}), ...(o.drops ? { drops: o.drops } : {}), ...(o.laps > 1 ? { laps: +o.laps } : {}) }), id: 'auto', care: o.care, kind: o.kind, long: o.long };
  }
  const build = () => { def = Maker.build(m); def.auto = true; return def; }, get = () => m && (def || build()), drop = () => { halt(); m = def = null; store(); }, halt = () => { clearTimeout(wait); clearTimeout(late); if (job) for (const w of job) w.terminate(); job = null; };
  // ---------- changing one with the sliders ----------
  const still = b => b.t === 'gate' || b.t === 'turn', copy = o => JSON.parse(JSON.stringify(o)), usual = k => k === 'n' ? m.base ? m.base.n : m.list.filter(b => !still(b)).length : k === 'climb' ? 0 : 100, modOf = k => m && m.mod && m.mod[k] !== undefined ? m.mod[k] : m ? usual(k) : 0;
  // Which slider a setting of a piece listens to
  const said = {}; function ear(t, k) { const id = t + k; if (id in said) return said[id]; const [n, a, z] = Kit.BLOCKS[t].opts[k]; return said[id] = k === 't' || k === 'k' || z - a <= 1 ? '' : /speed|strength/i.test(n) ? 'speed' : /gap|between|distance|spacing|apart|forward each|hole/i.test(n) ? 'gap' : /width|size|radius|depth/i.test(n) ? 'wide' : k === 'x' || k === 'b' ? 'twist' : 'yrHDu'.includes(k) ? 'tall' : 'nLc'.includes(k) ? 'size' : ''; }
  // Before the first change the level is taken apart into its pieces and what joins them, with more pieces ready in case it is made longer
  function apart() {
    if (m.base) return; const B = { H: [], P: [], J: [], n: 0, dress: m.dress ?? 1, hard: Levels.hard(def || build()) }; for (const b of copy(m.list)) if (still(b)) (B.P.length ? B.J[B.P.length - 1] : B.H).push(b); else { B.P.push(b); B.J.push([]); }
    B.n = B.P.length; const h = B.hard, L = choose({ care: h < 25 ? 'easy' : h < 54 ? 'medium' : 'hard', kind: m.kind || 'any' }), last = B.J.flat().filter(b => b.t === 'turn').pop(); let side = last && last.side < 0 ? 1 : -1, was = B.P.length ? B.P[B.P.length - 1].t : '';
    if (B.P.length) B.J[B.P.length - 1] = [{ t: 'gate' }]; while (B.P.length < 40) { const c = L.filter(q => q.b.t !== was), b = copy(c[Math.floor(Math.random() * c.length)].b); was = b.t; B.P.push(b); B.J.push([B.P.length % 3 === 1 ? { t: 'turn', side: (side = -side), R: 60 } : { t: 'gate' }]); } m.base = B; m.mod = {};
  }
  function bend(b) {
    const c = copy(b), O = Kit.BLOCKS[b.t].opts; for (const k in O) { const e = ear(b.t, k), v = e && modOf(e); if (!e || v === 100) continue; const [lo, hi] = Maker.limits(k, O[k], true), s = O[k][3]; c[k] = +Math.max(lo, Math.min(hi, Math.round((c[k] ?? O[k][4]) * v / 100 / s) * s)).toFixed(2); }
    if (modOf('climb')) c.lift = (c.lift || 0) + modOf('climb'); if (c.lanes) c.lanes = c.lanes.map(l => l.map(bend)); return c;
  }
  // Does anything in this level listen to that slider?
  const hears = k => !['size', 'gap', 'wide', 'tall', 'twist', 'speed'].includes(k) || (m && m.base ? m.base.P.slice(0, modOf('n')) : m ? m.list : []).some(b => !still(b) && Object.keys(Kit.BLOCKS[b.t].opts).some(o => ear(b.t, o) === k));
  function shape() {
    const B = m.base, N = Math.min(B.P.length, modOf('n')), T = modOf('turns') / 100, chance = k => (k * 0.618 + 0.31) % 1, out = copy(B.H); let side = 1; for (let k = 0; k < N; k++) { out.push(bend(B.P[k])); if (k === N - 1) break; let J = copy(B.J[k]); const t = J.find(b => b.t === 'turn'); if (t && chance(k) >= T) J = [{ t: 'gate' }]; else if (!t && chance(k) < T - 1) J = [{ t: 'turn', side: -side, R: 60 }]; const u = J.find(b => b.t === 'turn'); if (u) side = u.side < 0 ? -1 : 1; out.push(...J); }
    m.list = out; m.dress = Math.min(5, B.dress * modOf('dress') / 100); m.hard = Math.round(Math.max(3, Math.min(97, B.hard + 16 * Math.log2(Math.max(0.2, modOf('gap') / 100)) - 9 * Math.log2(modOf('wide') / 100) + 5 * Math.log2(Math.max(0.2, modOf('tall') / 100)) + 5 * Math.log2(Math.max(0.2, modOf('twist') / 100)))));
  }
  // Puts a change in at once. If the game could not take it, the level stays as it was and this says no
  function change(fn) {
    const was = JSON.stringify(m), old = def; halt(); try { apart(); fn(); shape(); m.wild = 1; delete m.par; delete m.run; build(); land(true); if (!info.route.every(p => p.every(Number.isFinite)) || P[P.length - 1] > 60000) throw new RangeError('too far'); }
    catch (e) { m = JSON.parse(was); def = old; land(true); if (!m.par) check(); return false; }
    dirty = true; if (!from) A.fresh(); store(); state = 'check'; part = ''; A.changed(); wait = setTimeout(check, 700); return true;
  }
  const tweak = (k, v) => { const [, , a, z] = MODS.find(q => q[0] === k); return change(() => { m.mod[k] = Math.max(a, Math.min(z, v)); }); }, plain = () => change(() => { m.mod = {}; });
  const paint = () => change(() => { const l = PALETTES.filter(p => p.name !== m.pal), k = Object.keys(Kit.LOOKS).filter(q => q !== m.look); m.pal = l[Math.floor(Math.random() * l.length)].name; m.look = k[Math.floor(Math.random() * k.length)]; });
  const mix = () => change(() => { const P = m.base.P, n = Math.min(P.length, modOf('n')); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; } });
  function wild() { for (let i = 0; i < 6; i++) if (change(() => { const L = MODS.slice(1).sort(() => Math.random() - 0.5).slice(0, 4); m.mod = m.mod.n ? { n: m.mod.n } : {}; for (const [k, , a, z, s] of L) { const e = Math.random() < 0.65 ? z : a; m.mod[k] = Math.round((usual(k) + (e - usual(k)) * (0.35 + Math.random() * 0.65) / (1 + i * 0.6)) / s) * s; } })) return true; return false; }
  // Nobody has to be able to finish a level you changed. Then the medals are a guess from how long it is
  function guess() { halt(); if (m.par) return; m.par = +Math.max(5, (P ? P[P.length - 1] : 500) / 34).toFixed(1); build(); store(); state = 'ready'; }
  // Two test runners at once, a careful one and a quick one. The first to finish is enough. If neither can, the stretch that stopped them is swapped for another
  function check() {
    halt(); if (m.par) { state = 'ready'; return A.changed(); } state = 'check'; part = ''; job = []; const me = m; if (m.mod) late = setTimeout(() => { if (m === me && !m.par) { guess(); A.changed(); } }, 25000); let left = 2, at = -1, far = 0;
    for (const seed of [-1, 1]) {
      let w; try { w = new Worker('prove.js'); } catch { state = 'ready'; return A.changed(); } job.push(w); w.onerror = () => { if (m === me && !--left) { halt(); if (m.mod) guess(); state = 'ready'; A.changed(); } };
      w.onmessage = e => { const q = e.data; if (m !== me) return; if (!q.done) { if (q.n / q.all > far) { far = q.n / q.all; part = Math.round(far * 100) + '%'; A.changed(); } return; }
        if (q.ok) { halt(); m.par = +(q.time * (seed < 0 ? 0.8 : 0.92)).toFixed(1); m.run = line(q.rows); build(); store(); state = 'ready'; return A.changed(true); }
        at = q.at; if (--left) return; halt(); if (m.mod) { guess(); return A.changed(); } if (++tries > 8) { m = make({ care: m.care, kind: m.kind, long: m.long }); tries = 0; } else { const L = m.list, i = at >= 0 && L[at] && !SKIP.includes(L[at].t) ? at : L.findIndex(b => !SKIP.includes(b.t)), pal = choose({ care: 'easy', kind: 'any' }); m = { ...m, list: L.map((b, k) => k === i ? JSON.parse(JSON.stringify(pal[Math.floor(Math.random() * pal.length)].b)) : b) }; } build(); store(); land(); check(); };
      w.postMessage({ ...JSON.parse(JSON.stringify(m)), quick: seed });
    } A.changed();
  }
  // What the test runner did, packed small, the same way as the rivals of the other levels
  function line(rows) { const N = 22, n = rows.length, B = new Float32Array(n * N); rows.forEach((q, i) => { for (let c = 0; c < 3; c++) B[i * N + c] = q[c]; B[i * N + 8] = q[3]; B[i * N + 9] = q[4]; B[i * N + 10] = q[5]; B[i * N + 11] = q[6]; }); return [n, Replay.pack(B, n, 10)]; }
  // ---------- the flight: down from high above, along the whole way, then the test runner shows it to you ----------
  function open(api, o) { A = api; tuning = false; dirty = false; if (o && o.edit) { const k = Maker.raw(o.edit); hold = { m, def }; from = o.edit; m = { ...k, id: 'auto' }; def = null; build(); on = true; land(); return check(); } if (o || !m) { m = make(o || {}); tries = 0; build(); store(); A.fresh(); } else get(); on = true; land(); check(); }
  function land(stay) { info = A.load(def); const R = info.route; P = [0]; for (let k = 1; k < R.length; k++) P.push(P[k - 1] + Math.hypot(...R[k].map((v, c) => v - R[k - 1][c]))); demo = null; if (stay) return; t = 0; mid = null; yaw = info.box.yaw; turnY = 0; }
  const point = s => { const R = info.route; let k = 1; while (k < R.length - 1 && P[k] < s) k++; const f = Math.max(0, Math.min(1, (s - P[k - 1]) / (P[k] - P[k - 1] || 1))); return R[k - 1].map((v, c) => v + (R[k][c] - v) * f); };
  const nameAt = s => { const G = def.log || []; let best = '', low = 1e18; const p = point(s); for (const { b, f } of G) { if (SKIP.includes(b.t)) continue; const F = [[0, -1], [1, 0], [0, 1], [-1, 0]][f.d], a = (p[0] - f.x) * F[0] + (p[2] - f.z) * F[1], c = Math.abs((p[0] - f.x) * F[1] - (p[2] - f.z) * F[0]); if (a > -6 && c < 70 && a < low) { low = a; best = Kit.BLOCKS[b.t].name; } } return best; };
  let film = null, filmOf = null; function reel(dt) { const c = document.getElementById('aFilm'), show = on && state === 'check'; if (c.hidden === show) c.hidden = !show; if (!show) { filmOf = film = null; return; } if (filmOf !== m) { filmOf = m; try { film = Maker.film(c, m); } catch { film = null; } film && film(0.01); wait12 = 0; } if (film && (wait12 += dt) > 1 / 12) { film(wait12, parseInt(part) / 100 || 0); wait12 = 0; } } let wait12 = 0;
  function step(dt) {
    reel(dt);
    const C = View.C, b = info.box, all = P[P.length - 1], T = Math.max(9, Math.min(20, all / 130)), IN = 3.2, wideD = Math.max(160, Math.min(1100, b.dist * 0.9)); t += dt; let to, dist, pitch, want = null, say = '';
    if (tuning) { to = b.c; dist = Math.max(170, Math.min(6000, b.dist * 0.85)); pitch = 0.55; yaw += dt * 0.14; } else if (t < IN) { const k = t / IN, e = k * k * (3 - 2 * k), p = point(0); to = b.c.map((v, i) => v + (p[i] - v) * e); dist = wideD + (52 - wideD) * e; pitch = 0.75 - 0.33 * e; const q = point(50); want = Math.atan2(-(q[0] - p[0]), -(q[2] - p[2])); if (t < dt * 1.5) yaw = want + 1.6; }
    else if (t < IN + T) { const s = (t - IN) / T * all, p = point(s), q = point(Math.min(all, s + 55)); to = p.map((v, i) => v + (q[i] - v) * 0.5); dist = 52; pitch = 0.36; if (Math.hypot(q[0] - p[0], q[2] - p[2]) > 8) want = Math.atan2(-(q[0] - p[0]), -(q[2] - p[2])) + 0.35 * Math.sin(t * 0.5); say = nameAt(s); }
    else { if (!demo && m.par) { demo = A.demo(def); demoT = 0; } if (demo) { demoT += dt; if (demoT > demo.t + 2.5) demoT = 0; const p = A.show(demo, Math.min(demoT, demo.t - 0.04)); to = [p.x, p.y, p.z]; dist = 46; pitch = 0.42; } else { to = b.c; dist = wideD; pitch = 0.55; } yaw += dt * 0.16; say = demo ? 'The test runner' : ''; }
    if (want !== null) { let d = want - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * (1 - Math.exp(-(t < IN ? 1.6 : 1.9) * dt)); }
    mid = mid ? mid.map((v, i) => v + (to[i] - v) * (1 - Math.exp(-(t < IN ? 5 : 7) * dt))) : to; const was = C.show ? C.show.dist : dist, D = was + (dist - was) * (1 - Math.exp(-3 * dt)); C.show = { abs: mid, dist: t < 0.1 ? dist : D, yaw, pitch, fov: 58, low: 0.09, side: tuning ? -0.13 : 0, quiet: true }; C.wide = ((tuning ? D : wideD) + b.r) * 5 + 700; C.haze = Math.max(700, D * 3); C.slow = true; A.say(say);
    return demo && t > IN + T ? dt : 1 / 60;
  }
  function close() { on = tuning = false; reel(0); if (from) { halt(); m = hold.m; def = hold.def; from = ''; hold = null; } View.C.show = null; View.C.wide = View.C.haze = 0; View.C.slow = false; }
  const count = () => m ? m.list.filter(b => !SKIP.includes(b.t)).length : 0;
  return { KINDS, MODS, hears, modOf, usual, tweak, plain, paint, mix, wild, guess, get from() { return from; }, get dirty() { return dirty; }, get tuning() { return tuning; }, set tuning(v) { if (tuning !== v) { tuning = v; if (!v) { t = 0; mid = null; } } }, open, close, step, get, drop, check, halt, make, count, parts: () => { return (def && def.log || []).filter(q => !SKIP.includes(q.b.t)).map(q => Kit.BLOCKS[q.b.t].name); }, get far() { return P ? Math.max(0, Math.min(1, (t - 3.2) / Math.max(9, Math.min(20, P[P.length - 1] / 130)))) : 0; }, get on() { return on; }, get m() { return m; }, get def() { return def; }, get state() { return state; }, get part() { return part; }, get t() { return t; } };
})();
