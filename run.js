// One attempt at a level: the clock, the gates, the line of lights, falling off. No rendering or input in here.
class Run {
  constructor(course) {
    this.c = course; this.gates = course.gates; this.on = () => {}; const R = course.route;
    // How high the line runs around each stretch, so we can tell "above the line" from "far above it"
    this.top = R.map((q, n) => { let y = q[1]; for (const s of [-1, 1]) for (let k = n + s, d = 0; k >= 0 && k < R.length && d < 90; k += s) { d += Math.hypot(R[k][0] - R[k - s][0], R[k][2] - R[k - s][2]); y = Math.max(y, R[k][1]); } return y; });
    this.reset();
  }
  reset() { this.part = false; this.t = 0; this.going = false; this.done = false; this.at = 0; this.splits = [0]; this.falls = 0; this.misses = 0; this.miss = 0; this.streak = 0; this.tickN = 0; this.high = 0; this.got = new Set(); this.from = -1; this.tries = 0; this.snap = null; this.hold = 0; this.putT = -9; this.quick = 0; this.fell = false; World.lapTo(0); }
  get lap() { return (this.gates[this.at].lap || 0) + 1; }
  get next() { return this.gates[Math.min(this.at + 1, this.gates.length - 1)]; }
  get left() { return this.gates.length - 1 - this.at; }
  // Where you are if you come back to gate n: as you went through it, with the same speed, after a short countdown (hold) that the clock has already paid for.
  // still = standing in front of it instead. So does a gate that sends you straight down again, the third time
  put(player, n = this.at, still = false) {
    if (still && this.hold > 0) this.t -= Run.WAIT; this.hold = 0; const k = this.snap && this.snap.n === n ? this.snap : null; if (this.fell) { this.quick = this.t - this.putT < 3 ? this.quick + 1 : 0; this.fell = false; } if (this.quick > 1) { this.quick = 0; still = true; }
    const yaw = this.stand(player, n); if (!k || still) { this.putT = this.t; return yaw; }
    player.p = { ...k.p }; player.v = { ...k.v }; player.dir = { ...k.dir }; player.ground = k.ground; player.state = k.ground ? 'run' : 'air'; player.stam = Math.max(player.stam, k.stam); player.ride = k.ride; player.carry = k.carry; player.loose = k.loose; this.t += Run.WAIT; this.hold = Run.WAIT; this.putT = this.t; return k.yaw === undefined ? yaw : k.yaw;
  }
  keep(player, n) { const p = player; this.snap = p.rag || p.crash || Math.hypot(p.v.x, p.v.y, p.v.z) < 5 ? null : { n, p: { ...p.p }, v: { ...p.v }, dir: { ...p.dir }, ground: p.ground, stam: p.stam, ride: p.ride, carry: p.carry, loose: p.loose }; }
  stand(player, n) { const g = this.gates[n]; if (g.lap !== undefined) World.lapTo(g.lap); const [x, y, z] = g.stand; player.reset({ x, y, z }); player.spawn = { x, y, z }; player.safe = { x, y, z }; const s = Math.sin(g.yaw), c = Math.cos(g.yaw); player.dir = { x: -s, z: -c }; this.tries = this.from === n ? this.tries + 1 : 0; this.from = n; player.stam = Math.min(TUNE.stamina, this.t > 0 ? TUNE.backStam : TUNE.startStam); player.mercy = this.tries > 2; /* a level starts slowly, and a fall costs you whatever you had saved up. From the fourth try at one spot it recharges by itself up to the next checkpoint, so nobody gets stuck */ this.miss = 0; this.streak = 0; this.high = 0; return g.yaw; }
  // Did the step a -> b go through gate g? 1 = through it, -1 = past it on the outside, 0 = neither
  cross(g, a, b, player) {
    if (g.room) return b.x > g.room[0][0] && b.x < g.room[1][0] && b.y > g.room[0][1] && b.y < g.room[1][1] && b.z > g.room[0][2] && b.z < g.room[1][2] ? 1 : 0; // a finish you can reach from any side
    const N = g.n, rel = q => [q.x - g.p[0], q.y - g.p[1], q.z - g.p[2]], A = rel(a), B = rel(b), s0 = A[0] * N[0] + A[1] * N[1] + A[2] * N[2], s1 = B[0] * N[0] + B[1] * N[1] + B[2] * N[2];
    const wide = N[1] ? Math.hypot(B[0], B[2]) : Math.abs(B[0] * N[2] - B[2] * N[0]), inside = g.zones ? g.zones.some(z => b.x > z[0] && b.x < z[2] && b.z > z[1] && b.z < z[3]) : wide <= g.side && (N[1] || (B[1] > -7 && B[1] < g.up)); // zones: a gate you fall through counts only inside its well, or on the way beside it
    if (g.near && player.ground && inside && Math.hypot(b.x - g.stand[0], b.z - g.stand[2]) < 9 && Math.abs(b.y - g.stand[1]) < 5) return 1;
    if (s0 >= 0 || s1 < 0) return 0; return inside ? 1 : g.zones ? (wide < 400 ? -1 : 0) : wide < 70 && B[1] > -9 ? -1 : 0;
  }
  // a = where the player was a tick ago
  step(a, player, dt) {
    if (this.done) return; this.hold = 0; const b = player.p; if (!this.going) { if (player.speed > 0.8 || !player.ground) this.going = true; else return; }
    this.t += dt; const n = this.at + 1, g = this.gates[n], hit = this.cross(g, a, b, player);
    if (hit > 0) { if (g.lap !== undefined && g.kind !== 'finish') World.lapTo(g.lap, this.t); if (g.kind === 'finish' && !this.whole(n)) { this.misses++; this.on('missed', this.at); return; } this.at = n; this.miss = 0; this.splits[n] = this.t; player.give(TUNE.gateRefill); player.mercy = false; if (g.kind === 'finish') { this.done = true; player.heavy = 0; this.on('finish', this.t); } else { this.keep(player, n); this.on('gate', n); } return; }
    // Gates count in order. Go past one on the outside and you have a moment to turn round before you're set down in front of it. With laps you go back to the last one you did pass, so no part of a lap can be left out. The same goes for flying straight to a later gate
    const cut = !g.home && this.gates.slice(n + 1).some(q => !q.home && q.lap === g.lap && this.cross(q, a, b, player) > 0); if (!this.miss && (hit < 0 || cut)) { this.miss = 2; this.cutting = cut; this.on('miss', n); }
    if (this.miss > 0 && (this.miss -= dt) <= 0) { this.misses++; this.t += 3; this.on('missed', (this.cutting || this.c.laps > 1) && !this.c.def.endless ? this.at : n); return; }
    this.line(a, player);
    if (b.y < this.gates[this.at].dead) { this.falls++; this.fell = true; this.on('fall', this.at); }
  }
  // The last check before a finish counts: every gate before this one has a time of its own, each later than the one before. part = it was started from the middle on purpose, for practice
  whole(n) { if (this.part) return true; for (let k = 1; k < n; k++) if (!(this.splits[k] > 0) || this.splits[k] < this.splits[k - 1]) return false; return true; }
  // Lights along the line top your speed up. Far above or beside the line the air gets heavy and brings you back down to it
  line(a, player) {
    const b = player.p, L = this.c.lights, g0 = this.gates[this.at].route, g1 = this.next.route;
    for (let k = 0; k < L.length; k++) {
      const q = L[k]; if (q.route < g0 - 2 || q.route > g1 + 3 || this.got.has(k)) continue; const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / l2));
      if (Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z) > 3.6 || Math.abs(b.y + 0.9 - q.y) > 4) continue;
      this.got.add(k); this.streak = this.lastLight === k - 1 ? this.streak + 1 : 1; this.lastLight = k; if (player.speed > 4 && player.speed < 85) player.setH(player.v.x, player.v.z, player.speed + player.gain(2.4 * TUNE.lights)); if (player.combo > 0) player.comboT = Math.min(TUNE.comboTime, player.comboT + 0.5); this.on('light', this.streak); break;
    }
    if (this.c.def.free || this.tickN++ % 6) return; const R = this.c.route; let best = 1e9, top = 0;
    for (let k = Math.max(1, g0 - 2); k < Math.min(R.length, g1 + 4); k++) { const p = R[k - 1], q = R[k], dx = q[0] - p[0], dz = q[2] - p[2], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((b.x - p[0]) * dx + (b.z - p[2]) * dz) / l2)), d = Math.hypot(p[0] + dx * t - b.x, p[2] + dz * t - b.z); if (d < best) { best = d; top = Math.max(this.top[k - 1], this.top[k]); } }
    for (const w of this.c.alts || []) if (w.at >= g0 - 2 && w.at <= g1 + 4) for (let k = 1; k < w.r.length; k++) { const p = w.r[k - 1], q = w.r[k], dx = q[0] - p[0], dz = q[2] - p[2], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((b.x - p[0]) * dx + (b.z - p[2]) * dz) / l2)), d = Math.hypot(p[0] + dx * t - b.x, p[2] + dz * t - b.z); if (d < best) { best = d; top = Math.max(top, p[1], q[1]); } } // the other lanes of a split count just as much
    this.high = b.y - top; const over = Math.max(0, this.high - (this.c.def.lid || Run.LID)) / 18, side = Math.max(0, best - 42) / 25; player.heavy = this.c.def.light || player.carry > 0 && player.airT < 3 ? 0 : Math.min(1, Math.max(over, side));
  }
}
Run.LID = 26; Run.WAIT = 1.5; // seconds of countdown before you go on from a checkpoint
// A launch point for practice, chosen by hand. s = { side: -1..1, fore: -1..1, up, back (meters), turn, tilt (degrees) }. Gives where you start, which way you fly, and if checkpoint n is already behind you
Run.SPOT = { side: 0, fore: 0, up: 0, back: 0, turn: 0, tilt: 0 };
Run.high = g => g.n[1] ? 0 : Math.max(4, Math.min(40, Math.floor(g.up + 1)));
Run.launch = (c, n, s) => {
  const g = c.gates[n], D = Math.PI / 180, yaw = Math.hypot(g.n[0], g.n[2]) > 0.1 ? Math.atan2(-g.n[0], -g.n[2]) : g.yaw, f = [-Math.sin(yaw), -Math.cos(yaw)];
  if (g.n[1]) { // one you fall through: anywhere above its opening
    const z = (g.zones || []).find(z => g.p[0] > z[0] && g.p[0] < z[2] && g.p[2] > z[1] && g.p[2] < z[3]), w = z ? Math.max(1, Math.min(z[2] - z[0], z[3] - z[1]) / 2 - 2) : Math.min(20, g.side - 2), x = z ? (z[0] + z[2]) / 2 : g.p[0], y = z ? (z[1] + z[3]) / 2 : g.p[2];
    return { p: [x + (-f[1] * s.side + f[0] * s.fore) * w, g.p[1] + 3 + s.back, y + (f[0] * s.side + f[1] * s.fore) * w], dir: [0, -1, 0], past: false, wide: w };
  }
  let p = [g.p[0], g.p[1] - 4, g.p[2]], d = [f[0], f[1]], left = s.back; const R = c.route, w = Math.max(1, g.side - 2);
  for (let k = Math.min(g.route, R.length - 1), stop = n > 0 ? c.gates[n - 1].route : 0; left > 0 && k > stop; k--) { const a = R[k], b = R[k - 1], l = Math.hypot(a[0] - b[0], a[2] - b[2]); if (l < 0.5) continue; const m = Math.min(l, left) / l; d = [(a[0] - b[0]) / l, (a[2] - b[2]) / l]; p = a.map((v, q) => v + (b[q] - v) * m); left -= l; }
  const side = [d[0], d[1]], gx = g.p[0] - p[0] + side[1] * s.side * w, gz = g.p[2] - p[2] - side[0] * s.side * w, gl = Math.hypot(gx, gz); if (s.back >= 2 && gl > 4) d = [gx / gl, gz / gl]; // from further back you fly at the checkpoint, also round a corner
  const a = s.turn * D, t = s.tilt * D, C = Math.cos(a), S = Math.sin(a), x = d[0] * C - d[1] * S, z = d[1] * C + d[0] * S, k = Math.cos(t);
  return { p: [p[0] - side[1] * s.side * w, p[1] + Math.min(s.up, Run.high(g)), p[2] + side[0] * s.side * w], dir: [x * k, Math.sin(t), z * k], past: s.back < 2, wide: w };
};

