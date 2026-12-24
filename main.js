// Input, sound, HUD, settings, game loop.
{
  const $ = id => document.getElementById(id), body = document.body, player = new Player(), canvas = View.renderer.domElement;
  const keys = new Set(), press = { jump: false, dash: false, slide: false }, hold = { jump: false, dash: false, slide: false };
  // Action, name, default bindings (two slots each)
  const ACTIONS = [['fwd', 'Move forward', 'KeyW', ''], ['back', 'Move back', 'KeyS', ''], ['left', 'Move left', 'KeyA', ''], ['right', 'Move right', 'KeyD', ''], ['jump', 'Jump', 'Space', ''], ['dash', 'Dash', 'ShiftLeft', 'Mouse0'], ['slide', 'Slide, or fall faster', 'KeyC', 'Mouse2'],
    ['ledge', 'Back to last ledge or gate', 'KeyR', ''], ['again', 'Restart level', 'KeyT', ''], ['menu', 'Open menu', '', ''], ['lookL', 'Look left', 'ArrowLeft', ''], ['lookR', 'Look right', 'ArrowRight', ''], ['lookU', 'Look up', 'ArrowUp', ''], ['lookD', 'Look down', 'ArrowDown', '']];
  const freshBinds = () => Object.fromEntries(ACTIONS.map(([a, , x, y]) => [a, [x, y]]));
  let playing = false, sens = 1;

  // ---------- settings ----------
  const STORE = 'driftline3', CAM = { sens: 1, zoom: 100, view: 900, fps: 12, pix: 3, wow: 1, vol: 100, volFx: 100, volBed: 100,
    variety: 24, pats: 100, area: 10, islands: 100, stages: 100, hoopN: 100, deco: 100 }; // sliders that aren't movement
  const S = { ...CAM, fx: true, snd: true, aim: true, main: 'Miami', tune: {}, seed: 7, at: null, found: [] }, DEF = { ...TUNE };
  try {
    const now = localStorage.getItem(STORE), old = JSON.parse(localStorage.getItem('driftline2') || 'null');
    if (now) Object.assign(S, JSON.parse(now));
    else if (old) { // settings from the flat version: keep them, but never below the new defaults for what was turned up, and with the new charge counts
      S.sens = old.sens || 1; S.fps = old.fps || 12; S.fx = old.fx !== false; S.snd = old.snd !== false; S.tune = { ...old.tune };
      for (const k of ['run', 'jump', 'dash', 'boost', 'crash']) if (S.tune[k] < DEF[k]) delete S.tune[k]; for (const k of ['dashes', 'jumps']) delete S.tune[k];
    }
  } catch {}
  if (S.map !== 2) { S.map = 2; S.at = null; S.found = []; } // the world was rebuilt, so old places are gone. Controls and sliders stay
  if (S.v !== 3) { S.v = 3; S.tune = { ...S.tune }; for (const k of ['dash', 'boost']) delete S.tune[k]; } // new defaults for these two win once over old sliders
  if (!Array.isArray(S.found)) S.found = [];
  { const b = freshBinds(), o = S.binds || {}; for (const a in b) if (Array.isArray(o[a])) b[a] = [0, 1].map(i => typeof o[a][i] === 'string' ? o[a][i] : ''); for (const a in b) if (!Array.isArray(o[a])) b[a] = b[a].map(c => Object.keys(o).some(k => k in b && Array.isArray(o[k]) && o[k].includes(c)) ? '' : c); S.binds = b; }
  // Settings, page by page: key, name, least, most, step. fx and snd are switches
  const SHEETS = [['General'], ['camera', 'Camera', [['sens', 'Mouse sensitivity', 0.2, 3, 0.1], ['zoom', 'Camera distance (or scroll in the game)', 40, 300, 5], ['fx', 'Tilt, zoom and speed effects']]],
    ['graphics', 'Graphics', [['pix', 'Pixel size', 1, 8, 1], ['view', 'View distance limit', 300, 1600, 50], ['fps', 'Runner frame rate', 4, 60, 1], ['wow', 'Speed effect strength', 0, 1.6, 0.1], ['aim', 'Show where hoops send you']]],
    ['sound', 'Sound', [['snd', 'Sound'], ['vol', 'Main volume', 0, 100, 5], ['volFx', 'Moves and signals', 0, 100, 5], ['volBed', 'Wind and sliding', 0, 100, 5]]], ['Sandbox'],
    ['colours', 'Colours', [['variety', 'Different colour schemes', 1, 24, 1], ['area', 'Size of each colour area', 4, 20, 1], ['pats', 'Surface patterns %', 0, 100, 5], ['deco', 'Decoration %', 0, 100, 10]]],
    ['layout', 'Layout', [['islands', 'Islands %', 40, 140, 10], ['stages', 'Buildings and obstacles %', 0, 150, 10], ['hoopN', 'Hoops %', 0, 200, 10]]], ['Movement'],
    ['running', 'Running and air', [['run', 'Run speed', 4, 30, 0.5], ['airTurn', 'Air steering', 0.5, 8, 0.1], ['gravDown', 'Fall gravity', 16, 60, 1], ['fall', 'Top fall speed', 25, 100, 1], ['dropPush', 'Fast fall push', 0, 50, 1], ['dropPull', 'Fast fall pull', 0, 160, 5], ['dropMax', 'Fast fall top speed', 30, 120, 1]]],
    ['jumping', 'Jumping', [['jump', 'Jump power', 5, 30, 0.5], ['jumps', 'Air jumps', 0, 10, 1], ['jumpRegen', 'Air jump recharge', 0.4, 6, 0.1]]],
    ['dashing', 'Dashing', [['dash', 'Dash speed', 8, 70, 0.5], ['dashes', 'Dash charges', 1, 10, 1], ['dashRegen', 'Dash recharge', 0.4, 5, 0.1], ['boost', 'Perfect boost', 0, 60, 0.5], ['winEnd', 'Timing window end', 0.6, 1, 0.02]]],
    ['ramps', 'Slides and ramps', [['landPay', 'Clean landing boost', 0, 20, 0.5], ['landWin', 'Clean landing timing (seconds)', 0.03, 0.25, 0.01], ['landSlope', 'Speed from landing on slopes', 0, 30, 1], ['slideFric', 'Slide friction', 0, 8, 0.2], ['slideTurn', 'Slide steering', 0.5, 6, 0.1], ['launch', 'Ramp launch power', 10, 70, 1], ['launchGain', 'Ramp speed bonus', 0, 2, 0.05], ['hoop', 'Hoop strength', 0.2, 2, 0.05]]],
    ['walls', 'Walls and ledges', [['wallTime', 'Wall run time', 0.5, 6, 0.1], ['ledgeKick', 'Ledge slide boost', 0, 14, 0.5], ['crash', 'Crash speed', 12, 80, 1]]],
    ['combo', 'Combo', [['combo', 'Combo speed bonus', 0, 2, 0.1], ['comboTime', 'Combo time', 2, 12, 0.5]]]];
  const SLIDERS = SHEETS.flatMap(s => s[2] || []).filter(s => s.length > 2), SWITCH = { fx: true, snd: true, aim: true };  if (!S.best || typeof S.best !== 'object') S.best = {}; let run = null; // run = the level attempt in progress, or null in the sandbox
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch {} };
  const val = k => k in CAM ? S[k] : TUNE[k];
  function apply() {
    Object.assign(TUNE, DEF); for (const [k, , a, b] of SLIDERS) { const v = S.tune && S.tune[k]; if (!(k in CAM) && Number.isFinite(v)) TUNE[k] = Math.min(b, Math.max(a, v)); }
    for (const k in CAM) if (!Number.isFinite(S[k])) S[k] = CAM[k];
    sens = S.sens; View.C.zoom = S.zoom / 100; View.C.limit = S.view; View.C.fps = S.fps; View.C.wow = S.wow; View.C.pix = Math.max(1, Math.round(S.pix)); makePips(); View.C.fx = S.fx; View.C.aim = S.aim !== false; View.C.pats = S.pats / 100; $('aim').checked = View.C.aim; if (window.game) { drawLooks(); clearTimeout(sandT); sandT = setTimeout(resand, 300); } $('fx').checked = S.fx; $('snd').checked = S.snd;
    for (const [k, , a, b] of SLIDERS) { const el = $('t-' + k); el.value = val(k); el.style.setProperty('--f', (val(k) - a) / (b - a) * 100 + '%'); $('o-' + k).textContent = +(+val(k)).toFixed(2); el.parentNode.lastChild.classList.toggle('same', Math.abs(val(k) - (k in CAM ? CAM[k] : DEF[k])) < 1e-6); } if (window.game) Sound.levels();
  }
  // Charge meters: one shape per charge, filling as it recharges
  let jumpPips = [], dashPips = [];
  function makePips() {
    for (const [id, n] of [['jumps', TUNE.jumps], ['dashes', TUNE.dashes]]) if ($(id).children.length !== n) $(id).innerHTML = '<i><b></b></i>'.repeat(n);
    jumpPips = [...$('jumps').children]; dashPips = [...$('dashes').children];
  }
  $('subs').innerHTML = SHEETS.map(s => s.length < 2 ? `<b>${s[0]}</b>` : `<button data-sheet="${s[0]}">${s[1]}</button>`).join('');
  $('tune').innerHTML = SHEETS.filter(s => s[2]).map(([id, name, rows]) => `<div class="sheet" data-of="${id}"><h3>${name}</h3>${rows.map(([k, n, a, b, s]) => a === undefined ? `<div class="set"><label for="${k}">${n}</label><input type="checkbox" id="${k}"></div>` : `<div class="set"><label for="t-${k}">${n}</label><input type="range" id="t-${k}" min="${a}" max="${b}" step="${s}"><output id="o-${k}"></output><button class="rs" data-r="${k}" aria-label="Reset ${n}">Reset</button></div>`).join('')}<div class="row"><button data-sheetreset="${id}">Reset this page</button><button data-allreset>Reset all settings</button></div></div>`).join('');
  // ---------- sandbox: one colour scheme or many, busy or bare ----------
  // Name, note, then what each one sets. Everything can still be tuned below
  const LOOKS = [['Blank', 'White and light grey. Only ramps, boosts, pads and hoops have colour', { main: 'Blank', variety: 1, pats: 20, deco: 20 }], ['One scheme', 'The same colours everywhere', { variety: 1, pats: 60, deco: 60 }], ['A few', 'Four schemes, calmer surfaces', { variety: 4, pats: 70, deco: 70 }], ['Everything', 'Every scheme, full detail', { variety: 24, pats: 100, deco: 100 }]];
  let sandT = 0;
  $('tune').querySelector('[data-of=colours] h3').insertAdjacentHTML('afterend', '<div class="looks" id="looks"></div><h4>Home colours</h4><div class="pals" id="pals"></div>');
  $('tune').querySelector('[data-of=layout] h3').insertAdjacentHTML('afterend', '<p class="note">100 is the usual amount. Changing islands or buildings takes you back to the start.</p>');
  function drawLooks() {
    const hexed = c => '#' + c.toString(16).padStart(6, '0');
    $('looks').innerHTML = LOOKS.map(([n, d, o], q) => `<button data-look="${q}" aria-pressed="${Object.keys(o).every(k => S[k] === o[k])}"><b>${n}</b><span>${d}</span></button>`).join('');
    $('pals').innerHTML = [PALETTES.blank, ...PALETTES].map(p => `<button data-pal="${p.name}" aria-pressed="${S.main === p.name}"><i>${['top', 'body', 'leaf', 'accent'].map(k => `<u style="background:${hexed(p.c[k])}"></u>`).join('')}</i>${p.name}</button>`).join('');
  }
  $('looks').onclick = e => { const b = e.target.closest('[data-look]'); if (!b) return; e.stopPropagation(); const o = LOOKS[+b.dataset.look][2]; if (!o.main && S.main === 'Blank') S.main = 'Miami'; Object.assign(S, o); apply(); save(); $('looks').querySelector(`[data-look="${b.dataset.look}"]`).focus(); };
  $('pals').onclick = e => { const b = e.target.closest('[data-pal]'); if (!b) return; e.stopPropagation(); S.main = b.dataset.pal; apply(); save(); $('pals').querySelector(`[data-pal="${S.main}"]`).focus(); };
  const plan = () => ({ main: S.main, variety: Math.round(S.variety), area: Math.round(S.area), islands: S.islands / 100, stages: S.stages / 100, hoops: S.hoopN / 100, deco: S.deco / 100 });
  // Rebuild the sandbox if a setting changed it. Colours change around you; a new layout starts you from home
  function resand() {
    clearTimeout(sandT); const { islands, stages } = World.opt; if (!World.setup(plan())) return; const moved = islands !== World.opt.islands || stages !== World.opt.stages;
    if (run) { if (moved) S.at = null; return; } View.reload(); if (moved) { respawn(); S.at = null; save(); } zoneNow = ''; View.region(World.visit(player.p.x, player.p.y, player.p.z), true); View.fill(player);
  }
  const page = n => { for (const e of document.querySelectorAll('[data-for]')) e.hidden = e.dataset.for !== n; for (const e of document.querySelectorAll('[data-page]')) e.dataset.page === n ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current'); $('pages').scrollTop = 0; };
  const sheet = n => { for (const e of document.querySelectorAll('[data-of]')) e.hidden = e.dataset.of !== n; for (const e of document.querySelectorAll('[data-sheet]')) e.setAttribute('aria-current', e.dataset.sheet === n); };
  $('rail').addEventListener('click', e => { const b = e.target.closest('[data-page]'); if (b) page(b.dataset.page); }); $('subs').onclick = e => { const b = e.target.closest('[data-sheet]'); if (b) sheet(b.dataset.sheet); }; sheet('camera');
  const unset = k => { if (k in SWITCH) S[k] = SWITCH[k]; else if (k in CAM) S[k] = CAM[k]; else delete S.tune[k]; };
  $('tune').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.r) unset(b.dataset.r); else for (const s of SHEETS) if (s[2] && (!b.dataset.sheetreset || s[0] === b.dataset.sheetreset) && (s[0] !== 'colours' || (S.main = 'Miami'))) for (const [k] of s[2]) unset(k); apply(); save(); };  if (matchMedia('(prefers-reduced-motion:reduce)').matches && !localStorageHas()) S.fx = false;
  function localStorageHas() { try { return !!localStorage.getItem(STORE); } catch { return false; } }
  $('tune').oninput = e => { if (e.target.type !== 'range') return; const k = e.target.id.slice(2), v = +e.target.value; if (k in CAM) S[k] = v; else S.tune[k] = v; apply(); save(); };
  $('fx').onchange = e => { S.fx = e.target.checked; apply(); save(); };
  $('aim').onchange = e => { S.aim = e.target.checked; apply(); save(); };
  $('snd').onchange = e => { S.snd = e.target.checked; apply(); save(); };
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
  // ---------- input ----------
  const down = a => { if (!hold[a]) press[a] = true; hold[a] = true; }, clear = () => { keys.clear(); for (const k in hold) hold[k] = press[k] = false; };
  // If the browser refuses (it does for a second after Esc), the mouse still steers and the next click tries again
  function lock() { try { const r = canvas.requestPointerLock(); r?.catch?.(() => {}); } catch {} }
  function start() {
    resand(); playing = true; body.classList.add('playing'); document.activeElement?.blur?.(); clear(); Sound.wake();
    lock();
  }
  function stop() { playing = false; if (zoomed) { zoomed = false; S.zoom = Math.round(S.zoom / 5) * 5; apply(); } body.classList.remove('playing'); clear(); Sound.loop(false, 0); if (!run) S.at = { ...player.safe }; save(); if (document.pointerLockElement) document.exitPointerLock(); }
  drawLooks(); $('go').onclick = start; $('restart').onclick = () => { run ? again() : respawn(); start(); };
  $('fresh').onclick = () => { S.seed = 1 + Math.floor(Math.random() * 1e6); S.found = []; World.reseed(S.seed); View.reload(); respawn(); zoneNow = ''; save(); start(); };
  // Every key, mouse button and wheel notch arrives here as one code, e.g. KeyW, Mouse0, WheelUp
  const on = a => S.binds[a].some(c => c && keys.has(c)), bound = c => ACTIONS.find(([a]) => S.binds[a].includes(c))?.[0];
  function codeDown(c) {
    const a = bound(c), fresh = !keys.has(c); keys.add(c); if (!a || !fresh) return;
    if (a in hold) down(a); else if (a === 'ledge') back(); else if (a === 'again') again(); else if (a === 'menu') stop();
  }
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
  addEventListener('mousemove', e => { if (playing) View.look(e.movementX * 0.0024 * sens, e.movementY * 0.0021 * sens); });
  addEventListener('blur', () => { if (playing) stop(); });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && playing) stop(); });

  const padWas = {};
  function gamepad(dt) {
    const g = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!g || !playing) return null;
    const dz = v => Math.abs(v) < 0.16 ? 0 : v, b = i => !!g.buttons[i]?.pressed;
    View.look(dz(g.axes[2]) * 3.2 * dt * sens, dz(g.axes[3]) * 2.2 * dt * sens);
    for (const [a, on] of [['jump', b(0)], ['dash', b(2) || b(5)], ['slide', b(1) || b(6)]]) { if (on && !padWas[a]) down(a); if (!on && padWas[a]) hold[a] = false; padWas[a] = on; }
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
    let ac, out, fxOut, bedOut, noise, slide, wind; const levels = () => { if (!ac) return; const t = ac.currentTime; out.gain.setTargetAtTime(S.vol / 200, t, 0.02); fxOut.gain.setTargetAtTime(S.volFx / 100, t, 0.02); bedOut.gain.setTargetAtTime(S.volBed / 100, t, 0.02); };
    function wake() {
      if (ac) { ac.resume(); return; }
      try { ac = new AudioContext(); } catch { return; }
      out = ac.createGain(); out.connect(ac.destination); fxOut = ac.createGain(); fxOut.connect(out); bedOut = ac.createGain(); bedOut.connect(out); out.gain.value = 0; levels();
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const layer = (type, q) => { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; f.type = type; f.Q.value = q; g.gain.value = 0; n.connect(f).connect(g).connect(bedOut); n.start(); return { f, g }; };
      slide = layer('bandpass', 0.7); wind = layer('lowpass', 0.3);
    }
    const env = (g, v, d) => { const t = ac.currentTime; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); };
    function tone(f, f2, d, v, type = 'sine', wait = 0) { if (!ac || !S.snd) return; const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(fxOut); o.start(t); o.stop(t + d); }
    function hiss(f, f2, d, v) { if (!ac || !S.snd) return; const t = ac.currentTime, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; q.type = 'bandpass'; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, v, d); s.connect(q).connect(g).connect(fxOut); s.start(t, Math.random()); s.stop(t + d); }
    // Two separate beds. Scrape only ever plays while sliding on the ground and cuts off at once; wind is a soft low rumble, saved for real speed.
    const level = { slide: 0, wind: 0 };
    function bed(l, name, v, f, fall) { v = S.snd ? v : 0; const t = ac.currentTime, up = v > level[name]; level[name] = v; l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(v, t, up ? 0.04 : fall); if (v) l.f.frequency.setTargetAtTime(f, t, 0.08); }
    function loop(sliding, s) { if (!ac) return; bed(slide, 'slide', sliding && s > 2 ? Math.min(0.26, 0.04 + s * 0.01) : 0, 500 + s * 26, 0.02); bed(wind, 'wind', Math.max(0, Math.min(0.24, (s - 24) * 0.003 + Math.max(0, s - 60) * 0.004)), 160 + s * 3 + Math.max(0, s - 60) * 14, 0.15); }
    return { wake, tone, hiss, loop, level, levels };
  })();
  const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];

  // ---------- events ----------
  let callT = 0;
  const say = (t, c = '#fff') => { $('call').textContent = t; $('call').style.color = c; callT = 0.75; };
  // Combo readout, top middle
  const cb = $('combo'); let comboShut = 0, comboWas = '';
  function comboHud(dt) {
    const c = player.combo, l = Math.floor(c), live = c > 0; if (live) comboShut = 0.4; else comboShut -= dt; cb.classList.toggle('on', playing && (live || comboShut > 0)); if (!live) return;
    const full = TUNE.comboTime - l * 0.15, key = l + '|' + Math.round((player.mult - 1) * 100); $('comboBar').style.transform = `scaleX(${Math.max(0, Math.min(1, player.comboT / full))})`; $('comboFill').style.transform = `scaleX(${l >= 10 ? 1 : c - l})`; cb.classList.toggle('low', player.comboT < 1.2);
    if (key !== comboWas) { comboWas = key; $('comboN').textContent = l; $('comboUp').textContent = l >= 10 ? 'MAX  +' + key.split('|')[1] + '% speed' : '+' + key.split('|')[1] + '% speed'; cb.style.setProperty('--c', ['#ffffff', '#ffffff', '#8fd0ff', '#5fb4ff', '#a78bff', '#c77bff', '#ff7be0', '#ff6ab0', '#ff9a4d', '#ffc62b', '#fff'][l]); cb.style.setProperty('--z', 1 + l * 0.035); cb.classList.toggle('max', l >= 10); }
  }
  // Speed barriers. Each one is loud once, then has to be earned again by slowing down first
  const BARRIERS = [[View.BARRIER, 'Sound barrier'], [106, 'Hyperspeed'], [130, 'Way too fast']], armed = [true, true, true];
  function barriers() {
    const s = View.H.raw; { const n = armed.findIndex((a, k) => a && s < BARRIERS[k][0]); View.H.next = n < 0 ? 0 : BARRIERS[n][0]; } for (let n = 2; n >= 0; n--) { if (s < BARRIERS[n][0] * 0.7 && !player.rag) armed[n] = true; if (s < BARRIERS[n][0] || !armed[n]) continue; for (let m = 0; m <= n; m++) armed[m] = false; View.barrier(n, player); Sound.tone(52, 30, 0.5, 0.7, 'sine'); Sound.tone(74, 21, 1.2, 0.6, 'triangle', 0.03); say(BARRIERS[n][1], ['#6fe0ff', '#d69bff', '#ff8ad0'][n]); Sound.tone(150 - n * 15, 28, 0.7 + n * 0.2, 0.5, 'sine'); Sound.hiss(2600, 120, 0.7 + n * 0.25, 0.6); Sound.tone(420, 1500 + n * 500, 0.5, 0.08, 'sawtooth', 0.04); break; }
  }
  player.on = (e, d) => {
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
    else if (e === 'jump' || e === 'walljump') Sound.tone(220, 390, 0.11, 0.13);
    else if (e === 'airjump') Sound.tone(330, 620, 0.13, 0.13); else if (e === 'pad') Sound.tone(180, 760, 0.3, 0.25);
    else if (e === 'land') Sound.tone(120, 55, 0.12, Math.min(0.4, d * 0.02)); else if (e === 'mantle') Sound.hiss(900, 500, 0.12, 0.25);
    else if (e === 'grab') Sound.tone(190, 240, 0.08, 0.2, 'square');
    else if (e === 'empty') { const g = $({ jump: 'jumpBox', dash: 'dashBox', stam: 'stamBox' }[d]); g.classList.remove('empty'); void g.offsetWidth; g.classList.add('empty'); Sound.tone(150, 110, 0.1, 0.12, 'square'); }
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
  const MEDALS = [['Prism', 1.12], ['Gold', 1.5], ['Silver', 2.2], ['Bronze', 3.5]], medal = (d, t) => MEDALS.find(m => t <= d.par * m[1]), level = id => Levels.list.find(d => d.id === id), numberOf = d => Levels.list.indexOf(d) + 1;
  function face(yaw) { View.C.yaw = yaw; View.C.pitch = run && run.gates[run.at].look || 0.2; View.C.idle = 0; prev = { ...player.p }; }
  function again() { if (!run) return; run.reset(); face(run.put(player)); top = 0; body.classList.remove('done'); }
  function enter(id) { // '' = sandbox
    const d = level(id); if (!run && !World.course) S.at = { ...player.safe }; S.mode = d ? id : ''; body.classList.remove('done'); body.classList.toggle('level', !!d); body.classList.toggle('open', !!(d && d.open));
    World.load(d || null); View.reload();
    if (d) { run = new Run(World.course); run.on = runEvent; View.region(World.course.zone, true); again(); const el = $('zone'); el.textContent = d.name; el.dataset.new = 'Level ' + numberOf(d); el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
    else { run = null; player.spawn = { x: 0, y: 0, z: 14 }; player.reset(S.at || player.spawn); player.safe = { ...(S.at || player.spawn) }; zoneNow = ''; zoneT = 0; View.region(World.visit(player.p.x, player.p.y, player.p.z), true); face(0); top = 0; }
    View.fill(player); save(); drawLevels(); drawBinds();
  }
  function runEvent(e, n) {
    const d = run.c.def, best = S.best[d.id];
    if (e === 'fall') { back(); say(run.c.def.open ? 'Back you go' : 'Back to the gate', '#ff9c8a'); Sound.tone(300, 120, 0.25, 0.15, 'square'); return; }
    if (e === 'light') { View.event('light', n, player); const k = SCALE[(n - 1) % 5] * (n > 5 ? 2 : 1); Sound.tone(k, k * 1.02, 0.09, 0.05, 'square'); return; }
    if (e === 'miss') { say('Missed the gate, turn back', '#ff9c8a'); callT = 1.8; Sound.tone(240, 150, 0.2, 0.16, 'square'); return; }
    if (e === 'missed') { face(run.put(player, n)); say('Back to the gate, +3 seconds', '#ff9c8a'); callT = 1.4; Sound.tone(300, 120, 0.25, 0.15, 'square'); return; }
    if (e === 'gate') { { const el = $('runG'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } const o = best && best.splits && best.splits.length === run.gates.length && best.splits[n], q = o ? run.t - o : 0; say(o ? (q < 0 ? '-' : '+') + Math.abs(q).toFixed(2) : 'Gate ' + n + ' of ' + (run.gates.length - 1), o ? (q < 0 ? '#7fe0a0' : '#ff9c8a') : '#fff'); [0, 1].forEach(k => Sound.tone(660 * (1 + k * 0.5), 660 * (1 + k * 0.5), 0.18, 0.14, 'triangle', k * 0.08)); return; }
    // Finished
    const t = run.t, m = medal(d, t), was = best && best.t, record = !was || t < was; if (record) { S.best[d.id] = { t, splits: run.splits.map(v => v || 0) }; save(); }
    playing = false; clear(); Sound.loop(false, 0); body.classList.remove('playing'); body.classList.add('done'); if (document.pointerLockElement) document.exitPointerLock(); [1, 1.25, 1.5, 2, 2.5].forEach((k, q) => Sound.tone(523 * k, 523 * k, 0.5, 0.16, 'triangle', q * 0.09));
    $('rName').textContent = 'Level ' + numberOf(d) + ': ' + d.name; $('rTime').textContent = clockText(t); $('rMedal').textContent = m ? m[0] : 'Finished'; $('rMedal').className = 'medal ' + (m ? m[0] : ''); const k = m ? MEDALS.indexOf(m) - 1 : 3;
    $('rNote').textContent = (record ? was ? 'New best, ' + (was - t).toFixed(2) + ' s faster. ' : 'First finish. ' : 'Your best is ' + clockText(was) + '. ') + (k >= 0 ? MEDALS[k][0] + ' is ' + clockText(d.par * MEDALS[k][1]) + '.' : 'Nothing left to beat but yourself.');
    $('rStats').textContent = 'Top speed ' + Math.round(top) + '   Falls ' + run.falls + (d.open ? '' : '   Missed gates ' + run.misses) + '\nBest combo ' + bestCombo; $('rNext').hidden = numberOf(d) >= Levels.list.length; drawLevels(); $($('rNext').hidden ? 'rAgain' : 'rNext').focus();
  }
  let bestCombo = 0;
  function drawLevels() {
    const tile = (id, n, name, pal, best, m) => `<button class="tile${(S.mode || '') === id ? ' on' : ''}" data-level="${id}"><img src="${Previews.get(id, pal)}" alt=""><span>${n ? n + '. ' : ''}${name}</span><em>${best ? `<i class="medal ${m ? m[0] : ''}">${m ? m[0] : 'Finished'}</i>${clockText(best)}` : n ? 'No time yet' : 'No clock'}</em></button>`;
    $('levels').innerHTML = tile('', 0, 'Sandbox', 'Miami') + Levels.list.map((d, n) => { const b = S.best[d.id]; return tile(d.id, n + 1, d.name, d.pal, b && b.t, b && medal(d, b.t)); }).join('');    const d = level(S.mode); $('go').textContent = d ? 'Play level ' + numberOf(d) : 'Play sandbox'; $('restart').textContent = d ? 'Restart level' : 'Back to start'; $('fresh').hidden = !!d;
  }
  $('levels').onclick = e => { const b = e.target.closest('[data-level]'); if (!b) return; enter(b.dataset.level); start(); };
  $('rAgain').onclick = () => { again(); start(); }; $('rNext').onclick = () => { enter(Levels.list[numberOf(run.c.def)].id); start(); }; $('rMenu').onclick = () => { again(); };
  addEventListener('keydown', e => { if (!body.classList.contains('done') || e.repeat) return; if (e.code === 'Escape') again(); else if (S.binds.again.includes(e.code) || S.binds.ledge.includes(e.code)) { again(); start(); } });
  // Points at the next gate, from the edge of the screen if it's out of view
  const aimAt = new THREE.Vector3(); let gateKey = '';
  function runHud() {
    const live = run && playing; if (!run) return; $('runT').textContent = clockText(run.t); const b = S.best[run.c.def.id]; text('runN', b ? 'Best ' + clockText(b.t) : ''); { const N = run.gates.length - 1, key = run.c.def.id + run.at; if (key !== gateKey) { gateKey = key; $('gN').textContent = run.at; $('gAll').textContent = N; $('gLeft').textContent = run.left ? run.left + ' to go' : 'Done'; $('gPips').innerHTML = Array.from({ length: N }, (_, k) => '<i' + (k < run.at ? ' class=ok' : k === run.at ? ' class=now' : '') + '></i>').join(''); } } if (!live) return;
    const g = run.next, p = player.p; aimAt.set(g.p[0], g.p[1] + 6, g.p[2]).applyMatrix4(View.cam.matrixWorldInverse); const off = aimAt.z > 0; aimAt.applyMatrix4(View.cam.projectionMatrix); let x = aimAt.x, y = aimAt.y; if (off) { x = -x; y = -y; } const k = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.62), edge = off || k > 1; if (edge) { x /= k; y /= k; }
    const m = $('mark'); m.style.transform = `translate(${(x + 1) / 2 * innerWidth}px,${(1 - y) / 2 * innerHeight}px) translate(-50%,-50%)`; m.firstChild.style.transform = `rotate(${edge ? Math.atan2(x, y) : Math.PI}rad)`; m.lastChild.textContent = Math.round(Math.hypot(g.p[0] - p.x, g.p[1] - p.y, g.p[2] - p.z)) + ' m';
  }
  function back() { if (run && !run.c.def.open) return face(run.put(player)); player.reset(player.safe); } // R: the last solid spot you stood on
  let zoneNow = '', zoneT = 0; const WHITE = new THREE.Color(0xffffff);
  function explore(dt) {
    zoneT -= dt; if (zoneT > 0) return; zoneT = 0.25; const z = World.visit(player.p.x, player.p.y, player.p.z); if (z.id === zoneNow || player.rag) return; zoneNow = z.id; View.region(z); const fresh = !S.found.includes(z.id);
    if (fresh) { S.found.push(z.id); if (S.found.length > 4000) S.found.shift(); save(); } const el = $('zone'); el.textContent = z.title; el.dataset.new = fresh ? 'New zone' : 'Been here'; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  }
  const fill = (pips, v, id) => pips.forEach((el, i) => { const f = Math.min(1, Math.max(0, v - i)); el.classList.toggle('full', f >= 1); put(id + i + '/' + pips.length, f.toFixed(2), x => { el.firstChild.style.transform = `scaleY(${x})`; }); });

  // ---------- loop: fixed 120 Hz physics, drawn at display rate ----------
  const DT = 1 / 120; let last = performance.now(), acc = 0, prev = { ...player.p }, shown = 0, stepD = 0, bedT = 0, bedWas = false;
  function tick(dt) {
    const w = playing ? wish(dt) : { x: 0, z: 0 }; acc += dt;
    while (acc >= DT) {
      acc -= DT; prev = { ...player.p };
      player.step({ x: w.x, z: w.z, jump: hold.jump, slide: hold.slide, jumpP: press.jump, dashP: press.dash, slideP: press.slide }, DT); press.jump = press.dash = press.slide = false; if (run && playing) { bestCombo = run.going ? Math.max(bestCombo, Math.floor(player.combo)) : 0; run.step(prev, player, DT); }
      if (Math.hypot(player.p.x - prev.x, player.p.y - prev.y, player.p.z - prev.z) > 6) prev = { ...player.p };
    }
    const a = acc / DT, p = player.p, m = k => prev[k] + (p[k] - prev[k]) * a; View.course(run); View.frame(player, m('x'), m('y'), m('z'), dt);
    const s = Math.hypot(player.v.x, player.v.y, player.v.z); shown += (s - shown) * Math.min(1, 12 * dt);
    text('speed', Math.round(shown)); fill(jumpPips, player.jumpC, 'j'); fill(dashPips, player.dashC, 'd'); $('dashes').classList.toggle('hot', player.inWindow); css('stam', 'transform', `scaleX(${player.stam.toFixed(3)})`);
    if (playing && !player.rag) { top = Math.max(top, s); if (!run) explore(dt); } runHud(); text('stats', `Height ${Math.round(player.p.y)} m\nTop speed ${Math.round(top)}\nZones found ${S.found.length}`);
    if (playing) barriers(); comboHud(dt); const hot = View.H.heat, sp = $('speed'); const tone = View.H.s > 18 ? '#' + View.H.col.clone().lerp(WHITE, 0.45).getHexString() : '#fff'; css('speed', 'color', tone); sp.classList.toggle('prism', View.H.prism > 0.5); css('speed', 'transform', `scale(${(1 + hot * 0.25 * Math.min(1, S.wow)).toFixed(2)})`);
    callT -= dt; css('call', 'opacity', callT > 0 && playing ? Math.min(1, callT * 4).toFixed(2) : '0');
    if (playing) {
      if (player.state === 'run' || player.state === 'wall') { stepD += s * dt; if (stepD > 1.6 + s * 0.11) { stepD = 0; Sound.hiss(420, 200, 0.06, 0.16); } }
      const scrape = player.state === 'slide' && player.ground; if ((bedT -= dt) <= 0 || scrape !== bedWas) { bedT = 0.05; bedWas = scrape; Sound.loop(scrape, player.rag ? 0 : s); }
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
  S.mode = level(S.mode) ? S.mode : ''; { const m = S.mode; if (S.at) player.safe = { ...S.at }; if (m) enter(m); else { S.mode = ''; drawLevels(); } }
  if (!run && S.at && [S.at.x, S.at.y, S.at.z].every(Number.isFinite)) { player.reset(S.at); player.safe = { ...S.at }; prev = { ...player.p }; } // pick up where you left off
  requestAnimationFrame(loop);
  // Opened by Driftline.exe: a game in its own window needs its own way out
  if (/[?&]app\b/.test(location.search)) { $('quit').hidden = false; $('quit').onclick = () => { save(); window.close(); }; }
  window.game = { enter, get run() { return run; }, player, Sound, tick, View, keys, hold, press, start, stop }; // handy in the console
}
