// The music: eight songs put together in the sound lab, and the instruments they use. main.js decides which one plays and when each sixteenth falls
const Songs = (() => {
  const SCALES = { dark: [0, 1, 3, 5, 7, 8, 10], minor: [0, 2, 3, 5, 7, 8, 10], dreamy: [0, 2, 3, 5, 7, 9, 10], floating: [0, 2, 4, 6, 7, 9, 11] };
  // Notes: [sixteenth, step of the scale, length], two bars. 0 is the home note, 7 the same an octave up
  const L = s => s.split(' ').map(q => q.split(',').map(Number)), x2 = s => s + s;
  const BASS = { drop: L('0,0,9 16,0,9'), leaning: L('0,0,4 6,0,4 12,4,4 16,0,4 22,7,3 28,4,3'), gallop: L('0,0,1 2,0,1 3,0,2 6,4,2 8,0,1 10,0,1 11,0,2 14,3,2 16,0,1 18,0,1 19,0,2 22,7,2 24,0,1 26,0,1 27,2,2 30,4,2'), walker: L('0,0,3 4,2,3 8,3,3 12,4,3 16,6,3 20,4,3 24,3,3 28,2,3'),
    far: L('0,0,12 22,0,3 26,3,5'), two: L('0,0,3 10,0,5 16,0,3 22,2,2 26,0,5'), roller: L('0,0,2 3,0,2 6,0,2 8,0,2 11,2,2 14,0,2 16,0,2 19,0,2 22,0,2 24,3,2 27,2,2 30,0,2'), tide: L('0,0,14 16,0,8 27,4,4') };
  // K kick, S snare, g soft snare, h closed hat, H open hat
  const D = (K, S, g, h, H = '') => ({ K, S, g, h, H });
  const DRUMS = {
    hats: D('', '', '............................x.xx', x2('x.xxx.x.x.xxx.x.'), x2('......x.........')),
    classic: D('x.x.......xx....x.x.......x.....', '....x.......x.......x.........x.', '.......x.x.....x.x.....x.x.....x', x2('x.x.x.x.x.x.x.x.'), '..........................x.....'),
    rushing: D('x..x..x.x..x.x..x.xx..x...x.x...', '....x.....x.x.....x.x...x...x.x.', '.xx..x.x.x....xx.x...x.x.x.x...x', x2('xxxxxxxxxxxxxxxx')),
    half: D('x.....x.........x.........xx....', x2('........x.......'), '...............x.........x.....x', x2('x.x.x.x.x.x.x.x.'), '......x...............x.........'),
    chopped: D('x.x...x...xx..x.x..x..x..xx...x.', '....x..x....x.......x..x....x.xx', '..x..x..xx.x...x..x..x..x..x.x..', x2('x.x.x.x.x.x.x.x.'), '......x...............x.........'),
    liquid: D('x.........x.....x..x......x.....', x2('....x.......x...'), '..x....x.x....x...x....x.x.....x', x2('xxxxx.xxxxxxx.xx'), x2('..........x.....')),
    roller: D(x2('x.....x...x.....'), x2('....x.......x...'), '.......x.x.....x.......x.x..x..x', x2('x.xxx.x.x.xxx.x.'), '..............................x.') };
  // Pitch of the kick, pitch of the snare, how long they ring, 1 for old-console noise
  const KIT = { deep: [1, 1, 1, 0], dusty: [0.95, 0.85, 1, 1], hall: [0.85, 0.8, 1.6, 0], tin: [1.35, 1.6, 0.7, 1] };
  const TUNE = { sparse: L('0,4,6 20,2,8'), lullaby: L('0,2,3 4,4,3 8,7,6 16,6,3 20,4,3 24,2,6'), lonely: L('8,11,8 24,9,7'), question: L('0,4,3 6,6,3 12,7,4 22,4,6') };
  const SPARK = { morse: [7, 7, -1, 7, -1, -1, 4, -1, 7, -1, -1, -1], pulse: [0, -1, 0, -1, 4, -1, 0, -1], three: [0, 4, 7, -1, 2, 6] };
  // All numbers are the sound lab's sliders. key: semitones above C. chords: steps of the scale, two bars each
  // form: one letter for every four bars. A everything, B without drums, D without bass, P neither
  const LIST = [
    { name: 'Still Water', bpm: 158, key: 5, scale: 'dreamy', chords: [0, 3, 0, 5], form: 'BAAPAAABAADA', bass: { line: 'drop', snd: 'round', vol: 71, thump: 45, tone: 0, bright: 0, crunch: 100, len: 111, rev: 39, oct: -1, duck: 0 }, drums: { line: 'hats', kit: 'deep', vol: 62, pitch: 48, rev: 45, hats: 50, swing: 67 }, haze: { snd: 'summer', vol: 37, bright: 10, rev: 100 }, tune: { line: 'sparse', snd: 'bells', vol: 16, rev: 100 }, spark: { line: 'morse', snd: 'plucks', vol: 9, rev: 100 } },
    { name: 'Open Water', bpm: 166, key: 8, scale: 'floating', chords: [0, 3, 5, 4], form: 'AAAABAAAAPAA', bass: { line: 'leaning', snd: 'wide', vol: 40, thump: 60, tone: 35, bright: 85, crunch: 0, len: 99, rev: 0, oct: 0, duck: 45 }, drums: { line: 'classic', kit: 'hall', vol: 62, pitch: 50, rev: 22, hats: 50, swing: 0 }, haze: { snd: 'choir', vol: 50, bright: 40, rev: 70 }, tune: { line: 'lullaby', snd: 'keys', vol: 27, rev: 100 } },
    { name: 'Rooftop Chase', bpm: 174, key: 5, scale: 'minor', chords: [0, 6, 5, 4], form: 'AADAAABAADAA', bass: { line: 'gallop', snd: 'plucked', vol: 75, thump: 59, tone: 25, bright: 36, crunch: 45, len: 70, rev: 45, oct: 0, duck: 45 }, drums: { line: 'rushing', kit: 'dusty', vol: 62, pitch: 0, rev: 22, hats: 50, swing: 0 }, tune: { line: 'lonely', snd: 'ghost', vol: 13, rev: 100 }, spark: { line: 'pulse', snd: 'buzz', vol: 27, rev: 100 } },
    { name: 'Stairwell', bpm: 155, key: 10, scale: 'floating', chords: [0, 5, 2, 6], form: 'AABAAAAPAABA', bass: { line: 'walker', snd: 'plucked', vol: 49, thump: 67, tone: 76, bright: 82, crunch: 45, len: 114, rev: 62, oct: 2, duck: 45 }, drums: { line: 'half', kit: 'hall', vol: 62, pitch: 38, rev: 44, hats: 50, swing: 0 }, haze: { snd: 'drone', vol: 50, bright: 40, rev: 70 }, spark: { line: 'three', snd: 'plucks', vol: 17, rev: 50 } },
    { name: 'First Light', bpm: 158, key: 3, scale: 'minor', chords: [0, 1, 2, 3], form: 'DAAAADAAPAAA', bass: { line: 'far', snd: 'sub', vol: 100, thump: 74, tone: 35, bright: 29, crunch: 0, len: 62, rev: 15, oct: 0, duck: 45 }, drums: { line: 'chopped', kit: 'deep', vol: 62, pitch: 43, rev: 13, hats: 50, swing: 0 }, haze: { snd: 'fog', vol: 46, bright: 100, rev: 0 }, spark: { line: 'pulse', snd: 'box', vol: 22, rev: 100 } },
    { name: 'Tin City', bpm: 164, key: 1, scale: 'dark', chords: [0, 3, 0, 5], form: 'AAADAABAAADA', bass: { line: 'two', snd: 'round', vol: 100, thump: 100, tone: 35, bright: 65, crunch: 100, len: 60, rev: 11, oct: -1, duck: 100 }, drums: { line: 'liquid', kit: 'tin', vol: 45, pitch: 0, rev: 0, hats: 100, swing: 23 }, haze: { snd: 'drone', vol: 50, bright: 18, rev: 100 }, tune: { line: 'sparse', snd: 'bells', vol: 42, rev: 55 }, spark: { line: 'morse', snd: 'bells', vol: 18, rev: 100 } },
    { name: 'Night Bus', bpm: 170, key: 7, scale: 'dark', chords: [0, 5, 2, 6], form: 'ADAAAADAABAA', bass: { line: 'roller', snd: 'round', vol: 75, thump: 60, tone: 35, bright: 34, crunch: 0, len: 80, rev: 18, oct: 0, duck: 45 }, drums: { line: 'chopped', kit: 'dusty', vol: 62, pitch: 50, rev: 22, hats: 50, swing: 0 }, haze: { snd: 'fog', vol: 50, bright: 40, rev: 70 }, spark: { line: 'pulse', snd: 'buzz', vol: 30, rev: 50 } },
    { name: 'Undertow', bpm: 170, key: 7, scale: 'minor', chords: [0, 6, 5, 4], form: 'BAAAAPAAADAA', bass: { line: 'tide', snd: 'sub', vol: 61, thump: 100, tone: 39, bright: 48, crunch: 100, len: 160, rev: 0, oct: -1, duck: 0 }, drums: { line: 'roller', kit: 'tin', vol: 70, pitch: 0, rev: 18, hats: 50, swing: 0 }, tune: { line: 'question', snd: 'plucks', vol: 28, rev: 45 }, spark: { line: 'pulse', snd: 'box', vol: 9, rev: 0 } }];
  const PARTS = { bass: 0.8, drums: 1.5, haze: 1.9, tune: 1.6, spark: 1.6 }, sq = v => (v / 100) ** 1.6, hz = m => 440 * 2 ** ((m - 69) / 12);

  function band(ac, noise) {
    const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; }, filt = (type, f, q = 0.7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
    const R = ac.sampleRate, out = gain(0.68), lim = ac.createDynamicsCompressor(), bus = {}, send = {}, verb = ac.createConvolver(), crush = ac.createBuffer(1, R, R);
    lim.threshold.value = -8; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.12; lim.knee.value = 4; out.connect(lim);
    { const b = crush.getChannelData(0), h = Math.round(R / 7000); for (let i = 0; i < b.length; i++) b[i] = i % h ? b[i - 1] : Math.random() * 2 - 1; }
    { const I = ac.createBuffer(2, R * 3.4, R); for (let q = 0; q < 2; q++) { const d = I.getChannelData(q); let y = 0; for (let i = 0; i < d.length; i++) { const x = i / d.length; y += (Math.random() * 2 - 1 - y) * (0.55 - 0.45 * x); d[i] = y * (1 - x) ** 3 * Math.min(1, i / (R * 0.02)); } } verb.buffer = I; verb.connect(filt('highpass', 140)).connect(out); }
    for (const k in PARTS) { bus[k] = gain(0); bus[k].connect(out); send[k] = gain(0); bus[k].connect(send[k]).connect(verb); }
    // Bass: brightness, then clean and crunchy side by side, then the duck that makes way for the kick. The thump under every note goes round the duck
    const bassF = filt('lowpass', 300, 0.6), dry = gain(1), wet = gain(0), duck = gain(1), thump = gain(0), shape = ac.createWaveShaper(); { const c = new Float32Array(1025); for (let i = 0; i < 1025; i++) c[i] = Math.tanh(6 * (i / 512 - 1)); shape.curve = c; shape.oversample = '2x'; }
    bassF.connect(dry).connect(duck); bassF.connect(shape).connect(filt('lowpass', 2400)).connect(wet).connect(duck); duck.connect(bus.bass); thump.connect(bus.bass);
    let T = null, last = 0;
    function use(song, t) { T = song; last = 0; const to = (p, v) => p.setTargetAtTime(v, t, 0.03); for (const k in PARTS) { to(bus[k].gain, T[k] ? sq(T[k].vol) * PARTS[k] : 0); to(send[k].gain, T[k] ? sq(T[k].rev) * (k === 'bass' ? 1.6 : 1.3) : 0); } const c = T.bass.crunch / 100; to(dry.gain, 1 - c * 0.7); to(wet.gain, c * 0.35); to(thump.gain, sq(T.bass.thump) * 2.4); }
    const pitch = (step, root, base) => { const s = SCALES[T.scale], q = step + root, o = Math.floor(q / 7); return base + T.key + s[q - o * 7] + 12 * o; };
    // osc holds a note, ping is struck and dies away, hiss is a burst of noise
    function osc(type, f, t, d, v, to, { a = 0.005, r = 0.05, from = 0, ft = 0.05, cents = 0 } = {}) { const o = ac.createOscillator(), g = gain(0), e = t + Math.max(a, d); o.type = type; o.detune.value = cents; o.frequency.setValueAtTime(from || f, t); if (from) o.frequency.exponentialRampToValueAtTime(f, t + ft); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, e); g.gain.linearRampToValueAtTime(0, e + r); o.connect(g).connect(to); o.start(t); o.stop(e + r + 0.02); }
    function ping(type, f, t, d, v, to, from = 0, ft = 0.04) { const o = ac.createOscillator(), g = gain(0); o.type = type; o.frequency.setValueAtTime(from || f, t); if (from) o.frequency.exponentialRampToValueAtTime(f, t + ft); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0002, t + d); o.connect(g).connect(to); o.start(t); o.stop(t + d + 0.02); }
    function hiss(buf, type, f, q, t, d, v, to) { const s = ac.createBufferSource(), g = gain(0); s.buffer = buf; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0002, t + d); s.connect(filt(type, f, q)).connect(g).connect(to); s.start(t, Math.random() * 0.7); s.stop(t + d + 0.02); }
    const BASSES = {
      sub: (f, t, d) => { osc('sine', f, t, d, 0.8, bassF); osc('sine', f * 2, t, d * 0.6, 0.07, bassF); }, round: (f, t, d) => { osc('triangle', f, t, d, 0.85, bassF); osc('sine', f, t, d, 0.25, bassF); },
      wide: (f, t, d) => { osc('sine', f, t, d, 0.55, bassF); for (const c of [-9, 9]) osc('sawtooth', f, t, d, 0.2, bassF, { cents: c, a: 0.015 }); },
      plucked: (f, t, d) => { ping('triangle', f, t, Math.max(0.25, d * 1.1), 0.95, bassF); ping('sine', f, t, Math.max(0.3, d * 1.2), 0.35, bassF); ping('triangle', f * 3, t, 0.07, 0.16, bassF); } };
    function low(f, t, d) { BASSES[T.bass.snd](f, t, d); const p = 30 + T.bass.tone * 0.5; ping('sine', p + 8, t, 0.16 + 0.1 * (1 - T.bass.tone / 100), 0.95, thump, p * 4.2, 0.045); hiss(noise, 'highpass', 1800, 0.7, t, 0.008, 0.12, thump); }
    const tuned = () => 2 ** ((T.drums.pitch - 50) / 60), DRUM = {
      K: (t, k) => { const p = tuned() * k[0]; ping('sine', 46 * p, t, 0.2 * Math.sqrt(k[2]), 0.95, bus.drums, 185 * p, 0.05); hiss(noise, 'highpass', 2600, 0.7, t, 0.01, 0.16, bus.drums); duck.gain.setValueAtTime(1 - T.bass.duck / 100 * 0.85, t); duck.gain.linearRampToValueAtTime(1, t + 0.11); },
      S: (t, k, v = 1) => { const p = tuned() * k[1]; hiss(k[3] ? crush : noise, 'bandpass', 1900 * p, 0.8, t, 0.15 * k[2], 0.75 * v, bus.drums); ping('triangle', 185 * p, t, 0.12, 0.42 * v, bus.drums, 270 * p, 0.03); }, g: (t, k) => hiss(k[3] ? crush : noise, 'bandpass', 2200 * k[1], 0.9, t, 0.05 * k[2], 0.2, bus.drums),
      h: t => hiss(noise, 'highpass', 7800, 0.7, t, 0.032, sq(T.drums.hats) * 0.42, bus.drums), H: (t, k) => hiss(noise, 'highpass', 6400, 0.7, t, 0.17 * k[2], sq(T.drums.hats) * 0.36, bus.drums) };
    // The haze: [wave, step, octave, loudness, cents]
    const each = (l, f) => l.flatMap(f), CH = [0, 2, 4, 6], HAZE = { fog: each(CH, c => [['sawtooth', c, 48, 0.045, -7], ['sawtooth', c, 48, 0.045, 7]]), drone: [['sawtooth', 0, 36, 0.1, -6], ['sawtooth', 0, 36, 0.1, 8], ['triangle', 4, 48, 0.09, 0], ['sine', 1, 60, 0.03, 0]], summer: each([0, 4, 8, 9], c => [['triangle', c, 60, 0.075, 4], ['sine', c, 72, 0.045, -4]]), choir: each(CH, c => [['sawtooth', c, 48, 0.1, -8], ['sawtooth', c, 48, 0.1, 8]]) };
    function haze(t, d, root) { const F = filt('lowpass', 250 * 2 ** (T.haze.bright / 100 * 4.5), 0.5); F.connect(bus.haze); for (const [type, step, base, v, cents] of HAZE[T.haze.snd]) { let to = F; if (T.haze.snd === 'choir') { to = filt('bandpass', step % 4 ? 1050 : 620, 2.2); to.connect(F); } osc(type, hz(pitch(step, root, base)), t, d, v, to, { a: d * 0.3, r: d * 0.35, cents }); } }
    const VOICE = {
      bells: (f, t, d, to) => { ping('sine', f * 2, t, 1.1, 0.3, to); ping('sine', f * 5.5, t, 0.25, 0.08, to); ping('sine', f, t, 0.8, 0.15, to); }, keys: (f, t, d, to) => { ping('triangle', f, t, 0.7, 0.42, to); ping('sine', f * 4, t, 0.12, 0.12, to); ping('sine', f * 2, t, 0.4, 0.12, to); },
      ghost: (f, t, d, to) => { osc('sine', f, t, d * 0.8, 0.26, to, { a: d * 0.3, r: d * 0.8 + 0.2, from: f * 0.97, ft: d * 0.4 }); osc('sine', f * 2, t, d * 0.6, 0.05, to, { a: d * 0.4, r: d * 0.6 + 0.1, cents: 9 }); }, plucks: (f, t, d, to) => { ping('triangle', f * 2, t, 0.22, 0.42, to); ping('square', f * 2, t, 0.05, 0.05, to); },
      box: (f, t, d, to) => { ping('sine', f * 4, t, 0.6, 0.26, to); ping('triangle', f * 4, t, 0.06, 0.16, to); }, buzz: (f, t, d, to, fast) => { const F = filt('lowpass', 1100 + fast * 1800, 4); F.connect(to); osc('sawtooth', f, t, 0.05, 0.24, F, { r: 0.05 }); } };
    // One sixteenth. n counts from the start of the song. fast is 0 to 1: standing still there is haze, bass and hats, then the beat, the soft snares and tune, and the sparkle. over is the second gear, for real speed
    function play(n, at, step, fast, over) {
      const i = n % 32, bar = n >> 4, form = q => T.form[(q + 12) % 12], q4 = bar >> 2, part = form(q4), drums = part === 'A' || part === 'D', low4 = part === 'A' || part === 'B', next = form(q4 + 1), t = at + (i % 2 ? step * T.drums.swing / 100 * 0.5 : 0), k = KIT[T.drums.kit], R = DRUMS[T.drums.line], root = T.chords[(n >> 5) % 4];
      if (i % 4 === 0) bassF.frequency.setTargetAtTime(110 * 2 ** (T.bass.bright / 100 * 5) * (0.8 + fast * 0.4), at, 0.05);
      if (drums) for (const q in DRUM) if (R[q][i] === 'x' && (fast > 0.25 || q !== 'g') && (fast > 0.1 || q === 'h')) DRUM[q](t, k);
      if (R.S && fast > 0.2 && bar % 4 === 3 && !drums && 'AD'.includes(next) && n % 16 > 7 && (n % 2 === 0 || n % 16 > 11)) DRUM.S(at, k, 0.15 + (n % 16 - 8) * 0.07); // a roll, then a crash, brings the drums back
      if (R.S && fast > 0.2 && n % 64 === 0 && drums && (over > 0.4 || n && !'AD'.includes(form(q4 - 1)))) hiss(noise, 'highpass', 4200, 0.7, at, 1.1, 0.16, bus.drums);
      if (drums && over > 0.15 && n % 4 === 2) hiss(noise, 'highpass', 7200, 0.7, at, 0.09, 0.14 * over, bus.drums);
      if (low4) for (const [s, deg, len] of BASS[T.bass.line]) if (s === i) { const o = 12 * T.bass.oct; let m = pitch(deg, root, 24) + o; while (m < 27) m += 12; while (m > 50 + o) m -= 12; low(hz(m), t, Math.max(0.04, len * step * T.bass.len / 100 - 0.03)); }
      if (T.haze && i === 0) haze(t, step * 27.2, root);
      if (T.tune && (fast >= 0.2 || part === 'P')) for (const [s, deg, len] of TUNE[T.tune.line]) if (s === i) VOICE[T.tune.snd](hz(pitch(deg, root, 60)), t, len * step, bus.tune);
      if (T.spark && (fast >= 0.4 || part === 'P')) { const l = SPARK[T.spark.line], d = l[n % l.length]; if (d >= 0) VOICE[T.spark.snd](hz(pitch(d, root, 60)), t, step, bus.spark, fast); }
    }
    return { out: lim, use, play };
  }
  return { LIST, band };
})();
