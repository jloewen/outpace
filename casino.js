// The Casino: a huge pale hall with one enormous, very colourful slot machine in it. You walk up, throw in a coin, jump for the lever and ride it down.
// What comes up is decided in shop.js the moment the coin goes in. Everything here is only the show, and it moves in steps like the runner does.
const Casino = (() => {
  const HID = 0x010203; // blocks in this colour are solid but never drawn: the machine's own model stands there instead
  const def = Levels.ready({ id: 'casino', name: 'Casino', pal: 'Blank', pats: ['tile', 'plain', 'plain', 'plain', 'plain'], seed: 7, free: true, open: true, hall: true, clear: 1.3,
    build(S) { // a = away from the start, b = right, h = up. The machine's front is the plane a = 0
      S.box(-260, -260, -4, 280, 260, 0, 'stone'); S.way(0, 0, 0);
      for (const s of [-1, 1]) { S.box(-1, s * 98 - 3, 0, 5, s * 98 + 3, 34, 'body'); S.box(-2, s * 98 - 4, 34, 6, s * 98 + 4, 36, 'white'); }
      for (let k = 0; k < 22; k++) { const g = (k + 0.5) / 22 * Math.PI * 2, r = 168 + (k * 7 % 3) * 22, a = Math.cos(g) * r, b = Math.sin(g) * r, h = 38 + (k * 5 % 7) * 13, w = 6 + (k % 3) * 2; S.box(a - w, b - w, 0, a + w, b + w, h, k & 1 ? 'body' : 'stone'); S.box(a - w - 1, b - w - 1, h, a + w + 1, b + w + 1, h + 2, 'white'); }
      for (const [a, b, w, h] of [[-90, -70, 9, 4], [-74, -84, 7, 9], [-58, -98, 7, 15], [-100, 74, 12, 6], [-80, 92, 8, 12]]) S.box(a - w, b - w, 0, a + w, b + w, h, 'alt'); S.ramp(-130, 0, -100, 12, 20, 34, 'top'); S.box(-100, 20, 0, -84, 34, 12, 'body'); // something to run about on
      S.box(0.1, -9.9, 0, 14, 9.9, 19, HID); S.box(0.8, -8.4, 19, 13, 8.4, 25, HID); S.box(-0.9, -10.9, 0, 14.6, 10.9, 0.6, HID); S.box(-4.4, -28.2, 0, 0.4, -12.6, 1, HID); Arcade.solid(S, HID);
    } });
  { const make = def.make; def.make = (K, all, z) => { const r = make(K, all, z); for (const b of all.boxes) if (b.col === HID) b.hid = true; return r; }; }
  const START = { x: 0, y: 0, z: 52 };

  // ---------- the model ----------
  const FACES = 12, R = 6, STEP = Math.PI * 2 / FACES, WHEEL = [-5.2, 0, 5.2], MID = 12, AXLE = -6.6, PIVOT = [11.6, 3.3, -1.6], ARM = 4.6;
  const PADS = [-15, -20.4, -25.8], ROWS = [MID + 3, MID, MID - 3]; // where prizes land; the three lines a triple pull plays, top to bottom
  // Which symbol is on each face of each wheel
  const ORDER = [[0, 3, 5, 1, 4, 2, 5, 0, 2, 3, 1, 4], [5, 1, 2, 0, 3, 4, 1, 5, 0, 4, 2, 3], [2, 5, 0, 4, 1, 3, 0, 2, 5, 1, 3, 4]], TINT = [0xc9b8ff, 0x7fe0a0, 0x6fe0ff, 0xd69bff, 0xffd23f];
  const G = new THREE.Group(), cube = new THREE.BoxGeometry(1, 1, 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = (x, y, z) => new THREE.Vector3(x, y, z), col = new THREE.Color(), up = V(0, 1, 0);
  let api = null, built = false, bulbs, wheels, arm, crown, coins, lamps, piles, prizes, rays, floorGlow, sparks, panel, panelTex, pg, note = '', noteT = 0;
  // Any number of plain blocks in one mesh: [x0, y0, z0, x1, y1, z1, colour]
  function blocks(L, m) { const P = [], N = [], K = []; for (const [a, b, c, d, e, f, h] of L) { const g = new THREE.BoxGeometry(d - a, e - b, f - c).toNonIndexed().translate((a + d) / 2, (b + e) / 2, (c + f) / 2); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); col.setHex(h); for (let k = 0; k < 36; k++) K.push(col.r, col.g, col.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = m.isMeshLambertMaterial; return o; }
  const canvasTex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.encoding = THREE.sRGBEncoding; return [t, c.getContext('2d')]; };
  const pixels = (g, art, x, y) => art.split('|').forEach((l, j) => [...l].forEach((q, i) => { if (Shop.INK[q]) { g.fillStyle = Shop.INK[q]; g.fillRect(x + i, y + j, 1, 1); } }));
  const paint = (g, strip) => strip.forEach((s, f) => { const y = (FACES - 1 - f) * 16; g.fillStyle = f & 1 ? '#f6f1e4' : '#fffaf0'; g.fillRect(0, y, 22, 16); g.fillStyle = '#d8cfe6'; g.fillRect(0, y, 22, 1); pixels(g, Shop.ART[Shop.SYM[s]], 6, y + 3); });
  function reel(n) {
    const [tex, g] = canvasTex(22, 16 * FACES), [fast, b] = canvasTex(22, 16 * FACES);
    paint(g, ORDER[n]);
    b.drawImage(g.canvas, 0, 0); b.globalAlpha = 0.24; for (let k = 1; k < 7; k++) b.drawImage(g.canvas, 0, k); // the same strip, smeared, for while it is quick
    const P = [], N = [], U = [], w = 2.2, at = t => [Math.sin(t) * R, Math.cos(t) * R]; for (let f = 0; f < FACES; f++) { const [y0, z0] = at((f - 0.5) * STEP), [y1, z1] = at((f + 0.5) * STEP), ny = Math.sin(f * STEP), nz = Math.cos(f * STEP), v0 = f / FACES, v1 = (f + 1) / FACES; for (const [x, t] of [[-w, 0], [w, 0], [w, 1], [-w, 0], [w, 1], [-w, 1]]) { P.push(x, t ? y1 : y0, t ? z1 : z0); N.push(0, ny, nz); U.push(x > 0 ? 1 : 0, t ? v1 : v0); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    const o = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: tex })); o.position.set(WHEEL[n], MID, AXLE); G.add(o); return { o, g, strip: ORDER[n], tex, fast, at: n * 2, from: 0, go: 0, v: 0, T: 0, b: 0, tick: 0, done: true, hop: 9 };
  }
  // Light on the floor and behind the machine: chunky rings and rays that change colour in steps
  const glowM = body => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 1 }, c: { value: new THREE.Color(0xffffff) }, own: { value: 0 } }, vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t,k,own;uniform vec3 c;varying vec2 q;vec3 rain(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}void main(){vec2 p=(floor(q*40.)+.5)/40.;float r=length(p),a=atan(p.y,p.x);' + body + '}' });
  function build() {
    built = true; const L = new THREE.MeshLambertMaterial({ vertexColors: true }), B = new THREE.MeshBasicMaterial({ vertexColors: true }), RED = 0xff4f6e, DEEP = 0xc7304f, NAVY = 0x1c2350, GOLD = 0xffc62b, PURPLE = 0x7a3ff0, TEAL = 0x18c8d8, PINK = 0xff7bd0;
    const box = [[-11, 0, -14.6, 11, 0.6, 0.9, GOLD], [-10.4, 0.6, -14.2, 10.4, 1.6, 0.4, NAVY], [-10, 1.6, -14, -7.6, 19, 0, RED], [7.6, 1.6, -14, 10, 19, 0, RED], [-7.6, 1.6, -14, 7.6, 8.1, 0, DEEP], [-7.6, 15.9, -14, 7.6, 19, 0, RED], [-7.6, 8.1, -14, 7.6, 15.9, -13, NAVY],
      [-10.4, 19, -14.2, 10.4, 19.8, 0.6, GOLD], [-8.4, 19.8, -13, 8.4, 25, -0.6, PURPLE], [-9, 25, -13.4, 9, 25.8, -0.2, GOLD], [-5, 25.8, -11, 5, 27, -2.4, TEAL], [-2.6, 27, -9.4, 2.6, 28, -4, PINK]];
    for (const x of [-7.8, 7.8]) box.push([x - 0.4, 7.7, 0, x + 0.4, 16.3, 0.7, GOLD]); for (const y of [7.7, 15.9]) box.push([-7.4, y, 0, 7.4, y + 0.5, 0.7, GOLD]); for (const x of [-2.6, 2.6]) box.push([x - 0.35, 8.2, -1.6, x + 0.35, 15.9, 0.4, NAVY]);
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) box.push([s > 0 ? 8.5 : -9.6, 2.4 + k * 2.8, 0, s > 0 ? 9.6 : -8.5, 4.4 + k * 2.8, 0.35, [TEAL, GOLD, PINK][k % 3]]); // coloured studs up both sides
    box.push([-4.6, 2.6, 0, 4.4, 6.8, 0.4, GOLD], [-7.4, 1.6, 0, -5.2, 6, 0.5, GOLD], [5.4, 2.2, 0, 7.4, 6.6, 0.5, GOLD], [5.9, 2.8, 0.5, 6.9, 5.6, 0.6, PURPLE], [6.25, 3.1, 0.6, 6.55, 5.3, 0.66, 0x0c1030], [-7, 2, 0.5, -5.6, 5.4, 0.56, 0x0c1030]);
    box.push([10, 1.8, -3.2, 11, 4.8, 0, NAVY], [11, 2.6, -2.3, 12.1, 4, -0.9, GOLD], [-28.2, 0, -0.4, -12.6, 0.3, 4.4, GOLD]); for (const x of PADS) box.push([x - 2, 0, 0, x + 2, 1, 4, NAVY]); G.add(blocks(box, L));
    // The pay lines, with little arrows either side of each. The outer two light up for a triple pull
    lamps = ROWS.map(y => { const o = blocks([[-8.9, y - 0.55, 0.7, -8, y + 0.55, 1, 0xffffff], [-8, y - 0.25, 0.7, -7.5, y + 0.25, 1, 0xffffff], [8, y - 0.55, 0.7, 8.9, y + 0.55, 1, 0xffffff], [7.5, y - 0.25, 0.7, 8, y + 0.25, 1, 0xffffff]], B.clone()); G.add(o); return o; });
    { const [t, g] = canvasTex(68, 20), LET = { C: '111,100,100,100,111', A: '111,101,111,101,101', S: '111,100,111,001,111', I: '111,010,010,010,111', N: '1001,1101,1011,1001,1001', O: '111,101,101,101,111' }; let x = 3; for (const [c, h] of [['C', '#ffd23f'], ['A', '#ff8a2a'], ['S', '#ff5a8a'], ['I', '#6fe0ff'], ['N', '#7fe0a0'], ['O', '#fff']]) { const r = LET[c].split(','); r.forEach((l, y) => [...l].forEach((q, i) => { if (q === '1') { g.fillStyle = '#2a0f66'; g.fillRect(x + i * 3 + 1, 3 + y * 3 + 1, 3, 3); g.fillStyle = h; g.fillRect(x + i * 3, 3 + y * 3, 3, 3); } })); x += r[0].length * 3 + (c === 'I' || c === 'N' ? 1 : 2) - (c === 'S' ? 1 : 0); }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 4.6), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5 })); m.position.set(0, 22.4, -0.45); G.add(m); }
    [panelTex, pg] = canvasTex(76, 32); panel = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 3.6), new THREE.MeshBasicMaterial({ map: panelTex })); panel.position.set(-0.1, 4.7, 0.46); G.add(panel);
    // Bulbs round the sign and the window
    const at = []; for (let x = -8; x <= 8; x += 1.6) at.push([x, 24.6, -0.4], [x, 20.2, -0.4]); for (const y of [21.3, 22.4, 23.5]) at.push([-8, y, -0.4], [8, y, -0.4]); for (let x = -9; x <= 9; x += 1.5) at.push([x, 19.4, 0.8], [x, 1.1, 0.6]); for (let x = -7; x <= 7; x += 1.4) at.push([x, 16.15, 0.9], [x, 7.95, 0.9]);
    at.sort((p, q) => Math.atan2(p[1] - 13, p[0]) - Math.atan2(q[1] - 13, q[0])); bulbs = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial(), at.length); at.forEach((p, n) => { bulbs.setMatrixAt(n, M.makeScale(0.5, 0.5, 0.5).setPosition(...p)); bulbs.setColorAt(n, col.setHex(0xffffff)); }); bulbs.frustumCulled = false; G.add(bulbs);
    wheels = [0, 1, 2].map(reel);
    // The lever: an arm that turns on its hub, with a big red ball to hang from
    arm = new THREE.Group(); arm.position.set(...PIVOT); arm.add(blocks([[-0.28, 0, -0.28, 0.28, ARM - 0.5, 0.28, 0xd8dcec], [-0.42, 0.5, -0.42, 0.42, 0.9, 0.42, GOLD], [-0.75, ARM - 0.45, -0.75, 0.75, ARM + 0.45, 0.75, RED], [-0.45, ARM - 0.75, -0.45, 0.45, ARM + 0.75, 0.45, RED], [-0.5, ARM + 0.1, 0.75, 0, ARM + 0.4, 0.8, 0xffd0d8]], L)); G.add(arm);
    // Coins, cut from the same pixel picture as the one on the wheels
    const dots = (s, d) => { const o = []; Shop.ART.coin.split('|').forEach((l, y) => [...l].forEach((q, x) => { if (q !== '.') o.push([(x - 5) * s, (4 - y) * s, -d, (x - 4) * s, (5 - y) * s, d, parseInt((q === 'w' ? '#ffffff' : Shop.INK[q]).slice(1).padEnd(6, 'f'), 16)]); })); return o; };
    crown = blocks(dots(0.46, 0.4), L); crown.position.set(0, 30.8, -6.6); G.add(crown); coins = [0, 1, 2].map(() => { const o = blocks(dots(0.1, 0.09), L); o.visible = false; G.add(o); return o; });
    // One coin on the piles for every pull you can afford, ten to a pile
    piles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.55, 0.17, 8), new THREE.MeshLambertMaterial(), 240); piles.castShadow = true; piles.frustumCulled = false; for (let n = 0; n < 240; n++) { const p = n / 10 | 0, h = n % 10; piles.setMatrixAt(n, M.makeRotationY(n * 1.7).setPosition(13.6 + (p % 6) * 1.3 + (n * 0.37 % 1 - 0.5) * 0.12, 0.09 + h * 0.18, 5.2 - (p / 6 | 0) * 1.3 + (n * 0.61 % 1 - 0.5) * 0.12)); piles.setColorAt(n, col.setHex(n & 1 ? 0xffd23f : 0xf0a820)); } G.add(piles);
    prizes = PADS.map(() => { const o = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })); o.visible = false; G.add(o); return o; });
    rays = new THREE.Mesh(new THREE.PlaneGeometry(74, 74), glowM('float s=step(.5,fract(a/6.2832*14.+t*.12));vec3 h=mix(rain(floor(a/6.2832*14.+t*.12)/14.+t*.05),c,own);float f=(1.-smoothstep(.25,1.,r))*(.2+.34*s)*k;f=floor(f*8.+.5)/8.;gl_FragColor=vec4(h*.75+.25,f);')); rays.position.set(0, 14, -14.8); rays.renderOrder = 1; G.add(rays);
    floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), glowM('float w=fract(r*4.-t*.35);vec3 h=mix(rain(floor(r*4.-t*.35)*.13+t*.05),c,own);float f=(1.-smoothstep(.2,1.,r))*(.4+.4*step(.5,w))*k;f=floor(f*8.+.5)/8.;gl_FragColor=vec4(h*.8+.2,f);')); floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.set(0, 0.08, -2); floorGlow.renderOrder = 1; G.add(floorGlow);
    sparks = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial(), 160); sparks.frustumCulled = false; for (let n = 0; n < 160; n++) { sparks.setMatrixAt(n, M.makeScale(0, 0, 0)); sparks.setColorAt(n, col); } G.add(sparks); Arcade.build({ G, L, B, blocks, canvasTex, pixels, tone, hiss, money, pip, bits: throwBits, pose: POSE, api: () => api, won: card }); G.visible = false; View.scene.add(G);
  }

  // ---------- the show ----------
  // act: what the runner is doing. '' = walking about, 'pull' = held by the machine. spin: the wheels are turning. cine: 0..1, how much of the view is the machine's
  let act = '', T = 0, spin = false, spinT = 0, stage = 0, tense = false, rows = [], hot = null, count = 1, loot = [], clock = 0, beat = 0, frame = 0, cine = 0, close = 0, hold = false, moved = false, from = null, shown = 0, flash = 0, hue = null, swing = 0.16, shake = 0, thump = 0, sit = 0, bits = [], purse = -1, near = false, idleT = 0; // rows: what each line shows, top to bottom. loot: what stands on the pads
  const LEVER = { p: V(17.5, 5.2, 15.5), a: V(8.4, 5.4, -0.5), fov: 60 }, SEAT = { p: V(2.6, 8.6, 27), a: V(0.6, 11, -2), fov: 62 }, camP = V(), camA = V(), ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
  const STAND = { x: 8.6, z: 5.4 }, HANG = 2.12, REACH = 0.52; // where the coin is thrown from; how far the feet hang below the ball
  const UP = 0.16, DOWN = 1.72, ball = g => [PIVOT[0], PIVOT[1] + Math.cos(g) * ARM, PIVOT[2] + Math.sin(g) * ARM];
  const POSE = { // the same way the runner's other poses are written, in view.js
    ready: { lean: 4, bend: 6, La: 20, Ra: -58, Ro: 26, Re: 70, Lh: 24, Lk: 16, Rh: -18, Rk: 14, nod: -14 }, toss: { lean: 14, bend: 10, La: -30, Lo: 30, Ra: 128, Ro: 14, Re: 8, Lh: 34, Lk: 26, Rh: -26, Rk: 10, nod: -16 },
    leap: { y: 0.9, lean: 8, bend: -8, La: 150, Lo: 12, Le: 14, Ra: 160, Ro: 12, Re: 8, Lh: 74, Lk: 92, Rh: -22, Rk: 20, nod: -20, sq: 1.12 }, grab: { y: 0.9, lean: -4, La: 172, Lo: 8, Le: 10, Ra: 172, Ro: 8, Re: 10, Lh: 40, Lk: 64, Rh: 22, Rk: 70, nod: -16 },
    haul: { y: 0.9, lean: -26, bend: 16, La: 150, Lo: 8, Le: 26, Ra: 150, Ro: 8, Re: 26, Lh: 78, Lk: 60, Rh: 60, Rk: 84, nod: 8 }, cheer: { lean: -6, bend: -10, La: 165, Lo: 26, Le: 12, Ra: 165, Ro: 26, Re: 12, Lh: 10, Lk: 14, Rh: -6, Rk: 10, nod: -20, sq: 1.05 } };
  const tone = (...a) => api.sound.tone(...a), hiss = (...a) => api.sound.hiss(...a), rate = () => Math.max(8, Math.min(24, api.S.fps)), can = (n = 1) => Feats.dev || api.S.coins >= Shop.COST * n, bare = () => { loot = []; prizes.forEach(o => { o.visible = false; }); };

  function write(a, b = '', c = '#ffd23f') { // the machine's own little screen
    pg.fillStyle = '#0c1030'; pg.fillRect(0, 0, 76, 32); pg.textAlign = 'center'; pg.textBaseline = 'middle'; const line = (s, y, f, k) => { pg.font = f + 'px VT323,monospace'; pg.fillStyle = k; pg.fillText(s, 38, y, 74); }; line(a, b ? 11 : 16, 19, c); if (b) line(b, 24, 13, '#9fd8ff');
    const d = pg.getImageData(0, 0, 76, 32), p = d.data; for (let n = 0; n < p.length; n += 4) { const on = p[n] + p[n + 1] + p[n + 2] > 230; if (!on) { p[n] = 12; p[n + 1] = 16; p[n + 2] = 48; } } pg.putImageData(d, 0, 0); panelTex.needsUpdate = true;
  }
  const $ = id => document.getElementById(id);
  let wasDev; function money(n) { if (n === purse && wasDev === Feats.dev) return; purse = n; wasDev = Feats.dev; $('purseN').textContent = Feats.dev ? 'Unlimited' : Shop.coins(n); piles.count = Feats.dev ? 240 : Math.min(240, Math.floor(n / Shop.COST)); }
  function pip() { const el = $('purse'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  function throwBits(n, x, y, z, colours, power) { for (let k = 0; k < n; k++) { const g = Math.random() * 6.283, s = (0.4 + Math.random()) * power; bits.push({ x, y, z, u: Math.cos(g) * s * 0.7, v: power * (0.7 + Math.random() * 0.9), w: Math.abs(Math.sin(g)) * s * 0.7 + 1, t: 0, life: 1.1 + Math.random() * 0.9, s: 0.22 + Math.random() * 0.3, c: colours[k % colours.length] }); } if (bits.length > 160) bits.splice(0, bits.length - 160); }

  // The card for a prize from one of the other games
  function card(r) { const el = $('won'); el.hidden = !r; if (!r) return; el.className = 'hud'; if (Array.isArray(r)) { const pay = r.reduce((n, w) => n + w.coins, 0); el.className = 'hud many'; el.innerHTML = r.filter(w => w.item).map(w => `<div><img alt="" src="${Shop.portrait(w.item, api.S.wear)}"><b>${w.item.name}</b><i class="t${w.item.tier}">${Feats.TIERS[w.item.tier].name}</i><span>${w.dup ? w.back + ' coins back' : Feats.dev ? 'Dev mode: not kept' : 'New'}</span></div>`).join('') + (pay ? `<span>and ${pay} coins</span>` : ''); return; } el.innerHTML = `<div><img alt="" src="${Shop.portrait(r.item, api.S.wear)}"><b>${r.item.name}</b><i class="t${r.item.tier}">${Feats.TIERS[r.item.tier].name}</i><span>${r.dup ? 'You had it already. ' + r.back + ' coins back' : Feats.dev ? 'Dev mode: not kept' : 'Walk into it to wear it'}</span></div>`; }

  function enter(a) {
    api = a; if (!built) build(); Arcade.enter(); G.visible = true; act = ''; spin = hold = near = false; cine = close = shake = 0; rows = []; count = 1; bare(); coins.forEach(o => { o.visible = false; }); bits = []; hue = null; flash = 0; swing = UP; purse = -1; money(api.S.coins); wheels.forEach((w, n) => { w.done = true; w.at = n * 2; w.hop = 9; w.o.rotation.x = w.at * STEP; w.o.material.map = w.tex; });
    write('CASINO', can() ? Shop.COST + ' a pull' : 'Finish levels for coins'); View.C.act = View.C.cine = null; $('won').hidden = true; tip(); clock = beat = 0; idleT = 0; draw();
    document.fonts?.load('19px VT323').then(() => { if (G.visible && !spin) write('CASINO', can() ? Shop.COST + ' a pull' : 'Finish levels for coins'); });
  }
  function leave() { if (!built || !G.visible) return; Arcade.enter(); G.visible = false; act = ''; spin = false; View.C.act = View.C.cine = null; $('hush').style.opacity = 0; $('won').hidden = true; api.tip(''); }

  function tip() { const other = act || spin ? null : Arcade.tip(); if (other !== null) { near = false; return api.tip(other); } const p = api.player.p, ok = Math.hypot(p.x - 4, p.z - 6) < 15 && p.y < 4; near = ok; api.tip(act || spin || hold ? '' : ok ? can() ? `<b>${api.key()}</b> one pull, ${Shop.COST} coins` + (can(3) ? `<br><b>${api.key3()}</b> triple pull, ${Shop.COST * 3} coins` : '') : `A pull costs ${Shop.COST} coins. Finish levels to earn more` : loot.some(l => !l.worn && Math.hypot(p.x - PADS[l.slot], p.z - 2) < 12) ? 'Walk into a prize to wear it' : ''); }

  // The coin goes in: everything is settled and saved here, so leaving halfway loses nothing
  function use(n = 1) {
    if (Arcade.busy) return void Arcade.use(n); if (act || spin) return; if (Arcade.near()) { bare(); return Arcade.use(n); } tip(); if (!near) return; if (!can(n)) { write(can() ? 'NEEDS ' + Shop.COST * n : 'NO COINS', can() ? 'coins' : 'Finish levels', '#ff8a72'); tone(170, 120, 0.12, 0.14, 'square'); tone(130, 90, 0.18, 0.14, 'square', 0.1); return; }
    const S = api.S; shown = S.coins; count = n; rows = Array.from({ length: n }, () => Shop.settle(S)); api.save(); act = 'pull'; T = 0; stage = 0; hue = null; flash = 0; hold = true; moved = false; $('won').hidden = true; bare(); from = { ...api.player.p }; coins.forEach(o => { o.visible = false; }); tip(); api.face(); hiss(700, 1500, 0.12, 0.12);
  }

  // The runner's part: a step to the slot, a throw, a leap to the ball, and down with it. t in seconds
  const BEATS = { stand: 0.16, toss: 0.3, clink: 0.52, grab: 0.72, low: 1.04, free: 1.22 };
  function pulling(dt) {
    const p = api.player, was = T; T += dt; const t = T, hit = k => was < BEATS[k] && t >= BEATS[k], C = View.C; let x, y = 0, z, pose, face = Math.PI;
    if (t < BEATS.stand) { const k = ease(0, BEATS.stand, t); x = lerp(from.x, STAND.x, k); z = lerp(from.z, STAND.z, k); y = lerp(from.y, 0, k); pose = POSE.ready; face = Math.atan2(5.8 - STAND.x, -STAND.z); }
    else if (t < BEATS.clink) { x = STAND.x; z = STAND.z; pose = t < BEATS.toss ? POSE.ready : POSE.toss; face = Math.atan2(6.4 - STAND.x, -STAND.z); }
    else { const [bx, by, bz] = ball(swing); if (t < BEATS.grab) { const k = (t - BEATS.clink) / (BEATS.grab - BEATS.clink); x = lerp(STAND.x, bx, k); z = lerp(STAND.z, bz + REACH, k); y = lerp(0, by - HANG, k) + Math.sin(k * Math.PI) * 1.1; pose = POSE.leap; } else { x = bx; z = bz + REACH; y = Math.max(0, by - HANG); pose = t < BEATS.grab + 0.08 ? POSE.grab : POSE.haul; } }
    if (hit('toss')) { coins.forEach((o, k) => { o.visible = k < count; }); money(Feats.dev ? shown : shown - Shop.COST * count); pip(); tone(880, 1500, 0.1, 0.09, 'square'); }
    if (hit('clink')) { coins.forEach(o => { o.visible = false; }); tone(1568, 1568, 0.09, 0.13, 'square'); tone(2093, 2093, 0.2, 0.11, 'square', 0.05); tone(300, 160, 0.06, 0.2, 'triangle', 0.02); throwBits(5, 6.4, 4.6, 1, [0xffd23f, 0xffffff], 4); write('GOOD LUCK', '', '#6fe0ff'); tone(240, 520, 0.14, 0.12, 'triangle', 0.02); }
    if (coins[0].visible) for (let q = 0; q < count; q++) { const coin = coins[q], k = Math.max(0, (frameT(t) - BEATS.toss) / (BEATS.clink - BEATS.toss) * (1 + q * 0.12) - q * 0.12); coin.position.set(lerp(STAND.x - 0.5, 6.4, k), lerp(2, 4.2, k) + Math.sin(Math.max(0, Math.min(1, k)) * Math.PI) * 1.5, lerp(STAND.z - 0.6, 0.6, k)); coin.rotation.set(frameT(t) * 22, 0.4, 0); }
    if (hit('grab')) { tone(190, 240, 0.08, 0.2, 'square'); hiss(1800, 900, 0.06, 0.2); }
    if (t >= BEATS.grab) { const k = ease(BEATS.grab + 0.03, BEATS.low, t), old = swing; swing = lerp(UP, DOWN, k * k * 0.4 + k * 0.6); if (Math.floor(old * 6) !== Math.floor(swing * 6)) { hiss(2600 - swing * 700, 1200, 0.025, 0.3); tone(330 - swing * 90, 220 - swing * 60, 0.04, 0.12, 'square'); } }
    if (hit('low')) { tone(120, 45, 0.22, 0.45); tone(90, 60, 0.16, 0.22, 'square'); hiss(900, 200, 0.12, 0.35); shake = 0.7; roll(); }
    p.p = { x, y, z }; p.v = { x: 0, y: 0, z: 0 }; p.ground = true; p.state = 'run'; C.act = { ...pose, face };
    if (t >= BEATS.free) { act = ''; C.act = null; p.reset({ x, y: 0, z: z + 0.4 }); p.dir = { x: -0.3, z: -1 }; }
  }
  const frameT = t => Math.floor(t * rate()) / rate();

  // Set the wheels going. Each is told where it must end, how long it has, and how long it takes to slow down
  function roll() {
    spin = true; spinT = 0; const e = rows[count >> 1].end, calm = api.calm(), rank = r => Shop.SYM.indexOf(r.end[0]); hot = calm ? null : rows.filter(r => r.end[0] === r.end[1] && rank(r) >= 2 && r.end[0] !== 'coin').sort((a, b) => rank(b) - rank(a))[0] || null; tense = !!hot; const times = calm ? [0.35, 0.55, 0.75] : [0.75, 1.15, tense ? 4.3 : 1.6];
    wheels.forEach((w, n) => { const b = tense && n === 2 ? 2.6 : 0.3, long = times[n] - 0.6 * b, s = Shop.SYM.indexOf(e[n]), stops = ORDER[n].map((q, f) => q === s ? f : -1).filter(f => f >= 0), want = w.at + long * (tense && n === 2 ? 11 : 15.5); let to = 1e9; for (const f of stops) for (let m = Math.floor(want / FACES) - 1; m <= want / FACES + 1; m++) { const q = f + m * FACES; if (q > w.at + 2 && Math.abs(q - want) < Math.abs(to - want)) to = q; }
      // A triple pull needs its own symbols above and below the middle line, so the strip is painted again while it is a blur
      const strip = [...ORDER[n]], f = ((to % FACES) + FACES) % FACES; if (count === 3) { strip[(f + 1) % FACES] = Shop.SYM.indexOf(rows[0].end[n]); strip[(f + FACES - 1) % FACES] = Shop.SYM.indexOf(rows[2].end[n]); } if (strip.join() !== w.strip.join()) { w.strip = strip; paint(w.g, strip); w.tex.needsUpdate = true; }
      Object.assign(w, { from: w.at, go: to - w.at, T: times[n], b, v: (to - w.at) / long, done: false, tick: Math.floor(w.at + 0.5), hop: 9 }); });
    tone(140, 420, 0.4, 0.14, 'sawtooth'); hiss(300, 2200, 0.45, 0.25); beat = 0; thump = 0;
  }
  const along = (w, t) => { const r = Math.max(0, w.T - t); return w.from + w.go - (r > w.b ? 0.4 * w.b * w.v + w.v * (r - w.b) : 0.4 * w.b * w.v * Math.pow(r / w.b, 2.5)); };

  function turning(dt) {
    spinT += dt; const f = frameT(spinT), at2 = wheels[1].T, S = api.sound;
    wheels.forEach((w, n) => {
      if (w.done) { w.hop += dt; return; } const t = spinT; w.at = along(w, t); const k = Math.floor(w.at + 0.5), slow = w.T - t < w.b * 0.95; if (k !== w.tick) { w.tick = k; if (n === 2 && tense && t > at2) { const u = Math.min(1, (w.T - t) / 3); tone(1100 - u * 500, 900 - u * 400, 0.035, 0.12, 'square'); hiss(3000, 1800, 0.02, 0.12); shake = Math.max(shake, 0.12 + 0.2 * (1 - u)); } else if (k % 2 === 0) tone(420 + n * 60, 380 + n * 60, 0.02, 0.045, 'square'); }
      w.o.material.map = slow ? w.tex : w.fast; w.shown = along(w, f);
      if (t >= w.T) { w.done = true; w.at = w.shown = w.from + w.go; w.hop = 0; w.o.material.map = w.tex; const same = n && rows.some(r => r.end[n] === r.end[n - 1] && (n < 2 || r.end[0] === r.end[1])); tone(200 + n * 60, 120, 0.1, 0.28, 'square'); tone(90, 42, 0.14, 0.4); hiss(1200, 400, 0.05, 0.25); shake = Math.max(shake, 0.35); if (same && n === 1) tone(660, 880, 0.18, 0.13, 'triangle', 0.05);
        if (n === 1 && tense) { hue = Shop.SYM.indexOf(hot.end[0]); stage = 1; write('ONE MORE...', '', '#' + TINT[hue].toString(16).padStart(6, '0')); tone(220, 880, 0.5, 0.12, 'sawtooth'); hiss(200, 2600, 0.6, 0.35); } if (n === 2) finish(); }
    });
    // Two good ones in a row: the hall goes quiet, the view creeps in on the last wheel, and a heartbeat gets quicker
    if (stage === 1) { const u = (spinT - at2) / (wheels[2].T - at2); if ((thump -= dt) <= 0) { thump = lerp(0.52, 0.17, u); tone(78, 40, 0.14, 0.5); tone(70, 38, 0.12, 0.35, 'sine', 0.11); tone(233 * 2 ** (u * 14 / 12), 233 * 2 ** (u * 14 / 12), 0.1, 0.05 + u * 0.05, 'square'); shake = Math.max(shake, 0.15 + u * 0.25); } }
  }

  // The last wheel has stopped
  function finish() {
    const wins = rows.filter(r => r.item), pay = rows.reduce((a, r) => a + r.coins, 0), back = rows.reduce((a, r) => a + r.back, 0), top = [...wins].sort((a, b) => b.item.tier - a.item.tier || a.dup - b.dup)[0], many = wins.length > 1; // the best prize sets the tune
    spin = false; const r = top || { coins: pay }, S = api.S, dev = Feats.dev; idleT = 0;
    const N = (n, d = 0.16, v = 0.13, type = 'square', w = 0) => { const f = 261.63 * 2 ** (n / 12); tone(f, f, d, v, type, w); }, run = (l, gap, d, v, type = 'square', w0 = 0) => l.forEach((n, i) => N(n, i === l.length - 1 ? d * 3 : d, v, type, w0 + i * gap));
    if (r.item) {
      const k = r.item.tier, c = [TINT[k], 0xffffff, 0xffd23f]; hue = k; flash = 1.2 + k * 0.7 + (wins.length - 1) * 0.6; shake = 0.4 + k * 0.35; throwBits(24 + k * 26, 0, MID, 1.5, k > 3 ? [0xff5a8a, 0xffd23f, 0x7fe0a0, 0x6fe0ff, 0xd69bff] : c, 7 + k * 2.2); if (many || pay) write(many ? wins.length + ' PRIZES!' : 'WINNER', pay + back ? '+' + (pay + back) + ' coins' : r.item.name, '#' + TINT[k].toString(16).padStart(6, '0')); else write(r.dup ? 'AGAIN!' : ['WINNER', 'NICE ONE', 'RARE!', 'EPIC!', 'LEGENDARY'][k], r.dup ? '+' + r.back + ' coins' : r.item.name, '#' + TINT[k].toString(16).padStart(6, '0'));
      // Every tier has its own tune, and each is longer and fuller than the one before
      if (r.dup) { run([7, 12, 9, 7], 0.08, 0.1, 0.1); for (let q = 0; q < 6; q++) tone(1400 + q * 60, 1800, 0.05, 0.06, 'square', 0.35 + q * 0.06); }
      else if (k === 0) { run([7, 12, 16], 0.08, 0.1, 0.12); N(0, 0.3, 0.12, 'triangle', 0.16); }
      else if (k === 1) { run([4, 7, 12, 16, 19], 0.075, 0.1, 0.12); N(0, 0.2, 0.16, 'triangle'); N(7, 0.4, 0.14, 'triangle', 0.3); }
      else if (k === 2) { run([0, 4, 7, 12, 16, 19, 24], 0.07, 0.1, 0.12); run([12, 16, 19, 24], 0.07, 0.12, 0.07, 'triangle', 0.55); for (const n of [0, 7, 12]) N(n - 12, 0.9, 0.13, 'triangle', 0.45); tone(60, 34, 0.5, 0.5); }
      else if (k === 3) { run([12, 12, 12, 16, 19, 16, 19, 24], 0.095, 0.11, 0.12); for (const [n, w] of [[-12, 0], [-5, 0.38], [0, 0.66]]) { N(n, 0.4, 0.2, 'triangle', w); N(n + 12, 0.35, 0.05, 'sawtooth', w); } for (let q = 0; q < 14; q++) N(24 + [0, 4, 7, 12][q % 4], 0.07, 0.045, 'square', 0.85 + q * 0.055); tone(58, 28, 0.9, 0.6); hiss(400, 5000, 0.8, 0.4); }
      else { run([12, 16, 19, 24, 19, 24, 28, 31], 0.11, 0.14, 0.12); run([24, 23, 24, 28, 31, 28, 31, 36], 0.13, 0.16, 0.11, 'square', 1); for (const [n, w] of [[-12, 0], [-7, 0.45], [-5, 0.9], [-12, 1.3], [-4, 1.6], [0, 2.05]]) { N(n, 0.5, 0.22, 'triangle', w); N(n + 12, 0.45, 0.05, 'sawtooth', w); N(n + 19, 0.45, 0.04, 'sawtooth', w); } for (let q = 0; q < 34; q++) N(24 + [0, 4, 7, 12, 16, 12, 7, 4][q % 8], 0.08, 0.04, 'square', 0.9 + q * 0.055); tone(62, 24, 1.6, 0.7); tone(48, 22, 1.4, 0.6, 'sine', 1.9); hiss(200, 6000, 1.6, 0.5); }
      if (pay) { throwBits(24, 0, MID, 1.5, [0xffd23f, 0xffe98a], 8); for (let q = 0; q < 10; q++) tone(1200 + (q * 7 % 5) * 170, 1500 + (q * 7 % 5) * 170, 0.06, 0.06, 'square', 0.5 + q * 0.055); }
      loot = wins.map((w, slot) => { const l = { item: w.item, slot, t: slot * -0.3, worn: false, ready: false }, m = prizes[slot].material; new THREE.TextureLoader().load(Shop.portrait(w.item, S.wear), t => { if (!loot.includes(l)) return t.dispose(); t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding; m.map?.dispose(); m.map = t; m.needsUpdate = true; l.ready = true; }); return l; });
      $('won').hidden = false; $('won').className = 'hud' + (many ? ' many' : ''); $('won').innerHTML = wins.map(w => `<div><img alt="" src="${Shop.portrait(w.item, S.wear)}"><b>${w.item.name}</b><i class="t${w.item.tier}">${Feats.TIERS[w.item.tier].name}</i><span>${w.dup ? (many ? '' : 'You had it already. ') + w.back + ' coins back' : dev ? 'Dev mode: not kept' : many ? 'New' : 'It waits by the machine. Walk into it to wear it'}</span></div>`).join('') + (pay ? `<span>and ${pay} coins</span>` : '');
    } else if (r.coins) {
      const many = r.coins > 100 ? 26 : 10; hue = 4; flash = r.coins > 100 ? 1.8 : 1; shake = r.coins > 100 ? 0.8 : 0.35; throwBits(many * 3, 0, MID, 1.5, [0xffd23f, 0xffe98a, 0xf0a820], r.coins > 100 ? 11 : 8); write('+' + r.coins, 'coins', '#ffd23f'); for (let q = 0; q < many; q++) { tone(1200 + (q * 7 % 5) * 170, 1500 + (q * 7 % 5) * 170, 0.06, 0.08, 'square', q * 0.055); tone(2400 + (q * 3 % 4) * 200, 2500, 0.03, 0.03, 'square', q * 0.055 + 0.02); } if (r.coins > 100) run([12, 16, 19, 24], 0.1, 0.12, 0.12); else run([12, 19], 0.1, 0.1, 0.1);
    } else if (tense) { hue = null; shake = 0.9; write('SO CLOSE', '', '#ff8a72'); tone(110, 38, 0.35, 0.55); hiss(900, 120, 0.35, 0.5); run([7, 6, 5, 4], 0.17, 0.2, 0.12, 'square', 0.18); tone(247, 150, 0.7, 0.1, 'triangle', 0.7); }
    else { write('NO WIN', can() ? 'Try again?' : 'Out of coins', '#9aa3b8'); run([4, 0], 0.11, 0.12, 0.09, 'triangle'); tone(160, 90, 0.16, 0.12, 'square', 0.02); }
    if (r.item || r.coins) { View.C.act = null; api.cheer = 0.9 + (r.item ? r.item.tier * 0.35 : 0); } else api.cheer = 0; stage = 2; money(dev ? shown : S.coins); if (pay || back) pip(); tip();
  }

  // Everything that moves by itself, drawn afresh only so many times a second
  function draw() {
    const t = clock; wheels.forEach((w, n) => { const hop = w.hop < 0.24 ? Math.sin(w.hop / 0.24 * Math.PI) * 0.16 : 0; w.o.rotation.x = ((w.done ? w.at : w.shown ?? w.at) + hop) * STEP; });
    arm.rotation.x = swing; crown.rotation.y = Math.floor(t * 6) * Math.PI / 12; crown.position.y = 30.8 + Math.round(Math.sin(t * 2) * 3) / 8;
    const n = bulbs.count, f = Math.floor(t * (spin ? 14 : 6)), WARM = 0xfff0a0, DARK = 0x6a3a50; for (let k = 0; k < n; k++) { let c; if (flash > 0) c = (k + f) % 2 ? hue === 4 ? [0xff5a8a, 0xffd23f, 0x7fe0a0, 0x6fe0ff, 0xd69bff][(k + f) % 5] : TINT[hue ?? 0] : 0xffffff; else if (stage === 1) c = (k + f) % 4 < 2 ? TINT[hue] : 0x2a2350; else if (spin) c = (k + f) % 3 ? WARM : 0xff5a8a; else c = (k - f % 400 + 400) % 4 ? WARM : DARK; bulbs.setColorAt(k, col.setHex(c)); } bulbs.instanceColor.needsUpdate = true;
    const own = stage === 1 || flash > 0 && hue !== 4 ? 1 : 0; for (const m of [rays, floorGlow]) { const u = m.material.uniforms; u.t.value = t * (flash > 0 ? 4 : stage === 1 ? 2.5 : 1); u.own.value = own; if (hue !== null) u.c.value.setHex(TINT[hue]); u.k.value = flash > 0 ? 1.9 : stage === 1 ? 1.5 : 1; }
    for (let k = 0; k < 160; k++) { const b = bits[k]; if (b) { const s = b.s * Math.max(0, 1 - Math.pow(b.t / b.life, 3)); sparks.setMatrixAt(k, M.makeScale(s, s, s).setPosition(b.x, b.y, b.z)); sparks.setColorAt(k, col.setHex(b.c)); } else sparks.setMatrixAt(k, M.makeScale(0, 0, 0)); } sparks.instanceMatrix.needsUpdate = sparks.instanceColor.needsUpdate = true;
    lamps.forEach((o, k) => { const r = rows[count === 3 ? k : 0], on = count === 3 || k === 1, won = on && !spin && !act && r && (r.item || r.coins); o.material.color.setHex(!on ? 0x3a3560 : won ? f % 2 ? 0xffffff : TINT[r.item ? r.item.tier : 4] : 0xffffff); });
    for (const l of loot) { const prize = prizes[l.slot], PX = PADS[l.slot]; prize.visible = l.ready && l.t >= 0 && !l.worn; if (!prize.visible) continue; const k = Math.min(1, l.t / 0.9), bob = k < 1 ? 0 : Math.round(Math.sin(t * 3) * 3) / 12; prize.position.set(lerp(-6.3, PX, k), lerp(4, 3.7, k) + Math.sin(k * Math.PI) * 5 + bob, lerp(1.5, 2, k)); prize.rotation.y = k < 1 ? k * 12.566 : Math.floor(Math.sin(t * 1.3) * 4) / 9; prize.scale.setScalar(0.4 + 0.6 * k); }
  }

  // Called every frame while the hall is open and the game is running. Returns true while the machine has hold of the runner
  function step(dt, walking) {
    clock += dt; const p = api.player; if (act === 'pull') pulling(dt); if (spin) turning(dt); if (act !== 'pull' && swing > UP) swing = Math.max(UP, swing - dt * 5.5);
    if (flash > 0) flash -= dt; for (const l of loot) { const a = l.t; l.t += dt; if (a < 0.9 && l.t >= 0.9) { tone(300, 180, 0.09, 0.14, 'square'); } }
    for (let k = bits.length - 1; k >= 0; k--) { const b = bits[k]; b.t += dt; if (b.t > b.life) { bits.splice(k, 1); continue; } b.v -= 26 * dt; b.x += b.u * dt; b.y += b.v * dt; b.z += b.w * dt; if (b.y < 0.15) { b.y = 0.15; b.v *= -0.45; } }
    if ((frame += dt) >= 1 / rate()) { frame %= 1 / rate(); draw(); if (api.cheer > 0 && !act) View.C.act = p.speed < 1 && p.ground ? { ...POSE.cheer, lift: Math.abs(Math.sin(clock * 9)) * 0.35, face: 0.25 } : null; else if (!act && View.C.act) View.C.act = null; } api.cheer = Math.max(0, (api.cheer || 0) - dt);
    // The view: a seat in front of the machine from the coin until the result has been seen, or until you walk off
    if (!walking) moved = true; if (hold && !act && moved && walking && stage !== 1) hold = false; if (hold && !act && !spin) { idleT += dt; if (idleT > (loot.length ? 2.8 + loot.length * 0.4 : 2.2)) hold = false; }
    cine += ((hold ? 1 : 0) - cine) * (1 - Math.exp(-dt * (hold ? 9 : 6))); const tight = stage === 1 ? 1 : 0; close = tight ? close + (1 - close) * (1 - Math.exp(-dt * 2.2)) : close * Math.exp(-dt * 11); shake *= Math.exp(-dt * 6);
    if (cine > 0.004) { const u = close, creep = tight ? Math.min(1, (spinT - wheels[1].T) / 3.1) : 0, j = api.calm() ? 0 : shake * 0.35; sit += ((act === 'pull' && T < BEATS.low - 0.04 ? 0 : 1) - sit) * (1 - Math.exp(-dt * 7)); camP.copy(LEVER.p).lerp(SEAT.p, sit).lerp(V(4.2, 11.2, 12.6 - creep * 3.4), u); camA.copy(LEVER.a).lerp(SEAT.a, sit).lerp(V(4.9, 12, -1), u); camP.x += Math.sin(clock * 83) * j; camP.y += Math.sin(clock * 97) * j; View.C.cine = { p: camP, a: camA, fov: lerp(SEAT.fov, 52 - creep * 8, u), k: api.calm() ? hold ? 1 : 0 : cine }; } else { View.C.cine = null; sit = 0; }
    { const o = (close * 0.85).toFixed(2), h = $('hush'); if (h.dataset.o !== o) { h.dataset.o = o; h.style.opacity = o; } }
    for (const l of loot) if (!l.worn && l.t > 1 && !act && Math.hypot(p.p.x - PADS[l.slot], p.p.z - 2) < 2.7 && p.p.y < 5) { const last = l.item; l.worn = true; prizes[l.slot].visible = false; if (Feats.dev || Feats.mine(last.kind, last.what)) { api.wear(last); api.say('Wearing it now', '#ffd23f'); } throwBits(16, PADS[l.slot], 2.5, 2, [TINT[last.tier], 0xffffff], 5); [0, 4, 7, 12].forEach((n, i) => tone(392 * 2 ** (n / 12), 392 * 2 ** (n / 12), 0.12, 0.1, 'square', i * 0.06)); if (loot.every(q => q.worn)) $('won').hidden = true; tip(); }
    if (!act && Arcade.tock(dt, walking)) return true; if (!act && !spin) { tipT -= dt; if (tipT <= 0) { tipT = 0.2; tip(); } } if (!act && p.p.y < -25) { p.reset(START); api.face(); }
    return act === 'pull';
  }
  let tipT = 0;
  return { def, START, enter, leave, step, use, get on() { return built && G.visible; }, get held() { return act === 'pull' || Arcade.busy; }, get busy() { return !!act || spin || Arcade.busy; }, get duck() { return stage === 1 ? 0.12 : spin ? 0.7 : 1; }, get tense() { return stage === 1; }, get cine() { return Math.max(cine, Arcade.seat); }, get spinT() { return spinT; }, get wheels() { return wheels; }, get result() { return rows[rows.length >> 1]; }, get rows() { return rows; }, get loot() { return loot; }, group: G, ORDER };
})();
