// What the runner can wear: hats, scarves and colours, and the wardrobe page. View draws whatever Wear.boxes() returns.
const Wear = (() => {
  // Hats are recipes. One unit is 5 cm, y 0 is the top of the head, z points forward.
  // o y r h c = something round | b x y z w h d c = a box | m = the same box on both sides. c: 0 and 1 are the player's two colours, the rest are fixed
  const FIXED = [0, 0, 0x262d4a, 0xffffff, 0xffc62b, 0x3fae5a, 0xe0483c, 0xff9ab8, 0x8a5a34, 0x9aa3b8, 0x3df0ff, 0x9a5cff, 0xa6e03a, 0xff8a2a, 0xffd2a8, 0x2f8dff, 0xff3dff, 0x07080e];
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
moon|Moon|b 0 1.4 0 6 1.8 2 0;b -2.6 2.6 0 2.6 5 2 0;b 0 6.6 0 6 1.8 2 0;b 2.6 7.4 0 1.6 1.4 2 0;b 2.4 .8 0 2 1.4 2 0;b 2.4 4 0 1.4 1.4 1.4 1
visor|Sun visor|b 0 -2.5 0 12.4 1.6 12.4 0;b 0 -2.5 7 9 .8 5 1
trilby|Trilby|o -1.6 7.4 .8 0;o -.8 5.2 1.2 1;o .4 5 2.4 0;b 0 2.4 0 2 .8 7 0
deer|Deerstalker|o -2.2 5.9 3.4 0;b 0 -2.4 6.6 6 .8 3 0;b 0 -2.4 -6.6 6 .8 3 0;m 5.6 -2 0 1 4 4 1;b 0 1.2 0 2 1.2 1.4 1
jester|Jester hat|o -2 5.9 2.4 0;m 5.4 .2 0 4 2.4 2.4 0;m 8 -1.6 0 2.4 3 2 1;m 8.4 -3 0 1.6 1.6 1.6 4;b 0 .4 -5 2.4 2.4 4 1;b 0 -1.6 -8 1.8 1.8 1.8 4
turban|Turban|o -3 6.6 2 0;o -1 6.9 1.8 1;o .8 5.8 1.8 0;o 2.6 3.6 1 1;b 0 -1 6.8 1.8 2.4 .8 4
officer|Captain's cap|o -2.2 5.9 1.8 1;o -.4 6.8 1.8 0;b 0 -2.4 6.4 8 .7 3 2;b 0 -1 6.4 1.8 1.8 1 4
sailor|Sailor hat|o -1.8 5.6 2 3;o -.2 4.4 1.6 3;o -1.8 6.2 1 0
laurel|Laurel|m 5.8 -2 0 1 1.6 3 0;m 5 -1.6 3 1.4 1.6 2.4 0;m 5 -1.6 -3 1.4 1.6 2.4 0;m 3 -1.2 5 2.4 1.6 1.2 0;m 3 -1.2 -5 2.4 1.6 1.2 1
quill|Quill band|b 0 -4 0 12.4 1.6 12.4 0;b 3 -3 -6.2 1.6 9 .6 1;b 1 -3 -6.4 1.4 7 .6 0
fin|Shark fin|b 0 -1 -.5 1.4 2.4 7 0;b 0 1.4 -1.4 1.4 2.2 5 0;b 0 3.6 -2.4 1.4 2 3 0;b 0 5.6 -3.2 1.4 1.2 1.6 1
frog|Frog eyes|m 3.4 -1.6 2 3.6 3.6 3.6 0;m 3.4 -.6 3.8 2.4 2.2 .6 3;m 3.4 -.2 4.2 1 1.4 .5 2
snail|Snail|b 0 -.6 1 3.4 1.6 9 0;b 0 1 -.6 2.6 5 5 1;b 0 2 -.6 2.9 3 3 0;m .9 1 5 .6 3 .6 0
octopus|Octopus|o 0 4.6 4 0;o 4 3.2 1 0;m 4.6 -3 2 1.4 3.6 1.4 0;m 4.6 -3 -2 1.4 3.6 1.4 0;b 0 -3 -5.6 1.4 3.6 1.4 0;m 1.6 1.6 4.4 1.2 1.6 .6 3
penguin|Penguin|b 0 -.6 0 5 7 4.4 2;b 0 -.2 2 3.4 4.6 1 3;b 0 4 2.6 1.4 .9 1.4 4;m 1.2 5 2.2 .7 .8 .4 3;m 3 1 0 .8 4 2.4 2
chick|Chick|b 0 -.6 0 4.6 4 4.6 4;b 0 3.2 .8 3 3 3 4;b 0 4.2 2.6 1.2 .8 1 6;m .9 4.8 2.2 .5 .6 .4 2
robot|Robot top|b 0 -2.4 0 11 4 11 9;b 0 1.6 0 1 3 1 9;b 0 4.6 0 2 2 2 6;m 6 -2 0 1.4 2.4 3 0;m 2.4 -1.4 5.6 1.4 1.4 .4 4
lamp|Lampshade|o -3 8 1.6 0;o -1.4 7 1.8 0;o .4 5.8 1.8 0;o 2.2 4.6 1.4 0;o -3.2 8.2 .5 1
tv|Old television|b 0 .2 0 10 7.4 6 8;b -1 1.2 3 6.4 5.2 .6 9;b 3.6 4.4 3.1 1.4 1.4 .6 0;b 3.6 2 3.1 1.4 1.4 .6 1;m 1.6 7.6 0 .5 3.6 .5 9
teapot|Teapot|o -.6 4.6 4 0;o 3.4 3 .8 1;b 0 4.2 0 1.2 1.2 1.2 0;b 5.6 1 0 3.2 1.4 1.4 0;b 7 2 0 1.2 1.8 1.2 0;b -5.6 .4 0 2 .8 1 1;b -6.4 .4 0 .8 3 1 1;b -5.6 3 0 2 .8 1 1
pizza|Pizza|o -.6 7.8 .8 8;o -.4 7.2 .8 4;o .2 6.4 .7 6;m 3 .8 2 1.6 .4 1.6 8;b 0 .8 -3.4 1.6 .4 1.6 8;b 0 .8 .6 1.6 .4 1.6 5
sushi|Sushi|b 0 -.4 0 6 2.4 9 3;b 0 2 0 6.4 1.6 9.6 0;b 0 -.5 0 6.6 4.3 1.6 2
icecream|Ice cream|o -.8 2 1.6 8;o .6 3 1.6 8;o 2 4.4 3 0;o 4.8 3.2 2 1;b 0 6.8 0 1.6 1.4 1.6 6
donut|Doughnut|o -.6 6.4 2.2 8;o 1.2 6.2 .8 0;o 1.9 2 .2 2;m 3 2 3 1 .3 .4 1;m 4 2 -1 .4 .3 1 4
pineapple|Pineapple|o -1 4 6 4;o 1 4.2 .6 8;o 3 4.2 .6 8;b 0 5 0 1.4 5 1.4 5;m 1.6 5 0 1.2 3 1.2 5;b 0 5 1.6 1.2 3 1.2 5;b 0 5 -1.6 1.2 3 1.2 5
carrot|Carrot|o -.8 1.2 2 0;o 1.2 2 2 0;o 3.2 2.8 2 0;b 0 5.2 0 1 3.4 1 5;m 1.2 5.2 0 .8 2.4 .8 5
campfire|Campfire|b 0 -.4 0 9 1.4 1.8 8;b 0 -.4 0 1.8 1.4 9 8;b 0 1 0 4 2.4 4 6;b 0 3.2 0 2.8 2.4 2.8 4;b .4 5.4 0 1.4 1.8 1.4 3
castle|Castle|o -1 5.4 4 0;m 4.4 3 4 1.8 1.8 1.8 0;m 4.4 3 -4 1.8 1.8 1.8 0;b 0 3 5 1.8 1.8 1.6 0;b 0 3 -5 1.8 1.8 1.6 0;b 0 3 0 .6 5 .6 9;b 1.4 6.2 0 2.4 1.6 .4 1
ship|Little ship|b 0 0 0 4 2 10 8;b 0 1.2 5.4 2.6 1.6 2 8;b 0 2 0 .6 7 .6 8;b 0 3.4 .4 5 4 .5 3;b 0 8.6 -.8 .4 1 2 6
rocket|Rocket|o -.4 2.6 6 3;o 5.6 1.8 1.6 6;o 7.2 1 1.2 6;m 3 -.6 0 1.2 2.6 3 0;b 0 -.6 -3 3 2.6 1.2 0;b 0 2.6 2.6 1.8 1.8 .5 1
planet|Ringed planet|o 1 3.6 4.6 0;o 2.8 7.2 .7 1;b 0 -1 0 .6 2 .6 9
storm|Storm cloud|o 2.4 5.4 2 9;b -1.4 4 0 6 2.2 6 9;b 0 .6 0 1 2 1 4;b .8 -.8 0 1 1.8 1 4;m 3 .8 2 .4 1.2 .4 1
arch|Rainbow|m 5.4 -1 0 1.2 4 1.6 6;m 4.2 -1 0 1.2 3.4 1.6 4;m 3 -1 0 1.2 2.8 1.6 5;b 0 4.6 0 8 1.2 1.6 6;b 0 3.4 0 6 1.2 1.6 4;b 0 2.2 0 4.8 1.2 1.6 5;m 4.4 -1.2 0 4 1.6 3 3
gem|Floating gem|o 3 1.4 1.2 0;o 4.2 3 1.2 0;o 5.4 4 1.4 1;o 6.8 3 .8 0
emperor|Emperor's crown|o -1.6 6 1.6 4;m 4.8 0 4.8 1.6 3.6 1.6 4;m 4.8 0 -4.8 1.6 3.6 1.6 4;m 6 0 0 1.4 4.6 1.6 4;b 0 0 6 1.8 5.2 1.4 4;b 0 0 -6 1.8 5.2 1.4 4;o -.2 5 3.6 0;b 0 1.4 6.8 1.2 1.4 .5 1;o 3.4 3 1.4 0;b 0 4.8 0 1.2 2 1.2 4
drake|Dragon horns|m 3.6 -1.6 -1 2 2.4 2.4 0;m 4.8 .6 -2.4 1.8 2.4 2 0;m 5.8 2.6 -4 1.4 2.4 1.6 1;b 0 -1 3 1.2 2 2 1;b 0 -1 0 1.2 2.6 2 1;b 0 -1.4 -3 1.2 2.4 2 1
star|Star|b 0 3.4 0 8 2 1.4 0;b 0 .6 0 2.4 8 1.4 0;m 2 .8 0 2 3 1.4 0;b 0 3 0 3 3 1.8 1
sunny|Little sun|b 0 2 0 5 5 1.6 0;m 4 3.6 0 1.6 1.4 1 1;b 0 .2 0 1.4 1.4 1 1;b 0 7.6 0 1.4 1.4 1 1;m 2.8 1 0 1.2 1.2 1 1;m 2.8 6.6 0 1.2 1.2 1 1
alarm|Alarm clock|b 0 .4 0 7 7 3 0;b 0 1.4 1.5 5 5 .5 3;b 0 3.6 2 .6 2.4 .3 2;b 1 3.6 2 2 .6 .3 6;m 2.6 7.4 0 2.6 1.6 2 1;m 2.4 -.6 0 1 1.2 1 1
goose|Goose|b 0 -.8 -1.6 5 4 8 3;b 0 .4 -6 3 1.6 2.6 3;b 0 2 1.8 2 7 2 3;b 0 8 2.6 3 3 3.6 3;b 0 8.4 5.6 1.8 1.2 2.8 13;m 1.3 9.6 3.4 .7 .8 .8 2;m 2.6 .4 -1.6 .8 2.4 5.4 9
mini|Tiny you|b 0 -.6 0 5 .8 4 0~m .8 .2 0 1 3 1 2;b 0 3 0 2.8 3 1.8 2;m 2 3.4 0 .9 2.4 .9 2;m 2 2.6 0 1 1 1 0;b 0 6 0 3.4 .9 2.2 1;b 0 6.9 0 4.4 4.2 4 2;m .9 8.4 2 .9 1.3 .4 3|hop
load|Loading wheel|b 0 4.4 0 1.4 1.4 1 9~b 0 9.4 0 1.8 2.8 1.2 10;b 0 .8 0 1.8 2.8 1.2 9;b 4.3 5.4 0 2.8 1.8 1.2 3;b -4.3 5.4 0 2.8 1.8 1.2 2;b 3.1 8.4 0 2.2 2.2 1.2 3;b 3.1 2 0 2.2 2.2 1.2 9;b -3.1 2 0 2.2 2.2 1.2 2;b -3.1 8.4 0 2.2 2.2 1.2 2|roll 6.3
fish|Goldfish bowl|o -1 4.6 1 9;o 0 6 5 10;o 5 4.8 .8 3~b 1 2 6.8 3.4 2 .8 13;b -1.4 1.6 6.8 1.6 2.8 .6 13;b 2 3 7.3 .7 .7 .3 2;b -1 1 -6.8 2.6 1.6 .8 4;b 1 .8 -6.8 1.2 2.2 .6 4|spin
error|Missing texture|b -3.4 -5.6 -3.4 6.8 6.8 6.8 16;b 3.4 -5.6 -3.4 6.8 6.8 6.8 2;b -3.4 1.2 -3.4 6.8 6.8 6.8 2;b 3.4 1.2 -3.4 6.8 6.8 6.8 16;b -3.4 -5.6 3.4 6.8 6.8 6.8 2;b 3.4 -5.6 3.4 6.8 6.8 6.8 16;b -3.4 1.2 3.4 6.8 6.8 6.8 16;b 3.4 1.2 3.4 6.8 6.8 6.8 2;b -3.4 -11.6 -3.4 6.8 6 6.8 2;b 3.4 -11.6 -3.4 6.8 6 6.8 16;b -3.4 -11.6 3.4 6.8 6 6.8 16;b 3.4 -11.6 3.4 6.8 6 6.8 2
alien|Alien pilot|o -1 7.4 1.6 9;o .6 5.8 1.2 0;m 6.4 0 0 1.2 1 1.2 4;b 0 0 6.4 1.2 1 1.2 4;b 0 1.8 0 3 3 2 12;b 0 4.6 0 5.4 3.6 4 12;m 1.4 5.4 2 1.6 1.8 .5 2;b 0 4.2 2.4 1 .4 .4 2;m 3 1.8 2 1 1 2.6 12;b 0 8 0 .5 2.4 .5 12;b 0 10.2 0 1.4 1.4 1.4 16
toaster|Toaster|b 0 -.8 0 11 6.6 7 9;b 0 5.8 0 8 .4 1.6 2;b 0 5.8 2.2 8 .4 1.6 2;b 6 2 0 1.2 1 1.6 2;b 0 -1.4 0 11.6 .8 7.6 2;b 3 1 3.6 1.6 1.6 .3 0~m 2 2.6 0 3.2 4.6 1 14;m 2 3 .6 2.4 3.6 .2 4|pop
cursor|Mouse pointer|b -3 3 0 1.8 13 1.4 3;b -1.4 4.8 0 1.8 9.6 1.4 3;b .2 6.4 0 1.8 6.6 1.4 3;b 1.8 6.6 0 1.8 4.8 1.4 3;b 3.4 6.6 0 1.8 3 1.4 3;b .6 3.4 0 2 3.4 1.4 3;b 1.8 1 0 2 3 1.4 3;b -3.9 2.2 0 .8 14.6 1.8 2;b 4.7 6 0 .8 3.4 1.8 2|bob
hole|Pocket black hole|b 0 5 0 6 6 6 17;b 0 4 0 4 8 4 17;b 0 6 0 7.6 4 4 17;b 0 6 0 4 4 7.6 17~o 7.6 8.4 .7 13;o 7.8 7 .8 4;b 10 7.4 0 2.6 1.1 1.6 11;b -10.4 7.6 2 1.8 1 1.4 10;b 2 7.4 10.4 1.4 1 2.2 16;b -3 7.8 -10.2 2 1 1.4 4;b 12.6 7.8 3 1 1 1 3;b -12.4 7.4 -3 1 .8 1.2 13|spin
atom|Atom|b 0 4 0 2.6 2.6 2.6 6;b 1.6 5.4 1 2 2 2 10;b -1.4 5.8 -.8 2 2 2 4;b 0 -1 0 .8 5 .8 9~b 0 5.8 7 13 .5 .5 9;b 0 5.8 -7 13 .5 .5 9;m 7 5.8 0 .5 .5 13 9;b 7 5 7 2 2 2 10;b -7 5 -7 2 2 2 16;b -7 5.2 7 1.6 1.6 1.6 12|spin
disco|Disco ball|b 0 8.4 0 .5 7 .5 9;b 0 15 0 4 .8 4 2~o .6 3 1.4 9;o 2 5 1.6 3;m 5 2.2 2 .6 1.2 1.4 16;b 0 2.2 5 1.4 1.2 .6 10;o 3.6 5.4 1.6 9;m 5.4 3.8 -1.6 .5 1.2 1.4 10;b 1.6 3.8 5.4 1.4 1.2 .5 4;b -1.6 3.8 -5.4 1.4 1.2 .5 16;o 5.2 5 1.6 3;b 0 5.4 5 1.4 1.2 .6 12;b 0 5.4 -5 1.4 1.2 .6 13;o 6.8 3 1.4 9|spin
abduct|Cow abduction|o 13 5 2 10;o 11 8.6 2 9;o 10 5.6 1 4;m 8.6 11.6 0 1 1 1 6;b 0 11.6 8.6 1 1 1 12;b 0 11.6 -8.6 1 1 1 12~b 0 3.4 -.4 3.4 2.8 6 3;b 0 4 -1.6 3.6 1.6 1.8 2;b 0 5 3.4 2.4 2.2 2 3;b 0 5 4.6 2.2 1 .6 7;m 1.6 7 3.2 1 .7 .7 2;m 1.1 2 1.6 .9 1.6 .9 2;m 1.1 2 -2.4 .9 1.6 .9 2;b 0 4.4 -3.8 .5 .5 2 3|bob
hand|Helping hand|b 0 -.8 0 7 1.6 5 0~b 0 .6 0 3 5 2.4 3;b 0 5 0 7 5 2.6 3;m 2.7 9.8 0 1.5 4 2.2 3;m .9 9.8 0 1.5 5 2.2 3;b 4.8 5.8 0 3 1.7 2.2 3;m 2.7 6.2 1.4 .4 2.4 .2 2|wag 0
plunger|Plunger|o -1 5.6 2.2 6;o 1.2 4 1.4 6;b 0 2.6 0 1.4 12 1.4 8;b 0 14.4 0 1.8 1 1.8 4
signal|Traffic light|b 0 -1 0 1.6 2 1.6 9;b 0 1 0 5 11.6 4 2;b 0 8.8 2.3 2.8 2.8 .8 6;b 0 5.4 2.3 2.8 2.8 .8 4;b 0 2 2.3 2.8 2.8 .8 5;b 0 11.4 2.8 3.4 .5 1.8 2;b 0 8 2.8 3.4 .5 1.8 2
brain|Brain in a jar|o -1.6 6.2 2 9;b 0 .4 0 9 .8 9 10;m 2 1 0 3.6 4.4 8 7;m 2.2 5 -.4 2.6 .8 5.4 7;m 4 1.6 0 .8 2.8 5 7;m 2 2.4 4.1 2.4 .6 .4 6;m 4.6 .4 4.6 .6 6.4 .6 10;m 4.6 .4 -4.6 .6 6.4 .6 10;o 6.6 5.8 1 9;m 2 -1 6 1 1 .8 6
stack|Too many hats|o -2.5 5.9 2.6 0;b 0 -2.5 7 8 1 5 1;o -.2 7.4 .8 1;o .6 4.6 4.6 1;o 5 5 1.4 8;o 6.4 3.8 2.4 0;o 8.8 6 .8 5;o 9.6 3.4 3 5;o 12.6 4 .8 4;o 13.4 2.4 1.4 4;b 0 14.8 0 1.4 1.4 1.4 6
noodles|Noodle bowl|o -1 4 1 0;o 0 5.6 2 0;o 2 6.8 1.6 0;o 3.2 6 .9 4;b 1 4 2 5 .9 1.2 14;b -2 4 -1 1.2 .8 5 14;b 2 4 -2 2.6 1 2.6 3;b 2 4.8 -2 1.2 .4 1.2 13;b -2.4 4.2 2.6 .6 9 .6 8;b -.8 4.2 3 .6 9 .6 8
periscope|Periscope|o -1.4 5.4 1.6 9;b 0 0 0 3 12 3 0;b 0 11 1.6 3.6 3.6 6 0;b 0 11.8 4.8 2.4 2 .5 10;m 2.4 3 0 2 1 1 9
house|Tiny house|b 0 -1 0 12 1 11 5;b 0 0 0 8 5 7 0;o 5 5.8 1.2 1;b 0 6.2 0 9 1.4 6 1;b 0 7.6 0 6 1.4 4 1;b 3 7 -1 1.4 4 1.4 8;b -1.6 0 3.6 2 3.4 .4 8;b 1.8 1.8 3.6 2 1.8 .4 10;m 5 0 3 1.4 2.4 1.4 5
eyeball|One big eye|o -1 5 2 3;o 1 6.6 4 3;o 5 5 2 3~b 0 1 6.6 4.4 4.4 .8 0;b 0 2 7 2.2 2.4 .8 2;b .8 3.6 7.4 .8 .8 .5 3|look
volcano|Pet volcano|o -1.4 7 2.4 8;o 1 5.4 2.4 8;o 3.4 3.8 2 8;o 5 2.4 .9 13;b 2 2.6 4 1.4 3 1 13;b -3 1 4.6 1.2 2.6 1 6~b 0 4 0 1.6 1.6 1.6 4;b 1.6 3 .8 1.2 1.2 1.2 13;b -1.4 3.4 -.8 1.2 1.2 1.2 6|pop
melon|Half a watermelon|o -3 6.6 2 5;o -1 6 2 12;o 1 5 1.8 5;o 2.8 3 1 12;b 0 3.6 0 .7 1.6 .7 8;m 6.3 -3 0 .5 3 2 2`.split('\n').map(l => l.split('|'));
  // Faces share the hats' measure, so y 0 is still the top of the head. Backs are measured from the middle of the chest, whose back is at z -2
  const FACES = `none|Bare face|
shades|Sunglasses|b 0 -4.6 6.6 9 .6 .6 2;m 2.2 -6.8 6.7 3.8 2.4 .7 0;m 5.9 -4.8 3 .5 .6 7 2
round|Round glasses|m 2.1 -4.3 6.7 3 .5 .5 0;m 2.1 -7.1 6.7 3 .5 .5 0;m 3.8 -6.6 6.7 .5 2.4 .5 0;m .5 -6.6 6.7 .5 2.4 .5 0;m 5.9 -5 3 .4 .5 7 0
monocle|Monocle|b 2.1 -4.2 6.7 3.2 .5 .5 4;b 2.1 -7.2 6.7 3.2 .5 .5 4;b 3.9 -6.8 6.7 .5 2.6 .5 4;b .3 -6.8 6.7 .5 2.6 .5 4;b 4 -10.4 6 .3 3.6 .3 4
tash|Moustache|m 1.6 -8.6 6 3 1.2 .8 0;m 3.6 -8 5.6 1.2 1.2 .8 0
beard|Big beard|b 0 -11.4 4.6 7 3.4 2.6 0;b 0 -13 4.6 4.6 2 2 0;m 4.4 -9.6 3.4 1.6 3 3 0;m 1.6 -8.6 6 3 1 .8 0
goatee|Goatee|b 0 -11.4 5.4 2.2 2.4 1.2 0
nose|Red nose|b 0 -7.6 6.6 2 2 1.6 6
beak|Beak|b 0 -7.8 6.8 3 1.2 3 4;b 0 -8.6 6.4 2.4 .8 2 4
mask|Dust mask|b 0 -10 5.2 6.4 3.4 2.4 0;m 4.8 -8.6 2.6 1 .6 5 1
bandit|Bandana mask|b 0 -10.6 4.8 8 4.4 3 0;b 0 -12 5 4 1.4 2 0;b 0 -8.6 6.4 1 1 .4 1;m 2.4 -9.8 6.4 1 1 .4 1
hero|Hero mask|b 0 -4.1 6 10 1.2 1.2 0;b 0 -7.4 6 10 1.2 1.2 0;m 4.4 -6.4 5.6 1.8 2.6 1.4 0;b 0 -6.4 6.2 1.4 2.6 .8 0;m 6 -5.6 1 .6 1.2 8 0
band|Visor|b 0 -6.9 6.4 10.4 3.2 1 0;m 5.7 -6.4 3 .8 2.2 6 0;b 0 -5 7 8 .5 .2 1
patch|Eye patch|b -2 -6.8 6.7 3.2 3 .6 2;b 0 -4.4 6.3 10.6 .6 .5 2;m 5.9 -4.4 1 .5 .6 9 2
stereo|3D glasses|b 0 -4.2 6.7 9 .7 .5 3;b 2.2 -6.8 6.7 3.6 2.6 .5 6;b -2.2 -6.8 6.7 3.6 2.6 .5 0;m 5.9 -4.6 3 .4 .6 7 3
whisk|Whiskers|m 5 -7.4 5.6 4 .3 .3 3;m 5 -8.6 5.6 4 .3 .3 3;b 0 -7.4 6.4 1.4 1 .8 7
blush|Rosy cheeks|m 3.7 -8.2 5.6 1.8 1.2 .6 7
snork|Snorkel|b 0 -4 6.6 10 .8 .8 0;b 0 -7.4 6.6 10 .8 .8 0;m 4.6 -6.6 6.6 .8 2.6 .8 0;b 6.8 -9 3 1 13 1 1;b 3.6 -9.6 5 6 1 1 1
skull|Skull mask|b 0 -4 6.2 9 2.4 1 3;b 0 -9 6.2 8 2 1 3;m 4.4 -7 6 1.4 3 1 3;b 0 -7 6.3 1 3 .8 3;m 1.6 -9.8 6.3 1 1 .8 3
oni|Oni mask|b 0 -4 6.2 10 2 1 0;b 0 -10 6.2 9 3 1.2 0;m 4.4 -7 6 1.6 3 1 0;m 2.4 -9.4 7 .8 2 .6 3;m 3 -2.2 6.4 1.2 3 1 4
laser|Laser eyes|m 2 -6.4 11 1 1 10 6;m 2 -6.8 6.8 2.2 2 .8 4
goog|Googly eyes|b -2.6 -8 6.8 5 5 1.2 3;b 2.8 -6.6 6.8 4 4 1.2 3~b -3.2 -7.6 7.5 2 2 .5 2;b 3.4 -5.8 7.5 1.6 1.6 .5 2|look
grin|Cartoon grin|b 0 -10.6 6.2 9 3.4 1 2;b 0 -10 6.7 8 2.2 .6 3;m 2 -10 7.1 .3 2.2 .2 9;b 0 -10 7.1 .3 2.2 .2 9;m 4.6 -8.6 6 1.4 1.6 1 2
liar|Fibber's nose|b 0 -7.8 13 1.8 1.8 13 14;b 0 -8 19 2.2 2.2 1.4 14;b .4 -6 15 .3 1.8 .3 5;b 1.2 -4.6 15 1.6 .7 1 5
deal|Pixel shades|b 0 -4.6 6.7 13 1.4 .9 17;m 3 -7.4 6.7 5 3 .9 17;m 3 -8.2 6.7 3 .9 .9 17;m 2 -5.6 7.2 1 1 .2 3;m 3 -6.6 7.2 1 1 .2 3;m 4 -7.6 7.2 1 1 .2 3;m 6.2 -4.4 3 .6 1.2 7 17
cyclops|Cyclops|b 0 -8.4 6.4 8 6.4 1.4 3;b 0 -9 6 6 7.6 1 3~b 0 -7.2 7.1 3.6 3.8 .8 0;b 0 -6.4 7.5 1.8 2.2 .6 2;b .8 -5 7.8 .7 .7 .4 3|look
screen|Monitor face|b 0 -11 5.4 14 11 2.6 9;b 0 -10 6.8 12 9 .4 2;m 2.6 -5.6 7.1 1.4 2.4 .3 12;b 0 -8.4 7.1 5 .9 .3 12;m 3 -7.6 7.1 1 1 .3 12;b 0 0 5.4 .5 3 .5 9;b 0 3 5.4 1.4 1.4 1.4 6
scan|Scanner visor|b 0 -7.6 6.2 12.4 4.4 1.2 9;b 0 -6.8 6.8 10.8 2.8 .5 17;m 6 -6.8 2.6 .8 2.8 7 9~b 0 -6.2 7.2 2.6 1.6 .5 6;m 1.9 -5.9 7.1 1.2 1 .4 13|slide
brows|Furious eyebrows|m 1.6 -4.4 6.8 2 1.4 1.4 0;m 3.2 -3.6 6.8 2 1.4 1.4 0;m 4.8 -2.8 6.4 2 1.4 1.4 0
censor|Censored|b 0 -7 7 18 4.4 .8 17
tongue|Tongue out|b 0 -9.4 6.2 5 1 .8 2;b .6 -10.4 7.4 2.6 1 3 7;b .6 -13.4 8.6 2.6 3.6 1 7;b .6 -13 9.2 .5 3 .2 6
gum|Bubble gum|b 0 -9.2 6 2 1 1 7~b 0 -10.6 9 4 4 4 7;b 0 -9.8 9 5.4 2.4 2.4 7;b 0 -9.8 9 2.4 2.4 5.4 7;b 1.2 -7.4 11 .8 .8 .4 3|puff -8.6 6`.split('\n').map(l => l.split('|'));
  const BACKS = `none|Nothing|
pack|Backpack|b 0 -3.4 -4 5.6 6.6 4 0;b 0 -2.8 -6.4 4 2.8 1 1;m 1.7 1 2.2 .9 3 .5 1;b 0 3 -4 3 1 2 1
satchel|Satchel|b 3.4 -5 0 1.6 3.6 5 0;b 0 2.6 -2.3 5 .7 .5 1
jet|Jetpack|m 1.7 -3.6 -3.8 2.6 7 3 0;m 1.7 3.4 -3.8 1.6 1 1.8 1;m 1.7 -4.8 -3.8 1.8 1.2 2 2;m 1.7 -6.6 -3.8 1.2 1.8 1.2 4;b 0 -1 -3 1 3 1.4 9
wings|Feather wings|m 3.4 0 -2.8 4 3.4 .8 3;m 6.4 1.4 -3.2 3.6 4 .8 3;m 9 3 -3.8 2.6 4.4 .8 3;m 5 -2 -2.8 3 2.4 .8 0;m 8 -.6 -3.4 2 2.4 .8 0
bat|Bat wings|m 3.4 1.4 -2.8 4.4 3 .5 0;m 7 2.6 -3.2 4 3.4 .5 0;m 10 3.6 -3.8 2.6 4 .5 0;m 5.6 -.6 -2.9 1 2.4 .5 1;m 9 .8 -3.5 1 2.2 .5 1
fairy|Fairy wings|m 3.6 1.4 -2.8 4 5 .4 0;m 6 3 -3 2.6 4 .4 1;m 3.2 -3.4 -2.8 3.2 4 .4 1
shell|Turtle shell|b 0 -4.4 -3.4 7.4 8.8 2.6 0;b 0 -3.4 -5 5.4 6.8 1.4 0;b 0 -1.4 -5.8 2.6 2.6 .6 1;m 2.6 1.6 -5 1.6 1.6 1 1;m 2.6 -4 -4.8 1.6 1.6 1 1
shield|Round shield|b 0 -4 -3 5.4 8 1 0;b 0 -2.8 -3 8 5.6 1 0;b 0 -1.4 -3.7 2.6 2.6 .8 1
sword|Big sword|b 1.6 -5 -3 1.6 11 .6 9;b 1.6 5.8 -3 4.4 1 1 4;b 1.6 6.8 -3 .9 3.4 .9 8
katana|Two blades|m 2 3.6 -3 .8 4.6 .8 0;m 1 -5 -3 .8 8 .8 2;m 2 3.2 -3 1.8 .5 1.8 4
bow|Bow and arrows|b -1.4 -3 -3.6 2.6 7 2.4 8;b -1.9 4 -3.8 .4 2.6 .4 3;b -1 4 -3.4 .4 3 .4 1;b 2.4 -5 -3 .7 10 .7 0;b 1.6 4.6 -3 1 1 .7 0;b 1.6 -5.6 -3 1 1 .7 0
guitar|Guitar|b 1 -5.6 -3.2 6 4 1.6 0;b 1 -2 -3.2 4.6 2.4 1.6 0;b 1 0 -3 1.2 9 .8 8;b 1 8.6 -3 2 2 .9 1;b 1 -3.4 -4.1 1.8 1.8 .3 2
boombox|Boom box|b 0 -2.8 -4 10 5.6 3.4 0;m 2.9 -1.8 -5.9 3 3 .5 2;m 2.9 -1 -6.2 1.4 1.4 .4 1;b 0 3 -4 8 .7 .8 9
tanks|Air tanks|m 1.5 -3.6 -3.8 2.4 7 2.4 0;m 1.5 3.4 -3.8 1.2 1 1.2 9;b 0 4 -3.8 4 .6 .8 9
balloon|Balloon|b 0 0 -3 .2 14 .2 3;b 0 13 -3 4.4 5.4 4.4 0;b 0 14 -3 5.6 3.6 5.6 0;b 0 12.4 -3 1 .8 1 0
bunch|Three balloons|b 0 0 -3 .2 12 .2 3;b 0 12 -3.4 4 4.6 4 0;b 3.8 9 -3 3.6 4.2 3.6 1;b -3.8 10 -3 3.6 4.2 3.6 4
rod|Fishing rod|b -1 -5 -3 .5 18 .5 8;b -1 12.6 -6 .3 .3 6 8;b -1 7 -9 .1 6 .1 3;b -1 5.2 -9 1 2.2 3 0;b -1 5.6 -11 .6 1.6 1.4 1
flag|Flag|b 1.4 -4 -2.8 .5 17 .5 9;b 1.4 8.6 -5.8 .3 4.4 5.6 0;b 1.4 10 -5.8 .4 1.4 5.7 1
umbrella|Umbrella|b 0 -2 -3 .4 16 .4 9;b 0 13 -3 10 .8 10 0;b 0 13.8 -3 6 .8 6 1;b 0 14.6 -3 2 .8 2 0
key|Wind-up key|b 0 -.5 -3.6 1 1 3 4;m 1.9 -1.6 -5.2 2.8 .9 .8 4;m 1.9 1 -5.2 2.8 .9 .8 4;m 3.1 -1.2 -5.2 .9 3 .8 4
teddy|Teddy|b 0 -3 -3.6 3.6 4 2.6 8;b 0 1 -3.6 3.2 3 2.6 8;m 1.5 3.6 -3.6 1.2 1.2 1 8;m 2.4 -1.6 -3.2 1.2 2.8 1.2 8;m .8 2.4 -5 .5 .6 .3 2
brush|Fox tail|b 0 -4.6 -3 1.6 1.6 2.6 0;b 0 -4.2 -5.4 2.4 2.4 3 0;b 0 -3 -7.6 2.6 2.8 2.4 0;b 0 -1 -8.8 2 2.6 2 3
spines|Spiny back|b 0 2.4 -3 1.2 2 2.6 0;b 0 -.4 -3.4 1.2 2.4 3.4 1;b 0 -3.2 -3 1.2 2 2.6 0
prop|Back propeller|b 0 -1.6 -3.2 3.4 3.4 2.2 9;b 0 -.4 -5 11 1 .5 0;b 0 -5.4 -5 1 11 .5 0;b 0 -.7 -5.4 1.6 1.6 .8 4
sat|Little satellite|b 0 -1.6 -4 3 3.6 3 9;m 5 -.8 -4 6 2 .4 0;m 5 -.9 -4 .3 2.2 .6 3;b 0 2 -4 .5 2.4 .5 1
phoenix|Phoenix wings|m 3.4 .4 -2.8 4.4 4 .8 6;m 7 2.4 -3.4 4 5 .8 0;m 10.4 5 -4.2 3.4 5.4 .8 4;m 13 8 -5 2 4 .8 3;m 5.4 -2.6 -3 2.4 3 .8 0;m 8.6 -.8 -3.8 2 3 .8 4;b 0 -6 -3.6 1.6 4 .8 4
arms|Robot arms|b 0 -2.4 -3.4 5 5 2.4 9;m 4 1.6 -4 5 1.2 1.2 9;m 6.6 1.6 -4 1.8 1.8 1.8 13;m 7.4 3 -4 1.2 6 1.2 9;m 7.4 8.6 -4 1.8 1.8 1.8 13;m 7.4 9 -1.6 1.2 1.2 4 9;m 6.6 8.6 1 .7 2 2.4 0;m 8.4 8.6 1 .7 2 2.4 0;b 0 -1 -4.8 2 2 .5 10
legs|Spider legs|b 0 -2 -3 4 4 2 2;m 3.6 1.6 -4 5 1 1 2;m 6 2 -4.4 1 5 1 2;m 8 6 -4.4 5 1 1 2;m 10.4 .6 -4.4 1 6.4 1 0;m 3.6 -1.6 -4 5 1 1 2;m 6.4 -5 -4.4 1 4.4 1 2;m 8 -5.4 -4.4 4 1 1 2;m 9.8 -10 -4.4 1 5 1 0
portal|Portal|b 0 -4 -4.6 6 9 .4 2;b 0 -2.6 -4.6 9 6 .4 2~b 0 5 -5 6 1.4 1 10;b 0 -6 -5 6 1.4 1 13;b 5 -2.4 -5 1.4 6 1 11;b -5 -2.4 -5 1.4 6 1 16;b 3.8 3.2 -5 2 2 1 10;b -3.8 3.2 -5 2 2 1 16;b 3.8 -4.6 -5 2 2 1 11;b -3.8 -4.6 -5 2 2 1 13|roll .6
door|Door to somewhere|b 0 -8 -3.4 9 17 .8 8;b 0 -7.4 -3.9 7 15.6 .5 0;m 1.7 1.4 -4.3 2.2 4.6 .3 1;m 1.7 -5.6 -4.3 2.2 5 .3 1;b 2.7 -.4 -4.6 .9 .9 .8 4;b 0 9 -3.4 10 1 1.4 8
ghosty|Ghost friend|b 0 0 0 .1 .1 .1 3~b 6 4 -4 5 6 4 3;b 6 10 -4 3.4 1.2 3 3;m 0 0 0 .1 .1 .1 3;b 4.4 2.8 -4 1.4 1.4 3.4 3;b 7.6 2.8 -4 1.4 1.4 3.4 3;b 5 7 -1.9 .9 1.6 .3 2;b 7.2 7 -1.9 .9 1.6 .3 2;b 6.1 5.4 -1.9 1 1 .3 2;b 5 7 -6.1 .9 1.6 .3 2;b 7.2 7 -6.1 .9 1.6 .3 2|bob
mill|Windmill|b 0 -5 -3.4 4 9 2.6 14;b 0 4 -3.4 5 1.4 3.2 6;b 0 5.4 -3.4 3 1.4 2.4 6~b 0 2.6 -5.6 1.6 10 .5 3;b 0 -7 -5.6 1.6 9.6 .5 3;b 5.6 1.8 -5.6 9.6 1.6 .5 3;b -5.6 1.8 -5.6 9.6 1.6 .5 3;b 0 1.7 -6 1.8 1.8 .8 6|roll 2.6
fridge|Fridge|b 0 -7 -5.6 8 14 5.6 3;b 0 1.6 -8.5 7.4 .4 .3 9;b 2.6 3 -8.7 .7 2.4 .5 9;b 2.6 -3 -8.7 .7 3.4 .5 9;b -1.4 3.4 -8.6 1.4 1.4 .2 4;b -1.8 -1 -8.6 2 1.4 .2 10;b 0 -7.6 -5.6 7 .7 5 2
anchor|Anchor|b 0 -6 -3 1.6 12 1.4 9;b 0 4 -3 6 1.4 1.4 9;b 0 -7 -3 9 1.6 1.4 9;m 4.6 -6 -3 1.6 3 1.4 9;m 5.6 -3.6 -3 2 1.4 1.4 9;b 0 6 -3 3 2.6 .8 9
bubble|Speech bubble|b 5 20 -3.4 15 8 1 3;b 5 19.4 -3.4 13 9.2 1 3;b 1 17 -3.4 2.4 2.6 1 3;b .2 15.4 -3.4 1.4 1.8 1 3;b 1.4 23 -4 1.8 1.8 .4 2;b 5 23 -4 1.8 1.8 .4 2;b 8.6 23 -4 1.8 1.8 .4 2;b 1.4 23 -2.8 1.8 1.8 .4 2;b 5 23 -2.8 1.8 1.8 .4 2;b 8.6 23 -2.8 1.8 1.8 .4 2
magnet|Giant magnet|m 5.4 -4 -3.8 3.6 9 3 6;m 5.4 5 -3.8 3.6 3.4 3 3;b 0 -7.4 -3.8 11 3.8 3 6;m 4.4 -6 -3.8 3.6 3 3 6;b -5.4 9.4 -3.8 .8 1.6 .6 4;b -4.8 10.8 -3.8 .8 1.6 .6 4;b 5.4 9.4 -3.8 .8 1.6 .6 4;b 6 10.8 -3.8 .8 1.6 .6 4
sub|Yellow submarine|b 0 -3 -4.6 12 5.6 4 4;m 6.4 -2 -4.6 1.6 3.6 3 4;b 1 2.6 -4.6 3.4 2.4 2.6 4;b 1.6 5 -4.6 .7 2.6 .7 9;b .9 7.4 -4.6 2 .7 .7 9;m 3 -1.2 -6.7 1.8 1.8 .4 10;b 0 -1.2 -6.7 1.8 1.8 .4 10~b 8 -3.6 -4.6 .6 6.4 1.2 13|bob
moai|Stone head|b 0 -6 -5 7 13 5 9;b 0 3 -7.8 7.4 1.6 1.2 9;b 0 -1.4 -8 1.8 4.4 1.6 9;m 2.2 1.4 -7.6 1.6 1.4 .4 2;b 0 -3.6 -7.7 4 1 .8 2;m 3.9 -1 -5 1 5 2 9
fishy|Enormous fish|b 0 -4 -4.4 14 8 3.4 0;b -.6 -5.6 -4.4 10 11 3.4 0;b 8.4 -2 -4.4 3 4 2.2 1;b 11 -5 -4.4 3 10 1.8 1;b -1 5 -4.4 6 2.4 1.6 1;b -4.4 .6 -6.3 2.6 2.6 .5 3;b -4.8 1 -6.6 1.2 1.2 .4 2;b -7 -2.4 -4.4 2 1.4 3.6 7;b .4 -2.6 -6.3 1 5 .4 1;b 3 -2 -6.3 1 4 .4 1;b 5.6 -1.4 -6.3 1 3 .4 1
clock|Grandfather clock|b 0 -8 -4 6 18 3.4 8;b 0 10 -4 7.4 1.2 4.4 8;b 0 4.4 -5.9 4.6 4.6 .5 3;b 0 6.4 -6.3 .5 2 .3 2;b .8 6.4 -6.3 1.6 .5 .3 2;b 0 -6 -5.8 3.6 9 .3 2~b 0 -3.4 -6.2 .5 5.6 .3 4;b 0 -5 -6.3 2 2 .5 4|wag 2.4`.split('\n').map(l => l.split('|'));
  // Scarf cuts: name, how many tails, segments, thickness, how much each segment widens, space between tails
  const CUTS = [['None', 0, 0, 0, 0, 0], ['Classic', 2, 7, 0.105, -0.006, 0.14], ['Short', 2, 4, 0.11, -0.008, 0.14], ['Long', 2, 11, 0.105, -0.004, 0.14], ['Single', 1, 8, 0.12, -0.005, 0], ['Single, long', 1, 14, 0.115, -0.004, 0], ['Ribbons', 3, 8, 0.075, -0.003, 0.11], ['Streamers', 4, 11, 0.06, -0.002, 0.09], ['Broad', 1, 7, 0.2, 0.002, 0], ['Pennant', 1, 8, 0.24, -0.026, 0], ['Flared', 2, 7, 0.07, 0.014, 0.16], ['Bell', 1, 6, 0.09, 0.034, 0], ['Cape', 3, 8, 0.17, 0.004, 0.16], ['Hero cape', 4, 11, 0.18, 0.003, 0.15], ['Swallowtail', 2, 9, 0.16, -0.012, 0.17], ['Comet', 1, 14, 0.2, -0.013, 0], ['Stub', 1, 3, 0.17, -0.01, 0], ['Twin ribbons', 2, 12, 0.06, -0.002, 0.22], ['Tassels', 5, 5, 0.05, 0, 0.08], ['Banner', 1, 10, 0.22, 0, 0], ['Paddle', 1, 10, 0.06, 0.016, 0], ['Fan', 5, 6, 0.05, 0.01, 0.1], ['Kite tail', 1, 16, 0.08, 0, 0], ['Wide pair', 2, 8, 0.17, -0.004, 0.26], ['Whip', 1, 18, 0.075, -0.002, 0], ['Royal cape', 5, 11, 0.16, 0.004, 0.13]];
  // Patterns: name, then colour of segment i on tail n (0 or 1, or a mix between, or 'r' for rainbow)
  const PATS = [['Plain', () => 0], ['Stripes', i => i % 2], ['Wide stripes', i => (i >> 1) % 2], ['Checks', (i, n) => (i + n) % 2], ['Tipped', (i, n, N) => i >= N - 2 ? 1 : 0], ['Half and half', (i, n, N) => i >= N / 2 ? 1 : 0], ['Fade', (i, n, N) => i / (N - 1)], ['One of each', (i, n) => n % 2], ['One band', (i, n, N) => i === N - 3 ? 1 : 0], ['Two bands', (i, n, N) => i === N - 2 || i === N - 4 ? 1 : 0], ['Ember', (i, n, N) => (1 - Math.cos(i / (N - 1) * Math.PI * 2)) / 2], ['Rainbow', () => 'rainbow'], ['Every third', i => i % 3 ? 0 : 1], ['Slant', (i, n) => (i + n * 2) % 4 < 2 ? 1 : 0], ['Both ends', (i, n, N) => i < 2 || i >= N - 2 ? 1 : 0], ['Dashes', (i, n) => (i * 2 + n) % 5 < 2 ? 1 : 0], ['Fade back', (i, n, N) => 1 - i / (N - 1)], ['Ripple', i => (1 + Math.cos(i * 1.6)) / 2], ['Steps', (i, n, N) => Math.floor(i / N * 4) / 3], ['Split', (i, n, N) => (i < N / 2) === !(n % 2) ? 0 : 1], ['Fire', () => 'fire'], ['Ocean', () => 'ocean'], ['Candy', () => 'candy'], ['Toxic', () => 'toxic'], ['Pastel', () => 'pastel'], ['Galaxy', () => 'galaxy'], ['Solid gold', () => 'gold']];
  const RAMPS = { rainbow: [0xff4d5e, 0xff9a2a, 0xffe45c, 0x4fd06a, 0x3da0ff, 0x8a5cff, 0xff5cb0], fire: [0xfff3a8, 0xffc62b, 0xff8a2a, 0xe23b3b, 0x8a2452, 0xe23b3b, 0xff8a2a], ocean: [0xbdf0ff, 0x7cc4ff, 0x2f8dff, 0x1c2f7a, 0x2f8dff, 0x35d0c8], candy: [0xff5cb0, 0xffffff, 0xff9ad0, 0xffffff, 0xc9a8ff, 0xffffff], toxic: [0xdcff3d, 0x3fae5a, 0x262d4a, 0xa6e03a], pastel: [0xffd3e2, 0xffe8c4, 0xfff9c4, 0xd0f5dc, 0xcfe6ff, 0xe4d8ff], galaxy: [0x1c1440, 0x4a35b8, 0x9a3de0, 0xff5cb0, 0xffffff, 0x4a35b8, 0x1c1440], gold: [0xffc62b, 0xfff0a0, 0xe09a1a, 0xffc62b, 0xffe45c], snow: [0xffffff, 0xe4f4ff, 0xffffff, 0xcfe6ff], smoke: [0x9aa3b8, 0xc9d1dc, 0x7f8aa6], dark: [0x262d4a, 0x10122a, 0x4a35b8], glitch: [0xff3dff, 0x101218, 0x3df0ff, 0xffffff, 0x101218, 0xff3d5e], bees: [0xffd23f, 0x23232c], laser: [0xff3d5e, 0xffffff, 0xff3d5e, 0xff9ab8] };
  // Trails: name, colours (a ramp, or 0 for your own two, or 1 for just the first), block size, seconds they last, fall (minus = rise), scatter, how many lines, and where on the runner it starts
  const TRAILS = [['None'], ['Puffs', 1, 0.16, 0.55, 1, 0.9, 1, 'feet'], ['Two-tone', 0, 0.16, 0.6, 0, 0.5, 1, 'feet'], ['Ribbon', 1, 0.13, 0.9, 0, 0, 1, 'back'], ['Twin ribbons', 0, 0.1, 0.9, 0, 0, 2, 'hands'], ['Confetti', 'rainbow', 0.13, 0.9, 5, 3, 1, 'hands'], ['Snow', 'snow', 0.12, 1.1, 1.6, 1.4, 1, 'head'], ['Smoke', 'smoke', 0.32, 0.8, -1.4, 0.7, 1, 'head'], ['Petals', 'candy', 0.15, 1.1, 1.2, 1.8, 1, 'hands'], ['Bubbles', 'ocean', 0.2, 1, -2.4, 1.1, 1, 'head'], ['Pastel puffs', 'pastel', 0.22, 0.8, 0, 0.8, 1, 'butt'], ['Slime', 'toxic', 0.2, 0.8, 7, 1, 1, 'feet'], ['Embers', 'fire', 0.14, 0.9, -3, 1.4, 1, 'feet'], ['Shadow', 'dark', 0.26, 0.8, 0, 0.2, 1, 'back'], ['Rainbow ribbon', 'rainbow', 0.16, 1, 0, 0, 1, 'back'], ['Coin shower', 'gold', 0.17, 0.9, 6, 1.8, 1, 'hands'], ['Comet tail', 'fire', 0.34, 1, 0, 0.3, 1, 'butt'], ['Stardust', 'galaxy', 0.2, 1.2, 0, 0.9, 2, 'hands'], ['Glitch', 'glitch', 0.3, 0.7, 0, 2.6, 1, 'back'], ['Swarm of bees', 'bees', 0.13, 1.1, 0, 4, 1, 'head'], ['Laser lines', 'laser', 0.09, 1.3, 0, 0, 2, 'feet']];
  // Finishes: how a colour is painted. A colour is a number, and its finish sits above the usual 24 bits, so anything that only knows colours still works. view.js does the painting (fin)
  const FINS = [['Plain'], ['Matte'], ['Shiny'], ['Metal'], ['Glow'], ['Rainbow'], ['Prismatic'], ['Holographic'], ['Checks'], ['Moving stripes'], ['Camouflage'], ['Lava'], ['Galaxy'], ['Sunset'], ['Aurora'], ['Glitch'], ['Solid gold']], finOf = c => c >>> 24, bare = c => c & 0xffffff, coat = (c, f) => bare(c) + f * 0x1000000;
  const INKS = ['h1', 'h2', 'f1', 'f2', 'b1', 'b2', 't1', 't2', 's1', 's2', 'g1', 'g2', 'body', 'trim', 'eye'];
  const SHOES = Gear.SHOES, NAMED = new Set(['hat', 'face', 'back', 'shoe', 'sad', 'joy', 'wow']), MOODS = ['sad', 'joy', 'wow'];
  const KINDS = { hat: HATS, face: FACES, back: BACKS, shoe: SHOES, sad: Poses.sad, joy: Poses.joy, wow: Poses.wow, cut: CUTS, pat: PATS, trail: TRAILS, fin: FINS }, byName = k => NAMED.has(k), nameOf = (kind, what) => byName(kind) ? KINDS[kind].find(h => h[0] === what)[1] : KINDS[kind][+what][0] + (kind === 'cut' ? ' scarf' : kind === 'pat' ? ' pattern' : kind === 'fin' ? ' finish' : ' trail'), keyOf = (kind, k) => byName(kind) ? KINDS[kind][k][0] : k;
  const SWATCHES = 'Midnight 262d4a,Coal 23232c,Slate 4d5872,Steel 7f8aa6,Silver c9d1dc,White ffffff,Cream fff2d6,Sand e0c08a,Tan c49a6c,Clay a8653f,Cocoa 6b4630,Espresso 3e2a22,Maroon 6d1f2e,Crimson b3243c,Red e23b3b,Coral ff6f57,Salmon ff9a86,Peach ffc4a3,Rust c4532b,Orange ff8a2a,Amber ffa92a,Gold ffc62b,Lemon ffe45c,Butter fff3a8,Olive 7a7a32,Moss 5b7a3a,Leaf 3fae5a,Lime a6e03a,Acid dcff3d,Mint 9be8c0,Jade 1fa07a,Forest 1f5a3c,Pine 143a30,Teal 1f8f96,Turquoise 35d0c8,Cyan 3df0ff,Ice bdf0ff,Sky 7cc4ff,Azure 2f8dff,Blue 2f5bff,Navy 1c2f7a,Indigo 4a35b8,Violet 7a4dff,Purple 9a3de0,Plum 5e2a6e,Lilac c9a8ff,Lavender e4d8ff,Orchid e07be8,Magenta ff3dc8,Hot pink ff5cb0,Pink ff9ad0,Blush ffd3e2,Rose d85a80,Wine 8a2452,Graphite 3a3f4d,Black 101218'.split(',').map(s => { const k = s.lastIndexOf(' '); return [s.slice(0, k), parseInt(s.slice(k + 1), 16)]; });
  const DEF = { fin: 0, hat: 'none', face: 'none', back: 'none', shoe: 'none', sad: 'usual', joy: 'usual', wow: 'usual', trail: 0, g1: 0xffffff, g2: 0xff6f57, f1: 0x3df0ff, f2: 0xffffff, b1: 0xe23b3b, b2: 0xffc62b, t1: 0xffc62b, t2: 0xff6f57, h1: 0xe23b3b, h2: 0xffffff, cut: 1, pat: 0, s1: 0xff6f57, s2: 0xffc62b, body: 0x262d4a, trim: 0xff6f57, eye: 0xffffff };
  const SLOTS = { hats: [['h1', 'Main'], ['h2', 'Trim']], faces: [['f1', 'Main'], ['f2', 'Trim']], backs: [['b1', 'Main'], ['b2', 'Trim']], shoes: [['g1', 'Main'], ['g2', 'Trim']], poses: [], sets: [], scarves: [['s1', 'Main'], ['s2', 'Second']], trails: [['t1', 'Main'], ['t2', 'Second']], runner: [['body', 'Body'], ['trim', 'Neck, hands and plain shoes'], ['eye', 'Eyes']] };
  const hex = c => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
  // Recipe -> [x, y, z, w, h, d, colour], centre and size in units
  // A recipe can have a second half, after a ~, which moves. How is the fourth field: spin, roll, wag, bob, hop, pop, look, slide or puff. half = 0 or 1 for just one of them
  function boxes(id, a, b, list = HATS, half) {
    const h = list.find(q => q[0] === id), out = []; if (!h || !h[2]) return out; const uses = c => h[2].split(/[;~]/).some(p => p.endsWith(' ' + c)), has = [uses(0), uses(1)], col = c => c === 0 ? a : c === 1 ? b : FIXED[c] + (has[0] ? 0 : finOf(a) * 0x1000000);
    // Things with colours of their own still show yours: they take the main finish, and a thin band in each colour they lack goes round their biggest block
    if (half === undefined) { for (const n of [0, 1]) out.push(...boxes(id, a, b, list, n)); return out; }
    if (!has[0] || !has[1]) { const size = q => q[3] * q[4] * q[5], top = n => n < 0 ? null : blocks(h[2].split('~')[n], c => 0).sort((p, q) => size(q) - size(p))[0], A = top(0), B = top(1), at = B && size(B) > size(A) ? 1 : 0, [x, y, z, p, t, d] = at ? B : A; if (at === half) [a, b].forEach((c, n) => { if (has[n]) return; const s = Math.min(0.8, t * 0.2); out.push([x, y + (n ? 1 : -1) * (t - s) / 2, z, p + 0.3, s, d + 0.3, c]); }); }
    return out.concat(blocks(h[2].split('~')[half], col));
  }
  function blocks(recipe, col) {
    const out = []; for (const part of (recipe || '').split(';')) { if (!part) continue; const [k, ...v] = part.split(' '), n = v.map(Number); if (k === 'o') { const [y, r, t, c] = n; out.push([0, y + t / 2, 0, r * 2, t, r * 1.25, col(c)], [0, y + t / 2, 0, r * 1.25, t, r * 2, col(c)], [0, y + t / 2, 0, r * 1.7, t, r * 1.7, col(c)]); } else for (const s of k === 'm' ? [1, -1] : [1]) out.push([n[0] * s, n[1] + n[4] / 2, n[2], n[3], n[4], n[5], col(n[6])]); }
    return out;
  }
  // Where the moving half is at time t: [x, y, z, turn about y, turn about z, height it turns about, size]
  function motion(id, list, t) {
    const h = list.find(q => q[0] === id), [how, at, z] = ((h && h[3]) || '').split(' '), s = Math.sin, c = t % 1;
    return { spin: () => [0, 0, 0, t * 1.9, 0, 0, 1], roll: () => [0, 0, 0, 0, -t * 2.6, +at, 1], wag: () => [0, 0, 0, 0, s(t * 5) * 0.32, +at, 1], bob: () => [0, s(t * 2.6) * 0.8, 0, 0, 0, 0, 1], hop: () => [0, Math.abs(s(t * 6)) * 2.2, 0, Math.floor(t * 1.5) % 4 === 3 ? t * 9.4 : 0, 0, 0, 1], pop: () => [0, Math.max(0, s(Math.min(1, (t % 2.4) / 0.9) * 3.1416)) * 5, 0, 0, 0, 0, 1], look: () => [Math.round(s(t * 1.7) * 1.6) * 0.6, Math.round(s(t * 2.9) * 1.2) * 0.5, 0, 0, 0, 0, 1], slide: () => [s(t * 4) * 3.6, 0, 0, 0, 0, 0, 1], puff: () => { const k = Math.min(1, (t % 3) / 2.6), q = (t % 3) > 2.6 ? 0.1 : 0.25 + k; return [0, +at * (1 - q), +z * (1 - q), 0, 0, 0, q]; } }[how]?.() || null;
  }
  // A mixed state someone typed in, or an old save: keep only what makes sense
  function clean(w) { const o = { ...DEF, ...(w || {}) }; for (const k in KINDS) if (byName(k) ? !KINDS[k].some(h => h[0] === o[k]) : !KINDS[k][o[k]]) o[k] = DEF[k]; for (const k of INKS) if (!Number.isInteger(o[k]) || o[k] < 0 || finOf(o[k]) >= FINS.length) o[k] = DEF[k]; if (o.fin) { for (const k of INKS) if (k !== 'body' && k !== 'eye' && k[1] !== '2') o[k] = coat(o[k], o.fin); o.fin = 0; } return o; } // a finish put on straight from a prize card goes on every main colour
  const ramp = (n, i) => RAMPS[n][i % RAMPS[n].length], blend = (a, b, t) => [16, 8, 0].reduce((s, k) => s | Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t) << k, 0) + finOf(t < 0.5 ? a : b) * 0x1000000;
  // Both scarf colours always show somewhere. A ready-made pattern takes the main finish, with the main colour at the neck and the second at the tip; any other that would leave one out has it on one piece
  const segment = (w, i, n, N) => { const f = PATS[w.pat][1], v = f(i, n, N); if (RAMPS[v]) return i === 0 ? w.s1 : i === N - 1 ? w.s2 : coat(ramp(v, i), finOf(w.s1)); if (i < 2) { let lo = 1, hi = 0; for (let t = 0; t < CUTS[w.cut][1]; t++) for (let k = 0; k < N; k++) { const q = f(k, t, N); lo = Math.min(lo, q); hi = Math.max(hi, q); } if (i === 0 && hi < 0.5) return w.s2; if (i === 1 && lo >= 0.5) return w.s1; } return blend(w.s1, w.s2, v); };
  // Trails with colours of their own take the main finish, and now and then let go a block in one of yours
  const puff = (w, c, n, lines) => c === 0 ? n & 1 ? w.t2 : w.t1 : n % 8 === 7 ? w.t2 : c === 1 || n % 8 === 3 ? w.t1 : coat(ramp(c, n >> (lines - 1)), finOf(w.t1));

  // One square of a finish's sample, close to what the real thing looks like standing still
  const swab = (f, c, x, y) => { const L = ((c >> 16 & 255) + (c >> 8 & 255) + (c & 255)) / 765; if (L > 0.8 && (f === 2 || f === 4 || f === 9)) c = blend(c, 0x5a6480, f === 9 && (x + y) % 6 < 3 ? 0 : f === 9 ? 0.6 : 0.35); if (L < 0.2 && (f === 1 || f === 8 || f === 10)) c = blend(c, 0xffffff, 0.2); const n = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1, R = (l, t) => RAMPS[l][Math.floor(t) % RAMPS[l].length], up = k => blend(c, 0xffffff, k), dn = k => blend(c, 0, k), G = [[0xffd23f, 0xffb02e, 0xff7a4a, 0xf0508a, 0x9a3de0, 0x4a35b8], [0x1c2f7a, 0x1f8f96, 0x3df0a0, 0x9be8c0, 0x4a9fe8, 0x7a4dff]];
    return [() => y < 3 ? up(0.25) : c, () => blend(blend(c, 0x808080, 0.45), 0, 0.12), () => (x + y) % 9 < 2 ? up(0.85) : y < 3 ? up(0.3) : c, () => [up(0.6), up(0.2), dn(0.35), dn(0.5), up(0.35)][y >> 1], () => up(x > 1 && x < 8 && y > 1 && y < 8 ? 0.55 : 0.2), () => R('rainbow', (x + y) * 0.45), () => R('rainbow', (x >> 1) * 3 + (y >> 1) * 5 + (x > y ? 2 : 0)), () => y % 3 ? R('pastel', x * 0.5 + y * 0.4) : 0xffffff, () => ((x >> 1) + (y >> 1)) % 2 ? dn(0.5) : c, () => (x + y) % 6 < 3 ? up(0.75) : c,
      () => [c, dn(0.35), dn(0.6), up(0.2)][Math.floor((Math.sin(x * 0.9 + y * 0.4) + Math.sin(y * 1.1 - x * 0.3) + 2) * 0.99)], () => n > 0.6 ? 0xff8a2a : n > 0.35 ? 0xe23b3b : 0x3a1010, () => n > 0.86 ? 0xffffff : (x + y) % 7 < 3 ? 0x4a2a8a : 0x1c1440, () => G[0][Math.floor(y * 0.6)], () => G[1][Math.floor((y + 2 * Math.sin(x)) * 0.5 + 6) % 6], () => [c, 0xff3dff, c, 0x101218, 0x3df0ff][(y * 7 + (x > 4 + y % 3 ? 1 : 0)) % 5], () => (x + y) % 9 < 2 ? 0xfff6c8 : [0xffe45c, 0xffc62b, 0xe09a1a][Math.floor(y / 3.4)]][f](); };

  // ---------- pictures: the same recipes drawn flat, from the front ----------
  // A block of colour, with its finish painted in squares of two
  const dab = g => (x, y, a, b, c) => { x = Math.round(x); y = Math.round(y); a = Math.max(1, Math.round(a)); b = Math.max(1, Math.round(b)); const f = finOf(c); if (!f) { g.fillStyle = hex(c); g.fillRect(x, y, a, b); return; } for (let j = y; j < y + b;) { const J = Math.min(y + b, (j >> 1) * 2 + 2); for (let i = x; i < x + a;) { const I = Math.min(x + a, (i >> 1) * 2 + 2); g.fillStyle = hex(swab(f, bare(c), ((i >> 1) + 40) % 10, ((j >> 1) + 40) % 10)); g.fillRect(i, j, I - i, J - j); i = I; } j = J; } };
  function icon(kind, k, w) {
    const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; const g = cv.getContext('2d'), r = dab(g);
    if (kind === 'fin') { for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) r(x * 4, y * 4, 4, 4, swab(k, bare(w.h1), x, y)); }
    else if (kind === 'trail') {
      const t = TRAILS[k]; if (!t[1] && k === 0) r(6, 20, 28, 2, 0x8f9bcb); else for (let i = 0; i < 16; i++) { const c = puff(w, t[1], i, 1), z = Math.max(2, t[2] * 26 * (1 - i / 20)), j = ((i * 0.618) % 1 - 0.5) * Math.min(3, t[5]) * 8, L = t[6] === 2 ? (i % 2 ? 5 : -5) : 0; r(33 - i * 1.9 - z / 2, 20 + j + L + t[4] * i * i * 0.012 - z / 2, z, z, c); }
    } else if (kind === 'shoe') {
      const s = 2, X = 17, Y = 22, all = [[0, 0.4, 1.2, 3.6, 3, 6.4, w.trim], [0, 5.4, 0, 2.8, 8, 2.8, w.body], ...boxes(SHOES[k][0], w.g1, w.g2, SHOES)]; // seen from the side
      for (const [x, y, z, a, h, d, c] of all.sort((p, q) => p[0] + p[3] / 2 - q[0] - q[3] / 2)) { r(X + (z - d / 2) * s, Y - (y + h / 2) * s, d * s, h * s, c); if (h > 1.5) r(X + (z - d / 2) * s, Y - (y + h / 2) * s, d * s, 1, blend(c, 0xffffff, 0.3)); }
    } else if (MOODS.includes(kind)) {
      const id = KINDS[kind][k][0], f = Poses.get(kind, id)(id === 'kick' ? 0.25 : 0.4) || (kind === 'sad' ? { sq: 1, La: 14, Lo: 3, Le: 6, Ra: 14, Ro: 3, Re: 6, Lh: 4, Lk: 4, Rh: -4, Rk: 4, nod: 42 } : { La: 160, Lo: kind === 'joy' ? 10 : 48, Le: 12, Ra: kind === 'joy' ? -14 : 160, Ro: kind === 'joy' ? 44 : 48, Re: kind === 'joy' ? 96 : 12, Lh: 10, Lk: 14, Rh: -6, Rk: 10 }), p = Poses.points(f), s = 17, X = 20, Y = 37 + p.low * s, at = q => [X + q[0] * s, Y - q[1] * s];
      const bar = (a, b, t, c) => { const [x, y] = at(a), [u, v] = at(b), n = Math.ceil(Math.hypot(u - x, v - y) / 1.2) + 1; for (let i = 0; i <= n; i++) r(x + (u - x) * i / n - t / 2, y + (v - y) * i / n - t / 2, t, t, c); };
      for (const q of [p.R, p.L]) { bar(q.leg[0], q.leg[1], 3, w.body); bar(q.leg[1], q.leg[2], 3, w.body); const [x, y] = at(q.leg[2]); r(x - 2, y - 1, 5, 3, w.trim); } bar([0, 0.05], [0, 0.5], 5, w.body); for (const q of [p.R, p.L]) { bar(q.arm[0], q.arm[1], 2.6, w.body); bar(q.arm[1], q.arm[2], 2.6, w.body); const [x, y] = at(q.arm[2]); r(x - 2, y - 2, 4, 4, w.trim); }
      { const [x, y] = at(p.head); r(x - 5, y - 3.5, 10, 7, w.body); r(x - 3.5, y - 5, 7, 10, w.body); r(x - 2.5, y - 1, 2, 2, w.eye); r(x + 1, y - 1, 2, 2, w.eye); }
    } else if (kind === 'back') {
      const s = 1.15, X = 20, Y = 24, all = [[0, -4, 0, 4.8, 8, 4, w.body], [0, 5.5, 0, 10, 9.5, 9, w.body], [0, 4, 0, 6.8, 2.6, 6.4, w.trim]].map(b => [b[0], b[1] + b[4] / 2, ...b.slice(2)]).concat(boxes(BACKS[k][0], w.b1, w.b2, BACKS)); // seen from behind
      for (const [x, y, z, a, h, d, c] of all.sort((p, q) => q[2] - q[5] / 2 - p[2] + p[5] / 2)) { r(X - (x + a / 2) * s, Y - (y + h / 2) * s, a * s, h * s, c); if (h > 1.5) r(X - (x + a / 2) * s, Y - (y + h / 2) * s, a * s, 1, blend(c, 0xffffff, 0.3)); }
    } else if (kind === 'hat' || kind === 'face') {
      const s = kind === 'face' ? 2 : 1.25, X = 20, Y = kind === 'face' ? 8 : 21, head = [[0, -5.75, 0, 11.5, 6.9, 6.9, w.body], [0, -5.75, 0, 6.9, 11.5, 6.9, w.body], [0, -5.75, 0, 9.7, 9.7, 9.7, w.body], [-2, -5.6, 5.4, 2, 2.6, 2, w.eye], [2, -5.6, 5.4, 2, 2.6, 2, w.eye], [0, -12, 0, 6.8, 2.8, 6.4, w.trim]];
      for (const [x, y, z, a, h, d, c] of [...head, ...(kind === 'hat' ? boxes(HATS[k][0], w.h1, w.h2) : boxes(FACES[k][0], w.f1, w.f2, FACES))].sort((p, q) => p[2] + p[5] / 2 - q[2] - q[5] / 2)) { r(X + (x - a / 2) * s, Y - (y + h / 2) * s, a * s, h * s, c); if (h > 1.5) r(X + (x - a / 2) * s, Y - (y + h / 2) * s, a * s, 1, blend(c, 0xffffff, 0.3)); }
    } else {
      const v = kind === 'cut' ? { ...w, cut: k } : { ...w, pat: k, cut: w.cut || 1 }, [, T, N, th, grow, gap] = CUTS[v.cut]; r(8, 5, 10, 5, w.trim); if (!T) { r(6, 20, 28, 2, 0x8f9bcb); }
      for (let n = 0; n < T; n++) for (let i = 0; i < N; i++) { const q = Math.max(1.5, (th + grow * i) * 32), L = Math.min(3, 25 / N); r(12 + (n - (T - 1) / 2) * gap * 34 + i * 0.9 * (N > 9 ? 0.8 : 1.2) - q / 2, 10 + i * L, q, Math.max(2, L), segment(v, i, n, N)); }
    }
    return cv.toDataURL();
  }

  // The whole runner from the front, for a saved look
  function figure(w) {
    const cv = document.createElement('canvas'); cv.width = 48; cv.height = 60; const g = cv.getContext('2d'), r = dab(g), at = (kind, L) => Math.max(0, L.findIndex((_, k) => keyOf(kind, k) === w[kind])), X = 26, Y = 22, s = 1.2;
    const put = (L, X, Y, s, m = 1) => { for (const [x, y, z, a, h, d, c] of L.sort((p, q) => m * (p[2] - q[2]) + (p[5] - q[5]) / 2)) { r(X + m * x * s - a / 2 * s, Y - (y + h / 2) * s, a * s, h * s, c); if (h > 1.5) r(X + m * x * s - a / 2 * s, Y - (y + h / 2) * s, a * s, 1, blend(c, 0xffffff, 0.3)); } };
    put(boxes(BACKS[at('back', BACKS)][0], w.b1, w.b2, BACKS), X, Y + 22, 0.95);
    const [, T, N, th, grow, gap] = CUTS[w.cut]; for (let n = 0; n < T; n++) for (let i = 0; i < N; i++) { const q = Math.max(2, (th + grow * i) * 26), L = Math.min(2.6, 22 / N); r(X - 7 - i * L, Y + 13 + (n - (T - 1) / 2) * gap * 28 + i * 0.7 - q / 2, Math.max(2, L + 1), q, segment(w, i, n, N)); }
    r(X - 3, Y + 14, 6, 13, w.body); r(X - 6, Y + 16, 2, 9, w.body); r(X + 4, Y + 16, 2, 9, w.body); r(X - 4, Y + 26, 2, 9, w.body); r(X + 2, Y + 26, 2, 9, w.body); { const B = boxes(w.shoe, w.g1, w.g2, SHOES); for (const m of [-1, 1]) if (B.length) put(B.map(b => [...b]), X + m * 3.4, Y + 34, 0.85, m); else r(X + (m < 0 ? -5 : 2), Y + 34, 4, 2, w.trim); }
    put([[0, -5.75, 0, 11.5, 6.9, 6.9, w.body], [0, -5.75, 0, 6.9, 11.5, 6.9, w.body], [0, -5.75, 0, 9.7, 9.7, 9.7, w.body], [-2, -5.6, 5.4, 2, 2.6, 2, w.eye], [2, -5.6, 5.4, 2, 2.6, 2, w.eye], [0, -12, 0, 6.8, 2.8, 6.4, w.trim], ...boxes(HATS[at('hat', HATS)][0], w.h1, w.h2), ...boxes(FACES[at('face', FACES)][0], w.f1, w.f2, FACES)], X, Y, s);
    return cv.toDataURL();
  }
  // Saved looks: five places from the start, and one more each time you have won this many goals
  const MORE = [10, 20, 35, 50, 70], ROOM = 5 + MORE.length;

  // ---------- the page ----------
  const shutPic = {}; // locked things are drawn once, in the usual colours
  function page(el, w0, changed, kept) {
    let sure = ''; const won = () => Feats.LIST.filter(f => Feats.has(f.id)).length, need = n => n < 5 || Feats.dev ? 0 : Math.max(0, MORE[n - 5] - won());
    // Anything in a saved look that you no longer own is left off
    const wearable = q => { const o = clean(q); for (const k in KINDS) { const n = KINDS[k].findIndex((_, i) => keyOf(k, i) === o[k]); if (shut(k, n)) o[k] = DEF[k]; } for (const k of INKS) if (shut('fin', finOf(o[k]))) o[k] = bare(o[k]); return o; };
    const looks = () => `<div class="kept">${Array.from({ length: ROOM }, (_, n) => { const q = kept.list()[n], no = need(n), here = q && JSON.stringify(clean(q)) === JSON.stringify(clean(w)); return no ? `<div class="shut"><b>${n + 1}</b><span class="nil">${MORE[n - 5]} goals</span><i class="bar"><s style="width:${won() / MORE[n - 5] * 100}%"></s></i><small>${no} to go</small></div>` : q ? `<div class="${here ? 'on' : ''}"><b>${n + 1}</b><button data-look="${n}" aria-label="Put on look ${n + 1}"><img alt="" src="${figure(clean(q))}"></button><span class="row"><button data-over="${n}">${sure === 'over' + n ? 'Sure?' : 'Replace'}</button><button data-drop="${n}">${sure === 'drop' + n ? 'Sure?' : 'Empty'}</button></span></div>` : `<div><b>${n + 1}</b><button class="nil" data-over="${n}">Save this look</button></div>`; }).join('')}</div>`;
    let w = clean(w0), tab = 'hats', slot = 'h1', hint = ''; const pick = l => l[Math.floor(Math.random() * l.length)], colour = () => coat(pick(SWATCHES)[1], Math.random() < 0.2 ? pick(free('fin')) : 0), TABS = [['hats', 'Hats', ['hat']], ['faces', 'Faces', ['face']], ['backs', 'Backs', ['back']], ['shoes', 'Shoes', ['shoe']], ['scarves', 'Scarves', ['cut', 'pat']], ['trails', 'Trails', ['trail']], ['runner', 'Body', []], ['poses', 'Finish poses', ['sad', 'joy', 'wow']], ['tricks', 'Tricks', []], ['sets', 'Sets', []], ['saved', 'Saved', []]], HEAD = { cut: 'Shape', pat: 'Pattern', sad: 'Sad: bronze or slower', joy: 'Happy: silver or gold', wow: 'Ecstatic: prism' };
    const nth = (kind, what) => KINDS[kind].findIndex((_, k) => String(keyOf(kind, k)) === what);
    const sets = () => `<div class="sets">${Gear.SETS.map(s => { const has = s.parts.map(([k, v]) => !shut(k, nth(k, v))), all = has.every(Boolean), on = Gear.wears(w, s); return `<div class="${on ? 'on' : ''}"><b>${s.name}</b><span>${s.parts.map(([k, v], i) => `<img alt="" src="${icon(k, nth(k, v), w)}" class="${has[i] ? '' : 'no'}" title="${nameOf(k, k === 'cut' ? +v : v)}${has[i] ? '' : '. ' + shut(k, nth(k, v))}">`).join('')}</span><button data-set="${s.id}" aria-pressed="${on}"${all ? '' : ' disabled'}>${on ? 'Take off' : all ? 'Put on' : has.filter(Boolean).length + ' of ' + has.length}</button></div>`; }).join('')}</div><p class="note">Wear a whole set and a little something follows you round. It only looks nice.</p>`;
    let at3 = 0; const film = (id, c = '') => `<i class="tfilm ${c}" style="background-image:url(${Tricks.strip(id)})"></i>`;
    const tricks = () => { const l = kept.tricks(), k = kept.keys(); return `<p class="note">Three tricks to do in the air. ${k[0]} does the first one, the second if you push to a side, the third if you pull back. ${k[1]} and ${k[2]} always do the second and third.</p><div class="tslots">${l.map((id, n) => `<button data-tslot="${n}" aria-pressed="${n === at3}">${film(id, 'big')}<b>${n + 1}</b><span>${Tricks.name(id)}</span></button>`).join('')}</div><h3>Pick number ${at3 + 1}</h3><div class="wtiles">${Tricks.LIST.map(id => `<button data-trick="${id}" aria-pressed="${l[at3] === id}">${film(id)}${Tricks.name(id)}</button>`).join('')}</div>`; };
    const shut = (kind, k) => Feats.lock(kind, keyOf(kind, k)), free = kind => KINDS[kind].map((_, k) => k).filter(k => !shut(kind, k)), on = (kind, k) => w[kind] === keyOf(kind, k), label = (kind, h) => byName(kind) ? h[1] : h[0];
    const tile = (kind, k, no) => { const h = KINDS[kind][k], src = no ? shutPic[kind + k] = shutPic[kind + k] || icon(kind, k, DEF) : icon(kind, k, w); return `<button${no ? ` class="shut" title="${no}"` : ''} data-kind="${kind}" data-n="${k}" aria-pressed="${on(kind, k)}"><img alt="" src="${src}">${label(kind, h)}</button>`; };
    const group = kind => { const all = KINDS[kind].map((_, k) => [k, shut(kind, k)]), a = all.filter(q => !q[1]), b = all.filter(q => q[1]); return `${HEAD[kind] ? `<h3>${HEAD[kind]}</h3>` : ''}<div class="wtiles">${a.map(([k]) => tile(kind, k)).join('')}</div>${b.length && !kept.only() ? `<h4>${b.length} still locked</h4><div class="wtiles">${b.map(([k, no]) => tile(kind, k, no)).join('')}</div>` : ''}`; };
    function draw(focus) {
      const old = el.querySelector('.wscroll'), top = old && old.dataset.tab === tab ? old.scrollTop : 0, kinds = TABS.find(t => t[0] === tab)[2];
      el.innerHTML = `<div class="tabs">${TABS.map(([k, n]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</div>
${!(SLOTS[tab] || []).length ? '' : `<div class="wcol"><div class="tabs">${SLOTS[tab].map(([k, n]) => `<button data-slot="${k}" aria-pressed="${slot === k}"><i style="background:${finOf(w[k]) ? `url(${icon('fin', finOf(w[k]), { h1: w[k] })}) 0/100%` : hex(w[k])}"></i>${n}</button>`).join('')}<label class="any">Any colour<input type="color" value="${hex(w[slot])}"></label></div>
<div class="sw">${SWATCHES.map(([n, c]) => `<button data-c="${c}" title="${n}" aria-label="${n}" aria-pressed="${bare(w[slot]) === c}" style="background:${hex(c)}"></button>`).join('')}</div><h4>Finish for this colour</h4><div class="fins">${FINS.map(([n], k) => { const no = shut('fin', k); return no && kept.only() ? '' : `<button data-f="${k}" title="${n}${no ? '. ' + no : ''}" aria-label="${n}${no ? ', locked' : ''}" aria-pressed="${finOf(w[slot]) === k}"${no ? ' class="shut"' : ''}><img alt="" src="${icon('fin', k, { h1: w[slot] })}"></button>`; }).join('')}</div></div>`}
<p class="note" role="status">${hint}</p><div class="wscroll" data-tab="${tab}">${tab === 'saved' ? looks() : tab === 'sets' ? sets() : tab === 'tricks' ? tricks() : kinds.map(group).join('')}</div><div class="row tight"><button data-act="mix">Surprise me</button><button data-act="reset">Start over</button><button data-act="only" aria-pressed="${kept.only()}">Only what I own</button></div>`;
      const s = el.querySelector('.wscroll'); s.scrollTop = top; if (focus) el.querySelector(focus)?.focus({ preventScroll: true });
    }
    const set = (o, focus) => { Object.assign(w, o); changed({ ...w }); draw(focus); };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset, was = sure; hint = sure = '';
      if (d.look) { set(wearable(kept.list()[d.look]), `[data-look="${d.look}"]`); return; }
      if (d.over || d.drop) { const n = +(d.over ?? d.drop), key = (d.over ? 'over' : 'drop') + n, at = d.over ? `[data-over="${n}"]` : `[data-drop="${n}"]`; if (need(n)) return; if (kept.list()[n] && was !== key) { sure = key; return draw(at); } kept.set(n, d.over ? { ...w } : null); return draw(d.over ? `[data-look="${n}"]` : `[data-over="${n}"]`); }
      if (d.tslot) { at3 = +d.tslot; kept.tryout(kept.tricks()[at3]); return draw(`[data-tslot="${at3}"]`); } if (d.trick) { const l = [...kept.tricks()]; l[at3] = d.trick; kept.tricks(l); kept.tryout(d.trick); return draw(`[data-trick=${d.trick}]`); }
      if (d.kind) { const at = `[data-kind=${d.kind}][data-n="${d.n}"]`, no = shut(d.kind, +d.n); if (no) { hint = 'Locked. ' + no + '.'; return draw(at); } set({ [d.kind]: keyOf(d.kind, +d.n) }, at); if (MOODS.includes(d.kind)) kept.act?.(d.kind); return; }
      if (d.set) { const s = Gear.SETS.find(q => q.id === d.set), off = Gear.wears(w, s), o = {}; for (const [k, v] of s.parts) o[k] = off ? DEF[k] : k === 'cut' ? +v : v; return set(o, `[data-set=${d.set}]`); }
      if (d.tab) { tab = d.tab; slot = ((SLOTS[tab] || []).length ? SLOTS[tab] : SLOTS.hats)[0][0]; draw(`[data-tab=${tab}]`); kept.turn?.(tab); } else if (d.slot) { slot = d.slot; draw(`[data-slot=${slot}]`); } else if (d.c) set({ [slot]: coat(+d.c, finOf(w[slot])) }, `[data-c="${d.c}"]`);
      else if (d.f) { const no = shut('fin', +d.f), at = `[data-f="${d.f}"]`; hint = FINS[+d.f][0] + (no ? ' is locked. ' + no + '.' : ''); if (no) return draw(at); set({ [slot]: coat(w[slot], +d.f) }, at); }
      else if (d.act === 'only') { kept.only(!kept.only()); draw('[data-act=only]'); } else if (d.act === 'reset') set({ ...DEF }, '[data-act=reset]'); else if (d.act === 'mix') { const o = {}; for (const k in KINDS) if (k !== 'fin' && !MOODS.includes(k)) o[k] = keyOf(k, pick(free(k))); for (const k of ['h1', 'h2', 'f1', 'f2', 'b1', 'b2', 'g1', 'g2', 't1', 't2', 's1', 's2', 'body', 'trim']) o[k] = colour(); set(o, '[data-act=mix]'); }
    };
    el.oninput = e => { if (e.target.type === 'color') { w[slot] = coat(parseInt(e.target.value.slice(1), 16), finOf(w[slot])); changed({ ...w }); } }; el.onchange = e => { if (e.target.type === 'color') draw('input[type=color]'); };
    return (now, focus) => { if (now) w = clean(now); draw(focus); kept.turn?.(tab); };
  }
  return { hex, FINS, finOf, HATS, FACES, BACKS, SHOES, MOODS, CUTS, PATS, TRAILS, KINDS, RAMPS, ramp, nameOf, keyOf, byName, blend, SWATCHES, DEF, boxes, motion, clean, segment, puff, icon, figure, page };
})();
