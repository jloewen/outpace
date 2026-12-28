// What lives round the displays while you play. The numbers stand on night sky; round the outside there are limbs and one eye that follows the runner. Nothing is ever drawn over a number, and with Odd's switch off there is nothing at all
const Cosm = (() => {
  const U = 4, sin = Math.sin, cos = Math.cos, IDS = ['run', 'combo', 'meter', 'flood', 'purse', 'stats']; let cv, g, boxes = [], wait = 0, drawn = -1, empty = true;
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  function step(dt, now, on, o) {
    cv = cv || document.getElementById('cosm'); g = g || cv.getContext('2d'); if (!on || !Odd.on) { if (!empty) { g.clearRect(0, 0, cv.width, cv.height); empty = true; } boxes = []; wait = 0; return; }
    if ((wait -= dt) < 0) { wait = 0.2; const W = Math.ceil(innerWidth / U), H = Math.ceil(innerHeight / U); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } boxes = []; for (const id of IDS) { const e = document.getElementById(id); if (!e || e.hidden) continue; const s = getComputedStyle(e), a = +s.opacity; if (a < 0.06 || s.display === 'none' || s.visibility === 'hidden') continue; const r = e.getBoundingClientRect(); if (r.width > 20 && r.height > 12 && r.width < innerWidth * 0.6) boxes.push([id, r.left / U, r.top / U, r.width / U, r.height / U, a]); } }
    const t = o.still ? 2 : Math.floor(now * 12) / 12; if (t === drawn && !o.still) return; drawn = t; g.clearRect(0, 0, cv.width, cv.height); empty = false; const X0 = cv.width / 2, Y0 = cv.height / 2, C = Math.min(1, (o.combo || 0) / 8), F = Math.min(1, o.speed / 90);
    for (const [id, x, y, w, h, a] of boxes) {
      const seed = id.length * 7 + id.charCodeAt(0); g.globalAlpha = a; const left = x + w / 2 < X0 - 20, right = x + w / 2 > X0 + 20, low = y > Y0;
      // Limbs: only out of the sides that look away from the middle of the screen, where you are running
      const N = 5 + Math.round(4 * Math.max(C, F)), at = k => { const u = (k + 0.5) / N; return left || right ? k % 3 ? [x + w * u, low ? y : y + h, (low ? -1.57 : 1.57) + (u - 0.5) * (low ? 0.8 : -0.8)] : [left ? x : x + w, y + h * u, left ? 3.14 : 0] : [k % 2 ? x : x + w, y + h * u, k % 2 ? 3.14 : 0]; };
      for (let k = 0; k < N; k++) { let [px, py, b] = at(k); const L = 7 + (seed + k * 5) % 6 + Math.round(6 * C); for (let n = 0; n < L; n++) { const u = n / L, r = (1 - u) * 3 + 0.8; b += sin(t * (0.9 + F * 1.6) + k * 1.9 + seed - u * 3.4) * 0.16 + (k & 1 ? 0.05 : -0.05); px += cos(b) * 1.5; py += sin(b) * 1.5; rect(px - r / 2, py - r / 2, r, r, n % 4 < 2 ? '#3d1c52' : '#6a3070'); if (n % 4 === 1 && r > 2) rect(px, py, 1, 1, '#d08aa0'); } }
      // Night sky behind the numbers, dark enough to read on
      if (id !== 'meter') { g.globalAlpha = 1; g.clearRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); g.globalAlpha = a * 0.62; rect(x, y, w, h, '#0c0720'); g.globalAlpha = a * 0.3; for (let k = 0; k < 9; k++) rect(x + w * (k / 9), y + h * 0.5 + sin(t * 0.3 + k * 0.8 + seed) * h * 0.2 - h * 0.18, w / 9 + 1, h * 0.36, k % 2 ? '#3a1a66' : '#1c3a6a'); g.globalAlpha = a; for (let k = 0; k < w * h / 50; k++) { const s = sin(t * 0.8 + k * 2.1); if (s > -0.3) rect(x + (k * 61 + seed * 13) % Math.max(1, Math.round(w)), y + (k * 37 + seed * 5) % Math.max(1, Math.round(h)), 1, 1, s > 0.8 ? '#8a7ac0' : '#4a3f80'); } }
      // One eye on the corner that looks at you. It opens wide when you are quick
      const ex = left ? x + 1 : right ? x + w - 1 : x + w / 2, ey = id === 'meter' ? y + 2 : low ? y - 1 : y + h + 5, op = o.still ? 0.8 : (t + seed) % 5 < 0.25 ? 0.1 : 0.45 + 0.55 * Math.max(F, C), r = 5, hh = Math.max(1, Math.round(6 * op)), q = Math.atan2(Y0 - ey, X0 - ex); rect(ex - r - 1, ey - hh / 2 - 1, r * 2 + 2, hh + 2, '#1a0a28'); rect(ex - r, ey - hh / 2, r * 2, hh, '#f0e6d0'); if (hh > 2) { rect(ex - 2 + cos(q) * 2, ey - hh / 2, 4, hh, id === 'combo' ? '#ffb02a' : '#c02848'); rect(ex - 0.5 + cos(q) * 2.6, ey - hh / 2 + 1, 2, Math.max(1, hh - 2), '#12040c'); }
    }
    g.globalAlpha = 1;
  }
  return { step, get boxes() { return boxes; } };
})();
