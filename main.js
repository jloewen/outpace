// Input, sound, HUD, settings, game loop.
{
  const $ = id => document.getElementById(id), body = document.body, player = new Player(), canvas = View.renderer.domElement;
  const keys = new Set(), press = { jump: false, dash: false, slide: false, trick: false }, hold = { jump: false, dash: false, slide: false, trick: false };
  // Action, name, default bindings (two slots each)
  const ACTIONS = [['fwd', 'Move forward', 'KeyW', ''], ['back', 'Move back', 'KeyS', ''], ['left', 'Move left', 'KeyA', ''], ['right', 'Move right', 'KeyD', ''], ['jump', 'Jump', 'Space', '', 'Pad0', 'Pad5'], ['dash', 'Dash', 'ShiftLeft', 'Mouse0', 'Pad2', 'Pad7'], ['slide', 'Slide, or fall faster', 'KeyC', 'Mouse2', 'Pad1', 'Pad6'], ['trick', 'Trick in the air', 'KeyF', '', 'Pad4', ''],
    ['ledge', 'Back to last ledge or gate', 'KeyR', '', 'Pad3', ''], ['again', 'Restart level', 'KeyT', '', 'Pad8', ''], ['sandbox', 'Sandbox menu', 'KeyG', '', '', ''], ['use', 'Play a game in the Casino', 'KeyE', '', 'Pad3', ''], ['triple', 'Triple pull in the Casino', 'KeyQ', '', 'Pad12', ''], ['puton', 'Put on what you just unlocked', 'KeyX', '', 'Pad12', ''], ['clip', 'Save a clip of the last 45 seconds', 'KeyB', '', 'Pad13', ''], ['photo', 'Photo mode', 'KeyP', '', 'Pad14', ''], ['zoom', 'Camera near, middle or far', 'KeyV', '', 'Pad11', ''], ['menu', 'Open menu', '', ''], ['lookL', 'Look left', 'ArrowLeft', ''], ['lookR', 'Look right', 'ArrowRight', ''], ['lookU', 'Look up', 'ArrowUp', ''], ['lookD', 'Look down', 'ArrowDown', '']];
  const freshBinds = () => Object.fromEntries(ACTIONS.map(([a, , x, y]) => [a, [x, y]])), PADDED = ACTIONS.filter(a => a.length > 4), freshPad = () => Object.fromEntries(PADDED.map(a => [a[0], [a[4], a[5]]]));
  let playing = false, sens = 1;

  // ---------- settings ----------
  const STORE = 'driftline3', CAM = { sens: 1, zoom: 100, view: 900, fps: 12, pix: 3, wow: 1, vol: 100, volFx: 100, volBed: 100, volUi: 80, volMus: 50, ui: 100, hud: 100, padSens: 100, padDead: 15, opStats: 45, opArt: 85, opMeter: 90, opBox: 25,
    variety: 32, pats: 100, area: 10, islands: 100, stages: 100, hoopN: 100, deco: 100 }; // sliders that aren't movement
  const S = { ...CAM, fx: true, snd: true, aim: true, ghost: true, music: true, menuMus: true, safe: false, still: false, dim: true, rate: false, dev: false, flipY: false, rumble: true, ui: 100, main: 'Miami', tune: {}, seed: 7, at: null, found: [] }, DEF = { ...TUNE };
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
  if (!(S.v >= 9) && S.ui !== 100 && S.hud === 100) S.hud = S.ui; // the game's readouts have their own size now
  if (S.v < 10) S.track = 0; // eight new songs, so a song picked from the old five means nothing now
  if (S.v < 8) { S.v = 8; for (const f of Feats.LIST) if (f.was && S.feats[f.id]) S.feats[f.was.replace(' ', ':')] = 1; } // some goals give something stranger now. What they gave before stays yours
  if (S.v < 11) { S.zoom = 100; if (S.music === false) S.menuMus = false; for (const k of ['launch', 'launchGain']) delete S.tune[k]; } // scrolling used to change the saved camera distance, one switch used to cover all music, and ramps work differently now
  if (S.v < 12) S.track = S.v >= 10 && ['still', 'open', 'roof', 'stair', 'light', 'tin', 'bus', 'under'][S.track - 1] || ''; // songs go by name now that players can add and delete them
  if (S.v < 13 && S.volMus > 0) S.volMus = Math.max(5, Math.round(Math.sqrt(S.volMus / 50) * 10) * 5); // the music slider goes a lot louder now, so a saved level moves to where it sounds the same
  S.v = 13;
  { const b = freshBinds(), o = S.binds || {}; for (const a in b) if (Array.isArray(o[a])) b[a] = [0, 1].map(i => typeof o[a][i] === 'string' ? o[a][i] : ''); for (const a in b) if (!Array.isArray(o[a])) b[a] = b[a].map(c => Object.keys(o).some(k => k in b && Array.isArray(o[k]) && o[k].includes(c)) ? '' : c); S.binds = b; }
  // Settings, page by page: key, name, least, most, step. fx and snd are switches
  const SHEETS = [['The basics'], ['basics', 'Main settings', [['sens', 'Mouse sensitivity', 0.2, 3, 0.1], ['zoom', 'Camera distance', 40, 300, 5], ['snd', 'Sound'], ['vol', 'Main volume', 0, 100, 5], ['volMus', 'Music', 0, 100, 5], ['ui', 'Size of menus %', 75, 130, 5], ['hud', 'Size of the display in the game %', 70, 150, 5], ['ghost', 'Race a ghost of your best run'], ['fx', 'Tilt, zoom and speed effects'], ['still', 'Less motion: no camera tilt, zoom, shake or shock waves']]], ['data', 'Saves', []], ['menu', 'Menu colours', []], ['More'],
    ['graphics', 'Graphics', [['pix', 'Pixel size', 1, 8, 1], ['view', 'View distance limit', 300, 1600, 50], ['fps', 'Runner frame rate', 4, 60, 1], ['wow', 'Speed effect strength', 0, 2, 0.1], ['aim', 'Show where hoops send you'], ['safe', 'Colour-blind friendly signals']]],
    ['pad', 'Controller', [['padSens', 'Right stick speed %', 20, 300, 5], ['padDead', 'Dead zone of the sticks %', 5, 40, 1], ['flipY', 'Turn up and down round'], ['rumble', 'Vibration']]], ['hudp', 'In-game display', [['opBox', 'Boxes behind the readouts %', 0, 100, 5], ['opStats', 'Height, top speed and zones %', 0, 100, 5], ['opArt', 'Corner screen %', 0, 100, 5], ['opMeter', 'Speed and stamina %', 0, 100, 5], ['dim', 'Fade the stamina bar when it is full'], ['rate', 'Show the frame rate']]],
    ['sound', 'Sound', [['volFx', 'Moves and signals', 0, 100, 5], ['volBed', 'Wind and sliding', 0, 100, 5], ['volUi', 'Menu clicks', 0, 100, 5], ['music', 'Music while you play'], ['menuMus', 'Music in the menus and on pause']]], ['devs', 'Dev mode', [['dev', 'Unlock everything, with unlimited coins'], ['comboFast', 'A combo makes you faster. Off: it is only a score']]], ['Sandbox'],
    ['colours', 'Colours', [['variety', 'Different colour schemes', 1, 32, 1], ['area', 'Size of each colour area', 4, 20, 1], ['pats', 'Surface patterns %', 0, 100, 5], ['deco', 'Decoration %', 0, 100, 10]]],
    ['layout', 'Layout', [['islands', 'Islands %', 40, 140, 10], ['stages', 'Buildings and obstacles %', 0, 150, 10], ['hoopN', 'Hoops %', 0, 200, 10]]], ['Movement (dev mode)'],
    ['running', 'Running and air', [['run', 'Run speed', 4, 30, 0.5], ['airTurn', 'Air steering', 0.5, 8, 0.1], ['gravDown', 'Fall gravity', 16, 60, 1], ['fall', 'Top fall speed', 25, 100, 1], ['dropPush', 'Fast fall push', 0, 50, 1], ['dropPull', 'Fast fall pull', 0, 160, 5], ['dropMax', 'Fast fall top speed', 30, 120, 1]]],
    ['jumping', 'Jumping', [['jump', 'Jump power', 5, 30, 0.5], ['hop', 'Bunny hop boost', 0, 15, 0.5], ['jumpCost', 'Air jump cost', 0, 3, 0.1]]],
    ['dashing', 'Dashing', [['dash', 'Dash speed', 8, 70, 0.5], ['dashCost', 'Dash cost', 0, 3, 0.1], ['boost', 'Perfect boost', 0, 60, 0.5], ['winEnd', 'Timing window end', 0.6, 1, 0.02]]],
    ['stam', 'Stamina', [['stamina', 'Size of the bar, in dashes', 1, 10, 0.5], ['startStam', 'At the start of a level', 0, 3, 0.1], ['backStam', 'After a fall in a level', 0, 3, 0.1], ['refillRun', 'Won back by a fresh move, in levels', 0, 2, 0.05], ['refill', 'Won back by a fresh move, in the sandbox', 0, 2, 0.05], ['refillRamp', 'Share of that from ramp launches', 0, 1, 0.05], ['refillFast', 'Share left at speed 90 and over, in the sandbox and the Playhouse', 0, 1, 0.05], ['gateRefill', 'Won back at a checkpoint', 0, 3, 0.1], ['stamRegen', 'Sandbox recharge on the ground (seconds)', 0.2, 8, 0.1], ['stamRegenAir', 'Sandbox recharge in the air (seconds)', 0.4, 12, 0.1]]],
    ['ramps', 'Slides and ramps', [['landPay', 'Clean landing boost', 0, 20, 0.5], ['landWin', 'Clean landing timing (seconds)', 0.03, 0.25, 0.01], ['landSlope', 'Speed from landing on slopes', 0, 30, 1], ['slideFric', 'Slide friction', 0, 8, 0.2], ['slideTurn', 'Slide steering', 0.5, 6, 0.1], ['launch', 'Ramp launch power', 10, 70, 1], ['launchGain', 'Ramp speed bonus', 0, 2, 0.05], ['hoop', 'Hoop strength', 0.2, 2, 0.05]]],
    ['walls', 'Walls and ledges', [['wallTime', 'Wall run time', 0.5, 6, 0.1], ['wallBoost', 'Wall jump speed boost', 0, 20, 0.5], ['wallUp', 'Wall jump height', 6, 26, 0.5], ['wallOut', 'Wall jump push', 4, 22, 0.5], ['ledgeKick', 'Ledge slide boost', 0, 14, 0.5], ['crash', 'Crash speed', 12, 80, 1], ['splat', 'Flat-out falling before a hard landing floors you (seconds)', 0.2, 10, 0.1]]],
    ['combo', 'Combo', [['combo', 'Combo speed bonus', 0, 2, 0.1], ['comboTime', 'Combo time', 2, 12, 0.5]]]];
  const SLIDERS = SHEETS.flatMap(s => s[2] || []).filter(s => s.length > 2), SWITCH = { fx: true, snd: true, aim: true, ghost: true, music: true, menuMus: true, safe: false, still: false, dim: true, rate: false, dev: false, flipY: false, rumble: true, comboFast: true };
   if (!S.best || typeof S.best !== 'object') S.best = {}; let run = null, hall = false; // run = the level attempt in progress, or null in the sandbox. hall = in the Casino, which is neither
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch {} };
  const val = k => k in CAM ? S[k] : TUNE[k], tuned = () => SLIDERS.some(([k]) => !(k in CAM) && Math.abs(TUNE[k] - DEF[k]) > 1e-6); // tuned = the movement itself has been changed
  let zoomWas = 0; const homeZoom = () => { View.C.near = View.C.zoom = S.zoom / 100; }; // scrolling only lasts until the next level, fall or trip back to a gate
  function apply() {
    Object.assign(TUNE, DEF); for (const [k, , a, b] of SLIDERS) { const v = S.tune && S.tune[k]; if (!(k in CAM) && Number.isFinite(v)) TUNE[k] = Math.min(b, Math.max(a, v)); }
    for (const k in CAM) if (!Number.isFinite(S[k])) S[k] = CAM[k]; for (const [k, , a, b] of SLIDERS) if (k in CAM) S[k] = Math.min(b, Math.max(a, S[k]));
    sens = S.sens; if (zoomWas !== S.zoom) { zoomWas = S.zoom; homeZoom(); } View.C.limit = S.view; View.C.fps = S.fps; View.C.wow = S.still ? 0 : S.wow; View.C.pix = Math.max(1, Math.round(S.pix)); makePips(); View.C.fx = S.fx && !S.still; body.classList.toggle('nodim', !S.dim); body.classList.toggle('still', S.still); fit(); Feats.dev = !!S.dev; TUNE.comboOff = S.comboFast === false; if (window.game) { drawRail(); if (pageNow === 'wear') drawWear(S.wear); } $('fpsNow').hidden = !S.rate; View.C.aim = S.aim !== false; View.C.pats = S.pats / 100; if (window.game) { drawLooks(); clearTimeout(sandT); sandT = setTimeout(resand, 300); } for (const k in SWITCH) $(k).checked = S[k] !== false;
    for (const [k, , a, b] of SLIDERS) { const el = $('t-' + k); el.value = val(k); el.style.setProperty('--f', (val(k) - a) / (b - a) * 100 + '%'); $('o-' + k).textContent = +(+val(k)).toFixed(2); el.parentNode.lastChild.classList.toggle('same', Math.abs(val(k) - (k in CAM ? CAM[k] : DEF[k])) < 1e-6); } if (window.game) Sound.levels();
  }
  // Menus and readouts grow with the window, so they look the same on a big monitor as on a small one
  // The readouts in the game grow more slowly than the window does: small in the corner of a big one, easy to read in a small one
  function uiSize(v) { const b = Math.max(1, Math.min(3, Math.min(innerWidth / 1500, innerHeight / 860))); return Math.min(b * v / 100, Math.max(b, Math.min(innerWidth / 1150, innerHeight / 640))); } // never so big that the pages stop fitting
  function hudSize(v) { return Math.max(0.78, Math.min(1.8, Math.sqrt(Math.min(innerWidth / 1500, innerHeight / 860)))) * v / 100; }
  // While a size is being dragged nothing on the page moves. A small drawing of the screen and a sample at real size show what it will be
  const sizer = document.createElement('div'); sizer.id = 'sizer'; sizer.hidden = true; document.body.append(sizer); let sizerT = 0;
  function sizing(k, v) {
    clearTimeout(sizerT); sizer.hidden = false; const W = 300, q = W / innerWidth, u = uiSize(k === 'ui' ? v : S.ui), h = hudSize(k === 'hud' ? v : S.hud), box = (x, y, w, t, c) => `<i style="left:${x}px;top:${y}px;width:${w}px;height:${t}px;background:${c}"></i>`, H = innerHeight * q;
    const menu = () => box(0, 0, 236 * u * q, H, '#10152e') + [0, 1, 2, 3, 4].map(n => box(16 * u * q, (90 + n * 56) * u * q, 200 * u * q, 42 * u * q, n ? '#2b3668' : '#ffc62b')).join('') + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (30 + n * 64) * u * q < H ? box((236 + 28) * u * q, (30 + n * 64) * u * q, Math.min(W - 292 * u * q, 700 * u * q), 48 * u * q, '#1d2547') : '').join('');
    const play = () => box(W / 2 - 130 * h * q, H - 120 * h * q, 260 * h * q, 92 * h * q, '#10152ecc') + box(W / 2 - 40 * h * q, H - 108 * h * q, 80 * h * q, 44 * h * q, '#fff') + [0, 1, 2].map(n => box(W / 2 + (-114 + n * 78) * h * q, H - 52 * h * q, 70 * h * q, 12 * h * q, '#3df0ff')).join('') + box(12 * q, 12 * q, 210 * h * q, 84 * h * q, '#10152ecc') + box(W - 262 * h * q, H - 150 * h * q, 250 * h * q, 138 * h * q, '#1f8f96');
    sizer.innerHTML = `<b>${v}%</b><div class="scr" style="width:${W}px;height:${H}px">${k === 'ui' ? menu() : play()}</div><div class="real" style="zoom:${k === 'ui' ? u : h}">${k === 'ui' ? '<span class="btn">A button</span> Text at this size' : '<span class="big">64</span> Speed at this size'}</div><small>${k === 'ui' && u < Math.max(1, Math.min(3, Math.min(innerWidth / 1500, innerHeight / 860))) * v / 100 - 0.01 ? 'As big as fits in this window. ' : ''}Let go to use it</small>`;
  }
  const sized = () => { clearTimeout(sizerT); sizerT = setTimeout(() => { sizer.hidden = true; }, 500); };
  // The corner screen: its size and place come from its own page, how solid it is from the same number as before
  function placeArt() { const o = Art.look, [w, h] = Art.size, z = 2 * o.size / 100, k = Math.min(1, innerWidth * 0.6 / (w * z * hudSize(S.hud)), innerHeight * 0.6 / (h * z * hudSize(S.hud))), el = $('art'); el.style.width = w * z * k + 'px'; el.style.height = h * z * k + 'px'; el.dataset.at = o.place; }
  function corner() { Art.show($('corner'), { pal: () => View.C.pal, sky: () => View.C.sky, area: () => $('zone').textContent || 'Home', song: () => Sound.track, sound: Sound.bands, still: () => S.still, scene: () => Previews.get(run ? run.c.def.id : ''), opacity: () => S.opArt, setOpacity: v => { S.opArt = v; apply(); save(); }, save: o => { S.art = o; Art.set(o); placeArt(); save(); } }, S.art); }
  const ahead = () => { const c = Math.cos(View.C.yaw), q = Math.sin(View.C.yaw); return (run ? run.gates.slice(run.gates.indexOf(run.next)).slice(0, 4).map(g => g.p) : [[0, 0, 14]]).map(g => { const x = (Array.isArray(g) ? g[0] : g.x) - player.p.x, z = (Array.isArray(g) ? g[2] : g.z) - player.p.z; return [x * c - z * q, -(x * q + z * c)]; }); }; // what the radar shows: the next gates, or home
  Art.set(S.art);
  function fit() { placeArt(); const k = Math.min(innerWidth / 1500, innerHeight / 860), css = (n, v) => document.documentElement.style.setProperty(n, v); css('--ui', uiSize(S.ui)); css('--hud', hudSize(S.hud)); css('--box', S.opBox / 100); css('--ostats', S.opStats / 100); css('--oart', S.opArt / 100); css('--ometer', S.opMeter / 100); }
  addEventListener('resize', fit);
  // The stamina bar has a piece for every dash it holds. A piece is only bright once it is full, so what you can spend shows at a glance
  // Stamina you win leaves the runner as sparks that fly into the bar. The more of it, the more sparks
  const bits = []; let bitN = 0, wonSum = 0; function won(n) {
    wonSum += n; const k = Math.min(5, Math.floor(wonSum / 0.09)); if (!k || S.still) return; wonSum = 0; const b = $('stamBar').getBoundingClientRect(); if (!b.width) return;
    const end = b.left + b.width * Math.min(1, player.stam / TUNE.stamina), y1 = b.top + b.height / 2, x0 = innerWidth / 2, y0 = innerHeight * 0.56;
    for (let i = 0; i < k; i++) { if (bits.length < 12) { const e = document.createElement('i'); e.className = 'bit'; body.append(e); bits.push(e); } const e = bits[bitN++ % 12], a = Math.random() * 6.28, r = 26 + Math.random() * 40, x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r, at = (p, q, s) => `translate(${p.toFixed(0)}px,${q.toFixed(0)}px) scale(${s})`; e.getAnimations().forEach(g => g.cancel());
      const g = e.animate([{ transform: at(x0, y0, 0.4), opacity: 0 }, { transform: at(x, y, 1.3), opacity: 1, offset: 0.25, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: at(end, y1, 0.8), opacity: 1 }], { duration: 420 + i * 45, easing: 'ease-out' }); if (i === k - 1) g.onfinish = () => $('stamBar').animate([{ filter: 'brightness(1.9)' }, { filter: 'none' }], 220); }
  }
  let pipWas = -1; function drawPips() {
    const v = player.stam / Math.max(0.1, TUNE.dashCost), q = Math.round(v * 100); if (q === pipWas) return; const L = $('stamBar').children, last = L.length - 1, size = k => k < last ? 1 : +L[last].style.flexGrow || 1;
    for (let k = 0; k <= last; k++) { const f = Math.max(0, Math.min(1, (v - k) / size(k))), full = f > 0.995; L[k].firstChild.style.transform = `scaleX(${f.toFixed(3)})`; if (full !== L[k].classList.contains('full')) { L[k].classList.toggle('full', full); } } pipWas = q;
  }
  function makePips() {
    const n = Math.max(0.1, TUNE.stamina / Math.max(0.1, TUNE.dashCost)), c = Math.min(30, Math.ceil(n - 1e-6)); if ($('stamBar').children.length !== c) $('stamBar').innerHTML = '<i><s></s></i>'.repeat(c); $('stamBar').lastChild.style.flexGrow = Math.max(0.2, n - c + 1); pipWas = -1;
  }
  $('tune').innerHTML = SHEETS.filter(s => s[2]).map(([id, name, rows]) => `<div class="sheet" data-of="${id}"><h3>${name}</h3>${rows.map(([k, n, a, b, s]) => a === undefined ? `<div class="set"><label for="${k}">${n}</label><input type="checkbox" id="${k}"></div>` : `<div class="set"><label for="t-${k}">${n}</label><input type="range" id="t-${k}" min="${a}" max="${b}" step="${s}"><output id="o-${k}"></output><button class="rs" data-r="${k}" aria-label="Reset ${n}">Reset</button></div>`).join('')}<div class="row"><button data-sheetreset="${id}">Reset this page</button><button data-allreset>Reset all settings</button></div></div>`).join('');
  // ---------- sandbox: one colour scheme or many, busy or bare ----------
  // Name, note, then what each one sets. Everything can still be tuned below
  const LOOKS = [['Blank', 'White and light grey. Only ramps, boosts, pads and hoops have colour', { main: 'Blank', variety: 1, pats: 20, deco: 20 }], ['One scheme', 'The same colours everywhere', { variety: 1, pats: 60, deco: 60 }], ['A few', 'Four schemes, calmer surfaces', { variety: 4, pats: 70, deco: 70 }], ['Everything', 'Every scheme, full detail', { variety: 32, pats: 100, deco: 100 }]];
  let sandT = 0;
  $('tune').querySelector('[data-of=colours] h3').insertAdjacentHTML('afterend', '<div class="looks" id="looks"></div><h4>Home colours</h4><div class="pals" id="pals"></div>');
  $('tune').querySelector('[data-of=hudp] h3').insertAdjacentHTML('afterend', '<div class="row first"><button id="toCorner">Change the corner screen</button><span class="note">What it shows, its frame, colours and effects</span></div>'); $('toCorner').onclick = () => page('corner');
  $('tune').querySelector('[data-of=devs] h3').insertAdjacentHTML('afterend', '<p class="note">For looking round. Your real coins, goals and prizes are kept as they are, and come back when you turn this off.</p>');
  $('tune').querySelector('[data-of=layout] h3').insertAdjacentHTML('afterend', '<div class="row first"><button id="fresh">New world</button><span class="note">Builds a different sandbox and starts you at its home.</span></div><p class="note">100 is the usual amount. Changing islands or buildings takes you back to the start.</p>');
  for (const id of ['running', 'jumping', 'dashing', 'stam', 'ramps', 'walls', 'combo']) $('tune').querySelector(`[data-of=${id}] h3`).insertAdjacentHTML('afterend', '<p class="note">The game is built around the usual values, and odd ones can make a level impossible. Times set with changed values are marked.</p>');
  $('t-volMus').parentNode.insertAdjacentHTML('afterend', '<h4>Track</h4><div class="pals" id="tracks"></div>');
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  // The song a level always plays: the one you gave it, or the one its maker did. '' leaves it to chance
  const songOf = d => { const id = !d ? '' : d.mine ? d.song : S.songs && S.songs[d.id.split('~')[0]]; return id && Songs.get(id) ? id : ''; }, songFor = () => run ? songOf(run.c.def) : '';
  function drawTracks() { $('tracks').innerHTML = [['', 'Play them all'], ...Songs.all.map(t => [t.id, t.name])].map(([k, n]) => `<button data-track="${esc(k)}" aria-pressed="${(S.track || '') === k}">${esc(n)}</button>`).join(''); }
  $('tracks').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.track = b.dataset.track; save(); drawTracks(); $('tracks').querySelector('[aria-pressed=true]').focus(); };
  Songs.on(() => { if (S.track && !Songs.get(S.track)) { S.track = ''; save(); } drawTracks(); });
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
  // The extras stay out of sight until a few levels are done. Dev mode shows everything
  const EXTRA = { wear: [2, 'Wardrobe'], slot: [3, 'Casino'], corner: [4, 'Corner screen'], maker: [5, 'Level designer'], music: [5, 'Music editor'], endless: [3, 'Endless run'] }, beaten = () => Levels.list.filter(d => S.best && S.best[d.id]).length, opened = k => !EXTRA[k] || !!S.dev || beaten() >= EXTRA[k][0];
  // One level open in each category to begin with. The first you finish there opens two more, and every one after that another
  const lockOf = d => { const c = Levels.catOf(d); if (!c || S.dev || (S.best && S.best[d.id])) return 0; const l = c.levels(), i = l.indexOf(d), n = l.filter(q => S.best && S.best[q.id]).length; return i < (n ? n + 2 : 1) ? 0 : Math.max(1, i - 1) - n; };
  // The menu: one bar along the top that never moves, and under it the pages of the part you are in. 's:name' is a sheet of the settings
  const ICON = { home: '000010000,000111000,001111100,011111110,111111111,011111110,011000110,011000110,011000110', levels: '110000000,111100000,111111000,111111100,111111000,111100000,110000000,110000000,110000000', sand: '000010000,000111000,001111100,000111000,000010000,111000111,111100111,111111111,111111111', casino: '001111100,011111110,111000111,110111011,110111011,110111011,111000111,011111110,001111100', you: '000111000,000111000,000111000,001111100,011111110,010111010,000111000,001101100,011000110', prog: '111111111,101111101,101111101,011111110,001111100,000111000,000010000,000111000,001111100', make: '000000011,000000111,000001110,000011100,100111000,111110000,011100000,111100000,110110000', opts: '000111000,010111010,001111100,111000111,111000111,111000111,001111100,010111010,000111000', lock: '000111000,001000100,001000100,011111110,011111110,011101110,011101110,011111110,000000000' };
  const icon = k => `<svg class="ic" viewBox="0 0 9 9" aria-hidden="true"><path d="${ICON[k].split(',').map((r, y) => [...r].map((c, x) => c === '1' ? `M${x} ${y}h1v1h-1z` : '').join('')).join('')}"/></svg>`;
  let pageNow = 'home'; const MOVES = ['running', 'jumping', 'dashing', 'stam', 'ramps', 'walls', 'combo'];
  const PARTS = { home: ['Home', [['home', 'Overview'], ['how', 'How to play']]], levels: ['Levels', [['levels', 'Levels']]], sand: ['Sandbox', [['sandbox', 'Things to do'], ['runs', 'Endless and marathons'], ['s:colours', 'World colours'], ['s:layout', 'World layout']]], casino: ['Casino', [['slot', 'Prizes and chances']]], you: ['Runner', [['wear', 'Wardrobe'], ['corner', 'Corner screen']]], prog: ['Progress', [['goals', 'Goals'], ['trophies', 'Trophies and records']]], make: ['Create', [['maker', 'Level designer'], ['music', 'Music editor'], ['replays', 'Replays']]], opts: ['Settings', [['s:basics', 'Main'], ['controls', 'Controls'], ['s:pad', 'Controller'], ['s:menu', 'Menu colours'], ['s:graphics', 'Graphics'], ['s:sound', 'Sound'], ['s:hudp', 'In-game display'], ['s:data', 'Saves'], ['s:devs', 'Dev mode'], ...MOVES.map(k => ['s:' + k, SHEETS.find(s => s[0] === k)[1]]), ['wipe', 'Clear progress']]] };
  const partOf = n => Object.keys(PARTS).find(k => PARTS[k][1].some(q => q[0] === n)) || 'home', shutPage = n => !opened(n);
  function drawRail() {
    $('toCorner').parentNode.hidden = !opened('corner'); const part = partOf(pageNow), dot = S.news ? '<i class="dot" title="New"></i>' : '', on = v => v ? ' aria-current="page"' : '';
    $('tops').innerHTML = Object.entries(PARTS).map(([k, [name, l]]) => { const no = l.every(q => shutPage(q[0])); return `<button data-part="${k}"${on(k === part)}${no ? ' class="no"' : ''}>${icon(no ? 'lock' : k)}<span>${name}</span>${k === 'prog' ? dot : ''}</button>`; }).join('');
    const l = PARTS[part][1].filter(q => !MOVES.includes(q[0].slice(2)) || S.dev || tuned());
    $('nav').innerHTML = part === 'levels' ? cats().map(([k, n, , ids]) => `<button data-cat="${k}"${on(k === catNow)}>${n}${k === 'most' ? '' : ` <small>${ids.filter(d => bestOf(d)).length}/${ids.length}</small>`}</button>`).join('') : l.length > 1 ? l.map(([k, n]) => `<button data-page="${k}"${on(k === pageNow)}${shutPage(k) ? ' class="no"' : ''}>${shutPage(k) ? icon('lock') : ''}${n}${k === 'goals' ? dot : ''}</button>`).join('') : '';
    $('nav').hidden = !$('nav').innerHTML; $('mCoins').textContent = S.dev ? 'Unlimited' : Shop.coins(S.coins || 0); $('mStars').textContent = Object.values(S.stars || {}).reduce((n, v) => n + [1, 2, 4].filter(k => v & k).length, 0);
  }
  const page = n => {
    if (n === 'settings') n = 's:basics'; const from = pageNow, no = shutPage(n), sh = n.startsWith('s:') ? n.slice(2) : ''; pageNow = n; if (from !== n) { if (from === 'maker' && Maker.open) Maker.close(); if (from === 'music') Studio.close(); if (from === 'wear' || from === 'slot') unpark(); }
    if (no) { const [need, name] = EXTRA[n]; $('locked').innerHTML = `${icon('lock')}<h3>${name}</h3><p>Opens when you have finished ${need} levels. You have finished ${beaten()}.</p><u><s style="width:${beaten() / need * 100}%"></s></u><button class="go" data-part="levels">Go to the levels</button>`; }
    else { if (n === 'home') drawHome(); if (n === 'levels') drawLevels(); if (n === 'slot') drawSlot(); if (n === 'goals') { drawGoals(); save(); } if (n === 'sandbox') drawSand(); if (n === 'runs') drawRuns(); if (n === 'trophies') drawTrophies(); if (n === 'wear') { drawWear(S.wear); park({ yaw: 0, pitch: 0.1, dist: 3.4, y: 1, side: 0.27, solid: true }); View.C.show.yaw = faceYaw() + wearYaw; } if (n === 'music') Studio.show(); if (n === 'replays') drawReplays(); if (sh) sheet(sh); }
    body.classList.toggle('wearing', n === 'wear' && !no); body.classList.toggle('picking', n === 'levels'); const show = no ? 'locked' : sh ? 'settings' : n; for (const e of document.querySelectorAll('[data-for]')) e.hidden = e.dataset.for !== show; drawRail(); $('pages').scrollTop = 0; if (n === 'corner' && !no) corner();
  };
  let dataShow = () => {}; const sheet = n => { if (n === 'data') dataShow(); if (n === 'menu') drawThemes(); for (const e of document.querySelectorAll('[data-of]')) e.hidden = e.dataset.of !== n; };
  const goPart = k => { page(PARTS[k][1].find(q => !shutPage(q[0]))?.[0] || PARTS[k][1][0][0]); $('tops').querySelector('[aria-current]')?.focus(); };
  $('menu').addEventListener('click', e => { const b = e.target.closest('[data-part],[data-page],[data-cat]'); if (!b) return; const d = b.dataset; if (d.part) goPart(d.part); else if (d.page) { page(d.page); $('nav').querySelector('[aria-current]')?.focus(); } else { catNow = d.cat; info = null; if (pageNow !== 'levels') page('levels'); else { drawLevels(); drawRail(); } $('nav').querySelector('[aria-current]')?.focus(); } });
  const home = () => { page('home'); $('tops').querySelector('[aria-current]')?.focus(); };
  addEventListener('keydown', e => { if (e.code === 'Escape' && !playing && !e.defaultPrevented && !W && !body.classList.contains('done') && pageNow !== 'home' && !listen) { e.preventDefault(); home(); } });

  // ---------- the colours of the menus: four colours make a whole scheme, and the rest is mixed from them ----------
  const THEMES = [['Midnight', '161c3a', 'ffd23f', 'ff6f57', '6fe0ff'], ['Sunset', '2b1430', 'ffb03a', 'ff4f7a', 'ff9a6a'], ['Deep sea', '06262f', '6ff0d0', 'ff8a5c', '4fc3ff'], ['Forest', '14261c', 'd9e84f', 'ff8b3d', '7fe0a0'], ['Ember', '1c1210', 'ff8a2a', 'ff3f3f', 'ffd08a'], ['Grape', '241440', 'ff8ae0', '8a6cff', '9ad4ff'], ['Arcade', '08080f', '39ff88', 'ff2f8e', '35d6ff'], ['Mono', '181a1f', 'ffffff', 'c9ced8', '9aa3b2'], ['Paper', 'f4ecdc', 'c8501e', 'e0563c', '2a7f8f'], ['Snow', 'eaf1f8', '2a62d8', 'f0566a', '1f97b8'], ['Mint', 'dcf3e6', '0e7a5a', 'f0703c', '1c8fa0'], ['Candy', 'ffe3ee', 'd02a78', '8a4fe0', '2f86d8']], PATS = ['Plain', 'Dots', 'Grid', 'Stripes', 'Checks'];
  const look = () => ({ name: 'Midnight', pat: 'Dots', mine: ['161c3a', 'ffd23f', 'ff6f57', '6fe0ff'], ...(S.menu || {}) }), themeOf = L => L.name === 'Your own' ? L.mine : (THEMES.find(t => t[0] === L.name) || THEMES[0]).slice(1);
  function shades([bg, hi, go, ac]) {
    const n = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)), lum = c => { const [r, g, b] = c.map(v => (v / 255) ** 2.2); return r * 0.21 + g * 0.72 + b * 0.07; }, B = n(bg), light = lum(B) > 0.2, F = light ? [24, 28, 48] : [246, 241, 228], T = F.map((v, i) => v * 0.45 + n(ac)[i] * 0.4 + B[i] * 0.15), mix = (a, b, k) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)) + ')', on = h => lum(n(h)) > 0.2 ? '#14182e' : '#ffffff';
    return { ink: '#' + bg, panel: mix(B, T, light ? 0.08 : 0.09), raise: mix(B, T, 0.19), line: mix(B, T, 0.38), text: mix(B, F, 1), soft: mix(B, F, light ? 0.74 : 0.7), deep: light ? mix(B, [0, 0, 0], 0.07) : mix(B, [0, 0, 0], 0.32), gold: '#' + hi, coral: '#' + go, cyan: '#' + ac, on: on(hi), on2: on(ac), on3: on(go) };
  }
  function theme() { const L = look(), c = Object.entries(shades(themeOf(L))); for (const id of ['menu', 'result', 'watch', 'osk', 'sizer', 'padHint']) { const e = $(id); if (e) for (const [k, v] of c) e.style.setProperty('--' + k, v); } $('menu').dataset.pat = L.pat; }
  function drawThemes() {
    const L = look(), T = [...THEMES, ['Your own', ...L.mine]]; $('themes').innerHTML = T.map(([n, ...c]) => { const s = shades(c); return `<button data-theme="${n}" aria-pressed="${L.name === n}"><i style="background:${s.ink};border-color:${s.line}"><u style="background:${s.gold}"></u><u style="background:${s.panel}"></u><u style="background:${s.coral}"></u><u style="background:${s.panel}"></u><u style="background:${s.cyan}"></u><u style="background:${s.raise}"></u></i>${n}</button>`; }).join('');
    $('mineCols').innerHTML = ['Background', 'Highlight', 'Play button', 'Details'].map((n, i) => `<label class="any"><input type="color" data-col="${i}" value="#${themeOf(L)[i]}">${n}</label>`).join(''); $('menuPats').innerHTML = PATS.map(p => `<button data-pat="${p}" aria-pressed="${L.pat === p}">${p}</button>`).join('');
  }
  $('tune').querySelector('[data-of=menu] .row').replaceWith(Object.assign(document.createElement('div'), { innerHTML: '<h4>Colours</h4><div class="themes" id="themes"></div><h4>Make your own</h4><div class="row first" id="mineCols"></div><h4>Pattern behind the menus</h4><div class="tabs" id="menuPats"></div>' }));
  $('tune').querySelector('[data-of=menu]').addEventListener('click', e => { const d = e.target.closest('button')?.dataset; if (!d) return; e.stopPropagation(); const q = d.theme ? { name: d.theme } : d.pat ? { pat: d.pat } : null; if (!q) return; S.menu = { ...look(), ...q }; save(); theme(); drawThemes(); $('tune').querySelector(`[data-${d.theme ? 'theme' : 'pat'}="${d.theme || d.pat}"]`)?.focus(); });
  $('mineCols').oninput = e => { const L = look(), c = [...themeOf(L)]; c[+e.target.dataset.col] = e.target.value.slice(1); S.menu = { ...L, name: 'Your own', mine: c }; theme(); }; $('mineCols').onchange = () => { save(); drawThemes(); }; theme();
  // Clear all progress: a page of its own, which says what goes and what stays. Pressing the button there is the confirmation
  $('wipeYes').onclick = () => {
    for (const k of ['feats', 'stat', 'clean', 'nodash', 'paid', 'best', 'coins', 'spots', 'found', 'news', 'at', 'mode', 'stars', 'betBest', 'race', 'endless', 'mara']) delete S[k];
    S.log = {}; S.jobs = {}; S.wear = { ...S.wear, ...Object.fromEntries(Object.keys(Wear.KINDS).map(k => [k, Wear.DEF[k]])) }; for (const k in S.wear) if (S.wear[k] > 0xffffff) S.wear[k] %= 0x1000000; /* special finishes go too */ save(); Object.keys(localStorage).filter(k => k.startsWith('driftline-ghost-')).forEach(k => localStorage.removeItem(k)); location.reload();
  };
  $('wipeNo').onclick = () => home();
  // ---------- saves: how much room they take, and a file to carry them in ----------
  { const box = document.createElement('div'), mine = () => Object.keys(localStorage).filter(k => k.startsWith('driftline')), kb = l => (l.reduce((n, k) => n + k.length + localStorage.getItem(k).length, 0) / 1024).toFixed(0) + ' KB'; $('tune').querySelector('[data-of=data] .row').replaceWith(box); let word = '';
    const show = () => { const l = mine(), g = l.filter(k => k.startsWith('driftline-ghost-')), r = l.filter(k => k.startsWith('driftline-replay-')); box.innerHTML = `<p>Everything the game keeps on this computer: <b>${kb(l)}</b>. ${r.length} replays take ${kb(r)} and ${g.length} ghosts take ${kb(g)}. Replays are only kept when you say so.</p><div class="row"><button data-d="ghosts"${g.length ? '' : ' disabled'}>Delete ghosts</button><button data-d="out">Back up to a file</button><button data-d="in">Restore from a file</button></div><p class="note" role="status">${word}</p><input type="file" accept=".json,application/json" hidden>`; };
    dataShow = () => { word = ''; show(); };
    box.onclick = e => { const d = e.target.dataset.d; if (d === 'ghosts') { mine().filter(k => k.startsWith('driftline-ghost-')).forEach(k => localStorage.removeItem(k)); word = 'Ghosts deleted. Your best times are still there.'; show(); }
      else if (d === 'out') { save(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ driftline: 1, data: Object.fromEntries(mine().map(k => [k, localStorage.getItem(k)])) })], { type: 'application/json' })); a.download = 'driftline-saves.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); word = 'Saved to your downloads.'; show(); } else if (d === 'in') box.querySelector('input').click(); };
    box.onchange = async e => { const f = e.target.files[0]; if (!f) return; const was = Object.fromEntries(mine().map(k => [k, localStorage.getItem(k)])); try { const o = JSON.parse(await f.text()), l = Object.entries(o.data).filter(([k, v]) => k.startsWith('driftline') && typeof v === 'string'); if (o.driftline !== 1 || !l.length) throw 0; l.forEach(([, v]) => JSON.parse(v)); mine().forEach(k => localStorage.removeItem(k)); l.forEach(([k, v]) => localStorage.setItem(k, v)); location.reload(); } catch { mine().forEach(k => localStorage.removeItem(k)); for (const k in was) localStorage.setItem(k, was[k]); word = 'That is not a Driftline backup. Nothing was changed.'; show(); } }; show(); }
  const unset = k => { if (k in SWITCH) S[k] = SWITCH[k]; else if (k in CAM) S[k] = CAM[k]; else delete S.tune[k]; };
  $('tune').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.r) unset(b.dataset.r); else for (const s of SHEETS) if (s[2] && (!b.dataset.sheetreset || s[0] === b.dataset.sheetreset) && (s[0] !== 'colours' || (S.main = 'Miami'))) for (const [k] of s[2]) unset(k); apply(); save(); };  if (matchMedia('(prefers-reduced-motion:reduce)').matches && !localStorageHas()) S.still = true;
  function localStorageHas() { try { return !!localStorage.getItem(STORE); } catch { return false; } }
  $('tune').oninput = e => { if (e.target.type !== 'range') return; const k = e.target.id.slice(2), v = +e.target.value; if (k === 'ui' || k === 'hud') { e.target.style.setProperty('--f', (v - e.target.min) / (e.target.max - e.target.min) * 100 + '%'); $('o-' + k).textContent = v; return sizing(k, v); } if (k in CAM) S[k] = v; else S.tune[k] = v; apply(); save(); };
  for (const k of ['ui', 'hud']) { const el = $('t-' + k); el.addEventListener('change', () => { S[k] = +el.value; apply(); save(); sized(); }); el.addEventListener('blur', sized); }
  for (const k in SWITCH) $(k).onchange = e => { S[k] = e.target.checked; apply(); save(); };
  apply();

  // ---------- controls menu ----------
  const label = c => !c ? 'Not set' : ({ Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Mouse3: 'Mouse back', Mouse4: 'Mouse forward', WheelUp: 'Wheel up', WheelDown: 'Wheel down' })[c]
    || c.replace(/^(Key|Digit)/, '').replace(/^Arrow(.+)/, '$1 arrow').replace(/^(Shift|Control|Alt|Meta)(Left|Right)$/, (_, k, s) => s + ' ' + (k === 'Control' ? 'Ctrl' : k)).replace(/^Numpad(.+)/, 'Numpad $1').replace(/([a-z])([A-Z])/g, '$1 $2');
  { const b = freshPad(), o = S.pad || {}; for (const a in b) if (Array.isArray(o[a])) b[a] = [0, 1].map(i => /^Pad\d+$/.test(o[a][i]) && o[a][i] !== 'Pad9' ? o[a][i] : ''); if (S.pad && !o.trick) for (const a in b) if (a !== 'trick') b[a] = b[a].map(c => c === 'Pad4' ? '' : c); S.pad = b; } // the trick button took over the left bumper
  // Whatever tells the player what to press goes through these, so it always names the thing in their hands
  let listen = null, swallow = '', bindTab = 'keys'; const words = { move: () => Pad.on ? 'Left stick' : ['fwd', 'left', 'back', 'right'].map(a => label(S.binds[a].find(Boolean))).join(' ').replace(/^(\w) (\w) (\w) (\w)$/, '$1$2$3$4'), look: () => Pad.on ? 'the right stick' : 'the mouse', zoomer: () => Pad.on ? names('zoom') : 'Wheel, or ' + names('zoom') };
  const names = a => words[a] ? words[a]() : Pad.on && S.pad[a] ? S.pad[a].filter(Boolean).map(Pad.name).join(' or ') || 'Not set' : S.binds[a].filter(Boolean).map(label).join(' or ') || 'Not set';
  const keyLabel = c => label(c); function drawBinds(note = '') { $('sandkey').innerHTML = Pad.on && !(S.pad.sandbox || []).some(Boolean) ? '' : `<b>${esc(names('sandbox'))}</b>Sandbox menu`;
    const P = bindTab === 'pad', from = P ? S.pad : S.binds, label = c => P && c ? Pad.name(c) : keyLabel(c); $('bindTabs').innerHTML = [['keys', 'Keyboard and mouse'], ['pad', 'Controller']].map(([k, n]) => `<button data-bt="${k}" aria-pressed="${k === bindTab}">${n}</button>`).join('');
    $('binds').innerHTML = (P ? '<span>Move and look</span><div class="slot"><b>Left stick</b></div><div class="slot"><b>Right stick</b></div>' : '') + (P ? PADDED : ACTIONS).map(([a, n]) => `<span>${n}</span>` + [0, 1].map(i => { const c = from[a][i], l = listen && listen[0] === a && listen[1] === i; return `<div class="slot"><button data-a="${a}" data-i="${i}" class="${l ? 'wait' : c ? '' : 'none'}" aria-label="${n}, ${i ? 'second' : 'first'} binding: ${label(c)}">${l ? 'Press…' : label(c)}</button>${c && !l ? `<button class="x" data-x="${a}" data-i="${i}" aria-label="Clear ${label(c)} from ${n}">×</button>` : ''}</div>`; }).join('')).join('');
    $('bindNote').textContent = note || (P ? listen ? `Press a button on the controller. ${Pad.name('Pad9')} cancels.` : `Choose a box, then press the button you want there. ${Pad.name('Pad9')} always opens the menu.` : listen ? 'Press a key, a mouse button or the wheel. Esc cancels.' : 'Click a box, then press what you want there. Esc always opens the menu.');
    for (const e of document.querySelectorAll('[data-k]')) e.textContent = names(e.dataset.k);
  }
  const other = (a, b) => ['use', 'triple'].includes(a) !== ['use', 'triple'].includes(b); // the lever's buttons are only for the Casino, so there they may share
  function capture(c) {
    const [a, i] = listen; listen = null; let note = ''; if (bindTab === 'pad') {
      if (c && c.startsWith('Pad')) { for (const [b, n] of PADDED) if (!other(a, b)) S.pad[b] = S.pad[b].map((o, j) => { if (o !== c || (b === a && j === i)) return o; if (b !== a) note = `${Pad.name(c)} moved here from ${n}.`; return ''; }); S.pad[a][i] = c; save(); }
      drawBinds(note); return $('binds').querySelector(`[data-a="${a}"][data-i="${i}"]`).focus();
    }
    if (c) {
      for (const [b, n] of ACTIONS) S.binds[b] = S.binds[b].map((o, j) => { if (o !== c || (b === a && j === i)) return o; if (b !== a) note = `${label(c)} moved here from ${n}.`; return ''; }); // one input, one job
      S.binds[a][i] = c; save(); if (/^(Control|Meta)/.test(c)) note = 'Careful: the browser closes the tab on Ctrl+W, and a game can’t stop it.';
    }
    drawBinds(note); $('binds').querySelector(`[data-a="${a}"][data-i="${i}"]`).focus();
  }
  $('binds').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) { (bindTab === 'pad' ? S.pad : S.binds)[b.dataset.x][+b.dataset.i] = ''; save(); } else listen = [b.dataset.a, +b.dataset.i]; drawBinds(); };
  $('bindTabs').onclick = e => { const b = e.target.closest('button'); if (b) { bindTab = b.dataset.bt; listen = null; drawBinds(); $('bindTabs').querySelector('[aria-pressed=true]').focus(); } };
  $('bindReset').onclick = () => { if (bindTab === 'pad') S.pad = freshPad(); else S.binds = freshBinds(); listen = null; save(); drawBinds('Controls are back to the defaults.'); };
  // While waiting for a binding, take the input before anything else on the page sees it
  const grab = (type, f) => addEventListener(type, e => { if (f(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, passive: false });
  grab('keydown', e => { swallow = ''; if (!listen) return false; swallow = 'keyup'; capture(e.code === 'Escape' ? '' : e.code || ''); return true; });
  grab('mousedown', e => { swallow = ''; if (!listen) return false; swallow = e.button ? 'contextmenu' : 'click'; capture('Mouse' + e.button); return true; });
  grab('wheel', e => { if (!listen || !e.deltaY) return false; capture(e.deltaY < 0 ? 'WheelUp' : 'WheelDown'); return true; });
  for (const t of ['keyup', 'click', 'contextmenu']) grab(t, () => { if (swallow !== t) return false; swallow = ''; return true; });
  grab('mouseup', e => !playing && e.button > 2);
  drawBinds();
  // ---------- pages that show something off beside them: the camera is parked, and dragging the empty side turns it ----------
  let frozen = false, fin = null; const park = o => { View.C.show = o; }, unpark = () => { View.C.show = View.C.blend = null; frozen = false; if (fin) { fin = null; View.C.act = null; View.party(0); } };
  const faceYaw = () => { const v = player.v, s = Math.hypot(v.x, v.z); return View.facing ? View.facing() : s > 0.6 ? Math.atan2(v.x, v.z) : 0; };
  { let grab = null; const st = $('stage'); st.onpointerdown = e => { grab = [e.clientX, e.clientY]; st.setPointerCapture(e.pointerId); }; st.onpointerup = st.onpointercancel = () => { grab = null; };
    st.onpointermove = e => { const s = View.C.show; if (!grab || !s) return; s.yaw -= (e.clientX - grab[0]) * 0.007; s.pitch = Math.max(-0.3, Math.min(1.45, s.pitch + (e.clientY - grab[1]) * 0.005)); grab = [e.clientX, e.clientY]; if (frozen) turned = { yaw: s.yaw - spotYaw, pitch: s.pitch }; };
    st.onwheel = e => { const s = View.C.show; if (!s) return; e.preventDefault(); s.dist = Math.max(frozen ? 12 : 1.6, Math.min(frozen ? 400 : 8, s.dist * Math.exp(Math.max(-150, Math.min(150, e.deltaY)) * 0.0013))); }; }
  // ---------- input ----------
  const down = a => { if (!hold[a]) press[a] = true; hold[a] = true; }, clear = () => { keys.clear(); for (const k in hold) hold[k] = press[k] = false; };
  // If the browser refuses (it does for a second after Esc), the mouse still steers and the next click tries again
  let begun = false; function lock() { if (Pad.on) return; try { const r = canvas.requestPointerLock(); r?.catch?.(() => {}); } catch {} }
  function start() {
    begun = true; unpark(); resand(); playing = true; acc = 0; prev = { ...player.p }; if (run && tuned()) run.mod = true; body.classList.add('playing'); document.activeElement?.blur?.(); clear(); Sound.wake();
    lock();
  }
  function stop() { keepWay(); playing = false; snap(false); body.classList.remove('playing'); clear(); Sound.loop(false, 0); if (!run && !hall) S.at = { ...player.safe }; save(); if (document.pointerLockElement) document.exitPointerLock(); backToPage(); }
  const backToPage = () => { if (pageNow === 'maker' && Maker.open) { showOwn(Maker.get(Maker.id), null); drawRail(); } else page('home'); };
  drawLooks(); $('go').onclick = () => { if (newcomer()) enter('first'); start(); }; $('toLevels').onclick = () => { if (newcomer()) return start(); const d = run && run.c.def, c = d && Levels.catOf(d); enter(''); if (c) { catNow = c[0]; info = pickOf(d.id.split('~')[0]); page('levels'); } else page('home'); }; $('restart').onclick = () => { if (run) run.drill = null; run ? again() : respawn(); start(); };
  $('fresh').onclick = () => { stopJob(); S.seed = 1 + Math.floor(Math.random() * 1e6); S.found = []; World.reseed(S.seed); View.reload(); respawn(); zoneNow = cellNow = ''; save(); start(); };
  // Every key, mouse button and wheel notch arrives here as one code, e.g. KeyW, Mouse0, WheelUp
  const on = a => S.binds[a].some(c => c && keys.has(c)) || !!S.pad[a] && S.pad[a].some(c => c && keys.has(c));
  const bound = c => { if (!c.startsWith('Pad')) return ACTIONS.find(([a]) => S.binds[a].includes(c))?.[0]; const l = PADDED.filter(([a]) => S.pad[a].includes(c)).map(a => a[0]), lever = a => a === 'use' || a === 'triple'; return hall ? l.find(lever) || l[0] : (found.length && l.includes('puton') ? 'puton' : l.find(a => !lever(a))); };
  const ZOOMS = [0.7, 1, 1.6]; function zoomStep() { const k = View.C.zoom / (S.zoom / 100), i = ZOOMS.findIndex(z => z > k + 0.05); View.C.zoom = ZOOMS[i < 0 ? 0 : i] * S.zoom / 100; }
  function codeDown(c) {
    if (shot && (c === 'Mouse0' || c === 'Pad0' || c === 'Pad7')) { grabShot = true; return; } if (shot && c === 'Pad1') return snap(false);
    const a = bound(c), fresh = !keys.has(c); keys.add(c); if (!a || !fresh) return;
    if (a in hold) down(a); else if (a === 'ledge') back(); else if (a === 'use') { if (hall) Casino.use(); } else if (a === 'triple') { if (hall) Casino.use(3); } else if (a === 'puton') putOn(); else if (a === 'again') again(); else if (a === 'clip') clip(); else if (a === 'photo') { snap(!shot); } else if (a === 'zoom') zoomStep(); else if (a === 'menu') stop(); else if (a === 'sandbox' && !run && !hall) { stop(); page('sandbox'); }
  }
  // Photo mode: everything stops, the bars go, and you look round and zoom as you like. Click keeps the picture
  let shot = false, grabShot = false; function snap(on) { shot = on; clear(); body.classList.toggle('photo', on); }
  function develop() { grabShot = false; Feats.add('photos'); const big = document.createElement('canvas'), k = Math.max(1, Math.round(1920 / canvas.width)), g = big.getContext('2d'); big.width = canvas.width * k; big.height = canvas.height * k; g.imageSmoothingEnabled = false; g.drawImage(canvas, 0, 0, big.width, big.height); big.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'driftline ' + new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-') + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Picture saved to your downloads'); }); }
  function codeUp(c) { keys.delete(c); for (const a in hold) if (hold[a] && !on(a)) hold[a] = false; }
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
  const zoomBy = d => { View.C.zoom = Math.max(0.4, Math.min(3, View.C.zoom * Math.exp(Math.max(-150, Math.min(150, d)) * 0.0013))); };
  const wheelT = {};
  addEventListener('wheel', e => { if (!playing || !e.deltaY) return; const c = e.deltaY < 0 ? 'WheelUp' : 'WheelDown'; if (!bound(c)) return zoomBy(e.deltaY * (e.deltaMode ? 33 : 1)); codeDown(c); clearTimeout(wheelT[c]); wheelT[c] = setTimeout(() => codeUp(c), 120); });
  addEventListener('contextmenu', e => { if (playing) e.preventDefault(); });
  addEventListener('mousemove', e => { if (playing) mouse(e.movementX, e.movementY, e.timeStamp); });
  // Windows browsers now and then report one mouse step of half a screen that never happened, which would throw the view round by a quarter turn. A step far bigger than the ones
  // before it is held back until the next: a real flick carries on the same way and nothing is lost, a false one is dropped
  let pace = 0, paceT = 0, held = null; const turn = (x, y) => { if (!(hall && Casino.cine > 0.5)) View.look(x * 0.0024 * sens, y * 0.0021 * sens); };
  function mouse(x, y, t) {
    const m = Math.hypot(x, y); pace *= Math.exp(-Math.max(0, t - paceT) / 120); paceT = t;
    if (held) { const h = held; held = null; if (t - h.t < 80 && m > h.m * 0.25 && x * h.x + y * h.y > 0.7 * m * h.m) { pace = Math.max(pace, h.m, m); turn(h.x + x, h.y + y); return; } }
    if (m > 120 && m > pace * 4 + 60) { held = { x, y, m, t }; return; }
    pace = Math.max(pace, m); turn(x, y);
  }
  addEventListener('blur', () => { if (playing) stop(); });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && playing) stop(); });

  function wish(dt) {
    const k = a => on(a) ? 1 : 0, g = Pad.move;
    let sx = k('right') - k('left') + g[0], sy = k('back') - k('fwd') + g[1];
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
    // ---------- music: songs.js has the songs and the instruments. Here: which one plays, how fast, and which layers your speed has earned ----------
    const STAY = 48; let mus, ear, hear, game, menu, desk = null, lift = 0, over = 0, turn = [], change = false; // STAY: how many bars each song plays on shuffle
    const nextTrack = () => { change = true; }; // a new level brings the next song
    // Every song that is in the game once in a random order, then again, never the same one twice running
    const deal = () => { turn = turn.filter(id => Songs.get(id) && Songs.inGame(Songs.get(id))); if (!turn.length) { turn = Songs.game.map(t => [Math.random(), t.id]).sort((a, b) => a[0] - b[0]).map(q => q[1]); if (turn.length > 1 && game.song && turn[0] === game.song.id) turn.push(turn.shift()); } return Songs.get(turn.shift()); };
    // Two decks, one for the game and one for the menus, so pausing fades across and the level's song picks up where it was
    const deck = () => { const g = ac.createGain(), band = Songs.band(ac, noise); g.gain.value = 0; band.out.connect(g).connect(mus); return { g, band, song: null, n: 0, at: 0, marks: null }; };
    function run(d, on, vol, pick, fast, second) {
      const t = ac.currentTime, back = on && d.on && vol > d.vol * 1.04; d.g.gain.setTargetAtTime(on ? vol : 0, t, back ? 0.07 : on ? 0.4 : 0.15); d.on = on; d.vol = vol; // back = coming up out of a dip, which is quick if (!on) { d.at = 0; return; } if (d.at < t) d.at = t + 0.05;
      while (d.at < t + 0.15) { if (d.n % 16 === 0 || !d.song) { const s = pick(d); if (s) { d.song = s; d.n = 0; d.band.use(s, d.at); } } if (!d.song) { d.at = 0; return; } if (d.marks) { d.marks.push([d.at, d.n]); if (d.marks.length > 60) d.marks.shift(); } const step = 15 / (d.song.bpm * (0.96 + fast * 0.08 + second * 0.05)); d.band.play(d.n++, d.at, step, fast, second); d.at += step; }
    }
    function music(live, speed, combo, dt, duck = 1, idle = false) {
      if (!ac) return; if (!mus) { mus = ac.createGain(); mus.connect(out); ear = ac.createAnalyser(); ear.fftSize = 1024; ear.smoothingTimeConstant = 0.55; hear = new Uint8Array(512); mus.connect(ear); game = deck(); menu = deck(); }
      const on = S.snd && S.volMus > 0, loud = v => (v / 50) ** 2 / 3, vol = loud(S.volMus); // 50 is the usual level, 100 is four times that
      if (live) { const k = Math.min(1, speed / 70 + combo * 0.05), q = Math.max(0, Math.min(1, (speed - 60) / 55)); lift += (k - lift) * Math.min(1, dt * (k > lift ? 1.5 : 0.3)); over += (q - over) * Math.min(1, dt * (q > over ? 1.8 : 0.45)); }
      if (live && desk) desk.on = false; const trying = !!desk && desk.on;
      // The one chosen in Settings, or each in turn. They change over on a bar line
      run(game, on && live && S.music && (songFor() || S.track || Songs.game.length > 0), vol * duck, d => { const own = Songs.get(songFor()) || Songs.get(S.track), now = d.song && Songs.get(d.song.id), go = own ? own !== d.song : !d.song || now !== d.song || !Songs.inGame(now) || change || d.n >= STAY * 16; change = false; return go && (own || deal()); }, lift, over);
      run(menu, on && idle && !live && S.menuMus && !trying && !Studio.open, vol * 0.8, d => { const m = Songs.menu; return m !== d.song && m; }, 0.6, 0); if (!Songs.menu && menu.song) { menu.song = null; menu.g.gain.setTargetAtTime(0, ac.currentTime, 0.1); }
      if (desk) run(desk, trying && S.snd, loud(Math.max(S.volMus, 32)), () => null, Math.min(1, desk.speed / 70), Math.max(0, Math.min(1, (desk.speed - 60) / 55)));
    }
    // The music editor's own deck. try plays a song from the top, or swaps the one playing for a changed version without missing a beat. beat is the sixteenth you can hear now
    const studio = { try(song, fresh, speed) { wake(); music(false, 0, 0, 0); if (!desk) { desk = deck(); desk.marks = []; } if (fresh) { desk.n = 0; desk.marks = []; if (desk.at < ac.currentTime) desk.at = 0; } desk.song = song; desk.speed = speed; desk.on = true; desk.band.use(song, ac.currentTime); }, stop() { if (desk) desk.on = false; }, set speed(v) { if (desk) desk.speed = v; }, get on() { return !!desk && desk.on; }, get silent() { return !S.snd; },
      get beat() { if (!desk || !desk.on) return -1; let n = -1; for (const m of desk.marks) if (m[0] <= ac.currentTime) n = m[1]; return n; } };
    // How loud each pitch in the music is, low to high, 0 to 1, for the picture in the corner. False when there is nothing to hear
    const loudest = new Float32Array(64).fill(90); function bands(L) { if (!ear || !game.at && !menu.at && !(desk && desk.at)) return false; ear.getByteFrequencyData(hear); let any = 0; for (let k = 0; k < L.length; k++) { const a = Math.floor(1.6 ** (k * 0.46)), b = Math.max(a + 1, Math.floor(1.6 ** ((k + 1) * 0.46))); let m = 0; for (let i = a; i < b && i < 512; i++) m = Math.max(m, hear[i]); loudest[k] = Math.max(28, m, loudest[k] - 0.15); L[k] = (m / loudest[k]) ** 2.4; any += m; } return any > 0; }
    return { wake, tone, hiss, ui, loop, level, levels, music, bands, nextTrack, studio, get track() { return game && game.at ? game.song.name : menu && menu.at ? menu.song.name : null; } };
  })();
  drawTracks(); Studio.link(Sound);
  const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];

  // Every button, switch and slider in the menus makes its sound here, wherever it lives. Pressing is one half of the click and letting go the other
  { let over = null, pressed = 0, slid = null; const btn = e => e.target.closest?.('button'), at = e => e.clientX ? e.clientX / innerWidth : 0.5, idle = () => !playing;
    document.addEventListener('pointerover', e => { const b = e.target.closest?.('button,input,.tile'); if (b !== over) { over = b; if (b && idle() && e.pointerType === 'mouse' && !b.disabled && !e.buttons) Sound.ui('hover', at(e)); } });
    document.addEventListener('pointerdown', e => { if (!idle() || e.target === canvas) return; Sound.wake(); if (btn(e) && !btn(e).disabled) { pressed = performance.now(); Sound.ui('down', at(e)); } }, true);
    document.addEventListener('click', e => { const b = btn(e); if (!b || !idle()) return; Sound.wake(); const d = b.dataset, x = at(e); if (performance.now() - pressed > 1500) Sound.ui('down', x); pressed = 0;
      Sound.ui(d.back !== undefined || d.cat === '' || ['toLevels', 'rMenu', 'wExit'].includes(b.id) ? 'back' : ['go', 'restart', 'rAgain', 'rNext', 'fresh'].includes(b.id) || d.level !== undefined ? 'go' : d.page || d.part || d.cat || d.info || d.tab ? 'page' : 'up', x); }, true);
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
  // Vibration: how strong, how sharp, how long
  const RUMBLE = { crash: [1, 0.6, 320], impact: [0.8, 0.7, 180], launch: [0.5, 0.5, 220], perfect: [0.25, 0.7, 110], hoop: [0.2, 0.5, 120], dash: [0.1, 0.35, 70], pad: [0.4, 0.3, 120], empty: [0, 0.4, 60] };
  player.on = (e, d) => {
    if (playing) { const r = RUMBLE[e] || (e === 'land' && d > 14 ? [Math.min(0.8, d / 60), 0.2, 110] : null); if (r) Pad.rumble(...r); }
    if (playing && !hall) { Replay.event(e, d); if (!tuned()) Feats.event(e, d); if (e === 'combo') { if (!peak) peakAt = Replay.secs; peak = Math.max(peak, d.level, 1); } else if (e === 'comboEnd') bank(); }
    if (e === 'combo') { if (d.up) { $('comboMove').textContent = d.name; cb.classList.remove('hit'); void cb.offsetWidth; cb.classList.add('hit'); const n = 392 * 2 ** (d.level / 12 * 2); Sound.tone(n, n, 0.12, 0.1, 'square'); Sound.tone(n * 1.5, n * 1.5, 0.2, 0.08, 'square', 0.07); if (d.level === 10) { [1, 1.25, 1.5, 2].forEach((k, i) => Sound.tone(523 * k, 523 * k, 0.4, 0.14, 'triangle', 0.1 + i * 0.08)); say('Max combo', '#ffc62b'); } } return; }
    if (e === 'comboEnd') return;
    if (e === 'launch') { const n = 200 + Math.min(500, d * 5); Sound.tone(n, n * 3, 0.55, 0.25, 'triangle'); Sound.hiss(400, 3200, 0.7, 0.5); }
    View.event(e, d, player);
    if (e === 'hoop') { const n = SCALE[Math.min(7, player.chain - 1)] || 523; Sound.tone(n * 1.5, n * 2, 0.25 + d * 0.1, 0.16 + d * 0.03, 'triangle'); if (d > 1) { Sound.tone(n * 0.75, n * 2.2, 0.3 + d * 0.12, 0.14, 'triangle', 0.05); Sound.hiss(500, 1600 + d * 900, 0.2 + d * 0.15, 0.2 + d * 0.1); } if (d > 2) say('Mega hoop', '#ff5cb0'); } else if (e === 'boost') Sound.hiss(600, 2600, 0.35, 0.45); else if (e === 'thread') { const k = 660 * Math.min(2, 1 + player.threads * 0.12); Sound.tone(k, k * d, 0.25, 0.2, 'triangle'); Sound.hiss(900, 3000, 0.25, 0.25); say(d > 1 ? 'Bullseye' : 'Threaded', d > 1 ? '#ff5cb0' : '#ffa024'); } else if (e === 'rush') { Sound.hiss(400, 3200, 0.9, 0.5); Sound.tone(110, 440, 0.8, 0.2, 'triangle'); say('Speed ramp', '#ffc62b'); } else if (e === 'slow') say(`Speed ${d | 0}, dashes not counted. This ramp needs 28. Take the way beside it`, '#ff9c8a');
    if (e === 'perfect') {
      const n = SCALE[Math.min(7, player.chain - 1)] || 523; Sound.tone(n, n, 0.35, 0.22, 'triangle'); Sound.tone(n * 1.5, n * 1.5, 0.45, 0.16, 'triangle', 0.06); Sound.hiss(700, 3000, 0.4, 0.4);
      if (player.chain > 2) say(({ dash: 'Perfect', wall: 'Perfect kick', land: 'Clean landing', ledge: 'Ledge slide', pad: 'Perfect bounce' })[d] + (player.chain > 1 ? ' ×' + player.chain : ''), '#ffc62b');
    } else if (e === 'miss') { say(d); Sound.tone(260, 180, 0.12, 0.12); }
    else if (e === 'dash') Sound.hiss(500, 1900, 0.28, 0.4); else if (e === 'drop') Sound.hiss(1500, 320, 0.2, 0.3);
    else if (e === 'grind') { Sound.tone(880, 1320, 0.09, 0.1, 'square'); Sound.hiss(2600, 4200, 0.12, 0.25); } else if (e === 'ceil') Sound.tone(300, 520, 0.14, 0.12);
    else if (e === 'trick') Sound.hiss(700, 2200, 0.2, 0.18); else if (e === 'trickDone') Sound.tone(660, 990, 0.12, 0.12, 'triangle');
    else if (e === 'drifting') Sound.tone(520 * d, 640 * d, 0.1, 0.1, 'square'); else if (e === 'drift') { Sound.tone(440, 1100, 0.3, 0.16, 'triangle'); Sound.hiss(500, 2400, 0.35, 0.35); }
    else if (e === 'hop') { const k = 330 + d * 60; Sound.tone(k, k * 1.5, 0.08, 0.1, 'square'); }
    else if (e === 'jump' || e === 'walljump') Sound.tone(220, 390, 0.11, 0.13);
    else if (e === 'airjump') Sound.tone(330, 620, 0.13, 0.13); else if (e === 'pad') Sound.tone(180, 760, 0.3, 0.25);
    else if (e === 'land') Sound.tone(120, 55, 0.12, Math.min(0.4, d * 0.02)); else if (e === 'mantle') Sound.hiss(900, 500, 0.12, 0.25);
    else if (e === 'grab') Sound.tone(190, 240, 0.08, 0.2, 'square');
    else if (e === 'won') won(d);
    else if (e === 'empty') { const g = $('stamBox'); g.classList.remove('empty'); void g.offsetWidth; g.classList.add('empty'); Sound.tone(150, 110, 0.1, 0.12, 'square'); }
    else if (e === 'impact') { Sound.tone(150, 40, 0.18, 0.5); Sound.hiss(1400, 200, 0.18, 0.6); }
    else if (e === 'crash') { say(['Bonk', 'Splat', 'Ouch', 'Crunch'][Math.random() * 4 | 0], '#ff7f68'); [0, 0.1, 0.2, 0.3].forEach((w, i) => Sound.tone(420 - i * 80, 300 - i * 60, 0.1, 0.12, 'square', w)); }
    else if (e === 'getup') Sound.tone(240, 420, 0.12, 0.1, 'square');
  };
  let top = 0;
  function respawn() { player.reset(); player.safe = { ...player.spawn }; View.C.yaw = 0; View.C.pitch = 0.2; top = 0; homeZoom(); }
  // Touch the page only when something on it really changes
  const was = new Map(), put = (k, v, f) => { if (was.get(k) !== v) { was.set(k, v); f(v); } }, text = (id, v) => put(id, v, x => { $(id).textContent = x; }), css = (id, p, v) => put(id + p, v, x => { $(id).style[p] = x; });
  // ---------- levels ----------
  const clockText = t => Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60).toFixed(2), hex = c => '#' + c.toString(16).padStart(6, '0');
  // One line about each level, for the list
  const MEDALS = [['Prism', 1], ['Gold', 1.25], ['Silver', 1.6], ['Bronze', 2.2]], medal = (d, t) => MEDALS.find(m => t <= d.par * m[1]), level = id => Levels.list.find(d => d.id === id) || (id === 'casino' ? Casino.def : Endless.get(id) || Levels.twist(id) || Maker.get(id)), nextOf = d => { const o = Levels.order(), i = o.indexOf(d); if (i < 0) return null; const c = Levels.catOf(d), l = o.slice(i + 1).concat(o.slice(0, i)).filter(q => !lockOf(q)), fresh = l.filter(q => !S.best[q.id]); return fresh.find(q => Levels.catOf(q) === c) || fresh[0] || l[0] || null; }, titleOf = d => { const c = Levels.catOf(d); return c ? c[1] + ' ' + (c.levels().indexOf(d) + 1) : d.base ? titleOf(d.base) : d.endless ? 'Sandbox' : 'Your level'; }, real = d => !!d && !d.mine && !d.base && !d.endless; // real = one of the game's own levels, as it was made
  function face(yaw) { homeZoom(); View.C.yaw = yaw; View.C.pitch = run && run.gates[run.at].look || 0.2; View.C.idle = 0; prev = { ...player.p }; }
  // Practice: start behind any gate at any speed, as often as you like. Nothing is recorded. The place comes from your best run if there is one, otherwise from the line through the level
  let lastWay = null; const keepWay = () => { if (run && run.c.def.mine && !W && Replay.secs > 2) lastWay = { id: run.c.def.id, pts: Replay.line(Replay.take(), 3) }; }; // the last run through a level being made, for its map
  function drill() {
    if (fin) unpark(); const { n, speed } = run.drill, g = run.gates[n], d = run.c.def, b = bestOf(d), G = Replay.loadGhost(d.id), own = G && b && b.splits && b.splits[n] && (G.rev || 1) === Levels.rev(d) ? G : null, want = speed * 1.15 + 5; bank(); Replay.reset(); text('runD', ''); run.reset(); run.mod = tuned(); run.at = n - 1; rivalOf = own;
    let at = null, dir = null, lead = 0; const near = q => Math.hypot(q.x - g.p[0], q.z - g.p[2], g.n[1] ? q.y - g.p[1] : 0);
    if (own) { const s = Replay.when(own, b.splits[n]), most = Math.min(6, b.splits[n] - (b.splits[n - 1] || 0) - 0.15); let far = 0, was = null; for (let k = 0.1; k < most; k += 0.05) { Replay.show(own, s - k, rivalP, null, null); const p = rivalP.p, v = rivalP.v, V = Math.hypot(v.x, v.y, v.z); if (was) far += Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z); was = { ...p }; if (V > 3 && !rivalP.rag && !rivalP.crash && (rivalP.ground || !at || !at.ground)) { at = { ...p, ground: rivalP.ground }; dir = { x: v.x / V, y: rivalP.ground ? 0 : v.y / V, z: v.z / V }; lead = k; } if (far > want) break; } }
    if (!at && g.n[1]) for (let up = Math.min(40, want); up > 7 && !at; up -= 6) for (let k = 0; k < 33 && !at; k++) { const r = k ? 6 + (k - 1 >> 3) * 5 : 0, x = g.p[0] + Math.cos(k * 0.7854) * r, z = g.p[2] + Math.sin(k * 0.7854) * r; if (!g.zones || g.zones.some(q => x > q[0] && x < q[2] && z > q[1] && z < q[3])) if ([[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].every(([a, c]) => !World.below(x + a, g.p[1] + up + 3, z + c, up + 6))) { at = { x, y: g.p[1] + up, z }; dir = { x: 0, y: -1, z: 0 }; } }
    if (!at) { const R = run.c.route; let far = 0; for (let k = Math.min(g.route, R.length - 1); k > Math.max(0, run.gates[n - 1].route) && far < want; k--) { const a = R[k], z = R[k - 1], l = Math.hypot(a[0] - z[0], a[2] - z[2]) || 1; for (let u = 1; u < l && far + u < want; u += 2) { const x = a[0] + (z[0] - a[0]) * u / l, y = a[1] + (z[1] - a[1]) * u / l, w = a[2] + (z[2] - a[2]) * u / l, h = World.below(x, y + 3, w, 6); if (h && near({ x, y, z: w }) > 3) { at = { x, y: h.h + 0.05, z: w }; dir = { x: (a[0] - z[0]) / l, y: 0, z: (a[2] - z[2]) / l }; } } far += l; } }
    if (!at) { const [x, y, z] = g.stand; at = { x, y, z }; dir = { x: g.n[0], y: 0, z: g.n[2] }; }
    player.reset({ x: at.x, y: at.y + 0.03, z: at.z }); player.v = { x: dir.x * speed, y: dir.y * speed, z: dir.z * speed }; const flat = Math.hypot(dir.x, dir.z); player.dir = flat > 0.1 ? { x: dir.x / flat, z: dir.z / flat } : { x: -Math.sin(g.yaw), z: -Math.cos(g.yaw) }; player.stam = Math.min(TUNE.stamina, 1.5); player.spawn = { x: g.stand[0], y: g.stand[1], z: g.stand[2] }; player.safe = { ...player.spawn };
    run.splits = b && b.splits ? run.gates.map((_, k) => k < n ? b.splits[k] || 0 : 0) : run.gates.map(() => 0); run.t = Math.max(0, (b && b.splits && b.splits[n] || 0) - (lead || near(at) / Math.max(5, speed))); run.going = true; top = 0; face(flat > 0.1 ? Math.atan2(-dir.x, -dir.z) : g.yaw); View.fill(player, 120); body.classList.remove('done');
  }
  function practise(d, n, speed) { enter(d.id); if (n > 0) { run.drill = { n, speed }; drill(); } start(); }
  // Stars: how you ran, next to how fast. 1 = no falls and no missed gates, 2 = a combo of 6, 4 = both of those in a gold run
  const STARS = ['No falls, no missed gates', 'A combo of 6', 'Both, in a gold run'], starRow = d => { const s = S.stars && S.stars[d.id] || 0; return `<i class="stars" title="Stars: ${STARS.filter((_, k) => s & 1 << k).join('. ') || 'none yet'}">${STARS.map((_, k) => `<u class="${s & 1 << k ? 'on' : ''}">&#9733;</u>`).join('')}</i>`; };
  function starsFor(m) { const a = !run.falls && !run.misses, b = bestCombo >= 6; return (a ? 1 : 0) | (b ? 2 : 0) | (a && b && m && MEDALS.indexOf(m) < 2 ? 4 : 0); }
  // The bet you are running with. It is paid for as you set off, so stopping or starting over loses it
  let bet = null; const dropBet = () => { if (bet) { bet = null; toast('The bet is lost'); } };
  function betOn(d, n) { if (!S.dev && S.coins < n) return; enter(d.id); if (!S.dev) S.coins -= n; bet = { id: d.id, n }; save(); start(); say('Bet ' + n + ': beat ' + clockText(d.par * 1.25), '#ffc62b'); callT = 2; }
  // How often, how long and how well each level has been played
  const logOf = d => { S.log = S.log || {}; return S.log[d.id] = S.log[d.id] || { n: 0, f: 0, x: 0, s: 0, r: [] }; };
  // Who you race: the first rival you have not beaten, your own best run, one you picked, or a friend's code. -1 = your best, 0 Prism to 3 Bronze
  const timeOf = (d, k) => d.par * MEDALS[k][1], beatenBy = d => { const b = bestOf(d); return b ? MEDALS.findIndex((_, k) => b.t <= timeOf(d, k)) : -1; }, raceOf = d => { const p = S.race && S.race[d.id]; if (p !== undefined && p !== null) return p; if (!d.par || !Rivals.has(d)) return -1; const b = beatenBy(d); return b === 0 ? -1 : b < 0 ? 3 : b - 1; };
  function ghostFor(d) { const fits = g => g && (g.rev || 1) === Levels.rev(d) ? g : null; const f = fits(Replay.loadGhost('rival:' + d.id)); if (f) return f; const k = raceOf(d); return k >= 0 && Rivals.has(d) ? Rivals.get(d, k, timeOf(d, k)) : fits(Replay.loadGhost(d.id)) || (!(S.race && S.race[d.id] === -1) && Rivals.has(d) && beatenBy(d) === 0 ? Rivals.get(d, 0, timeOf(d, 0)) : null); }
  // The endless run: the clock runs down, gates give some back, and when it is empty that was it
  const freshEndless = () => { enter(Endless.fresh()); start(); };
  function endlessStep(dt) { if (!run.going || run.done) return; run.clock -= dt; if (run.clock <= 0) endlessOver(); }
  // The board at the end, for the two that are not about one level
  function board(name, big, note, stats, coins, tier) {
    playing = false; clear(); Sound.loop(false, 0); body.classList.remove('playing'); body.classList.add('done'); lastRun = null; $('rWatch').hidden = rSave.hidden = !!mara; if (S.dev) coins = 0; if (coins) { S.coins += coins; Feats.add('coins', coins); } save(); if (document.pointerLockElement) document.exitPointerLock();
    $('rName').textContent = name; $('rTime').textContent = big; $('rMedal').textContent = ''; $('rMedal').className = 'medal'; $('rCoins').hidden = !coins; $('rCoins').textContent = '+' + Shop.coins(coins) + ' coins'; $('rNote').textContent = note; $('rStars').innerHTML = ''; $('rStats').innerHTML = stats.map(([a, b]) => `<span>${a} <b>${b}</b></span>`).join(''); $('rCombo').hidden = true; $('rNext').hidden = true; [1, 1.25, 1.5, 2].forEach((k, q) => Sound.tone(523 * k, 523 * k, 0.5, 0.16, 'triangle', q * 0.09)); ending(tier, false, true); drawLevels(); $('rAgain').focus();
  }
  function endlessOver() {
    run.done = true; const n = run.at, R = run.c.route, m = Math.round(R.slice(1, run.gates[n].route + 1).reduce((s, p, k) => s + Math.hypot(p[0] - R[k][0], p[1] - R[k][1], p[2] - R[k][2]), 0)), was = S.endless || 0, clean = !tuned(), best = clean && n > was, t = Replay.take(1e9, about(run.c.def, run.t)); if (best) S.endless = n;
    board('Endless run', n + (n === 1 ? ' gate' : ' gates'), best ? was ? `New best. It was ${was}.` : 'Your first best. Every run is a new course.' : `Your best is ${was} gates.`, [['Distance', m.toLocaleString('en') + ' m'], ['Time', clockText(run.t)], ['Falls', run.falls], ['Best combo', bestCombo]], clean ? n + 8 * Math.max(0, n - was) : 0, n > 25 ? 4 : n > 15 ? 3 : n > 8 ? 2 : n > 3 ? 1 : 0); lastRun = t; rSave.textContent = 'Save replay'; rSave.disabled = !t;
  }
  // The marathon: every level of a category in one go, on one clock
  let mara = null, maraGo = false; const maraOpen = c => S.dev || c.levels().every(d => S.best[d.id]);
  function maraEnter() { maraGo = true; enter(mara.list[mara.i].id); maraGo = false; start(); say(`${mara.i + 1} of ${mara.list.length}`); callT = 1.4; }
  function marathon(id) { const c = Levels.CATS.find(q => q[0] === id); if (!c || !maraOpen(c)) return; mara = { c, list: c.levels(), i: 0, t: 0, falls: 0, mod: false }; maraEnter(); }
  function maraOn() {
    const M = mara; M.t += run.t; M.falls += run.falls; M.mod = M.mod || !!run.mod; M.i++; if (M.i < M.list.length) return void setTimeout(() => { if (mara === M) maraEnter(); }, 0);
    S.mara = S.mara || {}; const was = S.mara[M.c[0]], best = !M.mod && (!was || M.t < was); if (best) S.mara[M.c[0]] = +M.t.toFixed(3); M.over = true;
    board('Marathon: ' + M.c[1], clockText(M.t), best ? was ? `New best, ${(was - M.t).toFixed(2)} s faster.` : 'First finish.' : was ? 'Your best is ' + clockText(was) + '.' : 'Not kept, because movement settings are changed.', [['Levels', M.list.length], ['Falls', M.falls]], M.mod ? 0 : !was ? 300 : best ? 50 : 0, best ? 4 : 3); rSave.disabled = true;
  }
  function again() { if (!run) return; if (mara && mara.over) return marathon(mara.c[0]); if (run.c.def.endless) { if (run.t > 0 || run.done) return enter(Endless.fresh()); run.clock = Endless.FIRST; } if (mara && run.t > 0) { mara.t += run.t; mara.falls += run.falls; } if (run.drill) return drill(); if (run.t > 0 && !run.done) dropBet(); run.counted = false; if (fin) unpark(); bank(); Replay.reset(); text('runD', ''); rivalOf = mara || run.c.def.endless ? null : ghostFor(run.c.def); Feats.start(); run.reset(); run.mod = tuned(); face(run.put(player)); top = 0; body.classList.remove('done'); }
  function enter(id, given) { // '' = sandbox
    if (window.game) Sound.nextTrack(); if (fin) unpark();
    stopJob(); if (!maraGo) mara = null; dropBet(); const d = given || level(id); player.light = !!(d && d.light); bank(); Replay.reset(); rivalOf = null; if (!d) id = ''; if (!run && !World.course) S.at = { ...player.safe }; S.mode = d ? id : ''; body.classList.remove('done'); { const was = hall; hall = !!(d && d.hall); if (was) Casino.leave(); body.classList.toggle('hall', hall); } body.classList.toggle('level', !!d && !hall); body.classList.toggle('open', !!(d && d.open && !hall)); body.classList.toggle('endless', !!(d && d.endless));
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
  // ---------- the finish: they stop just past the last gate, the camera goes round them, and how they take it depends on the medal ----------
  // tier: 4 prism, 3 gold, 2 silver, 1 bronze, 0 too slow. A level of your own has no medals, so it counts as silver
  const CHEER = { lean: -6, bend: -10, La: 160, Lo: 48, Le: 12, Ra: 160, Ro: 48, Re: 12, Lh: 10, Lk: 14, Rh: -6, Rk: 10, nod: -20, sq: 1.05 }, REST = { La: 6, Lo: 12, Le: 14, Ra: 6, Ro: 12, Re: 14, Lh: 4, Lk: 4, Rh: -4, Rk: 4 };
  const ACTS = [
    t => ({ ...REST, lean: 10, bend: 20, La: 14, Lo: 3, Le: 6, Ra: 14, Ro: 3, Re: 6, nod: 42, twist: 0, sq: 0.97, ...(t % 5 > 3.4 ? { nod: 36, twist: Math.sin(t * 9) * 9 } : t % 5 < 0.5 ? { bend: 26, nod: 48 } : {}) }), // head down, and now and then a slow shake of it
    t => t % 3 < 1.3 ? { ...REST, La: 96, Lo: 34, Le: 84, Ra: 96, Ro: 34, Re: 84, nod: Math.sin(t * 11) * 9 + 2, sq: 1 - Math.abs(Math.sin(t * 11)) * 0.03 } : { ...REST, La: -14, Lo: 44, Le: 96, Ra: -14, Ro: 44, Re: 96, nod: Math.sin(t * 5) * 8, lean: -3 }, // a clap, hands on hips, a nod: that will do
    t => { const p = t % 1.5; return { ...REST, lean: -4, Ra: p < 0.35 ? 60 : 168, Ro: 12, Re: p < 0.35 ? 120 : 14, La: -14, Lo: 44, Le: 96, nod: p < 0.35 ? 8 : -16, lift: p < 0.35 ? 0 : Math.max(0, Math.sin((p - 0.35) * 5)) * 0.22, sq: p < 0.35 ? 0.94 : 1.04 }; }, // punches the air
    t => { const p = t % 3.2; return p < 1.8 ? { ...CHEER, lift: Math.abs(Math.sin(t * 5.2)) * 0.6 } : { ...REST, lean: -8, La: 150, Lo: 40, Le: 60 + Math.sin(t * 16) * 30, Ra: 150, Ro: 40, Re: 60 + Math.cos(t * 16) * 30, nod: -14, twist: Math.sin(t * 8) * 14 }; }, // jumps, both arms up
    t => { const p = t % 3.6; return p < 1 ? { ...CHEER, lift: Math.sin(p * 3.1416) * 1.5, Lh: 70, Lk: 100, Rh: 70, Rk: 100, spin: p * 12.566 } : p < 2.4 ? { ...CHEER, lift: Math.abs(Math.sin(t * 6)) * 0.4, twist: Math.sin(t * 12) * 16 } : { ...REST, lean: -14, bend: -14, La: 100, Lo: 82, Le: 4, Ra: 100, Ro: 82, Re: 4, nod: -30, sq: 1.05 }; }]; // spinning leaps, then arms wide to the sky
  const TINTS = [[0x7f9ad0, 0xa9bde6], [0xd08a4a, 0xf0b27a, 0xffffff], [0xd9e2f2, 0xffffff, 0x8fd0ff], [0xffc62b, 0xfff0a0, 0xff9a2a], [0xff4d5e, 0xffe45c, 0x4fd06a, 0x3da0ff, 0x8a5cff, 0xff5cb0]];
  function ending(tier, still, here) { // still = back from watching the replay, so they are already there
    const g = run.gates[here ? run.at : run.gates.length - 1], from = { ...player.p }, v = { ...player.v }, go = Math.hypot(v.x, v.z), floor = (x, y, z) => { const h = World.below(x, y + 3, z, 12); return h ? h.h : null; }; let to = null;
    for (const d of [24, 18, 13, 9, 4, 6, 2.5, 8, 1, -2].filter(d => d <= Math.max(8, go * 0.42))) { if (here || Math.abs(g.n[1]) > 0.5) break; const x = g.p[0] + g.n[0] * d, z = g.p[2] + g.n[2] * d, y = floor(x, g.stand[1], z); if (y === null || Math.abs(y - g.stand[1]) > 4 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const e = floor(x + a, y, z + b); return e === null || Math.abs(e - y) > 0.4; })) continue; to = { x, y, z }; break; }
    if (!to) { const y = floor(from.x, from.y, from.z); to = y !== null && y > from.y - 8 ? { x: from.x, y, z: from.z } : { x: g.stand[0], y: g.stand[1], z: g.stand[2] }; }
    const far = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z), yaw = still ? g.yaw + 2.6 : View.C.yaw, T = Math.max(0.45, Math.min(1.5, 2.6 * far / Math.max(6, Math.hypot(go, v.y)))), most = 2.9 * far / T, cap = Math.min(1, most / Math.max(1, Math.hypot(go, v.y))); player.v = { x: 0, y: 0, z: 0 }; player.rag = player.crash = player.hang = player.man = null; player.ground = true;
    fin = { t: still ? 1.2 : acc - DT, tier, from: still || far > 60 ? to : from, to, run: T, v: { x: v.x * cap, y: v.y * cap, z: v.z * cap }, yaw, face: Math.atan2(to.x - from.x, to.z - from.z), n: 0, next: 0.8 }; if (!still) View.C.blend = { t: 0, T: S.still ? 0.9 : 1.7 }; scene(0);
  }
  function scene(dt) {
    const f = fin, t = f.t += dt, k = Math.min(1, t / f.run), h1 = k * k * (3 - 2 * k), h2 = k * (1 - k) ** 2 * f.run, on = a => f.from[a] + (f.to[a] - f.from[a]) * h1 + (f.v ? f.v[a] * h2 : 0); // from the speed they had, down to nothing, in one curve
    { const was = player.p; player.p = { x: on('x'), y: Math.max(on('y'), Math.min(f.from.y, f.to.y)), z: on('z') }; if (dt > 0 && k < 1) Object.assign(coast.v, { x: (player.p.x - was.x) / dt, y: 0, z: (player.p.z - was.z) / dt }); coast.ground = player.p.y < f.to.y + 0.3; coast.state = coast.ground ? 'run' : 'air'; coast.v.y = coast.ground ? 0 : dt > 0 ? (player.p.y - was.y) / dt : 0; prev = { ...player.p }; }
    
    const u = Math.max(0, t - f.run), out = S.still ? 0.3 : Math.sin(u * 0.55), dist = 5.4 + (f.tier > 2 ? 0.6 : 0) + out * 0.9, turn = S.still ? 0 : (u - (1 - Math.exp(-u))) * 0.42, toCam = f.yaw + 0.25; // once round in about fifteen seconds, breathing in and out
    const s = View.C.show || (View.C.show = { quiet: true, solid: true, slow: View.C.room || 6, y: 1.2 }); s.yaw = f.yaw + turn; s.pitch = 0.16 + (S.still ? 0 : Math.sin(u * 0.4) * 0.09); s.dist = dist; s.fov = 50; s.y = Math.max(0.65, 1.45 - dist * 0.117); if (View.C.blend) View.C.blend.t += dt; // View glides there from where it was
    if (k < 1 && (k < 0.5 || !coast.ground)) { View.C.act = null; return; } // still running
    if (k < 1) { View.C.act = { lean: -16, bend: 8, La: 50, Lo: 30, Le: 20, Ra: 40, Ro: 34, Re: 20, Lh: 46, Lk: 12, Rh: 20, Rk: 40, nod: 6, face: f.face }; return; }
    const mood = Poses.mood(f.tier), { spin = 0, ...pose } = Poses.get(mood, S.wear[mood])(u) || ACTS[f.tier](u); View.C.act = { ...pose, face: toCam + spin }; if (u < f.next) return;
    const C = TINTS[f.tier], big = !f.n++; f.next = u + [0.12, 2.2, 1.5, 0.9, 0.45][f.tier]; if (f.tier === 0) return View.party(1, C, 'rain'); if (big && !S.still) for (let i = 0; i < f.tier; i++) View.ring(C[i % C.length], 3 + i * 2.2); else if (f.tier > 2 && !S.still && f.n % 3 === 0) View.ring(C[f.n % C.length], 3);
    View.party(big ? 24 + f.tier * 24 : 3 + f.tier * 5, C);
  }
  function runEvent(e, n) {
    if (playing) { Replay.runEvent(e, n); if (!tuned()) Feats.event(e, n); }
    const d = run.c.def, best = bestOf(d);
    if (e === 'fall') { if (!run.drill && !mara && real(d)) logOf(d).x++; back(); say(run.c.def.open ? 'Back you go' : 'Back to the gate', '#ff9c8a'); Sound.tone(300, 120, 0.25, 0.15, 'square'); return; }
    if (e === 'light') { View.event('light', n, player); const k = SCALE[(n - 1) % 5] * (n > 5 ? 2 : 1); Sound.tone(k, k * 1.02, 0.09, 0.05, 'square'); return; }
    if (e === 'miss') { say('Missed the gate, turn back', '#ff9c8a'); callT = 1.8; Sound.tone(240, 150, 0.2, 0.16, 'square'); return; }
    if (e === 'missed') { if (run.drill) return drill(); face(run.put(player, n)); if (d.endless) run.clock -= 3; say(d.endless ? 'Back to the gate, -3 seconds' : 'Back to the gate, +3 seconds', '#ff9c8a'); callT = 1.4; Sound.tone(300, 120, 0.25, 0.15, 'square'); return; }
    if (e === 'gate') { if (d.endless) { const w = Endless.worth(run.c, n); run.clock = Math.min(Endless.HOLD, run.clock + w); text('runD', '+' + w.toFixed(1) + ' s'); put('runDc', 'up', c => { $('runD').className = c; }); } { const el = $('runG'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } const o = best && best.splits && best.splits.length === run.gates.length && best.splits[n], q = o ? run.t - o : 0; if (o) { text('runD', (q < 0 ? '-' : '+') + Math.abs(q).toFixed(2) + (q < 0 ? ' ahead' : ' behind')); put('runDc', q < 0 ? 'up' : 'down', c => { $('runD').className = c; }); } say(o ? (q < 0 ? '-' : '+') + Math.abs(q).toFixed(2) : 'Gate ' + n + ' of ' + (run.gates.length - 1), o ? (q < 0 ? '#7fe0a0' : '#ff9c8a') : '#fff'); [0, 1].forEach(k => Sound.tone(660 * (1 + k * 0.5), 660 * (1 + k * 0.5), 0.18, 0.14, 'triangle', k * 0.08)); return; }
    const beatWas = d.par ? beatenBy(d) : -1; keepWay(); if (run.drill) { drill(); say('Finish. Once more', '#7fe0a0'); callT = 1.4; return; }
    // Finished
    if (mara) return maraOn(); if (d.endless) return endlessOver(true);
    if (real(d)) { const q = logOf(d); if (!run.counted) { run.counted = true; q.n++; } q.f++; q.r = [+run.t.toFixed(2), ...q.r].slice(0, 8); }
    const t = run.t, m = d.par ? medal(d, t) : null, mod = !!run.mod, was = best && best.t, unfair = best && mod && !best.mod, record = !was || (best.mod && !mod) || (t < was && !unfair), openWas = Object.keys(EXTRA).filter(opened), shutWas = Levels.order().filter(lockOf); if (record) { S.best[d.id] = { t, splits: run.splits.map(v => v || 0), rev: Levels.rev(d), top: Math.round(top), falls: run.falls, ...(mod ? { mod: 1 } : {}) }; save(); }
    playing = false; clear(); Sound.loop(false, 0); body.classList.remove('playing'); body.classList.add('done'); bank(); lastRun = Replay.take(1e9, about(d, t)); if (lastRun) { const g = Replay.loadGhost(d.id); if (S.ghost !== false && (record || !g || (g.rev || 1) !== Levels.rev(d) || t < g.t)) Replay.saveGhost(d.id, lastRun, { t, rev: Levels.rev(d) }); } if (!mod && real(d)) Feats.finish({ d, run, gain: was && record && !best.mod ? was - t : 0, time: q => !!bestOf(q), medal: q => (medal(q, bestOf(q).t) || [''])[0] }); { const n = !mod && d.par && real(d) ? Shop.reward(S, d, m ? 4 - MEDALS.indexOf(m) : 0) : 0; $('rCoins').hidden = !n; $('rCoins').textContent = '+' + Shop.coins(n) + ' coins'; save(); } $('rWatch').hidden = rSave.hidden = false; rSave.textContent = 'Save replay'; rSave.disabled = false; if (document.pointerLockElement) document.exitPointerLock(); { const tier = d.par ? m ? 4 - MEDALS.indexOf(m) : 0 : 2; (tier ? [1, 1.25, 1.5, 2, 2.5, 3, 4].slice(0, 3 + tier) : [1, 0.89, 0.75, 0.6]).forEach((k, q) => Sound.tone(523 * k, 523 * k, 0.5, 0.16, 'triangle', q * (tier ? 0.09 : 0.2))); ending(tier); }
    $('rName').textContent = titleOf(d) + ': ' + d.name; $('rTime').textContent = clockText(t); $('rMedal').textContent = m ? m[0] : 'Finished'; $('rMedal').className = 'medal ' + (m ? m[0] : ''); const k = m ? MEDALS.indexOf(m) - 1 : 3;
    $('rNote').textContent = (record ? was ? t < was ? 'New best, ' + (was - t).toFixed(2) + ' s faster. ' : 'New best with the usual movement settings. ' : 'First finish. ' : unfair && t < was ? 'Not kept as a best, because movement settings are changed. Your best is ' : 'Your best is ' + clockText(was) + '. ') + (!d.par ? '' : k >= 0 ? MEDALS[k][0] + ' is ' + clockText(d.par * MEDALS[k][1]) + '.' : 'Every medal is won.') + (l => l.length ? ' Now open: ' + l.join(', ') + '.' : '')([...shutWas.filter(q => !lockOf(q)).map(q => q.name), ...Object.keys(EXTRA).filter(k => opened(k) && !openWas.includes(k)).map(k => EXTRA[k][1])]); drawRail();
    if (d.par && !run.mod && Rivals.has(d)) { const now = beatenBy(d), l = now < 0 ? [] : Rivals.WHO.slice(now, beatWas < 0 ? 4 : beatWas).reverse().map(w => w.name); if (l.length) $('rNote').textContent += ' You beat ' + (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' : '') + l.at(-1) + '.'; }
    if (bet) { const n = bet.n; bet = null; const won = mod ? 0 : S.dev ? n : Shop.settleBet(S, d, n, t); $('rNote').textContent += won > n ? ` You won the bet: ${Shop.coins(won - n)} coins on top of your ${n}.` : won ? ` You beat gold, so your ${n} coins come back. Beat your last winning bet for more.` : ` The bet of ${n} is lost.`; save(); }
    { let extra = ''; if (d.par && real(d)) { S.stars = S.stars || {}; const old = S.stars[d.id] || 0, got = mod || S.dev ? 0 : starsFor(m) & (7 ^ old); if (got) { S.stars[d.id] = old | got; const n = [1, 2, 4].filter(k => got & k).length * 20; S.coins += n; save(); extra = `<span>${STARS.filter((_, k) => got & 1 << k).join(', ')}: <b>+${n} coins</b></span>`; } $('rStars').innerHTML = starRow(d) + extra; } else $('rStars').innerHTML = ''; }
    $('rStats').innerHTML = [['Top speed', Math.round(top)], ['Falls', run.falls], ...(d.open ? [] : [['Missed gates', run.misses]]), ['Best combo', bestCombo]].map(([a, b]) => `<span>${a} <b>${b}</b></span>`).join(''); { const c = comboClip && comboClip.lv === d.id && comboClip.combo === bestCombo && !comboClip.saved; $('rCombo').hidden = !c; $('rCombo').disabled = false; $('rCombo').textContent = 'Save best combo clip'; } $('rNext').hidden = !nextOf(d); drawLevels(); $($('rNext').hidden ? 'rAgain' : 'rNext').focus();
  }
  let bestCombo = 0;
  let catNow = '', lastRun = null;
  // The Levels page: a list on the left, and everything about the level you picked on the right, on four tabs
  let info = null; const own = d => { const g = Replay.loadGhost(d.id); return g && (g.rev || 1) === Levels.rev(d) ? g : null; }, pickOf = id => ({ id, n: 0, speed: 25, note: '', tab: info && info.tab || 'over' });
  const cats = () => { const most = Levels.list.filter(d => S.log && S.log[d.id] && S.log[d.id].n).sort((a, b) => S.log[b.id].n - S.log[a.id].n).slice(0, 10); return [...Levels.CATS.map(c => [c[0], c[1], c[2], c.levels()]), ...(most.length > 2 ? [['most', 'Most played', '', most]] : [])]; };
  const EARN = [...MEDALS].reverse(), GRADE = ['', 'Easy', 'Medium', 'Hard'], pipsOf = d => { const g = Levels.grade(d); return `<i class="pipsd g${g}" role="img" aria-label="${GRADE[g]}" title="${GRADE[g]}"><u></u><u></u><u></u></i>`; }, wonOf = d => { const b = bestOf(d); return b ? d.par && medal(d, b.t)?.[0] || 'Finished' : ''; }, shotOf = d => d.mine ? Previews.own(d) : Previews.get(d.id.split('~')[0], d.pal);
  const nextWin = d => { const b = bestOf(d), q = b && EARN.find(q => d.par * q[1] < b.t); return !b ? '' : b.mod ? 'Changed settings' : q ? (v => v < 10 ? v.toFixed(2) : v.toFixed(1))(b.t - d.par * q[1]) + ' s to ' + q[0] : 'Every medal'; };
  // Four medals in a line. Won ones are filled in, and the next fills up as your time gets nearer to it
  const medalBar = d => { const b = bestOf(d); let was = d.par * EARN[0][1] * 1.4; return `<span class="mbar">${EARN.map(([m, k]) => { const t = d.par * k, f = !b ? 0 : b.t <= t ? 1 : Math.max(0, Math.min(0.92, (was - b.t) / (was - t))); was = t; return `<span class="${f === 1 ? 'won' : ''}"><u><s class="medal ${m}" style="width:${f * 100}%"></s></u>${m} ${clockText(t)}</span>`; }).join('')}</span>`; };
  const mapSvg = (d, extra = '') => { const m = Previews.map(d); return m ? `<svg viewBox="0 0 150 80" role="img" aria-label="The way through, seen from above"><path d="${m.d}"/>${extra}${m.gates.map(g => `<rect x="${g[0] - 2}" y="${g[1] - 2}" width="4" height="4"/>`).join('')}<rect class="me" x="${S.still ? m.start[0] - 4 : -4}" y="${S.still ? m.start[1] - 4 : -4}" width="8" height="8">${S.still ? '' : `<animateMotion dur="${(d.par / 5).toFixed(1)}s" repeatCount="indefinite" path="${m.d}"/>`}</rect></svg>` : ''; };
  // How high you are all the way along, with a mark for each checkpoint
  const heights = d => { const m = Previews.map(d); if (!m) return ''; const lo = Math.min(...m.prof.map(p => p[1])), hi = Math.max(...m.prof.map(p => p[1])), X = x => (x * 296 + 2).toFixed(1), Y = y => (52 - (y - lo) / Math.max(20, hi - lo) * 44).toFixed(1), L = m.prof.map(p => X(p[0]) + ' ' + Y(p[1])).join('L'); return `<svg class="prof" viewBox="0 0 300 58" preserveAspectRatio="none" role="img" aria-label="Heights along the way"><path class="fill" d="M${X(0)} 58L${L}L${X(1)} 58z"/><path d="M${L}"/>${m.marks.map(p => `<path class="mk" d="M${X(p[0])} 58V${Y(p[1])}"/>`).join('')}</svg>`; };
  const facts = d => { const m = Previews.map(d); return m ? [['Length', m.length.toLocaleString('en') + ' m'], ['Checkpoints', m.gates.length], ['Climb', m.up.toLocaleString('en') + ' m'], ['Drop', m.down.toLocaleString('en') + ' m'], ...(d.par ? [['Speed for Prism', Math.round(m.length / d.par) + ' m/s']] : [])] : []; };
  const statBox = l => `<div class="istats">${l.map(([n, v]) => `<div><b>${v}</b><span>${n}</span></div>`).join('')}</div>`;
  const TABS = [['over', 'Overview'], ['race', 'Rivals'], ['prac', 'Practice'], ['more', 'Records and extras']];
  function detail(d) {
    const m = Previews.map(d), g = own(d), b = bestOf(d), no = lockOf(d), q = { n: 0, f: 0, x: 0, s: 0, r: [], ...(S.log && S.log[d.id]) }, r = Replay.loadGhost('rival:' + d.id), N = m ? m.gates.length : 1, k = info.n = Math.min(info.n, N - 1), mins = q.s >= 3600 ? (q.s / 3600).toFixed(1) + ' h' : Math.round(q.s / 60) + ' min', avg = q.r.length ? q.r.reduce((a, v) => a + v, 0) / q.r.length : 0, path = g && m ? Replay.line(g).map(p => m.at(p)).join('L') : '', old = !b && S.best[d.id], foe = r ? null : raceOf(d) >= 0 && Rivals.has(d) ? Rivals.WHO[raceOf(d)] : null;
    const spots = m ? [m.start, ...m.gates.slice(0, -1)] : [[0, 0]], tab = no ? 'over' : info.tab;
    const head = `<div class="dhead"><i class="film" style="background-image:url(${Previews.film(d.id, d.pal)})"></i><div><h3>${d.name}</h3><p class="dline">${pipsOf(d)}<span>${GRADE[Levels.grade(d)]}</span>${starRow(d)}</p><p class="dbest">${b ? `<b>${clockText(b.t)}</b> <span>${nextWin(d)}</span>` : old ? `<b>${clockText(old.t)}</b> <span>On an older layout</span>` : `<span>${no ? `Locked. Finish ${no} more level${no > 1 ? 's' : ''} in this group` : 'Not played yet'}</span>`}</p><div class="row"><button class="go" data-level="${d.id}"${no ? ' disabled' : ''}>Play</button>${g ? `<button data-watch="${d.id}">Watch my best</button>` : ''}</div></div></div>`;
    const tabs = no ? '' : `<div class="tabs">${TABS.map(([t, n]) => `<button data-tab="${t}" aria-pressed="${t === tab}">${n}</button>`).join('')}</div>`;
    const body = tab === 'over' ? `${medalBar(d)}<div class="dmap">${mapSvg(d, path ? `<path class="ran" d="M${path}"/>` : '')}</div>${heights(d)}<p class="key"><span class="k1">Checkpoint</span><span class="k2">You</span>${path ? '<span class="k3">Your best run</span>' : ''}</p>${statBox(facts(d))}${foe ? `<p class="note">You are racing ${foe.name}, who runs it in ${clockText(timeOf(d, raceOf(d)))}.</p>` : ''}`
      : tab === 'race' ? `${Rivals.has(d) ? `<h4>Who runs beside you</h4><div class="rivals">${Rivals.WHO.map((w, i) => [w, i]).reverse().map(([w, i]) => `<div style="--c:${Wear.hex(w.tint)}"><b>${w.name}</b><span>${w.medal} ${clockText(timeOf(d, i))}${b && b.t <= timeOf(d, i) ? ' <span class="beat">beaten</span>' : ''}</span><div class="row tight"><button data-foe="${i}" aria-pressed="${!r && raceOf(d) === i}">Race</button>${i ? `<button data-see="${i}">Watch</button>` : ''}</div></div>`).join('')}<div style="--c:#4dbdff"><b>You</b><span>${b ? 'Best ' + clockText(b.t) : 'No best run yet'}</span><div class="row tight"><button data-foe="-1" aria-pressed="${!r && raceOf(d) < 0}"${g ? '' : ' disabled'}>Race</button></div></div></div>` : ''}
${opened('slot') ? `<h4>Bet coins on yourself</h4><div class="row tight">${[20, 50, 100].map(n => `<button data-bet="${n}"${S.dev || S.coins >= n ? '' : ' disabled'}>Bet ${n}</button>`).join('')}</div><p class="note">Beat gold, ${clockText(d.par * 1.25)}, to win. Prism pays triple${S.betBest && S.betBest[d.id] ? '. Only faster than ' + clockText(S.betBest[d.id]) + ' pays more' : ''}.</p>` : ''}
<h4>Race a friend</h4><div class="row tight"><button data-share="${d.id}"${g ? '' : ' disabled'}>Copy my best run as a code</button><button data-race="open">Race a code</button>${r ? `<button data-race="stop">Stop racing ${clockText(r.t)}</button>` : ''}</div><div id="racebox" hidden><textarea id="racecode" rows="3" aria-label="Run code" placeholder="Paste a run code"></textarea><div class="row tight"><button data-race="add">Race this run</button></div></div><p class="note" role="status">${esc(info.note || '')}</p>`
      : tab === 'prac' ? `<h4>Choose a checkpoint to start from</h4><div class="iprac">${m ? `<svg viewBox="0 0 150 80" role="img" aria-label="Map of the level"><path d="${m.d}"/>${path ? `<path class="ran" d="M${path}"/>` : ''}${spots.map((p, i) => `<g data-gate="${i}" class="${i === k ? 'on' : ''}"><circle cx="${p[0]}" cy="${p[1]}" r="${i === k ? 4.6 : 3.2}"/><text x="${p[0]}" y="${p[1] + 1.5}">${i || 'S'}</text></g>`).join('')}</svg>` : ''}<div class="gates">${spots.map((_, i) => `<button data-gate="${i}" aria-pressed="${i === k}">${i || 'Start'}</button>`).join('')}</div></div><div class="set"><label for="pspeed">Speed as you arrive</label><input type="range" id="pspeed" min="5" max="120" step="1" value="${info.speed}" style="--f:${(info.speed - 5) / 1.15}%"${k ? '' : ' disabled'}><output>${k ? info.speed : 0}</output></div><button class="go" data-prac>${k ? 'Practise from checkpoint ' + k : 'Practise from the start'}</button><p class="note">Restart, or fall, and you are launched again. Practice times are not kept.</p>`
      : `<h4>Your records</h4>${statBox([['Best', b ? clockText(b.t) : 'None yet'], ['Average of the last ' + (q.r.length || 8), avg ? clockText(avg) : 'None yet'], ['Top speed', b && b.top || 0], ['Played', q.n], ['Finished', q.f], ['Falls', q.x], ['Time spent', mins]])}${q.r.length > 1 ? `<p class="note">Last times: ${q.r.map(clockText).join(', ')}</p>` : ''}
<h4>Stars</h4><p class="stlist">${STARS.map((n, i) => `<span class="${(S.stars && S.stars[d.id] || 0) & 1 << i ? 'on' : ''}">&#9733; ${n}</span>`).join('')}</p><h4>Other versions</h4><div class="row tight">${[['m', 'Mirrored', 2], ['g', 'Low gravity', 1]].map(([k, name, need]) => { const v = Levels.twist(d.id + '~' + k), q = bestOf(v), w = beatenBy(d), ok = S.dev || (w >= 0 && w <= need); return ok ? `<button data-level="${v.id}">${name}${q ? ' ' + clockText(q.t) : ''}</button>` : `<button disabled>${name}: win ${MEDALS[need][0].toLowerCase()} first</button>`; }).join('')}</div>
<h4>Song for this level</h4><label class="pick"><select id="isong" aria-label="Song for this level">${[['', 'A random one'], ...Songs.all.map(s => [s.id, s.name])].map(([k, n]) => `<option value="${esc(k)}"${k === songOf(d) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
    return head + tabs + `<div class="dbody">${body}</div>`;
  }
  const drawDetail = () => { const el = $('levels').querySelector('.ldet'); if (el && info) { el.innerHTML = detail(level(info.id)); el.scrollTop = 0; } };
  // How fast your best run went through a gate, or a sensible speed
  const speedAt = (d, n) => { const g = own(d), b = bestOf(d); if (!n || !g || !b || !b.splits || !b.splits[n]) return 25; Replay.show(g, Replay.when(g, b.splits[n]), rivalP, null, null); return Math.max(5, Math.min(120, Math.round(Math.hypot(rivalP.v.x, rivalP.v.y, rivalP.v.z)))); };
  function infoDo(e) {
    const t = e.target.closest('[data-info],[data-tab],[data-gate],[data-watch],[data-share],[data-race],[data-prac],[data-bet],[data-foe],[data-see]'); if (!t) return false; const q = t.dataset, d = level(q.info || (info && info.id)), draw = f => { const el = $('levels').querySelector('.ldet'), y = el.scrollTop; drawDetail(); if (!q.info && !q.tab) el.scrollTop = y; $('levels').querySelector(f)?.focus({ preventScroll: true }); };
    if (q.info) { info = pickOf(q.info); for (const b of $('levels').querySelectorAll('[data-info]')) b.classList.toggle('on', b.dataset.info === q.info); draw('.ldet .go'); }
    else if (q.tab) { info.tab = q.tab; draw(`[data-tab="${q.tab}"]`); }
    else if (q.gate !== undefined) { info.n = +q.gate; info.speed = speedAt(d, info.n); draw(`.gates [data-gate="${info.n}"]`); }
    else if (q.bet) betOn(d, +q.bet);
    else if (q.foe) { S.race = S.race || {}; S.race[d.id] = +q.foe; Replay.dropGhost('rival:' + d.id); save(); draw(`[data-foe="${q.foe}"]`); }
    else if (q.see) { const k = +q.see, g = Rivals.get(d, k, timeOf(d, k)), i = info; watch({ ...g, lv: d.id, title: d.name, name: g.who.name + ' in ' + d.name, secs: (g.n - 1) / g.hz, best: true }); if (backTo) backTo.info = i; }
    else if (q.prac !== undefined) practise(d, info.n, info.speed);
    else if (q.watch) { const g = own(d), i = info; watch({ ...g, lv: d.id, title: d.name, name: d.name + ', your best', secs: g.n / g.hz, best: true }); if (backTo) backTo.info = i; }
    else if (q.share) { const c = Replay.code(d.id), say = ok => { info.note = ok ? 'Copied. A friend can paste it on this same page of ' + d.name + '.' : c; draw('[data-share]'); }; try { navigator.clipboard.writeText(c).then(() => say(true), () => say(false)); } catch { say(false); } }
    else if (q.race === 'open') { $('racebox').hidden = !$('racebox').hidden; $('racecode').focus(); } else if (q.race === 'stop') { Replay.dropGhost('rival:' + d.id); info.note = 'Back to racing your own best.'; draw('[data-race]'); }
    else if (q.race === 'add') { const o = Replay.fromCode($('racecode').value), L = o && Levels.list.find(l => l.id === o.lv); info.note = !o ? 'That is not a run code.' : !L ? 'That level is not in this version of the game.' : o.rev !== Levels.rev(L) ? 'That run is from another version of ' + L.name + '.' : L !== d ? 'That run belongs to ' + L.name + '. Open that level and paste it there.' : Replay.keepGhost('rival:' + d.id, o) ? 'Ready. You will race ' + clockText(o.t) + ' the next time you play.' : 'There is no room to keep it.'; draw('[data-race]'); }
    return true;
  }
  $('levels').addEventListener('input', e => { if (e.target.id !== 'pspeed' || !info) return; info.speed = +e.target.value; e.target.nextElementSibling.textContent = info.speed; e.target.style.setProperty('--f', (info.speed - 5) / 1.15 + '%'); });
  $('levels').addEventListener('change', e => { if (e.target.id !== 'isong' || !info) return; S.songs = S.songs || {}; const id = info.id.split('~')[0]; if (e.target.value) S.songs[id] = e.target.value; else delete S.songs[id]; save(); Sound.ui('up'); });
  const lvRow = (d, n, on) => { const no = lockOf(d), w = wonOf(d), b = bestOf(d); return `<button class="lv${on ? ' on' : ''}${no ? ' shut' : ''}" data-info="${d.id}"><img src="${shotOf(d)}" alt=""><span class="lvn"><b class="tick"><i>${n ? n + '. ' : ''}${d.name}</i></b><span class="lvs">${pipsOf(d)}${starRow(d)}</span></span>${mapSvg(d).replace(/<rect class="me".*?<\/rect>/, '')}<span class="lvt">${no ? icon('lock') : b ? `<b>${clockText(b.t)}</b><i class="medal ${w}">${w}</i>` : '<span>Not played</span>'}</span></button>`; };
  function drawLevels() {
    const D = level(S.mode || ''), L = cats(), c = D && Levels.catOf(D); let C = L.find(q => q[0] === catNow); if (!C) { C = c && L.find(q => q[0] === c[0]) || L[0]; catNow = C[0]; }
    const l = C[3]; if (!info || !l.some(d => d.id === info.id)) { const here = D && D.id.split('~')[0], d = l.find(d => d.id === here) || l.find(d => !lockOf(d) && !bestOf(d)) || l[0]; info = pickOf(d.id); }
    if (pageNow === 'levels') { const y = $('levels').querySelector('.lcol')?.scrollTop || 0, same = $('levels').dataset.showing === catNow; $('levels').dataset.showing = catNow; $('levels').innerHTML = `<div class="lcol">${l.map((d, i) => lvRow(d, catNow === 'most' ? 0 : i + 1, d.id === info.id)).join('')}</div><div class="ldet">${detail(level(info.id))}</div>`; const col = $('levels').querySelector('.lcol'); if (same) col.scrollTop = y; else col.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); }
    else if (pageNow === 'home') drawHome();
  }
  // ---------- home: what you are in the middle of, the keys, and the way to everything else ----------
  const newcomer = () => !run && !hall && !begun && !beaten() && !S.at;
  function drawHome() {
    if (pageNow !== 'home') return; const D = level(S.mode || ''), fresh = newcomer(), d = fresh ? level('first') : D, id = d ? d.id.split('~')[0] : '', course = d && d.par && !d.endless, b = course && bestOf(d);
    $('hFilm').style.backgroundImage = `url(${d && d.mine ? Previews.filmOwn(d) : Previews.film(id === 'casino' ? 'casino' : level(id) && !d.endless ? id : d ? 'overdrive' : '', d ? d.pal : 'Miami')})`;
    $('hState').textContent = fresh ? 'Start here' : begun ? 'Paused' : 'Carry on'; $('hName').textContent = d ? d.name : 'Sandbox';
    $('hMore').innerHTML = course ? `<div class="hmap">${mapSvg(d)}<div>${b ? `<b>${clockText(b.t)}</b><span>Your best. ${nextWin(d)}</span>` : `<b>${clockText(d.par * EARN[0][1])}</b><span>Time for bronze</span>`}</div></div>${medalBar(d)}` : `<p>${d ? d.hall ? 'Spend your coins on hats, trails, colours and more.' : d.endless ? 'Each gate gives you more time. The course goes on for as long as you do.' : 'A level you built.' : 'An endless world to run around in. No clock and no end.'}</p>` + (d ? '' : statBox([['Areas found', S.found.length], ['Secret places', (S.spots || []).length], ['Endless run record', (S.endless || 0) + ' gates']]));
    $('go').textContent = begun ? 'Resume' : fresh ? 'Play First Steps' : 'Play'; $('restart').textContent = D && !D.hall ? 'Restart' : 'Back to start'; $('restart').hidden = fresh || (!D && !S.at); $('toLevels').hidden = !D && !fresh; $('toLevels').textContent = fresh ? 'Go to the sandbox instead' : !D || D.hall || D.endless || D.mine ? 'Leave' : 'Leave level';
    const kb = a => names(a).split(' or ').slice(0, 2).map(k => `<kbd>${esc(k)}</kbd>`).join(''); $('hKeys').innerHTML = `<h3>Controls</h3>${[['Run', `<kbd>${esc(names('move'))}</kbd>`], ['Look', `<kbd>${Pad.on ? 'Right stick' : 'Mouse'}</kbd>`], ['Jump, and again in the air', kb('jump')], ['Dash', kb('dash')], ['Slide, or fall faster', kb('slide')], ['Back to the last checkpoint', kb('ledge')], ['Restart the level', kb('again')], ['Pause', Pad.on ? kb('menu') : '<kbd>Esc</kbd>']].map(([n, k]) => `<div><span>${n}</span><span>${k}</span></div>`).join('')}<div class="row"><button data-page="how">How to play</button><button data-page="controls">Change controls</button></div>`;
    const all = Levels.CATS.flatMap(c => c.levels()), done = all.filter(q => bestOf(q)), tally = MEDALS.map(([m]) => [m, done.filter(q => wonOf(q) === m).length]), prizes = Feats.SLOT.flat(), have = prizes.filter(i => Feats.mine(i.kind, i.what)).length, bar = f => `<u><s style="width:${f * 100}%"></s></u>`;
    const tile = (k, src, name, big, sub, x, no) => `<button class="ht${no ? ' no' : ''}" data-part="${k}"><img src="${src}" alt=""><span><b>${name}</b><em>${no ? 'Locked' : big}</em><small>${no || sub}</small>${no ? '' : x}</span></button>`, need = k => shutPage(k) ? `Finish ${EXTRA[k][0]} levels` : '';
    $('hTiles').innerHTML = tile('levels', Previews.get('coaster', level('coaster').pal), 'Levels', `${done.length} of ${all.length}`, 'finished', `<span class="tally">${tally.map(([m, n]) => `<i class="medal ${m}" title="${m}">${n}</i>`).join('')}</span>`) + tile('sand', Previews.get('', 'Miami'), 'Sandbox', S.found.length, 'areas found', `<small>${(S.spots || []).length} secrets</small>`) + tile('casino', Previews.get('casino'), 'Casino', S.dev ? 'Unlimited' : Shop.coins(S.coins || 0), 'coins', bar(have / prizes.length), need('slot')) + tile('you', Shop.portrait({ kind: 'hat', what: S.wear.hat }, S.wear), 'Runner', Feats.LIST.filter(f => Feats.has(f.id)).length + have, 'things to wear', '', need('wear'));
    const nx = [...all.filter(q => !lockOf(q) && !bestOf(q)), ...all.filter(q => bestOf(q) && wonOf(q) !== 'Prism').sort((x, y) => bestOf(y).t / y.par - bestOf(x).t / x.par)].filter(q => q !== D).slice(0, 4); $('hNext').innerHTML = `<h3>${nx[0] && bestOf(nx[0]) ? 'Medals to improve' : 'Levels to play next'}</h3><div class="hl">${nx.map(q => lvRow(q).replace('data-info', 'data-open')).join('')}</div>`; $('hNext').hidden = !nx.length;
    const near = Feats.LIST.filter(f => !f.secret && !Feats.has(f.id)).map(f => [f, Feats.count(f) / Feats.total(f)]).sort((x, y) => y[1] - x[1]).slice(0, 3); $('hGoals').innerHTML = near.length ? `<h3>Closest goals</h3><div class="hg">${near.map(([f, k]) => `<button data-page="goals"><img alt="" src="${Shop.portrait(f, S.wear)}"><span><b>${f.how}</b><small>${Shop.coins(Feats.count(f))} of ${Shop.coins(Feats.total(f))}, for ${Feats.prize(f)}</small>${bar(k)}</span></button>`).join('')}</div>` : '';
  }
  $('hNext').onclick = e => { const b = e.target.closest('[data-open]'); if (!b) return; catNow = Levels.catOf(level(b.dataset.open))[0]; info = pickOf(b.dataset.open); page('levels'); $('levels').querySelector('.ldet .go')?.focus(); };
  // ---------- the runs that are longer than a level ----------
  function drawRuns() {
    const card = (attr, src, name, say, res, no) => `<button class="ht${no ? ' no' : ''}" ${no ? 'disabled' : attr}><img src="${src}" alt=""><span><b>${name}</b><em>${res}</em><small>${say}</small></span></button>`;
    $('runs').innerHTML = `<h3>Endless run</h3><p class="note">A new course every time. Each gate gives you more seconds, and the run ends when they are gone.</p><div class="htiles">${card('data-endless', Previews.get('overdrive', 'Synthwave'), 'Endless run', opened('endless') ? 'Your record' : `Finish ${EXTRA.endless[0]} levels to open it`, S.endless ? S.endless + ' gates' : opened('endless') ? 'Not played' : 'Locked', !opened('endless'))}</div><h3>Marathons</h3><p class="note">Every level of a group, one after the other, on one clock. Finish them all once to open its marathon.</p><div class="htiles">${Levels.CATS.map(c => { const l = c.levels(), to = l.filter(d => !S.best[d.id]).length, no = !maraOpen(c), t = S.mara && S.mara[c[0]], q = l[1]; return card(`data-mara="${c[0]}"`, Previews.get(q.id, q.pal), c[1], no ? `${to} level${to > 1 ? 's' : ''} left to finish` : l.length + ' levels', no ? 'Locked' : t ? clockText(t) : 'Not played', no); }).join('')}</div>`;
  }
  $('runs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.endless !== undefined) freshEndless(); else if (b.dataset.mara) marathon(b.dataset.mara); };
  // Names too long for their box run along to the end, wait a moment, and start again, like the line under the news
  function ticks() { for (const t of document.querySelectorAll('.tick')) { const i = t.firstChild, w = t.clientWidth, over = w ? i.offsetWidth - w : 0; if (!w) continue; const on = over > 2; t.classList.toggle('go', on); if (on) { t.style.setProperty('--far', -over - 4 + 'px'); t.style.setProperty('--for', (3.2 + over / 45).toFixed(1) + 's'); } } }
  { const o = new ResizeObserver(ticks), m = new MutationObserver(ticks); for (const id of ['levels', 'replays']) { o.observe($(id)); m.observe($(id), { childList: true }); } document.fonts?.ready.then(ticks); }
  $('levels').onclick = e => { if (infoDo(e)) return; const b = e.target.closest('[data-level]'); if (!b || (level(b.dataset.level) && lockOf(level(b.dataset.level)))) return; enter(b.dataset.level); start(); };
  $('levels').ondblclick = e => { const b = e.target.closest('[data-info]'); if (b && !lockOf(level(b.dataset.info))) { enter(b.dataset.info); start(); } };
  // ---------- replays ----------
  const coast = Object.assign(Object.create(player), { v: { x: 0, y: 0, z: 0 }, inp: {}, state: 'run', ground: true, dashT: -1, getup: 0, wallRun: 0, ride: 0, hoopT: 0, wall: null, rag: null, crash: null, hang: null, man: null, slide: false, drop: false }); // the runner slowing down after the line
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
    { const f = fin; fin = null; View.C.act = null; unpark(); fin = f; } const r = run && !run.done && run.going ? { at: run.at, t: run.t, splits: run.splits, falls: run.falls, misses: run.misses } : null; backTo = { mode: S.mode, own: run && run.c.def.mine ? run.c.def : null, r, done: body.classList.contains('done'), tier: fin ? fin.tier : 0, at: run || hall ? S.at : { ...player.safe } };
    if (t.world) { World.setup(t.world.opt); World.reseed(t.world.seed); } const keepAt = S.at; enter(d ? d.id : '', d); S.at = keepAt; S.mode = backTo.mode; save(); if (!d) { run = null; }
    if (fin) { fin = null; View.party(0); } W = { t, time: 0, rate: 1, pause: false, view: t.best ? 'behind' : 'played', high: 70, i: -1, scrub: true }; View.trail(Replay.line(t, t.hz ? 1 : 3)); if (t.who) { View.wear(t.who.look); if (run) t.splits = Rivals.splits(t, run.gates); } if (run) run.got = new Set(); body.classList.add('watch'); body.classList.remove('done'); $('wName').textContent = t.name || t.title; Replay.show(t, 0, player, View.C, run); View.fill(player); Sound.wake(); drawWatch(); $('wPlay').focus();
  }
  function unwatch() {
    if (!W) return; const sand = W.t.world; if (W.t.who) View.wear(S.wear); W = null; View.trail(null); View.C.show = null; body.classList.remove('watch'); Sound.loop(false, 0); player.rag = player.crash = null; if (sand) { World.setup(plan()); World.reseed(S.seed); } const h = backTo; backTo = null; S.at = h.at; run = null; World.load(null); const at = S.at; S.at = at; player.safe = at ? { ...at } : player.safe; enter(h.mode, h.own); if (!h.mode && at) { S.at = at; player.reset(at); player.safe = { ...at }; prev = { ...player.p }; View.fill(player); }
    if (run && h.r) { Object.assign(run, { at: h.r.at, t: h.r.t, splits: h.r.splits, falls: h.r.falls, misses: h.r.misses, going: true }); face(run.put(player)); View.fill(player); } if (h.done) { body.classList.add('done'); ending(h.tier, true); } else if (h.info) { info = h.info; if (!catNow) catNow = Levels.catOf(level(info.id))[0]; page('levels'); } else page('replays');
  }
  // Where to watch from. A best run is saved without its camera, so 'as played' is only there for full replays
  const EYES = { played: 'as played', behind: 'behind', side: 'from the side', front: 'in front', top: 'from above', free: 'yours' }, eye = v => { W.view = v; View.C.show = null; }, nextEye = () => { const l = Object.keys(EYES).filter(k => k !== 'played' || !W.t.best); eye(l[(l.indexOf(W.view) + 1) % l.length]); };
  const RATES = [0.25, 0.5, 1, 2, 4]; function drawWatch() { if (!W) return; text('wPlay', W.time >= W.t.secs - 0.05 && W.pause ? 'Play again' : W.pause ? 'Play' : 'Pause'); text('wRate', 'Speed ' + W.rate + 'x'); text('wCam', 'Camera: ' + EYES[W.view]); text('wTime', clockText(W.time) + ' / ' + clockText(W.t.secs)); const b = $('wBar'); b.max = W.t.secs; if (document.activeElement !== b || !W.drag) b.value = W.time; b.style.setProperty('--f', W.time / W.t.secs * 100 + '%'); }
  const seek = s => { if (!W) return; W.time = Math.max(0, Math.min(W.t.secs - 0.04, s)); W.scrub = true; };
  const toggle = () => { if (!W) return; if (W.pause && W.time >= W.t.secs - 0.05) seek(0); W.pause = !W.pause; };
  $('wPlay').onclick = toggle; $('wRate').onclick = () => { W.rate = RATES[(RATES.indexOf(W.rate) + 1) % RATES.length]; }; $('wCam').onclick = nextEye; $('wExit').onclick = unwatch; $('wBar').oninput = e => { W.drag = true; seek(+e.target.value); }; $('wBar').onchange = () => { if (W) W.drag = false; };
  addEventListener('keydown', e => { if (!W) return; const k = e.code; if (k === 'Escape') unwatch(); else if (k === 'ArrowLeft') seek(W.time - 3); else if (k === 'ArrowRight') seek(W.time + 3); else if (k === 'Space' && !e.target.closest?.('button')) toggle(); else return; e.preventDefault(); });
  { let g = null; canvas.addEventListener('pointerdown', e => { if (W) { g = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); } }); canvas.addEventListener('pointerup', () => { g = null; }); canvas.addEventListener('pointermove', e => { if (!W || !g) return; if (W.view !== 'free') eye('free'); View.look((e.clientX - g[0]) * 0.005, (e.clientY - g[1]) * 0.004); g = [e.clientX, e.clientY]; }); addEventListener('wheel', e => { if (!W) return; const d = e.deltaY * (e.deltaMode ? 33 : 1); if (W.view === 'top') W.high = Math.max(20, Math.min(260, W.high * Math.exp(d * 0.0013))); else zoomBy(d); }); }
  function watchStep(dt) {
    const t = W.t, was = W.time; if (!W.pause) { W.time += dt * W.rate; if (W.time >= t.secs - 0.04) { W.time = t.secs - 0.04; W.pause = true; } } player.chain = 0;
    const i = Replay.show(t, W.time, player, W.view === 'played' ? View.C : null, run); if (t.best && run) { const l = t.splits || (bestOf(run.c.def) || {}).splits || []; let n = 0; while (n + 1 < run.gates.length && l[n + 1] && l[n + 1] <= run.t) n++; run.at = n; }
    { const C = View.C, v = player.v, s = Math.hypot(v.x, v.z), off = { behind: 0, side: 1.5708, front: 3.1416 }[W.view]; if (off !== undefined) { if (s > 2) { const to = Math.atan2(-v.x, -v.z) + off, d = Math.atan2(Math.sin(to - C.yaw), Math.cos(to - C.yaw)); C.yaw += d * (W.scrub ? 1 : 1 - Math.exp(-4 * dt)); } C.pitch = 0.22; C.idle = 0; } else if (W.view === 'top') { const o = C.show && C.show.over ? C.show : C.show = { over: true, yaw: 0, pitch: 1.5, fov: 50 }; o.dist = W.high; } }
     if (W.scrub) { W.scrub = false; W.i = i; if (run) run.got.clear(); View.C.was = null; prev = { ...player.p }; drawWatch(); return 1 / 60; }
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
  // Picking a finish pose in the wardrobe shows it off for a moment
  let posing = null; const poseStep = dt => { if (!posing) return; posing.t += dt; if (pageNow !== 'wear' || playing || posing.t > 4.4) { View.C.act = null; posing = null; return; } const { k, t } = posing, { spin = 0, ...p } = t > 4 ? REST : Poses.get(k, S.wear[k])(t) || ACTS[{ sad: 0, joy: 3, wow: 4 }[k]](t); View.C.act = { ...p, face: posing.f + spin }; };
  let wearYaw = 0.35; S.wear = Wear.clean(S.wear); View.wear(S.wear); const drawWear = Wear.page($('wardrobe'), S.wear, w => { S.wear = w; View.wear(w); if (Gear.setOf(w) && !S.dev) Feats.give('kit'); save(); }, { act: k => { posing = { k, t: 0, f: posing ? posing.f : faceYaw() }; }, list: () => S.looks || [], set: (n, w) => { const l = Array.from({ length: 10 }, (_, k) => (S.looks || [])[k] || null); l[n] = w; S.looks = l; save(); }, only: v => { if (v !== undefined) { S.wearOnly = v; save(); } return !!S.wearOnly; }, turn: t => { wearYaw = t === 'scarves' || t === 'backs' ? 2.7 : 0.35; if (View.C.show && pageNow === 'wear') View.C.show.yaw = faceYaw() + wearYaw; } }); // from behind for what is worn behind
  $('purseI').src = $('mCoinI').src = Shop.pic.coin; const hallApi = { S, save, player, sound: Sound, say, calm: () => S.still, key: () => esc(names('use')), key3: () => esc(names('triple')), tip: h => put('tip', h, v => { $('tip').innerHTML = v; }), face: () => { View.C.yaw = 0; View.C.pitch = 0.14; }, wear: i => shopApi.wear(i) };
  const shopApi = { go: () => { enter('casino'); start(); }, S, save, sound: Sound, calm: () => S.still, wear: i => { S.wear = { ...S.wear, [i.kind]: Wear.byName(i.kind) ? i.what : +i.what }; View.wear(S.wear); save(); } }, drawSlot = Shop.slot($('slot'), shopApi), drawGoals = Shop.goals($('goals'), shopApi);
  let before = null, turned = { yaw: 0.75, pitch: 0.5 }, spotYaw = 0;
  function lookAt(s) { player.reset({ x: s.x + s.F[0] * 2, y: s.y + 0.02, z: s.z + s.F[1] * 2 }); player.v = { x: 0, y: 0, z: 0 }; prev = { ...player.p }; spotYaw = s.yaw; const L = Math.max(20, Math.min(160, s.len)); frozen = true; park({ yaw: s.yaw + turned.yaw, pitch: turned.pitch, dist: L * 0.85 + 22, x: s.F[0] * L * 0.42, y: 2, z: s.F[1] * L * 0.42, side: 0.29, fov: 55 }); View.C.idle = 0; }
  function showOwn(def, spot) { if (!def) return; if (before === null) { before = S.mode; if (!run && !hall) S.at = { ...player.safe }; } enter(def.id, def); if (spot) { lookAt(spot()); View.fill(player, 120); } else Maker.look(); }
  Maker.page($('maker'), { show: showOwn, look: s => { lookAt(s); View.fill(player, 60); }, ran: id => lastWay && lastWay.id === id ? lastWay.pts : null, edited: id => { delete S.best[id]; Replay.dropGhost(id); }, changed: drawLevels, gone: id => { delete S.best[id]; Replay.dropGhost(id); if (S.mode === id) enter(''); else drawLevels(); save(); },
    home: () => { unpark(); const b = before; before = null; if (b !== null) enter(level(b) ? b : ''); else if (run) again(); },
    play: (def, from) => { unpark(); enter(def.id, def); if (from) { player.reset({ x: from.x + from.F[0] * 3, y: from.y + 0.1, z: from.z + from.F[1] * 3 }); player.dir = { x: from.F[0], z: from.F[1] }; let g = 0; run.gates.forEach((q, n) => { if (n && n < run.gates.length - 1 && run.c.route && q.route <= nearest(run.c.route, from)) g = n; }); run.at = g; run.splits = run.gates.map(() => 0); face(from.yaw); prev = { ...player.p }; View.fill(player, 200); } start(); } });
  const nearest = (R, s) => { let b = 1e9, i = 0; R.forEach((q, n) => { const d = Math.hypot(q[0] - s.x, q[1] - s.y, q[2] - s.z); if (d < b) { b = d; i = n; } }); return i; };
  $('rAgain').onclick = () => { again(); start(); }; $('rNext').onclick = () => { enter(nextOf(run.c.def).id); start(); }; $('rMenu').onclick = () => { if (run.c.def.mine) { again(); backToPage(); } else $('toLevels').onclick(); };
  addEventListener('keydown', e => { if (!body.classList.contains('done') || e.repeat) return; if (e.code === 'Escape') again(); else if (S.binds.again.includes(e.code) || S.binds.ledge.includes(e.code)) { again(); start(); } });
  // Points at the next gate, from the edge of the screen if it's out of view
  const aimAt = new THREE.Vector3(); let gateKey = '';
  function runHud() {
    if (Sand.job && !run) { const j = Sand.job, K = Sand.KINDS[j.kind]; text('runT', j.kind === 'jump' ? Math.round(j.high) + ' m' : clockText(j.kind === 'parcel' && j.going ? Math.max(0, j.left) : j.t)); put('runTc', j.going && j.left < 5 ? 'low' : '', c => { $('runT').className = c; }); text('runN', K.name + (j.kind === 'race' ? ', beacon ' + (j.n + 1) + ' of 5' : j.kind === 'parcel' ? j.lost ? ', pick it up' : j.n ? ', take it there' : ', fetch it' : j.from ? '' : ', get to the beacon')); pointAt(Sand.to); }
    const live = run && (playing || W); if (!run) return; const E = run.c.def.endless; $('runT').textContent = clockText(E ? Math.max(0, run.clock) : mara && !mara.over ? mara.t + run.t : run.t); put('runTc', E && run.clock < 4 ? 'low' : '', c => { $('runT').className = c; }); const b = bestOf(run.c.def); text('runN', W ? '' : E ? S.endless ? 'Best ' + S.endless + ' gates' : 'Beat the clock' : mara ? `Marathon, ${Math.min(mara.i + 1, mara.list.length)} of ${mara.list.length}` : run.drill ? 'Practice at ' + run.drill.speed : bet ? 'Bet ' + bet.n + ': beat ' + clockText(run.c.def.par * 1.25) : W ? '' : rivalOf && rivalOf.who && S.ghost !== false ? 'Racing ' + rivalOf.who.name + ' ' + clockText(rivalOf.t) : b ? 'Best ' + clockText(b.t) : ''); if (playing && run.going && !run.drill && !mara && real(run.c.def)) { const q = logOf(run.c.def); if (!run.counted) { run.counted = true; q.n++; } q.s = +(q.s + frameDt).toFixed(2); } { const N = run.gates.length - 1, key = run.c.def.id + run.at; if (key !== gateKey) { gateKey = key; $('gN').textContent = run.at; tip(); $('gAll').textContent = N; $('gLeft').textContent = run.left ? run.left + ' to go' : 'Done'; $('gPips').innerHTML = Array.from({ length: N }, (_, k) => '<i' + (k < run.at ? ' class=ok' : k === run.at ? ' class=now' : '') + '></i>').join(''); } } if (!live) return;
    pointAt(run.next.p);
  }
  // Who you are racing and how far off they are, over their head once they are too small to make out
  const tagAt = new THREE.Vector3(); function rivalTag(g) {
    const el = $('foe'), p = rivalP.p, d = g ? Math.hypot(p.x - player.p.x, p.y - player.p.y, p.z - player.p.z) : 0; let show = !!g && playing && (d > 14 || !run.going); if (show) { tagAt.set(p.x, p.y + 2.3 + d * 0.012, p.z).applyMatrix4(View.cam.matrixWorldInverse); show = tagAt.z < 0; tagAt.applyMatrix4(View.cam.projectionMatrix); show = show && Math.abs(tagAt.x) < 0.97 && Math.abs(tagAt.y) < 0.93; }
    put('foeOn', show, v => { el.style.display = v ? 'block' : 'none'; }); if (!show) return; el.style.transform = `translate(${(tagAt.x + 1) / 2 * innerWidth}px,${(1 - tagAt.y) / 2 * innerHeight}px) translate(-50%,-100%)`; put('foeC', g.who ? g.who.tint : 0x4dbdff, c => { el.style.setProperty('--c', Wear.hex(c)); }); text('foe', (g.who ? g.who.name : 'Your best') + (d > 14 ? ' ' + Math.round(d) + ' m' : ''));
  }
  function pointAt(to) {
    const p = player.p; aimAt.set(to[0], to[1] + 6, to[2]).applyMatrix4(View.cam.matrixWorldInverse); const off = aimAt.z > 0; aimAt.applyMatrix4(View.cam.projectionMatrix); let x = aimAt.x, y = aimAt.y; if (off) { x = -x; y = -y; } const k = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.62), edge = off || k > 1; if (edge) { x /= k; y /= k; }
    const m = $('mark'); m.style.transform = `translate(${(x + 1) / 2 * innerWidth}px,${(1 - y) / 2 * innerHeight}px) translate(-50%,-50%)`; m.firstChild.style.transform = `rotate(${edge ? Math.atan2(x, y) : Math.PI}rad)`; m.lastChild.textContent = Math.round(Math.hypot(to[0] - p.x, to[1] - p.y, to[2] - p.z)) + ' m';
  }
  // First Steps talks you through it, with whatever keys you have set
  function tip() { const d = run && run.c.def; if (!d || !d.tips) return text('tip', ''); let k = 0; while (k + 1 < d.tipAt.length && d.tipAt[k + 1] <= run.at) k++; const words = d.tips[k].replace(/\{(\w+)\}/g, (_, a) => a === 'look' ? names(a) : '<b>' + esc(names(a)) + '</b>'); put('tip', words, v => { $('tip').innerHTML = v; }); }
  function back() { if (hall && Casino.held) return; if (run && run.drill) return drill(); if (run && !run.c.def.open) return face(run.put(player)); player.reset(player.safe); homeZoom(); } // R: the last solid spot you stood on
  const spots = new Set(S.spots || []); // secret places already found. Their beams stay off
  let zoneNow = '', zoneT = 0, cellNow = ''; const WHITE = new THREE.Color(0xffffff);
  function explore(dt) {
    zoneT -= dt; if (zoneT > 0) return; zoneT = 0.25; const z = World.visit(player.p.x, player.p.y, player.p.z);
    { const c = World.key(World.idx(player.p.x), World.idx(player.p.z), World.lev(player.p.y)); const q = World.secretNear(player.p.x, player.p.y, player.p.z); if (q) { if (!spots.has(q.spot)) { spots.add(q.spot); cellNow = ''; if (!tuned() && !Feats.dev) { S.spots = [...(S.spots || []), q.spot].slice(-300); save(); } } if (!tuned()) Feats.give('place' + (q.n + 1)); } if (c !== cellNow && !Sand.job) { cellNow = c; View.beacon(World.beacon(player.p.x, player.p.y, player.p.z, spots)); } } if (z.id === zoneNow || player.rag) return; zoneNow = z.id; View.region(z); const fresh = !S.found.includes(z.id);
    if (fresh) { S.found.push(z.id); if (S.found.length > 4000) S.found.shift(); save(); } const el = $('zone'); el.textContent = z.title; el.dataset.new = fresh ? 'New zone' : 'Been here'; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  }

  // ---------- the trophy room: medals, the rarest things you own, the hardest goals you have met, and your records ----------
  function drawTrophies() {
    const M = [...MEDALS].map(q => q[0]), got = Object.fromEntries(M.map(m => [m, 0])); let stars = 0, n = 0; for (const d of Levels.order().map(q => q.id ? q : level(q))) { const b = d && bestOf(d); if (!b) continue; n++; const m = d.par && medal(d, b.t); if (m) got[m[0]]++; stars += [1, 2, 4].filter(k => (S.stars && S.stars[d.id] || 0) & k).length; }
    const rare = [4, 3, 2].flatMap(k => Feats.SLOT[k].filter(i => Feats.mine(i.kind, i.what)).map(i => ({ ...i, k, name: Wear.nameOf(i.kind, i.what), why: Feats.TIERS[k].name }))), hard = Feats.LIST.filter(f => (f.rare || f.secret) && Feats.has(f.id)).map(f => ({ ...f, k: 5, name: f.name, why: Wear.nameOf(f.kind, f.what) })), st = S.stat && typeof S.stat === 'object' ? S.stat : {};
    const shelf = (l, none) => l.length ? `<div class="shelf">${l.map(i => `<div class="t${i.k}"><img alt="" src="${Shop.portrait(i, S.wear)}"><b>${i.name}</b><span>${i.why}</span></div>`).join('')}</div>` : `<p class="note">${none}</p>`, J = S.jobs || {}, rec = [['Coins earned', Math.round(st.coins || 0).toLocaleString('en')], ['Distance', Math.round(st.km || 0) + ' km'], ['Perfect dashes', st.pd || 0], ['Tricks landed', st.tk || 0], ['Secret places', (S.spots || []).length], ['Endless run', (S.endless || 0) + ' gates'], ['High jump', Math.round(J.jump || 0) + ' m'], ['Goals', Feats.LIST.filter(f => Feats.has(f.id)).length + ' of ' + Feats.LIST.length]];
    $('trophies').innerHTML = `<div class="cups">${M.map(m => `<div><i class="cup ${m}"></i><b>${got[m]}</b><span>${m}</span></div>`).join('')}<div><i class="cup star">&#9733;</i><b>${stars}</b><span>Stars</span></div></div><h3>Rare finds</h3>${shelf(rare, 'Rare, epic and legendary prizes from the Casino stand here.')}<h3>Hard goals</h3>${shelf(hard, 'Goals marked rare, and the secret ones, stand here once you have met them.')}<h3>Records</h3><div class="istats">${rec.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>`;
  }

  // ---------- the sandbox menu: things to do, and the way to its settings ----------
  let sandNote = ''; const aimJob = () => { View.beacon(Sand.to); body.classList.toggle('job', !!Sand.job); if (!Sand.job) cellNow = ''; }, stopJob = () => { Sand.stop(); aimJob(); };
  function drawSand() {
    const J = S.jobs || {}, j = Sand.job; $('sandbox').innerHTML = `<div class="jobs">${Object.entries(Sand.KINDS).map(([k, q]) => { const b = J[k] || 0, r = Sand.rank(k, b); return `<div><b>${q.name}</b><span>${q.how}</span><div class="jm">${q.marks.map((m, i) => `<i class="medal ${['Bronze', 'Silver', 'Gold'][i]}${i < r ? '' : ' no'}"></i>${m}`).join(' ')} ${q.unit}</div><em>${b ? 'Best ' + b.toFixed(q.unit === 'm' ? 0 : 1) + ' ' + q.unit : 'Not done yet'}</em><button class="go" data-job="${k}">${j && j.kind === k ? 'Start again' : 'Start'}</button></div>`; }).join('')}</div><p class="note" role="status">${sandNote}</p>${j ? '<div class="row"><button data-job="">Stop the ' + Sand.KINDS[j.kind].name.toLowerCase() + '</button></div>' : ''}
<div class="row"><button data-home>Go back to the start of the sandbox</button></div>`; sandNote = '';
  }
  $('sandbox').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.home !== undefined) { stopJob(); if (run || hall) enter(''); return $('restart').onclick(); }
    if (d.job === '') { stopJob(); return drawSand(); } if (!d.job) return; if (run || hall) enter(''); const y = View.C.yaw; if (!Sand.start(d.job, player.p, [-Math.sin(y), -Math.cos(y)])) { sandNote = 'There is not enough around you here. Move on a bit and try again.'; return drawSand(); }
    aimJob(); start(); say(Sand.KINDS[d.job].name); callT = 1.4;
  };
  function jobTell(e, v, j) {
    aimJob(); if (e === 'next' || e === 'got') { say(e === 'got' ? 'Got it. Go' : 'Beacon ' + v + ' of 5', '#7fe0a0'); [0, 1].forEach(k => Sound.tone(660 * (1 + k * 0.5), 660 * (1 + k * 0.5), 0.18, 0.14, 'triangle', k * 0.08)); return; }
    if (e === 'drop' || e === 'late') { say(e === 'drop' ? 'You dropped it' : 'Too late', '#ff9c8a'); callT = 1.4; Sound.tone(300, 120, 0.25, 0.15, 'square'); return; }
    const K = Sand.KINDS[j.kind], r = Sand.rank(j.kind, v), pay = [2, 10, 20, 30][r]; S.jobs = S.jobs || {}; const best = v > (S.jobs[j.kind] || 0); const paid = !tuned() && !Feats.dev; if (paid) { if (best) S.jobs[j.kind] = v; S.coins += pay; Feats.add('coins', pay); Feats.add('jobs'); save(); }
    say(`${['Done', 'Bronze', 'Silver', 'Gold'][r]}: ${v.toFixed(K.unit === 'm' ? 0 : 1)} ${K.unit}${best ? ', a new best' : ''}${paid ? '. +' + pay + ' coins' : ''}`, ['#fff', '#f0b27a', '#d9e2f2', '#ffc62b'][r]); callT = 3; View.party(24 + r * 16, TINTS[r]); [523, 659, 784, 1047].slice(0, r + 1).forEach((f, k) => Sound.tone(f, f, 0.22, 0.15, 'triangle', k * 0.09));
  }

  // ---------- loop: fixed 120 Hz physics, drawn at display rate ----------
  const DT = 1 / 120; let last = performance.now(), acc = 0, prev = { ...player.p }, shown = 0, stepD = 0, bedT = 0, bedWas = false;
  function tick(dt) {
    Pad.poll(dt); if (playing && !(hall && Casino.cine > 0.5)) { const l = Pad.turn(dt); if (l) View.look(l[0], l[1]); }
    // The menu stops the world. If you were standing about, the runner keeps breathing
    frameDt = dt; poseStep(dt); let vdt = dt, who = player; if (W) vdt = watchStep(dt); else if (shot) { vdt = 0; View.C.near = View.C.zoom; } else if (playing) { let held = false; if (hall) { const k = Math.hypot(...Pad.move) > 0.3 || on('fwd') || on('back') || on('left') || on('right') || on('jump') || on('dash'); held = Casino.step(dt, k); } if (held) { wish(dt); press.jump = press.dash = press.slide = press.trick = false; acc = 0; prev = { ...player.p }; } else sim(dt); } else if (fin) { scene(dt); who = fin.t < fin.run ? coast : calm; if (run) World.clock(run.t + fin.t); } else if (!frozen) { if (pageNow === 'wear' || (player.ground && player.speed < 1 && !player.rag)) who = calm; else vdt = 0; } draw(dt, vdt, who); if (grabShot) develop(); Sound.music((playing || !!fin) && !shot, fin ? 0 : Math.hypot(player.v.x, player.v.y, player.v.z), player.combo, dt, hall ? Casino.duck : dropping(dt), !W && !shot); if (S.rate && (rateT += dt, ++rateN, rateT > 0.5)) { text('fpsNow', Math.round(rateN / rateT) + ' fps'); rateT = rateN = 0; }
  }
  // In a long quick drop the music sinks away a little, and it is back the moment you touch something
  let sunk = 0; const dropping = dt => { const f = playing && !player.ground && player.state === 'air' && player.v.y < -38; sunk = f ? Math.min(2.6, sunk + dt) : player.ground || !playing || player.state !== 'air' ? 0 : Math.max(0, sunk - dt * 2); return 1 - 0.62 * Math.max(0, Math.min(1, (sunk - 0.6) / 2)); };
  let frameDt = 0, rateT = 0, rateN = 0; const quiet = { stamBox: 0 }, dim = (id, full, dt) => { quiet[id] = full ? quiet[id] + dt : 0; css(id, 'opacity', S.dim && quiet[id] > 1.2 ? '0.4' : '1'); }; // what is full steps back
  const calm = Object.assign(Object.create(player), { v: { x: 0, y: 0, z: 0 }, inp: {}, state: 'run', ground: true, dashT: -1, getup: 0, wallRun: 0, ride: 0, hoopT: 0, wall: null, rag: null, crash: null, hang: null, man: null, slide: false, drop: false });
  function sim(dt) {
    const w = wish(dt); acc += dt;
    while (acc >= DT) {
      acc -= DT; prev = { ...player.p }; if (run) World.clock(run.t);
      player.step({ x: w.x, z: w.z, jump: hold.jump, slide: hold.slide, jumpP: press.jump, dashP: press.dash, slideP: press.slide, trickP: press.trick, face: View.C.yaw + Math.PI }, DT); press.jump = press.dash = press.slide = press.trick = false; if (run) { bestCombo = run.going ? Math.max(bestCombo, Math.floor(player.combo)) : 0; run.step(prev, player, DT); if (run.c.def.endless && playing) endlessStep(DT); } if (Sand.job && !run) Sand.step(player, DT, jobTell); if (!hall) Replay.step(player, View.C, run); if (!playing) break;
      if (Math.hypot(player.p.x - prev.x, player.p.y - prev.y, player.p.z - prev.z) > 6) prev = { ...player.p };
    }
  }
  function draw(dt, vdt, who) {
    const live = playing || !!W, a = playing ? acc / DT : 1, p = player.p, m = k => prev[k] + (p[k] - prev[k]) * a; View.course(run); if (W && run) World.clock(run.t); View.C.late = playing ? 1 - a : 0; { const g = run && !W && !frozen && S.ghost !== false && !run.done && rivalOf; if (g) { Replay.show(g, Replay.when(g, run.t - (1 - a) * DT), rivalP, null, null); rivalP.who = g.who; } View.C.rival = g ? rivalP : null; rivalTag(g); } View.frame(who, m('x'), m('y'), m('z'), vdt, dt);
    const s = Math.hypot(player.v.x, player.v.y, player.v.z); shown += (s - shown) * Math.min(1, 12 * dt);
    text('speed', Math.round(shown)); $('stamBox').classList.toggle('hot', player.inWindow); $('stamBox').classList.toggle('low', player.stam < TUNE.dashCost - 1e-6); drawPips(); if (playing && S.opArt) { const v = player.v, c = Math.cos(View.C.yaw), q = Math.sin(View.C.yaw); Art.draw(dt, { speed: s, air: !player.ground, vy: v.y, y: p.y, top, combo: player.combo, side: (v.x * c - v.z * q) / 25, pal: View.C.pal, sky: View.C.sky, area: $('zone').textContent, song: Sound.track, gates: ahead, still: S.still, sound: Sound.bands }); } dim('stamBox', player.stam >= TUNE.stamina - 0.01, dt);
    if (playing && !player.rag) { top = Math.max(top, s); if (!run && !hall) explore(dt); if (!tuned()) Feats.step(player, s, dt, run || hall ? undefined : S.found.length); } runHud(); text('stats', `Height ${Math.round(player.p.y)} m\nTop speed ${Math.round(top)}\nZones found ${S.found.length}`);
    if (live) barriers(); comboHud(dt); const hot = View.H.heat, sp = $('speed'); const tone = View.H.s > 18 ? '#' + View.H.col.clone().lerp(WHITE, 0.45).getHexString() : '#fff'; css('speed', 'color', tone); sp.classList.toggle('prism', View.H.prism > 0.5); css('speed', 'transform', `scale(${(1 + hot * 0.25 * Math.min(1, S.wow)).toFixed(2)})`);
    callT -= dt; css('call', 'opacity', callT > 0 && live ? Math.min(1, callT * 4).toFixed(2) : '0');
    if (live) {
      if (player.state === 'run' || player.state === 'wall') { stepD += s * dt; if (stepD > 1.6 + s * 0.11) { stepD = 0; Sound.hiss(420, 200, 0.06, 0.16); } }
      const scrape = (player.state === 'slide' && player.ground) || player.state === 'grind'; if ((bedT -= dt) <= 0 || scrape !== bedWas) { bedT = 0.05; bedWas = scrape; Sound.loop(scrape && !(W && W.pause), player.rag || (W && W.pause) ? 0 : s); }
    }
  }
  // Browsers report frame times with a little noise, which shows as judder at speed. Ride the average, and pay back any difference bit by bit
  let even = 1 / 60, owed = 0;
  function loop(t) {
    const raw = Math.min(0.1, Math.max(0, (t - last) / 1000)); last = t; even += (raw - even) * 0.08; let dt = raw;
    if (Math.abs(raw - even) < even * 0.35 && Math.abs(owed) < 0.02) { const pay = Math.max(-0.05, Math.min(0.05, owed / even)) * even; dt = even + pay; } owed += raw - dt; if (Math.abs(owed) > 0.05) owed = 0;
    tick(dt); requestAnimationFrame(loop);
  }
  // ---------- controller ----------
  let doneT = 0; Pad.link({ set: k => S[k], playing: () => playing, listening: () => !!listen && bindTab === 'pad', capture, down: codeDown, up: codeUp, stop, sound: k => Sound.ui(k),
    lost: () => { stop(); toast('The controller went away, so the game is paused'); }, scope: () => W ? $('watch') : body.classList.contains('done') ? $('result') : $('menu'), wait: () => body.classList.contains('done') ? 1.1 : 0.05,
    first: () => W ? ['#wPlay'] : body.classList.contains('done') ? ['#rNext', '#rAgain'] : ['#go', '.ldet .go', '#pages button'], start: () => W ? toggle() : body.classList.contains('done') ? $('rAgain').click() : start(),
    y: () => { if (body.classList.contains('done')) $('rAgain').click(); else if (W) $('wCam').click(); }, more: n => body.classList.contains('done') ? n(3) + 'Try again ' : W ? n(3) + 'Camera ' : begun || run ? n(9) + 'Play ' : '',
    look: (x, y) => { if (W) { if (W.view !== 'free') eye('free'); View.look(x * 3, y * 2); return true; } const s = View.C.show; if (s && !body.classList.contains('done') && Math.abs(x) > Math.abs(y)) { s.yaw -= x * 3; if (frozen) turned.yaw = s.yaw - spotYaw; return true; } return false; },
    back: () => { if (W) return unwatch(); if (body.classList.contains('done')) return $('rMenu').click(); const b = [...document.querySelectorAll('[data-for]:not([hidden]) [data-act=close]')][0]; if (b) b.click(); else if (pageNow !== 'home') home(); else if (begun) start(); },
    changed: () => { bindTab = Pad.on ? 'pad' : 'keys'; if (!listen) drawBinds(); tip(); foundSay(); $('snapHelp').textContent = Pad.on ? `Photo mode. ${Pad.name('Pad0')} keeps the picture, ${Pad.name('Pad1')} carries on` : `Photo mode. Click to keep the picture, ${names('photo')} to carry on`; $('wHow').textContent = Pad.on ? 'Right stick to look around' : 'Drag to look around'; } });
  if (World.setup(plan())) View.reload();
  if (S.seed !== 7) { World.reseed(S.seed); View.reload(); }
  S.mode = level(S.mode) ? S.mode : ''; if (S.found.length > 4000) S.found.length = 4000; { const m = S.mode; if (S.at) player.safe = { ...S.at }; if (m) { enter(m); page('home'); } else { S.mode = ''; page('home'); } }
  if (!run && S.at && [S.at.x, S.at.y, S.at.z].every(Number.isFinite)) { player.reset(S.at); player.safe = { ...S.at }; prev = { ...player.p }; } // pick up where you left off
  requestAnimationFrame(loop);
  // Opened by Driftline.exe: a game in its own window needs its own way out
  if (/[?&]app\b/.test(location.search)) { $('quit').hidden = false; $('quit').onclick = () => { save(); window.close(); }; }
  window.game = { page, Pad, Feats, Shop, tally: Feats.tally, watch, unwatch, clip, snap, get shot() { return shot; }, get W() { return W; }, S, enter, get run() { return run; }, player, Sound, tick, View, keys, hold, press, start, stop }; // handy in the console
}
