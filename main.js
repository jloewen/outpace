// Input, sound, HUD, settings, game loop.
{
  const $ = id => document.getElementById(id), body = document.body, player = new Player(), canvas = View.renderer.domElement;
  const keys = new Set(), press = { jump: false, dash: false, slide: false }, hold = { jump: false, dash: false, slide: false };
  // Action, name, default bindings (two slots each)
  const ACTIONS = [['fwd', 'Move forward', 'KeyW', ''], ['back', 'Move back', 'KeyS', ''], ['left', 'Move left', 'KeyA', ''], ['right', 'Move right', 'KeyD', ''], ['jump', 'Jump', 'Space', ''], ['dash', 'Dash', 'ShiftLeft', 'Mouse0'], ['slide', 'Slide, or fall faster', 'KeyC', 'Mouse2'],
    ['ledge', 'Back to last ledge or gate', 'KeyR', ''], ['again', 'Restart level', 'KeyT', ''], ['use', 'Pull the lever in the Casino', 'KeyE', ''], ['puton', 'Put on what you just unlocked', 'KeyX', ''], ['clip', 'Save a clip of the last 45 seconds', 'KeyB', ''], ['photo', 'Photo mode', 'KeyP', ''], ['menu', 'Open menu', '', ''], ['lookL', 'Look left', 'ArrowLeft', ''], ['lookR', 'Look right', 'ArrowRight', ''], ['lookU', 'Look up', 'ArrowUp', ''], ['lookD', 'Look down', 'ArrowDown', '']];
  const freshBinds = () => Object.fromEntries(ACTIONS.map(([a, , x, y]) => [a, [x, y]]));
  let playing = false, sens = 1;

  // ---------- settings ----------
  const STORE = 'driftline3', CAM = { sens: 1, zoom: 100, view: 900, fps: 12, pix: 3, wow: 1, vol: 100, volFx: 100, volBed: 100, volUi: 80, volMus: 50, ui: 100,
    variety: 32, pats: 100, area: 10, islands: 100, stages: 100, hoopN: 100, deco: 100 }; // sliders that aren't movement
  const S = { ...CAM, fx: true, snd: true, aim: true, ghost: true, music: true, safe: false, still: false, dim: true, rate: false, dev: false, ui: 100, main: 'Miami', tune: {}, seed: 7, at: null, found: [] }, DEF = { ...TUNE };
  try {
    const now = localStorage.getItem(STORE), old = JSON.parse(localStorage.getItem('driftline2') || 'null');
    if (now) Object.assign(S, JSON.parse(now));
    else if (old) { // settings from the flat version: keep them, but never below the new defaults for what was turned up, and with the new charge counts
      S.sens = old.sens || 1; S.fps = old.fps || 12; S.fx = old.fx !== false; S.snd = old.snd !== false; S.tune = { ...old.tune };
      for (const k of ['run', 'jump', 'dash', 'boost', 'crash']) if (S.tune[k] < DEF[k]) delete S.tune[k]; 
    }
  } catch {}
  if (S.map !== 2) { S.map = 2; S.at = null; S.found = []; } // the world was rebuilt, so old places are gone. Controls and sliders stay
  if (!(S.v >= 3)) { S.v = 3; S.tune = { ...S.tune }; for (const k of ['dash', 'boost']) delete S.tune[k]; } // new defaults for these two win once over old sliders
  if (S.v < 4) { S.v = 4; for (const k of ['jumps', 'dashes', 'jumpRegen', 'dashRegen']) delete S.tune[k]; } // three of each, and quicker with your feet down
  if (S.v < 6) { S.v = 6; for (const k of ['jumps', 'dashes', 'jumpRegen', 'jumpRegenAir', 'dashRegen', 'dashRegenAir', 'boost', 'launch', 'launchGain', 'wallBoost']) delete S.tune[k]; } // one stamina bar now
  if (!Array.isArray(S.found)) S.found = []; if (!S.feats || typeof S.feats !== 'object') S.feats = {};
  if (!S.stat || typeof S.stat !== 'object') S.stat = {}; if (!S.paid || typeof S.paid !== 'object') S.paid = {}; if (!Number.isFinite(S.coins)) S.coins = 0;
  if (S.v < 5) { S.v = 5; if (S.variety === 24) S.variety = 32; const w = S.wear || {}; for (const [k, v] of [['hat', w.hat], ['cut', w.cut], ['pat', w.pat]]) if (v) S.feats[k + ':' + v] = 1; } // whatever you were wearing when goals came in stays yours
  if (S.v < 7) { S.v = 7; for (const c of ['run', 'dash', 'slide', 'wall', 'climb', 'fall', 'hoop', 'bounce', 'route']) if (S.feats[c]) { S.feats[c + ':all'] = 1; delete S.feats[c]; } if (S.feats.wind) { S.feats['hat:plane'] = 1; delete S.feats.wind; } const w = S.wear || {}; for (const k of ['hat', 'cut', 'pat']) if (w[k]) S.feats[k + ':' + w[k]] = 1; S.best = S.best || {}; } // goals won before, and what you had on, stay yours
  if (S.v < 8) { S.v = 8; for (const f of Feats.LIST) if (f.was && S.feats[f.id]) S.feats[f.was.replace(' ', ':')] = 1; } // some goals give something stranger now. What they gave before stays yours
  { const b = freshBinds(), o = S.binds || {}; for (const a in b) if (Array.isArray(o[a])) b[a] = [0, 1].map(i => typeof o[a][i] === 'string' ? o[a][i] : ''); for (const a in b) if (!Array.isArray(o[a])) b[a] = b[a].map(c => Object.keys(o).some(k => k in b && Array.isArray(o[k]) && o[k].includes(c)) ? '' : c); S.binds = b; }
  // Settings, page by page: key, name, least, most, step. fx and snd are switches
  const SHEETS = [['General'], ['camera', 'Camera', [['sens', 'Mouse sensitivity', 0.2, 3, 0.1], ['zoom', 'Camera distance (or scroll in the game)', 40, 300, 5], ['fx', 'Tilt, zoom and speed effects']]],
    ['graphics', 'Graphics', [['pix', 'Pixel size', 1, 8, 1], ['view', 'View distance limit', 300, 1600, 50], ['fps', 'Runner frame rate', 4, 60, 1], ['wow', 'Speed effect strength', 0, 2, 0.1], ['aim', 'Show where hoops send you'], ['ghost', 'Race a ghost of your best run']]],
    ['sound', 'Sound', [['snd', 'Sound'], ['vol', 'Main volume', 0, 100, 5], ['volFx', 'Moves and signals', 0, 100, 5], ['volBed', 'Wind and sliding', 0, 100, 5], ['volUi', 'Menu clicks', 0, 100, 5], ['music', 'Music that follows your speed'], ['volMus', 'Music', 0, 100, 5]]], ['comfort', 'Comfort', [['still', 'Less motion: no camera tilt, zoom, shake or shock waves'], ['safe', 'Colour-blind friendly signals'], ['dim', 'Fade the bars that are full'], ['rate', 'Show the frame rate'], ['ui', 'Size of menus and readouts %', 60, 200, 5]]], ['data', 'Saves', []], ['devs', 'Dev mode', [['dev', 'Unlock everything, with unlimited coins']]], ['Sandbox'],
    ['colours', 'Colours', [['variety', 'Different colour schemes', 1, 32, 1], ['area', 'Size of each colour area', 4, 20, 1], ['pats', 'Surface patterns %', 0, 100, 5], ['deco', 'Decoration %', 0, 100, 10]]],
    ['layout', 'Layout', [['islands', 'Islands %', 40, 140, 10], ['stages', 'Buildings and obstacles %', 0, 150, 10], ['hoopN', 'Hoops %', 0, 200, 10]]], ['Advanced'],
    ['running', 'Running and air', [['run', 'Run speed', 4, 30, 0.5], ['airTurn', 'Air steering', 0.5, 8, 0.1], ['gravDown', 'Fall gravity', 16, 60, 1], ['fall', 'Top fall speed', 25, 100, 1], ['dropPush', 'Fast fall push', 0, 50, 1], ['dropPull', 'Fast fall pull', 0, 160, 5], ['dropMax', 'Fast fall top speed', 30, 120, 1]]],
    ['jumping', 'Jumping', [['jump', 'Jump power', 5, 30, 0.5], ['hop', 'Bunny hop boost', 0, 15, 0.5], ['jumpCost', 'Air jump cost', 0, 3, 0.1]]],
    ['dashing', 'Dashing', [['dash', 'Dash speed', 8, 70, 0.5], ['dashCost', 'Dash cost', 0, 3, 0.1], ['boost', 'Perfect boost', 0, 60, 0.5], ['winEnd', 'Timing window end', 0.6, 1, 0.02]]],
    ['stam', 'Stamina', [['stamina', 'Size of the bar, in dashes', 1, 10, 0.5], ['startStam', 'At the start of a level', 0, 3, 0.1], ['backStam', 'After a fall in a level', 0, 3, 0.1], ['refillRun', 'Won back by a fresh move, in levels', 0, 2, 0.05], ['refill', 'Won back by a fresh move, in the sandbox', 0, 2, 0.05], ['gateRefill', 'Won back at a checkpoint', 0, 3, 0.1], ['stamRegen', 'Sandbox recharge on the ground (seconds)', 0.2, 8, 0.1], ['stamRegenAir', 'Sandbox recharge in the air (seconds)', 0.4, 12, 0.1]]],
    ['ramps', 'Slides and ramps', [['landPay', 'Clean landing boost', 0, 20, 0.5], ['landWin', 'Clean landing timing (seconds)', 0.03, 0.25, 0.01], ['landSlope', 'Speed from landing on slopes', 0, 30, 1], ['slideFric', 'Slide friction', 0, 8, 0.2], ['slideTurn', 'Slide steering', 0.5, 6, 0.1], ['launch', 'Ramp launch power', 10, 70, 1], ['launchGain', 'Ramp speed bonus', 0, 2, 0.05], ['hoop', 'Hoop strength', 0.2, 2, 0.05]]],
    ['walls', 'Walls and ledges', [['wallTime', 'Wall run time', 0.5, 6, 0.1], ['wallBoost', 'Wall jump speed boost', 0, 20, 0.5], ['wallUp', 'Wall jump height', 6, 26, 0.5], ['wallOut', 'Wall jump push', 4, 22, 0.5], ['ledgeKick', 'Ledge slide boost', 0, 14, 0.5], ['crash', 'Crash speed', 12, 80, 1], ['splat', 'Flat-out falling before a hard landing floors you (seconds)', 0.2, 10, 0.1]]],
    ['combo', 'Combo', [['combo', 'Combo speed bonus', 0, 2, 0.1], ['comboTime', 'Combo time', 2, 12, 0.5]]]];
  const SLIDERS = SHEETS.flatMap(s => s[2] || []).filter(s => s.length > 2), SWITCH = { fx: true, snd: true, aim: true, ghost: true, music: true, safe: false, still: false, dim: true, rate: false, dev: false };
   if (!S.best || typeof S.best !== 'object') S.best = {}; let run = null, hall = false; // run = the level attempt in progress, or null in the sandbox. hall = in the Casino, which is neither
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch {} };
  const val = k => k in CAM ? S[k] : TUNE[k], tuned = () => SLIDERS.some(([k]) => !(k in CAM) && Math.abs(TUNE[k] - DEF[k]) > 1e-6); // tuned = the movement itself has been changed
  function apply() {
    Object.assign(TUNE, DEF); for (const [k, , a, b] of SLIDERS) { const v = S.tune && S.tune[k]; if (!(k in CAM) && Number.isFinite(v)) TUNE[k] = Math.min(b, Math.max(a, v)); }
    for (const k in CAM) if (!Number.isFinite(S[k])) S[k] = CAM[k];
    sens = S.sens; View.C.zoom = S.zoom / 100; View.C.limit = S.view; View.C.fps = S.fps; View.C.wow = S.still ? 0 : S.wow; View.C.pix = Math.max(1, Math.round(S.pix)); makePips(); View.C.fx = S.fx && !S.still; body.classList.toggle('nodim', !S.dim); body.classList.toggle('still', S.still); fit(); Feats.dev = !!S.dev; if (window.game) { drawRail(); if (pageNow === 'wear') drawWear(S.wear); } $('fpsNow').hidden = !S.rate; View.C.aim = S.aim !== false; View.C.pats = S.pats / 100; if (window.game) { drawLooks(); clearTimeout(sandT); sandT = setTimeout(resand, 300); } for (const k in SWITCH) $(k).checked = S[k] !== false;
    for (const [k, , a, b] of SLIDERS) { const el = $('t-' + k); el.value = val(k); el.style.setProperty('--f', (val(k) - a) / (b - a) * 100 + '%'); $('o-' + k).textContent = +(+val(k)).toFixed(2); el.parentNode.lastChild.classList.toggle('same', Math.abs(val(k) - (k in CAM ? CAM[k] : DEF[k])) < 1e-6); } if (window.game) Sound.levels();
  }
  // Menus and readouts grow with the window, so they look the same on a big monitor as on a small one
  function fit() { document.documentElement.style.setProperty('--ui', Math.max(1, Math.min(3, innerWidth / 1500, innerHeight / 860)) * S.ui / 100); }
  addEventListener('resize', fit);
  // The stamina bar has a mark for every dash it holds
  function makePips() {
    $('stamBar').style.setProperty('--n', TUNE.stamina / Math.max(0.1, TUNE.dashCost));
  }
  $('subs').innerHTML = SHEETS.map(s => s.length < 2 ? `<b>${s[0]}</b>` : `<button data-sheet="${s[0]}">${s[1]}</button>`).join('');
  $('tune').innerHTML = SHEETS.filter(s => s[2]).map(([id, name, rows]) => `<div class="sheet" data-of="${id}"><h3>${name}</h3>${rows.map(([k, n, a, b, s]) => a === undefined ? `<div class="set"><label for="${k}">${n}</label><input type="checkbox" id="${k}"></div>` : `<div class="set"><label for="t-${k}">${n}</label><input type="range" id="t-${k}" min="${a}" max="${b}" step="${s}"><output id="o-${k}"></output><button class="rs" data-r="${k}" aria-label="Reset ${n}">Reset</button></div>`).join('')}<div class="row"><button data-sheetreset="${id}">Reset this page</button><button data-allreset>Reset all settings</button></div></div>`).join('');
  // ---------- sandbox: one colour scheme or many, busy or bare ----------
  // Name, note, then what each one sets. Everything can still be tuned below
  const LOOKS = [['Blank', 'White and light grey. Only ramps, boosts, pads and hoops have colour', { main: 'Blank', variety: 1, pats: 20, deco: 20 }], ['One scheme', 'The same colours everywhere', { variety: 1, pats: 60, deco: 60 }], ['A few', 'Four schemes, calmer surfaces', { variety: 4, pats: 70, deco: 70 }], ['Everything', 'Every scheme, full detail', { variety: 32, pats: 100, deco: 100 }]];
  let sandT = 0;
  $('tune').querySelector('[data-of=colours] h3').insertAdjacentHTML('afterend', '<div class="looks" id="looks"></div><h4>Home colours</h4><div class="pals" id="pals"></div>');
  $('tune').querySelector('[data-of=devs] h3').insertAdjacentHTML('afterend', '<p class="note">For looking round. Your real coins, goals and prizes are kept as they are, and come back when you turn this off.</p>');
  $('tune').querySelector('[data-of=layout] h3').insertAdjacentHTML('afterend', '<div class="row first"><button id="fresh">New world</button><span class="note">Builds a different sandbox and starts you at its home.</span></div><p class="note">100 is the usual amount. Changing islands or buildings takes you back to the start.</p>');
  for (const id of ['running', 'jumping', 'dashing', 'stam', 'ramps', 'walls', 'combo']) $('tune').querySelector(`[data-of=${id}] h3`).insertAdjacentHTML('afterend', '<p class="note">The game is built around the usual values, and odd ones can make a level impossible. Times set with changed values are marked.</p>');
  function drawLooks() {
    const hexed = c => '#' + c.toString(16).padStart(6, '0');
    $('looks').innerHTML = LOOKS.map(([n, d, o], q) => `<button data-look="${q}" aria-pressed="${Object.keys(o).every(k => S[k] === o[k])}"><b>${n}</b><span>${d}</span></button>`).join('');
    $('pals').innerHTML = [PALETTES.blank, ...PALETTES].map(p => `<button data-pal="${p.name}" aria-pressed="${S.main === p.name}"><i>${['top', 'body', 'leaf', 'accent'].map(k => `<u style="background:${hexed(p.c[k])}"></u>`).join('')}</i>${p.name}</button>`).join('');
  }
  $('looks').onclick = e => { const b = e.target.closest('[data-look]'); if (!b) return; e.stopPropagation(); const o = LOOKS[+b.dataset.look][2]; if (!o.main && S.main === 'Blank') S.main = 'Miami'; Object.assign(S, o); apply(); save(); $('looks').querySelector(`[data-look="${b.dataset.look}"]`).focus(); };
  $('pals').onclick = e => { const b = e.target.closest('[data-pal]'); if (!b) return; e.stopPropagation(); S.main = b.dataset.pal; apply(); save(); $('pals').querySelector(`[data-pal="${S.main}"]`).focus(); };
  const plan = () => ({ main: S.main, variety: Math.round(S.variety), area: Math.round(S.area), islands: S.islands / 100, stages: S.stages / 100, hoops: S.hoopN / 100, deco: S.deco / 100, safe: !!S.safe });
  // Rebuild the sandbox if a setting changed it. Colours change around you; a new layout starts you from home
  function resand() {
    clearTimeout(sandT); const { islands, stages } = World.opt; if (!World.setup(plan())) return; const moved = islands !== World.opt.islands || stages !== World.opt.stages;
    if (run || hall) { if (moved) S.at = null; return; } View.reload(); if (moved) { respawn(); S.at = null; save(); } zoneNow = ''; View.region(World.visit(player.p.x, player.p.y, player.p.z), true); View.fill(player);
  }
  // The menu has two layers: a short first one, and a few pages behind each of its groups
  let pageNow = 'levels', group = ''; const GROUPS = { you: ['Your runner', [['wear', 'Wardrobe'], ['slot', 'Slot prizes'], ['goals', 'Goals']]], make: ['Create', [['maker', 'Level designer'], ['replays', 'Replays']]], opts: ['Options', [['settings', 'Settings'], ['controls', 'Controls'], ['how', 'How to play'], ['wipe', 'Clear all progress']]] };
  function drawRail() { const g = GROUPS[group], dot = S.news ? '<i class="dot" title="New"></i>' : ''; body.classList.toggle('sub', !!g); $('nav').innerHTML = g ? `<button data-back>&lsaquo; Back</button><h2>${g[0]}</h2>` + g[1].map(([k, n]) => `<button data-page="${k}"${k === pageNow ? ' aria-current="page"' : ''}>${n}${k === 'goals' ? dot : ''}</button>`).join('') : `<button data-page="levels"${pageNow === 'levels' ? ' aria-current="page"' : ''}>Levels</button>` + Object.keys(GROUPS).map(k => `<button data-group="${k}">${GROUPS[k][0]}${k === 'you' ? dot : ''}</button>`).join(''); }
  const page = n => { const from = pageNow; pageNow = n; if (from !== n) { if (from === 'maker' && Maker.open) Maker.close(); if (from === 'wear' || from === 'slot') unpark(); } for (const g in GROUPS) if (GROUPS[g][1].some(q => q[0] === n)) group = g; if (n === 'levels') group = ''; if (n === 'slot') drawSlot(); if (n === 'goals') { drawGoals(); save(); } if (n === 'wear') { drawWear(S.wear); park({ yaw: 0, pitch: 0.1, dist: 3.4, y: 1, side: 0.27, solid: true }); View.C.show.yaw = faceYaw() + 0.35; } if (n === 'replays') drawReplays(); if (n === 'levels' && from === n) { catNow = ''; drawLevels(); } body.classList.toggle('wearing', n === 'wear'); for (const e of document.querySelectorAll('[data-for]')) e.hidden = e.dataset.for !== n; drawRail(); $('pages').scrollTop = 0; };
  const sheet = n => { for (const e of document.querySelectorAll('[data-of]')) e.hidden = e.dataset.of !== n; for (const e of document.querySelectorAll('[data-sheet]')) e.setAttribute('aria-current', e.dataset.sheet === n); };
  $('rail').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.page) page(d.page); else if (d.group) { page(GROUPS[d.group][1][0][0]); $('nav').querySelector('[aria-current]').focus(); } else if (d.back !== undefined) home(); }); function home() { const g = group; page('levels'); $('nav').querySelector(`[data-group=${g}]`)?.focus(); }
  addEventListener('keydown', e => { if (e.code === 'Escape' && !playing && !e.defaultPrevented && !W && !body.classList.contains('done') && group && !listen) { e.preventDefault(); home(); } }); $('subs').onclick = e => { const b = e.target.closest('[data-sheet]'); if (b) sheet(b.dataset.sheet); }; sheet('camera');
  // Clear all progress: a page of its own, which says what goes and what stays. Pressing the button there is the confirmation
  $('wipeYes').onclick = () => {
    for (const k of ['feats', 'stat', 'clean', 'nodash', 'paid', 'best', 'coins', 'spots', 'found', 'news', 'at', 'mode']) delete S[k];
    S.wear = { ...S.wear, ...Object.fromEntries(Object.keys(Wear.KINDS).map(k => [k, Wear.DEF[k]])) }; save(); Object.keys(localStorage).filter(k => k.startsWith('driftline-ghost-')).forEach(k => localStorage.removeItem(k)); location.reload();
  };
  $('wipeNo').onclick = () => home();
  // ---------- saves: how much room they take, and a file to carry them in ----------
  { const box = document.createElement('div'), mine = () => Object.keys(localStorage).filter(k => k.startsWith('driftline')), kb = l => (l.reduce((n, k) => n + k.length + localStorage.getItem(k).length, 0) / 1024).toFixed(0) + ' KB'; $('tune').querySelector('[data-of=data] .row').replaceWith(box); let word = '';
    const show = () => { const l = mine(), g = l.filter(k => k.startsWith('driftline-ghost-')), r = l.filter(k => k.startsWith('driftline-replay-')); box.innerHTML = `<p>Everything the game keeps on this computer: <b>${kb(l)}</b>. ${r.length} replays take ${kb(r)} and ${g.length} ghosts take ${kb(g)}. Replays are only kept when you say so.</p><div class="row"><button data-d="ghosts"${g.length ? '' : ' disabled'}>Delete ghosts</button><button data-d="out">Back up to a file</button><button data-d="in">Restore from a file</button></div><p class="note" role="status">${word}</p><input type="file" accept=".json,application/json" hidden>`; };
    $('subs').addEventListener('click', e => { if (e.target.dataset.sheet === 'data') { word = ''; show(); } });
    box.onclick = e => { const d = e.target.dataset.d; if (d === 'ghosts') { mine().filter(k => k.startsWith('driftline-ghost-')).forEach(k => localStorage.removeItem(k)); word = 'Ghosts deleted. Your best times are still there.'; show(); }
      else if (d === 'out') { save(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ driftline: 1, data: Object.fromEntries(mine().map(k => [k, localStorage.getItem(k)])) })], { type: 'application/json' })); a.download = 'driftline-saves.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); word = 'Saved to your downloads.'; show(); } else if (d === 'in') box.querySelector('input').click(); };
    box.onchange = async e => { const f = e.target.files[0]; if (!f) return; const was = Object.fromEntries(mine().map(k => [k, localStorage.getItem(k)])); try { const o = JSON.parse(await f.text()), l = Object.entries(o.data).filter(([k, v]) => k.startsWith('driftline') && typeof v === 'string'); if (o.driftline !== 1 || !l.length) throw 0; l.forEach(([, v]) => JSON.parse(v)); mine().forEach(k => localStorage.removeItem(k)); l.forEach(([k, v]) => localStorage.setItem(k, v)); location.reload(); } catch { mine().forEach(k => localStorage.removeItem(k)); for (const k in was) localStorage.setItem(k, was[k]); word = 'That is not a Driftline backup. Nothing was changed.'; show(); } }; show(); }
  const unset = k => { if (k in SWITCH) S[k] = SWITCH[k]; else if (k in CAM) S[k] = CAM[k]; else delete S.tune[k]; };
  $('tune').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.r) unset(b.dataset.r); else for (const s of SHEETS) if (s[2] && (!b.dataset.sheetreset || s[0] === b.dataset.sheetreset) && (s[0] !== 'colours' || (S.main = 'Miami'))) for (const [k] of s[2]) unset(k); apply(); save(); };  if (matchMedia('(prefers-reduced-motion:reduce)').matches && !localStorageHas()) S.still = true;
  function localStorageHas() { try { return !!localStorage.getItem(STORE); } catch { return false; } }
  $('tune').oninput = e => { if (e.target.type !== 'range') return; const k = e.target.id.slice(2), v = +e.target.value; if (k in CAM) S[k] = v; else S.tune[k] = v; apply(); save(); };
  for (const k in SWITCH) $(k).onchange = e => { S[k] = e.target.checked; apply(); save(); };
  apply();

  // ---------- controls menu ----------
  const label = c => !c ? 'Not set' : ({ Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Mouse3: 'Mouse back', Mouse4: 'Mouse forward', WheelUp: 'Wheel up', WheelDown: 'Wheel down' })[c]
    || c.replace(/^(Key|Digit)/, '').replace(/^Arrow(.+)/, '$1 arrow').replace(/^(Shift|Control|Alt|Meta)(Left|Right)$/, (_, k, s) => s + ' ' + (k === 'Control' ? 'Ctrl' : k)).replace(/^Numpad(.+)/, 'Numpad $1').replace(/([a-z])([A-Z])/g, '$1 $2');
  let listen = null, swallow = '';
  const names = a => S.binds[a].filter(Boolean).map(label).join(' or ') || 'Not set';
  function drawBinds(note = '') {
    $('binds').innerHTML = ACTIONS.map(([a, n]) => `<span>${n}</span>` + [0, 1].map(i => { const c = S.binds[a][i], l = listen && listen[0] === a && listen[1] === i; return `<div class="slot"><button data-a="${a}" data-i="${i}" class="${l ? 'wait' : c ? '' : 'none'}" aria-label="${n}, ${i ? 'second' : 'first'} binding: ${label(c)}">${l ? 'Press…' : label(c)}</button>${c && !l ? `<button class="x" data-x="${a}" data-i="${i}" aria-label="Clear ${label(c)} from ${n}">×</button>` : ''}</div>`; }).join('')).join('');
    $('bindNote').textContent = note || (listen ? 'Press a key, a mouse button or the wheel. Esc cancels.' : 'Click a box, then press what you want there. Esc always opens the menu.');
    for (const e of document.querySelectorAll('[data-k]')) e.textContent = e.dataset.k === 'move' ? ['fwd', 'left', 'back', 'right'].map(a => label(S.binds[a].find(Boolean))).join(' ').replace(/^(\w) (\w) (\w) (\w)$/, '$1$2$3$4') : names(e.dataset.k);
    $('keys').textContent = [['dash', 'dash'], ['slide', 'slide'], ['jump', 'jump'], ['ledge', run && !run.c.def.open ? 'last gate' : 'last ledge'], ...(run ? [['again', 'restart']] : [])].map(([a, n]) => label(S.binds[a].find(Boolean)) + ' ' + n).join('   ') + '   Esc menu';
  }
  function capture(c) {
    const [a, i] = listen; listen = null; let note = '';
    if (c) {
      for (const [b, n] of ACTIONS) S.binds[b] = S.binds[b].map((o, j) => { if (o !== c || (b === a && j === i)) return o; if (b !== a) note = `${label(c)} moved here from ${n}.`; return ''; }); // one input, one job
      S.binds[a][i] = c; save(); if (/^(Control|Meta)/.test(c)) note = 'Careful: the browser closes the tab on Ctrl+W, and a game can’t stop it.';
    }
    drawBinds(note); $('binds').querySelector(`[data-a="${a}"][data-i="${i}"]`).focus();
  }
  $('binds').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) { S.binds[b.dataset.x][+b.dataset.i] = ''; save(); } else listen = [b.dataset.a, +b.dataset.i]; drawBinds(); };
  $('bindReset').onclick = () => { S.binds = freshBinds(); listen = null; save(); drawBinds('Controls are back to the defaults.'); };
  // While waiting for a binding, take the input before anything else on the page sees it
  const grab = (type, f) => addEventListener(type, e => { if (f(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, passive: false });
  grab('keydown', e => { swallow = ''; if (!listen) return false; swallow = 'keyup'; capture(e.code === 'Escape' ? '' : e.code || ''); return true; });
  grab('mousedown', e => { swallow = ''; if (!listen) return false; swallow = e.button ? 'contextmenu' : 'click'; capture('Mouse' + e.button); return true; });
  grab('wheel', e => { if (!listen || !e.deltaY) return false; capture(e.deltaY < 0 ? 'WheelUp' : 'WheelDown'); return true; });
  for (const t of ['keyup', 'click', 'contextmenu']) grab(t, () => { if (swallow !== t) return false; swallow = ''; return true; });
  grab('mouseup', e => !playing && e.button > 2);
  drawBinds();
  // ---------- pages that show something off beside them: the camera is parked, and dragging the empty side turns it ----------
  let frozen = false; const park = o => { View.C.show = o; }, unpark = () => { View.C.show = null; frozen = false; };
  const faceYaw = () => { const v = player.v, s = Math.hypot(v.x, v.z); return View.facing ? View.facing() : s > 0.6 ? Math.atan2(v.x, v.z) : 0; };
  { let grab = null; const st = $('stage'); st.onpointerdown = e => { grab = [e.clientX, e.clientY]; st.setPointerCapture(e.pointerId); }; st.onpointerup = st.onpointercancel = () => { grab = null; };
    st.onpointermove = e => { const s = View.C.show; if (!grab || !s) return; s.yaw -= (e.clientX - grab[0]) * 0.007; s.pitch = Math.max(-0.3, Math.min(1.45, s.pitch + (e.clientY - grab[1]) * 0.005)); grab = [e.clientX, e.clientY]; if (frozen) turned = { yaw: s.yaw - spotYaw, pitch: s.pitch }; };
    st.onwheel = e => { const s = View.C.show; if (!s) return; e.preventDefault(); s.dist = Math.max(frozen ? 12 : 1.6, Math.min(frozen ? 400 : 8, s.dist * Math.exp(Math.max(-150, Math.min(150, e.deltaY)) * 0.0013))); }; }
  // ---------- input ----------
  const down = a => { if (!hold[a]) press[a] = true; hold[a] = true; }, clear = () => { keys.clear(); for (const k in hold) hold[k] = press[k] = false; };
  // If the browser refuses (it does for a second after Esc), the mouse still steers and the next click tries again
  function lock() { try { const r = canvas.requestPointerLock(); r?.catch?.(() => {}); } catch {} }
  function start() {
    unpark(); resand(); playing = true; acc = 0; prev = { ...player.p }; if (run && tuned()) run.mod = true; body.classList.add('playing'); document.activeElement?.blur?.(); clear(); Sound.wake();
    lock();
  }
  function stop() { playing = false; snap(false); if (zoomed) { zoomed = false; S.zoom = Math.round(S.zoom / 5) * 5; apply(); } body.classList.remove('playing'); clear(); Sound.loop(false, 0); if (!run && !hall) S.at = { ...player.safe }; save(); if (document.pointerLockElement) document.exitPointerLock(); backToPage(); }
  const backToPage = () => { if (pageNow === 'wear') page('wear'); else if (pageNow === 'maker' && Maker.open) showOwn(Maker.get(Maker.id), null); else if (pageNow === 'replays') drawReplays(); else if (pageNow === 'goals') drawGoals(); drawRail(); };
  drawLooks(); drawRail(); $('go').onclick = start; $('toLevels').onclick = () => { const c = run && Levels.catOf(run.c.def); enter(''); catNow = c ? c[0] : ''; page('levels'); catNow = c ? c[0] : ''; drawLevels(); }; $('restart').onclick = () => { run ? again() : respawn(); start(); };
  $('fresh').onclick = () => { S.seed = 1 + Math.floor(Math.random() * 1e6); S.found = []; World.reseed(S.seed); View.reload(); respawn(); zoneNow = cellNow = ''; save(); start(); };
  // Every key, mouse button and wheel notch arrives here as one code, e.g. KeyW, Mouse0, WheelUp
  const on = a => S.binds[a].some(c => c && keys.has(c)), bound = c => ACTIONS.find(([a]) => S.binds[a].includes(c))?.[0];
  function codeDown(c) {
    if (shot && c === 'Mouse0') { grabShot = true; return; }
    const a = bound(c), fresh = !keys.has(c); keys.add(c); if (!a || !fresh) return;
    if (a in hold) down(a); else if (a === 'ledge') back(); else if (a === 'use') { if (hall) Casino.use(); } else if (a === 'puton') putOn(); else if (a === 'again') again(); else if (a === 'clip') clip(); else if (a === 'photo') snap(!shot); else if (a === 'menu') stop();
  }
  // Photo mode: everything stops, the bars go, and you look round and zoom as you like. Click keeps the picture
  let shot = false, grabShot = false; function snap(on) { shot = on; clear(); body.classList.toggle('photo', on); }
  function develop() { grabShot = false; Feats.add('photos'); const big = document.createElement('canvas'), k = Math.max(1, Math.round(1920 / canvas.width)), g = big.getContext('2d'); big.width = canvas.width * k; big.height = canvas.height * k; g.imageSmoothingEnabled = false; g.drawImage(canvas, 0, 0, big.width, big.height); big.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'driftline ' + new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-') + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Picture saved to your downloads'); }); }
  function codeUp(c) { const a = bound(c); keys.delete(c); if (a in hold) hold[a] = on(a); }
  addEventListener('keydown', e => {
    if (!playing) return; if (e.code === 'Escape') return stop();
    const mod = bound('ControlLeft') || bound('ControlRight') || bound('MetaLeft') || bound('MetaRight'); if ((e.ctrlKey || e.metaKey) && !mod) return; // leave browser shortcuts alone
    if (bound(e.code) || ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!e.repeat) codeDown(e.code);
  });
  addEventListener('keyup', e => { if (playing && bound(e.code)) e.preventDefault(); codeUp(e.code); });
  addEventListener('mousedown', e => { if (!playing || e.target !== canvas) return; if (e.button) e.preventDefault(); if (!document.pointerLockElement) lock(); codeDown('Mouse' + e.button); });
  addEventListener('mouseup', e => { if (playing && e.button > 2) e.preventDefault(); codeUp('Mouse' + e.button); }); // side buttons would otherwise go back a page
  // The wheel moves the camera in and out, unless the player has given it another job in Controls
  let zoomed = false; const zoomBy = d => { S.zoom = Math.max(40, Math.min(300, S.zoom * Math.exp(Math.max(-150, Math.min(150, d)) * 0.0013))); View.C.zoom = S.zoom / 100; zoomed = true; };
  const wheelT = {};
  addEventListener('wheel', e => { if (!playing || !e.deltaY) return; const c = e.deltaY < 0 ? 'WheelUp' : 'WheelDown'; if (!bound(c)) return zoomBy(e.deltaY * (e.deltaMode ? 33 : 1)); codeDown(c); clearTimeout(wheelT[c]); wheelT[c] = setTimeout(() => codeUp(c), 120); });
  addEventListener('contextmenu', e => { if (playing) e.preventDefault(); });
  addEventListener('mousemove', e => { if (playing && !(hall && Casino.cine > 0.5)) View.look(e.movementX * 0.0024 * sens, e.movementY * 0.0021 * sens); });
  addEventListener('blur', () => { if (playing) stop(); });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && playing) stop(); });

  const padWas = {};
  function gamepad(dt) {
    const g = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!g || !playing) return null;
    const dz = v => Math.abs(v) < 0.16 ? 0 : v, b = i => !!g.buttons[i]?.pressed;
    View.look(dz(g.axes[2]) * 3.2 * dt * sens, dz(g.axes[3]) * 2.2 * dt * sens);
    if (b(3) && !padWas.use) { if (hall) Casino.use(); else putOn(); } padWas.use = b(3); for (const [a, on] of [['jump', b(0)], ['dash', b(2) || b(5)], ['slide', b(1) || b(6)]]) { if (on && !padWas[a]) down(a); if (!on && padWas[a]) hold[a] = false; padWas[a] = on; }
    return [dz(g.axes[0]), dz(g.axes[1])];
  }
  function wish(dt) {
    const k = a => on(a) ? 1 : 0, g = gamepad(dt);
    let sx = k('right') - k('left') + (g ? g[0] : 0), sy = k('back') - k('fwd') + (g ? g[1] : 0);
    const ax = k('lookR') - k('lookL'), ay = k('lookD') - k('lookU'); if (ax || ay) View.look(ax * 2.6 * dt, ay * 1.6 * dt);
    const l = Math.hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; }
    const c = Math.cos(View.C.yaw), s = Math.sin(View.C.yaw); return { x: sx * c + sy * s, z: -sx * s + sy * c };
  }

  // ---------- sound: all synthesised ----------
  const Sound = (() => {
    let ac, out, fxOut, bedOut, uiOut, noise, crush, slide, wind; const levels = () => { if (!ac) return; const t = ac.currentTime; out.gain.setTargetAtTime(S.vol / 200, t, 0.02); fxOut.gain.setTargetAtTime(S.volFx / 100, t, 0.02); bedOut.gain.setTargetAtTime(S.volBed / 100, t, 0.02); uiOut.gain.setTargetAtTime(S.volUi / 100, t, 0.02); };
    function wake() {
      if (ac) { ac.resume(); return; }
      try { ac = new AudioContext(); } catch { return; }
      out = ac.createGain(); out.connect(ac.destination); fxOut = ac.createGain(); fxOut.connect(out); bedOut = ac.createGain(); bedOut.connect(out); uiOut = ac.createGain(); uiOut.connect(out); out.gain.value = 0; levels();
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      crush = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const e = crush.getChannelData(0), hold = Math.round(ac.sampleRate / 5500); for (let i = 0; i < e.length; i++) e[i] = i % hold ? e[i - 1] : Math.round(Math.random() * 6 - 3) / 3; // the same noise in chunky steps, like an old console's
      const layer = (type, q) => { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; f.type = type; f.Q.value = q; g.gain.value = 0; n.connect(f).connect(g).connect(bedOut); n.start(); return { f, g }; };
      slide = layer('bandpass', 0.7); wind = layer('lowpass', 0.3);
    }
    const env = (g, v, d) => { const t = ac.currentTime; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); };
    function tone(f, f2, d, v, type = 'sine', wait = 0) { if (!ac || !S.snd) return; const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(fxOut); o.start(t); o.stop(t + d); }
    function hiss(f, f2, d, v) { if (!ac || !S.snd) return; const t = ac.currentTime, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; q.type = 'bandpass'; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, v, d); s.connect(q).connect(g).connect(fxOut); s.start(t, Math.random()); s.stop(t + d); }
    // ---------- menu: small, close and soft. A felt-damped knock, a grain of chunky noise and a rounded-off square blip, placed left or right where the pointer is ----------
    const BLIPS = [0, 3, 5, 7, 10]; let blip = 0, uiAt = 0;
    function ui(kind, x = 0.5, k = 0) {
      if (!ac || !S.snd || !S.volUi) return; const t = ac.currentTime + 0.003; if ((kind === 'hover' || kind === 'slide') && t - uiAt < 0.035) return; uiAt = t;
      const p = ac.createStereoPanner(), soft = ac.createBiquadFilter(); p.pan.value = (x - 0.5) * 1.1; soft.type = 'lowpass'; soft.frequency.value = 2400; soft.connect(p).connect(uiOut);
      const knock = (f, v, w = 0, d = 0.07) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t + w); o.frequency.exponentialRampToValueAtTime(f * 0.45, t + w + d); g.gain.setValueAtTime(v, t + w); g.gain.exponentialRampToValueAtTime(0.0001, t + w + d); o.connect(g).connect(p); o.start(t + w); o.stop(t + w + d); },
        grain = (f, v, w = 0, d = 0.018) => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = crush; q.type = 'bandpass'; q.frequency.value = f * (0.92 + Math.random() * 0.16); q.Q.value = 1.2; g.gain.setValueAtTime(v, t + w); g.gain.exponentialRampToValueAtTime(0.0001, t + w + d); s.connect(q).connect(g).connect(p); s.start(t + w, Math.random() * 0.9); s.stop(t + w + d); },
        note = (n, v, w = 0, d = 0.09) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 440 * 2 ** (n / 12); g.gain.setValueAtTime(0.0001, t + w); g.gain.linearRampToValueAtTime(v, t + w + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + w + d); o.connect(g).connect(soft); o.start(t + w); o.stop(t + w + d); };
      if (kind === 'hover') { grain(3200, 0.1, 0, 0.012); knock(420, 0.035, 0, 0.025); } // a fingertip on a key
      else if (kind === 'down') { knock(210, 0.42); grain(1900, 0.26); }
      else if (kind === 'up') { grain(2900, 0.17, 0, 0.014); note(BLIPS[blip++ % 5], 0.085); }
      else if (kind === 'page') { grain(2600, 0.16); note(0, 0.08); note(7, 0.08, 0.055, 0.13); }
      else if (kind === 'back') { grain(2100, 0.16); note(7, 0.075); note(0, 0.075, 0.055, 0.13); }
      else if (kind === 'go') { knock(150, 0.45, 0, 0.12); [0, 5, 7, 12].forEach((n, i) => { note(n, 0.09, i * 0.05, i > 2 ? 0.3 : 0.1); grain(2400 + i * 300, 0.1, i * 0.05); }); }
      else if (kind === 'on') { grain(2700, 0.18); note(5, 0.08); note(12, 0.08, 0.045); } else if (kind === 'off') { grain(2000, 0.18); note(5, 0.08); note(-4, 0.08, 0.045); }
      else if (kind === 'slide') { grain(2300 + k * 1400, 0.14, 0, 0.012); note(-7 + Math.round(k * 24), 0.03, 0, 0.03); } // a notched wheel, higher as it goes up
    }
    // Two separate beds. Scrape only ever plays while sliding on the ground and cuts off at once; wind is a soft low rumble, saved for real speed.
    const level = { slide: 0, wind: 0 };
    function bed(l, name, v, f, fall) { v = S.snd ? v : 0; const t = ac.currentTime, up = v > level[name]; level[name] = v; l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(v, t, up ? 0.04 : fall); if (v) l.f.frequency.setTargetAtTime(f, t, 0.08); }
    function loop(sliding, s) { if (!ac) return; bed(slide, 'slide', sliding && s > 2 ? Math.min(0.26, 0.04 + s * 0.01) : 0, 500 + s * 26, 0.02); bed(wind, 'wind', Math.max(0, Math.min(0.24, (s - 24) * 0.003 + Math.max(0, s - 60) * 0.004)), 160 + s * 3 + Math.max(0, s - 60) * 14, 0.15); }
    // ---------- music: jungle at 164 to 188 beats a minute, written as it plays. A deep bass and a chopped-up breakbeat, with more of the break the faster you go ----------
    let mus, soft, low, acid, beatAt = 0, beatN = 0, lift = 0, fill = 0; let STEP = 60 / 168 / 4, over = 0, glue; const note = n => 110 * 2 ** (n / 12), CHORDS = [[0, 3, 7, 10, 14], [-4, 3, 7, 12, 15], [-7, 0, 3, 8, 12], [-2, 2, 5, 9, 14]];
    // One letter a sixteenth: K kick, S snare, s soft snare, h hat, H open hat
    const BREAKS = ['K.K..hhs.sKKS.hs', 'K.K.S.hs.sK.S.hs', 'K.h.S.Ks.sK.hsS.', 'KhK.S.hS.sKKShSs', 'K.h.S.h.s.K.S.H.'].map((b, n) => n ? b : 'K.K.S.hs.sKKS.hs'), CUTS = ['KKs.S.ssKKs.SSss', 'K.S.K.S.KSKSsSSS', 'S..S..S.K.S.sSsS'];
    const BASS = [[0, 0, 5], [6, 0, 3], [10, 0, 2], [13, 3, 3]], BASS2 = [[0, 0, 3], [3, 0, 2], [8, 7, 2], [11, 5, 4]], LEAD = [12, -1, -1, 15, -1, -1, 14, -1, 10, -1, -1, 7, -1, 10, -1, -1];
    const ACID = [0, 2, 1, 3, 0, 1, 2, 4];
    function pluck(f, at, d, v, type, to = soft, bend = 1) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f * bend, at); if (bend !== 1) o.frequency.exponentialRampToValueAtTime(f, at + 0.06); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + 0.01); g.gain.setValueAtTime(v, at + d * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, at + d); o.connect(g).connect(to); o.start(at); o.stop(at + d + 0.02); }
    function grit(at, type, f, d, v) { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + d); s.connect(q).connect(g).connect(mus); s.start(at, Math.random()); s.stop(at + d + 0.01); }
    function hit(f, f2, at, d, v, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f2, at + d * 0.6); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + d); o.connect(g).connect(mus); o.start(at); o.stop(at + d + 0.01); }
    const DRUM = { K: (at, v) => hit(170, 46, at, 0.17, 0.42 * v), S: (at, v, p) => { grit(at, 'bandpass', 2100 * p, 0.12, 0.42 * v); hit(230 * p, 150 * p, at, 0.09, 0.2 * v, 'triangle'); }, s: (at, v, p) => grit(at, 'bandpass', 2500 * p, 0.05, 0.13 * v), h: (at, v) => grit(at, 'highpass', 8000, 0.03, 0.1 * v), H: (at, v) => grit(at, 'highpass', 6500, 0.16, 0.09 * v) };
    function music(live, speed, combo, dt, duck = 1) {
      if (!ac) return; if (!mus) { mus = ac.createGain(); mus.gain.value = 0; glue = ac.createDynamicsCompressor(); glue.threshold.value = -16; glue.ratio.value = 5; glue.attack.value = 0.004; glue.release.value = 0.12; mus.connect(glue).connect(out); acid = ac.createBiquadFilter(); acid.type = 'lowpass'; acid.Q.value = 9; acid.connect(mus); soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 700; soft.connect(mus); low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 160; low.Q.value = 3; low.connect(mus); }
      const on = live && S.snd && S.music && S.volMus > 0, t = ac.currentTime; mus.gain.setTargetAtTime(on ? S.volMus / 100 * duck : 0, t, on ? 0.4 : 0.15); if (!on) { beatAt = 0; return; }
      lift += (Math.min(1, speed / 70 + combo * 0.05) - lift) * Math.min(1, dt * (speed / 70 > lift ? 1.5 : 0.3)); soft.frequency.setTargetAtTime(500 + lift * lift * 4600, t, 0.2); low.frequency.setTargetAtTime(130 + lift * 520, t, 0.15); if (beatAt < t) beatAt = t + 0.05;
      // Past 60 m/s a second gear comes in, full by 115. The tempo leans forward the whole way, from 164 to 188 beats a minute
      { const q = Math.max(0, Math.min(1, (speed - 60) / 55)); over += (q - over) * Math.min(1, dt * (q > over ? 1.8 : 0.45)); STEP = 15 / (164 + lift * 14 + over * 10); acid.frequency.setTargetAtTime(300 + lift * 900 + over * 2600, t, 0.12); }
      while (beatAt < t + 0.15) {
        const n = beatN++, s = n % 16, bar = Math.floor(n / 16), C = CHORDS[(bar >> 1) % 4], at = beatAt; beatAt += STEP; if (s === 0) fill = lift > 0.35 && bar % 4 === 3 ? 1 + Math.floor(Math.random() * CUTS.length) : 0;
        if (n % 32 === 0) for (const c of C) pluck(note(c + 12), at, STEP * 34, 0.032, 'triangle');
        for (const [w, k, d] of bar % 2 ? BASS2 : BASS) if (w === s) { const f = note(C[0] + k) / 2; pluck(f, at, STEP * d, 0.3, 'sine', mus, 1.25); if (lift > 0.3) { pluck(f * 1.006, at, STEP * d, 0.11, 'sawtooth', low); pluck(f * 0.994, at, STEP * d, 0.11, 'sawtooth', low); } }
        // The break: a bare half-time beat at a walk, the whole thing at a run, cut to pieces on the last bar of four
        const B = fill ? CUTS[fill - 1] : BREAKS[lift < 0.2 ? 4 : (bar * 3 + (bar >> 2)) % 4], q = B[s], v = 0.45 + Math.min(1, lift * 1.6) * 0.65; if (DRUM[q] && (lift > 0.2 || q !== 's')) DRUM[q](at, v, fill ? 1 + s * 0.03 : 1); if (lift > 0.45 && s % 2 === 0) grit(at, 'highpass', 9000, 0.025, s % 4 === 2 ? 0.07 : 0.035);
        // From about 40 m/s: a rolling sixteenth-note line through a filter that opens as you speed up
        if (lift > 0.55) { const m = C[ACID[(n + bar * 3) % ACID.length]] + (s % 8 === 6 ? 24 : 12); pluck(note(m) / 2, at, STEP * 0.9, (lift - 0.45) * 0.12, 'sawtooth', acid); }
        // Second gear: a kick on every beat, a bright ride off the beat, a siren of two detuned saws, and a crash to open every four bars
        if (over > 0.15) { if (s % 4 === 0) DRUM.K(at, 0.55 + over * 0.45); if (s % 4 === 2) grit(at, 'highpass', 7200, 0.09, 0.13 * over); if (s === 0 && bar % 4 === 0) grit(at, 'highpass', 4200, 0.9, 0.2 * over); if (s === 0 || s === 6 || s === 12) for (const k of [0.993, 1.007]) pluck(note(C[s === 6 ? 2 : 1] + 24) * k, at, STEP * 5, 0.04 * over, 'sawtooth', soft, 0.94); }
        if (over > 0.6 && bar % 4 === 3 && s > 7) DRUM.S(at, 0.25 + (s - 8) * 0.06, 1 + (s - 8) * 0.05);
        if (lift > 0.5 && (s === 3 || s === 11) && bar % 2) for (const c of C.slice(1, 4)) pluck(note(c + 12), at, 0.13, 0.035, 'sawtooth'); if (combo >= 3) { const m = LEAD[s]; if (m >= 0) pluck(note(m + (bar % 4 > 1 ? 3 : 0) + 24), at, 0.24, 0.045, 'square'); }
      }
    }
    return { wake, tone, hiss, ui, loop, level, levels, music };
  })();
  const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];

  // Every button, switch and slider in the menus makes its sound here, wherever it lives. Pressing is one half of the click and letting go the other
  { let over = null, pressed = 0, slid = null; const btn = e => e.target.closest?.('button'), at = e => e.clientX ? e.clientX / innerWidth : 0.5, idle = () => !playing;
    document.addEventListener('pointerover', e => { const b = e.target.closest?.('button,input,.tile'); if (b !== over) { over = b; if (b && idle() && e.pointerType === 'mouse' && !b.disabled && !e.buttons) Sound.ui('hover', at(e)); } });
    document.addEventListener('pointerdown', e => { if (!idle() || e.target === canvas) return; Sound.wake(); if (btn(e) && !btn(e).disabled) { pressed = performance.now(); Sound.ui('down', at(e)); } }, true);
    document.addEventListener('click', e => { const b = btn(e); if (!b || !idle()) return; Sound.wake(); const d = b.dataset, x = at(e); if (performance.now() - pressed > 1500) Sound.ui('down', x); pressed = 0;
      Sound.ui(d.back !== undefined || d.cat === '' || ['toLevels', 'rMenu', 'wExit'].includes(b.id) ? 'back' : ['go', 'restart', 'rAgain', 'rNext', 'fresh'].includes(b.id) || d.level !== undefined ? 'go' : d.page || d.group || d.cat || d.sheet || d.go ? 'page' : 'up', x); }, true);
    document.addEventListener('change', e => { if (e.target.type === 'checkbox') { Sound.wake(); Sound.ui(e.target.checked ? 'on' : 'off'); } }, true);
    document.addEventListener('input', e => { const t = e.target; if (t.type !== 'range' || t.id === 'wBar') return; Sound.wake(); const k = (t.value - t.min) / (t.max - t.min); if (t.value !== slid) { slid = t.value; Sound.ui('slide', at(e), k); } }, true); }

  // ---------- events ----------
  let callT = 0;
  const say = (t, c = '#fff') => { $('call').textContent = t; $('call').style.color = c; callT = 0.75; };
  // Combo readout, top middle
  const cb = $('combo'); let comboShut = 0, comboWas = '';
  function comboHud(dt) {
    const c = player.combo, l = Math.floor(c), live = c > 0; if (live) comboShut = 0.4; else comboShut -= dt; cb.classList.toggle('on', (playing || !!W) && (live || comboShut > 0)); if (!live) return;
    const full = TUNE.comboTime - l * 0.15, key = l + '|' + Math.round((player.mult - 1) * 100); $('comboBar').style.transform = `scaleX(${Math.max(0, Math.min(1, player.comboT / full))})`; $('comboFill').style.transform = `scaleX(${l >= 10 ? 1 : c - l})`; cb.classList.toggle('low', player.comboT < 1.2);
    if (key !== comboWas) { comboWas = key; $('comboN').textContent = l; $('comboUp').textContent = l >= 10 ? 'MAX  +' + key.split('|')[1] + '% speed' : '+' + key.split('|')[1] + '% speed'; cb.style.setProperty('--c', ['#ffffff', '#ffffff', '#8fd0ff', '#5fb4ff', '#a78bff', '#c77bff', '#ff7be0', '#ff6ab0', '#ff9a4d', '#ffc62b', '#fff'][l]); cb.style.setProperty('--z', 1 + l * 0.035); cb.classList.toggle('max', l >= 10); }
  }
  // Speed barriers. Each one is loud once, then has to be earned again by slowing down first
  const BARRIERS = [[View.BARRIER, 'Sound barrier'], [106, 'Hyperspeed'], [130, 'Way too fast']], armed = [true, true, true];
  function barriers() {
    const s = View.H.raw; { const n = armed.findIndex((a, k) => a && s < BARRIERS[k][0]); View.H.next = n < 0 ? 0 : BARRIERS[n][0]; } for (let n = 2; n >= 0; n--) { if (s < BARRIERS[n][0] * 0.7 && !player.rag) armed[n] = true; if (s < BARRIERS[n][0] || !armed[n]) continue; for (let m = 0; m <= n; m++) armed[m] = false; View.barrier(n, player); Sound.tone(52, 30, 0.5, 0.7, 'sine'); Sound.tone(74, 21, 1.2, 0.6, 'triangle', 0.03); say(BARRIERS[n][1], ['#6fe0ff', '#d69bff', '#ff8ad0'][n]); Sound.tone(150 - n * 15, 28, 0.7 + n * 0.2, 0.5, 'sine'); Sound.hiss(2600, 120, 0.7 + n * 0.25, 0.6); Sound.tone(420, 1500 + n * 500, 0.5, 0.08, 'sawtooth', 0.04); break; }
  }
  player.on = (e, d) => {
    if (playing && !hall) { Replay.event(e, d); if (!tuned()) Feats.event(e, d); if (e === 'combo') { if (!peak) peakAt = Replay.secs; peak = Math.max(peak, d.level, 1); } else if (e === 'comboEnd') bank(); }
    if (e === 'combo') { $('comboMove').textContent = d.name; if (d.up) { cb.classList.remove('hit'); void cb.offsetWidth; cb.classList.add('hit'); const n = 392 * 2 ** (d.level / 12 * 2); Sound.tone(n, n, 0.12, 0.1, 'square'); Sound.tone(n * 1.5, n * 1.5, 0.2, 0.08, 'square', 0.07); if (d.level === 10) { [1, 1.25, 1.5, 2].forEach((k, i) => Sound.tone(523 * k, 523 * k, 0.4, 0.14, 'triangle', 0.1 + i * 0.08)); say('Max combo', '#ffc62b'); } } return; }
    if (e === 'comboEnd') return;
    if (e === 'launch') { const n = 200 + Math.min(500, d * 5); Sound.tone(n, n * 3, 0.55, 0.25, 'triangle'); Sound.hiss(400, 3200, 0.7, 0.5); say('Launch', '#ffc62b'); }
    View.event(e, d, player);
    if (e === 'hoop') { const n = SCALE[Math.min(7, player.chain - 1)] || 523; Sound.tone(n * 1.5, n * 2, 0.25 + d * 0.1, 0.16 + d * 0.03, 'triangle'); if (d > 1) { Sound.tone(n * 0.75, n * 2.2, 0.3 + d * 0.12, 0.14, 'triangle', 0.05); Sound.hiss(500, 1600 + d * 900, 0.2 + d * 0.15, 0.2 + d * 0.1); } say(['Hoop', 'Strong hoop', 'Mega hoop'][d - 1], ['#3df0ff', '#ffa024', '#ff5cb0'][d - 1]); } else if (e === 'boost') Sound.hiss(600, 2600, 0.35, 0.45); else if (e === 'thread') { const k = 660 * Math.min(2, 1 + player.threads * 0.12); Sound.tone(k, k * d, 0.25, 0.2, 'triangle'); Sound.hiss(900, 3000, 0.25, 0.25); say(d > 1 ? 'Bullseye' : 'Threaded', d > 1 ? '#ff5cb0' : '#ffa024'); } else if (e === 'rush') { Sound.hiss(400, 3200, 0.9, 0.5); Sound.tone(110, 440, 0.8, 0.2, 'triangle'); say('Speed ramp', '#ffc62b'); } else if (e === 'slow') say('Too slow, take the side way', '#ff9c8a');
    if (e === 'perfect') {
      const n = SCALE[Math.min(7, player.chain - 1)] || 523; Sound.tone(n, n, 0.35, 0.22, 'triangle'); Sound.tone(n * 1.5, n * 1.5, 0.45, 0.16, 'triangle', 0.06); Sound.hiss(700, 3000, 0.4, 0.4);
      say(({ dash: 'Perfect', wall: 'Perfect kick', land: 'Clean landing', ledge: 'Ledge slide', pad: 'Perfect bounce' })[d] + (player.chain > 1 ? ' ×' + player.chain : ''), '#ffc62b');
    } else if (e === 'miss') { say(d); Sound.tone(260, 180, 0.12, 0.12); }
    else if (e === 'dash') Sound.hiss(500, 1900, 0.28, 0.4); else if (e === 'drop') Sound.hiss(1500, 320, 0.2, 0.3);
    else if (e === 'hop') { const k = 330 + d * 60; Sound.tone(k, k * 1.5, 0.08, 0.1, 'square'); }
    else if (e === 'jump' || e === 'walljump') Sound.tone(220, 390, 0.11, 0.13);
    else if (e === 'airjump') Sound.tone(330, 620, 0.13, 0.13); else if (e === 'pad') Sound.tone(180, 760, 0.3, 0.25);
    else if (e === 'land') Sound.tone(120, 55, 0.12, Math.min(0.4, d * 0.02)); else if (e === 'mantle') Sound.hiss(900, 500, 0.12, 0.25);
    else if (e === 'grab') Sound.tone(190, 240, 0.08, 0.2, 'square');
    else if (e === 'empty') { const g = $('stamBox'); g.classList.remove('empty'); void g.offsetWidth; g.classList.add('empty'); Sound.tone(150, 110, 0.1, 0.12, 'square'); }
    else if (e === 'impact') { Sound.tone(150, 40, 0.18, 0.5); Sound.hiss(1400, 200, 0.18, 0.6); }
    else if (e === 'crash') { say(['Bonk', 'Splat', 'Ouch', 'Crunch'][Math.random() * 4 | 0], '#ff7f68'); [0, 0.1, 0.2, 0.3].forEach((w, i) => Sound.tone(420 - i * 80, 300 - i * 60, 0.1, 0.12, 'square', w)); }
    else if (e === 'getup') Sound.tone(240, 420, 0.12, 0.1, 'square');
  };
  let top = 0;
  function respawn() { player.reset(); player.safe = { ...player.spawn }; View.C.yaw = 0; View.C.pitch = 0.2; top = 0; }
  // Touch the page only when something on it really changes
  const was = new Map(), put = (k, v, f) => { if (was.get(k) !== v) { was.set(k, v); f(v); } }, text = (id, v) => put(id, v, x => { $(id).textContent = x; }), css = (id, p, v) => put(id + p, v, x => { $(id).style[p] = x; });
  // ---------- levels ----------
  const clockText = t => Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60).toFixed(2), hex = c => '#' + c.toString(16).padStart(6, '0');
  // One line about each level, for the list
  const BLURB = new Map('first|A little of everything, with signs that teach you as you go~domino|Run along the tops before they feel like they might fall~piano|Octave after octave of giant keys~harbour|Rooftops, cranes and open water to start your running~checkmate|Squares are missing, and the pieces are in the way~train|Along the roofs, under the gantries~morning|Round pads all over the water. Make up your own way across~dunes|Long jumps over rolling sand. Dash late, land long~overdrive|One long speed strip, and things to dodge at full tilt~bridge|The deck has gone in places. The cables have not~stones|Wide gaps between small stones. A dash for each~snake|Right angles at full speed. Dash the way you want to go~redline|Long gaps down a canyon, one timed dash after another~coaster|Every hill is lower than the last. Hold slide all the way~drain|Down a pipe with holes in the floor. The sides are safe~haul|Zigzag down the canyon on one long run of speed~pinball|Down the table, round the bumpers~whiteout|A mountain of snow, straight down~luge|Steep sides and long bends. Stay low, stay sliding~sugar|Slides and slaloms made of sweets~pipeline|The floor keeps going missing, so run on the sides~aqueduct|Along the channel. Where the arches have fallen, run the wall~shelves|Along the shelves of a very tall cupboard~canyon|From wall to wall down a narrow red canyon~meltdown|Walls over lava, and a drop through the middle~bamboo|Kick back and forth between the stems~kites|Rising wind lifts you from one island to the next~wind|Gentle hills and warm air up through the gardens~bean|Round and round the stalk, up into the clouds~steps|Ridges and long stairs up to the temple~sandstorm|Hills of sand, with the wind blowing across them~cake|Up the icing, one layer at a time~jetlag|Ride the jet streams between the clouds~abbey|Wind blows up through what is left of the roof~crane|Up the containers, out along the arm, off the end~hurricane|Strong wind, and it is mostly on your side~clock|Up through the inside of a clock~elevator|A wide spiral up the outside of the skyline~leaves|Float down on falling leaves~falls|From ledge to ledge down twelve waterfalls~well|Straight down the well, steering round what sticks out~meteor|Skydive between the rocks, then swoop away~drop|Straight down the inside of a giant shaft~hourglass|Slide into the funnel and drop through the neck~flight|Easy rings with plenty of ground under them~stunt|Kickers, launches and rings high over the crowd~corkscrew|Rings that wind round and round each other~orbit|Once round a planet, and off into space~firefly|Follow the lights from ring to ring in the dark~halo|Rings through a neon sky, hardly touching the ground~toadstools|Big soft caps. Jump as you land to go higher~drums|Big drums throw you high, small ones low~bounce|Sweets that throw you higher the better you time them~popcorn|Bounce from side to side up out of the canyon~moonwalk|Huge slow bounces with next to nothing below~jelly|Trampolines, slides and wobbling floors~rooftops|Every street splits. Pick a roof and go~dragon|Along the back of something enormous, and out between its jaws~playhouse|A giant toy room with a dozen ways to the top~crossroads|Every fork is a different kind of movement~works|Pipes, gears and slides, and three ways through each room~fleet|Over the stern, along the deck, off the bowsprit'.split('~').map(l => l.split('|')));
  const MEDALS = [['Prism', 1], ['Gold', 1.25], ['Silver', 1.6], ['Bronze', 2.2]], medal = (d, t) => MEDALS.find(m => t <= d.par * m[1]), level = id => Levels.list.find(d => d.id === id) || (id === 'casino' ? Casino.def : Maker.get(id)), nextOf = d => { const o = Levels.order(), i = o.indexOf(d); return i < 0 ? null : o[i + 1] || null; }, titleOf = d => { const c = Levels.catOf(d); return c ? c[1] + ' ' + (c.levels().indexOf(d) + 1) : 'Your level'; };
  function face(yaw) { View.C.yaw = yaw; View.C.pitch = run && run.gates[run.at].look || 0.2; View.C.idle = 0; prev = { ...player.p }; }
  function again() { if (!run) return; bank(); Replay.reset(); text('runD', ''); rivalOf = Replay.loadGhost(run.c.def.id); if (rivalOf && (rivalOf.rev || 1) !== Levels.rev(run.c.def)) rivalOf = null; Feats.start(); run.reset(); run.mod = tuned(); face(run.put(player)); top = 0; body.classList.remove('done'); }
  function enter(id, given) { // '' = sandbox
    const d = given || level(id); bank(); Replay.reset(); rivalOf = null; if (!d) id = ''; if (!run && !World.course) S.at = { ...player.safe }; S.mode = d ? id : ''; body.classList.remove('done'); { const was = hall; hall = !!(d && d.hall); if (was) Casino.leave(); body.classList.toggle('hall', hall); } body.classList.toggle('level', !!d && !hall); body.classList.toggle('open', !!(d && d.open && !hall));
    World.load(d || null); View.reload(); View.beacon(null); cellNow = '';
    if (hall) { run = null; View.region(World.course.zone, true); player.spawn = { ...Casino.START }; respawn(); prev = { ...player.p }; Casino.enter(hallApi); const el = $('zone'); el.textContent = d.name; el.dataset.new = ''; }
    else if (d) { run = new Run(World.course); run.on = runEvent; View.region(World.course.zone, true); again(); tip(); const el = $('zone'); el.textContent = d.name; el.dataset.new = titleOf(d); el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
    else { run = null; tip(); player.spawn = { x: 0, y: 0, z: 14 }; player.reset(S.at || player.spawn); player.safe = { ...(S.at || player.spawn) }; zoneNow = ''; zoneT = 0; View.region(World.visit(player.p.x, player.p.y, player.p.z), true); face(0); top = 0; }
    if (d) { const c = Levels.catOf(d); if (c) catNow = c[0]; } View.fill(player); save(); drawLevels(); drawBinds();
  }
  // The best combo of the session is held in memory and offered. Nothing is stored unless you say so
  let peak = 0, peakAt = 0, comboClip = null, rivalOf = null; const rivalP = new Player();
  function bank() { const n = peak, s = Replay.secs - peakAt; peak = 0; if (n < 5 || (comboClip && n <= comboClip.combo)) return; const t = Replay.take(Math.min(45, s > 0 ? s + 3 : 45), about(run ? run.c.def : null)); if (t) comboClip = { ...t, combo: n }; }
  // Your best time, if it was set on the level as it is now
  const bestOf = d => { const b = S.best[d.id]; return b && (b.rev || 1) === Levels.rev(d) ? b : null; };
  function runEvent(e, n) {
    if (playing) { Replay.runEvent(e, n); if (!tuned()) Feats.event(e, n); }
    const d = run.c.def, best = bestOf(d);
    if (e === 'fall') { back(); say(run.c.def.open ? 'Back you go' : 'Back to the gate', '#ff9c8a'); Sound.tone(300, 120, 0.25, 0.15, 'square'); return; }
    if (e === 'light') { View.event('light', n, player); const k = SCALE[(n - 1) % 5] * (n > 5 ? 2 : 1); Sound.tone(k, k * 1.02, 0.09, 0.05, 'square'); return; }
    if (e === 'miss') { say('Missed the gate, turn back', '#ff9c8a'); callT = 1.8; Sound.tone(240, 150, 0.2, 0.16, 'square'); return; }
    if (e === 'missed') { face(run.put(player, n)); say('Back to the gate, +3 seconds', '#ff9c8a'); callT = 1.4; Sound.tone(300, 120, 0.25, 0.15, 'square'); return; }
    if (e === 'gate') { { const el = $('runG'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } const o = best && best.splits && best.splits.length === run.gates.length && best.splits[n], q = o ? run.t - o : 0; if (o) { text('runD', (q < 0 ? '-' : '+') + Math.abs(q).toFixed(2) + (q < 0 ? ' ahead' : ' behind')); put('runDc', q < 0 ? 'up' : 'down', c => { $('runD').className = c; }); } say(o ? (q < 0 ? '-' : '+') + Math.abs(q).toFixed(2) : 'Gate ' + n + ' of ' + (run.gates.length - 1), o ? (q < 0 ? '#7fe0a0' : '#ff9c8a') : '#fff'); [0, 1].forEach(k => Sound.tone(660 * (1 + k * 0.5), 660 * (1 + k * 0.5), 0.18, 0.14, 'triangle', k * 0.08)); return; }
    // Finished
    const t = run.t, m = d.par ? medal(d, t) : null, mod = !!run.mod, was = best && best.t, unfair = best && mod && !best.mod, record = !was || (best.mod && !mod) || (t < was && !unfair); if (record) { S.best[d.id] = { t, splits: run.splits.map(v => v || 0), rev: Levels.rev(d), ...(mod ? { mod: 1 } : {}) }; save(); }
    playing = false; clear(); Sound.loop(false, 0); body.classList.remove('playing'); body.classList.add('done'); bank(); lastRun = Replay.take(1e9, about(d, t)); if (lastRun) { const g = Replay.loadGhost(d.id); if (S.ghost !== false && (record || !g || (g.rev || 1) !== Levels.rev(d) || t < g.t)) Replay.saveGhost(d.id, lastRun, { t, rev: Levels.rev(d) }); } if (!mod) Feats.finish({ d, run, gain: was && record && !best.mod ? was - t : 0, time: q => !!bestOf(q), medal: q => (medal(q, bestOf(q).t) || [''])[0] }); { const n = !mod && d.par ? Shop.reward(S, d, m ? 4 - MEDALS.indexOf(m) : 0) : 0; $('rCoins').hidden = !n; $('rCoins').textContent = '+' + Shop.coins(n) + ' coins'; save(); } rSave.textContent = 'Save replay'; rSave.disabled = false; if (document.pointerLockElement) document.exitPointerLock(); [1, 1.25, 1.5, 2, 2.5].forEach((k, q) => Sound.tone(523 * k, 523 * k, 0.5, 0.16, 'triangle', q * 0.09));
    $('rName').textContent = titleOf(d) + ': ' + d.name; $('rTime').textContent = clockText(t); $('rMedal').textContent = m ? m[0] : 'Finished'; $('rMedal').className = 'medal ' + (m ? m[0] : ''); const k = m ? MEDALS.indexOf(m) - 1 : 3;
    $('rNote').textContent = (record ? was ? t < was ? 'New best, ' + (was - t).toFixed(2) + ' s faster. ' : 'New best with the usual movement settings. ' : 'First finish. ' : unfair && t < was ? 'Not kept as a best, because movement settings are changed. Your best is ' : 'Your best is ' + clockText(was) + '. ') + (!d.par ? '' : k >= 0 ? MEDALS[k][0] + ' is ' + clockText(d.par * MEDALS[k][1]) + '.' : 'Nothing left to beat but yourself.');
    $('rStats').textContent = 'Top speed ' + Math.round(top) + '   Falls ' + run.falls + (d.open ? '' : '   Missed gates ' + run.misses) + '\nBest combo ' + bestCombo + ''; { const c = comboClip && comboClip.lv === d.id && comboClip.combo === bestCombo && !comboClip.saved; $('rCombo').hidden = !c; $('rCombo').disabled = false; $('rCombo').textContent = 'Save best combo clip'; } $('rNext').hidden = !nextOf(d); drawLevels(); $($('rNext').hidden ? 'rAgain' : 'rNext').focus();
  }
  let bestCombo = 0;
  let catNow = '', lastRun = null; const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  function drawLevels() {
    const here = S.mode || '', D = level(here), C = Levels.CATS.find(c => c[0] === catNow), won = d => { const b = bestOf(d); return b && (d.par && medal(d, b.t) || ['Finished']); };
    const GRADE = ['', 'Easy', 'Medium', 'Hard'], pipsOf = d => { const g = Levels.grade(d); return `<i class="pipsd g${g}" role="img" aria-label="${GRADE[g]}" title="${GRADE[g]}"><u></u><u></u><u></u></i>`; }, tile = (attr, on, src, name, foot, pips) => `<button class="tile${on ? ' on' : ''}" ${attr}><img src="${src}" alt=""><span><b class="tick"><i>${name}</i></b>${pips || ''}</span><em>${foot}</em></button>`;
    // Inside a category: one wide row a level, with room to say what it is
    const blurb = d => BLURB.get(d.id) || '';
    const levelRow = (d, n) => { const b = bestOf(d), old = !b && S.best[d.id], m = won(d), g = Levels.grade(d), next = b ? [...MEDALS].reverse().find(q => d.par * q[1] < b.t) : MEDALS[3]; return `<button class="lrow${here === d.id ? ' on' : ''}" data-level="${d.id}"><img src="${Previews.get(d.id, d.pal)}" alt=""><span class="lmain"><b class="tick"><i>${n + 1}. ${d.name}</i></b><span class="lsay">${blurb(d)}</span><span class="lgrade">${pipsOf(d)}${GRADE[g]}</span></span><span class="lside">${b ? `<i class="medal ${m[0]}">${m[0]}</i><b>${clockText(b.t)}</b>${b.mod ? '<span>changed settings</span>' : ''}` : old ? `<b>${clockText(old.t)}</b><span>on an older layout</span>` : '<span>No time yet</span>'}<span>${next ? next[0] + ' under ' + clockText(d.par * next[1]) : 'Every medal won'}</span></span></button>`; };
    const levelTile = (d, n) => { const b = bestOf(d), old = !b && S.best[d.id], m = won(d); return tile(`data-level="${d.id}"`, here === d.id, Previews.get(d.id, d.pal), n + 1 + '. ' + d.name, b ? `<i class="medal ${m[0]}">${m[0]}</i>${clockText(b.t)}${b.mod ? ' changed' : ''}` : old ? clockText(old.t) + ' on an older layout' : GRADE[Levels.grade(d)] + ', no time yet', pipsOf(d)); };
    const catTile = c => { const l = c.levels(), done = l.filter(d => S.best[d.id]).length, q = l.find(d => d.kit) || l[0]; return tile(`data-cat="${c[0]}"`, l.some(d => d.id === here), Previews.get(q.id, q.pal), c[1], done ? done + ' of ' + l.length + ' finished' : l.length + ' levels'); };
    $('cats').innerHTML = C ? `<button data-cat="">All categories</button>` + Levels.CATS.map(c => `<button data-cat="${c[0]}" aria-pressed="${c === C}">${c[1]}</button>`).join('') : ''; $('cats').hidden = !C; $('levelsH').textContent = C ? C[1] : 'Levels'; $('levelsP').textContent = C ? C[2] + '. Listed from easy to hard.' : 'Each category practises one kind of movement, from easy to hard. The sandbox has no clock and no end.';
    $('levels').classList.toggle('list', !!C); $('levels').innerHTML = C ? C.levels().map(levelRow).join('') : tile('data-level=""', !here, Previews.get('', 'Miami'), 'Sandbox', 'No clock') + tile('data-level="casino"', here === 'casino', Previews.get('casino'), 'Casino', (S.dev ? 'Unlimited' : Shop.coins(S.coins)) + ' coins') + (S.best.first ? '' : tile('data-level="first"', here === 'first', Previews.get('first', 'Citrus'), 'First Steps', 'New here? Start with this')) + Levels.CATS.map(catTile).join('') + tile('data-go="maker"', !!(D && D.mine), Maker.all()[0] ? Previews.own(Maker.all()[0]) : Previews.get('playhouse', 'Play'), 'Your levels', Maker.all().length ? Maker.all().length + ' made by you' : 'Build one');
    $('go').textContent = D ? 'Play ' + D.name : 'Play sandbox'; $('restart').textContent = D && !D.hall ? 'Restart level' : 'Back to start'; $('restart').hidden = !D && !S.at; $('toLevels').hidden = !D;
  }
  // Names too long for their box run along to the end, wait a moment, and start again, like the line under the news
  function ticks() { for (const t of document.querySelectorAll('.tick')) { const i = t.firstChild, w = t.clientWidth, over = w ? i.offsetWidth - w : 0; if (!w) continue; const on = over > 2; t.classList.toggle('go', on); if (on) { t.style.setProperty('--far', -over - 4 + 'px'); t.style.setProperty('--for', (3.2 + over / 45).toFixed(1) + 's'); } } }
  { const o = new ResizeObserver(ticks), m = new MutationObserver(ticks); for (const id of ['levels', 'replays']) { o.observe($(id)); m.observe($(id), { childList: true }); } document.fonts?.ready.then(ticks); }
  $('levels').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.go) return page(d.go); if (d.cat !== undefined) { catNow = d.cat; drawLevels(); $('pages').scrollTop = 0; $('cats').querySelector('[aria-pressed=true]')?.focus(); return; } enter(d.level); start(); };
  $('cats').onclick = e => { const b = e.target.closest('button'); if (!b) return; catNow = b.dataset.cat; drawLevels(); (catNow ? $('cats').querySelector('[aria-pressed=true]') : $('levels').firstChild)?.focus(); };
  // ---------- replays ----------
  let W = null, backTo = null; // W = the replay being watched, backTo = what to go back to
  const about = (d, t) => ({ lv: d ? d.id : '', title: d ? d.name : 'Sandbox', t: t || 0, falls: run ? run.falls : 0, ...(run && run.mod ? { mod: 1 } : {}), ...(d && !d.mine ? { rev: Levels.rev(d) } : {}), ...(d && d.mine ? { own: Maker.fix({ id: d.id, name: d.name, look: d.look, dress: d.dress, ground: d.ground === 0 ? 0 : 1, seed: d.seed, list: d.list }) } : {}), ...(d ? {} : { world: { seed: S.seed, opt: plan() } }) });
  function keep(t) { const why = Replay.save(t, t.title + (t.t ? ' in ' + clockText(t.t) : ' clip')); drawReplays(why); if (!why) Feats.add('replays'); return why; }
  function clip() { if (hall) return say('No clips in here'); const t = Replay.take(45, about(run ? run.c.def : null)); if (!t) return; const why = keep(t); say(why ? 'No room for more replays' : 'Clip saved', why ? '#ff9c8a' : '#7fe0a0'); callT = 1.2; }
  function drawReplays(why = '') {
    const L = Replay.list, recent = !W && Replay.secs > 3 ? Math.round(Math.min(45, Replay.secs)) : 0; $('replayTop').innerHTML = (recent ? `<p>Your last ${recent} seconds in ${esc(run ? run.c.def.name : 'the sandbox')}</p><button data-act="now">Watch</button><button data-act="keep">Save</button>` : `<p>Finish a level, or press ${esc(names('clip'))} while you play to save the last 45 seconds.</p>`) + (comboClip ? `<p>Your best combo this session: ${comboClip.combo} in ${esc(comboClip.title)}. Save it?</p><button data-act="combo">Watch</button><button data-act="keepcombo"${comboClip.saved ? ' disabled' : ''}>${comboClip.saved ? 'Saved' : 'Save'}</button>` : ''); $('replayNote').textContent = why;
    $('replays').innerHTML = L.map(r => { const d = r.own ? null : level(r.lv), src = r.own ? Previews.own(Maker.build({ ...Maker.fix(r.own), id: 'my-shot' })) : Previews.get(d ? r.lv : '', d ? d.pal : 'Miami'); return `<div class="mine"><button class="tile" data-id="${esc(r.id)}"><img src="${src}" alt=""><span><b class="tick"><i>${esc(r.title)}</i></b></span><em>${r.t ? clockText(r.t) + ' run' : clockText(r.secs) + ' clip'}</em><em>Top speed ${r.top | 0}, best combo ${r.combo | 0}</em>${d && r.lv && (r.rev || 1) !== Levels.rev(d) ? '<em>Recorded on an older layout</em>' : ''}${r.mod ? '<em>Changed movement settings</em>' : ''}</button><div class="row tight"><input type="text" maxlength="40" data-name="${esc(r.id)}" value="${esc(r.name)}" aria-label="Replay name"><button data-del="${esc(r.id)}">Delete</button></div></div>`; }).join(''); $('replayNone').hidden = L.length > 0;
  }
  $('replays').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.id) { const t = Replay.load(b.dataset.id); if (t) watch(t); else drawReplays('That replay could not be read.'); } else if (b.dataset.del) { if (b.textContent === 'Delete') b.textContent = 'Really delete?'; else { Replay.remove(b.dataset.del); drawReplays(); } } };
  $('replays').onchange = e => { if (e.target.dataset.name) Replay.rename(e.target.dataset.name, e.target.value.trim() || 'Replay'); };
  $('replayTop').onclick = e => { const a = e.target.dataset.act; if (a === 'combo') return watch(comboClip); if (a === 'keepcombo') { keep(comboClip); return; } const t = a && Replay.take(45, about(run ? run.c.def : null)); if (!t) return; if (a === 'now') watch(t); else keep(t); };
  $('rCombo').onclick = () => { const why = keep(comboClip); $('rCombo').textContent = why ? 'No room left' : 'Combo saved'; $('rCombo').disabled = !why; };
  $('rSave').onclick = () => { if (!lastRun || lastRun.saved) return; const why = keep(lastRun); $('rSave').textContent = why ? 'No room left' : 'Saved'; $('rSave').disabled = !why; if (why) $('rNote').textContent = why; }; $('rWatch').onclick = () => { if (lastRun) watch(lastRun); };
  function watch(t) {
    const d = t.own ? Maker.build({ ...Maker.fix(t.own), id: 'my-shot' }) : t.lv ? level(t.lv) : null; if (t.lv && !d) return drawReplays('That level is no longer in the game.');
    unpark(); const r = run && !run.done && run.going ? { at: run.at, t: run.t, splits: run.splits, falls: run.falls, misses: run.misses } : null; backTo = { mode: S.mode, own: run && run.c.def.mine ? run.c.def : null, r, done: body.classList.contains('done'), at: run || hall ? S.at : { ...player.safe } };
    if (t.world) { World.setup(t.world.opt); World.reseed(t.world.seed); } const keepAt = S.at; enter(d ? d.id : '', d); S.at = keepAt; S.mode = backTo.mode; save(); if (!d) { run = null; }
    W = { t, time: 0, rate: 1, pause: false, free: false, i: -1, scrub: true }; if (run) run.got = new Set(); body.classList.add('watch'); body.classList.remove('done'); $('wName').textContent = t.name || t.title; Replay.show(t, 0, player, View.C, run); View.fill(player); Sound.wake(); drawWatch(); $('wPlay').focus();
  }
  function unwatch() {
    if (!W) return; const sand = W.t.world; W = null; body.classList.remove('watch'); Sound.loop(false, 0); player.rag = player.crash = null; if (sand) { World.setup(plan()); World.reseed(S.seed); } const h = backTo; backTo = null; S.at = h.at; run = null; World.load(null); const at = S.at; S.at = at; player.safe = at ? { ...at } : player.safe; enter(h.mode, h.own); if (!h.mode && at) { S.at = at; player.reset(at); player.safe = { ...at }; prev = { ...player.p }; View.fill(player); }
    if (run && h.r) { Object.assign(run, { at: h.r.at, t: h.r.t, splits: h.r.splits, falls: h.r.falls, misses: h.r.misses, going: true }); face(run.put(player)); View.fill(player); } if (h.done) body.classList.add('done'); else page('replays');
  }
  const RATES = [0.25, 0.5, 1, 2, 4]; function drawWatch() { if (!W) return; text('wPlay', W.time >= W.t.secs - 0.05 && W.pause ? 'Play again' : W.pause ? 'Play' : 'Pause'); text('wRate', 'Speed ' + W.rate + 'x'); text('wCam', W.free ? 'Camera: yours' : 'Camera: as played'); text('wTime', clockText(W.time) + ' / ' + clockText(W.t.secs)); const b = $('wBar'); b.max = W.t.secs; if (document.activeElement !== b || !W.drag) b.value = W.time; b.style.setProperty('--f', W.time / W.t.secs * 100 + '%'); }
  const seek = s => { if (!W) return; W.time = Math.max(0, Math.min(W.t.secs - 0.04, s)); W.scrub = true; };
  const toggle = () => { if (!W) return; if (W.pause && W.time >= W.t.secs - 0.05) seek(0); W.pause = !W.pause; };
  $('wPlay').onclick = toggle; $('wRate').onclick = () => { W.rate = RATES[(RATES.indexOf(W.rate) + 1) % RATES.length]; }; $('wCam').onclick = () => { W.free = !W.free; }; $('wExit').onclick = unwatch; $('wBar').oninput = e => { W.drag = true; seek(+e.target.value); }; $('wBar').onchange = () => { if (W) W.drag = false; };
  addEventListener('keydown', e => { if (!W) return; const k = e.code; if (k === 'Escape') unwatch(); else if (k === 'ArrowLeft') seek(W.time - 3); else if (k === 'ArrowRight') seek(W.time + 3); else if (k === 'Space' && !e.target.closest?.('button')) toggle(); else return; e.preventDefault(); });
  { let g = null; canvas.addEventListener('pointerdown', e => { if (W) { g = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); } }); canvas.addEventListener('pointerup', () => { g = null; }); canvas.addEventListener('pointermove', e => { if (!W || !g) return; W.free = true; View.look((e.clientX - g[0]) * 0.005, (e.clientY - g[1]) * 0.004); g = [e.clientX, e.clientY]; }); addEventListener('wheel', e => { if (W) zoomBy(e.deltaY * (e.deltaMode ? 33 : 1)); }); }
  function watchStep(dt) {
    const t = W.t, was = W.time; if (!W.pause) { W.time += dt * W.rate; if (W.time >= t.secs - 0.04) { W.time = t.secs - 0.04; W.pause = true; } } player.chain = 0;
    const i = Replay.show(t, W.time, player, W.free ? null : View.C, run); if (W.scrub) { W.scrub = false; W.i = i; if (run) run.got.clear(); View.C.was = null; prev = { ...player.p }; drawWatch(); return 1 / 60; }
    if (i > W.i) { for (const [k, e, d] of t.ev) if (k > W.i && k <= i) { if (e.slice(0, 4) !== 'run:') player.on(e, d); else if (e === 'run:light') { const n = SCALE[(d - 1) % 5] * (d > 5 ? 2 : 1); Sound.tone(n, n * 1.02, 0.09, 0.05, 'square'); } else if (e === 'run:gate') { say('Gate ' + d); Sound.tone(660, 660, 0.18, 0.14, 'triangle'); } else if (e === 'run:fall' || e === 'run:missed') say('Back to the gate', '#ff9c8a'); } W.i = i; }
    if (run) run.c.lights.forEach((l, k) => { if (Math.abs(l.x - player.p.x) < 4 && Math.abs(l.z - player.p.z) < 4 && Math.abs(l.y - player.p.y) < 5) run.got.add(k); }); prev = { ...player.p }; drawWatch(); return W.time === was ? 0 : dt * W.rate;
  }
  // ---------- wardrobe and level designer ----------
  let toastT = 0; const toast = t => { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 5000); };
  // A rare find: a card with a picture of what you got, and one key to put it on. Press it again to change back
  const found = []; let foundT = 0, foundWas = null;
  function showFound() {
    const f = found[0], el = $('found'); clearTimeout(foundT); foundWas = null; el.classList.toggle('on', !!f); if (!f) return;
    $('foundI').src = Shop.portrait(f, S.wear); $('foundG').textContent = f.name; $('foundN').textContent = Feats.prize(f); foundSay(); foundT = setTimeout(nextFound, 14000);
  }
  const nextFound = () => { found.shift(); showFound(); }, foundSay = () => { $('foundK').innerHTML = `<kbd>${esc(names('puton'))}</kbd> ${foundWas ? 'Change back' : 'Put it on'}`; };
  function putOn() {
    const f = found[0]; if (!f) return; const was = { ...S.wear }; if (foundWas) S.wear = foundWas; else { S.wear = { ...S.wear, [f.kind]: Wear.byName(f.kind) ? f.what : +f.what }; if (f.kind === 'pat' && !S.wear.cut) S.wear.cut = 1; }
    foundWas = foundWas ? null : was; View.wear(S.wear); drawWear(S.wear); save(); Sound.ui('on'); foundSay(); clearTimeout(foundT); foundT = setTimeout(nextFound, 6000);
  }
  $('found').onclick = putOn;
  Feats.load(S.feats, S, f => { save(); if (!f.rare) return; found.push(f); if (found.length === 1) showFound(); [1, 1.5].forEach((k, i) => Sound.tone(784 * k, 784 * k, 0.35, 0.08, 'triangle', 0.15 + i * 0.12)); }); // the rest wait quietly on the goals page
  { const o = { time: q => !!bestOf(q), medal: q => { const b = bestOf(q); return b ? (medal(q, b.t) || [''])[0] : ''; } }; if (Object.keys(S.best).length) Feats.tally(o); }
  S.wear = Wear.clean(S.wear); View.wear(S.wear); const drawWear = Wear.page($('wardrobe'), S.wear, w => { S.wear = w; View.wear(w); save(); });
  $('purseI').src = Shop.pic.coin; const hallApi = { S, save, player, sound: Sound, say, calm: () => S.still, key: () => esc(names('use')), tip: h => put('tip', h, v => { $('tip').innerHTML = v; }), face: () => { View.C.yaw = 0; View.C.pitch = 0.14; }, wear: i => shopApi.wear(i) };
  const shopApi = { go: () => { enter('casino'); start(); }, S, save, sound: Sound, calm: () => S.still, wear: i => { S.wear = { ...S.wear, [i.kind]: Wear.byName(i.kind) ? i.what : +i.what }; View.wear(S.wear); save(); } }, drawSlot = Shop.slot($('slot'), shopApi), drawGoals = Shop.goals($('goals'), shopApi);
  let before = null, turned = { yaw: 0.75, pitch: 0.5 }, spotYaw = 0;
  function lookAt(s) { player.reset({ x: s.x + s.F[0] * 2, y: s.y + 0.02, z: s.z + s.F[1] * 2 }); player.v = { x: 0, y: 0, z: 0 }; prev = { ...player.p }; spotYaw = s.yaw; const L = Math.max(20, Math.min(160, s.len)); frozen = true; park({ yaw: s.yaw + turned.yaw, pitch: turned.pitch, dist: L * 0.85 + 22, x: s.F[0] * L * 0.42, y: 2, z: s.F[1] * L * 0.42, side: 0.25, fov: 55 }); View.C.idle = 0; }
  function showOwn(def, spot) { if (!def) return; if (before === null) { before = S.mode; if (!run && !hall) S.at = { ...player.safe }; } enter(def.id, def); if (spot) { lookAt(spot()); View.fill(player, 120); } else Maker.look(); }
  Maker.page($('maker'), { show: showOwn, look: s => { lookAt(s); View.fill(player, 60); }, edited: id => { delete S.best[id]; Replay.dropGhost(id); }, changed: drawLevels, gone: id => { delete S.best[id]; Replay.dropGhost(id); if (S.mode === id) enter(''); else drawLevels(); save(); },
    home: () => { unpark(); const b = before; before = null; if (b !== null) enter(level(b) ? b : ''); else if (run) again(); },
    play: (def, from) => { unpark(); enter(def.id, def); if (from) { player.reset({ x: from.x + from.F[0] * 3, y: from.y + 0.1, z: from.z + from.F[1] * 3 }); player.dir = { x: from.F[0], z: from.F[1] }; let g = 0; run.gates.forEach((q, n) => { if (n && n < run.gates.length - 1 && run.c.route && q.route <= nearest(run.c.route, from)) g = n; }); run.at = g; run.splits = run.gates.map(() => 0); face(from.yaw); prev = { ...player.p }; View.fill(player, 200); } start(); } });
  const nearest = (R, s) => { let b = 1e9, i = 0; R.forEach((q, n) => { const d = Math.hypot(q[0] - s.x, q[1] - s.y, q[2] - s.z); if (d < b) { b = d; i = n; } }); return i; };
  $('rAgain').onclick = () => { again(); start(); }; $('rNext').onclick = () => { enter(nextOf(run.c.def).id); start(); }; $('rMenu').onclick = () => { if (run.c.def.mine) { again(); backToPage(); } else $('toLevels').onclick(); };
  addEventListener('keydown', e => { if (!body.classList.contains('done') || e.repeat) return; if (e.code === 'Escape') again(); else if (S.binds.again.includes(e.code) || S.binds.ledge.includes(e.code)) { again(); start(); } });
  // Points at the next gate, from the edge of the screen if it's out of view
  const aimAt = new THREE.Vector3(); let gateKey = '';
  function runHud() {
    const live = run && (playing || W); if (!run) return; $('runT').textContent = clockText(run.t); const b = bestOf(run.c.def); text('runN', b ? 'Best ' + clockText(b.t) : ''); { const N = run.gates.length - 1, key = run.c.def.id + run.at; if (key !== gateKey) { gateKey = key; $('gN').textContent = run.at; tip(); $('gAll').textContent = N; $('gLeft').textContent = run.left ? run.left + ' to go' : 'Done'; $('gPips').innerHTML = Array.from({ length: N }, (_, k) => '<i' + (k < run.at ? ' class=ok' : k === run.at ? ' class=now' : '') + '></i>').join(''); } } if (!live) return;
    const g = run.next, p = player.p; aimAt.set(g.p[0], g.p[1] + 6, g.p[2]).applyMatrix4(View.cam.matrixWorldInverse); const off = aimAt.z > 0; aimAt.applyMatrix4(View.cam.projectionMatrix); let x = aimAt.x, y = aimAt.y; if (off) { x = -x; y = -y; } const k = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.62), edge = off || k > 1; if (edge) { x /= k; y /= k; }
    const m = $('mark'); m.style.transform = `translate(${(x + 1) / 2 * innerWidth}px,${(1 - y) / 2 * innerHeight}px) translate(-50%,-50%)`; m.firstChild.style.transform = `rotate(${edge ? Math.atan2(x, y) : Math.PI}rad)`; m.lastChild.textContent = Math.round(Math.hypot(g.p[0] - p.x, g.p[1] - p.y, g.p[2] - p.z)) + ' m';
  }
  // First Steps talks you through it, with whatever keys you have set
  function tip() { const d = run && run.c.def; if (!d || !d.tips) return text('tip', ''); let k = 0; while (k + 1 < d.tipAt.length && d.tipAt[k + 1] <= run.at) k++; const words = d.tips[k].replace(/\{(\w+)\}/g, (_, a) => '<b>' + esc(a === 'move' ? ['fwd', 'left', 'back', 'right'].map(q => label(S.binds[q].find(Boolean))).join(' ').replace(/^(\w) (\w) (\w) (\w)$/, '$1$2$3$4') : names(a)) + '</b>'); put('tip', words, v => { $('tip').innerHTML = v; }); }
  function back() { if (hall && Casino.held) return; if (run && !run.c.def.open) return face(run.put(player)); player.reset(player.safe); } // R: the last solid spot you stood on
  const spots = new Set(S.spots || []); // secret places already found. Their beams stay off
  let zoneNow = '', zoneT = 0, cellNow = ''; const WHITE = new THREE.Color(0xffffff);
  function explore(dt) {
    zoneT -= dt; if (zoneT > 0) return; zoneT = 0.25; const z = World.visit(player.p.x, player.p.y, player.p.z);
    { const c = World.key(World.idx(player.p.x), World.idx(player.p.z), World.lev(player.p.y)); const q = World.secretNear(player.p.x, player.p.y, player.p.z); if (q) { if (!spots.has(q.spot)) { spots.add(q.spot); cellNow = ''; if (!tuned() && !Feats.dev) { S.spots = [...(S.spots || []), q.spot].slice(-300); save(); } } if (!tuned()) Feats.give('place' + (q.n + 1)); } if (c !== cellNow) { cellNow = c; View.beacon(World.beacon(player.p.x, player.p.y, player.p.z, spots)); } } if (z.id === zoneNow || player.rag) return; zoneNow = z.id; View.region(z); const fresh = !S.found.includes(z.id);
    if (fresh) { S.found.push(z.id); if (S.found.length > 4000) S.found.shift(); save(); } const el = $('zone'); el.textContent = z.title; el.dataset.new = fresh ? 'New zone' : 'Been here'; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  }

  // ---------- loop: fixed 120 Hz physics, drawn at display rate ----------
  const DT = 1 / 120; let last = performance.now(), acc = 0, prev = { ...player.p }, shown = 0, stepD = 0, bedT = 0, bedWas = false;
  function tick(dt) {
    // The menu stops the world. If you were standing about, the runner keeps breathing
    let vdt = dt, who = player; if (W) vdt = watchStep(dt); else if (shot) { vdt = 0; View.C.near = S.zoom / 100; } else if (playing) { let held = false; if (hall) { const k = on('fwd') || on('back') || on('left') || on('right') || on('jump') || on('dash'); held = Casino.step(dt, k); } if (held) { wish(dt); press.jump = press.dash = press.slide = false; acc = 0; prev = { ...player.p }; } else sim(dt); } else if (!frozen) { if (pageNow === 'wear' || (player.ground && player.speed < 1 && !player.rag)) who = calm; else vdt = 0; } draw(dt, vdt, who); if (grabShot) develop(); Sound.music(playing && !shot, Math.hypot(player.v.x, player.v.y, player.v.z), player.combo, dt, hall ? Casino.duck : 1); if (S.rate && (rateT += dt, ++rateN, rateT > 0.5)) { text('fpsNow', Math.round(rateN / rateT) + ' fps'); rateT = rateN = 0; }
  }
  let rateT = 0, rateN = 0; const quiet = { stamBox: 0 }, dim = (id, full, dt) => { quiet[id] = full ? quiet[id] + dt : 0; css(id, 'opacity', S.dim && quiet[id] > 1.2 ? '0.3' : '1'); }; // what is full steps back
  const calm = Object.assign(Object.create(player), { v: { x: 0, y: 0, z: 0 }, inp: {}, state: 'run', ground: true, dashT: -1, getup: 0, wallRun: 0, ride: 0, hoopT: 0, wall: null, rag: null, crash: null, hang: null, man: null, slide: false, drop: false });
  function sim(dt) {
    const w = wish(dt); acc += dt;
    while (acc >= DT) {
      acc -= DT; prev = { ...player.p }; if (run) World.clock(run.t);
      player.step({ x: w.x, z: w.z, jump: hold.jump, slide: hold.slide, jumpP: press.jump, dashP: press.dash, slideP: press.slide }, DT); press.jump = press.dash = press.slide = false; if (run) { bestCombo = run.going ? Math.max(bestCombo, Math.floor(player.combo)) : 0; run.step(prev, player, DT); } if (!hall) Replay.step(player, View.C, run); if (!playing) break;
      if (Math.hypot(player.p.x - prev.x, player.p.y - prev.y, player.p.z - prev.z) > 6) prev = { ...player.p };
    }
  }
  function draw(dt, vdt, who) {
    const live = playing || !!W, a = playing ? acc / DT : 1, p = player.p, m = k => prev[k] + (p[k] - prev[k]) * a; View.course(run); if (W && run) World.clock(run.t); View.C.late = playing ? 1 - a : 0; { const g = run && !W && !frozen && S.ghost !== false && run.going && !run.done && rivalOf; if (g) Replay.show(g, Replay.when(g, run.t - (1 - a) * DT), rivalP, null, null); View.C.rival = g ? rivalP : null; } View.frame(who, m('x'), m('y'), m('z'), vdt, dt);
    const s = Math.hypot(player.v.x, player.v.y, player.v.z); shown += (s - shown) * Math.min(1, 12 * dt);
    text('speed', Math.round(shown)); $('stamBox').classList.toggle('hot', player.inWindow); $('stamBox').classList.toggle('low', player.stam < TUNE.dashCost - 1e-6); css('stam', 'transform', `scaleX(${(player.stam / TUNE.stamina).toFixed(3)})`); dim('stamBox', player.stam >= TUNE.stamina - 0.01, dt);
    if (playing && !player.rag) { top = Math.max(top, s); if (!run && !hall) explore(dt); if (!tuned()) Feats.step(player, s, dt, run || hall ? undefined : S.found.length); } runHud(); text('stats', `Height ${Math.round(player.p.y)} m\nTop speed ${Math.round(top)}\nZones found ${S.found.length}`);
    if (live) barriers(); comboHud(dt); const hot = View.H.heat, sp = $('speed'); const tone = View.H.s > 18 ? '#' + View.H.col.clone().lerp(WHITE, 0.45).getHexString() : '#fff'; css('speed', 'color', tone); sp.classList.toggle('prism', View.H.prism > 0.5); css('speed', 'transform', `scale(${(1 + hot * 0.25 * Math.min(1, S.wow)).toFixed(2)})`);
    callT -= dt; css('call', 'opacity', callT > 0 && live ? Math.min(1, callT * 4).toFixed(2) : '0');
    if (live) {
      if (player.state === 'run' || player.state === 'wall') { stepD += s * dt; if (stepD > 1.6 + s * 0.11) { stepD = 0; Sound.hiss(420, 200, 0.06, 0.16); } }
      const scrape = player.state === 'slide' && player.ground; if ((bedT -= dt) <= 0 || scrape !== bedWas) { bedT = 0.05; bedWas = scrape; Sound.loop(scrape && !(W && W.pause), player.rag || (W && W.pause) ? 0 : s); }
    }
  }
  // Browsers report frame times with a little noise, which shows as judder at speed. Ride the average, and pay back any difference bit by bit
  let even = 1 / 60, owed = 0;
  function loop(t) {
    const raw = Math.min(0.1, Math.max(0, (t - last) / 1000)); last = t; even += (raw - even) * 0.08; let dt = raw;
    if (Math.abs(raw - even) < even * 0.35 && Math.abs(owed) < 0.02) { const pay = Math.max(-0.05, Math.min(0.05, owed / even)) * even; dt = even + pay; } owed += raw - dt; if (Math.abs(owed) > 0.05) owed = 0;
    tick(dt); requestAnimationFrame(loop);
  }
  if (World.setup(plan())) View.reload();
  if (S.seed !== 7) { World.reseed(S.seed); View.reload(); }
  S.mode = level(S.mode) ? S.mode : ''; if (S.found.length > 4000) S.found.length = 4000; { const m = S.mode; if (S.at) player.safe = { ...S.at }; if (m) enter(m); else { S.mode = ''; drawLevels(); } }
  if (!run && S.at && [S.at.x, S.at.y, S.at.z].every(Number.isFinite)) { player.reset(S.at); player.safe = { ...S.at }; prev = { ...player.p }; } // pick up where you left off
  requestAnimationFrame(loop);
  // Opened by Driftline.exe: a game in its own window needs its own way out
  if (/[?&]app\b/.test(location.search)) { $('quit').hidden = false; $('quit').onclick = () => { save(); window.close(); }; }
  window.game = { page, Feats, Shop, tally: Feats.tally, watch, unwatch, clip, snap, get shot() { return shot; }, get W() { return W; }, S, enter, get run() { return run; }, player, Sound, tick, View, keys, hold, press, start, stop }; // handy in the console
}
