// Starter stages: a few of each role, plain and readable. The bigger libraries follow the same shape.
{
  const A = World.add;
  // ---------- corners ----------
  // Ledges winding up a core, a jump-and-grab apart
  A('quad', 'Ledge tower', { tags: ['climb', 'easy', 'tall'] }, s => {
    const c = s.int(12, 26), n = Math.min(s.int(5, 14), (s.top - 4) / 4 | 0), st = 3 + s.hard * 1.6, w = s.int(5, 9), t = s.int(0, 3), d = s.pick([1, -1]);
    s.box(0, 0, -1, c, c, 0, 'top'); s.box(c - 3, c - 3, -10, c + 3, c + 3, n * st + 3, 'body');
    for (let m = 0; m < n; m++) { const q = (((t + d * m) % 4) + 4) % 4, h = Math.round((m + 1) * st * 2) / 2, x = c + [7, 0, -7, 0][q], y = c + [0, 7, 0, -7][q]; s.box(x - w / 2, y - w / 2, h - 1, x + w / 2, y + w / 2, h, m === n - 1 ? 'accent' : 'top'); }
  });
  // Stepping blocks scattered along an outward arc, each a little higher
  A('quad', 'Stepping arc', { tags: ['gap', 'easy'] }, s => {
    const n = s.int(5, 9), R = s.num(18, 34), up = s.num(1, 2.8); for (let m = 0; m < n; m++) { const t = (m + 0.4) / n * 1.57, w = s.int(4, 7) - s.hard, x = Math.cos(t) * R + 5, y = Math.sin(t) * R + 5, h = Math.round(up * (m + 1)); s.box(x - w / 2, y - w / 2, h - s.int(2, 8), x + w / 2, y + w / 2, h, m % 3 ? 'top' : 'alt'); }
  });
  // Facing walls to kick between, topped by a roof
  A('quad', 'Kick shaft', { tags: ['wall', 'tall'], skill: 2 }, s => {
    const a = s.int(8, 16), g = s.num(6, 8.5), h = Math.min(s.int(14, 30), s.top - 3), l = s.int(10, 18); s.box(0, 0, -2, a + g + 2, l, 0, 'top'); s.box(a, 0, 3, a + 1, l, h, 'wall'); s.box(a + g, 0, 0, a + g + 1, l, h + 3, 'wall'); s.box(a - 9, 2, h - 1, a + 1, l + 6, h, 'accent');
  });
  A('quad', 'Garden', { tags: ['rest', 'easy'] }, s => { const e = s.int(18, 36); s.box(0, 0, -2, e, e, 0, 'top'); s.box(4, 4, -7, e - 6, e - 6, -2, 'body'); for (let m = s.int(3, 7); m--;) s.tree(s.num(5, e - 5), s.num(5, e - 5), 0, s.num(0.8, 1.8)); for (let m = s.int(1, 4); m--;) { const x = s.int(4, e - 8), y = s.int(4, e - 8), w = s.int(3, 6); s.box(x, y, 0, x + w, y + w, s.int(1, 4), 'alt'); } });
  // ---------- hanging in empty air ----------
  A('float', 'Drift blocks', { tags: ['gap'] }, s => { for (let m = s.int(4, 9); m--;) { const w = s.int(4, 9), x = s.num(5, 40), y = s.num(5, 40), h = s.int(-10, 18); s.box(x - w / 2, y - w / 2, h - s.int(1, 4), x + w / 2, y + w / 2, h, s.pick(['top', 'alt', 'body'])); } });
  A('float', 'Hoop line', { tags: ['air', 'hoop'] }, s => { const n = s.int(2, 4); for (let m = 0; m < n; m++) s.hoop(8 + m * 11, 20 + s.num(-6, 6), s.num(-6, 16), 'a', s.num(2.8, 4)); });
  // ---------- tower storeys ----------
  A('tower', 'Ramp wrap', { tags: ['easy', 'climb'] }, s => {
    s.box(-16, -16, 0, 16, 0, 48, 'body'); s.box(-16, 12, 0, 16, 16, 48, 'body'); s.box(-16, 0, 9, 16, 12, 23, 'body'); s.box(-16, 0, 33, 16, 12, 48, 'body');
    s.ramp('a', -24, 0, 24, 24, 16, 24, 'top'); s.ramp('a', 24, 24, -24, 48, -24, -16, 'top');
  });
  // ---------- level crossings ----------
  A('route', 'Plain bridge', { tags: ['easy'] }, s => s.ramp('a', 0, 0, s.gap, s.dy, -3, 3, 'top'));
  A('route', 'Broken bridge', { tags: ['gap'] }, s => { const g = s.num(8, 16) + s.hard * 5, m = s.gap / 2, k = t => s.dy * t / s.gap; s.ramp('a', 0, 0, m - g / 2, k(m - g / 2), -3, 3, 'top'); s.ramp('a', m + g / 2, k(m + g / 2), s.gap, s.dy, -3, 3, 'top'); });
  A('route', 'Kick panels', { tags: ['wall'], skill: 2 }, s => { const n = Math.max(3, s.gap / 16 | 0), l = s.gap / n; for (let m = 0; m < n; m++) { const h = s.y((m + 0.5) / n), q = m % 2 ? 4.4 : -5.4; s.box(m * l + 1, q, h - 5, m * l + l - 1, q + 1, h + 11, 'wall'); } });
  // ---------- slides ----------
  A('slide', 'Straight', { tags: ['easy'] }, s => s.path());
  A('slide', 'Weaver', { tags: ['flow'] }, s => { const w = s.num(1, 2.5) * Math.PI, q = s.r() * 6; s.path({ n: 28, wide: () => 8, shift: t => Math.sin(t * w + q) * 3 * Math.sin(t * Math.PI) }); });
  // ---------- islands ----------
  A('hub', 'Rock keel', {}, s => { let w = s.hx - 1, d = 14, t = -1; for (let m = 0; m < 5 && w > 3; m++) { const h = s.int(2, 5); s.box(-w, -d, t - h, w, d, t, 'body'); s.box(-d, -w, t - h, d, w, t, 'body'); t -= h; w -= s.int(3, 7); d = Math.min(d, w) - s.int(0, 2); if (d < 2) break; } });
  // ---------- regions ----------
  A('region', 'Isles', { w: 1 }, () => {});
  A('region', 'Void', { w: 1 }, (g, t) => { g.density = 0.34; g.every = 2; g.lift = t.num(1.45, 1.8); g.floats = 0.5; g.quads = [1, 3]; g.ramps = 3; g.tags = { tall: 3, air: 3 }; });
  A('region', 'Thicket', { w: 1 }, (g, t) => { g.density = 0.9; g.lift = t.num(0.7, 0.85); g.quads = [3, 4]; g.tags = { easy: 3, gap: 2 }; });
  // ---------- finishing touches ----------
  // Tufts and pebbles on open floor
  A('mutator', 'Tufts', {}, m => { for (const b of m.boxes) { if (b.step || b.kind || b.h[0] < 4 || b.h[2] < 4 || !m.chance(0.7)) continue; const y = b.y + b.h[1]; for (let n = m.int(2, 7); n--;) { const x = b.x + (m.r() * 2 - 1) * (b.h[0] - 1), z = b.z + (m.r() * 2 - 1) * (b.h[2] - 1), w = m.num(0.3, 0.6); m.deco(x, y, z, x + w, y + m.num(0.3, 1), z + w, m.pick(['leaf', 'accent', 'alt'])); } } });
}