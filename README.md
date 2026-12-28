# OutPace

A third-person parkour game that runs in the browser: 96 levels in eleven categories (start with First Steps), an endless sandbox with secret places, a level designer, levels made on the spot, an About me page that shows how you play, a music editor, a corner screen to make your own, replays, 111 goals, a casino, 297 things to wear, 21 finish poses and 16 special finishes for their colours. Built with Three.js, no build step.

## Play it locally

On Windows, download `outpace.zip` from the latest release, unzip it, and double-click `OutPace.exe`. The game opens fullscreen in its own window (F11 switches to a normal window, and Quit game is in the menu). Plays with keyboard and mouse or a controller: it follows whichever you touched last. It uses the Edge engine that comes with Windows. Windows may warn that it doesn't recognise the app, because it isn't signed.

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
| `run.js` | Level timer, gates, the line of lights, and the record of a run that proves a medal time was really run |
| `levels.js`, `lv_a.js`, `lv_b.js`, `lv_c.js` | Level building tools, the menu categories and the nine hand-built levels |
| `kit.js` | Blocks, styles and scenery that levels are made from |
| `lv_d.js` | First Steps and the other levels made from those blocks, one line of text each |
| `lv_e.js` | Rails and moving things: their blocks and levels |
| `lv_f.js`, `lv_g.js` | Surf ramps, balloons, ropes, city blocks, doors that lead elsewhere, the surf and city levels, monuments |
| `surreal.js` | The huge things in the distance that move and watch you |
| `rivals.js`, `rivals_d.js` | The four rivals and the lines they run |
| `endless.js` | The endless run |
| `tricks.js` | The 22 tricks and the page where you pick three |
| `film.js` | Draws the moving level pictures from the level itself |
| `map3.js` | The turning pixel maps of a level, and the picture where you put your launch point |
| `title.js` | The starting screen: which maps turn in the background, the wipes, and its lettering. `Title.add` takes more maps |
| `worlds.js` | Making your own sandbox: ready-made worlds, sky, rules and world codes |
| `events.js` | Sandbox weather, disasters, rare events and the items they leave |
| `home.js` | Your house: 18 rooms, and the page where you build it |
| `rank.js` | Experience, levels and the stars you spend |
| `finds.js` | The hidden thing in every level |
| `trainer.js` | The ten trainers: a room and a short course for each move |
| `flood.js` | The flood tower |
| `records.js` | Results of everything timed or scored, with game version, world and rules, ready for a shared board |
| `courses.js` | Races you lay out yourself in the sandbox |
| `train.js` | The train in the sandbox |
| `odd.js` | The dread: what moves behind the menus, the lines on the pages, and when it notices you. One switch in Dev mode |
| `dread.js` | The dread in the world: watchers, the big visits, the eye over the next gate, the hand under a fall, what grows on you in a combo |
| `cosm.js` | The dread round the in-game displays: night sky behind the numbers, limbs and an eye outside |
| `stuff.js` | Furniture, cats and house codes |
| `titles.js` | Titles for under your name, and tips picked from how you play |
| `badge.js` | The player icon: pictures, borders and backgrounds |
| `social.js` | Leaderboards, friends, ghosts and sharing. A run is sent as the keys that were pressed, and played back before it counts |
| `net.js` | Playing together: the part a server will plug into. Two windows on one computer can already race (Settings, Dev mode, Test room) |
| `feedback.js` | The feedback page and its file |
| `presets.js` | Settings in one go, and keys laid out like other games |
| `tour.js` | The first-time tutorials: one list of words per page and place |
| `clips.js` | Sounds from your own files for the music editor |
| `sand.js` | Things to do in the sandbox: races, deliveries and high jumps |
| `gear.js`, `poses.js` | Shoes and matching sets, and the finish poses |
| `maker.js` | Level designer |
| `auto.js` | Auto generate level: puts a level together, has the test runner try it, and flies the camera through it. Also the sliders that stretch a level |
| `peek.js` | The moving preview beside World colours and World layout, worked out on its own thread |
| `about.js` | Counts what you do while you play, and draws the About me page |
| `feats.js` | Goals, what each one unlocks, and the slot machine's odds |
| `shop.js` | Coins, prizes, and the odds page |
| `prizes.js` | The Goals page and the trophy room |
| `casino.js`, `arcade.js` | The Casino: the slot machine you walk up to, and the prize wheel, coin drop and three boxes beside it |
| `prove.js`, `bot.js` | The designer's "Can it be finished?" check, and playing a run back to see if its time is real |
| `three.min.js`, `fonts.js` | Three.js r150 (MIT) and the typefaces (SIL Open Font License), with the game's own blocky letters and numbers |
| `replay.js` | Recording, packing and playing back runs |
| `wear.js` | Everything to wear, and the wardrobe page |
| `view.js` | Rendering, runner, effects, camera |
| `mesh.js`, `worker.js` | Builds the world's shapes, on a background thread in the sandbox |
| `previews.js` | Level pictures in the menu |
| `gauge.js` | The speed and stamina display: its six looks, and lighting them up |
| `pad.js` | Controller: playing, moving through the menus, on-screen keyboard, and switching to whatever you touched last |
| `art.js` | The corner screen: its shows, frames, colours and effects, and the page where you change them |
| `songs.js` | The eight songs, every pattern and instrument, and the player's own song list |
| `studio.js` | Music editor |
| `palettes.js` | Colours |
| `world.js`, `mega.js`, `st_*.js` | The endless sandbox |
| `IDEAS.txt` | What could be added, changed or cut next |

## Making a level
Open Create, Level designer in the menu. You see the level from above. Drag a block from the tray onto it, drag blocks about to move them, and drag them back to the tray to delete them, while the real level is rebuilt beside you. Details has a block's sliders, and More has the style, the finish check and the level code. Your levels are saved in the browser. Copy level code turns one into text you can send to someone, and Paste a level code adds it at the other end.

Built-in levels use the same blocks. One line in `lv_d.js` is one level: `gaps n5 g12 | slide L120 D36 >` means five platforms 12 m apart, a gate, a 120 m slide dropping 36 m, and a right-hand corner.
