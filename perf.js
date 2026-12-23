// Development only: frame cost and smoothness while flying along a level's line at speed. id '' = sandbox. Works on older versions too.
window.Perf = (() => {
  const stat = a => { const s = [...a].sort((x, y) => x - y), q = f => +s[Math.min(s.length - 1, s.length * f | 0)].toFixed(2); return { med: q(0.5), p95: q(0.95), p99: q(0.99), max: q(1), mean: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(2) }; };
  const flat = (() => { let seed = 5; return () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) / 16777216; }; })();
  function run(id, { speed = 70, secs = 12, uneven = false, gpu = false } = {}) {
    window.requestAnimationFrame = () => 0; const g = window.game, V = View, R = V.renderer; g.enter(id); document.body.classList.add('playing'); const p = g.player, route = g.run ? g.run.c.route : null;
    const pts = route || Array.from({ length: 60 }, (_, n) => [n * 40, 30 + Math.sin(n) * 12, n * 26]); const S = [0]; for (let n = 1; n < pts.length; n++) S.push(S[n - 1] + Math.hypot(...pts[n].map((v, k) => v - pts[n - 1][k])));
    const at = s => { let n = 1; while (n < pts.length - 1 && S[n] < s) n++; const t = Math.max(0, Math.min(1, (s - S[n - 1]) / (S[n] - S[n - 1] || 1))); return pts[n - 1].map((v, k) => v + (pts[n][k] - v) * t); };
    // time the parts from outside
    const parts = {}, un = []; const wrap = (o, k, name) => { const f = o[k]; if (typeof f !== 'function') return; parts[name] = 0; let deep = 0; o[k] = function (...a) { if (deep) return f.apply(this, a); deep = 1; const t = performance.now(); try { return f.apply(this, a); } finally { parts[name] += performance.now() - t; deep = 0; } }; un.push(() => { o[k] = f; }); };
    wrap(R, 'render', 'render'); wrap(World, 'ray', 'ray'); wrap(World, 'below', 'below'); wrap(World, 'cell', 'cell'); wrap(p, 'step', 'step'); wrap(V, 'frame', 'frame'); const gl = R.getContext(), px = new Uint8Array(4);
    const T = [], lag = []; let s = 5, big = 0, calls = 0, tris = 0; const v = new THREE.Vector3(); const total = secs * 60;
    for (let n = 0; n < total && s < S[S.length - 1] - 5; n++) {
      const dt = uneven ? [1 / 144, 1 / 60, 1 / 90, 1 / 48][Math.floor(flat() * 4)] : 1 / 60; s += speed * dt; const q = at(s), r = at(s + 1); p.p.x = q[0]; p.p.y = q[1] + 1.2; p.p.z = q[2]; p.v.x = (r[0] - q[0]) * speed; p.v.y = (r[1] - q[1]) * speed; p.v.z = (r[2] - q[2]) * speed; p.ground = false; V.C.yaw = Math.atan2(-p.v.x, -p.v.z); V.C.idle = 0;
      const t = performance.now(); g.tick(dt); if (gpu) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const d = performance.now() - t; T.push(d); if (d > 8) big++; const st = V.stats(); calls += st.calls; tris += st.tris;
    }
    for (const f of un) f(); for (const k in parts) parts[k] = +(parts[k] / T.length).toFixed(3); return { id: id || 'sandbox', frames: T.length, ...stat(T.slice(5)), over8: big, calls: Math.round(calls / T.length), ktris: Math.round(tris / T.length / 1000), parts, far: V.stats().far };
  }
  // How steady is the runner on screen when frames are uneven? Straight flight at a constant speed: 0 = rock steady. In screen pixels
  function steady(speed = 80, frames = 400) {
    window.requestAnimationFrame = () => 0; const g = window.game, p = { ...g.player }; Object.setPrototypeOf(p, Player.prototype); const V = View, w = innerWidth, h = innerHeight, v = new THREE.Vector3(), X = [], Y = [], D = []; let x = 0; V.C.yaw = 0.6; V.C.pitch = 0.2; V.C.wow = 0; V.C.fx = false; const y = 5000;
    p.v = { x: 0, y: 0, z: -speed }; p.ground = false; for (let n = 0; n < frames; n++) { const dt = [1 / 144, 1 / 60, 1 / 90, 1 / 48][Math.floor(flat() * 4)]; x += speed * dt; p.p = { x: 0, y, z: -x }; V.C.idle = 0; V.frame(p, 0, y, -x, dt); if (n < 150) continue; V.cam.updateMatrixWorld(); v.set(0, y + 1, -x).project(V.cam); X.push(v.x * w / 2); Y.push(v.y * h / 2); D.push(V.cam.position.distanceTo({ x: 0, y, z: -x })); }
    const jump = a => { let m = 0, s = 0; for (let n = 1; n < a.length; n++) { const d = Math.abs(a[n] - a[n - 1]); m = Math.max(m, d); s += d; } return [+(s / a.length).toFixed(2), +m.toFixed(2)]; }; return { sideways: jump(X), upDown: jump(Y), distance: jump(D) };
  }
  return { run, steady };
})();
window.pace = async (N = 1500, wait = 6.6, drive = null) => { const g = window.game, V = View, p = g.player, R = V.renderer, gl = R.getContext(), px = new Uint8Array(4), T = [], cells = [], far = []; let x = p.p.x, z = p.p.z; const dt = 1 / 150;
  for (let n = 0; n < N; n++) { x += 70 * dt * 0.8; z += 70 * dt * 0.6; p.p.x = x; p.p.y = 60; p.p.z = z; p.v.x = 56; p.v.y = 0; p.v.z = 42; p.ground = false; V.C.yaw = Math.atan2(-56, -42); V.C.far = 900; const t = performance.now(); g.tick(dt); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const e = performance.now() - t; T.push(e); await new Promise(r => setTimeout(r, Math.max(0, wait - e))); cells.push(V.stats().cells); far.push(V.stats().calls); }
  const s = T.sort((a, b) => a - b), q = f => +s[Math.floor((s.length - 1) * f)].toFixed(1); return JSON.stringify({ med: q(0.5), p95: q(0.95), p99: q(0.99), max: q(1), over: +(s.filter(v => v > 6.5).length / N * 100).toFixed(1), cells: cells[N - 1], calls: far.sort((a, b) => a - b)[N >> 1] }); };
