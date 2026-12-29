// Can this level be finished? Runs the test runner over a level somebody made, on a thread of its own, along every way through it.
importScripts('palettes.js', 'mega.js', 'world.js', 'st_core.js', 'st_climb.js', 'st_build.js', 'st_air.js', 'st_flow.js', 'st_tower.js', 'st_region.js', 'levels.js', 'lv_a.js', 'lv_b.js', 'lv_c.js', 'kit.js', 'lv_d.js', 'lv_e.js', 'lv_f.js', 'lv_g.js', 'player.js', 'tricks.js', 'run.js', 'replay.js', 'maker.js', 'bot.js');
// One go at a level that was just made up, written down so it can be shown
function quick(m) {
  const S = ['run', 'air', 'slide', 'dash', 'wall', 'hang', 'mantle', 'crash', 'rag', 'grind', 'ceil', 'surf'], st = Run.prototype.step, rows = []; let k = 0; const def = Maker.build(m), c = World.load(def);
  const put = p => { const w = p.wall || p.lastWall; rows.push([p.p.x, p.p.y, p.p.z, Math.max(0, S.indexOf(p.state)), (p.ground ? 1 : 0) | (p.dashAir ? 2 : 0) | (p.wallRun > 0 ? 8 : 0) | (p.ride > 0 ? 16 : 0) | (p.man && p.man.ledge ? 64 : 0) | (p.crash ? 128 : 0) | (p.wall ? 256 : 0) | (p.hang ? 1024 : 0) | (p.man ? 2048 : 0), w ? w.x : 0, w ? w.z : 0]); };
  Run.prototype.step = function (q, p, dt) { const g = this.going; st.call(this, q, p, dt); if ((this.going && k++ % 24 === 0) || (this.done && !g)) put(p); };
  const r = Bot.play(c, { seed: 1, easy: m.quick < 0, calm: true, quit: 5, limit: 60 + c.length / 6, tell: (n, all) => postMessage({ n, all }) }); if (r.done) return postMessage({ done: true, ok: true, time: r.time, rows: tidyRows(rows) });
  const q = r.last || [0, 0, 0]; let at = 0, low = 1e9; def.log.forEach(({ f }, i) => { const g = def.log[i + 1] ? def.log[i + 1].f : f, d = [g.x - f.x, g.y - f.y, g.z - f.z], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9, t = Math.max(0, Math.min(1, ((q[0] - f.x) * d[0] + (q[1] - f.y) * d[1] + (q[2] - f.z) * d[2]) / l)), z = Math.hypot(q[0] - f.x - d[0] * t, q[1] - f.y - d[1] * t, q[2] - f.z - d[2] * t); if (z < low) { low = z; at = i; } }); postMessage({ done: true, ok: false, at });
}
// Where it fell and was put back, the part that went wrong is cut out, so the line never jumps
function tidyRows(R) { const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); for (let i = 1; i < R.length; i++) { const d = far(R[i], R[i - 1]), v = i > 1 ? far(R[i - 1], R[i - 2]) : 0; if (d < v * 1.8 + 14) continue; let b = 1e9, at = i - 1; for (let j = i - 1; j >= 0; j--) { const e = far(R[i], R[j]); if (e < b - 0.5) { b = e; at = j; } } R.splice(at + 1, i - at - 1); i = at + 1; } return R; }
onmessage = e => {
  const m = e.data; if (m.judge) { // a run of one of the game's own levels: how long it really takes, and what it looks like
    let t = 0, g = null; try { const C = { yaw: 0, pitch: 0 }; Replay.reset(); t = Tape.play(World.load(Levels.list.find(d => d.id === m.judge.lv)), m.judge.tape, (p, run) => Replay.step(p, C, run)); const r = t && Replay.take(1e9); g = r && Replay.thin(r); } catch (x) { return postMessage({ done: true, time: 0, why: String(x && x.stack) }); } return postMessage({ done: true, time: g ? t : 0, ...g });
  }
  if (m.tape) { let t = 0; try { t = Tape.play(World.load(Maker.build(m)), m.tape); } catch {} return postMessage({ done: true, time: t }); } if (m.quick) return quick(m); const ways = Math.max(1, ...m.list.map(b => b.lanes ? b.lanes.length : 1)); let best = 1e9;
  for (let way = 0; way < ways; way++) {
    Levels.way = way; let r, def;
    for (const seed of [1, -1, 2, -2]) { def = Maker.build(m); const c = World.load(def); r = Bot.play(c, { seed: Math.abs(seed), easy: seed < 0, quit: 7, limit: 60 + c.length / 6, tell: (n, all) => postMessage({ n, all, way, ways }) }); if (r.done) break; }
    if (r.done) { best = Math.min(best, r.time); continue; }
    // The block it kept coming to grief in: the stretch between two starting points that lies nearest
    const q = r.last || [0, 0, 0], L = def.log; let at = 0, low = 1e9; L.forEach(({ f }, i) => { const g = L[i + 1] ? L[i + 1].f : f, d = [g.x - f.x, g.y - f.y, g.z - f.z], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9, t = Math.max(0, Math.min(1, ((q[0] - f.x) * d[0] + (q[1] - f.y) * d[1] + (q[2] - f.z) * d[2]) / l)), e = Math.hypot(q[0] - f.x - d[0] * t, q[1] - f.y - d[1] * t, q[2] - f.z - d[2] * t); if (e < low) { low = e; at = i; } });
    return postMessage({ done: true, ok: false, at, way, ways });
  }
  postMessage({ done: true, ok: true, time: best, ways });
};