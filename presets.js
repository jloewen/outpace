// Whole sets of settings at once: how the game looks and runs, and keys laid out like other games
const Presets = (() => {
  const LOOKS = {
    usual: ['Usual', 'As the game comes', {}],
    comp: ['Competitive', 'Clear view, no effects in the way, clock in the middle', { wow: 0.3, hazeN: 40, partN: 40, lineN: 120, dithN: 40, fps: 60, view: 1200, fov: 85, clock: 'mid', rate: true, tips: 0, opArt: 0, opStats: 0, shakeN: 0 }],
    pretty: ['Best picture', 'Small pixels and a long view. Needs a strong computer', { pix: 2, view: 1600, fps: 24, cols: 40, dithN: 60 }],
    quick: ['Slow computer', 'Larger pixels, a shorter view and no shadows', { pix: 4, view: 500, shade: false, partN: 40, cap: 60, dropsN: 40 }],
    calm: ['Calm', 'No shaking, flashing or sudden zoom', { still: true, wow: 0, shakeN: 0, partN: 50, dropsN: 50 }],
    old: ['Old console', 'Huge pixels, few colors', { pix: 6, fps: 8, cols: 6, dithN: 200, lineN: 60, fov: 65 }],
    film: ['Nothing on screen', 'Only the world and the runner', { opArt: 0, opStats: 0, opMeter: 0, opBox: 0, clock: 'off', tips: 0 }],
    dream: ['Dream', 'Soft lines, thick air, strong colors of speed', { lineN: 30, hazeN: 100, wow: 1.6, fov: 90, cols: 28, fps: 10, partN: 180 }] };
  // Every setting a set may touch. What a set does not name goes back to usual
  const KEYS = ['pix', 'view', 'fps', 'wow', 'fov', 'lineN', 'dithN', 'cols', 'partN', 'shakeN', 'cap', 'shade', 'hazeN', 'darkN', 'dropsN', 'still', 'rate', 'tips', 'opBox', 'opStats', 'opArt', 'opMeter', 'clock'];
  // Only the keys that differ from the usual ones. [first, second]
  const GAMES = {
    usual: ['OutPace', 'Space jumps, Shift dashes, C slides', {}],
    cs: ['Counter-Strike', 'Jump on Space or the wheel, crouch on Ctrl', { jump: ['Space', 'WheelDown'], slide: ['ControlLeft', 'KeyC'], dash: ['ShiftLeft', 'Mouse1'], trick: ['KeyF', 'Mouse0'] }],
    valorant: ['Valorant', 'Crouch on Ctrl, dash on E as Jett', { jump: ['Space', 'WheelDown'], slide: ['ControlLeft', ''], dash: ['KeyE', 'ShiftLeft'], use: ['KeyF', ''], trick: ['KeyC', 'Mouse0'], ledge: ['KeyR', 'KeyQ'], triple: ['KeyX', ''], puton: ['KeyN', ''] }],
    apex: ['Apex Legends and Titanfall', 'Slide on C or Ctrl, dash on Q', { jump: ['Space', 'WheelUp'], slide: ['KeyC', 'ControlLeft'], dash: ['KeyQ', 'ShiftLeft'], triple: ['KeyN', ''], trick: ['KeyF', 'Mouse0'] }],
    fortnite: ['Fortnite', 'Slide on Ctrl, dash on Shift', { slide: ['ControlLeft', 'KeyC'], dash: ['ShiftLeft', 'Mouse0'], trick: ['KeyF', 'KeyQ'], triple: ['KeyN', ''] }],
    over: ['Overwatch', 'Crouch on Ctrl, dash on Shift or E', { slide: ['ControlLeft', 'KeyC'], dash: ['ShiftLeft', 'KeyE'], use: ['KeyF', ''], trick: ['KeyQ', 'Mouse0'], triple: ['KeyN', ''] }],
    mine: ['Minecraft', 'Sneak on Shift slides, Ctrl dashes', { slide: ['ShiftLeft', 'KeyC'], dash: ['ControlLeft', 'Mouse0'] }],
    mirror: ["Mirror's Edge", 'Shift goes down, Q turns the camera', { slide: ['ShiftLeft', ''], dash: ['Mouse0', 'KeyC'], lookL: ['KeyQ', 'ArrowLeft'], triple: ['KeyN', ''] }],
    dead: ['Deadlock', 'Dash on Shift, slide on Ctrl', { slide: ['ControlLeft', 'KeyC'], dash: ['ShiftLeft', ''], trick: ['Mouse0', 'KeyF'] }],
    left: ['Left handed', 'Move with the arrows, the rest by your right little finger', { fwd: ['ArrowUp', 'KeyI'], back: ['ArrowDown', 'KeyK'], left: ['ArrowLeft', 'KeyJ'], right: ['ArrowRight', 'KeyL'], jump: ['ControlRight', 'Numpad0'], dash: ['ShiftRight', 'Mouse2'], slide: ['Enter', 'Mouse0'], lookL: ['KeyA', ''], lookR: ['KeyD', ''], lookU: ['KeyW', ''], lookD: ['KeyS', ''] }] };
  // How far a game turns for one step of the mouse at sensitivity 1, in degrees
  const TURN = { cs: ['Counter-Strike, Apex or another Source game', 0.022], val: ['Valorant', 0.07], ow: ['Overwatch', 0.0066], fn: ['Fortnite (in %)', 0.005555], r6: ['Rainbow Six Siege', 0.00572958] }, OURS = 0.0024 * 180 / Math.PI;
  const convert = (g, v) => +(v * TURN[g][1] / OURS).toFixed(3);
  // The full set of keys: the usual ones, with a game's own put in and taken away from whatever had them
  function keys(id, fresh) { const b = JSON.parse(JSON.stringify(fresh)), m = GAMES[id][2], used = new Set(Object.values(m).flat().filter(Boolean)); for (const a in b) b[a] = m[a] ? m[a].slice() : b[a].map(c => used.has(c) ? '' : c); return b; }
  let el, api, note = '', from = 'cs', num = '', busy = '', seen = null, undo = null;
  const many = n => n + (n === 1 ? ' change' : ' changes');
  // The button on top, then what it found, then what was done
  const tuneBox = () => `<div class="tune"><div><b>${seen ? seen.list.length ? many(seen.list.length) + ' would make it run faster' : 'Nothing to change' : undo ? 'Optimized' : 'Optimize for this computer'}</b><span role="status">${busy || (seen ? `${seen.card}, ${seen.hz} Hz screen` : undo ? many(Object.keys(undo).length) + ' made. The rest is as you had it.' : 'Times the game here and picks settings for the most frames. It asks first.')}</span></div>${seen && seen.list.length ? `<ul>${seen.list.map(([n, a, b]) => `<li>${n}<em>${a}</em><b>${b}</b></li>`).join('')}</ul>` : ''}<div class="row">${seen && seen.list.length ? `<button class="go" data-tune="yes">Make ${many(seen.list.length)}</button><button data-tune="no">Keep mine</button>` : undo ? '<button data-tune="undo">Put them back</button>' : seen ? '<button data-tune="no">OK</button>' : `<button class="go" data-tune="go"${busy ? ' disabled' : ''}>Optimize</button>`}</div></div>`;
  async function tune(k) {
    const draw = () => { const b = el.querySelector('.tune'); if (b) b.outerHTML = tuneBox(); };
    if (k === 'no') seen = null; else if (k === 'yes') { undo = Object.fromEntries(Object.keys(seen.set).map(q => [q, seen.was[q]])); api.set(seen.set); seen = null; return page(); } else if (k === 'undo') { api.set(undo); undo = null; return page(); }
    else { if (busy) return; undo = null; busy = 'Measuring'; draw(); try { seen = await Tune.look(api.tune(), t => { busy = t; draw(); }); } catch { seen = null; } busy = ''; }
    draw(); el.querySelector('.tune button')?.focus({ preventScroll: true });
  }
  function page(node, a) {
    if (node) { el = node; api = a; note = ''; if (!busy) seen = undo = null; } const L = api.look(), same = id => KEYS.every(k => L[k] === (k in LOOKS[id][2] ? LOOKS[id][2][k] : api.usual(k))), nowK = JSON.stringify(api.binds()), out = num > 0 ? convert(from, +num) : 0;
    const row = (attr, D, on) => `<div class="looks">${Object.entries(D).map(([k, [n, t]]) => `<button data-${attr}="${k}" aria-pressed="${on(k)}"><b>${n}</b><span>${t}</span></button>`).join('')}</div>`;
    el.innerHTML = `${tuneBox()}<h3>Picture and effects</h3>${row('look', LOOKS, same)}<h3>Keys like another game</h3><p class="note">Only the keyboard and mouse change. The controller stays as it is.</p>${row('keys', GAMES, k => JSON.stringify(keys(k, api.fresh())) === nowK)}<h3>Mouse speed from another game</h3><div class="row"><select id="pFrom" aria-label="Game">${Object.entries(TURN).map(([k, [n]]) => `<option value="${k}"${k === from ? ' selected' : ''}>${n}</option>`).join('')}</select><label class="pick">Sensitivity there <input type="text" inputmode="decimal" id="pNum" size="6" value="${num}"></label><button data-use${out ? '' : ' disabled'}>${out ? 'Use ' + out : 'Use it'}</button></div><p class="note">Turns as far as it did there for the same move of the mouse. Turn on Raw mouse in Controls for the closest match.</p><p class="note" role="status">${note}</p>`; note = '';
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; let s = ''; if (d.tune) return void tune(d.tune); if (busy) return; if (d.look) { api.set(Object.fromEntries(KEYS.map(k => [k, k in LOOKS[d.look][2] ? LOOKS[d.look][2][k] : api.usual(k)]))); s = `[data-look=${d.look}]`; } else if (d.keys) { api.bind(keys(d.keys, api.fresh())); const c = Object.values(GAMES[d.keys][2]).flat().some(k => k.startsWith('Control')); note = GAMES[d.keys][0] + ' keys are on.' + (c && !api.app ? ' In a browser tab, Ctrl and W together close the tab.' : ''); s = `[data-keys=${d.keys}]`; } else if (d.use !== undefined) { api.set({ sens: Math.max(0.02, Math.min(5, convert(from, +num))) }); note = 'Mouse sensitivity is now ' + convert(from, +num) + '.'; s = '#pNum'; } page(); el.querySelector(s)?.focus({ preventScroll: true }); };
    el.oninput = e => { if (e.target.id === 'pNum') num = e.target.value.replace(',', '.'); else if (e.target.id === 'pFrom') from = e.target.value; const v = num > 0 ? convert(from, +num) : 0, b = el.querySelector('[data-use]'); b.disabled = !v; b.textContent = v ? 'Use ' + v : 'Use it'; };
  }
  return { LOOKS, GAMES, KEYS, TURN, keys, convert, page };
})();
