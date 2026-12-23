# Building stages for Driftline

Driftline is a third-person parkour game about flow: run, slide, dash, wall kick, launch, climb and fall through an endless vertical voxel world.
The map is the star. The player should never feel they have seen a structure before.

## How a stage plugs in
Each library is a plain script, `st_*.js`, wrapped in one `{ }` block:

    {
      const A = World.add;
      A('quad', 'Unique name', { tags: ['climb'], w: 1, skill: 1 }, s => { s.box(0, 0, -1, 20, 20, 0, 'top'); });
    }

Every build must be a pure function of `s` (use only s.r, s.chance, s.int, s.num, s.pick for randomness; never Math.random or outside state), so places rebuild identically.

## Units and the player
Metres. The player is 1.8 tall, 0.84 wide. Run 12.5 m/s, slides 40-60 m/s.
- One jump rises 3.2 m. Jump plus ledge grab climbs about 5 m (grab needs a flat top at least 1 m deep with clear air above). A running jump clears about 13 m level.
- 4 air jumps (+3 m each) and 4 dashes (about 9 m each), which recharge in seconds. Wall kicks off any vertical face; `wall` material marks the ones that are meant for it. Facing walls 6-8.5 m apart can be kicked up.
- Ramps up to 40 degrees run smoothly. Steeper than 41 drains the player and slides them down (never use that by accident).
- Leave at least 2.4 m of headroom wherever people run, 3 m where they jump.
- Head-on into a wall above 27 m/s ragdolls the player. Never end a fast line in a wall without an opening, a kicker or a kick wall.

## Coordinates and volumes
`a`, `b` horizontal, `h` height above the deck/start. Things outside the volume are trimmed and linted.
| role | where | volume | must do |
|---|---|---|---|
| quad | a corner of an island. The island's floor (h = 0) runs along a<0 and b<0; it is adjacent to you for b in 0..s.edgeB on the a=0 side and a in 0..s.edgeA on the b=0 side (7-15 m each). | a,b 0..46, h -14..s.top (24, 68 or 110) | connect to that edge: something reachable near the origin |
| float | alone in empty air | a,b 0..46, h -14..24 | be a fun thing to land on, kick off or fly through |
| tower | one 48 m storey of an endless tower, centred on 0,0. The engine already places: a landing deck at a -34..-24, b -24..24, top h=0; another at a 24..34, top h=24; tunnel floors at a -24..24, b 1..11, tops h=0 and h=24. The next storey's first deck is at a -34..-24, top h=48. | a -34..34, b -50..50, h 0..48 | offer a skilful, readable way from (-29,h0) to (29,h24) and on to (-29,h48). Keep b 0.5..11.5 clear at h 0..8.5 and 24..32.5 for the whole length (slides shoot through; the engine deletes blocks there). No chains of bounce pads. |
| route | crossing between two islands | a 0..s.gap (about 66-84), b -5.5..5.5, h about min(0,dy)-12 .. max(0,dy)+18 | get from (0,0) to (s.gap, h = s.dy). s.y(t) is the straight line height at t = 0..1 |
| slide | from a high island to a low one | a 0..s.gap, b -7..7, h -s.drop-12..16 | a fast unbroken-feeling ride from (0,h0) to (s.gap, h=-s.drop). Use s.path (below) or your own s.ramp calls with material 'slide' |
| hub | the island's own shape. The engine lays a cross-shaped floor: |b|<=15 for the full a length, |a|<=15 for the full b length, top h=0. | a -s.hx..s.hx, b -s.hz..s.hz, h -22..24+ | undersides, rims, corner fillets, overhead pieces. Nothing at h 0..9 inside |b|<13 or |a|<13 (slide lanes) |

## Toolkit (`s`)
- `s.box(a0,b0,h0, a1,b1,h1, mat, opts)` solid block between two corners. opts: `{thin:true}` for trunks/poles (camera ignores them).
- `s.deco(...)` same but no collision. Use for small detail, thin things, hanging things. Blocks smaller than about 2.6 m radius vanish at distance, so silhouettes need big blocks.
- `s.ramp('a'|'b', p0,h0, p1,h1, q0,q1, mat)` slope along one axis from p0 to p1, spanning q0..q1 across.
- `s.pad(a,b,h, rise, size)` bounce pad throwing you `rise` metres. Use sparingly, as one beat in a line. Repeat bounces get weaker unless the player does something skilful between them or times a jump on contact.
- `s.kicker(a,b,h,[1,0], size, pow)` 10 m launch ramp; arrival speed becomes height.
- `s.boost(a0,b0,a1,b1,h,[1,0], speed)` floor strip that speeds the player along. Needs floor under it.
- `s.hoop(a,b,h, axis, radius)` fly-through ring: speed, a dash and an air jump. axis 'a','b','h'.
- `s.wind(a0,b0,h0,a1,b1,h1,[va,vb,vh])` wind volume, e.g. [0,0,16] is an updraft.
- `s.tree(a,b,h,scale)`; `s.r() s.chance(p) s.int(lo,hi) s.num(lo,hi) s.pick(list)`.
- `s.hard` 0 easy .. 1 hard: scale gaps, widths and heights with it. `s.top`, `s.bottom`, `s.edgeA`, `s.edgeB`, `s.gap`, `s.dy`, `s.drop`, `s.hx`, `s.hz`, `s.g` (the region genome).
- slide only: `s.path({n, lip, run, wide:t=>m, shift:t=>m, skip:t=>bool, y:t=>h, m})` lays the whole slide; afterwards `s.y(t)` gives its height. wide <= 12, |shift| + wide/2 <= 7.
Materials (always by name, so regions can recolour): top body leaf accent alt trim stone wood white dark glow glass, and the signal ones: wall (kick it), slide (blue, fast), up (yellow), boost (cyan). Never use signal materials for decoration. No raw colours unless there is a real reason.

## What good looks like
- **Each build is a grammar, not a model.** Make several independent discrete choices (layout, topology, symmetry, count, direction, which optional parts exist, what crowns it) and then continuous ones. Two seeds of one stage should look like different places, not the same place resized.
- Readable from 60 m away: a strong silhouette first, detail second.
- A clear line through it: way in, a middle that asks for a move, a payoff (view, launch, hoop, shortcut, way back to the island). Fast players should find a faster line.
- Forgiving when s.hard is low, demanding when high.
- Blocks only: no spikes or pointed shapes. Prefer coordinates on whole or half metres.
- Budget: at most about 60 solid blocks and 60 deco on average (hard cap 170 each), build time under 0.5 ms.
- Never overlap two coplanar faces of different materials (they flicker). Offset by 0.1 or butt them together.

## The lab
`http://localhost:8123/lab.html?f=st_yours.js` (the server is already running; reload to pick up edits). In the page console / javascript tool:
- `JSON.stringify(Lab.check())` checks every stage in your file over 40 seeds; `Lab.check('Name', 80)` one of them. Look at: lint must be {} ; unique should be 40/40; easy/all = share of surfaces reachable (all should be >= 0.85 for things meant to be stood on); goals (tower, route) `any` must be 1; ride (slide) ok 1, crash 0.
- `Lab.show('Name', 9)` nine seeds of one stage; `Lab.sheet([], seed)` all of yours at one seed; `Lab.region('Name', 2)` a region in the real world. Then take a screenshot.
The reach numbers are a rough model. Judge the photos too.