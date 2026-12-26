// Titles to wear under your name, and tips picked from how you play
const Titles = (() => {
  const n = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0), num = v => Number(v).toLocaleString('en');
  const G = { done: ['Finish {} levels', S => Object.keys(S.best || {}).length], star: ['Earn {} stars', S => Object.values(S.stars || {}).reduce((q, v) => q + [1, 2, 4].filter(k => v & k).length, 0)], coin: ['Hold {} coins at once', S => S.coins || 0], fall: ['Fall {} times', S => n(S.me && S.me.fall)], crash: ['Crash {} times', S => (S.me && S.me.n && S.me.n.crash) || 0], area: ['Find {} areas', S => (S.found || []).length], spot: ['Find {} secret places', S => (S.spots || []).length], gate: ['Reach gate {} in an endless run', S => S.endless || 0], hour: ['Play for {} minutes', S => ((S.me && S.me.sec) || 0) / 60 | 0], room: ['Own {} rooms', S => (S.home && S.home.rooms ? Object.values(S.home.rooms).filter(Boolean).length : 0)], quit: ['Restart {} runs', S => (S.me && S.me.n && S.me.n.quit) || 0], rare: ['Catch {} rare events', S => n(S.rareGot)], top: ['Reach {} m/s', S => (S.me && S.me.top) || 0] };
  // words, and what opens it: nothing at all, or a goal and how much of it
  const L = `Legally a Chair|Banned From One Specific Lake|Haunted, But Politely|Regional Manager of Teeth|Somebody's Emergency Contact|Three Raccoons, One Lease|Allergic to Tuesday|The Reason for the Sign|Owes a Ghost Money|Not the Father|Certified Damp|Soup Witness|Assistant to the Void|Born With Someone Else's Knees|Wanted by the Aquarium|Professional Mourner, Weekends Only|Did Not Read the Waiver|Left the Oven On in 2009|The Smaller Twin|Emotionally a Parking Garage
A Suspicious Amount of Ham@done 3|Buried With the Receipt@fall 25|The Horse Knows What I Did@done 5|Grandma's Least Favourite@fall 60|Organ Donor, Reluctant@crash 10|Died Doing What I Tolerated@fall 120|The Coroner's Favourite Customer@crash 40|Technically a Weather Event@rare 3|Licensed to Whisper@area 10|Has Eaten a Candle@area 25|Mayor of the Crawlspace@room 2|Landlord to the Spiders@room 6|Sleeps in the Good Coffin@room 12|Prefers the Company of Doors@spot 2|Found in the Walls@spot 8|My Lawyer Is a Goose@coin 500|Paid in Loose Teeth@coin 2500|Rich and Still Damp@coin 10000|Started Over, Still Wrong@quit 20|Legally Cannot Stop@quit 100|Out of the Will@done 12|The Third Pallbearer@done 20|Tax Season Incarnate@coin 5000|Two Funerals, One Suit@fall 250|What Is Left of Kevin@fall 500|Not Allowed Near the Buffet@hour 30|Has Not Blinked Since March@hour 120|Unpaid Intern of Death@hour 300|Swallowed a Whistle, Regrets It@top 90|Faster Than the Ambulance@top 130|Outlived the Warranty@gate 10|The Ground Misses Me@gate 25|Eleven Eels in a Raincoat@rare 8|Stole the Moon, Put It Back@rare 15|The Basement Has a Basement@spot 15|Moss, Mostly@area 60
Runner@|Newcomer@done 1|Regular@done 10|Veteran@done 40|Completionist@done 80|Star Collector@star 30|Star Hoarder@star 150|Explorer@area 40|Home Owner@room 1|High Roller@coin 20000|Marathoner@hour 600|Speed Demon@top 150`.split('\n').flatMap((row, r) => row.split('|').map(t => { const [name, how = ''] = t.split('@'), [k, v] = how.split(' '); return { name, plain: r === 2, how: k ? [k, +v] : null }; }));
  const have = (S, t) => !t.how || S.dev || (S.titles || []).includes(t.name) || G[t.how[0]][1](S) >= t.how[1], says = t => G[t.how[0]][0].replace('{}', num(t.how[1]));
  // Anything earned stays earned, even after the coins are spent. Gives back what is new since last time
  function check(S) { S.titles = Array.isArray(S.titles) ? S.titles : []; if (S.dev) return []; const l = L.filter(t => t.how && !S.titles.includes(t.name) && have(S, t)); for (const t of l) S.titles.push(t.name); return l; }
  const now = S => { const t = L.find(q => q.name === S.title); return t && have(S, t) ? t.name : ''; }, who = S => String(S.nick || '').slice(0, 18) || 'Runner';
  const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), plate = S => `<b>${esc(who(S))}</b>${now(S) ? `<span>${esc(now(S))}</span>` : ''}`;
  function page(el, S, save) {
    const some = (h, l) => `<h3>${h} <small>${l.filter(t => have(S, t)).length} of ${l.length}</small></h3><div class="ttl">${l.map(t => { const ok = have(S, t); return `<button data-title="${esc(t.name)}" aria-pressed="${now(S) === t.name}"${ok ? '' : ' disabled'}>${esc(t.name)}${ok ? '' : `<small>${says(t)}</small>`}</button>`; }).join('')}</div>`;
    el.innerHTML = `<div class="who big">${plate(S)}</div><div class="row first"><label class="pick">Name <input type="text" id="n-name" maxlength="18" value="${esc(S.nick || '')}" placeholder="Runner"></label><button data-title="">No title</button><button data-any>Pick one for me</button></div>${some('Titles', L.filter(t => !t.plain))}${some('Ordinary titles', L.filter(t => t.plain))}`;
    el.onclick = e => { const b = e.target.closest('button'), y = el.closest('#pages').scrollTop; if (!b) return; if (b.dataset.any !== undefined) { const l = L.filter(t => have(S, t) && t.name !== S.title); S.title = l[Math.random() * l.length | 0].name; } else S.title = b.dataset.title; save(); page(el, S, save); el.closest('#pages').scrollTop = y; (b.dataset.any !== undefined ? el.querySelector('[data-any]') : [...el.querySelectorAll('[data-title]')].find(q => q.dataset.title === S.title))?.focus({ preventScroll: true }); };
    el.oninput = e => { if (e.target.id !== 'n-name') return; S.nick = e.target.value.replace(/\s+/g, ' ').trim().slice(0, 18); el.querySelector('.who').innerHTML = plate(S); save(); };
  }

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
    m => n(m.fall) >= 10 && share(m.fall, 'wall run') > 0.3 && [0.5, K => `Most of your falls come off walls. Turn towards the next platform before you jump.`],
    m => (m.n || {}).empty > 25 && m.n.empty / Math.max(1, m.sec / 60) > 2 && [0.6, K => `You often press dash with no stamina. Gates and wall jumps give some back.`],
    m => n(m.stam) > 200 && share(m.stam, 'full') > 0.75 && [0.5, K => `Your stamina is full most of the time. Dash more often.`],
    m => (m.n || {}).backN > 8 && m.n.backT / m.n.backN > 3 && [0.45, K => `After a fall it takes you a while to get going. Dash straight away.`],
    m => n(m.quit) > 15 && (m.quit[0] || 0) / n(m.quit) > 0.6 && [0.3, K => `You restart most runs near the start. The Practice tab of a level lets you begin at any gate.`],
    m => n(m.combo) > 100 && [6, 7, 8, 9, 10].every(k => share(m.combo, k) < 0.02) && [0.35, K => `Your combo rarely passes 5. Change moves each time: slide, jump, wall, dash.`],
    m => n(m.sp) > 300 && share(m.sp, 0) + share(m.sp, 1) > 0.55 && [0.5, K => `Most of your time is below 20 m/s. Slide down slopes to build speed.`]];
  function tips(S, K) { const m = S.me || {}, l = []; for (const f of T) { let r = false; try { r = f(m); } catch {} if (r) l.push(r); } return l.sort((a, b) => b[0] - a[0]).map(r => r[1](K)); }
  // One tip for the day, out of the three that matter most
  const tip = (S, K, turn = 0) => { const l = tips(S, K).slice(0, 3); return l.length ? l[(Math.floor(Date.now() / 864e5) + turn) % l.length] : ''; };
  return { LIST: L, have, check, now, who, plate, page, tips, tip, says };
})();
