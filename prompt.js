// The small box that says what you can do here. Every place hands in its lines as <b>key</b> words, with a <br> between them; here they get their look
const Prompt = (() => {
  const up = s => s.charAt(0).toUpperCase() + s.slice(1);
  const line = l => { const m = /^<b>(.*?)<\/b> ?(.*)$/.exec(l); return m ? `<p><kbd>${m[1].split(' or ')[0]}</kbd><span>${up(m[2])}</span></p>` : `<p><span>${up(l)}</span></p>`; };
  const html = h => h ? h.split('<br>').map(line).join('') : '';
  const coins = n => `<i>${n}<img src="${Shop.pic.money}" alt=" coins"></i>`; // a price, with the coin behind it
  // What you can do in any seat
  const seat = a => [`<b>${a.key()}</b> change position`, `<b>${a.keyS()}</b> puff dat`, Seat.what() ? `<b>${a.keyQ()}</b> put it down` : '', a.keyH() ? `<b>${a.keyH()}</b> hide everything` : ''].filter(Boolean).join('<br>');
  return { html, coins, seat };
})();
