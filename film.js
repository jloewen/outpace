// The level pictures. Every level, the player's own too, is drawn from its real blocks by a tiny renderer of its own: no graphics card, just pixels.
// It looks along the level for a good spot, and in the menu the runner goes down the real way through, one shot after another
const Film = (() => {
  const SKYDOT = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const paper = (W, H) => { if (typeof document === 'undefined') return new OffscreenCanvas(W, H); const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const SUN = unit([0.45, 0.8, 0.32]), NEAR = 0.4, FAR = 460;

  // ---------- surfaces ----------
  // How light a spot on a face is. u, v = meters across it, px = how many meters a pixel covers there: detail too fine to show is left out
  function grain(pat, u, v, px, side) {
    const line = (q, s, w) => { const m = q / s - Math.floor(q / s); return m * s < Math.max(w, px * 0.9); };
    switch (pat) {
      case 0: return px > 1.6 ? 1 : 0.94 + hash(Math.floor(u / 2), Math.floor(v / 2)) * 0.11;
      case 1: { if (px > 1) return 1; const r = Math.floor(v / 1.5); return line(v, 1.5, 0.2) || line(u + (r & 1) * 1.6, 3.2, 0.2) ? 0.83 : 0.96 + hash(r, Math.floor((u + (r & 1) * 1.6) / 3.2)) * 0.1; }
      case 2: { if (px > 1) return 1; const r = Math.floor(v / 1.4); return line(v, 1.4, 0.18) ? 0.8 : 0.94 + hash(r, Math.floor(u / 6 + r * 0.37)) * 0.12; }
      case 3: return px > 4 ? 1 : (Math.floor(u / 4) + Math.floor(v / 4)) & 1 ? 0.9 : 1.07;
      case 4: return 0.9 + hash(Math.floor(v / 1.8 + Math.sin(u / 9) * 0.7), 5) * 0.2;
      case 5: case 11: return px > 3 ? 1 : hash(Math.floor(u / 3 + Math.sin(v / 4)), Math.floor(v / 3 + Math.sin(u / 5))) < 0.36 ? 0.86 : 1.04;
      case 6: { if (!side || px > 2) return 1; const a = u / 4 - Math.floor(u / 4), b = v / 4.6 - Math.floor(v / 4.6); return a > 0.25 && a < 0.75 && b > 0.25 && b < 0.8 ? (hash(Math.floor(u / 4), Math.floor(v / 4.6)) < 0.42 ? -1 : 0.66) : 1; }
      case 7: return px > 2 ? 1 : line(u, 6, 0.25) || line(v, 6, 0.25) ? 0.84 : 1.03;
      case 8: return px > 2.5 ? 1 : (Math.floor((u + Math.abs((v / 3 - Math.floor(v / 3)) - 0.5) * 3) / 3)) & 1 ? 0.88 : 1.1;
      case 10: { if (px > 1.3) return 1; const a = u / 3 - Math.floor(u / 3) - 0.5, b = v / 3 - Math.floor(v / 3) - 0.5; return a * a + b * b < 0.05 ? 1.22 : 0.98; }
      case 13: return px > 1.5 ? 1 : line(u, 3, 0.16) || line(v, 3, 0.16) ? 0.86 : 1.02;
      case 14: return px > 1.2 ? 1 : line(u, 2, 0.7) ? 0.86 : 1.05;
    } return 1;
  }

  // ---------- one picture ----------
  const bufs = {}; function sheet(W, H) { const k = W + 'x' + H; return bufs[k] || (bufs[k] = { W, H, Z: new Float32Array(W * H), C: new Float32Array(W * H * 3), N: new Uint8Array(W * H), R: new Uint8Array(W * H), bg: null }); }
  const look = (p, at, k) => { const f = unit(sub(at, p)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f); return { p, f, r, u, k }; };
  function draw(M, cam, W, H, time, actor) {
    const B = sheet(W, H), { Z, C, N, R } = B, { p, f, r, u } = cam, K = cam.k * W; Z.fill(0); N.fill(0); R.fill(0); const [hr, hg, hb] = M.sky[1];
    const cx = W / 2, cy = H / 2, tx = cx / K, ty = cy / K, toCam = q => [dot(q, r), dot(q, u), dot(q, f)];
    const list = []; for (const b of M.boxes) { let x = b.x - p[0], y = b.y - p[1], z = b.z - p[2]; if (b.o) { const c = time / b.T + b.ph, s = b.saw ? (c - Math.floor(c)) * 2 - 1 : Math.sin(c * 6.28318); x = b.o[0] + b.go[0] * s - p[0]; y = b.o[1] + b.go[1] * s - p[1]; z = b.o[2] + b.go[2] * s - p[2]; } const d = x * f[0] + y * f[1] + z * f[2], q = b.r; if (d + q < NEAR || d < cam.skip || d - q > FAR || (d > q * 2 && q * K / d < 0.55)) continue; if (Math.abs(x * r[0] + y * r[1] + z * r[2]) > (d + q) * tx + q * 1.3 || Math.abs(x * u[0] + y * u[1] + z * u[2]) > (d + q) * ty + q * 1.3) continue; list.push([d - q, b, x, y, z]); }
    list.sort((a, b) => a[0] - b[0]);
    for (const [, b, x, y, z] of list) for (let a = 0; a < 3; a++) {
      const A = b.A[a], off = -(x * A[0] + y * A[1] + z * A[2]), h = b.h; if (Math.abs(off) <= h[a]) continue; const s = off > 0 ? 1 : -1, ia = a === 0 ? 2 : 0, ib = a === 1 ? 2 : 1, U = b.A[ia], V = b.A[ib], hu = h[ia], hv = h[ib], n = [A[0] * s, A[1] * s, A[2] * s];
      const c = toCam([x + n[0] * h[a], y + n[1] * h[a], z + n[2] * h[a]]), cu = toCam(U), cv = toCam(V), cn = toCam(n), pn = dot(cn, c); if (pn > -1e-4) continue;
      let P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [c[0] + cu[0] * hu * i + cv[0] * hv * j, c[1] + cu[1] * hu * i + cv[1] * hv * j, c[2] + cu[2] * hu * i + cv[2] * hv * j]);
      if (P.some(q => q[2] < NEAR)) { const o = []; for (let i = 0; i < P.length; i++) { const e = P[i], g = P[(i + 1) % P.length]; if (e[2] >= NEAR) o.push(e); if ((e[2] >= NEAR) !== (g[2] >= NEAR)) { const t = (NEAR - e[2]) / (g[2] - e[2]); o.push(add(e, sub(g, e), t)); } } P = o; if (P.length < 3) continue; }
      const S = P.map(q => [cx + q[0] / q[2] * K, cy - q[1] / q[2] * K]); let y0 = 1e9, y1 = -1e9; for (const q of S) { if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; } y0 = Math.max(0, Math.ceil(y0 - 0.5)); y1 = Math.min(H - 1, Math.floor(y1 - 0.5));
      const glow = b.pat === 9, lit = glow ? 1.08 : 0.6 + 0.4 * Math.max(0, dot(n, SUN)) + 0.08 * n[1], side = n[1] < 0.5, wu = dot([x + p[0], y + p[1], z + p[2]], U), wv = dot([x + p[0], y + p[1], z + p[2]], V), oc = dot(c, cu), od = dot(c, cv), col = b.rgb, nid = 1 + a * 2 + (s > 0 ? 1 : 0);
      for (let Y = y0; Y <= y1; Y++) {
        let xl = 1e9, xr = -1e9; const yy = Y + 0.5; for (let i = 0; i < S.length; i++) { const e = S[i], g = S[(i + 1) % S.length]; if ((e[1] <= yy) === (g[1] <= yy)) continue; const q = e[0] + (g[0] - e[0]) * (yy - e[1]) / (g[1] - e[1]); if (q < xl) xl = q; if (q > xr) xr = q; }
        const X0 = Math.max(0, Math.ceil(xl - 0.5)), X1 = Math.min(W - 1, Math.floor(xr - 0.5)), dy = (cy - yy) / K; let at = Y * W + X0;
        for (let X = X0; X <= X1; X++, at++) {
          const dx = (X + 0.5 - cx) / K, iz = (cn[0] * dx + cn[1] * dy + cn[2]) / pn; if (iz <= Z[at]) continue; Z[at] = iz; N[at] = nid; const zz = 1 / iz, px = zz / K, a1 = zz * (cu[0] * dx + cu[1] * dy + cu[2]) - oc, b1 = zz * (cv[0] * dx + cv[1] * dy + cv[2]) - od;
          let k = lit * (side ? grain(b.pat, a1 + wu, b1 + wv, px, true) : grain(b.pat, a1 + wu, b1 + wv, px, false)), cr = col[0], cg = col[1], cb = col[2]; if (M.pats !== undefined && M.pats < 1 && k > 0) { const f = lit; k = f + (k - f) * M.pats; } if (k < 0) { [cr, cg, cb] = M.glow; k = 1.05; } else if (!glow) { const e = Math.min(hu - Math.abs(a1), hv - Math.abs(b1)), w = Math.max(0.22, px); if (!side) { if (e < w && hu > 1 && hv > 1) k *= 1.13; } else if (hv - b1 < w && hv > 0.6) k *= 1.16; else if (hv + b1 < 3) k *= 0.9; }
          if (b.hi) { const q = b.hi, sw = 0.5 - 0.5 * Math.cos((y + p[1] + (side ? b1 : 0)) / 230 * 6.283); cr += (q[0] - cr) * sw; cg += (q[1] - cg) * sw; cb += (q[2] - cb) * sw; }
          const m = Math.min(0.86, Math.pow(zz / 330, 1.5)) * (glow ? 0.5 : 1), j = at * 3; C[j] = cr * k * (1 - m) + hr * m; C[j + 1] = cg * k * (1 - m) + hg * m; C[j + 2] = cb * k * (1 - m) + hb * m;
        }
      }
    }
    // Lines and dots with depth: rails, wind, lights and the runner. w = thickness in meters
    const stroke = (a, b, w, col, who = 0, min = 1) => { let q = toCam(sub(a, p)), e = toCam(sub(b, p)); if (q[2] < NEAR && e[2] < NEAR) return; if (q[2] < NEAR) q = add(e, sub(q, e), (e[2] - NEAR) / (e[2] - q[2])); if (e[2] < NEAR) e = add(q, sub(e, q), (q[2] - NEAR) / (q[2] - e[2])); const A = [cx + q[0] / q[2] * K, cy - q[1] / q[2] * K, 1 / q[2]], D = [cx + e[0] / e[2] * K, cy - e[1] / e[2] * K, 1 / e[2]], n = Math.min(400, Math.ceil(Math.max(Math.abs(A[0] - D[0]), Math.abs(A[1] - D[1])))) || 1; for (let i = 0; i <= n; i++) { const t = i / n, iz = A[2] + (D[2] - A[2]) * t, g = Math.max(min, Math.round(w * K * iz)), X = Math.round(A[0] + (D[0] - A[0]) * t - g / 2), Y = Math.round(A[1] + (D[1] - A[1]) * t - g / 2); if (g > (who ? 60 : 7)) continue; for (let yy = Math.max(0, Y); yy < Math.min(H, Y + g); yy++) for (let xx = Math.max(0, X); xx < Math.min(W, X + g); xx++) { const o = yy * W + xx; if (iz * (who ? 1.06 : 1.01) < Z[o]) continue; Z[o] = iz; N[o] = 9 + who; R[o] = who; C[o * 3] = col[0]; C[o * 3 + 1] = col[1]; C[o * 3 + 2] = col[2]; } } };
    const nearTo = (q, d) => { const v = sub(q, p), z = dot(v, f); return z > -10 && z < d && Math.abs(dot(v, r)) < z * tx + 30; };
    for (const l of M.rails) for (let i = 0; i < l.length - 1; i++) if (nearTo(l[i], 260)) stroke(l[i], l[i + 1], 0.42, i & 1 ? [236, 242, 250] : [200, 212, 232]);
    for (const [q, n] of M.lights) if (nearTo(q, 130)) { const on = (n + Math.floor(time * 9)) % 6 < 2; stroke(q, q, on ? 0.6 : 0.4, on ? [255, 255, 255] : [255, 226, 110]); }
    for (const v of M.wind) { const m = [0, 1, 2].map(k => (v.lo[k] + v.hi[k]) / 2); if (!nearTo(m, 280)) continue; const V = v.v, S = Math.hypot(...V) || 1, d = V.map(q => q / S), n = Math.min(60, 10 + Math.round(Math.hypot(...sub(v.hi, v.lo)) / 3)); for (let i = 0; i < n; i++) { const q = [0, 1, 2].map(k => { const L = v.hi[k] - v.lo[k]; let t = hash(i, k, 3) * L + V[k] * time * 0.7; t = ((t % L) + L) % L; return v.lo[k] + t; }); stroke(q, add(q, d, 4), 0.16, [255, 255, 255]); } }
    if (actor) actor(stroke);
    // Sky, then a dark edge where something near stands before something far, then few enough shades that it looks painted by hand
    const cv = paper(W, H), g = cv.getContext('2d'), I = g.createImageData(W, H), D = I.data, [s0, s1, s2] = M.sky, sun = toCam(SUN), sx = sun[2] > 0 ? cx + sun[0] / sun[2] * K : -99, sy = sun[2] > 0 ? cy - sun[1] / sun[2] * K : -99, SR = W * 0.05;
    for (let Y = 0, at = 0; Y < H; Y++) for (let X = 0; X < W; X++, at++) {
      const di = (SKYDOT[(Y & 3) * 4 + (X & 3)] / 16 - 0.47); let cr, cg, cb;
      if (!Z[at]) {
        const dx = (X + 0.5 - cx) / K, dy = (cy - Y - 0.5) / K, l = Math.hypot(dx, dy, 1), e = (u[1] * dy + f[1] + r[1] * dx) / l, az = Math.atan2(r[0] * dx + u[0] * dy + f[0], r[2] * dx + u[2] * dy + f[2]); let t = clamp((e < 0 ? -e * 1.6 : e * 1.5), 0, 1); t = clamp(Math.round(t * 9 + di) / 9, 0, 1); const q = e < 0 ? s2 : s0; cr = s1[0] + (q[0] - s1[0]) * t; cg = s1[1] + (q[1] - s1[1]) * t; cb = s1[2] + (q[2] - s1[2]) * t;
        const sd = Math.hypot(X - sx, Y - sy); if (sd < SR) { cr = cg = 255; cb = M.dark ? 255 : 225; } else if (sd < SR * 1.7) { cr += (255 - cr) * 0.3; cg += (255 - cg) * 0.3; cb += (255 - cb) * 0.2; }
        else if (M.dark && hash(Math.floor(az * 70), Math.floor(e * 70), 9) < 0.014) { cr = cg = cb = 235; }
        if (e > 0.02 && e < 0.6) { const a = az * 9 + 40, b = e * 26, i = Math.floor(b), v = hash(Math.floor(a / 1.6 + i * 0.13), Math.floor(b / 3), M.seed) * (1 - Math.abs((b / 3 - Math.floor(b / 3)) - 0.35) * 1.1); if (v > (M.dark ? 0.8 : 0.66)) { const w = M.dark ? 0.22 : v > 0.8 ? 0.62 : 0.36; cr += (255 - cr) * w; cg += (255 - cg) * w; cb += (255 - cb) * w; } }
      } else {
        const j = at * 3; cr = C[j]; cg = C[j + 1]; cb = C[j + 2]; const z = Z[at], e = X > 0 && Z[at - 1] < z * 0.86 || X < W - 1 && Z[at + 1] < z * 0.86 || Y > 0 && Z[at - W] < z * 0.86; if (e && z > 0.007 && !R[at]) { cr *= 0.72; cg *= 0.72; cb *= 0.76; }
        if (!R[at] && (X > 0 && R[at - 1] || X < W - 1 && R[at + 1] || Y > 0 && R[at - W] || Y < H - 1 && R[at + W])) { [cr, cg, cb] = M.rim; }
      }
      const o = at * 4, st = 11; D[o] = Math.round(cr / st + di * 0.7) * st; D[o + 1] = Math.round(cg / st + di * 0.7) * st; D[o + 2] = Math.round(cb / st + di * 0.7) * st; D[o + 3] = 255;
    }
    for (let at = 0; at < W * H; at++) if (!Z[at] && R[at] === 0) { const X = at % W; if (X > 0 && R[at - 1] || X < W - 1 && R[at + 1] || at >= W && R[at - W] || at + W < W * H && R[at + W]) { D[at * 4] = M.rim[0]; D[at * 4 + 1] = M.rim[1]; D[at * 4 + 2] = M.rim[2]; } }
    g.putImageData(I, 0, 0); return cv;
  }

  // ---------- a level made ready for its picture ----------
  const rgb = c => [c >> 16 & 255, c >> 8 & 255, c & 255], kept = new Map();
  const tally = s => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return h >>> 0; };
  const keyOf = (def, pal) => (def ? def.id + (def.mine ? tally(JSON.stringify([def.list, def.look, def.seed, def.dress, def.over])) : '') : 'world' + World.stamp()) + '|' + (pal || (def && def.pal) || '');
  function model(def, pal) {
    const key = keyOf(def, pal); let M = kept.get(key); if (M) { kept.delete(key); kept.set(key, M); return M; }
    const s = World.sketch(def, pal); if (!s) return null; M = ready(s, key.length + (def ? def.seed | 0 : 3), def); kept.set(key, M); if (kept.size > 3) kept.delete(kept.keys().next().value); return M;
  }
  // A real run of a level, where there is one: six numbers for each moment (where, what the runner is doing, flags, the trick). The pictures show pieces of it
  const runs = new Map(), feed = (id, q) => { if (q) runs.set(id, q); }, SLOW = 0.8;
  const slim = def => { if (!def || def.mine || typeof Rivals === 'undefined' || !Rivals.has(def)) return null; const g = Rivals.get(def, 0, 1), N = g.rows.length / g.n, R = new Float32Array(g.n * 6); for (let i = 0; i < g.n; i++) [0, 1, 2, 8, 9, 19].forEach((c, k) => { R[i * 6 + k] = g.rows[i * N + c]; }); return { n: g.n, hz: g.hz, R }; };
  const span = M => M.run ? Math.floor(M.run.n / M.run.hz * PACE / SLOW) - 6 : M.path.length; // how long a level is, in steps of a picture
  function ready(s, seed, def) {
    const lum = c => c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1, sky = s.sky.map((c, n) => { const q = rgb(c), k = [0.3, 0.1, 0.22][n] || 0; return q.map((v, i) => Math.round(v + ([20, 12, 52][i] - v) * k)); }), dark = lum(sky[0]) + lum(sky[1]) < 210;
    M = { boxes: s.boxes, pats: s.pats ?? 1, wind: s.vols.filter(v => v.type === 'wind' || v.type === 'stream'), rails: (s.rails || []).map(q => q.P), sky, dark, glow: rgb(s.mat.glow[0]), rim: dark ? [28, 30, 58] : [255, 255, 255], skin: dark ? [246, 241, 228] : [28, 34, 64], seed, lights: (s.lights || []).map(l => [[l.x, l.y, l.z], l.route]), free: !s.route, path: null, R: s.R, mid: s.mid, show: s.show };
    for (const b of M.boxes) { b.rgb = rgb(b.col); b.hi = b.col2 === undefined ? null : rgb(b.col2); }
    if (s.route && s.route.length > 1) { const P = [], R = s.route; for (let i = 1; i < R.length; i++) { const l = Math.hypot(...sub(R[i], R[i - 1])), n = Math.max(1, Math.round(l)); for (let k = 0; k < n; k++) P.push(add(R[i - 1], sub(R[i], R[i - 1]), k / n)); } P.push(R[R.length - 1]); M.path = P; }
    if (M.path && def && runs.has(def.id)) M.run = runs.get(def.id);
    return M;
  }

  // ---------- the runner ----------
  const LEN = 78, PACE = 25; // a shot covers this many meters, at this many a second
  // One stretch of the way through: where the feet are at every meter, and what the runner is doing there
  const DOING = ['run', 'air', 'slide', 'dash', 'wall', 'hang', 'climb', 'air', 'air', 'grind', 'hang', 'surf', 'hang'];
  // The same, cut from the real run. A step is a moment here, not a meter
  function piece(M, s0) {
    const { R, n, hz } = M.run, O = [], T = u => clamp(u / PACE * SLOW * hz, 0, n - 1.001); let far = 0;
    for (let u = -14; u < LEN + 24; u++) { const x = T(s0 + u), i = Math.floor(x), f = x - i, a = i * 6, b = a + 6, d = Math.hypot(R[b] - R[a], R[b + 1] - R[a + 1], R[b + 2] - R[a + 2]), g = d > 20 ? 0 : f; if (d > 20 && u > 0 && u < LEN) far = 1; const st = R[a + 3], k = R[a + 5], fl = R[a + 4]; O.push({ p: [0, 1, 2].map(c => R[a + c] + (R[b + c] - R[a + c]) * g), how: k >= 1 ? 'flip' : fl & 8 ? 'wall' : DOING[st] || 'air', k: k >= 1 ? Math.min(1, k % 1 + (Math.floor(R[b + 5]) === Math.floor(k) ? (R[b + 5] - k) * f : 0)) : 0, n: 0, trick: Math.floor(k) }); }
    O.far = far; return O;
  }
  function stretch(M, s0) {
    if (M.run) return piece(M, s0);
    const P = M.path, L = []; for (let i = -14; i < LEN + 24; i++) L.push(P[clamp(s0 + i, 0, P.length - 1)]); const mid = L[L.length >> 1], near = M.boxes.filter(b => !b.dec && !b.o && Math.hypot(b.x - mid[0], b.z - mid[2]) < 80 + b.r);
    const G = L.map(q => { let best = null, slick = false; for (const b of near) { const x = q[0] - b.x, z = q[2] - b.z; if (Math.abs(x) > b.r || Math.abs(z) > b.r) continue; const N = b.A[1]; if (N[1] < 0.2) continue; const y = (b.h[1] - x * N[0] - z * N[2]) / N[1], h = b.y + y, v = [x, y, z]; if (Math.abs(dot(v, b.A[0])) > b.h[0] + 0.1 || Math.abs(dot(v, b.A[2])) > b.h[2] + 0.1 || h > q[1] + 2.4 || h < q[1] - 2.8) continue; if (best === null || h > best) { best = h; slick = b.slick; } } return best === null ? null : [best, slick]; });
    const rail = q => M.rails.some(l => l.some(e => Math.abs(e[0] - q[0]) < 1.6 && Math.abs(e[1] - q[1]) < 1.8 && Math.abs(e[2] - q[2]) < 1.6)), O = L.map((q, i) => ({ p: [q[0], G[i] ? G[i][0] : q[1], q[2]], how: G[i] ? G[i][1] ? 'slide' : 'run' : M.rails.length && rail(q) ? 'grind' : 'air', k: 0 }));
    for (let i = 0; i < O.length; i++) if (O[i].how === 'air') { let j = i; while (j < O.length && O[j].how === 'air') j++; const n = j - i + 1, up = Math.min(6, n * 0.13), a = O[i - 1], b = O[j], fall = L[Math.min(L.length - 1, j)][1] - L[Math.max(0, i - 1)][1], how = fall < -n * 0.75 ? 'dive' : fall > n * 0.7 ? 'climb' : 'air'; for (let k = i; k < j; k++) { const t = (k - i + 1) / n; O[k].k = t; O[k].how = how; O[k].n = n; if (how === 'air') O[k].p[1] = (a && b ? a.p[1] + (b.p[1] - a.p[1]) * t : O[k].p[1]) + Math.sin(t * Math.PI) * up; } i = j; }
    return O;
  }
  const at = (O, s) => { const q = clamp(s + 14, 0, O.length - 1.001), i = Math.floor(q), t = q - i, a = O[i], b = O[i + 1]; return { p: add(a.p, sub(b.p, a.p), t), how: a.how, k: b.how === 'flip' && a.how === 'flip' && b.k > a.k ? a.k + (b.k - a.k) * t : a.k, n: a.n || 0, trick: a.trick }; };
  const facing = (O, s) => { const v = sub(at(O, s + 2).p, at(O, s - 2).p); v[1] = 0; return Math.hypot(...v) < 0.4 ? null : unit(v); };
  const heading = (O, s) => { const v = sub(at(O, s + 16).p, at(O, s - 6).p); v[1] = 0; return Math.hypot(...v) < 1.5 ? null : unit(v); };
  // Arms, legs, head and scarf, as lines in space. F = the way they face
  function runner(M, O, s, F) {
    if (M.run) F = facing(O, s) || F; const c = at(O, s), S = [-F[2], 0, F[0]], Z = 1.6, ph = s * 0.62, w = Math.sin(ph), v = Math.cos(ph); let J, hip = 1.0, turn = 0;
    // Each joint: [forward, up, sideways] from the hip
    if (c.how === 'run') J = { neck: [0.22, 0.62, 0], Lk: [0.36 * w + 0.12, -0.42, -0.13], Lf: [0.55 * w - 0.22 + 0.1 * v, -0.92 + Math.max(0, v) * 0.36, -0.13], Rk: [-0.36 * w + 0.12, -0.42, 0.13], Rf: [-0.55 * w - 0.22 - 0.1 * v, -0.92 + Math.max(0, -v) * 0.36, 0.13], Le: [-0.3 * w, 0.3, -0.27], Lh: [-0.4 * w + 0.22, 0.22 - 0.18 * w, -0.24], Re: [0.3 * w, 0.3, 0.27], Rh: [0.4 * w + 0.22, 0.22 + 0.18 * w, 0.24] };
    else if (c.how === 'slide') { hip = 0.36; J = { neck: [-0.42, 0.42, 0], Lk: [0.42, 0.12, -0.13], Lf: [0.9, -0.16, -0.13], Rk: [0.35, 0.42, 0.13], Rf: [0.6, -0.02, 0.13], Le: [-0.7, 0.1, -0.3], Lh: [-0.85, -0.26, -0.34], Re: [-0.15, 0.4, 0.34], Rh: [0.15, 0.55, 0.42] }; }
    else if (c.how === 'grind') { hip = 0.8; const q = Math.sin(s * 0.3) * 0.12; J = { neck: [0.1 + q, 0.6, 0], Lk: [0.32, -0.3, -0.1], Lf: [0.42, -0.74, 0], Rk: [-0.1, -0.34, 0.16], Rf: [-0.36, -0.74, 0], Le: [0.1, 0.55, -0.42], Lh: [0.05, 0.66 + q, -0.8], Re: [0.05, 0.5, 0.42], Rh: [0, 0.62 - q, 0.8] }; }
    else if (c.how === 'dash') J = { neck: [0.5, 0.36, 0], Lk: [-0.3, -0.24, -0.12], Lf: [-0.8, -0.3 + w * 0.08, -0.12], Rk: [0.36, -0.3, 0.12], Rf: [0.1, -0.72, 0.12], Le: [0.1, 0.24, -0.34], Lh: [-0.3, 0.1, -0.44], Re: [0.8, 0.4, 0.26], Rh: [1.15, 0.5, 0.16] };
    else if (c.how === 'surf') { hip = 0.72; J = { neck: [0.1, 0.56, 0.1 * w], Lk: [0.4, -0.2, -0.16], Lf: [0.52, -0.66, -0.1], Rk: [-0.3, -0.24, 0.16], Rf: [-0.5, -0.66, 0.1], Le: [0.2, 0.5, -0.46], Lh: [0.24, 0.6 + 0.1 * w, -0.84], Re: [-0.2, 0.5, 0.46], Rh: [-0.24, 0.6 - 0.1 * w, 0.84] }; }
    else if (c.how === 'hang') { hip = 0.9; J = { neck: [0.05, 0.6, 0], Lk: [0.2 + 0.2 * w, -0.4, -0.12], Lf: [-0.1 + 0.3 * w, -0.86, -0.12], Rk: [0.2 - 0.2 * w, -0.4, 0.12], Rf: [-0.1 - 0.3 * w, -0.86, 0.12], Le: [0.1, 0.95, -0.24], Lh: [0.1, 1.35, -0.14], Re: [0.1, 0.95, 0.24], Rh: [0.1, 1.35, 0.14] }; }
    else if (c.how === 'wall') { hip = 0.95; J = { neck: [0.26, 0.56, 0.2], Lk: [0.42 * w, -0.4, -0.1], Lf: [0.6 * w - 0.2, -0.86 + Math.max(0, v) * 0.36, -0.2], Rk: [-0.42 * w, -0.4, 0.1], Rf: [-0.6 * w - 0.2, -0.86 + Math.max(0, -v) * 0.36, -0.05], Le: [0.1, 0.5, -0.4], Lh: [0.2, 0.5, -0.8], Re: [-0.1, 0.8, 0.5], Rh: [0, 1.1, 0.72] }; }
    else if (c.how === 'flip') { hip = 1.1; const e = c.k * c.k * (3 - 2 * c.k), side = c.trick % 3; turn = (side === 1 ? 1 : -1) * e * Math.PI * 2; const open = side === 2 ? 1 : 0.35 * Math.sin(c.k * Math.PI) ; J = { neck: [0.24, 0.5, 0], Lk: [0.44, 0.1 - open * 0.4, -0.12 - open * 0.2], Lf: [0.12 + open * 0.3, -0.24 - open * 0.4, -0.12 - open * 0.4], Rk: [0.42 - open * 0.5, 0.04 - open * 0.3, 0.12 + open * 0.2], Rf: [0.08 - open * 0.5, -0.28 - open * 0.4, 0.12 + open * 0.4], Le: [0.45, 0.3 + open * 0.3, -0.26 - open * 0.2], Lh: [0.4, open * 0.8, -0.2 - open * 0.6], Re: [0.45, 0.3 + open * 0.3, 0.26 + open * 0.2], Rh: [0.4, open * 0.8, 0.2 + open * 0.6] }; }
    else if (c.how === 'climb') { J = { neck: [0.18, 0.64, 0], Lk: [0.4, -0.12 + w * 0.2, -0.16], Lf: [0.36, -0.56 + w * 0.26, -0.16], Rk: [0.36, -0.2 - w * 0.2, 0.16], Rf: [0.3, -0.64 - w * 0.26, 0.16], Le: [0.3, 0.72, -0.26], Lh: [0.42, 1.05 - w * 0.2, -0.22], Re: [0.3, 0.62, 0.26], Rh: [0.42, 0.95 + w * 0.2, 0.22] }; }
    else if (c.how === 'dive') J = { neck: [0.34, -0.5, 0], Lk: [-0.2, 0.42, -0.2], Lf: [-0.4, 0.84 + w * 0.06, -0.26], Rk: [-0.1, 0.4, 0.2], Rf: [-0.46, 0.72 - w * 0.06, 0.26], Le: [0.1, -0.3, -0.5], Lh: [-0.1, 0, -0.7], Re: [0.1, -0.3, 0.5], Rh: [-0.1, 0, 0.7] };
    else { const flip = c.n > 11 && c.k > 0.18 && c.k < 0.82; hip = 1.1; if (flip) { turn = -(c.k - 0.18) / 0.64 * Math.PI * 2 * (c.n > 40 ? 2 : 1); J = { neck: [0.24, 0.5, 0], Lk: [0.44, 0.1, -0.12], Lf: [0.12, -0.24, -0.12], Rk: [0.42, 0.04, 0.12], Rf: [0.08, -0.28, 0.12], Le: [0.45, 0.3, -0.26], Lh: [0.4, 0, -0.2], Re: [0.45, 0.3, 0.26], Rh: [0.4, 0, 0.2] }; } else J = { neck: [0.12, 0.64, 0], Lk: [0.42, -0.2, -0.13], Lf: [0.5, -0.62, -0.13], Rk: [-0.12, -0.42, 0.13], Rf: [-0.5, -0.66, 0.13], Le: [0.1, 0.7, -0.4], Lh: [0.12, 0.98, -0.6], Re: [-0.1, 0.62, 0.4], Rh: [-0.2, 0.86, 0.66] }; }
    const H = [c.p[0], c.p[1] + hip * Z, c.p[2]], ct = Math.cos(turn), st = Math.sin(turn), W3 = ([a, b, d]) => add(add([H[0], H[1] + (a * st + b * ct) * Z, H[2]], F, (a * ct - b * st) * Z), S, d * Z), skin = M.skin, red = [255, 92, 72], q = {}; for (const k in J) q[k] = W3(J[k]);
    const hd = W3([J.neck[0] * 1.35, J.neck[1] + (c.how === 'dive' ? -0.3 : 0.3), 0]);
    return { p: c.p, body(stroke) { const L = (a, b, w, col = skin) => stroke(a, b, w, col, 1); L(H, q.neck, 0.42); for (const e of ['L', 'R']) { L(H, q[e + 'k'], 0.3); L(q[e + 'k'], q[e + 'f'], 0.26); L(q[e + 'f'], add(q[e + 'f'], F, 0.3), 0.3, red); L(q.neck, q[e + 'e'], 0.24); L(q[e + 'e'], q[e + 'h'], 0.22); } L(hd, hd, 0.85); let a = q.neck; for (let i = 0; i < 4; i++) { const b = at(O, s - 1.1 * (i + 1)).p, e = [a[0] * 0.35 + (b[0]) * 0.65, q.neck[1] - (c.p[1] - b[1]) * 0.8 + Math.sin(s * 0.9 - i * 1.3) * 0.22, a[2] * 0.35 + b[2] * 0.65]; if (M.run) { const d = sub(e, a), l = Math.hypot(...d) || 1, k = Math.min(1, 0.75 / l); for (let c = 0; c < 3; c++) e[c] = a[c] + d[c] * k; } L(a, e, 0.34 - i * 0.05, red); a = e; } if (c.how === 'dash') for (let i = 0; i < 5; i++) { const o = [0, 0.5 + i * 0.55, 0], sd = (hash(i, Math.floor(s)) - 0.5) * 1.6; stroke(add(add(add(c.p, o), S, sd), F, -1.4), add(add(add(c.p, o), S, sd), F, -4.2 - hash(i, Math.floor(s), 3) * 2), 0.12, [255, 255, 255]); } if (c.how === 'slide' || c.how === 'grind' || c.how === 'surf') for (let i = 0; i < 6; i++) { const b = at(O, s - 0.6 - hash(i, Math.floor(s * 3)) * 4).p; stroke(add(b, [0, 0.3 + hash(i, Math.floor(s * 3), 2) * 1.2, 0]), add(b, [0, 0.4, 0]), 0.16, i & 1 ? [255, 255, 255] : [255, 210, 63]); } } };
  }

  // ---------- where the camera stands ----------
  const KINDS = [[-13, 7, 6, 10], [-3, 18, 5, 5], [15, 8, 4, -4], [-20, 15, 20, 12], [-10, 4, 2.6, 14], [2, 26, 13, 4]]; // [behind, beside, above, looking ahead]
  function camera(shot, s, was) {
    const c = at(shot.O, s), F = shot.F = heading(shot.O, s) || shot.F || [0, 0, -1], S = [-F[2], 0, F[0]], [a, b, h, l] = KINDS[shot.kind], sm = [0, 0, 0]; for (let q = -6; q <= 6; q += 2) { const e = at(shot.O, s + q).p; for (let k = 0; k < 3; k++) sm[k] += e[k] / 7; } const q = [(sm[0] + c.p[0]) / 2, (sm[1] + c.p[1]) / 2, (sm[2] + c.p[2]) / 2];
    let p = add(add([q[0], q[1] + h + 1.5, q[2]], F, a), S, b * shot.side), at2 = add([q[0], q[1] + 1.8, q[2]], F, l); if (was) { const e = shot.O.length && shot.real ? 0.6 : 0.3; p = add(was.p, sub(p, was.p), e); at2 = add(was.at, sub(at2, was.at), e); } const o = look(p, at2, 0.72); o.at = at2; return o;
  }
  // Is anything in the way between two points, or is the first inside something?
  const blocked = (M, a, b) => { const d = sub(b, a), l = Math.hypot(...d); return M.boxes.some(q => { if (q.dec && q.r < 3) return false; const v = [q.x - a[0], q.y - a[1], q.z - a[2]], t = clamp(dot(v, d) / (l * l), 0, 1); if (Math.hypot(v[0] - d[0] * t, v[1] - d[1] * t, v[2] - d[2] * t) > q.r) return false; let t0 = 0, t1 = 0.93; for (let k = 0; k < 3; k++) { const o = -dot(v, q.A[k]), e = dot(d, q.A[k]), h = q.h[k] + 0.15; if (Math.abs(e) < 1e-6) { if (Math.abs(o) > h) return false; continue; } let x = (-h - o) / e, y = (h - o) / e; if (x > y) [x, y] = [y, x]; t0 = Math.max(t0, x); t1 = Math.min(t1, y); if (t0 > t1) return false; } return true; }); };
  // How much there is to see: many colors, some sky, things near and far, and the runner in plain view
  function worth(M, shot, s) {
    const cam = camera(shot, s), me = add(at(shot.O, s).p, [0, 2.2, 0]); let v = blocked(M, cam.p, me) ? -9 : 0; if (blocked(M, cam.p, add(at(shot.O, s + 14).p, [0, 2.2, 0]))) v -= 2; const W = 40, H = 22; draw(M, cam, W, H, 0, null); const { Z, C } = sheet(W, H), seen = new Map(); let sky = 0, far = 0, close = 0; for (let i = 0; i < W * H; i++) { if (!Z[i]) { sky++; continue; } if (Z[i] > 0.16) close++; if (Z[i] < 0.012) far++; const j = i * 3, m = Math.max(C[j], C[j + 1], C[j + 2]) || 1, k = [0, 1, 2].map(q => Math.round(C[j + q] / m * 4)).join(); seen.set(k, (seen.get(k) || 0) + 1); }
    let kinds = 0; for (const n of seen.values()) if (n > 6) kinds++; const A = W * H; sky /= A; return v + kinds * 0.75 - Math.abs(sky - 0.34) * 7 - Math.max(0, close / A - 0.18) * 14 + Math.min(0.2, far / A) * 3;
  }
  const shotAt = (M, s, kind, side) => ({ s, kind, side, real: !!M.run, O: stretch(M, s) });
  // How much is going on in the piece that a small picture shows: different moves, tricks, speed and height
  function lively(M, O) { if (!M.run) { const l = new Set(); for (let u = STILL; u < STILL + 34; u += 2) l.add(at(O, u).how); return l.size * 1.5; } if (O.far) return -20; const l = new Set(); let trick = 0, was = '', lo = 1e9, hi = -1e9, m = 0; for (let u = STILL; u < STILL + SHOW; u++) { const q = O[u + 14], e = O[u + 15]; l.add(q.how); if (q.how === 'flip') trick++; m += Math.hypot(...sub(e.p, q.p)); lo = Math.min(lo, q.p[1]); hi = Math.max(hi, q.p[1]); was = q.how; } void was; return l.size * 1.6 + Math.min(4, trick * 0.25) + Math.min(3, m / 25) + Math.min(2, (hi - lo) / 5); }
  function best(M, s, seed) { const O = stretch(M, s); let b = null; for (let n = 0; n < KINDS.length; n++) { const q = { s, kind: n, side: (n + seed) & 1 ? 1 : -1, O, real: !!M.run }; let v = worth(M, q, 18) + (hash(seed, n, 4) - 0.5) * 1.5; if (v < 0) { q.side *= -1; v = worth(M, q, 18) - 0.2; } if (!b || v > b.v) b = Object.assign(q, { v }); } return b; }
  // The spot for the still picture: found by trying a dozen, or written down for the levels that come with the game
  const PICKED = { abbey: [18, 2, 1], aqueduct: [1071, 0, -1], baggage: [189, 2, 1], bamboo: [117, 4, 1], bean: [450, 0, 1], bobsled: [414, 0, -1], bounce: [540, 0, -1], breaker: [936, 0, 1], bridge: [540, 4, 1], canyon: [567, 4, -1], checkmate: [18, 4, 1], clock: [81, 0, 1], coaster: [18, 4, 1], corkscrew: [270, 0, 1], crane: [18, 0, -1], crossroads: [855, 0, -1], domino: [504, 1, 1], dragon: [27, 0, 1], drain: [999, 0, 1], driftwood: [18, 0, 1], drillbit: [1269, 0, -1], drop: [234, 1, -1], drums: [810, 0, 1], dunes: [27, 4, 1], expresslane: [126, 4, -1], falls: [342, 0, 1], figure: [612, 1, -1], firefly: [711, 2, -1], first: [297, 4, 1], fleet: [18, 0, -1], flight: [171, 0, -1], funicular: [765, 2, -1], glider: [18, 0, 1], grandprix: [1386, 1, -1], halo: [1026, 0, -1], harbour: [234, 4, -1], haul: [162, 2, 1], highrise: [801, 4, 1], hourglass: [333, 0, 1], jelly: [216, 2, 1], junction: [981, 2, 1], kelp: [18, 0, -1], kites: [279, 4, -1], leaves: [684, 0, 1], lightspeed: [513, 5, -1], livewire: [2160, 2, 1], longwave: [27, 0, 1], loom: [711, 2, -1], luge: [108, 2, 1], maelstrom: [1278, 0, 1], meltdown: [900, 0, -1], meteor: [1485, 2, 1], monkeybars: [504, 0, 1], monorail: [945, 4, 1], moonwalk: [288, 2, -1], morning: [729, 4, -1], nightshift: [477, 2, 1], orbit: [189, 2, 1], oval: [855, 2, 1], overdrive: [18, 4, 1], piano: [369, 2, 1], pinball: [27, 2, 1], pipeline: [153, 4, -1], playhouse: [18, 4, 1], popcorn: [270, 0, 1], railgun: [1035, 4, 1], railhead: [207, 2, 1], redline: [1413, 2, -1], reshuffle: [1098, 2, -1], ripple: [216, 2, -1], riptide: [1017, 2, 1], rooftops: [486, 0, -1], rushhour: [1359, 4, -1], scaffold: [99, 2, 1], shapeshift: [576, 2, -1], shelves: [1044, 3, 1], skyhook: [567, 4, 1], skyline: [1089, 0, 1], slingshot: [198, 0, -1], slipstream: [351, 4, 1], snake: [333, 0, 1], speedbowl: [216, 0, 1], steps: [126, 4, 1], stones: [522, 0, 1], stunt: [216, 0, -1], sugar: [18, 0, 1], swingshift: [135, 4, -1], switchyard: [1071, 0, 1], toadstools: [666, 4, 1], train: [54, 1, 1], turntable: [963, 2, 1], undertow: [729, 2, 1], upsidedown: [369, 2, -1], well: [171, 0, 1], whiteout: [198, 0, 1], works: [45, 0, -1]
 }; const PICK = { first: [1212, 4, 1], dunes: [1738, 0, 1], rooftops: [894, 0, -1], domino: [245, 2, -1], overdrive: [2053, 0, 1], piano: [1868, 2, 1], baggage: [50, 4, -1], harbour: [1984, 2, -1], checkmate: [1667, 2, -1], train: [1332, 4, 1], morning: [230, 0, 1], bridge: [1876, 0, 1], rushhour: [2103, 0, 1], upsidedown: [883, 2, 1], stones: [926, 4, -1], snake: [1492, 4, -1], redline: [379, 3, -1], coaster: [1977, 0, 1], leaves: [1658, 2, -1], drain: [1224, 3, 1], haul: [3059, 0, 1], pinball: [993, 4, -1], falls: [228, 3, -1], hourglass: [1342, 0, 1], well: [1061, 3, -1], meteor: [934, 3, -1], sugar: [1907, 1, -1], whiteout: [1293, 4, -1], drop: [521, 3, -1], luge: [240, 3, -1], bean: [249, 0, 1], clock: [141, 3, -1], steps: [1224, 2, -1], swingshift: [504, 2, 1], abbey: [960, 2, -1], aqueduct: [801, 4, 1], crane: [1029, 2, -1], shelves: [2197, 0, 1], pipeline: [235, 0, 1], canyon: [584, 4, 1], meltdown: [4125, 2, 1], bamboo: [182, 0, -1], kites: [225, 2, 1], flight: [1510, 1, 1], drums: [1889, 2, -1], toadstools: [416, 2, 1], stunt: [744, 4, -1], orbit: [1032, 0, 1], corkscrew: [1175, 4, -1], firefly: [1985, 4, 1], bounce: [1217, 4, -1], popcorn: [380, 2, -1], moonwalk: [1227, 4, -1], halo: [1112, 2, 1], jelly: [972, 0, -1], railhead: [365, 2, -1], drillbit: [543, 2, -1], skyline: [73, 0, -1], switchyard: [1339, 4, -1], livewire: [1198, 2, 1], dragon: [975, 4, -1], playhouse: [1426, 4, -1], crossroads: [851, 2, 1], works: [2450, 0, -1] };
  function first(M, def) { const k = def && !def.mine && (M.run ? PICKED[def.id] : PICK[def.id.split('~')[0]]); if (k && !def.mirror) return shotAt(M, k[0], k[1], k[2]); return search(M, 6); }
  // The liveliest pieces first, and of those the one with the best view of the runner from start to end
  function search(M, many) {
    const T = Math.max(1, span(M) - LEN * 0.6), l = []; for (let s = 0; s < T; s += 9) l.push([lively(M, stretch(M, s)), s]); l.sort((a, b) => b[0] - a[0]); const got = []; for (const e of l) if (!got.some(q => Math.abs(q[1] - e[1]) < 26)) { got.push(e); if (got.length >= many) break; }
    let b = null; for (const [v, s] of got) { const O = stretch(M, s); for (let kind = 0; kind < KINDS.length; kind++) for (const side of [1, -1]) { const q = { s, kind, side, O, real: !!M.run }; let hid = 0, cam = null; for (let u = STILL; u <= STILL + SHOW; u += 3) { cam = camera(q, u, cam); const me = add(at(O, u).p, [0, 1.8, 0]); if (blocked(M, cam.p, me)) hid++; const w = sub(me, cam.p), z = dot(w, cam.f); if (z < 4 || Math.abs(dot(w, cam.r)) > z * 0.8 || Math.abs(dot(w, cam.u)) > z * 0.42) hid += 0.7; } if (hid > 2.5) continue; q.v = v * 1.1 - hid * 4.5 - (kind === 3 ? 1.6 : kind === 5 ? 0.8 : 0) + worth(M, q, STILL + 8) * 0.6 + worth(M, q, STILL + 26) * 0.4 + Math.min(0, worth(M, q, STILL + 36)) * 0.6; q.F = null; if (!b || q.v > b.v) b = q; } }
    return b || best(M, got.length ? got[0][1] : 0, 1);
  }
  const round = (M, a) => { let q = M.mid; if (!q) { const l = M.boxes.filter(b => !b.dec); q = M.mid = l.length ? [0, 1, 2].map(k => l.reduce((s, b) => s + [b.x, b.y, b.z][k], 0) / l.length) : [0, 0, 0]; } const R = M.R || 175, o = look([q[0] + Math.cos(a) * R, q[1] + R * 0.45, q[2] + Math.sin(a) * R], q, 0.8); o.skip = M.R ? 0 : 85; return o; };
  const STILL = 18, SHOW = 38;
  function still(def, pal, W, H) { const M = model(def, pal); if (!M) return null; if (!M.path) return draw(M, round(M, 0.9), W, H, 0, null); const q = M.first || (M.first = first(M, def)), cam = camera(q, STILL); return draw(M, cam, W, H, 0, runner(M, q.O, STILL, q.F).body); }

  // A short loop of a level as one animated picture file (APNG). The browser plays it by itself, and rests it when it is off screen
  const CRC = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; });
  function chunk(type, ...parts) { const len = parts.reduce((s, p) => s + p.length, 0), o = new Uint8Array(len + 12), v = new DataView(o.buffer); v.setUint32(0, len); for (let i = 0; i < 4; i++) o[4 + i] = type.charCodeAt(i); let at = 8, c = -1; for (const p of parts) { o.set(p, at); at += p.length; } for (let i = 4; i < at; i++) c = CRC[(c ^ o[i]) & 255] ^ c >>> 8; v.setUint32(at, (c ^ -1) >>> 0); return o; }
  const u32 = (...l) => { const o = new Uint8Array(l.length * 4), v = new DataView(o.buffer); l.forEach((n, i) => v.setUint32(i * 4, n)); return o; };
  const bytesOf = async c => new Uint8Array(await (c.convertToBlob ? await c.convertToBlob() : await new Promise(r => c.toBlob(r))).arrayBuffer());
  const parts = png => { const v = new DataView(png.buffer), l = []; for (let at = 8; at < png.length;) { const n = v.getUint32(at); l.push([String.fromCharCode(...png.subarray(at + 4, at + 8)), png.subarray(at + 8, at + 8 + n)]); at += n + 12; } return l; };
  const FRAMES = 20, TICK = 80; let gifs = 0;
  async function gif(def, pal, W, H, rest) {
    const M = model(def, pal); if (!M) return null; const shot = M.path && (M.first || (M.first = first(M, def))), all = []; let cam = null;
    for (let k = 0; k < FRAMES; k++) { if (k && !await rest()) return null; let c; if (shot) { const s = STILL + k * PACE * TICK / 1000; cam = camera(shot, s, cam); c = draw(M, cam, W, H, k * TICK / 1000, runner(M, shot.O, s, shot.F).body); } else c = draw(M, round(M, 0.9 + Math.sin(k / FRAMES * Math.PI * 2) * 0.12), W, H, k * TICK / 1000, null); all.push(parts(await bytesOf(c))); }
    let seq = 0; const out = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', all[0][0][1]), chunk('acTL', u32(FRAMES, 0))];
    all.forEach((f, k) => { out.push(chunk('fcTL', u32(seq++, W, H, 0, 0), new Uint8Array([0, TICK, 3, 232, 0, 0]))); for (const [t, d] of f) if (t === 'IDAT') out.push(k ? chunk('fdAT', u32(seq++), d) : chunk('IDAT', d)); }); out.push(chunk('IEND')); return new Blob(out, { type: 'image/png' });
  }

  // ---------- pictures for the menu ----------
  // A thread of its own draws them (darkroom.js). Until a picture is there, its place holds a tiny stand-in that ends in #its name, which is how it is found again
  const done = new Map(), queue = [], out = new Map(); let busy = 0, lab, bad = false; const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAACYuTAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==';
  const room = () => { if (lab !== undefined) return lab; try { lab = new Worker('darkroom.js'); lab.onmessage = e => heard(e.data); lab.onerror = () => { lab = null; if (rolling) { clearTimeout(rolling.dog); rolls.unshift(rolling); rolling = null; rollOn(); } for (const q of out.values()) queue.push(q); out.clear(); kick(); if (on && on.away) { const me = on; on = null; start(me); } }; } catch { lab = null; } return lab; };
  // What the thread needs to know to find a level by itself: its id, or the whole of it for one the player made
  const order = (def, pal) => ({ id: def && !def.mine ? def.id : '', own: def && def.mine ? JSON.parse(JSON.stringify({ ...def, make: undefined, build: undefined })) : null, pal: pal || null, world: def ? null : { opt: World.opt, seed: World.seed }, run: slim(def) });
  const kick = () => { if (!busy) busy = setTimeout(work, 8); };
  function pic(def, pal, W = 100, H = 56) { const key = keyOf(def, pal) + '|' + W, u = done.get(key), name = 'p' + key.replace(/[^\w]/g, '_'); if (u) { if (W > 100 || frozen()) return u + '#' + name; const l = loops.get(key); if (!l) roll({ key, name, def, pal, W, H }); return (l || u) + '#' + name; } if (!queue.some(q => q.key === key) && !out.has(key)) queue.push({ key, name, def, pal, W, H }); kick(); const s = W > 100 && done.get(key.replace(/\|\d+$/, '|100')); return (s || BLANK) + '#' + name; } // the small picture stands in for the big one
  // A new picture comes in as a few big blocks, then smaller ones, then whole
  function arrive(q, all) {
    const els = shown(q), u = all[all.length - 1], set = v => { for (const e of els) if (e.tagName === 'IMG') e.src = v + '#' + q.name; else e.style.backgroundImage = `url(${v}#${q.name})`; }; done.set(q.key, u); if (done.size > 260) done.delete(done.keys().next().value); if (!els.length) return; if (document.body.classList.contains('still')) return set(u); let k = 0; const next = () => { set(all[k++]); if (k < all.length) setTimeout(next, 55); }; next(); if (q.W <= 100) roll(q);
  }
  // Once a picture is there, its moving version is made when nothing else is waiting
  const loops = new Map(), rolls = []; let rolling = null;
  function roll(q) { if (loops.has(q.key) || rolling && rolling.key === q.key || rolls.some(r => r.key === q.key)) return; rolls.push(q); rollOn(); }
  function rollOn() { if (rolling || !rolls.length) return; setTimeout(() => { if (rolling) return; if (queue.length || out.size) return rollOn(); let q; while ((q = rolls.shift()) && !shown(q).length); if (!q) return; rolling = q; if (room()) { rolling.dog = setTimeout(() => rolled(q.key, null), 15000); lab.postMessage({ do: 'gif', key: q.key, W: q.W, H: q.H, ...order(q.def, q.pal) }); } else gif(q.def, q.pal, q.W, q.H, () => new Promise(r => setTimeout(() => r(true), 60))).then(b => rolled(q.key, b), () => rolled(q.key, null)); }, 150); }
  function rolled(key, blob) {
    const q = rolling; if (!q || q.key !== key) return; clearTimeout(q.dog); rolling = null; if (blob) { const u = URL.createObjectURL(blob); loops.set(key, u); gifs++; if (loops.size > 160) { const old = loops.keys().next().value; URL.revokeObjectURL(loops.get(old)); loops.delete(old); }
      if (!frozen()) for (const e of shown(q)) if (e.tagName === 'IMG') e.src = u + '#' + q.name; else e.style.backgroundImage = `url(${u}#${q.name})`; } rollOn();
  }
  const frozen = () => typeof document === 'undefined' || document.body.classList.contains('still');
  const shown = q => [...document.querySelectorAll(`[style*="#${q.name}"],img[src$="#${q.name}"]`)];
  function heard(m) {
    if (m.do === 'map') { if (m.id) Previews.fill(m.id, m.map); else for (const f of Previews.heard) f(); return; }
    if (m.do === 'gif') return rolled(m.key, m.b);
    if (m.do === 'pic') { const q = out.get(m.key); out.delete(m.key); if (q) if (m.no) here(q); else arrive(q, m.all); return kick(); }
    if (!on || on.n !== m.n) { if (m.b) m.b.close(); return; } if (m.no) { const me = on; on = null; me.away = false; me.no = true; return start(me); } on.asked = 0; on.g.drawImage(m.b, 0, 0); m.b.close(); on.cv.classList.add('ok');
  }
  // Without the thread: here, one at a time
  function here(q) { try { if (q.def) feed(q.def.id, slim(q.def)); const c = still(q.def, q.pal, q.W, q.H); if (c) arrive(q, [c.toDataURL()]); } catch (e) { console.warn('picture', q.key, e); } }
  function work() {
    busy = 0; const l = room(); if (l && out.size > 2) return; const at = new Map(); for (const e of document.querySelectorAll('[style*="#p"],img[src*="#p"]')) { const m = /#(p\w+)/.exec(e.tagName === 'IMG' ? e.src : e.getAttribute('style')); if (m) at.has(m[1]) ? at.get(m[1]).push(e) : at.set(m[1], [e]); } const shown = q => at.get(q.name) || []; while (queue.length && (!l || out.size < 3)) { let n = queue.findIndex(q => shown(q).some(e => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; })); if (n < 0) n = 0; const q = queue.splice(n, 1)[0]; if (!shown(q).length) continue; if (!l) { here(q); if (queue.length) busy = setTimeout(work, 30); return; } out.set(q.key, q); l.postMessage({ do: 'pic', key: q.key, W: q.W, H: q.H, ...order(q.def, q.pal) }); }
  }
  // ---------- the moving one. It draws itself into el for as long as el is on the page and its picture is switched on ----------
  let on = null, count = 0; const W = 176, H = 99;
  function movie(def, pal, scene, was) { return { def, pal, t: was ? was.t : 0, s: 0, n: 0, k: 0, hid: 0, cam: null, shot: null, M: scene ? scene.model || (scene.model = ready({ vols: [], mat: { glow: [scene.glow] }, ...scene }, 9)) : null }; }
  // The runner at the one-armed bandit: pulls, waits, gives it a slap, and it pays
  function slots(t) {
    const u = t % 5.6, pull = u < 0.9 ? Math.sin(Math.min(1, u / 0.7) * Math.PI) : 0, slap = u > 2 && u < 2.7 ? Math.sin((u - 2) / 0.7 * Math.PI) : 0, won = u > 2.8, hop = won ? Math.abs(Math.sin((u - 2.8) * 5)) * 0.9 : 0, SY = [[255, 111, 87], [255, 210, 63], [111, 224, 255], [127, 224, 160], [199, 123, 255]];
    return (stroke, face) => {
      const L = (a, b, w, col, who = 0) => stroke(a, b, w, col, who), skin = [28, 34, 64], red = [255, 92, 72], gold = [255, 210, 63];
      for (let k = 0; k < 3; k++) { const spin = u > 0.5 && u < 1.3 + k * 0.5, s = won ? SY[1] : SY[spin ? Math.floor(t * 14 + k * 2) % 5 : (Math.floor(t / 5.6) + k * 2) % 5]; const x = -0.95 + k * 0.95, y = 4.1 + (spin ? (t * 9 + k) % 1 * 0.5 - 0.25 : 0); L([x, y, 1.12], [x, y, 1.12], 0.62, s); }
      const top = [2.15, 5.1 - pull * 2.2, 0.4 + pull * 1.2]; L([2.05, 3, 0.2], top, 0.22, [200, 200, 215]); L(top, top, 0.6, red);
      const B = [1.1, 2.1 + hop, 3.1], N = [1.1, 3.55 + hop, 2.95 - slap * 0.4], hd = [1.1, 4.35 + hop, 2.9 - slap * 0.5], arm = (s, h) => { const e = [N[0] + s * 0.6, (N[1] + h[1]) / 2, (N[2] + h[2]) / 2 + 0.1]; L(N, e, 0.34, skin, 1); L(e, h, 0.32, skin, 1); };
      L(B, N, 0.62, skin, 1); L(hd, hd, 1.15, skin, 1); for (const s of [-1, 1]) { const f = [B[0] + s * 0.5, hop ? hop * 0.7 : 0.1, 3.2 + (hop ? s * 0.3 : 0)], k = [B[0] + s * 0.42, 1.15 + hop, 2.8]; L(B, k, 0.42, skin, 1); L(k, f, 0.38, skin, 1); L(f, add(f, [0, 0, -0.4]), 0.42, red, 1); }
      arm(1, won ? [1.9, 5.4 + hop, 2.9] : pull ? top : [1.8, 2.3, 2.8]); arm(-1, won ? [0.3, 5.4 + hop, 2.9] : slap ? [0.4, 3.6, 2.9 - slap * 1.6] : [0.5, 2.3, 2.8]); L(add(N, [0, 0.1, 0.1]), [1.3 + Math.sin(t * 6) * 0.2, 3.3 + hop, 4.1], 0.36, red, 1);
      if (won) for (let k = 0; k < 16; k++) { const a = u - 2.8 - k * 0.09; if (a < 0 || a > 1.5) continue; const x = Math.sin(k * 2.4) * a * 2.6, y = Math.max(0.15, 2 + a * 5 - a * a * 6), z = 1.3 + a * (1.5 + k % 3); L([x, y, z], [x, y, z], 0.4, k % 4 ? gold : [255, 246, 190]); }
      void face; };
  }
  function next(me) {
    const M = me.M || (me.M = model(me.def, me.pal)); if (!M) return null; if (!M.path && M.show) { me.t += 0.08; return draw(M, round(M, 1.35 + Math.sin(me.t * 0.35) * 0.75), W, H, me.t, slots(me.t)); } if (!M.path) { me.t += 0.08; return draw(M, round(M, 0.9 + me.t * 0.12), W, H, me.t, null); }
    if (!me.shot) { me.shot = M.first || (M.first = first(M, me.def)); me.s = STILL; me.at = me.shot.s; me.cam = null; }
    else { me.s += PACE * 0.08; me.t += 0.08; if (me.s > LEN || me.hid > 5 || me.at + me.s > span(M) + 4) { me.k++; const T = Math.max(1, span(M) - LEN * 0.7); me.at = Math.round((me.at + T * 0.2 + 30) % T); { let v = -1e9, a = me.at; for (let k = 0; k < 5; k++) { const s = Math.round((me.at + k * 14) % T), q = lively(M, stretch(M, s)); if (q > v) { v = q; a = s; } } me.at = a; } me.shot = best(M, me.at, me.k); me.s = 2; me.cam = null; me.hid = 0; } }
    const cam = me.cam = camera(me.shot, me.s, me.cam), r = runner(M, me.shot.O, me.s, me.shot.F); if (blocked(M, cam.p, add(r.p, [0, 2.2, 0]))) me.hid++; else me.hid = 0; return draw(M, cam, W, H, me.t, r.body);
  }
  const canvasIn = el => { const cv = el.querySelector('canvas') || el.appendChild(document.createElement('canvas')); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } return cv; };
  function start(me, keep) {
    clearTimeout(me.timer); on = me; me.n = ++count; me.away = !me.no && !!room(); if (me.away) try { lab.postMessage({ do: 'play', n: me.n, keep, ...(me.scene ? { scene: me.scene } : order(me.def, me.pal)) }); } catch { me.away = false; } if (!me.away) me.reel = movie(me.def, me.pal, me.scene, keep && me.reel); me.fresh = true; me.asked = 0; me.timer = setTimeout(() => step(me), 20);
  }
  function play(el, def, pal) { const key = keyOf(def, pal); if (on && on.el === el && on.key === key) return; stop(); if (!el) return; const cv = canvasIn(el); start({ el, key, cv, def, pal, g: cv.getContext('2d') }); }
  // A picture whose blocks come from somewhere else, and may change while it turns. It keeps turning from where it was
  function turn(el, s) { const same = on && on.el === el && on.scene; if (!same) stop(); const me = same ? on : (cv => ({ el, key: '', cv, g: cv.getContext('2d') }))(canvasIn(el)); me.scene = s; start(me, same); }
  function stop() { if (on) clearTimeout(on.timer); on = null; }
  const live = () => document.body.classList.contains('ui-film') && !document.body.classList.contains('still') && !document.hidden;
  function step(me) {
    if (on !== me) return; if (!me.el.isConnected) return stop(); const t0 = performance.now(), seen = me.el.getClientRects().length; if (seen && (live() || me.fresh)) { me.fresh = false;
      if (me.away) { if (!me.asked) { me.asked = t0; lab.postMessage({ do: 'next', n: me.n }); } else if (t0 - me.asked > 9000) { me.no = true; return start(me); } } else try { const c = next(me.reel); if (!c) return stop(); me.g.drawImage(c, 0, 0); me.cv.classList.add('ok'); } catch (e) { console.warn('film', e); return stop(); } }
    const took = performance.now() - t0; me.timer = setTimeout(() => step(me), Math.max(seen && live() ? 28 : 400, 80 - took));
  }
  const maps = () => { const l = room(); if (l) l.postMessage({ do: 'maps' }); };
  return { PICKED, feed, slim, search, lively, gif, get gifs() { return gifs; }, maps, pic, play, turn, stop, still, model, first, best, PICK, movie, next, get on() { return on; }, get away() { return !!(on && on.away); }, get wait() { return queue.length + out.size; } };
})();
