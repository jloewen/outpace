// The sandbox you make yourself: ready-made worlds, your own saved ones, codes to share them, and every choice that goes into one
const Worlds = (() => {
  // Everything a world is made of that has a number, and its usual value. The sliders for them are in main.js
  const USUAL = { variety: 32, area: 10, pats: 100, deco: 100, islands: 100, stages: 100, hoopN: 100, toyN: 100, sizeN: 100, towerN: 100, markN: 100, floatN: 100, holeN: 100, railN: 100, wxN: 100, disN: 100, rareN: 100, hardN: 0, airN: 100, cloudN: 100, fallN: 100, gravN: 100, paceN: 100, runN: 100, jumpN: 100, dashN: 100, powN: 100, topN: 100, payN: 100, holdN: 100, steerN: 100, rubN: 0 };
  const TIMES = { '': 'As it comes', day: 'Day', dawn: 'Dawn', gold: 'Golden hour', dusk: 'Dusk', night: 'Night', dark: 'Darkest night', neon: 'Neon', mist: 'Mist', storm: 'Storm', plain: 'Plain' };
  const FALLS = { '': 'Nothing', rain: 'Rain', snow: 'Snow', petals: 'Petals', leaves: 'Leaves', embers: 'Embers', confetti: 'Confetti', sparks: 'Fireflies' };
  // Skies for the times of day, so night is dark whatever the colours below: above, at the horizon, underneath
  const SKY = { day: [0x3f94e6, 0xdff3fa, 0x9ccdec], dawn: [0x7b8fe0, 0xffd9c9, 0xf0a9a8], gold: [0x6f9ad8, 0xffe0a0, 0xe8a765], dusk: [0x4b3f8f, 0xff9e7d, 0x8a4f86], night: [0x0c1236, 0x2c3a78, 0x121a45], dark: [0x04060f, 0x0c1230, 0x05070f], neon: [0x1c0f4a, 0xb03fc0, 0x24105a], mist: [0xb9c6d2, 0xe6ecef, 0xaebac6], storm: [0x39455f, 0x8b98ac, 0x4a566e], plain: [0xdfe7f2, 0xffffff, 0xd6dfec] };
  // What changes how you move. While any of these is on, goals, coins and records wait
  const RULES = ['gravN', 'paceN', 'runN', 'jumpN', 'dashN', 'powN', 'topN', 'payN', 'holdN', 'steerN', 'rubN'], FLAGS = { freeStam: 'Endless stamina', noCrash: 'Never crash or fall over', swapLR: 'Left and right are swapped', over: 'The world is upside down', whim: 'The rules change every 20 seconds', quick: 'Big boosts and sharp turns in the air' }, FLAGSOFF = Object.fromEntries(Object.keys(FLAGS).map(k => [k, false]));
  const TEXT = ['main', 'kind', 'time', 'fall', 'offToys'];
  const BASE = { ...USUAL, main: 'Miami', kind: '', time: '', fall: '', offToys: '', ...FLAGSOFF };
  const READY = [
    ['The usual', 'Everything as it was made', {}],
    ['Playground', 'Full of special blocks and hoops', { toyN: 300, hoopN: 150, stages: 80, kind: 'Toybox', fall: 'confetti', fallN: 50 }],
    ['Moon walk', 'Half the gravity, at night', { gravN: 50, time: 'night', kind: 'Quarry', cloudN: 0, main: 'Blank', variety: 1, pats: 40 }],
    ['Tower city', 'Towers nearly everywhere, in neon and rain', { towerN: 300, kind: 'Metropolis', time: 'neon', fall: 'rain', holeN: 50 }],
    ['Sky gardens', 'Small islands, lots of green, petals in the air', { kind: 'Hanging Garden', sizeN: 85, floatN: 200, time: 'day', fall: 'petals', cloudN: 150 }],
    ['Hoop heaven', 'Open air and twice the hoops', { hoopN: 200, holeN: 250, stages: 50, islands: 70, time: 'gold' }],
    ['Rail lines', 'Rails between the islands and all over the sky', { railN: 300, islands: 90, towerN: 50, time: 'dusk' }],
    ['Slide country', 'Hills made for sliding', { kind: 'Toboggan', fall: 'snow', time: 'mist', airN: 85, toyN: 50 }],
    ['Giants', 'Landmarks wherever you look', { markN: 200, islands: 80, time: 'dusk' }],
    ['Storm', 'Dark, wet and hard', { hardN: 80, time: 'storm', fall: 'rain', fallN: 200, airN: 60, cloudN: 200 }],
    ['Warp speed', 'Everything faster, and no top speed to speak of', { kind: 'Speedway', topN: 250, runN: 160, dashN: 140, powN: 150, time: 'neon', holeN: 150, freeStam: true }],
    ['Calm', 'One set of colours, few things in the way, nothing can hurt', { variety: 1, main: 'Blank', stages: 50, deco: 30, pats: 20, noCrash: true, freeStam: true, time: 'plain' }],
    ['Floating stones', 'Hardly any islands, thousands of steps', { kind: 'Crumbs', islands: 50, floatN: 300, time: 'dawn', fall: 'sparks' }]
  ];
  const names = () => World.kinds(), pick = l => l[Math.floor(Math.random() * l.length)];
  // Anything that comes from outside is checked before it gets near the game
  function fix(o) {
    const w = {}; o = o && typeof o === 'object' ? o : {}; for (const k in USUAL) w[k] = Number.isFinite(o[k]) ? Math.max(0, Math.min(1000, o[k])) : USUAL[k]; w.hardN = Number.isFinite(o.hardN) ? Math.max(-100, Math.min(100, o.hardN)) : 0;
    w.main = [PALETTES.blank, ...PALETTES].some(p => p.name === o.main) ? o.main : 'Miami'; w.kind = names().includes(o.kind) ? o.kind : ''; w.time = Object.hasOwn(TIMES, o.time) ? o.time : ''; w.fall = Object.hasOwn(FALLS, o.fall) ? o.fall : '';
    w.offToys = String(o.offToys || '').split(',').filter(k => Object.hasOwn(World.TOYS, k)).join(','); for (const k in FLAGS) w[k] = o[k] === true; return w;
  }
  const of = S => fix(Object.fromEntries(Object.keys(BASE).map(k => [k, S[k]]))), seedOf = v => Math.max(1, Math.min(999999999, Math.floor(+v) || 7));
  // Words work too: the same word always gives the same world
  const toSeed = t => { t = String(t).trim(); if (!t) return 0; if (/^\d{1,9}$/.test(t)) return seedOf(t); let h = 2166136261; for (const c of t.toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619); return 1 + (h >>> 0) % 999999; };
  const slim = w => Object.fromEntries(Object.entries(w).filter(([k, v]) => v !== BASE[k])), code = (name, seed, w) => 'driftworld:' + btoa(encodeURIComponent(JSON.stringify({ n: name, s: seed, w: slim(w) })));
  function read(t) { const m = /driftworld:([A-Za-z0-9+/=]+)/.exec(t || ''); if (!m || m[1].length > 6000) return null; try { const o = JSON.parse(decodeURIComponent(atob(m[1]))); return { name: String(o.n || 'A world').slice(0, 30), seed: seedOf(o.s), w: fix(o.w) }; } catch { return null; } }
  // A world nobody chose: a few things far from usual, the rest left alone, and nothing that changes how you move
  function chance() {
    const w = { ...BASE, kind: Math.random() < 0.6 ? pick(names()) : '', time: pick(Object.keys(TIMES)), fall: Math.random() < 0.5 ? pick(Object.keys(FALLS)) : '', main: pick(PALETTES).name, variety: pick([1, 2, 4, 32]) };
    const l = [['islands', 50, 130], ['stages', 50, 150], ['hoopN', 0, 200], ['toyN', 50, 300], ['sizeN', 80, 130], ['towerN', 0, 300], ['markN', 0, 200], ['floatN', 50, 300], ['holeN', 0, 250], ['railN', 0, 300], ['cloudN', 0, 200], ['hardN', -100, 100]]; for (let n = 0; n < 4; n++) { const [k, a, b] = l.splice(Math.floor(Math.random() * l.length), 1)[0]; w[k] = Math.round((a + Math.random() * (b - a)) / 10) * 10; } return fix(w);
  }
  const ruled = S => RULES.some(k => S[k] !== USUAL[k]) || Object.keys(FLAGS).some(k => S[k] === true);
  // The movement numbers with the sandbox's own rules on top. T is put back to normal whenever you are not running about in there
  function bend(T, S) {
    if (S.quick) Object.assign(T, { thin: 0, lights: 1, strip: 1, hoopLow: 1, combo: 1, airTurn: 3.4, dash: 34 });
    const g = S.gravN / 100, p = S.powN / 100; T.gravUp *= g; T.gravDown *= g; T.run *= S.runN / 100; T.jump *= Math.sqrt(S.jumpN / 100); T.wallUp *= Math.sqrt(S.jumpN / 100); T.dash *= S.dashN / 100; T.airDash *= S.dashN / 100; T.hoop *= p; T.launch *= p; T.padUp *= p; T.maxSpeed *= S.topN / 100; T.soft *= Math.max(0.3, S.topN / 100); T.push *= S.payN / 100; T.strip *= S.payN / 100; T.hop *= S.payN / 100; T.strafe *= S.payN / 100; { const h = S.holdN / 100; T.stop *= h; T.accel *= Math.max(0.04, h); T.overDecay *= h; T.slideFric *= h; } T.airTurn *= S.steerN / 100; T.airAccel *= S.steerN / 100; T.strafeAcc *= S.steerN / 100; T.rubber = S.rubN / 100;
    if (S.noCrash) { T.crash = 1e6; T.splat = 1e6; T.kind = true; }
  }
  // One rule at a time, a new one every 20 seconds
  const WHIMS = [['Half the weight', { gravN: 0.45 }], ['Heavy as a piano', { gravN: 2.4 }], ['Ice everywhere', { holdN: 0 }], ['Rubber floor', { rubN: 95 }], ['Legs like a horse', { runN: 2.6 }], ['Enormous jumps', { jumpN: 4 }], ['Rocket dashes', { dashN: 2.6 }], ['Wading in honey', { paceN: 0.5 }], ['Everything at once', { paceN: 1.6 }], ['Left is right', { swapLR: true }], ['Upside down', { over: true }], ['No steering in the air', { steerN: 0 }], ['Hoops gone mad', { powN: 3 }], ['Boosts for everybody', { quick: true }]];
  const whim = n => { const [name, m] = WHIMS[(n * 7 + 3) % WHIMS.length]; return { name, put: S => { const o = { ...S }; for (const k in m) o[k] = m[k] === true ? !S[k] : k === 'rubN' ? m[k] : S[k] * m[k]; return o; } }; };
  return { FLAGSOFF, WHIMS, whim, USUAL, BASE, TIMES, FALLS, SKY, RULES, FLAGS, TEXT, READY, fix, of, seedOf, toSeed, code, read, chance, ruled, bend };
})();
