// Replays: writes down where the runner is 30 times a second, packs it small, and puts it back. Main draws the result with the ordinary runner.
const Replay = (() => {
  const HZ = 30, EVERY = 4, MAX = HZ * 240, STATES = ['run', 'air', 'slide', 'dash', 'wall', 'hang', 'mantle', 'crash', 'rag', 'grind', 'ceil', 'surf', 'swing'], TRICKS = Object.keys(Player.TRICKS);
  // One row per sample. Each column: how finely it's kept when packed, and how to guess the next value (2 = carries on in a line, 1 = stays the same)
  const COLS = [[200, 2], [200, 2], [200, 2], [30, 2], [30, 2], [30, 2], [600, 2], [600, 2], [1, 1], [1, 1], [50, 1], [50, 1], [20, 1], [20, 1], [50, 1], [20, 2], [20, 2], [20, 2], [50, 1], [50, 1], [1, 1], [120, 2]], N = COLS.length;
  const buf = new Float32Array(MAX * N); let len = 0, tick = 0, ev = [], rags = {}, turn = 0, lastYaw = 0;
  function reset() { len = tick = 0; ev = []; rags = {}; turn = 0; lastYaw = 0; }
  // Drop the older half when it's full, so there is always the last couple of minutes
  function trim() { const h = len >> 1; buf.copyWithin(0, h * N, len * N); len -= h; ev = ev.filter(e => e[0] >= h).map(([i, ...r]) => [i - h, ...r]); const o = {}; for (const k in rags) if (k >= h) o[k - h] = rags[k]; rags = o; }
  // Called every physics step
  function step(p, C, run) {
    if (tick++ % EVERY) return; if (len >= MAX) trim();
    buf.set(row(p, C, run), len * N); if (p.rag) rags[len] = p.rag.q.map(q => [q.x - p.p.x, q.y - p.p.y, q.z - p.p.z].map(v => Math.max(-127, Math.min(127, Math.round(v * 45))))).flat(); len++;
  }
  // Where somebody is right now, as one row
  function row(p, C, run) {
    const w = p.surf > 0 && p.surfN || p.wall || p.lastWall, s = STATES.indexOf(p.state); while (C.yaw + turn - lastYaw > Math.PI) turn -= Math.PI * 2; while (C.yaw + turn - lastYaw < -Math.PI) turn += Math.PI * 2; lastYaw = C.yaw + turn;
    const flags = (p.ground ? 1 : 0) | (p.dashAir ? 2 : 0) | (p.drop ? 4 : 0) | (p.wallRun > 0 ? 8 : 0) | (p.ride > 0 ? 16 : 0) | (p.getup > 0 ? 32 : 0) | (p.man && p.man.ledge ? 64 : 0) | (p.crash ? 128 : 0) | (p.wall ? 256 : 0) | (p.rag ? 512 : 0) | (p.hang ? 1024 : 0) | (p.man ? 2048 : 0) | (p.rail && p.rail.under > 0.45 ? 4096 : 0) | (p.drift > 15 ? 8192 : 0) | (p.drift > TUNE.driftFrom ? 16384 : 0) | (p.drift > TUNE.driftFull ? 32768 : 0) | (p.driftWay < 0 ? 65536 : 0);
    return [p.p.x, p.p.y, p.p.z, p.v.x, p.v.y, p.v.z, lastYaw, C.pitch, s < 0 ? 1 : s, flags, w ? w.x : 0, w ? w.z : 0, p.inp.x || 0, p.inp.z || 0, Math.min(1, Math.max(-1, p.dashFrac)), p.combo, Math.max(0, p.comboT), p.grip, p.stam, p.trick ? 1 + TRICKS.indexOf(p.trick.id) + Math.min(0.96, p.trick.t) : 0, run ? run.at : 0, run ? run.t : 0];
  }
  const KEEP = new Set(['perfect', 'drop', 'dash', 'land', 'airjump', 'walljump', 'jump', 'miss', 'slide', 'mantle', 'hoop', 'boost', 'thread', 'pad', 'launch', 'impact', 'crash', 'grab', 'getup', 'rush', 'combo', 'grind', 'ceil', 'trick', 'trickDone', 'drift', 'drifting', 'toy', 'smoke', 'smoking', 'puff', 'burn']);
  const event = (e, d) => { if (KEEP.has(e) && len) ev.push([len - 1, e, typeof d === 'object' && d ? { name: d.name, up: d.up, level: d.level } : typeof d === 'number' ? Math.round(d * 10) / 10 : d ?? 0]); }, runEvent = (e, n) => { if (len) ev.push([len - 1, 'run:' + e, typeof n === 'number' ? Math.round(n * 100) / 100 : 0]); };

  // ---------- packing: guess each number from the ones before, write down only how wrong the guess was, and count runs of zeros ----------
  function pack(rows, n, fine) {
    const out = []; const put = v => { while (v > 127) { out.push((v & 127) | 128); v = Math.floor(v / 128); } out.push(v); };
    for (let c = 0; c < N; c++) { const order = COLS[c][1], k = fine && c < 3 ? fine : COLS[c][0]; let a = 0, b = 0, zeros = 0; for (let i = 0; i < n; i++) { const v = Math.round(rows[i * N + c] * k), g = order === 2 && i > 1 ? 2 * a - b : a, d = v - g; b = a; a = v; if (!d) { zeros++; continue; } if (zeros) { put(0); put(zeros); zeros = 0; } put(d > 0 ? d * 2 : -d * 2 - 1); } if (zeros) { put(0); put(zeros); } }
    return b64(Uint8Array.from(out));
  }
  function unpack(text, n, fine) {
    const B = un64(text), rows = new Float32Array(n * N); let at = 0; const get = () => { let v = 0, m = 1; for (;;) { const x = B[at++]; if (x === undefined) throw Error('short'); v += (x & 127) * m; if (x < 128) return v; m *= 128; } };
    for (let c = 0; c < N; c++) { const order = COLS[c][1], k = fine && c < 3 ? fine : COLS[c][0]; let a = 0, b = 0, zeros = 0; for (let i = 0; i < n; i++) { let d = 0; if (zeros) zeros--; else { const t = get(); if (!t) zeros = get() - 1; else d = t % 2 ? -(t + 1) / 2 : t / 2; } const v = (order === 2 && i > 1 ? 2 * a - b : a) + d; b = a; a = v; rows[i * N + c] = v / k; } }
    return rows;
  }
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, un64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));

  // The last `secs` seconds as something you can watch or keep. The pack is only made when it's saved
  function take(secs = 1e9, info = {}) {
    const n = Math.min(len, Math.round(secs * HZ)), a = len - n; if (n < HZ) return null; const rows = buf.slice(a * N, len * N); let top = 0, combo = 0; for (let i = 0; i < n; i++) { top = Math.max(top, Math.hypot(rows[i * N + 3], rows[i * N + 4], rows[i * N + 5])); combo = Math.max(combo, Math.floor(rows[i * N + 15])); }
    const r = {}; for (const k in rags) if (k >= a) r[k - a] = rags[k]; return { ...info, n, secs: n / HZ, top: Math.round(top), combo, rows, ev: ev.filter(e => e[0] >= a).map(([i, ...q]) => [i - a, ...q]), rags: r };
  }

  // ---------- keeping them: a small list, and one entry for each recording ----------
  const LIST = 'driftline-replays', KEY = 'driftline-replay-', MOST = 40; let list = []; try { list = JSON.parse(localStorage.getItem(LIST) || '[]').filter(r => r && r.id && r.n); } catch {}
  const saveList = () => { try { localStorage.setItem(LIST, JSON.stringify(list)); return true; } catch { return false; } };
  // '' if it worked, otherwise why not
  function save(t, name) {
    if (list.length >= MOST) return `You have ${MOST} replays, which is the most it keeps. Delete one first.`; const { rows, ev, rags, ...meta } = t, id = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    const body = JSON.stringify({ d: pack(rows, t.n), e: ev, r: Object.fromEntries(Object.entries(rags).map(([k, q]) => [k, b64(Uint8Array.from(q, v => v + 128))])) });
    try { localStorage.setItem(KEY + id, body); } catch { return 'There is no room left for another replay. Delete one first.'; } list.unshift({ ...meta, name, id, when: Date.now(), size: body.length }); if (!saveList()) { list.shift(); try { localStorage.removeItem(KEY + id); } catch {} return 'There is no room left for another replay. Delete one first.'; } t.saved = id; return '';
  }
  function load(id) { const m = list.find(r => r.id === id); if (!m) return null; try { const o = JSON.parse(localStorage.getItem(KEY + id)); return { ...m, rows: unpack(o.d, m.n), ev: o.e, rags: Object.fromEntries(Object.entries(o.r || {}).map(([k, q]) => [k, Array.from(un64(q), v => v - 128)])) }; } catch { return null; } }
  function remove(id) { list = list.filter(r => r.id !== id); try { localStorage.removeItem(KEY + id); } catch {} saveList(); }
  const cams = (id, l) => { const r = list.find(q => q.id === id); if (r) { r.cams = l; saveList(); } }; // camera points set while watching
  const rename = (id, name) => { const r = list.find(q => q.id === id); if (r) { r.name = name; saveList(); } };

  // How often the feet had touched the floor by each sample, how often they had kicked off a wall, and which samples are only the blink of a hop
  const felt = new WeakMap(); function touches(t) {
    let T = felt.get(t.rows); if (T) return T; const n = t.n, R = t.rows, G = i => i < 0 || i >= n ? 1 : R[i * N + 9] & 1, V = i => R[i * N + 4], lands = new Uint16Array(n), kicks = new Uint16Array(n), hop = new Uint8Array(n), E = new Set(), K = new Set(); for (const [i, e] of t.ev || []) if (e === 'walljump') K.add(i); else if (e === 'land') E.add(i);
    let l = 0, k = 0, at = -9; for (let i = 0; i < n; i++) { const s = R[i * N + 8], air = s === 1, up = i && !G(i) && !G(i - 1) && !E.size && !t.cut && air && R[(i - 1) * N + 8] === 1 && V(i - 1) < -3 && V(i) > 5 && !(R[i * N + 9] & 256); if ((G(i) && !G(i - 1) || up || E.has(i)) && i - at > 1) { l++; at = i; } if (K.has(i)) k++; lands[i] = l; kicks[i] = k; if (i && i < n - 1 && G(i) && !G(i - 1) && !G(i + 1) && s === 0) hop[i] = 1; }
    felt.set(t.rows, T = { lands, kicks, hop }); return T;
  }
  // ---------- putting it back: set the runner to how it was at time t (seconds) ----------
  function show(t, time, p, C, run) {
    const H = t.hz || HZ, x = Math.max(0, Math.min(t.n - 1.001, time * H)), i = Math.floor(x), f = x - i, R = t.rows, a = i * N, b = Math.min(t.n - 1, i + 1) * N, mix = c => R[a + c] + (R[b + c] - R[a + c]) * f, h = 1 / H, jump = Math.hypot(R[b] - R[a], R[b + 1] - R[a + 1], R[b + 2] - R[a + 2]) > 8 + Math.hypot(R[a + 3], R[a + 4], R[a + 5]) * 0.12;
    // Curves through the samples at the speed it was going. A landing, a jump or a kick off a wall between two samples is a corner, so it gets one, right where the two ways meet
    const C0 = t.cut && t.cut[i], C1 = t.cut && t.cut[Math.min(t.n - 1, i + 1)]; let at = 0.5, turn = -1; if (!jump && !t.cut) { let most = 60 * h + 3; for (let c = 0; c < 3; c++) { const d = Math.abs(R[b + c + 3] - R[a + c + 3]); if (d > most) { most = d; turn = c; } } if (turn >= 0) { const v0 = R[a + turn + 3] * h, v1 = R[b + turn + 3] * h, q = (R[b + turn] - v1 - R[a + turn]) / (v0 - v1); if (q > 0.02 && q < 0.98) at = q; else turn = -1; } }
    const now = f < at ? a : b, g = c => R[(jump ? a : now) + c], curve = (c, f = x - i) => { if (jump) return R[a + c]; const p0 = R[a + c], p1 = R[b + c], d = p1 - p0, w0 = R[a + c + 3] * h, w1 = R[b + c + 3] * h; if (turn >= 0) { const m = (p0 + w0 * at + p1 - w1 * (1 - at)) / 2; return f < at ? p0 + (m - p0) * f / at : m + (p1 - m) * (f - at) / (1 - at); }
      const lim = v => { const m = Math.abs(d) * 0.7 + 0.25; return d + Math.max(-m, Math.min(m, v - d)); }; let m0 = lim(w0), m1 = lim(w1); if (C0 && C1) m0 = m1 = d; else if (C0) m0 = (3 * d - m1) / 2; else if (C1) m1 = (3 * d - m0) / 2; const f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * p0 + (f3 - 2 * f2 + f) * m0 + (3 * f2 - 2 * f3) * p1 + (f3 - f2) * m1; };
    p.p = { x: curve(0), y: curve(1), z: curve(2) }; const rate = c => (curve(c, Math.min(1, f + 0.01)) - curve(c, Math.max(0, f - 0.01))) / ((Math.min(1, f + 0.01) - Math.max(0, f - 0.01)) * h); p.v = jump ? { x: g(3), y: g(4), z: g(5) } : t.cut ? { x: rate(0), y: rate(1), z: rate(2) } : turn >= 0 ? { x: g(3), y: g(4), z: g(5) } : { x: mix(3), y: mix(4), z: mix(5) }; const F = g(9), on = k => !!(F & k);
    p.state = STATES[g(8)] || 'air'; p.ground = on(1); p.dashAir = on(2); p.drop = on(4); p.wallRun = on(8) ? 1 : 0; p.ride = on(16) ? 1 : 0; p.getup = on(32) ? 0.2 : 0; const w = { x: g(10), y: 0, z: g(11) }; p.wall = on(256) || on(128) || on(1024) ? w : null; p.lastWall = w; p.surfN = w; p.rail = p.state === 'grind' ? { under: on(4096) ? 1 : 0, lean: 0 } : null; p.drift = on(32768) ? TUNE.driftFull + 1 : on(16384) ? TUNE.driftFrom + 1 : on(8192) ? 16 : 0; p.driftWay = on(65536) ? -1 : 1; p.crash = on(128) ? { hit: w } : null; p.hang = on(1024) ? {} : null; p.man = on(2048) ? { ledge: on(64) } : null; p.slide = p.state === 'slide'; { let k = R[a + 19]; const k2 = R[b + 19]; if (!jump && k >= 1 && Math.floor(k2) === Math.floor(k) && k2 > k) k += (k2 - k) * f; p.trick = k >= 1 && TRICKS[Math.floor(k) - 1] ? { id: TRICKS[Math.floor(k) - 1], t: k % 1 } : null; }
    { const T = touches(t), k = T.lands[i]; if (p.lands !== undefined && (k < p.lands || i < (p.seenAt ?? 0))) p.back = true; else p.back = false; p.seenAt = i; p.lands = k; p.kicks = T.kicks[i]; if (T.hop[now / N]) { p.state = 'air'; p.ground = false; } } p.inp = { x: g(12), z: g(13) }; p.dashT = g(14) < 0 ? -1 : (R[b + 14] >= 0 && !jump ? mix(14) : g(14)) * (p.dashAir ? TUNE.airDashTime : TUNE.dashTime); p.combo = Math.max(0, mix(15)); p.comboT = Math.max(0, mix(16)); p.grip = g(17); p.stam = g(18); p.hoopT = 0; p.inWind = null;
    const q = R[a + 9] & 512 && t.rags[i]; p.rag = null; if (q) { const z = t.rags[i + 1] || q; p.rag = { q: Array.from({ length: 13 }, (_, k) => ({ x: p.p.x + (q[k * 3] + (z[k * 3] - q[k * 3]) * f) / 45, y: p.p.y + (q[k * 3 + 1] + (z[k * 3 + 1] - q[k * 3 + 1]) * f) / 45, z: p.p.z + (q[k * 3 + 2] + (z[k * 3 + 2] - q[k * 3 + 2]) * f) / 45 })) }; } else if (p.state === 'rag') p.state = 'air';
    if (C) { C.yaw = mix(6); C.pitch = mix(7); C.idle = 0; } if (run) { run.at = Math.min(run.gates.length - 1, g(20)); run.t = Math.min(t.end || 1e9, jump ? g(21) : mix(21)); }
    return i;
  }
  // ---------- ghosts: your best run of each level, to race against ----------
  const GHOST = 'driftline-ghost-', dropGhost = id => { try { localStorage.removeItem(GHOST + id); } catch {} };
  // Kept as small as it can be: half of the samples, and only what it takes to draw the figure. A run too long for the recorder has lost its start
  const BARE = [6, 7, 15, 16, 17, 18, 20], THIN = 2;
  function thin(t) {
    if (t.rows[21] > 0.1) return null; let from = 0; while (from < t.n - 2 && !t.rows[(from + 1) * N + 21]) from++; const n = Math.ceil((t.n - from) / THIN) + 1, R = new Float32Array(n * N); for (let i = 0; i < n; i++) { const a = Math.min(t.n - 1, from + i * THIN) * N; R.set(t.rows.subarray(a, a + N), i * N); for (const c of BARE) R[i * N + c] = 0; }
    return { n, hz: HZ / THIN, d: pack(R, n) };
  }
  function saveGhost(id, t, info) { const g = thin(t); if (g) try { localStorage.setItem(GHOST + id, JSON.stringify({ ...info, ...g })); } catch {} }
  // A kept replay as one line of text, and back
  function text(id) { const m = list.find(r => r.id === id); try { return m ? 'driftreplay:' + btoa(unescape(encodeURIComponent(JSON.stringify({ m, b: JSON.parse(localStorage.getItem(KEY + id)) })))) : ''; } catch { return ''; } }
  function fromText(t) {
    if (list.length >= MOST) return `You have ${MOST} replays, which is the most it keeps. Delete one first.`; try { const { m, b } = JSON.parse(decodeURIComponent(escape(atob(t.slice(12))))), R = unpack(b.d, m.n); if (!(m.n > 20 && m.n <= MAX) || R.some(v => !Number.isFinite(v) || Math.abs(v) > 1e6) || !Array.isArray(b.e)) throw 0; const id = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), body = JSON.stringify({ d: b.d, e: b.e.filter(Array.isArray), r: b.r && typeof b.r === 'object' ? b.r : {} }); list.unshift({ ...m, name: String(m.name || 'Replay').slice(0, 60), title: m.title && String(m.title).slice(0, 60), id, when: Date.now(), size: body.length }); try { localStorage.setItem(KEY + id, body); } catch { list.shift(); return 'There is no room left for another replay.'; } saveList(); return list[0].name + ' is in your replays.'; } catch { return 'That replay is not complete.'; }
  }
  function loadGhost(id) { try { const o = JSON.parse(localStorage.getItem(GHOST + id)); return o && { ...o, rows: unpack(o.d, o.n), ev: [], rags: {}, d: 0 }; } catch { return null; } }
  // A best run as a code a friend can race: which level, which layout of it, the time, and the packed samples
  function code(id) { try { const o = JSON.parse(localStorage.getItem(GHOST + id)); return o ? ['driftrun', id, o.rev || 1, o.t.toFixed(3), o.n, o.hz, o.d].join(':') : ''; } catch { return ''; } }
  function fromCode(text) {
    const m = /^\s*driftrun:([a-z]{1,20}):(\d{1,4}):(\d{1,4}\.\d{1,3}):(\d{1,5}):(\d{1,2}):([A-Za-z0-9+\/=]{8,200000})\s*$/.exec(text || ''); if (!m) return null; const o = { lv: m[1], rev: +m[2], t: +m[3], n: +m[4], hz: +m[5], d: m[6] }; if (o.n < 10 || o.n > MAX || (o.hz !== HZ / THIN && o.hz !== 10)) return null;
    try { const R = unpack(o.d, o.n); for (let i = 0; i < R.length; i++) if (!Number.isFinite(R[i]) || Math.abs(R[i]) > 1e5) return null; } catch { return null; } return o;
  }
  const keepGhost = (id, o) => { try { localStorage.setItem(GHOST + id, JSON.stringify({ t: o.t, rev: o.rev, n: o.n, hz: o.hz, d: o.d })); return true; } catch { return false; } };
  // The way it went, as points
  const line = (t, every = 1) => { const l = []; for (let i = 0; i < t.n; i += every) l.push([t.rows[i * N], t.rows[i * N + 1], t.rows[i * N + 2]]); return l; };
  // When in the recording did its clock read s?
  // The run does not stop dead on the line: another half a second of running on, slower and slower, when it is watched
  // A recording stops on the finish line. Here it goes on: over to the platform, two flips for joy, and then it stands there
  function tail(t, run) {
    if (!t || t.ran || t.n < 3) return t; const H = t.hz || HZ, a = (t.n - 1) * N, S = t.rows, g = run && run.gates && run.gates[run.gates.length - 1]; if (!(t.t || t.best || t.who) && !(g && S[a + 20] >= run.gates.length - 2 && Math.hypot(S[a] - g.p[0], S[a + 1] - g.p[1], S[a + 2] - g.p[2]) < 25)) return t; if (g && Math.hypot(S[a] - g.p[0], S[a + 1] - g.p[1], S[a + 2] - g.p[2]) > 60) return t;
    const W = typeof World !== 'undefined' && World.course, floor = (x, y, z, d) => { const r = W ? World.below(x, y, z, d) : null; return r ? r.h : null; }, p = [S[a], S[a + 1], S[a + 2]], v = [S[a + 3], S[a + 4], S[a + 5]], go = Math.hypot(v[0], v[2]), n = g && Math.abs(g.n[1]) < 0.5 ? g.n : go > 1 ? [v[0] / go, 0, v[2] / go] : [0, 0, 0], st = g && Math.hypot(g.stand[0] - p[0], g.stand[2] - p[2]) < 45 ? g.stand : null, y0 = st ? st[1] : floor(p[0], p[1] + 1.5, p[2], 90) ?? (g ? g.p[1] : p[1]); let to = null; // some finishes send you back to the start: never fly there
    for (const d of [18, 13, 9, 6, 4, 2.5, 1]) { const q = g ? g.p : p, x = q[0] + n[0] * d, z = q[2] + n[2] * d, y = floor(x, y0 + 3, z, 12); if (y === null || Math.abs(y - y0) > 4 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([e, f]) => { const h = floor(x + e, y + 3, z + f, 12); return h === null || Math.abs(h - y) > 0.4; })) continue; to = [x, y, z]; break; }
    if (!to) { const y = floor(p[0], p[1] + 1.5, p[2], 60); to = st ? [...st] : y !== null ? [p[0], y, p[2]] : [...p]; }
    const far = Math.hypot(to[0] - p[0], to[2] - p[2]), rise = Math.max(0, v[1]), T = Math.max(0.5, Math.min(1.4, 2.4 * far / Math.max(8, go)), Math.min(3, rise / 26 + Math.sqrt(2 * Math.max(0, p[1] - to[1] + rise * rise / 52) / 36) + 0.1)), /* long enough to fall all the way */ cap = Math.min(1, 2.8 * far / T / Math.max(1, go)), hop = [T + 0.25, T + 1.35], AIR = 0.925, m = Math.round(H * (T + 3.4)), R = new Float32Array((t.n + m) * N); R.set(S.subarray ? S.subarray(0, t.n * N) : S.slice(0, t.n * N)); let y = p[1], vy = v[1], down = false;
    for (let i = 1; i <= m; i++) {
      const b = a + i * N, s = i / H, f = Math.min(1, s / T), f2 = f * f, f3 = f2 * f, at = c => (2 * f3 - 3 * f2 + 1) * p[c] + (f3 - 2 * f2 + f) * v[c] * cap * T + (3 * f2 - 2 * f3) * to[c]; for (let c = 0; c < N; c++) R[b + c] = R[a + c];
      const x = at(0), z = at(2), h = f < 1 ? floor(x, Math.max(y, to[1]) + 2, z, 80) : to[1], fl = h === null ? to[1] : h; let up = 0, k = 0; if (!down) { vy -= (vy > 0 ? 26 : 36) / H; y += vy / H; if (y <= fl || f >= 1) { y = fl; down = true; } } else y = fl; hop.forEach((q, j) => { const u = s - q; if (u > 0 && u < AIR) { up = u < 0.5 ? 13 * u - 13 * u * u : 3.25 - 18 * (u - 0.5) ** 2; k = u > 0.1 && u < 0.7 ? 1 + TRICKS.indexOf(j ? 'star' : 'back') + Math.min(0.96, (u - 0.1) / 0.6) : 0; } });
      R[b] = x; R[b + 1] = y + Math.max(0, up); R[b + 2] = z; for (let c = 0; c < 3; c++) R[b + 3 + c] = (R[b + c] - R[b - N + c]) * H; const on = down && up <= 0.01; if (on) R[b + 4] = 0; R[b + 8] = on ? 0 : 1; R[b + 9] = on ? 1 : 0; R[b + 10] = R[b + 11] = 0; if (f >= 1) R[b + 12] = R[b + 13] = 0; R[b + 14] = -1; R[b + 19] = k; R[b + 21] = S[a + 21] + s;
    }
    const e0 = t.n - 1, ev = [...(t.ev || [])]; hop.forEach((q, j) => { const i = e0 + Math.round(q * H); ev.push([i, 'jump', 0], [i + 1, 'trick', Player.TRICKS[j ? 'star' : 'back']], [i + Math.round(0.72 * H), 'trickDone', 0]); });
    return { ...t, rows: R, ev, n: t.n + m, secs: (t.n + m - 1) / H, end: S[a + 21], ran: true };
  }
  // Half a second of standing at the starting line before a level run sets off, only when it is watched. The clock does not run yet
  function lead(t) {
    if (!t || t.led || t.n < 3) return t; const S = t.rows; if (!(t.t || t.best || t.who || t.lv) || S[21] > 0.3 || Math.hypot(S[3], S[5]) > 14) return t; const H = t.hz || HZ, m = Math.round(H * 0.5), R = new Float32Array((t.n + m) * N); R.set(S.subarray ? S.subarray(0, t.n * N) : S.slice(0, t.n * N), m * N);
    for (let i = 0; i < m; i++) { for (let c = 0; c < N; c++) R[i * N + c] = S[c]; for (const c of [3, 4, 5, 12, 13, 19]) R[i * N + c] = 0; R[i * N + 21] = S[21]; }
    const rags = {}; for (const k in t.rags || {}) rags[+k + m] = t.rags[k]; const cut = t.cut && Array.from({ length: t.n + m }, (_, i) => i < m ? 0 : t.cut[i - m]);
    return { ...t, rows: R, rags, ...(cut ? { cut } : {}), ev: (t.ev || []).map(e => [e[0] + m, ...e.slice(1)]), n: t.n + m, secs: (t.n + m - 1) / H, led: m / H };
  }
  function when(t, s) { const R = t.rows, at = i => R[i * N + 21]; let a = 0, b = t.n - 1; const H = t.hz || HZ; if (s >= at(b)) return b / H; while (b - a > 1) { const m = (a + b) >> 1; if (at(m) <= s) a = m; else b = m; } const d = at(b) - at(a); return (a + (d > 1e-6 && d < 0.4 ? (s - at(a)) / d : 0)) / H; }
  const rawGhost = (id, v) => { try { return v === undefined ? localStorage.getItem(GHOST + id) : localStorage.setItem(GHOST + id, v); } catch { return null; } };
  return { tail, lead, COLS: N, row, thin, text, fromText, rawGhost, code, fromCode, keepGhost, line, saveGhost, loadGhost, dropGhost, when, HZ, reset, step, event, runEvent, take, save, load, remove, rename, cams, show, pack, unpack, get list() { return list; }, get secs() { return len / HZ; } };
})();
