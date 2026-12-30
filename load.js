// The loading screen: a small course seen from the side, far off, put together a piece at a time. How much of it stands is how far along things are
const Load = (() => {
  const W = 96, H = 54, C = { ink: '#e9ecf8', low: '#8f98bd', gold: '#ffc62b', red: '#ff6b5e', cyan: '#5fd9ee', leaf: '#6fcf8f' };
  // Every kind of piece: from x and height y it lays small blocks [x, y, w, h, color] and says where the next one starts
  const KIND = {
    flat: (r, x, y) => [[[x, y, 11, 2, C.ink], [x + 1, y + 2, 9, 2, C.low]], x + 13, y],
    steps: (r, x, y) => { const s = y > 26 ? -1 : 1, l = []; for (let k = 0; k < 4; k++) l.push([x + k * 4, y + s * k * 3, 4, 2, C.ink], [x + k * 4, y + s * k * 3 + 2, 4, 2, C.low]); return [l, x + 18, y + s * 9]; },
    slope: (r, x, y) => { const s = y > 26 ? -1 : 1, l = []; for (let k = 0; k < 7; k++) l.push([x + k * 2, y + s * k, 2, 2, C.cyan]); return [l, x + 16, y + s * 7]; },
    gaps: (r, x, y) => [[0, 6, 12].flatMap((q, k) => [[x + q, y - (k & 1) * 2, 4, 2, C.ink], [x + q + 1, y + 2 - (k & 1) * 2, 2, 2, C.low]]), x + 18, y],
    rail: (r, x, y) => { const l = [[x, y, 2, 6, C.low], [x + 14, y, 2, 6, C.low]]; for (let k = 0; k < 8; k++) l.push([x + k * 2, y - 2 + [0, 1, 1, 2, 2, 1, 1, 0][k], 2, 1, C.gold]); return [l, x + 18, y]; },
    hoop: (r, x, y) => [[[x, y, 12, 2, C.ink], [x + 4, y - 11, 4, 1, C.gold], [x + 3, y - 10, 1, 5, C.gold], [x + 8, y - 10, 1, 5, C.gold], [x + 4, y - 5, 4, 1, C.gold]], x + 14, y],
    tower: (r, x, y) => { const l = []; for (let k = 0; k < 6; k++) l.push([x, y + 2 + k * 3, 8, 3, k & 1 ? C.low : '#767fa6']); l.reverse(); l.push([x - 1, y, 10, 2, C.ink]); return [l, x + 11, y]; },
    tree: (r, x, y) => [[[x, y, 10, 2, C.ink], [x + 4, y - 4, 2, 4, C.low], [x + 2, y - 8, 6, 4, C.leaf], [x + 3, y - 10, 4, 2, C.leaf]], x + 12, y],
    spring: (r, x, y) => { const up = y > 24 ? -9 : 6; return [[[x, y, 9, 2, C.ink], [x + 2, y - 2, 5, 2, C.red]], x + 13, y + up]; }
  };
  let last = '', many = 0;
  function lay() {
    const r = Math.random, names = Object.keys(KIND); let x = 4, y = 24 + Math.floor(r() * 8), was = '', L = [[x, y, 9, 2, C.ink], [x + 1, y + 2, 7, 2, C.low], [x + 1, y - 7, 1, 7, C.low]]; x += 11;
    let first = true; while (x < 70) { const l = names.filter(k => k !== was && !(first && k === last)), k = l[Math.floor(r() * l.length)], [p, nx, ny] = KIND[k](r, x, y); if (nx > 80) break; if (first) last = k; first = false; was = k; L.push(...p); x = nx; y = Math.max(14, Math.min(38, ny)); }
    L.push([x, y, 11, 2, C.ink], [x + 1, y + 2, 9, 2, C.low], [x + 7, y - 9, 1, 9, C.low]); for (let k = 0; k < 4; k++) L.push([x + 1 + k % 2 * 3, y - 9 + (k >> 1) * 2, 3, 2, k === 0 || k === 3 ? C.ink : '#3a4063']);
    const mid = Math.floor((W - (x + 11 + 4)) / 2), ys = L.flatMap(q => [q[1], q[1] + q[3]]), dy = Math.round(H / 2 - (Math.min(...ys) + Math.max(...ys)) / 2); return L.map(q => [q[0] + mid, q[1] + dy, ...q.slice(2)]);
  }
  // One on each of the two screens: the first one, and the one between places
  function make(cv) {
    const g = cv.getContext('2d'); cv.width = W; cv.height = H; let L = [], at = 0, shown = -1;
    const to = f => { at = Math.max(at, Math.min(1, f)); const n = Math.round(at * L.length); if (n === shown) return; if (n < shown || shown < 0) { g.clearRect(0, 0, W, H); shown = 0; } for (let k = shown; k < n; k++) { const q = L[k]; g.fillStyle = q[4]; g.fillRect(q[0], q[1], q[2], q[3]); } shown = n; };
    return { fresh() { L = lay(); at = 0; shown = -1; to(0.06); }, to, get at() { return at; }, get list() { return L; } };
  }
  return { make, KIND };
})();
