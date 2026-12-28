// The music editor: a list of every song in the game, and a page to make or change one. The patterns, sounds and saving are in songs.js, and main.js plays what this asks for
const Studio = (() => {
  const { CARDS, SOUNDS, KINDS, SCALES, PROGS, KEYS, RATES, PLAN, HITS, nameOf, notesOf, hitsOf, rowsOf } = Songs, $ = id => document.getElementById(id), copy = o => JSON.parse(JSON.stringify(o)), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  let Sound = null, el = null, cur = null, tab = 'bass', solo = '', speed = 60, whole = false, more = false, note = '', sure = '', trying = '', past = [], ahead = [], turning = '', cell = [0, 0], now = -1, looping = 0, odd = 25; // odd = how often a random song may play a note that is a little off
  const cv = document.createElement('canvas'), pen = cv.getContext('2d'), eq = document.createElement('canvas'), epen = eq.getContext('2d'), bars = new Float32Array(20); cv.tabIndex = 0; cv.className = 'sgrid'; eq.className = 'seq'; eq.setAttribute('aria-hidden', 'true');

  // What you change stays a draft until you put it in the game. The last song you worked on opens by itself next time
  const DRAFT = 'driftline-drafts'; let D = { last: '', s: {} }, icon = () => ''; try { const o = JSON.parse(localStorage.getItem(DRAFT)); if (o && o.s && typeof o.s === 'object') D = { last: String(o.last || ''), s: o.s }; } catch {}
  const keepD = () => { try { localStorage.setItem(DRAFT, JSON.stringify(D)); return true; } catch { return false; } }, waiting = id => !!D.s[id];

  // ---------- playing ----------
  // What you hear: one part alone, or the same everything over and over unless the whole plan is asked for
  const view = () => { const s = copy(cur); if (solo) for (const k in CARDS) if (k !== solo) s[k].on = false; if (!whole || solo) s.form = 'AAAAAAAAAAAA'; return s; };
  const sound = fresh => { Sound.studio.try(view(), fresh, speed); tick(); }, refresh = () => { if (Sound.studio.on && cur) Sound.studio.try(view(), false, speed); };
  function halt() { Sound.studio.stop(); trying = ''; }
  function toggle() { if (Sound.studio.on) halt(); else { sound(true); if (Sound.studio.silent) note = 'Sound is off in Settings, Sound.'; } draw('[data-act=play]'); }
  function tick() { if (!looping) looping = requestAnimationFrame(frame); }
  function frame() {
    looping = 0; if (!el || el.closest('[hidden]')) return; const b = Sound.studio.beat, on = Sound.studio.on; now = b < 0 ? -1 : b % 32; if (cur) { paint(); meter(on); mark(b); } if (on) tick(); else { const p = el.querySelector('[data-act=play]'); if (p && p.textContent === 'Stop') draw(); }
  }
  function mark(b) { const n = b < 0 ? -1 : (b >> 6) % 12, c = b < 0 ? -1 : (b >> 5) % 4; el.querySelectorAll('[data-form]').forEach((q, i) => q.classList.toggle('now', whole && !solo && i === n)); el.querySelectorAll('.schord').forEach((q, i) => q.classList.toggle('now', i === c)); }
  function fit(c) { const d = Math.min(2, devicePixelRatio || 1), r = c.getBoundingClientRect(), w = Math.round(r.width * d), h = Math.round(r.height * d); if (w && h && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; } return [c.width, c.height]; }
  function meter(on) { const [w, h] = fit(eq), got = on && Sound.bands(bars), n = bars.length; epen.fillStyle = '#0b1028'; epen.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = got ? Math.max(1, Math.round(bars[i] * 7)) : 1; epen.fillStyle = i < 5 ? '#ff6f57' : '#6fe0ff'; for (let q = 0; q < v; q++) epen.fillRect(i * w / n + 1, h - (q + 1) * h / 8, w / n - 2, h / 8 - 2); } }

  // ---------- the grid ----------
  const drums = () => tab === 'drums' || tab === 'own', hits = () => tab === 'own' ? Clips.KEYS.filter(k => Clips.all[k]).map(k => [k, Clips.all[k].name]) : HITS, beats = () => tab === 'own' ? cur.own.rows || {} : hitsOf(cur), rows = () => drums() ? Math.max(1, hits().length) : rowsOf(tab), LEFT = 0.095;
  function paint() {
    if (!cur || !cv.isConnected) return; const [W, H] = fit(cv), g = pen, R = rows(), x0 = Math.round(W * LEFT), cw = (W - x0) / 32, rh = H / R, u = Math.max(1, W / 1000), dim = !cur[tab].on; g.fillStyle = '#0b1028'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < R; r++) if (r % 2) { g.fillStyle = '#10173a'; g.fillRect(x0, r * rh, W - x0, rh); } for (let i = 0; i < 32; i++) { g.fillStyle = i % 16 === 0 ? '#4a5aa0' : i % 4 === 0 ? '#3a488a' : '#19214a'; g.fillRect(x0 + i * cw, 0, i % 16 ? u : 2 * u, H); }
    if (now >= 0) { g.fillStyle = '#ffffff22'; g.fillRect(x0 + now * cw, 0, cw, H); } g.globalAlpha = dim ? 0.35 : 1; const box = (i, r, len, hot) => { g.fillStyle = hot ? '#ffd23f' : '#6fe0ff'; g.fillRect(x0 + i * cw + 2 * u, r * rh + 2 * u, Math.max(3 * u, len * cw - 3 * u), Math.max(2, rh - 4 * u)); };
    const HS = drums() ? hits() : []; if (drums()) { const l = beats(); HS.forEach(([k], r) => { for (let i = 0; i < 32; i++) if (l[k] && l[k][i] === 'x') box(i, r, 1, i === now); }); } else for (const [s, deg, len] of notesOf(cur, tab)) box(s, R - 1 - deg, Math.min(len, 32 - s), now >= s && now < s + len);
    g.globalAlpha = 1; g.fillStyle = '#b4bfe8'; g.textBaseline = 'middle'; g.font = Math.round(Math.min(rh * 0.95, 19 * Math.max(1, W / 900))) + 'px VT323,monospace'; for (let r = 0; r < R; r++) { const d = R - 1 - r; g.fillText(drums() ? HS[r] ? HS[r][1] : '' : d === 0 ? 'Home' : d === 7 ? 'Octave' : String(d + 1), 5 * u, (r + 0.5) * rh, x0 - 8 * u); }
    if (document.activeElement === cv && cv.matches(':focus-visible')) { g.strokeStyle = '#ffd23f'; g.lineWidth = 2 * u; g.strokeRect(x0 + cell[0] * cw, cell[1] * rh, cw, rh); }
  }
  // Drawing on a pattern from the list makes a copy that belongs to the song
  const mine = () => { const q = cur[tab]; if (drums()) { if (!q.rows || tab === 'own') { const l = beats(); q.rows = {}; for (const [k] of hits()) q.rows[k] = (l[k] || '').padEnd(32, '.'); } return q.rows; } return q.notes = q.notes || notesOf(cur, tab).map(n => n.slice()); };
  let drag = null; const spot = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; return [Math.max(0, Math.min(31, Math.floor((x - LEFT) / (1 - LEFT) * 32))), Math.max(0, Math.min(rows() - 1, Math.floor((e.clientY - r.top) / r.height * rows())))]; }, hit = (r, i, on) => { const l = mine(), k = hits()[r][0]; l[k] = l[k].slice(0, i) + (on ? 'x' : '.') + l[k].slice(i + 1); };
  function begin([i, r]) {
    if (tab === 'own' && !hits().length) return; before(); cell = [i, r]; cur[tab].on = true; if (drums()) { drag = { r, on: mine()[hits()[r][0]][i] !== 'x' }; hit(r, i, drag.on); } else { const l = mine(), deg = rows() - 1 - r, k = l.findIndex(n => n[1] === deg && i >= n[0] && i < n[0] + n[2]); if (k >= 0) { l.splice(k, 1); drag = {}; } else { if (tab !== 'haze' && tab !== 'stab' && tab !== 'strum') { const same = l.findIndex(n => n[0] === i); if (same >= 0) l.splice(same, 1); } drag = { n: [i, deg, 1] }; l.push(drag.n); } }
    refresh(); paint();
  }
  cv.addEventListener('pointerdown', e => { if (e.button) return; const r = cv.getBoundingClientRect(); if (e.clientX < r.left + r.width * LEFT) return; try { cv.setPointerCapture(e.pointerId); } catch {} begin(spot(e)); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const [i] = spot(e); if (drums()) hit(drag.r, i, drag.on); else if (drag.n) drag.n[2] = Math.max(1, i - drag.n[0] + 1); else return; refresh(); paint(); });
  const end = () => { if (!drag) return; drag = null; save(); draw(); }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('focus', () => paint()); cv.addEventListener('blur', () => paint());
  cv.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); if (e.shiftKey && d[0] && !drums()) { const l = notesOf(cur, tab), deg = rows() - 1 - cell[1], k = l.findIndex(n => n[1] === deg && cell[0] >= n[0] && cell[0] < n[0] + n[2]); if (k >= 0) { before(); const n = mine()[k]; n[2] = Math.max(1, Math.min(32 - n[0], Math.round(n[2]) + d[0])); save(); refresh(); draw('.sgrid'); } return; } cell = [(cell[0] + d[0] + 32) % 32, Math.max(0, Math.min(rows() - 1, cell[1] + d[1]))]; return paint(); }
    if (e.key === 'Enter') { e.preventDefault(); begin(cell); end(); cv.focus(); }
  });

  // ---------- changes ----------
  const before = () => { past.push(JSON.stringify(cur)); if (past.length > 80) past.shift(); ahead = []; };
  function save() { let ok; D.last = cur.id; if (Songs.inGame(cur)) { D.s[cur.id] = copy(cur); ok = keepD(); } else { delete D.s[cur.id]; ok = Songs.put(cur) && keepD(); } if (!ok) note = 'There is no room left to save this. Delete some replays or songs.'; }
  function change(f, focus) { before(); f(); save(); refresh(); draw(focus); }
  function step(from, to) { if (!from.length) return; to.push(JSON.stringify(cur)); cur = JSON.parse(from.pop()); save(); refresh(); draw(); }
  function open(id) { halt(); const s = Songs.get(id); if (!s) return; cur = D.s[id] ? Songs.fix(D.s[id], id) : copy(s); D.last = id; keepD(); past = []; ahead = []; solo = ''; more = false; note = ''; sure = ''; tab = 'bass'; $('pages').scrollTop = 0; draw('[data-act=play]'); }
  function make(o, name) { let n = 1; while (Songs.all.some(s => s.name === name + (n > 1 ? ' ' + n : ''))) n++; const s = Songs.add({ ...o, name: name + (n > 1 ? ' ' + n : '') }); if (s) open(s.id); else { note = '60 songs is the most the game can hold. Delete one first.'; draw(); } return s; }
  function shut() { halt(); cur = null; note = ''; sure = ''; draw('[data-act=new]'); }
  const START = { bpm: 168, key: 5, scale: 'minor', chords: [0, 5, 2, 6], bass: { line: 'two', snd: 'sub' }, drums: { line: 'classic', kit: 'deep' }, haze: { line: 'held', snd: 'fog' } };

  // ---------- the page ----------
  const btn = (attr, name, on, extra = '') => `<button ${attr}${on === undefined ? '' : ` aria-pressed="${!!on}"`}${extra}>${esc(name)}</button>`;
  const says = { every: v => 2 ** v + ' bars', rate: v => RATES[v - 1] >= 4 ? RATES[v - 1] / 4 + (RATES[v - 1] === 4 ? ' bar' : ' bars') : RATES[v - 1] >= 1 ? RATES[v - 1] + (RATES[v - 1] === 1 ? ' beat' : ' beats') : '1/' + 1 / RATES[v - 1] + ' beat', oct: v => v > 0 ? '+' + v : v };
  const slider = (id, name, v, a = 0, z = 100, say) => `<label class="knob"><span>${esc(name)}</span><output>${say ? say(v) : v}</output><input type="range" id="${id}" min="${a}" max="${z}" value="${v}" style="--f:${(v - a) / (z - a) * 100}%"></label>`;
  const pick = (id, l, v) => `<select id="${id}">${l.map(([k, n]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  function listing() {
    const m = Songs.menu; el.innerHTML = `<div class="row first"><button data-act="new" class="go">New song</button><button data-act="lucky" class="srnd">${icon('auto')}Random song</button><button data-act="paste">Paste a song code</button>${Songs.gone ? `<button data-act="restore">Bring back ${Songs.gone} deleted song${Songs.gone > 1 ? 's' : ''}</button>` : ''}</div><p class="note snote" role="status">${esc(note)}</p>
