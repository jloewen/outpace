// The flood tower: a walled shaft that is built as you climb it, and water that comes up after you, slowly at first. How far up you are, how long you last and
// what you do on the way is the score. The number in its id decides every block, and the water goes by the clock alone, so a replay or a board can build the same one again.
const Flood = (() => {
  const VER = 1, H = 26, TALL = 24, STEPS = 5, UP = TALL / STEPS, FLOOR = -22, TURN = 1.15, SLOW = 0.5, WARM = 80, FROM = -40; let FAST = 1.9, last = null; const LEAD = 90; // the furthest it ever stays behind your highest point
  const is = id => /^flood-\d{1,6}$/.test(id || ''), fresh = () => 'flood-' + Math.floor(Math.random() * 1e6);
  const hash = (a, b, c) => { let h = Math.imul(a + 7, 374761393) ^ Math.imul(b + 13, 668265263) ^ Math.imul(c + 29, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // How high the water stands t seconds in: half speed at first, full speed after WARM seconds
  const water = t => FROM + FAST * (t < WARM ? SLOW * t + (1 - SLOW) * t * t / (2 * WARM) : (SLOW + 1) / 2 * WARM + t - WARM);
  // Where step q of the way up is. The way winds round the room, five steps to a storey, and never has a gap you cannot jump
  const spot = (seed, q) => { const g = q * TURN + (hash(seed, q, 1) - 0.5) * 0.3 + hash(seed, 0, 2) * 6.28, r = q ? 15.5 + hash(seed, q, 3) * 2 : 0; return { x: Math.cos(g) * r, z: Math.sin(g) * r, y: FLOOR + q * UP, g }; };
  function storey(K, c, seed, s) {
    const h = n => hash(seed, s, 100 + n), base = FLOOR + s * TALL, box = (x, y, z, w, t, d, m, o) => K.block(x - w / 2, y, z - d / 2, x + w / 2, y + t, z + d / 2, m, o), wind = (...a) => c.vols.push({ id: 7e8 + s * 8 + c.vols.length % 8, type: 'wind', lo: a.slice(0, 3), hi: a.slice(3, 6), v: [0, a[6], 0] });
    for (const k of [-1, 1]) { box(k * (H + 1.5), base - 2, 0, 3, TALL, H * 2 + 6, s % 2 ? 'body' : 'stone'); box(0, base - 2, k * (H + 1.5), H * 2, TALL, 3, s % 2 ? 'body' : 'stone'); }
    for (const k of [-1, 1]) { box(k * (H - 0.2), base - 0.6, 0, 0.4, 0.6, H * 2, 'accent', { deco: true }); box(0, base - 0.6, k * (H - 0.2), H * 2, 0.6, 0.4, 'accent', { deco: true }); }
    if (!s) box(0, FLOOR - 1.9, 0, H * 2, 1.9, H * 2, 'top');
    // The steps
    for (let i = 0; i < STEPS; i++) {
      const q = s * STEPS + i; if (!q) continue; const p = spot(seed, q), k = hash(seed, q, 4), a = 8.4 + hash(seed, q, 5) * 3, slab = (w, d, m) => { box(p.x, p.y - 1.4, p.z, w, 1.4, d, m); box(p.x, p.y - 2.2, p.z, w - 2, 0.8, d - 2, 'body', { deco: true }); };
      if (k < 0.12 && i < 3) { slab(a, a, 'alt'); box(p.x, p.y, p.z, 5, 0.6, 5, 'white'); box(p.x, p.y + 0.6, p.z, 4, 0.4, 4, 'up', { kind: 'pad', pow: Math.sqrt(52 * (13 + 4 * hash(seed, q, 6))) }); }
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
    const w = h(4), my = base + 1; if (w < 0.22) { for (const k of [-1, 1]) box(k * 5, my, 0, 2, TALL - 5, 9, 'accent'); box(0, my - 2.4, 0, 12, 1.4, 9, 'white'); }
    else if (w < 0.42) { box(0, my - 2, 0, 7, 1, 7, 'white'); box(0, my - 1, 0, 6, 0.4, 6, 'up', { kind: 'pad', pow: Math.sqrt(52 * (22 + 8 * h(5))) }); }
    else if (w < 0.6) { wind(-4, base, -4, 4, base + TALL - 3, 4, 26); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(x * 4.4, base, z * 4.4, 0.8, TALL - 4, 0.8, 'glow', { deco: true }); box(0, base - 1.4, 0, 9.6, 1, 9.6, 'white'); }
    else if (w < 0.78) { c.vols.push({ id: 7e8 + s * 8 + 7, type: 'hoop', x: 0, y: base + 8, z: 0, d: [0, 1, 0], rad: 4, tier: h(6) < 0.25 ? 3 : h(6) < 0.6 ? 2 : 1 }); box(0, base - 3, 0, 8, 1.2, 8, 'alt'); }
    else if (w < 0.9) { box(0, base, 0, 6, TALL - 7, 6, 'body'); box(0, base + TALL - 7, 0, 8, 1.2, 8, 'top'); }
    else box(0, base - 1.4, 0, 8, 1.4, 8, 'alt'); // there is always a stone in the middle, to get across from the ledge
    // The walls are not empty
    const v = h(7), wall = Math.floor(h(8) * 4), put = (a, y, w, t, d, m) => { const e = wall < 2 ? -1 : 1, q = e * (H - d / 2); wall % 2 ? K.block(q - d / 2, y, a - w / 2, q + d / 2, y + t, a + w / 2, m, { deco: true }) : K.block(a - w / 2, y, q - d / 2, a + w / 2, y + t, q + d / 2, m, { deco: true }); }, a0 = (h(9) - 0.5) * 22, y0 = base + 9;
    if (v < 0.35) { const r = 3 + h(10) * 3; put(a0, y0 - r * 0.6, r * 2, r * 1.2, 0.6, 'white'); put(a0, y0 - r, r * 1.3, r * 2, 0.5, 'white'); put(a0 + h(11) * 2 - 1, y0 - r * 0.45, r * 0.9, r * 0.9, 0.9, 'glow'); put(a0 + h(11) * 2 - 1, y0 - r * 0.2, r * 0.4, r * 0.4, 1.2, 'dark'); }
    else if (v < 0.55) { put(a0, y0 - 2, 14, 5, 0.4, 'dark'); for (let k = 0; k < 6; k++) { put(a0 - 5.8 + k * 2.3, y0 + 1.6 - k % 2 * 0.4, 1.9, 1.4 + k % 2 * 0.4, 1, 'white'); put(a0 - 5.8 + k * 2.3, y0 - 2, 1.9, 1.2 + k % 3 * 0.4, 1, 'white'); } }
    else if (v < 0.7) for (let k = 0; k < 4; k++) put(a0 + k * 1.7, y0 - 4, 1.3, 5 + [3, 4.6, 4, 2][k], 1.4, 'accent'), k || put(a0 + 2.5, y0 - 8, 7, 5, 1.6, 'accent');
    else if (v < 0.82) { put(a0, y0 - 6, 6, 11, 0.3, 'white'); put(a0, y0 - 5.4, 5, 9.8, 0.6, 'body'); put(a0 + 1.7, y0 - 1, 0.6, 0.6, 1, 'glow'); }
  }
  function get(id) {
    if (!is(id)) return null; if (last && last.id === id) return last; const seed = +id.slice(6);
    const d = { id, name: 'Flood tower', pal: PALETTES[seed % PALETTES.length].name, pats: ['tile', 'brick', 'voxel', 'plain', 'plain'], seed, flood: true, free: true, open: true, dry: true, clear: 0.7, air: 0.7,
      looks: n => PALETTES[(seed + Math.floor((n + 1) / 2) * 5) % PALETTES.length], // another set of colours every hundred metres or so
      lot(K, c, n) { storey(K, c, seed, n * 2); storey(K, c, seed, n * 2 + 1); },
      make(K, all, z) {
        const top = d.stop || 0, G = (kind, y, n) => ({ kind, tall: false, p: [0, y + 4, 0], stand: [0, y + 0.05, 0], near: false, n: [0, 1, 0], side: 200, up: 20, yaw: 0, route: n, dead: -1e9, zones: [[-H, -H, H, H]] }), route = []; for (let q = 0; q <= (top || 4) * STEPS; q++) { const p = spot(seed, q); route.push([p.x, p.y, p.z]); }
        const e = top ? FLOOR + top * TALL - 3 : 1e6; return { def: d, gates: [G('start', FLOOR, 0), G('finish', e, route.length - 1)], route, alts: [], lights: [], find: null, length: 0, laps: 1, one: route.length };
      } };
    return last = d;
  }

  // ---------- a run ----------
  let R = null, G = null, tex = null; const begin = d => { R = d && d.flood ? { points: 0, high: 0, t: 0, w: FROM, d } : null; if (G) G.visible = false; return R; };
  const metres = y => Math.max(0, Math.round(y - FLOOR)), score = () => R ? Math.floor(R.t * 10) + R.points : 0;
  function combo(level) { if (R) R.points += Math.round(10 * Math.max(1, level)); }
  // true once the water has you
  function step(t, p) { if (!R) return false; if (t < R.t - 0.5) { R.high = 0; R.w = FROM; } R.t = t; if (!p.rag) R.high = Math.max(R.high, metres(p.p.y)); R.w = Math.max(R.w, water(t), R.high + FLOOR - LEAD); while (World.course && World.course.def === R.d && World.course.top * 48 < p.p.y + 150) World.grow(); return p.p.y + 0.9 < R.w; }
  // The water: a flat sheet of moving squares, and what lives in it
  function draw(scene, t, y, p, still) {
    if (!G) {
      G = new THREE.Group(); const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(0x1c6fb0) }, h: { value: 0 } }, vertexShader: 'varying vec2 q;void main(){q=uv*52.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform float t,h;uniform vec3 c;varying vec2 q;float r(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5);}void main(){vec2 k=floor(q);float s=floor(t*6.)/6.,a=sin(k.x*.55+s*1.3)+sin(k.y*.7-s*1.1)+sin((k.x+k.y)*.3+s*.8),f=step(1.75,a),d=step(a,-1.6);vec3 o=mix(c,vec3(.93,.98,1.),f*.8);o=mix(o,c*.55,d);o+=.08*r(k+floor(s*2.));o=mix(o,vec3(.8,.12,.2),h*(.35+.3*f));gl_FragColor=vec4(o,.88);}' });
      const s = new THREE.Mesh(new THREE.PlaneGeometry(H * 2, H * 2), m); s.rotation.x = -Math.PI / 2; G.add(s); G.sheet = m; G.eyes = []; const b = (g, x, y, z, w, h, d, c) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c })); o.position.set(x, y, z); g.add(o); return o; };
      for (let k = 0; k < 5; k++) { const g = new THREE.Group(), r = 1.3 + k % 3 * 0.8; b(g, 0, 0, 0, r * 2, r * 1.5, r * 1.6, 0xf6f6fa); b(g, 0, 0, 0, r * 1.5, r * 2, r * 1.5, 0xf6f6fa); b(g, 0, 0, r * 0.85, r, r, 0.3, [0xc8413f, 0xffc62b, 0x3da0ff][k % 3]); b(g, 0, 0, r * 1.05, r * 0.45, r * 0.45, 0.3, 0x1a1626); G.add(g); G.eyes.push(g); }
      G.hands = []; for (let k = 0; k < 4; k++) { const g = new THREE.Group(); b(g, 0, -3, 0, 1.4, 6, 1.2, 0xe8a08a); b(g, 0, 0.8, 0, 2.4, 2, 1, 0xe8a08a); for (let f = 0; f < 4; f++) b(g, -0.9 + f * 0.6, 2.4, 0, 0.45, 1.6 + (f === 1 || f === 2 ? 0.5 : 0), 0.6, 0xe8a08a); G.add(g); G.hands.push(g); }
      scene.add(G);
    }
    G.visible = true; G.position.set(0, y, 0); const far = p.y - y, near = Math.max(0, 1 - far / 16), s = still ? 0 : Math.floor(t * 12) / 12; G.sheet.uniforms.t.value = s; G.sheet.uniforms.h.value = near;
    G.eyes.forEach((g, k) => { const a = k * 1.26 + s * 0.05, r = 8 + k * 3.3; g.position.set(Math.cos(a) * r, Math.sin(s * 1.2 + k) * 0.6, Math.sin(a) * r); g.lookAt(p.x, p.y, p.z); });
    G.hands.forEach((g, k) => { const a = k * 1.57 + 0.7, r = 13 + k * 2; g.position.set(Math.cos(a) * r, -3 + near * 4 + Math.sin(s * 2 + k * 2) * 0.8, Math.sin(a) * r); g.rotation.z = Math.sin(s * 1.6 + k) * 0.25; g.rotation.y = Math.atan2(p.x - g.position.x, p.z - g.position.z); });
  }
  const hide = () => { if (G) G.visible = false; };
  return { VER, is, get, fresh, water, spot, begin, step, combo, draw, hide, metres, score, FLOOR, TALL, get run() { return R; }, get fast() { return FAST; }, set fast(v) { FAST = v; } };
})();