// Everything somebody pressed during one run, tick by tick. Played back through the same level it gives the same run again, so it is the proof that a
// time was run and not typed. Where you push is rounded to 512 directions and 7 strengths, how fast the view turns to 120 steps and the moment of a jump to a thousandth of a second, both here and in the game, so the two never differ
class Tape {
  constructor(tricks) { this.b = []; this.n = 0; this.run = 0; this.s = [0, 0, 0, 0, 0, 0]; this.face = 0; this.tricks = (tricks || []).slice(0, 3); this.back = 0; }
  static push(q, m, face) { const a = q * Math.PI / 256; return { x: m ? Math.sin(a) * m / 7 : 0, z: m ? Math.cos(a) * m / 7 : 0, face: face * Math.PI / 256 }; }
  static spin(v) { return Math.max(-127, Math.min(127, Math.round(v * 20))); } // radians a second, in twentieths
  // The player's wish this tick. Written down, and handed back rounded
  add(w, hold, press, face, turn = 0, off = 0) {
    const m = Math.min(7, Math.round(Math.hypot(w.x, w.z) * 7)), q = m ? Math.round(Math.atan2(w.x, w.z) / Math.PI * 256) & 511 : this.s[0], t = press.trick || press.trick2 || press.trick3; if (t) this.face = Math.round(face / Math.PI * 256) & 511;
    const btn = (hold.jump ? 1 : 0) | (hold.slide ? 2 : 0) | (press.jump ? 4 : 0) | (press.dash ? 8 : 0) | (press.slide ? 16 : 0) | (t ? 32 : 0) | (press.trick2 ? 64 : press.trick3 ? 128 : 0), u = Tape.spin(turn), e = press.jump ? Math.max(0, Math.min(50, Math.round(off * 1000))) : 0, s = [q, m | this.back | (w.side ? 16 : 0) | (e ? 64 : 0), btn, this.face, u, e]; this.back = 0; // back: 8 = put back at the checkpoint before this tick, 32 = and set down standing
    if (this.n && s.every((v, i) => v === this.s[i]) && this.run < 4000 && !(s[1] & 40)) this.run++; else { this.flush(); this.s = s; this.run = 1; } this.n++; return { ...Tape.push(q, m, this.face), side: !!w.side, turn: u / 20, jumpOff: e / 1000 };
  }
  // One state and how long it lasted: a first byte with what changed and a short length, then only the parts that changed
  flush() {
    if (!this.run) return; const o = this.old || [0, 0, 0, 0, 0, 0], s = this.s, d = ((s[0] - o[0] + 768) & 511) - 256, small = d > -128 && d < 128, r = this.run, spin = s[4] !== o[4], c = (small ? spin ? 3 : s[0] !== o[0] ? 1 : 0 : 2) | (s[1] !== o[1] || s[2] !== o[2] || s[5] !== o[5] ? 4 : 0) | (s[3] !== o[3] ? 8 : 0); // 3 = a small turn of the push, and how fast the view turns
    this.b.push(c | (r < 16 ? r : 0) << 4); if (r > 15) this.b.push(r >> 8, r & 255); if ((c & 3) === 2) this.b.push(s[0] >> 8 | (spin ? 2 : 0), s[0] & 255); else if (c & 3) this.b.push(d + 128); if (c & 2 && spin) this.b.push(s[4] + 128); if (c & 4) { this.b.push(s[1], s[2]); if (s[5]) this.b.push(s[5]); } if (c & 8) this.b.push(s[3] >> 8, s[3] & 255); this.old = s; this.run = 0;
  }
  text() { this.flush(); let t = ''; for (let i = 0; i < this.b.length; i += 4096) t += String.fromCharCode(...this.b.slice(i, i + 4096)); return this.tricks.join(',') + '|' + btoa(t); }
  static ok(t) { return typeof t === 'string' && t.length < 150000 && /^[a-z0-9,-]*\|[A-Za-z0-9+/=]+$/i.test(t); }
  // Plays it back. Gives the time it really takes, or 0 if it does not reach the finish
  static play(course, text, seen) {
    const [tr, code] = text.split('|'), B = atob(code), at = i => B.charCodeAt(i), run = new Run(course), p = new Player(), tricks = tr ? tr.split(',') : undefined, DT = 1 / 120, s = [0, 0, 0, 0, 0, 0]; let i = 0, n = 0;
    run.on = (e, k) => { if (e === 'fall') run.put(p); else if (e === 'missed') run.put(p, k); }; run.reset(); p.light = !!(course.def && course.def.light); run.put(p);
    while (i < B.length) {
      const h = at(i++); let r = h >> 4; if (!r) { r = at(i) << 8 | at(i + 1); i += 2; } { const k = h & 3; let spin = k === 3; if (k === 2) { spin = !!(at(i) & 2); s[0] = (at(i) & 1) << 8 | at(i + 1); i += 2; } else if (k) s[0] = s[0] + at(i++) - 128 & 511; if (spin) s[4] = at(i++) - 128; } if (h & 4) { s[1] = at(i++); s[2] = at(i++); s[5] = s[1] & 64 ? at(i++) : 0; } if (h & 8) { s[3] = (at(i) << 8 | at(i + 1)) & 511; i += 2; } if (!(r > 0) || (n += r) > 120 * 1200) return 0;
      for (let k = 0; k < r; k++) { if (k === 0 && s[1] & 40) { if (s[1] & 8) run.put(p); if (s[1] & 32) run.put(p, undefined, true); } const b = s[2], prev = { ...p.p }; World.clock(run.t); p.step({ ...Tape.push(s[0], Math.min(7, s[1] & 7), s[3]), side: !!(s[1] & 16), turn: Math.max(-127, s[4]) / 20, jumpOff: Math.min(50, s[5]) / 1000, jump: !!(b & 1), slide: !!(b & 2), jumpP: !!(b & 4), dashP: !!(b & 8), slideP: !!(b & 16), trickP: !!(b & 32), trickN: b & 64 ? 2 : b & 128 ? 3 : 0, tricks }, DT); run.step(prev, p, DT); if (seen) seen(p, run); if (run.done) return run.t; }
    }
    return 0;
  }
}
