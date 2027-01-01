// How the body moves in the air. Only for the eye: it reads the runner and never changes them, so speed, steering, timing and ghosts stay the same.
// The body has a turn of its own (Q) and a spin (w, in turns of the runner's own frame: x = head over heels, y = like a top, z = cartwheel). A jump throws it, falling pulls it head first, the ground brings it back
const makeAir = first => {
  const ROWS = [['aOn', 'Tumble in the air'], ['aFps', 'Frame rate, in the air', 4, 60, 1],
    ['aKick', 'Kick from a boost %', 0, 300, 10], ['aBack', 'Half backflips %', 0, 100, 5],
    ['aT0', 'Starts turning', 0, 3, 0.1], ['aT1', 'Strongest between', 0, 6, 0.1], ['aT2', 'Strongest until', 0, 6, 0.1], ['aT3', 'Calm again by', 0, 10, 0.1],
    ['aFling', 'Thrown by a jump %', 0, 300, 10], ['aFlip', 'Head over heels %', 0, 300, 10], ['aTwist', 'Spinning like a top %', 0, 300, 10], ['aRoll', 'Cartwheels %', 0, 300, 10], ['aSteer', 'Steering turns %', 0, 300, 10], ['aReal', 'Rights itself %', 0, 200, 10],
    ['aFlail', 'Loose limbs %', 0, 200, 10], ['aDive', 'Head first fall %', 0, 200, 10], ['aDiveV', 'Dive at fall speed', 2, 50, 1], ['aLie', 'Flip onto your back', 0, 1, 0.05], ['aCork', 'Corkscrew from (m)', 0, 40, 1], ['aFeet', 'Turn to surfaces %', 0, 200, 10], ['aWob', 'Catch your balance %', 0, 100, 5], ['aAhead', 'Looks ahead (s)', 0.1, 2, 0.05], ['aNear', 'Feels around (m)', 1, 20, 0.5], ['aIn', 'Smooth takeoff', 0, 0.8, 0.02], ['aRun', 'Back to running (s)', 0, 0.8, 0.02]];
  const USUAL = { aKick: 100, aBack: 40, aT0: 0.1, aT1: 0.6, aT2: 2.5, aT3: 4, aFling: 100, aFlip: 100, aTwist: 100, aRoll: 100, aSteer: 100, aReal: 70, aFlail: 100, aDive: 100, aDiveV: 14, aLie: 0.4, aCork: 12, aFeet: 100, aWob: 25, aAhead: 0.75, aNear: 7, aIn: 0.16, aRun: 0.06 };
  const Q = new THREE.Quaternion(), T = new THREE.Quaternion(), I = new THREE.Quaternion(), E = new THREE.Euler(), w = new THREE.Vector3(), ax = new THREE.Vector3(), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const way = new THREE.Vector3(0, 0, 1), tip = new THREE.Vector3(1, 0, 0), QP = new THREE.Quaternion(), moving = new THREE.Vector3(), jolt = new THREE.Vector3(), spun = new THREE.Vector3(), want = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), err = new THREE.Vector3(), push = new THREE.Vector3(), QI = new THREE.Quaternion(); let gone = 0, kicked = 0, kickT = 0, pend = 0, back = false, lie = 0, env = 0, sp = 0, pv = null, pp = null, work = 0, arms = 0, brace = 0;
  const OUT = 0.24; /* how softly a landing turns into a slide, in seconds */ let count = null, since = 9, touched = false, own = 0, strong = 0, span = 0.62; // the last time the feet touched the floor, even for less than one picture. own = how much of the usual running and jumping shows instead of the thrown about one
  let speed = {}, landed = 0, base = null, was = 'run', plan = null, flying = false, shoved = 0, air = 0, n = 0, dive = 0, on = 0, clock = 0, style = 0, big = 0, L = null, set = { on: false };
  const rnd = k => { const x = Math.sin(k * 127.1 + 11.7) * 43758.5; return (x - Math.floor(x)) * 2 - 1; };
  const FREE = p => p.state === 'air' && !p.trick && !p.rag && !p.crash && !p.hang && !p.man, DASH = p => p.state === 'dash' && p.dashAir;
  // Rolled up you turn faster, stretched out slower
  const SPREAD = [0.95, 1.45, 0.85, 1.1, 0.9], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  function reset() { Q.identity(); QP.identity(); moving.set(0, 0, 0); w.set(0, 0, 0); jolt.set(0, 0, 0); spun.set(0, 0, 0); work = brace = kicked = kickT = shoved = pend = lie = env = 0; back = false; plan = pv = pp = feet = null; fk = lost = stick = curl = other = 0; touch = null; shift.set(0, 0, 0); air = dive = on = big = landed = own = 0; since = 9; touched = false; count = null; speed = {}; base = null; L = flying = null; was = 'run'; } // nothing of it may be left over: a ragdoll is posed by somebody else
  // How strong the tumbling is after so many seconds in the air: hardly, then more and more, full between two points, then calmer again
  const soft = k => (k = cl(k)) * k * (3 - 2 * k), strength = (t, q = set) => { const b = Math.max(q.aT1, q.aT2), a = Math.min(q.aT1, q.aT2), s = Math.min(q.aT0, a), e = Math.max(q.aT3, b); return t < s ? 0.05 : t < a ? 0.05 + 0.95 * soft((t - s) / (a - s)) : t <= b ? 1 : t < e ? 1 - 0.8 * soft((t - b) / (e - b)) : 0.2; };
  // ---------- which way the body faces ----------
  // It follows the way you travel. A move that throws you another way all at once (a dash, a hoop, a wall kick) does not turn it: the body keeps facing where it did and is carried off sideways. off = how far it faces from the way it goes
  let over = false, off = 0, offV = 0, trav = null, hold = 0, kept = false, swing = 0, fp = null, fs = 0, heading = Math.PI;
  function facing(p, now, dt) {
    const v = p.v, hs = Math.hypot(v.x, v.z), st = p.state, far = fp && Math.hypot(p.p.x - fp.x, p.p.y - fp.y, p.p.z - fp.z) > 4 + Math.hypot(v.x, v.y, v.z) * dt * 3, more = hs > fs + 1.5; fp = { ...p.p }; fs = hs; swing = 0;
    if (hs <= 0.6 || p.hang || p.crash || p.rag) { trav = null; off = offV = hold = 0; kept = false; return heading = now; }
    const t = Math.atan2(v.x, v.z); if (far) { trav = t; off = offV = hold = 0; kept = false; return heading = t; }
    if (trav === null) off = wrap(now - t); else { const d = wrap(t - trav); if (Math.abs(d) > 0.1 + dt * 6) { off = wrap(off - d); if (more || st === 'dash') { kept = true; hold = 0.25; } } else swing = d / Math.max(dt, 1e-3); } trav = t;
    if (st === 'dash') hold = 0.25; else hold -= dt;
    const tau = st === 'dash' ? 0 : st === 'air' ? kept && hs > 6 ? 0 : 0.25 : st === 'run' ? hold > 0 && kept && !plan ? 0 : kept ? 0.2 : 0.08 : st === 'slide' ? 0.14 : 0.05;
    if (tau) { const W = 2 / tau, e = Math.exp(-W * dt), k = (offV + W * off) * dt; offV = (offV - W * k) * e; off = (off + k) * e; } else offV = 0; if (Math.abs(off) < 0.004 && Math.abs(offV) < 0.05) { off = offV = 0; if (st !== 'air' && st !== 'dash') kept = false; } return heading = t + off;
  }
  // The way you travel as the body sees it, and the line it tips over when it tips that way
  const aim = () => { way.set(-Math.sin(off), 0, Math.cos(off)); tip.set(way.z, 0, -way.x); };
  // From here on the body faces the way it travels. Nothing moves: what it was turned away by goes into its own turn
  function straighten() { if (!off) return; T.setFromAxisAngle(UP, off); Q.premultiply(T); QP.premultiply(T); moving.applyQuaternion(T); w.applyQuaternion(T); jolt.applyQuaternion(T); spun.applyQuaternion(T); heading -= off; off = offV = 0; kept = false; aim(); if (plan) begin(0.3); }
  // A push from behind: the hips go first, the chest and head stay back for a moment. Some big ones go over backward, about halfway
  function kick(pow) { const k = pow * set.aKick / 100; if (k < 0.005) return; jolt.addScaledVector(tip, -2.2 * k).clampLength(0, 9); kickT = Math.max(kickT, Math.min(1.25, k * 1.3)); back = k > 0.4 && set.aFlip > 0 && (rnd(n + 0.17) + 1) / 2 < set.aBack / 100; gone = 0; }
  // The turn itself. It takes a few hundredths of a second to follow what pushes it, so no push ever shows as a jump
  function turnBy(q, dt) { spun.addScaledVector(want.sub(spun), 1 - Math.exp(-dt / 0.045)); const a = spun.length(); if (a > 1e-4) { T.setFromAxisAngle(ax.copy(spun).multiplyScalar(1 / a), a * dt); q.premultiply(T).normalize(); } }
  // ---------- coming down fast ----------
  // The body's long line swings upright while it rolls round that line, like a corkscrew. It is spread over the time left, never quicker than a body could
  const SW = new THREE.Quaternion(), TW = new THREE.Quaternion();
  // Worked out once, when it starts: how far the long line is from upright (S) and how far the body is rolled round it (tw). What it was still spinning with runs out on the side (M)
  function begin(left) {
    const P = plan = { S: new THREE.Quaternion(), M: new THREE.Quaternion(), tw: Math.hypot(Q.y, Q.w) > 0.02 ? wrap(2 * Math.atan2(Q.y, Q.w)) : 0, u: 0, go: 0, extra: 0 }; P.S.copy(Q).multiply(TW.setFromAxisAngle(UP, -P.tw)); if (P.S.w < 0) P.S.set(-P.S.x, -P.S.y, -P.S.z, -P.S.w);
    P.lean = 2 * Math.acos(cl(P.S.w)); if (P.lean > 1.05 && Math.abs(P.tw) < 1.2 && left > 0.4) P.extra = Math.PI * 2 * (Math.abs(P.tw) > 0.2 ? Math.sign(P.tw) : rnd(n + 0.4) < 0 ? -1 : 1); w.copy(spun.copy(moving));
  }
  function corkscrew(dt, left) {
    const P = plan; turnBy(P.M, dt * cl((Math.abs(P.M.w) - 0.25) / 0.4)); w.multiplyScalar(Math.exp(-dt * 6)); const go = Math.min((1 - P.u) / Math.max(0.01, left), 1 / (Math.max(OUT, P.lean * 0.16, Math.abs(P.tw) * 0.1) + Math.abs(P.extra) * 0.07)); P.go += (go - P.go) * (1 - Math.exp(-dt * 20)); P.u = Math.min(1, P.u + P.go * dt); const e = soft(P.u);
    Q.copy(I).slerp(P.S, 1 - e); T.setFromAxisAngle(UP, (P.tw + P.extra) * (1 - e)); Q.multiply(T); SW.copy(I).slerp(P.M, 1 - e); Q.premultiply(SW).normalize(); if (P.u >= 1) { Q.identity(); w.set(0, 0, 0); if (left === 0) plan = null; }
  }
  // ---------- feet first ----------
  // Where will they touch something? It follows the path they are flying on, gravity included, and looks for the first wall, ceiling, slope or floor on it
  const shift = new THREE.Vector3(), N = new THREE.Vector3(), F = new THREE.Vector3(), BX = new THREE.Vector3(), MX = new THREE.Matrix4(), GQ = new THREE.Quaternion(), DN = new THREE.Vector3(); let feet = null, fk = 0, lost = 0, stick = 0, touch = null;
  let curl = 0, other = 0; // how fast the path is bending right now, from strafing or the mouse
  // Things that move (a tram, a lift, a sliding wall) are met where they are going to be: how fast they and the runner come together is what counts
  const moves = b => b && b.m && Math.hypot(b.m[0], b.m[1], b.m[2]) > 1e-3;
  function onBox(b, ox, oy, oz, dx, dy, dz, max) {
    const x = ox - b.x, y = oy - b.y, z = oz - b.z; let t0 = 0, t1 = max, k = -1, sg = 0;
    for (let i = 0; i < 3; i++) { const a = b.A[i], o = x * a[0] + y * a[1] + z * a[2], d = dx * a[0] + dy * a[1] + dz * a[2]; if (Math.abs(d) < 1e-8) { if (Math.abs(o) > b.h[i]) return null; continue; } let n = (-b.h[i] - o) / d, f = (b.h[i] - o) / d, s = -1; if (n > f) { [n, f] = [f, n]; s = 1; } if (n > t0) { t0 = n; k = i; sg = s; } t1 = Math.min(t1, f); if (t0 > t1) return null; }
    return k < 0 ? null : { t: t0, x: b.A[k][0] * sg, y: b.A[k][1] * sg, z: b.A[k][2] * sg, box: b };
  }
  function sense(p, far) {
    let s = track(p, far, null); if (s && moves(s.box)) s = null; const all = World.course ? World.course.movers : [], sp = Math.hypot(p.v.x, p.v.y, p.v.z);
    for (const b of all) { if (!moves(b) || Math.hypot(b.x - p.p.x, b.y - p.p.y - 0.95, b.z - p.p.z) > b.r + (sp + 20 + Math.hypot(b.m[0], b.m[1], b.m[2]) * 120) * far) continue; const q = track(p, far, b); if (q && (!s || q.t < s.t)) s = q; }
    return s;
  }
  function track(p, far, box) {
    const m = box ? box.m.map(q => q * 120) : [0, 0, 0]; let x = p.p.x, y = p.p.y + 0.95, z = p.p.z, vy = p.v.y, vx = p.v.x, vz = p.v.z; const h = 0.1, flat = p.state === 'dash'; 
    for (let t = 0; t < far; t += h) {
      const v1 = flat ? vy : Math.max(-85, vy - (vy > 0 ? 26 : 36) * h), bend = curl * h * Math.exp(-t / 0.5), bc = Math.cos(bend), bs = Math.sin(bend), nx = vx * bc + vz * bs, nz = vz * bc - vx * bs, dx = (nx - m[0]) * h, dy = ((vy + v1) / 2 - m[1]) * h, dz = (nz - m[2]) * h, l = Math.hypot(dx, dy, dz); vx = nx; vz = nz; if (l < 1e-4) { vy = v1; continue; }
      const r = box ? onBox(box, x, y, z, dx / l, dy / l, dz / l, l + 1) : World.ray(x, y, z, dx / l, dy / l, dz / l, l + 1, true); // a little further than the step, so that the body's own size is seen in time
      if (r) { const vn = -(dx * r.x + dy * r.y + dz * r.z) / h, size = 0.4 + 0.55 * Math.abs(r.y); if (vn > 1.5) { const X = x + dx / l * r.t, Y = y + dy / l * r.t, Z = z + dz / l * r.t; return { t: Math.max(0, t + r.t / l * h - size / vn), x: r.x, y: r.y, z: r.z, vn, box: r.box, d: (p.p.x - X) * r.x + (p.p.y + 0.95 - Y) * r.y + (p.p.z - Z) * r.z }; } }
      x += dx; y += dy; z += dz; vy = v1;
    } return null;
  }
  // The other way: feel for everything close by, whichever way they are flying. What is nearest in time counts most, and the feet lean to it more the closer it gets
  const FAN = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) if (a || b || c) { const l = Math.hypot(a, b, c); if (Math.abs(a) + Math.abs(b) + Math.abs(c) < 3) FAN.push([a / l, b / l, c / l]); }
  function around(p) {
    const v = p.v, sp = Math.hypot(v.x, v.y, v.z), far = set.aNear * (1 + sp / 30), X = p.p.x, Y = p.p.y + 0.95, Z = p.p.z, found = [];
    for (let i = -1; i < FAN.length; i++) { const d = i < 0 ? [v.x / (sp || 1), v.y / (sp || 1), v.z / (sp || 1)] : FAN[i]; if (i < 0 && sp < 1) continue; const r = World.ray(X, Y, Z, d[0], d[1], d[2], far, true); if (!r) continue;
      const D = r.t * -(d[0] * r.x + d[1] * r.y + d[2] * r.z), go = moves(r.box) ? r.box.m : [0, 0, 0], vn = -((v.x - go[0] * 120) * r.x + (v.y - go[1] * 120) * r.y + (v.z - go[2] * 120) * r.z); if (vn < -4 || D < 0.05) continue; const size = 0.4 + 0.55 * Math.abs(r.y), t = Math.max(0, D - size) / Math.max(5, vn) + 0.25 * (1 - cl(vn / 3)), same = found.find(q => q.x * r.x + q.y * r.y + q.z * r.z > 0.98); if (same) { if (t < same.t) Object.assign(same, { t, d: D, vn, box: r.box }); } else found.push({ x: r.x, y: r.y, z: r.z, t, d: D, vn, box: r.box }); }
    if (!found.length) return null; found.sort((a, b) => a.t - b.t); const A = found[0]; let x = 0, y = 0, z = 0; for (const q of found) { if (q.t > A.t * 1.8 + 0.03 || q.x * A.x + q.y * A.y + q.z * A.z < -0.2 || A.t < 0.12) continue; const k = 1 / (0.06 + q.t) ** 2; x += q.x * k; y += q.y * k; z += q.z * k; }
    const l = Math.hypot(x, y, z) || 1, hits = A.vn > 3; return { t: A.t, x: x / l, y: y / l, z: z / l, vn: A.vn, box: A.box, d: A.d, k: cl((hits ? 1.5 : 1.15) - A.t / 0.8) };
  }
  // The turn that puts the feet on it: standing straight out from the surface, looking the way you go, or up the wall if you go right into it
  function onto(s, out) {
    const c = Math.cos(heading), q = Math.sin(heading); N.set(s.x * c - s.z * q, s.y, s.x * q + s.z * c); const head = cl(-(N.x * way.x + N.z * way.z)), wall = 1 - Math.abs(N.y); if (wall > 0.3) { N.y += (1 - head) * 0.5 * wall * (N.y < -0.2 ? 0 : 1); N.normalize(); } // just brushing a wall: not all the way over, it will be run along
    F.set(0, 0, 1).addScaledVector(UP, wall * (0.25 + 0.9 * head)); F.addScaledVector(N, -F.dot(N)); if (F.lengthSq() < 0.01) F.set(0, 0.2, 1).addScaledVector(N, -N.z - 0.2 * N.y); F.normalize(); BX.crossVectors(N, F); out.setFromRotationMatrix(MX.makeBasis(BX, N, F)); const k = cl(set.aFeet / 50) * (s.k ?? 1); if (k < 1 && N.y < 0.7) out.slerp(I, 1 - k); return out;
  }
  function aimFeet(s) {
    const P = feet = { G: onto(s, new THREE.Quaternion()), M: new THREE.Quaternion(), ax: new THREE.Vector3(1, 0, 0), a: 0, tw: 0, u: 0, go: 0, n: [s.x, s.y, s.z], s }; T.copy(P.G).invert().premultiply(Q); if (T.w < 0) T.set(-T.x, -T.y, -T.z, -T.w);
    const h = Math.hypot(T.x, T.y, T.z); P.a = 2 * Math.atan2(h, T.w); if (h > 1e-4) P.ax.set(T.x / h, T.y / h, T.z / h);
    // Already going round the other way: then go on that way, if there is time
    const turning = moving.dot(P.ax); if (P.a > 0.5 && s.t > 0.3 && turning > 2.2 && P.a > 1.4) P.a -= Math.PI * 2;
    if (s.t > 0.55 && (Math.abs(P.a) > 0.9 || big > 0.35 && air > 0.9)) P.tw = Math.PI * 2 * (moving.y < -0.3 ? -1 : moving.y > 0.3 ? 1 : rnd(n + 0.8) < 0 ? -1 : 1); P.need = s.y > 0.7 ? P.tw ? 1 : cl((Math.abs(P.a) - 0.25) / 0.6) : 1; w.copy(spun.copy(moving));
  }
  // u = 0 to 1 until the feet are there. It comes round in pulls, the more the harder it is to catch the balance
  const wob = () => Math.min(1.5, set.aWob / 100);
  function feetStep(dt, s) {
    const P = feet; if (s) { P.s = s; onto(s, GQ); P.G.slerp(GQ, Math.min(1 - Math.exp(-dt * 12), dt * 9 / Math.max(0.01, P.G.angleTo(GQ)))); } turnBy(P.M, dt * cl((Math.abs(P.M.w) - 0.25) / 0.4)); /* never more than half round, or it would not know which way back */ w.multiplyScalar(Math.exp(-dt * 7)); const left = Math.max(0.05, P.s.t - 0.05), go = Math.min((1 - P.u) / left, 1 / Math.max(0.16, Math.abs(P.a) * 0.07 + Math.abs(P.tw) * 0.05)); P.go += (go - P.go) * (1 - Math.exp(-dt * 22)); P.u = Math.min(1, P.u + P.go * dt);
    const e = soft(cl((P.u - 0.03 - 0.032 * wob() * Math.sin(P.u * Math.PI * 6)) / 0.97)), m = soft(P.u * 1.3);
    Q.setFromAxisAngle(P.ax, P.a * (1 - e)).multiply(P.G); if (P.tw) { T.setFromAxisAngle(UP, P.tw * (1 - soft(cl(P.u / 0.85)))); Q.multiply(T); } SW.copy(I).slerp(P.M, 1 - m); Q.premultiply(SW).normalize();
  }
  // Every drawn frame. p = the runner. Gives back how much of the tumble shows (0 to 1)
  function step(p, dt, act) {
    if (!set.on || act || p.rag || p.crash) { reset(); return 0; } dt = Math.min(dt, 0.05); clock += dt;
    if ((p.state === 'ceil') !== over) { over = !over; T.set(0, 0, over ? -1 : 1, 0); Q.multiply(T); QP.multiply(T); } // running on a ceiling is drawn upside down by itself: what is already turned counts
    const st = p.state, free = FREE(p) || DASH(p) && !p.trick, hs = Math.hypot(p.v.x, p.v.z), fast = cl(hs / 34, 0, 2.2), pc = k => set[k] / 100, turn = swing; aim();
    if (!pv) sp = hs; const gain = hs - sp; sp += gain * (1 - Math.exp(-dt / 0.15)); const hit = pv && Math.hypot(p.p.x - pp.x, p.p.y - pp.y, p.p.z - pp.z) < 4 + Math.hypot(p.v.x, p.v.y, p.v.z) * dt * 3 ? Math.hypot(p.v.x - pv.x, p.v.y - pv.y, p.v.z - pv.z) : 0, up1 = pv ? p.v.y - pv.y : 0; pv = { ...p.v }; pp = { ...p.p };
    // Down on the floor: whatever the body was doing is over, and the next jump starts from a run. A good hop is down for less than one picture, so the runner counts the landings
    since += dt; { const c = p.lands || 0; touched = count !== null && (c !== count || flying && air > 0.12 && st === 'run') && st !== 'slide' && st !== 'surf'; count = c; }
    if (touched) { since = strong = 0; feet = plan = touch = null; stick = lost = other = lie = dive = pend = brace = work = kickT = kicked = shoved = 0; back = false; w.set(0, 0, 0); jolt.set(0, 0, 0); spun.set(0, 0, 0); flying = false; }
    const home = (q = 1) => { Q.slerp(I, (1 - Math.exp(-(touched ? Math.max(dt, 1 / set.aFps) : dt) * 4.6 / Math.max(0.001, set.aRun))) * q); }, hop = 1 - soft((since - 0.1 - set.aRun) / 0.25);
    if (free) {
      if (flying && st === 'dash' && was !== 'dash') { n++; kick(0.35); shoved = 1; pend *= 0.5; calm(); const k = pc('aFling'); w.addScaledVector(tip, 0.5 * k * pc('aFlip')); w.y += -way.x * 0.9 * k * pc('aTwist'); w.addScaledVector(way, (way.x < 0 ? 1 : -1) * Math.abs(way.x) * 0.5 * k * pc('aRoll')); } // dashed while already up: the tumble goes on, and the dash flings it that way
      else if (flying && hit > 7 && was !== 'dash' && st !== 'dash') { n++; kick(cl(0.25 + hit / 22, 0, 1.5)); if (up1 > 5) { shoved = 1; calm(); pend *= 0.5; } } // pushed while already up: a second jump, a hoop
      if (!flying) { // off the ground, a wall, a rail or out of a dash: thrown. The faster, the harder, and never the same way twice
        n++; const hard = was === 'dash' ? 1.6 : was === 'slide' ? 1.25 : was === 'wall' || was === 'surf' ? 1.15 : was === 'grind' ? 1.05 : 0.85, up = cl(p.v.y / 24, 0, 1.6), k = pc('aFling') * hard * (0.25 + 0.75 * fast) * (0.55 + 0.45 * up); big = cl(k); style = n % 5; plan = null; air = 0; if (p.v.y > 3) shoved = 1;
        const s = rnd(n) < 0 ? -1 : 1; back = false; kick(cl((p.v.y > 5 ? 0.3 : 0) + Math.max(0, gain) / 14 + Math.max(0, p.v.y - 13) / 22 + (was === 'dash' ? 0.45 : 0) + fast * 0.2, 0, 1.6)); pend = k * pc('aFlip') * (2.6 + 1.1 * rnd(n + 0.3)); if (back) { w.addScaledVector(tip, -(2.6 + pend * 0.4) * Math.min(1.6, pc('aFlip'))); pend = 0; } w.y += k * pc('aTwist') * s * (1.5 + 1.3 * Math.abs(rnd(n + 0.6))); w.z += k * pc('aRoll') * (was === 'wall' ? -Math.sign(p.wall ? p.wall.x * Math.cos(heading) - p.wall.z * Math.sin(heading) : s) * 2.4 : s * (0.7 + 1.1 * Math.abs(rnd(n + 0.9))));
      }
      if (pend && p.v.y < 3) { const k = pend * (1 - Math.exp(-dt * 7)); w.addScaledVector(tip, k * 1.15); pend -= k; if (pend < 0.01) pend = 0; } if (back) { gone += spun.dot(tip) * dt; if (gone < -2.1) w.multiplyScalar(Math.exp(-dt * 7)); } // about halfway over it slows, hangs upside down, and falls face first
      strong = Math.max(strong, cl(Math.max(gain / 8, (p.v.y - 24) / 10, st === 'dash' ? 1 : 0))); own = hop * (1 - strong); /* a boost still throws them */ if (own > 0.01) home(own); air += dt; w.z += cl(-turn, -6, 6) * 0.9 * pc('aSteer') * dt * 3; w.y += cl(turn, -6, 6) * 0.6 * pc('aSteer') * dt * 3;
    }
    // The ground, if it is coming up. Under 10 m/s nobody slides, so there the body only gets its feet down
    const look = free && p.v.y < -1 && st !== 'dash', g = look ? World.below(p.p.x, p.p.y + 0.5, p.p.z, Math.min(60, Math.max(1 - p.v.y * Math.max(0.32, set.aLie), set.aCork + 1.5))) : null, high = g ? Math.max(0, p.p.y - g.h) : 99, soon = g ? high / -p.v.y : 9, quick = hs >= (plan ? 8 : 10), slides = quick && (!!(p.inp && p.inp.slide) || !!g && g.box && g.box.kind === 'surf');
    // Anything else they are flying at: the feet go there first. Not while the kick of a jump is still throwing them, unless it is close
    let seen = null; const near = set.sense === 'around', feetOn = free && set.aFeet > 0, lead = (near ? 0.85 : set.aAhead) * 1.15 * Math.max(0.5, set.aFeet / 100); curl += ((free ? cl(turn, -5, 5) : 0) - curl) * (1 - Math.exp(-dt * 9)); if (feetOn) { seen = near ? around(p) : sense(p, Math.min(2.2, Math.max(lead, p.v.y < -1 ? Math.min(1.5, set.aCork / -p.v.y) : 0) * (feet ? 1.3 : 1) + 0.15)); if (seen && seen.y > 0.7 && slides) seen = null; }
    // Touched a wall or a ceiling: the feet stay on it for a moment while the legs fold, then it pushes off
    if (feet && feet.s.y < 0.7 && feet.s.t < 0.035 && !touch) { const s = feet.s, m = [p.p.x, p.p.y + 0.95, p.p.z]; touch = { x: s.x, y: s.y, z: s.z, box: s.box, D: m[0] * s.x + m[1] * s.y + m[2] * s.z - s.d, t: 0 }; stick = 0.13; }
    if (touch) { if (moves(touch.box)) { const m = touch.box.m; touch.D += (m[0] * touch.x + m[1] * touch.y + m[2] * touch.z) * 120 * dt; } touch.t += dt; stick -= dt; touch.d = p.p.x * touch.x + (p.p.y + 0.95) * touch.y + p.p.z * touch.z - touch.D; if (touch.t > 0.7 || touch.d > 1.3 || touch.d < -0.5) { touch = null; stick = 0; } else if (stick > 0 && feet && free && !(seen && seen.y > 0.7 && seen.t < 0.25)) seen = { t: 0, x: touch.x, y: touch.y, z: touch.z, vn: 1, d: touch.d }; }
    if (feetOn && seen && !plan) { lost = 0; other = feet && feet.n[0] * seen.x + feet.n[1] * seen.y + feet.n[2] * seen.z < 0.8 ? other + dt : 0; if (hs >= 10 && off && st !== 'dash') { straighten(); if (feet) aimFeet(seen); } const flatOut = seen.y > 0.7 && hs >= 10; if (feet && other > (near ? 0.12 : 0.05)) { other = 0; aimFeet(seen); } else if (!feet && (flatOut ? seen.d - 0.95 < set.aCork || seen.t < 0.35 : seen.t < lead) && (seen.t < 0.4 || air > 0.22 && kicked < 0.45)) aimFeet(seen); } else if (feet && (plan || !free || (lost += dt) > 0.1)) { feet = null; w.copy(moving).multiplyScalar(0.5); if (free) { spun.copy(moving); jolt.add(moving).clampLength(0, 9); } } /* nothing there any more: the turn runs out by itself */ if (feet && !other) feet.n = [feet.s.x, feet.s.y, feet.s.z];
    fk += ((feet ? 1 : 0) - fk) * (1 - Math.exp(-dt * (feet ? 11 : 6)));
    if (free) { if (!plan && g && quick && (slides || !set.aFeet) && soon < 1.6 && (high < set.aCork || slides && soon < set.aLie)) begin(soon); else if (plan && !(g && quick)) { plan = null; w.multiplyScalar(0.3); } if (plan) straighten(); }
    env = free ? strength(air) : 0; const open = env, fall = free && !plan && !feet ? cl((-p.v.y - set.aDiveV) / 14) * cl(air / 0.5) * Math.min(1, pc('aDive')) : 0; dive += (fall - dive) * (1 - Math.exp(-dt * (plan || feet ? 7 : 3.2 * (0.4 + 0.6 * Math.max(0.2, pc('aDive'))))));
    lie += ((free ? plan && slides ? soft((plan.u - 0.15) / 0.6) : 0 : st === 'slide' || st === 'surf' ? lie : 0) - lie) * (1 - Math.exp(-dt * 14));
    brace += ((free && !slides && !set.aFeet && soon < 0.32 ? cl(pc('aReal')) : 0) - brace) * (1 - Math.exp(-dt * 9));
    jolt.multiplyScalar(Math.exp(-dt / 0.18)); kickT *= Math.exp(-dt / 0.32); kicked += (kickT - kicked) * (1 - Math.exp(-dt / 0.05)); shoved *= Math.exp(-dt / (free ? 0.4 : 0.08));
    want.set(0, 0, 0); if (plan && free) { want.copy(w).add(jolt); corkscrew(dt, Math.max(0.02, soon)); work *= Math.exp(-dt * 8); }
    else if (free && feet) { w.clampLength(0, 14); want.copy(w).add(jolt).clampLength(0, 14); if (seen && !other) feetStep(dt, seen); else { feet.s.t = Math.max(0, feet.s.t - dt); feetStep(dt, null); } work *= Math.exp(-dt * 8); }
    else if (free) {
      // Getting upright again, the way a body can with nothing to hold on to: the limbs are swung one way and the rest turns the other. It takes a moment to start, comes in pulls, and the ground coming up makes it urgent
      const real = pc('aReal'); dive *= 1 - cl(brace * dt * 9);
      QI.copy(Q).invert(); if (QI.w < 0) QI.set(-QI.x, -QI.y, -QI.z, -QI.w); const h = Math.hypot(QI.x, QI.y, QI.z); err.set(QI.x, QI.y, QI.z).multiplyScalar(h > 1e-4 ? 2 * Math.atan2(h, QI.w) / h : 0);
      const grip = real * (cl((air - Math.min(set.aT1, set.aT2) * 0.6) / 0.9) * (1 - 0.5 * env) * (back && p.v.y > -8 ? 0.2 : 1) * (0.65 + 0.35 * Math.sin(clock * 6.5)) + 2.5 * brace) * (1 - cl(dive * 1.2)); push.copy(err).multiplyScalar(2.4 * grip).addScaledVector(w, -1.1 * grip); w.addScaledVector(push, dt);
      push.applyQuaternion(QI); err.applyQuaternion(QI); work += (cl(push.length() / 4) * cl(real) - work) * (1 - Math.exp(-dt * 8)); arms -= dt * (Math.sign(push.x) || 1) * (4.5 + 3.5 * work);
      want.copy(w).multiplyScalar(open * (1 + (SPREAD[style] - 1) * cl(real) * (1 - work))).add(jolt); turnBy(Q, dt); w.multiplyScalar(Math.exp(-dt * ((air < set.aT2 ? 0.1 : 0.4) + 3.4 * dive)));
      if (dive > 0.01) { E.set(0, Math.sin(clock * 1.9) * 0.22 * pc('aTwist'), Math.sin(clock * 1.3 + 1) * 0.12 * pc('aRoll')); SW.setFromEuler(E); T.setFromAxisAngle(tip, Math.PI / 2 + Math.atan2(-p.v.y, Math.max(hs, 0.01))).multiply(SW); Q.slerp(T, 1 - Math.exp(-dt * 7 * dive * Math.max(0.3, pc('aDive')))); }
    } else if (st === 'run') { work = dive = brace = lie = 0; air = pend = 0; back = false; plan = null; w.set(0, 0, 0); jolt.set(0, 0, 0); spun.set(0, 0, 0); home(); if (1 - Math.abs(Q.w) < 1e-5) Q.identity(); own = 1;
    } else {
      // Down again: what is left of the corkscrew, or the short way round to upright
      work *= Math.exp(-dt * 8); air = pend = 0; back = false; dive *= Math.exp(-dt * 9); w.set(0, 0, 0); jolt.set(0, 0, 0); if (!plan && 1 - Math.abs(Q.w) > 1e-5) begin(0); if (plan) corkscrew(dt, 0); else { Q.identity(); spun.set(0, 0, 0); }
    }
    // The soles stop at a wall or a ceiling and the body folds up behind them. Only the drawn body: the runner is where they always were
    const on1 = touch || free && feet && feet.s.y < 0.7 && feet.s; if (on1) { const s = on1; DN.set(0, -1, 0).applyQuaternion(Q).applyAxisAngle(UP, heading); const pen = 1.07 * Math.max(0, -(DN.x * s.x + DN.y * s.y + DN.z * s.z)) - s.d; if (pen > 0) shift.set(s.x, s.y, s.z).multiplyScalar(Math.min(0.8, pen)); else shift.multiplyScalar(Math.exp(-dt * 9)); } else shift.multiplyScalar(Math.exp(-dt * 9));
    { T.copy(QP).invert().premultiply(Q); if (T.w < 0) T.set(-T.x, -T.y, -T.z, -T.w); const a = 2 * Math.acos(cl(T.w)), h = Math.hypot(T.x, T.y, T.z); moving.set(T.x, T.y, T.z).multiplyScalar(h > 1e-5 && dt > 0 ? Math.min(14, a / dt) / h : 0); QP.copy(Q); } // how the body is really turning just now
    was = st; flying = free || st === 'air'; const to = free ? 1 : 0; on += (to - on) * (1 - Math.exp(-dt * 3.2 / Math.max(0.01, to ? set.aIn : st === 'run' ? set.aRun : OUT))); return on;
  }
  // A new push does not send you further forward over your own head
  function calm() { const k = w.dot(tip); if (k > 0) w.addScaledVector(tip, -0.7 * k); }
  // ---------- what the arms and legs do. Several ways of being thrown about, a kick, a dive, over onto the back ----------
  const LIMB = ['lean', 'bend', 'nod', 'twist', 'La', 'Lo', 'Le', 'Ra', 'Ro', 'Re', 'Lh', 'Lk', 'Ls', 'Rh', 'Rk', 'Rs'], S = (f, o = 0) => Math.sin(clock * f + o);
  const STYLES = [
    () => ({ lean: 8, bend: -14 + 16 * S(3.1), nod: 14 * S(2.7, 1), twist: 24 * S(2.3), La: 60 + 70 * S(4.7), Lo: 60 + 30 * S(3.9, 1), Le: 34 + 26 * S(5.3), Ra: 30 + 74 * S(4.3, 2.4), Ro: 66 + 30 * S(3.5, 3), Re: 38 + 26 * S(4.9, 2), Lh: 34 + 44 * S(3.7, 0.7), Lk: 58 + 34 * S(4.4), Ls: 16, Rh: 20 + 44 * S(3.4, 3.6), Rk: 60 + 34 * S(4.1, 2.6), Rs: 18 }), // thrown about
    () => ({ lean: 14, bend: 28 + 8 * S(2.2), nod: 18, twist: 14 * S(1.9), La: 62 + 18 * S(3.3), Lo: 24, Le: 84 + 16 * S(2.9), Ra: 54 + 18 * S(3.1, 2), Ro: 28, Re: 88 + 14 * S(3.5, 1), Lh: 92 + 14 * S(2.4), Lk: 112 + 12 * S(3), Ls: 7, Rh: 78 + 16 * S(2.6, 2), Rk: 104 + 14 * S(2.8, 1), Rs: 8 }), // rolled up
    () => ({ lean: -6, bend: -26 + 6 * S(2), nod: -22, twist: 18 * S(1.7), La: 138 + 22 * S(2.9), Lo: 36 + 12 * S(2.3), Le: 22 + 14 * S(3.7), Ra: 122 + 26 * S(2.6, 1.7), Ro: 44 + 12 * S(2.1, 1), Re: 26 + 14 * S(3.3, 2), Lh: -26 + 16 * S(2.7), Lk: 44 + 22 * S(3.1), Ls: 10, Rh: -10 + 18 * S(2.5, 2.2), Rk: 62 + 22 * S(2.9, 1.2), Rs: 12 }), // thrown back
    () => ({ lean: 10, bend: 6 * S(2.8), nod: 10 * S(2.1), twist: 40 + 10 * S(2.6), La: 20 + 30 * S(3.8), Lo: 88 + 12 * S(3), Le: 50 + 20 * S(4.2), Ra: 84 + 26 * S(3.6, 2), Ro: 40, Re: 70 + 16 * S(3.9), Lh: 70 + 18 * S(3), Lk: 86, Ls: 12, Rh: -22 + 18 * S(2.9, 1), Rk: 36 + 18 * S(3.4), Rs: 12 }), // corkscrew
    () => { const a = clock * 5.4; return { lean: 6, bend: 8 * S(3), nod: -8, twist: 12 * S(5.4), La: 60 + 105 * Math.sin(a), Lo: 34 + 20 * Math.cos(a), Le: 20, Ra: 60 - 105 * Math.sin(a), Ro: 34 - 20 * Math.cos(a), Re: 20, Lh: 20 + 46 * Math.sin(a + 1.2), Lk: 46 + 28 * Math.cos(a), Ls: 8, Rh: 20 - 46 * Math.sin(a + 1.2), Rk: 46 - 28 * Math.cos(a), Rs: 8 }; }]; // arms like a windmill
  const DIVE = () => ({ lean: 0, bend: -12, nod: -34, twist: 4 * S(1.9), La: 166 + 5 * S(5.1), Lo: 14, Le: 8 + 5 * S(4.3), Ra: -14 + 5 * S(4.6, 1), Ro: 14, Re: 12, Lh: -8 + 6 * S(4.9), Lk: 10 + 7 * S(5.3), Ls: 5, Rh: -14 + 6 * S(4.5, 2), Rk: 18 + 8 * S(4.9, 2), Rs: 5 }); // one arm ahead
  const KICKED = { lean: -6, bend: -30, nod: -26, twist: 0, La: -50, Lo: 52, Le: 30, Ra: -62, Ro: 46, Re: 24, Lh: -34, Lk: 46, Ls: 6, Rh: -16, Rk: 66, Rs: 8 }; // hips ahead, everything else trailing
  const BACK = { y: 0.34, lean: -52, bend: 26, nod: 22, twist: 0, La: -58, Lo: 34, Le: 8, Ra: 48, Ro: 36, Re: 42, Lh: 84, Lk: 6, Ls: 4, Rh: 126, Rk: 102, Rs: 4 }; // as in the slide itself
  // Righting yourself: both arms go round against the turn, the legs pedal, the chest twists the other way and the head looks for the horizon
  const lim = (v, m) => Math.max(-m, Math.min(m, v)), RIGHT = () => { const side = lim(push.z * 12, 55), tw = lim(-push.y * 14, 50); return { lean: 6, bend: lim(-push.x * 6, 26), nod: lim(err.x * 32, 48), twist: tw, La: 62 + 112 * Math.sin(arms) + tw * 0.5, Lo: 44 + 34 * Math.cos(arms) - side, Le: 14 + 14 * Math.cos(arms), Ra: 62 + 112 * Math.sin(arms + 0.7) - tw * 0.5, Ro: 44 + 34 * Math.cos(arms + 0.7) + side, Re: 14 + 14 * Math.cos(arms + 0.7), Lh: 24 + 46 * Math.sin(arms * 0.8), Lk: 46 - 34 * Math.cos(arms * 0.8), Ls: 10 + Math.abs(side) * 0.3, Rh: 24 - 46 * Math.sin(arms * 0.8), Rk: 46 + 34 * Math.cos(arms * 0.8), Rs: 10 + Math.abs(side) * 0.3 }; };
  const LANDING = { lean: 14, bend: 10, nod: 12, twist: 0, La: 34, Lo: 72, Le: 24, Ra: 22, Ro: 78, Re: 26, Lh: 40, Lk: 34, Ls: 8, Rh: 16, Rk: 26, Rs: 8 }; // legs out for the ground
  // t = the pose the game chose. Gives back the one to show, and lets every joint glide there
  const KEYS = [...LIMB, 'roll', 'y', 'lift', 'sq'], mix = (o, b, k, keys = LIMB) => { for (const q of keys) if (b[q] != null) o[q] = o[q] == null ? b[q] : o[q] + (b[q] - o[q]) * k; };
  // Carried off by a dash: everything that is not the middle of the body trails behind it, whichever way that is
  const FLUNG = () => { const c = way.z, x = way.x, l = Math.max(0, x), r = Math.max(0, -x); return { lean: 40 * c, bend: 10 * c, nod: -22 * c, twist: 14 * x, roll: -52 * x, La: 20 - 84 * Math.max(0, c) + 60 * Math.max(0, -c), Lo: 26 + 66 * r, Le: 22, Ra: 12 - 84 * Math.max(0, c) + 60 * Math.max(0, -c), Ro: 26 + 66 * l, Re: 18, Lh: 26 - 62 * Math.max(0, c) + 30 * Math.max(0, -c), Lk: 34, Ls: 6 + 26 * r - 10 * l, Rh: 6 - 34 * Math.max(0, c) + 40 * Math.max(0, -c), Rk: 46, Rs: 6 + 26 * l - 10 * r }; };
  // Pushed off from behind: hips and legs ahead, the rest trailing, tipped back a little
  const SHOVE = { lean: -14, bend: -12, nod: -8, twist: 0, La: -34, Lo: 50, Le: 32, Ra: -50, Ro: 44, Re: 26, Lh: 42, Lk: 30, Ls: 5, Rh: -2, Rk: 56, Rs: 6 };
  // What the arms and legs do on the way to a surface. The legs always end up pointing at it, and fold up as it comes close
  function footPose() {
    const P = feet, s = P.s, u = P.u, c = Math.cos(heading), q = Math.sin(heading); DN.set(-(s.x * c - s.z * q), -s.y, -(s.x * q + s.z * c)).applyQuaternion(QI.copy(Q).invert()); const to = lim(Math.atan2(DN.z, -DN.y) * 57.3, 180), at = to < -70 ? 70 : lim(to, 105), near = soft(1 - s.t / 0.22), fold = Math.max(soft((0.1 - s.t) / 0.12) * 0.55, stick > 0 ? 1 : 0), done = soft((u - 0.55) / 0.45);
    const k = Math.sin(arms), dir = P.a >= 0 ? 1 : -1, two = (a, b, e) => { const o = {}; for (const z of LIMB) o[z] = a[z] + (b[z] - a[z]) * e; return o; };
    // The legs find it first and pull the rest round, one foot ahead of the other. On the way the arms swing round against the turn and the legs run in the air: aWob says how much
    const a = clock * 11 * dir, i = { lean: 4, bend: -6 + 12 * Math.sin(a), nod: 18, twist: 26 * Math.sin(a + 0.6), La: 80 + 150 * Math.sin(a), Lo: 62 + 44 * Math.cos(a), Le: 6, Ra: 80 + 150 * Math.sin(a + 2.6), Ro: 62 + 44 * Math.cos(a + 2.6), Re: 8, Lh: 26 + 48 * Math.sin(a * 0.85), Lk: 50 - 36 * Math.cos(a * 0.85), Ls: 14, Rh: 26 - 48 * Math.sin(a * 0.85), Rk: 50 + 36 * Math.cos(a * 0.85), Rs: 14 };
    const e = soft(u * 2.6), K = 34 - 16 * near + 84 * fold, w = soft(u * 3) * (1 - done), g = rnd(n + 0.8) < 0 ? -1 : 1; const cat = { lean: 6 * e + 14 * fold, bend: 26 * w + 12 + 16 * fold, nod: 26 * e, twist: 34 * w * g, La: 64 + 40 * w * g, Lo: 62 + 20 * w, Le: 44 - 24 * near, Ra: 64 - 40 * w * g, Ro: 62 + 20 * w, Re: 44 - 24 * near, Lh: at * e + K * 0.5 + 14 * (1 - fold), Lk: K + 8, Ls: 9, Rh: at * e + K * 0.5 - 12 * (1 - fold), Rk: K + 22 * (1 - near), Rs: 9 };
    return two(cat, i, Math.min(1, wob()) * soft(u * 4) * (1 - Math.max(done, near)));
  }
  let st0 = 'run', sole = null, need = 1; // need: already upright over the floor, a small hop keeps the usual jump pose
  function pose(t, p, dt) {
    if (!set.on) return t; let o = { ...t }; const free = FREE(p) || DASH(p) && !p.trick, s = p.state; if (o.y == null && L && L.y != null) o.y = Air.reach(o); if (L && L.y == null && o.y != null) L = { ...L, y: Air.reach(L) };
    if (free) {
      if (s === 'dash') { const f = FLUNG(); if (base) for (const q of KEYS) o[q] = base[q]; mix(o, f, base ? 0.7 : 0.85, [...LIMB, 'roll']); } else base = { ...o };
      const m = cl(set.aFlail / 100) * cl(0.35 + big + air * 0.35) * (0.12 + 0.88 * env) * (s === 'dash' ? 0.5 : 1) * (1 - fk) * (1 - own), k = STYLES[style](), d = DIVE(), far = Math.max(1, set.aFlail / 100); for (const q of LIMB) { const a = o[q] + (((k[q] - o[q]) * far) * m); o[q] = a + (d[q] - a) * cl(dive * 1.15); }
      mix(o, RIGHT(), work * (1 - cl(dive * 1.2)) * (1 - own), LIMB); if (brace > 0.01) mix(o, LANDING, brace * 0.85);
      if (shoved > 0.01 && s !== 'dash' && set.aKick > 0) mix(o, SHOVE, (1 - own) * shoved * (0.55 + 0.45 * Math.min(1, set.aKick / 100)) * Math.max(0, way.z) * (1 - lie)); if (kicked > 0.01 && s !== 'dash') { const k = (1 - own) * kicked * (1 - cl(dive * 1.5)), c = way.z; mix(o, { ...KICKED, lean: KICKED.lean * c, bend: KICKED.bend * c, nod: KICKED.nod * c }, k); o.roll += 20 * way.x * k; }
      if (fk > 0.005 && (feet || sole)) { if (feet) sole = footPose(); mix(o, sole, fk * (1 - own) * (feet ? need = Math.max(feet.need, cl((air - 0.9) / 0.5)) : need) * (s === 'dash' ? 0.7 : 1)); if (feet && o.roll) o.roll *= 1 - fk; } else sole = null;
      if (lie > 0.005) mix(o, BACK, lie, KEYS);
    } else base = null;
    if (s !== st0) { if (!free && !/hang|mantle|crash/.test(s)) { span = s === 'run' ? Math.max(0.1, set.aRun * 2.5) : 0.62; landed = s === 'run' ? span : Math.max(landed, span); } st0 = s; } const quickly = s === 'run' ;
    // Every joint has a speed of its own: it gets going, goes, and settles. So nothing ever starts or stops all at once, whatever the sliders say
    const swift = Math.max(0.002, set.aRun), calmly = 0.27 + (free ? set.aIn * 0.38 * (1 - 0.6 * shoved) : OUT * 0.3) - (free && feet ? fk * 0.5 * Math.max(0, set.aIn * 0.38 * (1 - 0.6 * shoved) - 0.02) : 0)  , tau = quickly ? swift : free ? calmly + (Math.min(calmly, swift + 0.04 * (1 - cl((0.1 - since) / 0.02))) - calmly) * own : calmly; landed = free ? 0.9 : Math.max(0, landed - dt);
    if (L && (free || landed > 0)) { const W = 4.6 / tau, e = Math.exp(-W * dt), late = free ? 0 : 1 - cl(landed / (s === 'run' ? span * 0.4 : 0.25)); for (const q of KEYS) { if (typeof o[q] !== 'number' || typeof L[q] !== 'number') continue; const d = L[q] - o[q], v = speed[q] || 0, k = (v + W * d) * dt; speed[q] = (v - W * k) * e; o[q] += (d + k) * e * (1 - late); } } else speed = {}; L = o; return o;
  }
  // Facing one way and carried another on the ground: it leans the way it goes, not the way it looks
  function carried(t, p) { if (Math.abs(off) < 0.03 || !/run|dash/.test(p.state) || DASH(p) && set.on) return t; const c = Math.cos(off), x = -Math.sin(off); return { ...t, lean: t.lean * (c < 0 ? c * 0.5 : c), nod: t.nod * Math.max(0, c), roll: t.roll - x * t.lean * 0.7 }; }
  let last = null;
  return { ROWS, USUAL, shift, get feet() { return feet; }, step, pose, facing, carried, get heading() { return heading; }, get off() { return off; }, get plan() { return plan; }, reset, Q, get set() { return set; }, use(S) { set = { on: S.aOn !== false }; for (const k in USUAL) set[k] = S[k]; set.fps = S.fps; set.sense = S.aSense === 'around' ? 'around' : 'ahead'; set.aFps = S.aFps; if (Air.duo && first) Air.duo(S); if (first) for (const o of Air.others) o.use(S); last = S; }, last: () => last, seen(t, p, dt) { speed = {}; if (L && dt > 0) for (const q of KEYS) if (typeof t[q] === 'number' && typeof L[q] === 'number') speed[q] = cl((t[q] - L[q]) / dt, -900, 900); L = t; base = null; /* what was already moving keeps its speed */ if (p) st0 = p.state; }, get live() { return set.on && (on > 0.02 || landed > 0.05 || !!plan || !!feet || Q.w < 0.99999); }, get touched() { return touched; }, get since() { return since; }, get own() { return own; }, get dive() { return dive; }, get lie() { return lie; }, strength };
};
const Air = makeAir(true); Air.others = []; // yours. Every ghost beside you gets one of its own, with the same settings
Air.more = () => { const o = makeAir(false); Air.others.push(o); if (Air.last()) o.use(Air.last()); return o; };
// Ready-made sets. The pages themselves are in airhelp.js
Air.DEF = { aFps: 12, aKick: 120, aBack: 75, aT0: 2.1, aT1: 2.3, aT2: 2.7, aT3: 3.5, aFling: 130, aFlip: 20, aTwist: 300, aRoll: 10, aSteer: 10, aReal: 200, aFlail: 130, aDive: 90, aDiveV: 24, aLie: 1, aCork: 12, aFeet: 100, aWob: 25, aAhead: 0.75, aNear: 7, aIn: 0.48, aRun: 0.06 };
Air.SETS = [['Default', Air.DEF], ['Off', { aOn: false }], ['Calm', { aFling: 60, aFlip: 60, aTwist: 50, aRoll: 50, aSteer: 60, aReal: 130, aFlail: 60, aDive: 80, aDiveV: 20, aKick: 50, aBack: 10, aT1: 1.2, aT2: 2 }], ['Usual', {}], ['Wild', { aFling: 200, aFlip: 150, aTwist: 160, aRoll: 160, aSteer: 180, aReal: 10, aFlail: 150, aDive: 80, aDiveV: 22, aKick: 220, aBack: 60, aT0: 0, aT1: 0.3, aT2: 5, aT3: 8 }]];
Air.is = (S, o) => o.aOn === false ? S.aOn === false : S.aOn !== false && Object.keys({ ...Air.USUAL, ...o }).every(k => S[k] === (o[k] ?? Air.USUAL[k]));
// How far each slider goes. S.aRange holds the ones the player picked: { aKick: [0, 30] }. A narrow slider moves in finer steps
Air.same = k => k === 'aT2' ? 'aT1' : k;
Air.limits = k => { const [, , a, b] = Air.ROWS.find(r => r[0] === k); return /fps$/i.test(k) ? [1, 60] : [0, b * 3]; };
Air.span = (S, k) => {
  const [, n, a, b, s] = Air.ROWS.find(r => r[0] === k), q = S.aRange && S.aRange[Air.same(k)], [x, y] = Air.limits(k), own = Array.isArray(q) && q.length === 2 && q.every(Number.isFinite) && q[0] >= x && q[1] <= y && q[1] > q[0], lo = own ? q[0] : a, hi = own ? q[1] : b, least = /fps$/i.test(k) || n.endsWith('%') ? 1 : s >= 1 ? 0.1 : 0.01; let st = s;
  if (own && hi - lo < b - a) { st = least; const most = s * (hi - lo) / (b - a) * 1.0001; for (let e = -2; e <= 2; e++) for (const m of [1, 2, 5]) { const v = m * 10 ** e; if (v >= least && v <= most && v < s) st = Math.max(st, v); } st = Math.min(st, s); }
  const off = v => Math.abs((v - lo) / st - Math.round((v - lo) / st)) > 1e-6; if (off(S[k]) || off(hi)) st = least; return { lo, hi, st: +st.toFixed(2), own };
};
Air.clampAll = S => { for (const r of Air.ROWS) if (r.length > 2) { const { lo, hi } = Air.span(S, r[0]); S[r[0]] = +Math.min(hi, Math.max(lo, S[r[0]])).toFixed(2); } };
// Only what fits: a range that is no range at all is dropped. lo and hi empty = the usual one again
Air.setRange = (S, k, lo, hi) => { S.aRange = { ...(S.aRange || {}) }; const row = Air.ROWS.find(r => r[0] === k), [x, y] = Air.limits(k), d = v => +Math.min(y, Math.max(x, v)).toFixed(2); if (!Number.isFinite(lo) || !Number.isFinite(hi)) delete S.aRange[k]; else { lo = d(lo); hi = d(hi); if (lo > hi) [lo, hi] = [hi, lo]; if (hi - lo < (row[4] >= 1 ? 1 : 0.05)) return false; if (lo === row[2] && hi === row[3]) delete S.aRange[k]; else S.aRange[k] = [lo, hi]; } return true; };
