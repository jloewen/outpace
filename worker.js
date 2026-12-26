// Builds the endless world off to the side, so the game never has to wait for it. The page sends the cells it wants, most urgent last;
// each comes back as finished triangles, plus its blocks when it is close enough to be stood on.
importScripts('palettes.js', 'mega.js', 'world.js', 'st_core.js', 'st_climb.js', 'st_build.js', 'st_air.js', 'st_flow.js', 'st_tower.js', 'st_region.js', 'mesh.js');
{
let want = [], busy = false, seed = 7, gen = 0, seen = 0, seq = 0, sent = new Map(); const turn = new MessageChannel(); World.ids(1e9); // block ids that never meet the page's own
onmessage = e => { const m = e.data; World.setup(m.opt); if (m.seed !== seed) World.reseed(seed = m.seed); if (m.gen !== gen) { gen = m.gen; sent = new Map(); } want = m.want; seen = m.seen; if (want.length) World.visit(...m.at); if (!busy) { busy = true; turn.port2.postMessage(0); } };
turn.port1.onmessage = () => {
  let q; do q = want.pop(); while (q && sent.get(World.key(q[0], q[1], q[2])) > seen); if (!q) { busy = false; return; }
  const [i, j, k, mesh, solid] = q, id = World.key(i, j, k), c = World.cell(i, j, k, true), d = mesh && (c.boxes.length || c.deco.length) ? Mesher.data(c, i * World.C, k * World.L, j * World.C, null) : null;
  const s = solid ? { i, j, k, q: id, boxes: c.boxes, deco: [], bare: true, vols: c.vols, rails: c.rails, lo: c.lo, hi: c.hi, size: c.size, grid: c.grid } : null; sent.set(id, ++seq); if (sent.size > 3000) sent = new Map([...sent].slice(-500));
  postMessage({ gen, i, j, k, mesh, d, s }, d ? [d.P.buffer, d.N.buffer, d.K.buffer] : []); World.drop(i, j, k); turn.port2.postMessage(0);
};
}
