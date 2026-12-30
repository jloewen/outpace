// The moving pictures on the menu's big buttons. Each is a tiny scene drawn from blocks. One slow timer draws all of them, only the ones in sight, and it stops when there are none.
// The one you point at is lit up and runs faster
const Tiles = (() => {
  const W = 104, H = 44, PI = Math.PI, hex = c => typeof c === 'string' ? c : '#' + c.toString(16).padStart(6, '0'), clocks = {}; let g = null, timer = 0, idle = 0, last = 0, icons = {}, quiet = () => false;
  const r = (x, y, w, h, c) => { g.fillStyle = hex(c); g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const man = (x, y, how, turn, f, scarf, dark) => Previews.body({ g, r: (a, b, c, d, m) => r(a, b, c, d, m === 0xff6f57 ? scarf || m : m === 0x1c2240 && !dark ? 0xf6f1e4 : m === 0xffffff && !dark ? 0x1c2240 : m) }, x, y, how, turn, f);
  const pic = (k, x, y, c, z = 1) => { const m = icons[k]; if (m) m.split(',').forEach((l, b) => [...l].forEach((q, a) => { if (q === '1') r(x + a * z, y + b * z, z, z, c); })); };
  const wrap = (v, n) => ((v % n) + n) % n, stars = (n, h, t) => { for (let k = 0; k < n; k++) if ((k * 7 + Math.floor(t * 1.5)) % 9) r((k * 37) % W, (k * 23) % h, 1, 1, k % 3 ? 0x8f9ad8 : 0xffffff); };
  // sky top, sky bottom, far shapes, ground, edge of the ground
  const LANDS = [[0x6fc3f0, 0xd8f0f4, 0x9fd0dc, 0x4a9c5a, 0xf2e6a0], [0x2a1a4e, 0xe0607e, 0x5a2a68, 0x2c2048, 0xff9a5a], [0xa8d4f0, 0xf4f8ff, 0xc4dcee, 0x6a92c0, 0xffffff], [0x240a14, 0xa02c1c, 0x4a1420, 0x32161e, 0xffb02e], [0x080a24, 0x243a7c, 0x1c2a5c, 0x3a4a9a, 0x6ff0e0]];
  const SCENE = {
    // One run through one place after another
    levels(t, lit) {
      const n = Math.floor(t / 3.2), a = t % 3.2, go = t * 46, L = LANDS[n % 5], sc = (q, x0, x1) => {
        g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, H); g.clip(); r(0, 0, W, H, q[1]); r(0, 0, W, 9, q[0]); for (let k = 0; k < W; k += 2) r(k, 9 + (k >> 1) % 2 * 2, 1, 3, q[0]);
        for (let k = 0; k < 7; k++) { const x = wrap(k * 21 - go * 0.25, 147) - 20, h = 8 + k * 11 % 17; r(x, 33 - h, 14, h + 9, q[2]); if (q === LANDS[4] || q === LANDS[1]) for (let j = 0; j < 3; j++) r(x + 3 + j * 4, 37 - h + j % 2 * 4, 2, 2, q[4]); }
        for (let k = -1; k < 3; k++) { const x = k * 60 - wrap(go, 60); r(x, 34, 44, 10, q[3]); r(x, 34, 44, 2, q[4]); if ((Math.floor(go / 60) + k) % 2) { r(x + 21, 16, 2, 18, 0xffffff); r(x + 23, 16, 8, 5, lit ? 0xffe27a : 0xffc62b); } } g.restore(); };
      sc(L, 0, W); if (a < 0.4 && n) { const x = W * a / 0.4; sc(LANDS[(n + 4) % 5], x, W); r(x, 0, 2, H, 0xffffff); }
      const at = wrap(go + 34, 60), j = at > 34 ? (at - 34) / 26 : -1, y = j < 0 ? 28 : 28 - Math.sin(j * PI) * 15; man(34, y, j < 0 ? Math.floor(t * 9) & 1 : j > 0.2 && j < 0.8 ? 3 : 2, j > 0.2 && j < 0.8 ? Math.floor((j - 0.2) / 0.15) : 0, Math.floor(t * 9), 0xff6f57, n % 5 === 0 || n % 5 === 2);
      if (j < 0) for (let k = 0; k < 3; k++) r(26 - k * 5 - Math.floor(t * 20) % 4, 33 - k % 2, 2, 1, 0xffffff);
    },
    // Hills without an end, and something up there that looks at you
    sand(t, lit) {
      const go = t * 30, day = [0x3b2a78, 0x7a3a8c, 0xe06a7a]; day.forEach((c, k) => r(0, k * 12, W, 20, c)); const h = x => 33 + Math.sin(x * 0.07) * 5 + Math.sin(x * 0.17) * 1.6, blink = t % 4 > 3.75;
      for (let k = -9; k <= 9; k++) { const w = Math.sqrt(81 - k * k); r(76 - w, 14 + k, w * 2, 1, 0xf6efe0); } if (blink) r(68, 14, 16, 1, 0x4a2a5c); else { const x = 73 + Math.round(Math.sin(t * 0.9) * 3); r(x, 10, 7, 8, lit ? 0xffc62b : 0x4aa0c8); r(x + 2, 11, 3, 6, 0x141024); }
      for (let k = 0; k < 4; k++) { const x = wrap(k * 41 - go * 0.4, 164) - 20, y = 10 + k * 7 % 13 + Math.sin(t * 2 + k) * 2; r(x, y, 7, 7, 0x6fe0ff); r(x, y, 7, 2, 0xd8f8ff); r(x + 5, y + 2, 2, 5, 0x3a90b8); }
      for (let x = 0; x < W; x++) { const y = h(x + go); r(x, y, 1, H - y, 0x2c1c50); r(x, y, 1, 2, wrap(x + go, 14) < 7 ? 0xff9a6a : 0xffc08a); }
      const c = t % 2.6, up = c > 1.5 ? (c - 1.5) / 1.1 : -1, y = h(30 + go) - 6 - (up < 0 ? 0 : Math.sin(up * PI) * 14); man(30, y, up < 0 ? Math.floor(t * 9) & 1 : up > 0.2 && up < 0.8 ? 3 : 2, up > 0.2 && up < 0.8 ? Math.floor((up - 0.2) / 0.15) : 0, Math.floor(t * 9));
    },
    // Somebody is home: a light comes on in each room they walk into
    house(t, lit) {
      r(0, 0, W, H, 0x10142e); stars(26, 26, t); for (let k = -5; k <= 5; k++) { const w = Math.sqrt(26 - k * k); r(92 - w, 8 + k, w * 2, 1, 0xf6efe0); } r(0, 40, W, 4, 0x24523e); r(0, 40, W, 1, 0x4a9c5a);
      const T = t % 16, X = T < 4 ? 40 + T * 9 : T < 7 ? 76 : T < 11 ? 76 - (T - 7) * 9 : 40, y = T < 4.8 ? 34 : T < 6 ? 34 - Math.floor((T - 4.8) / 0.15) * 2 : T < 11.8 ? 18 : T < 13 ? 18 + Math.floor((T - 11.8) / 0.15) * 2 : 34, up = y < 27, room = X < 51 ? 0 : 1, climb = T > 4.8 && T < 6 || T > 11.8 && T < 13, turn = !climb && !(T < 4 || T >= 7 && T < 11), left = T >= 6.5 && T < 12;
      const box = (x, y0, k, wall) => { const on = lit || k === (up ? 2 : 0) + room; r(x, y0, 31, 15, on ? wall : 0x1c1a38); r(x, y0 + 14, 31, 2, 0x5a3a34); r(x + 15, y0, 1, 2, 0x8a6a4c); r(x + 14, y0 + 2, 3, 2, on ? 0xfff0a8 : 0x4a4468); if (on) { r(x + 12, y0 + 4, 7, 1, 0xffe27a); } return on; };
      for (let k = 0; k < 9; k++) r(16 + k * 4, 8 - k, 72 - k * 8, 1, k % 2 ? 0xa03c48 : 0xc2505a); r(70, 0, 5, 6, 0x7a3a40); for (let k = 0; k < 3; k++) { const s = (t * 5 + k * 5) % 14; r(72 + Math.sin(t * 2 + k) * 2 + s * 0.4, 0 - s + 6, 2, 2, 0x6a6e94); }
      r(18, 9, 68, 32, 0xe8d8b8); box(20, 9, 2, 0xb05a78); box(53, 9, 3, 0x3a78a0); box(20, 25, 0, 0xc8843c); box(53, 25, 1, 0x4a8a68);
      r(23, 18, 11, 3, 0xf6efe0); r(23, 20, 11, 3, 0x5c70c8); r(57, 14, 7, 9, 0x6a4434); r(58, 15, 5, 2, 0xff6f57); r(58, 19, 5, 2, 0x6fe0ff); for (const x of [38, 74]) { r(x, 23, 1, 16, 0xa07850); r(x + 5, 23, 1, 16, 0xa07850); for (let k = 0; k < 5; k++) r(x, 24 + k * 3, 6, 1, 0xa07850); } r(22, 34, 12, 5, 0xa03c48); r(22, 31, 3, 8, 0xa03c48); const tv = [0x6fe0ff, 0xf6efe0, 0xff8ac0, 0x9cff8a][Math.floor(t * 5) % 4]; r(44, 33, 6, 5, 0x141024); r(45, 34, 4, 3, tv); r(54, 30, 7, 9, 0xd8e4f0); r(54, 34, 7, 1, 0x8a98b0);
      const cat = 65 + Math.sin(t * 0.7) * 4; r(cat, 37, 5, 2, 0xffb02e); r(cat + (Math.cos(t * 0.7) > 0 ? 4 : 0), 35, 2, 2, 0xffb02e); r(cat + (Math.cos(t * 0.7) > 0 ? -1 : 5), 35 + (Math.floor(t * 3) & 1), 1, 2, 0xffb02e);
      g.save(); g.beginPath(); g.rect(20, 9, 64, 30); g.clip(); g.translate(left ? X * 2 + 1 : 0, 0); if (left) g.scale(-1, 1); man(X, y - 1, turn ? 6 : Math.floor(t * 5) & 1, 0, Math.floor(t * 5)); g.restore();
    },
    // Three reels, and now and then it pays
    casino(t, lit) {
      r(0, 0, W, H, 0x2a0e1c); for (let k = 0; k < 13; k++) r(k * 8, 0, 4, H, 0x34122a); const c = t % 5, S = ['trophies', 'casino', 'levels', 'home'], n = Math.floor(t / 5), win = c > 2.6; r(27, 5, 50, 35, 0x9c3444); r(27, 5, 50, 3, 0xd85a68); r(30, 11, 44, 19, 0x141024);
      for (let k = 0; k < 3; k++) { const stop = 1.1 + k * 0.6, roll = c < stop, x = 31 + k * 14 + (k ? 1 : 0); r(x, 12, 13, 17, 0xf6efe0); g.save(); g.beginPath(); g.rect(x, 12, 13, 17); g.clip(); if (roll) for (let j = -1; j < 2; j++) pic(S[(Math.floor(t * 9) + j + k + 4) % 4], x + 2, 16 + j * 13 + (t * 9 % 1) * 13, [0xc2505a, 0x3a78a0, 0x4a8a68][(j + k + 1) % 3]); else pic(S[n % 4], x + 2, 16 + (c - stop < 0.12 ? 2 : 0), win && Math.floor(t * 8) & 1 ? 0xff6f57 : 0xc98a10); g.restore(); }
      for (let k = 0; k < 14; k++) { const on = lit ? (k + Math.floor(t * 10)) % 2 : (k + Math.floor(t * 7)) % 3 === 0; r(29 + k * 3.4, 6, 2, 2, on ? 0xfff0a8 : 0x6a2430); } r(77, 14 + (c < 0.4 ? 8 : 0), 3, 3, 0xff6f57); r(78, 17 + (c < 0.4 ? 5 : 0), 1, 9 - (c < 0.4 ? 5 : 0), 0xd8d4e8); r(36, 33, 32, 4, 0x5a1c2c);
      if (win) for (let k = 0; k < 12; k++) { const s = c - 2.6 - k * 0.07; if (s < 0 || s > 1.5) continue; const x = 52 + (k * 29 % 23 - 11) * s * 4, y = 32 - (22 + k * 5 % 13) * s + 34 * s * s; if (y < H) { r(x + 1, y, 1, 3, 0xffc62b); r(x, y + 1, 3, 1, Math.floor(t * 9 + k) & 1 ? 0xfff0b0 : 0xffc62b); } } for (const x of [8, 92]) { r(x, 26, 5, 14, 0x4a1a34); r(x + 1, 28, 3, 3, Math.floor(t * 3 + x) & 1 ? 0x6fe0ff : 0xff8ac0); }
    },
    // Trying things on
    hanger(t, lit) {
      const C = [0xff6f57, 0x6fe0ff, 0x9cff8a, 0xffc62b, 0xd88aff], n = Math.floor(t / 1.6), c = t % 1.6, col = C[n % 5]; r(0, 0, W, H, 0x241a44); r(0, 34, W, 10, 0x3a2a5c); r(0, 34, W, 1, 0x5a4488); r(0, 6, W, 1, 0xd8d4e8);
      for (let k = 0; k < 9; k++) { const x = wrap(k * 15 - (n + Math.min(1, c * 4)) * 15 - 8, 135) - 15; if (x > 34 && x < 62) continue; r(x + 6, 7, 1, 2, 0xd8d4e8); const q = C[wrap(k, 5)]; r(x + 1, 9, 11, 3, q); r(x + 3, 12, 7, 9, q); r(x + 8, 12, 2, 9, 0x1c1436); }
      r(35, 3, 34, 33, 0xc98a10); r(37, 5, 30, 31, lit ? 0x8fd0ea : 0x5a88b8); r(42, 35, 20, 3, 0x8a6acc);
      g.save(); g.translate(51, 23); g.scale(2, 2); man(0, 0, 6, 0, 0, col, true); const hat = n % 5; if (hat === 0) { r(-2, -8, 5, 2, col); r(-3, -6, 7, 1, col); } else if (hat === 1) { r(-1, -9, 3, 1, col); r(-2, -8, 5, 2, col); r(3, -7, 2, 1, col); } else if (hat === 2) { r(-2, -7, 1, 1, col); r(0, -8, 1, 2, col); r(2, -7, 1, 1, col); r(-2, -6, 5, 1, col); } else if (hat === 3) { r(0, -11, 1, 2, col); r(-1, -9, 3, 2, col); r(-2, -7, 5, 1, col); } else { r(-3, -8, 2, 2, col); r(2, -8, 2, 2, col); } g.restore();
      if (c < 0.24) { const y = Math.floor(c * 100); r(37, 5 + y, 30, 5, 0xcdeaf8); } else if (c < 0.6) for (let k = 0; k < 5; k++) r(51 + Math.cos(k * 1.26) * (8 + c * 20), 20 + Math.sin(k * 1.26) * (6 + c * 14), 2, 2, 0xffffff);
    },
    // Bars fill, a medal lands
    prog(t, lit) {
      r(0, 0, W, H, 0x141a3c); for (let k = 0; k < 6; k++) r(k * 20 - wrap(t * 5, 20), 0, 8, H, 0x1a2148); const c = t % 5, M = [0xd8804a, 0xc8d4e8, 0xffc62b];
      for (let k = 0; k < 3; k++) { const y = 7 + k * 12, f = Math.max(0, Math.min(1, (c - k * 0.7) / 1)); r(8, y, 46, 7, 0x0a0e24); r(9, y + 1, 44 * Math.ceil(f * 11) / 11, 5, [0xff6f57, 0x6fe0ff, 0x9cff8a][k]); r(9, y + 1, 44 * Math.ceil(f * 11) / 11, 1, 0xffffff); const m = c - k * 0.7 - 1; if (m > 0) { const dy = m < 0.2 ? -8 * (1 - m / 0.2) : 0; r(57, y + dy, 7, 7, M[k]); r(58, y - 1 + dy, 5, 9, M[k]); r(59, y + 1 + dy, 2, 3, 0xffffff); } }
      const b = c > 3.4 ? Math.abs(Math.sin((c - 3.4) * 6)) * 4 * Math.max(0, 1 - (c - 3.4) / 1.4) : 0; pic('trophies', 73, 9 - b, lit ? 0xffe27a : 0xffc62b, 2.6); r(74, 34, 22, 3, 0x5c70c8); r(71, 37, 28, 7, 0x3a4a8a); if (c > 3.4) for (let k = 0; k < 8; k++) { const a = k * PI / 4 + t, d = 13 + (c - 3.4) * 5; r(85 + Math.cos(a) * d, 20 + Math.sin(a) * d * 0.8, 2, 2, k % 2 ? 0xffffff : 0xffc62b); }
    },
    // Blocks drop into place, then somebody runs over them
    make(t, lit) {
      r(0, 0, W, H, 0x12305a); for (let x = 0; x < W; x += 8) r(x, 0, 1, H, 0x1c3f72); for (let y = 4; y < H; y += 8) r(0, y, W, 1, 0x1c3f72); const c = t % 6.4, B = [[6, 36], [20, 36], [34, 30], [48, 24], [62, 30], [76, 36], [90, 36]], C = [0xff6f57, 0xffc62b, 0x9cff8a, 0x6fe0ff, 0xd88aff], out = c > 5.8 ? (c - 5.8) * 80 : 0;
      B.forEach(([x, y], k) => { const s = c - k * 0.34, d = s < 0 ? 99 : s < 0.25 ? (1 - s / 0.25) * 30 : 0; if (d > 60) { if (k === Math.floor(c / 0.34) + 1 || !k) for (const [a, b, w, h] of [[0, 0, 4, 1], [8, 0, 4, 1], [0, 7, 4, 1], [8, 7, 4, 1]]) r(x + a, y + b, w, h, 0xffffff); return; } const q = C[k % 5]; r(x, y - d + out, 12, 8, q); r(x, y - d + out, 12, 2, 0xffffff); r(x + 10, y - d + out + 2, 2, 6, 0x0e1c3a); if (s > 0.25 && s < 0.4) { r(x - 3, y + 6, 2, 2, 0xffffff); r(x + 13, y + 6, 2, 2, 0xffffff); } });
      if (c < 2.7) { const k = Math.min(6, Math.floor(c / 0.34)), [x, y] = B[k]; const u = (c % 0.34) < 0.25 ? 14 : 8; r(x + 6, y - u, 1, 5, 0xffffff); r(x + 7, y - u + 1, 1, 4, 0xffffff); r(x + 8, y - u + 2, 1, 3, 0xffffff); r(x + 9, y - u + 3, 1, 2, 0xffffff); } else if (c < 5.8) { const x = (c - 2.7) * 37 - 6, i = B.findIndex(([a]) => x < a + 13), y = i < 0 ? 36 : B[i][1], e = i < 0 ? 0 : wrap(x - B[i][0], 14) / 14; man(x, y - 6 - Math.sin(e * PI) * 5, e > 0.2 && e < 0.8 ? 2 : Math.floor(t * 9) & 1, 0, Math.floor(t * 9)); } if (lit) r(0, 0, W, 2, 0x6fe0ff);
    },
    // Sliders on the move and a gear going round
    opts(t, lit) {
      r(0, 0, W, H, 0x1c2244); for (let k = 0; k < 4; k++) { const y = 7 + k * 9, v = 0.5 + 0.42 * Math.sin(Math.floor((t * (0.7 + k * 0.23) + k * 2) * 6) / 6), c = [0xff6f57, 0xffc62b, 0x6fe0ff, 0x9cff8a][k]; r(8, y + 1, 50, 3, 0x0a0e24); r(8, y + 1, 50 * v, 3, c); r(6 + 50 * v, y - 1, 5, 7, 0xf6f1e4); r(9 + 50 * v, y + 1, 1, 3, 0x8a90b8); }
      gear(81, 22, Math.floor(t * (lit ? 6 : 3)), lit ? 0xe4ecff : 0xb8c4dc, 0x7886a8);
    },
    // Jump, slide, dash: with the key that does it
    how(t, lit) {
      r(0, 0, W, H, 0x5ab0d8); r(0, 22, W, 14, 0x9ad4e4); const go = t * 40, P = 210, at = wrap(go, P); for (let k = 0; k < 5; k++) r(wrap(k * 33 - go * 0.2, 165) - 20, 6 + k * 5 % 11, 14, 3, 0xe8f6fa); r(0, 35, W, 9, 0x2c5a48); r(0, 35, W, 2, 0x9cdc6a); for (let k = 0; k < 9; k++) r(wrap(k * 14 - go, 126) - 6, 39, 5, 2, 0x24483c);
      const put = (x, f) => { const q = wrap(x - go + 34, P); if (q < W + 24) f(q); }; put(60, x => { r(x, 26, 8, 9, 0xc2505a); r(x, 26, 8, 2, 0xf6f1e4); }); put(125, x => { r(x, 6, 18, 22, 0x5c4a8a); r(x, 26, 18, 2, 0xffc62b); }); put(185, x => { for (let k = 0; k < 4; k++) r(x + k * 5 - 8, 18 + k % 2 * 3, 3, 3, 0xffc62b); });
      const j = at > 42 && at < 82 ? (at - 42) / 40 : -1, s = at > 112 && at < 150, d = at > 168 && at < 202; man(34, j >= 0 ? 29 - Math.sin(j * PI) * 17 : s ? 31 : 29, j >= 0 ? 2 : s ? 4 : d ? 2 : Math.floor(t * 9) & 1, 0, Math.floor(t * 9), 0xff6f57, true); if (d) for (let k = 0; k < 5; k++) r(6 + k * 4 - Math.floor(t * 30) % 5, 23 + k * 5 % 11, 10, 1, 0xffffff);
      [[70, j >= 0 && j < 0.5, 0], [81, s, 1], [92, d, 2]].forEach(([x, on, k]) => { const y = on ? 4 : 2; if (!on) r(x, y + 8, 9, 2, 0x8a90b8); r(x, y, 9, 8, on ? 0xffc62b : 0xf6f1e4); const c = 0x1c2240; if (k === 0) { r(x + 4, y + 2, 1, 4, c); r(x + 3, y + 3, 3, 1, c); } else if (k === 1) { r(x + 4, y + 2, 1, 4, c); r(x + 3, y + 4, 3, 1, c); } else { r(x + 2, y + 3, 5, 1, c); r(x + 5, y + 2, 1, 3, c); } }); if (lit) r(0, 35, W, 1, 0xffffff);
    },
    // Three places side by side
    explore(t, lit) { const c = g; ['sand', 'house', 'casino'].forEach((k, i) => { const x = i * 35, off = [-14, -36, -36][i]; c.save(); c.beginPath(); c.rect(x, 0, 34, H); c.clip(); c.translate(x + off, 0); SCENE[k](t, lit); g = c; c.restore(); if (i) r(x - 1, 0, 1, H, lit ? 0xffc62b : 0x10142c); }); },
    // Somebody types a line
    feedback(t, lit) {
      r(0, 0, W, H, 0x1a2c4e); for (let k = 0; k < 7; k++) r(wrap(k * 19 - t * 5, W + 12) - 10, k * 13 % H, 6, 6, 0x213860); const c = t % 5, n = Math.min(3, Math.floor(c / 1.1)), L = [44, 52, 30]; r(16, 5, 70, 28, lit ? 0xffe27a : 0xf6f1e4); r(14, 7, 74, 24, lit ? 0xffe27a : 0xf6f1e4); r(24, 33, 8, 4, lit ? 0xffe27a : 0xf6f1e4); r(24, 37, 4, 3, lit ? 0xffe27a : 0xf6f1e4);
      for (let k = 0; k <= Math.min(2, n); k++) { const w = k < n ? L[k] : L[k] * (c - k * 1.1) / 1.1; r(20, 11 + k * 6, Math.floor(w / 4) * 4, 3, [0x3a78a0, 0x1c2240, 0xc2505a][k]); if (k === n && Math.floor(t * 4) & 1) r(21 + Math.floor(w / 4) * 4, 10 + k * 6, 2, 5, 0x1c2240); } if (c > 3.5) { r(90, 8 - Math.floor((c - 3.5) * 6) % 3, 8, 8, 0xff6f57); r(93, 9 - Math.floor((c - 3.5) * 6) % 3, 2, 3, 0xffffff); r(93, 13 - Math.floor((c - 3.5) * 6) % 3, 2, 1, 0xffffff); }
    },
    // A bit of everything that is in there
    more(t, lit) { r(0, 0, W, H, 0x181e42); for (let k = 0; k < 8; k++) r(wrap(k * 17 + t * 4, W + 8) - 8, k * 11 % H, 5, 5, 0x202854); const n = Math.floor(t * 1.4) % 6; ['hanger', 'casino', 'trophies', 'make', 'opts', 'how'].forEach((k, i) => { const x = 14 + i % 3 * 29, y = 5 + (i > 2 ? 19 : 0), on = i === n, c = [0xff8ac0, 0xffc62b, 0x9cff8a, 0x6fe0ff, 0xd88aff, 0xff6f57][i]; r(x, y - (on ? 2 : 0), 18, 15, on ? c : 0x2c3668); pic(k, x + 4.5, y + 3 - (on ? 2 : 0), on ? 0x141830 : lit ? c : 0x8f9ad8); }); },
  };
  // A cog of 3 px squares: eight square teeth, a body, a ring in the shade and a hole for the axle. Eight pictures take it from one tooth to the next
  const COGS = []; function gear(X, Y, n, col, low) {
    const k = ((n % 4) + 4) % 4, l = COGS[k] || (COGS[k] = (() => { const o = [], a = k * PI / 16; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y), q = (Math.atan2(y, x) - a) / (PI / 4), off = Math.abs(q - Math.round(q)) * PI / 4 * d; if (d < 1.9 || d > 6.7 || d > 4.6 && off > 1.12) continue; o.push([x, y, d > 2.9 && d < 3.7 ? 1 : 0]); } return o; })());
    for (const [x, y] of l) r(X + x * 3 - 1, Y + y * 3, 3, 3, 0x0a0e24); for (const [x, y, s] of l) r(X + x * 3 - 1, Y + y * 3 - 1, 3, 3, s ? low : col);
  }
  const paint = (cv, t, lit) => { const f = SCENE[cv.dataset.scene]; if (!f) return; g = cv.getContext('2d'); f(t, lit); if (cv.dataset.no !== undefined) { g.fillStyle = '#0b0d1fbb'; g.fillRect(0, 0, W, H); pic('lock', 45, 14, 0xf6f1e4, 1.6); } };
  function tick() {
    const now = performance.now() / 1000, dt = Math.min(0.25, now - last), l = document.querySelectorAll('canvas[data-scene]'), still = quiet(); last = now; let any = false; if (document.hidden) return;
    for (const cv of l) { const b = cv.closest('button'), R = cv.getBoundingClientRect(); if (!R.width) continue; any = true; if (R.bottom < 0 || R.top > innerHeight) continue; const lit = !!b && b.matches(':hover,:focus-visible'), k = cv.dataset.scene; if (still && cv.dataset.done) continue; cv.dataset.done = 1; clocks[k] = (clocks[k] === undefined ? 1.2 : clocks[k]) + (still ? 0 : dt * (lit ? 1.6 : 1)); paint(cv, clocks[k], false); } // pointing at one only makes it move faster. It never changes color
    idle = any ? 0 : idle + 1; if (idle > 12) { clearInterval(timer); timer = 0; }
  }
  return { SCENE, has: k => !!SCENE[k], html: (k, no) => `<canvas width="${W}" height="${H}" data-scene="${k}"${no ? ' data-no' : ''} aria-hidden="true"></canvas>`, link: (i, q) => { icons = i; quiet = q; }, go() { idle = 0; last = performance.now() / 1000; if (!timer) timer = setInterval(tick, 90); tick(); }, get on() { return !!timer; }, probe: paint };
})();