<div id="spaste" hidden><textarea id="s-code" rows="4" aria-label="Song code" placeholder="Paste a song code, or a song copied from the sound lab"></textarea><div class="row tight"><button data-act="import">Add this song</button></div></div>
<div class="songs">${Songs.all.map(s => `<div class="song${trying === s.id ? ' on' : ''}"><button data-try="${s.id}" aria-label="${trying === s.id ? 'Stop' : 'Play'} ${esc(s.name)}">${trying === s.id ? 'Stop' : 'Play'}</button><div class="swho"><b>${esc(s.name)}</b><span>${s.bpm} BPM, ${KEYS[s.key]} ${esc(nameOf('scale', s.scale).toLowerCase())}${Songs.built(s.id) ? Songs.changed(s.id) ? ', changed' : '' : ', yours'}${waiting(s.id) ? ', <i class="sdraft">changes not in the game yet</i>' : ''}</span></div><div class="sparts" aria-hidden="true">${Object.keys(CARDS).map(k => `<i class="${s[k].on ? 'on' : ''}" title="${CARDS[k].name}"></i>`).join('')}</div>${btn(`data-game="${s.id}"`, 'In the game', Songs.inGame(s))}${btn(`data-menu="${s.id}"`, 'Menu song', m === s)}<button data-edit="${s.id}">Edit</button><button data-kill="${s.id}">${sure === s.id ? 'Really delete?' : 'Delete'}</button></div>`).join('')}</div>${Songs.all.length ? Songs.game.length ? '' : '<p class="note">No song is in the game, so levels are quiet.</p>' : '<p class="note">No songs left. Make one, or bring back the deleted ones.</p>'}`;
  }
  // The patterns of a part, under their group names
  function patterns(k) {
    const c = CARDS[k], q = cur[k], own = k === 'drums' ? q.rows : q.notes; let html = '', open = false; for (const l in c.lines) { if (c.groups && c.groups[l]) { html += (open ? '</div>' : '') + `<h4>${c.groups[l]}</h4><div class="chips">`; open = true; } else if (!open) { html += '<div class="chips">'; open = true; } html += btn(`data-line="${l}"`, nameOf(k, l), !own && q.line === l); }
    return `<h3>Pattern</h3>${html}</div>`;
  }
  // Your own sounds: put a file in, then set how each one is cut
  const ownPage = () => { const q = cur.own, L = hits(), full = L.length >= Clips.KEYS.length; return `<div class="mtop spart">${btn('data-act="on"', q.on ? 'On' : 'Off', q.on)}${btn('data-act="solo"', 'Only this', solo === 'own')}<button data-act="clear">Clear the grid</button><button data-act="file" class="go"${full ? ' disabled' : ''}>Add a sound file</button><input type="file" id="s-file" accept="audio/*,.mp3,.wav,.ogg,.m4a" multiple hidden><span class="note">${full ? 'Twelve is the most.' : 'MP3 works, and most other sound files. The first ' + Clips.MOST + ' seconds are kept.'}</span></div>${L.length ? `<div class="sboard${L.length > 9 ? ' tall' : ''}"></div>` : '<p class="note">No sounds yet. Add a file and it gets a row here.</p>'}
