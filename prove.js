// Can this level be finished? Runs the test runner over a level somebody made, on a thread of its own, along every way through it.
importScripts('palettes.js', 'mega.js', 'world.js', 'st_core.js', 'st_climb.js', 'st_build.js', 'st_air.js', 'st_flow.js', 'st_tower.js', 'st_region.js', 'levels.js', 'kit.js', 'lv_d.js', 'lv_e.js', 'player.js', 'run.js', 'maker.js', 'bot.js');
onmessage = e => {
  const m = e.data, ways = Math.max(1, ...m.list.map(b => b.lanes ? b.lanes.length : 1)); let best = 1e9;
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