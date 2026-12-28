// Flow: the slides and crossings that join islands together.
// Slides: hold slide, steer to the middle, and you always arrive. Anything flat-faced over a lane sits 10 m up,
// because someone who hits the lip at full speed flies the first half; lower roofs are slopes, which only press you down.
{
  const A = World.add, PI = Math.PI, SIDES = [-1, 1], RAIL = { kind: 'tree' }; // RAIL: solid, but the camera ignores it and nobody grabs it
  const H = v => Math.round(v * 2) / 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const each = (n, f) => { for (let m = 0; m < n; m++) f(m, m / n, (m + 1) / n, (m + 0.5) / n); };
  const box = (s, a0, b0, h0, a1, b1, h1, m, o) => s.box(clamp(a0, 0, s.gap), b0, Math.max(s.bottom, h0), clamp(a1, 0, s.gap), b1, Math.min(s.top, h1), m, o); // trimmed quietly
  const bit = (s, a0, b0, h0, a1, b1, h1, m) => s.deco(clamp(a0, 0, s.gap), b0, Math.max(s.bottom, h0), clamp(a1, 0, s.gap), b1, Math.min(s.top, h1), m);
  // Chunky steps that follow a slide down between two sideways offsets
  const curb = (s, b0, b1, up, down, n, mat, t0 = 0, t1 = 1) => each(n, (m, u, v) => { const p = mix(t0, t1, u), q = mix(t0, t1, v), x = s.y(p), y = s.y(q); box(s, s.gap * p, b0, Math.min(x, y) - down, s.gap * q, b1, Math.max(x, y) + up, mat); });
  // A rail or roof parallel to the slide
  const rail = (s, b0, b1, up, n, mat, t0 = 0, t1 = 1) => each(n, (m, u, v) => { const p = mix(t0, t1, u), q = mix(t0, t1, v); s.ramp('a', s.gap * p, s.y(p) + up, s.gap * q, s.y(q) + up, b0, b1, mat, RAIL); });
  // Eight-sided wheel standing in the a-h plane
  function wheel(s, a, h, R, b0, b1, t, mat, solid = true) {
    const k = R * 0.42, d = (R - k) / 2, f = solid ? box : bit, bar = (p0, q0, p1, q1) => f(s, a + p0, b0, h + q0, a + p1, b1, h + q1, mat);
    bar(-k, R - t, k, R); bar(-k, -R, k, t - R); bar(R - t, -k, R, k); bar(-R, -k, t - R, k);
    for (const x of SIDES) for (const y of SIDES) for (let j = 0; j < 2; j++) { const u0 = k + d * j, u1 = u0 + d, top = R - d * (j + 0.5), low = Math.max(k, top - t - d / 2); bar(x > 0 ? u0 : -u1, y > 0 ? low : -top, x > 0 ? u1 : -u0, y > 0 ? top : -low); }
  }
  // A slide laid from pieces: {l length, g steepness, or fix = exact fall, then gap to fly and hop to drop, w width, c sideways center}.
  // Lengths and steepness scale so it starts and lands exactly where it should. Returns the pieces laid.
  function course(s, P, wide = 9) {
    let L = 0, f = 0, e = 0; for (const p of P) { L += p.l + (p.gap || 0); e += (p.hop || 0) + (p.fix || 0); }
    const k = s.gap / L, q = Math.min(1, s.drop * 0.55 / Math.max(e, 0.01)); for (const p of P) f += p.fix === undefined ? p.l * k * p.g : 0;
    const z = (s.drop - e * q) / f, out = []; let a = 0, h = 0;
    P.forEach((p, m) => { const w = p.w || wide, c = p.c || 0, a1 = m === P.length - 1 ? s.gap : a + p.l * k, h1 = m === P.length - 1 ? -s.drop : h - (p.fix === undefined ? p.l * k * p.g * z : p.fix * q); s.ramp('a', a, h, a1, h1, c - w / 2, c + w / 2, p.m || 'slide'); out.push({ a0: a, h0: h, a1, h1, w, c, p }); a = a1 + (p.gap || 0) * k; h = h1 - (p.hop || 0) * q; });
    s.y = t => { const x = t * s.gap; for (let m = 0; m < out.length; m++) { const o = out[m]; if (x <= o.a1 || m === out.length - 1) { if (x >= o.a0 || !m) return mix(o.h0, o.h1, clamp((x - o.a0) / (o.a1 - o.a0), 0, 1)); const b = out[m - 1]; return mix(b.h1, o.h0, (x - b.a1) / (o.a0 - b.a1 || 1)); } } return -s.drop; };
    return out;
  }
  // How far to drop across a gap so that even a slow rider clears it: depth = how far down the slide we are
  const fall = (gap, depth) => 0.4 * gap + 18 * (gap / (0.8 * Math.sqrt(50 * depth + 90))) ** 2 + 1;

  // ================= slides =================
  // A trough with low risers you can carve up and down
  A('slide', 'Half-pipe', { tags: ['flow', 'easy'] }, s => {
    const G = s.gap, n = 12, w = s.pick([4, 5, 6]), tiers = s.int(1, 2), lone = s.pick([0, 0, 0, 1, -1]), skin = s.pick(['body', 'stone', 'alt', 'wood']), lip = s.pick([0.5, 1.5, 3]), arch = s.chance(0.55) ? s.int(2, 5) : 0, hoops = s.int(0, 2);
    s.path({ n, wide: () => w, run: s.num(0.22, 0.4) });
    for (const d of SIDES) {
      if (lone === d) { curb(s, d * (w / 2), d * (w / 2 + 1), -1.2, 5, 9, skin); continue; }
      for (let q = 0; q < tiers; q++) each(n, (m, u, v) => s.ramp('a', G * u, s.y(u) + 0.55 * (q + 1), G * v, s.y(v) + 0.55 * (q + 1), d * (w / 2 + q * 1.3), d * (w / 2 + q * 1.3 + 1.3), 'slide'));
      curb(s, d * (w / 2 + tiers * 1.3), d * Math.min(6.6, w / 2 + tiers * 1.3 + s.num(1, 2.5)), lip, 2, 9, skin);
    }
    each(arch, (m, u, v, t) => { const a = G * t, y = s.y(t); for (const d of SIDES) box(s, a - 1, d * 5.8, y - 4, a + 1, d * 7, y + 11, 'trim'); box(s, a - 1, -7, y + 11, a + 1, 7, y + 12.5, 'trim'); });
    each(hoops, (m, u, v, t) => s.hoop(G * (0.2 + t * 0.7), 0, s.y(0.2 + t * 0.7) + 2.4, 'a', 3));
  });
  // Swinging turns with tall banks on the outside of each one
  A('slide', 'Bobsled', { tags: ['flow'] }, s => {
    const G = s.gap, turns = s.int(2, 5), w = s.num(6, 7.6), amp = Math.min(w / 2 - 1.2, 5.6 - w / 2), q = s.pick([0, PI]), up = s.int(2, 7), bank = s.pick(['accent', 'alt', 'body', 'white', 'stone']), legs = s.pick(['down', 'none', 'side']), shift = t => Math.sin(t * turns * PI + q) * amp * Math.min(1, t * 6, (1 - t) * 6);
    s.path({ n: 24, wide: () => w, shift });
    each(turns, (k, u, v, tm) => {
      const d = Math.sign(shift(tm)) || 1, inner = amp + w / 2 + 0.05, a = G * tm, y = s.y(tm), r = 0.42 / turns;
      curb(s, d * inner, d * (inner + 1.2), up, 3, 4, bank, clamp(tm - r, 0, 1), clamp(tm + r, 0, 1)); curb(s, d * (inner + 1.2), d * Math.min(7, inner + 2.2), up * 0.5 - 1, 5, 2, 'trim', clamp(tm - r * 0.6, 0, 1), clamp(tm + r * 0.6, 0, 1));
      if (legs === 'down') box(s, a - 1.5, shift(tm) - 1.5, s.bottom, a + 1.5, shift(tm) + 1.5, y - 2, 'body');
      if (legs === 'side') { box(s, a - 1.5, -d * (w / 2 - amp + 0.3), y - 14, a + 1.5, -d * 6.5, y + 9 + (k % 2) * 3, 'body'); bit(s, a - 1, -d * 6.4, y + 5, a + 1, d * (inner + 0.6), y + 6, 'trim'); }
    });
  });
  // Straight through the inside of a hill, a pipe, or ice
  A('slide', 'Rock bore', { tags: ['indoor', 'flow'] }, s => {
    const G = s.gap, kind = s.int(0, 2), w = s.pick([6, 7, 8]), n = s.int(7, 9), t0 = s.pick([0.05, 0.05, 0.28]), t1 = s.pick([0.78, 0.9, 1]), roof = t0 > 0.1 ? 11 : s.num(5, 6.5), skin = [['body', 'body', 'stone'], ['trim', 'trim', 'alt'], ['glass', 'white', 'glass']][kind];
    s.path({ n: 18, wide: () => w, run: s.num(0.2, 0.35) });
    each(n, (m, u, v, t) => {
      const p = mix(t0, t1, u), q = mix(t0, t1, v), x = s.y(p), y = s.y(q), a0 = G * p, a1 = G * q, peak = kind === 1 ? 0 : Math.sin(t * PI) * 10, sky = m % 3 === 1 && s.chance(0.6);
      for (const d of SIDES) { box(s, a0, d * w / 2, y - s.num(3, kind === 1 ? 4 : 11), a1, d * (kind === 1 ? (m % 2 ? 6 : 5.2) : s.num(w / 2 + 1.6, 7)), x + roof + 1 + s.num(0, 2 + peak), s.pick(skin)); bit(s, a0 + 1, d * (w / 2 - 0.2), x - 1, a0 + 1.8, d * (w / 2), x + 2.5, 'glow'); }
      s.ramp('a', a0, x + roof + 1, a1, y + roof + 1, -w / 2, w / 2, sky ? 'glass' : skin[0], RAIL);
      if (!sky) box(s, a0, -w / 2, x + roof + 0.5, a1, w / 2, x + roof + 2 + s.num(0, 1 + peak), s.pick(skin));
    });
  });
  // Terraces with water off every edge: slide, hop, slide, hop
  A('slide', 'Step falls', { tags: ['flow', 'air'] }, s => {
    const K = s.int(3, 6), w = s.pick([6, 7, 9]), hop = Math.min(s.num(2.4, 5), s.drop * 0.5 / K), deep = s.int(4, 12), skin = s.pick(['body', 'stone', 'top']), sideOf = s.pick([0, 0, 1, -1]), P = []; for (let m = 0; m < K; m++) P.push({ l: s.num(0.8, 1.2), g: m === K - 1 ? 0.35 : s.num(0.8, 1.2), hop: m < K - 1 ? hop : 0, c: K > 3 && m && m < K - 1 ? s.pick([-1, 0, 1]) : 0 });
    course(s, P, w).forEach((o, m) => {
      for (const d of SIDES) { if (sideOf === d) continue; const b = o.c + d * w / 2, e = d * s.num(6.4, 7); box(s, o.a0, b, o.h1 - deep, o.a1, e, Math.max(o.h0 - 0.4, o.h1 + 1), skin); if (m < K - 1) { bit(s, o.a1 - 0.2, b + d * 0.4, o.h1 - hop - 3, o.a1 + 0.9, e - d * 0.3, o.h0 - 0.1, 'glass'); bit(s, o.a1 - 3, b + d * 0.4, o.h0 - 0.5, o.a1, e - d * 0.3, o.h0 - 0.1, 'glass'); } else if (s.chance(0.6)) s.tree(o.a0 + 5, d * 5.8, o.h0 - 0.4, 0.8); }
      box(s, o.a0 + 1, o.c - w / 2, o.h1 - deep - 2, o.a1, o.c + w / 2, o.h1 - 1.3, 'body');
      if (m < K - 1) bit(s, o.a1 - 0.1, o.c - w / 2, o.h1 - hop - 1, o.a1 + 0.4, o.c + w / 2, o.h1 - 0.3, 'white');
    });
  });
  // Under a cliff, with streams leaping over your head
  A('slide', 'Cataract', { tags: ['flow'] }, s => {
    const G = s.gap, d = s.pick(SIDES), n = s.int(6, 9), falls = s.int(3, 5), rock = s.pick(['body', 'stone', 'top']), ledges = s.int(2, 5), crown = s.pick(['trees', 'flat', 'blocks']);
    s.path({ n: 18, wide: () => 7, shift: () => -d * 1.4 }); const T = [];
    each(n, (m, u, v) => { const x = s.y(u), y = s.y(v), up = m === 0 ? 5 : s.num(7, 24), top = Math.min(15, x + up); T.push(top); box(s, G * u, d * 2.4, y - s.num(4, 12), G * v, d * s.num(5.5, 7), top, m % 3 ? rock : 'body'); if (crown === 'trees' && s.chance(0.5) && top < 10) s.tree(G * (u + v) / 2, d * 4.4, top, 0.8); if (crown === 'blocks') box(s, G * u + 1, d * 3.4, top, G * v - 2, d * 5.2, top + s.num(1, 5), 'alt'); });
    each(falls, (m, u, v, t) => {
      const q = clamp(Math.floor((0.12 + t * 0.85) * n), 0, n - 1), a = G * (q + s.num(0.25, 0.6)) / n, y = s.y(a / G), r = s.num(0.8, 1.8), top = T[q], over = s.chance(0.6) && top > y + 11;
      if (over) { bit(s, a - r, d * 2.4, y + 10, a + r, -d * 1.5, y + 11.2, 'glass'); bit(s, a - r, -d * 1.5, y + 8, a + r, -d * 4.5, y + 10.2, 'glass'); bit(s, a - r, -d * 5.2, y - 12, a + r, -d * 6.2, y + 8.6, 'glass'); bit(s, a - r - 0.3, d * 2.2, y + 9, a + r + 0.3, d * 3, y + 12, 'white'); }
      else { bit(s, a - r, d * 2.1, y - 1, a + r, d * 2.6, top + 0.3, 'glass'); bit(s, a - r - 0.5, d * 1.5, y - 0.5, a + r + 0.5, d * 2.5, y + 1, 'white'); }
    });
    each(ledges, (m, u, v, t) => { const a = G * t, y = s.y(t); box(s, a - 2, d * 0.9, y + 11, a + 3, d * 2.5, y + 12, 'leaf'); bit(s, a - 1, d * 1, y + 9.5, a + 1, d * 2, y + 11, 'leaf'); });
  });
  // Between big turning things: water wheels, cogs, or fairground wheels
  A('slide', 'Mill race', { tags: ['flow', 'tall'] }, s => {
    const G = s.gap, K = s.int(2, 4), kind = s.int(0, 2), pair = s.chance(0.4), w = s.pick([7, 8]), mat = [['wood', 'trim'], ['alt', 'trim'], ['white', 'accent']][kind]; let d = s.pick(SIDES);
    s.path({ n: 16, wide: () => w });
    each(pair ? Math.min(3, K) : K, (m, u, v, t) => {
      const a = G * mix(0.14, 0.86, t), y = s.y(a / G); d = -d; const lift = kind === 2 ? 7 : s.num(-3, 5), R = Math.min(s.num(8, 15), a, G - a, s.top - y - lift - 1.5);
      if (R < 5) return; for (const e of pair ? SIDES : [d]) {
        const b0 = e * 5, b1 = e * 6.6, h = y + lift; wheel(s, a, h, R, b0, b1, kind === 1 ? 3 : 1.6, mat[0], !pair || e > 0);
        bit(s, a - R + 1, e * 5.4, h - 0.6, a + R - 1, e * 6.2, h + 0.6, mat[1]); bit(s, a - 0.6, e * 5.4, h - R + 1, a + 0.6, e * 6.2, h + R - 1, mat[1]); box(s, a - 1.6, e * 4.6, h - 1.6, a + 1.6, e * 7, h + 1.6, mat[1]);
        for (let q = 0; q < 8; q++) { const x = a + Math.cos(q * PI / 4) * (R + 0.4), z = h + Math.sin(q * PI / 4) * (R + 0.4), r = [0.7, 1.2, 1.4][kind]; if (kind === 2) bit(s, x - r, e * 4.7, z - 2.6, x + r, e * 6.9, z - 0.2, q % 2 ? 'accent' : 'alt'); else bit(s, x - r, e * 4.8, z - r, x + r, e * 6.8, z + r, mat[kind]); }
        box(s, a - 1, e * 5.2, Math.max(s.bottom, y - 22), a + 1, e * 6.4, h - 1.6, 'trim', RAIL);
      }
    });
  });
  // Twin rails on tall trestles, with camelbacks
  A('slide', 'Coaster', { tags: ['flow', 'air'] }, s => {
    const G = s.gap, D = s.drop, K = s.int(1, 4), amp = Math.min(s.num(2, 5), D * 0.1) / Math.sqrt(K), wood = s.pick(['wood', 'white', 'trim', 'accent']), style = s.int(0, 2), n = 22, base = s.y, r = s.num(1.6, 2.4);
    const Y = t => base(t) + (t > 0.3 && t < 0.94 ? amp * (1 - Math.cos((t - 0.3) / 0.64 * PI * 2 * K)) / 2 * (1.5 - t) : 0); s.y = Y;
    for (const d of SIDES) each(n, (m, u, v) => s.ramp('a', G * u, Y(u), G * v, Y(v), d * 0.25, d * (0.25 + r), 'slide'));
    each(n, (m, u, v, t) => bit(s, G * t - 0.4, -r - 1, Math.min(Y(u), Y(v)) - 1.7, G * t + 0.4, r + 1, Math.min(Y(u), Y(v)) - 0.9, wood));
    each(s.int(6, 9), (m, u, v, t) => {
      const a = G * t, y = Y(t) - 1.4, low = s.bottom;
      if (style === 1) { box(s, a - 1, -1, low, a + 1, 1, y, wood, RAIL); bit(s, a - 1, -5, y - 1.5, a + 1, 5, y - 0.3, wood); return; }
      for (const d of SIDES) { const b = style ? 3 : 3.4; box(s, a - 0.6, d * b, (y + low) / 2, a + 0.6, d * (b + 1.2), y, wood, RAIL); box(s, a - 0.6, d * (style ? b : b + 2), low, a + 0.6, d * (style ? b + 1.2 : b + 3.2), (y + low) / 2 + 1, wood, RAIL); }
      bit(s, a - 0.5, -5, (y + low) / 2 - 0.5, a + 0.5, 5, (y + low) / 2 + 0.7, wood); bit(s, a - 0.5, -4, y - 1.5, a + 0.5, 4, y - 0.4, wood); bit(s, a - 0.5, -6, mix(low, y, 0.22), a + 0.5, 6, mix(low, y, 0.22) + 1, wood);
    });
    if (s.chance(0.6)) { for (const d of SIDES) for (const a of [0.6, 9]) box(s, a, d * 5, -1, a + 1, d * 6, 8, wood, RAIL); box(s, 0, -6.5, 8, 11, 6.5, 9, 'accent'); box(s, 2, -4, 9, 9, 4, 10.5, 'alt'); }
  });
  // Down the in-run, off the table, and a long quiet flight to the landing hill
  A('slide', 'Ski jump', { tags: ['air', 'flow'] }, s => {
    const gap = clamp(s.drop * s.num(0.2, 0.3), 5, 13), w = s.pick([6, 7, 8]), rise = s.num(1.8, 3), tower = s.int(0, 2), stands = s.chance(0.6);
    const C = course(s, [{ l: 8, g: 0.6 }, { l: s.num(16, 22), g: 1.5 }, { l: 6, g: 0.5 }, { l: 4, fix: 0 }, { l: 4, fix: -rise * 0.35 }, { l: 4.5, fix: -rise * 0.65, gap, hop: s.num(3, 4.5) }, { l: 14, g: 1.2, w: 11 }, { l: 8, g: 0.6, w: 11 }, { l: 8, g: 0.15, w: 11 }], w);
    const lip = C[5], hill = C[6]; box(s, C[3].a0, -w / 2 - 0.5, C[3].h0 - 7, lip.a1 - 0.5, w / 2 + 0.5, C[3].h0 - 1.2, 'body'); box(s, lip.a1 - 5, -2.5, s.bottom, lip.a1 - 1, 2.5, C[3].h0 - 7, 'body');
    box(s, hill.a0 + 1.5, -5, hill.h1 - 9, hill.a1, 5, hill.h1 - 1.3, 'body'); box(s, hill.a1, -5, -s.drop - 5, s.gap, 5, -s.drop - 1.3, 'body');
    if (tower === 0) for (const d of SIDES) { box(s, 3, d * (w / 2 + 0.2), s.bottom, 5, d * (w / 2 + 2), 10, 'trim'); box(s, C[1].a1 - 3, d * (w / 2 + 0.2), s.bottom, C[1].a1 - 1, d * (w / 2 + 1.6), C[1].h1 + 3, 'trim'); }
    if (tower === 1) { box(s, 6, -2, s.bottom, 10, 2, s.y(10 / s.gap) - 1.5, 'body'); curb(s, -w / 2 - 0.8, -w / 2, 1, 1.5, 6, 'white', 0, lip.a1 / s.gap); curb(s, w / 2, w / 2 + 0.8, 1, 1.5, 6, 'white', 0, lip.a1 / s.gap); }
    if (tower === 2) each(3, (m, u, v, t) => { const a = C[1].a1 * mix(0.2, 0.95, t), y = s.y(a / s.gap); for (const d of SIDES) box(s, a - 0.8, d * 5, y - 12, a + 0.8, d * 6.4, y + 11, 'accent'); box(s, a - 0.8, -6.4, y + 11, a + 0.8, 6.4, y + 12, 'accent'); });
    if (stands) for (const d of SIDES) each(3, m => { bit(s, hill.a0 + 2 + m * 5, d * 5.8, hill.h0 - 6 - m * 4, hill.a0 + 6.5 + m * 5, d * 7, hill.h0 - 1 - m * 3.5, m % 2 ? 'accent' : 'alt'); });
    each(s.int(0, 2), m => s.hoop((lip.a1 + hill.a0) / 2 + m * 6, 0, lip.h1 + 3 - m * 2.5, 'a', 3.8));
  });
  // Riding the back of something enormous
  A('slide', 'Serpent back', { tags: ['flow', 'air'] }, s => {
    const G = s.gap, K = s.int(2, 4), amp = Math.min(s.num(1.4, 2.8), s.drop * 0.055), w = s.pick([5, 6, 7]), skin = s.pick(['leaf', 'body', 'accent', 'alt']), fin = s.int(0, 2), head = s.pick(['low', 'low', 'high', 'none']), thick = s.num(3, 6), base = s.y, loops = s.int(0, 2);
    s.path({ n: 26, wide: () => w, y: t => base(t) + amp * Math.sin(clamp((t - 0.2) / 0.74, 0, 1) * PI * 2 * K) * Math.min(1, (1 - t) * 4) });
    each(13, (m, u, v) => { const y = Math.min(s.y(u), s.y(v), s.y((u + v) / 2)), f = 1 - Math.abs(u - 0.5) * 0.7; box(s, G * u, -w / 2 - 1, y - 1.3 - thick * f, G * v, w / 2 + 1, y - 1.2, m % 2 ? skin : 'trim'); for (const d of SIDES) if (fin < 2 && m && m < 12 && (fin || m % 2)) bit(s, G * u + 1, d * (w / 2 + 0.4), y - 1, G * v - 1, d * (w / 2 + 1.2), Math.max(s.y(u), s.y(v)) + (fin ? 0.8 : 3.5), fin ? 'white' : 'accent'); });
    if (fin === 2) each(8, (m, u, v, t) => { for (const d of SIDES) { const a = G * mix(0.1, 0.9, t), y = s.y(a / G); box(s, a - 1.2, d * (w / 2 + 1), y - 3, a + 1.2, d * 7, y - 1.8, 'accent'); bit(s, a - 0.8, d * 6.2, y - 6, a + 0.8, d * 7, y - 3, 'white'); } });
    each(loops, (m, u, v, t) => { const a = G * mix(0.35, 0.8, t), y = s.y(a / G), R = Math.min(9, a, G - a); for (const d of SIDES) box(s, a - 2, d * 5, y - 10, a + 2, d * 7, y + 11, skin); box(s, a - 2, -7, y + 11, a + 2, 7, y + 13.5, skin); bit(s, a - 1, -2, y + 13.5, a + 1, 2, y + 15.5, 'accent'); });
    if (head !== 'none') { const a = head === 'low' ? G - 11 : 2, y = head === 'low' ? -s.drop : 0; for (const d of SIDES) { box(s, a, d * 4.6, y - 5, a + 8, d * 7, y + 6, skin); box(s, a + 2, d * 4.6, y + 6, a + 6, d * 7, y + 9, 'white'); bit(s, a + 3, d * 4.4, y + 6.8, a + 4.6, d * 7.1, y + 8.4, 'dark'); bit(s, a + 8, d * 5, y + 0.5, a + 10.5, d * 6.6, y + 3, 'white'); } if (head === 'low') { box(s, a - 1, -7, y + 10.5, a + 6, 7, y + 13, skin); for (const d of SIDES) box(s, a - 1, d * 4.6, y + 9, a + 6, d * 7, y + 10.5, skin); } }
  });
  // Flat shelves with boost strips, steep faces between them
  A('slide', 'Boost shelves', { tags: ['boost', 'flow', 'air'] }, s => {
    const K = s.int(2, 3), w = s.pick([7, 8, 10]), pow = s.int(28, 38), skin = s.pick(['body', 'trim', 'stone']), towers = s.int(0, 2), P = [{ l: 3, g: 0.4 }]; for (let m = 0; m < K; m++) P.push({ l: s.num(9, 13), g: 1.3 }, { l: s.num(6, 8), fix: 0, w: Math.min(14, w + 3) }); P.push({ l: 9, g: 0.9 }, { l: 8, g: 0.3 });
    course(s, P, w).forEach((o, m) => {
      if (o.p.fix !== 0) return; s.boost(o.a0 + 1, -w / 2 + 1, o.a1 - 0.5, w / 2 - 1, o.h0, [1, 0], pow); const hw = o.w / 2; box(s, o.a0, -hw, o.h0 - s.int(4, 10), o.a1 - 0.6, hw, o.h0 - 1.1, skin);
      for (const d of SIDES) { if (towers === 0 || (towers === 1 && d * (m % 4 - 2 || 1) < 0)) box(s, o.a0 + 1, d * (hw - 0.8), o.h0 - 1, o.a0 + 4, d * hw, o.h0 + s.int(3, 12), 'accent'); bit(s, o.a0 - 0.2, d * (hw - 1.4), o.h0 - 0.2, o.a1, d * (hw - 0.8), o.h0 + 0.5, 'glow'); }
      box(s, o.a0 + 1, -2, s.bottom, o.a0 + 4, 2, o.h0 - 4, 'trim');
      if (towers === 2) { const y = o.h0; for (const d of SIDES) box(s, o.a1 - 2, d * 5.4, y - 6, o.a1 - 0.7, d * 7, y + 10.5, 'alt'); box(s, o.a1 - 2, -7, y + 10.5, o.a1 - 0.7, 7, y + 12.5, 'alt'); }
    });
  });
  // The lane breathes in and out, with a gate at every pinch
  A('slide', 'Hourglass', { tags: ['flow', 'hard'] }, s => {
    const G = s.gap, K = s.int(2, 5), shape = s.int(0, 2), thin = 5 - s.hard * 2, fat = s.num(9, 12), gate = s.int(0, 3), f = t => { const x = (1 - Math.cos(t * K * PI * 2)) / 2; return shape === 0 ? x : shape === 1 ? (x > 0.5 ? 1 : 0) : 1 - Math.abs(((t * K) % 1) * 2 - 1); }; // 1 = pinched
    s.path({ n: 26, wide: t => mix(fat, thin, f(t)), run: s.num(0.24, 0.36) });
    each(K, (m, u, v, t) => {
      const a = G * t, y = s.y(t), up = s.num(5, 13);
      if (gate === 0) { for (const d of SIDES) { box(s, a - 1.5, d * 4.6, s.bottom, a + 1.5, d * 7, y + up, 'body'); box(s, a - 2, d * 4.4, y + up, a + 2, d * 7, y + up + 1, 'accent'); } }
      if (gate === 1) { for (const d of SIDES) for (let q = 0; q < 3; q++) box(s, a - 4 + q, d * (4.6 + q * 0.8), y - 4 - q * 3, a + 4 - q, d * (5.4 + q * 0.8), y + 2 + q * 4, q === 1 ? 'alt' : 'body'); }
      if (gate === 2) { const d = m % 2 ? 1 : -1; box(s, a - 2, d * 4.6, y - 10, a + 2, d * 7, y + 12, 'stone'); box(s, a - 1, -d * 5, y + 10.5, a + 1, d * 4.6, y + 12, 'stone'); box(s, a - 1, -d * 5, y + 8, a + 1, -d * 6.5, y + 12, 'glow'); }
      if (gate === 3) { box(s, a - 3, -1.2, s.bottom, a + 3, 1.2, y - 3.5, 'body'); for (const d of SIDES) box(s, a - 1, d * (thin / 2 + 0.4), y - 5, a + 1, d * 7, y - 2, 'body'); }
    });
  });
  // The middle dives under while the shoulders stay high
  A('slide', 'Undertow', { tags: ['flow', 'air'] }, s => {
    const G = s.gap, base = s.y, t0 = s.num(0.2, 0.3), t1 = s.num(0.72, 0.8), dip = Math.min(s.num(4, 8), s.drop * 0.16), rise = s.num(1, 3), hi = s.pick([[-1, 1], [-1, 1], [1], [-1]]), bump = t => t < t0 || t > t1 ? 0 : Math.sin((t - t0) / (t1 - t0) * PI) ** 2, low = t => base(t) - dip * bump(t), up = t => base(t) + rise * bump(t), skin = s.pick(['body', 'stone', 'trim']), arch = s.int(0, 3), hoops = s.int(0, 3);
    s.path({ n: 24, wide: () => 5.6, y: low });
    for (const d of hi) { const ts = [0]; each(12, (m, u, v) => s.ramp('a', G * u, up(u), G * v, up(v), d * 3.1, d * 6.7, 'slide')); each(7, (m, u, v) => { const p = mix(t0, t1, u), q = mix(t0, t1, v); box(s, G * p, d * 3.1, low(q) - 2, G * q, d * 4.3, Math.min(up(p), up(q)) - 1.2, skin); }); s.hoop(G * (t0 + t1) / 2, d * 4.9, up((t0 + t1) / 2) + 2.4, 'a', 1.9); }
    for (const [p, q] of [[0, t0], [t1, 1]]) each(3, (m, u, v) => { const x = mix(p, q, u), y = mix(p, q, v); for (const d of hi) s.ramp('a', G * x, base(x) - 0.02, G * y, base(y) - 0.02, d * 2.8, d * 3.1, 'slide'); });
    each(arch, (m, u, v, t) => { const q = mix(t0, t1, t), a = G * q, y = up(q); for (const d of SIDES) box(s, a - 0.8, d * 6.7, y - 10, a + 0.8, d * 7, y + 9, 'accent'); box(s, a - 0.8, -7, y + 9, a + 0.8, 7, y + 10.5, 'accent'); });
    each(hoops, (m, u, v, t) => { const q = mix(t0 + 0.14, t1, t); s.hoop(G * q, 0, low(q) + 2.6, 'a', 2.4); });
  });
  // In through one wall of a building and out of the other
  A('slide', 'Straight through', { tags: ['indoor', 'tall'] }, s => {
    const G = s.gap, kind = s.int(0, 3), K = s.int(2, 4), t0 = s.num(0.24, 0.36), t1 = t0 + s.num(0.3, 0.44), mat = [['alt', 'trim'], ['stone', 'body'], ['body', 'accent'], ['glass', 'white']][kind], crown = s.int(0, 2), deep = s.pick([14, 60]);
    s.path({ n: 18, wide: () => 8.4 }); const tall = s.y(t0) + s.num(15, 26);
    each(K, (m, u, v) => {
      const p = mix(t0, t1, u), q = mix(t0, t1, v), a0 = G * p, a1 = G * q, x = s.y(p), y = s.y(q), top = Math.min(s.top - 2.5, tall - (kind === 1 ? s.num(0, 9) : crown === 1 ? m * 4 : 0));
      for (const d of SIDES) box(s, a0, d * 4.4, y - deep, a1, d * (6.9 - (m % 2) * 0.4), top, mat[0]);
      box(s, a0 + 0.1, -4.4, x + 10.8, a1 - 0.1, 4.4, top - 0.5, mat[0]); box(s, a0 + 0.1, -4.4, y - deep, a1 - 0.1, 4.4, y - 1.3, mat[1]);
      for (const d of SIDES) { bit(s, a0 + 0.5, d * 4.2, x + 9.6, a1 - 0.5, d * 4.4, x + 10.4, 'glow'); if (s.chance(0.6)) box(s, a0 + 1, d * 3.4, y + 11.4 > x + 6 ? x + 6 : y + 7, a0 + 3.5, d * 4.4, x + 7, mat[1]); }
      if (kind === 0 || kind === 3) for (const d of SIDES) each(2, q2 => bit(s, a0 + 0.3, d * 6.6, top - 4 - q2 * 5, a1 - 0.3, d * 7, top - 3 - q2 * 5, mat[1]));
      if (kind === 1) for (const d of SIDES) for (let z = a0; z < a1 - 1.5; z += 3.5) box(s, z, d * 5, top, z + 1.7, d * 6.4, top + 1.6, mat[0]);
      if (kind === 2) box(s, a0 + 0.5, -7, top - 0.4, a1 + 1, 7, top + 0.8, mat[1]);
    });
    const a = G * t0, y = s.y(t0); for (const d of SIDES) box(s, a - 0.8, d * 4.2, y - 2, a, d * 5, y + 11.6, 'accent'); box(s, a - 0.8, -4.2, y + 10.8, a, 4.2, y + 11.6, 'accent');
  });
  // A march of gates
  A('slide', 'Gate march', { tags: ['flow', 'easy'] }, s => {
    const G = s.gap, n = s.int(4, 9), kind = s.int(0, 4), w = s.pick([6, 7, 8]), p = w / 2 + s.num(0.5, 1.2), m1 = s.pick(['accent', 'accent', 'wood', 'white', 'dark', 'alt']), swell = s.pick([0, 0, 1]), below = s.pick([3, 3, 40]);
    s.path({ n: 16, wide: () => w });
    each(n, (q, u, v, t) => {
      const a = G * mix(0.05, 0.95, t), y = s.y(a / G), tall = 10 + (swell ? Math.sin(t * PI) * 5 : 0), d = q % 2 ? 1 : -1;
      if (kind === 3) { box(s, a - 1, d * p, y - below, a + 1, d * (p + 1.8), y + tall, m1); box(s, a - 1, d * (p + 1.8), y + tall, a + 1, -d * 2, y + tall + 1.6, m1); bit(s, a - 0.8, -d * 0.4, y + tall - 2.5, a + 0.8, -d * 2, y + tall, 'glow'); return; }
      for (const e of SIDES) box(s, a - 0.8, e * p, y - below, a + 0.8, e * (p + 1.5), y + tall + (kind === 1 ? s.int(-6, 4) : 0), m1);
      if (kind === 0) { box(s, a - 1.1, -7, y + tall, a + 1.1, 7, y + tall + 1.4, m1); bit(s, a - 0.6, -p, y + tall - 2.4, a + 0.6, p, y + tall - 1.4, m1); bit(s, a - 1.3, -6.6, y + tall + 1.4, a + 1.3, 6.6, y + tall + 2, 'dark'); }
      if (kind === 2) { box(s, a - 1.4, -p - 1.5, y + tall, a + 1.4, p + 1.5, y + tall + 1.5, m1); box(s, a - 1.4, -p, y + tall + 1.5, a + 1.4, p, y + tall + 3, 'alt'); box(s, a - 1.4, -p * 0.5, y + tall + 3, a + 1.4, p * 0.5, y + tall + 4.5, m1); }
      if (kind === 4) { box(s, a - 0.8, -p, y + tall - 1.5, a + 0.8, p, y + tall, m1); for (const e of SIDES) bit(s, a - 0.3, e * 0.8, y + tall - 6, a + 0.3, e * (p - 0.6), y + tall - 1.5, q % 2 ? 'alt' : 'leaf'); }
    });
  });
  // Loose slabs falling away from each other
  A('slide', 'Slab cascade', { tags: ['gap', 'air', 'flow'] }, s => {
    const K = s.int(4, 7), g0 = s.num(1.6, 2.4) + s.hard * 0.6, w = s.pick([7, 8, 9]), keel = s.int(0, 2), P = [], sw = s.pick([0, 1, -1]); for (let m = 0; m < K; m++) { const c = sw * (m % 2 ? 1 : -1) * (m && m < K - 1 ? 0.9 : 0), last = m === K - 1, gap = last ? 0 : g0 * (0.7 + m * 0.12); P.push({ l: 7, g: m ? 1.25 : 0.9, c }, { l: last ? 6 : 3, g: last ? 0.2 : 0.4, c, gap, hop: last ? 0 : fall(gap, s.drop * (m + 0.6) / K * 0.8) }); }
    const C = course(s, P, w);
    for (let m = 0; m < K; m++) { const x = C[m * 2], y = C[m * 2 + 1], c = x.c, d = s.pick(SIDES);
      if (keel === 0) { box(s, x.a0 + 1, c - w / 2 + 0.5, y.h1 - s.num(3, 5), y.a1 - 0.6, c + w / 2 - 0.5, y.h1 - 1.1, 'body'); box(s, x.a0 + 3, c - w / 2 + 2, y.h1 - s.num(6, 11), y.a1 - 2, c + w / 2 - 2, y.h1 - 3, 'body'); }
      if (keel === 1) box(s, (x.a0 + y.a1) / 2 - 1.5, c - 1.5, s.bottom, (x.a0 + y.a1) / 2 + 1.5, c + 1.5, y.h1 - 1.1, 'stone');
      if (keel === 2) for (const e of SIDES) box(s, x.a0 + 0.5, c + e * (w / 2), y.h1 - 2.5, y.a1 - 0.5, clamp(c + e * (w / 2 + 1.4), -7, 7), x.h0 - 1, m % 2 ? 'alt' : 'accent');
      if (s.chance(0.5)) box(s, x.a0 + 1, d * 5.4, y.h1 - s.num(5, 9), x.a0 + s.num(4, 7), d * 7, x.h0 + s.num(-1, 6), 'alt'); }
  });
  // The bottom of a deep crack
  A('slide', 'Slot canyon', { tags: ['flow', 'tall'] }, s => {
    const G = s.gap, n = s.int(6, 9), w = s.pick([8, 8.6]), rim = s.num(8, 18), rough = s.num(1, 6), cross = s.int(1, 4), a = s.pick(['body', 'stone', 'top']), lone = s.pick([0, 0, 1, -1]);
    s.path({ n: 18, wide: () => w }); const lv = 2;
    for (const d of SIDES) each(n, (m, u, v, t) => {
      const x = s.y(u), y = s.y(v), up = (lone === d ? 0.3 : 1) * rim + s.num(-rough, rough), b = s.num(w / 2 + 0.1, w / 2 + 0.8), top = Math.min(15.5, x + Math.max(1, up));
      box(s, G * u, d * b, y - s.num(5, 12), G * v, d * 7, top, m % 3 === 1 ? 'body' : a); if (s.chance(0.5)) box(s, G * u + 1, d * (b + 0.4), top, G * v - 1, d * 6.6, top + s.int(1, 4), s.pick(['leaf', 'alt'])); if (s.chance(0.5)) bit(s, G * u + 1, d * (b - 0.3), y - 1, G * v - 2, d * (b + 0.1), y + s.num(2, 6), s.pick(['leaf', 'alt']));
    });
    each(cross, (m, u, v, t) => { const q = mix(0.15, 0.95, t), y = s.y(q), h = y + s.num(10.5, 12); box(s, G * q - s.num(1, 3), -w / 2 - 1, h, G * q + s.num(1, 3), w / 2 + 1, h + s.num(1, 3), s.pick(['wood', 'leaf', 'stone'])); });
  });
  // A wooden trough winding down between giant trees
  A('slide', 'Log flume', { tags: ['flow', 'easy'] }, s => {
    const G = s.gap, turns = s.num(1, 3), q = s.r() * 6, w = 5.4, shift = t => Math.sin(t * turns * PI + q) * 1.5 * Math.min(1, t * 6, (1 - t) * 6), n = 18, big = s.int(3, 6), autumn = s.pick(['leaf', 'leaf', 'accent', 'alt']);
    s.path({ n, wide: () => w, shift }); each(n, (m, u, v, t) => { for (const d of SIDES) s.ramp('a', G * u, s.y(u) + 0.8, G * v, s.y(v) + 0.8, clamp(shift(t), w / 2 - 7, 7 - w / 2) + d * w / 2, clamp(shift(t), w / 2 - 7, 7 - w / 2) + d * (w / 2 + 0.7), 'wood', RAIL); });
    each(7, (m, u, v, t) => { const a = G * t, y = s.y(t); bit(s, a - 0.5, shift(t) - 3.6, y - 2.2, a + 0.5, shift(t) + 3.6, y - 1.1, 'wood'); });
    each(big, (m, u, v, t) => {
      const d = m % 2 ? 1 : -1, a = G * mix(0.08, 0.95, t), y = s.y(a / G), top = Math.min(9, y + s.num(11, 18)), r = s.num(3, 5.5); box(s, a - 1, d * 4.9, s.bottom, a + 1, d * 6.9, top, 'wood', RAIL);
      box(s, a - r, -d * 1, top, a + r, d * 7, top + s.num(2, 3.5), autumn, RAIL); box(s, a - r + 1.5, d * 0.5, top + 2, a + r - 1.5, d * 6.6, top + s.num(4.5, 6), autumn, RAIL); if (s.chance(0.6)) box(s, a - 3, d * 4.4, y - 9, a + 3, d * 7, y - 7, autumn); bit(s, a - 2, d * 4, y - 3, a - 0.8, d * 6, y - 2.2, 'wood');
    });
    for (const d of SIDES) bit(s, G - 9, d * 2.9, -s.drop - 0.5, G - 1, d * 6.5, -s.drop + s.num(0.6, 2.5), 'white');
  });
  // A short lip, then nothing under you for a while
  A('slide', 'Plunge', { tags: ['air', 'hoop', 'flow'] }, s => {
    const k = s.num(0.32, 0.46), w = s.pick([7, 8, 9]), side = s.int(0, 2), hop = Math.min(s.drop * k, 24), C = course(s, [{ l: 0.14, g: 0.35 }, { l: 0.05, g: 0.1, hop }, { l: 0.3, g: 1.3, w: 10 }, { l: 0.26, g: 0.7 }, { l: 0.24, g: 0.2 }], w), a = C[1].a1, h = C[1].h1, N = s.int(2, 3);
    for (let m = 0; m < N; m++) { const t = mix(0.35, Math.sqrt(hop / 18) * 0.9, N > 1 ? m / (N - 1) : 0); s.hoop(a + 15 * t, 0, h - 18 * t * t, 'h', 4); }
    const x0 = a - 3, x1 = a + s.num(12, 18);
    if (side === 0) for (const d of SIDES) { box(s, x0, d * 5.4, C[2].h1 - 4, x1, d * 7, h + s.int(4, 12), 'body'); each(3, (m, u, v, t) => box(s, x0 + 1, d * 4.9, mix(C[2].h0, h + 3, t), x1 - 1, d * 5.6, mix(C[2].h0, h + 3, t) + 1, 'accent')); }
    if (side === 1) each(5, (m, u, v, t) => { const y = mix(C[2].h0 + 1, h - 1, t); for (const d of SIDES) box(s, x0 + 2, d * 5.6, y, x1, d * 6.6, y + 1.2, m % 2 ? 'alt' : 'accent'); box(s, x0 + 1, -6.6, y, x0 + 2.5, 6.6, y + 1.2, m % 2 ? 'alt' : 'accent'); });
    if (side === 2) for (const d of SIDES) for (const p of [x0, x1 - 3]) { box(s, p, d * 5, s.bottom, p + 2.5, d * 7, h + 6, 'stone'); box(s, p - 0.5, d * 4.8, h + 6, p + 3, d * 7, h + 7.5, 'accent'); }
    box(s, 0, -w / 2 + 0.5, h - 9, a - 1, w / 2 - 0.5, h - 1.3, 'body'); box(s, a - 6, -2.5, s.bottom, a - 2, 2.5, h - 9, 'body'); bit(s, a - 0.4, -w / 2, h - 1, a + 0.1, w / 2, h - 0.2, 'glow');
  });
  // Take-offs aimed through rings
  A('slide', 'Ring flight', { tags: ['hoop', 'air', 'gap'] }, s => {
    const K = s.int(2, 3), gp = s.num(3, 4.2), P = [{ l: 9, g: 0.8 }], mast = s.int(0, 2), w = s.pick([6, 7, 8]); for (let m = 0; m < K; m++) { const gap = gp * (0.8 + m * 0.25); P.push({ l: 8, g: 1.5 }, { l: 4, g: 0.3, gap, hop: fall(gap, s.drop * (m + 0.8) / (K + 0.7) * 0.8) }); } P.push({ l: 9, g: 1 }, { l: 9, g: 0.25 });
    course(s, P, w).forEach((o, m) => {
      if (!o.p.gap) return; const a = o.a1 + o.p.gap * 0.55, y = o.h1 + 0.8, R = s.num(3.4, 4.2); s.hoop(a, 0, y, 'a', R);
      if (mast === 0) box(s, a - 1.2, -1.2, s.bottom, a + 1.2, 1.2, y - R - 0.8, 'white'); if (mast === 1) for (const d of SIDES) { box(s, a - 1, d * 5.6, y - 14, a + 1, d * 7, y + 12, m % 2 ? 'alt' : 'body'); bit(s, a - 0.5, d * R, y - 0.5, a + 0.5, d * 5.6, y + 0.5, 'trim'); } if (mast === 2) { bit(s, a - 0.4, -0.4, y + R + 0.8, a + 0.4, 0.4, y + 11, 'trim'); box(s, a - 3, -4, y + 11, a + 3, 4, y + 13, 'leaf'); }
      box(s, o.a0 - 2, -w / 2 - 0.4, o.h1 - 4, o.a1 - 0.5, w / 2 + 0.4, o.h1 - 1.1, 'body'); for (const d of SIDES) box(s, o.a1 - 3, d * (w / 2 + 0.1), o.h1 - 1.4, o.a1, d * (w / 2 + 1.2), o.h1 + 1.5, 'accent');
    });
  });
  // Between stacks of freight, under a crane
  A('slide', 'Freight chute', { tags: ['flow'] }, s => {
    const G = s.gap, n = s.int(5, 8), w = 8.6, col = ['accent', 'alt', 'leaf', 'body', 'trim', 'white'], bias = s.pick([0, 0, 1, -1]); s.path({ n: 16, wide: () => w });
    for (const d of SIDES) each(n, (m, u, v) => { if (s.chance(0.2)) return; const a0 = G * u + 0.2, a1 = Math.min(G, a0 + G / n - s.num(0.2, 2)), y = H(Math.min(s.y(u), s.y(v))) - 1, k = clamp(s.int(1, 4) + (bias === d ? 2 : bias ? -1 : 0), 1, 6); for (let q = 0; q < k; q++) box(s, a0 + (q % 2) * 0.6, d * 4.5, y - 2 + q * 2.8, a1 - (q % 3) * 0.7, d * 7, y + 0.7 + q * 2.8, s.pick(col)); });
    each(s.int(1, 2), (m, u, v, t) => {
      const q = mix(0.2, 0.9, t), a = G * q, y = s.y(q), h = Math.min(13, y + s.num(15, 22)), L = s.num(3, 6), d = s.pick(SIDES), x = clamp(a + 1, 0, G); for (const e of SIDES) box(s, a - 1, e * 5.6, y - 8, a + 1, e * 6.8, h, 'accent'); box(s, a - 1.4, -7, h, a + 1.4, 7, h + 2, 'accent'); box(s, Math.max(0, a - L * 2), -1, h + 2, Math.min(G, a + L * 2), 1, h + 3, 'trim');
      bit(s, x - 0.2, -0.2, y + 13.4, x + 0.2, 0.2, h, 'dark'); if (h > y + 14) box(s, x - 4, -1.3, y + 10.8, x + 4, 1.3, y + 13.4, s.pick(col));
    });
  });
  // Tall arches carrying the slide down, sometimes with one missing
  A('slide', 'Viaduct run', { tags: ['ruin', 'flow'] }, s => {
    const K = s.int(4, 7), hole = s.chance(0.6) ? s.int(1, K - 2) : -1, w = s.pick([6, 7, 8]), skin = s.pick(['stone', 'body', 'white', 'wood']), legs = s.pick([99, 99, 14]), P = [];
    for (let m = 0; m < K; m++) { const last = m === K - 1; if (m === hole) P.push({ l: 6, g: 1.1 }, { l: 3, g: 0.35, gap: 6, hop: fall(6, s.drop * m / K) }); else P.push({ l: 11, g: last ? 0.3 : m ? 1.1 : 0.7 }); } const C = course(s, P, w);
    C.forEach((o, m) => {
      const cut = o.p.gap, a = o.a0; if (m) { box(s, a - 1.2, -w / 2 + 0.3, Math.max(s.bottom, o.h0 - legs), a + 1.2, w / 2 - 0.3, o.h0 - 1.8, skin); if (o.a1 - o.a0 > 6) { box(s, a - 3, -w / 2, o.h0 - 6 - 1.8, a + 3, w / 2, o.h0 - 5, skin); box(s, a - 4.4, -w / 2 + 0.1, o.h0 - 5, Math.min(a + 4.4, o.a1), w / 2 - 0.1, Math.min(o.h0, o.h1) - 1.2 > o.h0 - 5 ? Math.min(o.h0 - 1.2, Math.max(o.h1 - 1.2, o.h0 - 4)) : o.h0 - 4, skin); } }
      for (const d of SIDES) { if (cut && d > 0) continue; const n = Math.max(1, Math.round((o.a1 - o.a0) / 5)); each(n, (q, u, v) => { if (s.chance(0.2)) return; const y0 = mix(o.h0, o.h1, u), y1 = mix(o.h0, o.h1, v); box(s, mix(o.a0, o.a1, u), d * w / 2, y1 - 1.6, mix(o.a0, o.a1, v), d * (w / 2 + 0.9), y0 + 0.9, skin); }); }
    });
    each(s.int(0, 5), (m, u, v, t) => { const a = s.gap * mix(0.1, 0.95, t), d = m % 2 ? 1 : -1, y = s.y(a / s.gap); box(s, a - 0.8, d * (w / 2 + 1), y - 5, a + 0.8, d * Math.min(7, w / 2 + 2.6), y + s.num(5, 13), 'alt'); });
  });
  // Overlapping leaves (or roof tiles, or caps), each spilling onto the next
  A('slide', 'Leaf spill', { tags: ['flow', 'air'] }, s => {
    const K = s.int(4, 7), kind = s.int(0, 2), hop = Math.min(s.num(2, 3.6), s.drop * 0.45 / K), P = []; let d = s.pick(SIDES); const d0 = d; for (let m = 0; m < K; m++) { P.push({ l: 1, g: m === K - 1 ? 0.3 : 1, hop: m < K - 1 ? hop : 0, c: d * 2.4, w: 7.4 }); d = -d; }
    const C = course(s, P); C.forEach((o, m) => {
      const e = Math.sign(o.c), y = o.h1 - 1.1, mid = (o.a0 + o.a1) / 2;
      if (kind === 0) { bit(s, o.a0, e * 6.1, y - 0.6, o.a1 - 1, e * 7, Math.max(y, o.h0 - 0.6), 'leaf'); box(s, o.a0 + 1, e * 1.4, y - 2, o.a1 - 1.5, e * 3.4, y, 'leaf'); box(s, mid - 1.2, e * 4.4, s.bottom, mid + 1.2, e * 6.4, y, 'wood', RAIL); }
      if (kind === 1) { box(s, o.a0, e * 6.2, y - 4, o.a1, e * 7, o.h0 + 1, 'stone'); box(s, o.a0 + 0.5, -e * 1, y - 3, o.a1 - 0.5, e * 6, y, 'body'); box(s, mid - 1, e * 6.2, o.h0 + 1, mid + 1, e * 7, o.h0 + s.num(3, 8), 'accent'); }
      if (kind === 2) { box(s, mid - 1.5, e * 1, s.bottom, mid + 1.5, e * 4, y, 'white', RAIL); box(s, o.a0 + 1, -e * 0.8, y - 1.5, o.a1 - 1, e * 5.6, y, 'accent'); for (const q of [0.25, 0.6]) bit(s, mix(o.a0, o.a1, q), e * 6.1, y - 1, mix(o.a0, o.a1, q) + 2, e * 7, Math.max(y + 1, mix(o.h0, o.h1, q) + 0.6), 'white'); }
      bit(s, o.a1 - 0.5, o.c - 3.7, o.h1 - 0.9, o.a1 + 0.15, o.c + 3.7, o.h1 - 0.25, 'accent');
    });
  });
  // Pipes standing either side like an organ
  A('slide', 'Pipe organ', { tags: ['tall', 'flow'] }, s => {
    const G = s.gap, n = s.int(9, 14), f = s.num(0.7, 2.5) * PI, q = s.r() * 6, hi = s.num(6, 13), w = s.pick([7, 8]), sync = s.chance(0.5), wide = s.pick([0.6, 0.86, 1]), cols = s.pick([['white', 'alt'], ['accent', 'body'], ['body', 'trim'], ['alt', 'alt'], ['glass', 'white']]), foot = s.pick([4, 12, 70]);
    s.path({ n: 16, wide: () => w }); for (const d of SIDES) each(n, (m, u, v, t) => { const y = s.y(t), x = s.y(u), up = 1.5 + hi * (0.5 + 0.5 * Math.sin(t * f * 2 + q + (sync || d > 0 ? 0 : PI))), r = G / n * wide / 2, a = G * t; box(s, a - r, d * (w / 2 + 0.3), y - foot, a + r, d * Math.min(7, w / 2 + 2.4), x + up, cols[m % 2]); if (up > 5) bit(s, a - r * 0.5, d * (w / 2 + 0.1), x + up - 3, a + r * 0.5, d * (w / 2 + 0.5), x + up - 1.4, 'dark'); });
    if (s.chance(0.5)) each(3, (m, u, v, t) => s.hoop(G * mix(0.2, 0.95, t), 0, s.y(mix(0.2, 0.95, t)) + 2.6, 'a', 3));
  });
  // Down the face of a toppled skyscraper
  A('slide', 'Toppled tower', { tags: ['ruin', 'flow'] }, s => {
    const G = s.gap, D = s.drop, n = s.int(6, 8), thick = s.num(7, 13), w = s.pick([5, 6, 7]), wallUp = s.pick([0, 1.5, 4]), lost = s.int(0, 3), bent = s.num(0.5, 0.8);
    s.path({ n: 16, wide: () => w, lip: 0.05, run: s.num(0.12, 0.2) });
    each(n, (m, u, v) => { const x = s.y(u), y = s.y(v), e = m === n - 1 ? 0.6 : 1; box(s, G * u, -6.2, y - 1.2 - thick * e, G * v, 6.2, y - 1.15, 'alt'); for (const d of SIDES) { box(s, G * u + 0.4, d * (w / 2), y - 1.2, G * v - 0.4, d * 5.6, x - (m % 2) * 0.6 + wallUp * (s.chance(0.7) ? 1 : 0.3), m % 2 ? 'trim' : 'alt'); bit(s, G * v - 0.6, d * 5.5, y - thick - 2, G * v + 0.4, d * 7, y + 1, 'trim'); } });
    each(lost, (m, u, v, t) => { const q = mix(0.15, 0.85, t), d = s.pick(SIDES); box(s, G * q - 3, d * 4.6, s.y(q) + 2, G * q + 1, d * 7, s.y(q) + s.num(6, 13), s.pick(['alt', 'trim'])); });
    box(s, 0, -7, -thick, 5, -w / 2 - 0.2, 4, 'body'); box(s, 0, w / 2 + 0.2, -thick, 5, 7, s.num(1, 9), 'body'); for (const d of SIDES) bit(s, G - 7, d * 4.5, -D - 1, G - 1, d * 7, -D + s.num(1, 4), 'stone');
  });
  // A second lane on the roof of the first, for anyone who starts high
  A('slide', 'Double decker', { tags: ['flow', 'air', 'boost'] }, s => {
    const G = s.gap, d = s.pick(SIDES), up = s.num(5.5, 7), t1 = s.num(0.6, 0.8), n = 14, post = s.pick(['trim', 'white', 'accent', 'wood']), glassy = s.chance(0.4), b0 = d * -0.6, b1 = d * 6.4, base = s.y;
    s.path({ n: 18, wide: () => 9 }); const Y = t => base(t) + up * Math.min(1, t / 0.1) ; // the high lane leaves the lip level and stays up
    each(n, (m, u, v) => { const p = u * t1, q = v * t1; s.ramp('a', G * p, Y(p) + (m ? 0 : 0.3), G * q, Y(q), m < 2 ? d * 4.7 : b0, b1, 'slide'); });
    each(6, (m, u, v, t) => { const q = mix(0.12, t1, t), a = G * q; for (const b of glassy ? [6.4] : [6.4, -0.6 - 4.6]) box(s, a - 0.5, d * b, base(q) - 3, a + 0.5, d * (b + (b > 0 ? 0.6 : -0.8)), Y(q) + (b > 0 ? 2.5 : 1), post, RAIL); if (!glassy) box(s, a - 0.4, d * -5.2, Y(q) - 2 < base(q) + 4 ? base(q) + 4 : Y(q) - 2, a + 0.4, b1, Y(q) - 1.4, post, RAIL); });
    s.hoop(G * mix(t1, 1, 0.3), d * 2.6, base(mix(t1, 1, 0.3)) + up - 1, 'a', 3); each(4, (m, u, v, t) => bit(s, G * t - 2, -d * 4.6, base(t) - 1.8, G * t + 2, -d * 5.4, base(t) + 0.8, 'glow'));
  });
  // Bones of something that swam here once
  A('slide', 'Rib hall', { tags: ['ruin', 'flow', 'tall'] }, s => {
    const G = s.gap, n = s.int(6, 11), spine = s.pick(['over', 'over', 'under']), skull = s.pick(['low', 'high', 'none']), w = s.pick([6, 7]), broken = s.num(0, 0.35), bone = s.pick(['white', 'white', 'stone', 'alt']), swell = s.num(2, 5);
    s.path({ n: 18, wide: () => w }); const T = t => 9.6 + Math.sin(t * PI) * swell;
    if (spine === 'over') each(8, (m, u, v) => { const p = mix(0.04, 0.9, u), q = mix(0.04, 0.9, v); s.ramp('a', G * p, s.y(p) + T(p) + 1.6, G * q, s.y(q) + T(q) + 1.6, -1.2, 1.2, bone, RAIL); });
    each(n, (m, u, v, t) => {
      const q = mix(0.06, 0.88, t), a = G * q, y = s.y(q), h = T(q); for (const d of SIDES) {
        const cut = s.r() < broken; box(s, a - 0.8, d * 5.4, y - (spine === 'under' ? 1 : s.num(1, 4)), a + 0.8, d * 7, y + (cut ? s.num(2, 5) : h - 2), bone); if (cut) continue;
        box(s, a - 0.8, d * 4.4, y + h - 2, a + 0.8, d * 6.4, y + h - 0.4, bone); if (spine === 'over') box(s, a - 0.8, d * 1, y + h - 0.4, a + 0.8, d * 5, y + h + 0.8, bone); else { box(s, a - 0.8, d * 1, y - 3.4, a + 0.8, d * 6, y - 1.4, bone); }
      }
      box(s, a - 1.4, -1.6, y + (spine === 'over' ? h + 0.8 : -5.2), a + 1.4, 1.6, y + (spine === 'over' ? h + 2.6 : -2), bone);
    });
    if (skull !== 'none') { const a = skull === 'low' ? G - 9 : 1, y = skull === 'low' ? -s.drop : 0; for (const d of SIDES) { box(s, a, d * 4.6, y - 4, a + 7, d * 7, y + 4, bone); box(s, a + 4.5, d * 4.6, y + 4, a + 7, d * 7, y + 7.5, bone); box(s, a, d * 4.6, y + 4, a + 1.5, d * 7, y + 7.5, bone); bit(s, a + 1.5, d * 5, y + 4, a + 4.5, d * 6, y + 7.5, 'dark'); } box(s, a, -7, y + 7.5, a + 7, 7, y + 11, bone); }
  });

  // ================= routes =================
  const deck = (s, a0, a1, b0, b1, m = 'top', up = 0) => s.ramp('a', a0, s.y(a0 / s.gap) + up, a1, s.y(a1 / s.gap) + up, b0, b1, m);
  // Ramps from both islands to a level stretch in the middle; returns its height
  const shelf = (s, a, b0, b1, h, m = 'top') => { s.ramp('a', 0, 0, a, h, b0, b1, m); s.ramp('a', s.gap - a, h, s.gap, s.dy, b0, b1, m); return h; };

  // Sagging planks between tall posts
  A('route', 'Rope bridge', { tags: ['easy', 'gap'] }, s => {
    const G = s.gap, n = s.int(1, 3), L = G / n, w = s.pick([1.5, 2, 2.5]), sag = s.num(3, 7) / n, N = s.int(15, 20), tall = s.int(5, 10), cloth = s.chance(0.5), Y = a => { const t = clamp(a / L - Math.min(n - 1, Math.floor(a / L)), 0, 1); return s.y(a / G) - sag * 4 * t * (1 - t); }; let gone = 0;
    each(N, (m, u, v) => { if (m > 1 && m < N - 2 && !gone && s.chance(0.1 + s.hard * 0.3)) { gone = 2; return; } gone = Math.max(0, gone - 1); s.ramp('a', G * u + 0.25, Y(G * u + 0.25), G * v - 0.25, Y(G * v - 0.25), -w, w, m % 5 ? 'wood' : 'alt'); });
    each(12, (m, u, v, t) => { for (const d of SIDES) { bit(s, G * u, d * (w + 0.1), Y(G * t) + 1, G * v, d * (w + 0.4), Y(G * t) + 1.35, 'trim'); const f = Math.abs((G * t / L) % 1 - 0.5) * 2; bit(s, G * u, d * (w + 0.2), s.y(t) + 1.4 + tall * f * f, G * v, d * (w + 0.5), s.y(t) + 1.8 + tall * f * f, 'wood'); if (cloth && m % 2) bit(s, G * t - 0.6, d * (w + 0.1), Y(G * t) + 1.4, G * t + 0.6, d * (w + 0.3), s.y(t) + 1.6 + tall * f * f, m % 4 === 1 ? 'accent' : 'alt'); } });
    for (let k = 0; k <= n; k++) { const a = clamp(k * L, 0.7, G - 0.7), y = s.y(a / G), mid = k && k < n; for (const d of SIDES) box(s, a - 0.7, d * (w + 0.2), mid ? s.bottom : y - 5, a + 0.7, d * (w + 1.6), y + tall + 1, 'wood', RAIL); box(s, a - 0.6, -w - 1.6, y + tall + 1, a + 0.6, w + 1.6, y + tall + 2, 'accent'); if (mid) box(s, a - 2, -w - 0.2, y - 3, a + 2, w + 0.2, y - 0.5, 'wood'); }
  });
  // Girders: walls of diagonals, or an arch of them, or all hung underneath
  A('route', 'Girder span', { tags: ['flow', 'easy'] }, s => {
    const G = s.gap, kind = s.int(0, 2), n = s.int(5, 8), L = G / n, w = s.pick([3, 3.6]), t = s.pick(['accent', 'trim', 'white', 'alt']), hi = s.num(5, 7), Y = u => kind === 1 ? 2 + Math.sin(u * PI) * 9 : hi, zig = s.chance(0.5), low = kind === 2 ? -1 : 1;
    deck(s, 0, G, -w, w); if (kind === 2) { deck(s, 0, G, -w, w, 'trim', -hi); }
    for (const d of SIDES) {
      if (kind !== 2) each(n, (m, u, v) => { if (kind || (m && m < n - 1)) s.ramp('a', G * u, s.y(u) + Y(u), G * v, s.y(v) + Y(v), d * w, d * (w + 1.2), t); });
      each(n, (m, u, v) => { const up = zig ? m % 2 : m < n / 2, p = s.y(u), q = s.y(v); if (kind === 2) s.ramp('a', G * u, up ? p - hi : p - 1.2, G * v, up ? q - 1.2 : q - hi, d * w, d * (w + 0.8), t, RAIL); else if (kind || (m && m < n - 1)) s.ramp('a', G * u, up ? p : p + Y(u), G * v, up ? q + Y(v) : q, d * (w + 0.1), d * (w + 0.9), t, RAIL); if (m) box(s, G * u - 0.5, d * w, kind === 2 ? p - hi - 1 : p - 1.5, G * u + 0.5, d * (w + 1.2), kind === 2 ? p - 0.8 : p + Y(u), t, RAIL); });
    }
    if (kind !== 2) for (let m = 2; m < n - 1; m += 2) { const y = s.y(m / n) + Y(m / n); if (Y(m / n) > 5) box(s, G * m / n - 0.6, -w, y - 1, G * m / n + 0.6, w, y - 0.1, t); }
    each(s.int(0, 3), (m, u, v, q) => { const a = G * mix(0.2, 0.8, q), d = s.pick(SIDES); if (kind === 2) box(s, a - 2, d * (w - 1.5), s.y(q), a + 2, d * w, s.y(q) + s.num(1, 1.2), 'alt'); else if (s.chance(0.5)) s.hoop(a, 0, s.y(a / G) + Y(a / G) + 3, 'a', 2.6); });
  });
  // A long house over the drop. Run inside, or along the ridge
  A('route', 'Covered bridge', { tags: ['indoor', 'easy'] }, s => {
    const G = s.gap, a0 = s.int(12, 16), h = shelf(s, a0, -3, 3, H(s.dy / 2 + s.num(-2, 2)), 'wood'), n = s.int(4, 6), L = (G - 2 * a0) / n, roof = s.int(0, 2), hi = s.num(4, 5.5), out = s.pick([-1, s.int(1, n - 2)]), wallM = s.pick(['wood', 'accent', 'alt', 'white']), tile = s.pick(['trim', 'body', 'dark', 'leaf']);
    each(n, (m) => {
      const x = a0 + m * L, y = x + L, gone = m === out; s.box(x, -4, h - 1, y, 4, h, 'wood'); if (gone) { s.box(x + 1, -4.4, h - 3, y - 1, 4.4, h - 1, 'body'); return; }
      for (const d of SIDES) { s.box(x, d * 3.4, h, y, d * 4, h + 1, wallM); s.box(x, d * 3.4, h + hi - 0.8, y, d * 4, h + hi, wallM); s.box(x, d * 3.3, h, x + 1.2, d * 4.1, h + hi, 'trim', RAIL); }
      if (roof === 0) { s.box(x, -4.8, h + hi, y, 4.8, h + hi + 1, tile); s.box(x, -3.2, h + hi + 1, y, 3.2, h + hi + 2, tile); s.box(x, -1.6, h + hi + 2, y, 1.6, h + hi + 3, tile); }
      if (roof === 1) { const up = m % 2 ? 1.6 : 0; s.box(x - 0.6, -5, h + hi + up, y + 0.6, 5, h + hi + 1 + up, tile); s.box(x + 1, -3, h + hi + up + 1, y - 1, 3, h + hi + 2.4 + up, 'accent'); if (up) for (const d of SIDES) s.box(x, d * 3.4, h + hi, y, d * 4, h + hi + up, wallM); }
      if (roof === 2) { s.box(x, -4.4, h + hi, y, 4.4, h + hi + 0.8, tile); if (m % 2) { s.box(x + 1, -2, h + hi + 0.8, y - 1, 2, h + hi + 3.4, 'glass'); s.box(x + 0.6, -2.4, h + hi + 3.4, y - 0.6, 2.4, h + hi + 4.2, tile); } }
      if (m % 2 === 0) s.deco(x + L / 2 - 0.4, -0.4, h + hi - 1.6, x + L / 2 + 0.4, 0.4, h + hi - 0.6, 'glow');
    });
    for (const a of [a0 + L, G - a0 - L]) s.box(a - 1, -2, s.bottom, a + 1, 2, h - 1, 'stone');
  });
  // Up over a great arch, or down through the reflection of it
  A('route', 'Moon bridge', { tags: ['flow', 'easy'] }, s => {
    const G = s.gap, U = Math.min(s.num(7, 12), (0.76 * G - Math.abs(s.dy)) / 4), kind = s.int(0, 2), n = 14, w = s.pick([2.5, 3, 4]), sk = s.pick(['stone', 'body', 'wood', 'white']), Y = t => s.y(t) + U * 4 * t * (1 - t), dive = Math.min(9.5, U), Z = t => s.y(t) - dive * 4 * t * (1 - t);
    each(n, (m, u, v) => s.ramp('a', G * u, Y(u), G * v, Y(v), -w, w, kind !== 1 && (s.dy > 0 ? m >= n * 0.6 : m >= n / 2) ? 'slide' : 'top'));
    if (kind === 0) each(n, (m, u, v) => { if (m > 1 && m < n - 2) return; box(s, G * u, -w + 0.3, s.y(u) - 5 - Math.min(m, n - 1 - m) * -2, G * v, w - 0.3, Math.min(Y(u), Y(v)) - 1.1, sk); });
    if (kind === 1) { each(n, (m, u, v) => s.ramp('a', G * u, Z(u), G * v, Z(v), -w * 0.7, w * 0.7, 'top')); for (const t of [0.25, 0.5, 0.75]) box(s, G * t - 0.8, -0.8, Z(t), G * t + 0.8, 0.8, Y(t) - 1.2, 'accent', RAIL); s.hoop(G * 0.37, 0, s.y(0.37) + 1, 'a', 3.4); }
    if (kind === 2) each(5, (m, u, v, t) => { if (Y(t) - s.y(t) > 3) box(s, G * t - 1, -w + 0.5, Math.max(s.bottom, s.y(t) - 12), G * t + 1, w - 0.5, Y(t) - 1.4, sk); });
    for (const d of SIDES) each(7, (m, u, v) => { if (s.chance(0.85)) box(s, G * u + 0.6, d * w, Math.min(Y(u), Y(v)) - 1.2, G * v - 0.6, d * (w + 0.6), Math.max(Y(u), Y(v)) + 0.9, m % 2 ? sk : 'accent'); }); if (s.chance(0.5)) s.hoop(G / 2, 0, Y(0.5) + 3, 'a', 3);
  });
  // Two tiers of arches with a fast channel on top
  A('route', 'Aqueduct', { tags: ['boost', 'ruin'] }, s => {
    const G = s.gap, n = s.int(5, 8), L = G / n, up = s.num(6.5, 8.5), sk = s.pick(['stone', 'white', 'body']), lost = s.chance(0.7) ? s.int(2, n - 2) : -1, wet = s.chance(0.6), low = s.pick([99, 5]);
    deck(s, 0, G, -3, 3); each(n, (m, u, v) => { if (m && m !== lost) { deck(s, G * u, G * v, -2.6, 2.6, 'top', up); for (const d of SIDES) deck(s, G * u, G * v, d * 2.6, d * 3.4, sk, up + 0.8); if (wet && m % 2 && m !== lost + 1) s.boost(G * u + 1.5, -1.6, G * u + 1.6, 1.6, s.y(u), [1, 0], 26); } });
    for (let m = 1; m < n; m++) { const a = m * L, y = s.y(m / n); for (const d of SIDES) { box(s, a - 1.2, d * 3.2, y - low, a + 1.2, d * 5.2, y + up - 0.9, sk); box(s, a - 2.6, d * 3.4, y + up - 3, a + 2.6, d * 5, y + up - 1.4, sk); } box(s, a - 1.4, -3.2, y - 4, a + 1.4, 3.2, y - 1.2, sk); }
    s.box(1, 3, 0 - 1, 5, 5.5, 2.4, sk); s.box(5, 3, 1, 9, 5.5, 4.9, sk); // steps up to the channel
  });
  // What is left of a wide road
  A('route', 'Fallen causeway', { tags: ['ruin', 'gap'] }, s => {
    const G = s.gap, K = s.int(4, 7), g = s.num(3, 5) + s.hard * 3, L = (G - g * (K - 1)) / K, sk = s.pick(['stone', 'body']), pil = s.pick([0, 1, 2]); let x = 0;
    for (let m = 0; m < K; m++) { const e = m === 0 || m === K - 1, y0 = s.y(x / G), y1 = s.y((x + L) / G), o = e ? 0 : s.num(-3, 1.5), k = e ? 0 : s.pick([0, 0, 1.5, -1.5]), c = e ? 0 : s.num(-1.6, 1.6), w = s.num(2.4, 3.8);
      s.ramp('a', x, y0 + o + k * (m === K - 1 ? 0 : 1), x + L, y1 + o - k * (m === 0 ? 0 : 1), c - w, c + w); box(s, x + 0.6, c - w + 0.3, Math.min(y0, y1) + o - s.num(3, 5.5), x + L - 0.6, c + w - 0.3, Math.min(y0, y1) + o - Math.abs(k) - 1.1, sk);
      if (!e && pil !== 1) box(s, x + L / 2 - 1.4, c - 1.4, s.bottom, x + L / 2 + 1.4, c + 1.4, Math.min(y0, y1) + o - 3, sk); if (pil && s.chance(0.7)) { const d = s.pick(SIDES), a = x + s.num(1, L - 2); box(s, a - 0.8, d * 3.9, y0 + o - 4, a + 0.8, d * 5.5, y0 + o + s.num(3, 11), 'alt'); }
      const d = s.pick(SIDES); if (s.chance(0.7)) box(s, x + 0.5, c + d * (w - 0.7), Math.min(y0, y1) + o - 1, x + L * s.num(0.4, 0.9), c + d * w, Math.max(y0, y1) + o + Math.abs(k) + 1, sk); if (m && s.chance(0.6)) bit(s, x - g / 2 - 0.8, c + d - 0.8, y0 + o - s.num(3, 6), x - g / 2 + 0.8, c + d + 0.8, y0 + o - 2, sk); x += L + g; }
  });
  // Stepping columns
  A('route', 'Pillar steps', { tags: ['gap'] }, s => {
    const G = s.gap, n = Math.round(G / s.num(6.5, 8.5) * (1 - s.hard * 0.1)), lay = s.int(0, 3), cap = s.chance(0.6), wob = s.num(0, 2.4), q = s.r() * 6, stub = s.pick([0, 0, 6]), sk = s.pick(['body', 'stone', 'alt']);
    each(n, (m, u, v, t) => {
      const a = G * t, y = H(s.y(t) + Math.sin(m * 1.7 + q) * wob), r = s.pick([1.5, 2, 2]) - s.hard * 0.3, B = lay === 0 ? [0] : lay === 1 ? [m % 2 ? 2.4 : -2.4] : lay === 2 ? (m % 2 ? [0] : [-3.3, 3.3]) : [Math.sin(m * 0.9 + q) * 3.2];
      for (const b of B) { const h = y + (B.length > 1 && b > 0 ? s.pick([0, 1.5]) : 0); box(s, a - r, b - r, stub ? h - stub - s.int(0, 5) : s.bottom, a + r, b + r, h - (cap ? 0.8 : 0), sk); if (cap) box(s, a - r - 0.4, b - r - 0.4, h - 0.8, a + r + 0.4, b + r + 0.4, h, 'top'); }
      if (s.chance(0.25)) { const d = B[0] > 0 ? -1 : 1; box(s, a - 0.9, d * 3.7, s.bottom, a + 0.9, d * 5.5, y + s.num(4, 13), sk); }
    });
  });
  // Narrow beams from block to block
  A('route', 'Beam yard', { tags: ['hard', 'flow'] }, s => {
    const G = s.gap, K = s.int(3, 5), L = G / K, w = 0.9 - s.hard * 0.3, twin = s.chance(0.5), masts = s.int(0, 2), sk = s.pick(['body', 'stone', 'alt']); let b = 0;
    for (let m = 0; m < K; m++) { const x = m * L, y0 = s.y(m / K), y1 = s.y((m + 1) / K), nb = m === K - 1 ? 0 : s.pick([-3.4, -2, 0, 2, 3.4]), f = m ? 2.4 : 0, e = m < K - 1 ? 2.4 : 0;
      s.ramp('a', x + f, y0, x + L - e, y1, b - w, b + w, 'wood'); if (twin && Math.abs(b) > 1) s.ramp('a', x + f, y0 + 2.2, x + L - e, y1 + 2.2, -Math.sign(b) * 3.6, -Math.sign(b) * 2.8, 'accent');
      if (m < K - 1) { const lo = Math.min(b, nb, twin && Math.abs(b) > 1 ? -3.4 : 9), hi = Math.max(b, nb, twin && Math.abs(b) > 1 ? 3.4 : -9); s.box(x + L - 2.4, lo - 1.6, y1 - s.int(2, 9), x + L + 2.4, hi + 1.6, y1, sk); s.box(x + L - 1.2, (lo + hi) / 2 - 1.2, s.bottom, x + L + 1.2, (lo + hi) / 2 + 1.2, y1 - 1.5, 'trim'); if (masts) { const d = nb > 0 ? -1 : 1; s.box(x + L - 0.5, d * 4.2, y1, x + L + 0.5, d * 5.2, y1 + s.int(5, 12), 'trim', RAIL); if (masts === 2) s.deco(x + L - 4, d * 4.5, y1 + 3, x + L - 0.5, d * 4.9, y1 + 5, 'accent'); } }
      b = nb; }
  });
  // Lanterns on long cords: hop from top to top
  A('route', 'Lantern line', { tags: ['gap', 'air'] }, s => {
    const G = s.gap, n = Math.round(G / s.num(8, 10)), hang = s.num(9, 13), fat = s.num(1.6, 2.1), wave = s.int(0, 2), q = s.r() * 6, row = s.pick([0, 0, 1]);
    deck(s, 0, G, -0.5, 0.5, 'trim', hang); for (const a of [0.8, G - 0.8]) { const y = s.y(a / G); for (const d of SIDES) s.box(a - 0.8, d * 4, y - 6, a + 0.8, d * 5.4, y + hang + 2, 'wood', RAIL); s.box(a - 0.7, -5.5, y + hang + 0.4, a + 0.7, 5.5, y + hang + 1.8, 'accent'); }
    each(n, (m, u, v, t) => { const a = G * mix(0.05, 0.95, t), y = H(s.y(a / G) + (wave === 0 ? 0 : wave === 1 ? Math.sin(t * PI * 3 + q) * 2.2 : m % 2 ? 1.6 : -1)), b = row ? (m % 2 ? 2 : -2) : 0, r = fat, tall = s.num(2.4, 4);
      s.box(a - r - 0.4, b - r - 0.4, y - 0.7, a + r + 0.4, b + r + 0.4, y, 'accent'); s.box(a - r, b - r, y - 0.7 - tall, a + r, b + r, y - 0.7, 'glow'); s.box(a - r - 0.3, b - r - 0.3, y - 1.4 - tall, a + r + 0.3, b + r + 0.3, y - 0.7 - tall, 'accent'); s.deco(a - 0.3, b - 0.3, y - 3 - tall, a + 0.3, b + 0.3, y - 1.4 - tall, 'accent'); s.deco(a - 0.12, b - 0.12, y, a + 0.12, b + 0.12, s.y(a / G) + hang - 1, 'dark'); if (row) s.deco(a - 0.25, Math.min(0, b), s.y(a / G) + hang - 1.6, a + 0.25, Math.max(0, b), s.y(a / G) + hang - 1, 'wood'); });
  });
  // Coral walls to run along, with a landing at every change of side
  A('route', 'Wall run', { tags: ['wall', 'flow'], skill: 2 }, s => {
    const G = s.gap, K = s.int(3, 5), L = G / K, look = s.int(0, 2), rest = 2.6 - s.hard * 0.8, tall = s.num(6, 9); let d = s.pick(SIDES);
    for (let m = 0; m < K; m++) { const x = m * L, y = s.y((m + 0.5) / K), y0 = s.y(m / K), a0 = x + (m ? 1 : 3), a1 = x + L - (m === K - 1 ? 3 : 1); s.box(a0, d * 3.4, y - 2, a1, d * 4.4, y + tall, 'wall');
      if (look === 0) for (const a of [a0 + 1, a1 - 2]) s.box(a, d * 4.4, s.bottom, a + 1, d * 5.4, y + tall - 1, 'trim'); if (look === 1) { s.box(a0 - 0.5, d * 4.4, y - 6, a1 + 0.5, d * 5.5, y + tall + s.num(1, 4), 'body'); s.box(a0, d * 3.6, y - 6, a1, d * 5.4, y - 2, 'body'); } if (look === 2) { s.box(a0, d * 3.2, y + tall, a1, d * 5.5, y + tall + 1, 'alt'); s.box(a0 + 2, d * 4.4, y + 1, a1 - 2, d * 5.2, y + tall - 1.5, 'dark'); }
      if (m) { s.box(x - rest, -2.2, y0 - s.int(2, 6), x + rest, 2.2, y0, 'top'); if (s.chance(0.5)) s.deco(x - 1, -1, y0 - 9, x + 1, 1, y0 - 2, 'body'); } d = -d; }
  });
  // A shaft to kick up and a chute down the far side; or walk through the door at the bottom
  A('route', 'Chimney and chute', { tags: ['wall', 'flow'], skill: 2 }, s => {
    const G = s.gap, a0 = s.int(8, 14), l = s.int(7, 10), y = s.y((a0 + l / 2) / G), up = Math.min(s.int(11, 15), s.top - y - 1.5), y0 = s.y(a0 / G), end = G - s.int(5, 9), T = y0 + up, sk = s.pick(['body', 'stone', 'alt']), flip = s.chance(0.5);
    deck(s, 0, G, -2, 2); for (const d of SIDES) { s.box(a0, d * 3.7, y0 - 6, a0 + l, d * 4.7, T + (d > 0 === flip ? 3 : 0), 'wall'); box(s, a0 - 1, d * 4.7, y0 - 8, a0 + l + 1, d * 5.5, T + (d > 0 === flip ? 4 : -2), sk); }
    s.box(a0 + l, -3.7, T - 1, a0 + l + 5, 3.7, T, 'top'); const x = a0 + l + 5, k = [0, 0.12, 0.5, 0.8, 1], f = [0, 0.05, 0.55, 0.92, 1], yE = s.y(end / G) + 0.05; for (let m = 0; m < 4; m++) s.ramp('a', mix(x, end, k[m]), mix(T, yE + 1.5, f[m]), mix(x, end, k[m + 1]), mix(T, yE + 1.5, f[m + 1]), -2.5, 2.5, 'slide');
    each(s.int(2, 4), (m, u, v, t) => { const a = mix(x, end, t), h = mix(T, yE, t); for (const d of SIDES) box(s, a - 0.7, d * 2.6, s.y(a / G) - 5, a + 0.7, d * 4, h + 1, sk); }); s.box(a0, -3.7, y0 + 6, a0 + 1, 3.7, y0 + 7, 'accent'); if (s.chance(0.6)) s.hoop(mix(x, end, 0.45), 0, mix(T, yE + 1.5, 0.5) + 3, 'a', 2.8);
  });
  // Fly the rings; blocks to breathe on
  A('route', 'Hoop flight', { tags: ['hoop', 'air'] }, s => {
    const G = s.gap, K = s.int(3, 4), L = G / K, arc = s.num(1, 4), mast = s.int(0, 2), sk = s.pick(['top', 'alt', 'accent']);
    for (let m = 0; m < K; m++) { const x = m * L, c = s.num(-1.2, 1.2); for (const [t, up] of s.chance(0.5) ? [[0.5, 1]] : [[0.36, 0.8], [0.66, 0.8]]) { const a = x + L * t, y = s.y(a / G) + 1.6 + arc * up, R = s.num(2.6, 3.4); s.hoop(a, c, y, 'a', R); if (mast === 0) s.box(a - 0.6, c - 0.6, s.bottom, a + 0.6, c + 0.6, y - R - 0.8, 'trim', RAIL); if (mast === 1) { s.deco(a - 0.4, c + R + 0.8 > 5.4 ? 4.6 : c + R + 0.8, y - 0.4, a + 0.4, 5.5, y + 0.4, 'trim'); s.box(a - 0.6, 4.6, y - 9, a + 0.6, 5.5, y + 5, 'body', RAIL); } }
      if (m) { const y = H(s.y(m / K) - s.num(0, 1.5)), r = 3 - s.hard; s.box(x - r, -r, y - 1, x + r, r, y, sk); s.box(x - r + 0.8, -r + 0.8, y - s.int(3, 9), x + r - 0.8, r - 0.8, y - 1, 'body'); if (s.chance(0.4)) s.tree(x, r - 0.6, y, 0.5); } }
  });
  // Flat out, over the hole, flat out again
  A('route', 'Runway', { tags: ['boost', 'gap', 'flow'] }, s => {
    const G = s.gap, gap = s.num(13, 17) + s.hard * 7, mid = G * s.num(0.42, 0.58), a = mid - gap / 2, b = mid + gap / 2, w = s.pick([3, 4, 5]), h = Math.max(0, s.dy) * 0 + 0, up = s.num(1, 2.2), pow = s.int(26, 34), gate = s.int(0, 3), ya = s.y(a / G), yb = Math.min(s.y(b / G), ya + 1);
    s.ramp('a', 0, 0, a - 6, ya, -w, w); s.ramp('a', a - 6, ya, a, ya + up, -w, w); s.ramp('a', b, yb, G, s.dy, -w, w); if (Math.abs(ya) < 0.02 * a) s.boost(4, -w + 1, a - 8, w - 1, ya / 2, [1, 0], pow); else each(3, (m, u, v, t) => { const x = 3 + (a - 12) * t; bit(s, x, -w + 0.6, x * ya / (a - 6) - 0.3, x + 0.6, w - 0.6, x * ya / (a - 6) + 0.15, 'white'); });
    const sh = 4; s.ramp('a', a - 6, ya - 1.2, a - 1, ya + up - 1.4, -w + 0.4, w - 0.4, 'body'); box(s, 2, -w + 0.6, Math.min(0, ya) - 4, a - 1, w - 0.6, Math.min(0, ya) - 1.1, 'body'); box(s, b + 1, -w + 0.6, Math.min(yb, s.dy) - 4, G - 1, w - 0.6, Math.min(yb, s.dy) - 1.1, 'body');
    each(5, (m, u, v, t) => { for (const d of SIDES) { bit(s, a * t - 0.4, d * (w - 0.5), ya * a * t / (a - 6) - 0.4, a * t + 0.4, d * (w + 0.3), ya * Math.min(1, a * t / (a - 6)) + 1, 'glow'); const x = mix(b, G, t); bit(s, x - 0.4, d * (w - 0.5), mix(yb, s.dy, t) - 0.4, x + 0.4, d * (w + 0.3), mix(yb, s.dy, t) + 1, 'glow'); } });
    s.hoop(mid - 1, 0, ya + up + 2.6, 'a', 3.4); if (gate === 1) for (const d of SIDES) box(s, mid - 1.5, d * 4.4, s.bottom, mid + 1.5, d * 5.5, ya + s.int(8, 15), 'accent'); if (gate === 2) s.box(mid - 1.5, -1.5, s.bottom, mid + 1.5, 1.5, ya - 3, 'top'); if (gate === 3) each(3, (m, u, v, t) => box(s, mix(a, b, t) - 1.2, -4, ya - 9 - m, mix(a, b, t) + 1.2, 4, ya - 4 - m, 'body'));
  });
  // A river of wind between fans
  A('route', 'Wind corridor', { tags: ['wind', 'air'] }, s => {
    const G = s.gap, K = s.int(3, 5), look = s.int(0, 2), v = s.int(17, 24), hi = s.num(6, 8), y = t => s.y(t), n = 3; each(n, (m, u, w) => s.wind(G * mix(0.05, 0.93, u), -4.4, Math.min(y(u), y(w)) - 1.5, G * mix(0.05, 0.93, w), 4.4, Math.max(y(u), y(w)) + hi, [v, 0, 1.5 + s.dy / G * v]));
    for (let m = 0; m < K; m++) { const a = G * mix(0.08, 0.92, m / (K - 1)), h = y(a / G), f = 'white', c = h + 2.6; for (const d of SIDES) s.box(a - 1, d * 4.6, h - 3, a + 1, d * 5.5, h + 8.4, look === 1 ? 'alt' : 'trim'); s.box(a - 1, -5.5, h + 8.4, a + 1, 5.5, h + 9.6, look === 1 ? 'alt' : 'trim'); s.box(a - 1, -5.5, h - 4, a + 1, 5.5, h - 2.9, 'trim');
      if (look === 0) { s.deco(a - 0.3, -4.4, c - 0.7, a + 0.3, 4.4, c + 0.7, f); s.deco(a - 0.31, -0.7, c - 5, a + 0.31, 0.7, c + 5.4, f); } if (look === 2) each(3, q => s.deco(a - 1.6 - q * 2, -5.4 + q, h + 9.6 + q * 0.5, a - 0.6 - q * 2, 5.4 - q, h + 10.4 + q * 0.5, 'accent')); }
    for (let m = 1; m < K + 1; m++) { const t = m / (K + 1), a = G * t, h = H(y(t) - 1); s.box(a - 2, m % 2 ? -4 : 0, h - s.int(1, 4), a + 2, m % 2 ? 0 : 4, h, m % 3 ? 'top' : 'alt'); }
  });
  // Low roofs to slide under, or run over
  A('route', 'Crawlways', { tags: ['flow', 'indoor'] }, s => {
    const G = s.gap, K = s.int(2, 4), w = s.pick([3, 3.6, 4.5]), kind = s.int(0, 2), c = 1.45; deck(s, 0, G, -w, w); each(K, (m, u, v, t) => {
      const l = s.num(5, 10), a = G * mix(0.08, 0.94, t) - l / 2, b = a + l, y = Math.max(s.y(a / G), s.y(b / G)), th = kind === 1 ? s.num(3, 7) : s.num(1.2, 2.4); s.box(a, -w, y + c, b, w, y + c + th, kind === 0 ? 'alt' : kind === 1 ? 'body' : 'accent'); for (const d of SIDES) s.box(a, d * (w - 0.6), Math.min(s.y(a / G), s.y(b / G)) - 0.5, b, d * w, y + c, 'trim');
      s.box(a - 3.4, s.pick(SIDES) * w, y - 1, a - 1.4, 0, Math.min(y + 1.2, y + c + th - 1), 'top'); if (kind === 1) { s.box(a + 1.5, -w + 1, y + c + th, b - 1.5, w - 1, y + c + th + s.num(1, 3), 'top'); each(2, (q, x) => s.deco(a + 1 + x * l, -w - 0.2, y + c + 0.6, a + 2.6 + x * l, w + 0.2, y + c + 1.8, 'glow')); } if (kind === 2) for (const d of SIDES) s.box(a + 1, d * (w - 1), y + c + th, b - 1, d * w, y + c + th + 1, 'white'); s.deco(a - 0.15, -w + 0.7, y + c - 0.1, a, w - 0.7, y + c + 0.4, 'glow');
    }); each(4, (m, u, v, t) => box(s, G * t - 1.2, -w + 1, s.y(t) - s.int(4, 12), G * t + 1.2, w - 1, s.y(t) - 1.2, 'body'));
  });
  // Track and field
  A('route', 'Hurdle track', { tags: ['flow', 'easy'] }, s => {
    const G = s.gap, lanes = 3, w = 4.8, n = s.int(5, 8), stand = s.int(0, 3), cols = s.pick([['accent', 'white'], ['alt', 'dark'], ['wood', 'accent']]); deck(s, 0, G, -w, w, s.pick(['top', 'alt'])); for (const b of [-1.6, 1.6]) each(7, (m, u, v) => bit(s, G * u, b - 0.1, Math.min(s.y(u), s.y(v)) - 0.4, G * v, b + 0.1, (s.y(u) + s.y(v)) / 2 + 0.08, 'white'));
    each(n, (m, u, v, t) => { const a = G * mix(0.08, 0.94, t), y = s.y(a / G), pat = s.int(0, 3); for (let l = 0; l < lanes; l++) { const b = -w + 0.2 + l * 3.2, high = pat === 1 && l === 1, none = pat === 2 && l === m % 3; if (none) continue; if (high || pat === 3) { s.box(a - 0.4, b, y + 1.5, a + 0.4, b + 2.9, y + 2.4, cols[1]); for (const x of [0, 2.5]) s.deco(a - 0.3, b + x, y - 0.3, a + 0.3, b + x + 0.4, y + 1.5, cols[1]); } else s.box(a - 0.4, b, y - 0.6, a + 0.4, b + 2.9, y + s.pick([0.8, 1, 1.2]), cols[0]); } });
    if (stand) for (const d of stand === 3 ? SIDES : [stand === 1 ? 1 : -1]) each(4, (m, u, v, t) => { const y = s.y(t); box(s, G * u + 2, d * 4.9, y - 3, G * v - 2, d * 5.5, y + s.int(2, 7), m % 2 ? 'body' : 'accent'); }); each(3, (m, u, v, t) => box(s, G * t - 1.5, -2, s.bottom, G * t + 1.5, 2, s.y(t) - 1.2, 'body'));
  });
  // Left, right, left: walk the corners or cut them
  A('route', 'Zigzag', { tags: ['easy', 'gap'] }, s => {
    const G = s.gap, n = s.int(5, 9), L = G / n, w = s.num(1.6, 2.2), b = 5.4 - w, post = s.int(0, 3), sk = s.pick(['body', 'stone', 'wood']), d0 = s.pick(SIDES), step = s.chance(0.4);
    each(n, (m, u, v) => { const d = m % 2 ? d0 : -d0, y0 = s.y(u), y1 = s.y(v), e = step ? (y0 + y1) / 2 : 0, a0 = G * u, a1 = Math.min(G, G * v + (m < n - 1 ? 1.5 : 0)), c = m === 0 || m === n - 1 ? d * b * 0.5 : d * b, q = m === 0 || m === n - 1 ? w + b * 0.5 : w; if (step && m && m < n - 1) s.box(a0 - 1.5, c - q, H(e) - 1, a1, c + q, H(e), 'top'); else s.ramp('a', a0, y0, a1 === G ? G : G * v, y1, c - q, c + q, 'top');
      if (m && m < n) { const h = y0 + 0.02; s.box(a0 - 1.5, -5.4, h - 1.5, a0 + 1.5, 5.4, h, m % 2 ? 'top' : 'alt'); if (post === 1) s.box(a0 - 1, -d * 4.3, h - 1, a0 + 1, -d * 5.4, h + s.int(3, 9), 'accent'); if (post === 2) s.box(a0 - 1.2, d * 1, s.bottom, a0 + 1.2, d * 3.4, h - 1.5, sk); if (post === 3 && m % 2) { s.box(a0 - 0.6, -5.4, h + 6, a0 + 0.6, 5.4, h + 7, 'accent'); for (const e of SIDES) s.box(a0 - 0.6, e * 4.8, h, a0 + 0.6, e * 5.4, h + 6, 'accent', RAIL); } } });
  });
  // Up at a run, down on your back
  A('route', 'Camel humps', { tags: ['flow', 'air'] }, s => {
    const G = s.gap, K = s.int(2, 4), L = G / K, up = Math.min(s.num(4, 9), L * 0.36), w = s.pick([3, 4, 5]), f = s.num(0.38, 0.5), fill = s.int(0, 2), sk = s.pick(['body', 'leaf', 'stone', 'alt']);
    for (let m = 0; m < K; m++) { const x = m * L, y0 = s.y(m / K), y1 = s.y((m + 1) / K), t = y0 + up * (K > 2 && m === 1 ? 1 : s.num(0.75, 1)), p = x + L * f, q = p + 3; s.ramp('a', x, y0, p, t, -w, w, 'top'); s.box(p, -w, t - 1, q, w, t, 'accent'); s.ramp('a', q, t, x + L, y1, -w, w, 'slide');
      if (fill === 0) { box(s, x + L * 0.2, -w + 0.4, Math.min(y0, y1) - 3, x + L * 0.82, w - 0.4, y0 + up * 0.28, sk); box(s, p - L * 0.13, -w + 0.5, y0, q + L * 0.12, w - 0.5, t - 2.4 - up * 0.1, sk); } if (fill === 1) for (const d of SIDES) box(s, p, d * (w - 1), s.bottom, q, d * w, t - 1, sk); if (fill === 2) { box(s, p - 1, -1.5, y0 - 5, q + 1, 1.5, t - 1.2, sk); for (const d of SIDES) box(s, p, d * (w - 0.3), t - 1, q, d * (w + 0.5), t + s.int(2, 6), 'trim'); }
      if (m < K - 1) { box(s, x + L - 1, -w, y1 - 2.2, x + L + 1, w, y1 - 1.05, sk); if (s.chance(0.6)) s.hoop(x + L, 0, t + 1, 'a', 3); } }
  });
  // A train that never reached the far side
  A('route', 'Derailed train', { tags: ['ruin', 'gap'] }, s => {
    const G = s.gap, K = s.int(5, 7), L = G / K, d = s.pick(SIDES), hole = s.int(1, K - 2), hole2 = s.chance(0.3 + s.hard * 0.6) ? s.int(1, K - 2) : -1, loco = s.pick([0, K - 1]), col = s.pick([['accent', 'alt'], ['body', 'trim'], ['leaf', 'wood'], ['alt', 'accent']]), b0 = d * -0.8, b1 = d * 3.4;
    each(K, (m, u, v) => { const y0 = s.y(u), y1 = s.y(v), gone = m === hole || m === hole2, k = s.num(0.3, 1.2), a0 = G * u + k, a1 = G * v - k, off = gone ? -1.6 : 0, y = H((y0 + y1) / 2) + off, sh = d * s.pick([0, 0, 0.5, -0.6]);
      if (!gone) { deck(s, G * u, G * v, -5, 5, 'wood'); for (const e of SIDES) bit(s, G * u, e * 5, Math.min(y0, y1) - 2.4, G * v, e * 5.3, Math.max(y0, y1) - 0.8, 'trim'); } else box(s, G * u + 1, d * 4.2, y - 3, G * v - 1, d * 5, y - 1.8, 'trim');
      if (m === 0 || m === K - 1) { if (m !== loco || a1 - a0 < 6) return; } if (m === loco) { const e = m ? -1 : 1, x = m ? a0 : a1; s.box(m ? a0 + 1 : a0 + 3, b0, y + 0.8, m ? a1 - 3 : a1 - 1, b1, y + 3.2, 'dark'); s.box(x + e * -1 - e * 0, b0 - d * 0.3, y + 0.8, x - e * 4.4, b1 + d * 0.3, y + 4.6, col[0]); s.box((a0 + a1) / 2 - e * 2 - 0.8, d * 0.6, y + 3.2, (a0 + a1) / 2 - e * 2 + 0.8, d * 2.2, y + 5.4, 'dark', RAIL); return; }
      s.box(a0, b0 + sh, y + 0.9, a1, b1 + sh, y + 3.9, col[m % 2]); s.box(a0 + 0.3, b0 + sh + d * 0.3, y + 3.9, a1 - 0.3, b1 + sh - d * 0.3, y + 4.4, 'trim'); s.deco(a0 + 1, b0 + sh - d * 0.1, y + 2, a1 - 1, b1 + sh + d * 0.1, y + 3.1, m % 3 ? 'glass' : 'glow'); for (const x of [a0 + 1, a1 - 3]) s.deco(x, b0 + sh + d * 0.4, y - 0.2, x + 2, b1 + sh - d * 0.4, y + 0.9, 'dark'); });
    for (let m = 1; m < K; m++) if (s.chance(0.7)) for (const e of SIDES) box(s, G * m / K - 0.8, e * 2.4, s.bottom, G * m / K + 0.8, e * 4, s.y(m / K) - 1.2, 'wood', RAIL);
  });
  // Something with a hull, hung in the gap
  A('route', 'Sky ship', { tags: ['easy', 'air'] }, s => {
    const G = s.gap, kind = s.int(0, 2), a0 = s.int(12, 16), a1 = G - s.int(12, 16), h = H(s.dy / 2 + s.num(-2, 1)), flip = s.chance(0.5), X = t => flip ? mix(a1, a0, t) : mix(a0, a1, t), B = (p, b0, y0, q, b1, y1, m, o) => box(s, Math.min(X(p), X(q)), b0, h + y0, Math.max(X(p), X(q)), b1, h + y1, m, o), hull = s.pick(['wood', 'body', 'accent', 'white']);
    s.ramp('a', 0, 0, a0, h, -1.4, 1.4, 'wood'); s.ramp('a', a1, h, G, s.dy, -1.4, 1.4, 'wood'); B(0, -4, -1, 1, 4, 0, kind === 1 ? 'top' : 'wood');
    B(0.02, -4.6, -4, 0.9, 4.6, -1, hull); B(0.08, -3.4, -7, 0.8, 3.4, -4, hull); B(0.16, -1.8, -9.5, 0.66, 1.8, -7, 'trim');
    for (const d of SIDES) { B(0.06, d * 4, -1, 0.94, d * 4.7, 1.1, hull); B(0.12, d * 4.6, -3, 0.84, d * 4.9, -2.3, 'accent'); }
    if (kind === 0) { B(0.02, -4, 0, 0.12, -1.6, 2.6, hull); B(0.02, 1.6, 0, 0.12, 4, 2.6, hull); B(0.0, -4.4, 2.6, 0.2, 4.4, 3.6, 'wood'); const M = s.int(1, 3); each(M, (m, u, v, t) => { const p = mix(0.26, 0.92, t), a = X(p), T = s.int(11, 15); s.box(a - 0.6, -0.6, h, a + 0.6, 0.6, h + T, 'trim', RAIL); s.deco(a - 0.3, -4.8, h + 4.6, a + 0.5, 4.8, h + T - 3, 'white'); s.deco(a - 0.5, -5.2, h + T - 3, a + 0.7, 5.2, h + T - 2.4, 'trim'); if (m === 0) s.deco(a - 2, -0.2, h + T - 1.2, a, 0.2, h + T, 'accent'); }); }
    if (kind === 1) { const L = 0.18; each(4, (m) => { for (let q = 0; q < s.int(1, 2); q++) B(0.3 + m * 0.16, s.pick([-3.8, -1]), q * 2.6, 0.44 + m * 0.16, s.pick([1, 3.8]), q * 2.6 + 2.6, s.pick(['accent', 'alt', 'leaf', 'body'])); }); B(0.05, -3.6, 3, 0.2, 3.6, 8, 'white'); B(0.08, -3.7, 5.5, 0.21, 3.7, 6.8, 'glass'); B(0.05, -4.2, 8, 0.22, 4.2, 9, 'accent'); B(0.1, -1, 9, 0.14, 1, 13, 'accent'); for (const d of SIDES) B(0.05, d * 2.4, 0, 0.2, d * 3.6, 3, 'white'); }
    if (kind === 2) { B(0.05, -4.6, 9.5, 0.95, 4.6, 14, s.pick(['accent', 'alt', 'white'])); B(0.12, -3.4, 14, 0.88, 3.4, 15.5, 'body'); B(0, -3, 10.5, 0.05, 3, 13, 'trim'); B(0.95, -3, 10.5, 1, 3, 13, 'trim'); for (const p of [0.2, 0.5, 0.8]) for (const d of SIDES) B(p, d * 3.4, 0, p + 0.015, d * 3.8, 9.5, 'dark', RAIL); B(0.02, -0.5, 13, 0.12, 0.5, 16.5, 'accent'); }
  });
  // An easy path below and a fast one above it
  A('route', 'High road, low road', { tags: ['boost', 'flow', 'easy'] }, s => {
    const G = s.gap, d = s.pick(SIDES), up = s.num(6, 8), n = s.int(5, 7), hump = s.num(-3, -1), post = s.pick(['body', 'stone', 'trim', 'white']), jumpAt = s.int(2, n - 2), r = Math.min(15, G * 0.2), W = d * -4.8, V = d * -1.6;
    each(8, (m, u, v) => { const f = t => s.y(t) + hump * Math.sin(t * PI); s.ramp('a', G * u, f(u), G * v, f(v), d * -0.2, d * 5, m % 2 ? 'top' : 'alt'); }); s.ramp('a', 0, 0, r, s.y(r / G) + up, W, V, 'top');
    each(n, (m, u, v) => { if (m === jumpAt) return; const p = mix(r / G, 0.94, u), q = mix(r / G, 0.94, v); deck(s, G * p, G * q, W, V, 'accent', up); }); for (let m = 0; m < n; m++) { const q = mix(r / G, 0.94, (m + 0.5) / n); if (m !== jumpAt) box(s, G * q - 0.9, V + d * 1.4 - d * 2.6, m % 2 ? s.bottom : s.y(q) - 5, G * q + 0.9, V - d * 2.8, s.y(q) + up - 1.1, post); if (m % 2 && m !== jumpAt) s.box(G * q - 2, d * 0.2, s.y(q) + hump - 1, G * q + 1, d * 2.4, s.y(q) + up * 0.42, post); }
    const ya = s.y(mix(r / G, 0.94, jumpAt / n)); s.hoop(G * mix(r / G, 0.94, (jumpAt + 0.5) / n), (W + V) / 2, ya + up + 2.4, 'a', 2.2); each(s.int(2, 4), (m, u, v, t) => s.tree(G * mix(0.15, 0.9, t), d * 4.2, s.y(mix(0.15, 0.9, t)) + hump * Math.sin(mix(0.15, 0.9, t) * PI), 0.6));
  });
  // Containers hanging from a gantry, some open right through
  A('route', 'Container span', { tags: ['gap', 'indoor'] }, s => {
    const G = s.gap, K = s.int(4, 6), g = s.num(2, 4) + s.hard * 2.5, L = (G - g * (K + 1)) / K, col = ['accent', 'alt', 'leaf', 'body', 'white'], beam = s.num(11, 14), frame = s.chance(0.7), two = s.num(0.2, 0.6); let x = g;
    if (frame) { deck(s, 0, G, -0.8, 0.8, 'trim', beam); each(3, (m, u, v, t) => { const a = G * t, y = s.y(t); for (const d of SIDES) box(s, a - 0.8, d * 4.6, s.bottom, a + 0.8, d * 5.5, y + beam, 'accent', RAIL); box(s, a - 1, -5.5, y + beam, a + 1, 5.5, y + beam + 1.4, 'accent'); }); }
    for (let m = 0; m < K; m++) { const y = H(s.y((x + L / 2) / G) + s.num(-1.5, 1)), c = s.pick([-1.2, 0, 1.2]), m1 = s.pick(col), open = s.chance(0.6), w = 1.9; if (open) { s.box(x, c - w, y - 0.6, x + L, c + w, y, 'wood'); for (const d of SIDES) s.box(x, c + d * w, y - 0.6, x + L, c + d * (w + 0.4), y + 3.2, m1); s.box(x, c - w - 0.4, y + 3.2, x + L, c + w + 0.4, y + 3.8, m1); } else s.box(x, c - w - 0.4, y - 3.4, x + L, c + w + 0.4, y, m1);
      const top = open ? y + 3.8 : y; if (s.chance(two)) s.box(x + s.num(0.5, 2), c - w - 0.2, top, x + L - s.num(1, 3), c + w + 0.2, top + 2.8, s.pick(col)); if (frame) for (const q of [x + 1, x + L - 1.4]) s.deco(q, c - 0.2, top, q + 0.4, c + 0.2, s.y(q / G) + beam - 1, 'dark'); x += L + g; }
  });
  // Fat pipes with collars to vault
  A('route', 'Pipeline', { tags: ['flow', 'easy'] }, s => {
    const G = s.gap, two = s.chance(0.6), B = two ? [[-4.6, -1], [1, 4.6]] : [[-2.2, 2.2]], K = s.int(3, 5), L = G / K, sk = s.pick(['alt', 'accent', 'body', 'white']), burst = s.chance(0.5 + s.hard * 0.4) ? s.int(1, K - 2) : -1;
    B.forEach(([b0, b1], q) => { let jog = q ? s.pick([0, 2.2]) : 0; for (let m = 0; m < K; m++) { const e = m === 0 || m === K - 1, y0 = s.y(m / K) + (e ? 0 : jog), y1 = s.y((m + 1) / K) + (e ? 0 : jog), a0 = m * L, a1 = a0 + L, cut = m === burst && (q === 0 || !two), p = cut ? a0 + L * 0.3 : a1, y = mix(y0, y1, (p - a0) / L); s.ramp('a', a0, y0, p, y, b0, b1, sk); const lo = Math.min(y0, y1); box(s, a0 + 0.2, b0 + 0.5, lo - 3.2, p - 0.2, b1 - 0.5, lo - 1.1, sk);
        if (cut) { s.ramp('a', a0 + L * 0.75, mix(y0, y1, 0.75), a1, y1, b0, b1, sk); bit(s, p - 0.5, b0 + 0.8, y - 12, p + 1.4, b1 - 0.8, y - 1, 'glass'); } if (m) { const h = s.y(m / K) + jog; box(s, a0 - 0.6, b0 - 0.4, h - 3.6, a0 + 0.6, b1 + 0.4, h + (e || m === 1 ? 1 : 0.8), 'trim'); if (q === 0 || m % 2) box(s, a0 - 0.8, (b0 + b1) / 2 - 1, s.bottom, a0 + 0.8, (b0 + b1) / 2 + 1, h - 3.4, 'stone'); } if (s.chance(0.5) && !cut) { const a = a0 + L * 0.5, h = mix(y0, y1, 0.5); s.box(a - 0.7, (b0 + b1) / 2 - 0.7, h - 0.5, a + 0.7, (b0 + b1) / 2 + 0.7, h + 1.1, 'trim'); s.deco(a - 1.3, (b0 + b1) / 2 - 1.3, h + 1.1, a + 1.3, (b0 + b1) / 2 + 1.3, h + 1.5, 'accent'); } } });
    if (two && s.chance(0.6)) each(3, (m, u, v, t) => s.box(G * t - 1, -1, s.y(t) - 1.6, G * t + 1, 1, s.y(t) - 0.5, 'trim'));
  });
  // A string of small gardens
  A('route', 'Sky gardens', { tags: ['easy', 'rest'] }, s => {
    const G = s.gap, K = s.int(3, 6), g = s.num(4, 6) + s.hard * 3, L = (G - g * (K + 1)) / K, link = s.int(0, 2), bed = s.pick(['leaf', 'accent', 'alt']); let x = g;
    for (let m = 0; m < K; m++) { const l = Math.min(L, 13) * s.num(0.75, 1), a = x + (L - l) / 2, c = s.num(-1, 1), w = s.num(3, 4.4), y = H(s.y((x + L / 2) / G) + s.num(-1.5, 1.5)); s.box(a, c - w, y - 1, a + l, c + w, y, 'top'); let h = y - 1, r = 0.8; for (let q = s.int(1, 3); q--;) { const t = s.num(1.5, 3.5); s.box(a + r, c - w + r * 0.8, h - t, a + l - r, c + w - r * 0.8, h, 'body'); h -= t; r += s.num(0.8, 1.3); if (l - 2 * r < 1.5) break; }
      if (s.chance(0.8)) s.tree(a + l * s.num(0.25, 0.75), c + s.pick(SIDES) * (w - 1.2), y, s.num(0.6, 1.1)); const d = s.pick(SIDES); s.box(a + 1, c + d * (w - 1.4), y, a + l - 1.5, c + d * (w - 0.2), y + s.num(0.5, 1), bed); if (s.chance(0.4)) s.deco(a + l - 1, c - d * 1, y - s.num(5, 10), a + l + 0.4, c + d * 0.6, y - 0.3, 'glass');
      if (link === 1) { const p = m ? x - g : 0; s.ramp('a', m ? p - (L - l) / 2 - 0.2 : 0, m ? s.y(p / G) : 0, a + 0.2, y - 0.1, -0.8, 0.8, 'wood'); if (m === K - 1) s.ramp('a', a + l - 0.2, y - 0.1, G, s.dy, -0.8, 0.8, 'wood'); } if (link === 2) { s.box(x - g / 2 - 1.2, -1.2, y - 3, x - g / 2 + 1.2, 1.2, s.y((x - g / 2) / G), 'alt'); } x += L + g; }
  });
  // Two rows of columns and what is left of the roof
  A('route', 'Colonnade', { tags: ['ruin', 'easy'] }, s => {
    const G = s.gap, n = s.int(6, 9), a0 = 13, h = shelf(s, a0, -3.4, 3.4, H(s.dy / 2 + s.num(-1, 2))), L = (G - 2 * a0) / (n - 1), tall = s.num(6.5, 9), sk = s.pick(['white', 'stone', 'alt']), loss = s.num(0.1, 0.45), mid = s.int(0, 2); let x = a0; const hole = s.int(2, n - 3), up = [[], []];
    for (let m = 0; m < n - 1; m++) if (m !== hole) s.box(a0 + m * L, -4, h - 1.5, a0 + m * L + L, 4, h, 'top'); s.box(a0 + L, -3, h - 4.5, G - a0 - L, 3, h - 1.5, 'body');
    for (const e of [0, 1]) { const d = SIDES[e]; for (let m = 0; m < n; m++) { const a = clamp(a0 + m * L, a0 + 1, G - a0 - 1), ok = s.r() > loss; up[e].push(ok); s.box(a - 0.9, d * 3.4, h - 1.5, a + 0.9, d * 5.2, h + (ok ? tall : s.num(1.5, 5)), sk); s.deco(a - 1.2, d * 3.2, h - 0.6, a + 1.2, d * 5.4, h + 0.5, sk); } for (let m = 0; m < n - 1; m++) if (up[e][m] && up[e][m + 1]) s.box(a0 + m * L, d * 3.1, h + tall, a0 + m * L + L, d * 5.5, h + tall + 1.4, sk); }
    for (let m = 1; m < n - 1; m++) if (up[0][m] && up[1][m] && m % 2 && mid !== 2) s.box(a0 + m * L - 1, -3.1, h + tall + 0.1, a0 + m * L + 1, 3.1, h + tall + 1.2, sk); if (mid) { const q = G / 2; for (const a of [a0 + 0.2, G - a0 - 1.8]) { s.box(a, -5.5, h + tall + 1.4, a + 1.6, 5.5, h + tall + 2.8, sk); s.box(a, -3, h + tall + 2.8, a + 1.6, 3, h + tall + 4.2, sk); s.box(a, -3.2, h + tall, a + 1.6, 3.2, h + tall + 1.4, sk); } }
  });
  // Walls across the way, each with a different hole
  A('route', 'Keyhole walls', { tags: ['flow', 'hard'] }, s => {
    const G = s.gap, K = s.int(3, 5), sk = s.pick(['body', 'alt', 'stone', 'trim']), tall = s.num(6, 11), w = 5.2; deck(s, 0, G, -3.4, 3.4); let last = -1;
    each(K, (m, u, v, t) => { const a = G * mix(0.1, 0.96, t), y = s.y(a / G), th = s.num(0.8, 1.6), T = tall + s.num(-1.5, 2); let k = s.int(0, 4); if (k === last) k = (k + 1) % 5; last = k; const P = (b0, h0, b1, h1, m2 = sk) => box(s, a - th, b0, y + h0, a + th, b1, y + h1, m2);
      if (k < 2) { const d = k ? 1 : -1; P(-d * w, -3, -d * -0.4, T); P(d * 0.4, 4.4, d * w, T); P(d * 3.4, -3, d * w, 4.4); s.deco(a - th - 0.15, d * 0.4, y + 4.1, a + th + 0.15, d * 3.4, y + 4.5, 'glow'); }
      if (k === 2) { P(-w, 1.5, w, T); for (const d of SIDES) P(d * 3.4, -3, d * w, 1.5); s.deco(a - th - 0.15, -3.4, y + 1.35, a + th + 0.15, 3.4, y + 1.8, 'glow'); }
      if (k === 3) { P(-w, -3, w, 1.1); P(-w, 5, w, T); for (const d of SIDES) P(d * 2.2, 1.1, d * w, 5); s.deco(a - th - 0.15, -2.2, y + 4.7, a + th + 0.15, 2.2, y + 5.1, 'glow'); }
      if (k === 4) { P(-w, -3, -1.8, T); P(1.8, -3, w, T); P(-1.8, T - 1.4, 1.8, T); s.deco(a - th - 0.15, -2, y + T - 1.7, a + th + 0.15, 2, y + T - 1.3, 'glow'); } });
    each(4, (m, u, v, t) => box(s, G * t - 2, -2, s.y(t) - s.int(3, 9), G * t + 2, 2, s.y(t) - 1.2, 'body'));
  });
  // Both halves are up. Jump it
  A('route', 'Drawbridge', { tags: ['gap', 'flow'] }, s => {
    const G = s.gap, gap = s.num(6, 9) + s.hard * 5, mid = G / 2 + s.num(-4, 4), l = s.int(12, 16), k = s.num(0.42, 0.66), a = mid - gap / 2, b = mid + gap / 2, ya = s.y((a - l) / G), yb = s.y((b + l) / G), up = l * k, tw = s.int(0, 2), sk = s.pick(['stone', 'body', 'alt']); let top = Math.max(ya, yb) + up; const ta = clamp(top - Math.max(0, yb - ya) * 0.5, ya + 2, ya + l * 0.72), tb = clamp(top - Math.max(0, ya - yb) * 0.5, yb + 2, yb + l * 0.72);
    s.ramp('a', 0, 0, a - l, ya, -3.4, 3.4); s.ramp('a', a - l, ya, a, ta, -3, 3, 'wood'); s.ramp('a', b, tb, b + l, yb, -3, 3, s.chance(0.6) ? 'slide' : 'wood'); s.ramp('a', b + l, yb, G, s.dy, -3.4, 3.4);
    for (const [x, y, t, e] of [[a - l, ya, ta, 1], [b + l, yb, tb, -1]]) for (const d of SIDES) { const T = Math.min(s.top - 1.5, y + up + (tw === 1 ? 2 : 6)); s.box(x - 1.5, d * 3.4, s.bottom, x + 1.5, d * 5.4, T, sk); s.box(x - 2, d * 3.1, T, x + 2, d * 5.5, T + 1.4, tw === 2 ? 'leaf' : 'accent'); each(4, (m, u, v, q) => bit(s, x + e * l * q - 0.25, d * 3.1, mix(T - 0.5, t + 0.4, q) - 0.8, x + e * l * q + 0.25 + 1, d * 3.4, mix(T - 0.5, t + 0.4, q), 'dark')); }
    if (tw) { const y = Math.min(ya, yb) - 5; box(s, mid - 6, -2, y - 2, mid + 6, 2, y, 'wood'); box(s, mid - 4, -1.2, y - 3.4, mid + 4, 1.2, y - 2, 'trim'); if (tw === 1) box(s, mid - 1, -1, y, mid + 1, 1, y + 1.2, 'accent'); }
  });
  // A row of standing slabs, a few already tipped
  A('route', 'Dominoes', { tags: ['gap', 'flow'] }, s => {
    const G = s.gap, n = Math.round(G / s.num(6, 7.5)), w = s.num(2.4, 4.6), th = 1.1 - s.hard * 0.2, tall = s.num(7, 12), wave = s.num(0, 2), q = s.r() * 6, dots = s.chance(0.6), sk = s.pick([['white', 'dark'], ['alt', 'trim'], ['accent', 'white'], ['body', 'glow']]); let tip = 0;
    each(n, (m, u, v, t) => { const a = G * t, y = s.y(t) + Math.sin(m * 0.8 + q) * wave, nx = G / n; if (!tip && m && m < n - 2 && s.chance(0.3)) { tip = 1; const y2 = s.y(t + 1 / n) + Math.sin((m + 1) * 0.8 + q) * wave; s.ramp('a', a - 3, y2 - 5.5, a + nx - th, y2 - 0.2, -w, w, sk[0], { kind: 'tree' }); s.box(a - 3.4, -w, y2 - 7, a - 1.6, w, y2 - 5.3, 'body'); return; } tip = 0;
      s.box(a - th, -w, y - tall, a + th, w, y, m % 3 ? sk[0] : 'top'); if (dots) for (let p = s.int(1, 3); p--;) { const b = s.num(-w + 0.8, w - 1.6), h = y - s.num(2, tall - 1); s.deco(a - th - 0.12, b, h - 0.8, a + th + 0.12, b + 0.9, h, sk[1]); } });
    for (const d of SIDES) deck(s, 0, G, d * (w * 0.4), d * (w * 0.4 + 1), 'trim', Math.max(-11, -tall - wave * 0.6));
  });
  // Cable cars: ride the roofs or dive through the doors
  A('route', 'Gondolas', { tags: ['air', 'gap', 'indoor'] }, s => {
    const G = s.gap, K = s.int(3, 5), l = s.num(5.5, 7.5), P = G / K, T = s.num(10, 13), sag = s.num(1, 4), col = s.pick([['accent', 'white'], ['alt', 'accent'], ['leaf', 'alt'], ['white', 'accent']]), swing = s.chance(0.5), Y = t => s.y(t) + T - sag * 4 * t * (1 - t);
    each(10, (m, u, v) => { for (const d of [0]) s.ramp('a', G * u, Y(u), G * v, Y(v), -0.4, 0.4, 'dark', RAIL); }); for (const a of [1, G - 1]) { const y = s.y(a / G); for (const d of SIDES) s.box(a - 1, d * 3.6, y - 8, a + 1, d * 5.4, y + T + 1, 'trim'); s.box(a - 1, -5.5, y + T + 1, a + 1, 5.5, y + T + 2.6, 'accent'); }
    each(K, (m, u, v, t) => { const a = G * t, y = H(Y(t) - T - 0.5 + (m % 2 && swing ? 1.5 : -0.5)), c = swing ? (m % 2 ? 1.4 : -1.4) : 0, w = 2.2, C = col[m % 2]; s.box(a - l / 2, c - w, y - 0.8, a + l / 2, c + w, y, 'trim'); for (const d of SIDES) { s.box(a - l / 2, c + d * w, y - 0.8, a + l / 2, c + d * (w + 0.5), y + 1.1, C); s.box(a - l / 2, c + d * w, y + 2.6, a + l / 2, c + d * (w + 0.5), y + 3.6, C); s.deco(a - l / 2 + 0.6, c + d * (w + 0.1), y + 1.1, a + l / 2 - 0.6, c + d * (w + 0.4), y + 2.6, 'glass'); for (const e of SIDES) s.box(a + e * (l / 2 - 0.6), c + d * w, y + 1.1, a + e * (l / 2), c + d * (w + 0.5), y + 2.6, C); } s.box(a - l / 2 - 0.4, c - w - 0.6, y + 3.6, a + l / 2 + 0.4, c + w + 0.6, y + 4.4, C); s.box(a - 1, c - 0.8, y + 4.4, a + 1, c + 0.8, y + 5.2, 'dark', RAIL); s.deco(a - 0.25, Math.min(0, c) - 0.25, y + 5.2, a + 0.25, Math.max(0, c) + 0.25, Y(t) - 0.8, 'dark'); });
    each(K - 1, (m, u, v, t) => { const a = P * (m + 1); if (s.chance(1 - s.hard)) s.box(a - 1.2, -1.2, s.y(a / G) - 5, a + 1.2, 1.2, s.y(a / G) - 1, 'top'); });
  });
  // Running down somebody's spine
  A('route', 'Backbone', { tags: ['ruin', 'flow'] }, s => {
    const G = s.gap, n = s.int(8, 12), P = G / n, bone = s.pick(['white', 'white', 'stone', 'alt']), arch = s.num(-3, 5), ribs = s.num(4, 10), skull = s.pick([0, 1, 2]), wig = s.num(0, 2), q = s.r() * 6, gapy = s.num(0.8, 1.6) + s.hard;
    each(n, (m, u, v, t) => { const a = G * t, y = s.y(t) + Math.sin(t * PI) * arch, c = Math.sin(t * 7 + q) * wig, l = P / 2 - gapy / 2, f = 0.7 + Math.sin(t * PI) * 0.5; s.box(a - l, c - 1.8, y - 2.4, a + l, c + 1.8, y, bone); s.box(a - 0.7, c - 0.5, y, a + 0.7, c + 0.5, y + 1.1, bone); if (m % 2 || n < 10) for (const d of SIDES) { const e = clamp(c + d * 1.8, -4, 4); s.box(a - 0.7, e, y - 2, a + 0.7, d * 5.4, y - 0.9, bone); s.box(a - 0.7, d * 4.4, y - 2 - ribs * f, a + 0.7, d * 5.4, y - 2, bone); s.deco(a - 0.6, d * 2.6, y - 2.6 - ribs * f, a + 0.6, d * 4.6, y - 1.6 - ribs * f, bone); } s.deco(a + l, c - 1, y - 2, Math.min(G, a + P / 2 + gapy / 2), c + 1, y - 1, 'trim'); });
    if (skull) { const a = skull === 1 ? 1 : G - 8, y = s.y((a + 3) / G); for (const d of SIDES) { s.box(a, d * 2.6, y - 4, a + 7, d * 5.4, y + 3.4, bone); s.deco(a + 2, d * 3, y + 0.8, a + 4.5, d * 5.5, y + 2.8, 'dark'); } s.box(a, -5.4, y + 4, a + 7, 5.4, y + 6.6, bone); for (const d of SIDES) s.box(a, d * 2.6, y + 3.4, a + 7, d * 5.4, y + 4, bone); }
  });
  // Straight across a giant wheel, or over the top of it
  A('route', 'Great wheel', { tags: ['tall', 'flow'] }, s => {
    const G = s.gap, R = s.num(11, 13.5), c = G / 2 + s.num(-6, 6), h = s.y(c / G) + s.num(0, 1.5), two = s.chance(0.5), sk = s.pick(['accent', 'alt', 'body', 'white']), th = s.num(2, 3), tail = s.int(0, 2), yc = s.y(c / G);
    s.ramp('a', 0, 0, c - 3, yc, -1.8, 1.8, 'top'); s.ramp('a', c + 3, yc, G, s.dy, -1.8, 1.8, 'top'); s.box(c - 3, -2.8, yc - 3, c + 3, 2.8, yc, 'trim');
    for (const d of two ? SIDES : [1]) wheel(s, c, h, R, two ? d * 2.6 : -5.2, two ? d * 5 : -2, th, sk); if (!two) for (const b of [[2, 5.2]]) wheel(s, c, h, R * 0.72, b[0], b[1], 1.6, 'trim'); for (const d of SIDES) { s.deco(c - 0.6, d * 3, h - R + 1, c + 0.6, d * 4.2, h + R - 1, 'trim'); }
    each(6, q => { const x = q * PI / 3 + 0.3, a = c + Math.cos(x) * (R + 1), y = h + Math.sin(x) * (R + 1); bit(s, a - 1.2, 2.4, y - 1.2, a + 1.2, 5.3, y + 1.2, q % 2 ? 'accent' : 'glow'); if (two) bit(s, a - 1.2, -5.3, y - 1.2, a + 1.2, -2.4, y + 1.2, q % 2 ? 'accent' : 'glow'); });
    if (tail) for (const a of [c - R - 4, c + R + 4]) { const y = s.y(a / G); if (a < 4 || a > G - 4) continue; if (tail === 1) box(s, a - 1.5, -1.5, s.bottom, a + 1.5, 1.5, y - 1.1, 'body'); else for (const d of SIDES) box(s, a - 1.5, d * 1.8, y - 4, a + 1.5, d * 4, y + s.num(1.5, 3.5), 'body'); }
  });
  // Huts on stilts, porch to porch
  A('route', 'Stilt village', { tags: ['easy', 'gap'] }, s => {
    const G = s.gap, K = s.int(4, 6), g = s.num(3, 4.5) + s.hard * 3, L = (G - g * (K + 1)) / K, hat = s.int(0, 2), wallM = s.pick(['wood', 'alt', 'white', 'accent']), roofM = s.pick(['leaf', 'body', 'accent', 'dark']); let x = g, d = s.pick(SIDES);
    for (let m = 0; m < K; m++) { const y = H(s.y((x + L / 2) / G) + s.num(-1.2, 1.2)), l = Math.min(L, 9), a = x + (L - l) / 2, up = s.num(2.6, 4.4); s.box(a, -3.8, y - 0.8, a + l, 3.8, y, 'wood'); s.box(a + 1.2, d * 0.4, y, a + l - 1, d * 3.8, y + up, wallM); if (hat === 0) { s.box(a + 0.4, d * -0.6, y + up, a + l - 0.2, d * 4.8, y + up + 0.9, roofM); s.box(a + 1.6, d * 0.8, y + up + 0.9, a + l - 1.4, d * 3.4, y + up + 1.8, roofM); } if (hat === 1) { s.box(a + 0.8, d * 0, y + up, a + l - 0.6, d * 4.2, y + up + 0.6, roofM); if (m % 2) s.box(a + 2, d * 1.4, y + up + 0.6, a + 3.4, d * 2.8, y + up + 3, 'stone'); } if (hat === 2) for (let q = 0; q < 3; q++) s.box(a + 0.4 + q, d * (-0.4 + q * 0.5), y + up + q * 1.1, a + l - 0.2 - q, d * (4.6 - q * 0.5), y + up + 1.1 + q * 1.1, q % 2 ? 'accent' : roofM);
      s.deco(a + 2.4, d * 0.25, y, a + 3.8, d * 0.45, y + 2, 'dark'); s.deco(a + l - 2.8, d * 0.25, y + 1, a + l - 1.6, d * 0.45, y + 2, 'glow'); for (const e of SIDES) for (const p of [a + 0.6, a + l - 1.4]) s.box(p, e * 2.4, s.bottom, p + 0.8, e * 3.2, y - 0.8, 'wood', RAIL); if (s.chance(0.5)) s.box(x - g / 2 - 0.9, -d * 2.4, y - 3, x - g / 2 + 0.9, -d * 0.6, s.y((x - g / 2) / G), 'alt'); if (s.chance(0.7)) d = -d; x += L + g; }
  });
  // Up the steps of a pyramid, down the slide on its back
  A('route', 'Pyramid pass', { tags: ['flow', 'climb'] }, s => {
    const G = s.gap, K = s.int(1, 2), L = G / K, sk = s.pick(['stone', 'body', 'top', 'alt']), rise = s.pick([1, 1.1, 1.2]), flip = s.chance(0.3); for (let m = 0; m < K; m++) { const x = m * L, y0 = s.y(m / K), y1 = s.y((m + 1) / K), a = s.num(5, 8), n = clamp(Math.floor((L * (K > 1 ? 0.36 : 0.42) - a) / 2.2), 2, K > 1 ? 6 : 10), tr = (L * 0.44 - a) / n, T = y0 + n * rise; s.ramp('a', x, y0, x + a, y0, -3, 3, 'top');
      for (let q = 0; q < n; q++) s.box(x + a + q * tr, -5.4 + q * (4 / n), y0 - (q ? 1 : 3), x + L * 0.56 - 0 - q * 0.3, 5.4 - q * (4 / n), y0 + (q + 1) * rise, q % 3 === 2 ? 'alt' : sk); const p = x + L * 0.56, e = x + L - (m < K - 1 ? 0 : 0), h = [T, mix(T, y1, 0.62), y1 + 0.4]; s.ramp('a', p, h[0], mix(p, e, 0.5), h[1], -2.2, 2.2, 'slide'); s.ramp('a', mix(p, e, 0.5), h[1], e, y1, -2.2, 2.2, 'slide');
      box(s, p, -4, y0 - 3, mix(p, e, 0.35), 4, mix(T, h[1], 0.7) - 1.2, sk); box(s, x + a + 3, -3.6, y0 - s.int(5, 7), mix(p, e, 0.2), 3.6, y0 - 1, 'body'); box(s, x + a + 7, -2, y0 - s.int(8, 11), p - 2, 2, y0 - 5, 'body'); const c = x + L * 0.5; if (flip) { for (const d of SIDES) box(s, c - 1, d * 2.4, T - 1, c + 1, d * 3.8, T + 5, 'accent'); box(s, c - 1, -3.8, T + 5, c + 1, 3.8, T + 6.4, 'accent'); } else s.hoop(p + 5, 0, T + 1.6, 'a', 2.8); }
  });
}
