// Shoes, and sets of things that belong together. A whole set adds something small to look at and never changes how you move.
const Gear = (() => {
  // Recipes as in wear.js, for the left foot. y 0 is the ankle, the sole is at -1.4 and the toes point along z. The other foot is the same turned round
  const SHOES = `none|Plain shoes|
sneak|Sneakers|b 0 -1.4 1.2 4.6 1 7.4 1;b 0 -.4 1 4.1 2.6 6.8 0;b 0 1.6 .4 2.4 1.4 2 1;m 2.1 .2 1 .3 .8 3 1
high|High tops|b 0 -1.4 1.2 4.6 1 7.4 1;b 0 -.4 1 4.1 2.4 6.8 0;b 0 2 -.4 4.2 3.4 4.2 0;b 0 -.2 4.4 4.3 1.4 .8 1;m 2.2 3 -.4 .2 1.2 1.2 1
boots|Work boots|b 0 -1.6 1.1 4.8 1.2 7.6 2;b 0 -.4 1 4.3 2.8 7 0;b 0 2.4 -.4 4.4 4 4.4 0;b 0 6 -.4 4.8 .9 4.8 1
wellies|Rain boots|b 0 -1.4 1.2 4.5 1 7.2 1;b 0 -.4 1 4.2 2.6 6.8 0;b 0 2.2 -.2 4.5 6 4.5 0;b 0 7.4 -.2 4.8 .8 4.8 1
slip|Slippers|b 0 -1.4 1.2 4.8 .8 7.6 1;b 0 -.6 2.6 4.6 2.4 4.6 0;b 0 1.8 2.8 1.6 1.2 1.6 1
sandal|Socks and sandals|b 0 -1.4 1.2 4.6 .8 7.4 8;b 0 -.6 1 3.9 2.6 6.6 0;b 0 2 -.2 3.8 3.4 3.8 0;b 0 -.2 3 4.3 1.8 1.2 1;b 0 .4 -1 4.3 1 1.2 1
clogs|Clogs|b 0 -1.6 1.2 4.6 1.4 7 0;b 0 -.4 2 4.5 2.8 6 0;b 0 .8 5.2 2.4 1.6 1.6 0;b 0 .8 3 4.6 .8 1 1
football|Cleats|b 0 -.6 1 4.1 2.6 7 0;m 1.4 -1.6 3 .9 1.2 .9 1;m 1.4 -1.6 -1 .9 1.2 .9 1;m 2.1 0 .6 .3 .6 3.4 1;m 2.1 1.1 .4 .3 .5 2.6 1
ballet|Ballet shoes|b 0 -1 1.2 3.9 2 6.8 0;b 0 1.6 -.4 4 .6 4 1;b 0 3.4 -.4 4 .6 4 1;b 0 5.2 -.4 4 .6 4 1
plat|Platforms|b 0 -3.6 1.2 4.6 3.2 7.2 1;b 0 -.5 1 4.2 2.8 6.8 0;b 0 -2.6 1.2 4.8 .8 7.4 0
cowboot|Cowboy boots|b 0 -1.4 1 4.3 .8 7.2 8;b 0 -.6 1 4.1 2.6 7 0;b 0 2 -.4 4.4 5.4 4.4 0;m 1.2 6.6 1.6 1.6 1.2 .6 1;b 0 -.4 -3 1 1 1.4 4;b 0 -.8 -4 .5 1.8 1.4 4
elf|Curly toes|b 0 -1 1 4.2 2.6 6.8 0;b 0 .2 5 2.4 1.8 2 0;b 0 1.6 6 1.4 1.8 1.2 0;b 0 3.4 5.4 1.2 1.2 1.2 4;b 0 1.8 -.4 4.4 1 4.4 1
clown|Clown shoes|b 0 -1.5 3.4 5.4 1 12 1;b 0 -.5 1 4.4 2.8 6.8 0;b 0 -.5 6.8 6 3.2 5.4 0;b 0 2.4 3 3.4 1 1 1;b 0 -.6 9.4 2.4 1.4 .5 1
bunny|Bunny slippers|b 0 -1.2 1.4 4.8 3 7.8 0;m 1 1.8 3 1.1 4 1 0;m 1 2.2 3.5 .5 2.8 .3 1;m 1.1 .4 5.3 .7 .8 .3 2;b 0 -.2 5.4 .8 .6 .5 7;b 0 0 -3 1.8 1.8 1.4 3
duck|Duck feet|b 0 -1.4 2.6 3 .8 5 0;b 0 -1.4 5.2 7 .8 2.4 0;m 2.8 -1.4 7 1.4 .8 1.6 0;b 0 -1.4 7 1.4 .8 1.8 0;b 0 -.6 -.2 3.9 3.4 4 1
paws|Bear paws|b 0 -1.3 1.4 5.2 3.6 7.4 0;m 1.6 -1.1 5.4 1.2 1.2 1.4 3;b 0 -1.1 5.6 1.2 1.2 1.4 3;b 0 2 -.4 4.8 1.4 4.8 1
flip|Flippers|b 0 -1 .8 4.2 2.6 6 0;b 0 -1.4 5.6 5.4 .8 4 0;b 0 -1.4 9 7 .7 4 0;m 2.4 -.8 7.4 .6 .5 7 1;b 0 -.6 7.4 .6 .4 6.6 1
moon|Moon boots|b 0 -1.8 1 5.6 1.8 8.2 9;b 0 0 .8 5.2 3 7.2 0;b 0 2.6 -.2 5.2 4.2 5.2 0;b 0 3.6 -.2 5.5 .9 5.5 1;b 0 1 4.4 5.4 .8 .6 1
skates|Ice skates|b 0 -3 1 .7 1.6 8.4 3;b 0 -1.4 1 4 .6 6.6 9;b 0 -.8 1 4.2 2.8 6.8 0;b 0 2 -.4 4.4 4 4.4 0;b 0 1.8 2.4 2 .6 1 1;b 0 3.6 1.8 2 .6 .6 1
roller|Roller skates|b 0 -1.4 1 4.2 .8 7.4 9;b 0 -.6 1 4.2 2.8 6.8 0;b 0 2.2 -.4 4.4 3.6 4.4 0;b 0 4 -.4 4.6 .8 4.6 1;m 1.6 -3 3.6 1.3 2 2 1;m 1.6 -3 -1.6 1.3 2 2 1
armor|Knight's boots|b 0 -1.4 1.2 4.6 3.2 7.4 0;b 0 .2 4.4 3.4 1.6 2.4 0;b 0 1.8 -.2 4.8 1.8 4.8 1;b 0 3.6 -.2 4.4 1.8 4.4 0;b 0 5.4 -.2 4.9 1.8 4.9 1
winged|Winged sandals|b 0 -1.4 1.2 4.6 .8 7.4 0;b 0 -.6 3 4.3 2 1.2 0;b 0 1 -.6 4.4 1.2 4 0~b 2.6 1.4 -1.6 .7 2 3 1;b 2.9 2.6 -3 .7 2 3 1;b 3.2 4 -4.4 .7 1.6 2.6 1|bob
spring|Springs|b 0 -.4 1 4.4 2.8 7 0;b 0 -5.4 .8 4.6 .8 5 0~b 0 -1.4 .8 3.6 .7 4 1;b 0 -2.8 .8 3.6 .7 4 1;b 0 -4.2 .8 3.6 .7 4 1|hop
rocket|Rocket boots|b 0 -1.4 1 4.8 3.4 7.2 0;b 0 2 -.4 5 4.6 5 0;m 2.9 .4 -1 1.6 4 2 9;b 0 4 -.4 5.3 .9 5.3 1~b 0 -3.4 -.4 2.6 2 2.6 13;b 0 -5 -.4 1.6 1.8 1.6 4;m 2.9 -1.4 -1 1.1 1.8 1.1 13|bob
hover|Hover boots|b 0 -.6 1 4.4 3 7 0;b 0 2.2 -.4 4.6 3.4 4.6 0;b 0 3 -.4 4.9 .8 4.9 1~b 0 -2.6 1 5.4 .7 8 10;b 0 -3.8 1 3.6 .5 5.6 10|bob
fish|A fish on each foot|b 0 -1.2 1.2 4.4 3.4 7.6 0;b 0 -.8 5.4 3 2.2 1.4 0;m 2.3 1 3.8 .4 1 1 3;m 2.4 1.2 4 .4 .6 .6 2;b 0 2 .6 .8 1.8 3 1~b 0 -.6 -4 .8 3.6 2 1;b 0 1.8 -5.2 .8 1.6 1.4 1;b 0 -1.2 -5.2 .8 1.6 1.4 1|slide`.split('\n').map(l => l.split('|'));
  // id | name | what it takes | what it adds: how it moves, then its colors
  const SETS = `sea|Deep sea|face snork,back tanks,shoe flip|rise bdf0ff ffffff 7cc4ff
wild|High noon|hat cowboy,face bandit,shoe cowboot|low e0c08a c49a6c fff2d6
moon|Moon landing|hat planet,back jet,shoe moon|round ffffff ffe45c c9d1dc
crown|Royalty|hat crown,cut 25,shoe armor|rise ffc62b fff0a0 ffffff
snow|Snow day|hat bobble,cut 3,shoe skates|fall ffffff e4f4ff bdf0ff
farm|Down on the farm|hat straw,back satchel,shoe wellies|fall 9be8c0 3fae5a ffe45c
circus|Clowning around|hat jester,face nose,back bunch,shoe clown|round ff4d5e ffe45c 4fd06a 3da0ff
burrow|Burrow|hat bunny,face whisk,shoe bunny|fall ff9ad0 ffffff ffd3e2
olymp|Olympus|hat laurel,back wings,shoe winged|round fff0a0 ffffff ffc62b
forge|Blast off|hat rocket,back jet,shoe rocket|low ff8a2a ffc62b e23b3b
pirate|Pirate|hat pirate,face patch,back anchor,shoe boots|round 2f8fd8 ffffff ffc62b
ninja|Ninja|hat ninja,face mask,back katana|low 5a4a7a 2a2140 c23046
knight|Knight|hat knight,back shield,shoe armor|rise d6deea ffffff ffc62b
viking|Viking|hat viking,face beard,back shield,shoe boots|fall e4f4ff ffffff 9fc0e0
wizard|Wizard|hat wizard,face beard,shoe elf|round b06cf0 6fe0ff ffe45c
witch|Witch|hat witch,face liar,back bat,shoe elf|rise 7fe06a b06cf0 5a2a7a
chef|Chef|hat chef,face tash,shoe clogs|rise ffffff ffcf7a ff8a5a
case|Detective|hat deer,face monocle,back umbrella|low 8a90a8 c9d1dc 5a6078
robot|Robot|hat robot,face screen,back arms,shoe hover|round 3df0ff ffffff 5fe08a
loud|Rock band|hat mohawk,face shades,back guitar,shoe plat|low ff4d8d ffe45c 7a4ff0
disco|Disco|hat disco,face deal,back boombox,shoe roller|round ff7be0 6fe0ff ffe45c
spook|Halloween|hat pumpkin,face skull,back bat|fall ff8a2a 8a4fd0 2a1a3a
pond|Pond|hat frog,back shell,shoe duck|round 5fae4a 9be8c0 59c8ff
bear|Bear|hat bear,face blush,back teddy,shoe paws|fall c98a5a ffd3e2 8a5a38
hike|Hiking trip|hat campfire,back pack,shoe boots|rise ffb03a 5fae4a ff6f4a
speed|Racer|hat goggles,face laser,back flag,shoe high|low ff3d3d ffffff ffc62b
sky|Sky high|hat storm,back fairy,shoe spring|fall bdf0ff ffffff 7cc4ff
flat|Fish market|hat fish,back fishy,shoe fish|round 59c8ff ff8a5a ffffff
late|Last train|hat conductor,face tash,back clock|low ffc62b 5a1f3a 0d0a16
empty|Nobody home|hat exit,face window,back door,shoe slip|fall c9b36a 1f8a5a fff3cc
body|Spare parts|hat brain,face more,back lungs|rise c8413f ffb0a0 fff2c8`.split('\n').map(l => { const [id, name, parts, fx] = l.split('|'), [how, ...c] = fx.split(' '); return { id, name, parts: parts.split(',').map(p => p.split(' ')), how, colors: c.map(q => parseInt(q, 16)) }; });
  const wears = (w, s) => s.parts.every(([k, v]) => String(w[k]) === v), setOf = w => SETS.find(s => wears(w, s)) || null;
  return { PAY: 500, SHOES, SETS, wears, setOf };
})();
