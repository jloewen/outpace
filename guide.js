// Two small helpers for the menus. Point at anything locked and a little window says what it is and how to open it.
// And the first time something opens, one card says what it does. Each thing is told once
const Guide = (() => {
  let S = null, A = null, at = null, box = null, news = null, was = null;
  const $ = (t, id) => { const e = document.createElement(t); e.id = id; return e; }, many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const PAGES = { wear: 'Dress up your runner.', slot: 'Play games with the coins you earn.', corner: 'Pick what plays in the corner screen.', maker: 'Build your own levels out of blocks.', music: 'Make your own songs.', endless: 'Get as far as you can before the time runs out.' }, FLOOR = ['', 'Bigger bets, and the pachinko machine.', 'Bigger bets, and the big wheel.', 'The biggest bets in the building.'];
  // ---------- locked: what is it, what does it do, how do you get it, how far are you ----------
  const levels = (name, need, does) => ({ name, does, how: `Finish ${many(need, 'level')}`, now: A.beaten(), of: need }), byLevel = (name, how, does) => { const m = /level (\d+)/i.exec(how); return m ? { name, does, how: 'Reach player level ' + m[1], now: Rank.lv, of: +m[1] } : { name, does, how: / first$/.test(how) ? 'Build the ' + how[0].toLowerCase() + how.slice(1) : how }; };
  const small = b => { const s = b.querySelector('small'); return s ? s.textContent : ''; }, title = b => { const s = b.querySelector('b'); return (s || b).textContent.replace(small(b), '').trim(); };
  function tell(b) {
    const d = b.dataset, off = b.disabled || b.matches('.no,.shut'); if (!off) return null; const E = A.extra, page = d.page || (d.part && Object.keys(E).find(k => A.partOf(k) === d.part)) || (d.do && ({ casino: 'slot', wear: 'wear' })[d.do]);
    if (page && E[page]) return levels(E[page][1], E[page][0], PAGES[page]);
    if (d.info) { const l = A.level(d.info), n = l && A.lockOf(l), c = l && Levels.catOf(l); return n ? { name: l.name, how: `Finish ${n} more in ${c[1]}` } : null; }
    if (d.pick && Home.ROOMS[d.pick]) { const o = Home.ROOMS[d.pick]; return byLevel(o.name, A.roomNo(d.pick), o.does + '.'); }
    if (d.room && Home.ROOMS[d.room]) { const o = Home.ROOMS[d.room]; return byLevel(o.name, A.roomNo(d.room), o.does + '.'); }
    if (d.tray && Stuff.LIST[d.tray]) { const o = Stuff.LIST[d.tray]; return Rank.lv < o.lv ? byLevel(o.name, 'level ' + o.lv) : S.coins < o.cost ? { name: o.name, how: `Costs ${o.cost} coins`, now: S.coins, of: o.cost } : { name: o.name, how: 'The house is full' }; }
    if (d.out && Home.OUT[d.out]) return byLevel(Home.OUT[d.out].name, small(b));
    if (d.kind && d.n !== undefined) { const k = Wear.keyOf(d.kind, +d.n), st = Feats.starry(d.kind, String(k)); if (st) return Rank.lv < st[0] ? { ...byLevel(title(b), 'level ' + st[0]), how: `Reach player level ${st[0]}, then pay ${many(st[1], 'star')}` } : { name: title(b), how: `Costs ${many(st[1], 'star')}`, now: Rank.left(), of: st[1] }; return { name: title(b), how: Feats.lock(d.kind, k) }; }
    if (d.coat) return { name: title(b), does: 'New colors for this level.', how: b.querySelector('span').textContent };
    if (d.partOf || d.title || d.fx) return small(b) ? byLevel(title(b), small(b)) : null;
    return null;
  }
  function hide() { if (at) { at = null; box.hidden = true; } }
  function show(b) {
    if (b === at) return; const q = b && !b.dataset.hov && tell(b); if (!q || !q.how) return hide(); at = b; b.removeAttribute('title'); const pic = b.querySelector('img'), done = q.of ? Math.min(1, q.now / q.of) : -1;
    box.innerHTML = `<i class="${pic && pic.getAttribute('src') ? 'shot' : ''}">${pic && pic.getAttribute('src') ? `<img alt="" src="${pic.src}">` : ''}${EYE}</i><div><b></b>${q.does ? '<p></p>' : ''}<span></span>${done >= 0 ? `<u><s style="width:${done * 100}%"></s></u><small>${Math.min(q.now, q.of).toLocaleString('en-US')} of ${q.of.toLocaleString('en-US')}</small>` : ''}</div>`;
    box.querySelector('b').textContent = q.name; if (q.does) box.querySelector('p').textContent = q.does; box.querySelector('span').textContent = q.how.replace(/\.$/, ''); box.hidden = false;
    // Under what you point at, or over it when there is no room. Never on top of it
    const z = parseFloat(getComputedStyle(box).zoom) || 1, r = b.getBoundingClientRect(), w = box.offsetWidth * z, h = box.offsetHeight * z, y = r.bottom + 8 + h < innerHeight ? r.bottom + 8 : r.top - h - 8 >= 4 ? r.top - h - 8 : innerHeight - h - 4; box.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) / z + 'px'; box.style.top = y / z + 'px';
  }
  const EYE = '<svg class="geye" viewBox="0 0 11 12" aria-hidden="true"><path d="M3 0h5v1H3zM2 1h2v4H2zM7 1h2v4H7zM1 5h9v7H1z"/><path class="w" d="M3 7h5v3H3z"/><path class="p" d="M5 7h1v3H5z"/></svg>';

  // ---------- newly open ----------
  const keys = () => { const l = []; for (const k in A.extra) if (A.opened(k)) l.push('p:' + k); for (const r in Home.ROOMS) { if (Rank.lv >= Home.ROOMS[r].lv && Home.ROOMS[r].lv > 1) l.push('r:' + r); if (A.has(r) && r !== 'living' && !Home.ROOMS[r].found) l.push('b:' + r); } Tables.FLOORS.forEach((f, i) => { if (i && Rank.lv >= f.lv) l.push('f:' + i); }); if (A.doors()) l.push('door'); return l; };
  const say = k => { const [t, v] = k.split(':'); return t === 'p' ? [A.icon(v === 'slot' ? 'casino' : v === 'endless' ? 'runs' : v), A.extra[v][1], PAGES[v]] : t === 'f' ? [A.icon('casino'), 'Casino: ' + Tables.FLOORS[v].name.toLowerCase(), FLOOR[v]] : t === 'r' ? [A.icon('house'), 'You can build: ' + Home.ROOMS[v].name, Home.ROOMS[v].does + '.'] : t === 'b' ? [A.icon('house'), Home.ROOMS[v].name, Home.ROOMS[v].does + '.'] : [A.icon('house'), 'A door for your house', 'It leads to a level you got a prism in. Find it under Build, Doors.']; };
  function check(quiet) {
    if (S.dev && !quiet) return; const T = S.told = S.told || {}, first = !T.guide, seen = new Set(T.guide || []), l = keys().filter(k => !seen.has(k)); if (!l.length && !first) return; T.guide = [...seen, ...l]; A.save(); if (first || quiet) return;
    const built = new Set(l.filter(k => k[0] === 'b').map(k => k.slice(2))), all = l.filter(k => !(k[0] === 'r' && built.has(k.slice(2)))); if (!all.length) return; queue = all; was = document.activeElement; next();
  }
  let queue = []; // three at a time
  function next() {
    const some = queue.splice(0, 3);
    news.innerHTML = `<div class="gcard" role="dialog" aria-modal="true" aria-label="New"><h3>New</h3>${some.map(k => { const q = say(k); return `<div class="gnew">${q[0]}<div><b>${q[1]}</b><p>${q[2]}</p></div></div>`; }).join('')}<button class="go">${queue.length ? 'Next' : 'Got it'}</button></div>`; news.hidden = false; news.querySelector('.go').focus({ preventScroll: true });
  }
  function shut() { if (news.hidden) return false; if (queue.length) { next(); return true; } news.hidden = true; if (was && was.isConnected) was.focus({ preventScroll: true }); return true; }
  function link(s, a) {
    S = s; A = a; box = $('div', 'why'); box.hidden = true; box.setAttribute('role', 'tooltip'); news = $('div', 'opens'); news.hidden = true; document.body.append(box, news); news.onclick = e => { if (e.target === news || e.target.closest('.go')) shut(); };
    for (const ev of ['pointerover', 'focusin']) document.addEventListener(ev, e => { if (ev === 'focusin' && !e.target.matches(':focus-visible')) return; const b = e.target.closest && e.target.closest('button'); b ? show(b) : hide(); });
    for (const ev of ['pointerdown', 'wheel', 'keydown']) addEventListener(ev, hide, { passive: true, capture: true }); addEventListener('resize', hide);
    addEventListener('keydown', e => { if (!news.hidden && ['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); shut(); } }, true);
  }
  return { link, check, hide, shut, tell, get open() { return news && !news.hidden; } };
})();
