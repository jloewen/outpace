// Player level. Only the game's own levels give experience: more for harder and longer ones, most the first time and for a better medal, and less and
// less for the same level over and over on one day. Every level reached gives stars, and those pay for rooms and the strangest things to wear
const Rank = (() => {
  let S = {}, free = () => false, spent = () => 0; const EACH = 3, need = n => Math.round(60 + 25 * Math.pow(n, 1.2)), hard = d => Levels.HARD[(d.base || d).id] ?? 40;
  const at = xp => { let lv = 1, x = Math.max(0, Math.floor(xp || 0)); while (x >= need(lv)) { x -= need(lv); lv++; } return { lv, in: x, of: need(lv) }; };
  const real = d => !!d && !d.mine && !d.auto && !d.endless && !d.hall && Levels.HARD[(d.base || d).id] !== undefined;
  const base = d => real(d) ? (18 + hard(d) * 1.3) * (0.5 + Math.min(1.6, ((d.base || d).par || 40) / 60)) * (d.base ? 0.5 : 1) : 0;
  // o: first = never finished before, medals = medals won that it did not have, marks = challenges met for the first time, tier = this run's medal, 0 to 4
  function worth(d, o) {
    const b = base(d); if (!b) return 0; let x = b * ((o.medals || 0) * 0.5 + (o.marks || 0) * 0.4); if (o.first) x += b * 2;
    else { const day = new Date().toDateString(), T = S.xpDay && S.xpDay.d === day ? S.xpDay : S.xpDay = { d: day, n: {} }, k = (d.base || d).id, n = T.n[k] = (T.n[k] || 0) + 1; x += b * (0.12 + 0.07 * (o.tier || 0)) * Math.max(0.05, Math.pow(0.7, n - 1)); }
    return Math.max(1, Math.round(x * (1 + (o.more || 0))));
  }
  const stars = () => (at(S.xp).lv - 1) * EACH + (S.starGift || 0), used = () => spent() + Object.values(S.starBuys || {}).reduce((a, b) => a + (+b || 0), 0), left = () => Math.max(0, stars() - used());
  // Adds experience. Gives what changed: from which level to which
  function add(n) { const a = at(S.xp); S.xp = (S.xp || 0) + n; const b = at(S.xp); return { n, from: a, to: b, up: b.lv - a.lv, stars: (b.lv - a.lv) * EACH }; }
  // '' if you may, otherwise what is missing
  const can = (lv, cost) => free() ? '' : at(S.xp).lv < lv ? 'Reach level ' + lv : left() < cost ? cost - left() + ' more star' + (cost - left() > 1 ? 's' : '') : '';
  const buy = (k, lv, cost) => { if (can(lv, cost)) return false; (S.starBuys = S.starBuys || {})[k] = cost; return true; };
  // An old save: everything already done counts as if it had just been done, and nobody ends up owing stars
  function carry(medalOf) { let x = 0; for (const d of Levels.list) if (real(d) && S.best && S.best[d.id]) { const m = medalOf(d), v = S.stars && S.stars[d.id] || 0; x += base(d) * (2 + m * 0.5 + 0.4 * [1, 2, 4].filter(k => v & k).length); } S.xp = Math.max(S.xp || 0, Math.round(x)); const over = used() - stars(); if (over > 0) S.starGift = over; }
  return { link: (s, f, u) => { S = s; free = f; spent = u; }, at, need, worth, base, real, stars, used, left, add, can, buy, carry, EACH, get now() { return at(S.xp); }, get lv() { return at(S.xp).lv; } };
})();
