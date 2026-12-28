// "Optimize for this computer": sees how fast the screen is, times real frames, and finds the fewest settings that have to give way. Nothing changes until you say so
const Tune = (() => {
  // What to give up, the least missed first. [setting, what it becomes, its name, how to say a value]
  const m = v => v + ' m', pc = v => v + '%', yes = v => v ? 'On' : 'Off', no = v => v ? String(v) : 'No limit';
  const STEPS = [['view', 700, 'View distance limit', m], ['partN', 60, 'Dust and sparks', pc], ['dropsN', 50, 'Rain and snow', pc], ['view', 500, 'View distance limit', m], ['shade', false, 'Shadows', yes], ['pix', 4, 'Pixel size', String], ['giants', false, 'Huge things in the distance', yes], ['view', 350, 'View distance limit', m], ['pix', 5, 'Pixel size', String]];
  const NAMES = { cap: ['Most frames a second', no], ...Object.fromEntries(STEPS.map(([k, , n, f]) => [k, [n, f]])) };
  const rest = () => new Promise(r => setTimeout(r, 0)), mid = l => l.sort((a, b) => a - b)[l.length >> 1];
  // Seconds between two pictures of this screen
  const screen_ = () => new Promise(r => { const l = []; let was = 0; const stop = setTimeout(() => r(l.length ? mid(l) / 1000 : 1 / 60), 1500), f = t => { if (was) l.push(t - was); was = t; if (l.length < 40) return requestAnimationFrame(f); clearTimeout(stop); r(mid(l) / 1000); }; requestAnimationFrame(f); });
  const card = gl => { try { const x = gl.getExtension('WEBGL_debug_renderer_info'), s = String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)); return (/ANGLE \([^,]*, ([^(,]+)/.exec(s) || [0, s])[1].replace(/ Direct3D.*| OpenGL.*/, '').trim(); } catch { return 'this graphics card'; } };
  // Milliseconds for one whole frame, the graphics card's part included. The slow ones count, not the average
  async function time(A) { const l = [], px = new Uint8Array(4); for (let i = 0; i < 36; i++) { const t = performance.now(); A.frame(); A.gl.readPixels(0, 0, 1, 1, A.gl.RGBA, A.gl.UNSIGNED_BYTE, px); if (i > 7) l.push(performance.now() - t); if (i % 6 === 5) await rest(); } l.sort((a, b) => a - b); return l[Math.floor(l.length * 0.8)]; }
  // A = { get(k), put({k: v}) without saving, frame(), gl }
  async function look(A, say) {
    say('Measuring your screen'); const gap = await screen_(), hz = Math.round(1 / gap), room = gap * 1000 * 0.6, was = {}, now = {}; const put = (k, v) => { if (!(k in was)) was[k] = A.get(k); now[k] = v; A.put({ [k]: v }); };
    if (A.get('cap') > 0) put('cap', 0); say('Timing the picture'); const first = await time(A); let ms = first;
    for (const [k, v] of STEPS) { if (ms <= room) break; const q = A.get(k); if (typeof v === 'boolean' ? q === v : k === 'pix' ? q >= v : q <= v) continue; say('Trying: ' + NAMES[k][0].toLowerCase()); const b = ms; put(k, v); ms = await time(A); if (ms > b * 0.97 && k !== 'view') { A.put({ [k]: was[k] }); if (now[k] !== undefined) delete now[k]; ms = Math.min(ms, b); } }
    A.put(was); return { card: card(A.gl), hz, gap: gap * 1000, first, ms, set: now, list: Object.keys(now).map(k => [NAMES[k][0], NAMES[k][1](was[k]), NAMES[k][1](now[k])]), was };
  }
  return { look };
})();
