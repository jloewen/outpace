// The train. It crosses the sandbox every ten minutes or so: twelve cars the size of houses, on legs, 120 meters a second, with something alive at the front. It goes straight through whatever is there.
// Land on the roof standing up and it throws you off. Land crouching (hold slide), or already going its way, and it carries you; jump and you keep all of its speed
const Train = (() => {
  const V = 120, CARS = 12, LEN = 58, GAP = 4, W = 15, H = 15, FROM = 1500, STEP = LEN + GAP, ALL = CARS * STEP, C = 128, DECK = 48; // half as wide as it looks; meters
  let S = null, A = null, wait = 240 + Math.random() * 240, on = null, G = null, legs = null, cube, held = false, told = false, drawT = -1, stun = 0; const boxes = [];
  // One car has a hatch in its roof. It is open for a second or so, every six
  const HATCH = 8, HF = -HATCH * STEP - 40, HS = 8, open = () => { const u = (on.t || 0) % 6; return u < 1.7 ? Math.min(1, Math.min(u, 1.7 - u) * 6) : 0; }; let lid = null;
  const sin = Math.sin, cos = Math.cos, M = new THREE.Matrix4(), col = new THREE.Color();
  function link(s, a) { S = s; A = a; }
  // Lines run between the islands, over the roofs of one storey and under the floor of the next
  function call(p, ax = Math.random() < 0.5 ? 0 : 1, way = Math.random() < 0.5 ? 1 : -1) {
    const o = ax ? p.x : p.z, side = (Math.floor(o / C) + 0.5) * C, y = Math.floor((p.y - 12) / DECK + 0.5) * DECK + 20; // y = the underside of the cars
    on = { ax, way, side, y, u: (ax ? p.z : p.x) - way * FROM, end: (ax ? p.z : p.x) + way * FROM, v: V, leg: 0, lost: 0 }; held = told = false; boxes.length = 0;
    for (let n = 0; n < CARS; n++) boxes.push({ x: 0, y: y + H / 2, z: 0, A: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], h: ax ? [W, H / 2, LEN / 2] : [LEN / 2, H / 2, W], r: Math.hypot(W, H / 2, LEN / 2), id: 7e8 + n, train: n + 1, n, m: [0, 0, 0], go: [0, 0, 0], rel: true });
    put(0); World.roam = boxes; build(); A.sound('horn'); A.whisper(['Something is coming down the line', 'You hear legs. Many legs', 'It is never late'][Math.floor(Math.random() * 3)]);
  }
  function put(dt) { on.u += on.way * on.v * dt; for (const b of boxes) { const c = on.u - on.way * (b.n * STEP + LEN / 2), q = [b.x, b.z]; b.x = on.ax ? on.side : c; b.z = on.ax ? c : on.side; b.m = dt ? [b.x - q[0], 0, b.z - q[1]] : [0, 0, 0]; } }
  function gone() { on = null; boxes.length = 0; World.roam = null; if (G) G.visible = false; wait = 420 + Math.random() * 480; }
  // Every step of the movement, before the player moves
  function step(dt, pl) {
    if (!on) { wait -= dt; if (wait < 0 && S.train !== false && !(Dread.now && Dread.now.boxes)) call(pl.p); return; }
    // The end of the line: the horn, four seconds of slowing down, and then it stops dead. What stands on it does not
    { const left = (on.end - on.u) * on.way; if (!on.brake && left < 420) { on.brake = 1; A.sound('stop'); } if (on.brake === 1) { on.v = Math.max(78, on.v - 11 * dt); if (left < 24) { on.brake = 2; A.sound('halt'); const d = pl.ground && pl.deck && pl.deck.train; if (d && !pl.rag) { const v = pl.v; pl.deck = null; pl.ground = false; pl.slide = false; pl.jumped = true; pl.rising = false; pl.p.y += 0.3; v[on.ax ? 'z' : 'x'] = on.way * Math.max(V, on.v + 34); v[on.ax ? 'x' : 'z'] *= 0.4; v.y = 25; pl.shield = 3; pl.carry = Math.max(pl.carry || 0, V); held = false; A.tell('Thrown', true); stun = 2; } } } else if (on.brake === 2) on.v = Math.max(0, on.v - 330 * dt); }
    put(dt); stun -= dt; const p = pl.p, head = on.ax ? p.z : p.x, off = Math.abs((on.ax ? p.x : p.z) - on.side), into = (on.u - head) * on.way;
    if (!told && into > -520) { told = true; A.sound('near'); } if (on.v > 20 && into > -200 && into < ALL + 60 && off < 90) A.shake(Math.max(0, 1 - off / 90) * (deckOf(pl) ? 0.25 : 0.8));
    on.t = (on.t || 0) + dt; const deck = pl.ground && pl.deck && pl.deck.train; if (deck === HATCH + 1 && !pl.rag && pl.inp && pl.inp.slide && open() > 0.6 && Math.abs((head - on.u) * on.way - HF) < 2.6 && Math.abs((on.ax ? p.x : p.z) - on.side - HS) < 2.6) return A.inside(); if (deck && !pl.rag) { if (!held) { const v = pl.v, along = (on.ax ? v.z : v.x) * on.way; if (pl.inp && pl.inp.slide || along > -0.7 * on.v) { held = true; pl.setH(on.ax ? 0 : on.way, on.ax ? on.way : 0, Math.min(40, Math.max(14, along + on.v * 0.2))); A.tell('Hold on', true); } else { fling(pl, 0.85, 26); A.tell('It shook you off'); } } return; }
    if (held && !deck && !pl.ground) { held = false; A.tell('Thrown', true); } else if (!deck) held = false;
    if (!pl.rag && stun < 0 && on.v > 40 && into > -2 && into < ALL && off < W + 0.9 && p.y > on.y - 1.6 && p.y < on.y + H - 1.2 && (into % STEP) < LEN + 2) { fling(pl, 1.05, 34); A.tell('Hit by a train'); }
  }
  const deckOf = pl => pl.ground && pl.deck && pl.deck.train;
  function fling(pl, k, up) { stun = 1.5; pl.deck = null; pl.ground = false; pl.crash = pl.man = pl.hang = pl.rail = pl.trick = null; pl.chain = 0; pl.slide = false; const v = pl.v, s = on.way * on.v * k, off = Math.sign((on.ax ? pl.p.x : pl.p.z) - on.side) || 1; v.x = on.ax ? off * 14 : s; v.z = on.ax ? s : off * 14; v.y = up; pl.p.y += 0.6; pl.tumble(v); }

  // ---------- what it looks like. Built once along the way it runs, then moved as one piece; only the legs step, twelve times a second ----------
  function build() {
    if (G) { View.scene.remove(G); for (const m of G.children) if (m.dispose) m.dispose(); } G = new THREE.Group(); cube = cube || new THREE.BoxGeometry(1, 1, 1); const L = [], B = 0x2a2438, B2 = 0x43365c, R = 0xc8413f, GO = 0xffc62b, BO = 0xf2ead8, INK = 0x0d0a16; // f = forward from the nose, s = to the side, h = up from the underside
    const box = (f, s, h, df, ds, dh, c) => L.push([f, s, h, df, ds, dh, c]);
    for (let n = 0; n < CARS; n++) { const f = -n * STEP - LEN / 2, c = n % 3 === 1 ? 0x5a1f3a : n % 3 ? 0x1f3a4a : B; box(f, 0, H / 2, LEN, W * 2, H - 1, c); box(f, 0, H - 0.4, LEN, W * 2 - 1, 0.8, B2); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const lit = (k * 7 + n * 5) % 4; box(f - LEN / 2 + 6 + k * 7.6, s * W, 9.5, 4.4, 0.5, 4, lit ? GO : R); if (!lit) box(f - LEN / 2 + 6 + k * 7.6, s * (W + 0.2), 9.5, 1.4, 0.5, 2.6, INK); } for (let k = 0; k < 6; k++) box(f - LEN / 2 + 5 + k * 9.6, 0, H + 0.3, 1.2, W * 2 - 5, 0.6, BO); for (const s of [-1, 1]) box(f, s * (W + 0.2), 3.4, LEN, 0.5, 1.2, n % 2 ? R : GO); if (n < CARS - 1) box(f - LEN / 2 - GAP / 2, 0, 5, GAP + 2, 6, 5, R); }
    // The front: a mouth with nothing behind it, and more eyes than it needs
    box(1, 0, 6.5, 3, 25, 12.5, INK); box(2.4, 0, 0.6, 6, 31, 2.4, R); box(2.4, 0, 14.4, 6, 31, 2.4, R); for (const s of [-1, 1]) box(2, s * 14.4, 7.4, 5, 2.4, 13, R); for (let k = 0; k < 9; k++) { box(4.4, (k - 4) * 3, 3.4, 1.6, 1.9, 4 + k % 2 * 1.6, BO); box(4.4, (k - 4) * 3, 11.8, 1.6, 1.9, 4 + (k + 1) % 2 * 1.6, BO); } for (let k = 0; k < 5; k++) { box(1.5, (k - 2) * 6, 18.4 - Math.abs(k - 2), 4, 4.6, 4.6, BO); box(3.7, (k - 2) * 6, 18.2 - Math.abs(k - 2), 0.8, 2.4, 2.8, k % 2 ? 0x3da0ff : R); box(4.2, (k - 2) * 6, 18.2 - Math.abs(k - 2), 0.4, 1, 2, INK); }
    box(HF, HS, H + 0.12, 6.4, 6.4, 0.5, B); box(HF, HS, H + 0.16, 5.2, 5.2, 0.56, GO); { const [x, z] = on.ax ? [HS, on.way * HF] : [on.way * HF, HS]; lid = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: B2 })); lid.scale.set(5.4, 0.5, 5.4); lid.home = [x, z]; lid.position.set(x, H + 0.5, z); G.add(lid); }
    const at = (f, s) => on.ax ? [s, on.way * f] : [on.way * f, s], im = (l, mat) => { const m = new THREE.InstancedMesh(cube, mat, l.length); l.forEach((q, i) => { const [x, z] = at(q[0], q[1]), a = on.ax ? q[4] : q[3], b = on.ax ? q[3] : q[4]; M.makeScale(a, q[5], b).setPosition(x, q[2], z); m.setMatrixAt(i, M); m.setColorAt(i, col.setHex(q[6])); }); m.frustumCulled = false; G.add(m); return m; };
    im(L, View.block({})); legs = im(Array.from({ length: CARS * 16 }, (_, i) => [0, 0, 0, 1, 1, 1, i & 1 ? B2 : R]), View.block({})); legs.at = at; G.visible = true; View.scene.add(G); drawT = -1;
  }
  // late = how much of the last step the picture has not got to yet. The runner is drawn just as late, so the roof lies still under their feet
  const F = new THREE.Frustum(), ball = new THREE.Sphere();
  function draw(now, late = 0, dt = 0) {
    if (!G || !on) return; const u0 = on.u - on.way * on.v * late / 120; G.visible = true; G.position.set(on.ax ? on.side : u0, on.y, on.ax ? u0 : on.side);
    // Once it has stopped it waits until you have looked away from all of it for half a second
    if (on.brake === 2 && !on.v) { const c = View.cam; F.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); let seen = false; for (const b of boxes) { ball.center.set(b.x, b.y, b.z); const d = ball.center.distanceTo(c.position); if (d > View.C.far * 1.25) continue; for (let k = -2; k <= 2 && !seen; k++) { const e = k * LEN / 5; ball.center.set(b.x + (on.ax ? 0 : e), b.y, b.z + (on.ax ? e : 0)); ball.radius = 21; if (F.intersectsSphere(ball)) seen = true; } if (seen) break; } on.lost = seen ? 0 : on.lost + dt; if (on.lost > 0.5) return gone(); }
    on.leg += on.v / V * dt; const t = Math.floor(on.leg * 14) / 14; if (t === drawT) return; drawT = t; let i = 0; if (lid) { const u = open() * 5; lid.position.set(lid.home[0] + (on.ax ? u : 0), H + 0.5, lid.home[1] + (on.ax ? 0 : u)); }
    for (let n = 0; n < CARS; n++) for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const f0 = -n * STEP - 8 - k * 14, a = t * 17 + k * 1.7 + n + (s > 0 ? 3.1 : 0), f = 7 * sin(a), up = Math.max(0, cos(a)) * 5; for (const [df, ds, h, l] of [[f * 0.4, 3, -3 + up * 0.5, 9], [f, 5.5, -11 + up, 10]]) { const [x, z] = legs.at(f0 + df, s * (W + ds)); M.makeScale(2.4, l, 2.4).setPosition(x, h, z); legs.setMatrixAt(i++, M); } }
    legs.instanceMatrix.needsUpdate = true;
  }
  // The nearest carriage and how close it is, 0 to 1, for the small arrow
  // The part of it that is closest, for the marker on the screen
  function spot(p) { if (!on) return null; const b = boxes.reduce((a, q) => Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? q : a); return { spot, x: b.x, y: b.y, z: b.z, o: on }; }
  function near(p) { if (!on) return null; const b = boxes.reduce((a, q) => Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? q : a), d = Math.hypot(b.x - p.x, b.z - p.z); return d < 700 ? { x: b.x, z: b.z, k: 1 - d / 700 } : null; }
  return { link, step, draw, call, near, spot, gone: () => { if (on) gone(); }, get on() { return on; }, V, boxes };
})();
