// The search behind the magnifying glass: levels, things to play, pages and settings. It reads the names of settings off the pages themselves, so a new one turns up here by itself
const Find = (() => {
  // Other words people use for the same thing
  const ALSO = { sens: 'aim cursor speed dpi', zoom: 'fov distance near far', snd: 'mute audio volume', vol: 'loudness audio master', volMus: 'songs loudness', ui: 'scale text font bigger', hud: 'scale hud ui', still: 'shake motion sickness bob', manim: 'gif gifs animation animated moving pictures names titles', pix: 'resolution pixelated blocky quality', view: 'render draw distance far', fps: 'animation choppy', wow: 'motion blur lines', fov: 'fov zoom wide lens', partN: 'particles', shakeN: 'motion sickness', cap: 'fps limit frame rate lag performance', shade: 'shadow performance', cbN: 'color blind', safe: 'color blind', tour: 'tutorial tips help', rate: 'fps counter lag', dim: 'energy', volFx: 'effects sfx volume', volBed: 'volume', volUi: 'click volume', padSens: 'gamepad stick', padDead: 'gamepad drift', flipY: 'invert inverted', rumble: 'gamepad shake', ghost: 'rival race', dropsN: 'weather', giants: 'monsters creatures performance', odd: 'horror scary monsters', dev: 'cheats unlock coins', gravN: 'moon', airN: 'fog haze' };
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), tidy = s => s.replace(/\s+/g, ' ').trim(), low = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  let A, list = null, hits = [], at = 0;
  function build() {
    list = A.more().map(([name, sub, run, more = '', plus = 0]) => ({ name, sub, run, plus, page: sub, part: '', a: low(name), b: low(more + ' ' + sub) })); A.fresh(); const put = (name, page, el, more = '', part = '') => { name = tidy(name).replace(/ ?%$/, ''); if (name.length > 1) list.push({ name, page, el, part, set: el instanceof Element && el.matches('label'), a: low(name), b: low([more, part, A.name(page)].join(' ')) }); };
    for (const p of A.pages()) {
      put(A.name(p), p, null); if (!p.startsWith('s:')) continue; const box = document.querySelector(`[data-of="${p.slice(2)}"]`); let part = '';
      for (const e of box.querySelectorAll('h4,h5,.set>label,button')) {
        if (e.matches('.rs,[data-sheetreset],[data-allreset]') || e.closest('.set') && !e.matches('label')) continue; const say = tidy((e.querySelector('b') || e).textContent);
        if (e.matches('h4,h5')) { if (e.tagName === 'H4') part = say; put(say, p, e); } else put(say, p, e, e.matches('label') ? ALSO[e.htmlFor.replace(/^t-/, '')] || '' : '', e.matches('label') ? '' : part);
      }
    }
    for (const [k, [n, t]] of Object.entries(Presets.LOOKS)) put(n, 'presets', `[data-look="${k}"]`, t + ' graphics', 'Picture and effects'); for (const [k, [n, t]] of Object.entries(Presets.GAMES)) put(n, 'presets', `[data-keys="${k}"]`, t + ' binds', 'Keys like another game');
    put('Optimize for this computer', 'presets', '.tune', 'lag fps performance slow faster'); put('Mouse speed from another game', 'presets', '#pFrom', 'sensitivity convert dpi');
    for (const e of document.querySelectorAll('#binds>span')) put(e.textContent, 'controls', e, 'key keys bind binding button keyboard controls');
  }
  // One letter wrong, missing or too many is still the same word
  function near(a, b) { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, bad = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (bad++) return false; if (a.length >= b.length) i++; if (b.length >= a.length) j++; } return bad + a.length - i + b.length - j <= 1; }
  function look(text) {
    const W = low(text).split(' ').filter(Boolean); if (!W.length) return []; const go = close => list.map((q, n) => {
      let v = 0; for (const w of W) { const A1 = q.a.split(' '), B1 = q.b.split(' '), s = A1[0].startsWith(w) ? 9 : A1.some(x => x.startsWith(w)) ? 7 : B1.some(x => x.startsWith(w)) ? 3 : w.length > 2 && q.a.includes(w) ? 2 : close && w.length > 3 && A1.some(x => near(x, w)) ? 2 : close && w.length > 3 && B1.some(x => near(x, w)) ? 1 : 0; if (!s) return null; v += s; }
      return { q, v: v + (q.a === W.join(' ') ? 9 : 0) + (q.set ? 1.5 : 0) + (q.plus || 0) - q.a.length / 60 - n / 9999 };
    }).filter(Boolean); let l = go(false); if (!l.length) l = go(true); const seen = new Set(), heads = new Set(l.map(x => x.q.page + x.q.name)); return l.filter(({ q }) => !(q.part && heads.has(q.page + q.part) && !W.some(w => q.a.includes(w)))).sort((x, y) => y.v - x.v).map(x => x.q).filter(q => { const k = q.a + q.page; return !seen.has(k) && seen.add(k); }).slice(0, 10);
  }
  const where = q => q.run ? q.sub : q.el ? A.name(q.page) + (q.part && q.part !== q.name ? ', ' + q.part : '') : 'Settings';
  function draw() {
    const t = $('fIn').value, on = !!t.trim(); if (on && !list) build(); hits = on ? look(t) : []; at = Math.min(at, Math.max(0, hits.length - 1)); document.body.classList.toggle('finding', on); $('fX').hidden = !t; $('fOut').hidden = !on;
    $('fOut').innerHTML = hits.length ? hits.map((q, i) => `<button data-hit="${i}"${i === at ? ' class="at"' : ''}><b>${esc(q.name)}</b><span>${esc(where(q))}</span></button>`).join('') : on ? '<p class="note">Nothing with that name</p>' : '';
  }
  const clear = () => { $('fIn').value = ''; at = 0; draw(); };
  function go(q) {
    if (!q) return; show(false); if (q.run) return q.run(); A.go(q.page, q.el instanceof Element ? q.el : null); if (q.page === 'controls' && q.el && !q.el.isConnected) q.el = [...document.querySelectorAll('#binds>span')].find(e => tidy(e.textContent) === q.name); const e = typeof q.el === 'string' ? document.querySelector('#presets ' + q.el) : q.el; if (!e) return; const row = e.closest('.set') || (typeof q.el === 'string' && e.closest('.row')) || e;
    row.scrollIntoView({ block: 'center' }); row.classList.remove('sought'); void row.offsetWidth; row.classList.add('sought'); setTimeout(() => row.classList.remove('sought'), 2400); const f = row.querySelector('input,button,select') || (row.matches('#binds>span') ? row.nextElementSibling.querySelector('button') : row); if (f.focus) f.focus({ preventScroll: true });
  }
  function init(api) {
    A = api; const box = $('find'); $('fIn').oninput = () => { at = 0; draw(); }; $('fIn').onfocus = () => { list = null; }; $('fX').onclick = () => { clear(); $('fIn').focus(); };
    $('fOut').onclick = e => { const b = e.target.closest('[data-hit]'); if (b) { e.stopPropagation(); go(hits[+b.dataset.hit]); } };
    $('mFind').onclick = e => { e.stopPropagation(); show(!document.body.classList.contains('seek')); };
    addEventListener('keydown', e => { if (e.key === '/' && !e.target.closest?.('input,textarea,select') && $('mFind').getClientRects().length) { e.preventDefault(); show(true); } });
    box.addEventListener('keydown', e => {
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); if ($('fIn').value) { clear(); $('fIn').focus(); } else { show(false); $('mFind').focus(); } }
      else if ((e.code === 'ArrowDown' || e.code === 'ArrowUp') && hits.length) { e.preventDefault(); e.stopPropagation(); at = (at + (e.code === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; draw(); $('fIn').focus(); }
      else if (/Enter$/.test(e.code) && e.target === $('fIn')) { e.preventDefault(); e.stopPropagation(); go(hits[at]); }
    });
  }
  const show = on => { document.body.classList.toggle('seek', on); $('mFind').setAttribute('aria-expanded', on); if ($('fIn').value) clear(); if (on) { $('pages').scrollTop = 0; $('fIn').focus(); } };
  return { init, show, look: t => { build(); return look(t); }, get list() { return list; } };
})();