<div class="scols"><section><h3>The sounds</h3>${L.map(([h]) => { const c = Clips.all[h]; return `<div class="sclip"><div class="mtop"><input type="text" maxlength="24" id="s-cn-${h}" value="${esc(c.name)}" aria-label="Name of this sound"><button data-hear="${h}">Listen</button><button data-cut="${h}">${sure === 'c' + h ? 'Really delete?' : 'Delete'}</button></div><div class="knobs">${Clips.KNOBS.map(([n, name, a, z]) => slider('s-c' + h + '-' + n, name, c[n], a, z)).join('')}</div></div>`; }).join('')}${Clips.kept ? '' : '<p class="note">This browser cannot keep them. They go when you close the page.</p>'}</section><section><h3>All of them together</h3><div class="knobs">${CARDS.own.knobs.map(([n, name, a, z]) => slider('s-own-' + n, name, q[n], a, z)).join('')}</div></section></div>`; };
  async function files(l) { note = 'Reading...'; el.querySelector('.snote').textContent = note; note = ''; for (const f of l) try { await Clips.load(f, Sound.studio.ac()); cur.own.on = true; } catch (e) { note = e.message; } if (!cur) return; save(); refresh(); draw(); }
  const partPage = k => {
    if (k === 'own') return ownPage();
    const c = CARDS[k], q = cur[k], w = c.snd || 'snd', own = k === 'drums' ? q.rows : q.notes;
    return `<div class="mtop spart">${btn('data-act="on"', q.on ? 'On' : 'Off', q.on)}${btn('data-act="solo"', 'Only this', solo === k)}<button data-act="shake">Surprise me</button>${c.lines ? `<button data-act="clear">Clear the grid</button><span class="note">${own ? 'Your own pattern.' : k === 'haze' || k === 'strum' ? 'Draw on the grid. Rows move the chord up.' : k === 'drums' ? 'Draw on the grid to change the beat.' : 'Draw on the grid. Drag for longer notes.'}</span>` : ''}</div>${c.lines ? `<div class="sboard${rows() > 9 ? ' tall' : ''}"></div>` : ''}
