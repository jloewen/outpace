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
  let el, ctx, cur = null, sel = null, adding = false, note = '', timer = 0, sure = '';
  const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1], opt = (v, now, n) => `<option value="${v}"${String(v) === String(now) ? ' selected' : ''}>${esc(n)}</option>`;
  function open(id) { cur = kept.find(k => k.id === id); if (!cur) return; adding = !cur.list.length; sel = cur.list.length ? [cur.list, 0] : null; note = ''; past = []; ahead = []; now = face(); bad = null; rebuild(0); draw(); }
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
    timer = setTimeout(() => { if (!cur) return; try { const d = build(cur); ctx.show(d, () => spot(d)); if (!prover) note = ''; } catch (e) { note = 'That combination could not be built: ' + e.message; } status(); }, wait);
  }
  const look = () => { if (cur && defs[cur.id]) ctx.look(spot(defs[cur.id])); }, status = () => { const n = el.querySelector('.mnote'); if (n) n.textContent = note || (cur ? count() : ''); };
  const count = () => { const n = cur.list.length, g = cur.list.filter(b => b.t === 'gate').length, c = defs[cur.id] && World.course && World.course.def === defs[cur.id] ? '   ' + World.course.length + ' m' : ''; return n + (n === 1 ? ' block' : ' blocks') + '   ' + g + (g === 1 ? ' gate' : ' gates') + c + (n > 8 && !g ? '   Add a gate or two, so a fall costs less' : ''); };
  // Undo: a picture of the level before each change, held in memory. Dragging one slider counts as one change
  const face = () => JSON.stringify({ look: cur.look, dress: cur.dress, ground: cur.ground, list: cur.list }); let past = [], ahead = [], now = '', what = '', whenAt = 0;
  const changed = (tag = '') => { const t = Date.now(), f = face(); if (f !== now) { if (!(tag && tag === what && t - whenAt < 1200)) { past.push(now); if (past.length > 60) past.shift(); } ahead = []; now = f; } what = tag; whenAt = t; halt(); bad = null; ctx.edited(cur.id); rebuild(); };
  function step(from, to) { if (!from.length) return; to.push(now); now = from.pop(); Object.assign(cur, JSON.parse(now)); what = ''; sel = null; adding = false; halt(); bad = null; ctx.edited(cur.id); rebuild(0); draw(); }
  // Can this be finished? The test runner tries it on a thread of its own, and the block that stops it is marked
  let prover = null, bad = null; const halt = () => { if (prover) prover.terminate(); prover = null; };
  function prove() {
    halt(); bad = null; const id = cur.id; try { prover = new Worker('prove.js'); } catch { note = 'The check could not start here.'; return draw(); } note = 'Checking. A test runner is trying your level...'; draw('[data-act=prove]');
    const end = t => { halt(); note = t; draw('[data-act=prove]'); }; prover.onerror = () => end('The check could not run here.');
    prover.onmessage = e => { const r = e.data; if (!cur || cur.id !== id) return halt(); if (!r.done) { note = 'Checking' + (r.ways > 1 ? ' way ' + (r.way + 1) + ' of ' + r.ways : '') + ': gate ' + r.n + ' of ' + r.all; return status(); }
      if (r.ok) return end('Yes. The test runner finished it in ' + r.time.toFixed(0) + ' seconds' + (r.ways > 1 ? ', every way through.' : '.')); const o = inOrder()[r.at]; if (!o) return end('The test runner could not finish it.'); sel = [o.l, o.i]; sel.lane = o.lane; adding = false; bad = o.b; end('The test runner kept failing at the marked block (' + Kit.BLOCKS[o.b.t].name + '). A person might still manage it, but try making it easier.'); look(); el.querySelector('.mrow.bad')?.scrollIntoView({ block: 'nearest' }); };
    prover.postMessage(JSON.parse(JSON.stringify(cur)));
  }

  function rows(list, depth, path) {
    return list.map((b, i) => { const B = Kit.BLOCKS[b.t], on = same(sel, [list, i]); return `<button class="mrow d${depth}${b.t === 'gate' ? ' gate' : ''}${b === bad ? ' bad' : ''}" data-row="${path}${i}" aria-pressed="${on}">${b.t === 'turn' ? (b.side < 0 ? 'Left' : 'Right') + ' corner' : esc(B.name)}</button>` + (b.lanes ? b.lanes.map((l, q) => `<div class="mlane">Way ${q + 1}${b.lanes.length > 2 ? `<button data-dropway="${path}${i}.${q}" aria-label="Remove way ${q + 1}">Remove</button>` : ''}</div>` + rows(l, depth + 1, path + i + '.' + q + '.') + `<button class="mrow d${depth + 1} plus" data-into="${path}${i}.${q}">Add to way ${q + 1}</button>`).join('') + (b.lanes.length < 3 ? `<button class="mrow d${depth} plus" data-newway="${path}${i}">Add a third way</button>` : '') : ''); }).join('');
  }
  const slider = (id, n, a, z, s, v) => `<div class="set"><label for="${id}">${esc(n)}</label><input type="range" id="${id}" min="${a}" max="${z}" step="${s}" value="${v}" style="--f:${(v - a) / (z - a) * 100}%"><output>${v}</output></div>`, check = (id, n, on) => `<div class="set two"><label for="${id}">${esc(n)}</label><input type="checkbox" id="${id}"${on ? ' checked' : ''}></div>`;
  function inspector() {
    if (!sel || !sel[0][sel[1]]) return '<p class="note">Choose a block on the left to change it.</p>'; const b = sel[0][sel[1]], B = Kit.BLOCKS[b.t], P = Kit.usual(b.t, b);
    const opts = Object.entries(B.opts).map(([k, [n, a, z, s]]) => k === 't' ? `<div class="set two"><label for="m-side">Direction</label><select id="m-side">${opt(-1, b.side, 'Left')}${opt(1, b.side ?? 1, 'Right')}</select></div>` : z - a === 1 && s === 1 ? check('m-' + k, n, P[k]) : slider('m-' + k, n, a, z, s, P[k])).join('');
    const free = b.t !== 'gate' && b.t !== 'turn';
    return `<h3>${esc(B.name)}</h3><p class="note">${esc(B.note)}</p><div class="row tight"><button data-act="up">Move up</button><button data-act="down">Move down</button><button data-act="copy">Copy</button><button data-act="del">Delete</button></div>${opts}${free ? '<h4>Place it</h4>' + EXTRA.map(([k, n, a, z, s]) => slider('m-' + k, n, a, z, s, b[k] || 0)).join('') + check('m-wait', 'Next block starts from the same spot', b.wait) + `<div class="set two"><label for="m-col">Floor colour</label><select id="m-col">${Kit.COLOURS.map((c, i) => opt(i, b.col || 0, i ? ['', 'Floor', 'Body', 'Leaf', 'Accent', 'Second', 'Stone', 'Wood', 'White', 'Dark', 'Glow'][i] : 'As the style')).join('')}</select></div><div class="row tight"><button data-act="shuffle">Try another arrangement</button><button data-act="plain">Back to usual</button></div>` : ''}`;
  }
  function palette() {
    const G = {}, lane = sel && sel.lane; for (const id in Kit.BLOCKS) { const B = Kit.BLOCKS[id]; if (lane && (id === 'turn' || id === 'fork' || id === 'gate')) continue; (G[B.group] = G[B.group] || []).push(B); }
    return `<h3>Add a block</h3><p class="note">It goes in after the one you have selected.</p>${Object.entries(G).map(([g, l]) => `<h4>${g}</h4><div class="mpal">${l.map(B => `<button data-new="${B.id}" title="${esc(B.note)}">${esc(B.name)}</button>`).join('')}</div>`).join('')}`;
  }
  function draw(focus) {
    document.body.classList.toggle('making', !!cur);
    if (!cur) {
      el.innerHTML = `<div class="row first"><button data-act="new" class="go">New level</button><label class="pick">or start from <select id="m-from"><option value="">a built-in level</option>${Levels.list.filter(d => d.kit).map(d => opt(d.id, '', d.name)).join('')}</select></label><button data-act="paste">Paste a level code</button></div><p class="note mnote">${esc(note)}</p><div id="mpaste" hidden><textarea id="m-code" rows="4" aria-label="Level code" placeholder="Paste a level code here"></textarea><div class="row tight"><button data-act="import">Add this level</button></div></div>
<div class="levels">${kept.map(m => `<div class="mine"><button class="tile" data-open="${m.id}"><img src="${Previews.own(get(m.id))}" alt=""><span>${esc(m.name)}</span><em>${esc(Kit.LOOKS[m.look].name)}, ${m.list.length} blocks</em></button><div class="row tight"><button data-play="${m.id}">Play</button><button data-dup="${m.id}">Copy</button><button data-kill="${m.id}">${sure === m.id ? 'Really delete?' : 'Delete'}</button></div></div>`).join('')}</div>${kept.length ? '' : '<p class="note">Nothing here yet. Pick a style, line up some blocks, and run it.</p>'}`; return;
    }
    const L = el.querySelector('.mlist')?.scrollTop || 0, R = el.querySelector('.mside')?.scrollTop || 0;
    el.innerHTML = `<div class="mtop"><button data-act="close">Back</button><input id="m-name" type="text" maxlength="28" value="${esc(cur.name)}" aria-label="Level name"><button data-act="play" class="go">Play</button><button data-act="from">Play from here</button></div>
<div class="mtop"><label class="pick">Style <select id="m-look">${Object.entries(Kit.LOOKS).map(([k, l]) => opt(k, cur.look, l.name)).join('')}</select></label><label class="pick">Scenery <select id="m-dress">${[[0, 'None'], [0.5, 'A little'], [1, 'Usual'], [1.6, 'Lots']].map(([v, n]) => opt(v, cur.dress, n)).join('')}</select></label><label class="pick">Ground <select id="m-ground">${opt(1, cur.ground, 'Yes')}${opt(0, cur.ground, 'Open sky')}</select></label><button data-act="undo"${past.length ? '' : ' disabled'}>Undo</button><button data-act="redo"${ahead.length ? '' : ' disabled'}>Redo</button><button data-act="prove">Can it be finished?</button><button data-act="code">Copy level code</button></div>
<p class="note mnote" role="status"></p><div class="mcols"><div class="mlist">${rows(cur.list, 0, '')}<button class="mrow plus" data-act="add" aria-pressed="${adding}">Add a block</button></div><div class="mside sheet">${adding ? palette() : inspector()}</div></div>`;
    el.querySelector('.mlist').scrollTop = L; if (!focus || focus.startsWith('#') || focus.startsWith('[data-act')) el.querySelector('.mside').scrollTop = R; status(); if (focus) el.querySelector(focus)?.focus({ preventScroll: true });
  }
  // '3.1.0' -> [list, index]
  function at(path) { const q = path.split('.').map(Number); let l = cur.list, lane = false; while (q.length > 2) { l = l[q.shift()].lanes[q.shift()]; lane = true; } const r = [l, q[0]]; r.lane = lane; return r; }
  function put(b) { const n = sel ? sel[1] + 1 : cur.list.length, l = sel ? sel[0] : cur.list, lane = sel && sel.lane; if (l.length >= MOST) { note = MOST + ' blocks is the most one level can hold.'; return status(); } l.splice(n, 0, b); sel = [l, n]; sel.lane = lane; changed(); draw(); el.querySelector('.mrow[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }); }
  function click(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (!d.kill) sure = '';
    if (d.open) return open(d.open); if (d.play) return ctx.play(get(d.play)); if (d.dup) return create(kept.find(k => k.id === d.dup)); if (d.kill) { if (sure !== d.kill) { sure = d.kill; draw(`[data-kill="${d.kill}"]`); return; } sure = ''; kept = kept.filter(k => k.id !== d.kill); delete defs[d.kill]; store(); ctx.gone(d.kill); draw('[data-act=new]'); return; }
    if (d.row) { sel = at(d.row); adding = false; draw(`[data-row="${d.row}"]`); return look(); }
    if (d.new) { put({ t: d.new, ...(Kit.BLOCKS[d.new].opts.t ? { side: 1 } : {}), ...(d.new === 'fork' ? { lanes: [[{ t: 'gaps' }], [{ t: 'walls' }]] } : {}) }); return; }
    if (d.into) { const [l, q] = [d.into.slice(0, d.into.lastIndexOf('.')), +d.into.slice(d.into.lastIndexOf('.') + 1)], f = at(l), way = f[0][f[1]].lanes[q]; sel = [way, way.length - 1]; sel.lane = true; adding = true; return draw(); }
    if (d.newway) { const f = at(d.newway); f[0][f[1]].lanes.push([{ t: 'stones' }]); changed(); return draw(); } if (d.dropway) { const q = d.dropway.lastIndexOf('.'), f = at(d.dropway.slice(0, q)); f[0][f[1]].lanes.splice(+d.dropway.slice(q + 1), 1); sel = f; changed(); return draw(); }
    const [l, i] = sel || [], x = l && l[i], again = `[data-act=${d.act}]`, lane = sel && sel.lane, keep = n => { sel = [l, n]; sel.lane = lane; };
    switch (d.act) {
      case 'new': return create(); case 'close': return close(); case 'play': halt(); clearTimeout(timer); return ctx.play(build(cur)); case 'from': { clearTimeout(timer); const def = build(cur); ctx.show(def, () => spot(def)); return ctx.play(def, spot(def)); }
      case 'undo': step(past, ahead); return el.querySelector('[data-act=undo]').focus(); case 'redo': step(ahead, past); return el.querySelector('[data-act=redo]').focus(); case 'prove': return prove();
      case 'add': adding = !adding; return draw(again); case 'paste': $('mpaste').hidden = !$('mpaste').hidden; $('m-code').focus(); return;
      case 'import': try { const m = fix(JSON.parse(atob($('m-code').value.trim().replace(/^driftline:/, '')).replace(/%u([0-9a-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))))); if (!m.list.length) throw 0; m.id = 'my-' + Date.now().toString(36); kept.unshift(m); store(); ctx.changed(); open(m.id); } catch { note = 'That is not a level code. Copy all of it, from "driftline:" to the end.'; status(); } return;
      case 'code': { const { id, ...m } = cur, t = 'driftline:' + btoa(JSON.stringify(m).replace(/[^\x00-\x7f]/g, c => '%u' + c.charCodeAt(0).toString(16).padStart(4, '0'))), done = ok => { note = ok ? 'Copied. Anyone can add it with "Paste a level code".' : t; status(); }; try { navigator.clipboard.writeText(t).then(() => done(true), () => done(false)); } catch { done(false); } return; }
    }
    if (!x) return;
    if (d.act === 'del') { l.splice(i, 1); if (!l.length && l !== cur.list) l.push({ t: 'gaps' }); if (l.length) keep(Math.max(0, i - 1)); else sel = null; } else if (d.act === 'copy') { l.splice(i + 1, 0, JSON.parse(JSON.stringify(x))); keep(i + 1); } else if (d.act === 'up' && i > 0) { l.splice(i - 1, 0, l.splice(i, 1)[0]); keep(i - 1); } else if (d.act === 'down' && i < l.length - 1) { l.splice(i + 1, 0, l.splice(i, 1)[0]); keep(i + 1); }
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
  function page(node, c) { addEventListener('keydown', e => { if (!cur || !(e.ctrlKey || e.metaKey) || !document.body.classList.contains('making') || document.body.classList.contains('playing') || /^(text|textarea)$/.test(e.target.type || '')) return; const k = e.key.toLowerCase(), re = k === 'y' || (k === 'z' && e.shiftKey); if (!re && k !== 'z') return; e.preventDefault(); re ? step(ahead, past) : step(past, ahead); }); el = node; ctx = c; el.onclick = click; el.oninput = el.onchange = input; draw(); }
  return { page, get, all, draw, close, look, tidy, fix, build, get open() { return !!cur; }, get id() { return cur && cur.id; } };
})();
