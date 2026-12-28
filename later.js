// Small pictures for the menus, drawn a few at a time between two frames instead of all at once when a page opens.
// Until one is there, its place holds an empty dot that ends in #its number, which is how it is found again
const Later = (() => {
  const DOT = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', got = new Map(), wait = new Map(); let on = false, going = 0, n = 0;
  const keep = (key, u) => { got.set(key, u); if (got.size > 900) got.delete(got.keys().next().value); return u; };
  function src(key, make) { const u = got.get(key); if (u) return u; if (!on) return keep(key, make()); let w = wait.get(key); if (!w) wait.set(key, w = { id: 'lz' + ++n + 'z', make }); if (!going) going = setTimeout(step, 0); return DOT + '#' + w.id; }
  function step() {
    const t0 = performance.now(); going = 0; for (const [key, w] of wait) { wait.delete(key); const l = document.querySelectorAll(`img[src$="#${w.id}"],[style*="#${w.id}"]`); if (!l.length) continue; let u; try { u = keep(key, w.make()); } catch { continue; } for (const e of l) if (e.tagName === 'IMG') e.src = u; else e.style.backgroundImage = `url(${u})`; if (performance.now() - t0 > 5) break; }
    if (wait.size) going = setTimeout(step, 12);
  }
  // While f runs, pictures may come later
  const during = f => { const was = on; on = true; try { return f(); } finally { on = was; } };
  return { src, during, get waiting() { return wait.size; } };
})();
