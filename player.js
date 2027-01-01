// Movement controller. Units are meters and seconds. No rendering in here.
// Every number that shapes the feel lives in TUNE.
const TUNE = {
  hopT: 1,                                 // 0 = hops as before 3.50, 1 = the numbers below. With dev mode on all of them have a slider under Settings, B-hop (hopset.js)
  hbFirst: 2, hbStep: 0.15, hbCurve: 1.45, hbMost: 27,    // speed from the first hop, what each hop in a row adds to that, how sharply it builds up, and the most one hop pays
  hbTime: 0.055, hbLoss: 95, hbKeep: 5,                    // how early or late a press still counts, the % lost at the edge of that, and the % of the chain a bad hop leaves
  hbDrag: 0.45, hbTop: 3000, hbW: 0.5, hbPush: 4,          // drag in the air past 45, top speed, what turning with W held costs, and the speed W can give you from a standstill
  hsPay: 3, hsChain: 0.2, hsAlone: 30,                  // speed a second from a perfect strafe, what each hop in a row adds, and the % it pays before the first hop
  hsSlow: 230, hsFast: 40, hsRoom: 70, hsFall: 3.8,          // the best turn speed at 10 m/s and at 100 m/s in degrees a second, how far off it still pays (%), and how steeply it falls off
  hsJerk: 30, hsFlick: 3.5, hsLock: 0.3, hsSwap: 50,       // how even the turn must be, how many times the best speed is a flick, how long a flick costs you, and what a swap of sides keeps (%)
  repKeep: 0.55,                           // how much of the last payout each repeat of the same move keeps
  hbStam: 10,                              // the % of the usual stamina you win back while hopping and strafing
  hsTurn: 1, hsHop: 50, hsBase: 0,                         // how well your path follows the view, the extra a hop pays after a good strafe (%), and how much of the usual game's strafe speed is left (%)
  run: 12.5, accel: 80, stop: 62,          // ground running
  overDecay: 4,                            // how fast speed above `run` bleeds off on foot
  jump: 13, gravUp: 26, gravDown: 36, fall: 62,    // jump arc: rise soft, fall quick
  dropPush: 16, dropPull: 70, dropMax: 85, // fast fall: the shove down when you press it, extra gravity while held, and its top speed
  apex: 0.6, coyote: 0.12, buffer: 0.13,
  airAccel: 42, airTurn: 1,                // steering without losing speed. With W held you turn slowly in the air: left and right alone turn you properly (strafe)
  dash: 28, dashTime: 0.72, airDash: 36, airDashTime: 0.5, // speed of the burst; it eases back to a little over what you came in with
  winStart: 0.52, winEnd: 0.82,            // perfect dash-jump window, as a fraction of the dash
  boost: 24, boostUp: 15,                // what a perfect dash jump pays
  stamina: 3, dashCost: 1, jumpCost: 0.6,  // one bar for dashes and air jumps, measured in dashes
  startStam: 1, backStam: 1.5,            // levels only: what you set off with, and what you have after a fall, however much you had before
  gateRefill: 0.5,                         // what a checkpoint gives back
  sLevel: 100, sSand: 150,                 // what the stamina moves win (sa_ and sc_ below) is worth in a level and in the sandbox, in %
  sRepA: 30, sRepB: 60, sMult: 5,          // how much of it is left each time you repeat a simple move or a hard one (%), and what every level of the combo adds (%)
  refillFast: 0.6,                         // the share any move still pays at 90 and over (from 40 it starts to fall). For the sandbox and levels marked lean: elsewhere it cost too many runs
  stamRegen: 2.5, stamRegenAir: 12,           // sandbox only: seconds to win back one dash by itself, on the ground and in the air
  wallTime: 2.4,                           // seconds you can run along one wall. Wall runs and wall jumps cost no stamina
  slideFric: 1.6, slideGrav: 30, slideUp: 0.2, slideDrag: 0.0006, slideTurn: 3, slideKick: 3,
  landPay: 11, landWin: 0.09,               // clean landing: the most it pays, and how long before touchdown you may press slide
  hop: 7, hopWin: 0.13,                   // bunny hop: speed for jumping again right as you land. Most of it when you are slow and have little combo, none by 50 m/s
  landSlope: 10,                           // the most forward speed a fall onto a slope can turn into
  wallOut: 11.5, wallUp: 15, wallGrav: 0.2, wallBoost: 9, // wall jump: away from the wall, up, and speed added the way you were going (more if timed well)
  hoop: 1, hoopAdd: [10, 18, 30], hoopMin: [32, 48, 66], // hoop strength: speed added and least speed you leave with, for one, two and three rings
  crash: 27, crashGrace: 0.14,             // head-on speed that floors you, and the time you get to jump out of it
  splat: 1.6,                              // seconds of falling flat out (faster than 78, so holding fast fall for some 160 m) before level ground floors you. A slope, or sliding right as you land, saves you
  ledgeKick: 6,                            // slide off a ledge grab
  launch: 34, launchGain: 0,                // launch lips: the same push up at any speed, on top of all the speed you bring. So a ramp gives a slow runner a lot, a fast one next to nothing, and never takes any away
  bounce: 0.85, padUp: 1.15, bounceTired: 0.7,           // pads give back this much of your fall; each repeat bounce is weaker until you do something skillful
  bouncePerfect: 1.12,                     // unless you press jump right as you land on one
  steep: 0.75,                             // ground flatter than this (surface normal) can be run up; steeper drains you and slides you down
  soft: 45, maxSpeed: 120,                 // past soft, air drag grows so speed stays steerable
  railGrab: 1.9, railFric: 0.4, railHop: 12,  // rails: how near you have to come down to land on one, how little they slow you, and the sideways push of a jump to the next one
  ceilMin: 52, ceilTime: 0.75,              // running along a ceiling: how fast you must be going, and for how long it lasts (longer the faster you are)
  trickTime: 0.6,                          // seconds a trick takes. Touch anything before it is over and you fall
  drift: 9, driftFrom: 50, driftFull: 115, // a slide that keeps turning: the most it pays, and how many meters of it before it pays anything, and before it pays all
  push: 1, thin: 1.5, thinFrom: 25, lights: 0.4, strip: 0.75, hoopLow: 0.75,             // how much every boost pays: dashes, wall jumps, landings, drifts and hoops, then speed strips, then the least a hoop leaves you with
  strafe: 1.5, strafeAcc: 50, sideTurn: 0.5, strafeCap: 95, carve: 0.45,  // air strafing: hold left or right alone and turn with it. The first number is what a turn pays, the second how sharp it may be, the third where it stops paying. carve = how much tighter a smooth turn is, on the ground and in the air. It keeps your speed
  surfAcc: 170, surfRise: 9, surfPush: 40,  // surf ramps: grip, how fast you climb or drop when you press into or away from the slope, and the speed they bring you up to by themselves
  rubber: 0,                               // sandbox only: how much of a fall the ground gives back
  airLoss: 0.12,                           // how fast speed past `soft` bleeds off in the air
  combo: 0.6, comboTime: 5                 // how much a combo speeds you up (1 = twice as fast at level 10), and seconds to find your next move
};

// A handful of points held together by sticks. Good enough to flop.
class Ragdoll {
  constructor(p, v, face) {
    const c = Math.cos(face), s = Math.sin(face), w = [7, 3, -4]; // the same spin every time, so the same crash always ends the same way
    const L = [[0, 1.62], [0.13, 1.3], [-0.13, 1.3], [0.2, 0.7], [-0.2, 0.7], [0.075, 0.9], [-0.075, 0.9], [0.1, 0.06], [-0.1, 0.06], [0.17, 1], [-0.17, 1], [0.09, 0.48], [-0.09, 0.48]]; // head, shoulders, hands, hips, feet, elbows, knees
    this.q = L.map(([x, y]) => {
      const X = x * c, Z = -x * s, Y = y - 0.9, k = 1 / 120;
      return { x: p.x + X, y: p.y + y, z: p.z + Z, px: p.x + X - (v.x + w[1] * Z - w[2] * Y) * k, py: p.y + y - (v.y + w[2] * X - w[0] * Z) * k, pz: p.z + Z - (v.z + w[0] * Y - w[1] * X) * k };
    });
    const S = [[1, 2], [5, 6], [1, 5], [2, 6], [1, 6], [2, 5], [0, 1], [0, 2], [0, 5], [0, 6], [1, 9], [9, 3], [2, 10], [10, 4], [5, 11], [11, 7], [6, 12], [12, 8]];
    this.s = S.map(([a, b]) => [this.q[a], this.q[b], Math.hypot(L[a][0] - L[b][0], L[a][1] - L[b][1])]); this.q[0].r = 0.26; this.t = 0; this.speed = 99;
  }
  step(dt) {
    this.t += dt;
    for (const q of this.q) { const x = q.x, y = q.y, z = q.z; q.x += (x - q.px) * 0.999; q.y += (y - q.py) * 0.999 - 34 * dt * dt; q.z += (z - q.pz) * 0.999; q.px = x; q.py = y; q.pz = z; }
    for (let k = 0; k < 4; k++) for (const [a, b, l] of this.s) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z) || 1, f = (d - l) / d / 2; a.x += x * f; a.y += y * f; a.z += z * f; b.x -= x * f; b.y -= y * f; b.z -= z * f; }
    for (const q of this.q) {
      const rub = () => { q.px += (q.x - q.px) * 0.05; q.pz += (q.z - q.pz) * 0.05; };
      World.sphere(() => q.x, () => q.y, () => q.z, q.r || 0.1, (x, y, z, d) => { q.x += x * d; q.y += y * d; q.z += z * d; rub(); });
    }
    const [a, b] = [this.q[5], this.q[6]]; this.c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
    this.v = { x: (a.x - a.px) / dt, y: (a.y - a.py) / dt, z: (a.z - a.pz) / dt }; this.speed = Math.hypot(this.v.x, this.v.y, this.v.z);
  }
}

// Blocks that throw you off the moment you touch them, the ones only the sandbox has, and the top speed of its overdrive strip
const SPRING = { pad: 1, launch: 1, toss: 1, rocket: 1, tramp: 1 }, TOSS = { toss: 1, rocket: 1, tramp: 1 }, OVER = 155;
// Stamina won by every kind of move, in % of one dash, the first time you do it. Simple moves win next to nothing, hard ones a lot
const STAMPAY = { slide: 1, strafe: 4, boost: 2, hoop1: 3, hoop2: 5, hoop3: 8, balloon: 3, ramp: 4, rush: 4, toy: 4, wall: 3, walljump: 4, grind: 4, trickagain: 1,
  railhop: 12, trick: 10, trickrail: 20, drift: 12, surf: 10, swing: 12, launch: 16, corner: 16, ceil: 22, perfectdash: 16, perfectland: 10, perfectwall: 28, perfectledge: 14, perfectpad: 12, thread1: 14, thread2: 32 };
const STAMEASY = { slide: 1, strafe: 1, boost: 1, hoop1: 1, hoop2: 1, hoop3: 1, balloon: 1, ramp: 1, rush: 1, toy: 1, wall: 1, walljump: 1, grind: 1, trickagain: 1 };
// Won on top of that by moves in a row, last one last. Their names are in titles.js
const STAMROW = { 'wall walljump wall': 4, 'walljump walljump walljump': 3, 'perfectwall perfectwall': 30, 'perfectdash hoop': 16, 'perfectdash hoop hoop': 24, 'perfectdash perfectwall': 40, 'perfectland perfectdash': 22, 'slide perfectdash': 10, 'slide launch': 8, 'launch perfectland': 20, 'launch hoop': 12, 'launch hoop perfectland': 45,
  'grind trick': 14, 'grind walljump': 12, 'grind perfectdash': 24, 'grind hoop': 14, 'trick trick': 14, 'trick perfectland': 30, 'trick hoop': 22, 'ceil perfectdash': 36, 'ceil walljump': 22, 'drift perfectdash': 24, 'drift launch': 24, 'perfectledge perfectdash': 30, 'perfectledge walljump': 20, 'perfectpad perfectpad': 24, 'perfectpad hoop': 20, 'perfectpad trick': 24,
  'wall perfectwall hoop': 36, 'boost launch': 8, 'boost perfectdash': 12, 'swing trick': 26, 'swing perfectland': 28, 'surf launch': 20, 'surf perfectdash': 28, 'surf trick': 26, 'balloon balloon': 4, 'balloon hoop': 5, 'strafe surf': 8, 'strafe hoop': 6 };
const stamRow = k => 'sc_' + k.replace(/ /g, '_'); for (const k in STAMPAY) TUNE['sa_' + k] = STAMPAY[k]; for (const k in STAMROW) TUNE[stamRow(k)] = STAMROW[k];

