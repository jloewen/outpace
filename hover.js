// Two small things the menus share: textures made of squares instead of smooth fades, and the window that opens next to whatever the pointer is on
const Px = (() => {
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; // the order in which the squares of a fade fill up
  function make(name, w, h, cell, f, col = '#000') {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w * cell; c.height = h * cell; g.fillStyle = col;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y) * 16 > B[(y & 3) * 4 + (x & 3)] + 0.5) g.fillRect(x * cell, y * cell, cell, cell); document.documentElement.style.setProperty('--px-' + name, `url(${c.toDataURL()})`); return c;
  }
  const far = (x, y, w, h) => Math.hypot((x + 0.5) / w * 2 - 1, (y + 0.5) / h * 2 - 1);
  // Dots and waves for the backs of cards and menus
  const disc = (x, y, w, h, r) => +(Math.hypot(x - (w - 1) / 2, y - (h - 1) / 2) < r); make('dots', 11, 11, 2, (x, y) => disc(x, y, 11, 11, 1.3)); make('spot', 9, 9, 2, (x, y) => disc(x, y, 9, 9, 1.3)); make('bead', 8, 8, 1, (x, y) => disc(x, y, 8, 8, 1.7), '#6fe0ff');
  make('coal', 6, 13, 3, (x, y) => disc(x, y, 6, 13, 2.2), '#ffb04a'); make('coal2', 9, 13, 3, (x, y) => disc(x, y, 9, 13, 1.6), '#ff6f57'); const crest = x => [2, 1, 0, 0, 0, 0, 0, 1, 2][x]; make('crest', 9, 9, 4, (x, y) => +(y === crest(x)), '#c8f4ff'); make('sea', 9, 9, 4, (x, y) => +(y > crest(x)), '#3fb4e8');
  make('halo', 32, 32, 5, (x, y) => 1.02 - far(x, y, 32, 32) * 1.1); make('gloom', 96, 54, 1, (x, y) => (far(x, y, 96, 54) - 0.5) * 1.1, '#0a0418'); make('hush', 96, 54, 1, (x, y) => (far(x, y, 96, 54) - 0.45) * 1, '#0d122b');
  make('fade', 24, 8, 5, x => 1 - (x + 1) / 24); make('burst', 40, 40, 4, (x, y) => (far(x, y, 40, 40) - 0.35) * 4);
  // The ring of squares on the Goals page: v of it is lit
  function ring(v, big, small) {
    const N = 23, l = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = x - 11, b = y - 11, d = Math.hypot(a, b); if (d < 8.3 || d > 11.4) continue; const at = (Math.atan2(a, -b) / 6.28318 + 1) % 1, h = (x * 7 + y * 13 + x * y) % 11; l.push(`<rect x="${x}" y="${y}" width="${h === 3 ? 1 : 0.86}" height="0.86" class="${at < v || v >= 1 ? 'on' : ''} g${h}"/>`); }
    return `<div class="pring"><svg viewBox="-1 -1 25 25" aria-hidden="true"><g class="r1">${l.join('')}</g></svg><b data-t="${big}">${big}</b><span>${small}</span></div>`;
  }
  // A round line made of squares, p wide
  function oval(g, x, y, rx, ry, p) { const n = Math.ceil(8 * Math.max(rx, ry) / p) + 8, s = v => Math.round(v / p) * p; let was = ''; g.fillStyle = g.strokeStyle; for (let i = 0; i < n; i++) { const a = i / n * 6.28318, X = s(x + Math.cos(a) * rx), Y = s(y + Math.sin(a) * ry), k = X + ',' + Y; if (k !== was) g.fillRect(X - p / 2, Y - p / 2, p, p); was = k; } }
  // The dots behind the pages, in the color of the menus
  let was = ''; const field = c => { if (c !== was) { was = c; make('field', 11, 11, 2, (x, y) => disc(x, y, 11, 11, 1.3), c); } };
  return { ring, oval, field };
})();
const Hover = (() => {
  const el = document.createElement('div'); el.id = 'hov'; el.hidden = true; el.setAttribute('role', 'tooltip'); document.body.append(el); let at = null; const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  // data-hov = "name|what it is|more|how far, 0 to 1|the number"
  function show(t) {
    if (at === t && !el.hidden) return; at = t; const [name, what, more, k, n] = t.dataset.hov.split('|'); el.innerHTML = `<b>${esc(name)}</b>${what ? `<p>${esc(what)}</p>` : ''}${n ? `<div class="pbar"><s style="width:${k * 100}%"></s><q>${esc(n)}</q></div>` : ''}${more ? `<em>${esc(more)}</em>` : ''}`; el.hidden = false;
    const z = +getComputedStyle(el).zoom || 1, r = t.getBoundingClientRect(), b = el.getBoundingClientRect(), x = Math.max(8, Math.min(innerWidth - b.width - 8, r.left + r.width / 2 - b.width / 2)), y = r.top - b.height - 10 > 6 ? r.top - b.height - 10 : Math.min(innerHeight - b.height - 6, r.bottom + 10); el.style.left = x / z + 'px'; el.style.top = y / z + 'px';
  }
  const hide = () => { at = null; el.hidden = true; }, over = e => { const t = e.target.closest && e.target.closest('[data-hov]'); if (t) show(t); else if (at) hide(); };
  document.addEventListener('pointerover', over); document.addEventListener('focusin', e => { if (e.target.matches('[data-hov]') && e.target.matches(':focus-visible')) show(e.target); else if (at) hide(); }); addEventListener('scroll', () => at && hide(), true); addEventListener('keydown', e => { if (e.code === 'Escape' && at) hide(); }, true); document.addEventListener('pointerdown', hide); setInterval(() => { if (at && (!at.isConnected || !at.offsetParent && at.getClientRects().length === 0)) hide(); }, 200);
  return { show, hide, get on() { return at; } };
})();
// Opening a prize: a box that shakes, bursts, and leaves the prize standing there. Everything in big squares, twelve pictures a second. It lies over the page and asks for nothing
const Unbox = (() => {
  let box = null, timer = 0; const W = 192, H = 108, end = () => { clearInterval(timer); timer = 0; if (box) { box.remove(); box = null; } };
  function open(src, name, sub, rare, tone) {
    end(); const st = getComputedStyle(document.getElementById('menu')), C = k => st.getPropertyValue('--' + k).trim() || '#ffd23f', P = [C('gold'), C('coral'), C('cyan'), rare ? '#a98aff' : '#7fe0a0'], im = new Image(); im.src = src; box = document.createElement('div'); box.id = 'unbox'; box.innerHTML = `<canvas width="${W}" height="${H}"></canvas><p hidden><b></b><span></span></p>`; box.querySelector('b').textContent = name; box.querySelector('span').textContent = sub; for (const k of ['gold', 'coral', 'cyan', 'ink', 'text', 'soft']) box.style.setProperty('--' + k, C(k)); document.body.append(box);
    const g = box.firstChild.getContext('2d'), me = box, bits = Array.from({ length: rare ? 90 : 60 }, (_, i) => { const a = i * 2.4, v = 3 + i * 7 % 9; return { x: 96, y: 60, u: Math.cos(a) * v, v: Math.sin(a) * v * 0.7 - 3, s: 2 + i % 3 * 2, c: P[i % 4] }; }); let f = 0; g.imageSmoothingEnabled = false; const T0 = 9, R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const step = () => {
      if (box !== me) return; g.clearRect(0, 0, W, H); const u = f - T0; f++; if (f > (rare ? 46 : 38)) return end();
      if (u < 0) { const j = (f % 2 ? 1 : -1) * Math.min(5, f * 0.7), q = f * 0.8, x = 96 + j, y = 62; R(x - 20 - q / 2, y - 14 - q / 2, 40 + q, 30 + q, rare ? '#8a5cff' : C('coral')); R(x - 24 - q / 2, y - 22 - q / 2 - (f % 3), 48 + q, 10, rare ? '#a98aff' : '#ff8d78'); R(x - 4, y - 22 - q / 2, 8, 38 + q, C('gold')); R(x - 12, y - 30 - q / 2, 9, 7, C('gold')); R(x + 3, y - 30 - q / 2, 9, 7, C('gold')); if (f > 5) for (let k = 0; k < 5; k++) R(x - 20 + k * 9, y - 24 - q / 2 - k % 2 * 3, 4, 4, '#ffffff'); tone && tone(f); return; }
      if (u === 0) { R(0, 0, W, H, '#ffffff'); tone && tone(-1); return; }
      // Rays of squares that turn, one notch at a time
      const n = 12, a0 = Math.floor(u / 2) * 0.13, far = Math.min(1, u / 5); for (let k = 0; k < n; k++) for (let d = 18; d < 104 * far; d += 7) { const a = a0 + k / n * 6.2832, w = 2 + d * 0.09; if ((k + Math.floor(d / 7) + u) % 5 === 0) continue; R(96 + Math.cos(a) * d - w / 2, 54 + Math.sin(a) * d - w / 2, w, w, P[k % 3]); }
      for (const b of bits) { b.x += b.u; b.y += b.v; b.v += 0.75; b.u *= 0.94; if (u < 24) R(b.x, b.y, b.s, b.s, b.c); }
      const k = u < 5 ? [0.3, 0.8, 1.35, 1.12, 0.94][u] : 1, z = 62 * k, g1 = u % 9 === 4 ? 3 : 0; for (let y = -7; y <= 7; y++) { const w = Math.sqrt(1 - (y / 7.6) ** 2) * 38 * Math.min(1, k); R(96 - Math.round(w / 5) * 5, 54 + y * 5 - 2, Math.round(w / 5) * 10, 5, C('ink')); }
      if (im.complete && im.naturalWidth) for (let y = 0; y < 6; y++) { const sh = im.naturalHeight / 6; g.drawImage(im, 0, y * sh, im.naturalWidth, sh, Math.round(96 - z / 2 + (y % 2 ? g1 : -g1)), Math.round(54 - z / 2 + y * z / 6), Math.round(z), Math.ceil(z / 6)); }
      if (u === 3) me.lastChild.hidden = false;
    }; timer = setInterval(step, 83); step();
  }
  return { open, end };
})();
// Bars that hold more than fits. They slide sideways, and an arrow stands at the end where there is more. Works for any bar: name it here, or give it data-slide
const Slide = (() => {
  const WHICH = '#tops,#bShelf,[data-slide]', known = new WeakMap(); let due = 0;
  function look() {
    due = 0; for (const e of document.querySelectorAll(WHICH)) { let k = known.get(e); const home = e.offsetParent; if (!home) { if (k) k.l.hidden = k.r.hidden = true; continue; }
      const more = e.scrollWidth > e.clientWidth + 3 && getComputedStyle(e).overflowX !== 'visible'; if (!k) { if (!more) continue; const make = way => { const b = document.createElement('button'); b.type = 'button'; b.className = 'slid ' + (way < 0 ? 'l' : 'r'); b.setAttribute('aria-label', way < 0 ? 'Back' : 'More'); b.tabIndex = -1; b.innerHTML = '<i></i>'; b.onclick = q => { q.stopPropagation(); e.scrollBy({ left: way * Math.max(120, e.clientWidth * 0.7), behavior: document.body.classList.contains('still') ? 'auto' : 'smooth' }); }; return b; }; k = { l: make(-1), r: make(1) }; known.set(e, k); e.addEventListener('scroll', soon, { passive: true }); e.addEventListener('wheel', q => { if (q.deltaY && !q.shiftKey && e.scrollWidth > e.clientWidth + 3) { e.scrollLeft += q.deltaY; q.preventDefault(); } }, { passive: false }); }
      if (k.l.parentNode !== home) home.append(k.l, k.r); k.l.hidden = !more || e.scrollLeft < 4; k.r.hidden = !more || e.scrollLeft + e.clientWidth > e.scrollWidth - 4;
      if (more) { const y = e.offsetTop + 'px', h = e.clientHeight + 'px'; for (const b of [k.l, k.r]) { b.style.top = y; b.style.height = h; } k.l.style.left = e.offsetLeft + 'px'; k.r.style.left = e.offsetLeft + e.offsetWidth - 36 + 'px'; } }
  }
  const soon = () => { if (!due) due = requestAnimationFrame(look); }; addEventListener('resize', soon); setInterval(() => { if (!document.hidden && !document.body.classList.contains('playing')) look(); }, 300);
  return { look, see(b) { if (b && b.parentNode.scrollWidth > b.parentNode.clientWidth) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); soon(); } };
})();
// The frame that goes to whatever you point at or land on with the keys, and the squares that fly off a click. One element for the whole game, so there is never more than one frame. The frame moves in steps
const Frame = (() => {
  const WHAT = 'button,select,summary,input,label.any,label.pick', el = document.createElement('div'), cv = document.createElement('canvas'), g = cv.getContext('2d'); el.id = 'frame'; el.hidden = true; cv.id = 'pop'; cv.width = cv.height = 60; cv.hidden = true; for (const n of [el, cv]) { n.setAttribute('aria-hidden', 'true'); document.body.append(n); }
  let at = null, clips = [], now = null, loop = 0, bits = [], timer = 0, left = 0; const calm = () => document.body.classList.contains('still') || matchMedia('(prefers-reduced-motion:reduce)').matches, away = () => document.body.classList.contains('playing');
  function off() { at = null; now = null; el.hidden = true; cancelAnimationFrame(loop); loop = 0; }
  // Where it should be now: the thing itself, cut off where the list it is in ends
  function spot() { const r = at.getBoundingClientRect(); let a = r.left, b = r.top, c = r.right, d = r.bottom; for (const p of clips) { const q = p.getBoundingClientRect(); a = Math.max(a, q.left); b = Math.max(b, q.top); c = Math.min(c, q.right); d = Math.min(d, q.bottom); } return c - a < 12 || d - b < 12 ? null : [a, b, c - a, d - b].map(Math.round); }
  function step() {
    loop = 0; if (!at) return; if (!at.isConnected || at.disabled || away()) return off(); const s = spot(); if (!s) { el.hidden = true; now = null; loop = requestAnimationFrame(step); return; }
    if (!now || calm()) now = s; else now = now.map((v, k) => Math.abs(s[k] - v) < 5 ? s[k] : v + (s[k] - v) * 0.42); const t = now.map(v => Math.round(v / 2) * 2).join(); if (t !== el.at) { el.at = t; const [x, y, w, h] = t.split(','); el.style.cssText = `transform:translate(${x}px,${y}px);width:${w}px;height:${h}px`; } if (el.hidden) el.hidden = false; loop = requestAnimationFrame(step);
  }
  function to(t) { if (t === at) return; if (!t || t.disabled || away()) return off(); at = t; clips = []; for (let p = t.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX !== 'visible' || s.overflowY !== 'visible') clips.push(p); } if (!loop) loop = requestAnimationFrame(step); }
  function pop(x, y) {
    if (calm() || away()) return; const st = getComputedStyle(document.getElementById('menu')), C = ['gold', 'cyan', 'text', 'coral'].map(k => st.getPropertyValue('--' + k).trim() || '#ffd23f'); left = 9; cv.style.transform = `translate(${Math.round(x) - 90}px,${Math.round(y) - 90}px)`; cv.hidden = false;
    bits = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283 + Math.random() * 0.4, v = 2.2 + Math.random() * 2.6; return { x: 30, y: 30, u: Math.cos(a) * v, v: Math.sin(a) * v - 0.6, s: 2 + i % 3, c: C[i % 4] }; });
    if (!timer) timer = setInterval(() => { g.clearRect(0, 0, 60, 60); if (--left < 0) { clearInterval(timer); timer = 0; cv.hidden = true; return; } for (const b of bits) { b.x += b.u; b.y += b.v; b.u *= 0.86; b.v = b.v * 0.86 + 0.18; const z = Math.max(1, Math.round(b.s * Math.min(1, left / 5))); g.fillStyle = b.c; g.fillRect(Math.round(b.x - z / 2), Math.round(b.y - z / 2), z, z); } }, 36);
  }
  const find = e => { const t = e.target.closest && e.target.closest(WHAT); return t && !t.closest('#hud') ? t : null; };
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') to(find(e)); }); document.addEventListener('focusin', e => { const t = find(e); if (t && t.matches(':focus-visible')) to(t); }); document.addEventListener('pointerleave', () => to(null));
  document.addEventListener('pointerdown', e => { const t = find(e); if (!t || t.disabled) return; pop(e.clientX, e.clientY); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }, true);
  document.addEventListener('keydown', e => { if (e.repeat || !['Enter', 'Space'].includes(e.code) || !at || document.activeElement !== at || at.matches('input[type=text],textarea')) return; const s = spot(); if (s) pop(s[0] + s[2] / 2, s[1] + s[3] / 2); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }, true);
  return { to, off, get at() { return at; } };
})();
// The same words are never on the screen twice: when the bar above already says where you are, the first heading of the page stays away
const Once = (() => {
  const norm = s => String(s || '').toLowerCase().replace(/^(your|the) | settings$| of the menus$/g, '').replace(/\s+/g, ' ').trim(), seen = e => e && e.getClientRects().length > 0; let due = false;
  function look() {
    due = false; const page = [...document.querySelectorAll('#pages>[data-for]')].find(p => !p.hidden); if (!page) return; for (const h of page.querySelectorAll('.twice')) h.classList.remove('twice');
    const says = [document.getElementById('mWhere'), ...document.querySelectorAll('#tops [aria-current],#nav [aria-current]')].filter(seen).map(e => norm(e.textContent)).filter(Boolean); for (const h of page.querySelectorAll('h2,h3')) if (seen(h) && says.includes(norm(h.firstChild && h.firstChild.nodeType === 3 ? h.firstChild.nodeValue : h.textContent))) h.classList.add('twice');
    // A button that leads where the bar above already leads, too
    const ways = new Set([...document.querySelectorAll('#tops [data-part],#nav [data-page]')].filter(seen).map(b => b.dataset.page || 'part:' + b.dataset.part)); for (const b of page.querySelectorAll('.deep [data-page],.hpics [data-part],.hpics [data-do]')) if (ways.has(b.dataset.page) || ways.has('part:' + (b.dataset.part || b.dataset.do))) b.classList.add('twice');
  }
  new MutationObserver(() => { if (!due) { due = true; queueMicrotask(look); } }).observe(document.getElementById('menu'), { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-current'] }); return { look };
})();
