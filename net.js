// Playing together. Nothing here needs a server yet: this is the part of the game a server will plug into.
// A provider is an object with any of: submit(run), board(level, scope), friends(), open(room, hear) -> { send(data), close() }.
// Net.use(provider) turns it on. Runs always travel as key presses (see Tape), so whoever gets one works out the time by itself.
const Net = (() => {
  let P = null, line = null, me = null, seq = 0, tick = 0, beat = 0; const RATE = 15, KEEP = 45, BACK = 0.16, peers = new Map();
  // Two windows on one computer can talk without any server. That is how live racing is tested
  const local = { name: 'This computer', open(room, hear) { const c = new BroadcastChannel('outpace-' + room); c.onmessage = e => hear(e.data); return { send: d => c.postMessage(d), close: () => c.close() }; } };
  const ok = (a, n) => Array.isArray(a) && a.length === n && a.every(v => Number.isFinite(v) && Math.abs(v) < 1e6), N = Replay.COLS;
  function hear(m) {
    if (!me || !m || typeof m !== 'object' || typeof m.u !== 'string' || m.u === me.u || m.u.length > 24) return; if (m.k === 'bye') return void peers.delete(m.u);
    let p = peers.get(m.u); if (!p) { if (peers.size >= 7) return; peers.set(m.u, p = { rows: new Float32Array(KEEP * N), n: 0, hz: RATE, at: 0, seq: -1, lv: '', seen: 0, ev: [], rags: {}, body: new Player(), who: { name: 'Friend', tint: 0x6fe0ff, look: {} } }); say('hi'); } p.seen = 0;
    if (m.k === 'hi') p.who = p.body.who = Social.person(m); else if (m.k === 'at' && ok(m.r, N) && m.s > p.seq) {
      if (m.s > p.seq + 8 || m.lv !== p.lv) { p.n = 0; p.at = 0; } p.lv = String(m.lv).slice(0, 40); p.seq = m.s; if (p.n >= KEEP) { p.rows.copyWithin(0, N); p.n--; p.at -= 1 / RATE; } p.rows.set(m.r, p.n++ * N);
    }
  }
  const say = (k, o) => { if (line) line.send({ k, u: me.u, ...(k === 'hi' ? me : {}), ...o }); };
  function join(room, who, from = P && P.open ? P : local) { leave(); me = who; seq = 0; line = from.open(String(room).slice(0, 24), hear); say('hi'); }
  function leave() { if (line) { say('bye'); line.close(); } line = null; peers.clear(); }
  // Tell the others where you are, and give back everyone in the same level as runners to draw
  function step(dt, player, C, run, lv) {
    if (!line) return []; tick += dt; beat += dt; if (tick >= 1 / RATE) { tick %= 1 / RATE; say('at', { s: seq++, lv, r: Array.from(Replay.row(player, C, run), v => Math.round(v * 1000) / 1000) }); } if (beat > 3) { beat = 0; say('hi'); }
    const L = []; for (const [u, p] of peers) { p.seen += dt; if (p.seen > 6) { peers.delete(u); continue; } if (p.lv !== lv || p.n < 3) continue; const end = (p.n - 1) / RATE, want = end - BACK; p.at += dt; p.at += (want - p.at) * Math.min(1, dt * (Math.abs(want - p.at) > 0.5 ? 30 : 2)); p.at = Math.max(0, Math.min(end, p.at)); Replay.show(p, p.at, p.body, null, null); L.push(p.body); } return L;
  }
  return { use: p => { P = p; }, get on() { return !!P; }, get live() { return !!line; }, get peers() { return [...peers.values()].map(p => p.who.name); }, submit: r => P && P.submit ? P.submit(r) : null, board: (l, s) => P && P.board ? P.board(l, s) : Promise.resolve([]), join, leave, step, local };
})();
