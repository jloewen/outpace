// The outside of the house above the walls. It goes by the shape the rooms make: hipped steps of shingle over whatever is on top, a chimney, windows in the roof when there is room for them, a lantern on a big house, a porch at the door
const Roof = (() => {
  const DARK = [0x5a3a4a, 0x68465a], RED = [0x8a3f38, 0x9c4d42], SLATE = [0x3f4a66, 0x4c5978], TRIM = 0xf6f0e0, STONE = 0x8f8a80, SIDING = 0xe6dcc4, BRICK = 0x9a5144, GLOW = 0xffe9a8, F = { flat: 1 }, N = { flat: 1, solid: 0 }, L = { lit: 1, solid: 0 }, S = Math.sin;
  // g: put, slots, cell(i), P (half a room), HI, COLS, GROUND, FRONT
  function build({ put, slots, cell, P, HI, COLS, GROUND, FRONT }) {
    const n = slots.filter(Boolean).length, size = n < 4 ? 0 : n < 14 ? 1 : 2, col = [RED, DARK, SLATE][size], floors = Math.ceil(slots.length / GROUND), out = 0.35;
    for (let f = 0; f < floors; f++) {
      const at = (c, r) => c >= 0 && c < COLS && r >= 0 && r < GROUND / COLS && !!slots[f * GROUND + r * COLS + c], bare = [], busy = slots.some((r, i) => r && i >= (f + 1) * GROUND && i < (f + 2) * GROUND);
      slots.forEach((r, i) => { if (r && Math.floor(i / GROUND) === f && !slots[i + GROUND]) bare.push(i); }); if (!bare.length) continue;
      const Y = cell(bare[0])[1] + HI + 0.5, G = i => { const c = i % COLS, r = Math.floor(i % GROUND / COLS); return { c, r, n: at(c, r + 1), s: at(c, r - 1), w: at(c - 1, r), e: at(c + 1, r), nw: at(c - 1, r + 1), ne: at(c + 1, r + 1), sw: at(c - 1, r - 1), se: at(c + 1, r - 1) }; };
      // One step of the roof: every room's square, drawn in by e on each side where the house ends. Where an inner corner is, a bite is taken out
      const layer = (e, y0, y1, color, rim, over = {}) => { let any = false; for (const i of bare) { const g = G(i), [x, , z] = cell(i); if (rim && g.n && g.s && g.w && g.e && g.nw && g.ne && g.sw && g.se) continue;
        const x0 = x - P + (g.w ? 0 : e), x1 = x + P - (g.e ? 0 : e), z0 = z - P + (g.n ? 0 : e), z1 = z + P - (g.s ? 0 : e); if (x1 - x0 < 0.3 || z1 - z0 < 0.3) continue; any = true;
        const k = Math.max(0, e), nw = k && g.n && g.w && !g.nw ? k : 0, ne = k && g.n && g.e && !g.ne ? k : 0, sw = k && g.s && g.w && !g.sw ? k : 0, se = k && g.s && g.e && !g.se ? k : 0, a = nw || ne ? k : 0, b = sw || se ? k : 0;
        const box = (p, q, u, v) => { if (u - p > 0.02 && v - q > 0.02) put(p, y0, q, u, y1, v, color, { ...F, ...over }); }; if (a) box(x0 + nw, z0, x1 - ne, z0 + a); box(x0, z0 + a, x1, z1 - b); if (b) box(x0 + sw, z1 - b, x1 - se, z1); } return any; };
      layer(-0.9, Y, Y + 0.35, TRIM);
      if (busy) { // rooms further up stand on this floor: what is left over is a terrace with a rail
        layer(-0.6, Y + 0.35, Y + 0.45, 0xb8a890); for (const i of bare) { const g = G(i), [x, , z] = cell(i), rail = (p, q, u, v) => { put(p, Y + 1.2, q, u, Y + 1.4, v, TRIM, F); const long = u - p > v - q, m = Math.round((long ? u - p : v - q) / 1.4); for (let k = 0; k <= m; k++) { const c = long ? p + 0.1 + (u - p - 0.2) * k / m : q + 0.1 + (v - q - 0.2) * k / m; long ? put(c - 0.1, Y + 0.45, q + 0.02, c + 0.1, Y + 1.2, v - 0.02, TRIM, F) : put(p + 0.02, Y + 0.45, c - 0.1, u - 0.02, Y + 1.2, c + 0.1, TRIM, F); } };
          if (!g.n) rail(x - P, z - P, x + P, z - P + 0.2); if (!g.s) rail(x - P, z + P - 0.2, x + P, z + P); if (!g.w) rail(x - P, z - P + 0.2, x - P + 0.2, z + P - 0.2); if (!g.e) rail(x + P - 0.2, z - P + 0.2, x + P, z + P - 0.2); } continue; }
      // steep first and flat on top for a big house, an even slope for a small one
      const steps = size === 2 ? [[-0.6, 0.8], [0, 0.8], [0.6, 0.8], [1.2, 0.8], [2.6, 0.4], [4, 0.4], [5.4, 0.4]] : Array.from({ length: size ? 7 : 8 }, (_, k) => [-0.6 + k * 0.85, 0.62]); let y = Y + 0.35, last = 0;
      steps.forEach(([e, t], k) => { if (layer(e, y, y + t, col[k & 1], k < steps.length - 1)) last = y + t; y += t; }); const top = last;
      const up = e => { let q = Y + 0.35; for (const [a, t] of steps) { if (a > e) break; q += t; } return q; }; // how high the roof is that far in from the edge
      const free = (g, d) => !g[d];
      // the chimney stands by the edge of the first room of the floor, where nothing else is
      const ci = bare.includes(f * GROUND + FRONT) ? f * GROUND + FRONT : bare[0], [cx, , cz] = cell(ci), h = Math.max(top, up(3)) + 1.3; put(cx + 3.2, Y + 0.2, cz - 3.9, cx + 4.6, h, cz - 2.5, BRICK, F); put(cx + 3, h, cz - 4.1, cx + 4.8, h + 0.35, cz - 2.3, STONE, F); for (let k = 0; k < 3; k++) put(cx + 3.6, h + 0.5, cz - 3.5, cx + 4.2, h + 1.1, cz - 2.9, 0xd8d4dc, { solid: 0, mv: t => { const u = (Math.floor(t * 4) / 4 * 0.22 + k / 3) % 1; return [u * 1.6, u * 4.5, 0, 0.5 + u * 1.3]; } });
      // windows in the roof, on the sides that look out
      if (size) for (const i of bare) { const g = G(i), [x, , z] = cell(i); if ((g.c + g.r) % 2 && n > 5) continue; const y0 = Y + 0.35, h1 = 2.5; for (const [d, ax, s] of [['s', 'z', 1], ['w', 'x', -1], ['e', 'x', 1]]) { if (!free(g, d)) continue; const o = (a0, b0, a1, b1, q0, q1, c, w) => { const lo = Math.min(s * a0, s * a1), hi = Math.max(s * a0, s * a1); ax === 'z' ? put(x + b0, y0 + q0, z + lo, x + b1, y0 + q1, z + hi, c, w) : put(x + lo, y0 + q0, z + b0, x + hi, y0 + q1, z + b1, c, w); };
          o(P - 3, -1.3, P - 0.1, 1.3, 0.1, h1, SIDING, F); o(P - 0.1, -0.8, P - 0.02, 0.8, 0.7, 2.1, GLOW, L); o(P - 0.1, -0.09, P + 0.06, 0.09, 0.7, 2.1, TRIM, N); o(P - 0.1, -1, P + 0.1, 1, 0.5, 0.7, TRIM, N); for (let k = 0; k < 3; k++) o(P - 3.6, -1.7 + k * 0.6, P + 0.25 - k * 0.04, 1.7 - k * 0.6, h1 + k * 0.4, h1 + 0.4 + k * 0.4, col[k + 1 & 1], F); } }
      // a lantern on top of a big house, over the room with the most house round it
      if (size === 2) { const deep = i => { const g = G(i); return ['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se'].filter(k => g[k]).length; }, i = bare.filter(q => q !== ci).sort((a, b) => deep(b) - deep(a))[0]; if (i !== undefined) { const [x, , z] = cell(i); put(x - 1.8, Y + 0.4, z - 1.8, x + 1.8, top + 0.5, z + 1.8, TRIM, F); put(x - 1.5, top + 0.5, z - 1.5, x + 1.5, top + 2.7, z + 1.5, GLOW, { lit: 1 }); for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) put(x + a - 0.2, top + 0.5, z + b - 0.2, x + a + 0.2, top + 2.7, z + b + 0.2, TRIM, F); for (let k = 0; k < 4; k++) put(x - 2.1 + k * 0.5, top + 2.7 + k * 0.5, z - 2.1 + k * 0.5, x + 2.1 - k * 0.5, top + 3.2 + k * 0.5, z + 2.1 - k * 0.5, col[k & 1], F); put(x - 0.08, top + 4.7, z - 0.08, x + 0.08, top + 6.2, z + 0.08, 0x1a1626, F); put(x - 0.7, top + 5.6, z - 0.06, x + 0.7, top + 5.8, z + 0.06, 0xffc62b, { solid: 0, mv: t => [S(Math.floor(t)) * 0.12, 0, 0] }); } }
    }
    // the porch
    if (slots[FRONT]) { const [x, , z] = cell(FRONT), z0 = z + P + out; for (const s of [-1, 1]) { put(x + s * 2.5 - 0.2, 0, z0 + 2.1, x + s * 2.5 + 0.2, 4.7, z0 + 2.5, TRIM, F); put(x + s * 2.5 - 0.32, 0, z0 + 1.98, x + s * 2.5 + 0.32, 0.5, z0 + 2.62, STONE, F); } put(x - 3, 4.7, z0, x + 3, 5, z0 + 2.8, TRIM, F); for (let k = 0; k < 3; k++) put(x - 3.2 + k * 0.9, 5 + k * 0.45, z0, x + 3.2 - k * 0.9, 5.45 + k * 0.45, z0 + 3 - k * 0.1, col[k & 1], F); put(x - 0.2, 4.2, z0 + 1.1, x + 0.2, 4.7, z0 + 1.5, GLOW, L); }
  }
  return { build };
})();