<div class="scols"><section>${c.lines ? patterns(k) : ''}<h3>${k === 'drums' ? 'Drum kit' : 'Sound'}</h3>${SOUNDS[k].theremin ? '' : '<div class="chips">'}${Object.keys(SOUNDS[k]).map(s => (SOUNDS[k].theremin && KINDS[s] ? `${s === 'bells' ? '' : '</div>'}<h4>${KINDS[s]}</h4><div class="chips">` : '') + btn(`data-snd="${s}"`, nameOf(k, s), q[w] === s)).join('')}</div></section><section><h3>Shape it</h3><div class="knobs">${c.knobs.map(([n, name, a, z]) => slider('s-' + k + '-' + n, name, q[n], a, z, says[n])).join('')}</div></section></div>`;
  };
  const songPage = () => `<div class="srand">${slider('s-odd', 'Odd notes', odd)}<p class="note">For random songs: how often a note is late or a step off.</p></div><div class="scols"><section><h3>Mix</h3><div class="mix">${Object.keys(CARDS).map(k => `<div>${btn(`data-part="${k}"`, cur[k].on ? 'On' : 'Off', cur[k].on, ` aria-label="${CARDS[k].name}"`)}${slider('s-' + k + '-vol', CARDS[k].name, cur[k].vol)}</div>`).join('')}</div></section>
