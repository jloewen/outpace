// Titles to wear under your name, and tips picked from how you play
const Titles = (() => {
  const n = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0), num = v => Number(v).toLocaleString('en');
  const G = { done: ['Finish {} levels', S => Object.keys(S.best || {}).length], level: ['Reach level {}', S => Rank.at(S.xp).lv], find: ['Find {} hidden things', S => Object.keys(S.finds || {}).length], star: ['Meet {} challenges in levels', S => Object.values(S.stars || {}).reduce((q, v) => q + [1, 2, 4].filter(k => v & k).length, 0)], coin: ['Hold {} coins at once', S => S.coins || 0], fall: ['Fall {} times', S => n(S.me && S.me.fall)], crash: ['Crash {} times', S => (S.me && S.me.n && S.me.n.crash) || 0], area: ['Find {} areas', S => (S.found || []).length], spot: ['Find {} secret places', S => (S.spots || []).length], gate: ['Reach gate {} in an endless run', S => S.endless || 0], hour: ['Play for {} minutes', S => ((S.me && S.me.sec) || 0) / 60 | 0], room: ['Own {} rooms', S => (S.home && S.home.slots ? S.home.slots.filter(Boolean).length : 0)], quit: ['Restart {} runs', S => (S.me && S.me.n && S.me.n.quit) || 0], rare: ['Catch {} rare events', S => n(S.rareGot)], top: ['Reach {} m/s', S => (S.me && S.me.top) || 0] };
  // words, and what opens it: nothing at all, or a goal and how much of it
  const L = `Roadkill|No Brakes|Feral|Skinwalker|Tailgater
Redline@top 60|Road Rash@top 80|Whiplash@top 100|Bone Blur@top 120|Sound Eater@top 140|Exit Wound@top 170|Nothing Behind Me@top 200
Fresh Meat@done 1|Fence Hopper@done 5|Hit and Run@done 10|Black Ice@done 20|Highway Ghost@done 40|Last Seen Northbound@done 60|Past the Last Exit@done 96
Gutter Angel@fall 25|Concrete Kisser@fall 100|Terminal@fall 300|Windshield@crash 10|Total Loss@crash 60
Stray@level 3|Deer Eyes@level 6|Long Legs@level 10|Rabid@level 15|Wendigo@level 20|Too Many Joints@level 27|Chupacabra@level 34|Unclassified@level 42|Walks Upright@level 52|Thing on the Overpass@level 65|Not a Person@level 80
Tooth Collector@find 5|Hears It Breathing@find 25|Something Followed Me@find 60|Seen All of It@find 96
Blood Money@coin 1000|Kingpin@coin 10000|All Night@gate 10|Won't Stop@gate 25|Storm Bait@rare 5|Trespasser@area 40|Wall Crawler@spot 8|No Sleep@hour 120|Lives in the Vents@room 6|Pulse Over 200@star 60|One More@quit 50`.split(/[\n|]/).map(t => { const [name, how = ''] = t.split('@'), [k, v] = how.split(' '); return { name, how: k ? [k, +v] : null }; });
  const have = (S, t) => !t.how || S.dev || (S.titles || []).includes(t.name) || G[t.how[0]][1](S) >= t.how[1], says = t => G[t.how[0]][0].replace('{}', num(t.how[1]));
  // Anything earned stays earned, even after the coins are spent. Gives back what is new since last time
  function check(S) { S.titles = Array.isArray(S.titles) ? S.titles.filter(n => L.some(t => t.name === n)) : []; if (S.dev) return []; const l = L.filter(t => t.how && !S.titles.includes(t.name) && have(S, t)); for (const t of l) S.titles.push(t.name); return l; }
  const now = S => { const t = L.find(q => q.name === S.title); return t && have(S, t) ? t.name : ''; }, who = S => String(S.nick || '').slice(0, 18) || 'Runner';
  const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), FX = { '': ['Plain', 0], gold: ['Gold', 2], rainbow: ['Every color', 3], blood: ['Bleeding', 5], deep: ['Under water', 7], flicker: ['Dying bulb', 9], crawl: ['Crawling', 12], rot: ['Going bad', 15], heart: ['Beating', 18], static: ['Bad signal', 22], melt: ['Melting', 26], void: ['Being swallowed', 30], eyes: ['It has eyes', 36], tongue: ['Speaking in tongues', 44] }, may = (S, k) => FX[k] && (S.dev || Rank.at(S.xp).lv >= FX[k][1]), fx = S => S.titleFx && may(S, S.titleFx) ? S.titleFx : '';
  const dress = (t, k) => k ? `<span class="tf tf-${k}" aria-label="${esc(t)}">${[...t].map((c, i) => `<i aria-hidden="true" style="--i:${i}">${c === ' ' ? '&nbsp;' : k === 'eyes' && /[oeOE]/.test(c) ? '<u></u>' : esc(c)}</i>`).join('')}</span>` : `<span>${esc(t)}</span>`;
  const plate = S => `<b>${esc(who(S))}</b>${now(S) ? dress(now(S), fx(S)) : ''}`;
  const NICKS = 'Vex|Rook|Splinter|Nails|Static|Hex|Grim|Rust|Jackal|Razor|Null|Crow|Knuckle|Ash|Wreck|Fang|Diesel|Gutter|Moth|Viper'.split('|');
  function page(el, S, save) {
    const some = (h, l) => `<h3>${h} <small>${l.filter(t => have(S, t)).length} of ${l.length}</small></h3><div class="ttl">${l.map(t => { const ok = have(S, t); return `<button data-title="${esc(t.name)}" aria-pressed="${now(S) === t.name}"${ok ? '' : ' disabled'}>${esc(t.name)}${ok ? '' : `<small>${says(t)}</small>`}</button>`; }).join('')}</div>`;
    el.innerHTML = `<div class="who big">${plate(S)}</div><div class="row first"><label class="pick">Name <input type="text" id="n-name" maxlength="18" value="${esc(S.nick || '')}" placeholder="Runner"></label><button data-nick>Name me</button><button data-title="">No title</button><button data-any>Pick one for me</button></div>${`<h3>How it looks <small>Player level opens more</small></h3><div class="ttl fxs">${Object.entries(FX).map(([k, [name, lv]]) => `<button data-fx="${k}" aria-pressed="${fx(S) === k}"${may(S, k) && now(S) ? '' : ' disabled'}>${dress(name, k)}${may(S, k) ? '' : `<small>Level ${lv}</small>`}</button>`).join('')}</div>`}${some('Titles', L)}`;
    { const big = el.firstChild; Over(el, '[data-title],[data-fx]', d => { const t = d.title !== undefined ? d.title : now(S), f = d.fx !== undefined ? d.fx : fx(S); big.innerHTML = `<b>${esc(who(S))}</b>${t ? dress(t, f) : ''}`; }, () => { big.innerHTML = plate(S); }); }
    // Nothing is built again on a click: what is chosen is marked, and all of it stays where it is
    const mark = () => { const t = now(S), f = fx(S), big = plate(S), w = el.querySelector('.who'); if (w.innerHTML !== big) w.innerHTML = big; for (const b of el.querySelectorAll('.ttl [data-title]')) b.setAttribute('aria-pressed', b.dataset.title === t); for (const b of el.querySelectorAll('[data-fx]')) { b.setAttribute('aria-pressed', b.dataset.fx === f); b.disabled = !t || !may(S, b.dataset.fx); } };
    el.onclick = e => { const b = e.target.closest('button'), d = b && b.dataset; if (!b) return; if (d.nick !== undefined) { const l = NICKS.filter(q => q !== S.nick); S.nick = el.querySelector('#n-name').value = l[Math.random() * l.length | 0]; } else if (d.fx !== undefined) S.titleFx = d.fx; else if (d.any !== undefined) { const l = L.filter(t => have(S, t) && t.name !== S.title); S.title = l[Math.random() * l.length | 0].name; } else if (d.title !== undefined) S.title = d.title; else return; save(); mark(); };
    el.oninput = e => { if (e.target.id !== 'n-name') return; S.nick = e.target.value.replace(/\s+/g, ' ').trim().slice(0, 18); el.querySelector('.who').innerHTML = plate(S); save(); };
  }

  // ---------- moves in a row that have a name of their own ----------
  // The moves as the combo counts them, last one last. The longest that fits wins
  const ROWS = Object.fromEntries(`wall walljump wall=Ricochet|walljump walljump walljump=Pinball|perfectwall perfectwall=Skull Rattle|perfectdash hoop=Needle|perfectdash hoop hoop=Double Needle|perfectdash perfectwall=Drywall|perfectland perfectdash=Afterburn|slide perfectdash=Gravel Teeth|slide launch=Off the Bridge|launch perfectland=Crater|launch hoop=Shot Clean Through|launch hoop perfectland=Rifled|grind trick=Sparks|grind walljump=Third Rail|grind perfectdash=Runaway|grind hoop=Subway Bullet|trick trick=Broken Neck|trick perfectland=Stuck It|trick hoop=Knife Trick|ceil perfectdash=Bat Out|ceil walljump=Drop Dead|drift perfectdash=Tire Smoke|drift launch=Rollover|perfectledge perfectdash=Fingernails|perfectledge walljump=Rooftop Rat|perfectpad perfectpad=Kangaroo|perfectpad hoop=Cannon|perfectpad trick=Ragdoll|wall perfectwall hoop=Side Mirror|boost launch=Ignition|boost perfectdash=Nitro|swing trick=Gallows|swing perfectland=Wrecking Ball|surf launch=Undertow|surf perfectdash=Rip Current|surf trick=Shark Bait|balloon balloon=Pop Pop|balloon hoop=Leak|strafe surf=Hairpin|strafe hoop=Threadbare`.split('|').map(s => s.split('=')));
  const row = log => { const k = log.map(q => q.startsWith('hoop') ? 'hoop' : q.startsWith('trick') ? 'trick' : q); return ROWS[k.slice(-3).join(' ')] || ROWS[k.slice(-2).join(' ')] || ''; }, ROWN = Object.values(ROWS);
  // ---------- tips ----------
  // Each looks at one habit, says nothing until there is enough to go on, and gives how much it matters with the words. K names your own keys
  const share = (o, k) => (o && o[k] || 0) / (n(o) || 1), T = [
    m => n(m.time) >= 15 && share(m.time, 'early') > 0.35 && [share(m.time, 'early'), K => `You often jump out of a dash too early. Wait for the ring to turn yellow.`],
    m => n(m.time) >= 15 && share(m.time, 'late') > 0.35 && [share(m.time, 'late'), K => `You often jump out of a dash too late. Go as soon as the ring turns yellow.`],
    m => n(m.dash) >= 25 && n(m.time) < n(m.dash) * 0.2 && [0.6, K => `Jump at the end of a dash, when the ring is yellow. It adds a lot of speed.`],
    m => n(m.land) >= 30 && share(m.land, 'run') > 0.6 && [share(m.land, 'run'), K => `You mostly land and run. Tap ${K('slide')} just before you land to keep your speed.`],
    m => n(m.wall) >= 12 && share(m.wall, 'off') > 0.4 && [share(m.wall, 'off'), K => `You often run off the end of walls. Press ${K('jump')} while you are still on one for speed and stamina.`],
    m => n(m.jump) >= 60 && share(m.jump, 'drop') < 0.02 && [0.4, K => `You rarely fall fast. Hold ${K('slide')} in the air to get down sooner.`],
    m => n(m.jump) >= 60 && share(m.jump, 'again') < 0.05 && [0.5, K => `You rarely jump a second time. Press ${K('jump')} again in the air to reach further.`],
    m => m.sec > 400 && !((m.n || {}).rail > 3) && [0.35, K => `You have hardly used rails. Land on one and you keep your speed for free.`],
    m => (m.n || {}).rail > 12 && !((m.n || {}).trick > 5) && [0.35, K => `Press ${K('trick')} on a rail or in the air for a trick. It builds your combo.`],
    m => n(m.fall) >= 10 && share(m.fall, 'dash') > 0.35 && [0.55, K => `Most of your falls come after a dash. Look where it ends before you go.`],
    m => n(m.fall) >= 10 && share(m.fall, 'second jump') > 0.35 && [0.55, K => `Most of your falls come after the second jump. Save it until you are on the way down.`],
    m => n(m.fall) >= 10 && share(m.fall, 'wall run') > 0.3 && [0.5, K => `Most of your falls come off walls. Turn toward the next platform before you jump.`],
    m => (m.n || {}).empty > 25 && m.n.empty / Math.max(1, m.sec / 60) > 2 && [0.6, K => `You often press dash with no stamina. Gates and wall jumps give some back.`],
    m => n(m.stam) > 200 && share(m.stam, 'full') > 0.75 && [0.5, K => `Your stamina is full most of the time. Dash more often.`],
    m => (m.n || {}).backN > 8 && m.n.backT / m.n.backN > 3 && [0.45, K => `After a fall it takes you a while to get going. Dash straight away.`],
    m => n(m.quit) > 15 && (m.quit[0] || 0) / n(m.quit) > 0.6 && [0.3, K => `You restart most runs near the start. The Practice tab of a level lets you begin at any gate.`],
    m => n(m.combo) > 100 && [6, 7, 8, 9, 10].every(k => share(m.combo, k) < 0.02) && [0.35, K => `Your combo rarely passes 5. Change moves each time: slide, jump, wall, dash.`],
    m => n(m.sp) > 300 && share(m.sp, 0) + share(m.sp, 1) > 0.55 && [0.5, K => `Most of your time is below 20 m/s. Slide down slopes to build speed.`]];
  function tips(S, K) { const m = S.me || {}, l = []; for (const f of T) { let r = false; try { r = f(m); } catch {} if (r) l.push(r); } return l.sort((a, b) => b[0] - a[0]).map(r => r[1](K)); }
  // One tip for the day, out of the three that matter most
  const tip = (S, K, turn = 0) => { const l = tips(S, K).slice(0, 3); return l.length ? l[(Math.floor(Date.now() / 864e5) + turn) % l.length] : ''; };
  return { row, ROWN, LIST: L, have, check, now, who, plate, page, tips, tip, says };
})();
