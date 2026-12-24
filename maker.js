// Level designer: pick a style, line up blocks, fine-tune each one, and watch it being built in the real world beside the page.
// A level somebody makes is the same kind of thing as the built-in ones: a style and a list of blocks (see kit.js).
const Maker = (() => {
  const KEY = 'driftline-made', MOST = 60, DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]], EXTRA = [['gap', 'Extra gap before it', 0, 60, 1], ['lift', 'Move up or down', -40, 40, 1], ['shift', 'Move sideways', -30, 30, 1]];
  let kept = [], defs = {}; const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), num = (v, a, b, d) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
  // Keep only blocks and numbers that exist, inside their limits. Used for anything loaded or pasted in
  function tidy(list, deep) {
    return (Array.isArray(list) ? list : []).filter(b => b && Kit.BLOCKS[b.t] && Object.prototype.hasOwnProperty.call(Kit.BLOCKS, b.t) && !(deep && (b.t === 'turn' || b.t === 'fork' || b.t === 'gate'))).slice(0, MOST).map(b => {
      const o = { t: b.t }, P = Kit.BLOCKS[b.t].opts; for (const k in P) if (k === 't') o.side = b.side < 0 ? -1 : 1; else if (Number.isFinite(b[k])) o[k] = num(b[k], P[k][1], P[k][2], P[k][4]); for (const [k, , a, z] of EXTRA) if (b[k]) o[k] = num(b[k], a, z, 0); if (b.col) o.col = num(b.col | 0, 0, Kit.COLOURS.length - 1, 0); if (b.seed) o.seed = num(b.seed | 0, 0, 999, 0); if (b.wait) o.wait = 1; if (b.t === 'fork') { o.lanes = (Array.isArray(b.lanes) ? b.lanes : []).slice(0, 3).map(l => tidy(l, true)); while (o.lanes.length < 2) o.lanes.push([{ t: 'gaps' }]); } return o;
    });
  }
  const fix = m => ({ id: /^my-[a-z0-9]{1,16}$/.test(m.id) ? m.id : 'my-' + Date.now().toString(36), name: String(m.name || 'My level').slice(0, 28), look: Object.prototype.hasOwnProperty.call(Kit.LOOKS, m.look) ? m.look : 'meadow', dress: num(m.dress, 0, 2, 1), ground: m.ground === 0 ? 0 : 1, seed: num(m.seed | 0, 1, 9999, 1), list: tidy(m.list) });
  try { kept = JSON.parse(localStorage.getItem(KEY) || '[]').map(fix); } catch {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); return true; } catch { return false; } };
  function build(m) { const d = Kit.make({ id: m.id, name: m.name, look: m.look, dress: m.dress, seed: m.seed, par: 0, mine: true, list: JSON.parse(JSON.stringify(m.list)) }); d.ground = m.ground ? undefined : 0; return defs[m.id] = Levels.ready(d); }
  const get = id => { const m = kept.find(k => k.id === id); return m && (defs[id] || build(m)); }, all = () => kept.map(m => get(m.id));

  // ---------- the page ----------
  // ctx: show(def, spot) loads the level and stands the camera at spot, play(def, block), home() leaves it, changed() redraws other menus
  let el, ctx, cur = null, sel = null, note = '', timer = 0, sure = '';
  const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1], opt = (v, now, n) => `<option value="${v}"${String(v) === String(now) ? ' selected' : ''}>${esc(n)}</option>`;
  function open(id) { cur = kept.find(k => k.id === id); if (!cur) return; sel = null; mine = false; plan = null; sheet = ''; note = ''; past = []; ahead = []; now = face(); bad = null; rebuild(0); draw(); }
  function close() { halt(); cur = sel = null; clearTimeout(timer); ctx.home(); draw(); }
  function create(from) {
    const m = fix({ id: 'my-' + Date.now().toString(36), name: from ? from.name + ' copy' : 'My level ' + (kept.length + 1), look: from ? from.look : 'meadow', seed: from ? 1 + (from.seed | 0) % 9998 : 1 + Math.floor(Math.random() * 9998), list: from ? from.list : [{ t: 'gaps' }, { t: 'gate' }, { t: 'slide' }] });
    kept.unshift(m); if (!store()) { kept.shift(); note = 'There is no room to save another level.'; return draw(); } ctx.changed(); open(m.id);
  }
  // Which frame of the built level a chosen block starts at. Blocks inside a split path are logged in order too
  const inOrder = () => { const o = [], walk = (l, lane) => l.forEach((b, i) => { if (lane && (b.t === 'turn' || b.t === 'fork')) return; o.push({ b, l, i, lane }); if (b.lanes) b.lanes.forEach(q => walk(q, true)); }); walk(cur.list, false); return o; };
  function spot(def) { const L = def.log || [], want = sel && sel[0][sel[1]], i = inOrder().findIndex(o => o.b === want), hit = L[Math.max(0, i)] || { f: { x: 0, y: 0, z: 0, d: 0 } }, next = L[i + 1], F = DIRS[hit.f.d]; return { ...hit.f, len: next && next.f.d === hit.f.d ? Math.hypot(next.f.x - hit.f.x, next.f.y - hit.f.y, next.f.z - hit.f.z) : 60, yaw: Math.atan2(-F[0], -F[1]), F }; }
  // Something changed: save, and build it again a moment after the last change
  function rebuild(wait = 140) {
    clearTimeout(timer); delete defs[cur.id]; if (!store()) note = 'This browser is out of room, so the last change is not saved.';
    timer = setTimeout(() => { if (!cur) return; measure(); try { const d = build(cur); ctx.show(d, () => spot(d)); if (!prover) note = ''; } catch (e) { note = 'That combination could not be built: ' + e.message; } status(); }, wait);
  }
  const look = () => { if (cur && defs[cur.id]) ctx.look(spot(defs[cur.id])); }, status = () => { const n = el.querySelector('.mnote'); if (n) n.textContent = note || (cur ? count() : ''); };
  const count = () => { const n = cur.list.length, g = cur.list.filter(b => b.t === 'gate').length, c = defs[cur.id] && World.course && World.course.def === defs[cur.id] ? '   ' + World.course.length + ' m' : ''; return n + (n === 1 ? ' block' : ' blocks') + '   ' + g + (g === 1 ? ' gate' : ' gates') + c + (n > 8 && !g ? '   Add a gate or two, so a fall costs less' : ''); };
  // Undo: a picture of the level before each change, held in memory. Dragging one slider counts as one change
  const face = () => JSON.stringify({ look: cur.look, dress: cur.dress, ground: cur.ground, list: cur.list }); let past = [], ahead = [], now = '', what = '', whenAt = 0;
  const changed = (tag = '') => { const t = Date.now(), f = face(); if (f !== now) { if (!(tag && tag === what && t - whenAt < 1200)) { past.push(now); if (past.length > 60) past.shift(); } ahead = []; now = f; } what = tag; whenAt = t; halt(); bad = null; ctx.edited(cur.id); rebuild(); };
  function step(from, to) { if (!from.length) return; to.push(now); now = from.pop(); Object.assign(cur, JSON.parse(now)); what = ''; sel = null; halt(); bad = null; ctx.edited(cur.id); rebuild(0); draw(); }
  // Can this be finished? The test runner tries it on a thread of its own, and the block that stops it is marked
  let prover = null, bad = null; const halt = () => { if (prover) prover.terminate(); prover = null; };
  function prove() {
    halt(); bad = null; const id = cur.id; try { prover = new Worker('prove.js'); } catch { note = 'The check could not start here.'; return draw(); } note = 'Checking. A test runner is trying your level...'; draw('[data-act=prove]');
    const end = t => { halt(); note = t; draw('[data-act=prove]'); }; prover.onerror = () => end('The check could not run here.');
    prover.onmessage = e => { const r = e.data; if (!cur || cur.id !== id) return halt(); if (!r.done) { note = 'Checking' + (r.ways > 1 ? ' way ' + (r.way + 1) + ' of ' + r.ways : '') + ': gate ' + r.n + ' of ' + r.all; return status(); }
      if (r.ok) return end('Yes. The test runner finished it in ' + r.time.toFixed(0) + ' seconds' + (r.ways > 1 ? ', every way through.' : '.')); const o = inOrder()[r.at]; if (!o) return end('The test runner could not finish it.'); sel = [o.l, o.i]; sel.lane = o.lane; bad = o.b; end('The test runner kept failing at the marked block (' + Kit.BLOCKS[o.b.t].name + '). A person might still manage it, but try making it easier.'); look(); paint(); };
    prover.postMessage(JSON.parse(JSON.stringify(cur)));
  }

  // ---------- the plan: the level itself seen from above, built from the same blocks but without a single polygon ----------
  // Every piece remembers which block it belongs to. tag = place in the order they are built, -1 for the start, -2 for the finish
  function survey(m) {
    const d = Levels.ready(Kit.make({ id: 'my-plan', name: '', look: m.look, dress: 0, seed: m.seed, par: 0, mine: true, list: JSON.parse(JSON.stringify(m.list)) })), B = [], none = {}, tag = () => d.log.end ? -2 : d.log.length - 1, put = (x0, y0, z0, x1, y1, z1, c, up) => { B.push([Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), c, tag(), up || 0]); return none; };
    const vols = []; vols.push = v => { v.tag = tag(); return Array.prototype.push.call(vols, v); };
    const K = { block: (x0, y0, z0, x1, y1, z1, c) => put(x0, y0, z0, x1, y1, z1, c), slope: (ax, u0, y0, u1, y1, c, w, k) => ax ? put(c - w / 2, y0, u0, c + w / 2, y1, u1, k, 1) : put(u0, y0, c - w / 2, u1, y1, c + w / 2, k, 1), launch: (ax, u, s, y, c, w) => ax ? put(c - w / 2, y, u, c + w / 2, y + 11, u + s * 20, 'up', 1) : put(u, y, c - w / 2, u + s * 20, y + 11, c + w / 2, 'up', 1) };
    d.dry = true; const c = d.make(K, { boxes: [], deco: [], vols }, null); return { B, vols, log: d.log, gates: c.gates, route: c.route, c: Previews.painter((Kit.LOOKS[m.look] || Kit.LOOKS.meadow).pal).c };
  }
  const ink = (c, k) => { const n = typeof k === 'number' ? k : c[k] ?? c.body; return typeof n === 'number' ? n : c.body; }, css = (n, t = 0) => { const f = s => { const v = n >> s & 255; return Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t); }; return `rgb(${f(16)},${f(8)},${f(0)})`; };
  // A picture of one block, drawn at a slant from its real shape
  const pics = {}; function picture(t) {
    const key = cur.look + t; if (pics[key]) return pics[key]; const W = 132, H = 74, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H;
    if (t === 'gate' || t === 'turn') { const c = Previews.painter(Kit.LOOKS[cur.look].pal).c; g.fillStyle = css(ink(c, 'top')); if (t === 'gate') { g.fillRect(16, 54, 100, 10); g.fillStyle = '#fff'; for (const x of [36, 90]) g.fillRect(x, 16, 6, 40); g.fillStyle = '#3df0ff'; g.fillRect(36, 12, 60, 8); } else { g.fillRect(48, 34, 16, 34); g.fillRect(48, 24, 44, 16); g.fillStyle = '#ffc62b'; g.beginPath(); g.moveTo(90, 14); g.lineTo(112, 32); g.lineTo(90, 50); g.fill(); } return pics[key] = cv.toDataURL(); }
    let P; try { P = survey({ look: cur.look, seed: 5, list: [t === 'fork' ? { t, lanes: [[{ t: 'gaps' }], [{ t: 'walls' }]] } : { t }] }); } catch { return ''; }
    const B = P.B.filter(b => b[7] >= 0), V = P.vols.filter(v => v.tag >= 0), at = (x, y, z) => [-z * 0.86 + x * 0.42, -y * 0.9 + x * 0.3 - z * 0.06], pts = [...B.flatMap(b => [at(b[0], b[1], b[2]), at(b[3], b[4], b[5]), at(b[0], b[4], b[5]), at(b[3], b[1], b[2])]), ...V.filter(v => v.type === 'hoop').flatMap(v => [at(v.x, v.y - 5, v.z), at(v.x, v.y + 5, v.z)])]; if (!pts.length) return pics[key] = cv.toDataURL();
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 || 1, h = Math.max(...ys) - y0 || 1, k = Math.min((W - 10) / w, (H - 10) / h, 2.4), S = (x, y, z) => { const p = at(x, y, z); return [(p[0] - x0) * k + (W - w * k) / 2, (p[1] - y0) * k + (H - h * k) / 2]; };
    const face = (q, col) => { g.fillStyle = col; g.beginPath(); q.forEach((p, n) => n ? g.lineTo(...p) : g.moveTo(...p)); g.fill(); };
    for (const b of B.sort((p, q) => p[0] + p[3] - q[0] - q[3] || p[4] - q[4])) { const n = ink(P.c, b[6]), [X0, Y0, Z0, X1, Y1, Z1, , , up] = b, back = up ? Y0 : Y1; face([S(X1, Y0, Z0), S(X1, Y0, Z1), S(X1, back, Z1), S(X1, Y1, Z0)], css(n, -0.28)); face([S(X0, Y1, Z0), S(X1, Y1, Z0), S(X1, back, Z1), S(X0, back, Z1)], css(n, 0.12)); }
    g.lineWidth = 3; for (const v of V) if (v.type === 'hoop') { const p = S(v.x, v.y, v.z); g.strokeStyle = '#3df0ff'; g.beginPath(); g.ellipse(p[0], p[1], Math.max(3, 3 * k), Math.max(6, 6 * k), 0, 0, 7); g.stroke(); } else if (v.type === 'wind' || v.type === 'stream') { const a = S((v.lo[0] + v.hi[0]) / 2, v.lo[1], (v.lo[2] + v.hi[2]) / 2), b = S((v.lo[0] + v.hi[0]) / 2, v.hi[1], (v.lo[2] + v.hi[2]) / 2); g.strokeStyle = '#ffffffaa'; for (const o of [-7, 0, 7]) { g.beginPath(); g.moveTo(a[0] + o, a[1]); g.lineTo(b[0] + o, b[1]); g.stroke(); } }
    return pics[key] = cv.toDataURL();
  }

  // The finish check loads this file on a thread of its own, where there is no page
  const PAGE = typeof document !== 'undefined', cv = PAGE ? document.createElement('canvas') : { setAttribute() {}, addEventListener() {}, getContext() {} }, pen = cv.getContext('2d'); let plan = null, eye = null, mine = false, drag = null, over = null, tab = 'Basic pieces', sheet = '', wideT = 0; cv.setAttribute('aria-label', 'Plan of the level, seen from above'); cv.tabIndex = 0;
  // Where each block lies on the ground, and the places another could go in between
  function measure() {
    try { plan = survey(cur); } catch { return; } const O = inOrder(); plan.items = O.map((o, i) => { const f = plan.log[i] ? plan.log[i].f : plan.log.end, r = [f.x, f.z, f.x, f.z], grow = (x0, z0, x1, z1) => { r[0] = Math.min(r[0], x0); r[1] = Math.min(r[1], z0); r[2] = Math.max(r[2], x1); r[3] = Math.max(r[3], z1); }; for (const b of plan.B) if (b[7] === i) grow(b[0], b[2], b[3], b[5]); for (const v of plan.vols) if (v.tag === i && v.type === 'hoop') grow(v.x - 5, v.z - 5, v.x + 5, v.z + 5); if (r[2] - r[0] < 8) { r[0] -= 4; r[2] += 4; } if (r[3] - r[1] < 8) { r[1] -= 4; r[3] += 4; } return { ...o, f, r }; });
    plan.slots = plan.items.map(o => ({ l: o.l, i: o.i, lane: o.lane, f: o.f })); plan.items.forEach((o, n) => { if (o.i !== o.l.length - 1) return; let f = plan.log.end; if (o.lane) { const F = DIRS[o.f.d], r = o.r; f = { ...o.f, x: F[0] > 0 ? r[2] : F[0] < 0 ? r[0] : (r[0] + r[2]) / 2, z: F[1] > 0 ? r[3] : F[1] < 0 ? r[1] : (r[1] + r[3]) / 2 }; } plan.slots.push({ l: o.l, i: o.i + 1, lane: o.lane, f }); }); if (!plan.items.length) plan.slots.push({ l: cur.list, i: 0, f: plan.log.end || { x: 0, y: 0, z: -18, d: 0 } });
    if (!mine) fit(); paint();
  }
  function fit() { if (!plan) return; mine = false; const w = cv.width || 600, h = cv.height || 300, xs = plan.route.map(p => p[0]), zs = plan.route.map(p => p[2]), x0 = Math.min(...xs) - 24, x1 = Math.max(...xs) + 24, z0 = Math.min(...zs) - 24, z1 = Math.max(...zs) + 24, side = (z1 - z0) / h > (x1 - x0) / w * 1.0 && (z1 - z0) / w < (z1 - z0) / h; /* a long thin course lies on its side, so it fills the board */ eye = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, side, k: side ? Math.min(w / (z1 - z0), h / (x1 - x0), 6) : Math.min(w / (x1 - x0), h / (z1 - z0), 6) }; }
  const toScr = (x, z) => eye.side ? [cv.width / 2 - (z - eye.z) * eye.k, cv.height / 2 + (x - eye.x) * eye.k] : [cv.width / 2 + (x - eye.x) * eye.k, cv.height / 2 + (z - eye.z) * eye.k], toMap = (px, py) => { const a = (px - cv.width / 2) / eye.k, b = (py - cv.height / 2) / eye.k; return eye.side ? [eye.x + b, eye.z - a] : [eye.x + a, eye.z + b]; };
  const box = (x0, z0, x1, z1) => { const a = toScr(x0, z0), b = toScr(x1, z1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])]; }, turned = (f, dx = 0, dz = 0) => { const F = DIRS[f.d], a = toScr(f.x + dx, f.z + dz), b = toScr(f.x + dx + F[0], f.z + dz + F[1]); return [a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])]; };
  function paint() {
    if (!plan || !eye || !cur) return; const g = pen, W = cv.width, H = cv.height, u = Math.max(1, W / 760); g.fillStyle = '#0b1028'; g.fillRect(0, 0, W, H); g.fillStyle = '#19214a'; const [ax, az] = toMap(0, 0), [bx, bz] = toMap(W, H), st = eye.k > 1.6 ? 10 : eye.k > 0.4 ? 40 : 160; for (let x = Math.ceil(Math.min(ax, bx) / st) * st; x < Math.max(ax, bx); x += st) for (let z = Math.ceil(Math.min(az, bz) / st) * st; z < Math.max(az, bz); z += st) { const p = toScr(x, z); g.fillRect(p[0] - u, p[1] - u, 2 * u, 2 * u); }
    const held = drag && drag.block && drag.mode ? plan.items.findIndex(o => o.b === drag.block) : -1, kids = held >= 0 && plan.items[held].b.lanes ? plan.items[held].b.lanes.reduce((n, l) => n + l.length, 0) : 0, moving = t => held >= 0 && t >= held && t <= held + kids;
    g.strokeStyle = '#ffffff55'; g.lineWidth = 1.5 * u; g.setLineDash([5 * u, 5 * u]); g.beginPath(); plan.route.forEach((p, n) => { const q = toScr(p[0], p[2]); n ? g.lineTo(...q) : g.moveTo(...q); }); g.stroke(); g.setLineDash([]);
    if (!plan.sorted) plan.sorted = plan.B.slice().sort((p, q) => p[4] - q[4]); const slab = (b, dx, dz) => { const r = box(b[0] + dx, b[2] + dz, b[3] + dx, b[5] + dz), n = ink(plan.c, b[6]); g.fillStyle = css(n, -0.45); g.fillRect(r[0], r[1], Math.max(1.5, r[2]), Math.max(1.5, r[3])); if (r[2] > 3 && r[3] > 3) { g.fillStyle = css(n, 0.08); g.fillRect(r[0] + 1, r[1] + 1, r[2] - 2, r[3] - 2); } };
    const ring = (v, dx, dz) => { const p = toScr(v.x + dx, v.z + dz); g.strokeStyle = '#3df0ff'; g.lineWidth = 2.5 * u; g.beginPath(); g.arc(p[0], p[1], Math.max(3 * u, 4.5 * eye.k), 0, 7); g.stroke(); }, air = (v, dx, dz) => { const r = box(v.lo[0] + dx, v.lo[2] + dz, v.hi[0] + dx, v.hi[2] + dz); g.fillStyle = '#bdf0ff2e'; g.fillRect(...r); };
    const all = (when, dx, dz) => { for (const b of plan.sorted) if (when(b[7])) slab(b, dx, dz); for (const v of plan.vols) if (when(v.tag)) { if (v.type === 'hoop') ring(v, dx, dz); else if (v.type === 'wind' || v.type === 'stream') air(v, dx, dz); } };
    if (held >= 0) { g.globalAlpha = 0.25; all(moving, 0, 0); g.globalAlpha = 1; } all(t => !moving(t), 0, 0);
    // The start, the finish and every gate
    plan.gates.forEach((q, n) => { const last = n === plan.gates.length - 1, p = toScr(q.p[0], q.p[2]), a = toScr(q.p[0] + q.n[0], q.p[2] + q.n[2]), t = Math.atan2(a[1] - p[1], a[0] - p[0]), L = Math.max(9 * u, Math.min(16, q.side || 12) * eye.k); g.save(); g.translate(...p); g.rotate(t); g.fillStyle = n === 0 ? '#7fe0a0' : last ? '#ffc62b' : '#fff'; g.fillRect(-2 * u, -L, 4 * u, L * 2); g.restore(); if (n === 0 || last) label(n ? 'Finish' : 'Start', p[0], p[1] - L - 4 * u, n ? '#ffc62b' : '#7fe0a0'); });
    const mark = (o, col, w = 3) => { const r = box(o.r[0] - 2, o.r[1] - 2, o.r[2] + 2, o.r[3] + 2); g.strokeStyle = col; g.lineWidth = w * u; g.strokeRect(...r); return r; }, now = sel && sel[0][sel[1]]; for (const o of plan.items) { if (o.b === bad) label('Stuck here', ...top(mark(o, '#ff6f57', 4)), '#ff9c8a'); else if (o.b === now && held < 0) label(nameOf(o.b), ...top(mark(o, '#ffc62b')), '#ffc62b'); else if (o === over && !drag) label(nameOf(o.b), ...top(mark(o, '#ffffffaa', 2)), '#fff'); }
    if (!drag || !drag.mode) return;
    if (drag.mode === 'nudge') { const o = plan.items[held], [dx, dz] = drag.by; g.globalAlpha = 0.9; all(moving, dx, dz); g.globalAlpha = 1; const r = mark({ r: [o.r[0] + dx, o.r[1] + dz, o.r[2] + dx, o.r[3] + dz] }, '#3df0ff'); label(drag.word, ...top(r), '#3df0ff'); return; }
    // Where it would go
    for (const s of plan.slots) { if (!fits(s)) continue; const [x, y, t] = turned(s.f), on = s === drag.slot, L = (on ? 22 : 9) * u; g.save(); g.translate(x, y); g.rotate(t); g.fillStyle = on ? '#3df0ff' : '#3df0ff66'; g.fillRect(-(on ? 3 : 1.5) * u, -L, (on ? 6 : 3) * u, L * 2); g.restore(); }
    if (drag.slot && drag.shape) { const [x, y, t] = turned(drag.slot.f); g.save(); g.globalAlpha = 0.75; g.translate(x, y); g.rotate(t); for (const b of drag.shape.B) { g.fillStyle = css(ink(drag.shape.c, b[6]), 0.1); g.fillRect(-b[5] * eye.k, b[0] * eye.k, Math.max(1.5, (b[5] - b[2]) * eye.k), Math.max(1.5, (b[3] - b[0]) * eye.k)); } g.restore(); }
    if (drag.slot) { const p = toScr(drag.slot.f.x, drag.slot.f.z); label(drag.slot.lane ? 'Drop it into this way' : 'Drop it here', p[0], p[1] - 30 * u, '#3df0ff'); }
  }
  const top = r => [r[0] + r[2] / 2, r[1] - 5], label = (t, x, y, c) => { const u = Math.max(1, cv.width / 760), g = pen; g.font = Math.round(19 * u) + 'px VT323,monospace'; g.textAlign = 'center'; const w = g.measureText(t).width + 12 * u; x = Math.max(w / 2, Math.min(cv.width - w / 2, x)); y = Math.max(20 * u, y); g.fillStyle = '#0b1028dd'; g.fillRect(x - w / 2, y - 17 * u, w, 21 * u); g.fillStyle = c; g.fillText(t, x, y - 1.5 * u); };
  const nameOf = b => b.t === 'turn' ? (b.side < 0 ? 'Left' : 'Right') + ' corner' : Kit.BLOCKS[b.t].name, still = t => t === 'gate' || t === 'turn', fits = s => !(s.lane && (still(drag.t) || drag.t === 'fork')) && !(drag.block && drag.block.lanes && drag.block.lanes.includes(s.l));
  const where = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv.width, (e.clientY - r.top) / r.height * cv.height, e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom]; };
  const under = (px, py) => { if (!plan || !eye) return null; const [x, z] = toMap(px, py), pad = Math.max(1, 5 / eye.k); let best = null, small = 1e18; for (const o of plan.items) { const r = o.r; if (x < r[0] - pad || x > r[2] + pad || z < r[1] - pad || z > r[3] + pad) continue; const a = (r[2] - r[0]) * (r[3] - r[1]) * (o.lane ? 0.1 : 1); if (a < small) { small = a; best = o; } } return best; };
  const sized = PAGE && new ResizeObserver(() => { const r = cv.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * q), h = Math.round(r.height * q); if (!w || !h || (w === cv.width && h === cv.height)) return; cv.width = w; cv.height = h; if (!mine) fit(); paint(); }); if (PAGE) sized.observe(cv);

  // ---------- dragging ----------
  // A tile from the tray, or a block already on the plan: near its own place it slides about, near another place it moves there, over the tray it is thrown away
  const chip = PAGE ? document.createElement('img') : {}; chip.id = 'mchip'; chip.alt = ''; chip.hidden = true;
  function begin(e, o) { drag = { x: e.clientX, y: e.clientY, id: e.pointerId, ...o }; }
  function lift(d) { d.mode = 'move'; if (!chip.parentNode) document.body.append(chip); chip.src = picture(d.t); try { const p = survey({ look: cur.look, seed: cur.seed, list: [d.block ? { ...d.block, gap: 0, lift: 0, shift: 0 } : fresh(d.t)] }), f = p.log[0].f; p.B = p.B.filter(b => b[7] >= 0).map(b => [b[0] - f.x, b[1], b[2] - f.z, b[3] - f.x, b[4], b[5] - f.z, b[6]]); d.shape = p; } catch {} document.body.classList.add('dragging'); }
  addEventListener('pointermove', e => {
    if (!cur) return; if (!drag) { if (e.target === cv) { const o = under(...where(e)); if (o !== over) { over = o; cv.style.cursor = o ? 'grab' : 'move'; paint(); } } else if (over) { over = null; paint(); } return; } if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.mode && Math.hypot(dx, dy) < 6) return; e.preventDefault();
    if (drag.pan) { drag.mode = 'pan'; const p = where(e), a = toMap(drag.px, drag.py), b = toMap(p[0], p[1]); eye.x += a[0] - b[0]; eye.z += a[1] - b[1]; drag.px = p[0]; drag.py = p[1]; mine = true; return paint(); }
    if (!drag.mode) lift(drag); const [px, py, inside] = where(e), tray = el.querySelector('.mtray'), T = tray.getBoundingClientRect(), bin = !!drag.block && e.clientX >= T.left && e.clientX <= T.right && e.clientY >= T.top && e.clientY <= T.bottom; drag.bin = bin; tray.classList.toggle('bin', bin); drag.slot = null; drag.mode = 'move';
    if (inside) {
      let best = null, d = 1e9; for (const s of plan.slots) if (fits(s)) { const p = toScr(s.f.x, s.f.z), q = Math.hypot(p[0] - px, p[1] - py); if (q < d) { d = q; best = s; } }
      const o = drag.block && plan.items.find(q => q.b === drag.block); if (o && !still(drag.t)) { const [mx, mz] = toMap(px, py), gx = mx - drag.at[0], gz = mz - drag.at[1], F = DIRS[o.f.d], home = best && best.l === o.l && (best.i === o.i || best.i === o.i + 1) || Math.hypot(gx, gz) < 16; if (home) { const c = (v, a, b) => Math.max(a, Math.min(b, Math.round(v))), gap = c((o.b.gap || 0) + gx * F[0] + gz * F[1], 0, 60), shift = c((o.b.shift || 0) - gx * F[1] + gz * F[0], -30, 30), a = gap - (o.b.gap || 0), s = shift - (o.b.shift || 0); drag.mode = 'nudge'; drag.to = { gap, shift }; drag.by = [F[0] * a - F[1] * s, F[1] * a + F[0] * s]; drag.word = [a ? Math.abs(a) + ' m ' + (a > 0 ? 'further on' : 'back') : '', s ? Math.abs(s) + ' m ' + (s > 0 ? 'right' : 'left') : ''].filter(Boolean).join(', ') || 'Same place'; } }
      if (drag.mode === 'move') drag.slot = best;
    }
    chip.hidden = drag.mode === 'nudge' || !!drag.slot; chip.style.transform = `translate(${e.clientX + 12}px,${e.clientY + 12}px)`; paint();
  }, { passive: false });
  function drop(e, off) {
    const d = drag; if (!d || e.pointerId !== d.id) return; drag = null; chip.hidden = true; document.body.classList.remove('dragging'); el.querySelector('.mtray')?.classList.remove('bin'); if (!cur) return; if (off) return paint();
    if (!d.mode) { if (d.tile) return put(fresh(d.t)); if (d.pan) { sel = null; sheet = ''; return draw(); } const o = plan.items.find(q => q.b === d.block); if (o) pick(o); return; } if (d.mode === 'pan') return;
    if (d.tile) eat = performance.now(); if (d.mode === 'nudge') { const o = plan.items.find(q => q.b === d.block); sel = [o.l, o.i]; sel.lane = o.lane; if (!d.by[0] && !d.by[1]) return draw(); for (const k in d.to) if (d.to[k]) o.b[k] = d.to[k]; else delete o.b[k]; changed(); return draw(); }
    const o = d.block && plan.items.find(q => q.b === d.block); if (d.bin && o) { sel = [o.l, o.i]; sel.lane = o.lane; return remove(); } if (!d.slot) return draw(); const s = d.slot; let n = s.i; if (!d.block && s.l.length >= MOST) { note = MOST + ' blocks is the most one level can hold.'; return status(); }
    if (o) { if (o.lane && o.l.length === 1 && s.l !== o.l) { note = 'A way needs at least one block.'; draw(); return; } o.l.splice(o.i, 1); if (s.l === o.l && o.i < n) n--; } s.l.splice(n, 0, d.block || fresh(d.t)); sel = [s.l, n]; sel.lane = s.lane; changed(); draw();
  }
  let eat = 0; addEventListener('pointerup', e => drop(e)); addEventListener('pointercancel', e => drop(e, true));
  cv.addEventListener('pointerdown', e => { if (e.button > 1 || !eye) return; const [px, py] = where(e), o = e.button ? null : under(px, py); begin(e, o ? { block: o.b, t: o.b.t, at: toMap(px, py) } : { pan: true, px, py }); if (o) cv.style.cursor = 'grabbing'; });
  cv.addEventListener('wheel', e => { if (!eye) return; e.preventDefault(); const [px, py] = where(e), a = toMap(px, py); eye.k = Math.max(0.05, Math.min(12, eye.k * Math.exp(-Math.max(-150, Math.min(150, e.deltaY)) * 0.0016))); const b = toMap(px, py); eye.x += a[0] - b[0]; eye.z += a[1] - b[1]; mine = true; paint(); }, { passive: false });
  const fresh = t => ({ t, ...(Kit.BLOCKS[t].opts.t ? { side: 1 } : {}), ...(t === 'fork' ? { lanes: [[{ t: 'gaps' }], [{ t: 'walls' }]] } : {}) }), pick = o => { sel = [o.l, o.i]; sel.lane = o.lane; draw(); look(); };
  const step1 = n => { const O = plan ? plan.items : [], i = sel ? O.findIndex(o => o.b === sel[0][sel[1]]) : -1, o = O[Math.max(0, Math.min(O.length - 1, i + n))]; if (o) pick(o); };

  const slider = (id, n, a, z, s, v) => `<div class="set"><label for="${id}">${esc(n)}</label><input type="range" id="${id}" min="${a}" max="${z}" step="${s}" value="${v}" style="--f:${(v - a) / (z - a) * 100}%"><output>${v}</output></div>`, check = (id, n, on) => `<div class="set two"><label for="${id}">${esc(n)}</label><input type="checkbox" id="${id}"${on ? ' checked' : ''}></div>`;
  function inspector() {
    if (!sel || !sel[0][sel[1]]) return '<p class="note">Choose a block on the plan to change it.</p>'; const b = sel[0][sel[1]], B = Kit.BLOCKS[b.t], P = Kit.usual(b.t, b);
    const opts = Object.entries(B.opts).map(([k, [n, a, z, s]]) => k === 't' ? `<div class="set two"><label for="m-side">Direction</label><select id="m-side">${opt(-1, b.side, 'Left')}${opt(1, b.side ?? 1, 'Right')}</select></div>` : z - a === 1 && s === 1 ? check('m-' + k, n, P[k]) : slider('m-' + k, n, a, z, s, P[k])).join('');
    const free = b.t !== 'gate' && b.t !== 'turn';
    return `<h3>${esc(B.name)}</h3><p class="note">${esc(B.note)}</p>${opts}${b.lanes ? ways(b) : ''}${free ? '<h4>Place it</h4>' + EXTRA.map(([k, n, a, z, s]) => slider('m-' + k, n, a, z, s, b[k] || 0)).join('') + check('m-wait', 'Next block starts from the same spot', b.wait) + `<div class="set two"><label for="m-col">Floor colour</label><select id="m-col">${Kit.COLOURS.map((c, i) => opt(i, b.col || 0, i ? ['', 'Floor', 'Body', 'Leaf', 'Accent', 'Second', 'Stone', 'Wood', 'White', 'Dark', 'Glow'][i] : 'As the style')).join('')}</select></div><div class="row tight"><button data-act="shuffle">Try another arrangement</button><button data-act="plain">Back to usual</button></div>` : ''}`;
  }
  const ways = b => { const i = sel[1]; return b.lanes.length < 3 ? `<button data-newway="${i}">Add a third way</button>` : b.lanes.map((_, q) => `<button data-dropway="${i}.${q}">Remove way ${q + 1}</button>`).join(' '); };
  function palette() {
    const G = {}; for (const id in Kit.BLOCKS) { const B = Kit.BLOCKS[id]; (G[B.group] = G[B.group] || []).push(B); } if (!G[tab]) tab = Object.keys(G)[0];
    return `<div class="tabs">${Object.keys(G).map(g => `<button data-tray="${g}" aria-pressed="${g === tab}">${g}</button>`).join('')}</div><div class="mtiles">${G[tab].map(B => `<button data-new="${B.id}" title="${esc(B.note)}"><img alt="" draggable="false" src="${picture(B.id)}">${esc(B.name)}</button>`).join('')}</div>`;
  }
  function draw(focus) {
    document.body.classList.toggle('making', !!cur);
    if (!cur) {
      el.innerHTML = `<div class="row first"><button data-act="new" class="go">New level</button><label class="pick">or start from <select id="m-from"><option value="">a built-in level</option>${Levels.list.filter(d => d.kit).map(d => opt(d.id, '', d.name)).join('')}</select></label><button data-act="paste">Paste a level code</button></div><p class="note mnote">${esc(note)}</p><div id="mpaste" hidden><textarea id="m-code" rows="4" aria-label="Level code" placeholder="Paste a level code here"></textarea><div class="row tight"><button data-act="import">Add this level</button></div></div>
<div class="levels">${kept.map(m => `<div class="mine"><button class="tile" data-open="${m.id}"><img src="${Previews.own(get(m.id))}" alt=""><span>${esc(m.name)}</span><em>${esc(Kit.LOOKS[m.look].name)}, ${m.list.length} blocks</em></button><div class="row tight"><button data-play="${m.id}">Play</button><button data-dup="${m.id}">Copy</button><button data-kill="${m.id}">${sure === m.id ? 'Really delete?' : 'Delete'}</button></div></div>`).join('')}</div>${kept.length ? '' : '<p class="note">Nothing here yet. Pick a style, line up some blocks, and run it.</p>'}`; return;
    }
    const b = sel && sel[0][sel[1]], R = el.querySelector('.mscroll')?.scrollTop || 0, free = b && !still(b.t);
    el.innerHTML = `<div class="mtop"><button data-act="close">Back</button><input id="m-name" type="text" maxlength="28" value="${esc(cur.name)}" aria-label="Level name"><button data-act="undo"${past.length ? '' : ' disabled'}>Undo</button><button data-act="redo"${ahead.length ? '' : ' disabled'}>Redo</button><button data-act="more" aria-expanded="${sheet === 'more'}">More</button><button data-act="play" class="go">Play</button></div>
<div class="mboard"><button data-act="fit">See all of it</button></div>
<div class="mtool">${b ? `<b>${esc(nameOf(b))}</b>${free ? '<button data-act="higher">Higher</button><button data-act="lower">Lower</button>' : ''}${b.side || Kit.BLOCKS[b.t].opts.t ? '<button data-act="flip">Flip</button>' : ''}<button data-act="copy">Copy</button><button data-act="del">Delete</button><button data-act="details" aria-expanded="${sheet === 'details'}">Details</button>` : '<span>Drag a block onto the plan. Drag what is there to move it, or down here to delete it.</span>'}</div>
<p class="note mnote" role="status"></p><div class="mtray sheet">${sheet === 'more' ? `<div class="mscroll"><div class="mtop"><button data-act="from">Play from ${b ? 'this block' : 'the start'}</button><button data-act="prove">Can it be finished?</button><button data-act="code">Copy level code</button></div><div class="mtop"><label class="pick">Style <select id="m-look">${Object.entries(Kit.LOOKS).map(([k, l]) => opt(k, cur.look, l.name)).join('')}</select></label><label class="pick">Scenery <select id="m-dress">${[[0, 'None'], [0.5, 'A little'], [1, 'Usual'], [1.6, 'Lots']].map(([v, n]) => opt(v, cur.dress, n)).join('')}</select></label><label class="pick">Ground <select id="m-ground">${opt(1, cur.ground, 'Yes')}${opt(0, cur.ground, 'Open sky')}</select></label></div><button data-act="shut">Back to the blocks</button></div>` : sheet === 'details' && b ? `<div class="mscroll">${inspector()}<button data-act="shut">Back to the blocks</button></div>` : palette()}</div>`;
    el.querySelector('.mboard').prepend(cv); const s = el.querySelector('.mscroll'); if (s && focus) s.scrollTop = R; status(); paint(); if (focus) el.querySelector(focus)?.focus({ preventScroll: true });
  }
  // '3.1.0' -> [list, index]
  function at(path) { const q = path.split('.').map(Number); let l = cur.list, lane = false; while (q.length > 2) { l = l[q.shift()].lanes[q.shift()]; lane = true; } const r = [l, q[0]]; r.lane = lane; return r; }
  function put(b) { const n = sel ? sel[1] + 1 : cur.list.length, l = sel ? sel[0] : cur.list, lane = sel && sel.lane; if (l.length >= MOST) { note = MOST + ' blocks is the most one level can hold.'; return status(); } l.splice(n, 0, b); sel = [l, n]; sel.lane = lane; changed(); draw(); }
  function remove() { const [l, i] = sel, lane = sel.lane; if (lane && l.length === 1) { note = 'A way needs at least one block.'; return draw(); } l.splice(i, 1); sel = null; sheet = ''; changed(); draw(); }
  function click(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (!d.kill) sure = '';
    if (d.open) return open(d.open); if (d.play) return ctx.play(get(d.play)); if (d.dup) return create(kept.find(k => k.id === d.dup)); if (d.kill) { if (sure !== d.kill) { sure = d.kill; draw(`[data-kill="${d.kill}"]`); return; } sure = ''; kept = kept.filter(k => k.id !== d.kill); delete defs[d.kill]; store(); ctx.gone(d.kill); draw('[data-act=new]'); return; }
    if (d.tray) { tab = d.tray; return draw(`[data-tray="${d.tray}"]`); }
    if (d.new) { if (performance.now() - eat < 400 || e.detail) return; put(fresh(d.new)); return; } // a mouse adds it on letting go. This is for the keyboard
    if (d.newway) { const f = at(d.newway); f[0][f[1]].lanes.push([{ t: 'stones' }]); changed(); return draw(); } if (d.dropway) { const q = d.dropway.lastIndexOf('.'), f = at(d.dropway.slice(0, q)); f[0][f[1]].lanes.splice(+d.dropway.slice(q + 1), 1); sel = f; changed(); return draw(); }
    const [l, i] = sel || [], x = l && l[i], again = `[data-act=${d.act}]`, lane = sel && sel.lane, keep = n => { sel = [l, n]; sel.lane = lane; };
    switch (d.act) {
      case 'new': return create(); case 'close': return close(); case 'play': halt(); clearTimeout(timer); return ctx.play(build(cur)); case 'from': { clearTimeout(timer); const def = build(cur); ctx.show(def, () => spot(def)); return ctx.play(def, spot(def)); }
      case 'undo': step(past, ahead); return el.querySelector('[data-act=undo]').focus(); case 'redo': step(ahead, past); return el.querySelector('[data-act=redo]').focus(); case 'prove': return prove();
      case 'more': case 'details': sheet = sheet === d.act ? '' : d.act; return draw(again); case 'shut': sheet = ''; return draw('[data-tray]'); case 'fit': fit(); return paint(); case 'paste': $('mpaste').hidden = !$('mpaste').hidden; $('m-code').focus(); return;
      case 'import': try { const m = fix(JSON.parse(atob($('m-code').value.trim().replace(/^driftline:/, '')).replace(/%u([0-9a-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))))); if (!m.list.length) throw 0; m.id = 'my-' + Date.now().toString(36); kept.unshift(m); store(); ctx.changed(); open(m.id); } catch { note = 'That is not a level code. Copy all of it, from "driftline:" to the end.'; status(); } return;
      case 'code': { const { id, ...m } = cur, t = 'driftline:' + btoa(JSON.stringify(m).replace(/[^\x00-\x7f]/g, c => '%u' + c.charCodeAt(0).toString(16).padStart(4, '0'))), done = ok => { note = ok ? 'Copied. Anyone can add it with "Paste a level code".' : t; status(); }; try { navigator.clipboard.writeText(t).then(() => done(true), () => done(false)); } catch { done(false); } return; }
    }
    if (!x) return;
    if (d.act === 'del') return remove(); if (d.act === 'copy') { l.splice(i + 1, 0, JSON.parse(JSON.stringify(x))); keep(i + 1); } else if (d.act === 'higher' || d.act === 'lower') x.lift = Math.max(-40, Math.min(40, (x.lift || 0) + (d.act === 'higher' ? 2 : -2))); else if (d.act === 'flip') x.side = x.side < 0 ? 1 : -1;
    else if (d.act === 'shuffle') x.seed = ((x.seed | 0) + 1) % 1000; else if (d.act === 'plain') { for (const k of Object.keys(x)) if (!['t', 'side', 'lanes'].includes(k)) delete x[k]; } else return;
    changed(); draw(again);
  }
  function input(e) {
    const id = e.target.id; if (id === 'm-from') { const d = Levels.list.find(q => q.id === e.target.value); if (d && e.type === 'change') create({ name: d.name, look: d.look, seed: d.seed, list: d.list }); return; }
    if (!cur || !id.startsWith('m-') || id === 'm-code') return; const k = id.slice(2), v = e.target.value;
    if (k === 'name') { cur.name = v.slice(0, 28) || 'My level'; if (defs[cur.id]) defs[cur.id].name = cur.name; store(); if (e.type === 'change') ctx.changed(); return; } if (['look', 'dress', 'ground'].includes(k)) { if (e.type !== 'change') return; cur[k] = k === 'look' ? v : +v; return changed(); }
    const x = sel && sel[0][sel[1]]; if (!x) return;
    if (e.target.type === 'checkbox') { if (e.type !== 'change') return; if (k === 'wait' && !e.target.checked) delete x.wait; else x[k] = e.target.checked ? 1 : 0; } else if (e.target.type === 'range') { if (e.type !== 'input') return; x[k] = +v; e.target.style.setProperty('--f', (v - e.target.min) / (e.target.max - e.target.min) * 100 + '%'); e.target.nextElementSibling.textContent = v; } else { if (e.type !== 'change') return; x[k] = +v; if (k === 'side') { changed(); return draw('#m-side'); } }
    const first = !past.length; changed(id); if (first && past.length) { const u = el.querySelector('[data-act=undo]'); if (u) u.disabled = false; }
  }
  const $ = id => document.getElementById(id);
  function page(node, c) { addEventListener('keydown', e => { if (!cur || !(e.ctrlKey || e.metaKey) || !document.body.classList.contains('making') || document.body.classList.contains('playing') || /^(text|textarea)$/.test(e.target.type || '')) return; const k = e.key.toLowerCase(), re = k === 'y' || (k === 'z' && e.shiftKey); if (!re && k !== 'z') return; e.preventDefault(); re ? step(ahead, past) : step(past, ahead); }); el = node; ctx = c; el.addEventListener('pointerdown', e => { const b = e.target.closest('[data-new]'); if (b && !e.button) { e.preventDefault(); begin(e, { tile: true, t: b.dataset.new }); } }); cv.onkeydown = e => { const k = e.key; if (k === 'Delete' || k === 'Backspace') { if (sel) { e.preventDefault(); remove(); } } else if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); step1(1); cv.focus(); } else if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); step1(-1); cv.focus(); } }; el.onclick = click; el.oninput = el.onchange = input; draw(); }
  return { page, get, all, draw, close, look, tidy, fix, build, get open() { return !!cur; }, get id() { return cur && cur.id; } };
})();
