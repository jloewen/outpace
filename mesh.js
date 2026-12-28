// Turns a cell's blocks into triangles: plain arrays, no Three.js and nothing on screen, so a background thread can do it too.
const Mesher = (() => {
  const SMALL = 2.6, QUADS = 40000, LIN = new Map(); // blocks smaller than SMALL are left out of distant cells
  const flat = v => { v /= 255; return (v < 0.04045 ? v * 0.0773993808 : Math.pow(v * 0.9478672986 + 0.0521327014, 2.4)) * 255; }; // screen colour to light
  const lin = c => { let v = LIN.get(c); if (!v) LIN.set(c, v = [flat(c >> 16 & 255), flat(c >> 8 & 255), flat(c & 255)]); return v; };
  let cap = 4096, VP = new Float32Array(cap * 12), VN = new Int8Array(cap * 16), VK = new Uint8Array(cap * 16), nq = 0; // scratch, grown as needed
  const grow = () => { if (nq < cap) return; cap *= 2; const g = (A, k) => { const a = new A.constructor(cap * k); a.set(A); return a; }; VP = g(VP, 12); VN = g(VN, 16); VK = g(VK, 16); };
  // Fading colours swing between two shades as you climb, so whole towers blend from one to the other
  let hiNow = null, cyNow = 0; const swing = y => 0.5 - 0.5 * Math.cos(y / 230 * 6.283);
  let patNow = 8; // pattern id travels in the colour's alpha
  // One face of an axis-aligned block. ax = facing axis, s = side, at = plane, then the two spans
  function quad4(ax, s, at, a0, a1, b0, b1, col) {
    grow(); const u = (ax + 1) % 3, v = (ax + 2) % 3, q = nq * 12, n = nq * 16, c = s > 0 ? [a0, b0, a1, b0, a1, b1, a0, b1] : [a0, b0, a0, b1, a1, b1, a1, b0];
    for (let k = 0; k < 4; k++) { VP[q + k * 3 + ax] = at; VP[q + k * 3 + u] = c[k * 2]; VP[q + k * 3 + v] = c[k * 2 + 1]; VN[n + k * 4] = VN[n + k * 4 + 1] = VN[n + k * 4 + 2] = 0; VN[n + k * 4 + ax] = s * 127; if (hiNow) { const f = swing(VP[q + k * 3 + 1] + cyNow); for (let m = 0; m < 3; m++) VK[n + k * 4 + m] = col[m] + (hiNow[m] - col[m]) * f; } else for (let m = 0; m < 3; m++) VK[n + k * 4 + m] = col[m]; VK[n + k * 4 + 3] = patNow; }
    nq++;
  }
  function quadP(P, col) {
    grow(); const q = nq * 12, n = nq * 16, u = P[1].map((v, k) => v - P[0][k]), w = P[2].map((v, k) => v - P[0][k]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...N) || 1;
    for (let k = 0; k < 4; k++) { for (let m = 0; m < 3; m++) { VP[q + k * 3 + m] = P[k][m]; VN[n + k * 4 + m] = Math.round(N[m] / l * 127); VK[n + k * 4 + m] = col[m]; } VK[n + k * 4 + 3] = patNow; } nq++;
  }
  // Every face of a block, as [axis, side, plane, span, span, block]. x, y, z = where the mesh is centred
  function facesOf(b, cx, cy, cz, out) {
    if (b.hid) return; // solid, but something else is drawn there
    if (b.quad) { // a piece of a smooth curve: its four corners, and as thick as it is
      const q = b.quad.map(p => [p[0] - cx, p[1] - cy, p[2] - cz]), n = b.A[1], t = b.h[1] * 2, d = q.map(p => p.map((v, k) => v - n[k] * t)), put = P => out.push({ b, home: true, P, ax: 1, s: 1, at: 1e9 }); put(q); put([d[3], d[2], d[1], d[0]]); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; if (b.rim & 1 << k) put([q[m], q[k], d[k], d[m]]); } return;
    }
    const side = (ax, s, at, a0, a1, b0, b1) => out.push({ ax, s, at, a0, a1, b0, b1, b, home: true }), x = b.x - cx, y = b.y - cy, z = b.z - cz;
    if (!b.step) { const [p, q, r] = b.h; side(0, 1, x + p, y - q, y + q, z - r, z + r); side(0, -1, x - p, y - q, y + q, z - r, z + r); side(1, 1, y + q, z - r, z + r, x - p, x + p); side(1, -1, y - q, z - r, z + r, x - p, x + p); side(2, 1, z + r, x - p, x + p, y - q, y + q); side(2, -1, z - r, x - p, x + p, y - q, y + q); return; }
    // Slopes are smooth to run on but drawn as half-metre steps
    const s = b.step, du = s.u1 - s.u0, dy = s.y1 - s.y0, n = Math.max(1, Math.round(Math.min(du * 2, Math.abs(dy) * 2))), o = s.ax ? cz : cx, w = s.w - (s.ax ? cx : cz), w0 = w - s.wide / 2, w1 = w + s.wide / 2, ax = s.ax ? 2 : 0;
    const across = (sd, at, a, d) => ax ? side(2, sd, at, w0, w1, a, d) : side(0, sd, at, a, d, w0, w1);
    for (let m = 0; m < n; m++) {
      const u0 = s.u0 + du * m / n - o, u1 = s.u0 + du * (m + 1) / n - o, t = s.y0 + dy * (m + 0.5) / n - cy, d = t - 1.1, e = dy / n;
      if (ax) { side(1, 1, t, u0, u1, w0, w1); side(1, -1, d, u0, u1, w0, w1); side(0, 1, w1, d, t, u0, u1); side(0, -1, w0, d, t, u0, u1); }
      else { side(1, 1, t, w0, w1, u0, u1); side(1, -1, d, w0, w1, u0, u1); side(2, 1, w1, u0, u1, d, t); side(2, -1, w0, u0, u1, d, t); }
      if (!m) across(-1, u0, d, t); else if (e > 0) { across(-1, u0, t - e, t); across(1, u0, d - e, d); } else { across(1, u0, t, t - e); across(-1, u0, d, d - e); }
      if (m === n - 1) across(1, u1, d, t);
    }
  }
  // Two faces on (nearly) the same plane would flicker as the depth test can't tell them apart. Only one is ever drawn there:
  // the one further out, else the bigger block. The other gets that piece cut out. Returns the pieces of f left to draw
  const NEAR = 0.1, SEAM = 0.004, rank = b => b.r < SMALL ? 0 : b.r < 6.5 ? 1 : 2, bucket = f => (Math.round(f.at / NEAR) * 3 + f.ax) * 2 + (f.s > 0 ? 1 : 0);
  const wins = (g, f) => { const d = (g.at - f.at) * f.s; if (Math.abs(d) > 0.025) return d > 0; const p = g.b, q = f.b; return (p.r - q.r || p.x - q.x || p.y - q.y || p.z - q.z || p.col - q.col) > 0; };
  function visible(f, at) {
    let cut = null, key = bucket(f);
    for (let k = key - 6; k <= key + 6; k += 6) { const l = at.get(k); if (l) for (const g of l) {
      if (g.a0 >= f.a1 - 1e-3 || g.a1 <= f.a0 + 1e-3 || g.b0 >= f.b1 - 1e-3 || g.b1 <= f.b0 + 1e-3 || g.b === f.b || Math.abs(g.at - f.at) > NEAR) continue;
      const p = g.b, q = f.b; if (g.home && p.col === q.col && p.pat === q.pat && p.col2 === q.col2 && Math.abs(g.at - f.at) < 1e-3) continue; // same paint: nothing to see
      if (rank(p) < rank(q) || !wins(g, f)) continue; (cut || (cut = [])).push(g);
    } }
    if (!cut) return null; let left = [[f.a0, f.a1, f.b0, f.b1]];
    for (const g of cut) { // a hair of overlap along each cut, so no gap can open up
      const a0 = g.a0 > f.a0 + 1e-3 ? g.a0 + SEAM : f.a0, a1 = g.a1 < f.a1 - 1e-3 ? g.a1 - SEAM : f.a1, b0 = g.b0 > f.b0 + 1e-3 ? g.b0 + SEAM : f.b0, b1 = g.b1 < f.b1 - 1e-3 ? g.b1 - SEAM : f.b1, next = [];
      for (const q of left) { const [x0, x1, y0, y1] = q; if (a0 >= x1 || a1 <= x0 || b0 >= y1 || b1 <= y0) { next.push(q); continue; } if (a0 > x0) next.push([x0, a0, y0, y1]); if (a1 < x1) next.push([a1, x1, y0, y1]); const m0 = Math.max(a0, x0), m1 = Math.min(a1, x1); if (b0 > y0) next.push([m0, m1, y0, b0]); if (b1 < y1) next.push([m0, m1, b1, y1]); }
      left = next; if (!left.length) break;
    }
    return left;
  }
  // The faces of a cell, and everything by plane, including blocks that reach in from next door
  function planes(c, cx, cy, cz, near) {
    const F = [], at = new Map(), file = f => { const k = bucket(f), l = at.get(k); l ? l.push(f) : at.set(k, [f]); }; for (const b of c.boxes.concat(c.deco).sort((a, b) => b.r - a.r)) facesOf(b, cx, cy, cz, F); F.forEach(file);
    for (const n of near || []) if (n !== c) for (const list of [n.boxes, n.deco]) for (const b of list) { const R = b.r + 0.2; if (b.x + R < c.lo[0] || b.x - R > c.hi[0] || b.y + R < c.lo[1] || b.y - R > c.hi[1] || b.z + R < c.lo[2] || b.z - R > c.hi[2]) continue; const G = []; facesOf(b, cx, cy, cz, G); for (const g of G) { g.home = false; file(g); } }
    return { F, at };
  }
  // Biggest blocks come first, so a distant cell can draw just the front of its list
  function data(c, cx, cy, cz, near) {
    nq = 0; let big = -1, huge = -1, last = null, col; const { F, at } = planes(c, cx, cy, cz, near);
    for (const f of F) {
      const b = f.b; if (b !== last) { last = b; if (huge < 0 && b.r < 6.5) huge = nq; if (big < 0 && b.r < SMALL) big = nq; patNow = (b.pat || 0) * 16 + 8; hiNow = b.col2 === undefined ? null : lin(b.col2); cyNow = cy; col = lin(b.col); }
      if (f.P) { quadP(f.P, col); continue; } const left = visible(f, at); if (!left) quad4(f.ax, f.s, f.at, f.a0, f.a1, f.b0, f.b1, col); else for (const q of left) quad4(f.ax, f.s, f.at, q[0], q[1], q[2], q[3], col);
    }
    const q = Math.min(nq, QUADS); return { P: VP.slice(0, q * 12), N: VN.slice(0, q * 16), K: VK.slice(0, q * 16), lo: c.lo, hi: c.hi, all: q * 6, big: Math.min(q, big < 0 ? q : big) * 6, huge: Math.min(q, huge < 0 ? q : huge) * 6 };
  }
  return { data, planes, visible, QUADS };
})();