<section><h3>Chords</h3><p class="note">Two bars each, then round again.</p><div class="schords">${cur.chords.map((c, i) => `<label class="schord"><span>${i + 1}</span>${pick('s-chord-' + i, [0, 1, 2, 3, 4, 5, 6].map(n => [n, n ? 'Step ' + (n + 1) : 'Home']), c)}</label>`).join('')}</div><div class="chips">${Object.keys(PROGS).map(p => btn(`data-prog="${p}"`, p, PROGS[p].join() === cur.chords.join())).join('')}</div>
<h3>Plan</h3><p class="note">Twelve pieces of four bars. Click one to change it. Turn on Whole song to hear the plan.</p><div class="splan">${[...cur.form].map((f, i) => `<button data-form="${i}" class="f${f}" aria-label="Piece ${i + 1}: ${PLAN[f]}">${{ A: 'Full', D: 'No bass', B: 'No drums', P: 'Haze, tune' }[f]}</button>`).join('')}</div></section></div>`;
  function editor() {
    const on = Sound.studio.on, live = Songs.inGame(cur) && !waiting(cur.id); el.innerHTML = `<div class="mtop"><button data-act="close">Back</button><input id="s-name" type="text" maxlength="28" value="${esc(cur.name)}" aria-label="Song name"><button data-act="undo"${past.length ? '' : ' disabled'}>Undo</button><button data-act="redo"${ahead.length ? '' : ' disabled'}>Redo</button><button data-act="lucky" class="srnd" title="A new song every time. Undo brings the last one back">${icon('auto')}Random song</button><button data-act="game"${live ? ' aria-pressed="true"' : ' class="smake"'}>${live ? 'In the game' : 'Put in game'}</button><button data-act="more" aria-expanded="${more}">More</button><button data-det aria-pressed="${!document.body.classList.contains('easy')}">All tools</button><button data-act="play" class="go">${on ? 'Stop' : 'Play'}</button></div>
