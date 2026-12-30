// Races you lay out yourself in the sandbox. Stand somewhere, put a gate, go on, put the next. A race remembers which world it belongs to and can be sent to a friend as a code.
// The best run is kept with its way (ten points a second), its game version and its world, so a shared board can compare them
const Courses = (() => {
  const MOST = 40, GATES = 60, R = 8; let S = null, A = null, making = null, job = null, G = null, note = '', path = [], pathT = 0;
  const num = v => Math.round(v * 10) / 10, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), list = () => S.courses = Array.isArray(S.courses) ? S.courses.filter(c => c && Array.isArray(c.g)) : [], here = c => c.w === A.stamp(), kind = c => 'race ' + c.id, far = g => g.reduce((n, p, i) => n + (i ? dist(p, g[i - 1]) : 0), 0);
  function link(s, a) { S = s; A = a; }
  function begin() { stop(); making = { g: [] }; show(); A.play(); A.say('Press ' + A.key() + ' to put a gate where you stand'); }
  function put(pl) { const p = [num(pl.p.x), num(pl.p.y), num(pl.p.z)], g = making.g; if (g.length >= GATES) return A.say(GATES + ' gates is the most'); if (g.length && dist(p, g[g.length - 1]) < 12) return A.say('Too close to the last one'); g.push(p); show(); A.sound(1 + g.length * 0.06); A.say(g.length === 1 ? 'Start' : 'Gate ' + (g.length - 1)); }
  // The use key, in the sandbox. True if it was for us
  function use(pl) { if (!making) return false; put(pl); return true; }
  function stop() { making = job = null; show(); }
  function race(c) { stop(); const p = c.g[0], q = c.g[1]; job = { c, n: 1, t: 0, on: false }; path = []; pathT = 0; A.stand(p, Math.atan2(p[0] - q[0], p[2] - q[2])); show(); A.play(); A.say(c.name); }
  const again = () => { if (job) race(job.c); };
  function step(pl, dt) {
    if (!job) return; const j = job, g = j.c.g, P = pl.p, to = g[j.n]; if (!j.on) { if (dist([P.x, P.y, P.z], g[0]) < 2.5) return; j.on = true; } j.t += dt; if ((pathT -= dt) <= 0 && path.length < 3000) { pathT += 0.1; path.push([num(P.x), num(P.y), num(P.z)]); }
    if (Math.hypot(P.x - to[0], P.z - to[2]) > R || P.y < to[1] - 3 || P.y > to[1] + 11) return; if (j.n < g.length - 1) { j.n++; A.sound(1 + j.n * 0.06); show(); return; }
    const c = j.c, r = Records.add(kind(c), c.w, { n: Math.round(j.t * 1000) / 1000, gates: g.length, far: Math.round(far(g)) }); if (r.top) c.way = path.map(q => q.join()).join(' '); job = null; show(); A.save(); A.done(j.t, r);
  }
  // ---------- gates you can see: tall teeth in a ring, and an eye that runs your best way ahead of you ----------
  let eye = null; function show() {
    if (G) { View.scene.remove(G); G.children.forEach(m => m.dispose && m.dispose()); G = null; eye = null; } const g = making ? making.g : job ? job.c.g : null; if (!g || !g.length) return; G = new THREE.Group(); const cube = new THREE.BoxGeometry(1, 1, 1), M = new THREE.Matrix4(), col = new THREE.Color(), L = [];
    g.forEach((p, n) => { const c = making ? n ? 0x5fe0ff : 0x6fe08a : n === job.n ? 0xffc62b : n < job.n ? 0x4a4460 : 0xf2ead8, N = 14; for (let k = 0; k < N; k++) { const a = k / N * 6.283; L.push([p[0] + Math.cos(a) * R, p[1] + 1.2, p[2] + Math.sin(a) * R, 1, 2.4 + k % 2 * 1.4, 1, c]); } if (job && n === job.n) for (let k = 0; k < 14; k++) L.push([p[0], p[1] + 14 + k * 7, p[2], 1.2, 4, 1.2, c]); });
    const m = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial(), L.length); L.forEach((q, i) => { M.makeScale(q[3], q[4], q[5]).setPosition(q[0], q[1], q[2]); m.setMatrixAt(i, M); m.setColorAt(i, col.setHex(q[6])); }); m.frustumCulled = false; G.add(m);
    if (job && job.c.way) { eye = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial(), 3); [[1.5, 1.5, 1.5, 0xf2ead8], [0.8, 0.8, 1.7, 0xc8413f], [0.4, 0.4, 1.9, 0x0d0a16]].forEach((q, i) => { M.makeScale(q[0], q[1], q[2]); eye.setMatrixAt(i, M); eye.setColorAt(i, col.setHex(q[3])); }); eye.frustumCulled = false; eye.way = job.c.way.split(' ').map(q => q.split(',').map(Number)); G.add(eye); } View.scene.add(G);
  }
  function draw(pl) { if (!eye || !job) return; const W = eye.way, t = job.t * 10, i = Math.min(W.length - 1, Math.floor(t)), a = W[i], b = W[Math.min(W.length - 1, i + 1)], k = t - i; eye.position.set(a[0] + (b[0] - a[0]) * Math.min(1, k), a[1] + (b[1] - a[1]) * Math.min(1, k) + 1.6, a[2] + (b[2] - a[2]) * Math.min(1, k)); eye.lookAt(pl.p.x, pl.p.y + 1, pl.p.z); }
  const tip = () => making ? `<b>${A.key()}</b> ${making.g.length ? 'Gate' : 'Start gate'} here` : '', clock = () => job ? { t: job.t, text: job.c.name + ', gate ' + job.n + ' of ' + (job.c.g.length - 1) } : null;

  // ---------- codes ----------
  const code = c => 'outpace-race:' + btoa(encodeURIComponent(JSON.stringify({ n: c.name, w: c.w, d: c.world, g: c.g })));
  function read(t) { const m = /outpace-race:([A-Za-z0-9+/=]+)/.exec(t || ''); if (!m || m[1].length > 20000) return null; try { const o = JSON.parse(decodeURIComponent(atob(m[1]))), g = o.g.slice(0, GATES).map(p => p.slice(0, 3).map(v => num(+v))); if (g.length < 2 || !g.every(p => p.length === 3 && p.every(v => Number.isFinite(v) && Math.abs(v) < 1e6))) return null; return { id: Date.now().toString(36), name: String(o.n || 'A race').slice(0, 30), w: String(o.w).slice(0, 300), world: String(o.d || '').slice(0, 6000), g }; } catch { return null; } }

  // ---------- the page ----------
  const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'); let sure = '';
  function page(el) {
    const L = list(), m = making; el.innerHTML = `<h3>Your races</h3>${m ? `<p>${m.g.length < 2 ? 'Go on and put at least two gates.' : m.g.length - 1 + ' gates after the start, ' + Math.round(far(m.g)) + ' m.'}</p><div class="row"><label class="pick">Name <input type="text" id="cName" maxlength="30" placeholder="My race"></label></div><div class="row"><button class="go" data-more>Put more gates</button><button data-keep${m.g.length < 2 ? ' disabled' : ''}>Save it</button><button data-undo${m.g.length ? '' : ' disabled'}>Take back the last gate</button><button data-drop>Throw it away</button></div>` : `<p class="note">Run through the sandbox and put gates where you like. The last one is the finish.</p><div class="row"><button class="go" data-new${L.length >= MOST ? ' disabled' : ''}>Lay out a new race</button></div>`}
${L.length ? `<div class="races">${L.map((c, i) => { const b = Records.best(kind(c)); return `<div><b>${esc(c.name)}</b><span>${c.g.length - 1} gates, ${Math.round(far(c.g))} m</span><em>${b ? 'Best ' + b.n.toFixed(2) + ' s' : 'Not run yet'}</em><div class="row tight">${here(c) ? `<button class="go" data-race="${i}">Race</button>` : `<button data-world="${i}">Go to its world</button>`}<button data-code="${i}">Copy code</button><button data-del="${i}">${sure === c.id ? 'Really delete it?' : 'Delete'}</button></div></div>`; }).join('')}</div>` : ''}
<div class="row"><input type="text" id="cCode" placeholder="Paste a race code" aria-label="Race code"><button data-take>Add it</button></div><p class="note" role="status">${esc(note)}</p>`; note = '';
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, c = L[d.race ?? d.code ?? d.del ?? d.world]; if (d.del === undefined) sure = '';
      if (d.new !== undefined) { A.out(); return begin(); } if (d.more !== undefined) return A.play(); if (d.undo !== undefined) { m.g.pop(); show(); } if (d.drop !== undefined) stop();
      if (d.keep !== undefined) { const name = el.querySelector('#cName').value.trim() || 'My race ' + (L.length + 1); L.push({ id: Date.now().toString(36), name, w: A.stamp(), world: A.world(), g: m.g }); stop(); note = name + ' is saved.'; A.save(); }
      if (d.race) { A.out(); return race(c); } if (d.world) { A.goWorld(c.world); note = here(c) ? 'You are in its world now.' : 'That world was made with another version of the game.'; }
      if (d.code) { const t = code(c); note = 'Copied. Send it to somebody.'; try { navigator.clipboard.writeText(t).then(() => {}, () => {}); } catch { note = t; } } if (d.del) { if (sure !== c.id) sure = c.id; else { S.courses.splice(d.del, 1); Records.drop(kind(c)); sure = ''; A.save(); } }
      if (d.take !== undefined) { const q = read(el.querySelector('#cCode').value); if (!q) note = 'That is not a race code.'; else if (L.length >= MOST) note = 'That is as many as fit. Delete one first.'; else { L.push(q); note = q.name + ' is in your list.'; A.save(); } } page(el); };
  }
  return { link, page, use, step, draw, tip, clock, stop, race, begin, again, put, read, code, get making() { return making; }, get job() { return job; } };
})();
