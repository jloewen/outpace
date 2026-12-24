// One attempt at a level: the clock, the gates, the line of lights, falling off. No rendering or input in here.
class Run {
  constructor(course) {
    this.c = course; this.gates = course.gates; this.on = () => {}; const R = course.route;
    // How high the line runs around each stretch, so we can tell "above the line" from "far above it"
    this.top = R.map((q, n) => { let y = q[1]; for (const s of [-1, 1]) for (let k = n + s, d = 0; k >= 0 && k < R.length && d < 90; k += s) { d += Math.hypot(R[k][0] - R[k - s][0], R[k][2] - R[k - s][2]); y = Math.max(y, R[k][1]); } return y; });
    this.reset();
  }
  reset() { this.t = 0; this.going = false; this.done = false; this.at = 0; this.splits = [0]; this.falls = 0; this.misses = 0; this.miss = 0; this.streak = 0; this.tickN = 0; this.high = 0; this.got = new Set(); this.stam = [TUNE.stamina]; this.from = -1; this.tries = 0; }
  get next() { return this.gates[Math.min(this.at + 1, this.gates.length - 1)]; }
  get left() { return this.gates.length - 1 - this.at; }
  // Where you stand if you come back to gate n
  put(player, n = this.at) { const g = this.gates[n], [x, y, z] = g.stand; player.reset({ x, y, z }); player.spawn = { x, y, z }; player.safe = { x, y, z }; const s = Math.sin(g.yaw), c = Math.cos(g.yaw); player.dir = { x: -s, z: -c }; this.tries = this.from === n ? this.tries + 1 : 0; this.from = n; if (n) player.stam = Math.min(TUNE.stamina, Math.max(TUNE.dashCost + TUNE.jumpCost, this.stam[n] ?? 0) + this.tries * 0.7); player.mercy = this.tries > 2; /* what you had when you passed it, always enough for a dash and an air jump, more each time you have to try again, and from the fourth try it recharges by itself up to the next checkpoint */ this.miss = 0; this.streak = 0; this.high = 0; return g.yaw; }
  // Did the step a -> b go through gate g? 1 = through it, -1 = past it on the outside, 0 = neither
  cross(g, a, b, player) {
    if (g.room) return b.x > g.room[0][0] && b.x < g.room[1][0] && b.y > g.room[0][1] && b.y < g.room[1][1] && b.z > g.room[0][2] && b.z < g.room[1][2] ? 1 : 0; // a finish you can reach from any side
    const N = g.n, rel = q => [q.x - g.p[0], q.y - g.p[1], q.z - g.p[2]], A = rel(a), B = rel(b), s0 = A[0] * N[0] + A[1] * N[1] + A[2] * N[2], s1 = B[0] * N[0] + B[1] * N[1] + B[2] * N[2];
    const wide = N[1] ? Math.hypot(B[0], B[2]) : Math.abs(B[0] * N[2] - B[2] * N[0]), inside = g.zones ? g.zones.some(z => b.x > z[0] && b.x < z[2] && b.z > z[1] && b.z < z[3]) : wide <= g.side && (N[1] || (B[1] > -9 && B[1] < g.up)); // zones: a gate you fall through counts only inside its well, or on the way beside it
    if (g.near && player.ground && inside && Math.hypot(b.x - g.stand[0], b.z - g.stand[2]) < 9 && Math.abs(b.y - g.stand[1]) < 5) return 1;
    if (s0 >= 0 || s1 < 0) return 0; return inside ? 1 : g.zones ? (wide < 400 ? -1 : 0) : wide < 70 && B[1] > -9 ? -1 : 0;
  }
  // a = where the player was a tick ago
  step(a, player, dt) {
    if (this.done) return; const b = player.p; if (!this.going) { if (player.speed > 0.8 || !player.ground) this.going = true; else return; }
    this.t += dt; const n = this.at + 1, g = this.gates[n], hit = this.cross(g, a, b, player);
    if (hit > 0) { this.at = n; this.miss = 0; this.splits[n] = this.t; player.give(TUNE.gateRefill); player.mercy = false; this.stam[n] = player.stam; if (g.kind === 'finish') { this.done = true; player.heavy = 0; this.on('finish', this.t); } else this.on('gate', n); return; }
    // Gates count in order. Go past one on the outside and you have a moment to turn round before you're set down in front of it
    if (!this.miss && (hit < 0 || (n + 1 < this.gates.length && this.cross(this.gates[n + 1], a, b, player) > 0))) { this.miss = 2; this.on('miss', n); }
    if (this.miss > 0 && (this.miss -= dt) <= 0) { this.misses++; this.t += 3; this.on('missed', n); return; }
    this.line(a, player);
    if (b.y < this.gates[this.at].dead) { this.falls++; this.on('fall', this.at); }
  }
  // Lights along the line top your speed up. Far above or beside the line the air gets heavy and brings you back down to it
  line(a, player) {
    const b = player.p, L = this.c.lights, g0 = this.gates[this.at].route, g1 = this.next.route;
    for (let k = 0; k < L.length; k++) {
      const q = L[k]; if (q.route < g0 - 2 || q.route > g1 + 3 || this.got.has(k)) continue; const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / l2));
      if (Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z) > 3.6 || Math.abs(b.y + 0.9 - q.y) > 4) continue;
      this.got.add(k); this.streak = this.lastLight === k - 1 ? this.streak + 1 : 1; this.lastLight = k; if (player.speed > 4 && player.speed < 85) player.setH(player.v.x, player.v.z, player.speed + player.gain(2.4)); if (player.combo > 0) player.comboT = Math.min(TUNE.comboTime, player.comboT + 0.5); this.on('light', this.streak); break;
    }
    if (this.c.def.free || this.tickN++ % 6) return; const R = this.c.route; let best = 1e9, top = 0;
    for (let k = Math.max(1, g0 - 2); k < Math.min(R.length, g1 + 4); k++) { const p = R[k - 1], q = R[k], dx = q[0] - p[0], dz = q[2] - p[2], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((b.x - p[0]) * dx + (b.z - p[2]) * dz) / l2)), d = Math.hypot(p[0] + dx * t - b.x, p[2] + dz * t - b.z); if (d < best) { best = d; top = Math.max(this.top[k - 1], this.top[k]); } }
    for (const w of this.c.alts || []) if (w.at >= g0 - 2 && w.at <= g1 + 4) for (let k = 1; k < w.r.length; k++) { const p = w.r[k - 1], q = w.r[k], dx = q[0] - p[0], dz = q[2] - p[2], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((b.x - p[0]) * dx + (b.z - p[2]) * dz) / l2)), d = Math.hypot(p[0] + dx * t - b.x, p[2] + dz * t - b.z); if (d < best) { best = d; top = Math.max(top, p[1], q[1]); } } // the other lanes of a split count just as much
    this.high = b.y - top; const over = Math.max(0, this.high - (this.c.def.lid || Run.LID)) / 18, side = Math.max(0, best - 42) / 25; player.heavy = player.carry > 0 && player.airT < 3 ? 0 : Math.min(1, Math.max(over, side));
  }
}
Run.LID = 26;
