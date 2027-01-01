// Sitting down: which seat is near enough, how you sit on it, and getting up again. The house and the Casino each hand in their own list of seats
const Seat = (() => {
  // A seat: x, z = its middle, y = the floor under it, top = how high it is, w = how wide, d = how deep, f = which way it faces, arm = room the armrests take
  const s = Math.sin, REST = { lean: 0, bend: 0, twist: 0, nod: 0, sq: 1, lift: 0, roll: 0, La: 0, Lo: 10, Le: 0, Ra: 0, Ro: 10, Re: 0, Lh: 88, Lk: 88, Rh: 88, Rk: 88 };
  // along = lies down along the seat, out = the legs hang over the front edge
  const WAYS = {
    feet: { up: 0.12, legs: true, rest: [0.5, 0.02, 0.3], pose: t => ({ lean: -34, bend: 8, nod: 16 + s(t * 0.7) * 3, La: 138, Lo: 42, Le: 118, Ra: 138, Ro: 42, Re: 118, Lh: 88, Lk: 2, Rh: 96, Rk: 6 + Math.max(0, s(t * 5)) * 5 }) },
    proper: { up: 0.1, pose: t => ({ lean: -3, bend: s(t * 1.3) * 1.5, nod: s(t * 0.5) * 4, twist: s(t * 0.31) * 8, La: 38, Lo: 6, Le: 36, Ra: 38, Ro: 6, Re: 36 }) },
    wide: { up: 0.1, rest: [0.62, 0.06, 0.12], pose: t => ({ lean: -16, bend: 2, nod: 4 + s(t * 0.6) * 5, twist: s(t * 0.4) * 9, La: 20, Lo: 82, Le: 12, Ra: 20, Ro: 82, Re: 12, Lh: 90, Lk: 84, Rh: 104, Rk: 40 + s(t * 4) * 6 }) },
    crossed: { up: 0.1, rest: [0.4, 0.06, 0.3], pose: t => ({ lean: -12, bend: 4, nod: 6 + s(t * 0.8) * 4, La: 52, Lo: -8, Le: 88, Ra: 46, Ro: -8, Re: 94, Lh: 88, Lk: 86, Rh: 106, Rk: 52 + s(t * 3.4) * 7 }) },
    swing: { up: 0.08, pose: t => ({ lean: 2, bend: 6, nod: 6, twist: s(t * 0.5) * 10, La: 30, Lo: 4, Le: 30, Ra: 30, Ro: 4, Re: 30, Lh: 84, Lk: 74 + s(t * 2.6) * 22, Rh: 84, Rk: 74 - s(t * 2.6) * 22 }) },
    slump: { up: 0.08, rest: [0.3, 0.04, 0.42], pose: t => ({ lean: 14, bend: 30, nod: 26 + s(t * 0.9) * 4, La: 66, Lo: -4, Le: 64, Ra: 66, Ro: -4, Re: 64, Lh: 84, Lk: 80, Rh: 84, Rk: 96 }) },
    lie: { up: 0.14, legs: true, rest: [0.44, 0.0, 0.36], pose: t => ({ lean: -84, bend: 0, nod: 12, La: 150, Lo: 40, Le: 112, Ra: 150, Ro: 40, Re: 112, Lh: 90, Lk: 1, Rh: 94 + s(t * 0.8) * 2, Rk: 6 }) }
  };
  // Leaning back, one leg over the other, with a cigar nobody ever saw them light
  WAYS.cigar = { up: 0.1, smoke: true, rest: [0.52, 0.02, 0.26], pose: t => { return { lean: -20, bend: 2, nod: 4, twist: s(t * 0.3) * 6, La: 20, Lo: 78, Le: 14, Ra: 30, Ro: 18, Re: 50, Lh: 90, Lk: 82, Rh: 108, Rk: 48 + s(t * 2.2) * 7 }; } };
  // ---------- something to smoke, in any seat and any way of sitting. Every thing lies along z: the end for the mouth at 0. [name, blocks: width, height, length, color, where its middle is (y, z), a 1 for what glows], how big the clouds are, what color ----------
  const ASH = 0xc8c4cc, THINGS = [
    ['Cigarette', [[0.045, 0.045, 0.08, 0xe0904a, 0, 0.04], [0.042, 0.042, 0.15, 0xf6f1e4, 0, 0.155], [0.046, 0.046, 0.03, 0, 0, 0.24, 1]], 0.8, ASH],
    ['Cigar', [[0.085, 0.085, 0.34, 0x5a3018, 0, 0.17], [0.095, 0.095, 0.05, 0xe0b04a, 0, 0.1], [0.08, 0.08, 0.05, 0, 0, 0.36, 1]], 1.1, ASH],
    ['Doobie', [[0.035, 0.035, 0.09, 0xe8dcc0, 0, 0.045], [0.05, 0.05, 0.09, 0xf0e6cc, 0, 0.13], [0.068, 0.068, 0.1, 0xf4ecd8, 0, 0.22], [0.06, 0.06, 0.035, 0, 0, 0.285, 1]], 1.6, 0xc4d8c0],
    ['Blunt', [[0.072, 0.072, 0.3, 0x7a4a26, 0, 0.15], [0.076, 0.03, 0.2, 0x5e3618, 0.022, 0.15], [0.074, 0.074, 0.04, 0, 0, 0.32, 1]], 1.9, 0xc4d8c0],
    ['Pipe', [[0.04, 0.04, 0.24, 0x15101f, 0, 0.12], [0.12, 0.16, 0.12, 0x6e3a20, 0.02, 0.28], [0.08, 0.03, 0.08, 0, 0.11, 0.28, 1]], 1, ASH],
    ['Very long pipe', [[0.035, 0.035, 0.95, 0xe8dcc0, 0, 0.475], [0.12, 0.17, 0.12, 0xf4ecdc, 0.02, 0.98], [0.08, 0.03, 0.08, 0, 0.115, 0.98, 1]], 1, ASH],
    ['Three at once', [-1, 0, 1].flatMap(k => [[0.042, 0.042, 0.08, 0xe0904a, 0, 0.04, 0, k * 0.055], [0.04, 0.04, 0.15, 0xf6f1e4, 0, 0.155, 0, k * 0.07], [0.045, 0.045, 0.03, 0, 0, 0.245, 1, k * 0.075]]), 2, ASH],
    ['Bubble pipe', [[0.04, 0.04, 0.22, 0xffd23f, 0, 0.11], [0.13, 0.15, 0.13, 0xff6f57, 0.02, 0.27], [0.1, 0.03, 0.1, 0x6fe0ff, 0.105, 0.27, 2]], 1, 0x9ce8ff, 'bubble'],
    ['Carrot', [[0.09, 0.09, 0.12, 0xff8a3d, 0, 0.06], [0.07, 0.07, 0.12, 0xf07a2e, 0, 0.18], [0.045, 0.045, 0.1, 0xe06a20, 0, 0.28], [0.05, 0.05, 0.03, 0, 0, 0.34, 1]], 1, 0xffc49a],
    ['Firecracker', [[0.085, 0.085, 0.28, 0xd0303c, 0, 0.14], [0.09, 0.09, 0.03, 0xf4ecdc, 0, 0.05], [0.02, 0.02, 0.1, 0xe8dcc0, 0, 0.32], [0.045, 0.045, 0.045, 0, 0, 0.38, 1]], 1, ASH, 'pop'],
    ['Chimney', [[0.05, 0.05, 0.12, 0x8a8a98, 0, 0.06], [0.2, 0.3, 0.2, 0xa8483a, 0.07, 0.2], [0.24, 0.05, 0.24, 0x7a3028, 0.22, 0.2], [0.12, 0.03, 0.12, 0, 0.255, 0.2, 1]], 2.6, 0x9a96a4]];
  let lit = -1, sound = null, stick = null, glow = [], cloud = null, puffs = [], fresh = 0, made = -1, blew = 0, pu = -1, idle = 0, turn = 0, more = false, press = null, pressT = 0, lone = false, clock = 0, late = 0; const V = () => new THREE.Vector3(), mouth = V(), palm = V(), q1 = new THREE.Quaternion();
  const box = (w, h, d, c, o) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c, ...o })), ease = k => k * k * (3 - 2 * k);
  // The key pressed: light something, or take a puff of what is lit. Kept down: something else. After the last one: nothing
  function light(snd, down) { if (!on) return false; sound = snd; if (lit < 0) return other(); press = down || null; pressT = 0; if (!press) again(); return true; }
  function again() { if (pu < 0) { pu = 0; blew = 0; turn++; } else if (pu > T.in) more = true; }
  function other() { press = null; lit = lit + 1 >= THINGS.length ? -1 : lit + 1; lone = true; pu = -1; idle = AUTO - 0.5; more = false; blew = 0; if (lit >= 0 && sound) { sound.hiss(2600, 1400, 0.16, 0.12); sound.hiss(900, 500, 0.3, 0.06); } return true; }
  const what = () => lit < 0 ? '' : THINGS[lit][0];
  function make() { if (!stick) { stick = new THREE.Group(); stick.scale.setScalar(1.15); stick.position.set(-0.07, 0.15, 0.29); stick.rotation.set(0.12, -0.3, 0); View.bones.head.add(stick); cloud = new THREE.Group(); View.scene.add(cloud); for (let k = 0; k < 30; k++) { const m = box(1, 1, 1, ASH, { transparent: true, opacity: 0.5, depthWrite: false }); m.visible = false; cloud.add(m); puffs.push({ m, t: 9, life: 2, v: [0, 0, 0] }); } } if (made === lit) return; made = lit; for (const m of stick.children.slice()) { stick.remove(m); m.geometry.dispose(); m.material.dispose(); } glow = []; for (const [w, h, d, c, y, z, g, x = 0] of THINGS[lit][1]) { const m = box(w, h, d, g === 1 ? 0xff7a3d : c); m.position.set(x, y, z); stick.add(m); if (g) glow.push(m); } }
  function puff(from, big, v, life = 2) { const q = puffs.find(p => p.t > p.life); if (!q) return; const [, , , c, how] = THINGS[lit]; q.m.position.copy(from); q.t = 0; q.life = life; q.m.rotation.y = on ? at.f : View.facing(); q.m.scale.setScalar(big); q.m.visible = true; q.big = big; q.v = v; q.bub = how === 'bubble'; q.m.material.color.setHex(q.bub ? [0x9ce8ff, 0xffb0dc, 0xc8b0ff][Math.floor(Math.random() * 3)] : c); }
  // It stays in the mouth, a little to one side. For a puff the hand comes up and takes hold of it, they draw on it, it comes out of the mouth for a moment while they blow out the smoke, and it goes back in.
  // T = when each part is over, in seconds. AUTO = after so long they do it by themselves
  const T = { up: 0.5, drag: 1, out: 1.34, blow: 2.25, in: 2.59, let: 2.67, down: 3.17 }, AUTO = 9, IN = [-0.07, 0.15, 0.29], OUT = [-0.43, 0.27, 0.5], GRIP = 0.195, cut = (u, a, b) => ease(Math.max(0, Math.min(1, (u - a) / (b - a))));
  const A = V(), B = V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, -0.3, 0)), eu = new THREE.Euler();
  // Called while the body is being drawn, when the head has its place for this picture: puts it in the mouth or in the hand, and gives back where the hand goes. So all of it moves together, picture by picture, like the body does
  function hand(a, rest, k, w) {
    const { head, chest } = View.bones, neck = head.parent, home = w > 0 ? chest : head; if (stick.parent !== home) home.add(stick); head.updateMatrix(); neck.updateMatrix(); const spot = v => v.applyMatrix4(head.matrix).applyMatrix4(neck.matrix); spot(A.set(...IN)); qa.copy(head.quaternion).multiply(tilt);
    if (w > 0) { const level = a.lean + a.bend + a.nod - a.bend * 0.4, flat = Math.abs(level) < 50; qb.copy(chest.quaternion).invert().multiply(q1.setFromEuler(eu.set(-(flat ? a.lean : 0) * Math.PI / 180, 0, 0))); stick.position.copy(A).lerp(B.set(...OUT), w); stick.quaternion.copy(qa).slerp(qb, w); A.copy(stick.position); qa.copy(stick.quaternion); } else { stick.position.set(...IN); stick.quaternion.copy(tilt); }
    B.set(0, 0, GRIP).applyQuaternion(qa).add(A); const to = [-B.x + 0.03 * (1 - w), B.y - 0.13 + 0.05 * w, B.z + 0.02 - 0.02 * w], H = to.map((v, i) => rest[i] + (v - rest[i]) * k + (i === 2 ? Math.sin(k * Math.PI) * 0.06 : 0)); H.q = qa; H.k = k; return H; // q, k: the hand turns until it is square to what it holds
  }
  // Out of the seat it stays in the mouth, whatever they do
  const stay = () => { const { head } = View.bones; if (stick.parent !== head) head.add(stick); stick.position.set(...IN); stick.quaternion.copy(tilt); };
  function smoke(dt, act, busy) {
    if (on && at.W.smoke && lit < 0 && !lone) { lit = 1; idle = AUTO - 1; } if (lit < 0) { if (stick) stick.visible = false; drift(dt); return act; } make(); const [, , size, , how] = THINGS[lit], bub = how === 'bubble';
    if (press) { pressT += dt; if (!press()) { press = null; again(); } else if (pressT > 0.45) { other(); if (lit < 0) return act; make(); } }
    if (!act || busy) { pu = -1; more = false; idle = 0; } else if (pu >= 0) { if ((pu += dt) > T.down) { pu = -1; idle = 0; } else if (more && pu > T.let) { more = false; pu = T.up; blew = 0; turn++; } } else if ((idle += dt) > AUTO) again();
    const u = pu, go = u >= 0, k = !go ? 0 : u < T.let ? cut(u, 0, T.up) : 1 - cut(u, T.let, T.down), w = !go ? 0 : cut(u, T.drag, T.out) - cut(u, T.blow, T.in), drag = go && u > T.up && u < T.drag, out = go && u > T.out - 0.08 && u < T.blow, cough = size > 1.5 && turn % 3 === 2 && out, bang = how === 'pop' && go && u > T.out;
    const { head } = View.bones; stick.visible = !bang;
    if (!go) { stay(); if (act && !busy) act.HR = at.W.rest || [0.36, -0.06, 0.32]; } else {
      const rest = at.W.rest || [0.36, -0.06, 0.32], calm = act.nod > 15 ? act.nod * (1 - 0.9 * k) : act.nod; act.nod = calm; if (act.lean + act.bend > 20) { act.lean *= 1 - 0.8 * k; act.bend *= 1 - 0.8 * k; } /* slumped over: sits up for it */ const still = { ...act }; if (drag) act.nod += 2; if (cough) { const c = Math.floor((u - T.out) * 9) % 2; act.nod += c ? 14 : 2; act.bend += c ? 8 : 0; } else act.nod -= 13 * (cut(u, T.out - 0.1, T.out + 0.16) - cut(u, T.blow - 0.16, T.blow + 0.1)); act.HR = () => hand(still, rest, k, w);
    }
    head.updateWorldMatrix(true, true); head.localToWorld(mouth.set(0, 0.17, 0.31)); head.getWorldQuaternion(q1);
    const hot = drag ? 0xffd23f : Math.floor(clock * 3) % 3 ? 0xff7a3d : 0xd8502a; clock += dt; if (!bub) for (const m of glow) m.material.color.setHex(hot); const tipAt = glow[glow.length >> 1].getWorldPosition(V()), f = V().set(0, 0, 1).applyQuaternion(q1), r = () => (Math.random() - 0.5) * 0.3;
    if ((fresh -= dt) < 0 && !bang) { fresh = out ? 0.07 : bub ? 0.5 : size > 2.2 ? 0.25 : 0.7; if (out && !bub) puff(mouth, 0.13 * Math.sqrt(size), [f.x * 1.1 + r(), f.y * 0.8 + 0.3, f.z * 1.1 + r()], 2.2); else puff(tipAt, bub ? out ? 0.12 : 0.06 : 0.055 * Math.sqrt(size), [r() * 0.5, bub ? 0.5 : 0.45, r() * 0.5], bub ? 3 : 1.8); }
    if (sound && go && how !== 'pop') { if (drag && !blew) { blew = 1; sound.hiss(1500, 2600, 0.5, 0.03); } if (out && blew === 1) { blew = 2; fresh = 0; sound.hiss(1100, 380, 0.9, 0.045); } if (cough && Math.floor(u * 4.5) !== Math.floor((u - dt) * 4.5)) { sound.hiss(700, 300, 0.09, 0.14); sound.tone(170, 110, 0.08, 0.08, 'sawtooth'); } }
    // This one was not meant for smoking
    if (bang) { if (!blew) { blew = 1; for (let j = 0; j < 16; j++) puff(tipAt, 0.12 + Math.random() * 0.1, [r() * 9, 0.4 + Math.random() * 1.6, r() * 9], 1.2); if (sound) { sound.hiss(900, 90, 0.35, 0.32); sound.tone(150, 40, 0.25, 0.2, 'square'); } } act.lean -= 8 * Math.max(0, 1 - (u - T.out) * 2); }
    drift(dt); return act;
  }
  // Every frame in the house and the Casino when nobody is sitting
  function walk(dt) { if (on) return; if (lit < 0) { if (puffs.length) drift(dt); return; } smoke(dt, null); }
  // The clouds are blocks that stand straight and move with the pictures of the body
  function drift(d) { late += d; const beat = 1 / Math.max(4, View.C.fps); if (late < beat) return; const dt = late; late = 0; for (const q of puffs) { if (q.t > q.life) { q.m.visible = false; continue; } q.t += dt; q.m.visible = q.t < q.life; const e = Math.min(1, q.t / q.life); q.m.position.x += q.v[0] * dt; q.m.position.y += q.v[1] * dt; q.m.position.z += q.v[2] * dt; q.v[0] *= 1 - dt; q.v[2] *= 1 - dt; q.m.scale.setScalar(q.big * (q.bub ? 1 : 1 + e * 2)); q.m.material.opacity = q.bub ? 0.6 : 0.5 * (1 - e); } }
  const HOW = { sofa: ['feet', 'cigar', 'wide', 'proper'], easy: ['cigar', 'feet', 'crossed'], arm: ['crossed', 'cigar', 'wide', 'proper'], chair: ['proper', 'crossed'], stool: ['swing', 'slump'], bed: ['lie', 'proper'] };
  let on = null, way = 0, t = 0, from = null, at = null, free = false;
  // The seat you could take from where you stand, or nothing
  function near(list, p, r = 1.5) {
    let best = null, bd = r; for (const q of list) { if (Math.abs(p.y - q.y) > 1.2) continue; const c = Math.cos(q.f), n = Math.sin(q.f), X = p.x - q.x, Z = p.z - q.z, a = X * c - Z * n, b = X * n + Z * c; const d = Math.hypot(Math.max(0, Math.abs(a) - q.w / 2), Math.max(0, Math.abs(b) - q.d / 2)); if (b < -q.d / 2 && q.how !== 'stool' && q.how !== 'bed') continue; if (d < bd) { bd = d; best = { q, a }; } } return best;
  }
  // Where the hips go: c = across the seat, b = toward its front
  function place() {
    const { q, a } = on, W = WAYS[HOW[q.how][way]], id = HOW[q.how][way], arm = q.arm || 0; let c = 0, b = 0, f = q.f; const long = id === 'feet' && q.w > 2.4;
    if (id === 'lie') { b = -q.d / 2 + 1.25; } else if (long) { const k = a < 0 ? -1 : 1; c = k * (q.w / 2 - arm - 0.62); f = q.f - k * Math.PI / 2; b = q.back ? 0.08 : 0; } else { if (id === 'feet') b = -q.d / 2 + 0.52; else b = q.how === 'stool' ? 0 : q.d / 2 - 0.36; if (q.w > 1.7) c = Math.max(-1, Math.min(1, a / (q.w / 2))) * (q.w / 2 - arm - 0.35); }
    const n = Math.sin(q.f), m = Math.cos(q.f); at = { x: q.x + c * m + b * n, y: q.y, z: q.z - c * n + b * m, f, hip: q.top + W.up, W };
  }
  function sit(hit, p) { on = hit; way = 0; t = 0; lone = lit >= 0; pu = -1; idle = 0; press = null; free = false; from = { ...p }; place(); }
  function next() { if (!on) return false; way = (way + 1) % HOW[on.q.how].length; t = 0; place(); return true; }
  function rise() { if (on) View.C.act = null; on = null; pu = -1; press = null; more = false; if (stick && lit >= 0) stay(); }
  function drop() { rise(); lit = -1; lone = false; if (stick) { stick.visible = false; for (const q of puffs) { q.t = 9; q.m.visible = false; } } }
  // Every frame while seated. go = something is pressed to move. True while the seat has you
  function step(dt, pl, go, busy) {
    if (!on) return false; t += dt; if (last && Math.hypot(pl.p.x - last.x, pl.p.z - last.z) > 0.01) { last = null; rise(); return false; } if (!go) free = true;
    if (go && free) { rise(); last = null; pl.reset({ x: from.x, y: from.y + 0.02, z: from.z }); return true; }
    pl.p = { x: at.x, y: at.y, z: at.z }; pl.v = { x: 0, y: 0, z: 0 }; pl.ground = true; pl.state = 'run'; last = { x: at.x, z: at.z }; View.C.act = smoke(dt, { ...REST, ...at.W.pose(t), y: at.hip, face: at.f }, busy); return true;
  }
  let last = null;
  return { near, sit: (h, p) => { last = null; sit(h, p); }, next, step, walk, light, what, get puffing() { return pu; }, THINGS, drop: () => { last = null; drop(); }, moved(k, d) { if (on) { at[k] += d; from[k] += d; if (last) last[k] += d; } }, HOW, WAYS, get on() { return !!on; }, get way() { return on ? HOW[on.q.how][way] : ''; } };
})();
