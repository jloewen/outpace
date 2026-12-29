// How the runner takes a finish: one list for a sad one, one for a happy one and one for the best medal there is. Each is a pose for the time since they stopped.
// Angles in degrees. L and R: a = arm forward and up, o = arm out, e = elbow, h = hip, k = knee, s = leg out to the side. lift = meters off the ground, spin = turning round
// HL and HR say where a hand is instead: [out to its own side, up, forward] from the middle of the chest, in meters, and maybe which way the elbow points. The head is a ball of 0.29 at 0.59 up, and an arm is 0.6 long
const Poses = (() => {
  const s = Math.sin, c = Math.cos, abs = Math.abs, REST = { lean: 0, bend: 0, twist: 0, nod: 0, sq: 1, lift: 0, La: 6, Lo: 12, Le: 14, Ra: 6, Ro: 12, Re: 14, Lh: 4, Lk: 4, Rh: -4, Rk: 4 }, VEE = { HL: [0.45, 0.7, 0.08], HR: [0.45, 0.7, 0.08] }, HIPS = [0.27, -0.12, 0.08, 1, 0, -0.6];
  const SIT = { Lh: 86, Lk: 30, Rh: 80, Rk: 10 }, KNEEL = { Lh: 90, Lk: 90, Rh: 2, Rk: 90 };
  const usual = () => null; // whatever the medal brings
  const L = {
    sad: [['usual', 'Usual', usual],
      ['sit', 'Sit down', t => ({ ...REST, ...SIT, lean: 6, bend: 26, La: 58, Lo: 6, Le: 30, Ra: 58, Ro: 6, Re: 30, nod: 34 + s(t * 1.6) * 5 })],
      ['palm', 'Face in hand', t => ({ ...REST, bend: 10, nod: 26, twist: s(t * 2.4) * 7, HR: [0.02, 0.43, 0.5, 0.6, -1, 0.2], HL: HIPS })],
      ['shrug', 'Shrug', t => { const k = Math.max(0, s(t * 2.4)); return { ...REST, La: 24, Lo: 26 + k * 22, Le: 76, Ra: 24, Ro: 26 + k * 22, Re: 76, nod: -4 - k * 6, twist: s(t * 1.2) * 10, sq: 1 - k * 0.03 }; }],
      ['kick', 'Kick the ground', t => { const p = t % 1.8, k = p < 0.5 ? s(p * 6.28) : 0; return { ...REST, bend: 12, nod: 34, La: -14, Lo: 10, Le: 24, Ra: -14, Ro: 10, Re: 24, Rh: k * 46, Rk: Math.max(0, -k) * 60 + 6 }; }],
      ['knees', 'On your knees', t => ({ ...REST, Lh: 4, Lk: 94, Rh: 4, Rk: 94, lean: -8, bend: -16, nod: -34, La: 30, Lo: 46 + s(t * 1.5) * 4, Le: 20, Ra: 30, Ro: 46 + s(t * 1.5) * 4, Re: 20 })],
      ['stomp', 'Tantrum', t => { const k = s(t * 13); return { ...REST, bend: 16, nod: 14, HL: [0.36, -0.08 + k * 0.16, 0.24, 1, 0, -0.6], HR: [0.36, -0.08 - k * 0.16, 0.24, 1, 0, -0.6], Lh: Math.max(0, k) * 52, Lk: Math.max(0, k) * 80, Rh: Math.max(0, -k) * 52, Rk: Math.max(0, -k) * 80 }; }]],
    joy: [['usual', 'Usual', usual],
      ['wave', 'Wave', t => ({ ...REST, HR: [0.5 + s(t * 9) * 0.1, 0.62, 0.12, 1, -0.6, 0], HL: HIPS, nod: -6, lean: s(t * 4.5) * 2 })],
      ['salute', 'Salute', t => ({ ...REST, lean: -3, bend: -4, HR: t % 3 < 2.2 ? [0.31, 0.7, 0.24, 1, 0.1, 0] : [0.5, 0.42, 0.32, 1, -0.4, 0], HL: [0.2, -0.36, 0.02], Lh: 0, Rh: 0, Lk: 0, Rk: 0, sq: 1.02 })],
      ['bow', 'Take a bow', t => { const k = Math.max(0, s(t * 1.9)); return { ...REST, bend: k * 62, lean: k * 10, nod: k * 24, HR: [-0.04, -0.06, 0.25, 1, -0.6, 0], HL: [0.4 + k * 0.28, -0.2 + k * 0.42, -0.1], Lh: -10 * k, Rh: 8 * k }; }],
      ['flex', 'Flex', t => { const k = t % 2.4 < 1.2 ? 1 : -1, u = Math.min(1, t % 1.2 * 5) * 0.07; return { ...REST, lean: -3, HL: [0.5 - u, 0.44 + u, 0.06, 1, -0.35, 0], HR: [0.5 - u, 0.44 + u, 0.06, 1, -0.35, 0], twist: k * 20, nod: -4, sq: 1.01 + u * 0.3, Lh: 10, Rh: -12, Ls: 8, Rs: 8 }; }],
      ['disco', 'Disco', t => { const k = t % 0.9 < 0.45; return { ...REST, HR: k ? [0.45, 0.71, 0.1] : [-0.2, -0.12, 0.32, 0.4, -0.4, 1], HL: HIPS, twist: k ? -14 : 14, Lh: k ? 16 : -4, Lk: k ? 24 : 4, Rh: k ? -4 : 12, Rk: k ? 4 : 20, nod: k ? -12 : 6 }; }],
      ['march', 'March', t => { const k = s(t * 7); return { ...REST, La: -k * 60, Le: 60, Ra: k * 60, Re: 60, Lh: Math.max(0, k) * 72, Lk: Math.max(0, k) * 84, Rh: Math.max(0, -k) * 72, Rk: Math.max(0, -k) * 84, spin: t * 0.9 }; }],
      ['arms', 'Arms folded', t => ({ ...REST, lean: -4, HL: [-0.23, 0.0, 0.2, 1, -0.5, 0.35], HR: [-0.2, -0.1, 0.13, 1, -0.5, 0.35], nod: -6 + s(t * 2.2) * 4, Lh: 8, Lk: 2, Rh: -8, Rk: 2, Ls: 7, Rs: 7 })]],
    wow: [['usual', 'Usual', usual],
      ['guitar', 'Air guitar', t => ({ ...REST, lean: -10, bend: -4, nod: s(t * 14) * 18, HL: [0.42, 0.3, 0.32, 0.6, -1, 0], HR: [0.12, -0.06 + s(t * 22) * 0.07, 0.3, 1, -0.2, -0.3], Lh: 34, Lk: 44, Rh: -16, Rk: 26, twist: s(t * 2) * 12 })],
      ['robot', 'Robot', t => { const n = Math.floor(t * 2.4) % 4, up = [0.44, 0.5, 0.1, 1, 0, 0], on = [0.2, 0.08, 0.42, 0.2, -1, 0], dn = [0.42, -0.1, 0.06, 1, 0.2, 0]; return { ...REST, HL: [up, on, dn, up][n], HR: [dn, up, on, on][n], twist: n % 2 ? 24 : -24, nod: n > 1 ? 10 : -8, Lk: 0, Rk: 0, Lh: 0, Rh: 0 }; }],
      ['twirl', 'Twirl', t => ({ ...REST, HL: [0.62, 0.48, 0.16, 0.4, -1, 0], HR: [0.62, 0.48, 0.16, 0.4, -1, 0], Lh: 0, Lk: 0, Rh: 40, Rk: 104, nod: -8, sq: 1.04, spin: t * 9 })],
      ['star', 'Star jumps', t => { const k = abs(s(t * 4.4)), a = 0.2 + k * 2.4, h = [0.16 + s(a) * 0.59, 0.2 - c(a) * 0.59, 0.02]; return { ...REST, lift: k * 0.45, HL: h, HR: h, Ls: k * 34, Rs: k * 34, Lh: 0, Rh: 0, Lk: (1 - k) * 12, Rk: (1 - k) * 12, nod: -6 }; }],
      ['zen', 'Float', t => ({ ...REST, Lh: 82, Lk: 128, Rh: 82, Rk: 128, La: 46, Lo: 40, Le: 30, Ra: 46, Ro: 40, Re: 30, nod: 6, lift: 0.7 + s(t * 1.7) * 0.16, spin: t * 0.5 })],
      ['knee', 'On one knee', t => { const u = s(t * 3) * 0.03; return { ...REST, ...KNEEL, lean: -8, bend: -10, HL: [0.47 + u, 0.68, 0.12], HR: [0.47 + u, 0.68, 0.12], nod: -30 }; }],
      ['worldtop', 'Arms wide', t => { const u = s(t * 2.4) * 0.06; return { ...REST, lean: -6, bend: -8, HL: [0.74, 0.24 + u, 0.04], HR: [0.74, 0.24 - u, 0.04], nod: -22, lift: 0.12 + s(t * 2) * 0.12, spin: s(t * 0.8) * 1.2 }; }],
      ['chopper', 'Helicopter', t => ({ ...REST, HL: [0.75, 0.24, 0], HR: [0.75, 0.24, 0], Lh: 4, Rh: 4, nod: -12, lift: 0.8 + s(t * 2) * 0.5, spin: t * 13 })]]
  };
  // An arm that reaches for a point: the elbow lies in between, on the side it is told to. Gives the elbow and hand, both [out, up, forward]
  function arm([x, y, z, px = 0.7, py = -1, pz = -0.3]) {
    const A = 0.3, S = [0.16, 0.2, 0], v = [x - S[0], y - S[1], z], l = Math.hypot(...v) || 1, d = Math.min(0.597, Math.max(0.12, l)), u = v.map(q => q / l), P = [px, py, pz], k = P[0] * u[0] + P[1] * u[1] + P[2] * u[2], w = P.map((q, i) => q - u[i] * k), m = Math.hypot(...w) || 1, h = Math.sqrt(Math.max(0, A * A - d * d / 4));
    return { elbow: S.map((q, i) => q + u[i] * d / 2 + w[i] / m * h), hand: S.map((q, i) => q + u[i] * d) };
  }
  // Where the hands, elbows, knees and feet are, for a small picture. x to the side, y up, in meters
  function points(p) {
    const r = Math.PI / 180, out = {}, hip = 0.9 * (p.sq || 1); for (const [k, m] of [['L', 1], ['R', -1]]) {
      const a = p[k + 'a'] * r, o = p[k + 'o'] * r, e = a + p[k + 'e'] * r, d = q => [m * s(o) * 0.9 + s(q) * c(o) * 0.45, -c(q) * c(o)], u = d(a), f = d(e), h = p[k + 'h'] * r, g = h - p[k + 'k'] * r, S = [m * 0.16, 0.5 - (p.bend || 0) * 0.002], E = [S[0] + u[0] * 0.3, S[1] + u[1] * 0.3], T = p['H' + k] && arm(p['H' + k]), at2 = q => [m * q[0] + q[2] * 0.12, q[1] + 0.3], w = (p[k + 's'] || 0) * r * m, lean = q => [q[0] + s(w) * -q[1], q[1] * c(w)];
      out[k] = { arm: T ? [S, at2(T.elbow), at2(T.hand)] : [S, E, [E[0] + f[0] * 0.3, E[1] + f[1] * 0.3]], leg: [[m * 0.085, 0], [m * 0.085 + s(h) * 0.3, -c(h) * 0.42], [m * 0.085 + s(h) * 0.3 + s(g) * 0.3, -c(h) * 0.42 - c(g) * 0.42]].map(lean) };
    }
    const low = Math.min(out.L.leg[2][1], out.R.leg[2][1], out.L.leg[1][1], out.R.leg[1][1]); return { ...out, low: low - (p.lift || 0), head: [(p.nod || 0) * 0.003, 0.82 - (p.nod > 0 ? p.nod * 0.003 : 0)] };
  }
  const get = (kind, id) => (L[kind].find(q => q[0] === id) || L[kind][0])[2];
  return { ...L, get, points, arm, VEE, HIPS, mood: tier => tier > 3 ? 'wow' : tier > 1 ? 'joy' : 'sad' };
})();
