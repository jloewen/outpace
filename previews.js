// Pictures and maps for the menus. The levels' own pictures come from film.js; what is drawn by hand here is the casino, the little runner and the skyline
const Previews = (() => {
  const W = 96, H = 54, cache = {}, hex = c => typeof c === 'string' ? c : '#' + c.toString(16).padStart(6, '0');
  const mix = (a, b, t) => { const f = s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return f(16) | f(8) | f(0); };
  function painter(pal) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); let seed = 7; const c = pal.c;
    const r = (x, y, w, h, col) => { g.fillStyle = hex(col); g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const sky = (bottom = H) => { const [a, b, d] = pal.sky; for (let y = 0; y < bottom; y += 3) { const t = y / bottom; r(0, y, W, 3, t < 0.7 ? mix(a, b, Math.floor(t / 0.7 * 6) / 6) : mix(b, d, (t - 0.7))); } };
    const disc = (x, y, R, col) => { for (let k = -R; k <= R; k++) { const w = Math.floor(Math.sqrt(R * R - k * k)); r(x - w, y + k, w * 2 + 1, 1, col); } };
    const ring = (x, y, R, col, squash = 1) => { for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; r(x + Math.cos(a) * R * squash, y + Math.sin(a) * R, 1, 1, col); } };
    // Block with a lit top and a shaded right side
    const block = (x, y, w, h, body, top = c.top, t = 2) => { r(x, y, w, h, body); r(x + w - Math.max(1, w * 0.2), y, Math.max(1, w * 0.2), h, mix(body, 0x10142a, 0.25)); r(x, y, w, t, top); };
    // The runner, eleven pixels tall, mid stride
    const man = (x, y, air) => { const k = 0x1c2240, s = 0xff6f57; r(x + 2, y, 3, 1, k); r(x + 1, y + 1, 5, 3, k); r(x + 2, y + 4, 3, 1, s); r(x - 3, y + (air ? 2 : 4), 5, 1, s); r(x + 5, y + 2, 1, 1, 0xffffff); r(x + 3, y + 5, 2, 3, k); r(x + 5, y + 5, 2, 1, k); r(x + 1, y + 6, 2, 1, k); r(x + (air ? 5 : 4), y + 8, 1, 2, k); r(x + (air ? 1 : 2), y + 8, 1, 2, k); r(x + (air ? 6 : 5), y + (air ? 9 : 10), 2, 1, s); r(x + (air ? 0 : 1), y + 10, 2, 1, s); };
    return { cv, g, r, rnd, sky, disc, ring, block, man, c, pal, mix };
  }
  const SCENE = {
    casino({ r, man }) { r(0, 0, W, H, 0x18121f); for (let k = 0; k < 9; k++) { const y = Math.round(16 - 16 / (1 + k * 0.7)); r(0, y, W, 1, 0x241c2e); } for (const [x, y, w] of [[40, 3, 16], [43, 7, 10], [45, 10, 6]]) r(x, y, w, 2, 0xffeebc); r(0, 25, W, H - 25, 0x3a1220); r(20, 25, 56, 5, 0x7a2434); r(10, 30, 76, 8, 0x8a2c3a); r(0, 38, W, H - 38, 0x76253a); for (let k = 0; k < 22; k++) { const y = 28 + (k * 7) % 25, x = (k * 37) % W; r(x, y, 3 + (y - 26) / 6, 1, 0xb06a34); }
      for (const [x, h] of [[2, 8], [7, 8], [12, 7], [80, 7], [85, 8], [90, 8]]) { r(x, 27 - h, 4, h, 0x120d18); r(x + 1, 28 - h, 2, 2, x === 85 ? 0x8fd0c8 : 0x241c2e); } for (let k = 0; k < 5; k++) { const x = 34 + k * 6; r(x, 17, 5, 10, [0x9c3444, 0x3c5a94, 0x8a6a2c, 0x3c7a62, 0x9c3444][k]); r(x + 1, 18, 3, 1, 0xffcf7a); r(x + 1, 20, 3, 3, 0xf6efe0); r(x + 2, 21, 1, 1, 0xd9a441); }
      for (const x of [12, 58]) { r(x, 36, 26, 5, 0x1f6a52); r(x, 41, 26, 2, 0x6e4430); r(x + 4, 43, 2, 5, 0x1c1826); r(x + 20, 43, 2, 5, 0x1c1826); } r(18, 37, 3, 3, 0xf6efe0); r(22, 37, 3, 3, 0xf6efe0); r(63, 36, 7, 4, 0xb5303c); r(65, 37, 3, 2, 0xd9a441); r(75, 37, 2, 2, 0xf6efe0); r(79, 38, 2, 2, 0xf6efe0); man(45, 38); },
  };
  const paint = palName => painter(PALETTES.get(palName) || PALETTES[0]);
  function body(t, x, y, how, turn, f) { // how: 0 and 1 running, 2 in the air, 3 tucked, 4 sliding, 5 against a wall, 6 standing
    const g = t.g, k = 0x1c2240, s = 0xff6f57, w = 0xffffff, r = (a, b, c, d, m) => t.r(a, b, c, d, m), edge = () => { r(-1, -6, 4, 1, w); };
    g.save(); g.translate(Math.round(x), Math.round(y)); if (turn) g.rotate(turn * Math.PI / 2); void edge;
    const head = (a, b) => { r(a + 1, b, 3, 1, k); r(a, b + 1, 5, 3, k); r(a + 4, b + 1, 1, 1, w); }, scarf = (a, b) => { r(a, b, 3, 1, s); r(a - 5, b + (f & 1), 5, 1, s); };
    if (how === 4) { head(-5, -3); scarf(-6, 1); r(-2, 0, 6, 2, k); r(3, 2, 5, 1, k); r(8, 1, 1, 2, s); for (let q = 0; q < 3; q++) r(-8 - q * 3 - f % 2, 3 - q % 2, 2, 1, w); }
    else if (how === 3) { head(-3, -4); scarf(-2, 0); r(-2, 0, 5, 3, k); r(2, 2, 2, 2, s); }
    else { head(-2, -6); scarf(-1, -2); r(0, -1, 2, 3, k); if (how === 5) { r(2, -2, 3, 1, k); r(-1, 2, 3, 1, k); r(2, 2, 3, 1, k); r(5, 1, 1, 2, s); r(5, 3, 1, 2, s); } else if (how === 6) { r(-2, 0, 1, 3, k); r(3, 0, 1, 3, k); r(-1, 2, 1, 3, k); r(2, 2, 1, 3, k); r(-1, 5, 2, 1, s); r(2, 5, 2, 1, s); } else { const a = how === 2 ? 3 : how ? 2 : 1; r(2, -1, 2, 1, k); r(-2, 0, 2, 1, k); r(1, 2, 1, 2, k); r(1 + a, 3, 1, 2, k); r(1 + a, 5, 2, 1, s); r(-a, 2, a, 1, k); r(-a - 1, 3 + (how & 1), 2, 1, s); } }
    g.restore();
  }
  // A level's line, start to finish, seen from above at a slant. Found by walking the level without building it
  // How high the way is all along it, 0 to 1 from start to finish, and where the checkpoints are on it
  function climb(c) { const R = c.route, at = [0]; let up = 0, down = 0; for (let i = 1; i < R.length; i++) { at.push(at[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1], R[i][2] - R[i - 1][2])); const h = R[i][1] - R[i - 1][1]; if (h > 0) up += h; else down -= h; } const T = at[at.length - 1] || 1, prof = R.map((p, i) => [at[i] / T, p[1]]); return { prof, up: Math.round(up), down: Math.round(down), marks: c.gates.slice(1).map(g => { const i = R.reduce((b, p, k) => { const d = Math.hypot(p[0] - g.p[0], p[1] - g.p[1], p[2] - g.p[2]); return d < b[1] ? [k, d] : b; }, [0, 1e9])[0]; return prof[i]; }) }; }
  const maps = {}; function map(def) {
    if (maps[def.id] && maps[def.id].def === def) return maps[def.id]; const none = () => ({}), dry = def.dry; let c; def.dry = true; try { c = def.make({ block: none, slope: none, solid: none, launch: none }, { boxes: [], deco: [], vols: [] }, null); } catch { return null; } finally { def.dry = dry; }
    const flat = p => [p[0] * 0.94 - p[2] * 0.34, p[2] * 0.42 + p[0] * 0.2 - p[1] * 0.9], R = c.route.map(flat), xs = R.map(p => p[0]), ys = R.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, k = Math.min(134 / (w || 1), 64 / (h || 1)), at = p => [(p[0] - x0) * k + 8 + (134 - w * k) / 2, (p[1] - y0) * k + 8 + (64 - h * k) / 2].map(Math.round);
    return maps[def.id] = { def, fit: [x0, y0, k, 8 + (134 - w * k) / 2, 8 + (64 - h * k) / 2], d: 'M' + R.map(p => at(p).join(' ')).join('L'), gates: c.gates.slice(1).map(g => at(flat(g.p))), start: at(R[0]), length: c.length, c: { route: c.route, gates: c.gates }, ...climb(c), at: p => at(flat(p)) };
  }
  // Two decorations for the menus: a runner on the spot, four steps, and a skyline to be colored in by the page
  const dude = () => { const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = 128; cv.height = 18; const t = { g, r: (x, y, w, h, m) => { g.fillStyle = hex(m === 0x1c2240 ? 0xf6f1e4 : m); g.fillRect(x, y, w, h); } }; for (let f = 0; f < 8; f++) body(t, f * 16 + 8, 8 + (f & 1), f < 5 ? f & 1 : f === 5 ? 2 : 3, f > 5 ? f - 5 : 0, f); return cv.toDataURL(); };
  const band = () => { const cv = document.createElement('canvas'), g = cv.getContext('2d'); let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; cv.width = 320; cv.height = 64; for (const [a, lo] of [[0.45, 26], [1, 8]]) for (let x = 0; x < 320;) { const w = 8 + Math.floor(rnd() * 14), h = lo + Math.floor(rnd() * 26), q = Math.floor(rnd() * 4), W = Math.min(w, 320 - x); g.globalAlpha = a; g.fillStyle = '#000'; g.clearRect(x, 64 - h, W, h); g.fillRect(x, 64 - h, W, h); if (q === 0) g.fillRect(x + (W >> 1), 58 - h, 1, 6); if (q === 1) for (let k = 1; k < 4 && W > 8; k++) g.fillRect(x + k * 2, 64 - h - k * 2, W - k * 4, 2); for (let y = 68 - h; y < 62; y += 5) for (let i = x + 2; i < x + W - 2; i += 4) if (rnd() < 0.5) g.clearRect(i, y, 2, 2); x += w + Math.floor(rnd() * 5); } return cv.toDataURL(); };
  // pal(def) = the colors the player picked for a level, if any
  // Every level's way through, worked out by the picture thread soon after the start, so no page has to
  const heard = []; function fill(id, m) { const def = Levels.list.find(d => d.id === id); if (def && !(maps[id] && maps[id].def === def)) { const flat = p => [p[0] * 0.94 - p[2] * 0.34, p[2] * 0.42 + p[0] * 0.2 - p[1] * 0.9]; maps[id] = { ...m, def, at: p => { const q = flat(p); return [(q[0] - m.fit[0]) * m.fit[2] + m.fit[3], (q[1] - m.fit[1]) * m.fit[2] + m.fit[4]].map(Math.round); } }; } }
  const API = { fill, body, heard, has: d => !!(maps[d.id] && maps[d.id].def === d), dude, band, painter: paint, map, pal: () => null, def: id => Levels.twist(id) || Levels.list.find(d => d.id === id) || null,
    get(id, big) { if (id === 'casino') { if (!cache.casino) { const t = paint('Miami'); SCENE.casino(t); cache.casino = t.cv.toDataURL(); } return cache.casino; } return API.of(API.def(id), big); },
    of: (d, big) => big ? Film.pic(d, API.pal(d), 176, 99) : Film.pic(d, API.pal(d)),
    // Sets the big picture going
    play(el, d) { Film.play(el, d, API.pal(d)); } };
  return API;
})();
