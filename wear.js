// What the runner can wear: hats, scarves and colours, and the wardrobe page. View draws whatever Wear.boxes() returns.
const Wear = (() => {
  // Hats are recipes. One unit is 5 cm, y 0 is the top of the head, z points forward.
  // o y r h c = something round | b x y z w h d c = a box | m = the same box on both sides. c: 0 and 1 are the player's two colours, the rest are fixed
  const FIXED = [0, 0, 0x262d4a, 0xffffff, 0xffc62b, 0x3fae5a, 0xe0483c, 0xff9ab8, 0x8a5a34, 0x9aa3b8];
  const HATS = `none|No hat|
cap|Cap|o -2.5 5.9 3 0;b 0 -2.5 7 8 1 5 1;b 0 .5 0 2 .8 2 1
back|Backwards cap|o -2.5 5.9 3 0;b 0 -2.5 -7 8 1 5 1;b 0 .5 0 2 .8 2 1
beanie|Beanie|o -3 6.2 2.2 1;o -.8 5.6 2.2 0;o 1.4 3.8 1.2 0
bobble|Bobble hat|o -3 6.2 2.2 1;o -.8 5.6 2.4 0;o 1.6 3.6 1.2 0;o 2.8 2.2 3 1
top|Top hat|o -1.6 8.4 .9 0;o -.7 5.2 8 0;o -.7 5.4 1.8 1
bowler|Bowler|o -1.6 7.8 .9 0;o -.7 5.4 3 0;o 2.3 4 1.2 0;o -.7 5.6 1.2 1
cowboy|Cowboy hat|o -1.6 6.5 1 0;m 7.5 -1 0 3.4 1 11 0;m 9.4 0 0 1 1.6 8 0;b 0 -1.6 0 8 1 19 0;b 0 -.6 0 7 4.4 9 0;b 0 -.6 0 7.4 1.2 9.4 1
sombrero|Sombrero|o -1.6 12.5 .9 0;o -.8 13 1.2 1;o -.7 4.8 4 0;o 3.3 3 2 0;o -.4 5 1 1
straw|Straw hat|o -1.6 9.6 .8 0;o -.8 5.4 3 0;o -.8 5.6 1.3 1
crown|Crown|o -1.4 5.8 2.4 0;m 4.6 1 4.6 1.8 2.6 1.8 0;m 4.6 1 -4.6 1.8 2.6 1.8 0;m 6 1 0 1 2.2 2 0;b 0 1 5.6 2 3 1 0;b 0 1 -5.6 2 3 1 0;b 0 -.8 6 1.4 1.4 .8 1;m 3.4 -.8 -5.9 1.2 1.2 .8 1
tiara|Tiara|b 0 -1.6 5 10 1 1.4 0;b 0 -.6 5.2 5 1.4 1 0;b 0 .8 5.2 2 1.8 1 0;b 0 -.6 5.8 1.2 1.2 .6 1
party|Party hat|o -.8 4.4 1.6 0;o .8 3.6 1.6 1;o 2.4 2.8 1.6 0;o 4 2 1.6 1;o 5.6 1.2 1.6 0;o 7.2 1.5 1.6 4
wizard|Wizard hat|o -1.6 9.4 1 0;o -.6 5.2 2.4 0;o -.6 5.4 1.2 1;o 1.8 4 2.6 0;b 0 4.4 -.6 4.6 2.6 4.6 0;b 0 7 -1.8 3 2.4 3 0;b 0 9 -3.4 1.8 1.8 2.4 0;b 0 2 4 1.6 1.6 .8 4
witch|Witch hat|o -1.6 9.8 .9 0;o -.7 5.2 2.2 0;o -.7 5.5 1.4 1;b 0 -.7 5.6 2.4 2 .8 4;o 1.5 3.8 2.4 0;b .7 3.9 0 4 2.4 4 0;b 1.9 6.3 0 2.4 2.6 2.4 0
chef|Chef hat|o -2 5.8 4 0;o 2 7 2.6 0;o 4.6 5.4 1.4 0;o -2 6 .9 1
grad|Graduation cap|o -2 5.6 2.4 0;b 0 .4 0 13 .9 13 0;b 0 1.3 0 1.4 .5 1.4 1;b 5.6 -3.4 5.6 1 4.4 1 1
fez|Fez|o -1.2 5 2.4 0;o 1.2 4.4 2.6 0;b 0 3.8 0 1 .8 1 1;b -3 3.8 -2 5 .5 .7 1;b -5.4 .4 -2 .9 3.8 .9 1
beret|Beret|o -1.8 5.8 1 1;b .8 -.8 0 14 2 12 0;b .8 -.8 0 11 2.6 14 0;b .8 1.8 0 .8 1.4 .8 0
pirate|Pirate hat|o -1.8 5.8 1.4 0;b 0 -1.4 4.8 17 3 2 0;b 0 1.6 4.8 10 2.4 2 0;b 0 -1.4 -4.8 17 3 2 0;b 0 1.6 -4.8 8 1.6 2 0;m 8 -1.4 0 2 2 9 0;b 0 .4 6 2.4 2 .6 1;b 0 -.6 6 1.4 1 .6 1
viking|Viking helmet|o -2 6 1.4 1;o -.6 5.4 2.6 0;o 2 3.4 1.2 0;m 7 -.4 0 2.6 2 2 3;m 8.4 1 0 1.8 3 1.8 3;m 8 4 0 1.2 2 1.2 3
knight|Knight's plume|o -3 6.2 3.4 0;o .4 4.6 1.6 0;b 0 -4 6.2 9 1 .8 9;b 0 1.6 -1 1.4 3 8 1;b 0 0 -6 1.4 3.4 3.4 1;b 0 -3 -7.6 1.4 4 2 1
hard|Hard hat|o -2 7 1 0;o -1 5.8 2.6 0;o 1.6 4 1.2 0;b 0 -1 0 1.8 4.4 12.4 1
miner|Miner's lamp|o -2 6 3.4 0;o 1.4 4 1 0;b 0 -1 6.4 3 3 1.6 2;b 0 -.5 7.4 2 2 .8 4;b 0 -2 0 12.6 .8 12.6 1
prop|Propeller cap|o -2.2 5.8 1.6 0;o -.6 5.4 1.8 1;o 1.2 3.4 1 0;b 0 -2.2 6.8 7 .9 4 1;b 0 2.2 0 .8 2 .8 2;b 0 4.2 0 14 .6 2 6;b 0 4.3 0 2 .7 9 5
santa|Winter hat|o -2.6 6.4 2.2 1;o -.4 5.2 2.4 0;b 0 2 -1.4 6 2 6.4 0;b 0 2.6 -4.6 3.6 2 4 0;b 0 .4 -6.8 2.6 2.6 2.4 0;b 0 -2 -7.4 3 2.6 3 1
elf|Elf hat|o -2.2 6 1.4 1;o -.8 5.2 2.4 0;o 1.6 4 2 0;o 3.6 2.6 2 0;o 5.6 1.4 2 0;b 0 7.6 0 1.8 1.8 1.8 4;m 6.6 -1.8 0 1.4 1.4 1.4 4
antlers|Antlers|m 3 -1.4 0 1.2 5 1.2 0;m 4.6 2.6 0 3 1.1 1.2 0;m 6 3.4 0 1.1 4 1.2 0;m 3 3.4 0 1.1 3.6 1.2 0;m 7.2 5 0 2 1 1.2 0;b 0 -1.6 1 9 .9 1.2 1
cat|Cat ears|m 3.6 -1.8 0 3.8 2 2 0;m 3.8 .2 0 2.6 1.4 1.8 0;m 4 1.6 0 1.3 1.2 1.6 0;m 3.6 -1 1.1 1.8 2 .4 1
bunny|Bunny ears|m 2.4 -1.4 0 2.6 8.4 1.6 0;m 2.4 -.4 .8 1.3 6.6 .4 1;m 2.4 7 0 1.6 1 1.4 0
bear|Bear ears|m 4.4 -2.4 0 4 3.6 2 0;m 4.4 1.2 0 2.6 .8 1.8 0;m 4.4 -1.6 1.1 2 2 .4 1
fox|Fox ears|m 3.8 -2 0 4.4 2.4 1.8 0;m 4.2 .4 0 3 2 1.6 0;m 4.6 2.4 0 1.6 1.8 1.4 1;m 3.8 -1.2 1 2 2.4 .4 3
mouse|Mouse ears|m 5.6 -1.4 0 6.4 4.4 1.2 0;m 5.6 -2.4 0 4.4 6.4 1.2 0;m 5.6 -1 .7 3.4 3.6 .4 1
unicorn|Unicorn horn|b 0 -1.8 3.4 2.6 2 2.6 0;b 0 .2 3.9 2 2 2 1;b 0 2.2 4.4 1.5 2 1.5 0;b 0 4.2 4.9 1 2 1 1;b 0 -1.2 -2.6 1.6 2.6 6 1;b 0 -4.6 -6.2 1.6 5 1.6 1
horns|Little horns|m 3.4 -1.4 1 2 2 2 0;m 4.2 .4 1 1.6 2 1.6 0;m 4 2.2 1 1 1.6 1 1
halo|Halo|b 0 3.4 4.4 6 .9 1.2 0;b 0 3.4 -4.4 6 .9 1.2 0;m 4.4 3.4 0 1.2 .9 6 0;m 3.4 3.4 3.4 1.6 .9 1.6 0;m 3.4 3.4 -3.4 1.6 .9 1.6 0
antenna|Antennae|m 2.4 -1 0 .7 5 .7 0;m 3 3.8 0 .7 2 .7 0;m 3.2 5.6 0 2 2 2 1;b 0 -1.6 0 8 .8 1.4 0
phones|Headphones|b 0 -.2 0 8 1 2 0;m 5 -1.8 0 1.4 2 2 0;m 6.4 -7.6 0 2 5 4.6 1;m 6 -3 0 1 2 1.6 0
goggles|Goggles|b 0 -3.4 0 12.6 1.4 12.4 0;m 2.6 -4 6.4 4 3 1.4 2;m 2.6 -3.4 7.2 2.8 1.8 .4 1
band|Headband|b 0 -4 0 12.4 1.8 12.4 0;b 0 -4 6.3 3 1.8 .4 1
ninja|Ninja band|b 0 -4 0 12.4 2 12.4 0;b 0 -3.6 6.3 5 1.4 .4 9;b 0 -4 -7 2 2 1.6 0;b 1.4 -6.6 -8.4 1.4 3.4 1 0;b -1.2 -8 -8 1.4 4.6 1 0
mohawk|Mohawk|b 0 -.6 3.4 1.8 3 2.4 0;b 0 -.6 1 1.8 4.4 2.4 1;b 0 -.6 -1.4 1.8 4.8 2.4 0;b 0 -1 -3.8 1.8 4.2 2.4 1;b 0 -3.6 -6 1.8 4.4 2 0
afro|Big hair|o -4 8 5 0;o 1 6.6 2.4 0;o 3.4 4 1.2 0;b 4 2 5 1 3 .8 1
spikes|Spiky hair|b 0 -1.4 4 2.4 3 2 0;m 3.4 -1.6 2.6 2 3.4 2 0;b 0 -.8 0 2.6 4.6 2.6 0;m 4 -2 -1.6 2 3.8 2 0;m 2 -1.4 -4.2 2 3.6 2 0;m 1.6 1.8 1.6 1.2 1.6 1.2 1
tail|Ponytail|o -2.2 5.9 2.6 0;b 0 -3 -6.6 2.4 2.4 2 1;b 0 -6 -8.2 2.6 4.6 2.4 0;b 0 -10 -8.8 2 4.4 1.8 0
flower|Flower|m 1.8 1 0 2 1.4 2 0;b 0 1 1.8 2 1.4 2 0;b 0 1 -1.8 2 1.4 2 0;b 0 1.2 0 1.8 1.8 1.8 1;b 0 -1 0 .8 2.2 .8 5
sprout|Sprout|b 0 -1 0 .9 4 .9 0;m 1.9 2.6 0 3 .8 2 0;m 3.4 3.2 0 1.6 .8 1.4 1
cactus|Cactus|o -.8 3.4 2 1;b 0 1.2 0 3 7 3 0;m 2.6 3.4 0 2.4 1.4 1.6 0;m 3.2 4.6 0 1.4 2.4 1.6 0;b 0 8.2 0 1.6 1.2 1.6 7
shroom|Mushroom|o -2 8.2 3 0;o 1 6.2 2 0;o 3 3.8 1.2 0;m 4.6 0 5.4 2.4 2 1.4 1;m 5 0 -5.2 2 2 1.4 1;b 0 3.4 0 2.4 1.2 2.4 1
cone|Traffic cone|b 0 -1.4 0 12 1.1 12 0;o -.3 4 2.4 0;o 2.1 3.2 2 1;o 4.1 2.4 2 0;o 6.1 1.6 2 1;o 8.1 1 1.4 0
cake|Birthday cake|o -1 6 3 0;o 2 6.2 1.2 1;o 3.2 4 2 0;o 5.2 4.2 .8 1;b 0 6 0 .8 2.6 .8 3;b 0 8.6 0 .8 1.2 .8 4
duck|Duck|b 0 -1 -.4 6 3.4 8 0;b 0 1.2 -4.6 4 1.6 1.6 0;b 0 2.4 2 4 4 4 0;b 0 3.2 4.6 2.6 1.1 1.8 1;m 1.6 4.6 3.6 .8 .8 1 2;m 3.3 .2 -.6 .8 1.8 4.6 1
saucer|Flying saucer|o 1.4 8.6 1.4 0;o 2.8 5.6 1.2 0;o 4 3.4 2 1;o .4 5 1 9;m 6.4 1.2 0 1 1 1 4;b 0 1.2 6.4 1 1 1 4;b 0 1.2 -6.4 1 1 1 4
egg|Fried egg|o -.6 6.6 .9 0;b 3 -.6 3 7 .8 6 0;b -2.6 -2.4 5 5 2 2 0;o .3 2.6 1.6 1
burger|Burger|o -1.6 6.4 1.8 0;o .2 6.8 .8 5;o 1 6.4 1.4 8;o 2.4 6.8 .7 4;o 3.1 6.4 1.8 0;o 4.9 4.6 1 0;m 2 5.4 2 .7 .7 .7 1;b 0 5.7 -1 .7 .7 .7 1
bucket|Bucket|o -3 6 5.4 0;o -3.4 6.6 1 1;o 2.4 5.4 .6 9;b 0 -4 6.6 11 .6 .6 9
box|Cardboard box|b 0 -9 0 14 11 14 0;b 0 2 0 14.2 .4 3 1;m 2.8 -6 7.1 2.6 3 .3 2
pumpkin|Pumpkin|o -1.4 6.8 5 0;o 3.4 5 1.2 0;b 0 4.4 0 1.4 2 1.4 5;m 2.2 1.2 6.8 1.6 1.4 .4 1;b 0 -.6 6.8 5 1 .4 1
cube|Colour cube|b 0 .4 0 7 7 7 2;m 2 .8 3.6 1.8 1.8 .3 0;m 2 3 3.6 1.8 1.8 .3 1;m 2 5.2 3.6 1.8 1.8 .3 4;b 0 .8 3.6 1.8 1.8 .3 5;b 0 3 3.6 1.8 1.8 .3 6;b 0 5.2 3.6 1.8 1.8 .3 0;m 2 .8 -3.6 1.8 1.8 .3 5;m 2 3 -3.6 1.8 1.8 .3 0;m 2 5.2 -3.6 1.8 1.8 .3 6;b 0 .8 -3.6 1.8 1.8 .3 4;b 0 3 -3.6 1.8 1.8 .3 1;b 0 5.2 -3.6 1.8 1.8 .3 5;m 2 7.4 0 1.8 .2 6 0;b 0 7.4 0 1.8 .2 6 1
dish|Satellite dish|b 0 -1 0 1.4 4 1.4 9;b 0 3 -1 10 6 1.2 0;b 0 2 -1 6 8 1.2 0;b 0 5.6 1 .8 .8 3.4 9;b 0 5.2 2.8 1.6 1.6 1 1
candle|Candle|o -1 4.4 1 1;o 0 2.6 5 0;m 2.4 2.4 1 1 2 1 0;b 0 5 0 .6 1.2 .6 2;b 0 6 0 1.6 1.8 1.6 4;b 0 7.8 0 .8 1.2 .8 6
plane|Paper plane|b 0 1.4 0 1 2.4 10 1;m 2 3 -1 3.4 .7 8 0;m 4.6 3.3 -2.6 2.4 .7 5 0
moon|Moon|b 0 1.4 0 6 1.8 2 0;b -2.6 2.6 0 2.6 5 2 0;b 0 6.6 0 6 1.8 2 0;b 2.6 7.4 0 1.6 1.4 2 0;b 2.4 .8 0 2 1.4 2 0;b 2.4 4 0 1.4 1.4 1.4 1`.split('\n').map(l => l.split('|'));
  // Scarf cuts: name, how many tails, segments, thickness, how much each segment widens, space between tails
  const CUTS = [['None', 0, 0, 0, 0, 0], ['Classic', 2, 7, 0.105, -0.006, 0.14], ['Short', 2, 4, 0.11, -0.008, 0.14], ['Long', 2, 11, 0.105, -0.004, 0.14], ['Single', 1, 8, 0.12, -0.005, 0], ['Single, long', 1, 14, 0.115, -0.004, 0], ['Ribbons', 3, 8, 0.075, -0.003, 0.11], ['Streamers', 4, 11, 0.06, -0.002, 0.09], ['Broad', 1, 7, 0.2, 0.002, 0], ['Pennant', 1, 8, 0.24, -0.026, 0], ['Flared', 2, 7, 0.07, 0.014, 0.16], ['Bell', 1, 6, 0.09, 0.034, 0], ['Cape', 3, 8, 0.17, 0.004, 0.16], ['Hero cape', 4, 11, 0.18, 0.003, 0.15], ['Swallowtail', 2, 9, 0.16, -0.012, 0.17], ['Comet', 1, 14, 0.2, -0.013, 0]];
  // Patterns: name, then colour of segment i on tail n (0 or 1, or a mix between, or 'r' for rainbow)
  const PATS = [['Plain', () => 0], ['Stripes', i => i % 2], ['Wide stripes', i => (i >> 1) % 2], ['Checks', (i, n) => (i + n) % 2], ['Tipped', (i, n, N) => i >= N - 2 ? 1 : 0], ['Half and half', (i, n, N) => i >= N / 2 ? 1 : 0], ['Fade', (i, n, N) => i / (N - 1)], ['One of each', (i, n) => n % 2], ['One band', (i, n, N) => i === N - 3 ? 1 : 0], ['Two bands', (i, n, N) => i === N - 2 || i === N - 4 ? 1 : 0], ['Ember', (i, n, N) => (1 - Math.cos(i / (N - 1) * Math.PI * 2)) / 2], ['Rainbow', () => 'r']];
  const SWATCHES = 'Midnight 262d4a,Coal 23232c,Slate 4d5872,Steel 7f8aa6,Silver c9d1dc,White ffffff,Cream fff2d6,Sand e0c08a,Tan c49a6c,Clay a8653f,Cocoa 6b4630,Espresso 3e2a22,Maroon 6d1f2e,Crimson b3243c,Red e23b3b,Coral ff6f57,Salmon ff9a86,Peach ffc4a3,Rust c4532b,Orange ff8a2a,Amber ffa92a,Gold ffc62b,Lemon ffe45c,Butter fff3a8,Olive 7a7a32,Moss 5b7a3a,Leaf 3fae5a,Lime a6e03a,Acid dcff3d,Mint 9be8c0,Jade 1fa07a,Forest 1f5a3c,Pine 143a30,Teal 1f8f96,Turquoise 35d0c8,Cyan 3df0ff,Ice bdf0ff,Sky 7cc4ff,Azure 2f8dff,Blue 2f5bff,Navy 1c2f7a,Indigo 4a35b8,Violet 7a4dff,Purple 9a3de0,Plum 5e2a6e,Lilac c9a8ff,Lavender e4d8ff,Orchid e07be8,Magenta ff3dc8,Hot pink ff5cb0,Pink ff9ad0,Blush ffd3e2,Rose d85a80,Wine 8a2452,Graphite 3a3f4d,Black 101218'.split(',').map(s => { const k = s.lastIndexOf(' '); return [s.slice(0, k), parseInt(s.slice(k + 1), 16)]; });
  const DEF = { hat: 'none', h1: 0xe23b3b, h2: 0xffffff, cut: 1, pat: 0, s1: 0xff6f57, s2: 0xffc62b, body: 0x262d4a, trim: 0xff6f57, eye: 0xffffff };
  const SLOTS = { hats: [['h1', 'Hat colour'], ['h2', 'Hat trim']], scarves: [['s1', 'Scarf colour'], ['s2', 'Second colour']], colours: [['body', 'Body'], ['trim', 'Neck, hands and shoes'], ['eye', 'Eyes']] };
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  // Recipe -> [x, y, z, w, h, d, colour], centre and size in units
  function boxes(id, a, b) {
    const h = HATS.find(q => q[0] === id), out = []; if (!h || !h[2]) return out; const col = c => c === 0 ? a : c === 1 ? b : FIXED[c];
    for (const part of h[2].split(';')) { const [k, ...v] = part.split(' '), n = v.map(Number); if (k === 'o') { const [y, r, t, c] = n; out.push([0, y + t / 2, 0, r * 2, t, r * 1.25, col(c)], [0, y + t / 2, 0, r * 1.25, t, r * 2, col(c)], [0, y + t / 2, 0, r * 1.7, t, r * 1.7, col(c)]); } else for (const s of k === 'm' ? [1, -1] : [1]) out.push([n[0] * s, n[1] + n[4] / 2, n[2], n[3], n[4], n[5], col(n[6])]); }
    return out;
  }
  // A mixed state someone typed in, or an old save: keep only what makes sense
  function clean(w) { const o = { ...DEF, ...(w || {}) }; if (!HATS.some(h => h[0] === o.hat)) o.hat = 'none'; if (!CUTS[o.cut]) o.cut = 1; if (!PATS[o.pat]) o.pat = 0; for (const k of ['h1', 'h2', 's1', 's2', 'body', 'trim', 'eye']) if (!Number.isInteger(o[k]) || o[k] < 0 || o[k] > 0xffffff) o[k] = DEF[k]; return o; }
  const rainbow = i => [0xff4d5e, 0xff9a2a, 0xffe45c, 0x4fd06a, 0x3da0ff, 0x8a5cff, 0xff5cb0][i % 7], blend = (a, b, t) => [16, 8, 0].reduce((s, k) => s | Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t) << k, 0);
  const segment = (w, i, n, N) => { const v = PATS[w.pat][1](i, n, N); return v === 'r' ? rainbow(i) : blend(w.s1, w.s2, v); };

  // ---------- pictures: the same recipes drawn flat, from the front ----------
  function icon(kind, k, w) {
    const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; const g = cv.getContext('2d'), r = (x, y, a, b, c) => { g.fillStyle = hex(c); g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(a)), Math.max(1, Math.round(b))); };
    if (kind === 'hat') {
      const s = 1.25, X = 20, Y = 21, head = [[0, -5.75, 0, 11.5, 6.9, 6.9, w.body], [0, -5.75, 0, 6.9, 11.5, 6.9, w.body], [0, -5.75, 0, 9.7, 9.7, 9.7, w.body], [-2, -5.6, 5.4, 2, 2.6, 2, w.eye], [2, -5.6, 5.4, 2, 2.6, 2, w.eye], [0, -12, 0, 6.8, 2.8, 6.4, w.trim]];
      for (const [x, y, z, a, h, d, c] of [...head, ...boxes(HATS[k][0], w.h1, w.h2)].sort((p, q) => p[2] + p[5] / 2 - q[2] - q[5] / 2)) { r(X + (x - a / 2) * s, Y - (y + h / 2) * s, a * s, h * s, c); if (h > 1.5) r(X + (x - a / 2) * s, Y - (y + h / 2) * s, a * s, 1, blend(c, 0xffffff, 0.3)); }
    } else {
      const v = kind === 'cut' ? { ...w, cut: k } : { ...w, pat: k, cut: w.cut || 1 }, [, T, N, th, grow, gap] = CUTS[v.cut]; r(8, 5, 10, 5, w.trim); if (!T) { r(6, 20, 28, 2, 0x8f9bcb); }
      for (let n = 0; n < T; n++) for (let i = 0; i < N; i++) { const q = Math.max(1.5, (th + grow * i) * 32), L = Math.min(3, 25 / N); r(12 + (n - (T - 1) / 2) * gap * 34 + i * 0.9 * (N > 9 ? 0.8 : 1.2) - q / 2, 10 + i * L, q, Math.max(2, L), segment(v, i, n, N)); }
    }
    return cv.toDataURL();
  }

  // ---------- the page ----------
  function page(el, w0, changed) {
    const shut = (kind, k) => Feats.lock(kind, kind === 'hat' ? HATS[k][0] : k), free = (kind, l) => l.map((_, k) => k).filter(k => !shut(kind, k)); let hint = '';
    let w = clean(w0), tab = 'hats', slot = 'h1'; const pick = l => l[Math.floor(Math.random() * l.length)], colour = () => pick(SWATCHES)[1];
    const tiles = (kind, list, on) => `<div class="wtiles">${list.map((h, k) => { const no = shut(kind, k); return `<button${no ? ' class="shut" title="' + no + '"' : ''} data-${kind}="${k}" aria-pressed="${on(k)}"><img alt="" src="${icon(kind, k, w)}">${kind === 'hat' ? h[1] : h[0]}${no ? '<small>Locked</small>' : ''}</button>`; }).join('')}</div>`;
    const goals = () => `<div class="goals">${Feats.LIST.map(f => `<div class="${Feats.has(f.id) ? 'got' : ''}"><b>${f.name}</b><span>${f.how}</span><em>${Feats.has(f.id) ? 'Done: ' : 'For: '}${Feats.prize(f)}</em></div>`).join('')}</div>`;
    function draw(focus) {
      const top = el.querySelector('.wscroll')?.scrollTop || 0;
      el.innerHTML = `<div class="tabs">${[['hats', 'Hats'], ['scarves', 'Scarves'], ['colours', 'Runner'], ['goals', 'Goals ' + Feats.LIST.filter(f => Feats.has(f.id)).length + '/' + Feats.LIST.length]].map(([k, n]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}<button data-act="mix">Surprise me</button><button data-act="reset">Reset</button></div>
<p class="note" role="status">${hint}</p><div class="wscroll">${tab === 'goals' ? goals() : tab === 'hats' ? tiles('hat', HATS, k => HATS[k][0] === w.hat) : tab === 'scarves' ? '<h3>Cut</h3>' + tiles('cut', CUTS, k => k === w.cut) + '<h3>Pattern</h3>' + tiles('pat', PATS, k => k === w.pat) : '<p class="note">Pick a part, then a colour.</p>'}</div>
${tab === 'goals' ? '' : `<div class="wcol"><div class="tabs">${SLOTS[tab].map(([k, n]) => `<button data-slot="${k}" aria-pressed="${slot === k}"><i style="background:${hex(w[k])}"></i>${n}</button>`).join('')}<label class="any">Any colour<input type="color" value="${hex(w[slot])}"></label></div>
<div class="sw">${SWATCHES.map(([n, c]) => `<button data-c="${c}" title="${n}" aria-label="${n}" aria-pressed="${w[slot] === c}" style="background:${hex(c)}"></button>`).join('')}</div></div>`}`;
      const s = el.querySelector('.wscroll'); if (s) s.scrollTop = top; if (focus) el.querySelector(focus)?.focus({ preventScroll: true });
    }
    const set = (o, focus) => { Object.assign(w, o); changed({ ...w }); draw(focus); };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset; hint = ''; { const k = ['hat', 'cut', 'pat'].find(k => d[k]), no = k && shut(k, +d[k]); if (no) { hint = 'Locked. ' + no + ' to wear this.'; return draw(`[data-${k}="${d[k]}"]`); } }
      if (d.tab) { tab = d.tab; if (SLOTS[tab]) slot = SLOTS[tab][0][0]; draw(`[data-tab=${tab}]`); } else if (d.slot) { slot = d.slot; draw(`[data-slot=${slot}]`); } else if (d.hat) set({ hat: HATS[+d.hat][0] }, `[data-hat="${d.hat}"]`); else if (d.cut) set({ cut: +d.cut }, `[data-cut="${d.cut}"]`); else if (d.pat) set({ pat: +d.pat }, `[data-pat="${d.pat}"]`); else if (d.c) set({ [slot]: +d.c }, `[data-c="${d.c}"]`);
      else if (d.act === 'reset') set({ ...DEF }, '[data-act=reset]'); else if (d.act === 'mix') set({ hat: HATS[pick(free('hat', HATS).slice(1))][0], h1: colour(), h2: colour(), cut: pick(free('cut', CUTS).slice(1)), pat: pick(free('pat', PATS)), s1: colour(), s2: colour(), body: colour(), trim: colour() }, '[data-act=mix]');
    };
    el.oninput = e => { if (e.target.type === 'color') { w[slot] = parseInt(e.target.value.slice(1), 16); changed({ ...w }); } }; el.onchange = e => { if (e.target.type === 'color') draw('input[type=color]'); };
    draw(); return draw;
  }
  return { HATS, CUTS, PATS, SWATCHES, DEF, boxes, clean, segment, icon, page };
})();
