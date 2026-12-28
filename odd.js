// The dread. Something enormous lives behind all of this, and now and then it shows: limbs behind the menus, a line on every page, sounds from far below, beasts on the horizon, and moments when it
// notices you. It never blocks anything, never changes how you move, and never touches a time. One switch turns the whole of it off, in the dev mode menu
const Odd = (() => {
  // One line for each page. Whoever keeps the house wrote them
  const LINES = { 's:sound': ['Zero is not silence.'], wipe: ['The rooms will still be there.'] };
  const pick = l => l[Math.floor(Math.random() * l.length)], sin = Math.sin, cos = Math.cos;
  let S = null, A = null, cv, g, line, wasPage = '', drawT = -1, wake = 0, mouse = [0.5, 0.5];
  const on = () => !S || S.odd !== false;
  function link(s, a) {
    S = s; A = a; const menu = document.getElementById('menu'); cv = document.createElement('canvas'); cv.id = 'dread'; cv.setAttribute('aria-hidden', 'true'); menu.prepend(cv); g = cv.getContext('2d'); addEventListener('mousemove', e => { mouse = [e.clientX / innerWidth, e.clientY / innerHeight]; }); apply();
  }
  function apply() { document.body.classList.toggle('sane', !on()); if (cv) cv.hidden = !on(); }
  // The line at the foot of a page
  function page(n) { wake = 0; scene = PAGES[hashOf(n) % PAGES.length]; if (line) line.remove(); line = null; if (!on()) return; const l = LINES[n]; if (!l) return; const el = document.querySelector(`#pages .page[data-for="${n.startsWith('s:') ? 'settings' : n}"]`); if (!el) return; line = document.createElement('p'); line.className = 'lore'; line.textContent = pick(l); el.append(line); wasPage = n; }

  // ---------- what is round the menu. It keeps to the margins: everything you can press or read stands on a plain sheet, and that piece of the picture is cut out, so nothing ever moves behind or next to a button ----------
  const hashOf = s => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h >>> 0; };
  const px = (x, y, w, c) => { g.fillStyle = c; const q = Math.max(1, Math.round(w)); g.fillRect(Math.round(x - w / 2), Math.round(y - w / 2), q, q); };
  function eye(x, y, r, o, W, H, C) { if (o < 0.12) return; const h = Math.max(1, Math.round(r * o)), a = Math.atan2(mouse[1] * H - y, mouse[0] * W - x); g.fillStyle = C[2]; g.fillRect(Math.round(x - r * 1.5), Math.round(y - h / 2), Math.round(r * 3), h); g.fillRect(Math.round(x - r), Math.round(y - h * 0.8), Math.round(r * 2), Math.round(h * 1.6)); px(x + cos(a) * r * 0.6, y + sin(a) * h * 0.25, Math.min(h * 1.2, r), C[1]); px(x + cos(a) * r * 0.6, y + sin(a) * h * 0.25, Math.min(h * 0.7, r * 0.5), C[0]); }
  const SCENES = {
    // Limbs out of every edge. Each curls, and turns up its underside
    limbs(T, W, H, C) { for (let k = 0; k < 7; k++) { const side = k % 4, f = k * 0.29 % 1, base = side === 3 ? [W * f, -4] : side === 2 ? [W * f, H + 4] : [side ? W + 4 : -4, H * (0.1 + (k * 0.41 % 1) * 0.9)]; let [x, y] = base, a = [0, 3.14, -1.57, 1.57][side] + sin(k * 7) * 0.5; const N = Math.round((22 + k * 5 % 12) * (0.35 + 0.65 * wake)); for (let n = 0; n < N; n++) { const u = n / N, w = (1 - u) * (6 + k % 4) + 1; a += (0.035 + 0.05 * u) * sin(T * 0.4 + k * 1.9 - u * 3.2) + (k & 1 ? 0.035 : -0.035) * u * 2; x += cos(a) * (w * 0.55 + 0.8); y += sin(a) * (w * 0.55 + 0.8); px(x, y, w, n % 4 < 2 ? C[0] : C[1]); if (n % 3 === 0 && w > 3) px(x - sin(a) * w * 0.3, y + cos(a) * w * 0.3, w * 0.35, C[2]); } } },
    // Eyes that open one after the other. They follow the pointer
    eyes(T, W, H, C) { for (let k = 0; k < 34; k++) { const left = k & 1, d = (k * 0.618 % 1) * W * 0.13 + 3, x = k % 5 === 4 ? W * (k * 0.377 % 1) : left ? d : W - d, y = k % 5 === 4 ? H - 5 : H * (k * 0.414 % 1); eye(x, y, 2 + k % 4, Math.max(0, Math.min(1, sin(T * 0.23 + k * 2.4) * 2 - 0.2)) * wake, W, H, C); } },
    // Rings that keep opening from somewhere behind the page, with an eye in every other link
    rings(T, W, H, C) { for (let r = 0; r < 7; r++) { const u = ((r + T * 0.05) % 7) / 7, R = (0.12 + u * 0.75) * W * wake, N = 16 + r % 2 * 8, w = 2 + u * 7; for (let k = 0; k < N; k++) { const a = k / N * 6.283 + (r % 2 ? 1 : -1) * T * 0.03, q = R * (1 + 0.07 * sin(a * 6 + T * 0.4)), x = W / 2 + cos(a) * q, y = H / 2 + sin(a) * q * 0.72; px(x, y, w, (k + r) % 2 ? C[1] : C[0]); if (k % 2 === 0) { px(x, y, w * 0.55, C[2]); px(x, y, w * 0.25, C[0]); } } } },
    // Pale things that rise past the page with their mouths open
    spirits(T, W, H, C) { for (let k = 0; k < 12; k++) { const u = (k * 0.31 + T * (0.012 + k % 3 * 0.004)) % 1, side = k & 1, x0 = (k * 0.618 % 1) * W * 0.09 + 8, x = (side ? W - x0 : x0) + 4 * sin(T * 0.35 + k), y = H * (1.15 - u * 1.3), r = 6 + k % 4; for (let n = 9; n > 0; n--) px(x + sin(T * 0.7 + k - n * 0.6) * n * 0.5, y + n * r * 0.36, r * (1.5 - n * 0.13), n % 2 ? C[0] : C[1]); px(x, y, r * 1.7, C[1]); for (const s of [-1, 1]) px(x + s * r * 0.4, y - r * 0.2, r * 0.35, C[2]); const m = r * (0.35 + 0.25 * sin(T * 0.5 + k)); g.fillStyle = '#0a0616'; g.fillRect(Math.round(x - r * 0.25), Math.round(y + r * 0.2), Math.max(1, Math.round(r * 0.5)), Math.max(1, Math.round(m))); } },
    // A corridor that goes on. One of the lamps is not well
    halls(T, W, H, C) { for (let k = 0; k < 9; k++) { const u = ((k + T * 0.06) % 9) / 9, s = 0.12 + u * u * 1.1, w = W * s, h = H * s, x = W / 2 - w / 2, y = H / 2 - h / 2; g.fillStyle = C[k % 2]; g.fillRect(x, y, w, 1); g.fillRect(x, y + h, w, 1); g.fillRect(x, y, 1, h); g.fillRect(x + w, y, 1, h); if (k !== 4 || Math.sin(T * 9) + Math.sin(T * 5.3) > -0.6) { g.fillStyle = C[2]; g.fillRect(W / 2 - w * 0.07, y + 1, w * 0.14, Math.max(1, u * 3)); } for (const m of [-1, 1]) { g.fillStyle = C[1]; g.fillRect(W / 2 + m * w * 0.44 - (m > 0 ? w * 0.05 : 0), y + h * 0.45, w * 0.05, h * 0.55); } } },
    // Stars, going round something that cannot be seen
    stars(T, W, H, C) { for (let k = 0; k < 170; k++) { const r = 12 + (k * 0.618 % 1) * W * 0.62, a = k * 2.4 + T * 0.9 / (4 + r * 0.12), z = k % 9 === 0 ? 2 : 1; px(W / 2 + cos(a) * r, H / 2 + sin(a) * r * 0.62, z, k % 9 === 0 ? C[2] : k % 2 ? C[1] : C[0]); } }
  }, PAGES = ['halls', 'stars', 'halls', 'stars', 'rings', 'halls', 'stars', 'eyes', 'limbs', 'spirits']; let scene = 'halls';
  function menu(now, colours) {
    if (!on() || !cv || cv.offsetParent === null) return; const t = Math.floor(now * 12) / 12; if (t === drawT) return; drawT = t; wake = Math.min(1, wake + 0.03); const box = cv.getBoundingClientRect(); if (!box.width) return; const W = 240, H = Math.max(90, Math.round(240 * box.height / box.width)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } g.clearRect(0, 0, W, H);
    if (S.still) wake = 1; SCENES[scene](S.still ? 3 : t, W, H, colours); const k = W / box.width; for (const e of document.querySelectorAll('#pages .page:not([hidden]),#bar,#tops,#nav,#news')) { const r = e.getBoundingClientRect(); if (r.width && r.height) g.clearRect(Math.floor((r.left - box.left - 20) * k), Math.floor((r.top - box.top - 20) * k), Math.ceil((r.width + 40) * k), Math.ceil((r.height + 40) * k)); }
  }
  let murmur = 60; function hum(dt, inMenu) { if (!on()) return; murmur -= dt; if (murmur > 0) return; murmur = 120 + Math.random() * 160; A.sound(pick(['deep', 'scrape', 'breath'])); }
  return { link, apply, page, menu, SCENES, set scene(v) { scene = v; }, hum, LINES, get on() { return on(); } };
})();
