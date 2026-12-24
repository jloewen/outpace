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
  // Not part of the mix: near-white everything, so only the signals carry colour
  P('Blank',      'eef0f4 d9dde5 cdd3dd c2c9d5 f8f9fb d0d5de b9c0cd ffffff a3abba ffffff e3e9f1', '86acd8 dfe8f2 aebfd4', '1f62f5 ff4f6e ffb800 00c4dc', 'plain', 1);
  list.blank = list.pop();
  P('Playhouse',  'fbe9c6 8fd6b0 b9dc7a c79be8 ffb3cf dca974 a86f42 ffffff 5a3d66 fff2b0 c4e8f6', '6cb6ee fff0e0 f0cda8', '1f62f5 f0405a ffc400 18cfe8', 'day', 1); list.play = list.pop(); return list;
})();
