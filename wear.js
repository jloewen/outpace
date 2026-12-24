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
moon|Moon|b 0 1.4 0 6 1.8 2 0;b -2.6 2.6 0 2.6 5 2 0;b 0 6.6 0 6 1.8 2 0;b 2.6 7.4 0 1.6 1.4 2 0;b 2.4 .8 0 2 1.4 2 0;b 2.4 4 0 1.4 1.4 1.4 1
visor|Sun visor|b 0 -2.5 0 12.4 1.6 12.4 0;b 0 -2.5 7 9 .8 5 1
trilby|Trilby|o -1.6 7.4 .8 0;o -.8 5.2 1.2 1;o .4 5 2.4 0;b 0 2.4 0 2 .8 7 0
deer|Deerstalker|o -2.2 5.9 3.4 0;b 0 -2.4 6.6 6 .8 3 0;b 0 -2.4 -6.6 6 .8 3 0;m 5.6 -2 0 1 4 4 1;b 0 1.2 0 2 1.2 1.4 1
jester|Jester hat|o -2 5.9 2.4 0;m 5.4 .2 0 4 2.4 2.4 0;m 8 -1.6 0 2.4 3 2 1;m 8.4 -3 0 1.6 1.6 1.6 4;b 0 .4 -5 2.4 2.4 4 1;b 0 -1.6 -8 1.8 1.8 1.8 4
turban|Turban|o -3 6.6 2 0;o -1 6.9 1.8 1;o .8 5.8 1.8 0;o 2.6 3.6 1 1;b 0 -1 6.8 1.8 2.4 .8 4
officer|Captain's cap|o -2.2 5.9 1.8 1;o -.4 6.8 1.8 0;b 0 -2.4 6.4 8 .7 3 2;b 0 -1 6.4 1.8 1.8 1 4
sailor|Sailor hat|o -1.8 5.6 2 3;o -.2 4.4 1.6 3;o -1.8 6.2 1 0
cone2|Farmer's cone hat|o -1.8 9 .9 0;o -.9 7 1 0;o .1 5 1.1 0;o 1.2 3 1.1 0;o 2.3 1.2 1 1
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
alarm|Alarm clock|b 0 .4 0 7 7 3 0;b 0 1.4 1.5 5 5 .5 3;b 0 3.6 2 .6 2.4 .3 2;b 1 3.6 2 2 .6 .3 6;m 2.6 7.4 0 2.6 1.6 2 1;m 2.4 -.6 0 1 1.2 1 1`.split('\n').map(l => l.split('|'));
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
laser|Laser eyes|m 2 -6.4 11 1 1 10 6;m 2 -6.8 6.8 2.2 2 .8 4`.split('\n').map(l => l.split('|'));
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
phoenix|Phoenix wings|m 3.4 .4 -2.8 4.4 4 .8 6;m 7 2.4 -3.4 4 5 .8 0;m 10.4 5 -4.2 3.4 5.4 .8 4;m 13 8 -5 2 4 .8 3;m 5.4 -2.6 -3 2.4 3 .8 0;m 8.6 -.8 -3.8 2 3 .8 4;b 0 -6 -3.6 1.6 4 .8 4`.split('\n').map(l => l.split('|'));
  // Scarf cuts: name, how many tails, segments, thickness, how much each segment widens, space between tails
  const CUTS = [['None', 0, 0, 0, 0, 0], ['Classic', 2, 7, 0.105, -0.006, 0.14], ['Short', 2, 4, 0.11, -0.008, 0.14], ['Long', 2, 11, 0.105, -0.004, 0.14], ['Single', 1, 8, 0.12, -0.005, 0], ['Single, long', 1, 14, 0.115, -0.004, 0], ['Ribbons', 3, 8, 0.075, -0.003, 0.11], ['Streamers', 4, 11, 0.06, -0.002, 0.09], ['Broad', 1, 7, 0.2, 0.002, 0], ['Pennant', 1, 8, 0.24, -0.026, 0], ['Flared', 2, 7, 0.07, 0.014, 0.16], ['Bell', 1, 6, 0.09, 0.034, 0], ['Cape', 3, 8, 0.17, 0.004, 0.16], ['Hero cape', 4, 11, 0.18, 0.003, 0.15], ['Swallowtail', 2, 9, 0.16, -0.012, 0.17], ['Comet', 1, 14, 0.2, -0.013, 0], ['Stub', 1, 3, 0.17, -0.01, 0], ['Twin ribbons', 2, 12, 0.06, -0.002, 0.22], ['Tassels', 5, 5, 0.05, 0, 0.08], ['Banner', 1, 10, 0.22, 0, 0], ['Paddle', 1, 10, 0.06, 0.016, 0], ['Fan', 5, 6, 0.05, 0.01, 0.1], ['Kite tail', 1, 16, 0.08, 0, 0], ['Wide pair', 2, 8, 0.17, -0.004, 0.26], ['Whip', 1, 18, 0.075, -0.002, 0], ['Royal cape', 5, 11, 0.16, 0.004, 0.13]];
  // Patterns: name, then colour of segment i on tail n (0 or 1, or a mix between, or 'r' for rainbow)
  const PATS = [['Plain', () => 0], ['Stripes', i => i % 2], ['Wide stripes', i => (i >> 1) % 2], ['Checks', (i, n) => (i + n) % 2], ['Tipped', (i, n, N) => i >= N - 2 ? 1 : 0], ['Half and half', (i, n, N) => i >= N / 2 ? 1 : 0], ['Fade', (i, n, N) => i / (N - 1)], ['One of each', (i, n) => n % 2], ['One band', (i, n, N) => i === N - 3 ? 1 : 0], ['Two bands', (i, n, N) => i === N - 2 || i === N - 4 ? 1 : 0], ['Ember', (i, n, N) => (1 - Math.cos(i / (N - 1) * Math.PI * 2)) / 2], ['Rainbow', () => 'rainbow'], ['Every third', i => i % 3 ? 0 : 1], ['Slant', (i, n) => (i + n * 2) % 4 < 2 ? 1 : 0], ['Both ends', (i, n, N) => i < 2 || i >= N - 2 ? 1 : 0], ['Dashes', (i, n) => (i * 2 + n) % 5 < 2 ? 1 : 0], ['Fade back', (i, n, N) => 1 - i / (N - 1)], ['Ripple', i => (1 + Math.cos(i * 1.6)) / 2], ['Steps', (i, n, N) => Math.floor(i / N * 4) / 3], ['Split', (i, n, N) => (i < N / 2) === !(n % 2) ? 0 : 1], ['Fire', () => 'fire'], ['Ocean', () => 'ocean'], ['Candy', () => 'candy'], ['Toxic', () => 'toxic'], ['Pastel', () => 'pastel'], ['Galaxy', () => 'galaxy'], ['Solid gold', () => 'gold']];
  const RAMPS = { rainbow: [0xff4d5e, 0xff9a2a, 0xffe45c, 0x4fd06a, 0x3da0ff, 0x8a5cff, 0xff5cb0], fire: [0xfff3a8, 0xffc62b, 0xff8a2a, 0xe23b3b, 0x8a2452, 0xe23b3b, 0xff8a2a], ocean: [0xbdf0ff, 0x7cc4ff, 0x2f8dff, 0x1c2f7a, 0x2f8dff, 0x35d0c8], candy: [0xff5cb0, 0xffffff, 0xff9ad0, 0xffffff, 0xc9a8ff, 0xffffff], toxic: [0xdcff3d, 0x3fae5a, 0x262d4a, 0xa6e03a], pastel: [0xffd3e2, 0xffe8c4, 0xfff9c4, 0xd0f5dc, 0xcfe6ff, 0xe4d8ff], galaxy: [0x1c1440, 0x4a35b8, 0x9a3de0, 0xff5cb0, 0xffffff, 0x4a35b8, 0x1c1440], gold: [0xffc62b, 0xfff0a0, 0xe09a1a, 0xffc62b, 0xffe45c], snow: [0xffffff, 0xe4f4ff, 0xffffff, 0xcfe6ff], smoke: [0x9aa3b8, 0xc9d1dc, 0x7f8aa6], dark: [0x262d4a, 0x10122a, 0x4a35b8] };
  // Trails: name, colours (a ramp, or 0 for your own two, or 1 for just the first), block size, seconds they last, fall (minus = rise), scatter, how many lines
  const TRAILS = [['None'], ['Puffs', 1, 0.16, 0.55, 1, 0.9, 1], ['Two-tone', 0, 0.16, 0.6, 0, 0.5, 1], ['Ribbon', 1, 0.13, 0.9, 0, 0, 1], ['Twin ribbons', 0, 0.1, 0.9, 0, 0, 2], ['Confetti', 'rainbow', 0.13, 0.9, 5, 3, 1], ['Snow', 'snow', 0.12, 1.1, 1.6, 1.4, 1], ['Smoke', 'smoke', 0.32, 0.8, -1.4, 0.7, 1], ['Petals', 'candy', 0.15, 1.1, 1.2, 1.8, 1], ['Bubbles', 'ocean', 0.2, 1, -2.4, 1.1, 1], ['Pastel puffs', 'pastel', 0.22, 0.8, 0, 0.8, 1], ['Slime', 'toxic', 0.2, 0.8, 7, 1, 1], ['Embers', 'fire', 0.14, 0.9, -3, 1.4, 1], ['Shadow', 'dark', 0.26, 0.8, 0, 0.2, 1], ['Rainbow ribbon', 'rainbow', 0.16, 1, 0, 0, 1], ['Coin shower', 'gold', 0.17, 0.9, 6, 1.8, 1], ['Comet tail', 'fire', 0.34, 1, 0, 0.3, 1], ['Stardust', 'galaxy', 0.2, 1.2, 0, 0.9, 2]];
  const KINDS = { hat: HATS, face: FACES, back: BACKS, cut: CUTS, pat: PATS, trail: TRAILS }, byName = k => k === 'hat' || k === 'face' || k === 'back', nameOf = (kind, what) => byName(kind) ? KINDS[kind].find(h => h[0] === what)[1] : KINDS[kind][+what][0] + (kind === 'cut' ? ' scarf' : kind === 'pat' ? ' pattern' : ' trail'), keyOf = (kind, k) => byName(kind) ? KINDS[kind][k][0] : k;
  const SWATCHES = 'Midnight 262d4a,Coal 23232c,Slate 4d5872,Steel 7f8aa6,Silver c9d1dc,White ffffff,Cream fff2d6,Sand e0c08a,Tan c49a6c,Clay a8653f,Cocoa 6b4630,Espresso 3e2a22,Maroon 6d1f2e,Crimson b3243c,Red e23b3b,Coral ff6f57,Salmon ff9a86,Peach ffc4a3,Rust c4532b,Orange ff8a2a,Amber ffa92a,Gold ffc62b,Lemon ffe45c,Butter fff3a8,Olive 7a7a32,Moss 5b7a3a,Leaf 3fae5a,Lime a6e03a,Acid dcff3d,Mint 9be8c0,Jade 1fa07a,Forest 1f5a3c,Pine 143a30,Teal 1f8f96,Turquoise 35d0c8,Cyan 3df0ff,Ice bdf0ff,Sky 7cc4ff,Azure 2f8dff,Blue 2f5bff,Navy 1c2f7a,Indigo 4a35b8,Violet 7a4dff,Purple 9a3de0,Plum 5e2a6e,Lilac c9a8ff,Lavender e4d8ff,Orchid e07be8,Magenta ff3dc8,Hot pink ff5cb0,Pink ff9ad0,Blush ffd3e2,Rose d85a80,Wine 8a2452,Graphite 3a3f4d,Black 101218'.split(',').map(s => { const k = s.lastIndexOf(' '); return [s.slice(0, k), parseInt(s.slice(k + 1), 16)]; });
  const DEF = { hat: 'none', face: 'none', back: 'none', trail: 0, f1: 0x3df0ff, f2: 0xffffff, b1: 0xe23b3b, b2: 0xffc62b, t1: 0xffc62b, t2: 0xff6f57, h1: 0xe23b3b, h2: 0xffffff, cut: 1, pat: 0, s1: 0xff6f57, s2: 0xffc62b, body: 0x262d4a, trim: 0xff6f57, eye: 0xffffff };
  const SLOTS = { hats: [['h1', 'Main'], ['h2', 'Trim']], faces: [['f1', 'Main'], ['f2', 'Trim']], backs: [['b1', 'Main'], ['b2', 'Trim']], scarves: [['s1', 'Main'], ['s2', 'Second']], trails: [['t1', 'Main'], ['t2', 'Second']], runner: [['body', 'Body'], ['trim', 'Neck, hands and shoes'], ['eye', 'Eyes']] };
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  // Recipe -> [x, y, z, w, h, d, colour], centre and size in units
  function boxes(id, a, b, list = HATS) {
    const h = list.find(q => q[0] === id), out = []; if (!h || !h[2]) return out; const col = c => c === 0 ? a : c === 1 ? b : FIXED[c];
    for (const part of h[2].split(';')) { const [k, ...v] = part.split(' '), n = v.map(Number); if (k === 'o') { const [y, r, t, c] = n; out.push([0, y + t / 2, 0, r * 2, t, r * 1.25, col(c)], [0, y + t / 2, 0, r * 1.25, t, r * 2, col(c)], [0, y + t / 2, 0, r * 1.7, t, r * 1.7, col(c)]); } else for (const s of k === 'm' ? [1, -1] : [1]) out.push([n[0] * s, n[1] + n[4] / 2, n[2], n[3], n[4], n[5], col(n[6])]); }
    return out;
  }
  // A mixed state someone typed in, or an old save: keep only what makes sense
  function clean(w) { const o = { ...DEF, ...(w || {}) }; for (const k in KINDS) if (byName(k) ? !KINDS[k].some(h => h[0] === o[k]) : !KINDS[k][o[k]]) o[k] = DEF[k]; for (const k of ['h1', 'h2', 'f1', 'f2', 'b1', 'b2', 't1', 't2', 's1', 's2', 'body', 'trim', 'eye']) if (!Number.isInteger(o[k]) || o[k] < 0 || o[k] > 0xffffff) o[k] = DEF[k]; return o; }
  const ramp = (n, i) => RAMPS[n][i % RAMPS[n].length], blend = (a, b, t) => [16, 8, 0].reduce((s, k) => s | Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t) << k, 0);
  const segment = (w, i, n, N) => { const v = PATS[w.pat][1](i, n, N); return RAMPS[v] ? ramp(v, i) : blend(w.s1, w.s2, v); };

  // ---------- pictures: the same recipes drawn flat, from the front ----------
  function icon(kind, k, w) {
    const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; const g = cv.getContext('2d'), r = (x, y, a, b, c) => { g.fillStyle = hex(c); g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(a)), Math.max(1, Math.round(b))); };
    if (kind === 'trail') {
      const t = TRAILS[k]; if (!t[1] && k === 0) r(6, 20, 28, 2, 0x8f9bcb); else for (let i = 0; i < 16; i++) { const c = t[1] === 1 ? w.t1 : t[1] === 0 ? (i % 2 ? w.t2 : w.t1) : ramp(t[1], i), z = Math.max(2, t[2] * 26 * (1 - i / 20)), j = ((i * 0.618) % 1 - 0.5) * Math.min(3, t[5]) * 8, L = t[6] === 2 ? (i % 2 ? 5 : -5) : 0; r(33 - i * 1.9 - z / 2, 20 + j + L + t[4] * i * i * 0.012 - z / 2, z, z, c); }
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

  // ---------- the page ----------
  const shutPic = {}; // locked things are drawn once, in the usual colours
  function page(el, w0, changed) {
    let w = clean(w0), tab = 'hats', slot = 'h1', hint = ''; const pick = l => l[Math.floor(Math.random() * l.length)], colour = () => pick(SWATCHES)[1], TABS = [['hats', 'Hats', ['hat']], ['faces', 'Faces', ['face']], ['backs', 'Backs', ['back']], ['scarves', 'Scarves', ['cut', 'pat']], ['trails', 'Trails', ['trail']], ['runner', 'Body', []]], HEAD = { cut: 'Shape', pat: 'Pattern' };
    const shut = (kind, k) => Feats.lock(kind, keyOf(kind, k)), free = kind => KINDS[kind].map((_, k) => k).filter(k => !shut(kind, k)), on = (kind, k) => w[kind] === keyOf(kind, k), label = (kind, h) => byName(kind) ? h[1] : h[0];
    const tile = (kind, k, no) => { const h = KINDS[kind][k], src = no ? shutPic[kind + k] = shutPic[kind + k] || icon(kind, k, DEF) : icon(kind, k, w); return `<button${no ? ` class="shut" title="${no}"` : ''} data-kind="${kind}" data-n="${k}" aria-pressed="${on(kind, k)}"><img alt="" src="${src}">${label(kind, h)}</button>`; };
    const group = kind => { const all = KINDS[kind].map((_, k) => [k, shut(kind, k)]), a = all.filter(q => !q[1]), b = all.filter(q => q[1]); return `${HEAD[kind] ? `<h3>${HEAD[kind]}</h3>` : ''}<div class="wtiles">${a.map(([k]) => tile(kind, k)).join('')}</div>${b.length ? `<h4>${b.length} still locked</h4><div class="wtiles">${b.map(([k, no]) => tile(kind, k, no)).join('')}</div>` : ''}`; };
    function draw(focus) {
      const old = el.querySelector('.wscroll'), top = old && old.dataset.tab === tab ? old.scrollTop : 0, kinds = TABS.find(t => t[0] === tab)[2];
      el.innerHTML = `<div class="tabs">${TABS.map(([k, n]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</div>
<div class="wcol"><div class="tabs">${SLOTS[tab].map(([k, n]) => `<button data-slot="${k}" aria-pressed="${slot === k}"><i style="background:${hex(w[k])}"></i>${n}</button>`).join('')}<label class="any">Any colour<input type="color" value="${hex(w[slot])}"></label></div>
<div class="sw">${SWATCHES.map(([n, c]) => `<button data-c="${c}" title="${n}" aria-label="${n}" aria-pressed="${w[slot] === c}" style="background:${hex(c)}"></button>`).join('')}</div></div>
<p class="note" role="status">${hint}</p><div class="wscroll" data-tab="${tab}">${kinds.map(group).join('')}</div><div class="row tight"><button data-act="mix">Surprise me</button><button data-act="reset">Start over</button></div>`;
      const s = el.querySelector('.wscroll'); s.scrollTop = top; if (focus) el.querySelector(focus)?.focus({ preventScroll: true });
    }
    const set = (o, focus) => { Object.assign(w, o); changed({ ...w }); draw(focus); };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset; hint = '';
      if (d.kind) { const at = `[data-kind=${d.kind}][data-n="${d.n}"]`, no = shut(d.kind, +d.n); if (no) { hint = 'Locked. ' + no + '.'; return draw(at); } return set({ [d.kind]: keyOf(d.kind, +d.n) }, at); }
      if (d.tab) { tab = d.tab; slot = SLOTS[tab][0][0]; draw(`[data-tab=${tab}]`); } else if (d.slot) { slot = d.slot; draw(`[data-slot=${slot}]`); } else if (d.c) set({ [slot]: +d.c }, `[data-c="${d.c}"]`);
      else if (d.act === 'reset') set({ ...DEF }, '[data-act=reset]'); else if (d.act === 'mix') { const o = {}; for (const k in KINDS) o[k] = keyOf(k, pick(free(k))); for (const k of ['h1', 'h2', 'f1', 'f2', 'b1', 'b2', 't1', 't2', 's1', 's2', 'body', 'trim']) o[k] = colour(); set(o, '[data-act=mix]'); }
    };
    el.oninput = e => { if (e.target.type === 'color') { w[slot] = parseInt(e.target.value.slice(1), 16); changed({ ...w }); } }; el.onchange = e => { if (e.target.type === 'color') draw('input[type=color]'); };
    return (now, focus) => { if (now) w = clean(now); draw(focus); };
  }
  return { HATS, FACES, BACKS, CUTS, PATS, TRAILS, KINDS, RAMPS, ramp, nameOf, keyOf, byName, blend, SWATCHES, DEF, boxes, clean, segment, icon, page };
})();
