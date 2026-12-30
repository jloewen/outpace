// The one behind the wall at the far end of the Casino. He plays a game with you, and he knows it. The rules are real, there are nine of them, one counts at a time, and nobody tells you when that changes.
// It is a game like the others in tables.js, which hands its parts over as H
const Him = (H, S) => {
  const X = -16.55, Z = 29.6, TOP = 1.6, C = 0.45, N = 5, NEED = 3, BODY = 0x1c2350, DEEP = 0x2c3670, SKIN = 0x34408c, TIPS = 0x4a58b4, V = (x, y, z) => new THREE.Vector3(x, y, z), ease = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, any = H.any, mix = (a, b, u) => a + (b - a) * u;
  const spot = c => [X + (Math.floor(c / N) - 2) * C, Z + (c % N - 2) * C]; // rows run away from you
  // ---------- the rules. a = 25 squares, 0 = empty, 1 to 5 = your pieces, 6 to 10 = his ----------
  const own = v => v > 5 ? 1 : 0, kind = v => (v - 1) % 5, side4 = c => { const r = Math.floor(c / N), q = c % N, l = []; if (r) l.push(c - N); if (r < N - 1) l.push(c + N); if (q) l.push(c - 1); if (q < N - 1) l.push(c + 1); return l; };
  const each = (a, s, f) => { let n = 0; for (let c = 0; c < 25; c++) if (a[c] && own(a[c]) === s) n += f(c, kind(a[c])); return n; };
  const RULES = [
    (a, s) => each(a, s, c => side4(c).length < 4 ? 1 : 0), // on the edge
    (a, s) => each(a, s, (c, k) => side4(c).filter(d => a[d] && own(a[d]) !== s && kind(a[d]) !== k).length), // next to a stranger
    (a, s) => -each(a, s, () => 1), // the fewest
    (a, s) => each(a, s, (c, k) => { if (k) return 0; let n = 0; for (const d of [1, -1, N, -N]) for (let e = c, q = 0; q < N; q++) { const f = e + d; if (f < 0 || f > 24 || Math.abs(d) === 1 && Math.floor(f / N) !== Math.floor(e / N)) break; e = f; if (a[e]) { if (own(a[e]) !== s) n += 2; break; } } return n; }), // an eye that sees one of theirs
    (a, s) => each(a, s, c => c % 6 === 0 || c % 4 === 0 && c && c < 24 ? 1 : 0), // on a diagonal
    (a, s) => each(a, s, c => { const m = Math.floor(c / N) * N + N - 1 - c % N; return m !== c && a[m] && own(a[m]) === s ? 1 : 0; }), // with its reflection in place
    (a, s) => { const k = new Set(); each(a, s, (c, q) => { k.add(q); return 0; }); return k.size; }, // the most kinds
    (a, s) => each(a, s, c => side4(c).some(d => a[d]) ? 0 : 1), // alone
    (a, s) => each(a, s, (c, k) => (c + 1) * (k + 2) % 3 === 0 ? 1 : 0)]; // the numbers agree
  const lead = (a, r) => RULES[r](a, 0) - RULES[r](a, 1); // above 0: you
  // ---------- the moves. The same ones for both. a can hold numbers or pieces: mk makes one ----------
  function act(a, m, mk) {
    const b = a.slice(); if (m.k === 'put') b[m.c] = mk(m.n, m.s); else if (m.k === 'move') { b[m.b] = a[m.a]; b[m.a] = 0; } else if (m.k === 'swap') { b[m.a] = a[m.b]; b[m.b] = a[m.a]; } else if (m.k === 'take') b[m.a] = 0; else if (m.k === 'keep') b[m.a] = mk(m.n, m.s);
    else if (m.k === 'turn') for (let c = 0; c < 25; c++) b[c % N * N + N - 1 - Math.floor(c / N)] = a[c]; else if (m.k === 'push') for (let q = 0; q < N; q++) b[m.r * N + (q + 1) % N] = a[m.r * N + q]; return b;
  }
  const num = (n, s) => 1 + n + s * 5;
  function moves(a, s) {
    const l = [{ k: 'turn', s }, { k: 'none', s }], mine = [], his = [], free = []; a.forEach((v, c) => (v ? own(v) === s ? mine : his : free).push(c)); for (let r = 0; r < N; r++) if (a.slice(r * N, r * N + N).some(Boolean)) l.push({ k: 'push', r, s });
    for (const c of free) { for (let n = 0; n < 5; n++) l.push({ k: 'put', c, n, s }); for (const q of mine) l.push({ k: 'move', a: q, b: c, s }); } for (const q of his) { l.push({ k: 'take', a: q, s }, { k: 'keep', a: q, n: kind(a[q]), s }); for (const w of mine) l.push({ k: 'swap', a: w, b: q, s }); } return l;
  }
  // Four things you may do, no two of a sort
  function four(a) { const by = {}; for (const m of moves(a, 0)) (by[m.k] = by[m.k] || []).push(m); const ks = Object.keys(by).filter(k => k !== 'none' || any(3) === 0), o = []; while (o.length < 4 && ks.length) { const k = ks.splice(any(ks.length), 1)[0]; o.push(by[k][any(by[k].length)]); } return o; }
  // He tries everything, knows which rule counts, and what you might answer. Now and then he looks away
  let slip = 0.46; function best(a, r, last) {
    const l = moves(a, 1); if (Math.random() < slip) return l[any(l.length)]; let b = null, bs = 1e9; for (const m of l) { const q = act(a, m, num); let s = lead(q, r) + Math.random() * 0.2; if (!last) { let w = 0; for (let k = 0; k < 4; k++) w += Math.max(...four(q).map(z => lead(act(q, z, num), r))); s = s * 0.5 + w / 8; } if (s < bs) { bs = s; b = m; } } return b;
  }
  const begin = () => { const a = Array(25).fill(0), l = [...a.keys()]; for (let k = 0; k < 6; k++) a[l.splice(any(l.length), 1)[0]] = num(any(5), k & 1); return a; }, other = r => { let q; do q = any(RULES.length); while (q === r); return q; }, spell = () => 2 + any(2);
  // A whole game without a picture, for testing: does somebody who guesses ever win?
  function dry(pick = q => any(q.length), s = slip) { slip = s; let a = begin(), r = other(-1), left = spell(), w = [0, 0]; for (let n = 0; n < 99 && Math.max(...w) < NEED; n++) { const q = four(a); a = act(a, q[pick(q, a, r)], num); a = act(a, best(a, r, left === 1), num); if (--left === 0) { const d = lead(a, r); if (d) w[d > 0 ? 0 : 1]++; r = other(r); left = spell(); } } return w[0] >= NEED; }

  // ---------- what you see ----------
  const NAME = ['Eye', 'Tooth', 'Key', 'House', 'Man'], COL = [[0xf4ecdc, 0xc9b48a], [0x4a6ae0, 0x24307a]], b = (x, y, z, w, h, d, c, g) => [x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, c, g];
  const SHAPE = [(p, q) => [b(0, 0, 0, 0.12, 0.08, 0.12, q), b(0, 0.08, 0, 0.26, 0.24, 0.3, p, 0.35), b(-0.12, 0.13, 0, 0.06, 0.14, 0.14, 0x15101f)],
    (p, q) => [b(0, 0.14, 0, 0.26, 0.2, 0.28, p, 0.35), b(0, 0, -0.09, 0.2, 0.14, 0.09, p, 0.35), b(0, 0, 0.09, 0.2, 0.14, 0.09, p, 0.35), b(0, 0.32, 0, 0.18, 0.03, 0.2, q)],
    (p, q) => [b(0, 0, 0, 0.24, 0.05, 0.24, q), b(0, 0.05, 0, 0.07, 0.26, 0.07, p, 0.35), b(0, 0.31, 0, 0.09, 0.2, 0.22, p, 0.35), b(-0.03, 0.37, 0, 0.09, 0.08, 0.09, 0x15101f), b(0, 0.1, 0.07, 0.07, 0.05, 0.1, p, 0.35)],
    (p, q) => [b(0, 0, 0, 0.26, 0.2, 0.28, p, 0.35), b(0, 0.2, 0, 0.3, 0.07, 0.34, q, 0.3), b(0, 0.27, 0, 0.26, 0.06, 0.2, q, 0.3), b(0, 0.33, 0, 0.22, 0.05, 0.08, q, 0.3), b(-0.12, 0, 0, 0.05, 0.12, 0.08, 0x15101f)],
    (p, q) => [b(0, 0, -0.05, 0.08, 0.14, 0.06, p, 0.35), b(0, 0, 0.05, 0.08, 0.14, 0.06, p, 0.35), b(0, 0.14, 0, 0.12, 0.17, 0.18, q, 0.3), b(0, 0.31, 0, 0.15, 0.15, 0.16, p, 0.35)]];
  let K = null, G = null, small = null, board = null, lights = [], marks = [], pegs = [], head = null, face = {}, hands = [], arms = [], made = {}, t = 0, up = 0, want = 0;
  let a = [], P = [], rule = 0, left = 0, won = [0, 0], on = false, over = false, sunk = 0, mood = '', moodT = 0, look = [X, 1, Z], blink = 2, job = null, gone = [], count = 0, reach = 0, tilt = 0;
  const mesh = l => K.blocks(l), cube = (w, h, d, c, g = 0) => mesh([b(0, -h / 2, 0, w, h, d, c, g)]);
  function piece(n, s) { const k = n + ' ' + s; if (!made[k]) made[k] = mesh(SHAPE[n](...COL[s])); const m = made[k].clone(); board.add(m); return { m, n, s, x: 0, z: 0, y: 0, r: s ? Math.PI : 0 }; }
  // A hand: a palm, four fingers and a thumb, all with a knuckle. bend = how far each is closed
  function hand(q) {
    const g = new THREE.Group(), F = []; g.add(cube(0.8, 0.34, 1.24, SKIN)); const finger = (x, z, l, wide) => { const k = new THREE.Group(), e = new THREE.Group(), p1 = mesh([[-l, -0.14, -wide / 2, 0.04, 0.14, wide / 2, SKIN]]), p2 = mesh([[-l * 0.8, -0.12, -wide / 2 + 0.02, 0.05, 0.12, wide / 2 - 0.02, TIPS], [-l * 0.82, 0.0, -wide / 2 + 0.05, -l * 0.5, 0.135, wide / 2 - 0.05, 0xb8c4f4]]); k.position.set(x, 0, z); e.position.x = -l; e.add(p2); k.add(p1, e); g.add(k); F.push({ k, e }); };
    for (let i = 0; i < 4; i++) finger(-0.38, -0.47 + i * 0.315, i === 0 || i === 3 ? 0.42 : 0.5, 0.26); finger(-0.05, -q * 0.7, 0.42, 0.28); G.add(g); return { g, F, q, p: V(0, 0, 0), bend: [1, 1, 1, 1, 0.6], home: V(-12.75, 5.0, Z + q * 2.65), tall: 0 };
  }
  function build() {
    K = H.K(); G = K.G; const wood = 0x6e4430; small = mesh(S()); G.add(small); board = new THREE.Group(); board.position.set(X, TOP, Z); G.add(board); const tiles = [b(0, -0.75, 0, 1.1, 0.67, 1.1, 0x4a2c20), b(0, -0.09, 0, C * 5 + 0.3, 0.08, C * 5 + 0.3, wood), b(0, -0.02, 0, C * 5 + 0.1, 0.02, C * 5 + 0.1, 0x15101f)]; for (let c = 0; c < 25; c++) { const [x, z] = spot(c); tiles.push(b(x - X, 0, z - Z, C - 0.05, 0.03, C - 0.05, c & 1 ? 0x5a1f34 : 0x9a7a50, 0.12)); } board.add(mesh(tiles));
    for (let c = 0; c < 25; c++) { const [x, z] = spot(c), m = mesh([b(x - X, 0.03, z - Z - C / 2 + 0.05, C - 0.04, 0.03, 0.05, 0x6fe0ff, 1.2), b(x - X, 0.03, z - Z + C / 2 - 0.05, C - 0.04, 0.03, 0.05, 0x6fe0ff, 1.2), b(x - X - C / 2 + 0.05, 0.03, z - Z, 0.05, 0.03, C - 0.04, 0x6fe0ff, 1.2), b(x - X + C / 2 - 0.05, 0.03, z - Z, 0.05, 0.03, C - 0.04, 0x6fe0ff, 1.2)]); m.visible = false; board.add(m); lights.push(m); }
    for (const s of [0, 1]) for (let k = 0; k < NEED; k++) { const x = s ? 1.38 : -1.38, z = (k - 1) * 0.36; board.add(mesh([b(x, -0.08, z, 0.2, 0.05, 0.2, 0x15101f)])); const m = mesh([b(x, -0.03, z, 0.13, 0.24, 0.13, COL[s][0], 0.9), b(x, 0.21, z, 0.06, 0.09, 0.06, 0xffb03d, 1.5)]); m.visible = false; board.add(m); marks.push({ m, s, k }); }
    board.visible = false; head = new THREE.Group(); G.add(head); head.add(mesh([[-1.85, 0, -1.9, 1.85, 3.3, 1.9, BODY], [-1.2, 3.3, -1.3, 1.4, 3.5, 1.3, BODY], [2.3, -4, -2.6, 4, 1.2, 2.6, BODY], [-1.88, 2.5, -1.5, -1.8, 2.62, -0.3, DEEP], [-1.88, 2.5, 0.3, -1.8, 2.62, 1.5, DEEP]]));
    face.eye = [-1, 1].map(q => { const m = mesh([[-0.08, -0.55, -0.42, 0.06, 0.55, 0.42, 0xfffaf0, 1.3]]); m.position.set(-1.87, 1.5, q * 0.9); head.add(m); const p = mesh([[-0.06, -0.22, -0.2, 0.05, 0.22, 0.2, 0x15101f]]); p.position.set(-1.95, 1.4, q * 0.9); head.add(p); return { m, p, q }; });
    face.teeth = mesh([[-1.93, 0.28, -0.9, -1.8, 0.72, 0.9, 0x0a0812], ...Array.from({ length: 7 }, (_, k) => [-1.98, 0.32 + (k & 1) * 0.06, -0.82 + k * 0.24, -1.85, 0.68, -0.62 + k * 0.24, 0xf4ecdc, 0.7])]); face.teeth.visible = false; head.add(face.teeth);
    hands = [hand(-1), hand(1)]; for (const h of hands) { h.p.copy(h.home); const l = [0, 1].map(() => { const m = mesh([[-0.24, -0.24, -0.5, 0.24, 0.24, 0.5, BODY]]); G.add(m); return m; }), e = cube(0.6, 0.6, 0.6, DEEP); G.add(e); arms.push({ l, e }); } clear();
  }
  function clear() { for (const p of [...P, ...gone]) if (p) board.remove(p.m || p.p.m); a = Array(25).fill(0); P = Array(25).fill(null); gone = []; on = over = false; want = 0; up = 0; won = [0, 0]; sunk = 0; mood = ''; job = null; reach = 0; for (const h of hands) { h.p.copy(h.home); } }

  // ---------- his body, every frame the game shows ----------
  // Where the wrist has to be for the finger and thumb to meet at a point
  const grip = (x, y, z, q) => V(x + 0.86, y + 0.74, z + q * 0.3);
  // job: he reaches for something. from, to = places on the table, or null = over the wall. held = the piece in his fingers
  function handJob(dt) {
    for (const h of hands) { let to = h.home, bend = [1, 1, 1, 1, 0.7], flat = 0; if (job && job.h === h) {
      const J = job, u = J.t / J.T; J.t += dt; const far = [-12.9, 3.1, h.home.z - h.q * 0.8], A0 = J.from || far, B0 = J.to || far, lift = 1.15; let p, y = 0.32, close = 1; // six steps: out, down, close, across, down, back
      const at = (q, d) => grip(q[0], q[1] + y + d, q[2], h.q); if (u < 0.28) p = h.home.clone().lerp(at(A0, lift), ease(u / 0.28)); else if (u < 0.4) p = at(A0, lift * (1 - ease((u - 0.28) / 0.12))); else if (u < 0.46) p = at(A0, 0); else if (u < 0.66) { const w = (u - 0.46) / 0.2, e = ease(w); p = at([mix(A0[0], B0[0], e), mix(A0[1], B0[1], e), mix(A0[2], B0[2], e)], Math.min(1, w * 4, (1 - w) * 4) * 0.8); } else if (u < 0.72) p = at(B0, 0); else p = at(B0, 0).lerp(h.home, ease((u - 0.72) / 0.28)).add(V(0, Math.sin((u - 0.72) / 0.28 * Math.PI) * 0.7, 0));
      close = u < 0.38 ? 0 : u < 0.46 ? (u - 0.38) / 0.08 : u < 0.68 ? 1 : 0; to = p; bend = J.flat ? [0.12, 0.05, 0.05, 0.12, 0.1] : J.poke ? [1, 1, 1, 0.15, 1] : [1.1, 1, 0.9, 0.42 + close * 0.12, 0.42 + close * 0.12]; if (h.q > 0 && !J.flat) bend = [bend[3], bend[2], bend[1], bend[0], bend[4]]; flat = 1;
      if (J.held) { const m = J.held; if (u > 0.44 && u < 0.7) { m.x = p.x - 0.86 - X; m.y = Math.max(0.03, p.y - 0.74 - 0.32 - TOP); m.z = p.z - h.q * 0.3 - Z; m.lock = true; } else if (u >= 0.7) m.lock = false; }
      if (!J.a && u > 0.42) { J.a = 1; if (J.grab) J.grab(); } if (!J.b && u > 0.68) { J.b = 1; if (J.drop) J.drop(); } if (u >= 1) { job = null; to = h.home; } look = J.to && u > 0.46 ? J.to : J.from || J.to || look;
    } else if (mood === 'think' && h.q > 0) { const k = Math.floor(t * 7) % 5; bend = bend.map((v, i) => i === k ? 0.72 : v); } else if (mood === 'laugh') to = h.home.clone().add(V(0, Math.abs(Math.sin(t * 13)) * 0.12, 0));
      h.p.lerp(to, job && job.h === h ? 1 : 1 - Math.exp(-dt * 9)); h.bend = h.bend.map((v, i) => v + (bend[i] - v) * Math.min(1, dt * 16)); h.g.position.copy(h.p); h.g.position.y -= sunk * 3.4; h.tall += (flat - h.tall) * Math.min(1, dt * 10); h.g.rotation.set(0, h.tall * -h.q * 0.12, h.tall * 0.1); h.F.forEach(({ k, e }, i) => { const w = h.bend[i]; k.rotation.z = w * 1.35 * (i === 4 ? 1.2 : 1); e.rotation.z = w * 0.55; if (i === 4) k.rotation.y = h.tall * h.q * 0.75; }); h.g.visible = sunk < 0.9; }
    hands.forEach((h, i) => { const s = V(-11.3 + tilt, 4.6 - sunk * 4, Z + h.q * 2.5), w = h.g.position.clone().add(V(0.38, 0, 0)), d = s.distanceTo(w), e = s.clone().lerp(w, 0.5).add(V(0.2, Math.max(0.35, 2.4 - d * 0.22), h.q * 0.55)); const { l, e: el } = arms[i]; [[s, e], [e, w]].forEach(([p, q], k) => { const m = l[k]; m.position.copy(p).add(q).multiplyScalar(0.5); m.scale.set(1, 1, Math.max(0.05, p.distanceTo(q))); m.lookAt(q); m.visible = sunk < 0.9; }); el.position.copy(e); el.visible = sunk < 0.9; });
  }
  function headDraw(dt) {
    if (mood && moodT > 0 && (moodT -= dt) <= 0) mood = ''; const p = H.player(), idle = !on && !want, at = idle || !job && mood !== 'think' && !hover ? [p.x, p.y + 1.6, p.z] : hover && !job ? hover : look; tilt += ((on && over !== 'you' ? -1.1 : 0) - tilt) * Math.min(1, dt * 4); const s = Math.floor(t * 6) / 6;
    head.position.set(-13.45 + tilt, 5.3 - 2.1 * tilt / -1.1 + (mood === 'laugh' ? Math.abs(Math.sin(t * 13)) * 0.22 : Math.sin(s * 1.3) * 0.05) - ease(sunk) * 6, Z + Math.sin(s * 0.5) * 0.12); head.rotation.set((mood === 'think' ? 0.14 : 0) + Math.sin(s * 0.7) * 0.03, mood === 'no' ? Math.sin(t * 9) * 0.16 : 0, (on ? 0.12 : 0) + (mood === 'nod' ? Math.abs(Math.sin(t * 7)) * 0.14 : 0));
    if ((blink -= dt) < -0.13) blink = 1.5 + Math.random() * 4; const shut = blink < 0 ? 0.08 : mood === 'laugh' ? 0.35 : mood === 'wide' ? 1.25 : mood === 'think' ? 0.62 : 1; for (const { m, p: q, q: o } of face.eye) { const dx = at[0] - head.position.x + 1.9, dy = at[1] - head.position.y - 1.5, dz = at[2] - head.position.z - o * 0.9, d = Math.max(0.6, Math.abs(dx)), sm = mood === 'wide' ? 0.5 : 1; m.scale.y = shut; q.visible = shut > 0.2; q.scale.set(1, sm * Math.min(1, shut * 1.4), sm); q.position.y = 1.5 + Math.max(-0.3, Math.min(0.28, dy / d * 0.3)) * Math.min(1, shut); q.position.z = o * 0.9 + Math.max(-0.2, Math.min(0.2, dz / d * 0.35)); }
    face.teeth.visible = mood === 'laugh' || mood === 'grin'; sunk += ((over === 'you' && tilt > -0.25 ? 1 : 0) - sunk) * Math.min(1, dt * 1.6);
  }
  let hover = null; function draw(dt) {
    if (!G) return; if (!H.close()) return; t += dt; up += Math.sign(want - up) * Math.min(Math.abs(want - up), dt / 0.8); const e = ease(up * 2 - 1), f = ease(up * 2); small.position.y = -f * 0.9; small.visible = up < 0.5; board.visible = up > 0.5; board.position.y = TOP - (1 - e) * 1.5;
    // Which squares the choice you are on would touch
    const o = H.mine() && !H.show() && H.pick(), m = o && o.m, T = new Set(m ? m.k === 'push' ? [0, 1, 2, 3, 4].map(q => m.r * N + q) : m.k === 'turn' ? [0, 4, 20, 24] : [m.a, m.b, m.c] : []); lights.forEach((l, c) => { l.visible = T.has(c); }); const w = m ? [m.b, m.a, m.c].find(c => c !== undefined) : undefined; hover = w === undefined ? null : [spot(w)[0], TOP, spot(w)[1]];
    for (const q of marks) q.m.visible = won[q.s] > q.k;
    P.forEach((p, c) => { if (!p) return; const [x, z] = spot(c), dx = x - X - p.x, dz = z - Z - p.z, d = Math.hypot(dx, dz), v = Math.min(1, dt * 9); if (!p.lock) { p.x += dx * v; p.z += dz * v; p.y += ((d > 0.06 ? 0.22 : 0.03) - p.y) * Math.min(1, dt * 12); } p.m.position.set(p.x, p.y, p.z); p.m.rotation.y = p.r; if (p.grow < 1) p.grow = Math.min(1, p.grow + dt * 5); p.m.scale.setScalar(p.grow === undefined ? 1 : Math.max(0.05, p.grow)); });
    gone = gone.filter(q => { const p = q.p; if (!p.lock) { q.t += dt; p.y -= dt * 1.6; p.m.scale.setScalar(Math.max(0.05, 1 - q.t * 3)); } p.m.position.set(p.x, p.y, p.z); if (q.t > 0.33) { board.remove(p.m); return false; } return true; });
    reach = Math.max(0, reach - dt); handJob(dt); headDraw(dt);
  }

  // ---------- a game ----------
  const low = (f, l = 0.2, w = 0) => H.sound(f, f * 0.82, l, 0.12, 'triangle', w), tap = () => { H.knock(); }, words = m => ({ put: () => NAME[m.n] + ' here', move: () => 'Move it', swap: () => 'These two', take: () => 'Not this one', keep: () => 'Mine now', turn: () => 'Turn it', push: () => 'Push', none: () => 'Nothing' })[m.k]();
  // Do it for real, with pieces. c0 = where a new one comes from
  function real(m, from) { const old = P.slice(); a = act(a, m, num); P = act(P, m, (n, s) => { const p = piece(n, s); if (from) { p.x = from[0]; p.z = from[1]; p.y = from[2]; } else { const [x, z] = spot(m.c === undefined ? m.a : m.c); p.x = x - X; p.z = z - Z; p.y = 0.5; p.grow = 0; } return p; }); for (const p of old) if (p && !P.includes(p)) gone.push({ p, t: 0 }); }
  function start() { clear(); on = true; want = 1; mood = 'grin'; moodT = 1.2; count = 0; rule = other(-1); left = spell(); H.tell(''); low(98, 0.5); H.live(() => 0); H.play(1.9, () => {}, () => { a = begin(); P = a.map((v, c) => { if (!v) return null; const p = piece(kind(v), own(v)), [x, z] = spot(c); p.x = x - X; p.z = z - Z; p.y = 0.9 + any(5) * 0.1; p.grow = 0; return p; }); [0, 1, 2].forEach(k => H.sound(300 - k * 40, 200, 0.05, 0.1, 'triangle', k * 0.1)); H.play(0.6, () => {}, you); }); }
  function you() { const l = four(a); H.ask('Your turn', l.map(m => ({ t: words(m), m, f: () => mineMove(m) }))); }
  function mineMove(m) { reach = 0.7; tap(); real(m); H.tell(''); H.play(0.8, () => {}, () => his()); }
  function his() {
    mood = 'think'; moodT = 9; look = [X, TOP, Z]; H.tell('His turn'); const m = best(a, rule, left === 1); H.play(0.7 + Math.random() * 0.9, () => {}, () => {
      mood = ''; const s = c => { const [x, z] = spot(c); return [x, TOP, z]; }, z0 = m.b !== undefined ? spot(m.b)[1] : m.a !== undefined ? spot(m.a)[1] : m.c !== undefined ? spot(m.c)[1] : Z + 1, h = hands[z0 < Z ? 0 : 1], T = 2.3; let J = { h, t: 0, T, from: null, to: null };
      if (m.k === 'put') { const p = piece(m.n, 1); p.lock = true; p.x = 3.6; p.y = 2; p.z = h.q; gone.push({ p, t: 0 }); Object.assign(J, { to: s(m.c), held: p, drop: () => { gone = gone.filter(q => q.p !== p); board.remove(p.m); real(m, [p.x, p.z, 0.05]); tap(); } }); }
      else if (m.k === 'move' || m.k === 'swap') Object.assign(J, { from: s(m.a), to: s(m.b), held: P[m.a], grab: () => H.tick(300), drop: () => { real(m); tap(); } });
      else if (m.k === 'take') Object.assign(J, { from: s(m.a), to: null, held: P[m.a], grab: () => { H.tick(300); const p = P[m.a]; real(m); gone.find(q => q.p === p).p.lock = true; }, drop: () => low(80, 0.15) });
      else if (m.k === 'keep') Object.assign(J, { from: s(m.a), to: s(m.a), poke: true, drop: () => { real(m); tap(); } });
      else if (m.k === 'push') { const a0 = spot(m.r * N), a1 = spot(m.r * N + 4); Object.assign(J, { h: hands[0], from: [a0[0], TOP, a0[1] - 0.4], to: [a1[0], TOP, a1[1]], flat: true, grab: () => { real(m); H.tick(260); } }); }
      else if (m.k === 'turn') Object.assign(J, { from: [X, TOP + 0.3, Z - 0.7], to: [X, TOP + 0.3, Z + 0.7], flat: true, grab: () => { real(m); H.tick(200); } });
      else Object.assign(J, { from: [X + 1.2, TOP, Z + 1], to: [X + 1.2, TOP, Z + 1], poke: true, grab: tap, drop: tap });
      job = J; H.play(T + 0.15, () => {}, after); });
  }
  // Now and then something is counted. What, he knows
  function after() {
    if (job) { if (!job.a && job.grab) job.grab(); if (!job.b && job.drop) job.drop(); for (const p of P) if (p) p.lock = false; for (const q of gone) q.p.lock = false; job = null; } count++; if (--left > 0 && count < 60) return you(); const d = lead(a, rule); rule = other(rule); left = spell(); low(196, 0.6); low(147, 0.8, 0.12); if (!d) { mood = 'nod'; moodT = 1; H.tell('Nobody gets one'); return H.play(1.3, () => {}, count < 60 ? you : () => finish(won[0] > won[1])); }
    const s = d > 0 ? 0 : 1; won[s]++; mood = s ? 'laugh' : 'no'; moodT = 1.4; H.tell(s ? 'He gets one' : 'You get one'); [0, 1].forEach(k => H.sound(s ? 220 - k * 50 : 440 + k * 160, s ? 190 - k * 50 : 440 + k * 160, 0.18, 0.1, 'square', 0.25 + k * 0.16)); H.play(1.6, () => {}, () => won[s] >= NEED ? finish(!s) : you());
  }
  function finish(me) {
    H.live(null); const R = H.record(me); if (me) { mood = 'wide'; moodT = 9; over = 'you'; const n = R.w === 1 ? 7777 : 2500; H.win(n); H.cheer(3); [0, 4, 7, 12, 16, 19, 24].forEach((k, i) => H.sound(262 * 2 ** (k / 12), 262 * 2 ** (k / 12), 0.2, 0.1, 'square', i * 0.09)); again(H.dev() ? 'You win' : `You win. ${n.toLocaleString('en')} coins to you`); }
    else { over = 'him'; mood = 'laugh'; moodT = 2.6; low(110, 0.3); low(98, 0.3, 0.3); low(82, 0.7, 0.6); again('He wins'); }
  }
  const again = s => H.ask(s, [{ t: 'Play', f: start }]);
  return { name: 'Him', own: 1, x: X, z: Z, eye: [-21.35, 5.2, 30.6], at: [-16.6, 1.72, 29.5], fov: 70, stand: [-18.75, 28.6, 1.75], back: [-19.6, 29.6], tip: 'sit down', build, draw, clear, menu: s => again(s || ''), close: p => p.x < -17.9 && p.x > -21.6 && p.z > 26.4 && p.z < 32.8,
    body: c => { const k = reach > 0 ? Math.sin(Math.min(1, (0.7 - reach) / 0.7) * Math.PI) : 0, w = over === 'him' ? 1 : 0; return { lean: 6 + k * 16 + w * 14, bend: 6 + w * 14, La: 20, Lo: 8, Le: 60, Ra: 26 + k * 62, Ro: 8, Re: 56 - k * 48, Lh: 4, Lk: 6, Rh: -4, Rk: 6, nod: w ? 26 : -6 + k * 14 + Math.sin(c * 0.8) * 3 }; }, dry, get state() { return { a, rule, left, won, over, job, up }; }, set state(o) { if (o.won) won = o.won; if (o.end !== undefined) finish(o.end); } };
};
