// Things to do in the sandbox: a short race, a delivery and a high jump. They are laid out on whatever stands near you, so they are never the same twice.
const Sand = (() => {
  // Bronze, silver and gold. Races and deliveries count meters a second, jumps count meters
  const KINDS = { race: { name: 'Short race', how: 'Five beacons, one after the other, as fast as you can', unit: 'm/s', marks: [12, 19, 28] }, parcel: { name: 'Delivery', how: 'Pick up a parcel and get it there before the time runs out. Fall over and you drop it', unit: 'm/s', marks: [12, 19, 28] }, jump: { name: 'High jump', how: 'Go to the beacon and get as high above it as you can before you touch down', unit: 'm', marks: [25, 50, 90] } };
  const NEAR = 26, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); let job = null;
  // A platform some way off: least and most in meters, and which way to lean. Never one already used
  function find(from, least, most, dir, used) {
    const C = World.C, L = World.L, I = World.idx(from[0]), J = World.idx(from[2]), K = World.lev(from[1]), n = Math.ceil(most / C); let best = null, top = -1e9;
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (let c = -2; c <= 1; c++) { const d = World.deck(I + a, J + b, K + c); if (!d || d.spire) continue; const p = [d.x, d.y, d.z], l = dist(p, from); if (l < least || l > most || used.some(u => dist(u, p) < 60)) continue; const s = (dir ? (dir[0] * (p[0] - from[0]) + dir[1] * (p[2] - from[2])) / l * 1.6 : 0) - Math.abs(p[1] - from[1]) / L * 0.5 + Math.random(); if (s > top) { top = s; best = p; } }
    return best;
  }
  function start(kind, p, dir) {
    const at = [p.x, p.y, p.z], used = [at], go = (a, b, d) => { const q = find(used[used.length - 1], a, b, d, used); if (q) used.push(q); return q; }; let D = dir;
    const turn = () => { const [a, b] = used.slice(-2), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; D = [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; };
    if (kind === 'race') for (let k = 0; k < 5; k++) { if (!go(100, 300, D)) return false; turn(); } else if (kind === 'parcel') { if (!go(100, 300, D)) return false; turn(); if (!go(420, 800, D)) return false; } else if (!go(90, 300, D)) return false;
    let far = 0; for (let k = kind === 'parcel' ? 2 : 1; k < used.length; k++) far += dist(used[k], used[k - 1]);
    job = { kind, pts: used.slice(1), n: 0, t: 0, far, going: kind === 'race', left: kind === 'jump' ? 90 : kind === 'parcel' ? 60 : 120, high: 0, from: null }; return true;
  }
  const rank = (kind, v) => KINDS[kind].marks.filter(m => v >= m).length; // 0 to 3
  // Moves it on. tell(what, value) hears 'next', 'got', 'drop', 'late' and 'done'
  function step(p, dt, tell) {
    const j = job; if (!j) return; const P = [p.p.x, p.p.y, p.p.z], to = j.pts[j.n], by = Math.hypot(P[0] - to[0], P[2] - to[2]) < NEAR && P[1] > to[1] - 6 && P[1] < to[1] + 34; if (j.going) j.t += dt; j.left -= dt;
    const over = (what, v) => { job = null; tell(what, v, j); }; if (j.left <= 0 && !(j.kind === 'jump' && j.from)) return over('late', 0);
    if (j.kind === 'jump') { if (p.ground || p.rag || p.hang) { if (j.from) { const h = j.high; j.from = null; if (h > 8) return over('done', h); } if (by && p.ground) j.from = [...P]; j.high = 0; } else if (j.from) j.high = Math.max(j.high, P[1] - j.from[1]); return; }
    if (j.kind === 'parcel' && j.n && p.rag) { if (!j.lost) { j.lost = true; j.pts.splice(1, 0, [P[0], P[1] - 1, P[2]]); tell('drop'); } return; }
    if (j.lost) { if (!p.rag && p.ground && dist(P, to) < 6) { j.lost = false; j.pts.splice(1, 1); tell('got', 0, j); } else if (P[1] < to[1] - 40 || dist(P, to) > 160) { j.lost = false; j.pts.splice(1, 1); tell('got', 0, j); } return; } // a parcel that fell too far to fetch finds its own way back to you
    if (!by) return; if (j.n === j.pts.length - 1) return over('done', j.far / Math.max(1, j.t)); j.n++; if (j.kind === 'parcel') { j.going = true; j.left = j.far / 9 + 6; tell('got', 0, j); } else tell('next', j.n, j);
  }
  return { KINDS, find, start, step, rank, stop() { job = null; }, spoil() { if (job && job.kind === 'jump' && job.from) { job.from = null; job.high = 0; return true; } return false; }, get job() { return job; }, get to() { return job && job.pts[job.n]; } };
})();
