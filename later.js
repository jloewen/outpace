// Small pictures for the menus, drawn a few at a time between two frames instead of all at once when a page opens.
// Until one is there, its place holds an empty dot that ends in #its number, which is how it is found again
const Later = (() => {
  const DOT = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', got = new Map(), wait = new Map(); let on = false, going = 0, n = 0;
  const keep = (key, u) => { got.set(key, u); if (got.size > 900) got.delete(got.keys().next().value); return u; };
  function src(key, make) { const u = got.get(key); if (u) return u; if (!on) return keep(key, make()); let w = wait.get(key); if (!w) wait.set(key, w = { id: 'lz' + ++n + 'z', make }); if (!going) going = setTimeout(step, 0); return DOT + '#' + w.id; }
  function step() {
    const t0 = performance.now(), at = new Map(); going = 0; for (const e of document.querySelectorAll('img[src*="#lz"],[style*="#lz"]')) { const m = /#(lz\d+z)/.exec(e.tagName === 'IMG' ? e.src : e.getAttribute('style')); if (m) at.has(m[1]) ? at.get(m[1]).push(e) : at.set(m[1], [e]); }
    for (const [key, w] of wait) { wait.delete(key); const l = at.get(w.id); if (!l) continue; let u; try { u = keep(key, w.make()); } catch { continue; } for (const e of l) if (e.tagName === 'IMG') { e.src = u; if (e.dataset.old) { e.style.background = ''; delete e.dataset.old; } } else e.style.backgroundImage = `url(${u})`; if (performance.now() - t0 > 5) break; }
    if (wait.size) going = setTimeout(step, 12);
  }
  // While f runs, pictures may come later
  const during = f => { const was = on; on = true; try { return f(); } finally { on = was; } };
  // A list that is drawn again keeps its old pictures until the new ones are there. key says which is which
  function swap(el, key, draw) { const old = new Map(); for (const e of el.querySelectorAll('img')) { const k = key(e); if (k && !e.src.includes('#lz')) old.set(k, e.src); } draw(); for (const e of el.querySelectorAll('img[src*="#lz"]')) { const u = old.get(key(e)); if (u) { e.style.background = `url(${u}) center/contain no-repeat`; e.dataset.old = 1; } } }
  // Whatever a click in the menus draws may bring its pictures later too
  for (const t of ['click', 'input', 'change']) addEventListener(t, e => { if (e.target.closest && e.target.closest('#pages') && !on) { on = true; setTimeout(() => { on = false; }, 0); } }, true);
  for (const t of ['click', 'input', 'change']) addEventListener(t, () => { on = false; });
  return { src, during, swap, get waiting() { return wait.size; } };
})();
// Trying a thing on by pointing at it. Sweeping over a row of things does nothing until the pointer rests for a moment, a gap between two
// of them does not put the old look back, and only the last one counts. So nothing flickers, however fast you move
// A page that marks what you just clicked must not scroll away under the mouse. With the keys or a controller it still scrolls to where you are
if (typeof document !== 'undefined') { let byMouse = false; const real = HTMLElement.prototype.focus; document.addEventListener('pointerdown', () => { byMouse = true; }, true); document.addEventListener('keydown', () => { byMouse = false; }, true); HTMLElement.prototype.focus = function (o) { return real.call(this, o || (byMouse ? { preventScroll: true } : undefined)); }; }
const Over = (() => {
  const all = new WeakMap(); return (el, sel, show, back) => {
    const m = all.get(el) || new Map(); all.set(el, m); let o = m.get(sel); if (o) { clearTimeout(o.t); return void Object.assign(o, { show, back, on: null, want: null }); }
    o = { show, back, on: null, want: null, t: 0 }; m.set(sel, o); const go = () => { if (o.want === o.on || o.want && !o.want.isConnected) return; o.on = o.want; o.on ? o.show(o.on.dataset, o.on) : o.back(); }, plan = (b, ms) => { if (b === o.want) return; o.want = b; clearTimeout(o.t); o.t = setTimeout(go, ms); };
    el.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') { const b = e.target.closest(sel); plan(b, b ? 45 : 180); } }); el.addEventListener('pointerleave', () => plan(null, 60)); el.addEventListener('click', () => { clearTimeout(o.t); o.on = o.want = null; }, true);
  };
})();
