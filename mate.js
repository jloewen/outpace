// Somebody else who lives in your house. Most days they are not there. They walk from room to room until you talk to them: then it turns out they thought the place was empty.
// They only ever come and go where you cannot see it
const Mate = (() => {
  const C = 0.6, SAY = ['I thought nobody was home', 'The door was open', 'This is not my house', 'I was just leaving', 'Please do not call anybody', 'How long have you been here?'], WALK = 2.3, RUN = 13;
  let me = null, map = null, wait = 8, st = '', t = 0, path = [], stay = 0, tick = 0, seen = true, line = '', lastLine = -1, look = null, sure = false;
  const at = (x, z) => { const i = Math.floor((x - map.x) / C), j = Math.floor((z - map.z) / C); return i < 0 || j < 0 || i >= map.w || j >= map.h ? -1 : j * map.w + i; }, mid = n => [map.x + (n % map.w + 0.5) * C, map.z + (Math.floor(n / map.w) + 0.5) * C];
  // Where there is room to walk, on the ground floor and in the yard
  function chart(kit) {
    const [x0, z0, x1, z1] = kit.yard, w = Math.ceil((x1 - x0) / C), h = Math.ceil((z1 - z0) / C), no = new Uint8Array(w * h), r = 0.36; map = { x: x0, z: z0, w, h, no, slots: kit.slots, solid: kit.draw.filter(q => q[7] !== 2 && !q[8]) };
    for (const q of kit.hard) { if (q[1] > 1.9 || q[4] < 0.4) continue; for (let j = Math.max(0, Math.ceil((q[2] - r - z0) / C - 0.5)); j < h && z0 + (j + 0.5) * C < q[5] + r; j++) for (let i = Math.max(0, Math.ceil((q[0] - r - x0) / C - 0.5)); i < w && x0 + (i + 0.5) * C < q[3] + r; i++) no[j * w + i] = 1; }
  }
  // Every place that can be walked to from here, and the way there
  function flood(from) { const { w, h, no } = map, back = new Int32Array(w * h).fill(-1), q = [from]; back[from] = from; for (let k = 0; k < q.length; k++) { const n = q[k], i = n % w, j = n / w | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b, m = J * w + I; if (I < 0 || J < 0 || I >= w || J >= h || no[m] || back[m] >= 0) continue; back[m] = n; q.push(m); } } return { back, q }; }
  const open = (a, b) => { const [x0, z0] = mid(a), [x1, z1] = mid(b), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.2); for (let k = 0; k <= n; k++) { const c = at(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n); if (c < 0 || map.no[c]) return false; } return true; };
  function route(f, to) { const l = [to]; while (f.back[l[0]] !== l[0]) l.unshift(f.back[l[0]]); const o = []; let a = 0; while (a < l.length - 1) { let b = Math.min(l.length - 1, a + 40); while (b > a + 1 && !open(l[a], l[b])) b--; o.push(mid(l[b])); a = b; } return o; }
  // Can you see somebody standing there? In the picture, and nothing solid in front of head, middle, sides or feet
  function sees(x, z) {
    const c = View.cam, o = c.position; let any = false; const sx = Math.cos(View.C.yaw) * 0.5, sz = -Math.sin(View.C.yaw) * 0.5;
    for (const [a, y] of [[0, 1.9], [0, 1], [0, 0.15], [1, 1.2], [-1, 1.2]]) { const X = x + a * sx, Z = z + a * sz, v = new THREE.Vector3(X, y, Z), n = v.clone().project(c), d = [X - o.x, y - o.y, Z - o.z]; if (n.z > 1 || Math.abs(n.x) > 1.15 || Math.abs(n.y) > 1.2) continue;
      if (!map.solid.some(q => { let lo = 0, hi = 1; for (let k = 0; k < 3; k++) { const s = k ? k === 1 ? o.y : o.z : o.x; if (Math.abs(d[k]) < 1e-6) { if (s < q[k] || s > q[k + 3]) return false; continue; } let u = (q[k] - s) / d[k], w = (q[k + 3] - s) / d[k]; if (u > w) [u, w] = [w, u]; lo = Math.max(lo, u); hi = Math.min(hi, w); if (lo > hi) return false; } return hi < 0.999 || lo < 0.98; })) { any = true; break; } }
    return any;
  }
  const inside = n => { const [x, z] = mid(n); const i = Home.roomIn({ x, y: 0.1, z }); return i >= 0 && !!map.slots[i]; };
  function come(p) {
    chart(Home.kit()); let s = at(p.x, p.z); if (s < 0 || map.no[s]) s = at(Home.START.x, Home.START.z); if (s < 0) return false; const l = flood(s).q.filter(inside); for (let k = 0; k < 14 && l.length; k++) { const n = l[Math.floor(Math.random() * l.length)], [x, z] = mid(n); if (Math.hypot(x - p.x, z - p.z) < 9 || sees(x, z)) continue;
      if (!me) { me = new Player(); me.who = { tint: 0x8a7a68, mate: true, look: look = Wear.clean({ hat: 'beanie', h1: 0x5a7ac8, h2: 0xf4ecdc }) }; } me.p = { x, y: 0, z }; me.v = { x: 0, y: 0, z: 0 }; me.ground = true; me.state = 'run'; me.act = null; st = 'idle'; t = 0; stay = 1; tick = 0; path = []; line = ''; wait = 70 + Math.random() * 80; return true; }
    return false;
  }
  function gone() { st = ''; path = []; line = ''; wait = 200 + Math.random() * 300; }
  function away(p) { const s = at(me.p.x, me.p.z); if (s < 0) return; const f = flood(s), l = f.q; let best = -1, bd = -1; for (let k = 0; k < 40; k++) { const n = l[Math.floor(Math.random() * l.length)], [x, z] = mid(n), d = Math.hypot(x - p.x, z - p.z) + (inside(n) ? 0 : 14) + Math.random() * 6; if (d > bd) { bd = d; best = n; } } if (best >= 0) path = route(f, best); }
  function step(dt, p, sound) {
    if (!st) { if ((wait -= dt) < 0) { wait = 60 + Math.random() * 120; if (sure || Math.random() < 0.3) { sure = !come(p) && sure; if (sure) wait = 2; } } return; }
    t += dt; wait -= dt; me.v = { x: 0, y: 0, z: 0 }; if ((tick -= dt) < 0) { tick = 0.15; seen = sees(me.p.x, me.p.z); if (!seen && (st === 'run' && t > 1.2 || st !== 'run' && st !== 'caught' && wait < 0)) return gone(); }
    if (st === 'caught') { const f = Math.atan2(p.x - me.p.x, p.z - me.p.z), h = Math.max(0, 1 - t * 4); me.p.y = Math.sin(Math.min(1, t * 4) * Math.PI) * 0.45; me.act = { lean: -10, bend: -6, La: 150, Lo: 30, Le: 30, Ra: 150, Ro: 30, Re: 30, Lh: 8, Lk: 10, Rh: -6, Rk: 8, nod: -8 + h }; me.face = f; if (t > 0.9) { me.p.y = 0; me.act = null; me.face = undefined; st = 'run'; t = 0; away(p); sound.hiss(700, 2600, 0.3, 0.2); } return; }
    if (!path.length) { if (st === 'run') return away(p); if ((stay -= dt) > 0) return; const s = at(me.p.x, me.p.z); if (s < 0) return; const f = flood(s), l = f.q.filter(inside); if (!l.length) return; path = route(f, l[Math.floor(Math.random() * l.length)]); stay = 1.5 + Math.random() * 5; st = 'walk'; return; }
    const [x, z] = path[0], dx = x - me.p.x, dz = z - me.p.z, d = Math.hypot(dx, dz), v = st === 'run' ? RUN : WALK; if (d < v * dt + 0.02) { me.p.x = x; me.p.z = z; path.shift(); } else { me.p.x += dx / d * v * dt; me.p.z += dz / d * v * dt; } if (d > 0.01) me.v = { x: dx / d * v, y: 0, z: dz / d * v };
    if (st === 'run' && Math.floor(t * 7) !== Math.floor((t - dt) * 7) && seen) sound.tone(130, 80, 0.05, 0.06, 'triangle');
  }
  const near = p => !!st && seen && st !== 'run' && st !== 'caught' && p.y < 2 && Math.hypot(p.x - me.p.x, p.z - me.p.z) < 2.6;
  function talk(sound) { st = 'caught'; t = 0; path = []; let n; do n = Math.floor(Math.random() * SAY.length); while (n === lastLine); line = SAY[lastLine = n]; sound.tone(520, 1040, 0.12, 0.12, 'square'); sound.tone(780, 390, 0.2, 0.07, 'square', 0.12); }
  return { step, near, talk, come, gone, sees, enter() { st = ''; line = ''; wait = Math.random() < 0.25 ? 1 + Math.random() * 5 : 90 + Math.random() * 200; sure = wait < 8; }, force(p) { return come(p); }, get sure() { return sure; }, get line() { return st === 'caught' || st === 'run' && t < 2.2 ? line : ''; }, get body() { return st ? me : null; }, get state() { return st; }, get path() { return path; } };
})();
