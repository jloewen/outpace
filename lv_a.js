// Levels 1 to 5. Frame: a = forward, b = right, h = up, all from the cursor.
{
  const P = World.PAT, add = Levels.add;

  // ---------- 1. Harbour Run: rooftops, an aqueduct and sails over a bright sea ----------
  add({ id: 'harbour', par: 33, name: 'Harbour Run', pal: 'Riviera', pats: ['tile', 'plain', 'blotch', 'stripe', 'voxel'], seed: 11, sea: -44, clear: 1,
    build(S) {
      const house = (a0, b0, a1, b1, h, o = {}) => { const wall = o.m || S.pick(['alt', 'white', 'alt', 'stone', 'accent']); S.box(a0, b0, S.low - 1, a1, b1, h - 1, wall); S.box(a0 - 0.6, b0 - 0.6, h - 1, a1 + 0.6, b1 + 0.6, h, o.roof || 'body'); for (let y = h - 5; y > Math.max(S.low, h - 26); y -= 6) for (let a = a0 + 2.5; a < a1 - 2; a += 5) for (const b of [b0 - 0.15, b1 - 0.1]) S.deco(a, b, y, a + 1.8, b + 0.25, y + 2.6, S.chance(0.8) ? 'dark' : 'glow'); };
      const town = L => { S.sprinkle(9, 0, L, 34, 120, 14, s => { const w = s.int(8, 14), d = s.int(8, 14), h = s.int(-14, 24); house(-w, -d, w, d, h); if (s.chance(0.5)) { s.box(-3, -3, h, 3, 3, h + 6, 'white'); s.box(-4, -4, h + 6, 4, 4, h + 8, 'body'); s.box(-2, -2, h + 8, 2, 2, h + 10, 'accent'); } }); S.sprinkle(3, 0, L, 40, 130, 10, s => { s.box(-9, -3, s.low, 9, 3, s.low + 3, 'wood'); s.box(-0.6, -0.6, s.low + 3, 0.6, 0.6, s.low + 24, 'dark', { thin: true }); s.box(-7, -0.3, s.low + 6, 6, 0.3, s.low + 21, 'white'); }); };
      const roofs = (n, dh = 0, gap = 8) => { let a = 0, h = 0; for (let q = 0; q < n; q++) { const l = S.int(15, 22), g = q ? S.num(gap - 1, gap + 3) : 0; a += g; h += q ? dh + S.pick([-1.5, 0, 1.5]) : 0; const b = S.num(-3, 3); house(a, b - 7, a + l, b + 7, h); S.way(a + 2, b * 0.6, h); S.way(a + l - 1, b * 0.6, h); if (S.chance(0.6)) { const c = b + S.pick([-4.5, 4.5]); S.box(a + l / 2 - 1.2, c - 1.2, h, a + l / 2 + 1.2, c + 1.2, h + 4, 'white'); } if (S.chance(0.5)) S.deco(a + 3, b + 7.6, h - 5, a + 10, b + 10, h - 4.4, 'accent'); a += l; } town(a); S.go(a, 0, h); };
      const aqueduct = L => { S.box(0, -4.5, -2, L, 4.5, 0, 'top'); for (const s of [-1, 1]) S.box(0, s * 5 - 0.5, -2, L, s * 5 + 0.5, 0.7, 'stone'); for (let a = 6; a < L; a += 18) { S.box(a - 2.5, -4, S.low - 1, a + 2.5, 4, -2, 'stone'); S.box(a + 2.5, -3.8, -6, a + 15.5, 3.8, -4.5, 'stone'); S.box(a + 2.5, -3.6, -9, a + 5, 3.6, -6, 'stone'); S.box(a + 13, -3.6, -9, a + 15.5, 3.6, -6, 'stone'); } S.boost(6, -3, 18, 3, 0, 34); for (let a = 40; a < L - 8; a += 24) S.box(a, -4.5, 0, a + 1.5, S.pick([0, 4.5]), 1.2, 'accent'); S.way(20, 0, 0); S.mark(52, 0, 0, 4.5); S.way(74, 0, 0); town(L); S.go(L, 0, 0); };
      const quay = (drop = 24) => { S.box(0, -7, -2, 8, 7, 0, 'top'); S.slide(8, 0, 78, -drop, { w: 10, rail: true }); S.box(78, -8, -drop - 2, 104, 8, -drop, 'top'); for (const a of [80, 90, 100]) for (const s of [-1, 1]) S.box(a, s * 7 - 0.7, S.low, a + 1.4, s * 7 + 0.7, -drop - 2, 'wood'); S.launch(104, 0, -drop, 10, 0.82); S.aim(118, 0, -drop + 3, 127, [130, 0, -drop + 33]); S.hoops([[130, 0, -drop + 34], [150, 0, -drop + 36], [170, 0, -drop + 30]], { tier: n => n === 1 ? 2 : 1, cap: 48 }); const h = -drop + 18; house(182, -10, 226, 10, h); S.way(190, 0, h); town(200); S.go(226, 0, h); };
      const sails = n => { for (let q = 0; q < n; q++) { const a = 6 + q * 26, s = q & 1 ? 1 : -1; S.box(a + 2, s * 5 - 0.6, S.low, a + 3.2, s * 5 + 0.6, 17, 'wood'); S.wall(a, s * 5 - 0.5, -3, a + 17, s * 5 + 0.5, 13); S.box(a - 4, -4, S.low, a + 18, 4, S.low + 4, 'wood'); S.way(a + 8, s * 3.6, 2); S.box(a + 17.5, -3.5, -2, a + 24, 3.5, 0, 'top'); S.box(a + 20, -1, S.low + 4, a + 21.5, 1, -2, 'wood'); S.way(a + 20, 0, 0); if (q === n >> 1) S.mark(a + 22, 0, 0, 3.6, { back: 3, high: 16 }); } town(n * 26); S.go(n * 26 + 4, 0, 0); };
      const alley = () => { let a = 0, h = 0; for (let q = 0; q < 3; q++) { house(a, -8, a + 10, 8, h); S.ramp(a + 10, h, a + 26, h + 10, -5, 5, 'top'); S.rush(a + 10, a + 26, 10, -5, 5, { h, easy: true, min: 20 }); S.box(a + 10, -9, S.low, a + 26, -5.5, h + 8 + q, 'alt'); S.box(a + 10, 5.5, S.low, a + 26, 9, h + 5 + q, 'white'); S.way(a + 10, 0, h); S.way(a + 26, 0, h + 10); a += 26; h += 10; } house(a, -8, a + 14, 8, h); town(a); S.go(a + 14, 0, h); };
      S.gate('start'); roofs(4); aqueduct(110); quay(); S.gate(); S.curve(1, 62); S.box(0, -9, -2, 12, 9, 0, 'top'); S.go(12, 0, 0); alley(); roofs(4, -1); sails(4); S.gate(); S.curve(-1, 54); S.box(0, -9, -2, 12, 9, 0, 'top'); S.go(12, 0, 0);
      quay(22); aqueduct(90); roofs(4, 0, 10); S.gate(); S.curve(1, 40, { tier: 2 }); S.box(0, -9, -2, 12, 9, 0, 'top'); S.go(12, 0, 0); sails(5); alley(); S.gate(); quay(38); roofs(5, 0, 11); aqueduct(110); S.gate(); S.curve(-1, 60); S.box(0, -9, -2, 12, 9, 0, 'top'); S.go(12, 0, 0); roofs(3, 1); quay(30); sails(3);
      S.gate('finish', { w: 12, len: 40 }); S.box(-4, 14, S.low, 6, 24, 34, 'white'); S.box(-5, 13, 34, 7, 25, 36, 'body'); S.box(-2, 16, 36, 4, 22, 44, 'glow'); S.box(-5, 13, 44, 7, 25, 47, 'body');
      S.sea([0x3aa6d8, P.blotch, 0x3aa6d8]);
    } });

  // ---------- 2. Skyline Elevator: up and across three sunset towers ----------
  add({ id: 'elevator', par: 48, name: 'Skyline Elevator', pal: 'Miami', free: true, pats: ['voxel', 'window', 'voxel', 'glow', 'panel'], seed: 22, sea: -60, clear: 1.05, fall: 60,
    build(S) {
      const LEN = 130, R = 30, LANE = 18.5, W = 9.25, TOP = 62, towers = [];
      // Build something as if the cursor stood b to the side
      const lane = (b, fn) => { const F = { ...S.f }, p = S.at(0, b, 0); S.f.x = p[0]; S.f.z = p[2]; fn(); Object.assign(S.f, F); };
      const deck = (a0, a1, h, w = W, m = 'top') => S.box(a0, -w, h - 2, a1, w, h, m);
      // One way up each: from the floor at 0 to a deck that starts at TOP, H higher
      const ways = {
        pad(H) { deck(0, 46, 0); S.pad(36, 0, 0.3, H + 8, 11); S.way(28, 0, 0); S.way(36, 0, 0.3); S.way(48, 0, H * 0.7); S.way(58, 0, H + 5); },
        launch(H) { deck(0, 22, 0); S.launch(20, 0, 0, 12, 0.92 + (H - 34) * 0.012); S.aim(33, 0, 3, 43, [73, 0, H], true); S.way(52, 0, H + 5); },
        wind(H) { deck(0, 44, 0); S.wind(43, -8, -4, 60, 8, H + 7, [0, 0, 36]); S.box(43, -8.5, -6, 60, 8.5, -5, 'glass'); for (const a of [43, 59]) for (const s of [-1, 1]) S.box(a, s * 8.5 - 0.5, -5, a + 1, s * 8.5 + 0.5, H - 3, 'white', { thin: true }); S.way(42, 0, 0); S.way(51, 0, 3); S.way(51, 0, H); S.way(58, 0, H + 4); },
        kick(H) { deck(0, TOP, 0); S.wall(44, -5, 0, 61, -4, H + 7); S.wall(44, 4, 0, 61, 5, H + 4); S.box(43, -8, 0, 61, -5, H + 9, 'body'); S.box(43, 5, 0, 61, 8, H + 6, 'body'); S.shaft(52, 4, H); S.way(58, 0, H + 1); S.box(TOP + 0.3, -7, 0, TOP + 5, 7, H - 2, 'stone'); },
        hoops(H) { deck(0, 46, 0); S.pad(39, 0, 0.3, H + 8, 8); S.hoops([[24, 0, 2.6], [35, 1, 9], [45, 0, H * 0.42], [52, -2, H * 0.74], [58, 0, H + 5], [70, 0, H + 6]], { cap: n => n === 5 ? 24 : 46, tier: n => n === 0 ? 2 : 1 }); },
        ledges(H) { deck(0, 16, 0); const n = Math.ceil(H / 3.4); for (let q = 1; q <= n; q++) { const a = 11 + q * 51 / n, b = 4.5 * Math.sin(q * 0.6), h = H * q / n; S.box(a, b - 4.5, h - 1.6, a + 51 / n - 0.2, b + 4.5, h, q & 1 ? 'alt' : 'leaf'); S.way(a + 2, b, h); } },
        pads(H) { deck(0, 24, 0); for (let q = 0; q < 3; q++) { const a = 29 + q * 11, h = q * H / 3 + 0.3, b = q & 1 ? 3 : -3; S.pad(a, b, h, q === 2 ? H / 3 + 8 : H / 3 + 5, 8); S.box(a - 1, b - 1, h - 14, a + 1, b + 1, h - 1.5, 'white', { thin: true }); S.way(a, b, h); S.way(a + 5, 0, h + H / 3 + 4); } },
        // Down first: the slide gives you the speed, the lip turns it into height
        dip(H) { deck(0, 6, 0); S.slide(6, 0, 26, -11, { w: 14, lip: 0.1, run: 0.4, n: 8 }); S.launch(26, 0, -11, 14, 1); S.aim(39, 0, -8, 48, [74, 0, H], true); S.way(56, 0, H + 5); }
      };
      // A storey: the main way straight ahead, another beside it on the tower side, and far out on the open side a ramp only speed can climb
      const storey = (mid, alt, H, out) => {
        const n = S.route.length, runs = []; const take = fn => { fn(); runs.push(S.route.splice(n)); };
        take(() => ways[mid](H)); take(() => lane(-out * LANE, () => { S.way(4, 0, 0); ways[alt](H); S.way(TOP + 8, 0, H); }));
        take(() => lane(out * LANE, () => { deck(0, 42, 0); S.way(4, 0, 0); S.boost(8, -5, 20, 5, 0, 38); S.rush(40, 104, H, -7, 7, { min: 32, lip: 0.2 }); deck(103.5, LEN, H); S.way(108, 0, H); }));
        const b0 = Math.min(W, -out * (LANE + W)), b1 = Math.max(-W, -out * (LANE + W)), lo = Math.min(b0, b1, -W), hi = Math.max(b0, b1, W); S.box(TOP, lo, H - 2, LEN, hi, H, 'top'); S.box(TOP + 6, lo + 2, H - 8, LEN - 2, hi - 2, H - 2, 'body');
        for (const b of [0, -out * LANE]) { S.wall(TOP - 0.4, b - 9, 0.5, TOP + 0.6, b + 9, H - 2.2); S.soft(TOP - 14, b - 9, 1, TOP + 1, b + 9, H + 5); }
        S.box(LEN * 0.6, lo - 0.5, H - 1.4, LEN, lo, H - 0.4, 'accent'); S.box(LEN * 0.6, hi, H - 1.4, LEN, hi + 0.5, H - 0.4, 'accent'); S.boost(104, -4, 118, 4, H, 36); // speed for the bend, and for the next ramp
        const pick = Levels.way || 0; runs.forEach((r, k) => { if (k !== pick) S.keep.push(...r); }); S.route.push(...runs[pick]); S.way(LEN - 24, 0, H); S.go(LEN, 0, H);
      };
      const check = () => S.gate('check', { stay: true, bare: true, tall: true, side: 38, up: 110 });
      const tower = (turn, list, last) => { towers.push({ p: S.at(LEN / 2, turn * (LEN / 2 + R), 0), y: S.f.y }); list.forEach(([mid, alt, H], n) => { if (n || towers.length > 1) check(); storey(mid, alt, H, -turn); if (!last || n < list.length - 1) S.curve(turn, R, { wi: turn < 0 ? 10 : 10, wo: 28, off: 0, deep: 5, under: 'white', legs: false }); }); towers[towers.length - 1].top = S.f.y; };
      // Across to the next tower: down a long slide, off the lip, through the hoops
      const leap = D => { check(); S.box(0, -28, -2, 12, 28, 0, 'top'); S.slide(12, 0, 112, -D, { w: 16, rail: true }); S.box(112, -10, -D - 2, 138, 10, -D, 'top'); S.boost(116, -5, 126, 5, -D, 40); S.launch(136, 0, -D, 12, 0.9); S.aim(150, 0, -D + 3, 159, [168, 0, -D + 34]); S.hoops([[168, 0, -D + 35], [192, 9, -D + 39], [216, -9, -D + 39], [240, 0, -D + 30]], { cap: 52, tier: n => n === 0 ? 2 : 1, rad: 5 }); const h = -D + 18; S.box(250, -20, h - 2, 304, 20, h, 'top'); S.box(254, -17, h - 9, 300, 17, h - 2, 'body'); S.way(262, 0, h); S.go(304, 0, h); };
      // Or carried over by the wind
      const ride = (L, up) => {
        check(); S.box(0, -28, -2, 14, 28, 0, 'top'); S.way(12, 0, 0); const mid = a => { const t = S.clamp((a - 14) / L, 0, 1); return [10 * Math.sin(t * Math.PI * 2), 5 + up * t]; }, gates = [];
        for (let q = 0; q < 5; q++) { const a = 14 + L * (q + 0.6) / 5, [b, h] = mid(a), s = q & 1 ? 1 : -1; gates.push({ a, b: b + s * 4, h }); S.way(a, b, h - 0.9); for (const e of [-1, 1]) S.deco(a, b + e * 17 - 1, h - 14, a + 2, b + e * 17 + 1, h + 14, 'leaf'); S.deco(a, b - 18, h + 14, a + 2, b + 18, h + 16, 'accent'); for (const e of [-1, 1]) { S.deco(a, b + s * 4 + e * 3.4 - 0.3, h - 3.7, a + 0.6, b + s * 4 + e * 3.4 + 0.3, h + 3.7, 'hoop2'); S.deco(a, b + s * 4 - 3.4, h + e * 3.4 - 0.3, a + 0.6, b + s * 4 + 3.4, h + e * 3.4 + 0.3, 'hoop2'); } }
        S.stream(14, 14 + L, mid, gates); for (let k = 0; k < L / 4; k++) { const a = 14 + S.num(0, L - 6), [b, h] = mid(a), x = b + S.num(-10, 10), y = h + S.num(-6, 8); S.deco(a, x, y, a + 5, x + 0.2, y + 0.2, 'white'); }
        S.box(L + 18, -22, up - 2, L + 74, 22, up, 'top'); S.box(L + 22, -18, up - 9, L + 70, 18, up - 2, 'body'); S.way(L + 32, 0, up); S.go(L + 74, 0, up);
      };
      S.gate('start', { stay: true, bare: true });
      tower(-1, [['pad', 'ledges', 36], ['launch', 'wind', 38], ['hoops', 'kick', 42], ['wind', 'pads', 42]]); leap(30);
      tower(1, [['dip', 'ledges', 40], ['pad', 'kick', 42], ['pads', 'hoops', 45], ['launch', 'wind', 44]]); ride(210, 26);
      tower(-1, [['wind', 'kick', 44], ['dip', 'hoops', 46], ['ledges', 'launch', 44], ['pad', 'wind', 48]], true);
      S.gate('finish', { stay: true, w: 9, len: 30, tall: true, side: 29, up: 60 }); S.box(0, -28, -2, 34, 28, 0, 'top');
      // The towers themselves, in stacked blocks that step in and out, never past the ledges
      const keep = { ...S.f }; Object.assign(S.f, { x: 0, y: 0, z: 0, d: 0 });
      towers.forEach((T, m) => { Object.assign(S.f, { x: T.p[0], z: T.p[2] }); let y = -60, q = m; while (y < T.top + 24) { const h = S.int(24, 44), w = [58, 53, 60, 50][q % 4]; S.box(-w, -w, y, w, w, y + h, ['body', 'alt', 'body', 'stone'][q % 4]); S.box(-w - 0.8, -w - 0.8, y + h - 1.5, w + 0.8, w + 0.8, y + h, q & 1 ? 'accent' : 'leaf'); y += h; q++; } S.box(-26, -26, y, 26, 26, y + 40, 'alt'); S.box(-1.5, -1.5, y + 40, 1.5, 1.5, y + 80, 'accent', { thin: true }); });
      Object.assign(S.f, { x: towers[1].p[0], z: towers[1].p[2] }); for (let n = 0; n < 60; n++) { const a = n * 2.4, d = 210 + (n * 67) % 520, w = 14 + (n * 7) % 12, h = 60 + (n * 131) % 420; S.far(Math.cos(a) * d * 0.7, Math.sin(a) * d * 1.4, 0, w, s => { s.box(-w, -w, -60, w, w, h, n % 3 ? 'body' : 'alt'); s.box(-w - 0.8, -w - 0.8, h - 3, w + 0.8, w + 0.8, h, n % 2 ? 'accent' : 'leaf'); s.box(-w * 0.5, -w * 0.5, h, w * 0.5, w * 0.5, h + 18, 'alt'); }); }
      Object.assign(S.f, keep); S.sea([0x6a4fd0, P.checker, 0x6a4fd0]);
    } });

  // ---------- 3. Terminal Drop: a kilometre down, in and out of six wells ----------
  add({ id: 'drop', par: 66, name: 'Terminal Drop', pal: 'Phosphor', free: true, pats: ['tile', 'panel', 'voxel', 'glow', 'rib'], seed: 33, clear: 1.05, fall: 60, lamp: 'neon',
    build(S) {
      const R = 24, W = R + 5, frame = (a0, b0, a1, b1, h) => { for (const [x0, y0, x1, y1] of [[a0 - 1, b0 - 1, a1 + 1, b0], [a0 - 1, b1, a1 + 1, b1 + 1], [a0 - 1, b0, a0, b1], [a1, b0, a1 + 1, b1]]) S.deco(x0, y0, h - 0.5, x1, y1, h + 0.5, 'glow'); };
      const ahead = (a, fn) => { const F = { ...S.f }, p = S.at(a, 0, 0); S.f.x = p[0]; S.f.z = p[2]; fn(); Object.assign(S.f, F); };
      const deep = L => S.sprinkle(9, 0, L, 76, 230, 24, s => { const w = s.int(9, 20), h = s.int(-50, 60); s.box(-w, -w, -190, w, w, h, s.pick(['body', 'alt', 'stone'])); s.box(-w - 0.8, -w - 0.8, h - 2, w + 0.8, w + 0.8, h, 'top'); for (const e of [-1, 1]) s.deco(e * w * 0.5 - 0.7, w - 0.1, h - 60, e * w * 0.5 + 0.7, w + 0.2, h - 6, 'glow'); });
      const floor = (a0, a1, w, h = 0) => { S.box(a0, -w, h - 2, a1, w, h, 'top'); S.box(a0 + 1, -w + 1, h - 7, a1 - 1, w - 1, h - 2, 'body'); for (const s of [-1, 1]) S.deco(a0, s * w - 0.2, h - 1.2, a1, s * w + 0.2, h - 0.5, 'glow'); };
      // Things to fall past. Each is built round the middle of the well
      const hole = (h, a, b, w, m = 'top') => { const a0 = a - w / 2, a1 = a + w / 2, b0 = b - w / 2, b1 = b + w / 2; S.box(-R, -R, h - 3, R, b0, h, m); S.box(-R, b1, h - 3, R, R, h, m); S.box(-R, b0, h - 3, a0, b1, h, m); S.box(a1, b0, h - 3, R, b1, h, m); frame(a0, b0, a1, b1, h); S.way(a, b, h); };
      const kinds = {
        half(h, q) { const s = q % 4, m = s & 1 ? 'alt' : 'body'; if (s < 2) S.box(s ? 0 : -R, -R, h - 4, s ? R : 0, R, h, m); else S.box(-R, s === 2 ? 0 : -R, h - 4, R, s === 2 ? R : 0, h, m); const c = [[12, 0], [-12, 0], [0, -12], [0, 12]][s], e = s < 2 ? [s ? -0.6 : 0, -R, s ? 0 : 0.6, R] : [-R, s === 2 ? -0.6 : 0, R, s === 2 ? 0 : 0.6]; S.deco(e[0], e[1], h - 1, e[2], e[3], h + 0.4, 'glow'); S.way(c[0], c[1], h); },
        hole(h, q) { hole(h, [0, 10, -10, 12, -6][q % 5], [0, -9, 10, 6, -12][q % 5], 17 - (q % 3) * 1.2, q & 1 ? 'top' : 'stone'); },
        beams(h, q) { for (let k = -1; k <= 1; k++) { const c = k * 14 + (q & 1 ? 3 : 0); if (q % 2) S.box(c - 2.2, -R, h - 4, c + 2.2, R, h, 'accent'); else S.box(-R, c - 2.2, h - 4, R, c + 2.2, h, 'leaf'); } S.way(q % 2 ? 10 : 0, q % 2 ? 0 : 7, h); },
        grid(h) { for (const c of [-15, 0, 15]) { S.box(c - 1.8, -R, h - 3, c + 1.8, R, h, 'stone'); S.box(-R, c - 1.8, h - 5.9, R, c + 1.8, h - 3, 'alt'); } S.way(7.5, 7.5, h); },
        core(h, q) { const w = 11 + (q % 3) * 1.5; S.box(-w, -w, h - 6, w, w, h, 'alt'); S.box(-w + 4, -w + 4, h, w - 4, w - 4, h + 4, 'accent'); for (const s of [-1, 1]) { S.deco(-w - 0.6, s * w - 0.3, h - 1.2, w + 0.6, s * w + 0.3, h + 0.3, 'glow'); S.deco(s * w - 0.3, -w, h - 1.2, s * w + 0.3, w, h + 0.3, 'glow'); } const e = [[18.5, 0], [0, 18.5], [-18.5, 0], [0, -18.5]][q % 4]; S.way(e[0], e[1], h + 6); S.way(e[0], e[1], h - 6); },
        fins(h) { for (let k = 0; k < 4; k++) { const y = h - k * 10; if (k < 2) S.box(k ? 7 : -R, -R, y - 2, k ? R : -7, R, y, 'leaf'); else S.box(-R, k === 2 ? 7 : -R, y - 2, R, k === 2 ? R : -7, y, 'body'); } S.way(0, 0, h); S.way(0, 0, h - 32); },
        quad(h, q) { const [x, y] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][q % 4]; S.box(x > 0 ? -R : 0, -R, h - 3, x > 0 ? 0 : R, R, h, 'stone'); S.box(x > 0 ? 0 : -R, y > 0 ? -R : 0, h - 3, x > 0 ? R : 0, y > 0 ? 0 : R, h, 'stone'); frame(x > 0 ? 1 : -R + 1, y > 0 ? 1 : -R + 1, x > 0 ? R - 1 : -1, y > 0 ? R - 1 : -1, h); S.way(x * 12, y * 12, h); }
      }; const seen = {};
      // Second ways down, beside a well: no faster than falling, just a different ride. s = which side, E = how far down, L = how far along
      const ledges = (s, n, D, wall) => { for (let q = 0; q < n; q++) { const a = 14 + q * 20, h = -D * (q + 1), b = s * (q & 1 ? 40 : 48); S.box(a, b - 7, h - 2, a + 17, b + 7, h, q & 1 ? 'alt' : 'top'); S.box(a + 1, b - 6, h - 12, a + 16, b + 6, h - 2, 'body'); S.deco(a, b - 7.1, h - 1, a + 17, b + 7.1, h - 0.4, 'glow'); if (wall) S.wall(a - 14, s * 57 - 1, h, a + 10, s * 57 + 1, h + 20); S.way(a + 5, b, h); S.way(a + 14, b, h); } };
      const steep = { w: 12, rail: 1, railM: 'accent', lip: 0.06, run: 0.2 }, outer = {
        // Ledges down to one long winding chute
        chute(s, E, L) { ledges(s, 3, 22); S.slide(70, -70, L, -E, { ...steep, n: 30, bend: t => s * (45 + 9 * Math.sin(t * Math.PI * 2)) }); },
        // Two chutes with a gap to fly across
        gap(s, E, L) { S.slide(0, 0, L * 0.47, -E * 0.46, { ...steep, n: 18, b: s * 45 }); S.slide(L * 0.55, -E * 0.52, L, -E, { ...steep, w: 16, n: 18, b: s * 45 }); },
        // Two bigger drops, with a red wall to run along, then a wide chute
        steps(s, E, L) { ledges(s, 2, 36, true); S.slide(50, -78, L, -E, { ...steep, w: 16, n: 20, b: s * 45 }); }
      };
      // A well in a wide square. You drop in, and the bottom is one big scoop that turns the fall into speed. out = a second way down on that side
      const well = (row, o = {}) => {
        const list = row.split(' '), D = 46 + list.reduce((s, k) => s + (k === 'fins' ? 66 : 38), 0) + (o.end ? 10 : 34), n0 = S.route.length;
        S.box(-22, -W - 26, -2, 0, W + 26, 0, 'top'); for (let k = 0; k < 12; k++) S.deco(-3, -R + k * 4, 0, 0.1, -R + k * 4 + 4, 0.12, k & 1 ? 'dark' : 'up'); for (const a of [-1.5, 2 * R + 3.5]) for (const s of [-1, 1]) for (let k = 0; k < 5; k++) S.deco(a - 1.2, s * (R + 2.5) - 1.2, k * 3, a + 1.2, s * (R + 2.5) + 1.2, k * 3 + 3, k & 1 ? 'dark' : 'up');
        S.deco(2 * R + 2, -13, 9, 2 * R + 3, 13, 33, 'dark'); for (let k = 0; k < 9; k++) S.deco(2 * R + 1.6, -(k + 1) * 1.15, 11 + k * 1.2, 2 * R + 2, (k + 1) * 1.15, 12.2 + k * 1.2, 'up'); S.deco(2 * R + 1.6, -4, 21.8, 2 * R + 2, 4, 31, 'up'); for (const s of [-1, 1]) S.deco(2 * R + 2, s * 11 - 0.8, 0, 2 * R + 3, s * 11 + 0.8, 9, 'dark'); // a big arrow: down here
        S.way(-4, 0, 0); let h = -46, half = 0;
        ahead(R, () => { list.forEach((k, n) => { if (!half && n && -h > D / 2 - 10) { half = 1; const y = h + 19; S.box(-R, -6, y - 2, -R + 8, 6, y, 'white'); S.drop(y, [-R + 4, 0, y], { side: 170 }); frame(-R + 1, -R + 1, R - 1, R - 1, y); S.way(0, 0, y); } seen[k] = (seen[k] ?? -1) + 1; kinds[k](h, seen[k]); h -= k === 'fins' ? 66 : 38; }); });
        const wall = (a0, b0, a1, b1, y0, y1) => { let y = y1, m = 0; while (y > y0) { const u = Math.max(y0, y - 44); S.box(a0, b0, u, a1, b1, y, ['body', 'stone', 'alt'][m++ % 3]); y = u; } }, open = o.end ? 0 : 50;
        wall(-5, -W, 0, W, -D - 4, -2); wall(0, -W, 2 * R, -R, -D - 4, 0); wall(0, R, 2 * R, W, -D - 4, 0); wall(2 * R, -W, 2 * R + 5, W, -D - 4 + open, 6);
        for (let y = -30; y > -D + 52; y -= 22) { for (const s of [-1, 1]) S.deco(0, s * (R - 0.2) - 0.2, y, 2 * R, s * (R - 0.2) + 0.2, y + 1, 'accent'); for (const a of [0, 2 * R]) S.deco(a - 0.3, -R, y, a + 0.3, R, y + 1, 'accent'); }
        for (const c of [10, 2 * R - 10]) for (const s of [-1, 1]) S.deco(c - 0.6, s * (R - 0.2) - 0.2, -D + 44, c + 0.6, s * (R - 0.2) + 0.2, -6, 'glow');
        S.soft(-1, -R - 1, -D + 6, 2 * R + 1, R + 1, -3, true);
        if (o.end) { S.drop(-D + 30, [R, 0, -D], { kind: 'finish', a: R }); S.way(R, 0, -D + 26); S.way(R, 0, -D + 1); for (let k = 0; k < 6; k++) for (let j = 0; j < 6; j++) S.box(k * 8, -R + j * 8, -D - 3, k * 8 + 8, -R + j * 8 + 8, -D, (k + j) & 1 ? 'dark' : 'white'); return; }
        const y = S.slide(2, -D + 40, 2 * R + 40, -D, { w: 2 * R, lip: 0.01, run: 0.9, n: 20 }); S.route.length -= 5; for (const a of [R, 2 * R, 2 * R + 30]) S.way(a, 0, y((a - 2) / (2 * R + 38)));
        for (const s of [-1, 1]) S.box(2 * R + 5, s * (R + 0.6) - 0.6, -D - 4, 2 * R + 40, s * (R + 0.6) + 0.6, -D + 1.2, 'accent'); if (!o.out) { S.box(2 * R + 40, -R, -D - 2, 2 * R + 66, R, -D, 'top'); S.box(2 * R + 41, -R + 1, -D - 9, 2 * R + 65, R - 1, -D - 2, 'body'); S.way(2 * R + 50, 0, -D); deep(120); S.go(2 * R + 66, 0, -D); return; }
        // Wells with a second way down run on over one more slope, and both ways meet at its foot
        const s = o.out, E = D + 24, L = Math.round(E / 1.12), B = s * 45, a1 = 2 * R + 50; S.box(2 * R + 40, -R, -D - 2, a1, R, -D, 'top'); S.boost(2 * R + 41, -7, a1 - 1, 7, -D, 50); S.slide(a1, -D, L, -E, { w: 2 * R, lip: 0.15, run: 0.3 }); S.way(L + 20, 0, -E);
        S.box(L, -R, -E - 2, L + 44, R, -E, 'top'); S.box(L + 1, -R + 1, -E - 9, L + 43, R - 1, -E - 2, 'body'); S.box(L, Math.min(s * R, s * 55), -E - 2, L + 44, Math.max(s * R, s * 55), -E, 'top');
        const way = S.route.splice(n0); S.way(-10, B, 0); for (const e of [-6.5, 6.5]) S.box(-9, B + e - 0.5, 0, -7, B + e + 0.5, 9, 'accent'); S.box(-9, B - 7, 9, -7, B + 7, 11, 'glow'); for (let k = 0; k < 5; k++) for (const e of [-1, 1]) for (let m = 0; m < 3; m++) { const b = s * (14 + k * 5 - m); S.deco(-14 + e * m - 0.5, b - 0.5, 0, -14 + e * m + 0.5, b + 0.5, 0.12, 'accent'); } outer[o.kind](s, E, L); S.way(L + 14, s * 40, -E); S.way(L + 32, s * 18, -E);
        const alt = S.route.splice(n0); { const g = S.gates[S.gates.length - 1], n = Math.max(1, alt.findIndex(p => p[1] < g.p[1])), p = alt[n - 1], q = alt[n], t = (p[1] - g.p[1]) / (p[1] - q[1] || 1), F = S.dir(1, 0, 0), x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t, e = 15; const X = [x - F[0] * 24, x + F[0] * 34], Z = [z - F[2] * 24, z + F[2] * 34]; g.zones.push([Math.min(...X) - (F[0] ? 0 : e), Math.min(...Z) - (F[2] ? 0 : e), Math.max(...X) + (F[0] ? 0 : e), Math.max(...Z) + (F[2] ? 0 : e)]); } S.keep.push(...(Levels.way ? way : alt)); S.route.push(...(Levels.way ? alt : way)); if (Levels.way) { const g = S.gates[S.gates.length - 1]; g.route = S.route.findIndex((p, n) => n >= n0 && p[1] < g.p[1]); } deep(L); S.go(L + 44, 0, -E);
      };      // A winding chute
      const bend = (D, L) => { floor(0, 12, R); S.slide(12, 0, L, -D, { w: 20, rail: 1, railM: 'accent', bend: t => 14 * Math.sin(t * Math.PI * 2) * Math.min(1, t * 5), n: 26 }); floor(L, L + 20, 16, -D); deep(L); S.go(L + 20, 0, -D); };
      // Three great steps, each with a lip that sends you flying to the next
      const cascade = (D, L) => { floor(0, 10, R); let a = 10, h = 0; for (let q = 0; q < 3; q++) { S.slide(a, h, a + L / 3, h - D / 3, { w: 28, lip: 0.05, run: 0.32, n: 14 }); a += L / 3; h -= D / 3; S.box(a, -14, h - 2, a + 12, 14, h, 'top'); S.box(a + 1, -13, h - 60, a + 11, 13, h - 2, 'body'); if (q < 2) { S.boost(a + 1, -6, a + 9, 6, h, 44); S.way(a + 10, 0, h); a += 12; } } deep(a); S.way(a + 6, 0, h); S.go(a + 12, 0, h); };
      // High road over the top, off a floating island, low road down a chute beside it
      const chasm = D => { floor(0, 22, R); const n = S.route.length; S.launch(20, 0, 0, 14, 0.72); S.aim(34, 0, 3, 43, [84, -7, -6], true); for (const [a, h] of [[74, -6]]) { S.boost(a + 12, -13, a + 22, -1, h, 54); S.box(a, -19, h - 2, a + 24, 5, h, 'alt'); S.box(a + 1, -18, h - 30, a + 23, 4, h - 2, 'body'); S.way(a + 8, -7, h); S.way(a + 22, -6, h); } const high = S.route.splice(n); S.way(14, 20, 0); S.slide(22, 0, 150, -D, { b: 24, bend: t => 9 * Math.sin(t * Math.PI * 3), w: 11, rail: 0.8, railM: 'glow', n: 20 }); const low = S.route.splice(n); S.keep.push(...(Levels.way ? high : low)); S.route.push(...(Levels.way ? low : high)); floor(150, 210, 24, -D); S.way(166, 0, -D); deep(200); S.go(210, 0, -D); };
      // Broad ledges stepping down over nothing, with a red wall along one side to run on
      const terrace = n => { floor(0, 16, R); S.way(12, 0, 0); let a = 16, h = 0; for (let q = 0; q < n; q++) { const s = q & 1 ? 1 : -1; a += 20; h -= 9; S.box(a, s * 6 - 9, h - 2, a + 20, s * 6 + 9, h, q & 1 ? 'alt' : 'top'); S.box(a + 1, s * 6 - 8, h - 50, a + 19, s * 6 + 8, h - 2, 'body'); S.wall(a - 20, -s * 13 - 1, h, a + 6, -s * 13 + 1, h + 18); S.way(a + 4, s * 5, h); S.way(a + 18, s * 2, h); a += 20; } a += 18; h -= 9; floor(a, a + 30, 18, h); S.way(a + 6, 0, h); deep(a); S.go(a + 30, 0, h); };
      // Carried down on the wind
      const draft = (L, D) => { floor(0, 14, R); S.way(12, 0, 0); const mid = a => { const t = S.clamp((a - 14) / L, 0, 1); return [12 * Math.sin(t * Math.PI * 2), 5 - D * t]; }, gates = []; for (let q = 0; q < 5; q++) { const a = 14 + L * (q + 0.6) / 5, [b, h] = mid(a); gates.push({ a, b, h }); S.way(a, b, h - 0.9); for (const e of [-1, 1]) { S.deco(a, b + e * 17 - 0.8, h - 17, a + 2, b + e * 17 + 0.8, h + 17, 'glow'); S.deco(a, b - 17, h + e * 17 - 0.8, a + 2, b + 17, h + e * 17 + 0.8, 'accent'); } } S.stream(14, 14 + L, mid, gates); for (let k = 0; k < L / 4; k++) { const a = 14 + S.num(0, L - 6), [b, h] = mid(a), x = b + S.num(-10, 10), y = h + S.num(-6, 8); S.deco(a, x, y, a + 5, x + 0.2, y + 0.2, 'white'); } floor(L + 18, L + 76, 24, -D); S.way(L + 32, 0, -D); deep(L); S.go(L + 76, 0, -D); };
      const turn = (t, r = 62) => { floor(0, 8, 14); S.go(8, 0, 0); S.curve(t, r, { under: 'dark', wi: 13, wo: 13, off: 6, legs: false }); };
      const gate = look => { S.gate('check', { w: R, side: 27, tall: true }); S.gates[S.gates.length - 1].look = look; };
      S.gate('start', { w: R, len: 14 }); S.gates[0].look = 0.45; S.go(24, 0, 0); well('half half beams');
      gate(0.3); bend(30, 150); cascade(84, 150); gate(0.45); S.go(24, 0, 0); well('core hole half', { out: 1, kind: 'gap' });
      gate(0.3); turn(1); chasm(44); gate(0.45); S.go(24, 0, 0); well('quad quad beams', { out: -1, kind: 'steps' });
      gate(0.3); terrace(5); draft(180, 46); gate(0.45); S.go(24, 0, 0); well('grid core hole', { out: 1, kind: 'chute' });
      gate(0.3); turn(-1); cascade(110, 180); bend(36, 160); gate(0.45); S.go(24, 0, 0); well('half fins core', { out: -1, kind: 'chute' });
      gate(0.3); chasm(56); terrace(3); gate(0.45); S.go(24, 0, 0); well('hole beams quad hole', { end: 1 });
    } });
  // ---------- 4. Halo Highway: hoop to hoop over a neon grid ----------
  add({ id: 'halo', sky: true, par: 47, name: 'Halo Highway', pal: 'Synthwave', pats: ['checker', 'fade', 'dots', 'glow', 'panel'], seed: 44, sea: -150, clear: 1.1, lamp: 'neon', fall: 60,
    build(S) {
      const city = L => S.sprinkle(8, 0, L, 60, 190, 20, s => { const w = s.int(8, 18), n = s.int(2, 4), h = s.int(-60, 30); for (let q = 0; q < n; q++) { const k = w * (1 - q / (n + 1)), y0 = q ? h + (q - 1) * 14 : s.low; s.box(-k, -k, y0, k, k, h + q * 14, q & 1 ? 'alt' : 'body'); s.box(-k - 0.6, -k - 0.6, h + q * 14 - 1.4, k + 0.6, k + 0.6, h + q * 14, q & 1 ? 'accent' : 'leaf'); } });
      // Landing strip. The next string starts just past its end
      const strip = (a, h, L, o = {}) => { S.box(a, -8, h - 2, a + L, 8, h, 'top'); for (const s of [-1, 1]) { S.box(a, s * 8.4 - 0.4, h - 1.6, a + L, s * 8.4 + 0.4, h + 0.3, s > 0 ? 'accent' : 'leaf'); S.box(a + L * 0.3, s * 6 - 1, h - 26, a + L * 0.3 + 3, s * 6 + 1, h - 2, 'body'); } S.box(a + L * 0.2, -5, h - 8, a + L * 0.8, 5, h - 2, 'stone'); S.way(a + 6, 0, h);
        if (o.bars) for (let q = 0; q < o.bars; q++) { const c = a + L * (0.45 + q * 0.16); S.box(c, q & 1 ? -8 : 0, h, c + 1.5, q & 1 ? 0 : 8, h + 5, 'accent'); S.way(c, q & 1 ? 4 : -4, h); if (q === o.bars - 1) S.mark(c + 0.75, 0, h, 9, { tall: true }); } if (o.boost) S.boost(a + L - 18, -3, a + L - 6, 3, h, 34); S.way(a + L - 2, 0, h); };
      const fly = (pts, o = {}) => { const e = pts[pts.length - 1], cap = o.cap || 56; S.hoops(pts, { cap, rad: 4.8, tier: o.tier || ((n, N) => n === 0 ? 2 : n === N - 1 ? 1 : n % 3 === 2 ? 3 : 1) }); const h = e[2] - (o.under || 9), L = o.L || 74; S.box(e[0] + 8, -8, h - 2, e[0] + 9, 8, h, 'top'); strip(e[0] + 9, h, L, o); city(e[0] + 60); S.go(e[0] + 9 + L, 0, h); };
      const N = (n, f) => Array.from({ length: n }, (_, q) => f(q, q / (n - 1)));
      const wave = (n, w, up = 0, o) => fly(N(n, (q, t) => [6 + q * 24, w * Math.sin(t * Math.PI * 2), 3.5 + up * t + 5 * Math.sin(t * Math.PI)]), o);
      const screw = (n, r, o) => fly(N(n, (q, t) => [6 + q * 15 + 4, r * Math.sin(t * Math.PI * 4), 3.5 + r - r * Math.cos(t * Math.PI * 4)]), o);
      const loop = (r, o) => fly([[6, 0, 3.5], [26, 0, 5], ...N(9, q => { const g = (q + 0.4) / 9 * Math.PI * 2; return [46 + Math.sin(g) * r, (q - 4) * 1.5, 7 + r - Math.cos(g) * r]; }), [72 + r * 0.4, 5, 8], [96 + r * 0.4, 0, 9]], o);
      const dive = (n, d, o) => fly(N(n, (q, t) => [6 + q * 22, 0, 3.5 + (t < 0.3 ? 50 * t : 15 - d * (1 - Math.cos((t - 0.3) / 0.7 * Math.PI)) / 2)]), o);
      const climb = (n, u, o) => fly(N(n, (q, t) => { const g = t * Math.PI * 1.5; return [6 + q * 17, 16 * Math.sin(g * 1.333), 3.5 + u * t]; }), o);
      S.gate('start'); S.box(0, -8, -2, 24, 8, 0, 'top'); S.way(22, 0, 0); S.go(24, 0, 0); city(100);
      wave(7, 0, 0, { boost: 1 }); wave(8, 14, 6, { bars: 2 }); S.gate(); S.go(0, 0, 0); screw(9, 11, { boost: 1 }); dive(8, 46, { bars: 3 }); S.gate(); loop(20, { boost: 1, L: 84 }); climb(9, 58, { bars: 2 }); S.gate(); wave(9, -22, -12, { bars: 1, boost: 1, cap: 62 }); screw(11, 14, { cap: 62 }); S.gate();
      dive(10, 74, { boost: 1, cap: 66 }); loop(26, { bars: 3, L: 90 }); S.gate(); climb(10, 76, { cap: 60 }); wave(10, 26, -24, { cap: 68, bars: 2 }); screw(12, 16, { cap: 68, L: 90 });
      S.gate('finish', { w: 12, len: 40 }); const e = S.at(330, 0, -60); // a striped sun to fly at
      Object.assign(S.f, { x: e[0], y: e[1], z: e[2] }); for (let q = 0; q < 15; q++) { const y = -84 + q * 12, w = Math.sqrt(Math.max(0, 90 * 90 - (y + 6) * (y + 6))); if (w > 4) S.deco(0, -w, y + 70, 6, w, y + 70 + (q > 8 ? 12 : 6 + q * 0.6), q > 8 ? 'glow' : q > 4 ? 'accent' : 'wall'); }
      S.sea([0x2a1a5c, P.panel, 0x2a1a5c], 60, 480);
    } });

  // ---------- 5. Long Haul: flat out across the mesas ----------
  add({ id: 'haul', par: 46, name: 'Long Haul', pal: 'Sunbaked', pats: ['blotch', 'strata', 'camo', 'stripe', 'strata'], seed: 55, sea: -58, clear: 1.1, lamp: 'gold',
    build(S) {
      const mesa = (a0, a1, w, b = 0, h = 0) => { S.box(a0, b - w, h - 3, a1, b + w, h, 'top'); S.box(a0 + 1.5, b - w + 1.5, h - 16, a1 - 1.5, b + w - 1.5, h - 3, 'body'); S.box(a0 + 4, b - w + 3, S.low - 1, a1 - 4, b + w - 3, h - 16, 'stone'); };
      const range = L => { S.sprinkle(7, 0, L, 50, 180, 30, s => { const w = s.int(14, 28), d = s.int(14, 28), h = s.int(-20, 46); s.box(-w, -d, s.low, w, d, h - 12, 'body'); s.box(-w + 3, -d + 3, h - 12, w - 3, d - 3, h, 'stone'); s.box(-w + 1, -d + 1, h, w - 1, d - 1, h + 3, 'alt'); }); S.sprinkle(5, 0, L, 30, 60, 5, s => { const h = s.int(-20, 10); s.box(-3, -3, s.low, 3, 3, h, 'leaf'); s.box(-3, 3, h - 12, 3, 9, h - 7, 'leaf'); s.box(-3, 6, h - 7, 3, 9, h - 1, 'leaf'); }); };
      const run = (n, len, gap, o = {}) => { let a = 0, b = 0; for (let q = 0; q < n; q++) { const L = len + S.int(-5, 6), g = q ? gap + S.int(-2, 3) : 0; a += g; b = S.clamp(b + S.num(-5, 5), -8, 8); mesa(a, a + L, 8, b); S.way(a + 4, b, 0); const kind = (q + (o.k || 0)) % 4; if (kind === 0) for (const e of [0.4, 0.7]) S.box(a + L * e, b - 8, 0, a + L * e + 2, b + 8, 1.3, 'stone'); if (kind === 1) { S.box(a + L * 0.45, b - 8, 0, a + L * 0.45 + 4, b - 1, 7, 'accent'); S.box(a + L * 0.75, b + 1, 0, a + L * 0.75 + 4, b + 8, 7, 'accent'); S.mark(a + L * 0.45 + 2, b + 3.5, 0, 4.6); S.way(a + L * 0.75 + 2, b - 4, 0); } if (kind === 2) S.boost(a + L * 0.5, b - 3, a + L * 0.5 + 12, b + 3, 0, 36); if (kind === 3) { S.box(a + L * 0.5, b - 8, 3, a + L * 0.5 + 3, b + 8, 8, 'stone'); S.box(a + L * 0.5, b - 8, 0, a + L * 0.5 + 3, b - 6.5, 3, 'stone'); S.box(a + L * 0.5, b + 6.5, 0, a + L * 0.5 + 3, b + 8, 3, 'stone'); } S.way(a + L - 1, b, 0); a += L; } range(a); S.go(a, b, 0); };
      // Gaps too wide to jump, with a red cliff alongside to run or kick off
      const cliffs = (n, gap = 40) => { let a = 0; for (let q = 0; q < n; q++) { const s = q & 1 ? 1 : -1; mesa(a, a + 26, 8); if (q === 1) S.mark(a + 8, 0, 0, 7, { high: 16 }); S.way(a + 24, s * 4, 0); S.wall(a + 30, s * 7.5 - 1, -8, a + 22 + gap, s * 7.5 + 1, 14); S.box(a + 29, s * 10.5 - 2, S.low - 1, a + 23 + gap, s * 10.5 + 2, 18, 'body'); S.way(a + 26 + gap / 2, s * 5, 3); a += 26 + gap; } mesa(a, a + 20, 8); S.way(a + 5, 0, 0); range(a); S.go(a + 20, 0, 0); };
      const zigzag = n => { let a = 6; mesa(0, 14, 8); S.way(12, 0, 0); for (let q = 0; q < n; q++) { const s = q & 1 ? 1 : -1; S.wall(a + 14, s * 6 - 0.8, -7, a + 32, s * 6 + 0.8, 12); S.box(a + 15, s * 8.8 - 2, S.low - 1, a + 31, s * 8.8 + 2, 9, 'body'); S.way(a + 24, s * 4, 3); a += 20; } mesa(a + 20, a + 44, 8); S.mark(a + 30, 0, 0, 7, { high: 16 }); range(a); S.go(a + 44, 0, 0); };
      const ruins = L => { let m = 0; mesa(0, L, 11); for (let a = 16; a < L - 10; a += 13) { const b = S.pick([-6, -2, 2, 6]) + S.num(-1, 1); S.box(a, b - 1.6, 0, a + 3.2, b + 1.6, S.int(5, 13), 'white'); S.box(a - 0.6, b - 2.2, 0, a + 3.8, b + 2.2, 1, 'alt'); if (a > L * 0.45 && !m++) S.mark(a + 1.6, b > 0 ? b - 5.6 : b + 5.6, 0, 3.4); else S.way(a + 1.5, b > 0 ? b - 5 : b + 5, 0); } for (let a = 10; a < L - 6; a += 26) { S.box(a, -11, 0, a + 3, -8, 14, 'white'); S.box(a, 8, 0, a + 3, 11, 14, 'white'); S.box(a - 0.5, -11.5, 14, a + 3.5, 11.5, 17, 'alt'); } range(L); S.go(L, 0, 0); };
      const hop = () => { mesa(0, 20, 8); S.kick(18, 0, 0, 10, 0.62, [66, 0, 6]); mesa(58, 82, 9, 0, 6); S.way(62, 0, 6); S.slide(82, 6, 118, 0, { w: 10, lip: 0.1, run: 0.4 }); mesa(118, 134, 8); range(120); S.go(134, 0, 0); };
      S.gate('start'); run(3, 34, 15); hop(); cliffs(2, 36); S.gate(); run(4, 32, 18, { k: 1 }); ruins(80); S.gate(); S.curve(1, 70, { edge: 'stone', under: 'body' }); mesa(0, 14, 9); S.go(14, 0, 0); zigzag(4); run(3, 36, 20, { k: 2 }); hop(); S.gate(); cliffs(4, 42); run(3, 30, 21); S.gate(); S.curve(-1, 46, { tier: 2, edge: 'stone' }); mesa(0, 14, 9); S.go(14, 0, 0); ruins(100); zigzag(6); S.gate(); run(5, 34, 22, { k: 3 }); hop(); cliffs(3, 46); S.gate(); run(4, 30, 23, { k: 1 }); zigzag(5); run(2, 40, 22, { k: 2 });
      S.gate('finish', { w: 12, len: 44 }); S.box(1.5, -10.5, -16, 42, 10.5, -2, 'body');
      S.sea([0x9a5a30, P.strata, 0x9a5a30]);
    } });
}
