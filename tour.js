// The thing that explains. A stone with an eye in it that stands in the corner, says one short line, and goes away by itself. It never stops the game,
// never takes the keys, and while you run it only speaks when you have been stuck in the same place for a while
const Tour = (() => {
  // page -> key and words. One line for each, once
  const PAGES = {
    home: ['play', 'Press Play to start.'], levels: ['llist', 'Finish a level to open more. Each one hides something to find.'],
    house: ['house', 'Build rooms with stars. Rooms make coins. Drag furniture to move it.'], making: ['mtray', 'Drag blocks onto the plan. Drag them back down to remove them.'],
    mixing: ['mxtab', 'Click squares to add notes.'] };
  const HMPH = ['Hmph. Fine.', 'Oh. Good. I had other plans anyway.', 'I was a cathedral once.', 'You will be back. They all walk into a wall eventually.', 'Rude. I have one eye and you hurt it.', 'Great. Back in the hole, then.', 'I hope your shoes are wet forever.', 'Nobody asked the last one either. Look where they are now.'];
  const POKE = ['Ow.', 'That is my eye.', 'It is my only one.', 'Do you do this at home?', 'I am telling the moon.', 'Last warning.', 'Fine. Here are 77 coins. Never touch me again.'];
  let S = null, save = () => {}, G = {}, wait = 0, ready = () => true, left = 0, words = '', shown = 0, sink = 0, poked = 0, T = 0, last = -1, look = [0, 0], gruntAt = 0, inPlay = false;
  const box = document.createElement('div'); box.id = 'mono'; box.hidden = true; box.innerHTML = '<canvas width="44" height="60" title="Do not touch the eye"></canvas><div role="status"><p></p><button>Close and stop showing tips</button></div>'; const cv = box.firstChild, g = cv.getContext('2d'), p = box.querySelector('p'), off = box.querySelector('button');
  const seen = k => S.told && S.told[k], allowed = () => S.tour !== false && !S.dev;
  function open(text, secs, play) { words = text; shown = 0; left = secs; sink = 0; inPlay = !!play; box.classList.toggle('play', inPlay); off.hidden = inPlay; p.innerHTML = ''; box.hidden = false; T = 0; gruntAt = 0; }
  function shut() { clearTimeout(wait); left = 0; box.hidden = true; words = ''; }
  function page(n) { clearTimeout(wait); if (!box.hidden && !sink && !inPlay) shut(); const q = PAGES[n]; if (!q || !allowed() || seen(q[0])) return; wait = setTimeout(() => { if (!allowed() || !ready(n) || !box.hidden) return; (S.told = S.told || {})[q[0]] = 1; save(); open(q[1], 9); }, 700); }
  // While you run. The same line again and again would be no help, so it stays until you get past
  function hint(html) { if (!html) { if (inPlay && !box.hidden) shut(); return; } if (allowed() && (box.hidden || words !== html)) open(html, 1e9, true); }
  function no() { S.tour = false; save(); left = 1e9; open(HMPH[Math.floor(Math.random() * HMPH.length)], 3.4); off.hidden = true; sink = 1; G.off && G.off(); }
  function draw(t) {
    const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, s = Math.sin, talk = shown < words.length ? 1 : 0; g.clearRect(0, 0, 44, 60); const down = sink && left < 1.2 ? Math.round((1.2 - left) * 55) : 0, up = Math.min(0, Math.round((T - 0.35) * 170)); g.save(); g.translate(0, down - up);
    for (let k = 0; k < 6; k++) { const y = 16 + k * 6, sd = k % 2 ? 1 : -1, n = 5 + Math.round(s(t * 2 + k * 1.7) * 2) + (k === 2 ? 3 : 0); for (let i = 0; i < n; i++) r(22 + sd * (10 + i), y + Math.round(s(t * 3 + i * 0.7 + k) * 2), 1, 3, i > n - 3 ? '#ffb0a0' : '#c8413f'); if (n > 6) r(22 + sd * (10 + n), y - 1, 2, 3, '#fffaf0'); } // what grows out of it
    r(11, 9, 22, 51, '#15101f'); r(13, 5, 18, 4, '#15101f'); r(16, 2, 12, 3, '#15101f'); r(11, 9, 3, 51, '#3a2c55'); r(13, 5, 3, 4, '#3a2c55'); r(30, 9, 3, 51, '#0a0712'); for (let k = 0; k < 5; k++) r(17 + (k * 7 % 11), 44 + k * 3, 2 + k % 3, 1, '#3a2c55');
    const blink = t % 4.3 < 0.16 || poked && left > 1e8 ? 1 : 0, dx = Math.round(look[0] * 3), dy = Math.round(look[1] * 2); if (blink) { r(14, 20, 16, 2, '#c8413f'); } else { r(14, 15, 16, 12, '#fffaf0'); r(12, 18, 20, 6, '#fffaf0'); r(13, 24, 3, 1, '#e8909a'); r(27, 17, 4, 1, '#e8909a'); r(29, 18, 1, 3, '#e8909a'); r(18 + dx, 17 + dy, 8, 8, '#ffc62b'); r(20 + dx, 18 + dy, 4, 6, '#15101f'); r(21 + dx, 18 + dy, 1, 1, '#ffffff'); } r(13, 14, 18, 1, '#c8413f'); r(13, 27, 18, 1, '#c8413f');
    const drop = Math.floor(t * 14) % 34; r(16, 28, 2, Math.min(6, drop), '#c8413f'); if (drop > 6) r(16, 28 + drop, 2, 2, '#c8413f'); const m = talk ? 2 + Math.floor(Math.abs(s(t * 23)) * 5) : 1; r(17, 35, 11, m, '#7a1626'); if (m > 2) for (let k = 0; k < 4; k++) r(17 + k * 3, 35, 2, 1, '#fffaf0'); g.restore();
  }
  function step(dt) {
    if (box.hidden) return; T += dt; left -= dt; if (left <= 0) { if (sink) sink = 0; return shut(); } const f = Math.floor(T * 10); if (f === last) return; last = f; const q = S.still ? 0 : T;
    if (shown < words.length) { shown = S.still || inPlay ? words.length : Math.min(words.length, shown + 3); while (words[shown - 1] === '<' || /<[^>]*$/.test(words.slice(0, shown))) shown++; p.innerHTML = words.slice(0, shown); if (!inPlay && T > gruntAt && G.tone) { gruntAt = T + 0.11 + Math.random() * 0.12; const h = 58 + Math.random() * 46; G.tone(h, h * (0.7 + Math.random() * 0.5), 0.09, 0.13, 'square'); } }
    draw(q); if (!S.still && !inPlay) box.style.transform = `translateY(${Math.round(Math.sin(T * 1.9) * 2) * 2}px)`; else box.style.transform = '';
  }
  function link(s, f, more) {
    S = s; save = f; G = more || {}; document.body.append(box); off.onclick = no;
    cv.onclick = () => { if (inPlay) return; const k = Math.min(poked++, POKE.length - 1), all = k === POKE.length - 1, paid = seen('eye'); if (all && !paid) { (S.told = S.told || {}).eye = 1; G.coins && G.coins(77); save(); } const was = sink; open(all && paid ? 'No.' : POKE[k], 4); sink = was; off.hidden = S.tour === false; if (all) poked = 0; };
    addEventListener('mousemove', e => { if (box.hidden) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height * 0.35, l = Math.hypot(x, y) || 1; look = [x / l * Math.min(1, l / 90), y / l * Math.min(1, l / 90)]; });
  }
  return { PAGES, link, page, hint, step, box, no, shut, get on() { return false; }, get open() { return !box.hidden; }, set ready(f) { ready = f; } };
})();
