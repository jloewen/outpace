// The little picture in the corner while you play: the colours of the place you are in, the music as a skyline, and a runner going as fast as you are
const Art = (() => {
  const W = 104, H = 44, N = 26, GROUND = H - 7, cv = document.getElementById('art'), g = cv.getContext('2d'), lv = new Float32Array(N), peak = new Float32Array(N); cv.width = W; cv.height = H;
  const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255], css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`, mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), INK = [28, 34, 64], RED = [255, 111, 87];
  let now = null, name = '', kind = 0, way = 0, step = 0, beat = 0, wait = 0, lift = 0, clock = 0;
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  // o: speed, air (off the ground), pal (name of the area's colours), sky, still (less motion), sound(array) fills in how loud each pitch is and says whether anything plays
  function draw(dt, o) {
    clock += dt; way += o.speed * dt * (o.still ? 0.25 : 1); if ((wait -= dt) > 0) return; const d = 1 / 24 - wait; wait = 1 / 24;
    const p = [...PALETTES, PALETTES.play, PALETTES.blank].find(q => q.name === o.pal) || PALETTES[0], S = o.sky || p.sky, to = [...S.slice(0, 2).map(rgb), rgb(p.c.body), rgb(p.c.accent), rgb(p.c.top), rgb(p.c.stone), rgb(p.c.glow)];
    if (o.pal !== name) { name = o.pal; kind = [...(name || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % 4; } now = now ? now.map((c, k) => mix(c, to[k], Math.min(1, d * 2.5))) : to; // a new area washes in
    const heard = o.sound(lv), fast = Math.min(1, o.speed / 90); let low = 0; for (let k = 0; k < N; k++) { if (!heard) lv[k] = (0.12 + fast * 0.5) * (0.55 + 0.45 * Math.sin(clock * (2 + k % 5) + k * 1.7)); peak[k] = Math.max(lv[k], peak[k] - d * (o.still ? 0.5 : 1.7)); if (k < 4) low += peak[k] / 4; } beat += ((o.still ? 0.3 : low) - beat) * Math.min(1, d * 14);
    const [high, near, body, accent, top, stone, glow] = now; for (let y = 0; y < GROUND; y += 4) box(0, y, W, 4, css(mix(high, near, y / GROUND)));
    const R = Math.round(5 + beat * 5); for (let k = -R; k <= R; k++) { const w = Math.floor(Math.sqrt(R * R - k * k)); box(78 - w, 14 + k, w * 2 + 1, 1, css(mix(glow, near, 0.35))); }
    const far = css(mix(stone, near, 0.6)); for (let x = 0; x < W; x += 2) { const q = x + way * 0.12, h = 9 + 4 * Math.sin(q * 0.07) + 3 * Math.sin(q * 0.17 + 2); box(x, GROUND - h, 2, h, far); }
    const a = css(mix(body, near, 0.15)), b = css(accent); for (let k = 0; k < N; k++) { const h = 1 + peak[k] * 27, x = k * 4; if (kind === 0) { box(x, GROUND - h, 3, h, a); box(x, GROUND - h, 3, 1, b); } else if (kind === 1) for (let y = 0; y < h; y += 3) box(x, GROUND - 2 - y, 3, 2, y + 3 >= h ? b : a); else if (kind === 2) { box(x, GROUND - h * 0.6, 4, h * 0.6, a); box(x + 1, GROUND - h, 2, h * 0.5, a); box(x + 1, GROUND - h, 2, 1, b); } else { box(x, GROUND - h, 4, h, a); box(x, GROUND - h - 2, 4, 2, b); } }
    box(0, GROUND, W, 7, css(top)); box(0, GROUND + 3, W, 4, css(mix(top, INK, 0.25))); for (let k = 0; k < 7; k++) box(((k * 17 - way * 0.9) % 119 + 119) % 119 - 8, GROUND + 1, 6, 1, css(mix(top, INK, 0.25)));
    lift += ((o.air ? 9 : 0) - lift) * Math.min(1, d * 9); step += o.speed * d * 0.35; const run = o.speed > 1.5, f = Math.floor(step) & 1, x = 30, y = GROUND - 11 - lift - (run && f ? 1 : 0), k = css(INK), r = css(RED), L = o.air || run && f;
    if (o.speed > 35) for (let q = 0; q < 3 + fast * 3; q++) box(x - 9 - (way * 1.3 + q * 13) % 22, y + 1 + q * 2 % 10, 4 + fast * 5, 1, '#ffffffc0');
    box(x + 1, y, 4, 4, k); box(x + 4, y + 1, 1, 1, '#fff'); box(x + 1, y + 4, 3, 1, r); box(x - 3 - (run ? 1 : 0), y + (run ? 4 : 5), 5, 1, r); box(x + 2, y + 5, 2, 3, k); box(L ? x : x + 1, y + 8, 1, 3 + (run && f ? 1 : 0), k); box(L ? x + 5 : x + 3, y + 8, 1, L ? 2 : 3, k); if (L) box(x + 4, y + 7, 1, 1, k);
  }
  return { draw, get kind() { return kind; }, get levels() { return lv; } };
})();
