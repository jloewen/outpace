// How every trick in the air looks. Player.TRICKS has their names and player.js decides when one starts, counts and goes wrong; here is only what the body does.
// pose(t) = arms and legs in degrees at t, 0 to 1. rot(e, t) = how far the whole body has turned [over, round, sideways]; e runs from 0 to a full turn, easing in and out
const Tricks = (() => {
  const both = (a, o, e) => ({ La: a, Ra: a, Lo: o, Ro: o, Le: e, Re: e }), legs = (h, k, s = 3) => ({ Lh: h, Rh: h, Lk: k, Rk: k, Ls: s, Rs: s }), hold = (t, k = 1.7) => Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * k), on = (t, n) => Math.floor(t * n) & 1;
  const tuck = { lean: 38, bend: 32, ...both(75, 12, 95), Lh: 118, Lk: 132, Rh: 112, Rk: 128, nod: 25 }, cork = { lean: 20, bend: 10, La: 40, Lo: 20, Le: 118, Ra: 20, Ro: 24, Re: 110, Lh: 30, Lk: 60, Rh: -18, Rk: 80 };
  const MOVES = {
    front: { pose: () => tuck, rot: e => [e, 0, 0] }, back: { pose: () => tuck, rot: e => [-e, 0, 0] },
    left: { pose: () => cork, rot: e => [0.7 * Math.sin(e / 2), e, e] }, right: { pose: () => cork, rot: e => [0.7 * Math.sin(e / 2), -e, -e] },
    star: { pose: () => ({ La: 60, Lo: 88, Le: 2, Ra: -20, Ro: 98, Re: 2, ...legs(8, 2, 48), sq: 1.06 }), rot: e => [0, 0, e] },
    spin: { pose: () => ({ ...both(168, 22, 26), Lh: 4, Lk: 4, Rh: 62, Rk: 118, sq: 1.08 }), rot: e => [0, e * 2, 0] },
    sit: { pose: t => ({ lean: -30, bend: 12, ...both(150, 40, 128), Lh: 96, Lk: 74, Rh: 84, Rk: on(t, 6) ? 20 : 34, nod: 12 }), rot: e => [0, e, 0] },
    fly: { pose: () => ({ lean: 84, La: 176, Lo: 6, Le: 0, Ra: -6, Ro: 40, Re: 92, Lh: -72, Lk: 4, Rh: -66, Rk: 30, nod: -62 }), rot: e => [0, 0, e] },
    heli: { pose: () => ({ lean: 88, ...both(10, 92, 4), ...legs(-86, 4, 34), nod: -30 }), rot: (e, t) => [0, e * 2, 0.22 * hold(t)] },
    layout: { pose: () => ({ lean: -4, bend: -14, ...both(174, 10, 2), ...legs(-10, 2, 2), nod: -18, sq: 1.1 }), rot: e => [-e, 0, 0] },
    twist: { pose: () => ({ bend: -6, La: 60, Lo: 10, Le: 128, Ra: 70, Ro: 6, Re: 132, ...legs(-4, 2, 2), sq: 1.08 }), rot: e => [-e, e * 2, 0] },
    barrel: { pose: () => ({ lean: 88, ...both(2, 4, 4), ...legs(-88, 2, 1), nod: -50, sq: 0.96 }), rot: e => [0, 0, e * 2] },
    cannon: { pose: () => ({ lean: 50, bend: 42, ...both(98, 6, 72), ...legs(136, 146), nod: 34, sq: 0.9 }), rot: e => [e * 3, 0, 0] },
    split: { pose: t => t < 0.24 || t > 0.78 ? { ...tuck, bend: 12, nod: 0 } : { lean: 34, bend: 12, ...both(84, 66, 2), ...legs(90, 0, 64), nod: -12 }, rot: (e, t) => [0.12 * hold(t), 0, 0] },
    kick: { pose: t => t < 0.42 ? { ...cork, Rh: 70, Rk: 128 } : { lean: -24, bend: 6, La: -34, Lo: 46, Le: 40, Ra: 74, Ro: 24, Re: 96, Lh: 52, Lk: 128, Rh: 98, Rk: 2 }, rot: (e, t) => [0, t < 0.55 ? Math.min(1, t / 0.5) * Math.PI * 2 : 0, 0.24 * hold(t)] },
    bike: { pose: t => { const a = Math.floor(t * 10) * 1.26, s = Math.sin(a), c = Math.cos(a); return { lean: 30, bend: 14, ...both(66, 14, 14), Lh: 62 + s * 38, Lk: 76 + c * 42, Rh: 62 - s * 38, Rk: 76 - c * 42, nod: -20 }; }, rot: (e, t) => [-0.35 * hold(t), 0, 0] },
    scorpion: { pose: () => ({ lean: 26, bend: -40, La: 176, Lo: 12, Le: 50, Ra: 70, Ro: 84, Re: 6, Lh: -74, Lk: 104, Rh: 6, Rk: 2, nod: -46, sq: 1.06 }), rot: e => [0, e, 0] },
    guitar: { pose: t => ({ lean: -26, bend: -8, La: 66, Lo: 66, Le: 30, Ra: 26, Ro: 14, Re: on(t, 9) ? 62 : 108, Lh: 84, Lk: 92, Rh: -14, Rk: 72, nod: on(t, 9) ? 26 : -14 }), rot: (e, t) => [-0.3 * hold(t), 0.5 * hold(t), 0] },
    nap: { pose: () => ({ La: 160, Lo: 24, Le: 134, Ra: 6, Ro: 4, Re: 10, Lh: 6, Lk: 8, Rh: 34, Rk: 62, nod: 6 }), rot: (e, t) => [0, 1.2 * hold(t), 1.5 * hold(t)] },
    lotus: { pose: () => ({ lean: -4, La: 34, Lo: 34, Le: 62, Ra: 34, Ro: 34, Re: 62, Lh: 88, Lk: 124, Ls: 46, Rh: 84, Rk: 128, Rs: 46, nod: 8 }), rot: e => [0, e, 0] },
    drill: { pose: () => ({ ...both(176, 5, 2), ...legs(2, 2, 1), nod: -8, sq: 1.12 }), rot: (e, t) => [Math.PI * hold(t, 2.2), e * 3, 0] },
    swan: { pose: () => ({ lean: 66, bend: -24, ...both(16, 94, 6), ...legs(-64, 4, 4), nod: -44, sq: 1.06 }), rot: (e, t) => [-0.6 + t * 1.3, 0, 0] },
    lean: { pose: t => { const a = Math.floor(t * 8) * 70; return { lean: -74, bend: -14, La: 60 + a, Lo: 30, Le: 6, Ra: 240 + a, Ro: 30, Re: 6, Lh: 20, Lk: 78, Rh: 8, Rk: 70, nod: 20 }; }, rot: () => [0, 0, 0] }
  };
  // The ones to pick from. cork goes left or right with the way you push
  const LIST = ['front', 'back', 'cork', ...Object.keys(MOVES).slice(4)], START = ['front', 'heli', 'back'], name = id => Player.TRICKS[id] || 'Cork', clean = l => START.map((d, n) => Array.isArray(l) && LIST.includes(l[n]) ? l[n] : d);
  const GATHER = { lean: 24, bend: 18, ...both(-46, 16, 34), Lh: 74, Lk: 98, Rh: 56, Rk: 92 }, OPEN = { lean: 10, bend: 4, La: 46, Lo: 56, Le: 26, Ra: 26, Ro: 62, Re: 28, Lh: 46, Lk: 52, Rh: 12, Rk: 40 };
  const ZERO = { lean: 0, bend: 0, nod: 0, La: 5, Lo: 12, Le: 20, Ra: 5, Ro: 12, Re: 20, Lh: 0, Lk: 0, Ls: 3, Rh: 0, Rk: 0, Rs: 3, sq: 1, roll: 0, twist: 0 }, mix = (a, b, k) => { const o = {}; for (const q in ZERO) { const x = a[q] ?? ZERO[q], y = b[q] ?? ZERO[q]; o[q] = x + (y - x) * k; } return o; };
  // One moment of a trick: winding up, the thing itself, opening out for whatever comes next
  function at(id, t) { const m = MOVES[id === 'cork' ? 'left' : id] || MOVES.front, e = t * t * (3 - 2 * t) * Math.PI * 2, p = m.pose(t), pose = t < 0.1 ? mix(GATHER, p, 0.3) : t < 0.18 ? mix(GATHER, p, 0.75) : t > 0.93 ? mix(p, OPEN, 0.8) : t > 0.85 ? mix(p, OPEN, 0.4) : mix(p, p, 0); return { pose, rot: m.rot(e, t) }; }
  // A little moving picture of one, twelve frames side by side, seen from the front at a slant
  const strips = {}; function strip(id) {
    if (strips[id]) return strips[id]; const S = 36, F = 12, cv = document.createElement('canvas'), g = cv.getContext('2d'), R = Math.PI / 180; cv.width = S * F; cv.height = S; let sheet = document.createElement('canvas'); sheet.width = sheet.height = S; const h = sheet.getContext('2d');
    for (let f = 0; f < F; f++) {
      const { pose: p, rot: [rx, ry, rz] } = at(id, f / (F - 1)), L = (p.lean + p.bend) * R, dir = (a, o, sd) => [Math.sin(a), -Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o) * sd], add = (a, b, k) => a.map((v, i) => v + b[i] * k), hip = [0, -0.1, 0], neck = add(hip, [Math.sin(L), Math.cos(L), 0], 0.55), head = add(neck, [Math.sin(L + p.nod * R * 0.5), Math.cos(L + p.nod * R * 0.5), 0], 0.24), B = [[hip, neck, 'b']], up = (p.lean + p.bend) * 0.45;
      for (const [s, sd] of [['L', 1], ['R', -1]]) { const a = (p[s + 'a'] + up) * R - L, o = p[s + 'o'] * R, sh = add(neck, [0, 0, 0.15 * sd], 1), el = add(sh, dir(a, o, sd), 0.28), hd = add(el, dir(a + p[s + 'e'] * R, o, sd), 0.28), hp = add(hip, [0, 0, 0.1 * sd], 1), kn = add(hp, dir(p[s + 'h'] * R, p[s + 's'] * R, sd), 0.36), ft = add(kn, dir((p[s + 'h'] - p[s + 'k']) * R, p[s + 's'] * R, sd), 0.36); B.push([sh, el, 'b'], [el, hd, 'b'], [hp, kn, 'b'], [kn, ft, 'b'], [ft, add(ft, [0.07, 0, 0], 1), 's']); }
      const turn = ([z, y, x]) => { let c = Math.cos(rz), s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c]; c = Math.cos(ry); s = Math.sin(ry); [x, z] = [x * c + z * s, z * c - x * s]; c = Math.cos(rx); s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c]; return [S / 2 + (z * 0.78 + x * 0.62) * 15, S / 2 + 1 - (y - z * 0.12 + x * 0.14) * 15]; };
      h.clearRect(0, 0, S, S); const line = (a, b, w, c) => { const n = Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))) || 1; h.fillStyle = c; for (let i = 0; i <= n; i++) h.fillRect(Math.round(a[0] + (b[0] - a[0]) * i / n - w / 2), Math.round(a[1] + (b[1] - a[1]) * i / n - w / 2), w, w); }; for (const [a, b, k] of B) line(turn(a), turn(b), 2, k === 's' ? '#ff6f57' : '#f6f1e4'); const q = turn(head); line(q, q, 6, '#f6f1e4'); const n = turn(neck); line(n, n, 3, '#ff6f57'); g.drawImage(sheet, f * S, 0);
    } return strips[id] = cv.toDataURL();
  }
  return { MOVES, LIST, START, name, clean, at, mix, strip };
})();
