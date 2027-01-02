# OutPace

A third-person parkour game that runs in the browser: 96 levels in eleven categories (start with First Steps), an endless sandbox with secret places, a level designer, levels made on the spot, an About me page that shows how you play, a music editor, a corner screen to make your own, replays, 112 goals, a casino, 299 things to wear, 21 finish poses and 16 special finishes for their colors. Built with Three.js, no build step.

## Play it locally

On Windows, download `outpace.zip` from the latest release, unzip it, and double-click `OutPace.exe`. The game opens fullscreen in its own window (F11 switches to a normal window, and Quit game is in the menu). Plays with keyboard and mouse or a controller: it follows whichever you touched last. It uses the Edge engine that comes with Windows. Windows may say it doesn't recognize the app, because signing one costs money. Its source is in `launcher`, and you can also play without it (see below).

The launcher's source is `launcher/OutPace.cs`, and `launcher/build.ps1` builds it. To play in a browser instead, use `serve.ps1`:

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Any other static file server works too. Everything it needs is in the folder, so it plays without internet.

Nothing is saved behind your back: replays and clips are only kept when you say so. A small ghost of your best run is kept for each level, and Settings, Saves shows how much room everything takes, deletes ghosts and makes a backup.

## Where things are

| File | What it does |
| --- | --- |
| `index.html` | Page, menu and styles |
| `main.js` | Input, settings, menu, sound, game loop |
| `player.js` | Movement |
| `air.js`, `airhelp.js` | The body in the air: how it tumbles, goes feet first and lands, for you and for every ghost, and the words on its settings page |
| `bhop.js` | The B-hop settings page and the helper that shows when to jump and how to turn |
| `hopset.js`, `stamset.js` | The layout of those settings pages, and the Stamina page. All three pages only show in Dev mode |
| `plane.js` | The plane: a flat field for practicing hops (Explore, Sandbox) |
| `run.js` | Level timer, gates, the line of lights, and the record of a run that proves a medal time was really run |
| `levels.js`, `lv_a.js`, `lv_b.js`, `lv_c.js` | Level building tools, the menu categories and the nine hand-built levels |
| `kit.js` | Blocks, styles and scenery that levels are made from |
| `lv_d.js` | First Steps and the other levels made from those blocks, one line of text each |
| `lv_e.js` | Rails and moving things: their blocks and levels |
| `lv_f.js`, `lv_g.js` | Surf ramps, balloons, ropes, city blocks, doors that lead elsewhere, the surf and city levels, monuments |
| `surreal.js` | The huge things in the distance: creatures that stand and watch in some levels, and a train far off in the fog |
| `rivals.js`, `rivals_d.js` | The four rivals and their recorded runs, shown at the speed they were run |
| `ghosts.js` | Makes those runs, with the same controls and rules as a player. The game does not load it |
| `endless.js` | The endless run |
| `tricks.js` | The 22 tricks and the page where you pick three |
| `film.js` | Draws the moving level pictures from the level itself |
| `darkroom.js`, `later.js` | Keep the menus quick: pictures are made on a background thread, and slow work waits its turn |
| `mini.js` | The small preview beside the pointer when the big one has scrolled away |
| `map3.js` | The turning pixel maps of a level, and the picture where you put your launch point |
| `title.js` | The starting screen: which maps turn in the background, the wipes, and its lettering. `Title.add` takes more maps |
| `worlds.js` | Making your own sandbox: ready-made worlds, sky, rules and world codes |
| `events.js` | Sandbox weather, disasters, rare events and the items they leave |
| `home.js` | Your house: a building you walk around in that grows new rooms as you explore, its beds and its Casino door, and its page in the menu |
| `joins.js` | The rooms that turn into one bigger room when they stand side by side |
| `roof.js` | The roof, chimney and porch, made to fit whatever rooms the house has |
| `load.js` | The little course the loading screen builds |
| `furnish.js` | Building in the house, full screen: furniture, doors, rooms and colors. Drag things in, around and back |
| `rank.js` | Experience, levels and the stars you spend |
| `days.js` | The three daily tasks and the coins that fly when you collect |
| `finds.js` | The hidden thing in every level |
| `trainer.js` | The thirteen trainers, listed at the top of the levels they help with: a room and a short course for each move |
| `meter.js` | The live meter in a trainer: how close you are to the best angle, timing or speed |
| `flood.js` | The flood tower: 17 kinds of storey in 12 kinds of place |
| `records.js` | Results of everything timed or scored, with game version, world and rules, ready for a shared board |
| `courses.js` | Races you lay out yourself in the sandbox |
| `train.js` | The train in the sandbox, and the hatch in its roof |
| `nook.js` | The rooms behind doors that look slightly wrong, the long Casino hallway, and the inside of the train |
| `limbo.js` | The twelve endless places behind the doors of the hallway with no name. Each is one piece that repeats for ever. On the street with the houses you now and then see yourself cross the other road |
| `hills.js` | Behind the front door of those houses: green hills without an end, and a windmill every minute or two at full speed |
| `twin.js` | Copies of your own body that move when you move, the plain blocks, haze and sky the strange places are drawn with, and whether a spot is inside a block, which keeps the camera out of things |
| `dream.js` | The dream: go to sleep in a bed. Five places where turning round does not work the way it should |
| `guide.js` | What a locked thing is and how to open it, and one short card when something opens |
| `howto.js` | How to play: small moving scenes and a practice strip |
| `odd.js` | The faint drawings behind the menus, and the rare low hum. One switch in Dev mode |
| `dread.js` | Rare things far off in the sandbox, at the edge of what you see. Gone when you look. The one that swims past can be ridden |
| `prompt.js` | The small box that says what you can do here, for every place that has one |
| `seat.js` | Sitting on furniture, in the house and the Casino, and the things to smoke, there or in the middle of a run: how they burn down, and putting them away |
| `drink.js` | Ordering a drink at the empty Casino bars. If you smoke, one hand takes it out while the other lifts the glass |
| `mate.js` | Somebody else in your house, who runs when you talk to them |
| `stuff.js` | Furniture, art for the walls, cats and house codes |
| `titles.js` | Titles for under your name, and tips picked from how you play |
| `badge.js` | The player icon: pictures, borders and backgrounds |
| `social.js` | Leaderboards, friends, ghosts and sharing. A run is sent as the keys that were pressed, and played back before it counts |
| `net.js` | Playing together: the part a server will plug into. Two windows on one computer can already race (Settings, Dev mode, Test room) |
| `feedback.js` | The feedback page and its file |
| `find.js` | The search bar in the settings |
| `presets.js`, `tune.js` | Settings in one go, keys laid out like other games, and "Optimize for this computer", which times the game and asks before it changes anything |
| `tour.js` | The first-time tutorials: one list of words per page and place |
| `first.js` | Asks a new player how full the menus should be |
| `tiles.js` | The small moving pictures on the Overview and More tiles |
| `clips.js` | Sounds from your own files for the music editor |
| `sand.js` | Challenges in the sandbox: races, deliveries and high jumps |
| `gear.js`, `poses.js` | Shoes and matching sets, and the finish poses |
| `maker.js` | Level designer |
| `auto.js` | Auto generate level: puts a level together, has the test runner try it, and flies the camera through it. Also the sliders that stretch a level |
| `peek.js` | The moving preview beside World colors and World layout, worked out on its own thread |
| `about.js` | Counts what you do while you play, and draws the About me page |
| `feats.js` | Goals, what each one unlocks, and the slot machine's odds |
| `shop.js` | Coins, prizes, and the odds page |
| `prizes.js` | The Goals page and the trophy room |
| `casino.js` | The Casino: an endless dark hall, drawn by its own shader, that repeats without you noticing |
| `hall.js` | The Casino's floor plan, its rooms, signs and paths, the closed first room, the hallways beside it, and the rare endless rooms behind it |
| `tables.js`, `games2.js` | The games in the Casino, six of its own for each of the four floors, and the slot machines |
| `prove.js`, `bot.js` | The designer's "Can it be finished?" check, and playing a run back to see if its time is real |
| `three.min.js`, `fonts.js` | Three.js r150 (MIT) and the typefaces (SIL Open Font License), with the game's own blocky letters and numbers |
| `replay.js` | Recording, packing and playing back runs, and what a ghost does after the finish |
| `wear.js` | Everything to wear, and the wardrobe page |
| `him.js` | The one behind the wall at the end of the Casino hallway, and the game he plays with you. Its nine rules are at the top of the file |
| `hover.js` | What the small windows over numbers and buttons say, and bars that slide when they hold more than fits, and the frame that follows the pointer |
| `view.js` | Rendering, runner, effects, camera |
| `snug.js` | Keeps arms, head and scarf from going through hats, faces and things on the back |
| `mesh.js`, `worker.js` | Builds the world's shapes, on a background thread in the sandbox |
| `previews.js` | Level pictures in the menu |
| `gauge.js` | The speed and stamina display: its six looks, and lighting them up |
| `pad.js` | Controller: playing, moving through the menus, on-screen keyboard, and switching to whatever you touched last |
| `art.js` | The corner screen: its shows, frames, colors and effects, and the page where you change them |
| `songs.js` | The eight songs, every pattern and instrument, and the player's own song list |
| `studio.js` | Music editor |
| `palettes.js` | Colors |
| `world.js`, `mega.js`, `st_*.js` | The endless sandbox |
| `IDEAS.txt` | What could be added, changed or cut next |

## Making a level
Open Create, Level designer in the menu. You see the level from above, in 3D or from the side. Drag a block from the tray onto it, drag blocks about to move them, and drag them back to the tray to delete them, while the real level is rebuilt beside you. Details has a block's sliders, and More has the style, the finish check and the level code. Your levels are saved in the browser. Copy level code turns one into text you can send to someone, and Paste a level code adds it at the other end.

Built-in levels use the same blocks. One line in `lv_d.js` is one level: `gaps n5 g12 | slide L120 D36 >` means five platforms 12 m apart, a gate, a 120 m slide dropping 36 m, and a right-hand corner.
