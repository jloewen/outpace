// The Casino's bars. Nobody works there, but you can order. A glass comes sliding along the counter, and what is in it does something small
const Drink = (() => {
  // name, color, what it does: lamp = the light in the whole Casino turns that color for a while, hic = hiccups, nothing = only a drink. The glass is always empty after
  const MENU = [['Red wine', 0xa01c38, 'lamp', [1.5, 0.6, 0.65]], ['Something green', 0x58e070, 'lamp', [0.6, 1.4, 0.75]], ['Something blue', 0x4a8cff, 'lamp', [0.6, 0.8, 1.6]], ['Soda', 0xffa040, 'hic'], ['Milk', 0xf4f0e8], ['Black coffee', 0x3a2014, 'hic'], ['Water', 0xa8dcf0]], PRICE = [5, 15, 40, 100];
  let K = null, G = null, juice = null, st = '', t = 0, what = null, spot = null, from = null, tint = 0, hic = 0, hicT = 0, last = -1;
  const api = () => K.api(), cost = () => PRICE[Tables.floor] || 5, rich = () => Feats.dev || api().S.coins >= cost();
  function make() { G = new THREE.Group(); const box = (w, h, d, c, y, o) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c, ...o })); m.position.y = y; G.add(m); return m; }; juice = box(0.15, 0.2, 0.15, 0xffffff, 0.13); box(0.2, 0.04, 0.2, 0xd8e4ec, 0.02); box(0.21, 0.34, 0.21, 0xcfe8f4, 0.17, { transparent: true, opacity: 0.35, depthWrite: false }); G.visible = false; }
  // The stretch of counter you stand at, if any: [x0, x1 along it, the side you are on, ...]
  function near(p) { for (const b of K.bars()) { const c = Math.cos(b.f), s = Math.sin(b.f), X = p.x - b.x, Z = p.z - b.z, a = X * c - Z * s, d = X * s + Z * c; if (p.y < 2 && d > 0 && d < 2.1 && Math.abs(a) < b.w / 2) return { b, a: Math.max(-b.w / 2 + 0.5, Math.min(b.w / 2 - 0.5, a)) }; } return null; }
  const place = (b, a) => { const c = Math.cos(b.f), s = Math.sin(b.f), d = -0.22; return [b.x + a * c + d * s, 1.13, b.z - a * s + d * c]; };
  const put = ([x, y, z]) => { if (G.parent !== View.scene) View.scene.add(G); G.position.set(x, y, z); G.rotation.set(0, 0, 0); G.visible = true; };
  const LEAN = { lean: 4, bend: 6, La: 10, Lo: 8, Le: 12, Ra: 34, Ro: 10, Re: 58, Lh: 0, Lk: 0, Rh: 0, Rk: 0, nod: 4 }; let mine = false; const let1 = () => { if (mine) { mine = false; View.C.act = null; } };
  function clear() { let1(); st = ''; if (G) G.visible = false; if (tint) { tint = 0; K.calm(); } hic = 0; }
  function use() {
    const h = near(api().player.p); if (st === 'here' && h && spot && h.b.id === spot.b.id) { st = 'drink'; t = Seat.what() ? -0.6 : 0; /* first the other hand takes what they smoke out of the mouth */ return true; } if (!h || st && st !== 'here') return false; if (!rich()) { K.tone(160, 120, 0.12, 0.08, 'square'); return true; }
    if (!G) make(); if (!Feats.dev) { api().S.coins -= cost(); Feats.add('drink'); } api().save(); K.money(); let n; do n = Math.floor(Math.random() * MENU.length); while (n === last); what = MENU[last = n]; juice.material.color.setHex(what[1]); juice.visible = true; juice.scale.y = 1; juice.position.y = 0.13;
    spot = h; from = (h.a > 0 ? -1 : 1) * (h.b.w / 2 - 0.3); st = 'wait'; t = 0; G.visible = false; K.tone(1760, 1740, 0.5, 0.07, 'sine'); return true;
  }
  const tip = p => { const h = near(p); if (!h) return st && st !== 'here' ? '' : ''; const k = `<b>${api().key3()}</b> `; return st === 'wait' || st === 'slide' ? 'Your drink is on its way' : st === 'drink' ? what[0] : st === 'here' && h.b.id === spot.b.id ? k + 'drink ' + what[0].toLowerCase() : rich() ? `${k}order a drink ${Prompt.coins('-' + cost())}` : `A drink costs ${Prompt.coins(cost())}`; };
  // Every frame. True while you are drinking, so that you stand still
  function step(dt, seated) {
    if (tint && (tint -= dt) <= 0) { tint = 0; K.calm(); } if (hic && (hicT -= dt) < 0) { hic--; hicT = 1.6 + Math.random() * 2; K.tone(420, 900, 0.07, 0.09, 'triangle'); if (!seated && api().player.ground) api().player.v.y = 4.5; }
    if (!st) return false; t += dt; const p = api().player.p; if (Math.hypot(p.x - spot.b.x, p.z - spot.b.z) > 40) { st = ''; G.visible = false; let1(); return false; }
    // While it is on its way they stand turned to the counter, unless they walk off
    if (!seated && st !== 'drink') { const v = api().player.v, h = near(p); if (h && h.b.id === spot.b.id && Math.hypot(v.x, v.z) < 0.7) { View.C.act = { ...LEAN, face: spot.b.f + Math.PI }; mine = true; } else let1(); } else mine = false;
    if (st === 'wait' && t > 1.1) { st = 'slide'; t = 0; K.hiss(1800, 700, 0.9, 0.05); }
    if (st === 'slide') { const u = Math.min(1, t / 1.1), e = Math.floor((1 - (1 - u) ** 3) * 24) / 24; put(place(spot.b, from + (spot.a - from) * e)); if (u >= 1) { st = 'here'; t = 0; K.tone(1250, 1180, 0.09, 0.08, 'triangle'); } }
    if (st === 'drink') {
      const u = Math.max(0, t) / 1.9, up = Math.min(1, u / 0.25), back = u > 0.8 ? (u - 0.8) / 0.2 : 0, k = Math.max(0, up - back); if (k > 0.7 && G.parent !== View.bones.head) { View.bones.head.add(G); G.position.set(0, 0.02, 0.42); } if (G.parent === View.bones.head) G.rotation.x = -0.4 - 1.1 * Math.min(1, u);
      const full = Math.max(0.02, 1 - Math.max(0, u - 0.25) / 0.5); juice.scale.y = full; juice.position.y = 0.03 + 0.1 * full; if (Math.floor(t * 4) !== Math.floor((t - dt) * 4) && u > 0.3 && u < 0.75) K.tone(230, 150, 0.06, 0.07, 'sine');
      const arm = { Ra: 40 + k * 66, Ro: 10 - k * 4, Re: 50 + k * 76, nod: -26 * k }; View.C.act = seated ? { ...View.C.act, HR: null, ...arm } : { lean: 0, bend: 0, La: 6, Lo: 8, Le: 10, Lh: 0, Lk: 0, Rh: 0, Rk: 0, ...arm, face: spot.b.f + Math.PI }; if (!seated) Seat.aside(View.C.act);
      if (u >= 1) { if (!seated) View.C.act = null; put(place(spot.b, spot.a)); st = ''; juice.visible = false; K.tone(1100, 1040, 0.08, 0.06, 'triangle'); if (what[2] === 'lamp') { tint = 12; K.tint(what[3]); } else if (what[2] === 'hic') { hic = 4; hicT = 0.9; } return false; }
      return !seated;
    }
    return false;
  }
  return { link: k => { K = k; }, near, use, tip, step, clear, moved(k, d) { if (spot) { spot.b[k] += d; if (G && G.parent === View.scene) G.position[k] += d; } }, get state() { return st; }, set state(v) { st = v; }, get sip() { return st === 'drink' && !!G && G.parent === View.bones.head; }, MENU, get left() { return juice && juice.visible ? juice.scale.y : 0; } };
})();
