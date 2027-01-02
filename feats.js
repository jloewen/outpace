// Goals, and what they unlock. Half of what the runner can wear is won here by skill or exploring, the other half in the slot machine (shop.js).
const Feats = (() => {
  // Two goals for each of these, by level category: all of it, or a first part of it. The ids are older than the categories, so nobody loses a goal they had
  const CAT = { run: ['run', 'Speed'], dash: ['run', 'Speed', 8, 5], slide: ['down', 'Slides and drops'], wall: ['up', 'Walls and climbs'], climb: ['up', 'Walls and climbs', 6, 4], fall: ['down', 'Slides and drops', 7, 4], hoop: ['air', 'Air'], bounce: ['air', 'Air', 7, 4], route: ['route', 'Big maps'], rail: ['rails', 'Rails'], surf: ['surf', 'Surf'] };
  // What a few goals are for. The rest take the next thing from POOL
  const PRIZE = { ipad: 'back boombox', 'surf:all': 'shoe flip', 'surf:gold': 'hat ship', 'rail:all': 'shoe skates', 'rail:gold': 'shoe rocket', rails50: 'shoe roller', tricks: 'wow twirl', tricks2: 'shoe clown', drifts: 'shoe football', ceils: 'shoe hover', jobs: 'shoe boots', jobs2: 'shoe winged', kit: 'wow guitar', levels20: 'fin 1', silver20: 'fin 2', km100: 'fin 9', cl200: 'fin 8', gold40: 'fin 16', prism25: 'fin 6', hoops3: 'fin 7', lights3: 'fin 14', first: 'hat grad', 'run:all': 'hat bunny', 'dash:all': 'hat fox', 'slide:all': 'hat santa', 'wall:all': 'hat ninja', 'climb:all': 'hat antlers', 'fall:all': 'hat cat', 'hoop:all': 'hat halo', 'bounce:all': 'hat shroom', 'route:all': 'hat pirate', combo5: 'pat 9', combo10: 'pat 11', flow30: 'cut 15', sonic: 'hat viking', warp: 'hat saucer', perfect: 'pat 10', kicks: 'hat horns', rings: 'cut 7', clean: 'hat duck', gold: 'hat crown', prism: 'hat unicorn', prisms: 'hat cube', rival: 'hat mouse', zones: 'hat cowboy', high: 'hat moon', deep: 'hat miner', build: 'hat hard',
    'climb:gold': 'hat plane', marathon: 'back flag', nodash: 'back shell', nodash10: 'back jet', all: 'back wings', prismall: 'hat emperor', falls: 'back balloon', crash: 'face nose', photo: 'hat visor', lights: 'hat candle', pads: 'hat frog', place1: 'back tanks', place2: 'hat campfire', place3: 'hat planet', place4: 'pat 25', place5: 'trail 17', place6: 'back phoenix', statue: 'hat castle', night: 'trail 13', ouch: 'face skull', spins: 'face monocle', coins: 'trail 15', warp2: 'face laser', deep2: 'face snork', high2: 'hat storm', goldall: 'back sword', ledges: 'back rod', hoops: 'back prop' };
  const POOL = 'face tash,cut 4,hat straw,pat 7,back satchel,hat bowler,trail 2,face round,hat party,cut 6,hat chef,pat 8,hat bobble,back shield,cut 8,hat sailor,face mask,pat 12,hat bear,trail 6,back bow,hat trilby,cut 9,face patch,hat flower,pat 13,back key,hat fin,trail 8,cut 16,hat knight,face whisk,pat 15,hat spikes,back spines,cut 17,trail 10,hat quill,pat 16,back katana,cut 12,hat laurel,trail 12,face beard,hat drake,cut 19,back bat,pat 17,hat rocket,trail 3,cut 22'.split(',');
  // id | name | what to do | total to reach, and what is counted. A * makes it rare: only those pop up in the game. A ? keeps it secret
  const LIST = [...`first|Class dismissed|Finish First Steps
levels5|Finding your feet|Finish 5 levels|5 levels
levels15|Getting about|Finish 15 levels|15 levels
levels20|Regular|Finish 20 levels|20 levels
levels30|Halfway there|Finish 30 levels|30 levels
all|Every last one|Finish every level|0 levels*
silver10|Silver lining|Earn silver or better in 10 levels|10 silver
silver20|Polished|Earn silver or better in 20 levels|20 silver
silver40|Silver service|Earn silver or better in 40 levels|40 silver
gold|Gold rush|Earn gold or better in 10 levels|10 gold
gold25|Gold standard|Earn gold or better in 25 levels|25 gold
gold40|Bullion|Earn gold or better in 40 levels|40 gold*
goldall|Midas|Earn gold or better in every level|0 gold*
prism|One of a kind|Earn a prism medal|1 prism
prism10|Bright spark|Earn 10 prism medals|10 prism*
prism25|Split the light|Earn 25 prism medals|25 prism*
prisms|Every color|Earn a prism medal in every category|5 prismcats*
prismall|Untouchable|Earn a prism medal in every level|0 prism*
combo5|Warming up|Reach a combo of 5
combo10|Full flow|Reach a combo of 10
flow30|Never let go|Hold a combo of 10 for 20 seconds
flow60|In the zone|Hold a combo of 10 for a whole minute|*
sonic|Boom|Break the sound barrier
hyper|Hyperspeed|Reach a speed of 106
warp|Way too fast|Reach a speed of 130
warp2|Off the scale|Reach a speed of 165|*
perfect|In the pocket|Land 5 perfect dashes in a row
perfect10|Metronome|Land 10 perfect dashes in a row|*
pd100|Good timing|Land 100 perfect dashes|100 pd
pd1000|Clockmaker|Land 1,000 perfect dashes|1000 pd
kicks|Pinball|Do 8 wall jumps without landing
kicks14|Off the walls|Do 14 wall jumps without landing|*
wj200|Wall to wall|Do 200 wall jumps|200 wj
wj1500|Spider|Do 1,500 wall jumps|1500 wj
rings|Threading|Fly through 12 hoops without landing
rings30|Needle's eye|Fly through 30 hoops without landing|*
hoops|Ring collector|Fly through 250 hoops|250 hp
hoops2|Ring hoarder|Fly through 2,000 hoops|2000 hp
hoops3|Lord of the rings|Fly through 5,000 hoops|5000 hp*
pads|Spring in your step|Bounce on 100 pads|100 pads
pb50|Right on time|Land 50 perfect bounces|50 pb
cl50|Soft landing|Land cleanly 50 times|50 cl
cl200|Smooth|Land cleanly 200 times|200 cl
cl500|Like a feather|Land cleanly 500 times|500 cl
ledges|Hanging about|Grab 50 ledges|50 led
lights|Follow the lights|Touch 1,000 lights|1000 lit
lights2|Lamplighter|Touch 10,000 lights|10000 lit
lights3|Northern lights|Touch 25,000 lights|25000 lit*
km10|Out for a run|Travel 10 kilometers|10 km
marathon|Marathon|Travel 42 kilometers|42 km
km100|Long way round|Travel 100 kilometers|100 km
km250|Round the block|Travel 250 kilometers|250 km
ipad|iPad Kid|Hit a vape during a run and finish the level in Prism time
clean|Not a scratch|Finish any level but First Steps with no falls, crashes or missed gates|1 cleans
clean10|Tidy|Do that in 10 different levels|10 cleans
clean30|Spotless|Do that in 30 different levels|30 cleans*
nodash|Legs only|Finish any level but First Steps without dashing|1 nodash
nodash10|Who needs it|Finish 10 different levels without dashing|10 nodash
rival|Beat yourself|Beat your own ghost by a second or more|1 rival
rival10|Your own worst enemy|Beat your own ghost by a second or more, 10 times|10 rival
zones|Wanderer|Find 40 zones in the sandbox|40 zones
zones200|Cartographer|Find 200 zones in the sandbox|200 zones
high|Cloud nine|Climb 400 meters up in the sandbox
high2|Thin air|Climb 1,200 meters up in the sandbox|*
deep|Down under|Drop 400 meters down in the sandbox
deep2|Rock bottom|Drop 2,000 meters down in the sandbox|*
build|Architect|Finish a level you built
replay|For the record|Save a replay|1 replays
photo|Say cheese|Take a picture in photo mode|1 photos
coins|Deep pockets|Earn 5,000 coins|5000 coins
coins2|Tycoon|Earn 25,000 coins|25000 coins
spins|Feeling lucky|Pull the slot machine 25 times|25 spins
spins2|One more go|Pull the slot machine 250 times|250 spins
falls|Gravity wins|Fall off 100 times|100 falls
crash|Ouch|Crash 50 times|50 crash
rails50|Rail rider|Get on 50 rails|50 rl
tricks|Show-off|Land 25 tricks|25 tk
tricks2|Circus act|Land 300 tricks|300 tk*
drifts|Sideways|Finish 20 drifts that pay|20 df
ceils|Fly on the ceiling|Run along a ceiling 10 times|10 ce
jobs|Odd jobs|Finish 10 races, deliveries or high jumps in the sandbox|10 jobs
jobs2|Errand runner|Finish 100 races, deliveries or high jumps in the sandbox|100 jobs*
kit|Dressed for it|Wear a whole matching set
place1|Deep end|Ring the drowned bell, somewhere in the sandbox|*?
place2|Still warm|Sit by the campfire nobody lit, somewhere in the sandbox|*?
place3|Look up|Stand under the ringed moon, somewhere in the sandbox|*?
place4|Star map|Find the shrine of stars, somewhere in the sandbox|*?
place5|Wishbone|Cross the circle of falling stars, somewhere in the sandbox|*?
place6|It was real|Find the firebird's nest, the rarest place in the sandbox|*?
beathim|Beginner's luck|Win the game that nobody explained|*?1 beathim
statue|Statue|Stand perfectly still for two minutes in the sandbox|?
night|Night owl|Play between three and four in the morning|?
ouch|That left a mark|Crash into a wall at a speed of 90 or more|?`.split('\n')].map(l => { let [id, name, how, x = ''] = l.split('|'); const rare = x.includes('*'), secret = x.includes('?'), [goal, stat] = x.replace(/[*?]/g, '').split(' '); return { id, name, how, rare, secret, stat: stat || '', goal: +goal || 0 }; });
  { const at = LIST.findIndex(f => f.id === 'combo5'), more = []; for (const c in CAT) { const [k, n, a, g] = CAT[c]; more.push({ id: c + ':all', name: n + (a ? ' regular' : ' done'), how: a ? `Finish ${a} levels in ${n}` : `Finish every level in ${n}`, stat: k + '.done', goal: a || 0 }, { id: c + ':gold', name: n + (g ? ' talent' : ' ace'), how: g ? `Earn gold or better in ${g} levels in ${n}` : `Earn gold or better in every level in ${n}`, stat: k + '.gold', goal: g || 0, rare: true }); } LIST.splice(at, 0, ...more); }
  for (const f of LIST) { [f.kind, f.what] = (PRIZE[f.id] || POOL.shift() || 'hat cap').split(' '); }
  // The hard ones pay out the strangest things. What each used to give is kept in f.was, so nobody loses anything they had won
  const BETTER = { prismall: 'hat hole', goldall: 'back arms', all: 'back door', flow60: 'face scan', high2: 'hat abduct', rings30: 'back portal', kicks14: 'back legs', perfect10: 'hat disco', prism10: 'hat atom', clean30: 'hat hand', 'run:gold': 'hat goose', 'dash:gold': 'hat load', 'slide:gold': 'back sub', 'wall:gold': 'hat mini', 'climb:gold': 'hat house', 'fall:gold': 'back anchor', 'hoop:gold': 'hat alien', 'bounce:gold': 'hat toaster', 'route:gold': 'hat cursor' };
  for (const f of LIST) if (BETTER[f.id]) { f.was = f.kind + ' ' + f.what; [f.kind, f.what] = BETTER[f.id].split(' '); }
  const FREE = new Set('shoe none,shoe sneak,shoe high,sad usual,sad sit,sad shrug,joy usual,joy wave,joy bow,wow usual,wow knee,fin 0,hat none,hat cap,hat back,hat beanie,hat band,face none,face shades,back none,back pack,cut 0,cut 1,cut 2,cut 3,pat 0,pat 1,pat 4,trail 0,trail 1'.split(',')), FROM = new Map(LIST.map(f => [f.kind + ' ' + f.what, f]));
  // ---------- the slot machine's half, by how rare it is ----------
  const TIERS = [{ id: 'c', name: 'Common', odds: 0.3, back: 15 }, { id: 'u', name: 'Uncommon', odds: 0.14, back: 30 }, { id: 'r', name: 'Rare', odds: 0.05, back: 80 }, { id: 'e', name: 'Epic', odds: 0.012, back: 250 }, { id: 'l', name: 'Legendary', odds: 0.0015, back: 1500 }], RANK = {};
  'fin 5,fin 4,hat error,back ghosty,face screen,trail 18,trail 14,pat 26'.split(',').forEach(k => { RANK[k] = 4; }); 'shoe fish,shoe spring,wow chopper,fin 11,fin 12,hat fish,hat volcano,hat brain,hat eyeball,face cyclops,back mill,hat gem,back wings,back sword,hat emperor,trail 19,trail 20,hat arch,back sat,trail 16,face oni,hat ship,cut 25,pat 20'.split(',').forEach(k => { RANK[k] = 3; });
  'shoe moon,shoe flip,shoe armor,wow robot,wow zen,fin 13,fin 15,hat stack,hat periscope,hat signal,face gum,face goog,face liar,back clock,back fishy,back moai,back fridge,hat octopus,hat penguin,hat tv,hat dish,hat sunny,back guitar,back bunch,back fairy,back teddy,trail 9,pat 21,cut 13,cut 21,face stereo,hat wizard,hat jester,pat 24'.split(',').forEach(k => { RANK[k] = 2; });
  'shoe bunny,shoe duck,shoe plat,shoe elf,joy disco,joy flex,wow star,fin 3,fin 10,hat plunger,hat noodles,hat melon,face deal,face grin,face tongue,back bubble,back magnet,hat robot,hat pineapple,hat teapot,hat witch,hat elf,hat cake,hat burger,hat pumpkin,hat box,hat star,hat alarm,back umbrella,back boombox,back brush,trail 5,trail 7,trail 11,pat 22,pat 23,cut 12,cut 14,cut 20,cut 23,face beak,face band,face bandit,hat snail,hat sushi'.split(',').forEach(k => { RANK[k] = 1; });
  // Bought with stars once you are far enough: name -> level, stars. The further you have to go, the less it makes sense
  const STARRY = new Map([['hat funnel', [3, 2]], ['face zip', [4, 2]], ['back ladder', [5, 3]], ['hat toe', [6, 3]], ['face ants', [7, 3]], ['hat tap', [8, 4]], ['back spit', [9, 4]], ['hat ham', [10, 4]], ['face drawer', [11, 5]], ['back fount', [12, 5]], ['hat clerk', [13, 5]], ['face pipe', [14, 5]], ['hat bath', [15, 6]], ['back coffin', [16, 6]], ['hat fingers', [17, 6]], ['face window', [18, 6]], ['back hands', [20, 7]], ['hat cage', [21, 7]], ['hat cloud', [22, 7]], ['back lungs', [24, 8]], ['face reach', [26, 8]], ['hat lobster', [28, 9]], ['hat melt', [30, 9]], ['back heart', [32, 10]], ['face more', [34, 10]], ['hat mouth', [36, 10]], ['hat kidneys', [38, 11]], ['face apple', [40, 11]], ['back twin', [43, 12]], ['hat wake', [46, 12]], ['hat meter', [50, 13]], ['back skin', [54, 14]], ['hat council', [60, 16]], ['back god', [70, 20]]]), starry = (kind, what) => STARRY.get(kind + ' ' + what);
  const SLOT = [[], [], [], [], []]; for (const kind in Wear.KINDS) Wear.KINDS[kind].forEach((_, k) => { const what = String(Wear.keyOf(kind, k)), key = kind + ' ' + what; if (!FREE.has(key) && !FROM.has(key) && !STARRY.has(key)) SLOT[RANK[key] || 0].push({ kind, what }); });
  // One thing for each level, hidden somewhere in it. These are in no machine and no list of goals: level -> kind and name
  const HIDE = Object.fromEntries('first:hat top,dunes:hat bobble,rooftops:hat tiara,oval:hat chef,domino:hat beret,ripple:hat antenna,railhead:hat goggles,kites:hat afro,overdrive:hat sprout,piano:hat cone,flight:hat bucket,baggage:hat deer,slingshot:hat officer,reshuffle:hat laurel,toadstools:hat lamp,checkmate:hat icecream,bean:hat carrot,stunt:hat storm,train:face round,dragon:face goatee,driftwood:face patch,leaves:face brows,monorail:back bat,clock:back katana,highrise:shoe wellies,harbour:hat phones,morning:shoe sandal,figure:shoe ballet,playhouse:shoe paws,steps:sad kick,crossroads:sad stomp,drillbit:joy march,junction:wow worldtop,coaster:cut 6,aqueduct:cut 10,expresslane:cut 18,funicular:cut 22,pipeline:pat 2,swingshift:pat 5,bobsled:pat 8,shelves:pat 14,switchyard:pat 16,bridge:pat 18,breaker:trail 2,drain:trail 4,loom:hat elf,orbit:hat burger,turntable:hat pumpkin,undertow:hat robot,monkeybars:hat plane,pinball:hat sushi,rushhour:hat star,crane:hat plunger,drums:hat melon,kelp:face bandit,speedbowl:face grin,well:face tongue,scaffold:back umbrella,skyline:back bubble,upsidedown:shoe plat,drop:shoe bunny,glider:joy flex,grandprix:wow star,shapeshift:cut 14,skyhook:cut 23,falls:pat 23,abbey:trail 7,corkscrew:hat dish,railgun:hat octopus,haul:hat tv,sugar:hat signal,firefly:hat periscope,hourglass:face goog,stones:hat donut,whiteout:face gum,canyon:back guitar,moonwalk:back teddy,slipstream:back moai,works:back clock,snake:shoe armor,bounce:wow zen,lightspeed:cut 21,meteor:pat 24,popcorn:hat gem,nightshift:hat fish,luge:hat eyeball,redline:face oni,meltdown:back wings,riptide:back sat,longwave:shoe spring,bamboo:wow chopper,livewire:pat 20,fleet:trail 19,halo:face screen,jelly:pat 26,maelstrom:trail 18'.split(',').map(q => q.split(':')));
  const ODDLY = { 'hat exit': 'Behind a door that looks wrong', 'hat conductor': 'Inside the train', 'hat pillow': 'At the end of a dream' }; for (const l of SLOT) for (let i = l.length; i--;) if (ODDLY[l[i].kind + ' ' + l[i].what]) l.splice(i, 1);
  const WHERE = new Map(Object.entries(HIDE).map(([id, k]) => [k, id])); for (const l of SLOT) for (let i = l.length; i--;) if (WHERE.has(l[i].kind + ' ' + l[i].what)) l.splice(i, 1);
  const rankOf = (kind, what) => RANK[kind + ' ' + what] || 0;

  let got = {}, S = { stat: {} }, tell = () => {}, dash = 0, kick = 0, ring = 0, hurt = 0, flow = 0, dashed = 0, still = 0, fast = 0, vaped = false, dev = false;
  const has = id => !!got[id], give = id => { if (got[id]) return; got[id] = 1; const f = LIST.find(f => f.id === id); if (f) { S.news = (S.news || 0) + 1; tell(f); } };
  const total = f => f.goal || (f.stat === 'levels' || f.stat === 'gold' || f.stat === 'prism' ? Levels.order().length : f.stat.includes('.') ? Levels.CATS.find(c => c[0] === f.stat.split('.')[0]).levels().length : 1), count = f => Math.min(total(f), Math.floor(S.stat[f.stat] || 0));
  const byStat = {}; for (const f of LIST) if (f.stat) (byStat[f.stat] = byStat[f.stat] || []).push(f);
  const put = (k, v) => { S.stat[k] = v; for (const f of byStat[k] || []) if (!got[f.id] && v >= total(f)) give(f.id); }, add = (k, n = 1) => put(k, (S.stat[k] || 0) + n);
  // Things that happen while you play. Nothing counts while the movement settings are changed
  function event(e, d) {
    if (e === 'vape') vaped = true; if (e === 'dash') dashed++; if (e === 'perfect') { if (d === 'dash') { add('pd'); if (++dash >= 5) give('perfect'); if (dash >= 10) give('perfect10'); } else if (d === 'pad') add('pb'); else if (d === 'land') add('cl'); } else if (e === 'miss' || e === 'crash') { dash = 0; if (e === 'crash') { hurt++; add('crash'); if (fast >= 90) give('ouch'); } }
    if (e === 'walljump' || (e === 'perfect' && d === 'wall')) { add('wj'); if (++kick >= 8) give('kicks'); if (kick >= 14) give('kicks14'); } if (e === 'hoop') { add('hp'); if (++ring >= 12) give('rings'); if (ring >= 30) give('rings30'); }
    if (e === 'grind') add('rl'); if (e === 'trickDone') add('tk'); if (e === 'drift') add('df'); if (e === 'ceil') add('ce'); if (e === 'pad') add('pads'); if (e === 'grab') add('led'); if (e === 'light') add('lit'); if (e === 'fall') add('falls');
    if (e === 'land' || e === 'grab' || e === 'crash' || (e === 'perfect' && d === 'land')) kick = ring = 0; if (e === 'combo') { if (d.level >= 5) give('combo5'); if (d.level >= 10) give('combo10'); }
  }
  let far = 0; function step(p, speed, dt, zones) {
    fast = Math.max(speed, fast - dt * 200); if (speed >= 82) give('sonic'); if (speed >= 106) give('hyper'); if (speed >= 130) give('warp'); if (speed >= 165) give('warp2'); flow = p.combo >= 9.99 || (flow && p.combo >= 9) ? flow + dt : 0; if (flow > 20) give('flow30'); if (flow > 60) give('flow60');
    far += speed * dt; if (far > 100) { add('km', far / 1000); far = 0; if (!got.night && new Date().getHours() === 3) give('night'); }
    if (zones === undefined) return; if (zones >= 40 && (S.stat.zones || 0) < zones) put('zones', zones); if (p.ground) { const y = p.p.y; if (y > 400) give('high'); if (y > 1200) give('high2'); if (y < -400) give('deep'); if (y < -2000) give('deep2'); } still = speed < 0.05 && p.ground ? still + dt : 0; if (still > 120) give('statue');
  }
  function start() { vaped = false; hurt = dash = kick = ring = flow = dashed = still = 0; }
  // o: { d: the level, run, gain: seconds taken off your best, time: d => your time, medal: d => its medal }
  function finish(o) {
    if (o.d.mine) return give('build'); add('fin'); if (vaped && o.now === 'Prism') give('ipad'); if (o.d.id === 'first') give('first'); else { if (!hurt && !o.run.falls && !o.run.misses) { S.clean[o.d.id] = 1; put('cleans', Object.keys(S.clean).length); } if (!dashed) { S.nodash[o.d.id] = 1; put('nodash', Object.keys(S.nodash).length); } } if (o.gain >= 1) add('rival'); tally(o);
  }
  function tally(o) {
    let done = 0, silver = 0, gold = 0, prism = 0, cats = 0; for (const c of Levels.CATS) { let a = 0, g = 0, p = 0; for (const d of c.levels()) { if (!o.time(d)) continue; a++; const m = o.medal(d); if (m === 'Prism') p++; if (m === 'Prism' || m === 'Gold') g++; if (m && m !== 'Bronze') silver++; } done += a; gold += g; prism += p; if (p) cats++; put(c[0] + '.done', a); put(c[0] + '.gold', g); }
    put('levels', done); put('silver', silver); put('gold', gold); put('prism', prism); put('prismcats', cats);
  }
  // What you still have to do to wear something, or '' if you may
  const mine = (kind, what) => { const key = kind + ' ' + what, f = FROM.get(key); return FREE.has(key) || !!got[kind + ':' + what] || (f ? !!got[f.id] : false); };
  const lock = (kind, what) => { if (dev || mine(kind, what)) return ''; const key = kind + ' ' + what, f = FROM.get(key), st = STARRY.get(key), hid = WHERE.get(key); if (st) return 'Level ' + st[0] + ' and ' + st[1] + ' stars'; if (ODDLY[key]) return ODDLY[key]; if (hid) return 'Hidden somewhere in ' + Levels.list.find(d => d.id === hid).name; return f ? f.secret ? 'A secret goal unlocks this' : f.how : TIERS[rankOf(kind, what)].name + ' prize in the slot machine'; };
  return { HIDE, STARRY, starry, LIST, TIERS, SLOT, has, give, event, step, start, finish, tally, lock, mine, total, count, add, rankOf, prize: f => Wear.nameOf(f.kind, f.what), won: (kind, what) => { got[kind + ':' + what] = 1; }, get dev() { return dev; }, set dev(v) { dev = v; }, load(o, state, f) { got = o; S = state; for (const k of ['stat', 'clean', 'nodash']) if (!S[k] || typeof S[k] !== 'object') S[k] = {}; tell = f; } };
})();