${more ? `<div class="mtop smore">${btn('data-act="menu"', 'Menu song', Songs.menu && Songs.menu.id === cur.id)}<button data-act="copy">Make a copy</button><button data-act="code">Copy song code</button>${Songs.built(cur.id) && Songs.changed(cur.id) ? '<button data-act="original">Back to the original</button>' : ''}</div>` : ''}<p class="note snote" role="status">${esc(note)}</p>
<div class="stop">${slider('s-bpm', 'Tempo', cur.bpm, 100, 200)}${slider('s-speed', 'Running speed', speed, 0, 140)}<label class="pick">Key ${pick('s-key', KEYS.map((k, i) => [i, k]), cur.key)}</label><label class="pick">Mood ${pick('s-scale', Object.keys(SCALES).map(k => [k, nameOf('scale', k)]), cur.scale)}</label><label class="pick"><input type="checkbox" id="s-whole"${whole ? ' checked' : ''}> Whole song</label><span class="seqs"></span></div>
<div class="tabs">${btn('data-tab="song"', 'Song', tab === 'song')}${Object.keys(CARDS).map(k => btn(`data-tab="${k}"`, CARDS[k].name, tab === k, cur[k].on ? '' : ' class="off"')).join('')}</div>
<div class="sbody">${tab === 'song' ? songPage() : partPage(tab)}</div>`;
    Tour.page('mixing'); el.querySelector('.seqs').append(eq); const b = el.querySelector('.sboard'); if (b) { cv.setAttribute('aria-label', CARDS[tab].name + ' pattern, two bars. Arrow keys move, Enter adds or removes'); b.append(cv); } meter(on); paint();
  }
  // Keeps your place on the page, and the keyboard where it was
  function draw(focus) { if (!el) return; const y = el.querySelector('.sbody')?.scrollTop || 0, same = el.dataset.tab === tab; document.body.classList.toggle('mixing', !!cur); cur ? editor() : listing(); el.dataset.tab = tab; const s = el.querySelector('.sbody'); if (s && same) s.scrollTop = y; if (focus) el.querySelector(focus)?.focus({ preventScroll: true }); }
  function click(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (!d.kill) sure = ''; if (!d.act || d.act !== 'play') note = '';
    if (!cur) {
      if (d.try) { if (trying === d.try) halt(); else { trying = d.try; Sound.studio.try(Songs.get(d.try), true, 60); if (Sound.studio.silent) note = 'Sound is off in Settings, Sound.'; } return draw(`[data-try="${d.try}"]`); }
      if (d.edit) return open(d.edit); if (d.game) { Songs.play(d.game, !Songs.inGame(Songs.get(d.game))); return draw(`[data-game="${d.game}"]`); } if (d.menu) { Songs.setMenu(Songs.menu && Songs.menu.id === d.menu ? '' : d.menu); return draw(`[data-menu="${d.menu}"]`); }
      if (d.kill) { if (sure !== d.kill) { sure = d.kill; return draw(`[data-kill="${d.kill}"]`); } sure = ''; if (trying === d.kill) halt(); delete D.s[d.kill]; if (D.last === d.kill) D.last = ''; keepD(); Songs.remove(d.kill); return draw('[data-act=new]'); }
      if (d.act === 'new') return void make(START, 'My song'); if (d.act === 'lucky') { if (make(Songs.compose(Songs.fix(START), odd), 'My song')) { sound(true); draw('[data-act=play]'); } return; } if (d.act === 'restore') { Songs.restore(); return draw('[data-act=new]'); } if (d.act === 'paste') { $('spaste').hidden = !$('spaste').hidden; if (!$('spaste').hidden) $('s-code').focus(); return; }
      if (d.act === 'import') { let s; try { s = Songs.unpack($('s-code').value); } catch { el.querySelector('.snote').textContent = 'That is not a song code. Copy all of it and try again.'; return; } make(s, s.name); } return;
    }
    if (d.hear) return Clips.play(Sound.studio.ac(), d.hear, 0, Sound.studio.out()); if (d.cut) { if (sure !== 'c' + d.cut) { sure = 'c' + d.cut; return draw(`[data-cut="${d.cut}"]`); } sure = ''; Clips.remove(d.cut); refresh(); return draw(); } if (d.act === 'file') return $('s-file').click();
    if (d.tab) { tab = d.tab; if (solo && CARDS[tab]) solo = tab; else if (tab === 'song') solo = ''; cell = [0, 0]; refresh(); return draw(`[data-tab="${tab}"]`); }
    if (d.line) return change(() => { const q = cur[tab]; q.line = d.line; delete q.notes; delete q.rows; q.on = true; }, `[data-line="${d.line}"]`); if (d.snd) return change(() => { cur[tab][CARDS[tab].snd || 'snd'] = d.snd; cur[tab].on = true; }, `[data-snd="${d.snd}"]`);
    if (d.part) return change(() => { cur[d.part].on = !cur[d.part].on; }, `[data-part="${d.part}"]`); if (d.prog) return change(() => { cur.chords = PROGS[d.prog].slice(); }, `[data-prog="${d.prog}"]`); if (d.form) return change(() => { const l = [...cur.form], F = 'ADBP'; l[d.form] = F[(F.indexOf(l[d.form]) + 1) % 4]; cur.form = l.join(''); }, `[data-form="${d.form}"]`);
    const again = `[data-act=${d.act}]`; switch (d.act) {
      case 'close': return shut(); case 'play': return toggle(); case 'undo': step(past, ahead); return void el.querySelector(again)?.focus(); case 'redo': step(ahead, past); return void el.querySelector(again)?.focus(); case 'more': more = !more; return draw(again);
      case 'on': return change(() => { cur[tab].on = !cur[tab].on; }, again); case 'solo': solo = solo === tab ? '' : tab; refresh(); return draw(again); case 'shake': return change(() => { cur = Songs.surprise(cur, tab); }, again); case 'clear': return change(() => { const l = mine(); if (drums()) for (const k in l) l[k] = '.'.repeat(32); else l.length = 0; }, again);
      case 'game': { const out = Songs.inGame(cur) && !waiting(cur.id); delete D.s[cur.id]; D.last = out ? cur.id : ''; keepD(); Songs.put(cur); Songs.play(cur.id, !out); } note = Songs.inGame(cur) ? 'This song now takes its turn while you play.' : 'Taken out of the game. It is still in your list.'; return draw(again); case 'menu': Songs.setMenu(Songs.menu && Songs.menu.id === cur.id ? '' : cur.id); return draw(again);
      case 'lucky': change(() => { cur = Songs.compose(cur, odd); }, again); return void sound(true); case 'copy': return void make(cur, cur.name + ' copy'); case 'original': { const id = cur.id; delete D.s[id]; keepD(); Songs.original(id); return open(id); }
      case 'code': { const t = Songs.pack(cur), done = ok => { note = ok ? 'Copied. Anyone can add it with "Paste a song code".' : t; draw(again); }; try { navigator.clipboard.writeText(t).then(() => done(true), () => done(false)); } catch { done(false); } return; }
    }
  }
  function input(e) {
    const t = e.target, id = t.id, v = t.value; if (!cur || !id.startsWith('s-') || id === 's-code') return; const [, a, k] = id.split('-'); if (id === 's-file') { if (e.type === 'change' && t.files.length) files([...t.files]); return; } if (a === 'cn') { if (e.type === 'change') { Clips.set(k, 'name', v, true); paint(); } return; }
    if (/^c[a-l]$/.test(a)) { Clips.set(a[1], k, v, e.type === 'change'); t.style.setProperty('--f', (v - t.min) / (t.max - t.min) * 100 + '%'); t.previousElementSibling.textContent = v; return; }
    if (t.type === 'range') {
      if (e.type === 'change') { turning = ''; if (id !== 's-speed' && id !== 's-odd') save(); return; } t.style.setProperty('--f', (v - t.min) / (t.max - t.min) * 100 + '%'); t.previousElementSibling.textContent = says[k] ? says[k](+v) : v;
      if (id === 's-odd') { odd = +v; return; } if (id === 's-speed') { speed = +v; Sound.studio.speed = speed; return; } if (turning !== id) { before(); turning = id; el.querySelector('[data-act=undo]').disabled = false; } if (a === 'bpm') cur.bpm = +v; else cur[a][k] = +v; return refresh();
    }
    if (a === 'name') { if (e.type === 'input') { cur.name = v.slice(0, 28) || 'My song'; } else save(); return; } if (e.type !== 'change') return;
    if (a === 'whole') { whole = t.checked; return refresh(); } if (a === 'key') return change(() => { cur.key = +v; }, '#s-key'); if (a === 'scale') return change(() => { cur.scale = v; }, '#s-scale'); if (a === 'chord') return change(() => { cur.chords[+k] = +v; }, '#' + id);
  }
  function show() { if (!el) { el = $('studio'); el.onclick = click; el.oninput = el.onchange = input; } note = ''; if (!cur && D.last && Songs.get(D.last)) return open(D.last); draw(); }
  function close() { halt(); cur = null; sure = ''; draw(); }
  addEventListener('resize', () => { if (cur) { paint(); meter(Sound.studio.on); } });
  addEventListener('keydown', e => {
    if (!cur || document.body.classList.contains('playing') || /^(text|textarea|select-one)$/.test(e.target.type || '')) return;
    if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) { e.preventDefault(); e.key.toLowerCase() === 'y' || e.shiftKey ? step(ahead, past) : step(past, ahead); } else if (e.code === 'Space' && e.target.tagName !== 'BUTTON' && e.target.type !== 'checkbox') { e.preventDefault(); if (!e.repeat) toggle(); }
  });
  return { show, close, link: (s, i) => { Sound = s; if (i) icon = i; }, get beat() { return Sound.studio.beat; }, get open() { return !!cur; } };
})();
