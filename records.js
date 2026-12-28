// Everything that is timed or scored, written down the same way: what it was, which version of the game and of the course, the number that decides the course,
// the rules it was done under, and the result. A shared board can check a line like that and rank it. The ten best of each are kept, and the way you did the very best
const Records = (() => {
  const KEEP = 10; let S, ver = '', rules = () => ({}); const link = (s, v, r) => { S = s; ver = v; rules = r; };
  // up = more is better (points). Without it less is (seconds). Changed rules are written down, but never count
  function add(kind, id, r, up) {
    S.records = S.records || {}; const all = S.records[kind] = Array.isArray(S.records[kind]) ? S.records[kind] : [], R = rules(), line = { id, ...r, v: ver, when: Date.now(), ...(R.changed ? { rules: R } : {}) }, best = all.filter(q => !q.rules)[0], better = (a, b) => up ? a.n > b.n : a.n < b.n;
    const first = !line.rules && !best, top = !line.rules && (!best || better(line, best)); if (!line.rules) { all.push(line); all.sort((a, b) => up ? b.n - a.n : a.n - b.n); all.length = Math.min(KEEP, all.length); } return { top, first, was: best ? best.n : null, line, counts: !line.rules };
  }
  const best = kind => S && S.records && S.records[kind] && S.records[kind][0] || null, list = kind => S && S.records && S.records[kind] || [];
  const drop = kind => { if (S.records) delete S.records[kind]; };
  return { link, add, best, list, drop };
})();
