// Development only: a runner that plans about a second ahead, to prove every level can be finished and see how long it takes.
window.Bot = (() => {
  const DT = 1 / 120, KEEP = ['on'];
  const copy = v => v && typeof v === 'object' ? (Array.isArray(v) ? v.slice() : { ...v }) : v;
  function clone(p) { const q = Object.create(Player.prototype); for (const k in p) q[k] = k === 'man' || k === 'hang' ? (p[k] ? { ...p[k], a: copy(p[k].a), b: copy(p[k].b), n: copy(p[k].n), dir: copy(p[k].dir) } : null) : k === 'rag' ? null : copy(p[k]); q.on = () => {}; return q; }
  function track(route) { const S = [0]; for (let n = 1; n < route.length; n++) S.push(S[n - 1] + Math.hypot(...route[n].map((v, k) => v - route[n - 1][k]))); return {
    S, len: S[S.length - 1],
    // nearest spot on the route, looking only near arclength s
    near(p, s, back = 30, fwd = 170) { let best = null, bd = 1e18; for (let n = 1; n < route.length; n++) { if (S[n] < s - back) continue; if (S[n - 1] > s + fwd) break; const a = route[n - 1], b = route[n], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9, t = Math.max(0, Math.min(1, ((p.x - a[0]) * d[0] + (p.y - a[1]) * d[1] + (p.z - a[2]) * d[2]) / l2)), x = a[0] + d[0] * t, y = a[1] + d[1] * t, z = a[2] + d[2] * t, e = Math.hypot(p.x - x, (p.y - y) * (p.y > y ? this.up || 1.5 : this.w || 1.5), p.z - z) - S[n] * 0.01; if (e < bd) { bd = e; best = { s: S[n - 1] + (S[n] - S[n - 1]) * t, d: Math.hypot(p.x - x, p.z - z), dy: p.y - y }; } } return best || { s, d: 99, dy: -99 }; },
    at(s) { let n = 1; while (n < route.length - 1 && S[n] < s) n++; const t = Math.max(0, Math.min(1, (s - S[n - 1]) / (S[n] - S[n - 1] || 1))); return route[n - 1].map((v, k) => v + (route[n][k] - v) * t); }
  }; }
  // Each plan says what to press t seconds in. look = how far ahead along the route to aim
  const PLANS = []; { const J = 0.5, mk = (name, look, f) => PLANS.push({ name, look, f });
    for (const L of [7, 16, 30]) { mk('run', L, () => ({})); mk('jump', L, t => ({ jumpP: t < DT, jump: t < J })); mk('dash', L, t => ({ dashP: t < DT })); mk('jumpair', L, (t, p) => ({ jumpP: t < DT || (t > 0.42 && t < 0.42 + DT) || (t > 0.85 && t < 0.85 + DT), jump: true })); mk('perfect', L, (t, p) => ({ dashP: t < DT, jumpP: p.inWindow, jump: true })); }
    mk('slide', 16, () => ({ slide: true })); mk('slidejump', 16, t => ({ slide: t < 0.5, slideP: t < DT, jumpP: t > 0.5 && t < 0.5 + DT, jump: t > 0.5 })); mk('jumpdash', 16, t => ({ jumpP: t < DT, jump: t < J, dashP: t > 0.35 && t < 0.35 + DT })); mk('dashjump', 12, t => ({ dashP: t < DT, jumpP: t > 0.55 && t < 0.55 + DT, jump: t > 0.5 }));
    mk('late', 14, t => ({ jumpP: t > 0.3 && t < 0.3 + DT, jump: t > 0.3 })); mk('hold', 5, () => ({ jump: true })); mk('kicks', 9, (t, p) => ({ jumpP: !!(p.wall && p.wallT > 0) || t < DT, jump: true })); mk('brake', 2, () => ({})); mk('airtwo', 10, t => ({ jumpP: t < DT || (t > 0.3 && t < 0.3 + DT), jump: true, dashP: t > 0.6 && t < 0.6 + DT })); }
  function input(plan, t, p, T, s) { const g = T.at(s + plan.look), x = g[0] - p.p.x, z = g[2] - p.p.z, l = Math.hypot(x, z); const k = l < 0.6 ? 0 : 1; const i = { x: 0, z: 0, jump: false, slide: false, jumpP: false, dashP: false, slideP: false, ...plan.f(t, p) }; i.x = k * x / (l || 1); i.z = k * z / (l || 1); return i; }
  function judge(q, T, s0, crash) { const n = T.near(q.p, s0), v = Math.min(60, Math.hypot(q.v.x, q.v.y, q.v.z)); let v2 = n.s - s0 - Math.max(0, n.d - 7) * 1.2 + v * 0.12 + q.dashC * 0.8 + q.jumpC * 0.8; if (n.dy < -4) v2 -= (-4 - n.dy) * 3; if (!q.ground && !q.hang && n.dy < -2 && !World.below(q.p.x, q.p.y, q.p.z, 40)) v2 -= 14; if (crash) v2 -= 60; return v2; }
  function play(course, o = {}) {
    const run = new Run(course), T = Object.assign(track(course.route), { w: o.w, up: o.up }), p = new Player(), out = { time: 0, falls: 0, crash: 0, stuck: 0, where: [], top: 0, splits: null, path: [], pace: [] }; let s = 0, plan = PLANS[0], pt = 0, best = 0, bestT = 0, over = false, tries = {}, noise = 0; const ev = []; let sr = (o.seed || 1) >>> 0; const rnd = () => { sr = (Math.imul(sr, 1103515245) + 12345) >>> 0; return (sr >>> 8) / 16777216; };
    p.on = e => { if (e === 'crash') { out.crash++; if (out.where.length < 40) out.where.push('crash@' + Math.round(s)); } }; const sAt = n => { const g = course.gates[n]; return T.S[Math.min(g.route, T.S.length - 1)]; };
    const back = why => { const k = why + '[gate ' + run.at + ']@' + Math.round(s) + '(' + [p.p.x, p.p.y, p.p.z].map(Math.round) + ')' + p.state; if (out.where.length < 40) out.where.push(k); run.put(p); s = sAt(run.at); best = s; bestT = run.t; plan = PLANS[0]; pt = 0; noise = Math.min(8, noise + 1.5); };
    run.on = (e, n) => { if (e === 'finish') over = true; if (e === 'gate') noise = 0; if (e === 'fall') { out.falls++; back('fall'); } }; { const f = run.on; run.on = (e, n) => { if (e === 'miss') { const g = run.gates[n], dx = p.p.x - g.p[0], dz = p.p.z - g.p[2]; out.where.push('cross' + n + '[side ' + Math.round(dx * g.n[2] - dz * g.n[0]) + '/' + g.side + ' up ' + Math.round(p.p.y - g.p[1]) + '/' + g.up + ' sp ' + Math.round(p.speed) + ']'); } if (e === 'missed') { out.misses = (out.misses || 0) + 1; if (out.where.length < 40) out.where.push('MISS' + n + (run.gates[n].mark ? 'm' : run.gates[n].tall ? 't' : 'g') + ' y' + Math.round(p.p.y - run.gates[n].p[1])); run.put(p, n); s = sAt(n); best = s; bestT = run.t; plan = PLANS[0]; pt = 0; } else f(e, n); }; } run.put(p); const limit = o.limit || 400; let next = 0, clock = 0;
    const stepper = function* () {
      while (!over && run.t < limit && clock < limit + 10) {
        if (clock >= next) { // think
          next = clock + 0.15; if (!p.rag) { let bv = -1e9, bp = plan, bt = pt; const H = p.speed > 45 ? 0.95 : 1.15; const go = (pl, t0) => { const q = clone(p); let t = t0, cr = false, gate = 0; const G = run.next; q.on = e => { if (e === 'crash' || e === 'impact') cr = true; }; let ss = s; for (let k = 0; k < H / DT; k++) { if (k % 10 === 0) ss = T.near(q.p, ss, 20, 60).s; const was = { ...q.p }; q.step(input(pl, t, q, T, ss), DT); t += DT; if (!gate && !run.miss) gate = run.cross(G, was, q.p, q); if (q.rag) break; } return judge(q, T, s, cr) + (gate < 0 ? -45 : gate * 6) + noise * rnd() * 6; };
            const keep = go(plan, pt); bv = keep + 1.5; for (const pl of PLANS) { const v = go(pl, 0); if (v > bv) { bv = v; bp = pl; bt = 0; } } plan = bp; pt = bt; }
        }
        const a = { ...p.p }; p.step(input(plan, pt, p, T, s), DT); out.high = Math.max(out.high || 0, run.high); out.heavy = (out.heavy || 0) + (p.heavy > 0 ? DT : 0); pt += DT; clock += DT; run.step(a, p, DT); s = T.near(p.p, s, 30, o.fwd || 120).s; { const k = Math.floor(s / 100); if (out.pace[k] === undefined) out.pace[k] = +run.t.toFixed(1); } out.top = Math.max(out.top, Math.hypot(p.v.x, p.v.y, p.v.z)); if (o.path && Math.round(clock * 120) % 12 === 0) out.path.push([p.p.x, p.p.y, p.p.z]);
        if (s > best + 1) { best = s; bestT = run.t; } else if (run.t - bestT > 5) { out.stuck++; back('stuck'); }
        if (Math.round(clock * 120) % 24 === 0) yield;
      }
    }();
    for (const _ of stepper); out.time = +run.t.toFixed(1); out.done = run.done; out.gate = run.at + '/' + (course.gates.length - 1); out.s = Math.round(s); out.len = Math.round(T.len); out.top = Math.round(out.top); out.splits = run.splits.map(v => +(v || 0).toFixed(1)); return out;
  }
  return { play, track, clone, PLANS };
})();
