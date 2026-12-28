// How the runner takes a finish: one list for a sad one, one for a happy one and one for the best medal there is. Each is a pose for the time since they stopped.
// Angles in degrees. L and R: a = arm forward and up, o = arm out, e = elbow, h = hip, k = knee. lift = meters off the ground, spin = turning round
const Poses = (() => {
  const s = Math.sin, c = Math.cos, abs = Math.abs, REST = { lean: 0, bend: 0, twist: 0, nod: 0, sq: 1, lift: 0, La: 6, Lo: 12, Le: 14, Ra: 6, Ro: 12, Re: 14, Lh: 4, Lk: 4, Rh: -4, Rk: 4 }, UP = { lean: -6, bend: -10, La: 160, Lo: 48, Le: 12, Ra: 160, Ro: 48, Re: 12, Lh: 10, Lk: 14, Rh: -6, Rk: 10, nod: -20, sq: 1.05 };
  const SIT = { Lh: 86, Lk: 30, Rh: 80, Rk: 10 }, KNEEL = { Lh: 90, Lk: 90, Rh: 2, Rk: 90 };
  const usual = () => null; // whatever the medal brings
  const L = {
    sad: [['usual', 'As it comes', usual],
      ['sit', 'Sit it out', t => ({ ...REST, ...SIT, lean: 6, bend: 26, La: 58, Lo: 6, Le: 30, Ra: 58, Ro: 6, Re: 30, nod: 34 + s(t * 1.6) * 5 })],
      ['palm', 'Face in hand', t => ({ ...REST, bend: 10, nod: 26, twist: s(t * 2.4) * 7, Ra: 112, Ro: -8, Re: 118, La: -10, Lo: 40, Le: 96 })],
      ['shrug', 'Oh well', t => { const k = Math.max(0, s(t * 2.4)); return { ...REST, La: 24, Lo: 26 + k * 22, Le: 76, Ra: 24, Ro: 26 + k * 22, Re: 76, nod: -4 - k * 6, twist: s(t * 1.2) * 10, sq: 1 - k * 0.03 }; }],
      ['kick', 'Kick the dirt', t => { const p = t % 1.8, k = p < 0.5 ? s(p * 6.28) : 0; return { ...REST, bend: 12, nod: 34, La: -14, Lo: 10, Le: 24, Ra: -14, Ro: 10, Re: 24, Rh: k * 46, Rk: Math.max(0, -k) * 60 + 6 }; }],
      ['knees', 'On your knees', t => ({ ...REST, Lh: 4, Lk: 94, Rh: 4, Rk: 94, lean: -8, bend: -16, nod: -34, La: 30, Lo: 46 + s(t * 1.5) * 4, Le: 20, Ra: 30, Ro: 46 + s(t * 1.5) * 4, Re: 20 })],
      ['stomp', 'Tantrum', t => { const k = s(t * 13); return { ...REST, bend: 16, nod: 14, La: 40 + k * 30, Lo: 16, Le: 90, Ra: 40 - k * 30, Ro: 16, Re: 90, Lh: Math.max(0, k) * 52, Lk: Math.max(0, k) * 80, Rh: Math.max(0, -k) * 52, Rk: Math.max(0, -k) * 80 }; }]],
    joy: [['usual', 'As it comes', usual],
      ['wave', 'Wave', t => ({ ...REST, Ra: 172, Ro: 20 + s(t * 9) * 20, Re: 20, La: -14, Lo: 44, Le: 96, nod: -6, lean: s(t * 4.5) * 2 })],
      ['salute', 'Salute', t => ({ ...REST, lean: -3, bend: -6, Ra: t % 3 < 2.2 ? 96 : 40, Ro: 48, Re: t % 3 < 2.2 ? 126 : 30, La: 0, Lo: 4, Le: 2, Lh: 0, Rh: 0, Lk: 0, Rk: 0, sq: 1.02 })],
      ['bow', 'Take a bow', t => { const k = Math.max(0, s(t * 1.9)); return { ...REST, bend: k * 62, lean: k * 10, nod: k * 24, Ra: 30 + k * 40, Ro: 10, Re: 86, La: -30 * k, Lo: 30 + k * 34, Le: 10, Lh: -10 * k, Rh: 8 * k }; }],
      ['flex', 'Flex', t => { const k = t % 2 < 1 ? 1 : -1; return { ...REST, lean: -4, La: 90, Lo: 84, Le: 104 + s(t * 12) * 8, Ra: 90, Ro: 84, Re: 104 + s(t * 12) * 8, twist: k * 22, nod: -4, sq: 1.02, Lh: 10, Rh: -12 }; }],
      ['disco', 'Disco', t => { const k = t % 0.9 < 0.45; return { ...REST, Ra: k ? 158 : 34, Ro: k ? 38 : -16, Re: 4, La: -12, Lo: 44, Le: 96, twist: k ? -16 : 16, Lh: k ? 16 : -4, Lk: k ? 24 : 4, Rh: k ? -4 : 12, Rk: k ? 4 : 20, nod: k ? -14 : 4 }; }],
      ['march', 'Victory march', t => { const k = s(t * 7); return { ...REST, La: -k * 60, Le: 60, Ra: k * 60, Re: 60, Lh: Math.max(0, k) * 72, Lk: Math.max(0, k) * 84, Rh: Math.max(0, -k) * 72, Rk: Math.max(0, -k) * 84, spin: t * 0.9 }; }],
      ['arms', 'Arms folded', t => ({ ...REST, lean: -5, La: 58, Lo: -14, Le: 98, Ra: 50, Ro: -14, Re: 104, nod: -6 + s(t * 2.2) * 5, Lh: 12, Lk: 2, Rh: -10, Rk: 2 })]],
    wow: [['usual', 'As it comes', usual],
      ['guitar', 'Air guitar', t => ({ ...REST, lean: -14, bend: -8, nod: s(t * 14) * 22, La: 70, Lo: 52, Le: 40, Ra: 34 + s(t * 22) * 14, Ro: 8, Re: 80, Lh: 34, Lk: 44, Rh: -16, Rk: 26, twist: s(t * 2) * 14 })],
      ['robot', 'The robot', t => { const n = Math.floor(t * 2.4) % 4, k = [[90, 90, 0, 0], [90, 0, 90, 90], [0, 90, 90, 0], [150, 0, 20, 90]][n]; return { ...REST, La: k[0], Le: k[1], Ra: k[2], Re: k[3], Lo: 20, Ro: 20, twist: n % 2 ? 24 : -24, nod: n > 1 ? 10 : -8, Lk: 0, Rk: 0, Lh: 0, Rh: 0 }; }],
      ['twirl', 'Twirl', t => ({ ...REST, La: 172, Lo: 8, Le: 26, Ra: 172, Ro: 8, Re: 26, Lh: 0, Lk: 0, Rh: 34, Rk: 100, nod: -10, sq: 1.05, spin: t * 9 })],
      ['star', 'Star jumps', t => { const k = abs(s(t * 5)); return { ...REST, lift: k * 0.7, La: 90 + k * 50, Lo: 84 * k, Le: 4, Ra: 90 + k * 50, Ro: 84 * k, Re: 4, Lh: k * 34, Rh: -k * 34, Lk: (1 - k) * 34, Rk: (1 - k) * 34, nod: -10 }; }],
      ['zen', 'Rise above it', t => ({ ...REST, Lh: 82, Lk: 128, Rh: 82, Rk: 128, La: 46, Lo: 40, Le: 30, Ra: 46, Ro: 40, Re: 30, nod: 6, lift: 0.7 + s(t * 1.7) * 0.16, spin: t * 0.5 })],
      ['knee', 'To the sky', t => ({ ...UP, ...KNEEL, lean: -12, bend: -14, La: 168, Lo: 20 + s(t * 3) * 10, Ra: 168, Ro: 20 + s(t * 3) * 10, nod: -36 })],
      ['worldtop', 'King of the world', t => ({ ...REST, lean: -8, bend: -12, La: 92, Lo: 86, Le: s(t * 2.4) * 10, Ra: 92, Ro: 86, Re: -s(t * 2.4) * 10, nod: -28, lift: 0.12 + s(t * 2) * 0.12, spin: s(t * 0.8) * 1.2 })],
      ['chopper', 'Lift off', t => ({ ...REST, La: 90, Lo: 86, Le: 0, Ra: 90, Ro: 86, Re: 0, Lh: 4, Rh: 4, nod: -12, lift: 0.8 + s(t * 2) * 0.5, spin: t * 13 })]]
  };
  // Where the hands, elbows, knees and feet are, for a small picture. x to the side, y up, in meters
  function points(p) {
    const r = Math.PI / 180, out = {}, hip = 0.9 * (p.sq || 1); for (const [k, m] of [['L', 1], ['R', -1]]) {
      const a = p[k + 'a'] * r, o = p[k + 'o'] * r, e = a + p[k + 'e'] * r, d = q => [m * s(o) * 0.9 + s(q) * c(o) * 0.45, -c(q) * c(o)], u = d(a), f = d(e), h = p[k + 'h'] * r, g = h - p[k + 'k'] * r, S = [m * 0.16, 0.5 - (p.bend || 0) * 0.002], E = [S[0] + u[0] * 0.3, S[1] + u[1] * 0.3];
      out[k] = { arm: [S, E, [E[0] + f[0] * 0.3, E[1] + f[1] * 0.3]], leg: [[m * 0.085, 0], [m * 0.085 + s(h) * 0.3, -c(h) * 0.42], [m * 0.085 + s(h) * 0.3 + s(g) * 0.3, -c(h) * 0.42 - c(g) * 0.42]] };
    }
    const low = Math.min(out.L.leg[2][1], out.R.leg[2][1], out.L.leg[1][1], out.R.leg[1][1]); return { ...out, low: low - (p.lift || 0), head: [(p.nod || 0) * 0.003, 0.82 - (p.nod > 0 ? p.nod * 0.003 : 0)] };
  }
  const get = (kind, id) => (L[kind].find(q => q[0] === id) || L[kind][0])[2];
  return { ...L, get, points, mood: tier => tier > 3 ? 'wow' : tier > 1 ? 'joy' : 'sad' };
})();
