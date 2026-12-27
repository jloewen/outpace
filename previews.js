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
    casino({ r, disc, man }) { r(0, 0, W, H, 0xe6ebf2); r(0, 40, W, 14, 0xd3dae4); for (const [x, h] of [[4, 22], [16, 15], [80, 19], [90, 26]]) { r(x, 40 - h, 6, h, 0xd6dde7); r(x - 1, 39 - h, 8, 2, 0xf6f8fb); } const Q = [0xff7f9a, 0xffd23f, 0x7fe0a0, 0x6fe0ff, 0xc99bff]; for (let k = 4; k >= 0; k--) disc(48, 24, 19 + k * 2, [0xf3dfe8, 0xf6eccb, 0xdcf1e2, 0xd9eff6, 0xe6def4][k]); for (let k = 0; k < 5; k++) r(18 + k * 4, 43 + k, 60 - k * 8, 1, Q[k]); r(32, 12, 32, 31, 0xff4f6e); r(32, 40, 32, 3, 0xffc62b); r(34, 5, 28, 8, 0x7a3ff0); for (let k = 0; k < 10; k++) r(34 + k * 3, k % 2 ? 4 : 12, 1, 1, 0xfff0a0); 'ff5a8a ffd23f 6fe0ff 7fe0a0 fff0a0 ff8a2a'.split(' ').forEach((c, k) => r(37 + k * 4, 7, 2, 4, '#' + c)); r(34, 17, 28, 12, 0xffc62b); for (let k = 0; k < 3; k++) { r(35 + k * 9, 18, 8, 10, 0xfffaf0); r(37 + k * 9, 21, 4, 4, 0xffc62b); r(38 + k * 9, 21, 1, 3, 0xffffff); } r(38, 33, 16, 5, 0x1c2350); r(40, 35, 12, 1, 0xffd23f); r(66, 23, 2, 14, 0xb9c0cd); disc(66, 22, 2, 0xff4f6e); r(64, 35, 4, 3, 0xffc62b); man(72, 35); },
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
    return maps[def.id] = { def, d: 'M' + R.map(p => at(p).join(' ')).join('L'), gates: c.gates.slice(1).map(g => at(flat(g.p))), start: at(R[0]), length: c.length, c: { route: c.route, gates: c.gates }, ...climb(c), at: p => at(flat(p)) };
  }
  // Two decorations for the menus: a runner on the spot, four steps, and a skyline to be coloured in by the page
  const dude = () => { const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = 128; cv.height = 18; const t = { g, r: (x, y, w, h, m) => { g.fillStyle = hex(m === 0x1c2240 ? 0xf6f1e4 : m); g.fillRect(x, y, w, h); } }; for (let f = 0; f < 8; f++) body(t, f * 16 + 8, 8 + (f & 1), f < 5 ? f & 1 : f === 5 ? 2 : 3, f > 5 ? f - 5 : 0, f); return cv.toDataURL(); };
  const band = () => { const cv = document.createElement('canvas'), g = cv.getContext('2d'); let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; cv.width = 320; cv.height = 64; for (const [a, lo] of [[0.45, 26], [1, 8]]) for (let x = 0; x < 320;) { const w = 8 + Math.floor(rnd() * 14), h = lo + Math.floor(rnd() * 26), q = Math.floor(rnd() * 4), W = Math.min(w, 320 - x); g.globalAlpha = a; g.fillStyle = '#000'; g.clearRect(x, 64 - h, W, h); g.fillRect(x, 64 - h, W, h); if (q === 0) g.fillRect(x + (W >> 1), 58 - h, 1, 6); if (q === 1) for (let k = 1; k < 4 && W > 8; k++) g.fillRect(x + k * 2, 64 - h - k * 2, W - k * 4, 2); for (let y = 68 - h; y < 62; y += 5) for (let i = x + 2; i < x + W - 2; i += 4) if (rnd() < 0.5) g.clearRect(i, y, 2, 2); x += w + Math.floor(rnd() * 5); } return cv.toDataURL(); };
  // pal(def) = the colours the player picked for a level, if any
  const API = { dude, band, painter: paint, map, pal: () => null, def: id => Levels.twist(id) || Levels.list.find(d => d.id === id) || null,
    get(id, big) { if (id === 'casino') { if (!cache.casino) { const t = paint('Miami'); SCENE.casino(t); cache.casino = t.cv.toDataURL(); } return cache.casino; } return API.of(API.def(id), big); },
    of: (d, big) => big ? Film.pic(d, API.pal(d), 176, 99) : Film.pic(d, API.pal(d)),
    // Sets the big picture going
    play(el, d) { Film.play(el, d, API.pal(d)); } };
  return API;
})();
