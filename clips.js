// Sounds of your own, cut out of an MP3 or any other sound file: up to twelve, four seconds each, all brought to the same loudness. They stay in this browser.
const Clips = (() => {
  const KEYS = [...'abcdefghijkl'], MOST = 4, RATE = 22050, all = {}, made = {}; let db = null, heard = () => {}, room = true;
  const num = (v, a, b, z) => Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : z, KNOBS = [['vol', 'Volume', 0, 100, 70], ['start', 'Starts at %', 0, 95, 0], ['len', 'Length %', 5, 100, 100], ['pitch', 'Pitch', -12, 12, 0], ['fade', 'Fade out %', 0, 100, 10]];
  const tx = (mode, f) => { if (db) try { f(db.transaction('s', mode).objectStore('s')); } catch { room = false; } };
  try { const q = indexedDB.open('outpace-sounds', 1); q.onupgradeneeded = () => q.result.createObjectStore('s', { keyPath: 'k' }); q.onsuccess = () => { db = q.result; tx('readonly', s => { s.getAll().onsuccess = e => { for (const c of e.target.result) if (KEYS.includes(c.k) && c.pcm && !all[c.k]) all[c.k] = c; heard(); }; }); }; q.onerror = () => { room = false; }; } catch { room = false; }
  // Everything goes
  const wipe = () => new Promise(done => { if (!db) return done(); try { const t = db.transaction('s', 'readwrite'); t.objectStore('s').clear(); t.oncomplete = t.onerror = t.onabort = done; setTimeout(done, 800); } catch { done(); } });
  const put = c => { delete made[c.k]; tx('readwrite', s => s.put(c)); };
  // Cut one out of a file. Resolves to its key, or says what is wrong
  async function load(file, ac) {
    const k = KEYS.find(q => !all[q]); if (!k) throw Error('Twelve is the most. Delete one first.'); if (file.size > 30e6) throw Error('That file is too big. 30 MB is the most.');
    let b; try { b = await ac.decodeAudioData(await file.arrayBuffer()); } catch { throw Error('That file could not be read as sound.'); } const mix = new Float32Array(b.length); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) mix[i] += d[i] / b.numberOfChannels; }
    let s = 0; while (s < mix.length && Math.abs(mix[s]) < 0.01) s++; if (s >= mix.length) throw Error('There is no sound in that file.'); // the silence before it goes
    const n = Math.min(RATE * MOST, Math.floor((mix.length - s) / b.sampleRate * RATE)), pcm = new Int16Array(n), step = b.sampleRate / RATE; let top = 0; const out = new Float32Array(n); for (let i = 0; i < n; i++) { const x0 = Math.floor(s + i * step), x1 = Math.max(x0 + 1, Math.floor(s + (i + 1) * step)); let v = 0; for (let x = x0; x < x1; x++) v += mix[x] || 0; out[i] = v / (x1 - x0); top = Math.max(top, Math.abs(out[i])); }
    const up = 0.85 / (top || 1); for (let i = 0; i < n; i++) pcm[i] = out[i] * up * 32767; all[k] = { k, name: String(file.name || 'Sound').replace(/\.[^.]*$/, '').slice(0, 24), pcm, ...Object.fromEntries(KNOBS.map(q => [q[0], q[4]])) }; put(all[k]); heard(); return k;
  }
  // The cut piece, ready to play: start, length and fade are already in it
  function piece(ac, k) {
    const c = all[k]; if (!c) return null; if (made[k]) return made[k]; const n = c.pcm.length, a = Math.floor(n * c.start / 100), m = Math.max(200, Math.min(n - a, Math.floor(n * c.len / 100))), b = ac.createBuffer(1, m, RATE), d = b.getChannelData(0), f = Math.max(60, m * c.fade / 100); for (let i = 0; i < m; i++) d[i] = (c.pcm[a + i] || 0) / 32768 * Math.min(1, i / 40, (m - i) / f); return made[k] = b;
  }
  function play(ac, k, t, to) { const b = piece(ac, k), c = all[k]; if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = 2 ** (c.pitch / 12); g.gain.value = (c.vol / 100) ** 1.6; s.connect(g).connect(to); s.start(t); }
  function set(k, n, v, keep) { const c = all[k], q = KNOBS.find(x => x[0] === n); if (!c) return; if (n === 'name') c.name = String(v).slice(0, 24) || 'Sound'; else if (q) c[n] = num(v, q[2], q[3], q[4]); delete made[k]; if (keep) put(c); }
  const remove = k => { delete all[k]; delete made[k]; tx('readwrite', s => s.delete(k)); };
  return { wipe, KEYS, KNOBS, MOST, all, load, play, piece, set, remove, on: f => { heard = f; }, get kept() { return room; } };
})();
