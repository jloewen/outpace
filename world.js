// Endless voxel world in all three directions, generated in cells from a seed. No rendering in here.
// The same seed always builds the same place, so anywhere you've been is still there when you return.
//
// This file is the engine: where islands sit, how they join, and the toolkit stages are built with.
// What stands on them lives in the st_*.js libraries, which plug in with World.add(role, name, meta, build).
// Every region (6 x 6 x 6 cells) rolls its own genome: surface patterns, spacing, boost strength, cast of stages.
// Signal colors never change meaning: blue = slide, coral = wall to kick or run, yellow = sends you up, cyan = speeds you along.
const PAL = { coral: 0xff7f68, blue: 0x2f6df6, yellow: 0xffc62b, cyan: 0x25d9e8, white: 0xf6f3ec, hoops: [0x3df0ff, 0xffa024, 0xff3da0] }; // hoops: weak, strong, mega

const World = (() => {
  const C = 128, L = 48;                    // cell width, level height
  let SEED = 7;
  // How the sandbox is put together. main = the palette at home, variety = how many palettes share the world, area = how far one reaches (cells),
  // the rest are shares of the usual amount
  const OPT = { main: 'Miami', variety: 32, area: 10, islands: 1, stages: 1, hoops: 1, toys: 1, deco: 1, safe: false, size: 1, towers: 1, marks: 1, floats: 1, holes: 1, rails: 1, hard: 0, kind: '', offToys: '', thin: 1 }, USUAL = { ...OPT };
  // Signals in colors that stay apart whichever kind of color vision you have: dark blue, orange-red, pale yellow, sky blue
  const SAFE = { slide: 0x0050b0, wall: 0xd55e00, up: 0xf8ec60, boost: 0x8ad4ff }, HOOPS = [PAL.hoops.slice(), [0x8ad4ff, 0xf8ec60, 0xd55e00]];
  function setup(o) { const was = JSON.stringify(OPT); Object.assign(OPT, o); PAL.hoops = HOOPS[OPT.safe ? 1 : 0]; if (JSON.stringify(OPT) === was) return false; memoPerm.seed = null; reseed(SEED); return true; }
  const cells = new Map(), memoDeck = new Map(), memoLink = new Map(), memoZone = new Map(), memoCol = new Map(), memoLook = new Map(), seen = new Set();
  const key = (i, j, k) => ((i + 4096) * 8192 + (j + 4096)) * 8192 + (k + 4096);
  const idx = v => Math.floor(v / C + 0.5), lev = y => Math.floor(y / L + 0.5), mod = (a, n) => ((a % n) + n) % n, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function hash(i, j, k, s) {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1440662683) ^ Math.imul(s + SEED * 101, 1274126177);
    h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function stream(i, j, k, s) { let a = Math.floor(hash(i, j, k, s) * 4294967296) | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // A rail through these points, smoothed. How far apart they are doesn't matter: the curve never doubles back on itself.
  // o.pow = it brings you up to that speed. o.kind: 1 = takes nothing off you, uphill too, 2 = faster the longer you stay on, 3 = throws you at o.to when it ends
  function railOf(Q, o = {}) {
    const P = [], L = [0], far = (a, b) => Math.hypot(...a.map((v, k) => v - b[k])); for (let n = 0; n < Q.length - 1; n++) {
      const b = Q[n], c = Q[n + 1], a = Q[n - 1], d = Q[n + 2], l1 = far(b, c) || 1, m = Math.max(1, Math.round(l1 / 2)), lean = (p, q, r, l0, l2) => q.map((v, k) => ((v - p[k]) / l0 * l2 + (r[k] - v) / l2 * l0) / (l0 + l2) * l1), B = a ? lean(a, b, c, far(a, b) || 1, l1) : c.map((v, k) => (v - b[k]) / 2), D = d ? lean(b, c, d, l1, far(c, d) || 1) : c.map((v, k) => (v - b[k]) / 2);
      for (let k = n ? 1 : 0; k <= m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t; P.push(b.map((v, q) => v * (2 * t3 - 3 * t2 + 1) + B[q] * (t3 - 2 * t2 + t) + c[q] * (3 * t2 - 2 * t3) + D[q] * (t3 - t2))); }
    }
    for (let n = 1; n < P.length; n++) L.push(L[n - 1] + far(P[n], P[n - 1])); const R = { P, S: L, len: L[L.length - 1], pow: o.pow, kind: o.kind || 0, to: o.to }, vols = [];
    for (let i = 0; i < P.length - 1; i += 14) { const j = Math.min(P.length - 1, i + 14), s = P.slice(i, j + 1), at = (k, fn) => Math[fn](...s.map(p => p[k])); vols.push({ type: 'rail', rail: R, i0: i, i1: j, lo: [0, 1, 2].map(k => at(k, 'min')), hi: [0, 1, 2].map(k => at(k, 'max')) }); }
    return { R, vols };
  }
  const tools = r => { const o = { r, chance: p => r() < p, int: (a, b) => a + Math.floor(r() * (b - a + 1)), num: (a, b) => a + r() * (b - a), pick: a => a[Math.floor(r() * a.length)] }; return o; };
  let nextId = 1;

  // ---------- library ----------
  // Roles: quad (a corner of an island), float (hangs in empty space), tower (one 48 m storey), route (level crossing), slide, hub (the island itself), region (a genome), mutator (dresses a finished cell)
  const LIB = { quad: [], float: [], tower: [], route: [], slide: [], hub: [], region: [], mutator: [] };
  function add(role, name, meta, build) { if (!LIB[role]) throw Error('No role ' + role); while (LIB[role].some(e => e.name === name)) name += ' II'; LIB[role].push({ role, name, w: 1, tags: [], skill: 1, ...meta, build }); }
  const weight = (e, g) => e.tags.reduce((w, t) => w * (g.tags[t] ?? 1), e.w) * (g.only && !e.tags.some(t => g.only.includes(t)) ? 0.03 : 1);
  function draw(list, w, r) { let s = 0; const ws = list.map(e => { const v = w(e); s += v; return v; }); let x = r() * s; for (let n = 0; n < list.length; n++) if ((x -= ws[n]) < 0) return list[n]; return list[list.length - 1]; }
  function cast(role, g, r, n) { const pool = LIB[role].slice(), out = []; while (out.length < n && pool.length) { const e = draw(pool, x => weight(x, g), r); out.push(e); pool.splice(pool.indexOf(e), 1); } return out; }

  // ---------- color ----------
  function hsl(h, s, l) { h = mod(h, 1); s = clamp(s, 0, 1); l = clamp(l, 0, 1); const f = n => { const k = (n + h * 12) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return (f(0) << 16) | (f(8) << 8) | f(4); }
  // Surface patterns, drawn in the shader
  const PAT = { voxel: 0, brick: 1, plank: 2, checker: 3, strata: 4, blotch: 5, window: 6, panel: 7, stripe: 8, glow: 9, dots: 10, camo: 11, fade: 12, tile: 13, rib: 14, plain: 15 };
  const shade = (c, k) => ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k);
  // The special blocks of the sandbox: colors, size (w across, l along, h high), and the empty space they need: to the sides, above, ahead
  const TOYS = {
    toss: { name: 'Catapult', say: 'Throws you a long way in the direction you are going', col: 0xff8a2a, col2: 0xffc060, pat: 'stripe', w: 7, l: 7, h: 0.35, room: 1, up: 14 }, rocket: { name: 'Rocket pad', say: 'Straight up, higher than anything else', col: 0xff4fd8, pat: 'glow', w: 5, l: 5, h: 0.35, room: 1.5, up: 60 },
    over: { name: 'Overdrive', say: 'A boost strip that goes past the usual top speed', col: 0x9a48ff, col2: 0xd08cff, pat: 'stripe', w: 6, l: 15, h: 0.3, room: 0.3, up: 5, ahead: 62 }, charge: { name: 'Charger', say: 'Endless stamina for five seconds', col: 0x4cf080, pat: 'glow', w: 6, l: 6, h: 0.35, room: 0.5, up: 5 },
    tramp: { name: 'Trampoline', say: 'Every bounce goes higher than the last', col: 0x18b890, col2: 0x60ffd0, pat: 'dots', w: 9, l: 9, h: 0.5, room: 0.5, up: 32 }, ice: { name: 'Ice', say: 'You keep all your speed, but it is hard to steer', col: 0xc4f2ff, col2: 0x8cd4f6, pat: 'blotch', w: 14, l: 14, h: 0.2, room: 0, up: 4 },
    bump: { name: 'Bumper', say: 'Knocks you away. The faster you hit it, the harder', col: 0xffe03a, pat: 'checker', w: 3.4, l: 3.4, h: 5.5, room: 3, up: 9 }, magnet: { name: 'Magnet wall', say: 'You never slip off it, and you get faster all the way along', col: 0xc058ff, col2: 0x6a3cff, pat: 'rib', w: 1.4, l: 18, h: 10, room: 2.2, up: 11 }
  };
  // Turns a hand-picked palette into materials: [color, pattern, color higher up]. Which colors lead changes from area to area
  function palette(p, pats, mix) {
    const c = { ...p.c, ...(OPT.safe ? SAFE : {}) }, f = { ...p.fade }, swap = (a, b) => { [c[a], c[b]] = [c[b], c[a]]; [f[a], f[b]] = [f[b], f[a]]; };
    if (mix < 0.3) swap('top', 'alt'); if (mix * 7 % 1 < 0.35) swap('body', 'stone'); if (mix * 13 % 1 < 0.3) swap('leaf', 'accent');
    const P = { top: PAT[pats[0]], body: PAT[pats[1]], leaf: PAT[pats[2]], accent: PAT[pats[3]], alt: PAT[pats[4]], trim: PAT.plain, stone: PAT.brick, wood: PAT.plank, white: PAT.voxel, dark: PAT.voxel, glow: PAT.glow, glass: PAT.panel, wind: PAT.voxel, wall: PAT.rib, slide: PAT.stripe, up: PAT.glow, boost: PAT.stripe };
    c.trim = shade(c.body, 0.62); c.wind = p === PALETTES.blank ? c.boost : c.white; const o = {}; for (const k in P) o[k] = [c[k], P[k], f[k]]; PAL.hoops.forEach((h, n) => { o['hoop' + (n + 1)] = [h, PAT.glow]; }); return o;
  }
  // Palettes cover areas far bigger than a region, about as far as you can see, so one look surrounds you until you travel on. Neighbors always differ
  const memoPerm = [];
  function area(i, j, k) {
    const AW = OPT.area, AT = Math.round(AW * 1.4), H = AW >> 1, c = Math.floor((k + (AT >> 1)) / AT), w = c || Math.abs(i) > 3 || Math.abs(j) > 3 ? 1 : 0, near = (v, s) => Math.round((hash(Math.floor(v / 3), Math.floor(k / 3), 0, s) - 0.5) * 2) * w, off = s => c ? Math.floor(hash(c, s, 0, 72) * AW) : 0;
    return [Math.floor((i + H + near(j, 73) + off(1)) / AW), Math.floor((j + H + near(i, 74) + off(2)) / AW), c];
  }
  function paletteAt(a, b, c) {
    if (memoPerm.seed !== SEED) { memoPerm.seed = SEED; memoPerm.length = 0; const r = stream(1, 2, 3, 75), rest = PALETTES.map((_, n) => n).slice(1); memoPerm.push(0); while (rest.length) memoPerm.push(rest.splice(Math.floor(r() * rest.length), 1)[0]); const all = memoPerm.map(n => PALETTES[n]), first = [...all, PALETTES.blank].find(p => p.name === OPT.main) || all[0]; memoPerm.pool = [first, ...all.filter(p => p !== first)].slice(0, Math.max(1, OPT.variety)); }
    const l = memoPerm.pool, n = l.length, step = s => s.find(v => v % n) || 0; return l[mod(a + step([5, 3, 2, 1]) * b + step([11, 7, 5, 3, 2, 1]) * c, n)]; // steps that never land on the same palette next door
  }
  // ---------- regions ----------
  const RS = 6;
  function region(i, j, k) { // sheared from layer to layer, so borders never line up into a grid
    const c = Math.floor((k + 1) / RS), a = Math.floor((i + 1 + Math.floor(hash(c, 1, 0, 70) * RS)) / RS), b = Math.floor((j + 1 + Math.floor(hash(c, a, 1, 71) * RS)) / RS); return [a, b, c];
  }
  const isHome = (i, j, k) => Math.abs(i) <= 1 && Math.abs(j) <= 1 && Math.abs(k) <= 1;
  // A region as it looks under the palette of the area it's in
  function zone(i, j, k) { if (course) return course.zone; const q = key(i, j, k); let v = memoLook.get(q); if (!v) memoLook.set(q, v = look(i, j, k)); return v; }
  function look(i, j, k) {
    const g = genome(i, j, k), home = g.name === 'Home' || isHome(i, j, k), [a, b, c] = home ? [0, 0, 0] : area(i, j, k), q = key(a, b, c); let v = g.looks.get(q); if (v) return v;
    const p = paletteAt(a, b, c); v = { ...g, id: g.id + '/' + a + ',' + b + ',' + c, pal: p.name, mat: palette(p, g.pats, home || OPT.variety < 2 ? 0.99 : hash(a, b, c, 76)), sky: p.sky, weather: p.lamp, haze: 1, clear: p.clear * (g.every > 1 ? 0.88 : 1), title: placeOf(home ? 'Home' : g.name, hash(a, b, c, 91)) };
    g.looks.set(q, v); return v;
  }
  function genome(i, j, k) {
    const home = isHome(i, j, k) && !(OPT.kind && (i || j || k)), [a, b, c] = home ? [999, 999, 999] : region(i, j, k), q = key(a, b, c); let g = memoZone.get(q); if (g) return g;
    const r = stream(a, b, c, 60), t = tools(r);
    g = {
      id: a + ',' + b + ',' + c, 
      pats: [t.pick(['voxel', 'voxel', 'checker', 'tile', 'blotch', 'panel', 'plank', 'dots']), t.pick(['voxel', 'brick', 'strata', 'rib', 'camo', 'panel', 'fade']), t.pick(['voxel', 'blotch', 'camo', 'dots']), t.pick(['plain', 'stripe', 'panel', 'glow']), t.pick(['voxel', 'tile', 'checker', 'strata', 'window'])],
      hard: clamp((Math.hypot(i, j) + Math.abs(k) - 1.5) / 12 + t.num(-0.25, 0.25), 0, 1), // 0 easy .. 1 hard, drifting up away from home
      density: 0.62, every: 1, lift: 1, quads: [2, 4], down: 0.44, up: 0.26, floats: 0.3, ramps: 2, deck: [22, 30], wide: 1, // layout
      hoops: 0.25, wind: 0.1, tags: {}, only: null, muts: t.int(1, 3), cast: 6, name: 'Isles'
    };
    let arch = null; if (home) Object.assign(g, { hard: 0, muts: 1, pats: ['voxel', 'brick', 'voxel', 'plain', 'tile'], name: 'Home' });
    else if (LIB.region.length) { arch = draw(LIB.region, e => e.w, r); if (OPT.kind) arch = LIB.region.find(e => e.name === OPT.kind) || arch; arch.build(g, t); g.name = arch.name; }
    g.hard = clamp(g.hard + (home ? 0 : OPT.hard), 0, 1); g.looks = new Map(); g.hoops = home ? 0.35 : 0.14 + hash(a, b, c, 62) * 0.28; g.arch = arch && arch.name;
    if (home) g.tags = { easy: 4, hard: 0.1 };
    g.casts = { quad: cast('quad', g, r, g.cast), float: cast('float', g, r, 4), route: cast('route', g, r, 4), slide: cast('slide', g, r, 4), hub: cast('hub', g, r, 3), mutator: cast('mutator', g, r, g.muts) };
    memoZone.set(q, g); return g;
  }

  const mega = Mega.bind(stream, tools, C, L, isHome, () => OPT.marks);
  // ---------- decks: one island per cell, or a storey of an endless tower ----------
  // Towers stand 3 to 7 storeys tall, then stop: open air, and further up something else. spireAt = { k0, n } for the tower a level belongs to, or null
  function column(i, j) { const q = i * 8192 + j; let v = memoCol.get(q); if (v === undefined) { const n = (a, b) => hash(a, b, 0, 90) < 0.11 * OPT.towers; v = (i === 1 && j === 0) || (Math.abs(i) + Math.abs(j) > 1 && n(i, j) && !n(i - 1, j) && !(i === 2 && j === 0)); memoCol.set(q, v); } return v; }
  const TALLEST = 7, EVERY = 15;
  function spireAt(i, j, k) { if (!column(i, j)) return null; const home = i === 1 && j === 0, c = home ? 0 : Math.floor((k + Math.floor(hash(i, j, 0, 97) * EVERY)) / EVERY); if (home) { if (k >= -2 && k < 4) return { k0: -2, n: 6 }; if (k > -20 && k < 20) return null; } const c2 = Math.floor((k + Math.floor(hash(i, j, 0, 97) * EVERY)) / EVERY), k0 = c2 * EVERY - Math.floor(hash(i, j, 0, 97) * EVERY) + 2 + Math.floor(hash(i, j, c2, 98) * 4), n = 3 + Math.floor(hash(i, j, c2, 99) * (TALLEST - 2)); return hash(i, j, c2, 96) < 0.7 && k >= k0 && k < k0 + n ? { k0, n } : null; }
  const isSpire = (i, j, k) => !!spireAt(i, j, k), byRoof = (i, j, k) => isSpire(i, j, k - 1) || isSpire(i, j, k - 2) || isSpire(i, j, k + 1); // room to stand on the roof, and nothing jammed under the foot
  // Shafts of open air, 256 m across and most of 500 m tall, wander through the world. Nothing but sky and the odd hoop
  const coiled = (i, j, k) => { const I = Math.floor(i / 2), J = Math.floor(j / 2), c = Math.floor((k + hash(I, J, 0, 93) * 10) / 10); return hash(I, J, c, 97) < 0.55; }; // half the shafts have a ramp in them, the others a string of hoops
  const shaft = (i, j, k) => { const c = Math.floor((k + hash(Math.floor(i / 2), Math.floor(j / 2), 0, 93) * 10) / 10); return !isHome(i, j, k) && !isHome(i - 1, j, k) && !isHome(i + 1, j, k) && !isHome(i, j - 1, k) && !isHome(i, j + 1, k) && hash(Math.floor(i / 2), Math.floor(j / 2), c, 91) < 0.13 * OPT.holes; };
  function deck(i, j, k) {
    const q = key(i, j, k); let d = memoDeck.get(q); if (d !== undefined) return d;
    const h = s => hash(i, j, k, s), g = zone(i, j, k), size = s => Math.round((g.deck[0] + Math.floor(h(s) * (g.deck[1] - g.deck[0] + 1))) * OPT.size);
    if (isSpire(i, j, k)) d = { x: i * C, z: j * C, y: k * L, hx: 34, hz: 24, spire: true };
    else if (!i && !j && !k) d = { x: 0, z: 0, y: 0, hx: 26, hz: 26 };
    else if (shaft(i, j, k) || (!isHome(i, j, k) && byRoof(i, j, k))) d = null;
    else if (!isHome(i, j, k) && mega.near(i, j, k)) d = null; // a landmark stands here
    else if (isHome(i, j, k) || (mod(k, g.every) === 0 && h(1) < g.density * OPT.islands)) d = { x: i * C + (h(2) * 9 | 0) - 4, z: j * C + (h(3) * 9 | 0) - 4, y: k * L + (h(4) * 11 | 0) - 5, hx: size(5), hz: size(6) };
    else d = null;
    memoDeck.set(q, d); return d;
  }
  // Secret places: a stand with a beam of light you can see from far off. Six kinds, one in tens of thousands of cells each, the last far rarer still. Never close to home
  const SECRET = 2.2e-5, secret = (i, j, k) => { if (Math.abs(i) + Math.abs(j) < 10) return -1; const r = hash(i, j, k, 4242); if (r >= SECRET * 5.04) return -1; if (deck(i, j, k) || deck(i, j, k + 1) || deck(i, j, k - 1) || shaft(i, j, k) || column(i, j) || mega.near(i, j, k)) return -1; return Math.min(5, Math.floor(r / SECRET)); };
  const spotOf = (i, j, k) => [SEED, i, j, k].join(':');
  const secretNear = (x, y, z) => { if (course) return null; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) { const i = idx(x) + a, j = idx(z) + b, k = lev(y) + d, n = secret(i, j, k); if (n >= 0 && Math.hypot(x - i * C, z - j * C) < 22 && Math.abs(y - k * L - 4) < 14) return { n, spot: spotOf(i, j, k) }; } return null; };
  // The nearest one within about 800 m, for its beam of light. [x, y, z] or null
  const beacon = (x, y, z, found) => { let best = null, near = 830; if (!course) for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) for (let d = -15; d <= 15; d++) { const i = idx(x) + a, j = idx(z) + b, k = lev(y) + d; if (secret(i, j, k) < 0 || found.has(spotOf(i, j, k))) continue; const l = Math.hypot(i * C - x, j * C - z, k * L - y); if (l < near) { near = l; best = [i * C, k * L, j * C]; } } return best; };
  // Clear air above a deck, before the next thing that could be there
  const full = (i, j, k) => !!deck(i, j, k) || (!isSpire(i, j, k) && !!mega.near(i, j, k)), above = (i, j, k) => full(i, j, k + 1) ? 24 : full(i, j, k + 2) ? 68 : 110;
  // Where a route meets a deck. ax 0 = along x, 1 = along z. u = position along the route, w = across it.
  function edge(d, ax, side) {
    if (!d) return null;
    if (d.spire) return ax ? null : { u: d.x + side * 34, w: d.z, y: d.y + (side > 0 ? 24 : 0) };
    return ax ? { u: d.z + side * d.hz, w: d.x, y: d.y } : { u: d.x + side * d.hx, w: d.z, y: d.y };
  }
  // The route leaving a cell toward +x or +z: down a level, up a level, or across.
  function options(i, j, k, ax) {
    const A = edge(deck(i, j, k), ax, 1); if (!A) return []; const ni = i + (ax ? 0 : 1), nj = j + (ax ? 1 : 0), g = zone(i, j, k), r = hash(i, j, k, 20 + ax);
    const to = kk => { const B = edge(deck(ni, nj, kk), ax, -1); if (!B) return null; const s = Math.abs(B.y - A.y) / (B.u - A.u); return s < 0.92 ? { A, B, k: kk, slide: Math.abs(B.y - A.y) > 14 } : null; };
    if (!i && !j && !k) return [ax ? to(-1) : to(0)].filter(Boolean); if (!j && !k && i === -1 && !ax) return [];
    return [r < g.down && to(k - 1), r < g.down + g.up && to(k + 1), to(k)].filter(Boolean);
  }
  function link(i, j, k, ax) {
    const q = key(i, j, k) * 2 + ax; let l = memoLink.get(q); if (l !== undefined) return l;
    // Slides from higher up win: a lower one is dropped if it might cross one or share its landing. Level crossings have their own lane.
    const over = [...options(i, j, k + 1, ax), ...options(i, j, k + 2, ax)].filter(o => o.slide);
    l = options(i, j, k, ax).find(o => !o.slide || !over.some(u => u.k <= o.k)) || null;
    memoLink.set(q, l); return l;
  }
  // What touches one side of a deck: 'in' = a slide arrives here, 'out' = a slide leaves, 'flat', or ''
  function sideUse(i, j, k, ax, side) {
    let use = ''; const note = l => { if (!l) return; if (!l.slide) use = use || 'flat'; else use = (side > 0 ? l.A.y : l.B.y) < (side > 0 ? l.B.y : l.A.y) ? 'in' : 'out'; };
    if (side > 0) note(link(i, j, k, ax)); else for (const kk of [k - 1, k, k + 1]) { const l = link(i - (ax ? 0 : 1), j - (ax ? 1 : 0), kk, ax); if (l && l.k === k) note(l); }
    return use;
  }

  // ---------- the stage toolkit ----------
  // A stage builds in its own coordinates: a = outward along one axis, b = along the other, h = height above the deck.
  // Anything outside its volume is trimmed, so stages can never block a slide or each other.
  const AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], CAP = 170;
  let lint = null; // the lab sets this to collect complaints
  function maker(c, g) {
    const grow = (x, y, z, a, b, d) => { if (c.cap && c.boxes.length + c.deco.length > c.cap) throw new RangeError('too big'); c.lo[0] = Math.min(c.lo[0], x - a); c.lo[1] = Math.min(c.lo[1], y - b); c.lo[2] = Math.min(c.lo[2], z - d); c.hi[0] = Math.max(c.hi[0], x + a); c.hi[1] = Math.max(c.hi[1], y + b); c.hi[2] = Math.max(c.hi[2], z + d); };
    const mat = m => Array.isArray(m) ? m : typeof m === 'number' ? [OPT.main === 'Blank' && OPT.variety < 2 && !course ? 0xe3e9f1 : m, 0] : g.mat[m] || (lint && lint.push('unknown material ' + m), g.mat.body);
    // World-space block between two corners
    function block(x0, y0, z0, x1, y1, z1, m, o = {}) {
      const [col, pat, col2] = mat(m), h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], b = { id: nextId++, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, h, A: AXES, col, col2, pat, kind: o.kind || (o.thin ? 'tree' : ''), pow: o.pow, dir: o.dir, r: Math.hypot(h[0], h[1], h[2]) };
      (o.deco ? c.deco : c.boxes).push(b); grow(b.x, b.y, b.z, h[0], h[1], h[2]); return b;
    }
    // Slope along one axis. Smooth to run on, drawn as voxel steps.
    function slope(ax, u0, y0, u1, y1, w, wide, m, o = {}) {
      if (u1 < u0) [u0, y0, u1, y1] = [u1, y1, u0, y0];
      const [col, pat, col2] = mat(m), du = u1 - u0, dy = y1 - y0, len = Math.hypot(du, dy), F = ax ? [0, dy / len, du / len] : [du / len, dy / len, 0], S = ax ? [1, 0, 0] : [0, 0, -1], N = [F[1] * S[2] - F[2] * S[1], F[2] * S[0] - F[0] * S[2], F[0] * S[1] - F[1] * S[0]], t = 1;
      const p = [(u0 + u1) / 2, (y0 + y1) / 2], x = (ax ? w : p[0]) - N[0] * t / 2, y = p[1] - N[1] * t / 2, z = (ax ? p[0] : w) - N[2] * t / 2, h = [wide / 2, t / 2, len / 2 + 0.05];
      (o.deco ? c.deco : c.boxes).push({ id: nextId++, x, y, z, h, A: [S, N, F], col, col2, slick: m === 'slide', pat, kind: o.kind || '', pow: o.pow, dir: o.dir, r: Math.hypot(h[0], h[1], h[2]), step: { ax, u0, y0, u1, y1, w, wide } });
      grow(ax ? w : p[0], p[1], ax ? p[0] : w, ax ? wide / 2 : du / 2 + 1, Math.abs(dy) / 2 + 2, ax ? du / 2 + 1 : wide / 2);
    }
    // Something solid at any angle. Nothing is drawn: whoever puts it there draws it
    function solid(p, h, A, o = {}) { const R = Math.hypot(...h); c.boxes.push({ id: nextId++, x: p[0], y: p[1], z: p[2], h, A, col: 0, pat: 0, kind: o.kind || '', hid: true, r: R }); if (o.quad) { const b = c.boxes[c.boxes.length - 1], [col, pat, col2] = mat(o.m); delete b.hid; Object.assign(b, { col, pat, quad: o.quad, rim: o.rim || 0, top: !!o.top }); if (col2 !== undefined) b.col2 = col2; } const e = n => Math.abs(A[0][n]) * h[0] + Math.abs(A[1][n]) * h[1] + Math.abs(A[2][n]) * h[2]; grow(...p, e(0), e(1), e(2)); }
    // Launch ramp heading out from u0: curves up to a yellow lip
    function launch(ax, u0, s, y, w, wide = 10, pow = 1) { const Q = [[0, 0], [6, 1], [12, 4], [17, 7.9]]; for (let m = 0; m < 3; m++) slope(ax, u0 + s * Q[m][0], y + Q[m][1], u0 + s * Q[m + 1][0], y + Q[m + 1][1], w, wide, 'slide'); slope(ax, u0 + s * 17, y + 7.9, u0 + s * 20, y + 11.2, w, wide, 'up', { kind: 'launch', pow }); }
    // f: {ox, oy, oz, sx, sz, swap} local -> world. vol: {a:[lo,hi], b:[lo,hi], h:[lo,hi]}. keep: boxes that must stay empty
    function stage(f, vol, r, extra = {}, keep = []) {
      let nb = 0, nd = 0; const e = 1e-6, wx = (a, b) => f.ox + f.sx * (f.swap ? b : a), wz = (a, b) => f.oz + f.sz * (f.swap ? a : b);
      const dirOut = d => d && (f.swap ? [f.sx * d[1], f.sz * d[0]] : [f.sx * d[0], f.sz * d[1]]);
      const s = {
        ...tools(r), g, hard: g.hard, mat: g.mat, vol, A: vol.a[1], B: vol.b[1], top: vol.h[1], bottom: vol.h[0], ...extra,
        // Solid block between two corners. o: {thin} camera ignores it, {kind, pow, dir} special, {deco} no collision
        box(a0, b0, h0, a1, b1, h1, m = 'body', o = {}) {
          if (a0 > a1) [a0, a1] = [a1, a0]; if (b0 > b1) [b0, b1] = [b1, b0]; if (h0 > h1) [h0, h1] = [h1, h0];
          if (![a0, b0, h0, a1, b1, h1].every(Number.isFinite)) { lint && lint.push('bad number'); return; }
          if (lint && (a0 < vol.a[0] - e || a1 > vol.a[1] + e || b0 < vol.b[0] - e || b1 > vol.b[1] + e || h0 < vol.h[0] - e || h1 > vol.h[1] + e)) lint.push('outside volume');
          a0 = Math.max(a0, vol.a[0]); a1 = Math.min(a1, vol.a[1]); b0 = Math.max(b0, vol.b[0]); b1 = Math.min(b1, vol.b[1]); h0 = Math.max(h0, vol.h[0]); h1 = Math.min(h1, vol.h[1]);
          if (a1 - a0 < 0.05 || b1 - b0 < 0.05 || h1 - h0 < 0.05) return;
          if (o.deco && !o.sign && !course && nd * 0.618 % 1 >= OPT.deco) { nd++; return; }
          if (!o.deco || o.force) for (const q of keep) if (a1 > q[0] + e && a0 < q[3] - e && b1 > q[1] + e && b0 < q[4] - e && h1 > q[2] + e && h0 < q[5] - e) { lint && lint.push('blocks a lane'); return; }
          if (o.deco ? nd++ >= CAP : nb++ >= CAP) { lint && lint.push(o.deco ? 'too much decoration' : 'too many blocks'); return; }
          const x0 = wx(a0, b0), x1 = wx(a1, b1), z0 = wz(a0, b0), z1 = wz(a1, b1);
          return block(Math.min(x0, x1), f.oy + h0, Math.min(z0, z1), Math.max(x0, x1), f.oy + h1, Math.max(z0, z1), m, o.dir ? { ...o, dir: dirOut(o.dir) } : o);
        },
        deco(a0, b0, h0, a1, b1, h1, m = 'accent') { return s.box(a0, b0, h0, a1, b1, h1, m, { deco: true }); },
        // Slope along 'a' or 'b' from (p0,h0) to (p1,h1), spanning q0..q1 sideways. Keep it under 40 degrees to be runnable.
        ramp(ax, p0, h0, p1, h1, q0, q1, m = 'top', o = {}) {
          if (q0 > q1) [q0, q1] = [q1, q0]; const P = ax === 'a' ? vol.a : vol.b, Q = ax === 'a' ? vol.b : vol.a;
          if (Math.min(p0, p1) < P[0] - e || Math.max(p0, p1) > P[1] + e || q0 < Q[0] - e || q1 > Q[1] + e || Math.min(h0, h1) < vol.h[0] - e || Math.max(h0, h1) > vol.h[1] + e || Math.abs(p1 - p0) < 0.2) { lint && lint.push('ramp outside volume'); return; }
          if (lint && !o.kind && m !== 'slide') { const d = Math.atan2(Math.abs(h1 - h0), Math.abs(p1 - p0)) * 57.3; if (d > 40) lint.push('ramp too steep: ' + Math.round(d)); }
          const w = (q0 + q1) / 2, along = ax === 'a' ? [[p0, w], [p1, w]] : [[w, p0], [w, p1]], X = along.map(p => wx(p[0], p[1])), Z = along.map(p => wz(p[0], p[1])), wax = (ax === 'a') === !f.swap ? 0 : 1; nb++;
          slope(wax, wax ? Z[0] : X[0], f.oy + h0, wax ? Z[1] : X[1], f.oy + h1, wax ? X[0] : Z[0], q1 - q0, m, o.dir ? { ...o, dir: dirOut(o.dir) } : o);
        },
        // Bounce pad centerd on (a,b), top at h. It throws you `rise` meters. Chained bounces fade unless you do something skillful between them.
        pad(a, b, h, rise = 14, size = 4) { s.box(a - size / 2 - 0.5, b - size / 2 - 0.5, h - 1, a + size / 2 + 0.5, b + size / 2 + 0.5, h + 0.25, 'white'); s.box(a - size / 2, b - size / 2, h - 0.5, a + size / 2, b + size / 2, h + 0.5, 'up', { kind: 'pad', pow: Math.sqrt(52 * rise) }); },
        // Yellow lip that throws you up, stronger the faster you arrive. dir = the way it faces, e.g. [1,0]
        kicker(a, b, h, dir, size = 6, pow = 1) { const d = dir[0] || dir[1], ax = dir[0] ? 'a' : 'b', p = dir[0] ? a : b, q = dir[0] ? b : a; s.ramp(ax, p, h, p + d * 6, h + 1.5, q - size / 2, q + size / 2, 'slide'); s.ramp(ax, p + d * 6, h + 1.5, p + d * 10, h + 5, q - size / 2, q + size / 2, 'up', { kind: 'launch', pow: pow * g.lift }); },
        // Strip on the floor that speeds you along dir
        boost(a0, b0, a1, b1, h, dir, pow = 26) { s.box(a0, b0, h - 0.4, a1, b1, h + 0.12, 'boost', { kind: 'boost', dir, pow }); },
        // Ring to fly through: gives speed, a dash and an air jump. axis = the way you travel through it: 'a', 'b' or 'h'. size = inner radius
        // tier 1 to 3 = strength; left out, it's as strong as the open space around it allows
        hoop(a, b, h, axis = 'a', size = 3, tier = 0) { const d = axis === 'h' ? [0, 1, 0] : (axis === 'a') === !f.swap ? [1, 0, 0] : [0, 0, 1]; c.vols.push({ id: nextId++, type: 'hoop', x: wx(a, b), y: f.oy + h, z: wz(a, b), d, rad: size, tier }); },
        // A rail through [a, b, h] points. o as in railOf
        rail(pts, o = {}) { const { R, vols } = railOf(pts.map(p => [wx(p[0], p[1]), f.oy + p[2], wz(p[0], p[1])]), o); (c.rails || (c.rails = [])).push(R); for (const v of vols) { v.id = nextId++; c.vols.push(v); } return R; },
        // Column or corridor of wind. v = [a, b, h] speed it carries you toward
        wind(a0, b0, h0, a1, b1, h1, v) {
          a0 = Math.max(a0, vol.a[0]); a1 = Math.min(a1, vol.a[1]); b0 = Math.max(b0, vol.b[0]); b1 = Math.min(b1, vol.b[1]); h1 = Math.min(h1, vol.h[1]); h0 = Math.max(h0, vol.h[0]); if (a1 <= a0 || b1 <= b0 || h1 <= h0) return;
          const x0 = wx(a0, b0), x1 = wx(a1, b1), z0 = wz(a0, b0), z1 = wz(a1, b1), d = dirOut([v[0], v[1]]);
          c.vols.push({ id: nextId++, type: 'wind', lo: [Math.min(x0, x1), f.oy + h0, Math.min(z0, z1)], hi: [Math.max(x0, x1), f.oy + h1, Math.max(z0, z1)], v: [d[0], v[2], d[1]] });
          const n = Math.min(26, 6 + (a1 - a0) * (b1 - b0) * (h1 - h0) / 260 | 0), L2 = Math.hypot(...v) || 1; for (let m = 0; m < n; m++) { const p = [s.num(a0, a1 - 0.4), s.num(b0, b1 - 0.4), s.num(h0, h1 - 0.4)], q = v.map(x => 0.25 + Math.abs(x) / L2 * 2.4); s.box(p[0], p[1], p[2], Math.min(a1, p[0] + q[0]), Math.min(b1, p[1] + q[1]), Math.min(h1, p[2] + q[2]), 'wind', { deco: true, sign: true }); }
        },
        // A small tree or plant-like clump standing on h
        tree(a, b, h, k = 1) { const t = s.int(3, 6) * k, w = s.int(3, 6) * k; s.box(a - 0.5 * k, b - 0.5 * k, h, a + 0.5 * k, b + 0.5 * k, h + t, 'wood', { thin: true }); s.box(a - w / 2, b - w / 2, h + t, a + w / 2, b + w / 2, h + t + 2 * k, 'leaf', { thin: true }); s.box(a - w / 4, b - w / 4, h + t + 2 * k, a + w / 4, b + w / 4, h + t + 3 * k, 'leaf', { thin: true }); }
      }; return s;
    }
    // Arches over a slide are scenery: fast riders fly high, and hitting a lintel is no fun
    function openTop(s, gap, deep = 1e9) { const box = s.box; s.box = (a0, b0, h0, a1, b1, h1, m, o = {}) => { // deep = how far supports may reach down before they meet the slide below
      const y = Math.min(s.y(clamp(a0 / gap, 0, 1)), s.y(clamp(a1 / gap, 0, 1))) - deep; if (h0 > h1) [h0, h1] = [h1, h0]; if (h1 < y + 0.2) return; h0 = Math.max(h0, y); return box(a0, b0, h0, a1, b1, h1, m, !o.kind && !o.deco && Math.min(b0, b1) < 3.5 && Math.max(b0, b1) > -3.5 && Math.min(h0, h1) > Math.max(s.y(clamp(a0 / gap, 0, 1)), s.y(clamp(a1 / gap, 0, 1))) + 3.5 ? { ...o, deco: true } : o); }; }
    // Every staircase stays runnable: anything standing in its path or hanging too low over it is cut back
    const ROOM = 3, EDGE2 = 0.3;
    function tidy(from) {
      const ramps = c.boxes.slice(from).filter(b => b.step && !b.kind && !b.slick && Math.abs(b.step.y1 - b.step.y0) > 0.8 && Math.abs(b.step.y1 - b.step.y0) < Math.abs(b.step.u1 - b.step.u0) * 0.9); if (!ramps.length) return;
      for (const R of ramps) {
        const s = R.step, U = s.ax ? 2 : 0, W = s.ax ? 0 : 2, up = s.y1 > s.y0, half = s.wide / 2 - Math.min(EDGE2, s.wide * 0.15), w0 = s.w - half, w1 = s.w + half, uA = up ? s.u0 : s.u0 - 1.2, uB = up ? s.u1 + 1.2 : s.u1, at = u => s.y0 + (s.y1 - s.y0) * clamp((u - s.u0) / (s.u1 - s.u0), 0, 1);
        for (let n = c.boxes.length - 1; n >= from; n--) {
          const b = c.boxes[n]; if (b.step || (b.kind && b.kind !== 'tree')) continue; const lo = [b.x - b.h[0], b.y - b.h[1], b.z - b.h[2]], hi = [b.x + b.h[0], b.y + b.h[1], b.z + b.h[2]];
          if (lo[W] >= w1 - 0.01 || hi[W] <= w0 + 0.01) continue; const u0 = Math.max(lo[U], uA), u1 = Math.min(hi[U], uB); if (u1 - u0 < 0.02) continue;
          const a = Math.min(at(u0), at(u1)), z = Math.max(at(u0), at(u1)), top = hi[1]; if (lo[1] > z + ROOM || top < a + 0.45) continue;
          // where along the ramp does the block really poke out of it?
          const slope = (s.y1 - s.y0) / (s.u1 - s.u0), m = (u0 + u1) / 2, N = Math.max(2, Math.ceil(u1 - u0)); let p0 = null, p1 = null; for (let q = 0; q <= N; q++) { const u = u0 + (u1 - u0) * q / N, y = at(u); if (top > y + 0.35 && lo[1] < y + ROOM) { p0 = p0 === null ? u : p0; p1 = u; } } if (p0 === null) continue;
          p0 = Math.max(lo[U], p0 - (u1 - u0) / N); p1 = Math.min(hi[U], p1 + (u1 - u0) / N); const cut0 = [0, 0, 0], cut1 = [0, 0, 0]; cut0[U] = Math.max(lo[U], p0); cut1[U] = Math.min(hi[U], p1); cut0[W] = w0; cut1[W] = w1; cut0[1] = Math.min(at(cut0[U]), at(cut1[U])) - 0.2; cut1[1] = Math.max(at(cut0[U]), at(cut1[U])) + ROOM;
          c.boxes.splice(n, 1); const L0 = lo.slice(), H0 = hi.slice(), pieces = [];
          for (const ax of [W, U, 1]) { if (cut0[ax] - L0[ax] > 0.25) { const h = H0.slice(); h[ax] = cut0[ax]; pieces.push([L0.slice(), h]); } L0[ax] = Math.max(L0[ax], cut0[ax]); if (H0[ax] - cut1[ax] > 0.25) { const l = L0.slice(); l[ax] = cut1[ax]; pieces.push([l, H0.slice()]); } H0[ax] = Math.min(H0[ax], cut1[ax]); }
          for (const [l, h] of pieces) if ([0, 1, 2].every(q => h[q] - l[q] > 0.2)) block(l[0], l[1], l[2], h[0], h[1], h[2], [b.col, b.pat, b.col2], { thin: b.kind === 'tree' });
        }
      }
    }
    return { block, slope, solid, launch, stage, grow, openTop, tidy };
  }
  // What the areas are called where you can read it. The names before the = are the builders' own
  const PLACES = Object.fromEntries('Home=The Room You Started In|Isles=Parking Garage, Level 3/Parking Garage, Level 9/Parking Garage, No Level|Void=Service Corridor/Behind the Walls|Thicket=Indoor Garden, Closed/Office Plants|Canopy=Atrium, Upper Floor/Skylight Nine|Warren=Storage Units/Unit 114|Terraces=Vacation Rentals, Off Season/Balconies, Nobody Home|Old Town=The Street You Remember/Model Village, Full Size|Reef=Aquarium After Hours/Drained Aquarium|Bazaar=Shopping Center, 4 a.m./Food Court, Closed|Hive=Office Floor 12/Office Floor 12, Again|Mosswood=Motel Courtyard/Garden Center at Night|Rookery=Stairwell C/Fire Escape|Scaffold=Under Renovation/Opening Soon|Nursery=Soft Play Area/Birthday Room|Causeway=Pedestrian Bridge/Moving Walkway, Stopped|Labyrinth=Hotel Corridor/Same Hotel Corridor|Undercroft=Basement, Lights On/Boiler Room|Cascade=Leisure Pool/Wave Machine, Off|Upspring=Lift Lobby/Lift Lobby, Wrong Floor|Spillway=Storm Drain/Overflow|Toboggan=Water Park, Winter/Slide Tower|Speedway=Empty Highway/Off Ramp, No Exit|Switchyard=Last Platform/Rail Yard, Sunday|Windmere=Rooftop Units/Vent Room|Orchard=Roundabout, Middle/Business Park Lawn|Foundry=Loading Bay/Night Shift|Greenhouse=Conservatory/Glass Corridor|Lagoon=Hotel Pool, Unattended/Shallow End|Carnival=Fairground, Packed Away/Bumper Cars, Lights Off|Toybox=Playroom, Too Large/Lost Property|Relic=Museum, Closed Wing/Exhibit Removed|Necropolis=Filing Room/Archive, Lower Floor|Arcade=Arcade, Still On/Last Machine|Blueprint=Show Home/Unfinished Floor|Shipyard=Ferry Terminal/Car Deck|Dunes=Beach, No Sea/Sandpit|Quarry=Construction Site, No Workers/Lower Parking Lot|Sanctuary=Waiting Room/Quiet Room|Gauntlet=Turnstiles/Ticket Hall|Medley=Department Store/Every Floor at Once|Echo=School Hall, August/Empty Gym|Ink=Lights Out/Room Without a Switch|Archipelago=Strip Mall/Trolley Bay|Hermitage=Guest Room/Night Porter|Shards=Changing Rooms/Hall of Mirrors|Crumbs=Canteen/Vending Area|Constellation=Planetarium, Between Shows/Runway Lights|Chasm=Lift Shaft/The Gap|Skywell=Courtyard, No Doors/Light Well|Cathedral=Conference Center/Hall B|Thunderhead=Departure Lounge/Gate 0|Shaftworks=Escalators, Stopped/Plant Room|Glacier=Ice Rink, Unlit/Cold Storage|Mesa=Parking Garage Roof/Helipad|Metropolis=City, Nobody/Office District, Sunday|Observatory=Viewing Platform/Control Room|Hanging Garden=Hotel Atrium/Balcony Garden|Overgrowth=Abandoned Mall/Garden Level|Bonefield=Empty Shelves/Stockroom|Colossus=Lobby, Too Tall/Main Entrance|Abyss=Deep End/Swimming Hall|Stratosphere=Top Floor/Roof Access|Monoliths=Server Room/Pillar Hall|Pinnacle=Revolving Restaurant/Penthouse, Unfurnished|Vertigo=Stairwell, Going Down/Stairwell, Still Going Down|Aurora=Neon Signs, No Shops/Gas Station, 3 a.m.'.split('|').map(t => { const [k, v] = t.split('='); return [k, v.split('/')]; })), placeOf = (k, u = 0) => { const l = PLACES[k]; return l ? l[Math.floor(u * l.length) % l.length] : k; };
  const attempt = (e, s) => { try { e.build(s); } catch (err) { if (lint) lint.push(e.role + ' ' + e.name + ' threw: ' + err.message); else console.warn(e.role, e.name, err); } };

  // ---------- building a cell ----------
  const VOLQ = [0, 46], EDGE = 15; // corner stages start 15 m from the middle of an island and are 46 m square
  // A course is one finished, hand-designed place that stands in for the endless world
  // In colors other than its own, the sea far below takes after the sky
  const seaOf = p => { const a = p.sky[2], b = p.c.body; return [16, 8, 0].reduce((s, k) => s | Math.round((a >> k & 255) * 0.65 + (b >> k & 255) * 0.35) << k, 0); };
  let course = null; const NOTHING = { boxes: [], deco: [], vols: [] };
  function load(def) {
    course = null; cells.clear(); nearKey = null; if (!def) return null;
    const look = API.dress && API.dress(def), pal = PALETTES.get(look || def.pal), z = { id: "level:" + def.id, name: def.name, title: def.name, pal: pal.name, mat: palette(pal, def.pats, 0.99), sea: look && seaOf(pal), sky: !look && Array.isArray(def.sky) ? def.sky : pal.sky, weather: !look && def.lamp || pal.lamp, haze: 1, clear: (def.clear || pal.clear || 1) * (def.air || 1), hard: 0.5, lift: 1, fall: def.drops || '', path: !!def.path }, H = def.hour && typeof Worlds !== 'undefined' && Worlds.SKY[def.hour]; if (H) { z.base = [z.sky, z.weather]; z.sky = H; z.weather = def.hour; if (def.hour === 'dark' || def.hour === 'night') z.sea = 0x0d1230; }
    const all = { boxes: [], deco: [], vols: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], cap: def.wild ? 36000 : 0 }, K = maker(all, z); if (def.prepare && !def.ready) def.prepare(); const info = def.make(K, all, z), map = new Map();
    for (const v of all.vols) if (v.type === "hoop") rings(K, v);
    const home = (x, y, zz) => { const i = idx(x), j = idx(zz), k = lev(y), q = key(i, j, k); let c = map.get(q); if (!c) map.set(q, c = { i, j, k, q, z, boxes: [], deco: [], vols: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }); return c; };
    for (const kind of ["boxes", "deco"]) for (const b of all[kind]) { const c = home(b.x, b.y, b.z); c[kind].push(b); [b.x, b.y, b.z].forEach((v, a) => { const e = Math.abs(b.A[0][a]) * b.h[0] + Math.abs(b.A[1][a]) * b.h[1] + Math.abs(b.A[2][a]) * b.h[2] + 0.1; c.lo[a] = Math.min(c.lo[a], v - e); c.hi[a] = Math.max(c.hi[a], v + e); }); }
    for (const v of all.vols) { if (v.type === "hoop") home(v.x, v.y, v.z).vols.push(v); else home((v.lo[0] + v.hi[0]) / 2, (v.lo[1] + v.hi[1]) / 2, (v.lo[2] + v.hi[2]) / 2).vols.push(v); }
    // Scenery that shares its cell with nothing solid is gathered into bigger lots: the same picture in far fewer draws
    { const lots = new Map(); for (const [q, c] of map) { if (c.boxes.length || c.vols.length) continue; const id = [c.i, c.j, c.k].map(v => Math.floor(v / 3)).join(), l = lots.get(id); if (!l) { lots.set(id, c); continue; } for (const b of c.deco) l.deco.push(b); for (let a = 0; a < 3; a++) { l.lo[a] = Math.min(l.lo[a], c.lo[a]); l.hi[a] = Math.max(l.hi[a], c.hi[a]); } map.delete(q); } }
    for (const c of map.values()) index(c); course = { ...info, def, zone: z, map, movers: all.movers || [], every: all.movers || [], swaps: (all.movers || []).some(b => b.laps), rails: all.rails || null, belts: all.belts || null, boxes: all.boxes.length, deco: all.deco.length }; course.doors = all.vols.filter(v => v.type === 'door'); nearKey = null; if (def.lot) { course.top = -1; for (let n = 0; n < 4; n++) grow(); } return course;
  }
  // The next piece of a course that is built as you go. One cell each, straight up
  function grow() {
    const n = ++course.top, z = course.zone, c = { i: 0, j: 0, k: n, q: key(0, 0, n), z, boxes: [], deco: [], vols: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }, pal = course.def.looks && course.def.looks(n), K = maker(c, pal ? { ...z, mat: palette(pal, course.def.pats, 0.99) } : z);
    course.def.lot(K, c, n); for (const v of c.vols) if (v.type === 'hoop') rings(K, v); index(c); course.map.set(c.q, c); nearKey = null; if (typeof View !== 'undefined') View.more();
  }
  // A level's blocks for a picture of it, without going there. No level: a piece of the sandbox as it is set up now
  function sketch(def, look) {
    const was = course; course = null; try {
      if (!def) { const boxes = [], lines = []; let z = null; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 0; k++) { const c = cell(i, j, k, true); z = z || c.z; for (const b of c.boxes) boxes.push({ ...b }); for (const b of c.deco) boxes.push({ ...b, dec: true }); if (c.rails) lines.push(...c.rails); } if (was) { cells.clear(); memoLook.clear(); } return { boxes, vols: [], rails: lines, sky: z.sky, mat: z.mat }; }
      const pal = PALETTES.get(look || def.pal) || PALETTES[0], z = { mat: palette(pal, def.pats, 0.99), sea: look && seaOf(pal) }, tower = !!def.flood, all = { boxes: [], deco: [], vols: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }, K = maker(all, z); if (def.prepare && !def.ready) def.prepare(); const info = def.make(K, all, z); if (def.lot) for (let n = 0; n < 7; n++) def.lot(K, all, n); for (const v of all.vols) if (v.type === 'hoop') rings(K, v); for (const b of all.deco) b.dec = true;
      if (tower) { K.block(-26, -34, -26, 26, -20, 26, 'up', { deco: true }); { const w = all.deco[all.deco.length - 1]; w.dec = true; w.col = 0x1f6fb4; w.col2 = undefined; } } return { ...(tower ? { R: 88, mid: [0, 6, 0] } : {}), boxes: [...all.boxes, ...(all.movers || []), ...all.deco].filter(b => !b.hid && !(tower && (Math.max(Math.abs(b.x), Math.abs(b.z)) > 25 && Math.min(b.h[0], b.h[2]) < 2 || b.y > 58))), vols: all.vols, rails: all.rails, sky: def.hour && typeof Worlds !== 'undefined' && Worlds.SKY[def.hour] || (!look && Array.isArray(def.sky) ? def.sky : pal.sky), mat: z.mat, route: tower ? null : info.route, lights: info.lights, find: info.find };
    } finally { course = was; }
  }
  const stamp = () => [SEED, OPT.main, OPT.variety, OPT.islands, OPT.stages, OPT.hoops, OPT.toys, OPT.deco, OPT.size, OPT.towers, OPT.marks, OPT.floats, OPT.holes, OPT.hard, OPT.kind, OPT.offToys].join();
  // Platforms that glide to and fro, in step with the run's clock, so every run and every replay meets them in the same place
  let clockAt = 0, lapNow = 0, lapAt = -99; // which lap it is, and when it began: blocks that belong to a lap sink away and rise again with it
  function lapTo(n, t = -99) { if (n === lapNow && t !== -99) return; lapNow = n; lapAt = t; }
  function lapY(b, t) { const L = lapNow & 3, now = b.laps.includes(L), was = lapNow > 0 && b.laps.includes((lapNow - 1) & 3), k = Math.max(0, Math.min(1, (t - lapAt) / 0.8)); return now && was ? 0 : now ? -70 * (1 - k) ** 3 : was && k < 1 ? -70 * k * k * k : -4000; }
  function clock(t) { if (!course || !course.every.length) return; const near = Math.abs(t - clockAt) < 0.02; clockAt = t; if (course.swaps) course.movers = course.every.filter(b => { if (!b.laps) return true; b.y = b.o[1] + lapY(b, t); b.m = null; return b.y > -3000; }); // the ones that are away for this lap cost nothing
    for (const b of course.movers) { if (b.laps) continue; if (b.path) { follow(b, t, near); continue; } const c = t / b.T + b.ph, s = b.saw ? (c - Math.floor(c)) * 2 - 1 : Math.sin(c * 6.28318), q = [b.x, b.y, b.z], on = near && !(b.saw && s < b.s0); b.s0 = s; b.x = b.o[0] + b.go[0] * s; b.y = b.o[1] + b.go[1] * s; b.z = b.o[2] + b.go[2] * s; b.m = on ? [b.x - q[0], b.y - q[1], b.z - q[2]] : [0, 0, 0]; } }
  // Along a drawn way. It waits a moment at both ends
  function follow(b, t, near) { const P = b.path, c = t / b.T + b.ph, f = c - Math.floor(c), s = b.round ? f : Math.max(0, Math.min(1, (f < 0.5 ? f : 1 - f) * 2.24 - 0.06)), d = s * P[P.length - 1][3], q = [b.x, b.y, b.z], on = near && !(b.round && s < b.s0); let n = 1; while (n < P.length - 1 && P[n][3] < d) n++; const A = P[n - 1], B = P[n], k = (d - A[3]) / (B[3] - A[3] || 1); b.s0 = s; b.x = b.o[0] + A[0] + (B[0] - A[0]) * k; b.y = b.o[1] + A[1] + (B[1] - A[1]) * k; b.z = b.o[2] + A[2] + (B[2] - A[2]) * k; b.m = on ? [b.x - q[0], b.y - q[1], b.z - q[2]] : [0, 0, 0]; }
  // The rings you see round a hoop
  function rings(K, v) {
    const [dx, dy, dz] = v.d, U = Math.abs(dy) > 0.9 ? [1, 0, 0] : [dz / Math.hypot(dx, dz), 0, -dx / Math.hypot(dx, dz)], W = [dy * U[2] - dz * U[1], dz * U[0] - dx * U[2], dx * U[1] - dy * U[0]], Z = Math.hypot(...W);
    for (let n = 0; n < v.tier; n++) { const R = v.rad + 0.5 + n * 0.55, off = (n - (v.tier - 1) / 2) * 1.7, N = Math.round(R * 2.9), w = 0.6; for (let m = 0; m < N; m++) { const q = m / N * Math.PI * 2, cu = Math.cos(q) * R, sw = Math.sin(q) * R / Z, x = v.x + U[0] * cu + W[0] * sw + dx * off, y = v.y + U[1] * cu + W[1] * sw + dy * off, z = v.z + U[2] * cu + W[2] * sw + dz * off; K.block(x - w, y - w, z - w, x + w, y + w, z + w, "hoop" + v.tier, { deco: true }).r = 2.7; } } // r = worth seeing from afar
  }
  function cell(i, j, k, whole) { // whole = with its decoration, for drawing
    if (course) return course.map.get(key(i, j, k)) || NOTHING; const q = key(i, j, k); let c = cells.get(q); if (c && !(whole && c.bare)) return c;
    const g = zone(i, j, k); c = { i, j, k, q, z: g, boxes: [], deco: [], vols: [], used: [], marks: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }; cells.set(q, c);
    const D = deck(i, j, k), K = maker(c, g), T = tools(stream(i, j, k, 100));
    const choose = (role, r) => LIB[role].length ? (r() < 0.82 && g.casts[role].length ? draw(g.casts[role], () => 1, r) : draw(LIB[role], e => weight(e, g), r)) : null;
    const run = (e, s) => { if (!e) return; c.used.push(e.role + ':' + e.name); const n0 = c.boxes.length; c.marks.push(n0); attempt(e, s); if (e.role === 'quad' || e.role === 'tower' || e.role === 'hub' || e.role === 'float') K.tidy(n0); };
    const hid = D || course ? -1 : secret(i, j, k); if (hid >= 0) place(hid); else if (!D) { if (!landmark()) floats(); } else if (D.spire) spire(); else island();
    if (D) routes();
    if (hid < 0) { hoops(); if (D && !D.spire && OPT.toys) toys(); if (OPT.rails) rails(); }
    const mr = stream(i, j, k, 400); if (c.boxes.length && hid < 0) for (const e of g.casts.mutator) { const solid = c.boxes.slice(); let n = 0; run(e, { ...tools(mr), g, c, boxes: solid, mat: g.mat, deco: (x0, y0, z0, x1, y1, z1, m = 'leaf') => { if (n++ < 220 && n * 0.618 % 1 < OPT.deco && x1 > x0 && y1 > y0 && z1 > z0) K.block(x0, y0, z0, x1, y1, z1, m, { deco: true }); } }); }
    index(c); return c;

    function place(n) {
      const X = i * C, Y = k * L, Z = j * C, B = (x0, y0, z0, x1, y1, z1, m, o) => K.block(X + x0, Y + y0, Z + z0, X + x1, Y + y1, Z + z1, m, o), D = (...a) => B(...a, { deco: true }), O = (x, y, z, w, h, d, m) => B(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, m), ball = (x, y, z, R, m) => { for (let q = -R; q < R; q += R / 4) { const r = Math.sqrt(Math.max(0, R * R - (q + R / 8) ** 2)); O(x, y + q, z, r * 2, R / 4, r * 1.2, m); O(x, y + q, z, r * 1.2, R / 4, r * 2, m); } };
      O(0, -3, 0, 52, 3, 34, 'top'); O(0, -3, 0, 34, 3, 52, 'top'); O(0, -8, 0, 36, 5, 36, 'body'); O(0, -14, 0, 20, 6, 20, 'stone');
      if (n === 0) { O(-9, 0, 0, 3, 18, 5, 'stone'); O(9, 0, 0, 3, 18, 5, 'stone'); O(0, 18, 0, 26, 3, 6, 'stone'); O(0, 12, 0, 1, 6, 1, 'dark'); O(0, 9, 0, 5, 3, 5, 'up'); O(0, 6, 0, 7, 3, 7, 'up'); O(0, 5, 0, 9, 1, 9, 'up'); for (const [x, z] of [[-18, 12], [16, -14], [-14, -16], [18, 13]]) { O(x, 0, z, 2, 9, 2, 'leaf'); O(x + 1, 5, z, 4, 2, 2, 'leaf'); } O(0, 0, 0, 12, 0.6, 12, 'white'); }
      else if (n === 1) { O(0, 0, 0, 7, 1, 2, 'wood'); O(0, 0, 0, 2, 1, 7, 'wood'); D(-1.5, 1, -1.5, 1.5, 4, 1.5, 'up'); D(-0.8, 4, -0.8, 0.8, 6, 0.8, 'glow'); for (let q = 0; q < 6; q++) O(-13, q * 1.4, -4, 10 - q * 1.7, 1.4, 12, 'accent'); O(10, 0, 3, 3, 2, 9, 'wood'); O(1, 0, 11, 9, 2, 3, 'wood'); for (const [x, z, h] of [[17, -13, 14], [-16, 13, 18], [6, -20, 12]]) { O(x, 0, z, 2, 5, 2, 'wood'); for (let q = 0; q < 4; q++) O(x, 4 + q * h / 5, z, 10 - q * 2.4, h / 5, 10 - q * 2.4, 'leaf'); } }
      else if (n === 2) { ball(0, 32, 0, 13, 'white'); for (let q = 0; q < 20; q++) { const a = q / 20 * 6.2832; O(Math.cos(a) * 22, 31 + Math.sin(a) * 4, Math.sin(a) * 22, 7, 1.2, 7, 'accent'); } for (const [x, z, w] of [[-12, 8, 7], [11, -10, 5], [13, 12, 4]]) O(x, 0, z, w, 0.8, w, 'stone'); O(0, 0, 0, 6, 1.2, 6, 'glow'); }
      else if (n === 3) { for (let q = 0; q < 8; q++) { const a = q / 8 * 6.2832, x = Math.cos(a) * 19, z = Math.sin(a) * 19; O(x, 0, z, 3, 12 + (q & 1) * 5, 3, 'white'); O(x, 12 + (q & 1) * 5, z, 4.4, 1.4, 4.4, 'glow'); } O(0, 0, 0, 12, 1.2, 12, 'stone'); O(0, 1.2, 0, 8, 1.2, 8, 'accent'); O(0, 14, 0, 12, 3, 2, 'up'); O(0, 9.5, 0, 3, 12, 2, 'up'); O(0, 12.4, 0, 6, 6, 2.4, 'up'); }
      else if (n === 4) { for (let q = 0; q < 12; q++) { const a = q / 12 * 6.2832, x = Math.cos(a) * 17, z = Math.sin(a) * 17; O(x, 0, z, 3.4, 1 + (q % 3), 3.4, 'stone'); for (let e = 0; e < 7; e++) D(x + e * 1.3 - 0.7, 8 + q % 4 * 6 + e * 2, z - 0.7, x + e * 1.3 + 0.7, 9.8 + q % 4 * 6 + e * 2, z + 0.7, e ? e < 3 ? 'up' : 'white' : 'glow'); } O(0, 0, 0, 10, 0.8, 10, 'glow'); }
      else { for (let q = 0; q < 14; q++) { const a = q / 14 * 6.2832; O(Math.cos(a) * 15, 0, Math.sin(a) * 15, 9, 3 + q % 3, 9, 'wood'); } O(-4, 0, 3, 4, 5, 4, 'up'); O(4, 0, 2, 4, 5, 4, 'glow'); O(0, 0, -5, 4, 5, 4, 'accent'); O(0, 26, 0, 6, 12, 5, 'accent'); O(0, 38, 0, 4, 5, 6, 'up'); O(0, 39, 4, 1.6, 1.6, 3, 'glow'); for (const s of [-1, 1]) for (let q = 0; q < 6; q++) O(s * (6 + q * 5), 31 + q * 3.4, 0, 5.4, 11 - q * 0.8, 2.4, q % 2 ? 'up' : 'accent'); for (let q = 0; q < 5; q++) O(0, 22 - q * 4, -3 - q * 2, 5 - q * 0.6, 5, 2, q % 2 ? 'up' : 'accent'); }
      c.used.push('secret:' + n);
    }
    // Rails: beside the slides and the crossings between islands, and swooping about in the open air
    function rails() {
      const r = stream(i, j, k, 910), t = tools(r), B = c.boxes.map(b => { const e = [0, 1, 2].map(a => Math.abs(b.A[0][a]) * b.h[0] + Math.abs(b.A[1][a]) * b.h[1] + Math.abs(b.A[2][a]) * b.h[2]); return [b.x - e[0], b.y - e[1], b.z - e[2], b.x + e[0], b.y + e[1], b.z + e[2]]; });
      const free = (p, lo = 1.2, hi = 3) => !B.some(b => p[0] > b[0] - 1 && p[0] < b[3] + 1 && p[1] > b[1] - hi && p[1] < b[4] + lo && p[2] > b[2] - 1 && p[2] < b[5] + 1), put = (Q, o) => { const { R, vols } = railOf(Q, o); if (!R.P.every((p, n) => n < 5 || n > R.P.length - 6 || free(p, 0))) return false; (c.rails || (c.rails = [])).push(R); for (const v of vols) { v.id = nextId++; c.vols.push(v); } c.used.push('rail'); return true; };
      for (const ax of [0, 1]) { const l = link(i, j, k, ax); if (!l || !t.chance((l.slide ? 0.3 : 0.4) * OPT.rails * OPT.thin)) continue; const { A, B: E } = l, w = (A.w + E.w) / 2, s = l.slide ? 6 : -6, dy = E.y - A.y, down = dy <= 0, kind = l.slide ? t.pick([0, 0, 2]) : t.pick([0, 1, 2]);
        for (const e of [t.pick([-1, 1]) * (l.slide ? 6.6 : 5.6), 0]) { const at = (u, y) => ax ? [w + s + e, y, u] : [u, y, w + s + e]; if (!e && !l.slide) break; const x = e || (t.chance(0.5) ? 9 : -9), Q = [], top = l.slide ? 2.6 : 0.2, g = E.u - A.u; Q.push(at(A.u - 5, A.y + 0.2)); for (let m = 0; m <= 6; m++) { const f = m / 6, S = f * f * (3 - 2 * f), y = A.y + dy * S + top * Math.sin(f * Math.PI) + 0.2, q = at(A.u + g * f, y); q[ax ? 0 : 2] += (x - e) * Math.sin(f * Math.PI); Q.push(q); } Q.push(at(E.u + 5, E.y + 0.7)); if (!down) Q.reverse(); if (put(Q, { pow: 26, kind })) break; } }
      // In the open air: a long swoop down, or a wave, often with a throw at its end
      if (!D && !shaft(i, j, k)) for (let n = 0; n < 3; n++) { if (!t.chance(0.16 * OPT.rails * OPT.thin)) continue; let yaw = t.num(0, 6.28), p = [i * C - Math.sin(yaw) * 52, k * L + t.num(-8, 16), j * C - Math.cos(yaw) * 52]; const Q = [p], turn = t.num(-0.32, 0.32), wave = t.chance(0.4) ? t.num(3, 6) : 0, fall = t.num(1, 4.5), kind = t.pick([0, 1, 2, 2]); let good = free(p, 3, 4);
        for (let m = 1; m < 8 && good; m++) { yaw += turn; p = [p[0] + Math.sin(yaw) * 14, p[1] - fall * (m < 6 ? 1.3 : 0.2), p[2] + Math.cos(yaw) * 14]; const q = [p[0], p[1] + wave * Math.sin(m * 1.57), p[2]]; if (Math.abs(q[0] - i * C) > 62 || Math.abs(q[2] - j * C) > 62 || !free(q, 3, 4)) { good = Q.length > 5; break; } Q.push(q); }
        if (good && put(Q, { pow: 30, kind })) break; }
    }
    // Special blocks: found lying about on the islands, never in a level
    function toys() {
      const t = tools(stream(i, j, k, 860)), B = c.boxes.map(b => { const e = [0, 1, 2].map(a => Math.abs(b.A[0][a]) * b.h[0] + Math.abs(b.A[1][a]) * b.h[1] + Math.abs(b.A[2][a]) * b.h[2]); return [b.x - e[0], b.y - e[1], b.z - e[2], b.x + e[0], b.y + e[1], b.z + e[2]]; }), tops = c.boxes.filter(b => !b.step && !b.kind && b.h[0] > 4 && b.h[2] > 4), all = tops.reduce((s, b) => s + b.h[0] * b.h[2], 0); if (!all) return;
      const clear = (x0, y0, z0, x1, y1, z1) => !B.some(q => x1 > q[0] && x0 < q[3] && y1 > q[1] && y0 < q[4] && z1 > q[2] && z0 < q[5]), lanes = []; for (const ax of [0, 1]) for (const a of [-1, 0]) { const l = link(i + (ax ? 0 : a), j + (ax ? a : 0), k, ax); if (l) lanes.push([ax, (l.A.w + l.B.w) / 2 + (l.slide ? 6 : -6)]); }
      const no = OPT.offToys.split(','), kinds = Object.keys(TOYS).filter(k => !no.includes(k)); if (!kinds.length) return; let left = Math.round(OPT.toys * OPT.thin * t.num(1.6, 4.4)), want = t.pick(kinds), tries = 0;
      for (let n = 0; n < 90 && left > 0; n++) { if (++tries > 24) { want = t.pick(kinds); tries = 0; }
        let q = t.num(0, all), b = tops[0]; for (const e of tops) { q -= e.h[0] * e.h[2]; b = e; if (q < 0) break; } const kind = want, T = TOYS[kind], ax = t.int(0, 1), s = t.pick([1, -1]), a = (ax ? T.w : T.l) / 2, d = (ax ? T.l : T.w) / 2; if (b.h[0] < a + 1 || b.h[2] < d + 1) { t.num(0, 1); t.num(0, 1); continue; }
        const x = b.x + t.num(-1, 1) * (b.h[0] - a - 0.8), z = b.z + t.num(-1, 1) * (b.h[2] - d - 0.8), y = b.y + b.h[1], m = T.room, up = T.up, F = T.ahead || 0; if (Math.hypot(x, z) < 26 && !k && !i && !j) continue;
        if (!clear(x - a - m, y + 0.05, z - d - m, x + a + m, y + up, z + d + m) || (F && !clear(x - (ax ? a : s > 0 ? 0 : F), y + 0.8, z - (ax ? (s > 0 ? 0 : F) : d), x + (ax ? a : s > 0 ? F : 0), y + 4, z + (ax ? (s > 0 ? F : 0) : d))) || (T.h > 1 && lanes.some(([e, w]) => Math.abs((e ? x : z) - w) < 6 + Math.max(a, d)))) continue;
        const M = [T.col, PAT[T.pat], T.col2]; K.block(x - a, y, z - d, x + a, y + T.h, z + d, M, { kind, dir: ax ? [0, s] : [s, 0], pow: T.pow }); B.push([x - a - 2, y, z - d - 2, x + a + 2, y + Math.max(3, T.h), z + d + 2]); c.used.push('toy:' + kind); left--; tries = 99;
        const D = (x0, y0, z0, x1, y1, z1, mt) => K.block(x + Math.min(x0, x1), y + Math.min(y0, y1), z + Math.min(z0, z1), x + Math.max(x0, x1), y + Math.max(y0, y1), z + Math.max(z0, z1), mt, { deco: true });
        if (T.h < 1) for (const [u, v] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) D(u ? u * a : -a - 0.5, 0, v ? v * d : -d - 0.5, u ? u * (a + 0.5) : a + 0.5, T.h * 0.7, v ? v * (d + 0.5) : d + 0.5, 'white'); else if (kind === 'magnet') for (const e of [0, T.h - 0.6]) D(-a - 0.3, e, -d - 0.3, a + 0.3, e + 0.9, d + 0.3, 'white');
        // A sign that tells it from the others at a distance
        const g = M; if (kind === 'rocket') for (const u of [-1, 1]) for (const v of [-1, 1]) for (let e = 0; e < 3; e++) D(u * (a + 0.4), e * 2.2, v * (d + 0.4), u * (a + 1.1), e * 2.2 + 1.5, v * (d + 1.1), e & 1 ? 'white' : g); else if (kind === 'charge') { D(-0.6, T.h, -2, 0.6, T.h + 0.1, 2, 'white'); D(-2, T.h, -0.6, 2, T.h + 0.1, 0.6, 'white'); } else if (kind === 'toss') for (const u of [-1, 1]) for (const v of [-1, 1]) D(u * (a + 0.4), 0, v * (d + 0.4), u * (a + 1), 1.8, v * (d + 1), g);
        else if (kind === 'over') for (let e = 0; e < 4; e++) for (let r = -2; r <= 2; r++) { const f = s * (-5.5 + e * 3.6 - Math.abs(r) * 0.6), w0 = r * 0.9 - 0.45; ax ? D(w0, T.h, f, w0 + 0.9, T.h + 0.08, f + s * 1.1, 'white') : D(f, T.h, w0, f + s * 1.1, T.h + 0.08, w0 + 0.9, 'white'); } else if (kind === 'tramp') for (let e = 1; e < 4; e++) { const r = e * 1.15; for (const u of [-1, 1]) { D(-r, T.h, u * r - 0.12, r, T.h + 0.06, u * r + 0.12, 'white'); D(u * r - 0.12, T.h, -r, u * r + 0.12, T.h + 0.06, r, 'white'); } }
        else if (kind === 'bump') { D(-a - 0.4, T.h * 0.3, -d - 0.4, a + 0.4, T.h * 0.3 + 0.6, d + 0.4, 'dark'); D(-a - 0.4, T.h * 0.7, -d - 0.4, a + 0.4, T.h * 0.7 + 0.6, d + 0.4, 'dark'); }
      }
    }
    // Hoops: strings of them that hand you from one to the next, spirals up the shafts, and the finishing touches on every hoop a stage put up
    function hoops() {
      const r = stream(i, j, k, 820), t = tools(r), B = new Float64Array(c.boxes.length * 6); c.boxes.forEach((b, n) => { const A = b.A, h = b.h, X = b.step ? Math.abs(A[0][0]) * h[0] + Math.abs(A[1][0]) * h[1] + Math.abs(A[2][0]) * h[2] : h[0], Y = b.step ? Math.abs(A[0][1]) * h[0] + Math.abs(A[1][1]) * h[1] + Math.abs(A[2][1]) * h[2] : h[1], Z = b.step ? Math.abs(A[0][2]) * h[0] + Math.abs(A[1][2]) * h[1] + Math.abs(A[2][2]) * h[2] : h[2]; n *= 6; B[n] = b.x - X; B[n + 1] = b.y - Y; B[n + 2] = b.z - Z; B[n + 3] = b.x + X; B[n + 4] = b.y + Y; B[n + 5] = b.z + Z; });
      const hit = (x, y, z, m) => { for (let n = 0; n < B.length; n += 6) if (x > B[n] - m && x < B[n + 3] + m && y > B[n + 1] - m && y < B[n + 4] + m && z > B[n + 2] - m && z < B[n + 5] + m) return true; return false; };
      const free = (p, d, max, m = 1.6) => { for (let s = 3; s < max; s += 3) if (hit(p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s, m)) return s; return max; };
      const unit = (a, b) => { const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...v) || 1; return v.map(x => x / l); };
      const string = (P, tier, cap, rad, str = q + ":" + nextId) => P.forEach((p, n) => { const a = P[Math.max(0, n - 1)], b = P[Math.min(P.length - 1, n + 1)]; c.vols.push({ id: nextId++, type: 'hoop', x: p[0], y: p[1], z: p[2], d: unit(a, b), rad, tier: tier(n), cap, str, next: P[n + 1], prev: P[n - 1] }); });
      if (shaft(i, j, k)) { if (coiled(i, j, k)) coil(); else spiral(); } else {
        const D0 = D && !D.spire ? D : null, lanes = [], tall = !full(i, j, k + 1), under = [1, 2].map(n => deck(i, j, k - n)).find(Boolean);
        for (const ax of [0, 1]) for (const a of [-1, 0]) for (let kk = k - 1; kk <= k + 2; kk++) { const l = link(i + (ax ? 0 : a), j + (ax ? a : 0), kk, ax); if (!l) continue; const w = (l.A.w + l.B.w) / 2 + (l.slide ? 6 : -6), y0 = Math.min(l.A.y, l.B.y) - 6, y1 = Math.max(l.A.y, l.B.y) + 9; lanes.push(ax ? [w - 9, y0, l.A.u, w + 9, y1, l.B.u] : [l.A.u, y0, w - 9, l.B.u, y1, w + 9]); }
        const y0 = D0 ? D0.y + 3 : k * L - 22, y1 = k * L + (tall ? 58 : 20);
        const ok = (p, m) => Math.abs(p[0] - i * C) < 62 && Math.abs(p[2] - j * C) < 62 && p[1] > y0 && p[1] < y1 && !hit(p[0], p[1], p[2], m) && !lanes.some(q => p[0] > q[0] && p[0] < q[3] && p[1] > q[1] && p[1] < q[4] && p[2] > q[2] && p[2] < q[5])
          && !(D && D.spire && Math.abs(p[0] - D.x) < 54 && Math.abs(p[2] - D.z) < 54) && !(!D && under && Math.abs(p[0] - i * C) > 13 && Math.abs(p[2] - j * C) > 13 && p[1] < under.y + 110); // corners over an island belong to its tall stages
        for (let q = D ? 1 : 2; q--;) if (t.chance(g.hoops * OPT.hoops * OPT.thin)) {
          let best = []; for (let n = 0; n < 9 && best.length < 5; n++) {
            const ground = D0 && n < 5, s = t.pick([1, -1]), ax = t.int(0, 1); let yaw = ground ? (ax ? 0 : Math.PI / 2) + (s < 0 ? Math.PI : 0) : t.num(0, 6.28), pitch = ground ? 0.12 : t.pick([-0.7, -0.35, 0, 0.3, 0.6, 1.1]);
            let p = ground ? [D0.x + (ax ? t.num(-9, 9) : s * t.num(-12, 14)), D0.y + 3.5, D0.z + (ax ? s * t.num(-12, 14) : t.num(-9, 9))] : [i * C + t.num(-55, 55), t.num(y0, y1), j * C + t.num(-55, 55)];
            const bend = t.num(-0.55, 0.55), rise = ground ? t.num(0.1, 0.35) : t.num(-0.3, 0.35), P = []; if (hit(...p, ground ? 2 : 4.5) || !ok(p, ground ? 0 : 4.5)) continue; P.push(p);
            while (P.length < 7) { const len = t.num(15, 22), d = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], e = p.map((v, a) => v + d[a] * len); let good = ok(e, 4.2); for (let m = 3; good && m < len; m += 3) good = ok(p.map((v, a) => v + d[a] * m), 1.8); if (!good) break; P.push(e); p = e; yaw += bend; pitch = clamp(pitch + rise, -1.1, 1.3); }
            if (P.length > best.length) best = P;
          }
          if (best.length < 3) continue; const N = best.length, up = t.int(0, 2); string(best, n => n === N - 1 ? 3 : n >= N - 2 || (n + up) % 3 === 2 ? 2 : 1, 90, 3.9);
        }
        // A hoop hanging over a launch ramp, right where the throw takes you
        for (const b of c.boxes.filter(b => b.kind === 'launch' && b.step && b.step.wide === 10)) { if (!t.chance((tall ? 0.6 : 0.25) * OPT.hoops * OPT.thin)) continue; const s = b.step, d = s.y1 > s.y0 ? 1 : -1, u = (d > 0 ? s.u1 : s.u0) + d * 6, p = [s.ax ? s.w : u, Math.max(s.y0, s.y1) + 17, s.ax ? u : s.w]; if (hit(...p, 5)) continue; const o = Math.hypot(0.3, 1); c.vols.push({ id: nextId++, type: 'hoop', x: p[0], y: p[1], z: p[2], d: [s.ax ? 0 : 0.3 * d / o, 1 / o, s.ax ? 0.3 * d / o : 0], rad: 4.6, tier: tall ? 2 : 1 }); }
      }
      // Strength and looks. One ring = a push, two = strong, three = mega
      if (OPT.hoops < 1) c.vols = c.vols.filter((v, n) => v.type !== 'hoop' || v.str || hash(i * 31 + n, j, k, 821) < OPT.hoops);
      for (const v of c.vols) if (v.type === 'hoop') {
        const p = [v.x, v.y, v.z]; if (!v.tier) { const m = Math.min(free(p, v.d, 48), free(p, v.d.map(x => -x), 48)); v.tier = m < 15 ? 1 : m < 33 ? t.pick([1, 2]) : t.pick([1, 2, 2, 3]); }
        if (!whole) { c.bare = true; continue; } // rings are only for looks
        rings(K, v);
      }
      // Or a surf ramp that winds down the whole shaft, 420 m of it, facing inwards. Planks lead over its edge
      function coil() {
        const I = Math.floor(i / 2), J = Math.floor(j / 2), o = hash(I, J, 0, 93) * 10, cc = Math.floor((k + o) / 10), q = tools(stream(I, J, cc, 98)), k0 = Math.ceil(cc * 10 - o), hi = (k0 + 9) * L + 6, X = (I * 2 + 0.5) * C, Z = (J * 2 + 0.5) * C, turn = q.pick([1, -1]), a0 = q.num(0, 6.28), R = 96, w = 34, drop = q.num(0.24, 0.3), J7 = 7, da = 9 / R, N = Math.floor((9 * L - 40) / (drop * 9)), sub = (p, b) => p.map((v, n) => v - b[n]), X3 = (p, b) => [p[1] * b[2] - p[2] * b[1], p[2] * b[0] - p[0] * b[2], p[0] * b[1] - p[1] * b[0]], U1 = v => { const l = Math.hypot(...v) || 1; return v.map(e => e / l); };
        const at = (n, e) => { const a = a0 + turn * n * da, r = R - w * e; return [X + Math.cos(a) * r, hi - n * 9 * drop - w * (1.25 * e - 0.525 * e * e), Z + Math.sin(a) * r]; };
        for (let n = 0; n < N; n++) { const m = at(n + 0.5, 0.5); if (idx(m[0]) !== i || idx(m[2]) !== j || lev(m[1]) !== k) continue;
          for (let e = 0; e < J7; e++) { let G = [at(n, e / J7), at(n + 1, e / J7), at(n + 1, (e + 1) / J7), at(n, (e + 1) / J7)], rim = (e ? 0 : 1) | (n === N - 1 ? 2 : 0) | (e === J7 - 1 ? 4 : 0) | (n ? 0 : 8); const F = U1(sub(G[1], G[0]).map((v, x) => v + G[2][x] - G[3][x])), c0 = sub(G[3], G[0]).map((v, x) => v + G[2][x] - G[1][x]), d = c0[0] * F[0] + c0[1] * F[1] + c0[2] * F[2], D3 = U1(c0.map((v, x) => v - F[x] * d)); let U = X3(F, D3); if (U[1] < 0) U = U.map(v => -v);
            const mid = [0, 1, 2].map(x => (G[0][x] + G[1][x] + G[2][x] + G[3][x]) / 4 - U[x] * 0.5), hw = (Math.hypot(...sub(G[3], G[0])) + Math.hypot(...sub(G[2], G[1]))) / 4 + 0.03, hl = (Math.hypot(...sub(G[1], G[0])) + Math.hypot(...sub(G[2], G[3]))) / 4 + 0.03, up = X3(sub(G[1], G[0]), sub(G[2], G[0])); if (up[1] < 0) { G = [G[3], G[2], G[1], G[0]]; rim = (rim & 4 ? 1 : 0) | (rim & 2) | (rim & 1 ? 4 : 0) | (rim & 8); }
            K.solid(mid, [hw, 0.5, hl], [D3, U, F], { kind: 'surf', quad: G, rim, top: e === 0, m: e === 0 ? 'white' : e === J7 - 1 ? 'accent' : e === 3 ? 'top' : n >> 2 & 1 ? 'alt' : 'slide' }); }
          if (n % 17 === 4) { const a = a0 + turn * (n + 0.5) * da, y = hi - (n + 0.5) * 9 * drop, s = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? 0 : 1, g = Math.sign(s ? Math.sin(a) : Math.cos(a)), px = X + Math.cos(a) * R, pz = Z + Math.sin(a) * R; if (s) K.block(px - 4, y + 0.4, Math.min(pz, Z + g * 132), px + 4, y + 1.4, Math.max(pz, Z + g * 132), 'accent'); else K.block(Math.min(px, X + g * 132), y + 0.4, pz - 4, Math.max(px, X + g * 132), y + 1.4, pz + 4, 'accent'); } }
      }
      // One long spiral through the whole height of a shaft. Each cell hangs up its own stretch
      function spiral() {
        const I = Math.floor(i / 2), J = Math.floor(j / 2), o = hash(I, J, 0, 93) * 10, cc = Math.floor((k + o) / 10), q = tools(stream(I, J, cc, 94)); if (q.chance(0.15) || hash(I, J, cc, 95) >= OPT.hoops * OPT.thin) return;
        const k0 = Math.ceil(cc * 10 - o), lo = k0 * L + 4, X = (I * 2 + 0.5) * C, Z = (J * 2 + 0.5) * C, turn = q.pick([1, -1]), a0 = q.num(0, 6.28), R0 = q.num(36, 74), R1 = q.num(0, 26), rise = q.num(8, 16), wob = q.num(0.15, 0.5), len = q.num(25, 30), N = Math.floor(9.2 * L / rise), P = [];
        let a = a0; for (let n = 0; n < N; n++) { const R = R0 + R1 * Math.sin(n * wob); P.push([X + Math.cos(a) * R, lo + n * rise, Z + Math.sin(a) * R]); a += turn * len / R; }
        P.forEach((p, n) => { if (idx(p[0]) !== i || idx(p[2]) !== j || lev(p[1]) !== k || hit(...p, 4.5)) return; c.vols.push({ id: nextId++, type: 'hoop', x: p[0], y: p[1], z: p[2], d: unit(P[Math.max(0, n - 1)], P[Math.min(N - 1, n + 1)]), rad: 4.6, tier: n === N - 1 || !n ? 3 : n % 4 === 2 ? 2 : 1, cap: 62, str: `s${I},${J},${cc}`, next: P[n + 1], prev: P[n - 1] }); });
      }
    }
    // The part of a colossal landmark that passes through this cell, kept clear of slides and crossings
    function landmark() {
      if (!mega.near(i, j, k)) return false; const lanes = [];
      for (const ax of [0, 1]) for (const a of [-1, 0]) for (let kk = k - 2; kk <= k + 2; kk++) { const l = link(i + (ax ? 0 : a), j + (ax ? a : 0), kk, ax); if (!l) continue; const w = (l.A.w + l.B.w) / 2, y0 = Math.min(l.A.y, l.B.y) - 14, y1 = Math.max(l.A.y, l.B.y) + 18; lanes.push(ax ? [w - 15, y0, l.A.u - 4, w + 15, y1, l.B.u + 4] : [l.A.u - 4, y0, w - 15, l.B.u + 4, y1, w + 15]); }
      const m = mega.boxes(i, j, k, (x0, y0, z0, x1, y1, z1, mt) => K.block(x0, y0, z0, x1, y1, z1, mt), (x0, y0, z0, x1, y1, z1) => !lanes.some(q => x1 > q[0] && x0 < q[3] && y1 > q[1] && y0 < q[4] && z1 > q[2] && z0 < q[5])); c.used.push('mega:' + m.kinds.join('+')); c.marks.push(0);
      // Updrafts and hoops in the open spaces, so it can be climbed
      const r = stream(i, j, k, 810), t = tools(r), S = K.stage({ ox: i * C, oy: k * L - 24, oz: j * C, sx: 1, sz: 1, swap: false }, { a: [-64, 64], b: [-64, 64], h: [0, 48] }, r);
      for (let n = 0, put = 0; n < 7 && put < 2; n++) { const a = t.int(-56, 56), b = t.int(-56, 56), X = i * C + a, Z = j * C + b, hit = (w, y0, y1) => c.boxes.some(q => X + w > q.x - q.h[0] && X - w < q.x + q.h[0] && Z + w > q.z - q.h[2] && Z - w < q.z + q.h[2] && y1 > q.y - q.h[1] && y0 < q.y + q.h[1]), near = c.boxes.some(q => Math.abs(q.x - X) < q.h[0] + 14 && Math.abs(q.z - Z) < q.h[2] + 14); if (!near || hit(5, S.vol.h[0] + k * L - 24, k * L + 24)) continue; put++; if (t.chance(0.5)) S.wind(a - 4.5, b - 4.5, 0, a + 4.5, b + 4.5, 48, [0, 0, t.int(16, 26)]); else S.hoop(a, b, t.int(10, 38), t.pick(['a', 'b', 'h']), 3.5); }
      return true;
    }
    function floats() {
      const r = stream(i, j, k, 200), many = shaft(i, j, k) ? 0.03 * OPT.floats : g.floats * OPT.stages * OPT.floats * OPT.thin; if (deck(i, j, k - 1) && !deck(i, j, k - 1).spire) return; // that air belongs to the island below
      for (let n = 0; n < 4; n++) if (r() < many) { const sx = n & 1 ? 1 : -1, sz = n & 2 ? 1 : -1, s = K.stage({ ox: i * C + sx * EDGE, oy: k * L + Math.floor(r() * 13) - 6, oz: j * C + sz * EDGE, sx, sz, swap: r() < 0.5 }, { a: VOLQ, b: VOLQ, h: [-14, 24] }, stream(i, j, k, 210 + n)); const from = c.boxes.length; run(choose('float', r), s);
        // A few loose blocks drifting round it: handholds, and no two alike
        const t = tools(stream(i, j, k, 220 + n)), f = [i * C + sx * EDGE, s.vol, j * C + sz * EDGE], y0 = k * L; for (let m = t.int(1, 5); m--;) { const w = t.int(4, 14) / 2, d = t.int(4, 14) / 2, h = t.int(1, 6) / 2, X = f[0] + sx * t.num(3, 43), Z = f[2] + sz * t.num(3, 43), Y = y0 + t.num(-12, 20); if (c.boxes.some((q, o) => o >= from && Math.abs(q.x - X) < q.r + w && Math.abs(q.z - Z) < q.r + d && Math.abs(q.y - Y) < q.r + 3)) continue; K.block(X - w / 2, Y - h, Z - d / 2, X + w / 2, Y, Z + d / 2, t.pick(['top', 'alt', 'body', 'stone', 'accent'])); } }
    }
    function spire() {
      const { x, y, z } = D, at = spireAt(i, j, k), up = k - at.k0, last = up === at.n - 1, two = Math.floor(k / 2), r = stream(i, j, at.k0, 300), lanes = [[-50, 0.5, 0, 50, 11.5, 8.5], [-50, 0.5, 24, 50, 11.5, 32.5]];
      K.block(x - 24, y - 1, z + 1, x + 24, y, z + 11, 'top'); K.block(x - 24, y + 23, z + 1, x + 24, y + 24, z + 11, 'top'); // floors of the two through-tunnels
      K.block(x - 34, y - 2, z - 24, x - 24, y, z + 24, 'top'); K.block(x + 24, y + 22, z - 24, x + 34, y + 24, z + 24, 'top'); // landing decks
      // What the free balconies hold changes from floor to floor: a launch ramp at most once a side, then pads, hoops, plain ledges
      const off = Math.floor(hash(i, j, at.k0, 301) * 3); for (const [s, h, q] of [[1, 0, up + off], [-1, 24, up + off + 1]]) { if (sideUse(i, j, s > 0 ? k : k + 1, 0, s > 0 ? 1 : -1)) continue; const X = x + s * 24, turn = q % 3; if (up < 3 && turn === 0) K.launch(0, X, s, y + h, z + 6, 10, g.lift); else if (turn === 1) { const a = X + s * (s > 0 === (h > 0) ? 5 : 14); K.block(a - 4, y + h - 2, z + 2, a + 4, y + h, z + 10, 'alt'); K.block(a - 2.5, y + h, z + 3.5, a + 2.5, y + h + 0.5, z + 8.5, 'up', { kind: 'pad', pow: Math.sqrt(52 * (22 + 6 * (q % 4))) }); } else if (turn === 2) c.vols.push({ id: nextId++, type: 'hoop', x: X + s * 20, y: y + h + 7, z: z + 6, d: [s, 0, 0], rad: 4.4, tier: 1 + q % 2 }); }
      if (last) { K.block(x - 26, y + L - 1, z - 18, x + 26, y + L, z + 18, 'top'); K.block(x - 27, y + L - 2.4, z - 19, x + 27, y + L - 1, z + 19, 'accent'); for (const [a, b] of [[-23, -15], [23, -15], [-23, 15], [23, 15]]) K.block(x + a - 2, y + L, z + b - 2, x + a + 2, y + L + 5 + hash(i, j, k, 302 + a) * 9, z + b + 2, 'body'); if (hash(i, j, k, 305) < 0.5) K.launch(0, x + 4, 1, y + L, z, 10, Math.max(1.2, g.lift)); else { K.block(x - 3, y + L, z - 3, x + 3, y + L + 0.6, z + 3, 'up', { kind: 'pad', pow: Math.sqrt(52 * 46) }); } }
      const s = K.stage({ ox: x, oy: y, oz: z, sx: 1, sz: 1, swap: false }, { a: [-34, 34], b: [-50, 50], h: [0, L] }, stream(i, j, k, 310), { storey: mod(k, 2), style: hash(i, j, two, 320) }, lanes);
      // No style twice in one tower
      if (LIB.tower.length) { const pool = LIB.tower.slice(); let e; const g0 = zone(i, j, at.k0); for (let n = 0; n <= up; n++) { e = draw(pool, q => weight(q, g0), r); pool.splice(pool.indexOf(e), 1); } run(e, s); }
    }
    function island() {
      const { x, y, z, hx, hz } = D, home = !i && !j && !k, head = Math.min(above(i, j, k), 110), sides = [[0, 1], [0, -1], [1, 1], [1, -1]].map(([ax, s]) => ({ ax, s, use: sideUse(i, j, k, ax, s) }));
      for (const e of sides) e.opp = sides.find(o => o.ax === e.ax && o.s === -e.s).use;
      // The floor is a cross of lanes, so every slide runs out onto open ground. Hubs dress it; corners belong to stages.
      const hub = K.stage({ ox: x, oy: y, oz: z, sx: 1, sz: 1, swap: false }, { a: [-hx, hx], b: [-hz, hz], h: [-22, Math.min(head, 40)] }, stream(i, j, k, 500), { hx, hz, lane: EDGE }, [[-hx, -13, 0, hx, 13, 9], [-13, -hz, 0, 13, hz, 9]]);
      const e = choose('hub', T.r); K.block(x - hx, y - 1, z - EDGE, x + hx, y, z + EDGE, 'top'); K.block(x - EDGE, y - 1, z + EDGE, x + EDGE, y, z + hz, 'top'); K.block(x - EDGE, y - 1, z - hz, x + EDGE, y, z - EDGE, 'top'); run(e, hub);
      // Where the next island up is far away, ramps throw hard enough to get there
      const reach = (ax, s) => { let up = 1; while (up < 6 && !deck(i, j, k + up) && !deck(i + (ax ? 0 : s), j + (ax ? s : 0), k + up)) up++; return up < 2 ? g.lift : clamp(Math.sqrt((up * L + 16) / 74), g.lift, 2.3); };
      // Launch ramps: straight across from an arriving slide first, then on spare sides
      const open = sides.filter(o => o.use === '' || o.use === 'flat').sort((p, o) => (o.opp === 'in') * 4 + (o.use === '') - (p.opp === 'in') * 4 - (p.use === ''));
      open.slice(0, open[0] && open[0].opp === 'in' ? g.ramps : Math.min(1, g.ramps)).forEach(o => { const E = edge(D, o.ax, o.s); K.launch(o.ax, E.u, o.s, y, E.w + 6, 10, reach(o.ax, o.s)); });
      // Corner stages
      const n = Math.min(4, Math.round((home ? 4 : T.int(g.quads[0], g.quads[1])) * OPT.stages)) - (OPT.thin < 1 && !home && hash(i, j, k, 97) < 0.5 ? 1 : 0), first = T.int(0, 3), order = [[1, 1], [-1, -1], [1, -1], [-1, 1]];
      for (let m = 0; m < n; m++) { const [sx, sz] = order[(first + m) % 4]; const S = K.stage({ ox: x + sx * EDGE, oy: y, oz: z + sz * EDGE, sx, sz, swap: T.chance(0.5) }, { a: VOLQ, b: VOLQ, h: [-14, head] }, stream(i, j, k, 600 + m), { edgeA: hx - EDGE, edgeB: hz - EDGE }); if (S) run(choose('quad', T.r), S); }
    }
    function routes() {
      for (const ax of [0, 1]) {
        const l = link(i, j, k, ax); if (!l) continue; const { A, B } = l, gap = B.u - A.u, dy = B.y - A.y, r = stream(i, j, k, 700 + ax), half = 5.5;
        if (l.slide) { // local a runs from the high end to the low end
          const hi = dy < 0 ? A : B, dir = dy < 0 ? 1 : -1, drop = Math.abs(dy), w = (A.w + B.w) / 2 + 6;
          const s = K.stage(ax ? { ox: w, oy: hi.y, oz: hi.u, sx: 1, sz: dir, swap: true } : { ox: hi.u, oy: hi.y, oz: w, sx: dir, sz: 1, swap: false }, { a: [0, gap], b: [-7, 7], h: [-drop - 12, 16] }, r, { gap, drop });
          // Height at t (0 top .. 1 bottom): short lip, steep middle, long flat run-out
          const prof = (a, b) => { const area = 1 - (a + b) / 2; return t => (t < a ? t * t / (2 * a) : t < 1 - b ? t - a / 2 : area - (1 - t) * (1 - t) / (2 * b)) / area; };
          s.y = t => -drop * prof(0.06, 0.3)(t);
          // Lay the slide. o: {lip, run, n, wide(t), shift(t), skip(t), y(t), m}. shift moves it sideways, skip leaves a gap
          s.path = (o = {}) => { const n = o.n || 16, Y = o.y || (t => -drop * prof(o.lip || 0.06, o.run || 0.3)(t)); s.y = Y; for (let m = 0; m < n; m++) { const t0 = m / n, t1 = (m + 1) / n, tm = (t0 + t1) / 2; if (o.skip && o.skip(tm)) continue; const wd = (o.wide ? o.wide(tm) : 9) / 2, sh = clamp(o.shift ? o.shift(tm) : 0, wd - 7, 7 - wd); s.ramp('a', gap * t0, Y(t0), gap * t1, Y(t1), sh - wd, sh + wd, o.m || 'slide'); } };
          const under = link(i, j, k - 1, ax), under2 = link(i, j, k - 2, ax); K.openTop(s, gap, (under && under.slide) || (under2 && under2.slide) ? 10 : 1e9); const e = choose('slide', r); if (e) run(e, s); else s.path();
        } else {
          const w = (A.w + B.w) / 2 - 6, s = K.stage(ax ? { ox: w, oy: A.y, oz: A.u, sx: 1, sz: 1, swap: true } : { ox: A.u, oy: A.y, oz: w, sx: 1, sz: 1, swap: false }, { a: [0, gap], b: [-half, half], h: [Math.min(0, dy) - 12, Math.max(0, dy) + 18] }, r, { gap, dy, y: t => dy * t });
          const e = choose('route', r); if (e) run(e, s); else s.ramp('a', 0, 0, gap, dy, -3, 3);
        }
      }
    }
  }
  // Blocks sorted into 16 m buckets, so standing in a busy cell costs no more than an empty one
  const G = 16;
  function index(c) { const n = c.size = [0, 1, 2].map(a => Math.max(1, Math.ceil((c.hi[a] - c.lo[a] + 0.01) / G))); c.grid = new Map(); if (!c.boxes.length) return; let no = 0; for (const b of c.boxes) { b.no = no++; const e = [0, 1, 2].map(a => Math.abs(b.A[0][a]) * b.h[0] + Math.abs(b.A[1][a]) * b.h[1] + Math.abs(b.A[2][a]) * b.h[2] + 0.9), p = [b.x, b.y, b.z], r = p.map((v, a) => [clamp(Math.floor((v - e[a] - c.lo[a]) / G), 0, n[a] - 1), clamp(Math.floor((v + e[a] - c.lo[a]) / G), 0, n[a] - 1)]);
    for (let x = r[0][0]; x <= r[0][1]; x++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let z = r[2][0]; z <= r[2][1]; z++) { const q = (x * 64 + y) * 64 + z, l = c.grid.get(q); l ? l.push(b) : c.grid.set(q, [b]); } } }
  // Only the cells round the player keep their blocks. Everything rebuilds identically from the seed, so the rest can go once drawn
  const drop = (i, j, k) => !course && cells.delete(key(i, j, k));
  const RING = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let d = -3; d <= 3; d++) RING.push([a, b, d, Math.hypot(a, b, d * 0.6)]); RING.sort((a, b) => a[3] - b[3]);
  function warm(x, y, z, until) { if (course) return; const i = idx(x), j = idx(z), k = lev(y); for (const [a, b, d] of RING) if (!cells.has(key(i + a, j + b, k + d))) { if (performance.now() > until || !mega.ready(i + a, j + b, k + d, until)) return; const c = cell(i + a, j + b, k + d); c.deco = []; c.bare = true; } }
  // For the background builder: solid cells still missing round a spot (nearest last), whether a cell is that close, and putting a finished one in place
  function missing(x, y, z) { const i = idx(x), j = idx(z), k = lev(y), o = []; for (const [a, b, d] of RING) if (!cells.has(key(i + a, j + b, k + d))) o.push([i + a, j + b, k + d]); return o.reverse(); }
  const close = (i, j, k, x, y, z) => Math.abs(i - idx(x)) < 4 && Math.abs(j - idx(z)) < 4 && Math.abs(k - lev(y)) < 6, install = c => { if (!course && !cells.has(c.q)) cells.set(c.q, c); };
  function trim(x, y, z) { if (course) return; const i = idx(x), j = idx(z), k = lev(y); for (const [q, c] of cells) if (Math.abs(c.i - i) > 3 || Math.abs(c.j - j) > 3 || Math.abs(c.k - k) > 5) cells.delete(q); nearKey = null; }
  function visit(x, y, z) { const i = idx(x), j = idx(z), k = lev(y); seen.add(key(i, j, k)); if (memoDeck.size > 60000) { memoDeck.clear(); memoLink.clear(); } if (memoLook.size > 60000) { memoLook.clear(); memoZone.clear(); } return zone(i, j, k); }
  function reseed(s) { SEED = s; for (const m of [cells, memoDeck, memoLink, memoZone, memoCol, memoLook, seen, mega]) m.clear(); nearKey = null; }
  // ---------- queries: only cells whose bounds touch the query ----------
  let nearKey = null, nearList = [], nearVols = null;
  let solo = null; // the lab can stand a single stage in for the whole world
  function around(x, y, z) {
    if (solo) return solo;
    const i = idx(x), j = idx(z), k = lev(y), q = key(i, j, k); if (q === nearKey) return nearList;
    nearKey = q; nearVols = null; nearList = []; const far = course ? 3 : 2; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -far; d <= far; d++) { const c = cell(i + a, j + b, k + d); if (c.boxes.length || c.vols.length) nearList.push(c); } if (guest && (!course || guest.all)) nearList.push(guest); return nearList;
  }
  // Something that stands in the sandbox but does not belong to it: the runner's house. build(K) lays its boxes; nothing of it is drawn here
  let roam = null; // things that move through the sandbox: the train
  let guest = null; function extra(build, all) { guest = null; nearKey = null; if (!build) return; const c = { boxes: [], deco: [], vols: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }; build(maker(c, { mat: {} })); for (const b of c.boxes) b.hid = true; index(c); c.all = all; guest = c; }
  // Is there nothing solid in this piece of the sandbox?
  function clear(lo, hi) { const was = course; course = null; try { return empty(lo, hi); } finally { course = was; } } function empty(lo, hi) { for (let i = idx(lo[0]) - 1; i <= idx(hi[0]) + 1; i++) for (let j = idx(lo[2]) - 1; j <= idx(hi[2]) + 1; j++) for (let k = lev(lo[1]) - 1; k <= lev(hi[1]) + 1; k++) for (const b of cell(i, j, k).boxes) { const e = a => Math.abs(b.A[0][a]) * b.h[0] + Math.abs(b.A[1][a]) * b.h[1] + Math.abs(b.A[2][a]) * b.h[2]; if (b.x + e(0) > lo[0] && b.x - e(0) < hi[0] && b.y + e(1) > lo[1] && b.y - e(1) < hi[1] && b.z + e(2) > lo[2] && b.z - e(2) < hi[2]) return false; } return true; }
  const touches = (c, x0, y0, z0, x1, y1, z1) => x1 > c.lo[0] && x0 < c.hi[0] && y1 > c.lo[1] && y0 < c.hi[1] && z1 > c.lo[2] && z0 < c.hi[2];
  // Sphere against nearby boxes; calls hit(nx,ny,nz,depth,box) for overlaps. Runs many times a tick, so it makes no lists or arrays on the way
  const bin = (v, lo, n) => { const k = Math.floor((v - lo) / G); return k < 0 ? 0 : k > n - 1 ? n - 1 : k; };
  function sphere(px, py, pz, r, hit) {
    let x = px(), y = py(), z = pz(); const near = around(x, y, z), free = course ? course.movers : roam || [], more = free.length ? 1 : 0; // only a hit can move it, so its place is asked for again after each hit
    for (let w = 0; w < near.length + more; w++) {
      const c = near[w]; let list = c ? null : free; if (c) {
        if (!touches(c, x - r, y - r, z - r, x + r, y + r, z + r)) continue;
        const n = c.size; list = c.grid.get((bin(x, c.lo[0], n[0]) * 64 + bin(y, c.lo[1], n[1])) * 64 + bin(z, c.lo[2], n[2])); if (!list) continue;
      }
      for (let j = 0; j < list.length; j++) {
        const b = list[j], dx = x - b.x, dy = y - b.y, dz = z - b.z, R = b.r + r;
        if (dx * dx + dy * dy + dz * dz > R * R) continue;
        const A = b.A, a = A[0], a1 = A[1], a2 = A[2], h = b.h, h0 = h[0], h1 = h[1], h2 = h[2];
        const l0 = dx * a[0] + dy * a[1] + dz * a[2], l1 = dx * a1[0] + dy * a1[1] + dz * a1[2], l2 = dx * a2[0] + dy * a2[1] + dz * a2[2];
        const e0 = l0 - Math.max(-h0, Math.min(h0, l0)), e1 = l1 - Math.max(-h1, Math.min(h1, l1)), e2 = l2 - Math.max(-h2, Math.min(h2, l2)), d2 = e0 * e0 + e1 * e1 + e2 * e2;
        let n0 = 0, n1 = 0, n2 = 0, depth;
        if (d2 > 1e-9) { if (d2 >= r * r) continue; const d = Math.sqrt(d2); n0 = e0 / d; n1 = e1 / d; n2 = e2 / d; depth = r - d; }
        else { const f0 = h0 - Math.abs(l0), f1 = h1 - Math.abs(l1), f2 = h2 - Math.abs(l2); let best = f0, k = 0; if (f1 < best) { best = f1; k = 1; } if (f2 < best) { best = f2; k = 2; } if (k === 0) n0 = Math.sign(l0) || 1; else if (k === 1) n1 = Math.sign(l1) || 1; else n2 = Math.sign(l2) || 1; depth = best + r; }
        hit(a[0] * n0 + a1[0] * n1 + a2[0] * n2, a[1] * n0 + a1[1] * n1 + a2[1] * n2, a[2] * n0 + a1[2] * n1 + a2[2] * n2, depth, b); x = px(); y = py(); z = pz();
      }
    }
  }
  // Nearest box along a unit ray, or null. A short one only looks through the buckets it touches
  // Whether a spot of a level is inside a block, or closer to it than r. Also the ones that are only there for the looks, which nothing bumps into
  const within = (l, x, y, z, r) => { for (const b of l) { const p = x - b.x, q = y - b.y, s = z - b.z, R = b.r + r * 2; if (p * p + q * q + s * s > R * R || b.hid) continue; const A = b.A, h = b.h; if (Math.abs(p * A[0][0] + q * A[0][1] + s * A[0][2]) < h[0] + r && Math.abs(p * A[1][0] + q * A[1][1] + s * A[1][2]) < h[1] + r && Math.abs(p * A[2][0] + q * A[2][1] + s * A[2][2]) < h[2] + r) return true; } return false; };
  function inside(x, y, z, r) { if (!course) return false; const i = idx(x), j = idx(z), k = lev(y); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) { const c = course.map.get(key(i + a, j + b, k + d)); if (c && (within(c.boxes, x, y, z, r) || within(c.deco, x, y, z, r))) return true; } return within(course.movers, x, y, z, r); }
  function ray(ox, oy, oz, dx, dy, dz, max, skipTrees) {
    let best = null, bt = max, bn = 0, bc = -1, bk = 0, bs = 0; const ex = ox + dx * max, ey = oy + dy * max, ez = oz + dz * max, x0 = Math.min(ox, ex), y0 = Math.min(oy, ey), z0 = Math.min(oz, ez), x1 = Math.max(ox, ex), y1 = Math.max(oy, ey), z1 = Math.max(oz, ez);
    const near = around(ox, oy, oz), free = course ? course.movers : roam || [], more = free.length ? 1 : 0;
    const scan = (list, w) => {
      for (let j = 0; j < list.length; j++) {
        const b = list[j]; if (skipTrees && b.kind === 'tree') continue;
        const x = b.x - ox, y = b.y - oy, z = b.z - oz, m = x * dx + y * dy + z * dz;
        if (m < -b.r || m > bt + b.r || x * x + y * y + z * z - m * m > b.r * b.r) continue;
        let t0 = 0, t1 = bt, k = -1, sg = 0, ok = true;
        for (let i = 0; i < 3 && ok; i++) {
          const a = b.A[i], o = -(x * a[0] + y * a[1] + z * a[2]), d = dx * a[0] + dy * a[1] + dz * a[2], h = b.h[i];
          if (Math.abs(d) < 1e-8) { if (Math.abs(o) > h) ok = false; continue; }
          let n = (-h - o) / d, f = (h - o) / d, s = -1;
          if (n > f) { const q = n; n = f; f = q; s = 1; }
          if (n > t0) { t0 = n; k = i; sg = s; }
          if (f < t1) t1 = f;
          if (t0 > t1) ok = false;
        }
        if (ok && k >= 0 && (t0 < bt || best && bc === w && t0 === bt && b.no < bn)) { bt = t0; best = b; bn = b.no; bc = w; bk = k; bs = sg; }
      }
    };
    for (let w = 0; w < near.length + more; w++) {
      const c = near[w]; if (!c) { scan(free, -2); continue; } if (!touches(c, x0 - 0.1, y0 - 0.1, z0 - 0.1, x1 + 0.1, y1 + 0.1, z1 + 0.1)) continue;
      const n = c.size, l = c.lo, i0 = bin(x0, l[0], n[0]), i1 = bin(x1, l[0], n[0]), j0 = bin(y0, l[1], n[1]), j1 = bin(y1, l[1], n[1]), k0 = bin(z0, l[2], n[2]), k1 = bin(z1, l[2], n[2]);
      if (c.boxes.length < 12 || (i1 - i0 + 1) * (j1 - j0 + 1) * (k1 - k0 + 1) > 4) { scan(c.boxes, w); continue; }
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const q = c.grid.get((i * 64 + j) * 64 + k); if (q) scan(q, w); }
    }
    if (!best) return null; const a = best.A[bk]; return { t: bt, x: a[0] * bs, y: a[1] * bs, z: a[2] * bs, box: best };
  }
  // During a long fall: the island that takes the least sideways travel to land on
  function catcher(p, fall, wx, wz) {
    if (course) return null;
    const i = idx(p.x), j = idx(p.z), k = lev(p.y); let best = null, bs = 1e9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = 0; c <= 3; c++) {
      const d = deck(i + a, j + b, k - c); if (!d || d.y > p.y - 15) continue;
      const x = d.spire ? Math.max(18, Math.min(32, Math.abs(p.x - d.x))) * (Math.sign(p.x - d.x) || 1) + d.x : Math.max(d.x - d.hx + 5, Math.min(d.x + d.hx - 5, p.x)), z = Math.max(d.z - d.hz + 5, Math.min(d.z + d.hz - 5, d.spire || Math.abs(x - d.x) < 13 ? p.z : Math.max(d.z - 12, Math.min(d.z + 12, p.z)))); // islands are cross-shaped
      const s = Math.hypot(x - p.x, z - p.z) / ((p.y - d.y) / fall) - 8 * ((x - p.x) * wx + (z - p.z) * wz) / (Math.hypot(x - p.x, z - p.z) || 1) + c * 3; if (s < bs) { bs = s; best = { x: x - p.x, z: z - p.z, t: (p.y - d.y) / fall }; }
    }
    return best;
  }
  // First surface under a point: {h, x, y, z (normal), box} or null
  function below(x, y, z, max) { const r = ray(x, y, z, 0, -1, 0, max); return r && { h: y - r.t, x: r.x, y: r.y, z: r.z, box: r.box }; }
  const vols = (x, y, z) => { const l = around(x, y, z); if (nearVols && !solo) return nearVols; const o = []; for (const c of l) for (const v of c.vols) o.push(v); nearVols = solo ? null : o; return o; };
  // Rails of the sandbox near you, cell by cell
  const railed = (x, y, z) => { const i = idx(x), j = idx(z), k = lev(y), o = []; if (!course) for (const [q, c] of cells) if (c.rails && Math.abs(c.i - i) < 4 && Math.abs(c.j - j) < 4 && Math.abs(c.k - k) < 6) o.push(c); return o; };
  const surfNear = (x, y, z) => around(x, y, z).some(c => c.boxes.some(b => b.kind === 'surf' && Math.hypot(b.x - x, b.z - z) < Math.hypot(b.h[0], b.h[2]) + 6 && Math.abs(b.y - y) < 14));
  const API = { inside, placeOf, surfNear, railOf, railed, TOYS, USUAL, kinds: () => LIB.region.map(e => e.name), set roam(l) { roam = l; }, load, grow, biome(x, y, z) { const was = course; course = null; try { return zone(idx(x), idx(z), lev(y)).name; } finally { course = was; } }, extra, clear, sketch, stamp, clock, lapTo, get course() { return course; }, C, L, LIB, PAT, add, maker, tools, stream, index, vols, set solo(v) { solo = v; }, set lint(v) { lint = v; }, get lint() { return lint; }, cell, deck, link, sideUse, zone, drop, warm, missing, close, install, ids(n) { nextId = n; }, trim, visit, secret, secretNear, beacon, reseed, setup, opt: OPT, mega, idx, lev, key, sphere, ray, below, catcher, isSpire, get seed() { return SEED; }, get loaded() { return cells.size; }, get seenCount() { return seen.size; } }; return API;
})();
