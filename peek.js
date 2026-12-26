// Works out what the sandbox would look like with other settings, on a thread of its own, for the moving picture beside World colours and World layout.
// near = the islands round the start, wide = more of them for the layout, map = one slab for each island, to show how far each set of colours reaches
importScripts('palettes.js', 'mega.js', 'world.js', 'st_core.js', 'st_climb.js', 'st_build.js', 'st_air.js', 'st_flow.js', 'st_tower.js', 'st_region.js');
{
const A = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], C = World.C, L = World.L;
const slab = (x, y, z, w, h, d, m, pat = 0) => ({ x, y, z, h: [w, h, d], r: Math.hypot(w, h, d), A, col: Array.isArray(m) ? m[0] : m, pat });
function map() {
  const out = [], R = 15, q = 1 / 11; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (let k = -1; k <= 0; k++) { const d = World.deck(i, j, k); if (!d || i * i + j * j > R * R) continue; const m = World.zone(i, j, k).mat, x = d.x * q, y = d.y * q, z = d.z * q, w = d.hx * 1.7 * q, e = d.hz * 1.7 * q; out.push(slab(x, y - 0.4, z, w, 0.5, e, m.top), slab(x, y - 2.6, z, w * 0.8, 1.7, e * 0.8, m.body)); const s = (i * 7 + j * 13 + k * 5) & 3; out.push(slab(x + (s & 1 ? 1 : -1) * w * 0.4, y + 1.4, z + (s & 2 ? 1 : -1) * e * 0.4, w * 0.22, 1.5, e * 0.22, s & 1 ? m.leaf : m.accent)); } return out;
}
function real(n, up, q) {
  const out = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -1; k <= up; k++) { const c = World.cell(i, j, k, true); for (const l of [c.boxes, c.deco]) for (const b of l) if (q === 1 || b.r > 1.5) out.push({ x: b.x * q, y: b.y * q, z: b.z * q, h: q === 1 ? b.h : b.h.map(v => v * q), r: b.r * q, A: b.A, col: b.col, col2: b.col2, pat: b.pat, dec: l === c.deco }); } return out;
}
onmessage = e => { const { id, opt, seed, view } = e.data; World.setup(opt); if (seed !== World.seed) World.reseed(seed); const boxes = view === 'map' ? map() : view === 'wide' ? real(2, 1, 0.62) : real(1, 0, 1), z = World.zone(0, 0, 0); postMessage({ id, boxes, sky: z.sky, glow: z.mat.glow[0] }); World.reseed(seed); };
}
