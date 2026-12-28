// The small window beside the pointer. On a page where the big picture has scrolled away, it shows what the option under the pointer would look like
const Mini = (() => {
  const FROM = '.btop,.who.big,.atop,.peek,.shotp'; let box = null, src = null, was = '', timer = 0, at = [0, 0];
  const hide = () => { clearInterval(timer); timer = 0; src = null; if (box) box.classList.remove('on'); };
  function paint() {
    if (!src || !src.isConnected) return hide(); const h = src.innerHTML; if (h !== was) { was = h; box.innerHTML = ''; const c = src.cloneNode(true); for (const e of [c, ...c.querySelectorAll('[id]')]) e.removeAttribute('id'); box.append(c); }
    const a = src.querySelectorAll('canvas'), b = box.querySelectorAll('canvas'); a.forEach((c, i) => { if (b[i] && c.width) { b[i].width = c.width; b[i].height = c.height; b[i].className = c.className; b[i].getContext('2d').drawImage(c, 0, 0); } });
    const k = +getComputedStyle(document.documentElement).getPropertyValue('--ui') || 1, r = box.getBoundingClientRect(), x = at[0] + 26 + r.width > innerWidth ? at[0] - 26 - r.width : at[0] + 26, y = Math.max(8, Math.min(innerHeight - r.height - 8, at[1] - r.height / 2)); box.style.left = Math.max(8, x) + 'px'; box.style.top = y + 'px';
  }
  function over(e) {
    if (e.pointerType === 'touch') return; at = [e.clientX, e.clientY]; const b = e.target.closest && e.target.closest('#pages button:not(:disabled)'), page = b && b.closest('.page'), s = page && [...page.querySelectorAll(FROM)].find(q => q.getClientRects().length && !q.contains(b)); if (!s) return hide();
    const r = s.getBoundingClientRect(), p = document.getElementById('pages').getBoundingClientRect(); if (r.bottom > p.top + r.height * 0.45) return hide();
    if (!box) { box = document.createElement('div'); box.id = 'mini'; box.setAttribute('aria-hidden', 'true'); document.body.append(box); } if (src !== s) was = ''; src = s; box.classList.add('on'); paint(); if (!timer) timer = setInterval(paint, 100);
  }
  if (typeof document !== 'undefined') { document.addEventListener('pointerover', e => setTimeout(() => over(e), 0)); document.addEventListener('pointermove', e => { at = [e.clientX, e.clientY]; }); document.addEventListener('click', () => { if (src) setTimeout(() => { if (src && !src.isConnected) hide(); }, 0); }); }
  return { hide, get on() { return !!src; } };
})();
