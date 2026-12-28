// Best runs, friends, leaderboards and sharing. A run is kept and sent as the keys that were pressed. Whoever gets it plays them back through the
// same level to find the time and the ghost, so a time that was typed in, or run with changed movement, never gets on a board.
const Social = (() => {
  const PHYS = 4, TAPE = 'driftline-tape-', PALS = 'driftline-friends'; // PHYS goes up when a change to the movement makes old key presses give another run
  let S, api, pals = {}; try { pals = JSON.parse(localStorage.getItem(PALS) || '{}') || {}; } catch {}
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), b64 = s => btoa(unescape(encodeURIComponent(s))), un64 = s => decodeURIComponent(escape(atob(s))), store = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } }, keep = () => store(PALS, JSON.stringify(pals)), plain = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, n);
  const uid = () => S.uid || (S.uid = Array.from(crypto.getRandomValues(new Uint8Array(9)), v => (v % 36).toString(36)).join(''));
  const level = id => Levels.list.find(d => d.id === id && d.par && !d.mine), slim = w => { const o = {}; for (const k in w) if (w[k] !== Wear.DEF[k]) o[k] = w[k]; return o; };
  const card = () => ({ u: uid(), n: Titles.who(S), ti: Titles.now(S), ic: S.icon, lk: slim(S.wear) }), TINT = o => parseInt(Badge.BACKS[Badge.fix(o).back][2].slice(1), 16);
  // Anything that came from somebody else is cut down to what it may be
  const person = m => { const look = Wear.clean(m.lk && typeof m.lk === 'object' ? m.lk : {}), icon = Badge.fix(m.ic); return { name: plain(m.n, 18) || 'Runner', title: Titles.LIST.some(t => t.name === m.ti) ? m.ti : '', icon, look, tint: TINT(icon) }; };

  // ---------- the judge: a thread that plays key presses back ----------
  let judge = null, asked = [], idle = 0, shots = new Map(); // shots: ghosts already worked out this session
  function ask(r) { return new Promise(done => { asked.push([r, done]); if (asked.length === 1) next(); }); }
  function next() {
    clearTimeout(idle); if (!asked.length) { idle = setTimeout(() => { if (judge) judge.terminate(); judge = null; }, 20000); return; }
    const [r, done] = asked[0]; let slow = 0; const end = v => { clearTimeout(slow); asked.shift(); done(v); next(); }, dead = () => { if (judge) judge.terminate(); judge = null; end(null); }; if (!judge) try { judge = new Worker('prove.js'); } catch { return end(null); }
    judge.onmessage = e => end(e.data && e.data.time > 0 ? e.data : null); judge.onerror = dead; slow = setTimeout(dead, 60000); judge.postMessage({ judge: { lv: r.lv, tape: r.tape } });
  }
  const good = r => r && level(r.lv) && r.rev === Levels.rev(level(r.lv)) && r.ph === PHYS && Tape.ok(r.tape), SKEW = 0.006;
  // The ghost of one of your friends' runs
  async function ghost(u, lv) { const p = pals[u], r = p && p.runs[lv], key = u + lv; if (!r) return null; if (shots.has(key) && shots.get(key).t === r.t) return shots.get(key); const j = await ask({ lv, tape: r.tape }); if (!j) return null; const g = { t: r.t, rev: r.rev, n: j.n, hz: j.hz, rows: Replay.unpack(j.d, j.n), ev: [], rags: {}, who: person(p) }; if (shots.size > 12) shots.clear(); shots.set(key, g); return g; }

  // ---------- your own best runs ----------
  const mine = lv => { try { const r = JSON.parse(localStorage.getItem(TAPE + lv)); return good(r) ? r : null; } catch { return null; } };
  function finished(d, t, tape) { if (!level(d.id) || !tape) return; const was = mine(d.id); if (was && was.t <= t) return; const r = { lv: d.id, rev: Levels.rev(d), ph: PHYS, t: +t.toFixed(3), tape, when: Date.now() }; store(TAPE + d.id, JSON.stringify(r)); if (Net.on) Net.submit({ ...card(), r: [r] }); }
  const all = () => Levels.list.map(d => level(d.id) && mine(d.id)).filter(Boolean), pack = l => 'outrun:' + b64(JSON.stringify({ v: 1, ...card(), r: l.map(({ lv, rev, ph, t, tape }) => ({ lv, rev, ph, t, tape })) }));
  // Runs somebody sent. Each is played back first; what it really took is what counts
  async function take(text, tell = () => {}) {
    let o; try { o = JSON.parse(un64(text.trim().slice(7))); } catch { return 'That run code is not complete. Copy all of it.'; } if (!o || !Array.isArray(o.r) || typeof o.u !== 'string' || !/^[a-z0-9]{4,24}$/.test(o.u)) return 'That is not a run code.'; if (o.u === uid()) return 'Those are your own runs.';
    const p = pals[o.u] && pals[o.u].runs ? pals[o.u] : { runs: {} }, who = person(o), l = o.r.slice(0, 400).filter(good), old = o.r.length - l.length; let n = 0, bad = 0, kept = 0; for (const r of l) { tell(++n, l.length); if (p.runs[r.lv] && p.runs[r.lv].t <= r.t + 1e-4 && p.runs[r.lv].rev === r.rev) { kept++; continue; } const j = await ask(r); if (!j || Math.abs(j.time - r.t) > SKEW) { bad++; continue; } p.runs[r.lv] = { t: +j.time.toFixed(3), rev: r.rev, ph: PHYS, tape: r.tape, when: Date.now() }; kept++; }
    if (kept) { if (!pals[o.u] && Object.keys(pals).length >= 60) return 'You have 60 friends here, which is the most it keeps.'; pals[o.u] = { n: who.name, ti: who.title, ic: who.icon, lk: slim(who.look), runs: p.runs }; if (!keep()) { return 'There is no room left on this computer. Delete some replays first.'; } }
    return kept ? `${who.name}: ${kept} run${kept > 1 ? 's' : ''} checked and added.` + (bad ? ` ${bad} did not play back and ${bad > 1 ? 'were' : 'was'} left out.` : '') + (old ? ` ${old} from another version left out.` : '') : old ? 'Those runs are from another version of the game.' : 'That run does not play back to the time it claims, so it was not added.';
  }

  // ---------- boards ----------
  const wants = d => (S.palRace && S.palRace[d.id] || []).filter(u => pals[u] && good({ lv: d.id, ...pals[u].runs[d.id] })), racing = d => d.par ? wants(d).map(u => pals[u].n) : [];
  const ghosts = d => d.par ? wants(d).map(u => shots.get(u + d.id)).filter(Boolean) : [], ready = d => Promise.all(d.par ? wants(d).map(u => ghost(u, d.id)) : []);
  function board(d) {
    const L = [], b = api.bestOf(d); if (S.boardRivals !== false && Rivals.has(d)) Rivals.WHO.forEach((w, k) => L.push({ rival: k, name: Rivals.nameOf(d, k), title: w.medal + ' rival', look: w.look, icon: { back: ['prism', 'gold', 'ice', 'sand'][k] }, t: api.timeOf(d, k) }));
    for (const u in pals) { const r = pals[u].runs[d.id]; if (r && r.rev === Levels.rev(d)) { const p = person(pals[u]); L.push({ u, name: p.name, title: p.title, look: p.look, icon: p.icon, t: r.t, ok: r.ph === PHYS }); } }
    if (b && !b.mod) { const m = mine(d.id); L.push({ you: 1, name: Titles.who(S), title: Titles.now(S), look: S.wear, icon: S.icon, t: b.t, ok: !!m && Math.abs(m.t - b.t) < 0.02 }); } return L.sort((a, b) => a.t - b.t);
  }
  // Everyone against everyone: a win on a level is worth most
  function overall() { const P = {}, L = Levels.list.filter(d => level(d.id)); for (const d of L) board(d).filter(r => r.rival === undefined).forEach((r, k) => { const key = r.u || 'you', q = P[key] || (P[key] = { ...r, pts: 0, wins: 0, n: 0 }); q.n++; q.pts += [10, 7, 5, 3][k] || 1; if (!k) q.wins++; }); return Object.values(P).sort((a, b) => b.pts - a.pts); }
  const row = (r, k, clock, more = '') => `<li class="${r.you ? 'you' : ''}"><i>${k + 1}</i>${Badge.html(r.icon, r.look, 'tiny')}<span><b>${esc(r.name)}</b>${r.title ? `<small>${esc(r.title)}</small>` : ''}</span>${more}<em>${clock}</em></li>`;
  // Three ways to look at a level: only its medals, you and your friends, or everybody
  const VIEWS = [['medals', 'Medals'], ['pals', 'Friends'], ['world', 'Global']], MEDAL = ['Prism', 'Gold', 'Silver', 'Bronze'], view = () => VIEWS.some(v => v[0] === S.boardView) ? S.boardView : 'medals', bar = () => `<div class="bview" role="group" aria-label="Whose times">${VIEWS.map(([k, n]) => `<button data-bv="${k}" aria-pressed="${k === view()}">${n}</button>`).join('')}</div>`;
  const friends = d => board(d).filter(r => r.rival === undefined);
  function medals(d) {
    const b = api.bestOf(d), L = MEDAL.map((n, k) => ({ n, t: api.timeOf(d, k) })), at = b ? L.findIndex(m => b.t <= m.t) : -1; if (b) L.splice(at < 0 ? 4 : at, 0, { you: 1, t: b.t });
    return `<ol class="board med">${L.map(m => m.you ? `<li class="you">${Badge.html(S.icon, S.wear, 'tiny')}<span><b>${esc(Titles.who(S))}</b></span><em>${api.clock(m.t)}</em></li>` : `<li class="${b && b.t <= m.t ? 'got' : ''}"><i class="medal ${m.n}"></i><span><b>${m.n}</b></span><em>${api.clock(m.t)}</em></li>`).join('')}</ol>`;
  }
  // Everybody's times, once there is a server to ask (net.js). null = there is none
  const world = new Map(); function globe(d, then) { if (!Net.on) return null; const w = world.get(d.id); if (w && Date.now() - w.at < 60000) return w.l; world.set(d.id, { at: Date.now(), l: w ? w.l : [] }); Net.board(d.id, 'world').then(l => { world.set(d.id, { at: Date.now(), l: (Array.isArray(l) ? l : []).slice(0, 100).filter(r => r && r.t > 0).map(r => ({ ...person(r), t: +r.t, you: r.u === S.uid ? 1 : 0 })).sort((a, b) => a.t - b.t) }); then && then(); }, () => world.delete(d.id)); return w ? w.l : []; }
  // The few lines round you, for the page after a level
  function short(d, again) {
    if (!d.par) return ''; const v = view(); if (v === 'medals') return bar() + medals(d); const L = v === 'pals' ? friends(d) : globe(d, again); if (!L) return bar() + '<p>Not online yet</p>'; if (!L.some(r => !r.you)) return bar() + `<p>${v === 'pals' ? 'No friends here yet' : 'No times yet'}</p>`;
    const at = Math.max(0, L.findIndex(r => r.you)), a = Math.max(0, Math.min(L.length - 4, at - 1)); return bar() + `<ol class="board">${L.slice(a, a + 4).map((r, k) => row(r, a + k, api.clock(r.t))).join('')}</ol>`;
  }

  let el, tab = 'level', at = '', note = '', share = 'runs', el2;
  function page(node) {
    if (node) { el = node; el.onclick = click; el.onchange = e => { if (e.target.id === 'bLv') { at = e.target.value; page(); el.querySelector('#bLv').focus(); } }; note = ''; if (api.now()) at = api.now(); }
    const d = level(at) || level('coaster') || Levels.list[0], v = view(), tabs = bar() + (v === 'pals' ? `<div class="tabs sub">${[['level', 'By level'], ['total', 'All levels'], ['pals', 'Friends list']].map(([k, n]) => `<button data-t="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}</div>` : ''); at = d.id; let body = '';
    if (v !== 'pals' || tab === 'level') { const L = v === 'medals' ? [] : v === 'pals' ? friends(d) : globe(d, () => page()), w = wants(d); body = `<div class="row bpick"><button data-go="-1" aria-label="Level before">&lt;</button><select id="bLv" aria-label="Level">${Levels.CATS.map(c => `<optgroup label="${esc(c[1])}">${c.levels().filter(q => q.par).map(q => `<option value="${q.id}"${q.id === at ? ' selected' : ''}>${esc(q.name)}</option>`).join('')}</optgroup>`).join('')}</select><button data-go="1" aria-label="Next level">&gt;</button></div>${v === 'medals' ? medals(d) : !L ? `<p class="note">There is no server for this yet. Your best runs are kept with proof and can be sent in when there is one: ${all().length} ready.</p>` : L.length ? `<ol class="board">${L.map((r, k) => row(r, k, api.clock(r.t), r.u ? r.ok ? `<button data-race="${r.u}" aria-pressed="${w.includes(r.u)}">Race</button><button data-watch="${r.u}">Watch</button>` : '<small>Older version</small>' : r.you ? r.ok ? '<small class="ck">Checked</small>' : '<small>Run it again to share it</small>' : '')).join('')}</ol>` : '<p class="note">Nobody has finished this one yet.</p>'}<div class="row"><button class="go" data-play="${d.id}">Play ${esc(d.name)}</button></div>`; }
    else if (tab === 'total') { const L = overall(); body = L.length ? `<p class="note">10 points for the best time on a level, then 7, 5 and 3.</p><ol class="board">${L.map((r, k) => row(r, k, r.pts + ' pts', `<small>${r.wins} best of ${r.n}</small>`)).join('')}</ol>` : '<p class="note">Finish a level and you are on it.</p>'; }
    else if (tab === 'pals') { const l = Object.keys(pals); body = (l.length ? `<ol class="board">${l.map((u, k) => { const p = person(pals[u]); return row(p, k, Object.keys(pals[u].runs).length + ' runs', `<button data-rid="${u}">Remove</button>`); }).join('')}</ol>` : '<p class="note">Nobody yet. When a friend sends you their runs, they show up here.</p>') + '<div class="row"><button class="go" data-page="share">Add a friend\'s runs</button></div>'; }
    el.innerHTML = tabs + body + `<p class="note" role="status">${esc(note)}</p>`;
  }
  async function click(e) {
    const b = e.target.closest('button'); if (!b || b.dataset.page) return; const q = b.dataset, again = s => { page(); el.querySelector(s)?.focus({ preventScroll: true }); }; note = '';
    if (q.bv) { S.boardView = q.bv; api.save(); again(`[data-bv=${q.bv}]`); } else if (q.t) { tab = q.t; again(`[data-t=${q.t}]`); } else if (q.go) { const L = Levels.CATS.flatMap(c => c.levels()).filter(d => d.par); at = L[(L.findIndex(d => d.id === at) + +q.go + L.length) % L.length].id; again(`[data-go="${q.go}"]`); } else if (q.play) api.play(q.play);
    else if (q.rid) { if (b.textContent === 'Remove') { b.textContent = 'Really remove?'; return; } delete pals[q.rid]; keep(); page(); }
    else if (q.race) { S.palRace = S.palRace || {}; const l = wants(level(at)); S.palRace[at] = l.includes(q.race) ? l.filter(u => u !== q.race) : [...l, q.race].slice(-3); api.save(); again(`[data-race="${q.race}"]`); ghost(q.race, at); } else if (q.watch) { note = 'Getting the run ready...'; const lv = at; page(); const g = await ghost(q.watch, lv); note = g ? '' : 'That run could not be played back.'; page(); if (g) api.watch(level(lv), g); }
  }

  // ---------- one place to send and get anything ----------
  const give = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = (name.replace(/[^\w -]/g, '').trim().replace(/ +/g, '-') || 'outpace') + '.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const copy = t => { try { return navigator.clipboard.writeText(t).then(() => true, () => false); } catch { return Promise.resolve(false); } };
  // Works out what somebody pasted or dropped, whatever it is. A file can hold several, one to a line
  async function add(text) {
    const out = []; for (const t of String(text).split(/\s*\n\s*/).map(s => s.trim()).filter(Boolean).slice(0, 50)) { const k = (/^(outrun|driftrun|driftline|driftsong|driftworld|driftreplay):/.exec(t) || [])[1]; if (!k) { if (!out.length && !/[{}]/.test(t)) out.push('That is not an OutPace code. It starts with a word and a colon, such as outrun:'); continue; } if (k === 'outrun') out.push(await take(t, (n, all) => { note = `Checking run ${n} of ${all}...`; const p = el2 && el2.querySelector('[role=status]'); if (p) p.textContent = note; })); else out.push(api.add(k, t)); } return out.slice(0, 6).join(' ') || 'There was nothing in it.';
  }
  function sharePage(node) {
    if (node) { el2 = node; note = ''; el2.onclick = shareClick; el2.onchange = async e => { if (e.target.type !== 'file' || !e.target.files[0]) return; await got(await e.target.files[0].text()); }; el2.ondragover = e => { e.preventDefault(); el2.classList.add('over'); }; el2.ondragleave = () => el2.classList.remove('over'); el2.ondrop = async e => { e.preventDefault(); el2.classList.remove('over'); const f = e.dataTransfer.files[0]; await got(f ? await f.text() : e.dataTransfer.getData('text')); }; }
    const K = api.things(), L = share === 'runs' ? all().map(r => ({ id: r.lv, name: level(r.lv).name, sub: api.clock(r.t) })) : K[share];
    el2.innerHTML = `<h3>From a friend</h3><div class="sbox"><textarea id="shIn" rows="2" aria-label="Code from a friend" placeholder="Paste any OutPace code, or drop a file here"></textarea><div class="row tight"><button class="go" data-do="add">Add it</button><button data-do="file">Open a file</button><input type="file" accept=".txt,text/plain" hidden></div></div><p class="note" role="status">${esc(note)}</p><h3>Send yours</h3><div class="tabs">${[['runs', 'Best runs'], ['levels', 'Levels'], ['songs', 'Songs'], ['worlds', 'Worlds'], ['replays', 'Replays']].map(([k, n]) => `<button data-s="${k}" aria-pressed="${k === share}">${n}</button>`).join('')}</div>${share === 'runs' && L.length ? `<div class="srow"><b>All of them</b><span>${L.length} runs, with your name and icon</span><button data-file="*">Save file</button></div>` : ''}${L.length ? L.map(q => `<div class="srow"><b>${esc(q.name)}</b><span>${esc(q.sub || '')}</span>${share === 'replays' ? '' : `<button data-copy="${esc(q.id)}">Copy code</button>`}<button data-file="${esc(q.id)}">Save file</button></div>`).join('') : `<p class="note">${share === 'runs' ? 'Finish a level with the usual movement settings and its best run shows up here.' : 'Nothing here yet.'}</p>`}`;
  }
  async function got(t) { note = 'Reading it...'; el2.querySelector('[role=status]').textContent = note; const n = await add(t); note = n; sharePage(); }
  async function shareClick(e) {
    const b = e.target.closest('button'); if (!b) return; const q = b.dataset; if (q.s) { share = q.s; note = ''; sharePage(); return el2.querySelector(`[data-s=${q.s}]`).focus(); } if (q.do === 'file') return el2.querySelector('input[type=file]').click(); if (q.do === 'add') { const t = el2.querySelector('#shIn').value; if (t.trim()) got(t); return; }
    const id = q.copy || q.file; if (!id) return; const t = share === 'runs' ? pack(id === '*' ? all() : [mine(id)]) : api.code(share, id); if (!t) return; if (q.file) { give('outpace ' + (id === '*' ? Titles.who(S) + ' runs' : b.parentNode.firstChild.textContent), t); note = 'Saved to your downloads. Send the file to a friend.'; } else note = await copy(t) ? 'Copied. A friend can paste it on this page.' : 'The browser would not copy it. Save it as a file.'; el2.querySelector('[role=status]').textContent = note;
  }
  return { PHYS, link(s, a) { S = s; api = a; }, person, card, ask, mine, finished, pack, take, board, short, overall, racing, ghosts, ready, ghost, page, sharePage, add, give, copy, get pals() { return pals; } };
})();
