// The other games in the Casino: a prize wheel, a coin drop and three boxes. Same coins and prizes as the slot machine (shop.js), and like there, all is settled and saved the moment you pay.
const Arcade = (() => {
  // What each can give: 0 to 4 = a prize of that tier, 'c50' = coins, null = nothing. What you see is the true chance
  const WHEEL = [0, null, 1, 'c50', 0, 2, null, 'c50', 0, 1, null, 'c300', 0, 'c50', 1, null, 0, 2, 'c50', 1, null, 0, 'c50', 3], DROP = [4, 2, 1, 0, 'c40', null, 1, 2, 3], ROWS = 8, BOX = [[0, 0.6], [1, 0.3], [2, 0.09], [3, 0.01]];
  const GAMES = { wheel: { name: 'PRIZE WHEEL', cost: 100, x: 36, wide: 10, eye: [36, 12, 29], at: [36, 13.4, 0] }, drop: { name: 'COIN DROP', cost: 75, x: -44, wide: 10, eye: [-44, 13, 34], at: [-44, 10.6, 0] }, box: { name: 'THREE BOXES', cost: 60, x: 70, wide: 16, eye: [70, 9, 22], at: [70, 5, 0] } };
  const TAU = Math.PI * 2, COL = [0xc9b8ff, 0x7fe0a0, 0x6fe0ff, 0xd69bff, 0xffd23f], WIN = ['WINNER', 'NICE ONE', 'RARE!', 'EPIC!', 'LEGENDARY'], PEG = 1.9, TOP = 20.4, DROPY = 1.9, MOST = 40, LAND = 1.06 + 8 * 0.27; // MOST = coins in the air at once
  const label = w => w === null ? 'Nothing' : typeof w === 'string' ? w.slice(1) + ' coins' : Feats.TIERS[w].name;
  const css = h => '#' + h.toString(16).padStart(6, '0'), hue = w => w === null ? 0x39406e : typeof w === 'string' ? 0xf0a820 : COL[w], art = w => w === null ? null : typeof w === 'string' ? 'coin' : Shop.SYM[w], ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  let K = null, disc, blur, mask, flaps, balls = [], lids, signs = {}, prize, play = null, loot = null, boxes = null, spin = 0, clock = 0, frame = 0, seat = 0, shot = null, walked = false, inside = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z), step = t => { const r = Math.max(8, Math.min(24, K.api().S.fps)); return Math.floor(t * r) / r; };

  function solid(S, HID) { for (const [x0, x1, h] of [[27, 45, 24], [-54, -34, 27.4]]) S.box(0.2, x0, 0, 3, x1, h, HID); for (const x of [60, 70, 80]) S.box(-2, x - 2.4, 0, 2.4, x + 2.4, 4.4, HID); }
  function sign(id, x, y, w) { const [t, g] = K.canvasTex(112, 30), m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 30 / 112), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, 0.95); K.G.add(m); signs[id] = (a, b, c = '#ffd23f') => { g.fillStyle = '#0c1030'; g.fillRect(0, 0, 112, 30); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [s, y, f, k] of [[a, 10, 19, c], [b, 23, 13, '#9fd8ff']]) { g.font = f + 'px VT323,monospace'; g.fillStyle = k; g.fillText(s, 56, y, 108); } t.needsUpdate = true; }; }
  const rest = id => { const o = GAMES[id]; signs[id](o.name, o.cost + ' coins'); };

  function build(k) {
    K = k; const NAVY = 0x1c2350, GOLD = 0xffc62b, RED = 0xff4f6e, TEAL = 0x18c8d8, PURPLE = 0x7a3ff0, L = [];
    // The wheel
    L.push([28, 0, -3, 44, 1.4, 1.4, GOLD], [33.5, 1.4, -2.6, 38.5, 13, -0.9, PURPLE], [30, 22.8, -1.6, 42, 26.4, 0.6, NAVY], [29.6, 26.4, -1.8, 42.4, 27, 0.8, GOLD]);
    { const [t, g] = K.canvasTex(264, 264), n = WHEEL.length; g.scale(2, 2); g.imageSmoothingEnabled = false; for (let y = 0; y < 132; y++) for (let x = 0; x < 132; x++) { const a = x - 65.5, b = y - 65.5, r = Math.hypot(a, b); if (r > 65) continue; const i = Math.floor(((Math.atan2(a, -b) / TAU + 1) % 1) * n + 0.5) % n, edge = Math.abs((((Math.atan2(a, -b) / TAU + 1) % 1) * n + 0.5) % 1 - 0.5) > 0.5 - 0.9 * n / TAU / Math.max(1, r); g.fillStyle = r > 61 ? '#ffc62b' : r < 9 ? '#ff4f6e' : r < 12 || edge ? '#1c2350' : css(hue(WHEEL[i])); g.fillRect(x, y, 1, 1); }
      WHEEL.forEach((w, i) => { const s = art(w); if (!s) return; g.save(); g.translate(66, 66); g.rotate(i / n * TAU); K.pixels(g, Shop.ART[s], -5, -57); if (w === 'c300') K.pixels(g, Shop.ART[s], -5, -46); g.restore(); });
      disc = new THREE.Mesh(new THREE.PlaneGeometry(19, 19), new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, transparent: true })); disc.position.set(36, 12.6, -0.4); k.G.add(disc);
      // At full speed the slices run into each other softly, so they do not flicker
      const [bt, b] = K.canvasTex(132, 132); for (let y = 0; y < 132; y++) for (let x = 0; x < 132; x++) { const p = x - 65.5, q = y - 65.5, r = Math.hypot(p, q); if (r > 60 || r < 13) continue; const at = ((Math.atan2(p, -q) / TAU + 1) % 1) * n, c = [0, 0, 0]; for (let j = -4; j <= 4; j++) { const h = hue(WHEEL[(Math.floor(at + j * 0.5 + 0.5) + n) % n]); [16, 8, 0].forEach((s, i) => { c[i] += (h >> s & 255) / 9; }); } b.fillStyle = `rgb(${c.map(Math.round)})`; b.fillRect(x, y, 1, 1); }
      blur = new THREE.Mesh(new THREE.PlaneGeometry(19, 19), new THREE.MeshBasicMaterial({ map: bt, transparent: true, opacity: 0, depthWrite: false })); blur.position.z = 0.05; blur.renderOrder = 1; disc.add(blur);
      const [mt, mg] = K.canvasTex(132, 132); mask = new THREE.Mesh(new THREE.PlaneGeometry(19, 19), new THREE.MeshBasicMaterial({ map: mt, transparent: true, depthWrite: false })); mask.position.z = 0.08; mask.renderOrder = 2; mask.visible = false; disc.add(mask);
      mask.only = L => { mg.clearRect(0, 0, 132, 132); mg.fillStyle = 'rgba(12,16,48,.78)'; for (let i = 0; i < n; i++) if (!L.includes(i)) { mg.beginPath(); mg.moveTo(66, 66); mg.arc(66, 66, 60.5, ((i - 0.5) / n - 0.25) * TAU, ((i + 0.5) / n - 0.25) * TAU); mg.fill(); } mt.needsUpdate = true; mask.visible = true; };
      // What each colour is worth, and how often it comes up, on a board beside it
      const [lt, l] = K.canvasTex(150, 150), rows = [0, 1, 2, 3, 'c300', 'c50', null]; l.fillStyle = '#0c1030'; l.fillRect(0, 0, 150, 150); l.textBaseline = 'middle'; const words = () => rows.forEach((w, i) => { const y = 14 + i * 20.5; l.fillStyle = '#0c1030'; l.fillRect(0, y - 9, 150, 18); l.fillStyle = css(hue(w)); l.fillRect(6, y - 7, 14, 14); if (art(w)) K.pixels(l, Shop.ART[art(w)], 8, y - 5); l.font = '17px VT323,monospace'; l.textAlign = 'left'; l.fillStyle = w === null ? '#9aa3b8' : css(hue(w)); l.fillText(label(w), 26, y); l.textAlign = 'right'; l.fillStyle = '#ffffff'; l.fillText(Math.round(WHEEL.filter(v => v === w).length / n * 100) + '%', 146, y); lt.needsUpdate = true; }); words(); document.fonts?.load('17px VT323').then(words);
      L.push([46.2, 0, -3, 47, 4, -2, GOLD], [58, 0, -3, 58.8, 4, -2, GOLD], [46, 4, -3, 59, 17.6, -1.4, NAVY], [45.7, 17.6, -3.2, 59.3, 18.2, -1.2, GOLD]); const o = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 12.2), new THREE.MeshBasicMaterial({ map: lt })); o.position.set(52.5, 10.8, -1.1); k.G.add(o); }
    // One pointer at the top, and two more that light up for a triple spin
    flaps = [0, 1, 2].map(i => { const a = i * TAU / 3, o = new THREE.Group(), m = K.blocks([[-0.8, -0.4, 0, 0.8, 0.7, 0.6, RED], [-0.45, -1.7, 0, 0.45, -0.4, 0.6, RED]], K.L); o.add(m); o.position.set(36 + Math.sin(a) * 10, 12.6 + Math.cos(a) * 10, 0.1); o.rotation.z = -a; o.visible = !i; k.G.add(o); return { o, m }; });
    // The board of pegs, with nine places to land
    L.push([-54, 0, -3, -34, 1.2, 1.4, GOLD], [-53.4, 1.2, -2, -34.6, 22.6, -0.9, NAVY], [-54, 1.2, -2, -53, 22.6, 0.6, TEAL], [-35, 1.2, -2, -34, 22.6, 0.6, TEAL], [-50, 23.1, -1.6, -38, 26.8, 0.6, NAVY], [-50.4, 26.8, -1.8, -37.6, 27.4, 0.8, GOLD], [-54, 22.6, -1.9, -34, 23.1, 0.7, GOLD]);
    for (let r = 0; r < ROWS; r++) for (let j = -5; j <= 5; j++) { const x = (j + (r % 2 ? 0.5 : 0)) * PEG; if (Math.abs(x) < 8.7) L.push([-44 + x - 0.2, TOP - r * DROPY - 1.35, -0.9, -44 + x + 0.2, TOP - r * DROPY - 0.95, 0.1, 0xffffff]); }
    DROP.forEach((w, i) => { const x = -44 + (i - 4) * PEG; L.push([x - PEG / 2, 1.2, -0.9, x + PEG / 2, 4.3, -0.7, hue(w)], [x - PEG / 2 - 0.1, 1.2, -0.9, x - PEG / 2 + 0.1, 4.9, 0.1, GOLD]); if (!art(w)) return; const [t, g] = K.canvasTex(10, 10); K.pixels(g, Shop.ART[art(w)], 0, 0); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, transparent: true })); m.position.set(x, 2.6, -0.6); k.G.add(m); }); L.push([-44 + 4.5 * PEG - 0.1, 1.2, -0.9, -44 + 4.5 * PEG + 0.1, 4.9, 0.1, GOLD]);
    balls = Array.from({ length: MOST }, () => { const o = K.blocks([[-0.55, -0.35, -0.35, 0.55, 0.35, 0.35, GOLD], [-0.35, -0.55, -0.35, 0.35, 0.55, 0.35, 0xffe98a]], K.B); o.visible = false; k.G.add(o); return o; });
    // Three boxes, each with a lid that comes off
    lids = [60, 70, 80].map((x, i) => { const c = [RED, TEAL, PURPLE][i]; L.push([x - 2.4, 0, -2.4, x + 2.4, 0.6, 2.4, GOLD], [x - 2.2, 0.6, -2.2, x + 2.2, 3.6, 2.2, c], [x - 0.5, 0.6, 2.2, x + 0.5, 3.6, 2.35, GOLD]); const o = K.blocks([[-2.45, 0, -2.45, 2.45, 0.9, 2.45, c], [-0.5, 0.05, -2.5, 0.5, 0.95, 2.5, GOLD], [-0.9, 0.9, -0.4, -0.1, 1.6, 0.4, GOLD], [0.1, 0.9, -0.4, 0.9, 1.6, 0.4, GOLD]], K.L); o.position.set(x, 3.6, 0); k.G.add(o); return o; });
    inside = [60, 70, 80].map(x => { const [t, g] = K.canvasTex(10, 10), m = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, transparent: true, side: THREE.DoubleSide })); m.visible = false; m.position.set(x, 5.6, 0.2); k.G.add(m); return { m, set: w => { g.clearRect(0, 0, 10, 10); if (art(w)) K.pixels(g, Shop.ART[art(w)], 0, 0); t.needsUpdate = true; } }; });
    L.push([63, 11, -2, 77, 14.8, 0.6, NAVY], [62.6, 14.8, -2.2, 77.4, 15.4, 0.8, GOLD], [62, 0, -4, 63, 15, -3, NAVY], [77, 0, -4, 78, 15, -3, NAVY], [62, 13.6, -4, 78, 15, -2, NAVY]);
    k.G.add(K.blocks(L, K.L)); sign('wheel', 36, 24.6, 11.4); sign('drop', -44, 24.95, 11.4); sign('box', 70, 12.9, 13); Object.keys(GAMES).forEach(rest); document.fonts?.load('19px VT323').then(() => { if (!play) Object.keys(GAMES).forEach(rest); });
    prize = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })); prize.visible = false; k.G.add(prize);
  }
  function enter() { play = loot = boxes = null; seat = 0; shot = null; prize.visible = false; balls.forEach(o => { o.visible = false; }); mask.visible = false; flaps.forEach(({ o }, i) => { o.visible = !i; }); inside.forEach(q => { q.m.visible = false; }); Object.keys(GAMES).forEach(rest); draw(); }

  // Which game you are standing at, and for the boxes which box
  function near() { const p = K.api().player.p; if (p.y > 6 || p.z < -1 || p.z > 14) return null; for (const id in GAMES) if (Math.abs(p.x - GAMES[id].x) < GAMES[id].wide) return id; return null; }
  const pick = () => { const x = K.api().player.p.x; return x < 65 ? 0 : x < 75 ? 1 : 2; };
  function tip() { if (play) return play.id === 'drop' ? can('drop') ? `<b>${K.api().key()}</b> drop another, ${GAMES.drop.cost} coins` : 'Out of coins' : ''; const id = near(); if (!id) return null; const g = GAMES[id], S = K.api().S; if (boxes && id === 'box') return ''; return Feats.dev || S.coins >= g.cost ? `<b>${K.api().key()}</b> ${id === 'wheel' ? 'spin the wheel' : id === 'drop' ? 'drop a coin' : 'open the ' + ['red', 'blue', 'purple'][pick()] + ' box'}, ${g.cost} coins` + (id === 'wheel' && can(id, 3) ? `<br><b>${K.api().key3()}</b> triple spin, three prizes, ${g.cost * 3} coins` : '') : `This costs ${g.cost} coins. Finish levels to earn more`; }

  const can = (id, n = 1) => Feats.dev || K.api().S.coins >= GAMES[id].cost * n, give = w => w === null ? {} : typeof w === 'string' ? { coins: +w.slice(1) } : Shop.draw(w);
  // What the purse shows: everything is saved at once, but a coin still falling has not told you yet
  const purse = () => { const S = K.api().S; return Feats.dev ? S.coins : S.coins - (play && play.id === 'drop' ? play.balls.reduce((n, b) => n + (b.down ? 0 : b.r.coins + b.r.back), 0) : 0); };
  // Another coin into the board, as often as you can press
  function toss() {
    const q = play, live = q.balls.filter(b => !b.down).length; if (live >= MOST) return; if (!can('drop')) { K.tone(170, 120, 0.12, 0.14, 'square'); signs.drop('NO COINS', 'Finish levels', '#ff8a72'); return; }
    const a = K.api(), path = Array.from({ length: ROWS }, () => Math.floor(Math.random() * 2)), w = DROP[path.reduce((x, y) => x + y, 0)], r = Shop.award(a.S, GAMES.drop.cost, give(w)); a.save(); q.balls = q.balls.filter(b => !b.down || b.t < LAND + 0.5); q.balls.push({ path, w, r, t: 0, tick: -1, down: false }); q.n++; q.end = 0; walked = false; K.money(purse()); K.pip(); K.tone(1568, 1568, 0.07, 0.1, 'square'); K.tone(2093, 2093, 0.14, 0.08, 'square', 0.04); a.tip(tip());
  }

  function use(n = 1) {
    const id = near(), g = GAMES[id], a = K.api(), S = a.S; if (play && play.id === 'drop') { toss(); return true; } if (!id || play || (id === 'box' && boxes)) return !!id; if (id !== 'wheel') n = 1; if (!can(id, n)) { K.tone(170, 120, 0.12, 0.14, 'square'); K.tone(130, 90, 0.18, 0.14, 'square', 0.1); return true; }
    const was = S.coins, any = n => Math.floor(Math.random() * n), q = { id, t: 0, was, tick: -1, end: 0 }; let w; if (id === 'drop') { play = { ...q, balls: [], n: 0 }; loot = null; prize.visible = false; K.won(''); signs.drop('GOOD LUCK', 'Press again for more', '#6fe0ff'); toss(); return true; }
    if (id === 'wheel') { q.i = any(WHEEL.length); q.at = Array.from({ length: n }, (_, k) => (q.i + k * WHEEL.length / 3) % WHEEL.length); w = WHEEL[q.i]; mask.visible = false; flaps.forEach(({ o }, k) => { o.visible = k < n; }); q.from = spin % TAU; q.go = TAU * 3 + ((q.i / WHEEL.length * TAU + (Math.random() - 0.5) * 0.7 * TAU / WHEEL.length - q.from) % TAU + TAU) % TAU; q.T = a.calm() ? 1 : 5; }
    else { q.n = pick(); let r = Math.random(), T = 0; for (const [k, o] of BOX) { if (r < o) { T = k; break; } r -= o; } const all = [T, 'c30', null]; for (let k = 2; k > 0; k--) { const j = any(k + 1); [all[k], all[j]] = [all[j], all[k]]; } q.all = all; w = all[q.n]; q.T = 1.1; inside.forEach((o, k) => o.set(all[k])); }
    q.rs = (q.at || [0]).map(i => { const v = q.at ? WHEEL[i] : w; let r = give(v); for (let k = 0; k < 8 && r.it && q.had && q.had.includes(r.it); k++) r = give(v); if (r.it) q.had = [...(q.had || []), r.it]; return Shop.award(S, g.cost, r); }); q.r = [...q.rs].sort((x, y) => (y.item ? y.item.tier + 1 : 0) - (x.item ? x.item.tier + 1 : 0) || y.coins - x.coins)[0]; q.w = w; a.save(); play = q; loot = null; prize.visible = false; walked = false; K.money(Feats.dev ? was : was - g.cost * n); K.pip(); K.won(''); signs[id](n > 1 ? 'TRIPLE SPIN' : 'GOOD LUCK', '', '#6fe0ff'); K.tone(1568, 1568, 0.09, 0.13, 'square'); K.tone(2093, 2093, 0.2, 0.11, 'square', 0.05); if (id === 'wheel') K.hiss(500, 2400, 0.4, 0.3); a.tip(''); return true;
  }

  function finish(b) {
    const q = play, g = GAMES[q.id], r = b ? b.r : q.r, a = K.api(), it = r.item, y = q.id === 'box' ? 6 : b ? 4 : 12; if (b) b.down = true; else q.end = 0.001; K.money(Feats.dev ? q.was : purse()); if (q.at) mask.only(q.at);
    if (it) { const k = it.tier; signs[q.id](r.dup ? 'AGAIN!' : WIN[k], r.dup ? '+' + r.back + ' coins' : it.name, css(COL[k])); K.bits(24 + k * 24, g.x, y, 2, [COL[k], 0xffffff, 0xffd23f], 7 + k * 2); [0, 4, 7, 12, 16, 19, 24].slice(0, 4 + Math.min(3, k)).forEach((n, i, L) => { const f = 392 * 2 ** (n / 12); K.tone(f, f, i === L.length - 1 ? 0.4 : 0.11, 0.12, 'square', i * 0.08); K.tone(f / 2, f / 2, 0.2, 0.12, 'triangle', i * 0.08); }); if (k > 2) K.tone(60, 28, 0.9, 0.6);
      const l = loot = { item: it, x: g.x + (q.id === 'box' ? (q.n - 1) * 10 + (q.n > 1 ? -5 : 5) : 7), t: 0, clear: false, ready: false }; new THREE.TextureLoader().load(Shop.portrait(it, a.S.wear), t => { if (loot !== l) return t.dispose(); t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding; prize.material.map?.dispose(); prize.material.map = t; prize.material.needsUpdate = true; l.ready = true; }); K.won(q.rs && q.rs.length > 1 ? q.rs : r); }
    else if (r.coins) { signs[q.id]('+' + r.coins, 'coins'); K.bits(r.coins > 100 ? 70 : 26, g.x, y, 2, [0xffd23f, 0xffe98a, 0xf0a820], 8); for (let n = 0; n < (r.coins > 100 ? 20 : 8); n++) K.tone(1200 + (n * 7 % 5) * 170, 1500 + (n * 7 % 5) * 170, 0.06, 0.08, 'square', n * 0.055); }
    else { signs[q.id]('NO WIN', b ? '' : 'Try again?', '#9aa3b8'); K.tone(330, 330, 0.12, 0.1, 'triangle'); K.tone(262, 262, 0.3, 0.1, 'triangle', 0.12); }
    if (q.id === 'box') boxes = { t: 0, n: q.n };
  }

  // Where the coin is, t seconds after it was let go: a hop from peg to peg, then into its place
  function fall(q, t) { const n = Math.floor((t - 0.5) / 0.27), at = k => q.path.slice(0, k).reduce((a, b) => a + b, 0) - Math.min(k, ROWS) / 2; if (t < 0.5) return [0, TOP + 1 - ease(t / 0.5), 0]; if (n >= ROWS) { const u = Math.min(1, (t - 0.5 - ROWS * 0.27) / 0.4); return [at(ROWS), TOP - ROWS * DROPY - (TOP - ROWS * DROPY - 2.4) * u * u, n]; } const u = (t - 0.5) / 0.27 - n; return [at(n) + (at(n + 1) - at(n)) * u, TOP - n * DROPY - DROPY * u + Math.sin(u * Math.PI) * 0.75, n]; }

  function draw() {
    const t = clock;
    balls.forEach((o, k) => { const b = play && play.id === 'drop' && play.balls[k]; o.visible = !!b; if (!b) return; const [x, y] = fall(b, Math.min(LAND, step(b.t))); o.position.set(-44 + x * PEG, y, -0.35 + (k % 5) * 0.03); o.rotation.z = -x * 1.6; });
    lids.forEach((o, k) => { const mine = play && play.id === 'box' && play.n === k ? play.t : boxes ? 9 : 0, late = boxes && boxes.n !== k ? boxes.t - 0.7 : mine ? mine - 0.6 : -1, shut = boxes && boxes.t > 4.2 ? ease((boxes.t - 4.2) / 0.4) : 0, up = ease(late / 0.35) * (1 - shut), shake = mine && mine < 0.6 ? Math.sin(step(t) * 60) * 0.12 : 0; o.position.set([60, 70, 80][k] + shake, 3.6 + up * 4.6 + (up ? 0 : Math.max(0, Math.sin(step(t) * 2.2 - k * 1.1) - 0.85) * 2), -up * 1.6); o.rotation.x = -up * 0.5; const m = inside[k].m; m.visible = up > 0.3 && !(loot && boxes && boxes.n === k); m.position.y = 3 + up * 2.2; });
    if (loot) { const u = Math.min(1, loot.t / 0.8); prize.visible = loot.ready; prize.position.set(loot.x, 3 + Math.sin(u * Math.PI) * 4 + (u < 1 ? (1 - u) * 5 : Math.round(Math.sin(t * 3) * 3) / 12), 0.5 + u * 5.5); prize.rotation.y = u < 1 ? u * 12.566 : Math.floor(Math.sin(t * 1.3) * 4) / 9; } else prize.visible = false;
  }

  // The wheel turns on every frame, not in steps like the rest, or the slices cannot be followed
  function turn() {
    const q = play && play.id === 'wheel' ? play : null, u = q ? Math.min(1, q.t / q.T) : 1; if (q) spin = q.from + q.go * (1 - (1 - u) ** 3); disc.rotation.z = spin; const v = q && !q.end ? 3 * q.go * (1 - u) ** 2 / q.T : 0; blur.material.opacity = Math.max(0, Math.min(0.75, (v - 2.6) / 4)); blur.visible = blur.material.opacity > 0; for (const { m } of flaps) m.rotation.z = v ? -0.5 * (1 - (spin * WHEEL.length / TAU + 0.5) % 1) : 0;
    if (q && !q.end && q.at.length < 2 && v < 2.6) { const i = Math.floor(spin / TAU * WHEEL.length + 0.5) % WHEEL.length; if (i !== q.seen) { q.seen = i; signs.wheel(label(WHEEL[i]).toUpperCase(), '', WHEEL[i] === null ? '#9aa3b8' : css(hue(WHEEL[i]))); } }
  }
  // Every frame. True while a game has hold of the runner
  function tock(dt, walking) {
    clock += dt; const a = K.api(), q = play; if (boxes && (boxes.t += dt) > 4.7) { boxes = null; rest('box'); } if (loot) loot.t += dt;
    if (q) {
      q.t += dt; if (!walking) walked = true;
      if (q.id === 'drop') { let live = 0; for (const b of q.balls) { b.t += dt; if (b.down) continue; live++; const n = fall(b, b.t)[2]; if (n !== b.tick && b.t > 0.5) { b.tick = n; const f = 330 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][Math.min(8, n)] / 12); K.tone(f, f, 0.09, 0.13 / Math.sqrt(q.balls.length), 'triangle'); } if (b.t >= LAND) finish(b); } if (live) q.end = 0; else if ((q.end += dt) > 2.4 || (q.end > 0.5 && walked && walking)) { play = null; rest('drop'); } }
      else if (!q.end) { const u = Math.min(1, q.t / q.T); if (q.id === 'wheel') { const k = Math.floor((q.from + q.go * (1 - (1 - u) ** 3)) * WHEEL.length / TAU + 0.5); if (k !== q.tick) { q.tick = k; K.tone(900 - u * 300, 700 - u * 250, 0.03, 0.05 + u * 0.09, 'square'); } } else if (Math.floor(q.t * 12) !== q.tick && q.t < 0.6) { q.tick = Math.floor(q.t * 12); K.tone(200 + q.tick * 30, 160, 0.04, 0.12, 'square'); } if (u >= 1) finish(); }
      else if ((q.end += dt) > 3 || (q.end > 0.7 && walked && walking)) { play = null; mask.visible = false; flaps.forEach(({ o }, i) => { o.visible = !i; }); if (q.id !== 'box') rest(q.id); }
    }
    turn(); if ((frame += dt) >= 1 / Math.max(8, Math.min(24, a.S.fps))) { frame = 0; draw(); }
    const by = loot ? Math.hypot(a.player.p.x - loot.x, a.player.p.z - 6) : 9; if (loot && by > 3) loot.clear = true; // standing where it lands is not choosing it
    if (loot && loot.clear && !play && loot.t > 1 && loot.ready && by < 2.7 && a.player.p.y < 5) { const it = loot.item; loot = null; prize.visible = false; if (Feats.dev || Feats.mine(it.kind, it.what)) { a.wear(it); a.say('Wearing it now', '#ffd23f'); } K.bits(16, a.player.p.x, 2.5, 6, [COL[it.tier], 0xffffff], 5); [0, 4, 7, 12].forEach((n, i) => K.tone(392 * 2 ** (n / 12), 392 * 2 ** (n / 12), 0.12, 0.1, 'square', i * 0.06)); K.won(''); }
    // The view moves to a seat in front of the game, and back when it is over
    seat += ((play ? 1 : 0) - seat) * (1 - Math.exp(-dt * (play ? 5 : 6))); if (play) shot = GAMES[play.id]; if (seat > 0.004 && shot) View.C.cine = { p: V(...shot.eye), a: V(...shot.at), fov: 58, k: a.calm() ? play ? 1 : 0 : seat };
    if (play) View.C.act = play.id === 'drop' ? play.balls.length && play.balls[play.balls.length - 1].t < 0.25 ? { ...K.pose.toss, face: Math.PI } : { ...K.pose.ready, face: Math.PI } : play.end && (play.r.item || play.r.coins) ? { ...K.pose.cheer, lift: Math.abs(Math.sin(clock * 9)) * 0.35, face: 0.25 } : play.t < 0.3 && !play.end ? { ...K.pose.toss, face: Math.PI } : { ...K.pose.ready, face: Math.PI };
    return !!play;
  }
  return { build, solid, enter, near, tip, use, tock, GAMES, WHEEL, DROP, BOX, get busy() { return !!play; }, get seat() { return seat; }, get now() { return play; }, get loot() { return loot; } };
})();
