# Where the big "apply the ideas list" job stands

Everything on `main` works and is tested. Pick up at "Still to do", top to bottom. Commit and push after each group.

## Done
- Ghost of your best run, checkpoint times, best-combo clip (only offered, never saved by itself)
- Menu pauses the world, crashes always play out the same, layout numbers on records and replays, movement sliders under Advanced, screen effects halved
- First Steps (teaching level), 28 goals that unlock hats and scarves, difficulty marks and easy-to-hard order
- Designer: undo, redo, "Can it be finished?" (`prove.js` runs `bot.js` on its own thread, so both files must be served)
- Moving platforms (`ferry`, `lifts`): never needed to get through. In Clockwork, Wedding Cake, Ghost Fleet, The Works
- Beanstalk, Clockwork, Cake, Canyon and Snake smoothed. Blocks that were flown over at top speed made longer in 22 levels
- Medal times, layout numbers (`REV` in levels.js) and difficulty (`HARD` in levels.js) set again for the levels that changed

## Still to do
1. Looks: one landmark at the finish of each kit level (end of `build()` in kit.js), more colour sets (add before 'Blank' in palettes.js), fewer arrows on easy corners (`curve()` in levels.js), fewer hoops in the sandbox (`g.hoops` in world.js)
2. Music that follows speed and combo, photo mode, colour-blind-safe and reduced-motion options, HUD that fades what is full, hat and scarf bob on landing
3. Play offline (Three.js and the two fonts kept in the project; the launcher only knows .html and .js), back up and restore saves, frame rate display and automatic quality, Jet Lag draw calls, trim the Playhouse, show storage used with "Delete ghosts", remove lab.html, lab.js, lab2.js, tour.js, tour2.js, audit.js and their mentions in README.md and STAGES.md
4. Test every level and feature again, including the ten original levels, all routes and looking for shortcuts
5. Rewrite IDEAS.txt, update README.md, update the artifact, then make a GitHub release with a zip of the finished build

## Rules to keep
- Never open the game on the desktop without asking
- Never save a replay or clip without a yes. Keep files and storage small
- When a level's shape changes: raise its number in `REV`, run it again, and check its time in `PAR`
- Never reorder the `L()` lines in lv_d.js or add one in the middle: layouts depend on their position

## Not possible without a person or a server
Marking the levels by playing them, fine-tuning medal times by hand, cutting the weakest levels, testing on other computers, online leaderboards