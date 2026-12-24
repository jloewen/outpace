# Driftline

A third-person parkour game that runs in the browser: eleven timed levels and an endless sandbox. Built with Three.js, no build step.

## Play it locally

On Windows, download the project (Code, then Download ZIP), unzip it, and double-click `Driftline.exe`. The game opens fullscreen in its own window (F11 switches to a normal window, and Quit game is in the menu). It uses the Edge engine that comes with Windows. Windows may warn that it doesn't recognise the app, because it isn't signed.

The launcher's source is `launcher/Driftline.cs`, and `launcher/build.ps1` builds it. To play in a browser instead, use `serve.ps1`:

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Any other static file server works too. The game loads Three.js and its fonts from the web, so you need to be online.

## Where things are

| File | What it does |
| --- | --- |
| `index.html` | Page, menu and styles |
| `main.js` | Input, settings, menu, sound, game loop |
| `player.js` | Movement |
| `run.js` | Level timer, gates, the line of lights |
| `levels.js`, `lv_a.js`, `lv_b.js`, `lv_c.js` | Level building tools and the eleven levels |
| `view.js` | Rendering, runner, effects, camera |
| `mesh.js`, `worker.js` | Builds the world's shapes, on a background thread in the sandbox |
| `previews.js` | Level pictures in the menu |
| `palettes.js` | Colours |
| `world.js`, `mega.js`, `st_*.js` | The endless sandbox |
| `bot.js`, `test.js`, `lab*.js`, `audit.js`, `perf.js`, `tour*.js` | Development and testing only |
