// The endless run: a course put together from blocks as you go in, a new one every time. The clock runs down, and every gate gives a little back, less and less.
// Which course it is stands in its id, so a replay can build the same one again.
const Endless = (() => {
  const PARTS = 'gaps n4 L16 g11|gaps n5 L10 g14 x5|run L60 k1|run L70 k3|posts n4|under n2|ysplit n1|hoist n1 r6|slide L120 D36|slide L150 D50 x12 w10 u1|hills n3|leap n2 g24|leap n2 g30|stones n5 g18|hop n8|lilies n6|domino n9|ribbon L100 x12|crawl n3|beams n4 w4 g6|walls n3|split n2|cliffs n2 g38|hoops k0 n6 L40|pads n4 g17|gauntlet L90|terrace n3 r9 k0|slalom L140 D44 n6|luge L180 D56 n3|tube n5|strip L40|coaster D34 n2|swell n2 D16 r4|toss n2 r14|rail L120 D24|hopper n3|skips n2 g16|limbo n3|climber L120 H24|raildive D50|sling n1 g60|sling n2 g90|ringrail n3|runway|cannon n1 g100|braid n4'.split('|');
  const FIRST = 10, HOLD = 25, MANY = 60, LOOKS = ['meadow', 'seaside', 'snow', 'candy', 'desert', 'neon', 'garden', 'temple', 'space', 'sunset', 'forge', 'fungus']; let last = null;
  const is = id => /^endless-\d{1,6}$/.test(id || '');
  // The first few are gentle, then anything goes. Never the same piece twice within five, and corners go right, left, right, so it cannot run into itself
  function get(id) {
    if (!is(id)) return null; if (last && last.id === id) return last; let s = +id.slice(8) + 1; const r = () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6D2B79F5 | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; };
    const seq = [], was = []; let side = r() < 0.5 ? 1 : -1; for (let n = 0; n < MANY; n++) { const pool = PARTS.filter((p, k) => !was.includes(p) && (n > 5 || k < 7)), p = pool[Math.floor(r() * pool.length)]; was.push(p); if (was.length > 5) was.shift(); seq.push(p); if (n % 3 === 2) { seq.push(side > 0 ? '>' : '<'); side = -side; } else if (n < MANY - 1) seq.push('|'); }
    const d = Kit.make({ id, name: 'Endless run', cat: '', look: LOOKS[Math.floor(r() * LOOKS.length)], seq: seq.join(' '), over: { floor: 'slab' }, par: 0, seed: 1 + Math.floor(r() * 9000), endless: true, dress: 0.6 }); d.ground = 0; const prep = d.prepare; d.prepare = () => { const c = prep(); d.stack = true; return c; }; return last = Levels.ready(d);
  }
  const fresh = () => 'endless-' + Math.floor(Math.random() * 1e6);
  // Seconds a gate is worth: the way to it, at a pace that keeps rising
  function worth(c, n) { const R = c.route, G = c.gates; let l = 0; for (let k = G[n].route + 1; k <= G[n + 1].route && k < R.length; k++) l += Math.hypot(R[k][0] - R[k - 1][0], R[k][1] - R[k - 1][1], R[k][2] - R[k - 1][2]); return 0.6 + l / (24 + 1.9 * n); }
  return { FIRST, HOLD, is, get, fresh, worth };
})();