// Real frames on the real screen: fly at `v` m/s and time the gaps between frames, with the game's own loop running
window.real = (id, v = 70, secs = 10) => new Promise(done => { const g = window.game, V = View; g.enter(id); document.body.classList.add('playing'); const p = g.player, route = g.run ? g.run.c.route : null, G = [], W = []; const step = p.step; p.step = () => {}; const f0 = V.frame; let last = 0, t0 = 0, s = 3, x = 0, z = 0;
  const S = [0]; if (route) for (let n = 1; n < route.length; n++) S.push(S[n - 1] + Math.hypot(...route[n].map((q, k) => q - route[n - 1][k])));
  const at = s => { let n = 1; while (n < route.length - 1 && S[n] < s) n++; const t = Math.min(1, (s - S[n - 1]) / (S[n] - S[n - 1] || 1)); return route[n - 1].map((q, k) => q + (route[n][k] - q) * t); };
  V.frame = (pl, a, b, c, dt) => { s += v * dt; let q, r; if (route) { s %= S[S.length - 1] - 4; q = at(s); r = at(s + 1); } else { q = [s * 0.8, 60, s * 0.6]; r = [q[0] + 0.8, 60, q[2] + 0.6]; } Object.assign(p.p, { x: q[0], y: q[1] + 1.2, z: q[2] }); Object.assign(p.v, { x: (r[0] - q[0]) * v, y: (r[1] - q[1]) * v, z: (r[2] - q[2]) * v }); p.ground = false; V.C.yaw = Math.atan2(-p.v.x, -p.v.z); V.C.pitch = 0.2; const t = performance.now(); f0(pl, p.p.x, p.p.y, p.p.z, dt); W.push(performance.now() - t); };
  const tick = t => { if (!t0) t0 = t; if (last && t - t0 > 4000) G.push(t - last); last = t; if (t - t0 < 4000 + secs * 1000) requestAnimationFrame(tick); else { V.frame = f0; p.step = step; const q = (a, f) => +[...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * f)].toFixed(1), med = q(G, 0.5); done(JSON.stringify({ id: id || 'sandbox', fps: Math.round(1000 * G.length / G.reduce((a, b) => a + b, 0)), med, p95: q(G, 0.95), p99: q(G, 0.99), max: q(G, 1), late: +(G.filter(d => d > med * 1.5).length / G.length * 100).toFixed(1) + '%', work: q(W, 0.5) + '/' + q(W, 0.99), st: V.stats() })); } }; requestAnimationFrame(tick); });

