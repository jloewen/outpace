// Hand-picked palettes. Each one colours everything in an area of the world: ground, buildings, signals and sky.
// Signals keep their family everywhere (slide = blue, wall = red to pink, launch = yellow, boost = cyan) but take the shade that suits the palette.
const PALETTES = (() => {
  const n = s => s.trim().split(/\s+/).map(h => parseInt(h, 16)), list = [];
  // blocks: top body leaf accent alt stone wood white dark glow glass. sky: above horizon below. signals: slide wall up boost.
  // fade: a second colour some surfaces drift toward with height
  const P = (name, blocks, sky, signals, lamp, clear, fade = {}) => {
    const k = ['top', 'body', 'leaf', 'accent', 'alt', 'stone', 'wood', 'white', 'dark', 'glow', 'glass'], c = {}; n(blocks).forEach((v, q) => c[k[q]] = v);
    n(signals).forEach((v, q) => c[['slide', 'wall', 'up', 'boost'][q]] = v); const f = {}; for (const q in fade) f[q] = parseInt(fade[q], 16); list.push({ name, c, sky: n(sky), lamp, clear, fade: f });
  };
  // The first one is home
  P('Miami',      'f59ccf 6f62f0 45dcd8 ff4f9e b9c0ff 8c80dc 5b43b4 ffeaf8 2c1d5e 7df4ff c8d4ff', '4560e0 ffa0d4 8048c8', '1f62f5 ff5486 ffd23f 22e3f0', 'day', 0.95, { body: 'ff74c4', alt: 'ffb4e0', stone: 'e07ac8' });
  P('Cartridge',  'd3d2ca a3a4aa ef8a2a dd3030 f3f0e4 86888f a83028 ffffff 2a2b34 ffd23a a4c4ea', '5f9ff2 e2eefb a8c2e6', '1f5ae0 e03030 ffcc1c 35c0f0', 'day', 1);
  P('Synthwave',  '4a3692 2f2070 ff2e97 00e0f5 6a48c4 40307e 7a2288 f5dcff 160e3a ff6ad8 5a7cff', '1c1250 ff6a9c 341260', '2a78ff ff3d7c ffd02e 1ff0ff', 'neon', 0.85, { body: '8c2390', stone: 'a03a9c' });
  P('Toybox',     'f5e4be e6503c 38a86c f5a21e fff6de d9b98a b8642e ffffff 3a2a3c ffd84a a8dcf0', '4fb2e6 fdf0cc 8accea', '1e66e6 f0483c ffc81e 2cc8ea', 'day', 1);
  P('Pocket',     'b3c262 7c983c 4c7438 2c5832 ced890 8ca058 40623a e2eab4 18361e eef594 a6bf88', '94b058 dde8a4 6c8e44', '2f5fae d8684c f5cc30 4cc4c0', 'day', 0.9);
  P('Sorbet',     'ffcdb0 ff9a8a 9fe0c0 ff6b7c ffe6cc f2b09c d07a6c fff8f0 6a3a50 ffe08a cdeee6', '7cc4e8 ffe4d0 ffb8b0', '3a7cf0 ff5a70 ffc83a 40d6e0', 'dawn', 0.95, { body: 'ffc48a' });
  P('Porcelain',  'f0f2f6 d6dfec 8fabd0 24407e c4d2e6 b0bdd0 c0963e ffffff 1c2a4e ffdc7c dcecf8', '7aa8dc f6f8fb b4c8e2', '1c50d8 d8505a f0b428 38b8e0', 'day', 1);
  P('Sunbaked',   'e6c48e c4603a 2e8c88 f0a038 f2e0b6 b08858 7a4028 fff2d4 40241a ffc860 8cc8c0', '48aeae fce2ac e0985a', '2468c8 e04c30 ffc02a 34c6c8', 'gold', 0.95);
  P('Amber',      '8a5c1e 5a3812 c07c1c ffae00 a4742c 704a1a 48290c ffdc94 20120a ffc438 b8883c', '1e1208 9a5e16 180e06', '2c6cf0 ff5a3c ffe060 30d0e8', 'neon', 0.8);
  P('Phosphor',   '2f7a54 1c5038 38ac6a 6cffa6 48946a 2a6048 1a4430 d2ffe2 08201a 8cffbc 5cc8a0', '06221a 2c8a60 041610', '2a70ff ff6058 ffe050 40e8f8', 'neon', 0.8);
  P('Noir',       'c6c6ca 74757e 4c4d56 e01e3c e6e6ea 8e8f98 3a3b44 ffffff 1c1c24 ff5068 b8bcc8', '868a94 eceef2 70747e', '2a5ce0 e01e3c ffcc22 34c4ea', 'mist', 0.85);
  P('Lagoon',     '7adcc8 2a9aa4 f0d8a0 ff7c5c b8f0dc 58b0a8 b08850 fdf8e6 104048 fff090 b0ecf0', '1c9cc4 d4f8ea 58c8c4', '1c54d0 ff6c50 ffce38 2ce8f4', 'day', 1, { body: '1c6c94' });
  P('Citrus',     'c8e06a f59a2c 6cb444 ff6428 f6f0b0 d8c050 c06c24 fffce6 3c4418 fff05a d4f0a0', '58bce4 fbf6c4 b4dc84', '2060e0 f04830 ffd81e 2cd0e4', 'day', 1);
  P('Grape Soda', 'a884e0 6c40b0 94dc54 e0ff4c ccb4f4 8460bc 4c2c80 f6eeff 28144c c8ff6a c4b0ff', '5a38b0 e4c0f8 7440b4', '2c5cf4 ff5c84 ffd640 34e4f4', 'odd', 0.9);
  P('Bubblegum',  'ffb0d2 f47cae 8ce8cc ffffff ffd8e8 e898bc c45c90 fff4fa 74285c c0fff0 d8f4ff', '86cef6 ffe4f0 f8b0d4', '2c74f4 f03c6c ffd23c 30d8ec', 'day', 1);
  P('Ember',      '6c5a5c 463a40 b8401e ff6a14 8c7470 58484c 38262a ffd8b4 1e1418 ff9834 a06850', '2c1a22 e8642c 401418', '2f78ff ff4a34 ffd040 38d4ec', 'dusk', 0.85, { body: '8c3424' });
  P('Glacier',    'd4ecfa 8cb8e0 b4a4ec 7468dc f0f8ff a0bcd8 6484b0 ffffff 243c68 c4f8ff e0f8ff', '5c94e0 eaf6ff a4c0ee', '1846c4 f06c90 ffd048 24c8ec', 'day', 1, { body: 'a498e4', stone: 'c0b0e8' });
  P('Matcha',     'b4c890 7c9c68 5c8454 f0a8a4 ece4c8 a0a484 8c6c4c fbf6e6 34442e fff0a4 cce0c0', 'a0ccc0 f8f0d8 c0d0a0', '3468cc e87468 f4c440 48ccd0', 'dawn', 0.95);
  P('Martian',    'e08a5c b04c34 78323c ffd8c0 f0b48c a8604c 6c2c2c fff0e4 34161e 8cf4e4 f0c0b0', 'c07c74 ffd8bc a44c3c', '2c60d8 e8385c ffd23c 3cdce0', 'dawn', 0.85);
  P('Harvest',    'd0a04c 8c3430 74783c e8742a ecd08c a07444 5c3224 fcecc8 2c1a1c ffc04c c8b47c', '6c94b4 fce0a8 c08450', '2858c0 d8402c ffcc34 3cc0cc', 'gold', 0.95);
  P('Cosmic',     '5058a8 343878 24b8a8 f050c0 7c80d0 484c88 503078 e8e8ff 14163c 7cfff0 88a0ff', '10123c 5c54c0 1c1048', '3088ff ff5490 ffe04c 34f0f4', 'neon', 0.85, { body: '6c3c94' });
  P('Mondrian',   'f4f2ea e02c28 f8cc20 24242c ffffff c8c8c4 40404a ffffff 18181e ffe25a d8e4f0', 'a4c8ec fbfaf4 ccd6e0', '1c4cd8 e02c28 f8c414 38bce8', 'day', 1);
  P('Riviera',    'f8eedc e4845c 6ca47c f4bc50 fffaf0 dcc8ac b45c3c ffffff 2c4058 ffe490 a4dcec', '2c90dc e4f6fc 78c4ea', '1c5cdc e8583c ffcc30 24c4e4', 'day', 1);
  P('Cassette',   'd6ccae b0a486 64a45c e8602c eee6ce 948a74 6c4c38 fbf8ec 38322e ffc244 a8c4bc', '88b8b4 f6ecd0 c4b48c', '2c64c4 dc4434 f8c02c 3cb8c4', 'gold', 1);
  P('Midnight',   '3c5a8c 263c68 3c9c94 ffd07a 587cb0 34507c 463458 e4f0ff 101a34 ffe8a0 7ca8e0', '0c1c40 3c6ca8 122450', '3a80ff ff5c74 ffdc48 38ecf4', 'neon', 0.85, { body: '3c3474' });
  P('Terracotta', 'ecd4bc c86c4c 7c9c84 3c7c8c f4e8d8 b48c74 844430 fffaf2 3a2420 ffdc94 b4d4d4', '74acbc fcecdc d49c84', '2460c4 e04440 f8c42c 34c4d4', 'gold', 1);
  P('Orchard',    'a8cc74 c44c44 4c9450 ffb84c e4eebc 94a468 744c30 fffcec 2c3c24 ffe870 c4e4bc', '68b8d8 f4f8d4 a4cc90', '2058d4 e43c4c ffd024 2cd0e8', 'day', 1);
  P('Royal',      '7c5cb4 48307c 3c9c8c f0c040 a488d0 604890 38205c f8f0ff 1c1038 ffe47c b49ce8', '40248c d8a0d4 5c349c', '3070f8 ff5078 ffd834 34e0f4', 'odd', 0.9, { stone: '94487c' });
  P('Mint Chip',  'bcecd4 7ccaae 5c3c34 fc8c9c e4faee 94c4b0 6c4c40 ffffff 34282c fff4b0 d0f4ec', '74ccd8 ecfcf4 a4dcc8', '2064e4 f04c6c ffcc30 20c8e4', 'day', 1);
  P('Flamingo',   'fcc4b4 e8647c 48b0a4 fcd45c ffe8dc d8948c 944460 fffaf4 48203c fff09c b4e8e4', '58bcd0 ffdcd0 f09cac', '2464e0 e8344c ffcc24 20ccdc', 'dawn', 1, { body: 'f49c64' });
  P('Slate',      '8ca4a8 54686c 3c7c6c fc9c3c b4c8c8 6c8084 4c4440 f0f8f8 1c282c ffcc70 9cc4cc', '5c8490 dce8e4 849ca0', '2c64dc ec5040 ffd02c 30d0e8', 'mist', 0.9);
  P('Saffron',    'f8d470 e4842c 8c9c3c c43c5c fcecb4 cca054 8c4828 fffae4 442418 fff4a4 d0dca4', '4ca4c0 fff0b8 e8b060', '1c5cd4 d8344c ffb800 1cc4dc', 'gold', 1);
  // Not part of the mix: near-white everything, so only the signals carry colour
  P('Blank',      'eef0f4 d9dde5 cdd3dd c2c9d5 f8f9fb d0d5de b9c0cd ffffff a3abba ffffff e3e9f1', '86acd8 dfe8f2 aebfd4', '1f62f5 ff4f6e ffb800 00c4dc', 'plain', 1);
  list.blank = list.pop();
  P('Playhouse',  'fbe9c6 8fd6b0 b9dc7a c79be8 ffb3cf dca974 a86f42 ffffff 5a3d66 fff2b0 c4e8f6', '6cb6ee fff0e0 f0cda8', '1f62f5 f0405a ffc400 18cfe8', 'day', 1); list.play = list.pop();
  // Won in the levels, and never part of the mix
  const N = list.length;
  P('Gilded',     '2a2420 14110f d8a02c ffcc40 3c342c 241e1a 8a6420 fff0c0 0a0808 ffd860 c8a050', '0c0a10 6a4c18 060508', '2c6cf8 ff3c50 ffe23c 28e0f8', 'neon', 0.85, { alt: '5a4424' });
  P('Hologram',   'c8f4ff e8b8ff a0ffe0 ff9ce8 f4e0ff b0c8ff c890f0 ffffff 3a3068 a0fff8 d8ffff', '90b0ff ffd8f8 b8f8f0', '2c70f8 ff5080 ffc820 10c8e8', 'day', 1, { body: '90f0ff', stone: 'ffb0e0', alt: 'c0ffe8' });
  P('Blueprint',  '1c4fa0 123a80 6ca8f0 ffffff 2a62b8 184690 3c78c8 e8f2ff 0a2450 c8e4ff 90c0ff', '0e3474 2a68c0 0a2858', '58acff ff5c78 ffe040 40fff0', 'mist', 0.9);
  P('Inferno',    '4a1c18 2a0e10 ff7a1c ffb830 6a2818 381414 5a2010 ffe0b0 140608 ff9030 ff6040', '200608 c03c10 100304', '3080ff ff2c60 ffe848 30e8ff', 'neon', 0.85, { body: '7a2010' });
  P('Newsprint',  'f4f4f4 101014 8c8c94 303038 d8d8dc 26262c 5c5c64 ffffff 000008 ffffff b0b0b8', 'a0a0a8 f4f4f4 505058', '2468ff ff2848 ffc800 00d0f0', 'mist', 0.9);
  P('Aurora',     '2c5a6c 1a2c50 4cf0a8 b070ff 3a7888 243c60 3a3070 e0fff4 0a1024 7cffd0 80d0ff', '0a1030 2ca888 281450', '3c84ff ff5888 ffe050 40f0ff', 'neon', 0.85, { body: '4c2c80' });
  list.won = list.splice(N); list.get = name => [...list, ...list.won, list.play, list.blank].find(p => p.name === name); return list;
})();
