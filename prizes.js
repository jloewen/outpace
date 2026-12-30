// The Goals page and the trophy room. What the goals are is in feats.js; here is only how they look, and the moment you open one you have met
const Prizes = (() => {
  const GROUPS = [['Levels', /^(first|levels|all$|build|replay|photo|rival)|:all$/], ['Medals', /^(silver|gold|prism)|:gold$/], ['Clean runs', /^(clean|nodash|cl\d|ledges|perfect|pd)/], ['Speed and flow', /^(combo|flow|sonic|hyper|warp|km|marathon)/], ['Moves', /^(kicks|wj|rings|hoops|pads|pb|lights|rails|tricks|drifts|ceils|crash|falls)/], ['Sandbox and Casino', /^(zones|high|deep|jobs|coins|spins|kit)/]];
  const groupOf = f => f.secret ? 'Secrets' : (GROUPS.find(g => g[1].test(f.id)) || GROUPS[0])[0], n0 = v => Math.round(v).toLocaleString('en');
  // A cup drawn in squares: 1 main color, 2 shade, 3 light, 4 the stand
  const CUP = ['...333111112...', '111133111121111', '1..133111121..1', '1..133111121..1', '1..133111121..1', '.1113311112111.', '...133111121...', '....3311112....', '.....31112.....', '......312......', '.......1.......', '......312......', '....4444444....', '...444444444...'];
  const cup = (t = '', k = '') => `<svg class="pcup ${t} ${k}" viewBox="0 0 15 14" aria-hidden="true">${[1, 2, 3, 4].map(c => `<path class="c${c}" d="${CUP.map((r, y) => [...r].map((q, x) => +q === c ? `M${x} ${y}h1v1h-1z` : '').join('')).join('')}"/>`).join('')}</svg>`;
  const ring = (v, big, small) => Px.ring(v, big, small), q8 = s => String(s).replace(/[&<>"|]/g, c => c === '|' ? '/' : '&#' + c.charCodeAt(0) + ';');

  // ---------- goals ----------
  function goals(el, api) {
    let show = 'All', left = false; const { S } = api;
    const frac = f => Math.min(1, Feats.count(f) / Feats.total(f)), pic = f => `<img alt="" loading="lazy" src="${Shop.portrait(f, S.wear)}">`;
    // One goal: a small square with its prize. What it wants shows in the window next to it
    function card(f) {
      const ok = Feats.has(f.id), hide = f.secret && !ok, T = Feats.total(f), n = Math.min(T, Feats.count(f)), k = f.rare ? ' rare' : f.secret ? ' secret' : '', say = hide ? 'Secret goal|Nobody knows what it wants.' : [f.name, f.how, (ok ? on(f) ? 'You are wearing it: ' : 'Click to wear it: ' : 'Prize: ') + Feats.prize(f), T > 1 && !ok ? n / T : '', T > 1 && !ok ? n0(n) + ' / ' + n0(T) : ''].map(q8).join('|');
      return `<button class="pg${ok ? ' got' : ''}${ok && on(f) ? ' worn' : ''}${k}" ${ok ? `data-wear="${f.id}"` : 'data-look'} data-hov="${say}" aria-label="${q8(hide ? 'Secret goal' : f.name + '. ' + f.how + (ok ? '. Done' : ''))}">${hide ? '<i>?</i>' : pic(f)}${ok ? '<u class="ptick"></u>' : !hide && T > 1 ? `<u class="pseg">${Array.from({ length: 6 }, (_, i) => `<s${n / T * 6 > i + 0.01 ? ' class="on"' : ''}></s>`).join('')}</u>` : ''}</button>`;
    }
    const on = f => String(S.wear[f.kind]) === String(f.what);
    function draw() {
      const L = Feats.LIST, fresh = (S.fresh || []).map(id => L.find(f => f.id === id)).filter(f => f && Feats.has(f.id)), done = L.filter(f => Feats.has(f.id)), by = {}; for (const f of L) (by[groupOf(f)] = by[groupOf(f)] || []).push(f);
      const names = [...GROUPS.map(g => g[0]), 'Secrets'].filter(k => by[k]); if (show !== 'All' && !by[show]) show = 'All'; const near = L.filter(f => !f.secret && !Feats.has(f.id) && frac(f) > 0).sort((a, b) => frac(b) - frac(a)).slice(0, 3);
      const sort = l => l.filter(f => !left || !Feats.has(f.id)).sort((a, b) => Feats.has(a.id) - Feats.has(b.id) || a.secret - b.secret || frac(b) - frac(a));
      el.innerHTML = `<div class="phero">${ring(done.length / L.length, done.length, 'of ' + L.length + ' goals')}<div class="pside">${near.length ? `<h3>Nearly there</h3>${near.map(f => `<div class="pnear">${pic(f)}<p><b>${f.name}</b><span>${f.how}</span></p><div class="pbar"><s style="width:${frac(f) * 100}%"></s><q>${n0(Feats.count(f))} / ${n0(Feats.total(f))}</q></div></div>`).join('')}` : `<h3>${done.length === L.length ? 'Every goal is met' : 'Goals'}</h3><p class="note">Each goal gives you something new to wear.</p>`}</div></div>
${fresh.length ? `<div class="pfresh"><h3>New: open ${fresh.length > 1 ? 'your prizes' : 'your prize'}</h3><div class="pgifts">${fresh.slice(0, 12).map(f => `<button class="pgift${f.rare ? ' rare' : ''}" data-open="${f.id}" aria-label="Open the prize for ${f.name}"><i></i><b>${f.name}</b><span>Open</span></button>`).join('')}</div>${fresh.length > 1 ? '<button data-openall>Open all</button>' : ''}</div>` : ''}
<div class="tabs ptabs">${['All', ...names].map(k => { const l = k === 'All' ? L : by[k]; return `<button data-show="${k}" aria-pressed="${show === k}">${k} <small>${l.filter(f => Feats.has(f.id)).length}/${l.length}</small></button>`; }).join('')}<button data-left aria-pressed="${left}">Only what is left</button></div>
${(show === 'All' ? names : [show]).map(k => { const l = sort(by[k]), d = by[k].filter(f => Feats.has(f.id)).length; return l.length ? `<h3 class="phead">${k}<u><s style="width:${d / by[k].length * 100}%"></s></u><small>${d} of ${by[k].length}</small></h3><div class="pgrid">${l.map(card).join('')}</div>` : show === k ? '<p class="note">All of these are done.</p>' : ''; }).join('')}`; S.news = 0;
    }
    // Opening one: the wrapping bursts into squares and the prize stands there
    function burst(b, f, wait = 0) {
      setTimeout(() => {
        if (!b.isConnected) return; b.disabled = true; b.classList.add('open'); b.innerHTML = `${pic(f)}<b>${Feats.prize(f)}</b><span>${f.name}</span>${api.calm() ? '' : Array.from({ length: 16 }, (_, i) => `<u style="--a:${i * 22.5 + (i % 2) * 9}deg;--d:${70 + i * 37 % 60}px;--c:${['#ffd23f', '#ff6f57', '#6fe0ff', '#7fe0a0'][i % 4]}"></u>`).join('')}`;
        (f.rare ? [1, 1.25, 1.5, 2, 2.5] : [1, 1.25, 1.5]).forEach((k, i) => api.sound.tone(523 * k, 523 * k, 0.3, 0.1, 'triangle', i * 0.07));
      }, wait);
    }
    const opened = ids => { S.fresh = (S.fresh || []).filter(id => !ids.includes(id)); api.save(); };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset, find = id => Feats.LIST.find(f => f.id === id);
      if (d.show) { show = d.show; draw(); return void el.querySelector(`[data-show="${show}"]`).focus({ preventScroll: true }); } if (d.left !== undefined) { left = !left; draw(); return void el.querySelector('[data-left]').focus({ preventScroll: true }); }
      if (d.look !== undefined) return void Hover.show(b); if (d.open) { const f = find(d.open); opened([d.open]); if (!api.calm()) Unbox.open(Shop.portrait(f, S.wear), Feats.prize(f), f.name, !!f.rare, k => k < 0 ? (api.sound.tone(90, 40, 0.35, 0.22, 'square'), api.sound.hiss && api.sound.hiss(5200, 500, 0.35, 0.1)) : k % 2 && api.sound.tone(150 + k * 22, 120, 0.05, 0.07, 'square'), () => { if (b.isConnected) (el.querySelector('.pgift[data-open]:not(.open)') || el.querySelector('.ptabs button')).focus({ preventScroll: true }); }); return burst(b, f, 0); } if (d.openall !== undefined) { const l = [...el.querySelectorAll('.pgift[data-open]:not(.open)')]; opened(S.fresh.slice()); l.forEach((q, i) => burst(q, find(q.dataset.open), i * 160)); b.remove(); return; }
      if (d.wear) { const f = find(d.wear); if (!on(f)) { api.wear(f); el.querySelectorAll('[data-wear]').forEach(q => { const w = on(find(q.dataset.wear)), h = q.dataset.hov.split('|'); q.classList.toggle('worn', w); h[2] = (w ? 'You are wearing it: ' : 'Click to wear it: ') + Feats.prize(find(q.dataset.wear)); q.dataset.hov = h.join('|'); }); Hover.hide(); Hover.show(b); } }
    };
    return draw;
  }

  // ---------- the trophy room ----------
  function trophies(el, api) {
    const { S } = api, M = ['Prism', 'Gold', 'Silver', 'Bronze'];
    return () => {
      const got = Object.fromEntries(M.map(m => [m, 0])), all = Levels.CATS.flatMap(c => c.levels()); let stars = 0; const won = d => { const b = api.bestOf(d), m = b && d.par && api.medal(d, b.t); return m ? M.indexOf(m[0]) : b ? 4 : 9; };
      for (const d of all) { const w = won(d); if (w < 4) got[M[w]]++; stars += [1, 2, 4].filter(k => (S.stars && S.stars[d.id] || 0) & k).length; }
      // One cup for each group of levels. It is as good as your worst medal in there
      const cups = Levels.CATS.map(c => { const l = c.levels(), w = l.map(won), worst = Math.max(...w), done = w.filter(v => v < 9).length, t = worst < 4 ? M[worst] : '', next = t === 'Prism' ? -1 : t ? M.indexOf(t) - 1 : 3, have = next < 0 ? l.length : w.filter(v => v <= next).length; return `<div class="${t || 'none'}">${cup(t || 'none')}<b>${c[1]}</b><span>${t ? t + ' cup' : done + ' of ' + l.length + ' finished'}</span><div class="pbar"><s style="width:${have / l.length * 100}%"></s><q>${next < 0 ? 'Complete' : `${M[next]} ${have} / ${l.length}`}</q></div></div>`; }).join('');
      const rare = [4, 3, 2].flatMap(k => Feats.SLOT[k].filter(i => Feats.mine(i.kind, i.what)).map(i => ({ ...i, k, name: Wear.nameOf(i.kind, i.what), why: Feats.TIERS[k].name }))), hard = Feats.LIST.filter(f => (f.rare || f.secret) && Feats.has(f.id)).map(f => ({ ...f, k: 5, why: Wear.nameOf(f.kind, f.what) })), st = S.stat && typeof S.stat === 'object' ? S.stat : {}, J = S.jobs || {};
      const shelf = (l, total, none) => `<div class="pcase">${l.map(i => `<div class="t${i.k}"><img alt="" loading="lazy" src="${Shop.portrait(i, S.wear)}"><b>${i.name}</b><span>${i.why}</span></div>`).join('')}${Array.from({ length: Math.max(0, Math.min(total - l.length, l.length ? 6 - l.length % 6 : 6)) }, () => '<div class="empty"><i></i></div>').join('')}</div>${l.length ? '' : `<p class="note">${none}</p>`}`;
      const rec = [['Coins earned', n0(st.coins || 0)], ['Distance', n0(st.km || 0) + ' km'], ['Perfect dashes', n0(st.pd || 0)], ['Tricks landed', n0(st.tk || 0)], ['Secret places', (S.spots || []).length], ['Endless run', (S.endless || 0) + ' gates'], ['High jump', n0(J.jump || 0) + ' m'], ['Goals', Feats.LIST.filter(f => Feats.has(f.id)).length + ' of ' + Feats.LIST.length]], slot = [4, 3, 2].reduce((n, k) => n + Feats.SLOT[k].length, 0), tough = Feats.LIST.filter(f => f.rare || f.secret).length;
      el.innerHTML = `<div class="row"><button class="go" data-room>Go to your trophy room</button></div><div class="pmedals">${[...M].map(m => `<div class="${m}">${cup(m)}<b>${got[m]}</b><span>${m}</span></div>`).join('')}<div class="Stars"><i class="pstar">${api.star}</i><b>${stars}</b><span>of ${all.length * 3} stars</span></div></div>
<h3>Cups</h3><p class="note">Win a medal in every level of a group for its cup. Your lowest medal there decides the color.</p><div class="pcups">${cups}</div>
<h3>Rare finds <small>${rare.length} of ${slot}</small></h3>${shelf(rare, slot, 'Rare, epic and legendary prizes from the Casino stand here.')}
<h3>Hard goals <small>${hard.length} of ${tough}</small></h3>${shelf(hard, tough, 'Goals marked rare, and the secret ones, stand here once you have met them.')}
<h3>Records</h3><div class="prec">${rec.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>
<h3>Named combos <small>${(S.rows || []).length} of ${Titles.ROWN.length}</small></h3>${(S.rows || []).length ? `<p class="rows">${S.rows.map(r => `<span>${r}</span>`).join('')}</p>` : '<p class="note">Some moves in a row have a name. Find them by trying things.</p>'}`;
    };
  }
  return { goals, trophies, cup, groupOf };
})();
