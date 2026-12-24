// Goals: things worth doing well, each with something to wear at the end. All of them are about skill or exploring, none about hours.
const Feats = (() => {
  // id | what it's called | what to do | prize: hat, cut or pat, then which one
  const LIST = `first|Class dismissed|Finish First Steps|hat grad
run|Hare|Finish every Running level|hat bunny
dash|Quick fox|Finish every Dashing level|hat fox
slide|Snowed under|Finish every Sliding level|hat santa
wall|Wall crawler|Finish every Wall running level|hat ninja
climb|Mountain goat|Finish every Climbing level|hat antlers
fall|On your feet|Finish every Falling level|hat cat
hoop|Ringleader|Finish every Hoops level|hat halo
bounce|Springy|Finish every Bouncing level|hat shroom
wind|Light as paper|Finish every Wind level|hat plane
route|Off the map|Finish every Routes level|hat pirate
combo5|Warming up|Reach a combo of 5|pat 9
combo10|Full flow|Reach a combo of 10|pat 11
flow30|Never let go|Hold a combo of 10 for 20 seconds|cut 15
sonic|Boom|Break the sound barrier|hat viking
warp|Way too fast|Reach a speed of 130|hat saucer
perfect|In the pocket|Land 5 perfect dashes in a row|pat 10
kicks|Pinball|Do 8 wall jumps without landing|hat horns
rings|Threading|Fly through 12 hoops without landing|cut 7
clean|Not a scratch|Finish any level but First Steps with no falls, crashes or missed gates|hat duck
gold|Gold rush|Earn gold or better in 10 levels|hat crown
prism|One of a kind|Earn a prism medal|hat unicorn
prisms|Every colour|Earn a prism medal in every category|hat cube
rival|Beat yourself|Beat your own ghost by a second or more|hat mouse
zones|Wanderer|Find 40 zones in the sandbox|hat cowboy
high|Cloud nine|Climb 400 metres up in the sandbox|hat moon
deep|Down under|Drop 400 metres down in the sandbox|hat miner
build|Architect|Finish a level you built|hat hard`.split('\n').map(l => { const [id, name, how, prize] = l.split('|'), [kind, what] = prize.split(' '); return { id, name, how, kind, what }; });
  let got = {}, tell = () => {}, dash = 0, kick = 0, ring = 0, hurt = 0, flow = 0;
  const has = id => !!got[id], give = id => { if (got[id]) return; got[id] = 1; tell(LIST.find(f => f.id === id)); };
  // Things that happen while you play. Nothing counts while the movement settings are changed
  function event(e, d) {
    if (e === 'perfect' && d === 'dash') { if (++dash >= 5) give('perfect'); } else if (e === 'miss' || e === 'crash') { dash = 0; if (e === 'crash') hurt++; }
    if (e === 'walljump' || (e === 'perfect' && d === 'wall')) { if (++kick >= 8) give('kicks'); } if (e === 'hoop' && ++ring >= 12) give('rings');
    if (e === 'land' || e === 'grab' || e === 'crash' || (e === 'perfect' && d === 'land')) kick = ring = 0; if (e === 'combo') { if (d.level >= 5) give('combo5'); if (d.level >= 10) give('combo10'); }
  }
  function step(p, speed, dt, zones) { if (speed >= 82) give('sonic'); if (speed >= 130) give('warp'); flow = p.combo >= 9.99 || (flow && p.combo >= 9) ? flow + dt : 0; if (flow > 20) give('flow30'); if (zones === undefined) return; if (zones >= 40) give('zones'); if (p.p.y > 400 && p.ground) give('high'); if (p.p.y < -400 && p.ground) give('deep'); }
  function start() { hurt = dash = kick = ring = flow = 0; }
  // o: { d: the level, run, gain: seconds taken off your best, time: d => your time, medal: d => its medal }
  function finish(o) {
    if (o.d.mine) return give('build'); if (o.d.id === 'first') give('first'); else if (!hurt && !o.run.falls && !o.run.misses) give('clean'); if (o.gain >= 1) give('rival');
    let gold = 0, every = true; for (const c of Levels.CATS) { const l = c.levels().filter(d => d.id !== 'first'); if (l.every(o.time)) give(c[0]); let p = false; for (const d of l) { const m = o.time(d) && o.medal(d); if (m === 'Prism' || m === 'Gold') gold++; if (m === 'Prism') p = true; } if (p) give('prism'); else every = false; } if (gold >= 10) give('gold'); if (every) give('prisms');
  }
  // What you still have to do to wear something, or '' if you may
  const lock = (kind, what) => { const f = LIST.find(f => f.kind === kind && f.what === String(what)); return !f || got[f.id] || got[kind + ':' + what] ? '' : f.how; };
  const prize = f => f.kind === 'hat' ? Wear.HATS.find(h => h[0] === f.what)[1] : Wear[f.kind === 'cut' ? 'CUTS' : 'PATS'][+f.what][0] + (f.kind === 'cut' ? ' scarf' : ' scarf pattern');
  return { LIST, has, give, event, step, start, finish, lock, prize, load(o, f) { got = o; tell = f; } };
})();