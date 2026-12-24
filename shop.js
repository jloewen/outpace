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
  // One pull. rnd is there so it can be tested
  function pull(rnd = Math.random) {
    let r = rnd(); const T = Feats.TIERS; for (let k = T.length - 1; k >= 0; k--) { if (r < T[k].odds) { const L = Feats.SLOT[k]; let it = L[Math.floor(rnd() * L.length)]; if (Feats.mine(it.kind, it.what)) it = L[Math.floor(rnd() * L.length)]; return { tier: k, it, dup: Feats.mine(it.kind, it.what) }; } r -= T[k].odds; }
    return r < 0.16 ? { coins: r < 0.02 ? 200 : 50 } : {};
  }
  const portrait = (f, w) => Wear.icon(f.kind, Wear.KINDS[f.kind].findIndex((_, k) => String(Wear.keyOf(f.kind, k)) === String(f.what)), w);

  // ---------- the machine ----------
  // api: { S, save, sound: { tone, hiss }, calm: () => less motion wanted, wear: item => put it on }
  function slot(el, api) {
    const { S } = api; let busy = false, face = ['boot', 'star', 'coin'], won = null, word = '', last = null; const any = () => SYM[Math.floor(Math.random() * SYM.length)];
    function draw(focus) {
      const all = Feats.SLOT.flat(), have = all.filter(i => Feats.mine(i.kind, i.what)).length, dev = Feats.dev;
      el.innerHTML = `<div class="slot1"><div class="cab"><div class="purse">${img('coin')}<b>${dev ? 'Unlimited' : coins(S.coins)}</b></div><div class="reels">${face.map(f => `<div class="reel">${img(f)}</div>`).join('')}</div><button class="go" data-act="pull"${busy || (!dev && S.coins < COST) ? ' disabled' : ''}>Pull for ${COST}</button><p class="note" role="status">${!word && !dev && S.coins < COST ? 'You need ' + COST + ' coins. Finish levels to earn them: a better medal pays more, and so does a harder level.' : word || 'Three of a kind wins.'}</p></div>
<div class="won">${last ? `<img alt="" class="big" src="${portrait(last, S.wear)}"><b class="t${last.tier}">${last.name}</b><span>${Feats.TIERS[last.tier].name}</span><button data-act="wear">Wear it</button>` : '<span>What you win shows up here.</span>'}</div></div>
<h3>What can come up</h3><div class="odds">${Feats.TIERS.map((t, k) => { const L = Feats.SLOT[k], n = L.filter(i => Feats.mine(i.kind, i.what)).length; return `<div>${img(SYM[k])}<b class="t${k}">${t.name}</b><span>${+(t.odds * 100).toFixed(2)}% a pull</span><em>${n} of ${L.length}</em></div>`; }).join('')}<div>${img('coin')}<b>Coins</b><span>16% a pull</span><em>50 or 200</em></div></div><p class="note">You have ${have} of ${all.length} prizes. Win one you already have and you get some coins back instead. Coins come only from playing.</p>`; if (focus) el.querySelector(focus)?.focus({ preventScroll: true });
    }
    function spin() {
      if (busy || (!Feats.dev && S.coins < COST)) return; busy = true; word = ' '; const dev = Feats.dev, r = pull(); if (!dev) { S.coins -= COST; Feats.add('spins'); }
      // Settle up straight away, so closing the page mid-spin loses nothing. Dev mode is for looking: it keeps nothing
      let say = 'Nothing this time.', item = null; if (r.it) { item = { ...r.it, tier: r.tier, name: Wear.nameOf(r.it.kind, r.it.what) }; if (r.dup) { const b = Feats.TIERS[r.tier].back; if (!dev) S.coins += b; say = `${item.name} again. ${b} coins back.`; } else { if (!dev) Feats.won(r.it.kind, r.it.what); say = `You won: ${item.name}.`; } } else if (r.coins) { if (!dev) S.coins += r.coins; say = `${r.coins} coins.`; } api.save();
      let end = r.it ? [0, 1, 2].map(() => SYM[r.tier]) : r.coins ? ['coin', 'coin', 'coin'] : [any(), any(), any()]; if (!r.it && !r.coins && end[0] === end[1] && end[1] === end[2]) end[2] = SYM[(SYM.indexOf(end[2]) + 1) % SYM.length];
      const stops = api.calm() ? [60, 120, 180] : [650, 1050, end[0] === end[1] ? 1900 : 1450], t0 = performance.now(); draw(); { const b = el.querySelector('.purse b'); if (!dev && b) b.textContent = coins(S.coins - (r.dup ? Feats.TIERS[r.tier].back : r.coins || 0)); } let stopped = 0;
      const turn = () => { const t = performance.now() - t0, R = el.querySelectorAll('.reel'); while (stopped < 3 && t > stops[stopped]) { face[stopped] = end[stopped]; if (R[stopped]) R[stopped].innerHTML = img(end[stopped]); api.sound.tone(200 + stopped * 60, 140, 0.09, 0.2, 'square'); stopped++; }
        if (stopped < 3) { for (let k = stopped; k < 3; k++) if (R[k]) R[k].innerHTML = img(any()); return setTimeout(turn, 55); }
        busy = false; word = say; if (item) { last = item; const up = r.dup ? 1 : 2 + r.tier; for (let q = 0; q < up + 1; q++) api.sound.tone(440 * [1, 1.25, 1.5, 2, 2.5, 3, 4][q], 440 * [1, 1.25, 1.5, 2, 2.5, 3, 4][q], 0.28, 0.13, 'triangle', q * 0.08); } else if (r.coins) api.sound.tone(990, 1320, 0.2, 0.14, 'square'); draw('[data-act=pull]'); };
      turn();
    }
    el.onclick = e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a === 'pull') spin(); else if (a === 'wear' && last) { api.wear(last); word = 'You are wearing it.'; draw('[data-act=wear]'); } }; return () => { if (!busy) draw(); };
  }

  // ---------- goals ----------
  function goals(el, api) {
    let show = 'todo'; const TABS = [['todo', 'To do'], ['done', 'Done'], ['all', 'All']];
    function draw() {
      const { S } = api, L = Feats.LIST, done = L.filter(f => Feats.has(f.id)).length, list = L.filter(f => show === 'all' || Feats.has(f.id) === (show === 'done')).sort((a, b) => a.secret - b.secret);
      el.innerHTML = `<div class="tabs">${TABS.map(([k, n]) => `<button data-show="${k}" aria-pressed="${show === k}">${n} ${k === 'todo' ? L.length - done : k === 'done' ? done : L.length}</button>`).join('')}</div><div class="goals">${list.map(f => { const ok = Feats.has(f.id), hide = f.secret && !ok, n = Feats.count(f), T = Feats.total(f); return `<div class="${ok ? 'got' : ''}">${hide ? '<i>?</i>' : `<img alt="" src="${portrait(f, S.wear)}">`}<b>${hide ? '??????' : f.name}${f.rare ? '<small>Rare</small>' : ''}</b><span>${hide ? 'A secret. Nobody will tell you how.' : f.how}</span><em>${ok ? 'Unlocked: ' : 'Unlocks: '}${hide ? '??????' : Feats.prize(f)}</em>${!ok && !hide && T > 1 ? `<u><s style="width:${n / T * 100}%"></s></u><q>${coins(n)} / ${coins(T)}</q>` : ''}</div>`; }).join('') || '<p class="note">Nothing here yet.</p>'}</div>`; S.news = 0;
    }
    el.onclick = e => { const b = e.target.closest('[data-show]'); if (b) { show = b.dataset.show; draw(); el.querySelector(`[data-show=${show}]`).focus(); } }; return draw;
  }
  return { reward, pull, slot, goals, COST, PAY, coins };
})();
