// Development only: riders with human-like limits, for corners and wind.
window.Lab2 = (() => {
  const DT = 1 / 120, I0 = { x: 0, z: 0, jump: false, slide: false, jumpP: false, dashP: false, slideP: false };
  const vols = (i, type) => { const c = World.load(Levels.list[i]), m = new Map(); for (const q of c.route) for (const v of World.vols(...q)) if (v.type === type) m.set(v.id, v); return [...m.values()]; };
  // react = seconds after crossing into the curve before any steering at all
  function corner(w, sp, react, dash) {
    const p = new Player(), ev = new Set(); p.on = e => ev.add(e); p.reset({ x: w.o[0] - w.F[0] * 2, y: w.o[1] + 0.05, z: w.o[2] - w.F[2] * 2 }); p.v.x = w.F[0] * sp; p.v.z = w.F[2] * sp; let g = 0, dashed = false, t = 0, last = sp, drop = '';
    for (let k = 0; k < 1200; k++) {
      const x = p.p.x - w.o[0], z = p.p.z - w.o[2], a = x * w.F[0] + z * w.F[2], b = x * w.side[0] + z * w.side[2]; if (b > w.R + 1 && a < w.R + 30) return { ok: p.p.y > w.o[1] - 4, v: Math.round(p.speed), drop, ev: [...ev] }; if (p.p.y < w.o[1] - 6) return { ok: false, drop };
      if (t > react) { const want = Math.max(0, Math.min(1.57, Math.atan2(a, w.R - b))) + (Math.hypot(a, w.R - b) > w.R ? 0.2 : -0.07); g += Math.max(-3 * DT, Math.min(3 * DT, want - g)); }
      const i = { ...I0, x: w.F[0] * Math.cos(g) + w.side[0] * Math.sin(g), z: w.F[2] * Math.cos(g) + w.side[2] * Math.sin(g) }; if (dash && !dashed && t > react + 0.35) { i.dashP = dashed = true; i.x = w.F[0] * 0.25 + w.side[0] * 0.97; i.z = w.F[2] * 0.25 + w.side[2] * 0.97; }
      p.step(i, DT); t += DT; if (p.speed < last - 6 && !drop) drop = 'a' + a.toFixed(1) + ' b' + b.toFixed(1) + ' y' + (p.p.y - w.o[1]).toFixed(1) + ' ' + last.toFixed(0) + '>' + p.speed.toFixed(0); last = p.speed;
    }
    return { ok: false, slow: 1, drop };
  }
  // off = heading error in degrees as you enter; mode: hands (no keys), hold (keep pushing where you first faced), weave (left-right)
  function wind(w, sp, off, mode, b0 = 0) {
    const p = new Player(), r = off * Math.PI / 180, dir = [w.F[0] * Math.cos(r) + w.R[0] * Math.sin(r), w.F[1] * Math.cos(r) + w.R[1] * Math.sin(r)]; p.reset({ x: w.o[0] + w.F[0] * 14 + w.R[0] * b0, y: w.o[1] + 3, z: w.o[2] + w.F[1] * 14 + w.R[1] * b0 }); p.v.x = dir[0] * sp; p.v.z = dir[1] * sp; p.on = () => {};
    let flips = 0, sgn = 0, maxb = 0, left = 0, jerk = 0, lastH = null, yr = [9, -9], ex = null;
    for (let k = 0; k < 2400; k++) {
      const x = p.p.x - w.o[0], z = p.p.z - w.o[2], a = x * w.F[0] + z * w.F[1], b = x * w.R[0] + z * w.R[1], y = p.p.y + 0.9 - w.o[1]; if (a > w.a1 - 1) { ex = { b: +(b - w.mid(a)[0]).toFixed(1), v: Math.round(p.speed) }; } if (a > w.a1 + 14) return { ok: p.p.y > w.o[1] + w.mid(w.a1)[1] - 5 && !p.rag, maxb: +maxb.toFixed(1), left, turnRate: Math.round(jerk * 57.3), flips, ex };
      if (p.p.y < w.o[1] - 30) return { ok: false, maxb: +maxb.toFixed(1), left, a: Math.round(a), b: Math.round(b) };
      if (p.jet) { const [mb] = w.mid(a); maxb = Math.max(maxb, Math.abs(b - mb)); const h = Math.atan2(p.v.x * w.R[0] + p.v.z * w.R[1], p.v.x * w.F[0] + p.v.z * w.F[1]); if (lastH !== null) { jerk = Math.max(jerk, Math.abs(h - lastH) / DT); const s = Math.sign(+(h - lastH).toFixed(5)); if (s && sgn && s !== sgn) flips++; if (s) sgn = s; } lastH = h; } else if (a > w.a0 + 1 && a < w.a1) left++;
      const i = { ...I0 }; if (mode === 'hold') { i.x = dir[0]; i.z = dir[1]; } else if (mode === 'line' || a > w.a1 - 2) { i.x = w.F[0]; i.z = w.F[1]; } else if (mode === 'weave') { const q = Math.sin(k * DT * 2.2) * 0.8; i.x = w.F[0] * Math.cos(q) + w.R[0] * Math.sin(q); i.z = w.F[1] * Math.cos(q) + w.R[1] * Math.sin(q); } p.step(i, DT);
    }
    return { ok: false, time: 1 };
  }
  return { vols, corner, wind };
})();