class Player {
  static HANG = 2.05; // how far under a rail you hang
  static TRICKS = { front: 'Front flip', back: 'Backflip', left: 'Left cork', right: 'Right cork', star: 'Starfish', spin: 'Pirouette', sit: 'Armchair', fly: 'Superhero', heli: 'Helicopter', layout: 'Layout', twist: 'Full twist', barrel: 'Barrel roll', cannon: 'Cannonball', split: 'Split', kick: 'Spin kick', bike: 'Bicycle', scorpion: 'Scorpion', guitar: 'Air guitar', nap: 'Nap', lotus: 'Meditate', drill: 'Drill', swan: 'Swan', lean: 'Lean back' };
  constructor() { this.on = () => {}; this.spawn = { x: 0, y: 0, z: 14 }; this.safe = { ...this.spawn }; this.reset(); }
  reset(p = this.spawn) {
    this.p = { x: p.x, y: p.y, z: p.z }; this.v = { x: 0, y: 0, z: 0 }; this.n = { x: 0, y: 1, z: 0 }; this.ground = true; this.state = 'run';
    this.stam = TUNE.stamina; this.grip = 1; this.mercy = false;
    this.coy = this.buf = this.tap = 0; this.airT = 0; this.jumped = false; this.rising = false; this.inp = {};
    this.dashT = -1; this.dashAir = false; this.dashSpd = 0; this.dir = { x: 0, z: -1 }; this.dashCd = 0;
    this.slide = false; this.slideCd = 0; this.slideMin = 0;
    this.wall = null; this.wallT = 0; this.wallAge = 9; this.wallRun = 0; this.wallLock = 0; this.wallHops = 0; this.lastWall = null; this.fat = 1; this.pre = { x: 0, z: 0 };
    this.arc = null; this.hopN = 0; this.reps = {}; this.tapAir = -1; this.late = false; this.ice = this.mag = this.charge = this.bumpT = this.surf = 0; this.surfN = this.surfI = null; this.rope = null; this.ropeLock = 0; this.bal = {}; this.strafed = 0; this.sway = this.lookV = this.str = this.strV = this.strS = this.strCd = this.strT = this.strQ = 0; this.strG = -1; this.strA = null; this.lookA = null; this.surfOn = 0; this.loose = 0; this.man = null; this.hang = null; this.lead = 0; this.ledgeT = 0; this.ledgeLock = 0; this.crash = null; this.rag = null; this.rail = null; this.railLock = 0; this.lastRail = null; this.trick = null; this.trickBuf = 0; this.tricks = 0; this.lastTrick = ''; this.ceil = 0; this.ceilKey = null; this.drift = 0; this.driftWay = 0; this.driftN = 0; this.driftGap = 0; this.head = this.bend = 0; this.plunge = 0; this.getup = 0; this.chain = 0; this.still = 0; this.padN = 0; this.solid = 0; this.hoopId = 0; this.hoopT = 0; this.ride = 0; this.shield = 0; this.inWind = null; this.combo = 0; this.comboT = 0; this.comboLog = []; this.rowN = {}; this.repN = 0; this.trickOld = false; this.comboTop = 0; this.hoopSg = 0; this.hoopStr = null; this.rush = null; this.corner = false; this.carry = 0; this.soft = false; this.slowT = 0; this.jet = null; this.heavy = 0; this.lat = 0; this.threads = 0; this.drop = this.dropLock = this.dove = this.deep = this.sink = false; this.clean = this.cleanV = this.cleanCd = this.landN = this.pool = 0; this.quick = 4; this.deck = null;
  }
  get speed() { return Math.hypot(this.v.x, this.v.z); }
  get dashFrac() { return this.dashT < 0 ? -1 : this.dashT / (this.dashAir ? TUNE.airDashTime : TUNE.dashTime); }
  get inWindow() { const f = this.dashFrac, w = this.win; return !this.dashAir && f >= w[0] && f <= w[1]; }
  // In a level the window closes in from both sides the faster you were going: whole up to 45, half of it from 110 on. The sandbox and the first level leave it alone
  get win() { const a = TUNE.winStart, b = TUNE.winEnd, d = World.course && World.course.def; if (!d || d.hall || d.id === 'first') return [a, b]; const cut = (b - a) * 0.25 * Math.max(0, Math.min(1, (this.dashOut - 47) / 65)); return [a + cut, b - cut]; }
  setH(x, z, s) { const l = Math.hypot(x, z) || 1; this.v.x = x / l * s; this.v.z = z / l * s; }
  // ---------- combo ----------
  // Every skillful move builds it, different moves build it fastest, and letting the timer run out drains it.
  // The bonus is gentle at first: about 5% at level 1, 20% at 3, 40% at 5, double at 10.
  get mult() { const c = TUNE.comboOff ? 0 : this.combo; return 1 + (0.05 * c + 0.005 * c * c) * TUNE.combo; }
  get top() { return TUNE.run * this.mult; }
  get hopAir() { return TUNE.hopT ? TUNE.hbDrag : 1; }
  get roof() { return Math.max(1 + (this.mult - 1) * 0.35, (this.loose || 0) / TUNE.maxSpeed); } // loose = practice may start you off faster than the limit. It is gone once you slow down
  // hard speed limits rise less, so the world can keep up
  give(n) { this.stam = Math.min(TUNE.stamina, this.stam + n); }
  // The same move over and over pays less and less: the first two pay well, the fourth about a third, the tenth next to nothing.
  // Any other move takes it back to where the fourth was, and only a second kind of move in between takes it back further
  tired(kind) {
    const L = this.reps = this.reps || {}, m = L[kind] = L[kind] || { n: 0, by: '' }, f = Math.min(1, TUNE.repKeep ** (m.n - 1)); this.repN = m.n; m.n++;
    for (const k in L) if (k !== kind) { const o = L[k]; if (o.n > 3) o.n = 3; else if (o.by !== kind) o.n /= 2; o.by = kind; } return f;
  }
  // Stamina won by the move just made, in dashes. Doing it again wins less each time, and moves that go together win extra
  wins(kind, name, level) {
    const k = kind.startsWith('toy') ? 'toy' : kind === 'trick' ? (name && this.trickOld ? 'trickagain' : this.rail ? 'trickrail' : 'trick') : kind === 'grind' && name === 'Rail hop' ? 'railhop' : kind, log = this.comboLog.map(q => q.startsWith('hoop') ? 'hoop' : q), three = log.slice(-3).join(' '), two = log.slice(-2).join(' '), row = log.length > 2 && STAMROW[three] !== undefined ? three : log.length > 1 && STAMROW[two] !== undefined ? two : '';
    let won = (TUNE['sa_' + k] || 0) * ((STAMEASY[k] ? TUNE.sRepA : TUNE.sRepB) / 100) ** this.repN * (TUNE.hopT && (kind === 'strafe' || (kind === 'slide' || kind === 'perfectland') && this.hopN > 0) ? TUNE.hbStam / 100 : 1);
    if (row) { const n = this.rowN[row] || 0; this.rowN[row] = n + 1; won += TUNE[stamRow(row)] * ((row.split(' ').every(q => STAMEASY[q] || q === 'hoop') ? TUNE.sRepA : TUNE.sRepB) / 100) ** n; }
    return won / 100 * (World.course && !World.course.def.hall ? TUNE.sLevel : TUNE.sSand) / 100 * (World.course && !World.course.def.lean ? 1 : 1 - (1 - TUNE.refillFast) * Math.max(0, Math.min(1, (this.speed - 40) / 50))) * (1 + level * TUNE.sMult / 100);
  }
  score(kind, pts, name) {
    const f = this.tired(kind), was = Math.floor(this.combo), stam = this.stam; this.comboLog.push(kind); if (this.comboLog.length > 4) this.comboLog.shift(); this.give(this.wins(kind, name, was)); if (this.stam > stam + 1e-3) this.emit('won', this.stam - stam); // stamina comes from moving well, and from mixing it up
    this.combo = Math.min(10, this.combo + pts * f / (1 + 0.15 * was)); const full = TUNE.comboTime - was * 0.15;
    this.comboT = pts >= 0.5 && f > 0.25 ? full : Math.min(full, Math.max(0, this.comboT) + 1.4 * f); const now = Math.floor(this.combo); this.comboTop = Math.max(this.comboTop, now);
    // The top of the combo gives a shove, the way you are already going
    if (now === 10 && was < 10 && TUNE.combo > 0 && this.ride <= 0 && !this.rag && !this.rail && !this.hang && !this.man && this.speed > 6) this.setH(this.v.x, this.v.z, this.speed + Math.max(9, this.gain(18)));
    this.on("combo", { name, up: now > was, level: now });
  }
  comboStep(dt) {
    if (this.combo <= 0 || this.ride > 0) return; this.comboT -= dt * (this.ground || this.rag ? 1 : 0.55); // time in the air counts about half
    if (this.comboT < 0) { this.combo = Math.max(0, this.combo - 1.5 * dt); if (!this.combo) { this.comboLog = []; this.rowN = {}; this.on("comboEnd", this.comboTop); this.comboTop = 0; } }
  }
  emit(e, d) {
    this.on(e, d); const m = e === "perfect" ? { dash: [1, "Perfect dash"], wall: [1.3, "Perfect kick"], land: [1, "Clean landing"], ledge: [0.8, "Ledge slide"], pad: [0.8, "Perfect bounce"] }[d]
      : e === "hoop" ? [0.35 + d * 0.15, ["Hoop", "Strong hoop", "Mega hoop"][d - 1]] : { grind: [0.6, d ? "Rail hop" : "Rail"], ceil: [1, "Ceiling run"], drift: [0.8, "Drift"], launch: [1.4, "Launch"], walljump: [0.7, "Wall jump"], boost: [0.4, "Boost strip"], wall: [0.6, "Wall run"], strafe: [0.5, "Strafe"], surf: [0.9, "Surf"], swing: [0.9, "Swing"], balloon: [0.6, "Balloon"], ramp: [0.7, "Ramp"] }[e] || (e === "slide" && this.speed > this.top + 2 ? [0.25, "Slide"] : null);
    if (m) this.score(e + (e === "perfect" ? d : ""), m[0], m[1]); else if (e === "crash") { this.carry = this.pool = 0; this.combo *= 0.4; this.comboT = Math.min(this.comboT, 2.5); }
    if (e === 'hoop' || (e === 'perfect' && d !== 'land')) this.landN = 0; if (e === 'grind' || e === 'perfect' || e === 'walljump' || e === 'grab' || e === 'hoop') this.padN = 0;
  }
  // Boosts stay full up to 40 m/s, then thin out.
  gain(b) { const m = this.mult; return b * TUNE.push * Math.min(1, TUNE.thinFrom * m / Math.max(1, this.speed)) ** TUNE.thin * m * Math.min(1, Math.sqrt(40 * m / Math.max(1, this.speed))); }

  // How far from the top end you are, 1 = slow with no combo. What helps you get going leans on this, so the fast end stays as it was
  get low() { return Math.max(0, 1 - this.speed / 50) * (1 - Math.min(10, this.combo) * 0.07); }

  // i: {x,z} world-space wish direction (length 0..1), jumpP/dashP/slideP = pressed this tick, jump/slide = held
  step(i, dt) {
    const T = TUNE, v = this.v, len = Math.hypot(i.x, i.z); let wl = Math.min(1, len), wx = wl ? i.x / len : 0, wz = wl ? i.z / len : 0;
    // In a level hoops carry you all the way. A jump pressed just before you come down waits until you do
    if (World.course && this.hoopStr && this.ride > dt && !this.ground) { if (i.jumpP) this.late = this.ride < 0.25; i = { ...i, jump: false, slide: false, jumpP: false, dashP: false, slideP: false }; } else if (this.late) { this.late = false; i = { ...i, jumpP: true }; }
    this.inp = i; this.drop = false;
    { const b = this.deck; if (b && this.ground && b.m) { this.p.x += b.m[0]; this.p.y += b.m[1]; this.p.z += b.m[2]; } } // standing on something that moves
    this.buf = i.jumpP ? T.buffer : this.buf - dt; if (i.jumpP) { this.tapOff = i.jumpOff || 0; if (!this.ground) this.tapAir = 0; } else if (this.tapAir >= 0) this.tapAir += dt;
    this.tap = i.slideP ? 0.17 : this.tap - dt;
    // One honest try per landing: mashing doesn't count, and the fall that pays is the one you had before crouching pushed you down
    this.clean -= dt; this.cleanCd -= dt; this.landN = Math.max(0, this.landN - dt / 2);
    if (i.slideP) { if (this.cleanCd <= 0) { this.clean = T.landWin * (1 + 0.7 * this.low); this.cleanV = -v.y; } else this.clean = 0; this.cleanCd = 0.35; }
    for (const k of ['coy', 'wallT', 'wallLock', 'slideCd', 'slideMin', 'dashCd', 'ledgeT', 'ledgeLock', 'getup', 'stripT', 'railLock', 'ice', 'mag', 'charge', 'bumpT', 'surf', 'ropeLock']) this[k] -= dt; if (this.charge > 0) this.stam = Math.max(this.stam, TUNE.stamina); this.driftN = Math.max(0, this.driftN - dt / 4);
    this.wallAge += dt; this.comboStep(dt);
    if ((!World.course || World.course.def.hall || World.course.def.plane || this.mercy) && this.dashT < 0) this.give(dt / (this.ground ? T.stamRegen : T.stamRegenAir) * (T.hopT && this.hopN > 0 ? T.hbStam / 100 : 1)); // against the clock nothing comes back by itself

    if (this.rag) return this.ragStep(i, dt);
    if (this.crash) return this.crashStep(dt, wx, wz, wl);
    if (this.man) return this.mantleStep(i, dt, wx, wz, wl);
    if (this.hang) return this.hangStep(dt, wx, wz, wl);
    if (this.rush) return this.rushStep(i, dt, wx, wz, wl);
    this.balloons(i, dt);
    if (this.rope) return this.ropeStep(i, dt, wx, wz, wl);
    if (this.rail) return this.grind(i, dt, wx, wz, wl);
    this.trickStep(i, dt, wx, wz, wl);
    if (World.course) { this.flow(dt); if (this.rush) return; }
    if (this.ground) { this.coy = T.coyote; this.airT = 0; } else this.airT += dt;

    // ---- dash ----
    if (i.dashP && this.dashT < 0 && this.dashCd <= 0) {
      if (this.stam < T.dashCost - 1e-6) this.emit('empty', 'stam');
      else {
        this.stam -= T.dashCost; this.dashT = 0; this.dashAir = !this.ground && this.coy <= 0; this.sink = !!i.slide;
        this.dir = wl ? { x: wx, z: wz } : this.speed > 1 ? { x: v.x / this.speed, z: v.z / this.speed } : { ...this.dir };
        // Dashing with your momentum builds on it; dashing against it doesn't
        let along = v.x * this.dir.x + v.z * this.dir.z; if (this.corner && along > -0.2 * this.speed && along < this.speed * 0.96) { along = this.speed * 0.96; this.score("corner", 0.8, "Corner cut"); }
        const top = (this.dashAir ? T.airDash : T.dash) * this.mult; this.dashOut = Math.max(top * 0.57, along + this.gain(1.5)); this.dashSpd = Math.max(top, along + this.gain(26));
        this.slide = false; this.wallT = 0; this.emit('dash', this.dashAir);
      }
    }
    if (this.dashT >= 0) {
      this.dashT += dt;
      if (wl) { const t = Math.min(1, 2.5 * dt); this.dir.x += (wx - this.dir.x) * t; this.dir.z += (wz - this.dir.z) * t; const l = Math.hypot(this.dir.x, this.dir.z) || 1; this.dir.x /= l; this.dir.z /= l; }
      { const f = Math.max(0, Math.min(1, (this.dashFrac - 0.7) / 0.3)); this.setH(this.dir.x, this.dir.z, this.dashSpd + (this.dashOut - this.dashSpd) * f); }
      if (this.ground) v.y = -(v.x * this.n.x + v.z * this.n.z) / this.n.y;
      else if (this.dashAir && !this.sink) v.y = 0;
      // Slow dashes settle back toward a run; fast ones keep nearly everything
      if (this.dashFrac >= 1) { this.endDash(); this.setH(this.dir.x, this.dir.z, Math.max(this.top, this.dashOut - 3)); }
      else if (i.slide && this.ground && this.dashT > 0.12) { this.endDash(); this.startSlide(0); }
    }

    this.pour(wx, wz, wl, dt); this.bring(dt);
    this.ride -= dt; this.shield -= dt; if (this.ground || i.jumpP || i.dashP || i.slideP) this.ride = 0; const riding = this.ride > 0; if (this.arc && this.ground) { const a = this.arc, d = Math.hypot(a.w[0], a.w[2]); this.setH(a.w[0], a.w[2], d); } if (!riding) this.arc = null; else if (this.arc) this.hoopArc(dt); this.dropStep(i, riding);

    // ---- ground / air control ----
    if (this.ground && i.slideP && this.ledgeT > 0) this.ledgeBoost(wl ? wx : v.x, wl ? wz : v.z);
    if (this.dashT < 0) {
      const s = this.speed;
      if (this.ground) {
        const sloped = this.n.y < 0.965;
        if (!this.slide && i.slide && (s > 5 || sloped)) this.startSlide(T.slideKick);
        if (this.slide && ((!i.slide && this.slideMin <= 0) || (s < 3.5 && !sloped)) && !this.blockedAbove()) this.slide = false;
        this.slide ? this.slideMove(wx, wz, wl, dt) : this.runMove(wx, wz, wl, dt);
      } else if (!riding) { this.slide = false; this.airMove(wx, wz, wl, dt); this.wallMove(wx, wz, wl, dt); }
    } this.driftStep(wx, wz, wl, dt); if (this.ceil > 0) this.ceilStep(i, dt);

    // ---- jumps and ledges ----
    if (this.buf > 0) this.tryJump(wx, wz, wl);
    if (!riding && !this.hang && !this.ground && !this.drop && i.jump && v.y < 7 && this.dashT < 0 && this.ledgeTry(wx, wz, wl)) return;
    if (this.hang) return;

    // ---- gravity ----
    if (!this.ground && !riding && !this.jet && !(this.dashT >= 0 && this.dashAir && !this.sink)) {
      let g = v.y > 0 ? T.gravUp : T.gravDown;
      if (Math.abs(v.y) < 2.5 && i.jump) g *= T.apex;
      if (this.rising && !i.jump && v.y > 3) g *= 2.4;   // short hop on early release
      if (this.wallRun > 0) g *= T.wallGrav;
      if (this.dashT >= 0) g *= 0.5;
      if (this.light && !(this.carry > 0)) g *= 0.5;
      if (this.heavy > 0) { g += 85 * this.heavy; if (this.speed > 42) this.setH(v.x, v.z, this.speed * (1 - 0.45 * this.heavy * dt)); } // far off the line of a level
      if (this.drop) g += T.dropPull; const most = this.drop ? Math.max(T.fall, T.dropMax) : this.deep ? Math.max(T.fall, -v.y - 60 * dt) : T.fall; if (most <= T.fall) this.deep = false; // let go and you ease back to a normal fall
      v.y = Math.max(-most, v.y - g * dt);
      if (v.y <= 0) this.rising = false;
    }
    this.plunge = !this.ground && v.y < -78 ? this.plunge + dt : 0;
    if (this.loose) { const s = Math.hypot(v.x, v.y, v.z); this.loose = s < T.maxSpeed ? 0 : Math.min(this.loose, s + 1); } if (this.speed > T.maxSpeed * this.roof) this.setH(v.x, v.z, T.maxSpeed * this.roof);
    // Small moves only, so nothing is ever fast enough to skip through a wall
    const from = { ...this.p }; this.air(dt);
    const n = Math.max(1, Math.ceil(Math.hypot(v.x, v.y, v.z) * dt / 0.35));
    for (let k = 0; k < n && !this.man && !this.crash && !this.hang && !this.rag; k++) this.move(wx, wz, wl, dt / n);
    if ((!World.course || World.course.rails) && this.railTry(dt)) return;
    if (!this.ground && !this.rag && !this.man && !this.hang && !this.crash && this.ropeTry()) return;
    if (World.course && World.course.def.plane && (Math.abs(this.p.x) > 1280 || Math.abs(this.p.z) > 1280)) { const off = [-1280 * Math.trunc(this.p.x / 1280), 0, -1280 * Math.trunc(this.p.z / 1280)]; this.p.x += off[0]; this.p.z += off[2]; from.x += off[0]; from.z += off[2]; this.emit('door', { off, plane: true }); } // the plane never ends: the grid is the same everywhere
    this.hoops(from, dt);
    this.solid = this.ground ? this.solid + dt : 0; if (this.solid > 1) this.padN = 0; if (this.rail || this.rag || this.solid > (TUNE.hopT ? 0.45 : TUNE.hopWin)) this.hopN = 0; else if (TUNE.hopT && this.solid > TUNE.hbTime) this.badHop();
    if (this.ground && this.speed < this.top + 1 && this.dashT < 0) this.chain = 0;
    // Remember the last solid, level spot
    this.still = this.ground && this.n.y > 0.99 ? this.still + dt : 0; if (this.still > 0.25) { this.safe = { ...this.p, v: { ...this.v }, dir: { ...this.dir } }; this.still = 0; }
    if (!this.man && !this.crash && !this.hang && !this.rag) this.state = this.dashT >= 0 ? 'dash' : this.ground ? (this.slide ? 'slide' : 'run') : this.wallRun > 0 ? 'wall' : this.surf > 0 ? 'surf' : this.ceil > 0 ? 'ceil' : 'air';
  }

