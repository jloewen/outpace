// Sitting down: which seat is near enough, how you sit on it, and getting up again. The house and the Casino each hand in their own list of seats
const Seat = (() => {
  // A seat: x, z = its middle, y = the floor under it, top = how high it is, w = how wide, d = how deep, f = which way it faces, arm = room the armrests take
  const s = Math.sin, REST = { lean: 0, bend: 0, twist: 0, nod: 0, sq: 1, lift: 0, roll: 0, La: 0, Lo: 10, Le: 0, Ra: 0, Ro: 10, Re: 0, Lh: 88, Lk: 88, Rh: 88, Rk: 88 };
  // along = lies down along the seat, out = the legs hang over the front edge
  const WAYS = {
    feet: { up: 0.12, legs: true, pose: t => ({ lean: -34, bend: 8, nod: 16 + s(t * 0.7) * 3, La: 138, Lo: 42, Le: 118, Ra: 138, Ro: 42, Re: 118, Lh: 88, Lk: 2, Rh: 96, Rk: 6 + Math.max(0, s(t * 5)) * 5 }) },
    proper: { up: 0.1, pose: t => ({ lean: -3, bend: s(t * 1.3) * 1.5, nod: s(t * 0.5) * 4, twist: s(t * 0.31) * 8, La: 38, Lo: 6, Le: 36, Ra: 38, Ro: 6, Re: 36 }) },
    wide: { up: 0.1, pose: t => ({ lean: -16, bend: 2, nod: 4 + s(t * 0.6) * 5, twist: s(t * 0.4) * 9, La: 20, Lo: 82, Le: 12, Ra: 20, Ro: 82, Re: 12, Lh: 90, Lk: 84, Rh: 104, Rk: 40 + s(t * 4) * 6 }) },
    crossed: { up: 0.1, pose: t => ({ lean: -12, bend: 4, nod: 6 + s(t * 0.8) * 4, La: 52, Lo: -8, Le: 88, Ra: 46, Ro: -8, Re: 94, Lh: 88, Lk: 86, Rh: 106, Rk: 52 + s(t * 3.4) * 7 }) },
    swing: { up: 0.08, pose: t => ({ lean: 2, bend: 6, nod: 6, twist: s(t * 0.5) * 10, La: 30, Lo: 4, Le: 30, Ra: 30, Ro: 4, Re: 30, Lh: 84, Lk: 74 + s(t * 2.6) * 22, Rh: 84, Rk: 74 - s(t * 2.6) * 22 }) },
    slump: { up: 0.08, pose: t => ({ lean: 14, bend: 30, nod: 26 + s(t * 0.9) * 4, La: 66, Lo: -4, Le: 64, Ra: 66, Ro: -4, Re: 64, Lh: 84, Lk: 80, Rh: 84, Rk: 96 }) },
    lie: { up: 0.14, legs: true, pose: t => ({ lean: -84, bend: 0, nod: 12, La: 150, Lo: 40, Le: 112, Ra: 150, Ro: 40, Re: 112, Lh: 90, Lk: 1, Rh: 94 + s(t * 0.8) * 2, Rk: 6 }) }
  };
  const HOW = { sofa: ['feet', 'wide', 'proper'], easy: ['feet', 'crossed'], arm: ['crossed', 'wide', 'proper'], chair: ['proper', 'crossed'], stool: ['swing', 'slump'], bed: ['lie', 'proper'] };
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
  function sit(hit, p) { on = hit; way = 0; t = 0; free = false; from = { ...p }; place(); }
  function next() { if (!on) return false; way = (way + 1) % HOW[on.q.how].length; t = 0; place(); return true; }
  function drop() { if (on) View.C.act = null; on = null; }
  // Every frame while seated. go = something is pressed to move. True while the seat has you
  function step(dt, pl, go) {
    if (!on) return false; t += dt; if (last && Math.hypot(pl.p.x - last.x, pl.p.z - last.z) > 0.01) { last = null; drop(); return false; } if (!go) free = true;
    if (go && free) { drop(); last = null; pl.reset({ x: from.x, y: from.y + 0.02, z: from.z }); return true; }
    pl.p = { x: at.x, y: at.y, z: at.z }; pl.v = { x: 0, y: 0, z: 0 }; pl.ground = true; pl.state = 'run'; last = { x: at.x, z: at.z }; View.C.act = { ...REST, ...at.W.pose(t), y: at.hip, face: at.f }; return true;
  }
  let last = null;
  return { near, sit: (h, p) => { last = null; sit(h, p); }, next, step, drop: () => { last = null; drop(); }, moved(k, d) { if (on) { at[k] += d; from[k] += d; if (last) last[k] += d; } }, HOW, WAYS, get on() { return !!on; }, get way() { return on ? HOW[on.q.how][way] : ''; } };
})();
