// The first time you get to the menu: how much should be in it? Three pictures to pick from. Settings has the same choice afterward
const First = (() => {
  const W = 104, H = 62, L = [['Clean', 'Clean', 'Only what you need'], ['Middle', 'Moderate', 'Maps, charts and extra numbers'], ['Everything', 'Busy', 'All of it, and more things move']];
  const NAME = Object.fromEntries(L.map(q => [q[0], q[1]])), box = document.createElement('div'); let timer = 0, then = null; box.id = 'first'; box.hidden = true;
  box.innerHTML = `<div class="fcard" role="dialog" aria-modal="true" aria-labelledby="fTop"><h2 id="fTop">Choose your menu</h2><div class="fthree">${L.map(([k, n, t]) => `<button data-first="${k}"><canvas width="${W}" height="${H}" aria-hidden="true"></canvas><b>${n}</b><span>${t}</span></button>`).join('')}</div><p>You can change this later in Settings.</p></div>`;
  // A tiny menu: the bar, the level picture and Play. The fuller ones add what they add in the real one
  function draw(cv, n, t) {
    const g = cv.getContext('2d'), s = getComputedStyle(box), c = k => s.getPropertyValue('--' + k).trim() || '#888', r = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(Math.round(x), Math.round(y), w, h); }, ink = c('ink'), panel = c('panel'), line = c('line'), gold = c('gold'), cyan = c('cyan'), coral = c('coral'), soft = c('soft'), P = n ? 62 : 96;
    r(0, 0, W, H, panel); if (n) for (let x = 0; x < W; x += 6) { const h = 5 + (x * 7 % 13); r(x, H - h, 5, h, c('raise')); } if (n > 1) for (let k = 0; k < 9; k++) r((k * 23 + t * 5) % W, 12 + k * 17 % 46, 2, 2, line);
    r(0, 0, W, 9, ink); for (let k = 0; k < (n ? 7 : 5); k++) r(4 + k * (n ? 11 : 13), 3, n ? 8 : 10, 3, k ? soft : gold);
    r(4, 13, P, n ? 30 : 40, ink); r(5, 14, P - 2, n ? 28 : 38, '#79b8e8'); const f = n ? 42 : 52; for (let k = 0; k < 7; k++) { const x = (k * 19 - t * 7 % 133 + 133) % 133 - 18, h = 6 + k * 5 % 11, a = Math.max(5, x), b = Math.min(3 + P, x + 13); if (b > a) { r(a, f - h, b - a, h, k % 2 ? '#4a9c5a' : '#e8c878'); r(a, f - h, b - a, 2, '#f4ecd8'); } }
    const y = f - 20 - Math.abs(Math.sin(t * 3)) * 5; r(20, y, 3, 3, '#14182e'); r(20, y + 3, 3, 5, '#ff6f57'); r(19 + Math.floor(t * 6) % 2, y + 8, 2, 3, '#14182e'); r(22, y + 8, 2, 2, '#14182e'); r(8, f - 8, 20, 6, coral); r(12, f - 6, 12, 2, '#fff');
    if (!n) return; r(70, 13, 30, 30, ink); for (let k = 0; k < 12; k++) r(73 + k * 2, 34 - Math.sin(k * 0.55) * 8 - k, 2, 2, cyan); r(72, 38, 14, 2, soft); for (let k = 0; k < 3; k++) { r(4 + k * 33, 47, 30, 8, ink); r(6 + k * 33, 50, [22, 12, 17][k], 2, [gold, cyan, coral][k]); }
    if (n < 2) return; for (const [a, b] of [[4, 13], [64, 13], [4, 41], [64, 41]]) r(a - 1, b - 1, 3, 3, gold); const x = (t * 14) % (W + 8) - 6; r(x, 1, 3, 3, '#fff'); r(x, 4, 3, 4, coral); r(0, H - 5, W, 5, ink); for (let k = 0; k < 6; k++) r((k * 24 - t * 12 % 24), H - 3, 15, 1, k % 2 ? gold : soft);
  }
  const paint = still => { const l = box.querySelectorAll('canvas'), t = still ? 0.4 : performance.now() / 1000; l.forEach((cv, n) => draw(cv, n, t)); };
  function open(at, still, done) { if (!box.parentNode) at.append(box); then = done; box.hidden = false; for (const e of at.children) if (e !== box) e.inert = true; paint(still); clearInterval(timer); if (!still) timer = setInterval(() => paint(false), 100); box.querySelector('button').focus(); }
  function close(k) { if (box.hidden) return; clearInterval(timer); box.hidden = true; for (const e of box.parentNode.children) e.inert = false; const f = then; then = null; if (f) f(k); }
  box.onclick = e => { const b = e.target.closest('[data-first]'); if (b) close(b.dataset.first); };
  box.addEventListener('keydown', e => { const l = [...box.querySelectorAll('button')], i = l.indexOf(document.activeElement); if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); close('Clean'); } else if (/^Arrow/.test(e.code)) { e.preventDefault(); e.stopPropagation(); l[(i + (/Right|Down/.test(e.code) ? 1 : 2)) % 3].focus(); } });
  return { NAME, open, close, get on() { return !box.hidden; } };
})();