  // ---------- tricks ----------
  // The way you push picks the trick, and no push at all gives something sillier. It pays once it is over, a new one more than the last one again
  trickStep(i, dt, wx, wz, wl) {
    if (i.trickP) { this.trickBuf = 0.22; this.trickNo = i.trickN || 0; } else this.trickBuf -= dt; // a press a moment too early still counts
    const on = this.ground && !this.rail, t = this.trick; if (t) { const late = on && t.t > 0.75; if (on && !late) { this.trick = null; return; } t.t += dt / TUNE.trickTime; if (t.t < 1 && !late) return; this.trick = null; this.trickOld = t.id === this.lastTrick; this.score('trick', t.id === this.lastTrick ? 0.35 : this.rail ? 0.9 : 0.7, Player.TRICKS[t.id]); if (this.rail) this.rail.v += this.gain(t.id === this.lastTrick ? 0.6 : 1.8); this.lastTrick = t.id; this.on('trickDone', t.id); return; }
    if (!(this.trickBuf > 0) || on || this.wallRun > 0 || this.ceil > 0 || this.jet || (this.airT < 0.03 && !this.rail) || (this.rail && this.rail.under > 0.4)) return;
    const s = this.speed, a = wl > 0.3 ? s > 2 ? [(v => v.x * wx + v.z * wz)(this.v) / s, (v => v.x * wz - v.z * wx)(this.v) / s] : [1, 0] : null; // how far along, and how far across
    const F = i.face !== undefined && wl > 0.3 ? [Math.sin(i.face) * wx + Math.cos(i.face) * wz, Math.sin(i.face) * wz - Math.cos(i.face) * wx] : a; // against the way you look, where that is known
    const L = i.tricks; let id; // the player's three, by button or by the way they push. Without them, as it was: the way you push, or something silly
    if (L) { id = L[this.trickNo ? this.trickNo - 1 : F && Math.abs(F[1]) > 0.6 ? 1 : F && F[0] < -0.3 ? 2 : 0]; if (!Player.TRICKS[id]) id = F && F[1] > 0 ? 'right' : 'left'; }
    else id = !F ? ['star', 'spin', 'sit', 'fly'][this.tricks++ % 4] : Math.abs(F[1]) > 0.6 ? F[1] > 0 ? 'right' : 'left' : F[0] > 0 ? 'front' : 'back'; this.trickBuf = 0; this.trick = { id, t: 0 }; this.on('trick', id);
  }
  // Landing on something in the first half of one puts you on the floor. Later on you come out of it, and a wall or a rail always takes you: you run on along it
  spill(n, was) {
    if (TUNE.kind) { this.trick = null; return; } // the sandbox can be told to never let you fall over
    const v = was || this.v, d = v.x * n.x + v.y * n.y + v.z * n.z, k = 0.7; this.trick = null; this.chain = 0; this.slide = false; this.ceil = 0; this.endDash();
    this.pre = { x: v.x, z: v.z }; this.rag = new Ragdoll({ x: this.p.x + n.x * 0.2, y: this.p.y + n.y * 0.25, z: this.p.z + n.z * 0.2 }, { x: (v.x - n.x * d) * k + n.x * 4, y: Math.min(14, Math.max(4, (v.y - n.y * d) * k + n.y * 7)), z: (v.z - n.z * d) * k + n.z * 4 }, Math.atan2(v.x, v.z)); this.state = 'rag'; this.emit('crash', 40);
  }

  // Knocked over by something big: thrown as fast as it says
  tumble(v) { if (TUNE.kind) return; this.pre = { x: v.x, z: v.z }; this.rag = new Ragdoll({ ...this.p }, { ...v }, Math.atan2(v.x, v.z)); this.state = 'rag'; this.emit('crash', 60); }

  // ---------- drifting ----------
  // Only a long slide that keeps turning the same way builds it, and it pays when you straighten out or jump
  driftStep(wx, wz, wl, dt) {
    const v = this.v, s = this.speed, was = this.head, now = this.head = Math.atan2(v.x, v.z), on = this.ground && this.slide && this.dashT < 0; let side = 0;
    if (on && s > 20) { this.bend += (Math.atan2(Math.sin(now - was), Math.cos(now - was)) / dt - this.bend) * Math.min(1, 9 * dt); side = this.bend; } else this.bend = 0;
    if (Math.abs(side) > 0.3 && (!this.driftWay || Math.sign(side) === this.driftWay)) { this.driftWay = Math.sign(side); const d0 = this.drift; this.drift += s * dt; for (const [k, m] of [[1, TUNE.driftFrom], [2, TUNE.driftFull]]) if (d0 < m && this.drift >= m) this.on('drifting', k); this.driftGap = 0; return; }
    if (!this.drift) { this.driftWay = 0; return; } this.driftGap += dt; if (on && this.driftGap < 0.2) return;
    const T = TUNE, k = Math.min(1, (this.drift - T.driftFrom) / (T.driftFull - T.driftFrom)); this.drift = 0; this.driftWay = 0; if (k <= 0 || s < 15 || this.rag || this.crash) return;
    this.setH(v.x, v.z, s + this.gain(T.drift * (0.35 + 0.65 * k)) * 0.65 ** this.driftN); this.driftN = Math.min(4, this.driftN + 1); this.chain++; this.emit('drift', k);
  }

  // ---------- ceilings ----------
  // Very fast, with jump held as your head meets one, you run along it for a moment. It takes nothing and gives nothing but the line
  ceilStep(i, dt) {
    const p = this.p, v = this.v; this.ceil -= dt; const c = i.jump && !this.drop && this.speed > TUNE.ceilMin * 0.7 && World.ray(p.x, p.y + 0.9, p.z, 0, 1, 0, 1.5);
    if (!c || c.y > -0.7 || this.ceil <= 0) { this.ceil = 0; v.y = Math.min(v.y, -2); this.rising = false; return; }
    p.y += Math.max(-6 * dt, Math.min(6 * dt, c.t - 0.95)); v.y = 0; this.airT = Math.min(this.airT, 0.3);
  }

  // ---------- ropes, swings and balloons ----------
  // Fly into a rope and you hang on. What you bring is what swings you: nothing is added, and a jump lets go with whatever you have right then
  ropeTry() {
    if (this.ropeLock > 0 || this.drop) return false; const p = this.p; for (const w of World.vols(p.x, p.y, p.z)) if (w.type === 'rope') { const y = w.o[1] - p.y - 1.9; if (Math.hypot(p.x - w.o[0], p.z - w.o[2]) > 1.7 || y < 3 || y > w.len + 1.2) continue;
      this.rope = { w, id: w.id, l: w.bar ? w.len : Math.min(w.len, Math.max(4, y)), t: 0 }; this.endDash(); this.slide = false; this.trick = null; this.wallRun = 0; this.state = 'swing'; this.emit('swing'); return true; } return false;
  }
  ropeStep(i, dt, wx, wz, wl) {
    const r = this.rope, o = r.w.o, p = this.p, v = this.v, T = TUNE; r.t += dt; this.airT = 0; this.ground = false; this.comboT += dt * 0.5; this.state = 'swing'; if (i.trickP) this.trickBuf = 0;
    v.y -= T.gravUp * dt; v.x += wx * wl * 7 * dt; v.z += wz * wl * 7 * dt; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    let x = p.x - o[0], y = p.y + 1.9 - o[1], z = p.z - o[2]; const d = Math.hypot(x, y, z) || 1; if (d > r.l) { x /= d; y /= d; z /= d; const s0 = Math.hypot(v.x, v.y, v.z), out = v.x * x + v.y * y + v.z * z; if (out > 0) { v.x -= x * out; v.y -= y * out; v.z -= z * out; const s1 = Math.hypot(v.x, v.y, v.z), k = s1 > 0.5 && r.t > 0.05 ? Math.min(1.02, s0 / s1) : s1 > 0.5 ? Math.min(s0 / s1, 1.6) : 1; v.x *= k; v.y *= k; v.z *= k; } const pull = r.l + Math.max(0, d - r.l) * Math.exp(-14 * dt); p.x = o[0] + x * pull; p.y = o[1] + y * pull - 1.9; p.z = o[2] + z * pull; }
    let hit = false; for (const h of [0.45, 1.3]) World.sphere(() => p.x, () => p.y + h, () => p.z, 0.4, (a, b, c, e) => { p.x += a * e; p.y += b * e; p.z += c * e; const q = v.x * a + v.y * b + v.z * c; if (q < 0) { v.x -= a * q; v.y -= b * q; v.z -= c * q; } hit = true; });
    const high = p.y + 1.9 > o[1] - r.l * 0.12, go = this.buf > 0 && r.t > 0.05; if (this.speed > 1) this.dir = { x: v.x / this.speed, z: v.z / this.speed };
    if (go || high || this.tap > 0 || (hit && r.t > 0.4 && Math.hypot(v.x, v.y, v.z) < 2)) { this.rope = null; this.ropeLock = 0.7; if (go) v.y = Math.max(v.y, v.y * 0.6) + 8; this.leave(); this.rising = false; this.tap = 0; this.state = 'air'; if (go) this.emit('jump'); }
  }
  // A balloon is something to jump off. It never changes your speed: you come down on it, it holds for a moment, and it is the balloon that goes flying
  balloons(i, dt) {
    const p = this.p, v = this.v, B = this.bal; for (const id in B) { const b = B[id], q = b.o, k = Math.exp(-0.9 * dt), n = { ...b, t: b.t + dt, vx: (b.vx + (q[0] - b.x) * 2.2 * dt) * k, vy: (b.vy + (q[1] - b.y) * 2.2 * dt) * k, vz: (b.vz + (q[2] - b.z) * 2.2 * dt) * k }; n.x += n.vx * dt; n.y += n.vy * dt; n.z += n.vz * dt; if (n.t > 3 && Math.abs(n.x - q[0]) + Math.abs(n.y - q[1]) + Math.abs(n.z - q[2]) < 0.05) delete B[id]; else B[id] = n; }
    if (this.rail || this.rope) return; for (const w of World.vols(p.x, p.y, p.z)) { if (w.type !== 'balloon') continue; const b = B[w.id] || { x: w.o[0], y: w.o[1], z: w.o[2], vx: 0, vy: 0, vz: 0, t: 9, o: w.o }; const x = p.x - b.x, y = p.y + 0.5 - b.y, z = p.z - b.z, d = Math.hypot(x, y, z) || 1, R = w.r + 0.5; if (d > R) continue;
      const nx = x / d, ny = y / d, nz = z / d, hit = Math.max(4, -(v.x * nx + v.y * ny + v.z * nz)), top = ny > 0.3; if (top) { p.y += (R - d) * 0.5; if (v.y < 0) v.y *= Math.exp(-30 * dt); this.coy = Math.max(this.coy, 0.16); this.airT = 0; this.lastWall = null; }
      const fresh = b.t > 0.6, k = fresh ? 1 : dt * 6; B[w.id] = { ...b, t: 0, vx: b.vx - nx * hit * 0.8 * k, vy: b.vy - ny * hit * 0.6 * k, vz: b.vz - nz * hit * 0.8 * k }; if (fresh) this.emit('balloon', top); }
  }

