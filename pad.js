// Controllers: reading the sticks and buttons, knowing which of controller and keyboard was used last, and getting round every menu without a mouse.
// main.js decides what the buttons do while you play. Here they arrive there as codes, Pad0 to Pad16, next to the keys and mouse buttons
const Pad = (() => {
  const DIRS = ['D-pad up', 'D-pad down', 'D-pad left', 'D-pad right'], NAMES = { xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'Left stick click', 'Right stick click', ...DIRS, 'Xbox'], sony: ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', ...DIRS, 'PS'], nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'Left stick click', 'Right stick click', ...DIRS, 'Home'] };
  const $ = q => document.querySelector(q), body = document.body, SEL = 'button:not(:disabled),input:not(:disabled):not([type=file]),select:not(:disabled),textarea:not(:disabled),canvas[tabindex]';
  let ctx = null, on = false, kind = 'xbox', pad = null, was = [], now = [], move = [0, 0], look = [0, 0], dir = '', dirT = 0, dirN = 0, last = null, inPage = '', slid = null, cursor = null, keysFor = null, scopeWas = null, scopeT = 0, hinted = '', mouse = 0, mouseT = 0;
  const name = c => NAMES[kind][+c.slice(3)] || 'Button ' + (+c.slice(3) + 1);
  function use(v) { if (on === v) return; on = v; body.classList.toggle('pad', v); if (!v) cursorOff(); hinted = ''; ctx.changed(); }
  // Which one was used last. Only real input counts, not what this file sends on the player's behalf
  for (const t of ['keydown', 'mousedown', 'wheel']) addEventListener(t, e => { if (e.isTrusted && ctx) use(false); }, { capture: true, passive: true });
  addEventListener('mousemove', e => { if (!e.isTrusted || !on || !ctx) return; if (e.timeStamp - mouseT > 250) mouse = 0; mouseT = e.timeStamp; mouse += Math.hypot(e.movementX, e.movementY); if (mouse > 14) { mouse = 0; use(false); } }, true); // a nudged desk is not a choice
  addEventListener('gamepaddisconnected', e => { if (pad && e.gamepad.index === pad.index) { pad = null; was = []; now = []; move = [0, 0]; look = [0, 0]; if (on && ctx.playing()) ctx.lost(); } });
  // A stick has no exact middle: small readings are nothing, and the rest is spread over the whole range again
  const stick = (x = 0, y = 0, dead) => { const l = Math.hypot(x, y); if (l <= dead) return [0, 0]; const k = Math.min(1, (l - dead) / (0.97 - dead)) / l; return [x * k, y * k]; };
  function read() {
    let best = null; for (const g of navigator.getGamepads?.() || []) { if (!g || !g.connected || g.buttons.length < 10) continue; if (g.buttons.some(b => b.pressed) || g.axes.slice(0, 4).some(a => Math.abs(a) > 0.5)) { if (!best || g.index === pad?.index) best = g; } else if (!best && (!pad || g.index === pad.index)) best = g; } if (!best) { was = now; now = []; move = [0, 0]; look = [0, 0]; return false; }
    if (!pad || best.index !== pad.index) { const id = best.id.toLowerCase(); kind = /054c|sony|dualshock|dualsense|playstation|^wireless controller/.test(id) ? 'sony' : /057e|nintendo|switch|joy-con/.test(id) ? 'nintendo' : 'xbox'; was = []; now = []; if (on) ctx.changed(); } pad = best;
    was = now; now = best.buttons.map((b, i) => i === 6 || i === 7 ? b.pressed && b.value === 0 || b.value > (was[i] ? 0.2 : 0.35) : b.pressed); const dead = ctx.set('padDead') / 100; move = stick(best.axes[0], best.axes[1], dead); look = stick(best.axes[2], best.axes[3], dead);
    if (now.some((v, i) => v && !was[i]) || Math.hypot(...move) > 0.25 || Math.hypot(...look) > 0.25) use(true); return true;
  }
  const hit = i => !!now[i] && !was[i];
  function poll(dt) {
    if (!ctx || !read() && !on) return; const live = ctx.playing(); if (ctx.listening()) { const i = now.findIndex((v, k) => v && !was[k]); if (i >= 0) ctx.capture(i === 9 ? '' : 'Pad' + i); return; }
    if (live) { if (cursor) cursorOff(); hint(''); scopeWas = null; for (let i = 0; i < Math.max(now.length, was.length); i++) if (now[i] && !was[i]) { if (i === 9) { ctx.stop(); break; } ctx.down('Pad' + i); if (!ctx.playing()) break; } else if (!now[i] && was[i]) ctx.up('Pad' + i); return; }
    for (let i = 0; i < was.length; i++) if (was[i] && !now[i]) ctx.up('Pad' + i); if (on) menu(dt);
  }
  // How far to turn the view this frame. Gentle near the middle, for aiming, and quick at the edge
  function turn(dt) { const l = Math.hypot(...look); if (!l || !on) return null; const k = l ** 0.8 * dt * ctx.set('padSens') / 100; return [look[0] * k * 3.6, look[1] * k * 2.3 * (ctx.set('flipY') ? -1 : 1)]; }
  function rumble(strong, weak, ms) { if (!on || !pad || !ctx.set('rumble')) return; try { pad.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {}); } catch {} }

  // ---------- menus ----------
  const seen = e => e.checkVisibility ? e.checkVisibility({ visibilityProperty: true }) && e.getClientRects().length > 0 : e.getClientRects().length > 0, scope = () => keysFor ? $('#osk') : ctx.scope(), list = s => [...s.querySelectorAll(SEL)].filter(seen), part = e => e.closest('#rail') ? 'rail' : 'page', mark = e => e.tagName + '#' + e.id + JSON.stringify(e.dataset) + (e.id || Object.keys(e.dataset).length ? '' : e.textContent.slice(0, 30));
  function focus(e, move) { if (!e) return; e.focus({ preventScroll: true }); const r = e.getBoundingClientRect(); last = { mark: mark(e), r, part: part(e) }; if (last.part === 'page') inPage = last.mark; if (move) { e.scrollIntoView({ block: 'center', inline: 'nearest' }); last.r = e.getBoundingClientRect(); ctx.sound('hover'); } }
  // Pages draw themselves again after a click. Find the same thing again, or else whatever is where it was
  function here(s) {
    const a = document.activeElement; if (a && a !== body && s.contains(a) && seen(a)) { if (!last || last.mark !== mark(a)) focus(a); return a; }
    const l = list(s); if (!l.length) return null; let e = last && l.find(q => mark(q) === last.mark); if (!e && last && scopeWas === s) { const near = q => { const r = q.getBoundingClientRect(); return Math.hypot(r.left - last.r.left, r.top - last.r.top) + (part(q) === last.part ? 0 : 1e4); }; e = l.reduce((b, q) => near(q) < near(b) ? q : b); }
    e = e || ctx.first().map(q => s.querySelector(q)).find(q => q && seen(q) && !q.disabled) || l[0]; focus(e); return e;
  }
  function step(s, a, d) {
    const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[d], A = a.getBoundingClientRect(), p = part(a), l = list(s).filter(e => e !== a); let best = null, low = 1e9;
    for (const e of l) { const B = e.getBoundingClientRect(), same = part(e) === p; if (dx && !same) continue; const ahead = dx ? dx * (B.left + B.right - A.left - A.right) / 2 : dy * (B.top + B.bottom - A.top - A.bottom) / 2, gap = dx > 0 ? B.left - A.right : dx < 0 ? A.left - B.right : dy > 0 ? B.top - A.bottom : A.top - B.bottom; if (ahead < 3 || gap < -Math.min(dx ? A.width : A.height, dx ? B.width : B.height) * 0.45) continue;
      const off = dx ? Math.max(0, B.top - A.bottom, A.top - B.bottom) : Math.max(0, B.left - A.right, A.left - B.right); if (dx && same && off > 2) continue; const v = Math.max(0, gap) + off * 3 + (dx ? Math.abs(B.top - A.top) : Math.abs(B.left - A.left)) * 0.12 + (same ? 0 : 1000); if (v < low) { low = v; best = e; } }
    if (best && dy && part(best) === 'rail') best = best.parentNode.querySelector('[aria-current]') || best; else if (best && p === 'rail' && part(best) === 'page') best = l.find(e => part(e) === 'page' && mark(e) === inPage) || s.querySelector('.lv.on') || best; focus(best, true);
  }
  const tell = (e, t) => e.dispatchEvent(new Event(t, { bubbles: true })), settle = () => { if (!slid) return; const e = slid; slid = null; if (e.isConnected) tell(e, 'change'); };
  function nudge(e, k) { // left and right on a slider or a list of choices
    if (e.tagName === 'SELECT') { const n = Math.max(0, Math.min(e.options.length - 1, e.selectedIndex + k)); if (n === e.selectedIndex) return; e.selectedIndex = n; tell(e, 'input'); return tell(e, 'change'); }
    const st = +e.step || 1, n = (e.max - e.min) / st, much = dirN < 5 ? 1 : Math.max(1, Math.round(n / (dirN < 16 ? 50 : 22))), v = Math.max(+e.min, Math.min(+e.max, +e.value + k * st * much)); if (v === +e.value) return; e.value = v; slid = e; tell(e, 'input');
  }
  const INKS = ['#ffffff', '#f4ecd8', '#ffd23f', '#ff9f43', '#ff6f57', '#ff3d7c', '#ff8ad0', '#b967ff', '#5a6cff', '#3f86b8', '#6fe0ff', '#45dcd8', '#39ff14', '#3f9a4a', '#7a5230', '#8a8f9c', '#161c3a'];
  function act(e) {
    const t = e.type; if (e.tagName === 'CANVAS') { const r = e.getBoundingClientRect(); return cursorOn(r.left + r.width / 2, r.top + r.height / 2); } if (/^(text|search|textarea)$/.test(t)) return typing(e); if (t === 'range') return; if (t === 'color') { e.value = INKS[(INKS.indexOf(e.value) + 1) % INKS.length]; tell(e, 'input'); return tell(e, 'change'); }
    if (e.tagName === 'SELECT') { e.selectedIndex = (e.selectedIndex + 1) % e.options.length; tell(e, 'input'); return tell(e, 'change'); } e.click();
  }
  function tabs(s, n, k) {
    const nav = s.querySelector('#nav'), G = [...(nav ? [seen(nav) ? nav : $('#tops')] : []), ...s.querySelectorAll('.tabs')].filter(g => seen(g) && g.querySelector('button')); const g = G[Math.min(n, G.length - 1)]; if (!g || (n && G.length < 2)) return;
    const l = [...g.querySelectorAll('button:not(:disabled)')].filter(b => seen(b) && b.dataset.back === undefined && b.dataset.cat !== ''), i = l.findIndex(b => b.matches('[aria-pressed=true],[aria-current]:not([aria-current=false])')), b = l[(i + k + l.length) % l.length]; if (!b) return; const m = mark(b); b.click(); const e = list(s).find(q => mark(q) === m); if (e) focus(e, true);
  }
  function menu(dt) {
    const s = scope(); if (!s) return; if (s !== scopeWas) { scopeWas = s; scopeT = 0; dir = 'x'; } scopeT += dt; if (scopeT < ctx.wait()) return; // so a jump pressed at the finish line does not choose something
    if (hit(10)) cursor ? cursorOff() : cursorOn(); if (cursor) return point(dt);
    let a = here(s); const [x, y] = move, d = now[12] ? 'up' : now[13] ? 'down' : now[14] ? 'left' : now[15] ? 'right' : Math.max(Math.abs(x), Math.abs(y)) < 0.5 ? '' : Math.abs(x) > Math.abs(y) ? x > 0 ? 'right' : 'left' : y > 0 ? 'down' : 'up'; let go = false;
    if (dir === 'x') { if (!d) dir = ''; } else if (d !== dir) { dir = d; dirT = 0.36; dirN = 0; go = !!d; if (!d) settle(); } else if (d && (dirT -= dt) <= 0) { dirT = 0.09; dirN++; go = true; }
    if (go && a) { const flat = d === 'left' || d === 'right'; if (flat && (a.type === 'range' || a.tagName === 'SELECT')) nudge(a, d === 'left' ? -1 : 1); else { settle(); step(s, a, d); } }
    if (hit(0) && a) { settle(); act(a); } else if (hit(1)) { settle(); keysFor ? typed() : ctx.back(); } else if (hit(9)) { settle(); keysFor ? typed() : ctx.start(); } else if (hit(3)) keysFor ? key(' ') : ctx.y(); else if (hit(2)) { if (keysFor) key('del'); } else if (hit(4) || hit(5)) { settle(); if (!keysFor) tabs(s, 0, hit(5) ? 1 : -1); } else if (hit(6) || hit(7)) { settle(); if (!keysFor) tabs(s, 1, hit(7) ? 1 : -1); }
    if (ctx.playing()) return; const l = Math.hypot(...look); if (l && !ctx.look(look[0] * dt, look[1] * dt)) roll(document.activeElement, look[1] * dt * 1100);
    const n = i => `<b>${name('Pad' + i)}</b> `; hint(keysFor ? n(0) + 'Type ' + n(2) + 'Delete ' + n(3) + 'Space ' + n(1) + 'Done' : (a && (a.type === 'range' || a.tagName === 'SELECT') ? '<b>Left, right</b> Change ' : n(0) + (a && a.tagName === 'CANVAS' ? 'Draw with a cursor ' : 'Choose ')) + n(1) + 'Back ' + ctx.more(n) + (s.querySelector('.tabs,#nav') ? n(4) + n(5) + 'Tabs' : ''));
  }
  function roll(e, y) { while (e && e !== document.documentElement && !(e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; if (e) e.scrollTop += y; }
  const bar = document.createElement('div'); bar.id = 'padHint'; body.append(bar); function hint(h) { if (h !== hinted) { hinted = h; bar.innerHTML = h; bar.hidden = !h; } }

  // ---------- a cursor for the places made for a mouse: the level plan and the note grid ----------
  const dot = document.createElement('div'); dot.id = 'padCur'; dot.hidden = true; body.append(dot);
  function cursorOn(x, y) { const r = document.activeElement?.getBoundingClientRect(); cursor = { x: x ?? (r && r.width ? r.left + r.width / 2 : innerWidth / 2), y: y ?? (r && r.width ? r.top + r.height / 2 : innerHeight / 2), on: null }; dot.hidden = false; place(); }
  function cursorOff() { if (!cursor) return; if (cursor.on) send(cursor.on, 'pointercancel'); cursor = null; dot.hidden = true; }
  const place = () => { dot.style.transform = `translate(${cursor.x}px,${cursor.y}px)`; }, send = (e, t, o = {}) => e.dispatchEvent(new (t === 'wheel' ? WheelEvent : t === 'click' ? MouseEvent : PointerEvent)(t, { bubbles: true, cancelable: true, clientX: cursor.x, clientY: cursor.y, button: 0, buttons: cursor.on ? 1 : 0, ...(t === 'wheel' || t === 'click' ? {} : { pointerId: 77, pointerType: 'mouse', isPrimary: true }), ...o }));
  function point(dt) {
    const v = Math.hypot(...move), k = v * 1000 * dt; if (v || now[12] || now[13] || now[14] || now[15]) { cursor.x = Math.max(0, Math.min(innerWidth - 1, cursor.x + move[0] * k + ((now[15] ? 1 : 0) - (now[14] ? 1 : 0)) * 160 * dt)); cursor.y = Math.max(0, Math.min(innerHeight - 1, cursor.y + move[1] * k + ((now[13] ? 1 : 0) - (now[12] ? 1 : 0)) * 160 * dt)); place(); const e = cursor.on || document.elementFromPoint(cursor.x, cursor.y); if (e) send(e, 'pointermove'); }
    const under = document.elementFromPoint(cursor.x, cursor.y); if (hit(0) && under) { cursor.on = under; send(under, 'pointerdown'); } else if (!now[0] && cursor.on) { const e = cursor.on; cursor.on = null; send(e, 'pointerup'); if (cursor && e.isConnected && (e === under || e.contains(under))) { const t = e.closest('input,select'); if (t && t.type !== 'checkbox') focus(t); else send(e, 'click'); if (t && /^(text|textarea)$/.test(t.type)) { cursorOff(); return typing(t); } } }
    if (!cursor) return; const z = (now[6] ? 1 : 0) - (now[7] ? 1 : 0); if (z && under) send(under, 'wheel', { deltaY: z * 700 * dt }); if (look[1] && under) roll(under, look[1] * dt * 1100); if (hit(1) || hit(9)) return cursorOff(); const n = i => `<b>${name('Pad' + i)}</b> `; hint('<b>Left stick</b> Move ' + n(0) + 'Press or hold to drag ' + n(6) + n(7) + 'Zoom ' + n(1) + 'Put the cursor away');
  }

  // ---------- letters on the screen ----------
  const osk = document.createElement('div'); osk.id = 'osk'; osk.hidden = true; body.append(osk); let shift = true; osk.onclick = e => { const b = e.target.closest('button'); if (b) key(b.dataset.key); };
  function typing(e) { keysFor = { e, mark: mark(e) }; shift = !e.value; osk.hidden = false; keys(); focus(osk.querySelector('[data-key=q]')); }
  function keys() { const v = keysFor.e.value; osk.innerHTML = `<div class="oskT">${v.slice(-60).replace(/[&<]/g, c => '&#' + c.charCodeAt(0) + ';')}<i></i></div>` + ['1234567890', 'qwertyuiop', "asdfghjkl'", 'zxcvbnm,.-'].map(r => `<div>${[...r].map(c => `<button data-key="${c}">${shift ? c.toUpperCase() : c}</button>`).join('')}</div>`).join('') + '<div><button data-key="up">Shift</button><button data-key=" ">Space</button><button data-key="del">Delete</button><button data-key="ok">Done</button></div>'; }
  function key(c) {
    if (c === 'ok') return typed(); if (c === 'up') shift = !shift; else { let e = keysFor.e; if (!e.isConnected) e = keysFor.e = [...document.querySelectorAll('input,textarea')].find(q => mark(q) === keysFor.mark) || e; const v = c === 'del' ? e.value.slice(0, -1) : e.value + (shift ? c.toUpperCase() : c); if (e.maxLength > 0 && v.length > e.maxLength) return; e.value = v; shift = c === 'del' ? !v : c === ' '; tell(e, 'input'); } keys();
  }
  function typed() { const q = keysFor; keysFor = null; osk.hidden = true; last = { mark: q.mark, r: q.e.getBoundingClientRect(), part: 'page' }; if (q.e.isConnected) { focus(q.e); tell(q.e, 'change'); } }

  return { link(c) { ctx = c; }, poll, name, turn, rumble, get on() { return on; }, get move() { return on ? move : [0, 0]; }, get kind() { return kind; }, use };
})();
