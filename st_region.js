// Regions (how a 512 m block of world feels) and mutators (what dresses a finished cell).
{
  const A = World.add;

  // ==================== regions ====================
  // Colours in one go. hue: a number (jittered) or a list to choose from; the rest are lists to choose from. pats: [top, body, leaf, accent, alt], each a name or a list
  const paint = (g, t, hue, schemes, moods, pats, haze) => {
    g.hue = (((Array.isArray(hue) ? t.pick(hue) : hue) + t.num(-0.035, 0.035)) % 1 + 1) % 1; g.scheme = t.pick(schemes); g.mood = t.pick(moods);
    if (pats) g.pats = pats.map(p => Array.isArray(p) ? t.pick(p) : p); if (haze !== undefined) g.haze = Math.min(1, haze * t.num(0.8, 1.2));
  };
  const R = (name, w, build) => A('region', name, { w }, build);
  const set = Object.assign;
  // Launch strength that comfortably reaches the next inhabited level
  const tallAir = (g, t, every) => { g.every = every; g.lift = every === 3 ? t.num(1.95, 2.18) : t.num(1.48, 1.78); };

  // ---------- crowded, gentle launches: you climb and hop your way about ----------
  R('Canopy', 1, (g, t) => {
    paint(g, t, [0.27, 0.33, 0.4, 0.08], ['near', 'warm', 'mono'], ['earthy', 'deep', 'pastel'], [['voxel', 'blotch'], ['plank', 'rib'], ['blotch', 'camo'], 'plain', ['voxel', 'plank']], 0.6);
    set(g, { density: t.num(0.86, 0.95), lift: t.num(0.7, 0.82), quads: [3, 4], ramps: 1, floats: 0.6, deck: [20, 26], down: 0.34, up: 0.3, muts: 3, hard: g.hard - 0.1 }); g.tags = { nature: 6, garden: 2, climb: 2, lush: 14, tech: 0.1, city: 0.15, toy: 0.3 };
  });
  R('Warren', 0.8, (g, t) => {
    paint(g, t, [0.05, 0.09, 0.93], ['near', 'mono', 'warm'], ['earthy', 'deep'], [['strata', 'blotch'], ['strata', 'brick'], 'camo', 'plain', 'strata'], 0.35);
    set(g, { density: 0.95, lift: t.num(0.68, 0.76), quads: [3, 4], ramps: 1, floats: 0.2, deck: [18, 22], down: 0.48, up: 0.36, cast: 4 }); g.tags = { indoor: 9, rock: 3, wall: 2, ruin: 1.5, air: 0.1, garden: 0.2, lights: 6, city: 0.3 };
  });
  R('Terraces', 1, (g, t) => {
    paint(g, t, [0.24, 0.3, 0.12, 0.42], ['warm', 'near', 'split'], ['pastel', 'earthy', 'bone'], [['voxel', 'tile'], ['brick', 'strata'], 'dots', 'plain', ['tile', 'plank']], 0.4);
    set(g, { density: t.num(0.8, 0.9), lift: t.num(0.82, 0.95), quads: [3, 4], ramps: 1, deck: [27, 34], down: 0.18, up: 0.14, hard: g.hard * 0.5 }); g.tags = { garden: 7, easy: 4, rest: 2, nature: 2, water: 8, hard: 0.2, tech: 0.2, indoor: 0.5 };
  });
  R('Old Town', 1, (g, t) => {
    paint(g, t, [0.04, 0.08, 0.57, 0.98], ['warm', 'split', 'near'], ['earthy', 'bone', 'pastel'], [['brick', 'tile', 'plank'], ['brick', 'plank', 'window'], 'voxel', ['plain', 'stripe'], ['plank', 'window']], 0.45);
    set(g, { density: t.num(0.84, 0.93), lift: t.num(0.76, 0.86), quads: [4, 4], ramps: 1, deck: [20, 26], down: 0.36, up: 0.28, muts: 3 }); g.tags = { city: 9, civic: 12, climb: 2, gap: 2, lights: 6, nature: 0.3, toy: 0.4, air: 0.4 };
  });
  R('Reef', 0.8, (g, t) => {
    paint(g, t, [0.46, 0.5, 0.88, 0.44], ['triad', 'split', 'clash'], ['pastel', 'candy', 'bone'], [['blotch', 'dots'], ['blotch', 'camo'], 'dots', 'plain', ['dots', 'blotch']], 1);
    set(g, { density: t.num(0.74, 0.88), lift: t.num(0.85, 1), quads: [2, 4], floats: 0.8, deck: [18, 26], muts: 3 }); g.tags = { object: 4, nature: 3, sea: 40, water: 12, air: 2, city: 0.1, tech: 0.2, indoor: 0.5 };
  });
  R('Bazaar', 0.8, (g, t) => {
    paint(g, t, [0.06, 0.1, 0.92, 0.8], ['clash', 'triad', 'warm'], ['vivid', 'candy', 'earthy'], [['tile', 'checker'], ['plank', 'stripe'], 'dots', 'stripe', ['stripe', 'checker']], 0.5);
    set(g, { density: t.num(0.88, 0.95), lift: t.num(0.74, 0.88), quads: [4, 4], ramps: 2, deck: [18, 23], floats: 0.5, muts: 3 }); g.tags = { city: 4, toy: 3, festive: 14, object: 3, gap: 2, rest: 2, ruin: 0.2, rock: 0.3 };
  });
  R('Hive', 0.5, (g, t) => {
    paint(g, t, 0.115, ['mono', 'near', 'warm'], ['deep', 'earthy', 'candy'], ['tile', ['tile', 'dots'], 'dots', 'glow', 'tile'], 0.9);
    set(g, { density: 0.95, lift: t.num(0.7, 0.8), quads: [4, 4], ramps: 1, floats: 0.7, deck: [18, 19], down: 0.42, up: 0.42, cast: t.int(2, 3), muts: 2 }); g.tags = { indoor: 4, wall: 3, climb: 4, open: 0.2, garden: 0.1, rest: 0.2, sticky: 14 };
  });
  R('Mosswood', 0.8, (g, t) => {
    paint(g, t, [0.3, 0.36, 0.46], ['near', 'mono', 'split'], ['deep', 'ash', 'night'], [['blotch', 'camo'], ['brick', 'rib'], ['camo', 'blotch'], ['plain', 'glow'], 'brick'], 0.8);
    set(g, { density: t.num(0.7, 0.82), lift: t.num(0.85, 1), quads: [3, 4], ramps: 2, floats: 0.4, muts: 3 }); g.tags = { ruin: 5, nature: 5, temple: 2, lush: 16, garden: 1.5, toy: 0.1, tech: 0.1 };
  });
  R('Rookery', 0.7, (g, t) => {
    paint(g, t, [0.6, 0.08, 0.75], ['mono', 'near', 'split'], ['ash', 'bone'], [['strata', 'voxel'], ['strata', 'rib'], 'voxel', 'plain', ['strata', 'brick']], 0.7);
    set(g, { density: t.num(0.84, 0.94), lift: t.num(0.72, 0.84), quads: [3, 4], ramps: 1, floats: 0.35, deck: [18, 24], down: 0.4, up: 0.4 }); g.tags = { climb: 5, tall: 3, rock: 6, ruin: 2, gap: 2, birds: 40, garden: 0.3, city: 0.4 };
  });
  R('Scaffold', 0.8, (g, t) => {
    paint(g, t, [0.09, 0.07, 0.14], ['split', 'clash', 'warm'], ['earthy', 'bone', 'pastel'], ['plank', 'plank', 'voxel', 'stripe', ['plank', 'panel']], 0.4);
    set(g, { density: 0.95, lift: t.num(0.68, 0.78), quads: [4, 4], ramps: 1, floats: 0.55, deck: [18, 21], down: 0.3, up: 0.45, hard: g.hard - 0.05 }); g.tags = { climb: 6, gap: 4, open: 5, tech: 2, city: 1.5, garden: 0.2, rock: 0.1, temple: 0.2, festive: 5 };
  });
  R('Nursery', 0.7, (g, t) => {
    paint(g, t, [0.95, 0.55, 0.14, 0.78, 0.38], ['triad', 'split', 'near'], ['candy', 'pastel'], [['dots', 'checker', 'voxel'], ['stripe', 'dots', 'plain'], 'dots', 'plain', ['checker', 'dots']], 0.7);
    set(g, { density: t.num(0.8, 0.9), lift: t.num(0.85, 0.98), quads: [3, 4], hard: 0, ramps: 2, deck: [24, 32], muts: 3 }); g.tags = { toy: 9, easy: 5, rest: 2, hard: 0.02, ruin: 0.1, festive: 10, sticky: 4 };
  });
  R('Causeway', 0.6, (g, t) => { // everything joined on the level, almost no slides
    paint(g, t, [0.55, 0.1, 0.7, 0.35], ['near', 'mono', 'split'], ['bone', 'ash', 'earthy'], [['tile', 'checker'], 'brick', 'voxel', 'plain', ['brick', 'tile']], 0.3);
    set(g, { density: t.num(0.9, 0.95), lift: t.num(0.95, 1.1), quads: [0, 2], ramps: 2, deck: [30, 34], down: 0.05, up: 0.04, floats: 0.5, muts: 2 }); g.tags = { gap: 4, easy: 2, flow: 3, temple: 3, civic: 10, tall: 0.4 };
  });
  R('Labyrinth', 0.45, (g, t) => {
    paint(g, t, [0.13, 0.62, 0.35, 0.0], ['mono', 'near'], ['ash', 'bone', 'deep'], [['tile', 'checker'], ['brick', 'panel'], 'camo', 'glow', 'brick'], 0.6);
    set(g, { density: 0.92, lift: t.num(0.7, 0.8), quads: [4, 4], ramps: 1, floats: 0.1, deck: [24, 30], down: 0.3, up: 0.3, cast: 2, muts: 2 }); g.tags = { indoor: 12, wall: 7, temple: 3, ruin: 2, open: 0.2, easy: 0.5, glyph: 14 };
  });
  R('Undercroft', 0.6, (g, t) => { // low ceilings: every level packed, wide floors
    paint(g, t, [0.65, 0.08, 0.5], ['near', 'mono', 'warm'], ['deep', 'night', 'ash'], [['tile', 'brick'], ['brick', 'rib'], 'camo', 'glow', 'brick'], 0.9);
    set(g, { density: 0.95, lift: t.num(0.65, 0.72), quads: [3, 4], ramps: 1, floats: 0.15, deck: [29, 34], down: 0.5, up: 0.36 }); g.tags = { indoor: 6, temple: 4, ruin: 3, lights: 16, civic: 6, air: 0.1, tall: 0.3, garden: 0.3 };
  });

  // ---------- one kind of movement above all ----------
  R('Cascade', 0.9, (g, t) => { // everything pours downhill
    paint(g, t, [0.47, 0.43, 0.38, 0.8], ['near', 'mono', 'split'], ['pastel', 'bone', 'deep'], [['voxel', 'fade'], ['strata', 'fade'], 'blotch', 'plain', 'tile'], 0.8);
    set(g, { density: t.num(0.74, 0.86), lift: t.num(1.05, 1.25), quads: [1, 3], ramps: 3, down: 0.78, up: 0.08, floats: 0.45, muts: 3 }); g.tags = { drop: 5, flow: 5, water: 40, nature: 2, climb: 0.4, indoor: 0.4 };
  });
  R('Upspring', 0.8, (g, t) => { // hot springs that throw you up a level at a time
    paint(g, t, [0.13, 0.09, 0.45], ['split', 'warm', 'triad'], ['vivid', 'pastel', 'bone'], [['fade', 'voxel'], ['strata', 'fade'], 'dots', 'glow', 'blotch'], 0.6);
    set(g, { density: t.num(0.6, 0.72), lift: t.num(1.25, 1.42), quads: [1, 3], ramps: 4, down: 0.1, up: 0.5, floats: 0.55 }); g.tags = { air: 4, wind: 5, tall: 3, hoop: 3, water: 14, indoor: 0.2, drop: 0.4 };
  });
  R('Spillway', 0.7, (g, t) => {
    paint(g, t, [0.55, 0.62, 0.03], ['clash', 'split'], ['bone', 'ash', 'pastel'], [['panel', 'tile'], ['panel', 'rib'], 'voxel', 'stripe', ['stripe', 'panel']], 0.5);
    set(g, { density: 0.9, lift: t.num(1.0, 1.15), quads: [1, 2], ramps: 3, down: 0.56, up: 0.32, deck: [24, 30], floats: 0.3 }); g.tags = { flow: 6, boost: 4, drop: 3, tech: 3, water: 14, lights: 5, garden: 0.3, runway: 10 };
  });
  R('Toboggan', 0.7, (g, t) => {
    paint(g, t, [0.57, 0.52, 0.65, 0.85], ['near', 'split', 'warm'], ['bone', 'pastel'], [['voxel', 'plain'], ['strata', 'plank', 'brick'], 'voxel', 'stripe', ['plank', 'voxel']], 0.9);
    set(g, { density: t.num(0.82, 0.92), lift: t.num(0.95, 1.1), quads: [2, 3], down: 0.6, up: 0.24, ramps: 3, muts: 3 }); g.tags = { flow: 5, frost: 60, nature: 2, easy: 2, rest: 2, runway: 6, tech: 0.3, indoor: 0.5 };
  });
  R('Speedway', 0.7, (g, t) => {
    paint(g, t, [0.8, 0.72, 0.9, 0.3], ['clash', 'triad', 'split'], ['night', 'vivid'], [['panel', 'plain', 'checker'], ['panel', 'stripe'], 'dots', 'glow', ['checker', 'stripe']], 0.7);
    set(g, { density: t.num(0.84, 0.92), lift: t.num(1.15, 1.35), quads: [1, 2], ramps: 4, deck: [28, 34], down: 0.28, up: 0.24, floats: 0.6, muts: 3 }); g.tags = { boost: 12, flow: 6, hoop: 4, tech: 3, neon: 40, runway: 20, climb: 0.3, rest: 0.1, garden: 0.1, ruin: 0.1 };
  });
  R('Switchyard', 0.6, (g, t) => {
    paint(g, t, [0.08, 0.6, 0.35], ['mono', 'clash', 'split'], ['ash', 'earthy', 'deep'], [['rib', 'panel'], ['rib', 'panel'], 'camo', 'stripe', ['stripe', 'rib']], 0.4);
    set(g, { density: 0.88, lift: t.num(0.95, 1.1), quads: [2, 4], ramps: 3, down: 0.44, up: 0.4, deck: [20, 28] }); g.tags = { tech: 7, flow: 4, boost: 4, gap: 3, rust: 30, garden: 0.1, temple: 0.1, runway: 8, nature: 0.2 };
  });
  R('Windmere', 0.6, (g, t) => {
    paint(g, t, [0.5, 0.42, 0.7, 0.15], ['near', 'warm', 'split'], ['pastel', 'bone', 'candy'], [['fade', 'voxel'], ['fade', 'rib'], 'blotch', 'stripe', 'voxel'], 1);
    set(g, { density: t.num(0.55, 0.68), lift: t.num(1.1, 1.3), quads: [1, 3], ramps: 2, floats: 0.85, down: 0.35, up: 0.2 }); g.tags = { wind: 14, air: 5, hoop: 4, festive: 8, birds: 20, indoor: 0.1, wall: 0.5 };
  });

  // ---------- places ----------
  R('Orchard', 0.9, (g, t) => { // the year turns: blossom, summer or autumn
    const s = t.int(0, 2); paint(g, t, [0.3, 0.25, 0.09][s], [['split'], ['near'], ['warm']][s], [['pastel', 'candy'], ['pastel', 'earthy'], ['earthy', 'vivid']][s], [['voxel', 'blotch'], ['strata', 'plank'], ['blotch', 'dots'], 'plain', 'plank'], 0.5);
    set(g, { density: t.num(0.64, 0.78), lift: t.num(0.95, 1.1), quads: [2, 4], hard: g.hard * 0.7, muts: 3 }); g.tags = { garden: 6, nature: 6, rest: 2, easy: 2, petals: 40, lush: 5, tech: 0.05, city: 0.2 };
  });
  R('Foundry', 0.8, (g, t) => {
    paint(g, t, [0.04, 0.08, 0.98], ['warm', 'near', 'clash'], ['deep', 'ash', 'night'], [['panel', 'rib'], ['rib', 'panel', 'brick'], 'camo', 'glow', ['rib', 'stripe']], 0.9);
    set(g, { density: t.num(0.7, 0.84), lift: t.num(0.95, 1.15), quads: [3, 4], ramps: 2, muts: 3 }); g.tags = { tech: 9, rust: 40, indoor: 2, wall: 3, lights: 4, garden: 0.05, nature: 0.1, toy: 0.2 };
  });
  R('Greenhouse', 0.6, (g, t) => {
    paint(g, t, [0.38, 0.33, 0.48], ['near', 'split'], ['bone', 'pastel'], [['tile', 'voxel'], ['panel', 'window'], 'blotch', 'plain', ['panel', 'tile']], 0.6);
    set(g, { density: t.num(0.68, 0.8), lift: t.num(0.95, 1.1), quads: [2, 4], muts: 3, hard: g.hard - 0.1 }); g.tags = { garden: 8, indoor: 4, nature: 3, lush: 14, petals: 10, tech: 1.5, ruin: 0.2, rock: 0.2 };
  });
  R('Lagoon', 0.8, (g, t) => {
    paint(g, t, [0.46, 0.13, 0.41], ['split', 'near', 'warm'], ['pastel', 'candy', 'bone'], [['voxel', 'dots'], ['strata', 'blotch'], 'blotch', 'plain', 'plank'], 1);
    set(g, { density: t.num(0.5, 0.62), lift: t.num(1.1, 1.3), quads: [1, 3], deck: [28, 34], hard: g.hard * 0.4, floats: 0.55, muts: 3 }); g.tags = { water: 50, sea: 20, rest: 5, garden: 3, nature: 3, easy: 3, flow: 2, tech: 0.1, hard: 0.2 };
  });
  R('Carnival', 0.7, (g, t) => {
    paint(g, t, [0.93, 0.78, 0.12, 0.38], ['triad', 'clash'], ['vivid', 'candy'], [['checker', 'stripe'], ['stripe', 'checker'], 'dots', ['stripe', 'glow'], ['stripe', 'dots']], 0.7);
    set(g, { density: t.num(0.66, 0.8), lift: t.num(1.15, 1.35), quads: [2, 4], ramps: 4, floats: 0.8, muts: 4 }); g.tags = { toy: 7, festive: 40, hoop: 6, air: 3, boost: 3, object: 2, ruin: 0.05, indoor: 0.4 };
  });
  R('Toybox', 0.6, (g, t) => {
    paint(g, t, [0.58, 0.34, 0.96, 0.16], ['triad', 'clash', 'split'], ['candy', 'vivid'], [['plain', 'dots', 'checker'], ['plain', 'checker'], 'plain', 'plain', ['plain', 'dots']], 0.4);
    set(g, { density: t.num(0.74, 0.9), lift: t.num(0.95, 1.15), quads: [3, 4], ramps: 3, floats: 0.6, hard: g.hard * 0.6, only: ['toy', 'object'] }); g.tags = { toy: 8, object: 5, festive: 5, sticky: 6 };
  });
  R('Relic', 1, (g, t) => {
    paint(g, t, [0.1, 0.13, 0.4, 0.02], ['near', 'split', 'warm'], ['earthy', 'bone', 'ash'], [['tile', 'blotch'], ['brick', 'strata'], ['camo', 'blotch'], 'plain', 'brick'], 0.5);
    set(g, { density: t.num(0.55, 0.72), lift: t.num(1.05, 1.25), quads: [2, 4], muts: 3 }); g.tags = { ruin: 10, temple: 3, gap: 2, rubble: 14, lush: 5, tech: 0.05, toy: 0.05, city: 0.3 };
  });
  R('Necropolis', 0.45, (g, t) => {
    paint(g, t, [0.72, 0.55, 0.97, 0.3], ['mono', 'near', 'split'], ['night', 'ash'], [['tile', 'brick'], ['brick', 'panel'], 'camo', 'glow', 'brick'], 1);
    set(g, { density: t.num(0.6, 0.75), lift: t.num(1.05, 1.2), quads: [3, 4], ramps: 2, floats: 0.35, muts: 3 }); g.tags = { ruin: 6, temple: 7, indoor: 2, candle: 60, magic: 8, rubble: 5, garden: 0.2, toy: 0.02, city: 0.3 };
  });
  R('Arcade', 0.6, (g, t) => {
    paint(g, t, [0.78, 0.85, 0.7, 0.4], ['clash', 'triad'], ['night'], [['checker', 'panel', 'dots'], ['panel', 'window', 'checker'], 'dots', 'glow', ['stripe', 'window', 'dots']], 1);
    set(g, { density: t.num(0.72, 0.85), lift: t.num(1.05, 1.25), quads: [3, 4], ramps: 3, floats: 0.75, muts: 3 }); g.tags = { toy: 5, tech: 5, hoop: 4, boost: 3, neon: 60, glyph: 20, nature: 0.05, ruin: 0.05, garden: 0.05 };
  });
  R('Blueprint', 0.35, (g, t) => { // a drawing of a place
    paint(g, t, [0.6, 0.35, 0.02], ['mono'], ['deep', 'bone'], ['panel', 'panel', 'panel', 'plain', 'tile'], 0.8);
    set(g, { density: t.num(0.7, 0.9), lift: t.num(1, 1.15), quads: [2, 4], deck: [22, 34], muts: 2 }); g.tags = { tech: 3, open: 5, civic: 8, neon: 14, nature: 0.05, garden: 0.05, ruin: 0.3 };
  });
  R('Shipyard', 0.6, (g, t) => {
    paint(g, t, [0.55, 0.07, 0.5], ['split', 'warm', 'clash'], ['earthy', 'ash', 'bone'], ['plank', ['plank', 'rib'], 'voxel', 'stripe', ['plank', 'rib']], 0.7);
    set(g, { density: t.num(0.6, 0.75), lift: t.num(1, 1.2), quads: [2, 3], floats: 0.7, deck: [20, 32], muts: 3 }); g.tags = { object: 7, tech: 2, climb: 2, wind: 2, sea: 25, rust: 14, garden: 0.2, temple: 0.2 };
  });
  R('Dunes', 0.8, (g, t) => {
    paint(g, t, [0.1, 0.13, 0.07], ['near', 'mono', 'split'], ['earthy', 'bone', 'pastel'], [['strata', 'voxel', 'fade'], ['strata', 'fade'], 'camo', 'plain', 'strata'], 1);
    set(g, { density: t.num(0.45, 0.58), lift: t.num(1.15, 1.35), quads: [0, 2], ramps: 3, deck: [29, 34], down: 0.42, up: 0.3, floats: 0.35, muts: 1 }); g.tags = { flow: 4, rock: 4, ruin: 2, rest: 1.5, open: 2, rubble: 5, garden: 0.1, city: 0.1, tech: 0.1, water: 0.1 };
  });
  R('Quarry', 0.7, (g, t) => {
    paint(g, t, [0.58, 0.09, 0.8], ['mono', 'warm', 'split'], ['ash', 'bone'], [['strata', 'tile'], ['strata', 'brick'], 'voxel', 'stripe', 'strata'], 0.4);
    set(g, { density: t.num(0.62, 0.76), lift: t.num(1.05, 1.2), quads: [2, 4], deck: [30, 34], down: 0.6, up: 0.16 }); g.tags = { drop: 6, rock: 7, climb: 3, wall: 2, rubble: 18, rust: 8, garden: 0.2, air: 0.5 };
  });
  R('Sanctuary', 0.4, (g, t) => {
    paint(g, t, [0.38, 0.52, 0.88, 0.16], ['near', 'split'], ['bone', 'pastel'], [['tile', 'voxel'], ['voxel', 'brick'], 'blotch', 'glow', 'tile'], 0.6);
    set(g, { density: t.num(0.6, 0.72), lift: t.num(1.05, 1.2), quads: [2, 3], hard: 0, deck: [26, 34], floats: 0.25, muts: 3 }); g.tags = { rest: 10, temple: 5, garden: 6, easy: 4, water: 14, candle: 14, petals: 10, hard: 0.01, tech: 0.05, wall: 0.5 };
  });
  R('Gauntlet', 0.4, (g, t) => {
    paint(g, t, [0.0, 0.75, 0.13], ['clash', 'mono'], ['deep', 'night', 'ash'], [['stripe', 'panel'], ['rib', 'panel'], 'camo', 'glow', 'stripe'], 0.8);
    set(g, { density: t.num(0.55, 0.7), lift: t.num(1.2, 1.4), quads: [3, 4], hard: 1, deck: [18, 20], ramps: 1, floats: 0.8, down: 0.3, up: 0.2 }); g.tags = { hard: 8, wall: 6, gap: 5, climb: 2, easy: 0.05, rest: 0.02, garden: 0.05, neon: 14 };
  });
  R('Medley', 0.6, (g, t) => { // no theme at all: something of everything, side by side
    set(g, { density: t.num(0.6, 0.85), lift: t.num(0.9, 1.25), quads: [3, 4], cast: 14, floats: 0.6, ramps: t.int(1, 4), muts: 4 });
  });
  R('Echo', 0.4, (g, t) => { // one idea, again and again, never quite the same
    set(g, { density: t.num(0.55, 0.9), lift: t.num(0.95, 1.2), quads: [t.int(2, 4), 4], cast: 1, muts: 1, floats: t.num(0.1, 0.9) }); if (t.chance(0.4)) { tallAir(g, t, 2); g.density = t.num(0.6, 0.85); }
  });
  R('Ink', 0.3, (g, t) => {
    paint(g, t, t.r(), ['mono'], ['ash'], [['plain', 'checker'], ['plain', 'stripe'], 'plain', 'plain', ['checker', 'stripe', 'plain']], 1);
    set(g, { density: t.num(0.5, 0.8), lift: t.num(1.1, 1.3), quads: [2, 4], muts: 2 }); g.tags = { glyph: 20, civic: 6, birds: 10, tech: 1.5, temple: 2, toy: 0.3 };
  });

  // ---------- thin air on every level: long crossings, big sky ----------
  R('Archipelago', 0.9, (g, t) => {
    paint(g, t, [0.42, 0.36, 0.1, 0.52], ['split', 'near', 'warm'], ['pastel', 'vivid', 'earthy'], [['voxel', 'blotch'], ['strata', 'voxel'], 'blotch', 'plain', 'plank'], 0.6);
    set(g, { density: t.num(0.32, 0.42), lift: t.num(1.35, 1.55), quads: [3, 4], ramps: 4, deck: [28, 34], floats: 0.8 }); g.tags = { nature: 3, garden: 2, air: 3, gap: 2, water: 8 };
  });
  R('Hermitage', 0.5, (g, t) => {
    paint(g, t, [0.1, 0.55, 0.75, 0.35], ['near', 'mono'], ['bone', 'ash', 'earthy'], [['voxel', 'tile'], ['brick', 'plank'], 'voxel', 'glow', 'plank'], 0.9);
    set(g, { density: t.num(0.28, 0.36), lift: t.num(1.5, 1.7), quads: [1, 2], ramps: 4, deck: [20, 28], floats: 0.4, muts: 3 }); g.tags = { rest: 7, temple: 7, garden: 2, candle: 20, lights: 6, birds: 10, hard: 0.3, city: 0.1, tech: 0.1 };
  });
  R('Shards', 0.7, (g, t) => {
    paint(g, t, [0.75, 0.48, 0.9], ['split', 'clash', 'near'], ['pastel', 'night', 'bone'], [['panel', 'plain'], ['fade', 'panel'], 'plain', 'glow', 'panel'], 0.9);
    set(g, { density: t.num(0.28, 0.36), lift: t.num(1.5, 1.7), quads: [1, 2], ramps: 4, deck: [18, 20], floats: 0.95, muts: 2 }); g.tags = { gap: 5, air: 6, wall: 3, crystal: 60, magic: 14, hard: 2, rest: 0.1, indoor: 0.1 };
  });
  R('Crumbs', 0.6, (g, t) => { // bare little islands with the air full of things to land on
    paint(g, t, [0.07, 0.28, 0.6, 0.85], ['near', 'triad'], ['candy', 'pastel', 'earthy'], [['voxel', 'dots'], ['blotch', 'strata'], 'voxel', 'plain', 'voxel'], 0.4);
    set(g, { density: t.num(0.48, 0.58), lift: t.num(1.2, 1.4), quads: [0, 1], ramps: 3, deck: [18, 21], floats: 0.98, down: 0.25, up: 0.15 }); g.tags = { gap: 6, air: 4, object: 2, easy: 1.5 };
  });
  R('Constellation', 0.4, (g, t) => {
    paint(g, t, [0.65, 0.72, 0.55, 0.85], ['clash', 'split'], ['night'], [['dots', 'plain'], ['dots', 'fade'], 'dots', 'glow', 'dots'], 1);
    set(g, { density: t.num(0.3, 0.4), lift: t.num(1.45, 1.65), quads: [1, 3], ramps: 4, floats: 0.95, muts: 3 }); g.tags = { hoop: 10, air: 8, boost: 3, magic: 50, neon: 12, crystal: 14, nature: 0.2, indoor: 0.1, city: 0.2 };
  });

  // ---------- islands on every second level: 96 m between floors, strong launches ----------
  R('Chasm', 1, (g, t) => {
    paint(g, t, [0.03, 0.07, 0.68, 0.47], ['near', 'mono', 'warm'], ['deep', 'earthy', 'ash'], [['strata', 'voxel'], ['strata', 'rib'], 'camo', 'plain', 'strata'], 0.8);
    tallAir(g, t, 2); set(g, { density: t.num(0.62, 0.76), quads: [3, 4], ramps: 2, floats: 0.3, deck: [20, 28] }); g.tags = { wall: 8, tall: 5, climb: 3, rock: 5, drop: 2, garden: 0.2, easy: 0.6, toy: 0.1 };
  });
  R('Skywell', 0.7, (g, t) => {
    paint(g, t, [0.53, 0.45, 0.13], ['near', 'split'], ['bone', 'pastel', 'candy'], [['tile', 'fade'], ['fade', 'panel'], 'blotch', 'glow', 'tile'], 1);
    tallAir(g, t, 2); set(g, { density: t.num(0.7, 0.85), quads: [2, 3], ramps: 4, floats: 0.6, deck: [18, 21] }); g.tags = { wind: 10, tall: 4, air: 5, hoop: 5, magic: 6, birds: 10, indoor: 0.3 };
  });
  R('Cathedral', 0.7, (g, t) => {
    paint(g, t, [0.12, 0.6, 0.78, 0.97], ['near', 'split', 'mono'], ['bone', 'ash', 'deep'], [['tile', 'checker'], ['brick', 'window', 'rib'], 'voxel', 'glow', 'brick'], 0.7);
    tallAir(g, t, 2); set(g, { density: t.num(0.5, 0.62), quads: [2, 4], ramps: 3, deck: [26, 34], floats: 0.25, muts: 3 }); g.tags = { temple: 14, tall: 4, wall: 2, civic: 14, candle: 20, glyph: 6, ruin: 1.5, tech: 0.1, toy: 0.05 };
  });
  R('Thunderhead', 0.6, (g, t) => {
    paint(g, t, [0.62, 0.7, 0.58], ['split', 'clash'], ['ash', 'night'], [['fade', 'blotch'], ['fade', 'blotch'], 'blotch', 'glow', 'fade'], 1);
    tallAir(g, t, 2); g.lift += 0.15; set(g, { density: t.num(0.48, 0.6), quads: [1, 3], ramps: 4, floats: 0.85 }); g.tags = { wind: 8, air: 6, boost: 6, wall: 2, neon: 10, garden: 0.1, rest: 0.2 };
  });
  R('Shaftworks', 0.6, (g, t) => {
    paint(g, t, [0.09, 0.55, 0.3], ['mono', 'clash', 'near'], ['ash', 'deep', 'earthy'], [['panel', 'rib'], ['rib', 'panel'], 'camo', ['glow', 'stripe'], 'rib'], 0.6);
    tallAir(g, t, 2); set(g, { density: t.num(0.7, 0.85), quads: [4, 4], ramps: 1, deck: [18, 24], floats: 0.4, muts: 3 }); g.tags = { tech: 8, wall: 6, indoor: 3, tall: 4, rust: 40, nature: 0.1, garden: 0.05, rest: 0.2 };
  });
  R('Glacier', 0.8, (g, t) => {
    paint(g, t, [0.55, 0.5, 0.62, 0.45], ['mono', 'near', 'split'], ['bone', 'pastel'], [['voxel', 'fade'], ['strata', 'fade'], 'voxel', 'plain', ['fade', 'panel']], 1);
    tallAir(g, t, 2); set(g, { density: t.num(0.55, 0.68), quads: [2, 4], ramps: 3, floats: 0.45, deck: [22, 32], muts: 3 }); g.tags = { frost: 90, climb: 5, tall: 4, rock: 6, wall: 3, crystal: 12, garden: 0.05, city: 0.1, toy: 0.1, lush: 0.05 };
  });
  R('Mesa', 0.8, (g, t) => {
    paint(g, t, [0.05, 0.08, 0.02], ['near', 'warm', 'split'], ['earthy', 'vivid', 'pastel'], ['strata', 'strata', 'camo', 'plain', 'strata'], 0.9);
    tallAir(g, t, 2); set(g, { density: t.num(0.5, 0.64), quads: [3, 4], ramps: 3, floats: 0.2, deck: [30, 34], muts: 2 }); g.tags = { rock: 9, climb: 6, tall: 5, drop: 3, nature: 2, rubble: 8, city: 0.1, tech: 0.1, toy: 0.1 };
  });
  R('Metropolis', 1, (g, t) => { // one after dark, one at noon
    const dark = t.chance(0.6); paint(g, t, dark ? [0.65, 0.75, 0.55] : [0.57, 0.08, 0.9], ['near', 'mono', 'clash', 'split'], dark ? ['night', 'deep'] : ['ash', 'pastel', 'bone'], [['panel', 'plain'], 'window', 'voxel', dark ? 'glow' : 'stripe', ['window', 'panel']], 0.8);
    tallAir(g, t, 2); set(g, { density: t.num(0.7, 0.85), quads: [4, 4], ramps: 3, floats: 0.35, deck: [20, 28], muts: 3 }); g.tags = { city: 12, tall: 6, tech: 2, civic: 8, lights: 14, neon: dark ? 20 : 1, nature: 0.1, ruin: 0.1, rock: 0.2, temple: 0.2 };
  });
  R('Observatory', 0.45, (g, t) => {
    paint(g, t, [0.72, 0.6, 0.47], ['split', 'mono', 'clash'], ['night', 'bone', 'deep'], [['tile', 'dots'], ['panel', 'dots'], 'dots', 'glow', 'panel'], 0.9);
    tallAir(g, t, 2); set(g, { density: t.num(0.42, 0.55), quads: [2, 3], ramps: 4, floats: 0.75, deck: [24, 34], muts: 3 }); g.tags = { hoop: 7, tech: 4, temple: 4, air: 4, magic: 30, tall: 2, toy: 0.2, garden: 0.3 };
  });
  R('Hanging Garden', 0.8, (g, t) => {
    paint(g, t, [0.3, 0.9, 0.4, 0.14], ['split', 'triad', 'near'], ['pastel', 'bone', 'vivid'], [['voxel', 'tile'], ['brick', 'strata'], ['blotch', 'dots'], 'plain', 'tile'], 0.7);
    tallAir(g, t, 2); set(g, { density: t.num(0.58, 0.72), quads: [3, 4], ramps: 3, floats: 0.6, deck: [24, 32], muts: 4 }); g.tags = { garden: 9, nature: 5, tall: 4, climb: 3, lush: 30, petals: 20, water: 14, tech: 0.05, indoor: 0.4 };
  });
  R('Overgrowth', 0.7, (g, t) => { // giant trunks, dark below
    paint(g, t, [0.34, 0.42, 0.24, 0.83], ['near', 'triad'], ['deep', 'night', 'vivid'], [['camo', 'blotch'], ['rib', 'plank'], 'camo', 'glow', 'blotch'], 0.9);
    tallAir(g, t, 2); set(g, { density: t.num(0.6, 0.75), quads: [4, 4], ramps: 2, floats: 0.55, muts: 4 }); g.tags = { nature: 14, tall: 5, climb: 4, lush: 50, garden: 1.5, magic: 6, city: 0.03, tech: 0.03, toy: 0.1 };
  });
  R('Bonefield', 0.35, (g, t) => {
    paint(g, t, [0.1, 0.0, 0.55], ['near', 'mono'], ['bone'], ['voxel', ['rib', 'voxel'], 'camo', 'plain', 'rib'], 0.8);
    tallAir(g, t, 2); set(g, { density: t.num(0.46, 0.58), quads: [1, 3], ramps: 3, floats: 0.7, deck: [18, 30], muts: 2 }); g.tags = { object: 14, ruin: 3, tall: 3, rubble: 14, birds: 14, garden: 0.05, city: 0.05, tech: 0.05 };
  });
  R('Colossus', 0.5, (g, t) => { // the works of someone much larger than you
    paint(g, t, [0.13, 0.58, 0.98, 0.4], ['near', 'clash', 'split'], ['earthy', 'ash', 'vivid'], [['tile', 'panel'], ['brick', 'panel', 'strata'], 'camo', 'plain', 'brick'], 0.5);
    tallAir(g, t, 2); set(g, { density: t.num(0.4, 0.5), quads: [4, 4], ramps: 4, floats: 0.3, deck: [33, 34], cast: 3, muts: 2 }); g.tags = { tall: 14, object: 5, temple: 4, ruin: 2, civic: 6, glyph: 14, easy: 0.4, rest: 0.1 };
  });

  // ---------- islands on every third level: 144 m of nothing between floors, launches to match ----------
  R('Abyss', 0.7, (g, t) => {
    paint(g, t, [0.68, 0.5, 0.95, 0.78], ['mono', 'near', 'split'], ['night', 'deep'], [['voxel', 'fade'], ['fade', 'strata'], 'camo', 'glow', 'fade'], 1);
    tallAir(g, t, 3); set(g, { density: t.num(0.48, 0.6), quads: [3, 4], ramps: 4, floats: 0.75, muts: 3 }); g.tags = { tall: 12, climb: 5, drop: 5, wall: 4, magic: 14, lights: 8, garden: 0.05, easy: 0.5, toy: 0.1, rest: 0.2 };
  });
  R('Stratosphere', 0.6, (g, t) => {
    paint(g, t, [0.56, 0.52, 0.9], ['near', 'mono', 'split'], ['bone', 'pastel'], [['plain', 'voxel'], ['fade', 'plain'], 'plain', 'glow', 'plain'], 1);
    tallAir(g, t, 3); set(g, { density: t.num(0.5, 0.62), quads: [1, 2], ramps: 4, floats: 0.95, deck: [26, 34], muts: 2 }); g.tags = { air: 10, wind: 10, hoop: 9, birds: 14, tall: 2, indoor: 0.02, rock: 0.2, city: 0.1, climb: 0.5 };
  });
  R('Monoliths', 0.4, (g, t) => {
    paint(g, t, [0.6, 0.1, 0.0, 0.35], ['mono'], ['ash', 'night', 'bone'], [['plain', 'tile'], ['plain', 'panel', 'fade'], 'plain', 'glow', 'plain'], 1);
    tallAir(g, t, 3); set(g, { density: t.num(0.55, 0.68), quads: [1, 2], ramps: 4, floats: 0.15, cast: 2, muts: 1, deck: [22, 34] }); g.tags = { tall: 30, wall: 4, climb: 3, glyph: 30, rest: 0.05, garden: 0.05, easy: 0.4 };
  });
  R('Pinnacle', 0.6, (g, t) => { // crowded summits, each as high as they come
    paint(g, t, [0.35, 0.05, 0.58, 0.83], ['split', 'near', 'triad'], ['pastel', 'earthy', 'vivid'], [['voxel', 'tile'], ['strata', 'brick', 'fade'], 'blotch', 'stripe', 'strata'], 0.6);
    tallAir(g, t, 3); set(g, { density: t.num(0.62, 0.75), quads: [4, 4], ramps: 2, floats: 0.5, deck: [18, 26], muts: 3 }); g.tags = { tall: 16, climb: 8, gap: 2, festive: 8, birds: 8, rest: 0.1, indoor: 0.4 };
  });
  R('Vertigo', 0.45, (g, t) => {
    paint(g, t, [0.85, 0.45, 0.15, 0.7], ['clash', 'triad'], ['vivid', 'night', 'candy'], [['checker', 'stripe'], ['stripe', 'checker', 'fade'], 'dots', 'glow', ['stripe', 'checker']], 0.8);
    tallAir(g, t, 3); g.lift += 0.02; set(g, { density: t.num(0.6, 0.72), quads: [2, 3], ramps: 4, floats: 0.8, deck: [18, 20], muts: 2 }); g.tags = { drop: 14, air: 5, tall: 6, wall: 4, hoop: 3, hard: 2, rest: 0.05, garden: 0.05, neon: 10 };
  });
  R('Aurora', 0.4, (g, t) => {
    paint(g, t, [0.42, 0.75, 0.88], ['split', 'triad'], ['night'], [['fade', 'voxel'], 'fade', 'blotch', 'glow', 'fade'], 1);
    tallAir(g, t, t.pick([2, 3])); set(g, { density: t.num(0.5, 0.62), quads: [2, 3], ramps: 4, floats: 0.85, muts: 3 }); g.tags = { magic: 60, crystal: 30, frost: 8, air: 4, nature: 3, hoop: 4, wind: 3, city: 0.05, tech: 0.2, indoor: 0.2 };
  });

  // ==================== mutators ====================
  // Eyes and hands shared by all of them. Nothing is placed inside a block, over a slope, in a slide lane or through other decoration.
  const SIG = ['wall', 'slide', 'up', 'boost'], WATER = [0xb4deec, World.PAT.voxel], FOAM = 'white';
  const B = (x, y, z, r, h, mat, rz = r) => [x - r, y, z - rz, x + r, y + h, z + rz, mat]; // a block standing on (x,y,z)
  const inside = (b, x, z, r) => Math.abs(x - b.x) <= b.h[0] - r && Math.abs(z - b.z) <= b.h[2] - r;
  function kit(m, left = 90) {
    const sig = SIG.map(k => m.mat[k][0]), slopes = m.boxes.filter(b => b.step), solid = m.boxes.filter(b => !b.step), flat = solid.filter(b => !b.kind && !sig.includes(b.col)), D = m.c.role ? null : World.deck(m.c.i, m.c.j, m.c.k), E = 0.03;
    const top = b => b.y + b.h[1], shuf = l => { for (let n = l.length - 1; n > 0; n--) { const q = Math.floor(m.r() * (n + 1)); [l[n], l[q]] = [l[q], l[n]]; } return l; };
    const order = (l, w) => l.map(e => [m.r() ** (1 / Math.max(0.01, w(e))), e]).sort((a, b) => b[0] - a[0]).map(e => e[1]); // random order, big ones likely first
    const near = (a0, a1, c, r) => a1 > c - r && a0 < c + r;
    // Where slides shoot across an island or through a tower
    const lane = (x0, y0, z0, x1, y1, z1) => { if (!D) return false; if (D.spire) return near(z0, z1, D.z + 6, 6.5) && near(x0, x1, D.x, 54) && (near(y0, y1, D.y + 4.3, 4.2) || near(y0, y1, D.y + 28.3, 4.2)); return near(y0, y1, D.y + 4.6, 4.5) && ((near(x0, x1, D.x, 13.5) && near(z0, z1, D.z, D.hz + 20)) || (near(z0, z1, D.z, 13.5) && near(x0, x1, D.x, D.hx + 20))); };
    const hits = (l, x0, y0, z0, x1, y1, z1, skip) => { for (const b of l) if (y1 > b.y - b.h[1] && y0 < b.y + b.h[1] && x1 > b.x - b.h[0] && x0 < b.x + b.h[0] && z1 > b.z - b.h[2] && z0 < b.z + b.h[2] && b !== skip) return true; return false; };
    // o: {skip: a block to ignore, slope: true = may touch slopes, head: air to keep above slopes}
    const clear = (x0, y0, z0, x1, y1, z1, o = {}) => {
      x0 += E; y0 += E; z0 += E; x1 -= E; y1 -= E; z1 -= E; if (hits(solid, x0, y0, z0, x1, y1, z1, o.skip) || hits(m.c.deco, x0, y0, z0, x1, y1, z1)) return false;
      if (!o.slope) for (const b of slopes) { const s = b.step, u0 = s.ax ? z0 : x0, u1 = s.ax ? z1 : x1, v0 = s.ax ? x0 : z0, v1 = s.ax ? x1 : z1; if (u1 < s.u0 || u0 > s.u1 || v1 < s.w - s.wide / 2 - 0.3 || v0 > s.w + s.wide / 2 + 0.3) continue; const k = (s.y1 - s.y0) / (s.u1 - s.u0), a = s.y0 + k * (Math.max(u0, s.u0) - s.u0), c = s.y0 + k * (Math.min(u1, s.u1) - s.u0); if (y1 > Math.min(a, c) - 1.3 && y0 < Math.max(a, c) + (o.head || 2.8)) return false; }
      return true;
    };
    const fits = (q, o = {}) => !((q[4] - q[1] > 0.13 && lane(q[0], q[1], q[2], q[3], q[4], q[5])) || !clear(q[0], q[1], q[2], q[3], q[4], q[5], o));
    const lay = q => { left--; m.deco(q[0], q[1], q[2], q[3], q[4], q[5], q[6]); };
    // One block, if there is room for it. q = [x0,y0,z0,x1,y1,z1,material]
    const put = (q, o) => { if (left <= 0 || q[3] - q[0] < 0.04 || q[4] - q[1] < 0.04 || q[5] - q[2] < 0.04 || !fits(q, o)) return false; lay(q); return true; };
    // Several blocks that only make sense together: all or none
    const all = (l, o) => { if (left < l.length || !l.every(q => fits(q, o))) return false; l.forEach(lay); return true; };
    // Wrapped round decoration already there: only solid blocks stop it
    const raw = (q, skip) => { if (left <= 0 || lane(q[0], q[1], q[2], q[3], q[4], q[5]) || hits(solid, q[0] + E, q[1] + E, q[2] + E, q[3] - E, q[4] - E, q[5] - E, skip)) return false; lay(q); return true; };
    // Side q of a block: 0 +x, 1 -x, 2 +z, 3 -z. u runs along it
    const edge = (b, q) => q < 2 ? { b, x: true, sg: q ? -1 : 1, at: b.x + (q ? -1 : 1) * b.h[0], lo: b.z - b.h[2], hi: b.z + b.h[2], deep: b.h[0] * 2 } : { b, x: false, sg: q > 2 ? -1 : 1, at: b.z + (q > 2 ? -1 : 1) * b.h[2], lo: b.x - b.h[0], hi: b.x + b.h[0], deep: b.h[2] * 2 };
    // Block measured from a side: u0..u1 along it, y0..y1 up, d0..d1 outward
    const rel = (e, u0, y0, u1, y1, d0, d1, mat) => { const p = e.at + e.sg * d0, q = e.at + e.sg * d1, a = Math.min(p, q), b = Math.max(p, q); return e.x ? [a, y0, u0, b, y1, u1, mat] : [u0, y0, a, u1, y1, b, mat]; };
    const on = (e, u0, y0, u1, y1, d0, d1, mat, o) => put(rel(e, u0, y0, u1, y1, d0, d1, mat), o);
    // Tops with open air above. lo..hi = half-size of the shorter side
    const tops = (lo = 1, hi = 99, up = 2.2) => order(flat.filter(b => Math.min(b.h[0], b.h[2]) >= lo && Math.min(b.h[0], b.h[2]) <= hi && !hits(solid, b.x - 0.3, top(b) + 0.05, b.z - 0.3, b.x + 0.3, top(b) + up, b.z + 0.3)), b => Math.sqrt(b.h[0] * b.h[2]));
    const bare = (b, up = 1) => !hits(solid, b.x - b.h[0] + E, top(b) + 0.05, b.z - b.h[2] + E, b.x + b.h[0] - E, top(b) + up, b.z + b.h[2] - E);
    // Upright faces at least w wide and h tall
    const faces = (w, h) => { const l = []; for (const b of flat) if (b.h[1] * 2 >= h) for (let q = 0; q < 4; q++) if (b.h[q < 2 ? 2 : 0] * 2 >= w) l.push(edge(b, q)); return order(l, e => Math.sqrt((e.hi - e.lo) * e.b.h[1])); };
    // Undersides with air below
    const unders = (lo, air = 5) => order(flat.filter(b => Math.min(b.h[0], b.h[2]) >= lo), b => Math.sqrt(b.h[0] * b.h[2])).flatMap(b => b.h[0] * b.h[2] > 120 ? [b, b, b] : [b]).map(b => ({ b, x: b.x + (m.r() * 2 - 1) * (b.h[0] - lo * 0.7), z: b.z + (m.r() * 2 - 1) * (b.h[2] - lo * 0.7), y: b.y - b.h[1] })).filter(p => !hits(solid, p.x - 0.5, p.y - air, p.z - 0.5, p.x + 0.5, p.y - 0.05, p.z + 0.5));
    const peaks = (n, lo = 1) => tops(lo, 99, 6).sort((a, b) => top(b) - top(a)).slice(0, n); // highest open tops first
    // Places on open rims, long edges more often. {e, b, u, y}; at(p, inset, du) turns one into x, z
    const spots = (n, min = 2, thick = 0.5) => {
      const L = [], C = []; let s = 0; for (const b of flat) if (Math.min(b.h[0], b.h[2]) >= 0.6 && b.h[1] * 2 >= thick) for (let q = 0; q < 4; q++) { const e = edge(b, q), w = e.hi - e.lo; if (w >= min) { s += Math.min(w, 30); L.push(e); C.push(s); } }
      const out = []; for (let t = 0; t < n * 5 && out.length < n && L.length; t++) { const x = m.r() * s; let a = 0, d = C.length - 1; while (a < d) { const h = (a + d) >> 1; C[h] > x ? d = h : a = h + 1; } const e = L[a], u = m.num(e.lo + 0.4, e.hi - 0.4), y = top(e.b), q = rel(e, u - 0.4, y - Math.min(2, e.b.h[1] * 2), u + 0.4, y + 0.2, 0.1, 1.4), r = rel(e, u - 0.4, y + 0.08, u + 0.4, y + 2, -1, -0.1); if (!hits(solid, q[0], q[1], q[2], q[3], q[4], q[5]) && !hits(solid, r[0], r[1], r[2], r[3], r[4], r[5])) out.push({ e, b: e.b, u, y }); }
      return out;
    };
    const at = (p, d, du = 0) => { const v = p.e.at - p.e.sg * Math.min(d, p.e.deep / 2); return p.e.x ? [v, p.u + du] : [p.u + du, v]; };
    // The stretch of edge round a spot, at most l long
    const reach = (p, l) => { const a = Math.max(p.e.lo, p.u - l / 2), d = Math.min(p.e.hi, p.u + l / 2); return [a, d]; };
    // Rounded patch of flat rows lying on b
    const half = v => Math.round(v * 2) / 2;
    const blob = (b, cx, cz, rx, rz, h, mat, most = 5) => { const n = Math.max(2, Math.min(most, Math.round(rz * 1.4))), y = top(b); let c = 0; for (let q = 0; q < n; q++) { const z0 = cz - rz + 2 * rz * q / n, z1 = z0 + 2 * rz / n, k = Math.sqrt(1 - ((q + 0.5) / n * 2 - 1) ** 2), j = m.num(-0.18, 0.18) * rx; const a = Math.max(half(cx - rx * k + j), b.x - b.h[0]), d = Math.min(half(cx + rx * k + j), b.x + b.h[0]), p = Math.max(z0, b.z - b.h[2]), s = Math.min(z1, b.z + b.h[2]); if (d - a > 0.4 && s - p > 0.2 && put([a, y, p, d, y + h, s, mat])) c++; } return c; };
    // Straight gaps between two tops that face each other: ax 0 along x, 2 along z; u0..u1 across the gap, w = shared sideways position
    const spans = (lo, hi, slope = 0.4) => { const L = tops(1).slice(0, 40), out = []; for (const a of L) for (const b of L) if (a !== b) for (const ax of [0, 2]) { const P = ax ? 'z' : 'x', O = ax ? 'x' : 'z', o = 2 - ax, u0 = a[P] + a.h[ax], u1 = b[P] - b.h[ax], d = u1 - u0; if (d < lo || d > hi || Math.abs(top(a) - top(b)) > d * slope) continue; const w0 = Math.max(a[O] - a.h[o], b[O] - b.h[o]) + 0.4, w1 = Math.min(a[O] + a.h[o], b[O] + b.h[o]) - 0.4; if (w1 > w0) out.push({ ax, u0, u1, w: m.num(w0, w1), ya: top(a), yb: top(b), a, b }); } return shuf(out); };
    const along = (s, u0, y0, v0, u1, y1, v1, mat) => s.ax ? [v0, y0, u0, v1, y1, u1, mat] : [u0, y0, v0, u1, y1, v1, mat];
    // Sagging thin line across a span, as stepped pieces. each(u, y, n) adds blocks at the middle of every piece
    const rope = (s, y0, y1, sag, n, w, mat, each) => { const Y = t => y0 + (y1 - y0) * t - 4 * sag * t * (1 - t), l = []; for (let q = 0; q < n; q++) { const t0 = q / n, t1 = (q + 1) / n, a = Y(t0), b = Y(t1); l.push(along(s, s.u0 + (s.u1 - s.u0) * t0, Math.min(a, b) - w / 2, s.w - w / 2, s.u0 + (s.u1 - s.u0) * t1, Math.max(a, b) + w / 2, s.w + w / 2, mat)); if (each) l.push(...each(s.u0 + (s.u1 - s.u0) * (t0 + t1) / 2, Math.min(a, b) - w / 2, q)); } return all(l); };
    return { m, D, solid, slopes, flat, top, shuf, order, lane, hits, clear, fits, put, all, raw, edge, rel, on, tops, bare, faces, unders, peaks, spots, at, reach, blob, spans, along, rope, get left() { return left; } };
  }
  // Mirrored pixel drawing, as runs [x0, x1, y] on an n x h grid. four = mirrored top to bottom too
  const pixels = (m, n, h, p, four) => { const g = [], out = []; for (let y = 0; y < h; y++) { g[y] = []; if (four && y >= h / 2) { g[y] = g[h - 1 - y]; continue; } for (let x = 0; x < n; x++) g[y][x] = x < n / 2 ? m.chance(p(x, y)) : g[y][n - 1 - x]; } for (let y = 0; y < h; y++) for (let x = 0; x < n; x++) if (g[y][x]) { let e = x; while (e < n && g[y][e]) e++; out.push([x, e, y]); x = e; } return out; };
  const M = (name, tags, w, left, build) => A('mutator', name, { tags, w }, m => build(m, kit(m, left)));

  // ---------- growing things ----------
  M('Hanging vines', ['nature', 'lush'], 0.4, 95, (m, K) => {
    const bloom = m.chance(0.45) ? m.pick(['accent', 'alt', 'white']) : null, long = m.num(4, 15), th = m.pick([0.3, 0.5]), k = m.num(0.8, 1.5);
    for (const p of K.spots(16)) { if (K.left < 5) break; const { e, u, y } = p, n = m.int(3, 7), r = n * 0.75 * k, [a, d] = K.reach(p, r * 2 + 1.5); K.on(e, a, y, d, y + 0.12, -m.num(0.7, 1.6), th + 0.15, 'leaf');
      for (let q = 0; q < n; q++) { const f = q / (n - 1) * 2 - 1, v = u + f * r, w = k * m.pick([0.4, 0.6, 0.9]); if (v < e.lo || v + w > e.hi) continue; let l = long * m.num(0.45, 1.1) * (1 - Math.abs(f) * 0.6); for (let t = 0; t < 3 && l > 0.8; t++, l *= 0.5) if (K.on(e, v, y - l, v + w, y, 0, th, 'leaf')) { if (bloom && m.chance(0.55)) K.on(e, v - 0.2, y - l - 0.7, v + w + 0.2, y - l, 0, th + 0.3, bloom); break; } } }
  });
  M('Root tangle', ['nature', 'lush'], 0.35, 85, (m, K) => {
    const mat = m.chance(0.7) ? 'wood' : 'trim', big = m.num(1.2, 2.6);
    for (const p of K.unders(1.6, 5)) { if (K.left < 5) break; let { x, z, y } = p, w = Math.min(big * m.num(0.6, 1.2), Math.min(p.b.h[0], p.b.h[2]) * 1.2); for (let q = m.int(2, 5); q-- && w > 0.3;) { const l = m.num(2, 5) * (0.5 + w * 0.4); if (!K.put(B(x, y - l, z, w / 2, l, mat))) break; if (q && w > 0.7 && m.chance(0.45)) { const s = m.pick([-1, 1]), r = m.num(1, 2.4) * w, ax = m.chance(0.5), t = w * 0.2, y1 = y - l * m.num(0.2, 0.6), a = w / 2; K.all(ax ? [[Math.min(x + s * a, x + s * (a + r)), y1 - 2 * t, z - t, Math.max(x + s * a, x + s * (a + r)), y1, z + t, mat], [x + s * (a + r) - t, y1 - 2 * t - l * 0.7, z - t, x + s * (a + r) + t, y1 - 2 * t, z + t, mat]] : [[x - t, y1 - 2 * t, Math.min(z + s * a, z + s * (a + r)), x + t, y1, Math.max(z + s * a, z + s * (a + r)), mat], [x - t, y1 - 2 * t - l * 0.7, z + s * (a + r) - t, x + t, y1 - 2 * t, z + s * (a + r) + t, mat]]); } y -= l; w *= 0.66; const s = w * 0.5; if (m.chance(0.5)) x += m.pick([-s, s]); else z += m.pick([-s, s]); } if (m.chance(0.3)) K.put(B(x, y - 0.8, z, 0.6, 0.8, 'leaf')); }
  });
  M('Moss', ['nature', 'lush', 'ruin'], 0.4, 90, (m, K) => {
    const mat = m.chance(0.8) ? 'leaf' : 'alt', size = m.num(0.7, 1.5);
    for (const p of K.spots(16, 1.5)) { if (K.left < 6) break; const [x, z] = K.at(p, m.num(0.5, 2.5)), r = Math.min(m.num(2, 6) * size, Math.max(p.b.h[0], p.b.h[2])); K.blob(p.b, x, z, p.e.x ? r * 0.6 : r, p.e.x ? r : r * 0.6, 0.08, mat, 5); for (let q = m.int(1, 4); q--;) { const u = p.u + m.num(-r, r) * 0.8, l = m.num(0.6, 4.5) * size, w = m.num(0.8, 2.6); if (u > p.e.lo && u + w < p.e.hi) K.on(p.e, u, p.y - Math.min(l, p.b.h[1] * 2 - 0.1), u + w, p.y + 0.08, 0, 0.14, mat); } }
  });
  M('Mushrooms', ['nature', 'lush', 'magic'], 0.3, 90, (m, K) => {
    const cap = m.pick(['accent', 'alt', 'leaf', 'glow']), size = m.num(0.9, 2.2), spot = m.chance(0.6);
    const one = (x, y, z, s) => { const h = s * m.num(0.8, 1.9), l = [B(x, y, z, s * 0.18, h, 'white'), B(x, y + h, z, s * 0.7, s * 0.35, cap), B(x, y + h + s * 0.35, z, s * 0.45, s * 0.27, cap)]; if (spot && s > 1.1) l.push(B(x + s * 0.05, y + h + s * 0.62, z, s * 0.2, s * 0.08, 'white')); return K.all(l); };
    for (const p of K.spots(14, 2)) { if (K.left < 8) break; for (let q = m.int(1, 5); q--;) { const s = size * m.num(0.35, 1.2), [x, z] = K.at(p, m.num(0.6, 2.8), m.num(-3, 3)); if (inside(p.b, x, z, s * 0.3)) one(x, p.y, z, s); } }
    // Shelves climbing the sides of tall things
    for (const e of K.faces(3, 7).slice(0, 5)) { let y = e.b.y - e.b.h[1] + m.num(1, 4); const u = m.num(e.lo + 1, e.hi - 1); for (let q = m.int(2, 5); q-- && y < K.top(e.b) - 1; y += m.num(1.6, 3.4)) { const w = m.num(0.6, 1.1) * size, c = u + m.num(-1.2, 1.2); if (c - w > e.lo && c + w < e.hi) K.all([K.rel(e, c - w, y, c + w, y + 0.35, 0, w * 0.7, cap), K.rel(e, c - w * 0.6, y - 0.35, c + w * 0.6, y, 0, w * 0.4, 'white')]); } }
  });
  M('Climbing ivy', ['nature', 'lush', 'garden'], 0.35, 95, (m, K) => { // grows up a wall, forking as it goes
    const bloom = m.chance(0.5) ? m.pick(['accent', 'white', 'alt']) : null, k = m.num(0.8, 1.7);
    for (const e of K.faces(2.5, 4)) { if (K.left < 10) break; const y0 = e.b.y - e.b.h[1], y1 = K.top(e.b); let tips = [[m.num(e.lo + k, e.hi - k), Math.max(y0, y1 - 34) + 0.1]], n = m.int(10, 26);
      while (tips.length && n-- > 0) { const t = tips.shift(), l = m.num(1.2, 3.4) * k, w = k * m.pick([0.6, 0.9, 1.3]), up = Math.min(y1 + 0.1, t[1] + l); if (up - t[1] < 0.5 || t[0] - w / 2 < e.lo || t[0] + w / 2 > e.hi || !K.on(e, t[0] - w / 2, t[1], t[0] + w / 2, up, 0, 0.25, 'leaf')) continue; if (bloom && m.chance(0.4)) K.on(e, t[0] - 0.3 * k, t[1] + 0.3, t[0] + 0.3 * k, t[1] + 0.3 + 0.6 * k, 0.25, 0.45, bloom); const s = m.pick([-1, 1]) * w; tips.push([t[0] + s, up - 0.02]); if (m.chance(0.45)) tips.push([t[0] - s * m.num(1, 2), up - 0.02]); } }
  });
  M('Flower beds', ['garden', 'petals'], 0.35, 95, (m, K) => {
    const cols = K.shuf(['accent', 'alt', 'white', 'glow']).slice(0, m.int(1, 3)), box = m.chance(0.6), dense = m.num(1.1, 1.9), wide = m.num(1.4, 2.4);
    for (const p of K.spots(9, 4)) { if (K.left < 12) break; const { e, y } = p, [a, d] = K.reach(p, m.num(5, 13)); if (e.deep < wide * 2 || !K.all([K.rel(e, a, y, d, y + (box ? 0.6 : 0.12), -wide - 0.3, -0.3, box ? 'trim' : 'leaf'), K.rel(e, a + 0.3, y + (box ? 0.6 : 0.12), d - 0.3, y + (box ? 0.8 : 0.4), -wide, -0.6, 'leaf')])) continue;
      const h = y + (box ? 0.8 : 0.4); for (let v = a + 0.5; v < d - 0.9 && K.left > 0; v += dense * m.num(0.6, 1.2)) { const k = m.num(0.3, 1.5), c = m.pick(cols), o = -m.num(0.9, wide - 0.2), t = m.num(0.3, 0.45); if (k > 0.6) K.all([K.rel(e, v + 0.1, h, v + 0.3, h + k, o - 0.1, o + 0.1, 'leaf'), K.rel(e, v + 0.2 - t, h + k, v + 0.2 + t, h + k + t * 1.5, o - t, o + t, c)]); else K.put(K.rel(e, v, h, v + t * 2, h + t * 1.6, o - t, o + t, c)); } }
  });
  M('Fallen petals', ['garden', 'petals', 'nature'], 0.3, 90, (m, K) => {
    const cols = [m.pick(['accent', 'leaf']), m.pick(['alt', 'white'])], big = m.num(0.5, 1.1);
    for (const b of K.tops(2).slice(0, 7)) { const y = K.top(b), cx = b.x + m.num(-0.6, 0.6) * b.h[0], cz = b.z + m.num(-0.6, 0.6) * b.h[2], R = Math.min(12, Math.max(b.h[0], b.h[2])); for (let q = m.int(8, 16); q--;) { const a = m.r() * 6.3, d = Math.sqrt(m.r()) * R, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, w = big * m.num(0.3, 0.8); if (inside(b, x, z, w)) K.put(B(x, y, z, w, 0.07, m.pick(cols), w * m.num(0.6, 1))); } }
    const p = K.peaks(3, 1.5)[0]; if (p) { const a = m.r() * 6.3; for (let q = 0; q < 20; q++) K.put(B(p.x + Math.cos(a) * q * 1.6 + m.num(-2.5, 2.5), K.top(p) + 7 - q * 0.8 + m.num(-1.5, 1.5), p.z + Math.sin(a) * q * 1.6 + m.num(-2.5, 2.5), big * 0.4, big * 0.2, m.pick(cols), big * 0.3)); }
  });

  // ---------- weather and water ----------
  M('Snow caps', ['frost'], 0.05, 100, (m, K) => {
    const lip = m.num(0.5, 1.4), deep = m.num(2, 6);
    for (const b of K.tops(0.8, 7)) { if (K.left < 45) break; if (!K.bare(b)) continue; const y = K.top(b), [p, , q] = b.h; if (!K.put(B(b.x, y, b.z, p, 0.12, 'white', q))) continue; for (let s = 0; s < 4; s++) if (m.chance(0.75)) { const e = K.edge(b, s), w = e.hi - e.lo, a = e.lo + (m.chance(0.5) ? 0 : m.num(0, w * 0.4)), d = e.hi - (m.chance(0.5) ? 0 : m.num(0, w * 0.4)); if (d - a > 0.5) K.on(e, a, y - Math.min(b.h[1] * 2, lip * m.num(0.5, 1.4)), d, y + 0.12, 0, 0.25, 'white'); } }
    for (const p of K.spots(12, 6)) { if (K.left < 7) break; const { e, y } = p, [a, d] = K.reach(p, m.num(6, 20)), k = Math.min(deep, e.deep), n = m.int(2, 3), l = (d - a) / n; for (let q = 0; q < n; q++) K.on(e, a + l * q, y, a + l * (q + 1), y + 0.12, -k * m.num(0.5, 1.2), 0, 'white'); K.on(e, a, y - lip * m.num(0.4, 1), (a + d) / 2, y + 0.12, 0, 0.25, 'white'); K.on(e, (a + d) / 2, y - lip * m.num(0.4, 1), d - m.num(0, 2), y + 0.12, 0, 0.25, 'white'); const [x, z] = K.at(p, 1.6), s = m.num(0.8, 1.5); if (m.chance(0.6)) K.all([B(x, y + 0.12, z, s, 0.5, 'white'), B(x, y + 0.62, z, s * 0.55, 0.4, 'white')]); }
  });
  M('Icicles', ['frost', 'crystal'], 0.08, 95, (m, K) => {
    const mat = m.pick(['glass', 'white', WATER]), long = m.num(2.5, 8);
    for (const p of K.spots(22, 2)) { if (K.left < 5) break; const { e, b } = p, y = b.y - b.h[1]; let u = p.u, n = m.int(3, 7); while (n-- && u < e.hi - 1 && K.left > 2) { const w = m.num(0.5, 1.3), l = long * m.num(0.3, 1.2) * (0.3 + w * 0.6), P = (i, y0, y1) => K.on(e, u + i, y - y1, u + w - i, y - y0, -0.2 - w + i, -0.2 - i, mat); if (e.deep > w + 0.5 && P(0, 0, l * 0.45) && P(w * 0.2, l * 0.45, l * 0.8) && w > 0.7) P(w * 0.36, l * 0.8, l * 1.15); u += w + m.num(0.1, 1.1); } }
  });
  M('Puddles', ['water'], 0.3, 70, (m, K) => {
    const pads = m.chance(0.45), ring = m.chance(0.35), size = m.num(0.8, 1.5);
    for (const b of K.tops(2.5)) { if (K.left < 8) break; for (let n = b.h[0] * b.h[2] > 150 ? m.int(2, 4) : 1; n--;) { const rx = Math.min(b.h[0] * 0.75, m.num(2, 6) * size), rz = Math.min(b.h[2] * 0.75, rx * m.num(0.6, 1)), x = b.x + m.num(-1, 1) * (b.h[0] - rx), z = b.z + m.num(-1, 1) * (b.h[2] - rz), c = K.blob(b, x, z, rx, rz, 0.07, WATER, 6), y = K.top(b); if (c > 2 && pads) for (let q = m.int(2, 5); q--;) { const s = m.num(0.4, 0.8), px = x + m.num(-0.55, 0.55) * rx, pz = z + m.num(-0.55, 0.55) * rz; if (!K.lane(px, y, pz, px, y + 1, pz) && m.chance(0.8)) { m.deco(px - s, y + 0.07, pz - s, px + s, y + 0.13, pz + s, 'leaf'); if (m.chance(0.4)) m.deco(px - 0.2, y + 0.13, pz - 0.2, px + 0.2, y + 0.45, pz + 0.2, 'accent'); } } if (c > 2 && ring) for (let q = m.int(4, 8); q--;) { const a = m.r() * 6.3, s = m.num(0.3, 0.7), px = x + Math.cos(a) * (rx + 0.8), pz = z + Math.sin(a) * (rz + 0.8); if (inside(b, px, pz, s)) K.put(B(px, y, pz, s, s * 0.9, 'stone')); } } }
  });
  M('Waterfalls', ['water'], 0.16, 95, (m, K) => {
    const long = m.num(14, 44); let n = m.int(2, 6);
    for (const p of K.spots(26, 4)) { if (!n || K.left < 15) break; const { e, b, y } = p, w = m.num(2.2, Math.min(8, (e.hi - e.lo) * 0.6)), u = Math.max(e.lo + 0.3, Math.min(e.hi - w - 0.3, p.u - w / 2)); let l = long * m.num(0.6, 1.1); while (l > 6 && !K.fits(K.rel(e, u, y - l, u + w, y - 0.1, 0.05, 0.6, WATER))) l *= 0.65; if (l <= 6) continue; n--;
      K.on(e, u, y - l, u + w, y - 0.1, 0.05, 0.6, WATER); K.on(e, u, y, u + w, y + 0.1, -Math.min(m.num(4, 14), e.deep * 0.8), 0.6, WATER); K.on(e, u - 0.3, y - 0.3, u + w + 0.3, y + 0.3, 0.6, 0.9, FOAM);
      for (let q = m.int(3, 6); q--;) { const v = u + m.r() * (w - 0.7), s = y - m.num(1, l * 0.7); K.on(e, v, s - m.num(3, 9), v + m.pick([0.4, 0.7]), s, 0.6, 0.72, FOAM); }
      for (let q = m.int(3, 7); q--;) { const s = m.num(0.7, 1.8), v = u + m.num(-1, w), d = y - l - m.num(0.2, 6); K.on(e, v, d - s, v + s, d, 0, s, q & 1 ? FOAM : WATER); } }
  });
  M('Coral growth', ['sea'], 0.05, 100, (m, K) => {
    const cols = K.shuf(['accent', 'alt', 'leaf', 'white', 'glow']).slice(0, 2);
    for (const p of K.spots(16, 2)) { if (K.left < 14) break; const [x, z] = K.at(p, m.num(0.9, 2)), y = p.y, c = m.pick(cols), k = m.num(1, 2.6), kind = m.int(0, 2);
      if (kind === 0) { const l = [B(x, y, z, 0.2 * k, 2 * k, c)]; for (let q = m.int(2, 4); q--;) { const s = m.pick([-1, 1]), h = m.num(0.5, 1.5) * k, r = m.num(0.5, 1) * k, ax = m.chance(0.5), up = m.num(0.4, 1) * k, t = 0.15 * k; l.push(ax ? [Math.min(x + s * 0.2 * k, x + s * r), y + h, z - t, Math.max(x + s * 0.2 * k, x + s * r), y + h + 2 * t, z + t, c] : [x - t, y + h, Math.min(z + s * 0.2 * k, z + s * r), x + t, y + h + 2 * t, Math.max(z + s * 0.2 * k, z + s * r), c]); l.push(B(x + (ax ? s * r : 0), y + h + 2 * t, z + (ax ? 0 : s * r), t, up, c)); } K.all(l); }
      else if (kind === 1) { for (let q = m.int(3, 6); q--;) { const [a, d] = K.at(p, m.num(0.6, 2.6), m.num(-2, 2)), h = m.num(0.5, 2) * k, r = 0.22 * k; if (inside(p.b, a, d, r)) K.all([B(a, y, d, r, h, c), B(a, y + h, d, r * 0.6, 0.1, 'dark')]); } }
      else { const s = 0.8 * k; K.all([B(x, y, z, s, s * 0.6, c, s * 0.7), B(x, y + s * 0.6, z, s * 0.7, s * 0.35, c, s * 0.5)]); } }
    for (const e of K.faces(2, 2).slice(0, 14)) { if (K.left < 3) break; const u = m.num(e.lo + 0.4, e.hi - 0.8), y = e.b.y + m.num(-0.9, 0.7) * e.b.h[1]; for (let q = m.int(2, 4); q--;) { const s = m.num(0.4, 1.1), a = u + m.num(-1.8, 1.8); if (a > e.lo && a + s < e.hi) K.on(e, a, y + m.num(-0.8, 0.8), a + s, y + 0.8 + s, 0, s * 0.6, m.pick(cols)); } }
  });

  // ---------- light ----------
  M('Edge lanterns', ['lights', 'temple', 'city'], 0.4, 90, (m, K) => {
    const kind = m.int(0, 3), h = m.num(1.4, 3.2), post = m.pick(['dark', 'wood', 'trim', 'stone']), k = m.num(0.9, 1.5);
    const one = (x, y, z) => kind === 0 ? K.all([B(x, y, z, 0.15 * k, h, post), B(x, y + h, z, 0.38 * k, 0.75 * k, 'glow'), B(x, y + h + 0.75 * k, z, 0.52 * k, 0.18, post)]) : kind === 1 ? K.all([B(x, y, z, 0.6 * k, 0.45 * k, post), B(x, y + 0.45 * k, z, 0.4 * k, 0.7 * k, 'glow'), B(x, y + 1.15 * k, z, 0.7 * k, 0.3 * k, post), B(x, y + 1.45 * k, z, 0.35 * k, 0.35 * k, post)]) : K.put(B(x, y, z, 0.5 * k, 0.12, 'glow'));
    const hang = (x, y, z) => { const s = m.num(1.2, 5); return K.all([B(x, y - s, z, 0.08, s, 'dark'), B(x, y - s - 1.1 * k, z, 0.5 * k, 1.1 * k, 'glow'), B(x, y - s - 1.1 * k - 0.25, z, 0.65 * k, 0.25, post), B(x, y - s - 0.02, z, 0.65 * k, 0.2, post)]); };
    if (kind === 3) { for (const p of K.unders(1, 7)) { if (K.left < 5) break; hang(p.x, p.y, p.z); } return; }
    for (const b of K.tops(1.2).slice(0, 14)) for (let q = 0; q < 4; q++) if (b.h[0] * b.h[2] > 50 || m.chance(0.5)) one(b.x + (q & 1 ? 1 : -1) * (b.h[0] - 0.8 * k), K.top(b), b.z + (q & 2 ? 1 : -1) * (b.h[2] - 0.8 * k));
    for (const p of K.spots(12, 4)) { const [x, z] = K.at(p, 0.8 * k); one(x, p.y, z); }
  });
  M('Candles', ['candle', 'temple'], 0.12, 95, (m, K) => {
    const tall = m.num(0.8, 2.2);
    for (const p of K.spots(12, 2)) { if (K.left < 10) break; for (let q = m.int(3, 7); q--;) { const [x, z] = K.at(p, m.num(0.5, 2.4), m.num(-1.8, 1.8)), h = tall * m.num(0.4, 1.5), w = m.pick([0.22, 0.3, 0.42]); if (inside(p.b, x, z, w)) K.all([B(x, p.y, z, w, h, 'white'), B(x, p.y + h, z, w * 0.5, 0.5, 'glow')]); } }
  });
  M('Motes', ['magic', 'lights'], 0.25, 80, (m, K) => {
    const mat = m.pick(['glow', 'glow', 'accent', 'white']), kind = m.int(0, 3), big = m.num(0.5, 1.2);
    for (const b of K.peaks(9, 1).sort(() => m.r() - 0.5).slice(0, 4)) { const y = K.top(b), n = m.int(11, 20), r = m.num(3, 10), h = m.num(8, 28), a = m.r() * 6.3, turns = m.num(1, 3); for (let q = 0; q < n; q++) { const t = q / n, w = big * m.num(0.3, 0.7), [x, u, z] = kind === 0 ? [Math.cos(a + t * 6.283 * turns) * r, 2 + t * h, Math.sin(a + t * 6.283 * turns) * r] : kind === 1 ? [Math.cos(a + t * 6.283) * r, 5 + Math.sin(t * 12.57) * 1.2, Math.sin(a + t * 6.283) * r] : kind === 2 ? [m.num(-1, 1) * r, m.num(2, h), m.num(-1, 1) * r] : [Math.cos(a + t * 6.283 * turns) * r * (1 - t), 3 + t * h, Math.sin(a + t * 6.283 * turns) * r * (1 - t)]; K.put(B(b.x + x, y + u, b.z + z, w, w * 2, mat)); } }
  });
  M('Halos', ['magic', 'temple'], 0.12, 60, (m, K) => { // stepped rings floating over the summits
    const mat = m.pick(['white', 'accent', 'alt']), rings = m.int(1, 3), t = m.num(0.6, 1.4);
    for (const b of K.peaks(9, 1.5).filter(() => m.chance(0.6)).slice(0, 3)) { let y = K.top(b) + m.num(7, 13), r = m.num(6, 13); for (let q = 0; q < rings; q++) { const k = r * 0.5, d = r * 0.78, F = (a, c, e, f) => [b.x + a, y, b.z + c, b.x + e, y + t, b.z + f, mat]; K.all([F(-k, r - t, k, r), F(-k, -r, k, -r + t), F(r - t, -k, r, k), F(-r, -k, -r + t, k), F(k, d - t, d, d), F(-d, d - t, -k, d), F(k, -d, d, -d + t), F(-d, -d, -k, -d + t)]); y += m.num(3, 6); r *= m.pick([0.65, 0.8, 1.2]); } }
  });
  M('Neon edges', ['neon', 'tech'], 0.1, 90, (m, K) => { // lit outlines
    const mat = m.pick(['glow', 'glow', 'accent']), up = m.chance(0.5), low = m.chance(0.35), two = m.chance(0.3), h = m.num(0.3, 0.6);
    for (const b of K.order(K.flat.filter(b => b.h[0] * b.h[2] > 4), b => b.h[0] + b.h[1] + b.h[2])) { if (K.left < 8) break; const y = K.top(b); for (let q = 0; q < 4; q++) { const e = K.edge(b, q); K.on(e, e.lo, y - 0.15 - h, e.hi, y - 0.15, 0, 0.15, mat); if (two && b.h[1] > 1.8) K.on(e, e.lo, y - 1 - 2 * h, e.hi, y - 1 - h, 0, 0.15, mat); if (low && b.h[1] > 3) K.on(e, e.lo, y - b.h[1] * 2 + 0.2, e.hi, y - b.h[1] * 2 + 0.2 + h, 0, 0.15, mat); if (up && b.h[1] > 2.5) K.on(e, e.lo, y - b.h[1] * 2 + 0.3 + h, e.lo + h, y - 0.2 - h, 0, 0.15, mat); } }
  });
  M('Runway lights', ['runway', 'tech', 'flow'], 0.3, 95, (m, K) => {
    const kind = m.int(0, 2), gap = m.num(3.5, 8), mat = m.pick(['glow', 'white', 'glow']), sl = m.mat.slide[0]; let run = 0;
    for (const b of K.shuf(K.slopes.slice())) { if (b.kind || b.col !== sl) continue; const s = b.step, len = s.u1 - s.u0, k = (s.y1 - s.y0) / len; for (let u = s.u0 + gap * 0.4; u < s.u1; u += gap) { const y = s.y0 + k * (u - s.u0); run++; for (const d of [-1, 1]) { if (kind === 2 && (run & 1) === (d > 0 ? 1 : 0)) continue; const v = s.w + d * (s.wide / 2 + 0.05), v1 = v + d * 0.6, a = Math.min(v, v1), c = Math.max(v, v1), h = kind === 1 ? 1.8 : 0.4; const Q = (y0, y1, t, i = 0) => s.ax ? [a + i, y0, u - 0.35 + i, c - i, y1, u + 0.35 - i, t] : [u - 0.35 + i, y0, a + i, u + 0.35 - i, y1, c - i, t]; if (K.left < 2) return; if (kind === 1) K.all([Q(y - 0.7, y + h, 'trim', 0.15), Q(y + h, y + h + 0.6, mat)], { slope: true }); else K.put(Q(y - 0.7, y + h, mat), { slope: true }); } } }
  });
  M('Slide gates', ['runway', 'flow', 'temple'], 0.28, 80, (m, K) => { // arches to shoot through
    const sl = m.mat.slide[0], kind = m.int(0, 3), a = m.pick(['accent', 'trim', 'alt', 'white']), lit = m.chance(0.5), every = m.int(3, 6); let n = m.int(0, 3);
    for (const b of K.slopes) { const s = b.step; if (b.kind || b.col !== sl || s.u1 - s.u0 < 2 || n++ % every) continue; const u = (s.u0 + s.u1) / 2, y = (s.y0 + s.y1) / 2, W = s.wide / 2 + 0.8, H = m.num(6, 8.5), t = 0.5, Q = (v0, y0, v1, y1, mat, d = t) => s.ax ? [s.w + v0, y + y0, u - d, s.w + v1, y + y1, u + d, mat] : [u - d, y + y0, s.w + v0, u + d, y + y1, s.w + v1, mat];
      const l = kind === 3 ? [Q(-W, 5, -W + 1, H, a), Q(W - 1, 5, W, H, a), Q(-W * 0.6, H + 1, W * 0.6, H + 1.8, a), Q(-W, H, -W * 0.6 + 0.4, H + 1, a), Q(W * 0.6 - 0.4, H, W, H + 1, a)] : [Q(-W - 1, -3, -W, H, a), Q(W, -3, W + 1, H, a)];
      if (kind === 0) l.push(Q(-W - 1, H, W + 1, H + 1, a)); if (kind === 1) l.push(Q(-W - 2.2, H, W + 2.2, H + 1, a, 0.8), Q(-W, H - 2, W, H - 1.3, a, 0.3)); if (kind === 2) l.push(Q(-W, H, -W * 0.5, H + 1, a), Q(W * 0.5, H, W, H + 1, a), Q(-W * 0.5, H + 1, W * 0.5, H + 2, a)); if (lit && kind < 3) l.push(Q(-1.2, H - 0.8 - (kind === 1 ? 2 : 0), 1.2, H - (kind === 1 ? 2 : 0) - 0.05, 'glow', 0.35)); K.all(l, { slope: true }); }
  });

  // ---------- town ----------
  M('Window lights', ['lights', 'city'], 0.35, 100, (m, K) => {
    const kind = m.int(0, 3), lit = m.num(0.35, 0.85), sx = m.num(2.2, 4), sy = m.num(3, 5), frame = m.chance(0.4);
    for (const e of K.faces(3, 5)) { if (K.left < 10) break; const y0 = e.b.y - e.b.h[1], y1 = K.top(e.b), W = e.hi - e.lo, nx = Math.max(1, Math.min(5, (W - 1) / sx | 0)), ny = Math.max(1, Math.min(7, (y1 - y0 - 2) / sy | 0)), gx = W / nx;
      for (let r = 0; r < ny; r++) { const y = y1 - 1.4 - r * sy; if (kind === 2) { if (m.chance(lit)) K.on(e, e.lo + 0.8, y - 1.2, e.hi - 0.8, y, 0, 0.08, 'glow'); continue; } for (let c = 0; c < nx; c++) { if (kind === 3 && (r + c) & 1) continue; if (kind !== 1 && !m.chance(lit)) continue; const u = e.lo + gx * (c + 0.5), w = kind === 1 ? 0.45 : 0.85, h = kind === 1 ? sy * 0.75 : 1.8; if (K.on(e, u - w, y - h, u + w, y, 0, 0.08, m.chance(0.85) ? 'glow' : 'dark') && frame && kind !== 1) K.on(e, u - w - 0.3, y - h - 0.3, u + w + 0.3, y - h, 0, 0.5, 'trim'); } } }
  });
  M('Cornices', ['civic', 'city', 'temple'], 0.35, 90, (m, K) => {
    const mat = m.pick(['trim', 'white', 'stone', 'accent']), dent = m.chance(0.45), two = m.chance(0.45), h = m.pick([0.5, 0.8, 1.2]), d = m.pick([0.35, 0.6]);
    for (const b of K.order(K.flat.filter(b => b.h[1] > 0.45 && Math.min(b.h[0], b.h[2]) > 1.5), b => b.h[0] + b.h[2] + b.h[1])) { if (K.left < 8) break; const y = K.top(b), thin = b.h[1] < h; for (let q = 0; q < 4; q++) { const e = K.edge(b, q), o = q < 2 ? d : 0, k = thin ? 0.7 : h, a = K.on(e, e.lo - o, y - k - 0.1, e.hi + o, y - 0.1, 0, d, mat); if (a && two && !thin) K.on(e, e.lo - o * 0.5, y - h * 1.8 - 0.1, e.hi + o * 0.5, y - h - 0.1, 0, d * 0.5, mat); if (a && dent && !two && !thin && K.left > 20) for (let u = e.lo + 0.7, s = Math.max(2.2, (e.hi - e.lo) / 8); u < e.hi - 1; u += s) K.on(e, u, y - h - 1, u + 0.9, y - h - 0.1, 0, d * 0.7, mat); } }
  });
  M('Corner posts', ['civic', 'temple', 'city'], 0.3, 85, (m, K) => {
    const mat = m.pick(['trim', 'white', 'accent', 'dark', 'wood']), kind = m.int(0, 2), r = m.pick([0.7, 1, 1.4]);
    for (const b of K.order(K.flat.filter(b => b.h[1] > 1.4 && Math.min(b.h[0], b.h[2]) > r + 0.6), b => b.h[1] + b.h[0])) { if (K.left < 5) break; const y0 = b.y - b.h[1], y1 = K.top(b); for (let q = 0; q < 4; q++) { const x = b.x + (q & 1 ? 1 : -1) * (b.h[0] + 0.2 - r / 2), z = b.z + (q & 2 ? 1 : -1) * (b.h[2] + 0.2 - r / 2), P = (y, u, w) => [x - w / 2, y, z - w / 2, x + w / 2, u, z + w / 2, mat]; if (kind === 0) K.put(P(y0 + 0.1, y1 + 0.1, r), { skip: b }); else if (kind === 1) K.put(P(y0 + 0.1, y1 + r * 1.6, r), { skip: b }); else { const n = Math.min(6, (y1 - y0) / 2.4 | 0); for (let s = 0; s < n; s++) K.put(P(y0 + (y1 - y0) * (s + 0.1) / n, y0 + (y1 - y0) * (s + 0.6) / n, r * (s & 1 ? 1.35 : 1)), { skip: b }); } } }
  });
  M('Colour bands', ['civic', 'rock', 'boost'], 0.25, 80, (m, K) => { // the same stripes at the same heights on everything tall, like old waterlines
    const mats = K.shuf(['accent', 'alt', 'trim', 'white', 'leaf']).slice(0, 2), gap = m.num(7, 14), o = m.r() * gap, h = m.num(0.8, 2.4), two = m.chance(0.5);
    for (const b of K.order(K.flat.filter(b => b.h[1] > 2.5 && Math.min(b.h[0], b.h[2]) > 1), b => b.h[1])) { if (K.left < 8) break; const y0 = b.y - b.h[1], y1 = K.top(b); for (let y = Math.ceil((y0 - o) / gap) * gap + o, n = 0; y + h < y1 - 0.3 && n < 4; y += gap, n++) for (let q = 0; q < 4; q++) { const e = K.edge(b, q), c = q < 2 ? 0.12 : 0; K.on(e, e.lo - c, y, e.hi + c, y + h, 0, 0.12, mats[0]); if (two) K.on(e, e.lo - c, y - h * 0.6, e.hi + c, y - h * 0.3, 0, 0.12, mats[1]); } }
  });
  M('Low rails', ['civic', 'city', 'rest'], 0.3, 95, (m, K) => {
    const mat = m.pick(['white', 'trim', 'wood', 'accent']), h = m.num(0.8, 1.2), two = m.chance(0.5), t = m.pick([0.2, 0.35]);
    for (const p of K.spots(16, 4)) { if (K.left < 9) break; const { e, y } = p, [a, d] = K.reach(p, m.num(6, 16)), n = Math.max(1, Math.round((d - a) / 3.2)); if (!K.on(e, a, y + h, d, y + h + t, -0.3 - t, -0.3, mat)) continue; if (two) K.on(e, a, y + h * 0.45, d, y + h * 0.45 + t * 0.6, -0.25 - t, -0.35, mat); for (let c = 0; c <= n; c++) { const v = a + (d - a - t) * c / n; K.on(e, v, y, v + t, y + h, -0.31 - t, -0.29, mat); } }
  });
  M('Awnings', ['city', 'festive', 'toy'], 0.25, 90, (m, K) => {
    const cols = [m.pick(['accent', 'alt', 'leaf']), 'white'], st = m.chance(0.7);
    for (const e of K.faces(3, 5)) { if (K.left < 14) break; const y = e.b.y - e.b.h[1] + m.num(4, 6), l = Math.min(e.hi - e.lo - 0.4, m.num(4, 9)), u = m.num(e.lo + 0.2, e.hi - l - 0.2), n = Math.max(3, Math.round(l / 1.2)); if (y + 0.8 > K.top(e.b)) continue; if (!K.fits(K.rel(e, u, y - 1, u + l, y + 0.5, 0, 2.7, 'white')) || K.hits(K.solid, ...K.rel(e, u, y - 3, u + l, y - 1, 0.1, 2.7))) continue;
      if (!st) { for (let c = 0; c < 3; c++) K.on(e, u, y - c * 0.35, u + l, y + 0.35 - c * 0.35, c * 0.85, 0.9 + c * 0.9, cols[c & 1]); continue; }
      for (let c = 0; c < n; c++) { const a = u + l * c / n, d = u + l * (c + 1) / n, t = cols[c & 1]; K.on(e, a, y - 0.05, d, y + 0.35, 0, 1.3, t); K.on(e, a, y - 0.75, d, y - 0.05, 1.25, 2.5, t); } }
  });
  M('Washing lines', ['city', 'festive', 'rest'], 0.25, 95, (m, K) => {
    let n = 0; const cols = ['white', 'accent', 'alt', 'leaf', 'white'];
    for (const s of K.spans(5, 30, 0.3)) { if (K.left < 16 || n > 5) break; const d = Math.max(s.ya, s.yb) + m.num(3.2, 4.4), k = Math.max(3, Math.round((s.u1 - s.u0) / 2.6)), post = q => K.along(s, q ? s.u1 : s.u0 - 0.35, q ? s.yb : s.ya, s.w - 0.17, q ? s.u1 + 0.35 : s.u0, d + 0.4, s.w + 0.17, 'wood'); if (!K.fits(post(0)) || !K.fits(post(1))) continue;
      if (K.rope(s, d, d, m.num(0.3, 1), k, 0.16, 'dark', (u, y) => m.chance(0.78) ? [K.along(s, u - m.num(0.5, 1.1), y - m.num(1.2, 2.8), s.w - 0.08, u + 1, y, s.w + 0.08, m.pick(cols))] : [])) { n++; K.put(post(0)); K.put(post(1)); } }
  });
  M('Street signs', ['city', 'neon', 'glyph'], 0.25, 95, (m, K) => { // boards on brackets, each with its own mark
    const lit = m.chance(0.6), wide = m.pick([3, 5]), px = m.pick([0.6, 0.8]);
    for (const e of K.faces(1.5, 6)) { if (K.left < 18) break; const h = m.pick([5, 7]), y = Math.min(K.top(e.b) - 1, e.b.y - e.b.h[1] + m.num(5, 14) + h * px), u = m.num(e.lo + 0.4, e.hi - 0.4), w = wide * px, d0 = 0.8, l = [K.rel(e, u - 0.15, y + 0.1, u + 0.15, y + 0.4, 0, d0 + w * 0.6, 'dark'), K.rel(e, u - 0.2, y - h * px - 0.4, u + 0.2, y, d0 - 0.2, d0 + w + 0.2, lit ? 'dark' : 'white')]; if (!K.all(l)) continue;
      for (const [a, c, r] of pixels(m, wide, h, () => 0.55)) { const q = K.rel(e, u - 0.27, y - (r + 1) * px - 0.2, u + 0.27, y - r * px - 0.2, d0 + a * px, d0 + c * px, lit ? 'glow' : 'accent'); if (K.left > 0) K.raw(q); } }
  });
  M('Banners', ['temple', 'festive', 'civic'], 0.3, 95, (m, K) => {
    const col = m.pick(['accent', 'alt', 'accent', 'white']), ink = col === 'white' ? 'accent' : m.pick(['white', 'glow', 'dark']), W0 = m.num(2, 4.5), tail = m.int(0, 2), g = pixels(m, 5, 5, (x, y) => x === 2 || y === 2 ? 0.75 : 0.4, m.chance(0.5));
    for (const e of K.faces(2.5, 6)) { if (K.left < 18) break; const W = Math.min(W0, (e.hi - e.lo) * 0.7), y1 = K.top(e.b) - m.num(0.6, 2), L = Math.min(m.num(7, 22), y1 - (e.b.y - e.b.h[1]) - 1.5); if (L < 4) continue; const n = Math.min(3, Math.max(1, (e.hi - e.lo) / (W * 2) | 0)), gap = (e.hi - e.lo) / n;
      for (let c = 0; c < n; c++) { const u = e.lo + gap * (c + 0.5) - W / 2, l = [K.rel(e, u - 0.3, y1, u + W + 0.3, y1 + 0.4, 0, 0.45, 'trim'), K.rel(e, u, y1 - L, u + W, y1, 0.02, 0.17, col)]; if (tail === 1) l.push(K.rel(e, u, y1 - L - 1.2, u + W * 0.35, y1 - L, 0.02, 0.17, col), K.rel(e, u + W * 0.65, y1 - L - 1.2, u + W, y1 - L, 0.02, 0.17, col)); if (tail === 2) l.push(K.rel(e, u + W * 0.25, y1 - L - 1, u + W * 0.75, y1 - L, 0.02, 0.17, col)); if (!K.all(l) || K.left < 14) continue; const p = W * 0.16, y = y1 - Math.min(L * 0.25, 3); for (const [a, d, r] of g) K.on(e, u + W * 0.1 + a * p, y - (r + 1) * p, u + W * 0.1 + d * p, y - r * p, 0.17, 0.25, ink); } }
  });
  M('Glyphs', ['glyph', 'temple', 'ruin'], 0.3, 95, (m, K) => { // big mirrored signs on big faces, no two alike
    const mat = m.pick(['accent', 'glow', 'alt', 'white', 'trim']), n = m.pick([5, 7, 7, 9]), h = m.pick([5, 7, 9]), p = m.num(0.38, 0.62), same = m.chance(0.35) ? pixels(m, n, h, () => p) : null;
    for (const e of K.faces(4, 4)) { if (K.left < 18) break; const W = e.hi - e.lo, H = e.b.h[1] * 2, px = Math.min(3, (W - 0.6) / n, (H - 0.6) / h); if (px < 0.45) continue; const u = (e.lo + e.hi) / 2 - n * px / 2, y = m.chance(0.5) ? e.b.y + h * px / 2 : K.top(e.b) - 0.4; for (const [a, d, r] of same || pixels(m, n, h, () => p)) K.on(e, u + a * px, y - (r + 1) * px, u + d * px, y - r * px, 0, 0.14, mat); }
  });
  M('Graffiti', ['city', 'toy', 'glyph'], 0.22, 95, (m, K) => {
    const cols = K.shuf(['accent', 'alt', 'leaf', 'glow']), back = m.pick(['white', 'dark', null]), big = m.num(0.7, 1.3);
    for (const e of K.faces(6, 4)) { if (K.left < 24) break; const n = m.int(2, 4), px = Math.min(big, (e.hi - e.lo - 1) / (n * 4), e.b.h[1] * 2 / 7), w = n * 4 * px, u = m.num(e.lo + 0.4, e.hi - w - 0.4), y = Math.min(K.top(e.b) - px * 0.7, e.b.y - e.b.h[1] + m.num(5, 9) * Math.max(1, px)); if (px < 0.45) continue; if (back && !K.on(e, u - px * 0.6, y - 5.6 * px, u + w - px * 0.4, y + px * 0.6, 0, 0.08, back)) continue;
      for (let c = 0; c < n; c++) { const col = cols[m.int(0, 2)], o = m.num(-0.4, 0.4) * px; for (const [a, d, r] of pixels(m, 3, 5, (x, yy) => x === 0 ? 0.8 : yy % 2 ? 0.25 : 0.75)) K.on(e, u + (c * 4 + a) * px, y - (r + 1) * px + o, u + (c * 4 + d) * px, y - r * px + o, back ? 0.08 : 0, back ? 0.17 : 0.1, col); }
      for (let q = m.int(0, 3); q--;) { const v = u + m.r() * (w - 0.6); K.on(e, v, y - 5.6 * px - m.num(1, 3), v + 0.3, y - 5.6 * px, 0, 0.08, m.pick(cols)); } }
  });

  // ---------- works ----------
  M('Pipes', ['rust', 'tech'], 0.25, 95, (m, K) => {
    const mats = K.shuf(['trim', 'dark', 'stone', 'accent', 'alt']).slice(0, 2), r0 = m.pick([0.6, 0.9, 1.3]);
    for (const e of K.faces(3, 5)) { if (K.left < 14) break; const r = Math.min(r0, (e.hi - e.lo) / 4), y0 = e.b.y - e.b.h[1], y1 = K.top(e.b), n = m.int(1, 3); let u = m.num(e.lo + 0.4, Math.max(e.lo + 0.5, e.hi - n * r * 2 - 0.4));
      for (let c = 0; c < n; c++, u += r * 2) { if (u + r > e.hi) break; const mat = mats[c % 2], bend = m.chance(0.6) ? y0 + (y1 - y0) * m.num(0.3, 0.8) : y1 + m.num(0.6, 1.6); if (!K.on(e, u, y0 + 0.1, u + r, bend, 0.1, 0.1 + r, mat)) continue; if (bend < y1) { const s = m.pick([-1, 1]), t = s > 0 ? Math.min(e.hi, u + r + m.num(3, 14)) : Math.max(e.lo, u - m.num(3, 14)); K.on(e, s > 0 ? u + r : t, bend - r, s > 0 ? t : u, bend, 0.1, 0.1 + r, mat); }
        for (let y = y0 + m.num(1.5, 4); y < Math.min(bend, y1) - r - 0.6; y += m.num(4, 8)) if (K.left > 0) K.raw(K.rel(e, u - 0.18, y, u + r + 0.18, y + 0.45, 0, 0.3 + r, mats[(c + 1) % 2]), e.b); } }
  });
  M('Patch plates', ['rust', 'ruin', 'tech'], 0.25, 90, (m, K) => {
    const mats = K.shuf(['wood', 'trim', 'stone', 'alt', 'dark']).slice(0, 3), bolt = m.chance(0.5), k = m.num(1, 1.8);
    for (const e of K.faces(2, 2)) { if (K.left < 8) break; const y0 = e.b.y - e.b.h[1], H = e.b.h[1] * 2, W = e.hi - e.lo; for (let q = m.int(1, 5); q--;) { const w = Math.min(W - 0.3, m.num(1.2, 4) * k), h = Math.min(H - 0.3, m.num(1, 3.5) * k), u = m.num(e.lo + 0.1, e.hi - w - 0.1), y = m.num(y0 + 0.1, y0 + H - h - 0.1); if (!K.on(e, u, y, u + w, y + h, 0, 0.12, m.pick(mats))) continue; if (bolt && w > 1.8 && h > 1.4) for (const c of [0, 1]) K.on(e, c ? u + w - 0.55 : u + 0.2, y + h - 0.55, c ? u + w - 0.2 : u + 0.55, y + h - 0.2, 0.12, 0.25, 'dark'); else if (m.chance(0.4)) K.on(e, u + 0.3, y - m.num(0.8, 3), u + 0.8, y, 0, 0.08, 'wood'); } }
  });
  M('Cables', ['rust', 'tech', 'city'], 0.3, 95, (m, K) => {
    let n = 0; const w = m.pick([0.25, 0.4]), sag = m.num(0.06, 0.22), bead = m.chance(0.35) ? m.pick(['glow', 'accent']) : null, high = m.pick([0, 3.5, 5]);
    for (const s of K.spans(7, 60, 0.7)) { if (K.left < 12 || n > 9) break; const d = s.u1 - s.u0, k = Math.min(13, Math.max(6, Math.round(d / 3.5))); if (K.rope(s, s.ya + high - 0.2, s.yb + high - 0.2, d * sag, k, w, 'dark', (u, y, i) => bead && i % 2 ? [K.along(s, u - 0.4, y - 0.8, s.w - 0.4, u + 0.4, y, s.w + 0.4, bead)] : [])) { n++; if (high) { K.put(K.along(s, s.u0 - 0.45, s.ya, s.w - 0.22, s.u0, s.ya + high + 0.3, s.w + 0.22, 'trim')); K.put(K.along(s, s.u1, s.yb, s.w - 0.22, s.u1 + 0.45, s.yb + high + 0.3, s.w + 0.22, 'trim')); } } }
  });
  M('Chains', ['rust', 'candle', 'object'], 0.25, 90, (m, K) => {
    const k = m.num(1, 2.2), end = m.int(0, 3), mat = m.pick(['dark', 'trim', 'stone']);
    for (const p of K.unders(1.5, 12)) { if (K.left < 14) break; const n = m.int(4, 9), l = []; let y = p.y; for (let q = 0; q < n; q++) { const a = q & 1, s = 0.35 * k, t = 0.12 * k; l.push(B(p.x, y - 1.1 * k, p.z, a ? s : t, 1.1 * k, mat, a ? t : s)); y -= 0.95 * k; } y -= 0.15 * k; const s = k; if (end === 0) l.push(B(p.x, y - 2 * s, p.z, s, 2 * s, 'stone')); if (end === 1) l.push(B(p.x, y - 1.2 * s, p.z, 0.7 * s, 1.2 * s - 0.25, 'glow'), B(p.x, y - 0.25, p.z, s, 0.25, mat), B(p.x, y - 1.45 * s, p.z, s, 0.25 * s, mat)); if (end === 2) l.push(B(p.x, y - 2.4 * s, p.z, 0.2 * s, 2.4 * s, mat), B(p.x, y - 2.8 * s, p.z, 1.4 * s, 0.4 * s, mat, 0.3 * s), B(p.x - 1.45 * s, y - 2.4 * s, p.z, 0.25 * s, 0.9 * s, mat), B(p.x + 1.45 * s, y - 2.4 * s, p.z, 0.25 * s, 0.9 * s, mat)); K.all(l); }
  });
  M('Antennae', ['tech', 'city', 'neon'], 0.3, 80, (m, K) => {
    const kind = m.int(0, 2), tip = m.pick(['glow', 'accent']), k = m.num(1, 1.8);
    for (const b of K.peaks(16).filter(() => m.chance(0.7))) { if (K.left < 8) break; const x = b.x + m.num(-0.7, 0.7) * b.h[0], z = b.z + m.num(-0.7, 0.7) * b.h[2], y = K.top(b), h = m.num(6, 14) * k, ax = m.chance(0.5), l = [B(x, y, z, 0.18 * k, h, 'dark'), B(x, y + h, z, 0.4 * k, 0.8 * k, tip)], bar = (v, r) => ax ? B(x, y + v, z, r * k, 0.3, 'trim', 0.2) : B(x, y + v, z, 0.2, 0.3, 'trim', r * k);
      if (kind === 0) for (let q = 0; q < 4; q++) l.push(bar(h * (0.5 + q * 0.13), 2.4 - q * 0.5)); if (kind === 1) l.push(B(x, y + h * 0.6, z, 1.7 * k, 0.4 * k, 'white'), B(x, y + h * 0.6 - 0.4 * k, z, 1.1 * k, 0.4 * k, 'white')); if (kind === 2) l.push(B(x, y, z, 0.65 * k, h * 0.25, 'trim'), B(x, y + h * 0.25, z, 0.42 * k, h * 0.3, 'white')); K.all(l); }
  });
  M('Solar panels', ['tech', 'garden'], 0.2, 90, (m, K) => {
    const tilt = m.chance(0.55), cell = m.num(1.8, 3);
    for (const b of tilt ? [] : K.tops(2.2, 14)) { if (K.left < 14) break; if (!K.bare(b, 2)) continue; const y = K.top(b), nx = Math.min(5, (b.h[0] * 2 - 1) / cell | 0), nz = Math.min(3, (b.h[2] * 2 - 1) / cell | 0), x0 = b.x - nx * cell / 2, z0 = b.z - nz * cell / 2; if (nx * nz < 2) continue; if (K.put([x0 - 0.3, y, z0 - 0.3, x0 + nx * cell + 0.3, y + 0.07, z0 + nz * cell + 0.3, 'white'])) for (let q = 0; q < nx * nz; q++) { const x = x0 + (q % nx) * cell, z = z0 + (q / nx | 0) * cell; K.put([x + 0.15, y + 0.07, z + 0.15, x + cell - 0.15, y + 0.13, z + cell - 0.15, (q + (q / nx | 0)) % 5 ? 'dark' : 'glass']); } }
    if (tilt) for (const p of K.spots(14, 4)) { if (K.left < 8) break; const { e, y } = p, [a, d] = K.reach(p, m.num(4, 9)), s = 0.9; if (e.deep < 5) continue; K.all([0, 1, 2, 3].map(q => K.rel(e, a, y + 0.4 + q * 0.4, d, y + 0.6 + q * 0.4, -4 + q * s, -4 + (q + 1) * s, q === 3 ? 'white' : 'dark')).concat([K.rel(e, a + 0.5, y, a + 0.9, y + 1.6, -0.9, -0.5, 'trim'), K.rel(e, d - 0.9, y, d - 0.5, y + 1.6, -0.9, -0.5, 'trim')])); }
  });
  M('Gears', ['rust', 'toy', 'tech'], 0.2, 85, (m, K) => {
    const mats = [m.pick(['accent', 'trim', 'wood', 'alt']), m.pick(['dark', 'white', 'glow'])];
    for (const e of K.faces(4, 4)) { if (K.left < 14) break; const r = Math.min(6.5, (e.hi - e.lo) / 2 - 0.2, e.b.h[1] - 0.2) * m.num(0.65, 1), u = m.num(e.lo + r, e.hi - r), y = m.num(e.b.y - e.b.h[1] + r, K.top(e.b) - r), k = r * 0.8, G = (x0, v0, x1, v1, d0, d1, t) => K.on(e, u + x0 * r, y + v0 * r, u + x1 * r, y + v1 * r, d0, d1, t); if (r < 1.4) continue;
      if (G(-0.8, -0.58, 0.8, 0.58, 0, 0.25, mats[0])) { for (const s of [-1, 1]) { const v = (a, b) => s > 0 ? [a, b] : [-b, -a], [p, q] = v(0.58, 0.8), [f, g] = v(0.8, 1), [i, j] = v(0.58, 0.74); G(-0.58, p, 0.58, q, 0, 0.25, mats[0]); G(-0.14, f, 0.14, g, 0, 0.25, mats[0]); G(f, -0.14, g, 0.14, 0, 0.25, mats[0]); G(i, 0.58, j, 0.74, 0, 0.25, mats[0]); G(i, -0.74, j, -0.58, 0, 0.25, mats[0]); } G(-0.3, -0.3, 0.3, 0.3, 0.25, 0.5, mats[1]); } }
  });

  // ---------- high days ----------
  M('Bunting', ['festive', 'toy'], 0.3, 100, (m, K) => {
    let n = 0; const cols = K.shuf(['accent', 'alt', 'leaf', 'white', 'glow']).slice(0, m.int(2, 4)), P = m.num(3.5, 6), w = m.num(0.8, 1.3), long = m.num(1.1, 2.1);
    for (const s of K.spans(6, 50, 0.4)) { if (K.left < 18 || n > 6) break; const d = s.u1 - s.u0, k = Math.min(13, Math.max(4, Math.round(d / 3))), post = q => K.along(s, q ? s.u1 : s.u0 - 0.35, q ? s.yb : s.ya, s.w - 0.17, q ? s.u1 + 0.35 : s.u0, (q ? s.yb : s.ya) + P + 0.6, s.w + 0.17, 'white'); if (!K.fits(post(0)) || !K.fits(post(1))) continue; if (K.rope(s, s.ya + P, s.yb + P, d * m.num(0.04, 0.1), k, 0.16, 'white', (u, y, i) => [K.along(s, u - w / 2, y - long * 0.6, s.w - 0.08, u + w / 2, y, s.w + 0.08, cols[i % cols.length]), K.along(s, u - w / 4, y - long, s.w - 0.08, u + w / 4, y - long * 0.6, s.w + 0.08, cols[i % cols.length])])) { n++; K.put(post(0)); K.put(post(1)); } }
  });
  M('Pennants', ['festive', 'tall', 'wind'], 0.3, 85, (m, K) => {
    const s = m.pick([-1, 1]), ax = m.chance(0.5), n = m.int(3, 5), kind = m.int(0, 1), k = m.num(1.2, 2.6);
    for (const b of K.peaks(18, 0.8).filter(() => m.chance(0.75))) { if (K.left < 8) break; const x = b.x + m.num(-0.8, 0.8) * b.h[0], z = b.z + m.num(-0.8, 0.8) * b.h[2], y = K.top(b), h = m.num(4, 7) * Math.sqrt(k) + 2, c = m.pick(['accent', 'alt', 'leaf']), l = [B(x, y, z, 0.18, h, 'white')]; for (let q = 0; q < n; q++) { const a = 0.18 + q * 0.7 * k, d = a + 0.7 * k, H = kind ? 1.5 * k : 1.6 * k * (1 - q / (n + 0.5)), o = [0, -0.2, -0.1, -0.35, -0.25][q] * k, y1 = y + h - 0.2 + o - (1.6 * k - H) / 2, t = kind && q & 1 ? 'white' : c; l.push(ax ? [Math.min(x + s * a, x + s * d), y1 - H, z - 0.09, Math.max(x + s * a, x + s * d), y1, z + 0.09, t] : [x - 0.09, y1 - H, Math.min(z + s * a, z + s * d), x + 0.09, y1, Math.max(z + s * a, z + s * d), t]); } K.all(l); }
  });
  M('Balloons', ['festive', 'toy'], 0.2, 90, (m, K) => {
    const cols = ['accent', 'alt', 'leaf', 'white'], k = m.num(1.2, 2.6), up = m.num(7, 17);
    for (const p of K.spots(14, 2)) { if (K.left < 10) break; const [x0, z0] = K.at(p, 0.7); for (let q = m.int(1, 3); q--;) { const x = x0 + m.num(-1.2, 1.2) * k * (q ? 1 : 0), z = z0 + m.num(-1.2, 1.2) * k * (q ? 1 : 0), y = p.y + up * m.num(0.6, 1.1), c = m.pick(cols), r = 0.8 * k; K.all([B(x0 + q * 0.2, p.y, z0, 0.06, y - p.y, 'white'), B(x, y, z, r * 0.6, r * 0.4, c), B(x, y + r * 0.4, z, r, r * 1.6, c), B(x, y + r * 2, z, r * 0.65, r * 0.4, c)]); } }
  });
  M('Kites', ['wind', 'festive', 'birds'], 0.2, 85, (m, K) => {
    const ax = m.chance(0.5), s = m.pick([-1, 1]), k = m.num(1.3, 2.8), cols = K.shuf(['accent', 'alt', 'leaf', 'white']);
    for (const b of K.peaks(10, 1).filter(() => m.chance(0.7)).slice(0, 5)) { const n = 7, h = m.num(9, 20), far = h * m.num(0.4, 0.8), y = K.top(b), l = [], P = (u, v, w0, h0, d0, t) => ax ? [b.x + u - w0, y + v - h0, b.z - d0, b.x + u + w0, y + v + h0, b.z + d0, t] : [b.x - d0, y + v - h0, b.z + u - w0, b.x + d0, y + v + h0, b.z + u + w0, t]; for (let q = 0; q < n; q++) { const t = (q + 0.5) / n; l.push(P(s * far * t * t, h * t, far / n * t + 0.1, h / n / 2 + 0.02, 0.06, 'white')); } const u = s * (far + 0.5 * k), v = h + k, c = m.pick(cols), d = m.pick(cols); l.push(P(u, v, 1.1 * k, 0.4 * k, 0.12, c), P(u, v + 0.75 * k, 0.55 * k, 0.35 * k, 0.12, c), P(u, v - 0.8 * k, 0.6 * k, 0.4 * k, 0.12, d), P(u, v - 1.5 * k, 0.25 * k, 0.3 * k, 0.12, d)); for (let q = 1; q < 4; q++) l.push(P(u + s * q * 0.7 * k, v - (1.8 + q * 0.6) * k, 0.25 * k, 0.2 * k, 0.1, q & 1 ? c : 'white')); K.all(l); }
  });
  M('Parasols', ['garden', 'festive', 'rest'], 0.2, 80, (m, K) => {
    const cols = [m.pick(['accent', 'alt', 'leaf']), 'white'], h = m.num(3, 4.2), r = m.num(1.8, 3);
    for (const p of K.spots(14, 4)) { if (K.left < 8) break; const [x, z] = K.at(p, r * 0.8 + 0.3), y = p.y; if (K.all([B(x, y, z, 0.14, h, 'wood'), B(x, y + h, z, r, 0.4, cols[0]), B(x, y + h + 0.4, z, r * 0.65, 0.4, cols[1]), B(x, y + h + 0.8, z, r * 0.3, 0.35, cols[0])]) && m.chance(0.6)) K.put(B(x + m.pick([-1, 1]) * r * 0.6, y, z, 0.8, 0.5, 'wood', 0.4)); }
  });
  M('Paint drips', ['sticky', 'toy'], 0.2, 95, (m, K) => { // something thick poured over the edges
    const mats = K.shuf(['accent', 'alt', 'leaf', 'white', 'glow']).slice(0, m.int(1, 2)), long = m.num(1.5, 7), pour = (e, a, d, y, c) => { let u = a; while (u < d - 0.3 && K.left > 0) { const w = Math.min(d - u, m.num(0.8, 2.6)), l = Math.min(e.b.h[1] * 2 - 0.05, long * m.num(0.1, 1) ** 1.6 + 0.3); K.on(e, u, y - l, u + w, y + 0.12, 0, 0.22, c); u += w + (m.chance(0.25) ? m.num(0.4, 1.4) : 0); } };
    for (const b of K.tops(0.9, 6)) { if (K.left < 40) break; if (!K.bare(b)) continue; const c = m.pick(mats); if (K.put(B(b.x, K.top(b), b.z, b.h[0], 0.12, c, b.h[2]))) for (let q = 0; q < 4; q++) { const e = K.edge(b, q); pour(e, e.lo, e.hi, K.top(b), c); } }
    for (const p of K.spots(10, 6)) { if (K.left < 9) break; const [a, d] = K.reach(p, m.num(6, 14)), c = m.pick(mats); if (K.on(p.e, a, p.y, d, p.y + 0.12, -Math.min(m.num(1, 4), p.e.deep * 0.5), 0, c)) pour(p.e, a, d, p.y, c); }
  });
  M('Painted faces', ['toy', 'object', 'magic'], 0.14, 90, (m, K) => { // something is looking at you
    const eye = m.pick(['white', 'white', 'glow']), kind = m.int(0, 3), mouth = m.int(0, 3), lash = m.chance(0.3);
    for (const e of K.faces(3, 3)) { if (K.left < 10) break; if (!m.chance(0.7)) continue; const s = Math.min(e.hi - e.lo, e.b.h[1] * 2, 14) * 0.5, u = (e.lo + e.hi) / 2, y = Math.min(K.top(e.b) - s * 0.9, e.b.y + s * 0.4), F = (x0, v0, x1, v1, d0, d1, t) => K.on(e, u + x0 * s, y + v0 * s, u + x1 * s, y + v1 * s, d0, d1, t), look = m.num(-0.08, 0.08), low = m.num(-0.06, 0.08);
      for (const d of kind === 3 ? [0] : [-1, 1]) { const c = d * 0.45, w = kind === 3 ? 0.32 : 0.22, h = kind === 1 ? 0.12 : kind === 2 ? 0.34 : 0.24; if (!F(c - w, 0, c + w, h * 2, 0, 0.1, eye)) continue; F(c - w * 0.45 + look, h * 0.4 + low, c + w * 0.45 + look, h * 1.4 + low, 0.1, 0.2, 'dark'); if (lash) F(c - w * 1.2, h * 2, c + w * 1.2, h * 2 + 0.1, 0, 0.3, 'trim'); }
      if (mouth === 0) F(-0.3, -0.5, 0.3, -0.38, 0, 0.1, 'dark'); if (mouth === 1) { F(-0.3, -0.55, 0.3, -0.43, 0, 0.1, 'dark'); F(-0.42, -0.43, -0.3, -0.3, 0, 0.1, 'dark'); F(0.3, -0.43, 0.42, -0.3, 0, 0.1, 'dark'); } if (mouth === 2 && F(-0.25, -0.6, 0.25, -0.25, 0, 0.1, 'dark')) F(-0.15, -0.6, 0.15, -0.48, 0.1, 0.18, 'accent'); if (mouth === 3 && F(-0.5, -0.55, 0.5, -0.3, 0, 0.1, 'dark')) for (const q of [-0.4, -0.1, 0.2]) F(q, -0.42, q + 0.2, -0.3, 0.1, 0.18, 'white'); }
  });

  // ---------- old things ----------
  M('Rubble', ['rubble', 'ruin', 'rock'], 0.35, 90, (m, K) => {
    const mats = m.pick([['stone', 'body'], ['body', 'trim'], ['alt', 'stone'], ['stone', 'dark']]), k = m.num(0.9, 1.9);
    for (const p of K.spots(18, 2)) { if (K.left < 6) break; for (let q = m.int(3, 7); q--;) { const s = m.num(0.25, 0.7) * k, [x, z] = K.at(p, m.num(0.5, 3.5), m.num(-3.5, 3.5)), h = s * m.num(0.8, 1.8); if (inside(p.b, x, z, s) && K.put(B(x, p.y, z, s, h, m.pick(mats), s * m.num(0.7, 1))) && s > 0.6 && m.chance(0.5)) K.put(B(x + s * 0.1, p.y + h, z, s * 0.55, s * 0.7, m.pick(mats))); } }
  });
  M('Cairns', ['rubble', 'rest', 'rock'], 0.25, 80, (m, K) => {
    const mat = m.pick(['stone', 'alt', 'white', 'body']), flag = m.chance(0.4), k = m.num(1, 1.9);
    for (const p of K.spots(14, 2)) { if (K.left < 9) break; const [x0, z0] = K.at(p, 1.3 * k); let w = m.num(0.6, 1) * k, y = p.y; if (!inside(p.b, x0, z0, 0.4)) continue; const l = []; for (let q = m.int(3, 7); q--;) { const h = m.num(0.3, 0.7) * k; l.push(B(x0 + m.num(-0.15, 0.15) * k, y, z0 + m.num(-0.15, 0.15) * k, w, h, q & 1 ? mat : 'stone', w * 0.85)); y += h; w *= m.num(0.66, 0.9); } if (flag) l.push(B(x0, y, z0, 0.08, 1.6, 'wood'), [x0 + 0.08, y + 0.8, z0 - 0.06, x0 + 1.2, y + 1.5, z0 + 0.06, 'accent']); K.all(l); }
  });
  M('Crystals', ['crystal', 'magic', 'rock'], 0.18, 90, (m, K) => {
    const mat = m.pick(['glow', 'glass', 'accent', 'glass']), core = mat === 'glass' ? 'white' : 'glass', k = m.num(1.1, 2.6);
    const grow = (b, x, y, z, s, up) => { const l = [], h = m.num(1.6, 4) * s, w = 0.45 * s, Q = (cx, cz, a, r, t) => l.push(B(cx, up > 0 ? y : y - a, cz, r, a, t)); Q(x, z, h, w, mat); l.push(B(x, up > 0 ? y + h : y - h - w, z, w * 0.5, w, core)); let q = m.int(1, 4); for (const [a, c] of K.shuf([[1, 0], [-1, 0], [0, 1], [0, -1]])) { if (!q--) break; const r = w * m.num(0.5, 0.8), cx = x + a * (w + r), cz = z + c * (w + r); if (inside(b, cx, cz, r)) Q(cx, cz, h * m.num(0.25, 0.7), r, mat); } return inside(b, x, z, w) && K.all(l); };
    for (const p of K.spots(10, 2)) { if (K.left < 45) break; const [x, z] = K.at(p, m.num(0.8, 1.8) * k); grow(p.b, x, p.y, z, k * m.num(0.5, 1.1), 1); }
    for (const p of K.unders(1.5, 7)) { if (K.left < 6) break; grow(p.b, p.x, p.y, p.z, k * m.num(0.8, 2.2), -1); }
  });
  M('Birds', ['birds', 'air', 'nature'], 0.3, 90, (m, K) => {
    const mat = m.pick(['white', 'dark', 'accent']), k = m.num(1, 2.2), ax = m.chance(0.5), s = m.pick([-1, 1]);
    const bird = (px, y, pz, f) => { const F = (a0, c0, a1, c1, u, h) => ax ? [px + Math.min(a0 * s, a1 * s), y + u, pz + c0, px + Math.max(a0 * s, a1 * s), y + u + h, pz + c1, mat] : [px + c0, y + u, pz + Math.min(a0 * s, a1 * s), px + c1, y + u + h, pz + Math.max(a0 * s, a1 * s), mat], q = k * 0.4; return [F(-q * 1.3, -q * 0.35, q * 1.3, q * 0.35, 0, q * 0.5), F(-q * 0.4, q * 0.35, q * 0.5, q * 1.7, f * q * 0.4, q * 0.25), F(-q * 0.4, -q * 1.7, q * 0.5, -q * 0.35, f * q * 0.4, q * 0.25), F(-q * 0.6, q * 1.7, q * 0.2, q * 3, f * q * 0.9, q * 0.25), F(-q * 0.6, -q * 3, q * 0.2, -q * 1.7, f * q * 0.9, q * 0.25)]; };
    for (const b of K.peaks(6, 1).slice(0, m.int(1, 2))) { const y = K.top(b) + m.num(7, 16), n = m.int(4, 8), g = m.num(2.2, 3.6) * k * 0.8, ox = b.x + m.num(-8, 8), oz = b.z + m.num(-8, 8), v = m.chance(0.6); for (let q = 0; q < n; q++) { const r = Math.ceil(q / 2) * g, d = q & 1 ? 1 : -1, [a, c, u] = v ? [-r * s, r * d, 0] : [m.num(-9, 9) * k, m.num(-9, 9) * k, m.num(-4, 4)]; K.all(bird(ox + (ax ? a : c), y + u + q * 0.1, oz + (ax ? c : a), m.pick([1, 1.4, -0.5]))); } }
    for (const p of K.spots(16, 1)) { if (K.left < 3) break; const q = 0.3 * k, [x, z] = K.at(p, 0.4); K.all([B(x, p.y, z, q, q, mat, q * 0.6), B(x + s * q * 0.5, p.y + q, z, q * 0.4, q * 0.8, mat)]); }
  });

  // ---------- floors ----------
  M('Floor inlays', ['civic', 'temple', 'boost'], 0.4, 90, (m, K) => {
    const mats = K.shuf(['alt', 'accent', 'trim', 'white', 'body']).slice(0, 2), kind = m.int(0, 5), t = m.pick([0.6, 1, 1.8]);
    for (const b of K.tops(2.2)) { if (K.left < 12) break; const y = K.top(b), [X, , Z] = b.h, F = (x0, z0, x1, z1, c = mats[0]) => K.put([b.x + x0, y, b.z + z0, b.x + x1, y + 0.08, b.z + z1, c]); let r = Math.min(X, Z, 14.5) - 0.7; const ring = (a, c, col) => { F(-a, c - t, a, c, col); F(-a, -c, a, -c + t, col); F(a - t, -c + t, a, c - t, col); F(-a, -c + t, -a + t, c - t, col); };
      if (kind === 0) for (let q = 0; r > t && q < 4; q++, r -= t * m.pick([2, 3])) ring(r, r, mats[q & 1]); // rings
      else if (kind === 1) { ring(X - 0.6, Z - 0.6); if (r > 5) ring(r * 0.45, r * 0.45, mats[1]); } // border
      else if (kind === 2) { F(-r, -t / 2, r, t / 2); F(-t / 2, t / 2, t / 2, r); F(-t / 2, -r, t / 2, -t / 2); for (const q of [-1, 1]) for (const w of [-1, 1]) F(q * r * 0.5 - t, w * r * 0.5 - t, q * r * 0.5 + t, w * r * 0.5 + t, mats[1]); }
      else if (kind === 3) { const g = t * 2.2; let a = -r, c = -r, d = r, f = r; for (let q = 0; q < 9 && d - a > g && f - c > g; q++) { const h = q % 4; if (h === 0) { F(a, c, d, c + t); c += g; } else if (h === 1) { F(d - t, c - g + t, d, f); d -= g; } else if (h === 2) { F(a, f - t, d + g - t, f); f -= g; } else { F(a, c, a + t, f + g - t); a += g; } } } // spiral
      else if (kind === 4) { const x = X > Z, L = (x ? X : Z) - 0.8, w = Math.min(x ? Z : X, 11) - 0.6, s = Math.max(t * 3, L / 7); for (let u = -L; u < L - t; u += s) x ? F(u, -w, u + t, w) : F(-w, u, w, u + t); } // bars
      else for (const [a, c, q] of pixels(m, 7, 7, () => 0.5, true)) { const p = r * 2 / 7; F(-r + a * p, -r + q * p, -r + c * p, -r + (q + 1) * p, mats[q === 3 ? 1 : 0]); } }
  });
  M('Carpets', ['toy', 'temple', 'rest'], 0.3, 100, (m, K) => { // woven patterns, mirrored both ways, never the same weave
    const n = m.pick([7, 9, 11]), base = m.pick(['accent', 'alt', 'trim', 'dark']), ink = m.pick(['white', 'glow', 'leaf', 'accent', 'alt'].filter(c => c !== base));
    for (const b of K.tops(2)) { if (K.left < 22) break; const s = Math.min(b.h[0], b.h[2], 11) * m.num(0.6, 0.95), k = m.num(0.6, 1), f = m.chance(0.5), rx = f ? s : s * k, rz = f ? s * k : s, x = b.x + m.num(-1, 1) * (b.h[0] - rx - 0.3) * 0.7, z = b.z + m.num(-1, 1) * (b.h[2] - rz - 0.3) * 0.7, y = K.top(b), p = rx * 2 / (n + 2), q = rz * 2 / (n + 2); if (!K.put(B(x, y, z, rx, 0.06, base, rz))) continue; for (const [a, d, r] of pixels(m, n, n, (i, j) => (i + j) % 2 ? 0.3 : 0.62, true)) K.put([x - rx + (a + 1) * p, y + 0.06, z - rz + (r + 1) * q, x - rx + (d + 1) * p, y + 0.12, z - rz + (r + 2) * q, ink]); }
  });
  M('Stepping stones', ['garden', 'rest', 'temple'], 0.25, 85, (m, K) => {
    const mat = m.pick(['stone', 'alt', 'trim', 'white']), w = m.num(0.7, 1.5), sq = m.chance(0.5);
    for (const b of K.tops(3).slice(0, 6)) { let x = b.x + m.num(-0.8, 0.8) * b.h[0], z = b.z - b.h[2] + 1.8, a = 1.57 + m.num(-0.6, 0.6); if (m.chance(0.5)) { x = b.x - b.h[0] + 1.8; z = b.z + m.num(-0.8, 0.8) * b.h[2]; a = m.num(-0.6, 0.6); } const y = K.top(b); for (let q = 0; q < 26; q++) { const p = w * m.num(0.7, 1.1); if (!inside(b, x, z, p)) break; K.put(B(x, y, z, p, 0.09, mat, sq ? p : w * m.num(0.6, 1.1))); a += m.num(-0.35, 0.35); x += Math.cos(a) * w * 2.7; z += Math.sin(a) * w * 2.7; } }
  });
}