  // ---------- rails ----------
  // Come down on one, or run onto its end, and you ride it with all the speed you have. Downhill it speeds you up. Jump to get off, pushing sideways to reach the next one
  railNear(p, reach) {
    let best = null, bd = reach; for (const w of World.vols(p.x, p.y, p.z)) {
      if (w.type !== 'rail' || p.x < w.lo[0] - reach || p.x > w.hi[0] + reach || p.z < w.lo[2] - reach || p.z > w.hi[2] + reach || p.y < w.lo[1] - 5 || p.y > w.hi[1] + 8) continue; const P = w.rail.P;
      for (let n = w.i0; n < w.i1; n++) { const a = P[n], b = P[n + 1], x = b[0] - a[0], z = b[2] - a[2], t = Math.max(0, Math.min(1, ((p.x - a[0]) * x + (p.z - a[2]) * z) / (x * x + z * z || 1e-9))), X = a[0] + x * t, Z = a[2] + z * t, Y = a[1] + (b[1] - a[1]) * t, d = Math.hypot(p.x - X, p.z - Z), up = p.y - Y; if (d < bd && up > -1.3 && up < 6) { bd = d; best = { r: w.rail, s: w.rail.S[n] + (w.rail.S[n + 1] - w.rail.S[n]) * t, d, up, x: X, y: Y, z: Z }; } }
    } return best;
  }
  railAt(r, s) { const { P, S } = r; let n = Math.max(0, Math.min(P.length - 2, Math.floor(s / r.len * (P.length - 1)))); while (n > 0 && S[n] > s) n--; while (n < P.length - 2 && S[n + 1] < s) n++; const a = P[n], b = P[n + 1], l = S[n + 1] - S[n], t = Math.max(0, Math.min(1, (s - S[n]) / l)); return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t, t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l] }; }
  railTry(dt) {
    const v = this.v, p = this.p, T = TUNE; if (this.man || this.crash || this.hang || this.rag || this.jet || this.ride > 0 || v.y > 3 || this.speed < 3) return false;
    const q = this.railNear(p, this.ground ? 1.1 : 4.5); if (!q || (q.r === this.lastRail && this.railLock > 0)) return false;
    // In the air just above one, you are drawn over it a little, unless you push away
    if (q.d > T.railGrab) { if (!this.ground && q.up > 0 && q.up < 4) { const x = q.x - p.x, z = q.z - p.z, i = this.inp; if (x * i.x + z * i.z > -0.2 * q.d) { p.x += x / q.d * 5 * dt; p.z += z / q.d * 5 * dt; } } return false; }
    if (q.up > 0.35 - Math.min(0, v.y) * dt * 1.5) return false;
    const a = this.railAt(q.r, q.s), along = v.x * a.t[0] + v.z * a.t[2], way = along < 0 ? -1 : 1; if ((way > 0 ? q.r.len - q.s : q.s) < 1.5) return false;
    if (this.trick) { if (this.trick.t < 0.3) { this.spill({ x: 0, y: 1, z: 0 }); return true; } this.trick = null; }
    let s = Math.max(14, this.speed, this.dashT >= 0 ? this.dashOut : 0, this.carry); if (this.dashT >= 0) s = Math.max(14, this.dashOut); this.endDash(); const hop = !!this.lastRail && this.railLock > -1.6, vy = v.y, clean = this.clean > 0 && this.cleanV > 8;
    if (clean) { this.clean = 0; const f = 0.7 ** this.landN; this.landN = Math.min(4, this.landN + 1); s += this.gain(T.landPay * Math.min(1, this.cleanV / 30) * f); }
    this.rail = { r: q.r, s: q.s, way, v: s, off: q.d, lean: 0, under: 0, held: !!this.inp.slide && !this.inp.slideP, bend: 0 }; this.lastRail = q.r; this.slide = false; this.drift = 0; this.ceil = 0; this.wallRun = 0; this.lastWall = null; this.fat = 1; this.grip = 1; this.wallHops = 0; this.carry = this.pool = 0; this.rising = false; this.deck = null; this.dove = false; this.ground = true; this.padN = 0; this.plunge = 0; this.air0 = 0;
    this.chain++; this.emit('grind', hop); if (clean) this.emit('perfect', 'land'); this.on('land', -vy); this.grind({ ...this.inp, jumpP: false, dashP: false }, 0, 0, 0, 0); return true;
  }
  // Is there room to hang here, and a little further on? If not you are swung up on top again
  railRoom(r, q) { const T = Math.max(3, r.v * 0.2); for (const d of [0, T]) { const s = r.s + d * r.way; if (s < 0 || (s > r.r.len && !r.r.next)) return false; const o = d ? this.railAt(r.r, Math.min(r.r.len, s)) : q; for (const [a, b] of [[0, 0.25], [0, -0.25]]) { const c = World.ray(o.x + a, o.y - 0.15, o.z + b, 0, -1, 0, Player.HANG + 0.5); if (c) return false; } } return true; }
  // Where a rail splits: the way you lean, or else the one that goes on straightest
  railPick(r) {
    const e = this.railAt(r.r, r.r.len), f = Math.hypot(e.t[0], e.t[2]) || 1, L = r.r.next, out = L.map(n => { const o = this.railAt(n, Math.min(n.len, 30)), x = o.x - e.x, z = o.z - e.z; return (x * -e.t[2] + z * e.t[0]) / f; }); let best = 0, top = -1e9;
    L.forEach((n, k) => { const v = Math.abs(r.lean) > 0.2 ? out[k] * Math.sign(r.lean) : -Math.abs(out[k]) - k * 0.01; if (v > top) { top = v; best = k; } }); return L[best];
  }
  // The rail a swing can reach: ahead of you or where you push, 7 to 34 m off, with nothing in between
  railAhead(x, z, r) {
    const p = this.p, l = Math.hypot(x, z) || 1; let best = null, bv = -1e9; for (const w of World.vols(p.x, p.y, p.z)) { if (w.type !== 'rail' || w.rail === r.r || w.rail === r.r.next) continue; const P = w.rail.P; for (let n = w.i0; n <= w.i1; n++) { const q = P[n], dx = q[0] - p.x, dz = q[2] - p.z, d = Math.hypot(dx, dz), h = q[1] - Player.HANG - p.y, c = (dx * x + dz * z) / (d * l || 1); if (d < 7 || d > 34 || h > 7 || h < -16 || c < 0.45) continue; const v = c * 14 - Math.abs(d - 17) * 0.5 - Math.abs(h) * 0.5; if (v <= bv) continue; const s = w.rail.S[n], a = this.railAt(w.rail, s), way = a.t[0] * this.v.x + a.t[2] * this.v.z < 0 ? -1 : 1; if ((way > 0 ? w.rail.len - s : s) < 8) continue; const D = Math.hypot(dx, h, dz); if (World.ray(p.x, p.y + 0.6, p.z, dx / D, h / D, dz / D, D)) continue; bv = v; best = { x: q[0], y: q[1] - Player.HANG, z: q[2], r: w.rail, s, way }; } } return best;
  }
  flyStep(dt) {
    const r = this.rail, o = r.fly, p = this.p, a = o.a, b = o.b; o.t += dt; const k = Math.min(1, o.t / o.T), y = k => a.y + (b.y - a.y) * k + 4 * o.up * k * (1 - k); this.v.x = (b.x - a.x) / o.T; this.v.z = (b.z - a.z) / o.T; this.v.y = (y(Math.min(1, k + 0.02)) - y(k)) / (0.02 * o.T); p.x = a.x + (b.x - a.x) * k; p.z = a.z + (b.z - a.z) * k; p.y = y(k); this.ground = false; this.state = 'grind'; const f = Math.hypot(this.v.x, this.v.z) || 1; this.dir = { x: this.v.x / f, z: this.v.z / f };
    if (k < 1) return; r.fly = null; r.r = b.r; r.s = b.s; r.way = b.way; r.x = r.y = r.z = 0; r.under = 1; r.held = false; r.sw = 0; r.lean = 0; this.lastRail = b.r; this.ground = true; this.emit('grind', true);
  }
  grind(i, dt, wx, wz, wl) {
    if (this.rail.fly) return this.flyStep(dt);
    const T = TUNE, r = this.rail, p = this.p, v = this.v, from = { ...p }; let q = this.railAt(r.r, r.s); const ty = q.t[1] * r.way, tuck = !!i.slide;
    // Pushing sideways leans you. Lean into a bend and it speeds you up, lean at a fork and that is the way you go. Crouch and you swing down under the rail, where whatever stands on it goes over you
    const f0 = Math.hypot(q.t[0], q.t[2]) || 1, side0 = wl ? (wx * -q.t[2] + wz * q.t[0]) / f0 * r.way : 0; if (dt) { r.lean += (side0 - r.lean) * Math.min(1, 9 * dt); if (!i.slide) r.held = false; }
    const low = dt && i.slide && !r.held && this.railRoom(r, q) ? 1 : 0; if (low && !r.hung) this.on('under'); r.hung = low; r.under += (low - r.under) * (1 - Math.exp(-16 * dt)); if (Math.abs(low - r.under) < 0.01) r.under = low;
    this.trickStep(i, dt, wx, wz, wl);
    const kind = r.r.kind, free = kind > 0; // the special ones take nothing off you, and the pink ones give
    r.v += (-T.slideGrav * (tuck ? 1.25 : 1) * ty * (ty > 0 ? free ? 0 : T.slideUp : 1) - (free ? 0 : T.railFric + T.slideDrag * (tuck ? 0.5 : 0.8) * r.v * r.v)) * dt; if (kind === 2) r.v += 11 * Math.max(0.15, 1 - r.v / 130) * dt; if (r.r.pow && r.v < r.r.pow) r.v = Math.min(r.r.pow, r.v + 26 * dt);
    if (wl && dt && (wx * q.t[0] + wz * q.t[2]) * r.way < -0.7) r.v -= 25 * dt; // pull back to slow down
    if (dt) { const o = this.railAt(r.r, Math.max(0, Math.min(r.r.len, r.s + 6 * r.way))), b = Math.atan2(q.t[0] * o.t[2] - q.t[2] * o.t[0], q.t[0] * o.t[0] + q.t[2] * o.t[2]) * r.way; r.bend = b; if (Math.abs(b) > 0.05 && b * r.lean > 0) r.v += Math.min(7, Math.abs(b) * 24) * Math.min(1, Math.abs(r.lean)) * Math.max(0.2, 1 - r.v / 120) * dt; }
    r.v = Math.max(9, Math.min(T.maxSpeed * this.roof, r.v)); this.comboT += dt * 0.5;
    if (i.dashP) { if (this.stam < T.dashCost - 1e-6) this.emit('empty', 'stam'); else { this.stam -= T.dashCost; r.v += this.gain(9); this.emit('dash', false); } }
    r.s += r.v * r.way * dt; if (r.way > 0 && r.s >= r.r.len && r.r.next) { const n = this.railPick(r); r.s -= r.r.len; r.r = n; this.lastRail = n; if (n.fork) this.on('fork'); }
    const end = r.way > 0 ? r.s >= r.r.len : r.s <= 0; q = this.railAt(r.r, Math.max(0, Math.min(r.r.len, r.s))); const t = q.t.map(k => k * r.way), k = Math.exp(-14 * dt);
    r.x = ((r.x ?? p.x - q.x)) * k; r.z = ((r.z ?? p.z - q.z)) * k; r.y = ((r.y ?? p.y - q.y)) * k; p.x = q.x + r.x; p.z = q.z + r.z; p.y = q.y + r.y + 0.02 - r.under * Player.HANG; v.x = t[0] * r.v; v.y = t[1] * r.v; v.z = t[2] * r.v;
    const f = Math.hypot(t[0], t[2]) || 1; this.dir = { x: t[0] / f, z: t[2] / f }; this.n = { x: 0, y: 1, z: 0 }; this.ground = true; this.coy = 0; this.airT = 0; this.state = 'grind'; this.wall = null;
    // Something on the rail stops you like a wall does, unless you jumped it, ducked it or changed rails
    let hit = null; if (World.course) /* in the sandbox a corner of the next island may poke through a rail: that never throws you off */ for (const h of tuck || r.under > 0.3 ? [0.75] : [0.75, 1.35]) World.sphere(() => p.x - t[2] * r.lean * 0.55, () => p.y + h, () => p.z + t[0] * r.lean * 0.55, 0.34, (x, y, z, d, b) => { if (Math.abs(y) < 0.5 && x * t[0] + z * t[2] < -0.45 && b.kind !== 'tree') { const l = Math.hypot(x, z) || 1; hit = { x: x / l, z: z / l, key: b.id + ':rail' }; } });
    const off = () => { this.rail = null; this.ground = false; this.railLock = 0.3; this.state = 'air'; this.rising = false; this.jumped = true; this.dropLock = true; this.dove = false; this.setH(t[0], t[2], r.v * Math.max(0.6, f)); if (f < 0.97) this.carry = Math.max(this.carry, r.v); };
    if (hit && this.shield <= 0) { off(); this.wall = hit; this.wallT = 0.12; this.wallAge = 0; this.pre = { x: v.x, z: v.z }; const w = -(v.x * hit.x + v.z * hit.z); if (w > 14) { this.crash = { t: T.crashGrace, hit: Math.max(w, 27) }; this.setH(1, 0, 0); v.y = 0; this.state = 'crash'; this.emit('impact', w); } return; }
    // Hanging under a rail you swing. Jump on the way up of the swing and you are thrown at the next rail, and hang on to that
    if (r.under > 0.6 && dt) r.sw = (r.sw || 0) + dt * 6.2;
    if (this.buf > 0 && dt && r.under > 0.6) { const to = this.railAhead(wl ? wx : t[0] / f, wl ? wz : t[2] / f, r); if (to) { const good = Math.sin(r.sw || 0) > 0.2, d = Math.hypot(to.x - p.x, to.z - p.z), sp = Math.max(18, r.v); r.v = sp + (good ? this.gain(4) : 0); r.fly = { a: { ...p }, b: to, t: 0, T: Math.max(0.3, d / sp), up: 1.2 + d * 0.09 }; this.buf = 0; this.chain++; if (good) this.emit('perfect', 'swing'); this.emit('jump'); return; } }
    if (this.buf > 0 && dt) { off(); const side = wl ? wx * -t[2] / f + wz * t[0] / f : 0, y0 = v.y; v.y = Math.max(y0 * 0.6, 0) + T.jump * (1 + 0.12 * r.under); if (Math.abs(side) > 0.35) { const s0 = this.speed; v.x += -t[2] / f * Math.sign(side) * T.railHop; v.z += t[0] / f * Math.sign(side) * T.railHop; this.setH(v.x, v.z, Math.max(s0, 14)); } this.rising = true; this.buf = 0; this.emit('jump'); }
    else if (end) { off(); if (kind === 3 && r.r.to && r.way > 0) { this.aimed({ to: r.r.to, land: true }, r.v); this.rising = false; this.chain++; this.emit('launch', r.v); } else { v.y = t[1] * r.v; this.coy = T.coyote; } }
    this.hoops(from, dt);
  }

  // Speed won by landing arrives over a moment instead of all at once. Pulling back turns it down
  pour(wx, wz, wl, dt) {
    if (this.pool <= 0) { this.quick = 4; return; } if (this.dashT >= 0) return; const v = this.v, s = this.speed; if (s < 1 || (wl && v.x * wx + v.z * wz < -0.2 * s)) { this.pool = 0; return; }
    const d = Math.min(this.pool, (this.pool * this.quick + 3) * dt); this.pool -= d; this.setH(v.x, v.z, s + d);
  }

  // ---------- flow, in the levels ----------
  // Crouching in the air: the press shoves you down at once, holding keeps pulling. Sideways speed and steering are left alone.
  // Held over from a slide, it waits until you are really falling, so gaps, jumps, pads, lips and hoops still carry you. Press again to go down at once
  dropStep(i, riding) {
    const T = TUNE, v = this.v; if (!i.slide || i.slideP || v.y < -18) this.dropLock = false; else if (this.ground) this.dropLock = true;
    this.drop = !!(i.slide || i.slideP) && !this.ground && !this.jet && !riding && !this.dropLock; if (!this.drop) return;
    this.dove = true; this.deep = true; this.sink = true; this.wallRun = 0; this.rising = false;
    if (i.slideP) { if (v.y > -T.dropPush) v.y = Math.max(v.y - T.dropPush, -T.dropPush); this.emit('drop'); }
  }
  // Speed ramps take you up at the speed you bring, if it is enough. On corners a dash turns all your speed the way you point. Shafts turn a hard hit into height.
  flow(dt) {
    const p = this.p, v = this.v, s = this.speed; this.corner = false; this.soft = false; this.slowT -= dt;
    for (const w of World.vols(p.x, p.y, p.z)) {
      if (w.type === "door") { if (p.x > w.lo[0] && p.x < w.hi[0] && p.y > w.lo[1] && p.y < w.hi[1] && p.z > w.lo[2] && p.z < w.hi[2] && v.x * w.F[0] + v.z * w.F[1] > 0) { p.x += w.off[0]; p.y += w.off[1]; p.z += w.off[2]; this.ground = false; this.deck = null; if (this.safe) this.safe = { x: p.x, y: p.y, z: p.z }; this.shield = Math.max(this.shield, 0.3); this.emit("door", w); return; } continue; }
      if (w.type === "turn") {
        if (p.x > w.lo[0] && p.x < w.hi[0] && p.y > w.lo[1] && p.y < w.hi[1] && p.z > w.lo[2] && p.z < w.hi[2]) this.corner = true;
      } else if (w.type === "soft") { if (p.x > w.lo[0] && p.x < w.hi[0] && p.y > w.lo[1] && p.y < w.hi[1] && p.z > w.lo[2] && p.z < w.hi[2]) { this.soft = !w.still; this.shield = Math.max(this.shield, 0.05); } }
      else if (w.type === "rush") {
        const x = p.x - w.o[0], z = p.z - w.o[2], a = x * w.F[0] + z * w.F[1], b = x * w.R[0] + z * w.R[1]; if (a < 0.3 || a > w.L - 1 || Math.abs(b) > w.w + 0.4) continue;
        const up = p.y - w.o[1] - w.H * w.prof(a / w.L), along = v.x * w.F[0] + v.z * w.F[1]; if (up < -3 || up + Math.min(0, v.y) * dt * 2 > 0.7) continue;
        const e = this.dashT >= 0 ? along * this.dashOut / this.dashSpd : along; // a dash alone is not momentum
        if (e < w.min) { if (this.ground && !w.easy && a < 8 && along > 6 && this.slowT < 0) { this.slowT = 3; this.emit("slow", e); } continue; }
        this.endDash(); this.rush = { w, a, b, s: this.dashT >= 0 ? e : Math.max(e, this.speed), jump: false }; this.slide = false; this.wallRun = 0; this.rising = false; this.carry = 0; this.land({ x: 0, y: 1, z: 0 }, 0); this.emit("rush"); if (!w.easy) this.score("rush", 0.8, "Speed ramp"); this.rushStep(this.inp, dt, w.F[0], w.F[1], 1); return;
      }
    }
  }
  rushStep(i, dt, wx, wz, wl) {
    const r = this.rush, w = r.w, p = this.p, v = this.v, T = TUNE, f = wl ? wx * w.F[0] + wz * w.F[1] : 0, side = wl ? wx * w.R[0] + wz * w.R[1] : 0, h = a => w.H * w.prof(Math.max(0, Math.min(1, a / w.L)));
    if (f < -0.3) r.s -= 45 * dt;
    if (i.dashP && this.stam >= T.dashCost) { this.stam -= T.dashCost; r.s += this.gain(7); this.emit("dash", false); }
    if (i.jumpP) r.jump = true; this.buf = 0; this.comboT += dt; r.s = Math.min(r.s, T.maxSpeed * this.roof);
    const k = (h(r.a + 0.2) - h(r.a - 0.2)) / 0.4, l = Math.hypot(1, k), s = r.s / l;
    r.a += s * dt; r.b = Math.max(-w.w, Math.min(w.w, r.b + side * 14 * dt));
    p.x = w.o[0] + w.F[0] * r.a + w.R[0] * r.b; p.z = w.o[2] + w.F[1] * r.a + w.R[1] * r.b; p.y = w.o[1] + h(r.a) + 0.01; v.x = w.F[0] * s; v.z = w.F[1] * s; v.y = s * k; this.n = { x: -w.F[0] * k / l, y: 1 / l, z: -w.F[1] * k / l };
    this.ground = true; this.coy = T.coyote; this.airT = 0; this.state = i.slide ? "slide" : "run"; this.dir = { x: w.F[0], z: w.F[1] };
    if (r.s < w.min * 0.7) { this.rush = null; return; }
    if (r.a < w.L) return;
    this.rush = null; this.setH(w.F[0], w.F[1], r.s); v.y = 0;
    this.n = { x: 0, y: 1, z: 0 }; this.grip = 1; this.give(0.5);
    if (r.jump) { v.y = T.jump; this.leave(); this.emit("jump"); } // a jump pressed on the way up fires at the top
  }
  // The speed you ran up with. A slope turns some of it upward, or wears it down, and a lip gives that back
  bring(dt) { const s = this.dashT >= 0 ? Math.min(this.dashOut, this.speed) : this.speed, l = Math.hypot(this.inp.x, this.inp.z), back = l > 0.1 && s > 1 && this.v.x * this.inp.x + this.v.z * this.inp.z < -0.2 * s * l; this.lead = this.ground && !back ? Math.max(Math.hypot(s, this.ground ? Math.max(0, this.v.y) : 0), this.lead - 14 * dt) : back ? 0 : Math.max(s, this.lead - 40 * dt); }
  // Launch lips that know where they send you: a high arc if you are slow, and never less than the speed you bring
  aimed(w, h) {
    const p = this.p, X = w.to[0] - p.x, Z = w.to[2] - p.z, d = Math.hypot(X, Z), dh = w.to[1] - p.y; let u = Math.max(16, d / 2.4, Math.min(100, h)), t = d / u;
    if (w.land) { const over = h > 40 ? Math.max(0.8, 3 - (h - 40) * 0.08) : 3, vy = Math.sqrt(52 * Math.max(dh + over, over > 2 ? 2 : over)); /* the faster you come, the flatter it throws you, so it never takes speed away */ t = Math.max(t, vy / 26 + Math.sqrt((vy * vy / 52 - dh) / 18)); } else t = Math.max(t, (62 - Math.sqrt(Math.max(0, 3844 - 52 * dh))) / 26);
    let lo = -10, hi = 90; for (let n = 0; n < 18; n++) { const m = (lo + hi) / 2, top = Math.max(0, m / 26), y = t < top ? m * t - 13 * t * t : (m > 0 ? m * m / 52 : 0) - 18 * (t - top) ** 2; if (y < dh) lo = m; else hi = m; }
    this.v.y = Math.max(5, hi); let out = d / t;
    if (h > out) { // Fast: straight at it instead, flat out. Only where that would throw you clean past the landing is some of it held back, and landing pays that back in full. A steep one turns speed into height, so there it is the whole speed that is kept
      const rise = q => (dh + 1.2) * q / d + 13 * d / q, whole = Math.max(h, Math.hypot(out, this.v.y)); let top = h;
      if (rise(top) > 40) { let a = out, b = top; for (let n = 0; n < 16; n++) { const m = (a + b) / 2; if (Math.hypot(m, rise(m)) > whole) b = m; else a = m; } top = a; } if (top > out) { out = top; this.v.y = Math.max(2, rise(top)); }
    }
    this.setH(X, Z, out); this.carry = Math.max(this.carry, h);
  }

  // Wind carries you toward its own speed; you can still steer against it
  air(dt) {
    this.inWind = null; const p = this.p, v = this.v; if (World.course && this.ride > 0) return; if (World.course && this.jetStep(dt)) return; // a hoop's throw goes where it aims
    for (const w of World.vols(p.x, p.y, p.z)) if (w.type === 'wind' && p.x > w.lo[0] && p.x < w.hi[0] && p.y > w.lo[1] - 1 && p.y < w.hi[1] && p.z > w.lo[2] && p.z < w.hi[2]) {
      this.inWind = w; const k = Math.min(1, (w.v[1] > 0 ? 1.6 : 3.2) * dt); // rising air only ever lifts you: what you came in with is yours
       if (w.v[1]) { v.y += (w.v[1] - v.y) * k + (this.ground ? 0 : 30 * dt); if (w.v[1] > 0 && this.ground && !this.slide) { v.y = Math.max(v.y, 7); this.ground = false; this.jumped = true; } if (w.v[1] > 0) this.rising = false; }
      for (const [q, a] of [['x', 0], ['z', 2]]) if (w.v[a] && v[q] * Math.sign(w.v[a]) < Math.abs(w.v[a])) v[q] += (w.v[a] - v[q]) * k;
    }
  }
  // Jet streams hold you up and lean on you, nothing more: you keep your speed and your own direction, and steer as you do in any air.
  // Hold jump to rise, slide to sink. Only the soft outer edge pushes back
  jetStep(dt) {
    const p = this.p, v = this.v, was = this.jet; this.jet = null;
    for (const w of World.vols(p.x, p.y, p.z)) {
      if (w.type !== "stream") continue; const x = p.x - w.o[0], y = p.y - w.o[1], z = p.z - w.o[2], a = x * w.F[0] + z * w.F[1], b = x * w.R[0] + z * w.R[1]; if (a < w.a0 || a > w.a1) continue;
      const [mb, mh] = w.mid(a), [nb, nh] = w.mid(a + 1), db = b - mb, dh = y + 0.9 - mh, near = Math.max(0, Math.min(1, (w.a1 - a) / 70)), R = 11 + 6 * near; if (Math.abs(db) > 21 || dh < -14 || dh > 17) continue;
      if (was) for (const g of w.gates) if (was.a < g.a && a >= g.a) { const m = Math.hypot(b - g.b, y + 0.9 - g.h); if (m < 3.9) { const n = m < 1.9 ? 2 : 1; this.threads++; this.setH(v.x, v.z, this.speed + this.gain(n === 2 ? 14 : 8)); this.chain++; this.score("thread" + n, n === 2 ? 1 : 0.6, n === 2 ? "Bullseye" : "Threaded"); this.emit("thread", n); } else this.threads = 0; }
      if (!was) this.threads = 0; const i = this.inp, dashing = this.dashT >= 0, l = Math.hypot(1, nb - mb), fx = (w.F[0] + w.R[0] * (nb - mb)) / l, fz = (w.F[1] + w.R[1] * (nb - mb)) / l;
      if (!dashing) { const along = v.x * fx + v.z * fz; if (along < 44) { const g = Math.min(20 * dt, 44 - along); v.x += fx * g; v.z += fz * g; } if (this.speed > 5) this.steer(fx, fz, 0.35, dt); } // a steady push, and a very slow lean downwind
      // Near the edge you may only drift out as fast as there is room left, so you ease along it and never pop out. The tube narrows toward its landing
      const sg = Math.sign(db), r0 = R * 0.5, room = R - Math.abs(db), out = (v.x * w.R[0] + v.z * w.R[1] - (nb - mb) * Math.max(0, v.x * w.F[0] + v.z * w.F[1])) * sg, most = room * 2.4 - 1;
      if (Math.abs(db) > r0 && out > most) { const s0 = this.speed, c = (out - most) * Math.min(1, (10 + 80 * Math.max(0, 1 - Math.max(0, room) / (R - r0)) ** 2) * dt) * sg; v.x -= w.R[0] * c; v.z -= w.R[1] * c; this.setH(v.x, v.z, s0); }
      const rise = (nh - mh) * Math.max(0, v.x * w.F[0] + v.z * w.F[1]), want = i.jump ? 13 : i.slide ? -13 : Math.max(-5, Math.min(5, -dh * 0.6)), cap = dh > 10 ? -(dh - 10) * 5 : dh < -8 ? -(dh + 8) * 5 : 0; v.y += (want + cap + rise - v.y) * Math.min(1, 4 * dt);
      this.shield = Math.max(this.shield, 0.4); this.ground = false; this.slide = false; this.rising = false; this.airT = 0; this.jet = { a }; this.inWind = w; return true;
    }
    return false;
  }
  // Flying through a hoop shoots you along the way it faces. Hoops on a string carry you straight to the next one. In the sandbox a jump, dash or slide lets go
  // What a hoop would do to you going through it one way (sg 1) or the other (-1). The arrows on screen are drawn from this too
  // In a level a hoop only ever sends you on: to the next hoop, and from the last one onto the platform that comes after it
  hoopLand(h) {
    if (h.land !== undefined) return h.land; h.land = null; const R = World.course && World.course.route; if (!R || !h.str) return null; const D = h.d, f = Math.hypot(D[0], D[2]) || 1, seen = r => { const x = r[0] - h.x, z = r[2] - h.z, l = Math.hypot(x, z); return { l, k: (x * D[0] + z * D[2]) / (l * f || 1) }; };
    let i = R.findIndex(r => Math.hypot(r[0] - h.x, r[1] + 0.9 - h.y, r[2] - h.z) < 2.5), near = 1e9; if (i < 0) { R.forEach((r, n) => { const q = seen(r); if (q.k > 0.5 && q.l > 9 && q.l < 90 && Math.abs(r[1] - h.y) < 45 && q.l < near && World.below(r[0], r[1] + 1, r[2], 4)) { near = q.l; i = n - 1; } }); }
    // A hoop beside the line: a floor straight ahead of it, or a little to either side. Else the next point of the line
    if (!h.next && i < 0 || i >= 0 && near < 1e9) { for (const a of [0, 0.12, -0.12, 0.25, -0.25, 0.4, -0.4]) { const X = (D[0] * Math.cos(a) - D[2] * Math.sin(a)) / f, Z = (D[2] * Math.cos(a) + D[0] * Math.sin(a)) / f; for (let m = 12; m <= 44; m += 4) { const w = World.below(h.x + X * m, h.y + 2, h.z + Z * m, 22), e = w && World.below(h.x + X * (m + 6), h.y + 2, h.z + Z * (m + 6), 22); if (w && e && Math.abs(w.h - e.h) < 1.5 && w.h < h.y - 1) return h.land = [h.x + X * (m + 3), w.h, h.z + Z * (m + 3)]; } }
      let best = null, d = 1e9; for (const r of R) { const q = seen(r); if (q.k > 0.6 && q.l > 14 && q.l < 60 && Math.abs(r[1] - h.y) < 24 && q.l < d) { d = q.l; best = r; } } return h.land = best && [best[0], best[1] + 1, best[2]]; }
    // The first place on the way that has a floor, then on along it, to a third of the way or 34 m out
    for (let n = i + 1; n < Math.min(R.length, i + 6); n++) { const a = R[n], u = World.below(a[0], a[1] + 1.5, a[2], 5); if (!u || Math.hypot(a[0] - h.x, a[2] - h.z) < 5) continue; let to = [a[0], u.h, a[2]]; const b = R[n + 1]; if (b) { const L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; for (let m = 3; m <= Math.min(24, L * 0.6); m += 3) { const x = a[0] + (b[0] - a[0]) * m / L, z = a[2] + (b[2] - a[2]) * m / L; if (Math.hypot(x - h.x, z - h.z) > 36) break; const w = World.below(x, a[1] + 1.5, z, 5); if (!w || Math.abs(w.h - to[1]) > 1.5) break; to = [x, w.h, z]; } } return h.land = to; }
    return null;
  }
  // Where exactly to come down there, which way to face, and how fast: along the way on, near the start of the floor, and never faster than the floor is long
  hoopRun(h, on) {
    if (h.run) return h.run; const R = World.course.route, fl = (x, y, z) => World.below(x, y + 1.6, z, 4.5); let k = 0, near = 1e9; if (!h.next) { let c = null, m = 13; for (const r of R) { const q = Math.hypot(r[0] - on[0], r[2] - on[2]), w = q < m && Math.abs(r[1] - on[1]) < 4 && Math.hypot(r[0] - h.x, r[2] - h.z) > 13 && fl(...r); if (w) { m = q; c = [r[0], w.h, r[2]]; } } if (c) on = c; } R.forEach((r, n) => { const d = Math.hypot(r[0] - on[0], (r[1] - on[1]) * 2, r[2] - on[2]); if (d < near) { near = d; k = n; } });
    let d = [on[0] - h.x, on[2] - h.z], l = Math.hypot(...d) || 1; const A = R[k], Z = R.slice(k + 1).find(r => Math.hypot(r[0] - A[0], r[2] - A[2]) > 5); if (near < 14 && Z) { d = [Z[0] - A[0], Z[2] - A[2]]; l = Math.hypot(...d); const s = ((on[0] - A[0]) * d[0] + (on[2] - A[2]) * d[1]) / l / l, x = A[0] + d[0] * s, z = A[2] + d[1] * s, u = Math.hypot(x - h.x, z - h.z) > 11 && fl(x, on[1] + 1, z); if (u) on = [x, u.h, z]; } else for (let n = k; n < Math.min(R.length, k + 4); n++) { const e = [R[n][0] - on[0], R[n][2] - on[2]], m = Math.hypot(...e); if (m > 7 && (e[0] * d[0] + e[1] * d[1]) / (m * l) > -0.3) { d = e; l = m; break; } } d = d.map(v => v / l);
    // A ramp or a bouncer sends you its own way, so come in along that. And keep to the middle of whatever it is
    { const w = fl(...on), b = w && w.box, g = b && b.dir; if (g && b.pow) { const v = Array.isArray(g) ? [g[0], g[g.length - 1]] : [g.x, g.z], m = Math.hypot(...v); if (m > 0.2) d = v.map(q => q / m); } if (b && b.h && b.x !== undefined) { const e = (b.x - on[0]) * -d[1] + (b.z - on[2]) * d[0], q = [on[0] - d[1] * e, on[2] + d[0] * e]; if (Math.abs(e) < 12 && Math.min(b.h[0], b.h[2]) < 16) { const u = fl(q[0], on[1] + 1.5, q[1]); if (u) on = [q[0], u.h, q[1]]; } } }
    const reach = (x, y, z, s, far) => { let m = 0; for (; m < far; m += 1.5) { const w = fl(x + d[0] * s * (m + 1.5), y, z + d[1] * s * (m + 1.5)); if (!w || Math.abs(w.h - y) > 1.6) break; y = w.h; } return m; };
    let [x, y, z] = on; for (let back = Math.max(0, reach(x, y, z, -1, 24) - 3); back >= 1.5; back -= 1.5) { const X = x - d[0] * back, Z = z - d[1] * back, w = World.below(X, y + 4, Z, 9); if (w && Math.hypot(X - h.x, Z - h.z) > 13 && h.y - w.h > 1) { x = X; y = w.h; z = Z; break; } }
    return h.run = { to: [x, y, z], d, len: reach(x, y, z, 1, 60) };
  }
  // Carried in one smooth curve from the last hoop down onto the floor
  hoopArc(dt) {
    const a = this.arc, p = this.p, v = this.v; a.t = Math.min(1, a.t + dt / a.T); const t = a.t, q = t * t, c = q * t; for (const [n, k] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const at = (2 * c - 3 * q + 1) * a.a[n] + (c - 2 * q + t) * a.u[n] * a.T + (3 * q - 2 * c) * a.b[n] + (c - q) * a.w[n] * a.T, go = ((6 * q - 6 * t) * (a.a[n] - a.b[n])) / a.T + (3 * q - 4 * t + 1) * a.u[n] + (3 * q - 2 * t) * a.w[n]; v[k] = go + (at - p[k]) * 8; }
    if (t >= 1) this.arc = null;
  }
  hoopAim(h, sg) {
    if (World.course && h.str) sg = 1; const on = !h.next && this.hoopLand(h); if (on && sg > 0 && this.hoopRun(h, on).len < 3) { const b = this.p, v = this.v, n = h.tier - 1, w = [on[0] - b.x, on[1] + 1.4 - b.y, on[2] - b.z], l = Math.hypot(...w) || 1, s = Math.min((h.cap || 105) * this.roof, l / 0.42, Math.max(Math.hypot(v.x, v.y, v.z), TUNE.hoopMin[n] * TUNE.hoopLow * TUNE.hoop * this.mult)); return { dir: w.map(v => v / l), to: null, s, ride: l / s, sg }; }
    if (on && sg > 0) { const T = TUNE, b = this.p, v = this.v, n = h.tier - 1, w = [on[0] - b.x, on[1] + 1.4 - b.y, on[2] - b.z], l = Math.hypot(...w) || 1, s = Math.min((h.cap || 105) * this.roof, l / 0.42, Math.max(Math.hypot(v.x, v.y, v.z) + T.hoopAdd[n] * T.hoop * T.push * this.mult, T.hoopMin[n] * T.hoopLow * T.hoop * this.mult)); const r = this.hoopRun(h, on), e = Math.max(14, Math.min(s, r.len / 0.8)), go = [r.to[0] - b.x, r.to[1] - b.y, r.to[2] - b.z], L = Math.hypot(...go) || 1, D = h.d.map((v, k) => v * 0.6 + go[k] / L + (k === 1 ? 0.2 : 0)), m = Math.hypot(...D) || 1, T2 = L * 1.06 / ((s + e) / 2), dir = D.map(v => v / m); return { dir, to: null, s, ride: T2 + 0.05, sg, arc: { t: 0, T: T2, a: [b.x, b.y, b.z], b: r.to, u: dir.map(v => v * s), w: [r.d[0] * e, -5, r.d[1] * e] } }; }
    const T = TUNE, b = this.p, v = this.v, n = h.tier - 1, to = sg > 0 ? h.next : h.prev, w = to ? [to[0] - b.x, to[1] - b.y - 0.9, to[2] - b.z] : h.d.map(v => v * sg), l = Math.hypot(...w) || 1, dir = w.map(v => v / l), R = this.roof;
    const s = Math.min((h.cap || 105) * R, (105 - 35 * Math.max(0, dir[1])) * R, Math.max(Math.hypot(v.x, v.y, v.z) + T.hoopAdd[n] * T.hoop * T.push * this.mult, T.hoopMin[n] * T.hoopLow * T.hoop * this.mult));
    return { dir, to, s, sg, ride: to ? l / s * 1.03 : [0.55, 0.65, 0.75][n] }; // the last one of a string holds you up a moment longer, so there is time to pick a landing
  }
  hoops(a, dt) {
    this.hoopT -= dt; const b = this.p, T = TUNE;
    for (const h of World.vols(b.x, b.y, b.z)) {
      if (h.type !== 'hoop' || (h.id === this.hoopId && this.hoopT > 0)) continue; const d = h.d, A = [a.x - h.x, a.y + 0.9 - h.y, a.z - h.z], B = [b.x - h.x, b.y + 0.9 - h.y, b.z - h.z], s0 = A[0] * d[0] + A[1] * d[1] + A[2] * d[2], s1 = B[0] * d[0] + B[1] * d[1] + B[2] * d[2]; if (s0 * s1 > 0 || s0 === s1) continue;
      const t = s0 / (s0 - s1); if (Math.hypot(...A.map((v, n) => v + (B[n] - v) * t)) > h.rad + 0.5) continue;
      const { dir: [x, y, z], to, s, ride, sg, arc } = this.hoopAim(h, s1 > s0 ? 1 : -1), v = this.v; this.arc = arc || null; this.hoopSg = sg; this.hoopStr = h.str || null; if (World.course) this.carry = Math.max(this.carry, this.speed);
      this.hoopId = h.id; this.hoopT = 1.5; this.chain++; this.rail = null; this.endDash();
      v.x = x * s; v.z = z * s; if (!this.ground || to || arc || y > 0.2) { v.y = y * s; this.dropLock = true; this.ground = false; this.jumped = true; this.slide = false; this.coy = 0; this.rising = false; this.wallRun = 0; this.wallT = 0; this.airT = 0; this.ride = ride; }
      this.shield = Math.max(0, this.ride) + 2; this.emit('hoop', h.tier); return;
    }
  }
  endDash() { if (this.dashT >= 0 && this.speed > this.dashOut) this.setH(this.v.x, this.v.z, this.dashOut); this.dashT = -1; this.dashCd = 0.08; }
  startSlide(kick) {
    this.slide = true;
    if (this.slideCd <= 0 && kick) { const s = this.speed; if (s < 16) this.setH(this.v.x, this.v.z, Math.min(16, s + kick)); this.slideCd = 1.3; }
    this.emit('slide');
  }
  blockedAbove() { return !!World.ray(this.p.x, this.p.y + 0.5, this.p.z, 0, 1, 0, 1.4); }

  // A hop pressed too early or too late: part of the chain goes, once
  badHop() { if (this.hopBad) return; this.hopBad = true; this.hopN = Math.floor((this.hopN || 0) * TUNE.hbKeep / 100); }
  // What the trainer shows: how many ms before (-) or after the landing the press came, and whether it counted
  hopNote(t, ok) { this.hopEv = { ms: Math.round(t * 1000), ok, k: (this.hopEv ? this.hopEv.k : 0) + 1 }; }
  hop(v) {
    const T = TUNE, s = this.speed, early = this.solid < 0.02 ? T.buffer - this.buf : 0, at = (early > 0.0005 ? -early : this.solid) + (this.tapOff || 0), off = Math.abs(at), ok = off <= T.hbTime + 0.001; this.hopNote(at, ok); if (!ok) { this.badHop(); return; }
    const n = this.hopN = (this.hopN || 0) + 1; this.hopped = true;
    let b = Math.min(T.hbMost, T.hbFirst + T.hbStep * (n - 1) ** T.hbCurve) * (1 - T.hbLoss / 100 * Math.min(1, off / T.hbTime)) * (1 + T.hsHop / 100 * (this.str || 0)) * Math.min(1, this.air0 / 0.6); // tiny hops under a low roof pay little, so they can't be spammed
    b = Math.min(b, Math.max(0, T.hbTop - s)); if (s + b > T.maxSpeed) this.loose = Math.max(this.loose || 0, s + b + 1); if (b > 0) { this.setH(v.x, v.z, s + b); this.emit('hop', b); }
  }
  // How cleanly you are carving, 0 to 1: left or right alone, and the view turning the same way without a jerk
  carve(wx, wz, wl, dt) {
    const v = this.v, a = wl ? Math.atan2(wx, wz) : null, was = this.lookA, on = wl && this.inp.side && was !== null && was !== undefined && this.speed > 14; this.lookA = this.inp.side ? a : null; let k = 0;
    if (on) { const d = Math.atan2(Math.sin(a - was), Math.cos(a - was)) / dt, side = Math.sign(v.z * wx - v.x * wz) || 1; this.lookV = (this.lookV || 0) + (d * side - (this.lookV || 0)) * Math.min(1, dt * 10); k = Math.max(0, Math.min(1, (this.lookV - 0.25) / 0.9)) * (this.lookV > 7 ? 0 : 1); } else this.lookV = 0;
    this.sway += (k - this.sway) * Math.min(1, dt * 12); if (this.sway < 0.001) this.sway = 0; this.smooth(wx, wz, wl, dt);
  }
  // The best speed to turn the view at, radians a second: quick when you are slow, gentle when you are fast
  bestTurn(s) { const T = TUNE; return Math.max(0.1, T.hsSlow * (Math.max(5, s) / 10) ** Math.log10(T.hsFast / T.hsSlow)) * Math.PI / 180; }
  // How well you are air strafing, 0 to 1 (str): left or right alone, and the view turning that way evenly and at the best speed. It falls off on both sides of that. A flick loses it for a moment
  smooth(wx, wz, wl, dt) {
    const T = TUNE, v = this.v, s = this.speed, best = this.bestTurn(s), cl = x => Math.max(0, Math.min(1, x)), a = wl && this.inp.side ? Math.atan2(wx, wz) : null, was = this.strA; this.strA = a; this.strCd = Math.max(0, (this.strCd || 0) - dt); this.strG = Math.max(-1, this.strG - dt); const real = this.inp.turn !== undefined; let q = 0; if (real) { this.strQ = this.inp.turn; this.strV += (this.strQ - this.strV) * Math.min(1, dt * 30); this.strS += (this.strQ - this.strS) * Math.min(1, dt * 8); } // the game tells how fast the view really turns. Without that it is worked out from the push
    if (a === null) { if (!real) { this.strV *= Math.max(0, 1 - 8 * dt); this.strS *= Math.max(0, 1 - 8 * dt); this.strT = 0; } }
    else if (was !== null && was !== undefined) {
      let d = Math.atan2(Math.sin(a - was), Math.cos(a - was)); if (Math.abs(d) > 2) { d -= Math.sign(d) * Math.PI; if (this.str > 0.3 && !(this.strG > -0.4)) this.strG = 0.2; } // swapping A for D turns the push around, not the view
      if (!real) { this.strT += dt; if (Math.abs(d) > 1e-6) { this.strQ = d / this.strT; this.strT = 0; } else if (this.strT > 0.045) this.strQ = 0; // the view only moves once a picture, so a turn is measured from one move to the next: the same at any frame rate
      this.strV += (this.strQ - this.strV) * Math.min(1, dt * 25); this.strS += (this.strQ - this.strS) * Math.min(1, dt * 8); }
      const c = v.z * wx - v.x * wz, r = this.strR = this.strV * (Math.sign(c) || 1) / best, j = T.hsJerk / 100; if (Math.abs(this.strV) > T.hsFlick * best) this.strCd = T.hsLock;
      if (s > 7 && !this.strCd) q = cl(1 - Math.abs(r - 1) * 100 / T.hsRoom) ** T.hsFall * (j ? cl(1 - (Math.abs(this.strV - this.strS) / best - 1.3 + 1.1 * j) / (1 - 0.5 * j)) : 1) * cl((Math.abs(c) / s - 0.6) / 0.25);
    }
    if (this.strG > 0 && !this.strCd && a !== null) q = Math.max(q, T.hsSwap / 100); // a clean swap from one side to the other keeps part of it. Tapping back and forth without turning does not
    this.str += (q - this.str) * Math.min(1, dt * 14); if (this.str < 0.001) this.str = 0;
  }
  // What a good strafe pays between hops: speed, more of it the longer the chain, and your path bends with the view
  hopStrafe(wx, wz, dt) {
    const T = TUNE, v = this.v, n = this.hopN || 0; if (!(this.str > 0.02)) return; const c = Math.sign(v.z * wx - v.x * wz) || 1; this.steer(-c * wz, c * wx, (Math.abs(this.strV) + 1.5) * this.str * T.hsTurn, dt);
    const s = this.speed, g = Math.min(Math.max(0, T.hbTop - s), (T.hsPay + T.hsChain * n) * this.str * (n ? 1 : T.hsAlone / 100) * dt); this.setH(v.x, v.z, s + g); if (s + g > T.maxSpeed) this.loose = Math.max(this.loose || 0, s + g + 1);
  }
  // Rotate horizontal velocity toward a direction without changing its length
  steer(wx, wz, rate, dt) {
    const v = this.v, a = Math.atan2(v.x, v.z), b = Math.atan2(wx, wz);
    let d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); d = Math.max(-rate * dt, Math.min(rate * dt, d));
    const s = this.speed; v.x = Math.sin(a + d) * s; v.z = Math.cos(a + d) * s;
  }
  runMove(wx, wz, wl, dt) {
    this.carve(wx, wz, wl, dt);
    const T = TUNE, v = this.v, n = this.n, s = this.speed, top = this.top;
    // Too steep to run: momentum drains, then you slide back down
    if (n.y < T.steep) {
      const h = Math.hypot(n.x, n.z) || 1, dx = n.x / h, dz = n.z / h, g = 34 * (1 - n.y) * 2.4 * dt; v.x += dx * g; v.z += dz * g;
      const side = wx * -dz + wz * dx; v.x += -dz * side * 16 * dt; v.z += dx * side * 16 * dt; v.y = -(v.x * n.x + v.z * n.z) / n.y; return;
    }
    if (s > top * 1.02 && wl) {
      const dot = (v.x * wx + v.z * wz) / s;
      if (dot > -0.3) { this.steer(wx, wz, (this.ice > 0 ? 1.4 : 5) * (this.inp.side ? T.sideTurn * (1 + T.carve * this.sway) : 1), dt); this.setH(v.x, v.z, Math.max(top, s - T.overDecay * (1 - this.sway) * (this.ice > 0 ? 0 : this.corner ? 0.1 : 1) * dt)); } // corners barely cost you speed
      else this.setH(v.x, v.z, s - T.stop * (this.ice > 0 ? 0.08 : 1) * dt);
    } else {
      const dx = wx * top * wl - v.x, dz = wz * top * wl - v.z, d = Math.hypot(dx, dz), m = (wl ? T.accel * (this.ice > 0 ? 0.3 : 1) * (this.inp.side && s > 6 ? T.sideTurn : 1) : T.stop * (this.ice > 0 ? 0.03 : 1)) * dt;
      const k = d > m ? m / d : 1; v.x += dx * k; v.z += dz * k;
    }
    v.y = -(v.x * n.x + v.z * n.z) / n.y; // hug the slope
  }
  slideMove(wx, wz, wl, dt) {
    const T = TUNE, v = this.v, n = this.n;
    if (wl) this.steer(wx, wz, T.slideTurn, dt);
    if (wl && this.speed < 5 && this.blockedAbove()) { v.x += wx * 30 * dt; v.z += wz * 30 * dt; } // never stuck under something low: you shuffle on
    v.y = -(v.x * n.x + v.z * n.z) / n.y;
    const sg = T.slideGrav * (v.y > 0 ? T.slideUp : 1) * dt; // climbing costs less than falling gives
    v.x += sg * n.y * n.x; v.z += sg * n.y * n.z; v.y -= sg * (1 - n.y * n.y);
    const s = Math.hypot(v.x, v.y, v.z), k = Math.max(0, s - (this.ice > 0 ? 0 : T.slideFric + T.slideDrag * s * s) * dt) / (s || 1);
    v.x *= k; v.y *= k; v.z *= k;
  }
  airMove(wx, wz, wl, dt) {
    this.carve(wx, wz, wl, dt);
    const T = TUNE, v = this.v, s = this.speed;
    // Long falls drift gently toward the next island, so you never drop forever
    if (!wl && v.y < -34 && this.airT > 1 && this.dashT < 0 && !this.drop) { // only while you press nothing: with a direction held you go where you look
      const c = World.catcher(this.p, -v.y, wx * wl, wz * wl); // leans toward wherever you're pushing
      if (c) { const d = Math.hypot(c.x, c.z), w = Math.min(34, d / Math.max(0.2, c.t * 0.75)), X = d > 0.5 ? c.x / d * w : wx * 8, Z = d > 0.5 ? c.z / d * w : wz * 8, k = Math.min(1, 55 * dt / (Math.hypot(X - v.x, Z - v.z) || 1)); v.x += (X - v.x) * k; v.z += (Z - v.z) * k; return; }
    }
    // Pushing into a bank too steep to stand on doesn't hold you up
    const B = this.bank; if (B && (B.t -= dt) > 0) { const d = wx * B.x + wz * B.z; if (d < 0) { wx -= B.x * d; wz -= B.z * d; wl = Math.hypot(wx, wz); if (wl < 0.05) { v.x += B.x * 6 * dt; v.z += B.z * 6 * dt; return; } wx /= wl; wz /= wl; } }
    if (this.surf > 0) return this.surfMove(wx, wz, wl, dt);
    if (!wl) { this.setH(v.x, v.z, Math.max(0, s - (T.strafe ? 0.5 : 3) * dt)); return; }
    if (T.strafe && this.inp.side && s > 7 && this.wallLock <= 0) { this.strafe(wx, wz, T.strafe, T.strafeAcc, dt); if (T.hopT) { const g = this.speed; if (g > s) this.setH(v.x, v.z, s + (g - s) * T.hsBase / 100); this.hopStrafe(wx, wz, dt); } if (this.sway > 0) this.steer(wx, wz, T.carve * this.sway, dt); const g = this.speed; if (g > s) this.strafed += g - s; if (g > T.soft * this.mult) this.setH(v.x, v.z, g - (g - T.soft * this.mult) * T.airLoss * this.hopAir * (T.hopT ? 1 : 0.5 * (1 - 0.85 * this.sway)) * dt); if (this.strafed > 3.5) { this.strafed = 0; this.emit('strafe'); } return; }
    if (T.hopT && !this.inp.side) { // W in the air: no speed past a shuffle, no turning. Looking away from where you are going with it held only slows you. Pulling back brakes
      const f = s > 0.1 ? (v.x * wx + v.z * wz) / s : 1; if (f < -0.5) { this.setH(v.x, v.z, Math.max(0, s - 16 * dt)); if (s > 1) return; } const turn = Math.acos(Math.max(-1, Math.min(1, f))); if (s > 5 && turn > 0.12) this.setH(v.x, v.z, s * Math.max(0, 1 - T.hbW * Math.min(1, turn) * dt)); const room = T.hbPush - (v.x * wx + v.z * wz); if (room > 0 && s < T.hbPush + 1) { const a = Math.min(20 * dt, room); v.x += wx * a; v.z += wz * a; } return; }
    const ctl = this.wallLock > 0 ? 0.25 : 1;
    const top = this.top; if (s > top && (v.x * wx + v.z * wz) > -0.2 * s) { this.steer(wx, wz, T.airTurn * ctl, dt); this.setH(v.x, v.z, Math.max(top, this.speed - (0.8 + Math.max(0, s - T.soft * this.mult) * T.airLoss) * this.hopAir * dt)); }
    else { const dx = wx * top * wl - v.x, dz = wz * top * wl - v.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, T.airAccel * ctl * dt / d); v.x += dx * k; v.z += dz * k; }
  }
  // Pushing sideways adds speed that way until you are already going that way at `most`. Straight on it does nothing, but keep turning so that sideways stays sideways, and it all adds up
  strafe(wx, wz, most, acc, dt) {
    const v = this.v, s = this.speed, room = most * Math.max(0, Math.min(1, (TUNE.strafeCap - s) / 25)) - (v.x * wx + v.z * wz); if (room <= 0) { if (s >= TUNE.strafeCap - 25) { const k = Math.min(1, acc * dt / s), w = v.x * wx + v.z * wz; if (w < most) { v.x += wx * k * s; v.z += wz * k * s; this.setH(v.x, v.z, s); } } return; }
    const back = Math.min(0, (v.x * wx + v.z * wz) / s); if (back < 0) { wx -= v.x / s * back; wz -= v.z / s * back; } // turn too sharply and you only turn: it pays nothing, but it does not brake you either
    const a = Math.min(acc * dt, room); v.x += wx * a; v.z += wz * a;
  }
  // On a surf ramp. It holds you by itself: do nothing and you ride along at the height you are. Press into the slope to climb, away from it to drop.
  // However hard you come down on it, the fall is caught and part of it goes into your speed along the ramp
  surfMove(wx, wz, wl, dt) {
    const T = TUNE, v = this.v, n = this.surfN, h = Math.hypot(n.x, n.z); this.surfOn += dt; this.airT = 0; this.plunge = 0; if (this.surfOn > 0.35 && this.surfOn - dt <= 0.35) this.emit('surf');
    // tx, tz = forward along the ramp, I = square to that, toward the slope. Near the flat bottom the slope has no clear side, so the last one counts
    const F = this.surfF, fl = Math.hypot(F[0], F[2]) || 1, tx = F[0] / fl, tz = F[2] / fl, side = -(n.x * -tz + n.z * tx); if (Math.abs(side) > 0.1 || !this.surfI) { const k = Math.sign(side) || 1; this.surfI = { x: -tz * k, z: tx * k }; } else { const k = this.surfI.x * -tz + this.surfI.z * tx < 0 ? -1 : 1; this.surfI = { x: -tz * k, z: tx * k }; }
    const I = this.surfI; let into = wl ? wx * I.x + wz * I.z : 0, lat = v.x * I.x + v.z * I.z, along = v.x * tx + v.z * tz; if (this.surfTop && into > 0) into = 0; // you cannot climb off the top by accident
    const want = this.surfTop ? Math.min(-3, T.surfRise * 1.4 * into) : into > 0.12 ? T.surfRise * into : into < -0.3 ? T.surfRise * 1.4 * into : h > 0.3 ? -0.5 : 0, d = Math.max(-T.surfAcc * dt, Math.min(T.surfAcc * dt, want - lat)); lat += d; if (d * lat < 0 && Math.abs(lat) > 10) along += Math.abs(d) * 0.35;
    const g = -(n.x * tx + n.z * tz) / Math.max(0.3, n.y); along += Math.max(-10, Math.min(24, -g * 30)) * dt; if (along < T.surfPush && (wl ? wx * tx + wz * tz > -0.5 : true)) along += 16 * dt; if (along > T.soft * this.mult) along -= (along - T.soft * this.mult) * T.airLoss * dt;
    v.x = I.x * lat + tx * along; v.z = I.z * lat + tz * along; const y = -(v.x * n.x + v.z * n.z) / Math.max(0.3, n.y); if (v.y < y + 6) v.y = Math.min(v.y, y) + (y - Math.min(v.y, y)); // it holds on to you over small bumps
  }
  wallMove(wx, wz, wl, dt) {
    const T = TUNE, v = this.v, w = this.wall;
    if (!w || this.drop || this.wallT <= 0 || this.wallLock > 0 || !wl) { this.wallRun = 0; return; }
    const d = v.x * w.x + v.z * w.z, tx = v.x - w.x * d, tz = v.z - w.z * d, ts = Math.hypot(tx, tz);
    const ok = ts > 5 && (tx * wx + tz * wz) / ts > 0.3 && wx * w.x + wz * w.z < 0.5 && v.y < 9 && this.grip > 0;
    if (!ok) { this.wallRun = 0; return; }
    if (this.wallRun <= 0) { v.y = Math.max(v.y, 3); this.emit('wall'); }
    const pull = this.mag > 0; if (pull && this.wallRun <= 0) this.toy('magnet'); this.wallRun = 1; if (pull) { this.grip = 1; if (v.y < 0) v.y *= 1 - Math.min(1, 9 * dt); } else this.grip = Math.max(0, this.grip - dt / T.wallTime);
    const s = pull ? Math.max(ts, Math.min(100, ts + 26 * dt)) : ts < this.top + 2 ? Math.min(this.top + 2, ts + 14 * dt) : ts;
    v.x = tx / ts * s - w.x * 2.5; v.z = tz / ts * s - w.z * 2.5; // lean in to keep contact
  }

  tryJump(wx, wz, wl) {
    const T = TUNE, v = this.v, f = this.dashFrac;
    if (f >= 0 && !this.dashAir) {                         // jump out of a ground dash: timing decides
      const good = this.inWindow, d = { ...this.dir }, s = this.dashOut; this.endDash();
      if (good) {
        this.chain++; this.setH(d.x, d.z, s); this.setH(d.x, d.z, s + this.gain(T.boost)); v.y = Math.max(0, v.y) * 0.5 + T.boostUp;
        this.leave(); this.emit('perfect', 'dash');
      } else { this.setH(d.x, d.z, Math.max(this.top, s - 4)); v.y = Math.max(0, v.y) * 0.5 + T.jump; this.leave(); this.emit('miss', f < (T.winStart + T.winEnd) / 2 ? 'Early' : 'Late'); }
      return;
    }
    if (this.ground || this.coy > 0) {
      if (this.blockedAbove()) return;
      if (T.hopT) { if (this.air0 > 0.25 && this.solid < 0.45 && !this.hopped && this.speed > 4) this.hop(v); }
      else if (this.air0 > 0.25 && this.solid < T.hopWin && !this.hopped && this.speed > 4) { const s = this.speed, b = T.hop * this.low; this.hopped = true; if (b > 0.3) { this.setH(v.x, v.z, s + b); this.emit('hop', b); } }
      if (this.slide) { const s = this.speed; this.setH(v.x, v.z, s + Math.max(0, 2.2 * (1 - s / 28))); }
      v.y = Math.max(0, v.y) * 0.7 + T.jump; this.slide = false; this.leave(); this.emit('jump'); return;
    }
    if (this.surf > 0) { const n = this.surfN; v.x += n.x * 7; v.z += n.z * 7; v.y = Math.max(v.y, 0) + 9; this.surf = 0; this.leave(); this.emit('jump'); return; }
    if (this.ledgeTry(wx, wz, wl)) return;
    if (this.wall && this.wallT > 0 && this.wallLock <= 0) { this.wallJump(); return; }
    // About to land or reach a wall? Hold the press for that instead of spending an air jump.
    const p = this.p, s = this.speed;
    if (v.y < 0 && World.below(p.x, p.y + 0.3, p.z, 0.3 - v.y * T.buffer)) return;
    if (s > 3 && World.ray(p.x, p.y + 0.9, p.z, v.x / s, 0, v.z / s, 0.45 + s * 0.1)) return;
    if (this.stam < T.jumpCost - 1e-6) { this.buf = 0; this.emit('empty', 'stam'); return; }
    this.stam -= T.jumpCost; this.endDash();
    if (wl && s < this.top) this.setH(wx, wz, Math.max(s, this.top * 0.85));
    v.y = T.jump * 0.95; this.leave(); this.tapAir = -1; this.tapJ = (this.tapJ || 0) + 1; this.emit('airjump');
  }
  wallJump() {
    const T = TUNE, v = this.v, w = this.wall; this.wallHops++; if (this.lastWall !== w.key) this.grip = 1;
    const good = !!this.crash || this.wallAge < 0.15, src = good ? this.pre : v, d = src.x * w.x + src.z * w.z;
    this.fat = this.lastWall === w.key ? Math.max(0.35, this.fat * 0.82) : 1; this.lastWall = w.key;
    let x = src.x - w.x * d, z = src.z - w.z * d;
    { const t = Math.hypot(x, z), k = t > 2 ? (t + this.gain(T.wallBoost * (good ? 1.6 : 1)) * this.fat) / t : 1; x *= k; z *= k; if (good) this.chain++; } // the same wall over and over gives less and less
    // A well-timed kick turns head-on speed into rebound instead of a crash
    const out = T.wallOut + (good ? Math.max(0, -d - 10) * 0.7 : 0);
    v.x = x + w.x * out; v.z = z + w.z * out; v.y = (T.wallUp + (good ? 1.5 : 0)) * this.fat;
    this.crash = null; this.endDash(); this.leave(); this.slide = false; this.wallLock = 0.2; this.wallT = 0; this.wallRun = 0;
    this.emit(good ? 'perfect' : 'walljump', 'wall'); return true;
  }
  // Stepping off a moving platform, you take its speed with you
  off() { const b = this.deck; this.deck = null; if (!b || !b.m) return; this.v.x += b.m[0] * 120; this.v.z += b.m[2] * 120; this.v.y += Math.max(0, b.m[1] * 120); }
  leave() { this.off(); this.ground = false; this.coy = 0; this.buf = 0; this.rising = true; this.jumped = true; this.dropLock = true; this.dove = false; }

  toy(k) { this.emit('toy', k); this.score('toy:' + k, 0.8, World.TOYS[k].name); }
  land(n, impact) {
    if (n.y > 0.6 && this.airT > 0.12) this.lands = (this.lands || 0) + 1; // only for the drawing. Little bumps on a slope are no landing
    this.air0 = this.airT; this.solid = 0; this.hopped = false; this.hopBad = false; if (this.tapAir >= 0 && this.tapAir < 0.4 && this.buf <= 0 && this.air0 > 0.25) this.hopNote(-this.tapAir, false); this.tapAir = -1;
    this.lastWall = null; this.fat = 1; this.wallHops = 0; this.wallRun = 0; this.wallT = 0; this.grip = 1; this.ceilKey = null; this.lastRail = null;
    if (this.carry) { if (this.speed > 4 && this.carry > this.speed) { this.pool = Math.max(this.pool, this.carry - this.speed); this.quick = 6; } this.carry = 0; } // the speed you took off with comes back over about a third of a second
    if (impact < 3) return;
    if (this.clean > 0 && this.speed > 4 && this.cleanV > 8) { // slide pressed right before touchdown. Doing only this pays less each time
      const fresh = 0.7 ** this.landN; this.landN = Math.min(4, this.landN + 1); this.clean = 0;
      this.setH(this.v.x, this.v.z, this.speed + this.gain(TUNE.landPay * Math.min(1, this.cleanV / 30) * fresh)); this.chain++;
      this.slide = true; this.slideCd = 1.3; this.slideMin = 0.3; this.emit(...(fresh > 0.45 ? ['perfect', 'land'] : ['land', impact]));
    } else this.emit('land', impact);
  }

  // ---------- ledges ----------
  // Jump near an edge (or hold jump on the way past one) to grab it.
  ledgeTry(wx, wz, wl) {
    if (!wl || this.jet || (this.trick && this.trick.t < 0.3) || this.ledgeLock > 0 || this.wallLock > 0) return false;
    const p = this.p, reach = 0.95 + Math.min(1.2, this.speed * 0.03), g = World.below(p.x + wx * reach, p.y + 3, p.z + wz * reach, 2.3);
    if (!g || !g.box || g.y < 0.85 || g.box.kind) return false;
    if (World.ray(p.x, p.y + 0.6, p.z, 0, 1, 0, g.h - p.y)) return false;               // something overhead
    if (World.ray(p.x, g.h + 0.4, p.z, wx, 0, wz, reach)) return false;                    // a wall between you and it
    const r = World.ray(p.x, g.h - 0.15, p.z, wx, 0, wz, reach + 0.6);
    if (!r || Math.abs(r.y) > 0.3 || r.x * wx + r.z * wz > -0.4) return false;
    const l = Math.hypot(r.x, r.z), n = { x: r.x / l, z: r.z / l }, ex = p.x + wx * r.t, ez = p.z + wz * r.t;
    this.hang = { t: 0, n, x: ex + n.x * 0.45, y: g.h - 1.6, z: ez + n.z * 0.45, b: { x: ex - n.x * 0.7, y: g.h + 0.01, z: ez - n.z * 0.7 }, s: this.crash ? Math.hypot(this.pre.x, this.pre.z) : this.speed };
    this.crash = null; this.endDash(); this.slide = false; this.wallRun = 0; this.buf = 0; this.ground = false; this.setH(1, 0, 0); this.v.y = 0; this.wall = { x: n.x, z: n.z, key: 'ledge' };
    this.trick = null; this.state = 'hang'; this.emit('grab'); return true;
  }
  hangStep(dt, wx, wz, wl) {
    const h = this.hang, p = this.p, k = Math.min(1, 28 * dt), away = wl ? wx * h.n.x + wz * h.n.z : 0; h.t += dt;
    p.x += (h.x - p.x) * k; p.y += (h.y - p.y) * k; p.z += (h.z - p.z) * k;
    if (this.tap > 0) this.pullUp(true);
    else if (this.buf > 0 && h.t > 0.06) {
      if (away > 0.3) { this.hang = null; this.pre = { x: 0, z: 0 }; this.wallAge = 9; this.wallJump(); this.ledgeLock = 0.3; } else this.pullUp(false);
    } else if (away < -0.3 && h.t > 0.16) this.pullUp(false);
    else if (away > 0.5 && h.t > 0.16) { this.hang = null; this.ledgeLock = 0.4; this.state = 'air'; }
  }
  pullUp(boost) {
    const h = this.hang; this.hang = null; this.buf = 0;
    this.man = { t: 0, d: boost ? 0.13 : 0.2, a: { ...this.p }, b: h.b, s: Math.max(8, h.s * 0.95), dir: { x: -h.n.x, z: -h.n.z }, ledge: true, boost };
    this.state = 'mantle'; this.emit('mantle');
  }
  ledgeBoost(x, z) {
    this.ledgeT = 0; this.tap = 0; const s = Math.max(12, this.speed); this.setH(x, z, s); this.setH(x, z, s + this.gain(TUNE.ledgeKick));
    this.slide = true; this.slideCd = 1.3; this.slideMin = 0.45; this.chain++; this.emit('perfect', 'ledge');
  }
  // Low walls get vaulted without breaking stride
  vaultTry(w, wx, wz, wl, pre) {
    const p = this.p; if (!wl || wx * w.x + wz * w.z > -0.4 || this.v.y > 7 || this.wallLock > 0) return false;
    const x = p.x - w.x * 0.9, z = p.z - w.z * 0.9, g = World.below(x, p.y + 1.9, z, 1.7); if (!g || g.y < 0.8 || (g.box && g.box.kind)) return false; for (const y of [0.4, 1.3]) if (World.ray(p.x, g.h + y, p.z, -w.x, 0, -w.z, 1.35)) return false; // what stands over it is in the way: never through a wall to something behind it
    const up = g.h - p.y, s = Math.hypot(pre.x, pre.z); if (up < 0.2 || up > (this.ground ? 1.45 : 0.7)) return false;
    this.man = { t: 0, d: Math.min(0.12 + up * 0.05, 1.8 / Math.max(1, s)), a: { ...p }, b: { x, y: g.h + 0.01, z }, s: Math.max(8, s * 0.97), dir: { x: pre.x || wx, z: pre.z || wz } };
    this.endDash(); this.slide = false; this.wallRun = 0; this.state = 'mantle'; this.emit('mantle'); return true;
  }
  mantleStep(i, dt, wx, wz, wl) {
    const m = this.man, p = this.p; m.t += dt; if (i.slideP) m.boost = m.boost || m.ledge;
    const t = Math.min(1, m.t / m.d), up = Math.sin(t * Math.PI / 2), f = t * t;
    p.x = m.a.x + (m.b.x - m.a.x) * f; p.z = m.a.z + (m.b.z - m.a.z) * f; p.y = m.a.y + (m.b.y - m.a.y) * up;
    if (t < 1) return;
    const fwd = wl && wx * m.dir.x + wz * m.dir.z > 0, x = fwd ? wx : m.dir.x, z = fwd ? wz : m.dir.z; this.setH(x, z, m.s); this.v.y = 0;
    this.man = null; this.ground = true; this.n = { x: 0, y: 1, z: 0 }; this.coy = TUNE.coyote; this.land(this.n, 0); this.state = 'run';
    if (m.boost) this.ledgeBoost(x, z); else if (m.ledge) this.ledgeT = 0.25;
  }

  // ---------- crashing ----------
  // Head-on at speed: the world freezes for a beat. Jump (or grab the edge) in time or go limp.
  crashStep(dt, wx, wz, wl) {
    const c = this.crash; c.t -= dt;
    if (this.buf > 0 || this.inp.jump) { if (this.ledgeTry(wx, wz, wl)) return; }
    if (this.buf > 0 && this.wallJump()) return;
    if (c.t > 0) return;
    const w = this.wall, a = this.pre, d = a.x * w.x + a.z * w.z, back = Math.min(16, 3 + c.hit * 0.3), k = 0.45;
    const v = { x: (a.x - w.x * d) * k + w.x * back, y: 5 + Math.min(9, c.hit * 0.14), z: (a.z - w.z * d) * k + w.z * back };
    this.crash = null; this.chain = 0; this.slide = false; this.endDash(); this.rag = new Ragdoll(this.p, v, Math.atan2(a.x, a.z)); this.state = 'rag'; this.emit('crash', c.hit);
  }
  ragStep(i, dt) {
    const r = this.rag, p = this.p; r.step(dt); p.x = r.c.x; p.y = r.c.y - 0.2; p.z = r.c.z; this.v = { ...r.v };
    if (World.course ? r.t < 1.1 : !((r.t > 1.2 && r.speed < 1.2) || r.t > 2.4 || (i.jumpP && r.t > 0.8))) return; // on the clock, every crash costs the same
    const g = World.below(p.x, p.y + 1, p.z, 3), keep = this.v; if (g) p.y = g.h;
    this.rag = null; this.v = g ? { x: 0, y: 0, z: 0 } : { x: keep.x, y: Math.max(-40, keep.y), z: keep.z }; this.n = { x: 0, y: 1, z: 0 }; this.ground = !!g; this.buf = 0; this.getup = 0.35; this.land(this.n, 0); this.state = g ? 'run' : 'air'; this.emit('getup');
  }

  move(wx, wz, wl, dt) {
    const p = this.p, v = this.v, was = this.ground, jumped = this.jumped; this.jumped = false;
    const pre = { x: v.x, z: v.z }; let vy0 = v.y, ground = false, wall = null, bounced = null, strip = null;
    p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    let stood = null; const touchGround = (x, y, z, b) => { stood = b && b.go ? b : null;
      const d = v.x * x + v.y * y + v.z * z; if (d > 0.5 && !was) return false;
      if (d < 0) {
        const s0 = Math.hypot(v.x, v.y, v.z), h0 = Math.hypot(v.x, v.z); v.x -= x * d; v.y -= y * d; v.z -= z * d;
        // falling onto a slope turns some of the fall into speed: a nudge now, the rest over the next moment
        if (!was) { const h1 = Math.hypot(v.x, v.z), up = h1 - h0; if (up > 0) { const most = Math.max(0.01, TUNE.landSlope), all = most * (1 - Math.exp(-up / most)), now = Math.min(all, 2), k = (h0 + now) / h1; v.x *= k; v.y *= k; v.z *= k; this.pool = Math.max(this.pool, all - now); } }
        // rolling through a concave curve keeps its speed
        const s1 = Math.hypot(v.x, v.y, v.z); if (was && s1 > 0.1 && -d < s0 * 0.72) { const k = s0 / s1; v.x *= k; v.y *= k; v.z *= k; }
      }
      ground = true; this.n = { x, y, z }; return true;
    };
    if (this.dashT >= 0) this.dashHit = this.dashOut / this.dashSpd; else this.dashHit = 1; // the burst itself never floors you, only the speed you brought
    const low = this.slide || (this.dashT >= 0 && was), R = 0.42;
    let roof = null, bump = null; const trick = this.trick, V = trick && { ...v };
    for (let it = 0; it < 2; it++) for (const h of low ? [R] : [R, 0.95, 1.4])
      World.sphere(() => p.x, () => p.y + h, () => p.z, R, (x, y, z, dep, b) => {
        if (b.kind === 'bump') { if (!bump) bump = { x, y, z }; p.x += x * dep; p.y += y * dep; p.z += z * dep; return; }
        if (trick && this.trick && !this.rag && b.kind !== 'tree') { if (y > 0.62 && trick.t < 0.5 && !SPRING[b.kind]) { this.spill({ x, y, z }, V); return; } if (y <= 0.62) this.trick = null; } if (this.rag) return;
        if (y < -0.9 && !was) roof = b.id;
        if (b.quad) { const u = b.A[1], k = x * u[0] + y * u[1] + z * u[2]; if (k > -0.3 && k < 0.6) return; } // the edges of the pieces a curve is made of are nothing to bump into
        if (b.kind === 'surf' && y > 0.25) { if (this.surf <= -0.25) this.surfOn = 0; this.surf = 0.07; this.surfN = { x, y, z }; this.surfF = b.A[2]; this.surfTop = !!b.top; p.x += x * dep; p.y += y * dep; p.z += z * dep; const d = v.x * x + v.y * y + v.z * z; if (d < 0) { v.x -= x * d; v.y -= y * d; v.z -= z * d; } return; }
        if (y > 0.62) {
          if (jumped && v.y > 0) return;
          p.y += dep / y;
          if (SPRING[b.kind]) { bounced = b; return; }
          if (b.kind === 'boost' || b.kind === 'over') strip = b; else if (b.kind === 'ice') { if (this.ice <= 0) this.toy('ice'); this.ice = 0.12; } else if (b.kind === 'charge') { if (this.charge < 4.5) this.toy('charge'); this.charge = 5; }
          let a = b.step ? b.A[1] : b.A[0]; if (!b.step) for (const q of b.A) if (Math.abs(q[1]) > Math.abs(a[1])) a = q; // flat face, not the rounded edge
          const g = Math.sign(a[1]); touchGround(a[0] * g, a[1] * g, a[2] * g, b);
        } else {
          if ((was || vy0 < 0) && h === R) {                              // small lips never stop you
            const l = Math.hypot(x, z) || 1, g = World.below(p.x - x / l * 0.55, p.y + 0.62, p.z - z / l * 0.55, 0.62);
            if (g && g.y > (this.slide || b.slick ? 0.5 : TUNE.steep) && (g.box === b || (b.step ? g.box.step : b.y + b.h[1] < p.y + 0.66))) { p.y = g.h; if (SPRING[b.kind]) bounced = b; else touchGround(g.x, g.y, g.z, g.box); return; }
          }
          if (b.kind === 'magnet') this.mag = 0.2;
          if (y > 0.2) { const l = Math.hypot(x, z) || 1; this.bank = { x: x / l, z: z / l, t: 0.1 }; }
          p.x += x * dep; p.y += y * dep; p.z += z * dep;
          const d = v.x * x + v.y * y + v.z * z; if (d < 0) {
            const s0 = Math.hypot(v.x, v.z); v.x -= x * d; v.y -= y * d; v.z -= z * d; const s1 = Math.hypot(v.x, v.z);
            if (was && s1 > s0 * 0.64) { v.x *= s0 / s1; v.z *= s0 / s1; } // clipping a corner slides you along it instead of stopping you
          }
          if (Math.abs(y) < 0.35) { const l = Math.hypot(x, z); wall = { x: x / l, z: z / l, key: b.id + ':' + Math.round(x * 4) + ',' + Math.round(z * 4) }; }
        }
      });
    if (this.rag) return;
    if (bump && this.bumpT <= 0) { // off a bumper, faster than you hit it
      const l = Math.hypot(bump.x, bump.z), s = Math.hypot(pre.x, pre.z), d = l > 0.01 ? pre.x * bump.x / l + pre.z * bump.z / l : 0, out = Math.min(80, Math.max(24, -d * 1.25)); this.leave(); this.endDash(); this.slide = false; this.trick = null;
      if (bump.y > 0.62) { this.setH(pre.x, pre.z, s); v.y = 34; } else { v.x = pre.x - bump.x / l * (d - out); v.z = pre.z - bump.z / l * (d - out); v.y = 15; } this.bumpT = 0.2; this.wallLock = 0.2; this.wallT = 0; this.wall = null; this.lastWall = null; this.chain++; this.toy('bump'); return;
    }
    if (roof !== null && this.ceil <= 0 && this.inp.jump && !this.drop && this.speed > TUNE.ceilMin && this.ceilKey !== roof && [0.15, 0.3].every(t => World.ray(this.p.x + v.x * t, this.p.y + 0.9, this.p.z + v.z * t, 0, 1, 0, 2.6))) { // only a ceiling that goes on ahead, not the underside of a ledge
      this.ceil = TUNE.ceilTime + Math.min(0.6, (this.speed - TUNE.ceilMin) * 0.02); this.ceilKey = roof; v.y = 0; this.emit('ceil'); }
    // A tired pad stops bouncing and is just floor until you've rested or done something skillful
    if (bounced && bounced.kind === 'pad' && this.buf <= 0 && Math.max(bounced.pow || 27, -vy0 * TUNE.bounce) * TUNE.bounceTired ** this.padN < 8) { bounced = null; if (v.y < 0) v.y = 0; touchGround(0, 1, 0); }
    if (bounced && TOSS[bounced.kind]) { // the special pads of the sandbox
      const k = bounced.kind, s = Math.hypot(pre.x, pre.z), i = this.inp, m = Math.hypot(i.x || 0, i.z || 0); this.endDash(); this.leave(); this.slide = false; this.padN = 0; this.lastWall = null; this.wallHops = 0; this.grip = 1; this.dove = false; this.wallLock = 0.15; this.plunge = 0;
      if (k === 'toss') { const x = m > 0.3 ? i.x : s > 1 ? pre.x : this.dir.x, z = m > 0.3 ? i.z : s > 1 ? pre.z : this.dir.z; this.setH(x, z, Math.max(58, Math.min(TUNE.maxSpeed * this.roof, s * 1.1))); v.y = 36; } else if (k === 'rocket') { v.x = pre.x * 0.4; v.z = pre.z * 0.4; v.y = 92; } else { v.x = pre.x; v.z = pre.z; v.y = Math.min(88, Math.max(22, -vy0 * 1.22 + 5)); }
      this.chain++; this.toy(k); return;
    }
    // Falling faster is for catching ramps, so pads and lips pay what a normal fall would
    if (bounced) { vy0 = Math.max(vy0, -TUNE.fall); this.dropLock = true; this.dove = false;
      const lip = bounced.kind === 'launch', again = lip && this.lip === bounced.id && this.wallLock > 0, s = Math.hypot(pre.x, vy0, pre.z), h = lip ? Math.min(TUNE.maxSpeed * this.roof, Math.max(Math.hypot(pre.x, pre.z), this.lead)) : Math.hypot(pre.x, pre.z);
      if (lip) { // height on top of the speed you bring
        v.y = Math.min(150, (TUNE.launch + TUNE.launchGain * s) * (bounced.pow || 1)); this.setH(pre.x, pre.z, Math.max(h, 12)); if (!again) this.chain++; const w = World.course && World.vols(p.x, p.y, p.z).find(w => w.type === "aim" && p.x > w.lo[0] && p.x < w.hi[0] && p.y > w.lo[1] && p.y < w.hi[1] && p.z > w.lo[2] && p.z < w.hi[2]); if (w) this.aimed(w, h);
      } else { // pads: time a jump on contact for more than you came in with
        const good = this.buf > 0; v.y = Math.min(100, good ? Math.max((bounced.pow || 27) * 1.15 * TUNE.padUp, -vy0 * TUNE.bouncePerfect) : Math.max((bounced.pow || 27) * TUNE.padUp, -vy0 * TUNE.bounce) * TUNE.bounceTired ** this.padN); v.x = pre.x; v.z = pre.z;
        this.buf = 0; this.padN++; if (good) { this.chain++; this.emit('perfect', 'pad'); }
      }
      this.ground = false; this.coy = 0; this.slide = false; this.endDash(); this.lastWall = null; this.wallHops = 0; this.rising = false;
      this.grip = 1; this.wallLock = lip ? 0.3 : 0; this.lip = lip ? bounced.id : null; if (!again) this.emit(lip ? 'launch' : 'pad', v.y); return; // the feet can touch a lip for many steps in a row, and that is still one launch
    }
    // Stick to ground that falls away gently; fly off anything that drops faster
    if (!ground && was && !jumped) {
      const g = World.below(p.x, p.y + 0.5, p.z, 0.95);
      if (g && g.y > 0.62 && !SPRING[g.box.kind] && g.box.kind !== 'bump' && g.box.kind !== 'surf') {
        const d = v.x * g.x + v.y * g.y + v.z * g.z;
        if (d < 1.8 + (g.box.step ? this.speed * 0.07 : 0)) { p.y = g.h; v.x -= g.x * d; v.y -= g.y * d; v.z -= g.z * d; ground = true; stood = g.box.go ? g.box : null; this.n = { x: g.x, y: g.y, z: g.z }; }
      }
    }
    // Clipping the edge of a wall on foot: slip around it instead of stopping dead
    if (wall && was && ground) {
      const s = Math.hypot(pre.x, pre.z);
      if (s > 4 && -(pre.x * wall.x + pre.z * wall.z) > s * 0.5) {
        const fx = pre.x / s, fz = pre.z / s;
        for (const k of [1, -1]) {
          const X = p.x - fz * k * 1.05, Z = p.z + fx * k * 1.05, g = World.below(X, p.y + 0.9, Z, 1.6);
          if (!g || g.y < TUNE.steep || World.ray(X, p.y + 0.9, Z, fx, 0, fz, 1.6) || World.ray(p.x, p.y + 0.9, p.z, -fz * k, 0, fx * k, 1.3)) continue;
          p.x -= fz * k * 0.16; p.z += fx * k * 0.16; v.x = pre.x; v.z = pre.z; v.y = -(v.x * this.n.x + v.z * this.n.z) / this.n.y; wall = null; break;
        }
      }
    }
    if (was && !ground && !jumped && v.y > 5 && this.speed > 14) { this.leave(); this.rising = false; this.emit('ramp'); }
    this.ground = ground; if (ground) this.deck = stood; else if (was) this.off();
    if (strip && strip.kind === 'over' && ground) { const [x, z] = strip.dir, s = Math.min(OVER, Math.max(this.speed + 95 * dt, 72)); this.loose = OVER; this.setH(v.x * 0.2 + x * s, v.z * 0.2 + z * s, s); if (this.dashT >= 0) this.endDash(); if (this.stripId !== strip.id || this.stripT < 0) this.toy('over'); this.stripId = strip.id; this.stripT = 0.5; } else if (strip && ground && strip.dir) { const [x, z] = strip.dir, s = Math.max(this.speed, (strip.pow || 26) * TUNE.strip * this.mult); this.setH(v.x * 0.2 + x * s, v.z * 0.2 + z * s, Math.min(TUNE.maxSpeed * this.roof, s + 30 * dt)); if (this.dashT >= 0) { this.dashSpd = Math.max(this.dashSpd, s); this.dashOut = Math.max(this.dashOut, s); this.dir = { x, z }; } if (this.stripId !== strip.id || this.stripT < 0) { this.emit('boost'); } this.stripId = strip.id; this.stripT = 0.5; }
    // Landing never costs you the speed you came in with, even onto a rise
    if (ground && !was) { const h = Math.hypot(pre.x, pre.z), n = this.n; this.dove = false; if (!wall && n.y >= TUNE.steep && h > this.speed) { this.setH(pre.x, pre.z, h); v.y = -(v.x * n.x + v.z * n.z) / n.y; } if (stood && stood.rel && stood.m) { v.x -= stood.m[0] * 120; v.z -= stood.m[2] * 120; } } // a belt or a train is moving already, so landing on one does not make you any faster
    if (ground && !was) {
      const splat = this.plunge > TUNE.splat && vy0 < -78 && this.n.y > 0.97 && this.clean <= 0 && !strip && this.shield <= 0; this.plunge = 0; this.land(this.n, -vy0); if (TUNE.rubber && vy0 < -5 && !this.slide && !splat) { v.y = Math.min(200, -vy0 * TUNE.rubber); p.y += 0.02; this.ground = false; this.state = 'air'; return; }
      if (splat) { this.pre = pre; this.chain = 0; this.slide = false; this.drop = false; this.endDash(); this.emit('impact', 60); this.rag = new Ragdoll({ x: p.x, y: p.y + 0.3, z: p.z }, { x: v.x * 0.4, y: 13, z: v.z * 0.4 }, Math.atan2(this.dir.x, this.dir.z)); this.state = 'rag'; this.emit('crash', 60); return; }
    }
    if (wall) {
      if (this.wallT <= 0 && !ground) { this.wallAge = 0; this.pre = pre; }
      this.wall = wall; if (!ground) this.wallT = 0.12;
      if (this.vaultTry(wall, wx, wz, wl, pre)) return;
      const hit = -(pre.x * wall.x + pre.z * wall.z);
      if (this.soft && hit > 16) { this.carry = Math.max(this.carry, hit * this.dashHit); if (this.dashT >= 0) this.endDash(); v.y = Math.max(v.y, Math.min(44, hit * 0.7)); this.rising = false; this.emit("wall"); return; }
      if (this.shield > 0) { this.ride = 0; return; } // a hoop never throws you into a crash
      if (hit * this.dashHit > TUNE.crash * this.mult && this.wallLock <= 0) { this.pre = pre; this.crash = { t: TUNE.crashGrace, hit }; this.setH(1, 0, 0); v.y = 0; this.state = 'crash'; this.emit('impact', hit); return; }
      if (this.dashT >= 0 && hit > this.dashSpd * 0.6) this.endDash();
    }
  }
}
