// The first time you see a page or a place, it says what is on it. Things explained once are not explained again, wherever they turn up
const Tour = (() => {
  // key, what to point at, a name, and the words. No place to point at puts the words in the middle
  const PAGES = {
    home: [['play', '#go', 'Play', 'Starts whatever is shown here, or carries on where you left off.'], ['nav', '#tops', 'Pages', 'Everything in the game is under one of these.'], ['more', '#tops [data-part=more]', 'More', 'Casino, wardrobe, goals, the level designer and the rest.'], ['who', '#hWho button', 'Your name', 'Set a name and pick a title.']],
    levels: [['lcat', '#nav', 'Kinds of level', 'Each kind asks for something different.'], ['llist', '.lcol', 'Levels', 'Finish one and more open up.'], ['ldet', '.ldet', 'The level you picked', 'Its times, medals, rivals and practice. Tick the rivals you want to race before you start.']],
    sandbox: [['sgo', '#sandbox .hero', 'Sandbox', 'An endless world with no clock. Weather and rare events come and go.'], ['sjobs', '#sandbox .jobs', 'Things to do', 'Start a small job here, or just run about.']],
    house: [['hplan', '#house .hplan', 'Floor plan', 'Pick a square, then choose the room to put there.'], ['hstars', '#house .stleft', 'Stars', 'Rooms and bigger houses cost stars. You get stars in levels.'], ['hstage', '#stage', 'Your house', 'Drag to look round it. It stands beside the start of the sandbox.']],
    runs: [['rend', '#runs .htiles', 'Endless run', 'Each gate gives you more time. See how far you get.'], ['rmar', '#runs .htiles ~ .htiles', 'Marathons', 'Every level of one kind in a row, on one clock.']],
    worlds: [['wlooks', '#worlds .looks', 'Worlds', 'Ready-made sandboxes. Picking one changes the colours, layout and rules.'], ['wcode', '#wCode', 'World code', 'Share your sandbox, or paste one from somebody else.']],
    slot: [['cage', '#slot .cab', 'Casino', 'Spend coins from levels on prizes.'], ['odds', '#slot .odds', 'Chances', 'How likely each kind of prize is.']],
    wear: [['wkind', '#wardrobe .tabs', 'Wardrobe', 'Pick a part of your runner.'], ['wtile', '#wardrobe .wscroll', 'What you have', 'Click one to wear it. Goals and the Casino give you more.'], ['wstage', '#stage', 'Your runner', 'Drag to turn it.']],
    corner: [['cprev', '#corner .ascreen', 'Corner screen', 'A small screen in the corner while you play. This is how it looks now.'], ['ctile', '#corner .atiles', 'What it shows', 'Pick a picture, words or something that moves with you.']],
    name: [['ntitle', '#names .ttl', 'Titles', 'The one you pick goes under your name. Some have to be earned.']],
    about: [['habits', '#about .tabs', 'About me', 'What you do while you play, counted as you go. It stays on this computer.']],
    goals: [['gshow', '#goals .pshow', 'Goals', 'What to do, and how far you are. Each one gives something to wear.']],
    trophies: [['tcups', '#trophies .pcups', 'Trophies', 'One for each kind of level and each big thing you have done.']],
    auto: [['aopts', '#autos .tabs', 'Auto generate', 'Choose what kind of level you want.'], ['anew', '#autos .go', 'Make one', 'Builds a new level. You can change it with sliders afterwards.']],
    maker: [['mnew', '#maker .row.first', 'Level designer', 'Start with an empty level, a random one, or a copy of a built-in one.']],
    making: [['mplan', '#maker .mboard', 'The plan', 'Your level from above. Drag to look round, scroll to zoom.'], ['mtray', '#maker .mtray', 'Blocks', 'Drag one onto the plan or into the picture. Drag it back down here to delete it.'], ['mpull', '.mview', 'The picture', 'Pull a block to move it. From above it goes along the ground, from the side it goes up and down.'], ['mdet', '#maker [data-det]', 'Tools', 'Shows every tool, or only the basic ones.']],
    music: [['mlist', '#studio .songs', 'Songs', 'Choose which play in the game and which plays in the menus. Edit any of them, or make your own.']],
    mixing: [['mxtab', '#studio .tabs', 'Parts of the song', 'Each part has its own sound, pattern and sliders.'], ['mxplay', '#studio .mtop .go', 'Play', 'Changes are heard while it plays.']],
    presets: [['pset', '#presets .looks', 'Presets', 'Many settings at once. You can still change any of them afterwards.'], ['pkeys', '#presets [data-keys]', 'Keys', 'If your hands know another game, pick it here.']],
    icon: [['icon', '#icons .bdg', 'Player icon', 'It stands beside your name on the leaderboards. More pictures and borders come from goals.']],
    boards: [['bpick', '#boards .tabs', 'Leaderboards', 'You, your rivals and your friends. A run only counts if the game can play it back.']],
    share: [['shin', '#shares .sbox', 'From a friend', 'Any code or file from OutPace goes in here.'], ['shout', '#shares [data-s]', 'Send yours', 'Save a file or copy a code, and send it any way you like.']],
    feedback: [['fbk', '#fback .rates', 'Feedback', 'Say what you think, then save it as a file.']],
    brief: [['brief', '#bGo', 'Before a run', 'What to know about the level. Press Space when you are ready.']],
    replays: [['rep', '#replayTop', 'Replays', 'Nothing is saved by itself. Save the end of a run and it stands here.']],
    controls: [['bind', '#binds', 'Controls', 'Click a box and press the new key. Every move has room for two.']],
    's:menu': [['lookd', '#uiDet', 'How much is going on', 'From only what you need up to everything at once. Each part of the game can have its own below.'], ['lookc', '#themes', 'Colours', 'For the menus only.']],
    done: [['rtime', '#rTime', 'Your time', 'The line beside it is the next medal.'], ['rbtn', '#result .rbtn', 'What next', 'Go on, try again, or open More for the replay and the comparison.']] };
  const PLACES = {
    sand: [['stam', '#meter', 'Speed and stamina', 'Dashes and second jumps use stamina. It fills up again by itself in the sandbox.'], ['art', '#art', 'Corner screen', 'Just to look at. You can change it under Runner.'], ['photo', '', 'Sandbox', 'Run anywhere. Press Esc for the menus.']],
    run: [['clock', '#run', 'The clock', 'Your time, and how many gates are left. Take the gates in order.'], ['stam', '#meter', 'Speed and stamina', 'Dashes and second jumps use stamina. In levels it comes back from gates and wall jumps.']],
    laps: [['laps', '#run', 'Laps', 'This course goes round more than once. Your lap is shown here.']],
    shift: [['shift', '', 'Changing laps', 'The course is different on every lap.']],
    endless: [['eclock', '#run', 'Time left', 'It counts down. Every gate adds to it.']],
    hall: [['purse', '#purse', 'Coins', 'What you have to spend.'], ['hall', '', 'Casino', 'Walk up to a machine and pull its lever.']],
    foes: [['foe', '#foe', 'Rivals', 'How far ahead or behind you are.']],
    weather: [['omen', '#omen', 'Weather', 'The world has weather. What it does stands here for a moment. You can turn it down in the settings.']],
    held: [['held', '#held', 'Something to use', 'You are carrying an item. This shows the key that uses it.']],
    inside: [['inside', '', 'Your house', 'Walk through the doors to see your rooms. The lift goes up and down. Change rooms and colours on the page Your house.']] };
  const $ = id => document.getElementById(id); let S = null, save = () => {}, list = null, i = 0, then = null, where = '';
  const box = document.createElement('div'); box.id = 'guide'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Tutorial'); box.innerHTML = '<i id="tHole"></i><div class="tcard"><b></b><p></p><div class="row"><button class="go" id="tNext"></button><button id="tSkip">Skip this one</button><button id="tOff">Turn off all tutorials</button><small></small></div></div>';
  const seen = k => S.told && S.told[k], spot = s => { if (!s) return null; for (const e of document.querySelectorAll(s)) { const r = e.getBoundingClientRect(); if (r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden') return e; } return null; };
  const left = l => (l || []).filter(q => !seen(q[0]) && (!q[1] || spot(q[1]))), want = l => !list && S.tour !== false && !S.dev && left(l).length > 0;
  function run(l, done) { list = left(l); i = 0; then = done; if (!list.length) return end(); box.hidden = false; document.body.classList.add('touring'); show(true); }
  function show(first) {
    const [k, s, name, words] = list[i], e = spot(s), hole = $('tHole'), card = box.querySelector('.tcard'); card.querySelector('b').textContent = name; card.querySelector('p').textContent = words; $('tNext').textContent = i < list.length - 1 ? 'Next' : 'Done'; card.querySelector('small').textContent = list.length > 1 ? `${i + 1} of ${list.length}` : ''; $('tSkip').hidden = list.length < 2;
    if (e && !e.closest('.hud')) e.scrollIntoView({ block: 'nearest' }); put(e, hole, card); if (first !== false) $('tNext').focus({ preventScroll: true });
  }
  function put(e, hole, card) {
    const W = innerWidth, H = innerHeight, r = e && e.getBoundingClientRect(); box.classList.toggle('mid', !r); if (!r) { hole.style.cssText = ''; card.style.left = card.style.top = ''; return; }
    const x0 = Math.max(4, r.left - 6), y0 = Math.max(4, r.top - 6), x1 = Math.min(W - 4, r.right + 6), y1 = Math.min(H - 4, r.bottom + 6); hole.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`;
    const c = card.getBoundingClientRect(), w = c.width, h = c.height, mid = v => Math.max(12, Math.min(v, W - w - 12)), lowY = v => Math.max(12, Math.min(v, H - h - 12)); let x = mid((x0 + x1) / 2 - w / 2), y;
    if (y1 + h + 20 < H) y = y1 + 12; else if (y0 - h - 12 > 8) y = y0 - h - 12; else if (x1 + w + 20 < W) { x = x1 + 12; y = lowY(y0 + 20); } else if (x0 - w - 12 > 8) { x = x0 - w - 12; y = lowY(y0 + 20); } else y = H - h - 24; card.style.left = x + 'px'; card.style.top = y + 'px';
  }
  function end() { box.hidden = true; document.body.classList.remove('touring'); const f = then; list = then = null; save(); if (f) f(); }
  const mark = k => { (S.told = S.told || {})[k] = 1; }, next = () => { mark(list[i][0]); if (++i >= list.length) end(); else show(); }, skip = () => { for (const q of list) mark(q[0]); end(); }, off = () => { S.tour = false; end(); };
  function link(s, f) { S = s; save = f; document.body.append(box); $('tNext').onclick = next; $('tSkip').onclick = skip; $('tOff').onclick = off; addEventListener('resize', () => { if (list) show(false); });
    addEventListener('keydown', e => { if (!list) return; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); skip(); } else if (e.code === 'Tab' || e.code === 'Enter' || e.code === 'Space') { const l = [...box.querySelectorAll('button')].filter(b => !b.hidden), at = l.indexOf(document.activeElement); if (e.code === 'Tab') { e.preventDefault(); l[(at + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); } else if (at < 0) { e.preventDefault(); $('tNext').focus(); } e.stopImmediatePropagation(); } else e.stopImmediatePropagation(); }, true); }
  let wait = 0; function page(n) { clearTimeout(wait); if (!PAGES[n]) return; wait = setTimeout(() => { if (ready(n) && want(PAGES[n])) run(PAGES[n]); }, 260); } let ready = () => true;
  const place = l => l.flatMap(k => PLACES[k] || []);
  return { PAGES, PLACES, link, page, place, want, run, skip, box, get on() { return !!list; }, set ready(f) { ready = f; } };
})();
