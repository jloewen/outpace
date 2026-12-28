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
