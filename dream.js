// Asleep. A row of bedrooms with nothing around them. What you do not look at does not stay the same, and some of it is only there once you have looked away.
// You get here from a bed: in your house, in a room behind a wrong door, or at the end of the hallway past the top floor of the Casino. Nothing in here is timed
const Dream = (() => {
  const HID = 0x010203, sin = Math.sin, START = { x: 0, y: 0.05, z: 1 }, MANY = 14, AWAY = [3, 7, 10]; // after these rooms the next one is missing until you look away
  let S = null, A = null, api = null, G = null, L = [], here = 0, open = 0, gone = 0, t = 0, was = '', roll = 0, hum = 0, seed = 1, warm = 0;
  const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }, pick = l => l[Math.floor(rnd() * l.length)];
  const WOOD = 0x7a5a48, SHEET = 0xf2ead8, LAMP = 0xffe9a8, WALLS = [0x8f86c8, 0x5f8fb8, 0xb87fa0, 0x6fa890, 0xc09a78], FLOORS = [[0x4a4080, 0x554a90], [0x2f5a78, 0x376a8a], [0x7a4a68, 0x8a5676], [0x3f6a5a, 0x4a7a68], [0x7a5e48, 0x8a6c54]];
  // What can stand in a room. None of it is solid. b(x, y, z, wide, tall, deep, color, glows)
  const KINDS = {
    bed(b, w) { b(-1.6, 0, -1.4, 2.2, 0.5, 3.6, WOOD); b(-1.6, 0.5, -1.4, 2.1, 0.35, 3.5, SHEET); b(-1.6, 0.85, -0.8, 2.15, 0.14, 2.3, w); b(-1.6, 0.85, -2.7, 1.4, 0.28, 0.7, 0xffffff); b(-1.6, 0, -3.1, 2.3, 1.7, 0.2, WOOD); },
    door(b, w) { for (const s of [-1, 1]) b(s * 1, 0, -2.4, 0.25, 3.6, 0.4, SHEET); b(0, 3.6, -2.4, 2.3, 0.25, 0.4, SHEET); b(-1.7, 0, -1.7, 0.14, 3.5, 1.7, w); b(-1.6, 1.6, -1.1, 0.2, 0.2, 0.2, 0xffc62b, 1); },
    wardrobe(b, w) { b(-2, 0, -2.6, 2.4, 3.8, 1.2, WOOD); b(-2, 0.3, -1.98, 0.06, 3.2, 0.06, 0x3a2a24); b(-1.75, 1.8, -1.96, 0.12, 0.3, 0.1, 0xffc62b); b(-2.4, 2.6, -1.97, 0.14, 0.14, 0.05, LAMP, 1); b(-2.05, 2.6, -1.97, 0.14, 0.14, 0.05, LAMP, 1); },
    stairs(b, w) { for (let k = 0; k < 8; k++) b(-2.4 + k * 0.12, k * 0.7, -1 - k * 0.62, 1.8, 0.24, 0.6, k & 1 ? w : SHEET); },
    lamps(b, w) { for (let k = 0; k < 4; k++) { const x = [-2.2, 2.1, -1.3, 2.6][k], z = [-2, -2.6, 1.8, 0.8][k], h = 1.6 + k * 0.7; b(x, 0, z, 0.12, h, 0.12, WOOD); b(x, h, z, 0.8, 0.7, 0.8, LAMP, 1); } },
    window(b, w) { b(-0.4, 1, -3, 3.4, 2.8, 0.14, 0x0c1030); for (const s of [-1, 0, 1]) b(-0.4 + s * 1.7, 0.9, -2.95, 0.18, 3, 0.24, SHEET); for (const y of [0.9, 3.8]) b(-0.4, y, -2.95, 3.6, 0.18, 0.24, SHEET); b(0.4, 2.8, -2.88, 0.7, 0.7, 0.06, 0xfff6d0, 1); },
    bath(b, w) { b(-1.8, 0.2, -1.6, 2, 1, 3.4, SHEET); b(-1.8, 1.21, -1.6, 1.6, 0.04, 3, 0x59b8d8, 1); b(-1.8, 1.2, -3.1, 0.16, 0.7, 0.16, 0xc8d0dc); },
    clock(b, w) { b(-2, 0, -2.4, 1.2, 4.4, 0.9, WOOD); b(-2, 3.1, -1.92, 0.9, 0.9, 0.06, SHEET, 1); b(-1.85, 3.5, -1.88, 0.4, 0.08, 0.04, 0x1a1626); b(-2, 3.5, -1.88, 0.08, 0.32, 0.04, 0x1a1626); }
  }, NAMES = Object.keys(KINDS);
  function lay() {
    seed = 1 + Math.floor(Math.random() * 2e9); L = []; let x = 0, y = 0, z = 0, h = 4; for (let i = 0; i < MANY; i++) { if (i) { const n = 3.2 + rnd() * 1.1, dx = (rnd() - 0.5) * 6; z -= h + n + 4 + rnd() * 2; x += dx; y += rnd() * 2.6 - 1.5; h = n; } L.push({ x, y, z, h, c: Math.floor(rnd() * 5), kind: i ? i === MANY - 1 ? 'end' : pick(NAMES) : 'bed', flip: i && rnd() < 0.5 ? -1 : 1, g: null }); }
  }
  const there = i => i <= open;
  const def = Levels.ready({ id: 'dream', name: 'Asleep', pal: 'Noir', pats: ['plain', 'plain', 'plain', 'plain', 'plain'], seed: 7, free: true, open: true, hall: true, clear: 1.6, sky: [0x1a1440, 0x3a2a68, 0x6a4a8a],
    build(K) { if (!L.length) lay(); K.way(0, 0, 0); L.forEach((o, i) => { if (there(i)) K.box(-(o.z + o.h), o.x - o.h, o.y - 1, -(o.z - o.h), o.x + o.h, o.y, HID); }); } });
  { const make = def.make; def.make = (K, all, z) => { const r = make(K, all, z); for (const l of [all.boxes, all.deco]) for (const b of l) b.hid = true; return r; }; }
  function mesh(l) {
    const P = [], C = [], c = new THREE.Color(); for (const [x, y, z, w, h, d, col, lit] of l) { const q = new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y + h / 2, z), N = q.attributes.normal, X = q.attributes.position; c.setHex(col); for (let i = 0; i < X.count; i++) { P.push(X.getX(i), X.getY(i), X.getZ(i)); const s = lit ? 1 : N.getY(i) > 0.5 ? 1 : N.getY(i) < -0.5 ? 0.45 : Math.abs(N.getX(i)) > 0.5 ? 0.62 : 0.8; C.push(c.r * s, c.g * s, c.b * s); } q.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return new THREE.Mesh(g, mat);
  }
  let mat = null;
  function furnish(o) {
    if (o.g) { G.remove(o.g); o.g.geometry.dispose(); } const l = [], F = FLOORS[o.c], w = WALLS[o.c], b = (x, y, z, W, H, D, c, lit) => l.push([x * o.flip, y, z, W, H, D, c, lit]), n = Math.round(o.h), u = o.h / n;
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) l.push([(i + 0.5) * u, -0.3, (j + 0.5) * u, u, 0.3, u, F[(i + j) & 1]]); l.push([0, -1, 0, o.h * 1.8, 0.7, o.h * 1.8, WOOD]); for (let k = 0; k < 4; k++) l.push([(k & 1 ? 1 : -1) * o.h * 0.6, -2.2 - k * 0.7, (k & 2 ? 1 : -1) * o.h * 0.5, 0.8, 1.2 + k * 0.7, 0.8, WOOD]);
    if (o.kind === 'end') { for (const s of [-1, 1]) l.push([s * 1.2, 0, -1.6, 0.4, 4.2, 0.5, SHEET]); l.push([0, 4.2, -1.6, 2.8, 0.4, 0.5, SHEET], [0, 0, -1.7, 2, 4.2, 0.1, 0xfff6d0, 1]); } else { KINDS[o.kind](b, w); if (o.wall !== false && o.kind !== 'window') l.push([-o.h * o.flip, 0, 0, 0.3, 3.4, o.h * 2, w], [-o.h * o.flip, 3.4, 0, 0.4, 0.2, o.h * 2, SHEET]); }
    o.g = mesh(l); o.g.position.set(o.x, o.y, o.z); o.g.visible = there(L.indexOf(o)); G.add(o.g);
  }
  function enter(a) { api = a; drop(); mat = mat || new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); G = new THREE.Group(); L.forEach(furnish); View.scene.add(G); t = here = gone = roll = warm = 0; was = ''; api.tip(''); }
  function drop() { if (!G) return; View.scene.remove(G); G.traverse(m => { if (m.geometry) m.geometry.dispose(); }); G = null; }
  function leave() { drop(); if (api) api.tip(''); api = null; }
  // Is this place in front of the eye? Generous, so that nothing is ever seen to change
  const seen = (o, p, k = 0.35) => { const Y = View.C.yaw, x = o.x - p.x, z = o.z - p.z, d = Math.hypot(x, z) || 1; return (-sin(Y) * x - Math.cos(Y) * z) / d > k || d < 9; };
  function step(dt) {
    if (!api || !G) return false; t += dt; const p = api.player.p, last = L[here]; if ((hum -= dt) < 0) { hum = 3.4; const f = [110, 98, 123, 82][Math.floor(t / 3.4) % 4]; for (const k of [1, 1.5, 2.02]) api.sound.tone(f * k, f * k * 0.995, 3.8, 0.028, 'sine'); }
    if (p.y < last.y - 13) { api.player.reset({ x: last.x, y: last.y + 0.05, z: last.z + 1 }); View.C.f.set(1e6, 0, 0); api.sound.tone(300, 90, 0.5, 0.06, 'sine'); return false; }
    L.forEach((o, i) => { if (i > here && there(i) && Math.abs(p.x - o.x) < o.h && Math.abs(p.z - o.z) < o.h && p.y > o.y - 0.3 && p.y < o.y + 2) { here = i; api.sound.tone(392 * 2 ** ((i % 5) * 2 / 12), 392 * 2 ** ((i % 5) * 2 / 12), 0.5, 0.05, 'triangle'); } });
    // Out of sight, the furniture changes its mind
    if (!api.calm() && (roll += dt) > 0.5) { roll = 0; const l = L.filter((o, i) => i && o.kind !== 'end' && there(i) && Math.abs(i - here) > 0 && Math.abs(i - here) < 6 && !seen(o, p, 0.1)); if (l.length) { const o = pick(l); o.kind = pick(NAMES); o.c = Math.floor(rnd() * 5); o.flip = rnd() < 0.5 ? -1 : 1; furnish(o); } }
    let tip = ''; if (here === open && open < MANY - 1) { const n = L[open + 1]; if (!seen(n, p, -0.2)) gone += dt; if (gone > 0.35) { gone = 0; const j = AWAY.findIndex(k => k > open); open = j < 0 ? MANY - 1 : AWAY[j]; World.load(def); L.forEach((o, i) => { o.g.visible = there(i); }); for (const [f, k] of [[261, 0], [392, 0.08], [523, 0.16]]) api.sound.tone(f, f, 0.7, 0.07, 'sine', k); } else tip = 'Look behind you, then turn back'; }
    const end = L[MANY - 1], doorway = here === MANY - 1 && Math.hypot(p.x - end.x, p.z - end.z + 1.6) < 1.5, bed = !here && Math.hypot(p.x + 1.6, p.z + 1.4) < 2.4; if (doorway && !warm) { warm = 1; wake(); return false; } if (bed && t > 1) tip = `<b>${api.key()}</b> wake up`; if (tip !== was) { was = tip; api.tip(tip); } return false;
  }
  function wake() { const first = !Feats.mine('hat', 'pillow'); if (first) Feats.won('hat', 'pillow'); else S.coins += 300; [0, 4, 7, 11, 16].forEach((k, i) => api.sound.tone(262 * 2 ** (k / 12), 262 * 2 ** (k / 12), 0.4, 0.08, 'triangle', i * 0.11)); A.out(first ? Wear.nameOf('hat', 'pillow') + '. It is in your wardrobe' : '300 coins'); }
  function go() { lay(); open = AWAY[0]; here = 0; A.enter(); }
  return { link: (s, a) => { S = s; A = a; }, def, START, enter, leave, step, go, use() { if (/wake/.test(was)) A.out(''); }, get inside() { return !!G; }, get rooms() { return L; }, get at() { return here; }, get open() { return open; }, held: false, cine: 0, duck: 0.4, busy: false };
})();
