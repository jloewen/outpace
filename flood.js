// The flood tower: a walled shaft that is built as you climb it, and water that comes up after you, slowly at first. How far up you are, how long you last and
// what you do on the way is the score. The number in its id decides every block, and the water goes by the clock alone, so a replay or a board can build the same one again.
const Flood = (() => {
  const VER = 3, H = 26, TALL = 24, STEPS = 5, UP = TALL / STEPS, FLOOR = -22, TURN = 1.15, SLOW = 0.5, WARM = 80, FROM = -40; let FAST = 1.9, last = null; const LEAD = 90; // the furthest it ever stays behind your highest point
  const is = id => /^flood-\d{1,6}$/.test(id || ''), fresh = () => 'flood-' + Math.floor(Math.random() * 1e6);
  const hash = (a, b, c) => { let h = Math.imul(a + 7, 374761393) ^ Math.imul(b + 13, 668265263) ^ Math.imul(c + 29, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // How high the water stands t seconds in: half speed at first, full speed after WARM seconds
  const base = t => FROM + FAST * (t < WARM ? SLOW * t + (1 - SLOW) * t * t / (2 * WARM) : (SLOW + 1) / 2 * WARM + t - WARM);
  // Now and then something happens to everybody in this tower at the same second: it is in its number, like the blocks
  const EVENTS = { calm: ['The water waits', 9], surge: ['The water speeds up', 7], double: ['Double points', 12], dark: ['Lights out', 10], lamps: ['Lamps pay four times', 12] }, KIND = ['surge', 'double', 'calm', 'dark', 'lamps'], FIRST = 32, GAP = 27, at = k => FIRST + k * GAP;
  const kindOf = (seed, k) => KIND[(k + Math.floor(hash(seed, k >> 2, 60) * 5)) % 5], eventAt = (seed, t) => { const k = Math.floor((t - FIRST) / GAP); if (k < 0) return null; const e = kindOf(seed, k), u = t - at(k); return u < EVENTS[e][1] ? { e, name: EVENTS[e][0], left: EVENTS[e][1] - u, n: k } : null; };
  const water = (t, seed) => { let y = base(t); if (seed !== undefined) for (let k = 0; at(k) < t; k++) { const e = kindOf(seed, k), d = Math.min(t - at(k), EVENTS[e][1]); if (e === 'calm') y -= (base(at(k) + d) - base(at(k))) * 0.9; if (e === 'surge') y += d * 0.8; } return y; };
  // Where step q of the way up is. The way winds round the room, five steps to a storey, and never has a gap you cannot jump
  // It turns back the other way now and then, and winds tight or wide, a few storeys at a time
  const turned = []; const turn = (seed, q) => { if (turned.seed !== seed) { turned.length = 0; turned.seed = seed; } while (turned.length <= q) { const n = turned.length, b = Math.floor(n / 15); turned.push(n ? turned[n - 1] + (hash(seed, b, 80) < 0.42 ? -TURN : TURN) : 0); } return turned[q]; };
  const spot = (seed, q) => { const g = turn(seed, q) + (hash(seed, q, 1) - 0.5) * 0.3 + hash(seed, 0, 2) * 6.28, r = q ? 14.6 + hash(seed, Math.floor(q / 10), 81) * 2 + hash(seed, q, 3) * 2 : 0; return { x: Math.cos(g) * r, z: Math.sin(g) * r, y: FLOOR + q * UP, g }; };
  // What kind of storey it is. The way up goes through all of them in the same places, so none can be closed
  const KINDS = ['steps', 'beams', 'chimney', 'pads', 'shelves', 'pillars', 'fans', 'hoops', 'bridges', 'ramps', 'crates', 'split', 'drum', 'planks', 'panels', 'balcony', 'strips'], PLACES = ['pool', 'office', 'carpark', 'hotel', 'stairwell', 'archive', 'laundry', 'school', 'cinema', 'ward', 'boiler', 'aquarium'], styleOf = (seed, s) => s ? KINDS[(s * 3 + Math.floor(hash(seed, s >> 1, 70) * 9) + seed) % KINDS.length] : 'steps', placeOf = (seed, s) => PLACES[(Math.floor(s / 3) * 5 + seed) % PLACES.length];
  // Lamps to pick up: one near the way, one where you have to go out of your way
  const lamps = (seed, s) => { if (!s) return []; const a = spot(seed, s * STEPS + 2), b = spot(seed, s * STEPS + 4), k = hash(seed, s, 71) < 0.5 ? 1 : -1; return [{ x: a.x * 0.72, y: a.y + 4.5, z: a.z * 0.72, v: 25 }, { x: k * 21, y: b.y + 2, z: -Math.sign(b.z || 1) * 20, v: 100 }]; };
  function storey(K, c, seed, s) {
    const style = styleOf(seed, s), where = placeOf(seed, s);
    const h = n => hash(seed, s, 100 + n), base = FLOOR + s * TALL, box = (x, y, z, w, t, d, m, o) => K.block(x - w / 2, y, z - d / 2, x + w / 2, y + t, z + d / 2, m, o), wind = (...a) => c.vols.push({ id: 7e8 + s * 8 + c.vols.length % 8, type: 'wind', lo: a.slice(0, 3), hi: a.slice(3, 6), v: [0, a[6], 0] });
    for (const k of [-1, 1]) { box(k * (H + 1.5), base - 2, 0, 3, TALL, H * 2 + 6, s % 2 ? 'body' : 'stone'); box(0, base - 2, k * (H + 1.5), H * 2, TALL, 3, s % 2 ? 'body' : 'stone'); }
    for (const k of [-1, 1]) { box(k * (H - 0.2), base - 0.6, 0, 0.4, 0.6, H * 2, 'accent', { deco: true }); box(0, base - 0.6, k * (H - 0.2), H * 2, 0.6, 0.4, 'accent', { deco: true }); }
    if (!s) box(0, FLOOR - 1.9, 0, H * 2, 1.9, H * 2, 'top');
    // The steps
    for (let i = 0; i < STEPS; i++) {
      const q = s * STEPS + i; if (!q) continue; const p = spot(seed, q), k = hash(seed, q, 4), a = 8.4 + hash(seed, q, 5) * 3, slab = (w, d, m) => { box(p.x, p.y - 1.4, p.z, w, 1.4, d, m); box(p.x, p.y - 2.2, p.z, w - 2, 0.8, d - 2, 'body', { deco: true }); };
      if (style === 'beams') { const f = Math.abs(p.x) > Math.abs(p.z); f ? slab(8, 19, i % 2 ? 'top' : 'alt') : slab(19, 8, i % 2 ? 'top' : 'alt'); }
      else if (style === 'pillars') { slab(8, 8, 'top'); box(p.x, p.y - TALL * 0.9, p.z, 4, TALL * 0.9 - 2.2, 4, 'stone', { deco: true }); }
      else if (style === 'bridges') { slab(9, 9, 'top'); box(p.x / 2, p.y - 1.2, p.z / 2, Math.max(4, Math.abs(p.x)), 1, 4, 'alt'); }
      else if (style === 'ramps' && i < 4) { slab(10, 10, 'top'); const n = spot(seed, q + 1); for (let j = 1; j < 4; j++) box(p.x + (n.x - p.x) * j / 4, p.y + UP * j / 4 - 1, p.z + (n.z - p.z) * j / 4, 5, 1, 5, 'accent'); }
      else if (style === 'crates') { slab(11, 11, 'wood'); const e = k < 0.5 ? 1 : -1; box(p.x + e * 3.6, p.y, p.z + 3.6, 3, 3, 3, 'accent'); box(p.x + e * 3.6, p.y, p.z - 3.4, 2.4, 2.4, 2.4, 'white'); if (k < 0.3) box(p.x + e * 3.6, p.y + 3, p.z + 3.6, 2.2, 2.2, 2.2, 'wood'); }
      else if (style === 'split') { const f = Math.abs(p.x) > Math.abs(p.z); for (const e of [-1, 1]) box(p.x + (f ? 0 : e * 3.2), p.y - 1.2 - (e > 0 ? 0 : 0.6), p.z + (f ? e * 3.2 : 0), f ? 11 : 6.4, 1.2, f ? 6.4 : 11, e > 0 ? 'top' : 'accent'); }
      else if (style === 'planks') { slab(8.4, 8.4, 'wood'); const n = spot(seed, q + 1), l = Math.hypot(n.x - p.x, n.z - p.z); for (let j = 1; j < 3; j++) box(p.x + (n.x - p.x) / l * (4 + j * 2), p.y - 0.6, p.z + (n.z - p.z) / l * (4 + j * 2), 3, 0.5, 3, 'alt'); }
      else if (style === 'panels') { slab(9, 9, i % 2 ? 'top' : 'alt'); const n = spot(seed, q + 1), x = (p.x + n.x) / 2, z = (p.z + n.z) / 2, l = Math.hypot(x, z) || 1, f = Math.abs(x) > Math.abs(z); box(x / l * 21.5, p.y - 1, z / l * 21.5, f ? 1.2 : 12, 9, f ? 12 : 1.2, 'accent'); }
      else if (style === 'balcony') { const f = Math.abs(p.x) > Math.abs(p.z), o = Math.sign(f ? p.x : p.z) * 18.5; f ? box(o, p.y - 1.4, p.z, 15, 1.4, 11, 'top') : box(p.x, p.y - 1.4, o, 11, 1.4, 15, 'top'); for (const e of [-1, 1]) f ? box(o, p.y, p.z + e * 5.2, 15, 1, 0.4, 'white', { deco: true }) : box(p.x + e * 5.2, p.y, o, 0.4, 1, 15, 'white', { deco: true }); }
      else if (style === 'strips' && i % 2) { const n = spot(seed, q + 1), dx = n.x - p.x, dz = n.z - p.z, f = Math.abs(dx) > Math.abs(dz), dir = f ? [Math.sign(dx), 0, 0] : [0, 0, Math.sign(dz)]; slab(f ? 13 : 8, f ? 8 : 13, 'alt'); box(p.x, p.y - 0.4, p.z, f ? 9 : 4, 0.52, f ? 4 : 9, 'boost', { kind: 'boost', dir, pow: 16 }); }
      else if (style === 'pads' && i < 3 || k < 0.12 && i < 3) { slab(a, a, 'alt'); box(p.x, p.y, p.z, 5, 0.6, 5, 'white'); box(p.x, p.y + 0.6, p.z, 4, 0.4, 4, 'up', { kind: 'pad', pow: Math.sqrt(52 * (13 + 4 * hash(seed, q, 6))) }); }
      else if (k < 0.3) { const f = Math.abs(p.x) > Math.abs(p.z); slab(f ? 7 : 14, f ? 14 : 7, 'top'); }
      else if (k < 0.42) { slab(7.4, 7.4, 'accent'); box(p.x, p.y - 7, p.z, 2, 4.8, 2, 'white', { deco: true }); }
      else if (k < 0.54) { slab(a, a, 'top'); const l = Math.hypot(p.x, p.z), x = p.x / l * 23, z = p.z / l * 23; box((p.x + x) / 2, p.y - 1.2, (p.z + z) / 2, Math.abs(x - p.x) + 3, 1, Math.abs(z - p.z) + 3, 'alt'); }
      else slab(a, a, i % 2 ? 'top' : 'alt');
    }
    if (!s) return;
    // Something to land on if it goes wrong: a ledge along the wall the way is not at
    const g = spot(seed, s * STEPS), X = Math.abs(g.x) > Math.abs(g.z), side = X ? -Math.sign(g.x) : -Math.sign(g.z), deep = 11 + h(1) * 3, mid = side * (H - deep / 2);
    if (h(2) < 0.8) { X ? box(mid, base - 1.8, 0, deep, 1.8, H * 2, 'top') : box(0, base - 1.8, mid, H * 2, 1.8, deep, 'top'); if (h(3) < 0.5) for (let t = -20; t <= 20; t += 5) X ? box(side * (H - deep - 0.6), base - 3.6 - (t * t) % 3, t, 1.1, 2 + (t * t) % 3, 3.6, 'white', { deco: true }) : box(t, base - 3.6 - (t * t) % 3, side * (H - deep - 0.6), 3.6, 2 + (t * t) % 3, 1.1, 'white', { deco: true }); }
    // The quick way up the middle, if you can take it
    if (style === 'chimney') { const g = spot(seed, s * STEPS + 1), u = Math.hypot(g.x, g.z), X = -g.x / u * 14, Z = -g.z / u * 14, wide = Math.abs(X) > Math.abs(Z); for (const k of [-1, 1]) wide ? box(X, base, Z + k * 5, 11, TALL - 3, 2, 'accent') : box(X + k * 5, base, Z, 2, TALL - 3, 11, 'accent'); box(X, base - 1.4, Z, 12, 1.4, 12, 'white'); }
    if (style === 'shelves') for (let k = 0; k < 3; k++) { const g = spot(seed, s * STEPS + 1 + k), u = Math.abs(g.x) > Math.abs(g.z), q = u ? -Math.sign(g.x) : -Math.sign(g.z); u ? box(q * 21, g.y - 1.4, 0, 9, 1.2, 34, 'top') : box(0, g.y - 1.4, q * 21, 34, 1.2, 9, 'top'); }
    if (style === 'fans') for (const k of [0, 2]) { const g = spot(seed, s * STEPS + k), X = g.x > 0 ? -19 : 19, Z = g.z > 0 ? -19 : 19; wind(X - 4, base + k * 4, Z - 4, X + 4, base + k * 4 + 15, Z + 4, 24); box(X, base + k * 4 - 1.4, Z, 9, 1.4, 9, 'white'); }
    if (style === 'hoops') for (let k = 0; k < 2; k++) { const g = spot(seed, s * STEPS + 1 + k * 2); c.vols.push({ id: 7e8 + s * 8 + 5 + k, type: 'hoop', x: g.x * 0.45, y: g.y + 7, z: g.z * 0.45, d: [0, 1, 0], rad: 4, tier: 1 + k }); }
    if (style === 'drum') { box(0, base, 0, 9, TALL - 6, 9, 'body'); for (let k = 0; k < 4; k++) box(0, base + 2 + k * 5, 0, 9.4, 0.8, 9.4, 'glow', { deco: true }); box(0, base + TALL - 6, 0, 11, 1, 11, 'top'); }
    const w = h(4), my = base + 1; if (style === 'drum') ;
    else if (h(11) < 0.3) { const o = h(12) * 6.28, e = h(13) < 0.5 ? 1 : -1, n = 6; for (let k = 0; k < n; k++) box(Math.cos(o + e * k * 1.5) * 4.6, base + k * 3.6, Math.sin(o + e * k * 1.5) * 4.6, 4, 1, 4, k & 1 ? 'accent' : 'white'); box(0, base - 1.4, 0, 3, TALL - 3, 3, 'stone'); }
    else if (w < 0.22) { for (const k of [-1, 1]) box(k * 5, my, 0, 2, TALL - 5, 9, 'accent'); box(0, my - 2.4, 0, 12, 1.4, 9, 'white'); }
    else if (w < 0.42) { box(0, my - 2, 0, 7, 1, 7, 'white'); box(0, my - 1, 0, 6, 0.4, 6, 'up', { kind: 'pad', pow: Math.sqrt(52 * (22 + 8 * h(5))) }); }
    else if (w < 0.6) { wind(-4, base, -4, 4, base + TALL - 3, 4, 26); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(x * 4.4, base, z * 4.4, 0.8, TALL - 4, 0.8, 'glow', { deco: true }); box(0, base - 1.4, 0, 9.6, 1, 9.6, 'white'); }
    else if (w < 0.78) { c.vols.push({ id: 7e8 + s * 8 + 7, type: 'hoop', x: 0, y: base + 8, z: 0, d: [0, 1, 0], rad: 4, tier: h(6) < 0.25 ? 3 : h(6) < 0.6 ? 2 : 1 }); box(0, base - 3, 0, 8, 1.2, 8, 'alt'); }
    else if (w < 0.9) { box(0, base, 0, 6, TALL - 7, 6, 'body'); box(0, base + TALL - 7, 0, 8, 1.2, 8, 'top'); }
    else box(0, base - 1.4, 0, 8, 1.4, 8, 'alt'); // there is always a stone in the middle, to get across from the ledge
    // What the place used to be. Nothing on the walls can be touched
    const put = (e, a, y, w, t, d, m) => { const q = (e & 1 ? 1 : -1) * (H - d / 2); e & 2 ? K.block(q - d / 2, y, a - w / 2, q + d / 2, y + t, a + w / 2, m, { deco: true }) : K.block(a - w / 2, y, q - d / 2, a + w / 2, y + t, q + d / 2, m, { deco: true }); }, y0 = base + 2, sick = Math.floor(h(7) * 4);
    const door = (e, a, y, m) => { put(e, a, y, 5.4, 9, 0.3, 'white'); put(e, a, y, 4.4, 8.4, 0.6, m); put(e, a + 1.6, y + 3.8, 0.5, 0.5, 0.9, 'glow'); };
    for (let e = 0; e < 4; e++) {
      if (where === 'hotel') for (let k = -1; k < 2; k++) { door(e, k * 14, y0, 'body'); put(e, k * 14 + 5, y0 + 8, 1.2, 1.6, 1, 'glow'); }
      else if (where === 'office') { for (let k = -2; k < 3; k++) { put(e, k * 9.5, y0 + 4, 7, 6, 0.3, 'dark'); put(e, k * 9.5, y0 + 6.8, 7, 0.3, 0.5, 'white'); } put(e, 0, y0 + 15, 40, 0.8, 0.5, 'glow'); }
      else if (where === 'carpark') { put(e, 0, y0 + 5, 46, 1.4, 0.3, 'accent'); for (let k = -2; k < 3; k++) put(e, k * 10, y0 - 2, 2.4, TALL, 1.2, 'stone'); put(e, 5, y0 + 9, 5, 3, 0.6, 'glow'); }
      else if (where === 'pool') { for (let k = 0; k < 5; k++) put(e, 0, y0 + k * 4.4, 50, 0.3, 0.2, 'white'); if (e & 1) for (const k of [-1, 1]) put(e, k, y0, 0.4, 15, 1, 'white'); if (e & 1) for (let k = 0; k < 6; k++) put(e, 0, y0 + 1 + k * 2.4, 2, 0.4, 1, 'white'); }
      else if (where === 'archive') for (let k = -4; k < 5; k++) for (let j = 0; j < 4; j++) { if ((k * 7 + j * 3 + s + e) % 5) put(e, k * 5.4, y0 + j * 4.6, 4.6, 3.8, 0.7, (k + j) & 1 ? 'body' : 'alt'); }
      else if (where === 'laundry') { for (let k = -3; k < 4; k++) for (let j = 0; j < 2; j++) { put(e, k * 6.4, y0 + j * 6.2, 5.4, 5.6, 0.8, 'white'); put(e, k * 6.4, y0 + 1 + j * 6.2, 3.2, 3.2, 1, 'dark'); if ((k * 5 + j * 3 + s + e) % 9 === 0) put(e, k * 6.4, y0 + 2.2 + j * 6.2, 1, 1, 1.2, 'glow'); } put(e, 0, y0 + 14, 46, 0.7, 0.5, 'accent'); }
      else if (where === 'school') { for (let k = -8; k < 9; k++) if ((k + s + e) % 7) { put(e, k * 2.8, y0, 2.4, 8, 0.6, k & 1 ? 'body' : 'alt'); put(e, k * 2.8, y0 + 6.2, 1.4, 0.3, 0.8, 'dark'); } put(e, 0, y0 + 11, 4.4, 4.4, 0.4, 'white'); put(e, 0, y0 + 13, 0.3, 1.8, 0.6, 'dark'); put(e, 0.7, y0 + 13, 1.6, 0.3, 0.6, 'dark'); }
      else if (where === 'cinema') { if (e & 1) { put(e, 0, y0 + 3, 34, 15, 0.4, 'white'); put(e, 0, y0 + 4, 32, 13, 0.6, 'glow'); if ((s + e) % 4 === 1) { put(e, 3, y0 + 4, 3, 8, 0.8, 'dark'); put(e, 3, y0 + 12, 2, 2.4, 0.8, 'dark'); } } else for (let k = -3; k < 4; k++) { put(e, k * 6.6, y0 - 1, 3, TALL - 3, 0.7, 'accent'); put(e, k * 6.6 + 3.3, y0 + 8, 1, 1, 0.9, 'glow'); } }
      else if (where === 'ward') { for (let k = -2; k < 3; k++) { put(e, k * 9.6, y0 + 1, 7, 9, 0.4, (k + s + e) % 4 ? 'white' : 'dark'); put(e, k * 9.6, y0 + 10, 8, 0.4, 0.8, 'stone'); for (let j = -1; j < 2; j++) if ((k + s + e) % 4) put(e, k * 9.6 + j * 2, y0 + 1, 0.4, 9, 0.7, 'alt'); } put(e, 0, y0 + 14, 5, 1.5, 0.4, 'accent'); put(e, 0, y0 + 12.2, 1.5, 5, 0.4, 'accent'); }
      else if (where === 'boiler') { for (let k = 0; k < 4; k++) put(e, 0, y0 + 1 + k * 4.6, 50, 1.4 - k % 2 * 0.6, 1.4, k & 1 ? 'accent' : 'stone'); for (const k of [-15, 1, 14]) { put(e, k, y0 - 2, 1.6, TALL, 1.8, 'wood'); put(e, k + 4, y0 + 7, 3, 3, 1.8, 'white'); put(e, k + 4, y0 + 8.4, 0.4, 1.4, 2, 'glow'); } }
      else if (where === 'aquarium') { for (const k of [-1, 1]) { put(e, k * 12, y0 + 1, 21, 12, 0.3, 'glow'); put(e, k * 12, y0, 22, 1, 0.9, 'dark'); put(e, k * 12, y0 + 13, 22, 1, 0.9, 'dark'); for (let j = 0; j < 4; j++) { const a = k * 12 - 7 + j * 4.6, b = y0 + 3 + (j * 5 + s * 3 + e) % 8; put(e, a, b, 2, 1, 0.5, 'dark'); put(e, a - 1.4, b + 0.2, 0.8, 0.6, 0.5, 'dark'); } } if ((s + e) % 5 === 0) { put(e, 12, y0 + 5, 13, 4, 0.6, 'dark'); put(e, 16, y0 + 7, 0.8, 0.8, 0.8, 'white'); } }
      else { for (const k of [-1, 1]) { put(e, k * 13, y0 + 6, 7, 9, 0.3, 'glow'); put(e, k * 13, y0 + 6, 0.5, 9, 0.6, 'dark'); put(e, k * 13, y0 + 10, 7, 0.5, 0.6, 'dark'); } put(e, 0, y0 + 1, 50, 0.8, 0.8, 'white'); }
    }
    if (h(9) < 0.12) { const a = (h(10) - 0.5) * 20; put(sick, a, y0 + 12, 5, 5, 0.4, 'dark'); put(sick, a - 1.1, y0 + 14.2, 0.7, 0.7, 0.8, 'glow'); put(sick, a + 1.1, y0 + 14.2, 0.7, 0.7, 0.8, 'glow'); } // one window in a long while has somebody behind it
  }
  function get(id) {
    if (!is(id)) return null; if (last && last.id === id) return last; const seed = +id.slice(6);
    const d = { id, name: 'Flood tower', pal: PALETTES[seed % PALETTES.length].name, pats: ['tile', 'brick', 'voxel', 'plain', 'plain'], seed, flood: true, free: true, open: true, dry: true, clear: 0.7, air: 0.7,
      looks: n => PALETTES[(seed + Math.floor((n + 1) / 2) * 5) % PALETTES.length], // another set of colors every hundred meters or so
      lot(K, c, n) { storey(K, c, seed, n * 2); storey(K, c, seed, n * 2 + 1); },
      make(K, all, z) {
        const top = d.stop || 0, G = (kind, y, n) => ({ kind, tall: false, p: [0, y + 4, 0], stand: [0, y + 0.05, 0], near: false, n: [0, 1, 0], side: 200, up: 20, yaw: 0, route: n, dead: -1e9, zones: [[-H, -H, H, H]] }), route = []; for (let q = 0; q <= (top || 4) * STEPS; q++) { const p = spot(seed, q); route.push([p.x, p.y, p.z]); }
        const e = top ? FLOOR + top * TALL - 3 : 1e6; return { def: d, gates: [G('start', FLOOR, 0), G('finish', e, route.length - 1)], route, alts: [], lights: [], find: null, length: 0, laps: 1, one: route.length };
      } };
    return last = d;
  }

  // ---------- a run ----------
  let R = null, G = null, tex = null; const begin = d => { R = d && d.flood ? { points: 0, high: 0, t: 0, w: FROM, d, got: new Set(), lamps: 0, ev: null } : null; hide(); return R; };
  const meters = y => Math.max(0, Math.round(y - FLOOR)), score = () => R ? Math.floor(R.t * 10) + R.points : 0;
  const lampPay = () => R.ev && R.ev.e === 'lamps' ? 4 : pays();
  const pays = () => R.ev && R.ev.e === 'double' ? 2 : 1; function combo(level) { if (R) R.points += Math.round(10 * Math.max(1, level)) * pays(); }
  // true once the water has you
  function step(t, p) { if (!R) return false; if (t < R.t - 0.5) { R.high = 0; R.w = FROM; R.got.clear(); } R.t = t; { const was = R.ev; R.ev = eventAt(R.d.seed, t); if (R.ev && (!was || was.n !== R.ev.n) && API.tell) API.tell(R.ev.name, R.ev.e); }
    { const s = Math.floor((p.p.y - FLOOR) / TALL); for (let k = s - 1; k <= s + 1; k++) if (k > 0) lamps(R.d.seed, k).forEach((l, i) => { const id = k * 2 + i; if (!R.got.has(id) && Math.hypot(p.p.x - l.x, p.p.y + 0.9 - l.y, p.p.z - l.z) < 3) { R.got.add(id); R.lamps++; R.points += l.v * lampPay(); if (API.tell) API.tell('+' + l.v * lampPay(), 'lamp'); } }); } if (!p.rag) R.high = Math.max(R.high, meters(p.p.y)); R.w = Math.max(R.w, water(t, R.d.seed), R.high + FLOOR - LEAD); while (World.course && World.course.def === R.d && World.course.top * 48 < p.p.y + 150) World.grow(); return p.p.y + 0.9 < R.w; }
  // The water: a flat sheet of moving squares, and what lives in it
  function draw(scene, t, y, p, still, cam) {
    if (!G) {
      G = new THREE.Group(); const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(0x1c6fb0) }, h: { value: 0 } }, vertexShader: 'varying vec2 q;void main(){q=uv*52.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform float t,h;uniform vec3 c;varying vec2 q;float r(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5);}void main(){vec2 k=floor(q);float s=floor(t*6.)/6.,a=sin(k.x*.55+s*1.3)+sin(k.y*.7-s*1.1)+sin((k.x+k.y)*.3+s*.8),f=step(1.75,a),d=step(a,-1.6);vec3 o=mix(c,vec3(.93,.98,1.),f*.8);o=mix(o,c*.55,d);o+=.08*r(k+floor(s*2.));o=mix(o,vec3(.8,.12,.2),h*(.35+.3*f));gl_FragColor=vec4(o,.88);}' });
      const s = new THREE.Mesh(new THREE.PlaneGeometry(H * 2, H * 2), m); s.rotation.x = -Math.PI / 2; G.add(s); G.sheet = m; G.shape = new THREE.Mesh(new THREE.BoxGeometry(9, 0.2, 3), new THREE.MeshBasicMaterial({ color: 0x03060f, transparent: true, opacity: 0.35, depthWrite: false })); G.add(G.shape);
      G.lamps = []; for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), new THREE.MeshBasicMaterial({ color: k & 1 ? 0xff8ad0 : 0xffe28a })); m.frustumCulled = false; scene.add(m); G.lamps.push(m); }
      G.night = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0x05040f, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false })); G.night.renderOrder = 50; G.night.scale.setScalar(2); scene.add(G.night);
      scene.add(G);
    }
    G.visible = true; G.position.set(0, y, 0); const far = p.y - y, near = Math.max(0, 1 - far / 16), s = still ? 0 : Math.floor(t * 12) / 12; G.sheet.uniforms.t.value = s; G.sheet.uniforms.h.value = near;
    { const a = s * 0.12; G.shape.position.set(Math.cos(a) * 11, 0.06, Math.sin(a) * 11); G.shape.rotation.y = -a; G.shape.scale.x = 1 + 0.15 * Math.sin(s * 1.4); G.shape.visible = far > 12; } // something long goes round, just under the top
    if (R) { const k0 = Math.floor((p.y - FLOOR) / TALL); G.lamps.forEach((m, i) => { const st = k0 - 1 + (i >> 1), l = st > 0 && !R.got.has(st * 2 + (i & 1)) && lamps(R.d.seed, st)[i & 1]; m.visible = !!l; if (l) { m.position.set(l.x, l.y + Math.sin(s * 2 + i) * 0.3, l.z); m.rotation.y = s; } });
      const on = R.ev && R.ev.e === 'dark' ? Math.min(1, R.ev.left, EVENTS.dark[1] - R.ev.left) : 0; G.night.material.opacity = on * 0.62; G.night.visible = on > 0; if (cam) G.night.position.copy(cam); }
  }
  const hide = () => { if (G && G.visible) { G.visible = G.night.visible = false; for (const m of G.lamps) m.visible = false; } };
  const API = { tell: null, styleOf, placeOf, lamps, eventAt, EVENTS, VER, is, get, fresh, water, spot, begin, step, combo, draw, hide, meters, score, FLOOR, TALL, get run() { return R; }, get fast() { return FAST; }, set fast(v) { FAST = v; } }; return API;
})();
