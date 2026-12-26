// Coins, the slot machine and the goals page. Coins only ever come from playing levels; there is nothing to buy with real money.
const Shop = (() => {
  const COST = 50, PAY = [40, 60, 90, 150, 300], HARDER = [1, 1, 1.5, 2]; // what a level pays in all once you hold: a finish, bronze, silver, gold, prism
  // Pixel pictures for the reels, one letter a dot
  const INK = { k: '#161c3a', w: '#fff', y: '#ffd23f', o: '#ff8a2a', r: '#ff5a5a', b: '#5fb4ff', c: '#6fe0ff', p: '#c77bff', g: '#9aa3b8', n: '#8a5a34', d: '#e09a1a' };
  const ART = { coin: '..yyyyyy..|.yywwwyyy.|yywyyyydyy|yywyyyydyy|yywyyyydyy|yywyyyydyy|yywyyyydyy|yyyyyyydyy|.yydddddy.|..yyyyyy..', boot: '..nnnn....|..nnnn....|..nnnn....|..nnnn....|..nnnnn...|..nnnnnnn.|..nnnnnnnn|.nnnnnnnnn|wwwwwwwwww|gggggggggg', bolt: '.....cccc.|....cccc..|...cccc...|..cccc....|.cccccccc.|....cccc..|...cccc...|..cccc....|..ccc.....|..c.......', star: '....yy....|....yy....|...yyyy...|yyyyyyyyyy|.yywyywyy.|..ywyywy..|..yyyyyy..|.yyyyyyyy.|.yyy..yyy.|.y......y.', gem: '..pppppp..|.ppwwpppp.|ppwppppppp|pppppppppp|.pppppppp.|..pppppp..|..pppppp..|...pppp...|....pp....|....pp....', crown: 'y...yy...y|yy..yy..yy|yyyyyyyyyy|yyyyyyyyyy|yryybbyyry|yryybbyyry|yyyyyyyyyy|yyyyyyyyyy|dddddddddd|..........' };
  const SYM = ['boot', 'bolt', 'star', 'gem', 'crown', 'coin'], pic = {}; for (const k in ART) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 10; ART[k].split('|').forEach((l, y) => [...l].forEach((q, x) => { if (INK[q]) { g.fillStyle = INK[q]; g.fillRect(x, y, 1, 1); } })); pic[k] = c.toDataURL(); }
  const img = k => `<img alt="${k}" src="${pic[k]}">`, coins = n => n.toLocaleString('en');
  // What finishing a level pays: the step up from the best you've been paid for, and a little for doing it again
  function reward(S, d, rank) { if (d.mine) return 0; const k = HARDER[Levels.grade(d)], was = S.paid[d.id], due = PAY[rank] - (was === undefined ? 0 : PAY[was]), n = Math.round((due > 0 ? due * k : 0) + (was === undefined ? 0 : 5 + rank * 5)); if (was === undefined || rank > was) S.paid[d.id] = rank; S.coins += n; Feats.add('coins', n); return n; }
  // A bet on your own time. Gold or slower loses it. Faster gives it back, and up to four times as much more the faster you are. Only what is faster than your last winning bet here pays, so easy runs cannot be repeated for money
  const oddsAt = (d, t) => { const gold = d.par * 1.25; return t >= gold ? 0 : Math.min(4, 2 * (gold - t) / (gold - d.par)); };
  function settleBet(S, d, stake, t) { S.betBest = S.betBest || {}; const k = oddsAt(d, t), was = S.betBest[d.id] ? oddsAt(d, S.betBest[d.id]) : 0; if (!k) return 0; const back = stake + Math.max(0, Math.round(stake * (k - was))); if (k > was) S.betBest[d.id] = t; S.coins += back; return back; }
  // One pull. rnd is there so it can be tested
  const usual = () => [...Feats.TIERS.map(t => +(t.odds * 100).toFixed(2)), 16], oddsOf = S => Feats.dev && S.odds || usual(); // percent a pull, coins last. Dev mode can set its own
  const custom = S => Feats.dev && S.odds || null, chance = o => { let r = Math.random() * 100; for (let k = 0; k < 6; k++) { if (r < o[k]) return k; r -= o[k]; } return -1; }; // chance: which of the six came up, -1 for nothing. The other games use it when the odds are set by hand
  function pull(rnd = Math.random, odds = usual()) {
    let r = rnd(); const T = Feats.TIERS; for (let k = T.length - 1; k >= 0; k--) { const o = odds[k] / 100; if (r < o) { const L = Feats.SLOT[k]; let it = L[Math.floor(rnd() * L.length)]; if (Feats.mine(it.kind, it.what)) it = L[Math.floor(rnd() * L.length)]; return { tier: k, it, dup: Feats.mine(it.kind, it.what) }; } r -= o; }
    const c = odds[5] / 100; return r < c ? { coins: r < c / 8 ? 200 : 50 } : {};
  }
  const portrait = (f, w) => Wear.icon(f.kind, Wear.KINDS[f.kind].findIndex((_, k) => String(Wear.keyOf(f.kind, k)) === String(f.what)), w);

  // Any prize of one tier, with a second go at finding one you haven't got
  function draw(tier) { const L = Feats.SLOT[tier], one = () => L[Math.floor(Math.random() * L.length)]; let it = one(); if (Feats.mine(it.kind, it.what)) it = one(); return { tier, it, dup: Feats.mine(it.kind, it.what) }; }
  // Pay, and take what came up, all at once. Dev mode is for looking: it keeps nothing
  function award(S, cost, r) {
    const dev = Feats.dev; let item = null, back = 0; if (!dev) S.coins -= cost;
    if (r.it) { item = { ...r.it, tier: r.tier, name: Wear.nameOf(r.it.kind, r.it.what) }; if (r.dup) { back = Feats.TIERS[r.tier].back; if (!dev) S.coins += back; } else if (!dev) Feats.won(r.it.kind, r.it.what); } else if (r.coins && !dev) S.coins += r.coins;
    return { item, dup: !!r.dup, back, coins: r.coins || 0 };
  }
  // One pull. end = what the three wheels must show
  function settle(S, r = pull(Math.random, oddsOf(S))) {
    const any = () => SYM[Math.floor(Math.random() * SYM.length)], got = award(S, COST, r); if (!Feats.dev) Feats.add('spins');
    const end = r.it ? [0, 1, 2].map(() => SYM[r.tier]) : r.coins ? ['coin', 'coin', 'coin'] : [any(), any(), any()]; if (!r.it && !r.coins && end[0] === end[1] && end[1] === end[2]) end[2] = SYM[(SYM.indexOf(end[2]) + 1) % SYM.length];
    return { ...got, end };
  }
  // The page about it: your coins, what can come up and how often, and the way in. The machine itself stands in the Casino (casino.js)
  function slot(el, api) {
    const { S } = api; if (S.odds && !S.oddsWant) delete S.odds; const draw = () => { const od = oddsOf(S), all = Feats.SLOT.flat(), have = all.filter(i => Feats.mine(i.kind, i.what)).length;
      el.innerHTML = `<div class="cab"><div class="purse">${img('coin')}<b>${Feats.dev ? 'Unlimited' : coins(S.coins)}</b></div><button class="go" data-level="casino">Go to the Casino</button><p class="note">A pull costs ${COST} coins, and three of a kind wins. A triple pull costs ${COST * 3} and all three rows can win. Finish levels to earn more: a better medal pays more, and so does a harder level.</p></div>
<h3>The other games</h3><div class="odds">${Object.values(Arcade.GAMES).map((g, k) => `<div>${img(['star', 'coin', 'gem'][k])}<b>${g.name[0] + g.name.slice(1).toLowerCase()}</b><span>${g.cost} coins. ${['24 equal slices', 'Best at the edges', 'Pick one'][k]}</span></div>`).join('')}</div>
<h3>What a pull can bring</h3><div class="odds">${Feats.TIERS.map((t, k) => { const L = Feats.SLOT[k], n = L.filter(i => Feats.mine(i.kind, i.what)).length; return `<div>${img(SYM[k])}<b class="t${k}">${t.name}</b><span>${od[k]}% a pull</span><em>${n} of ${L.length}</em></div>`; }).join('')}<div>${img('coin')}<b>Coins</b><span>${od[5]}% a pull</span><em>50 or 200</em></div></div><p class="note">You have ${have} of ${all.length} prizes. Win one you already have and you get some coins back instead. Coins come only from playing.</p>` + (Feats.dev ? `<h3>Dev mode odds</h3><p class="note">For all four games. The prize wheel is painted again to match, in 24 slices.</p><div class="tune">${od.map((v, k) => `<div class="set"><label for="od${k}">${k < 5 ? Feats.TIERS[k].name : 'Coins'}</label><input type="range" id="od${k}" data-odds="${k}" min="0" max="100" step="0.05" value="${v}" style="--f:${v}%"><output>${v}%</output></div>`).join('')}</div><p class="note" id="odNone">${none(od)}</p><button data-odds-reset>Usual odds</button>` : ''); };
    // Turning one up past what is left takes it from the others, in proportion, so what you read is always the true chance. S.oddsWant is what each was set to, so they get it back when you turn that one down
    const none = o => `No win ${Math.max(0, 100 - o.reduce((a, b) => a + b, 0)).toFixed(2)}%`;
    el.oninput = e => { const k = e.target.dataset.odds; if (k === undefined) return; const from = S.oddsWant = S.oddsWant || usual(), v = from[k] = +e.target.value, rest = from.reduce((a, b, i) => i === +k ? a : a + b, 0), f = rest > 100 - v ? (100 - v) / rest : 1; S.odds = from.map((b, i) => i === +k ? v : Math.floor(b * f * 100 + 1e-6) / 100); S.odds.forEach((b, i) => { const r = document.getElementById('od' + i); if (i !== +k) r.value = b; r.style.setProperty('--f', b + '%'); r.nextSibling.textContent = b + '%'; }); document.getElementById('odNone').textContent = none(S.odds); };
    el.onchange = () => { api.save(); const y = el.parentNode.scrollTop, id = document.activeElement?.id; draw(); el.parentNode.scrollTop = y; if (id) document.getElementById(id)?.focus({ preventScroll: true }); };
    el.onclick = e => { if (e.target.closest('[data-odds-reset]')) { delete S.odds; delete S.oddsWant; api.save(); draw(); return; } if (e.target.closest('[data-level]')) api.go(); }; return draw;
  }

  // ---------- goals ----------
  function goals(el, api) {
    let show = 'todo'; const TABS = [['todo', 'To do'], ['done', 'Done'], ['all', 'All']];
    function draw() {
      const { S } = api, L = Feats.LIST, done = L.filter(f => Feats.has(f.id)).length, list = L.filter(f => show === 'all' || Feats.has(f.id) === (show === 'done')).sort((a, b) => a.secret - b.secret);
      el.innerHTML = `<div class="tabs">${TABS.map(([k, n]) => `<button data-show="${k}" aria-pressed="${show === k}">${n} ${k === 'todo' ? L.length - done : k === 'done' ? done : L.length}</button>`).join('')}</div><div class="goals">${list.map(f => { const ok = Feats.has(f.id), hide = f.secret && !ok, n = Feats.count(f), T = Feats.total(f); return `<div class="${ok ? 'got' : ''}">${hide ? '<i>?</i>' : `<img alt="" src="${portrait(f, S.wear)}">`}<b>${hide ? '??????' : f.name}${f.rare ? '<small>Rare</small>' : ''}</b><span>${hide ? 'A secret goal' : f.how}</span><em>${ok ? 'Unlocked: ' : 'Unlocks: '}${hide ? '??????' : Feats.prize(f)}</em>${!ok && !hide && T > 1 ? `<u><s style="width:${n / T * 100}%"></s></u><q>${coins(n)} / ${coins(T)}</q>` : ''}</div>`; }).join('') || '<p class="note">Nothing here yet.</p>'}</div>`; S.news = 0;
    }
    el.onclick = e => { const b = e.target.closest('[data-show]'); if (b) { show = b.dataset.show; draw(); el.querySelector(`[data-show=${show}]`).focus(); } }; return draw;
  }
  return { reward, custom, chance, oddsAt, settleBet, pull, settle, award, draw, slot, goals, portrait, pic, ART, INK, SYM, COST, PAY, coins };
})();
