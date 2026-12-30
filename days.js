// Three small tasks a day, the same three for everybody on the same date (what is still locked is swapped for the next one). They count what Feats counts anyway, from where it stood when the day began
const Days = (() => {
  // what is counted, how many, the words, coins, XP. The first is always about levels
  const FIRST = [['fin', 2, 'Finish 2 levels', 80, 50], ['fin', 3, 'Finish 3 levels', 100, 70], ['fin', 1, 'Finish a level', 60, 40]];
  const MORE = [['tk', 12, 'Land 12 tricks', 80, 40], ['rl', 10, 'Grind 10 rails', 70, 40], ['df', 12, 'Drift 12 times', 70, 40], ['km', 8, 'Run 8 km', 80, 40], ['wj', 20, 'Do 20 wall jumps', 80, 40], ['hp', 15, 'Fly through 15 hoops', 70, 40], ['pads', 10, 'Use 10 bounce pads', 60, 30], ['led', 12, 'Grab 12 ledges', 70, 40], ['sat', 3, 'Sit down on 3 seats', 50, 30], ['drink', 1, 'Order a drink at a Casino bar', 60, 30, 'slot']];
  let A = null, S = null, told = '', el = null, busy = false; const ALL = [...FIRST, ...MORE], id = q => q[0] + q[1], find = k => ALL.find(q => id(q) === k), num = k => +S.stat[k] || 0;
  const today = (n = new Date()) => `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
  function pick(d) { let s = 0; for (const c of d) s = Math.imul(s ^ c.charCodeAt(0), 0x5bd1e995) >>> 0; const r = n => { s = Math.imul(s ^ s >>> 13, 0x5bd1e995) + 0x6d2b79f5 >>> 0; return (s >>> 8) % n; }, l = [...MORE], o = [FIRST[r(FIRST.length)]]; while (o.length < 3) { const q = l.splice(r(l.length), 1)[0]; if (!q[5] || A.open(q[5])) o.push(q); } return o; }
  const done = k => { const q = find(k); return Math.min(q[1], Math.max(0, num(q[0]) - (S.day.from[q[0]] || 0))); };
  // A new day: what was finished yesterday and never collected is paid now
  function fresh() {
    const d = today(), o = S.day; if (o && o.d === d && Array.isArray(o.ids) && o.ids.length === 3 && o.ids.every(find) && o.from && typeof o.from === 'object' && o.got && typeof o.got === 'object') return; let late = 0;
    if (o && Array.isArray(o.ids) && o.from && o.got && !S.dev) for (const k of o.ids) if (find(k) && !o.got[k] && done(k) >= find(k)[1]) { late += find(k)[3]; S.coins += find(k)[3]; A.xp(find(k)[4]); }
    const l = pick(d); S.day = { d, ids: l.map(id), from: Object.fromEntries(l.map(q => [q[0], num(q[0])])), got: {} }; told = ''; A.save(); if (late) A.toast(`Yesterday's tasks paid ${late} coins`);
  }
  // Now and then while you play: say so once when one is finished
  let T = 0; function step(dt) { if ((T += dt) < 0.5) return; T = 0; fresh(); for (const k of S.day.ids) if (!S.day.got[k] && done(k) >= find(k)[1] && !told.includes(k + ',')) { told += k + ','; A.toast(`Daily task done: ${find(k)[2]}\nCollect it on the home page`); [0, 4, 7, 12].forEach((n, i) => A.tone(392 * 2 ** (n / 12), 392 * 2 ** (n / 12), 0.12, 0.08, 'square', i * 0.07)); } }
  // Things fly from one place to another in steps, one after the other, each a little higher in tone
  function fly(from, to, many, make, land, end) {
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); if (!A.moving() || !b.width) { land(1); return end(); } let got = 0;
    for (let k = 0; k < many; k++) setTimeout(() => {
      const c = make(k), w = c.className === 'fcoin' ? 10 : 9, x0 = a.left + a.width * Math.random() - w, y0 = a.top + a.height * Math.random() - w, x1 = b.left + b.width / 2 - w, y1 = b.top + b.height / 2 - w, mx = (x0 + x1) / 2 + (Math.random() - 0.5) * 220, my = (y0 + y1) / 2 + (Math.random() - 0.5) * 160; document.body.append(c);
      const at = u => { const e = u * u * (1.6 - 0.6 * u), p = (1 - e) ** 2, q = 2 * e * (1 - e), r = e * e; return `translate(${p * x0 + q * mx + r * x1}px,${p * y0 + q * my + r * y1}px) scale(${u < 0.12 ? 0.4 + u * 7 : 1.24 - 0.44 * u},${w > 9 ? Math.max(0.15, Math.abs(Math.cos(u * 9))) * (1.2 - 0.4 * u) : 1.1})`; };
      c.animate(Array.from({ length: 10 }, (_, i) => ({ transform: at(i / 9), easing: 'step-end' })), { duration: 660 }).onfinish = () => { c.remove(); land(++got / many); to.classList.remove('hit'); void to.offsetWidth; to.classList.add('hit'); const f = (w > 9 ? 1046 : 330) * 2 ** (got / many * 1.3); A.tone(f, f * 0.997, 0.12, 0.06, w > 9 ? 'sine' : 'square'); if (got === many) end(); };
    }, k * 62);
  }
  function collect(k, from) {
    if (S.day.got[k] || done(k) < find(k)[1] || busy) return; const q = find(k), was = S.coins, $ = i => document.getElementById(i); S.day.got[k] = 1; busy = true; let u = null; if (!S.dev) { S.coins += q[3]; Feats.add('coins', q[3]); u = A.xp(q[4]); } A.save();
    const purse = $('mCoinI').getBoundingClientRect().width ? $('mCoinI').parentNode : $('mLv'), num = $('mCoins'); let left = 2; const end = () => { if (--left) return; busy = false; A.rail(); if (u && u.up) { A.toast(`Level ${u.to.lv}\n${u.stars} new stars`); [0, 7, 12, 19, 24].forEach((n, i) => A.tone(196 * 2 ** (n / 12), 196 * 2 ** (n / 12), 0.25, 0.1, 'square', i * 0.07)); } draw(el); };
    draw(el); fly(from, purse, 12, () => { const c = document.createElement('img'); c.className = 'fcoin'; c.alt = ''; c.src = $('mCoinI').src; return c; }, v => { if (!S.dev && S.coins < 1e5) num.textContent = Shop.coins(Math.round(was + q[3] * v)); }, end);
    setTimeout(() => fly(from, $('mLv'), 8, n => { const c = document.createElement('u'); c.className = 'fxp'; c.style.setProperty('--c', ['var(--cyan)', 'var(--gold)', '#fff'][n % 3]); return c; }, () => {}, end), A.moving() ? 320 : 0);
  }
  function draw(e) {
    el = e; if (!el || !A) return; fresh(); const all = S.day.ids.every(k => S.day.got[k]); el.innerHTML = `<h3>Daily tasks</h3><div class="days">${S.day.ids.map(k => { const q = find(k), n = done(k), got = S.day.got[k], full = n >= q[1]; return `<div class="${got ? 'got' : full ? 'full' : ''}"><b>${q[2]}</b><u><s style="width:${(got ? 1 : n / q[1]) * 100}%"></s></u><span>${got ? 'Collected' : `${Math.floor(n)} of ${q[1]}`}</span>${full && !got ? `<button class="go" data-day="${k}">Collect</button>` : `<em>${got ? '' : `${q[3]} coins, ${q[4]} XP`}</em>`}</div>`; }).join('')}</div>${all ? '<p class="note">New ones tomorrow.</p>' : ''}`;
    el.onclick = v => { const b = v.target.closest('[data-day]'); if (b) { const r = b.getBoundingClientRect(); return collect(b.dataset.day, { getBoundingClientRect: () => r }); } if (!busy) A.goals(); }; el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Daily tasks. Opens your goals'); el.onkeydown = v => { if (v.target === el && (v.code === 'Enter' || v.code === 'Space')) { v.preventDefault(); A.goals(); } };
  }
  return { link: (s, a) => { S = s; A = a; fresh(); }, step, draw, collect, pick, done, today, find, ALL, get busy() { return busy; } };
})();
