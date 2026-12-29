// Draws the level pictures, still and moving, on a thread of its own, so that no page of the menu ever waits for one
importScripts('palettes.js', 'mega.js', 'world.js', 'worlds.js', 'st_core.js', 'st_climb.js', 'st_build.js', 'st_air.js', 'st_flow.js', 'st_tower.js', 'st_region.js', 'levels.js', 'lv_a.js', 'lv_b.js', 'lv_c.js', 'kit.js', 'lv_d.js', 'lv_e.js', 'lv_f.js', 'lv_g.js', 'trainer.js', 'flood.js', 'previews.js', 'film.js');
{
  let world = ''; const read = new FileReaderSync(), url = async c => read.readAsDataURL(await c.convertToBlob());
  const find = m => { if (m.id && m.run) Film.feed(m.id, m.run); if (m.world) { const k = JSON.stringify(m.world); if (k !== world) { world = k; World.setup(m.world.opt); World.reseed(m.world.seed); } } if (m.pal && !PALETTES.get(m.pal)) return undefined; return m.own ? Levels.ready(Kit.make(m.own)) : m.id ? Levels.twist(m.id) || Levels.list.find(d => d.id === m.id) || Trainer.get(m.id) || Flood.get(m.id) || undefined : null; };
  // The maps go one at a time, so a picture somebody is waiting for can come in between
  let todo = null; const chart = () => { const d = todo && todo.shift(); if (!d) { todo = null; return postMessage({ do: 'map' }); } const m = Previews.map(d); if (m) { const { def, at, ...rest } = m; postMessage({ do: 'map', id: d.id, map: rest }); } setTimeout(chart, 4); };
  let movie = null;
  onmessage = async e => {
    const m = e.data; if (m.do === 'gif') { let b = null; try { const d = find(m); if (d !== undefined) b = await Film.gif(d, m.pal, m.W, m.H, () => new Promise(r => setTimeout(() => r(true), 2))); } catch (err) { console.warn('loop', m.key, err); } return postMessage({ do: 'gif', key: m.key, b }); }
    if (m.do === 'maps') { if (!todo) { todo = Levels.list.slice(); setTimeout(chart, 1500); } return; } try {
      if (m.do === 'pic') {
        const d = find(m); if (d === undefined) return postMessage({ do: 'pic', key: m.key, no: 1 }); const c = Film.still(d, m.pal, m.W, m.H); if (!c) return postMessage({ do: 'pic', key: m.key, no: 1 });
        const all = []; for (const w of m.W > 100 ? [22, 48, 88] : [6, 14, 34]) { const s = new OffscreenCanvas(w, Math.round(w * m.H / m.W)); s.getContext('2d').drawImage(c, 0, 0, s.width, s.height); all.push(await url(s)); } all.push(await url(c)); postMessage({ do: 'pic', key: m.key, all });
      } else if (m.do === 'play') { const d = m.scene ? null : find(m); if (d === undefined) return postMessage({ do: 'frame', n: m.n, no: 1 }); movie = Film.movie(d, m.pal, m.scene, m.keep && movie); movie.n = m.n; }
      else if (m.do === 'next' && movie && movie.n === m.n) { const c = Film.next(movie); if (!c) return postMessage({ do: 'frame', n: m.n, no: 1 }); const b = c.transferToImageBitmap(); postMessage({ do: 'frame', n: m.n, b }, [b]); }
    } catch (err) { postMessage({ do: m.do === 'pic' ? 'pic' : 'frame', key: m.key, n: m.n, no: 1, why: String(err) }); }
  };
}
