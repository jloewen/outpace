// The starting screen: maps turning far away with somebody running on them, a hologram of your runner in front, the name of the game, Play and Settings.
// Where the maps come from is a list of sources, so levels people made can join later: Title.add(() => [{ def, runs: () => [recording, ...] }])
const Title = (() => {
  const SOURCES = [], SHOW = 17, REST = 3, SPIN = Math.PI * 2 / 18, KINDS = 6, add = f => SOURCES.push(f);
  let A = null, on = false, deck = [], now = null, at = 0, held = 0, phase = '', wait = 0, kind = 0, yaw = 0, mid = null, pace = 1, far = 0, ebb = 1;
  // Every map once in a random order, then again
  function deal() {
    if (!deck.length) { deck = SOURCES.flatMap(f => f()).map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]); if (deck.length > 1 && now && deck[0].def.id === now.def.id) deck.push(deck.shift()); }
    return deck.shift();
  }
  const secs = t => t.secs || (t.n - 1) / t.hz;
  function next() {
    for (let n = 0; n < 5; n++) {
      const q = deal(); if (!q) return false; const runs = q.runs().filter(Boolean); if (!runs.length) continue; const t = runs[Math.random() * runs.length | 0], T = secs(t), r = Math.random();
      now = { ...q, t, T }; at = r < 0.3 ? 0 : r < 0.8 ? T * (0.15 + Math.random() * 0.5) : Math.max(0, T - 4 - Math.random() * 5); held = 0; now.run = A.load(q.def, t); now.box = A.whole(t); mid = null; yaw = now.box.yaw + Math.random() * 6.28; pace = 0.85 + Math.random() * 0.3; far = Math.random() * 6.28; ebb = 0.24 + Math.random() * 0.12; return true;
    } return false;
  }
  function open(api) { A = api; on = true; now = null; deck = []; phase = 'load'; wait = 0; kind = Math.random() * KINDS | 0; View.C.title = { k: 0, kind, first: true, still: A.still() }; if (!next()) phase = 'none'; else pose(0); }
  function close() { on = false; now = null; View.C.title = null; View.C.show = null; View.C.wide = View.C.haze = 0; View.C.giant = 0; View.C.slow = false; }
  function pose(dt) {
    const C = View.C, b = now.box, p = A.show(now.t, Math.min(at, now.T - 0.04), now.run), to = b.c.map((v, i) => v + ([p.x, p.y, p.z][i] - v) * 0.8); far += dt * ebb; yaw += dt * SPIN * (A.still() ? 0.35 : pace * (1 + 0.15 * Math.sin(far * 1.7)));
    mid = mid ? mid.map((v, i) => v + (to[i] - v) * (1 - Math.exp(-1.6 * dt))) : to; const near = Math.max(130, Math.min(720, b.dist * 0.8)), dist = near * (1 + (1 - near / 1500) * (A.still() ? 0.3 : 0.5 - 0.5 * Math.cos(far))); // drifts between close and nearly twice as far, the big maps less
    C.show = { abs: mid, dist, yaw, pitch: 0.4 + 0.1 * Math.sin(yaw * 0.7), fov: 50, side: 0.21, quiet: true }; C.wide = (dist + b.r) * 7 + 800; C.haze = dist * 2.9; C.giant = Math.max(1, dist * 0.013); C.slow = true;
  }
  // Show a map for a while, keep its last picture, build the next one behind it, then wipe across
  function step(dt) {
    const Q = View.C.title; if (phase === 'none') return 0; Q.still = A.still();
    if (phase === 'grab') { if (Q.grab) return 0; kind = (kind + 1 + (Math.random() * (KINDS - 1) | 0)) % KINDS; Q.kind = kind; Q.k = 0; Q.wipe = true; next(); phase = 'load'; wait = 0; pose(0); return 1 / 60; }
    if (phase === 'load') { Q.wipe = true; wait += dt; pose(0); if (View.ready() && wait > 0.15) { phase = 'wipe'; } return 1 / 60; }
    if (phase === 'wipe') { Q.k += dt / (Q.first ? 0.7 : 1.5); if (Q.k >= 1) { Q.wipe = false; Q.first = false; phase = ''; } }
    held += dt; at += dt; if (!phase && held > 7 && (held > SHOW || at > now.T + REST)) { Q.grab = true; phase = 'grab'; }
    const was = Math.min(at - dt, now.T); pose(dt); return was < now.T - 0.05 ? dt : 0;
  }
  // ---------- tall blocky letters, drawn as squares ----------
  const G = { O: '.####.,######,##..##*6,######,.####.', U: '##..##*8,######,.####.', T: '######*2,..##..*8', P: '#####.,######,##..##*2,######,#####.,##....*4', A: '.####.,######,##..##*3,######*2,##..##*3', C: '.####.,######,##..##,##....*4,##..##,######,.####.', E: '######*2,##....*2,#####.*2,##....*2,######*2', L: '##....*8,######*2', Y: '##..##*4,######,.####.,..##..*4', S: '.#####,######,##....*2,#####.,.#####,....##*2,######,#####.', I: '##*10', N: '##...##,###..##*2,####.##*2,##.####*2,##..###*2,##...##', G: '.####.,######,##..##,##....,##.###*2,##..##*2,######,.####.' };
  function word(s) {
    let x = 0, d = ''; for (const c of s) { let y = 0, w = 0; for (const r of G[c].split(',')) { const [a, n] = r.split('*'); w = a.length; for (const m of a.matchAll(/#+/g)) d += `M${x + m.index} ${y}h${m[0].length}v${+n || 1}h-${m[0].length}z`; y += +n || 1; } x += w + 1; }
    return `<svg viewBox="0 0 ${x - 1} 10" shape-rendering="crispEdges" aria-hidden="true"><path class="edge" d="${d}"/><path d="${d}"/></svg>`;
  }
  return { add, open, close, step, word, next: () => { held = 1e3; }, get on() { return on; }, get ready() { return phase !== 'load' && phase !== 'grab'; }, get now() { return now && { id: now.def.id, at, T: now.T, phase, who: now.t.who && now.t.who.name }; } };
})();
