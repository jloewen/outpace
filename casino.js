// The Casino: a warehouse of a place that never ends, mostly dark, with a small lit corner where the tables still work. The games are in tables.js.
// The floor repeats every PER meters. Walk far enough and you are quietly put back one repeat, so there is always more of it, and it is never far home.
const Casino = (() => {
  const HID = 0x010203, TILE = 72, PER = TILE * 3, FAR = 360, SPAN = 6, TOP = 22, V = (x, y, z) => new THREE.Vector3(x, y, z); // blocks in HID are solid but never drawn: the models below stand there
  // What stands where is in hall.js: nine squares of rooms, one look for each floor
  const kindAt = Hall.kindAt, SOLID = Array.from({ length: 9 }, (_, k) => Hall.solid(k)), shapes = {}; let level = 0;
  const def = Levels.ready({ id: 'casino', name: 'Casino', pal: 'Noir', pats: ['plain', 'plain', 'plain', 'plain', 'plain'], seed: 7, free: true, open: true, hall: true, clear: 1.3,
    build(S) { S.way(0, 0, 0); const box = (x0, y0, z0, x1, y1, z1) => S.box(-z1, x0, y0, -z0, x1, y1, HID), E = TILE * (SPAN + 0.5); box(-E, -4, -E, E, 0, E); box(-E, TOP, -E, E, TOP + 3, E);
      for (let i = -SPAN; i <= SPAN; i++) for (let j = -SPAN; j <= SPAN; j++) if (i || j) for (const b of SOLID[kindAt(i, j)]) box(b[0] + i * TILE, b[1], b[2] + j * TILE, b[3] + i * TILE, b[4], b[5] + j * TILE); for (const b of Tables.HARD) box(...b); for (const b of Hall.home(0, false)) box(...b); Beyond.solid(box); } });
  { const make = def.make; def.make = (K, all, z) => { const r = make(K, all, z); for (const l of [all.boxes, all.deco]) for (const b of l) b.hid = true; return r; }; }
  const START = { x: 0, y: 0.05, z: 14 };

  // ---------- drawing. One plain shader for all of it: pools of light from the ceiling, and the dark in between ----------
  const G = new THREE.Group(), near = new THREE.Group(), U = { t: { value: 0 }, F: { value: new THREE.Color(0x241c30) }, up: { value: 0 }, W: { value: new THREE.Vector3(1, 1, 1) } }, want = new THREE.Vector3(1, 1, 1);
  const LIGHT = `uniform float t,up;uniform vec3 F,W;varying vec3 P,N;
float lamp(vec2 p){vec2 g=mod(floor(p/36.),6.);float r=fract(sin(dot(g,vec2(12.9,78.2)))*437.5),k=r<.45+up*.5?1.:r<.62?step(.12,fract(floor(t*9.)*.618))*step(.3,sin(t*.7+r*40.)+1.2)*.8:.12;vec2 c=mod(p,36.)-18.;return k*(1.-smoothstep(3.,19.,length(c)));}
vec3 lit(vec3 c,float glow){float home=1.-smoothstep(22.,50.,length(P.xz)),l=.21+up*.12+max(home*.92,lamp(P.xz)*(.66+up*.2));l=floor(l*14.+.5)/14.;if(P.y>120.)l=.8;float s=N.y>.5?1.:N.y<-.5?.42:abs(N.x)>.5?.62:.8;vec3 warm=mix(vec3(.72,.66,1.05),vec3(1.12,.98,.78),clamp(l,0.,1.));
vec3 o=mix(c*warm*l*s*1.15,c,clamp(glow,0.,1.))*max(1.,glow)*mix(W,vec3(1.),clamp(glow,0.,1.));float d=length(P-cameraPosition);return mix(F*W,o,exp(-d*d/4400.));}\n`;
  const VERT = 'varying vec3 P,N;varying vec2 q;varying vec3 C;attribute float glow;varying float gl;void main(){mat4 M=modelMatrix;\n#ifdef USE_INSTANCING\nM=modelMatrix*instanceMatrix;\n#endif\nvec4 w=M*vec4(position,1.);P=w.xyz;N=normalize(mat3(M)*normal);q=uv;C=vec3(1.);gl=glow;\n#ifdef USE_COLOR\nC=color;\n#endif\ngl_Position=projectionMatrix*viewMatrix*w;}';
  const mat = (body, o = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { t: U.t, up: U.up, F: U.F, W: U.W, ...u }, vertexShader: VERT, fragmentShader: LIGHT + 'varying vec2 q;varying vec3 C;varying float gl;uniform sampler2D map;' + body, ...o });
  const plain = () => mat('void main(){gl_FragColor=vec4(lit(C,gl),1.);}', { vertexColors: true });
  // A flat picture lying or standing in the hall. glow = how much light of its own it has
  const picture = (tex, glow = 0) => mat(`void main(){vec4 m=texture2D(map,q);if(m.a<.5)discard;gl_FragColor=vec4(lit(m.rgb,${glow.toFixed(2)}),1.);}`, { side: THREE.DoubleSide }, { map: { value: tex } });
  let stuff = null; const col = new THREE.Color();
  function blocks(L) { const P = [], N = [], K = [], W = [], T = []; for (const [a, b, c, d, e, f, h, g = 0] of L) { const o = new THREE.BoxGeometry(d - a, e - b, f - c).toNonIndexed().translate((a + d) / 2, (b + e) / 2, (c + f) / 2); for (const v of o.attributes.position.array) P.push(v); for (const v of o.attributes.normal.array) N.push(v); for (const v of o.attributes.uv.array) T.push(v); col.setHex(h); for (let k = 0; k < 36; k++) { K.push(col.r, col.g, col.b); W.push(g); } }
    return new THREE.Mesh(solidOf(P, N, K, W, T), stuff = stuff || plain()); }
  const solidOf = (P, N, K, W, T) => { const o = new THREE.BufferGeometry(); for (const [n, l, s] of [['position', P, 3], ['normal', N, 3], ['color', K, 3], ['glow', W, 1], ['uv', T, 2]]) o.setAttribute(n, l instanceof Float32Array ? new THREE.BufferAttribute(l, s) : new THREE.Float32BufferAttribute(l, s)); return o; };
  // Thousands of blocks at once, written straight into place: 24 corners each, and no floor side, which nobody sees
  const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]; 
  function many(l) {
    let n = 0; for (const b of l) n += b[1] > 0.3 ? 6 : 5; const P = new Float32Array(n * 12), N = new Int8Array(n * 12), C = new Uint8Array(n * 12), W = new Float32Array(n * 4), I = new Uint32Array(n * 6); let v = 0, q = 0;
    for (const [a, b, c, d, e, f, h, g] of l) for (let s = 0; s < (b > 0.3 ? 6 : 5); s++) { const m = SIDES[s], v0 = v; for (let k = 0; k < 4; k++) { const u = k === 1 || k === 2, w = k > 1; let x, y, z; if (m[0]) { x = m[0] > 0 ? d : a; y = w ? e : b; z = u === m[0] > 0 ? c : f; } else if (m[1]) { y = m[1] > 0 ? e : b; x = u ? d : a; z = w === m[1] > 0 ? c : f; } else { z = m[2] > 0 ? f : c; y = w ? e : b; x = u === m[2] > 0 ? d : a; } const i = v * 3; P[i] = x; P[i + 1] = y; P[i + 2] = z; N[i] = m[0] * 127; N[i + 1] = m[1] * 127; N[i + 2] = m[2] * 127; C[i] = h >> 16; C[i + 1] = h >> 8 & 255; C[i + 2] = h & 255; W[v++] = g; } I[q++] = v0; I[q++] = v0 + 1; I[q++] = v0 + 2; I[q++] = v0; I[q++] = v0 + 2; I[q++] = v0 + 3; }
    const o = new THREE.BufferGeometry(), at = (k, r, s, u) => o.setAttribute(k, new THREE.BufferAttribute(r, s, u)); at('position', P, 3); at('normal', N, 3, true); at('color', C, 3, true); at('glow', W, 1); o.setIndex(new THREE.BufferAttribute(I, 1)); o.computeBoundingSphere(); return o;
  }
  // Every word on the signs, on one sheet. A sign is a few pieces cut from it
  let house = null; function atlas() {
    const L = Hall.WORDS, [t, g] = canvas(160, L.length * 16), go = () => { g.fillStyle = '#12101c'; g.fillRect(0, 0, 160, L.length * 16); g.textBaseline = 'middle'; g.font = '16px VT323,monospace'; L.forEach((w, i) => { const y = i * 16; g.fillStyle = i < 3 ? '#ff6f57' : w === 'Staff only' || w === 'No exit' || w === 'Not this way' ? '#ff9a8a' : w === 'Casino' ? '#ffd23f' : '#f4ecdc'; if (i < 3) { const l = [['....x...', '..xxx...', 'xxxxxxxx', '..xxx...', '....x...'], ['...x....', '...xxx..', 'xxxxxxxx', '...xxx..', '...x....'], ['...xx...', '..xxxx..', '.xxxxxx.', '...xx...', '...xx...']][i]; l.forEach((r, j) => [...r].forEach((q, k) => { if (q === 'x') g.fillRect(k * 2, y + 3 + j * 2, 2, 2); })); } else { g.textAlign = 'left'; g.fillText(w.toUpperCase(), 3, y + 8, 154); } }); t.needsUpdate = true; }; go(); document.fonts?.load('16px VT323').then(go); return t;
  }
  // l = [x, y, z, way it faces (0 to 3: +z, +x, -z, -x), width, height, which word, side: 0 middle, -1 left, 1 right]
  function plates(l) {
    const P = [], N = [], T = [], I = [], M = Hall.WORDS.length; for (const [x, y, z, d, w, h, i] of l) { const c = [1, 0, -1, 0][d], s = [0, -1, 0, 1][d], n = P.length / 3, u = i < 3 ? 0.1 : 0.5625; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + c * p * w / 2, y + q * h / 2, z + s * p * w / 2); N.push(-s, 0, c); T.push(p > 0 ? u : 0, 1 - (i + (q > 0 ? 0 : 1)) / M); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const o = new THREE.BufferGeometry(); for (const [k, r, q] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2]]) o.setAttribute(k, new THREE.Float32BufferAttribute(r, q)); o.setIndex(I); o.computeBoundingSphere(); return o;
  }
  const shape = f => shapes[f] = shapes[f] || Array.from({ length: 9 }, (_, k) => many(Hall.make(k, f)));
  // Another floor: the same rooms, kept in another way. The next one up is made ready while nothing much goes on
  function dress(f) { level = f; U.up.value = f / 3; if (built) { tiles.geo = shape(f); tiles.I = undefined; if (house) { house.geometry.dispose(); house.geometry = many(Hall.home(f, true)); } } }
  let ahead = 0; function getReady(dt) { if (level < 3 && !shapes[level + 1] && (ahead += dt) > 2) { ahead = 0; const g = shapes.next = shapes.next || [], k = g.length; g.push(many(Hall.make(k, level + 1))); ahead = 1.9; if (g.length === 9) { shapes[level + 1] = g; shapes.next = null; } } }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.encoding = THREE.sRGBEncoding; return [t, c.getContext('2d')]; };

  let api = null, built = false, tiles = [], shade, back, someone, wait = 60, there = 0, quiet = 20, purse = -1, wasDev, clock = 0;
  function build() {
    built = true; const flat = (y, up, body) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), mat(body)); m.rotation.x = up ? -Math.PI / 2 : Math.PI / 2; m.position.y = y; G.add(m); return m; };
    // A carpet somebody once chose, and a ceiling of tiles with a lamp here and there
    const floor = flat(0, true, 'void main(){vec2 p=floor(P.xz*6.)/3.+.166,m=mod(p,6.)-3.,h=mod(p+3.,6.)-3.;float a=length(m),b=abs(h.x)+abs(h.y);vec3 c=vec3(.13,.022,.04);vec2 g=mod(floor(P.xz/36.),6.);float r=length(P.xz)<40.?.0:fract(sin(dot(g,vec2(41.3,17.7)))*91.7);vec3 A=up>.8?vec3(.15,.02,.03):up>.5?vec3(.08,.03,.14):up>.2?vec3(.02,.06,.1):vec3(.12,.03,.04),B=mix(vec3(.2,.085,.035),vec3(.42,.25,.06),up);if(r<.2){if(abs(a-2.)<.26)c=vec3(.2,.085,.035);else if(a<.9)c=vec3(.035,.05,.13);else if(b<.8)c=vec3(.17,.05,.03);else if(b>1.7&&b<2.)c=vec3(.08,.018,.05);if(up>.2&&r>0.)c=mix(c,A,.6);}else if(r<.4){vec2 k=mod(p,4.)-2.;float d=abs(k.x)+abs(k.y);c=d<.7?B:abs(d-2.)<.2?B*.7:d<2.?A:A*.55;}else if(r<.6){float s=mod(p.x+abs(mod(p.y,4.)-2.)*1.,3.);c=s<.35?B:s<1.5?A:A*.5;}else if(r<.8){vec2 k=mod(floor(P.xz/1.5),2.);c=k.x==k.y?mix(vec3(.16,.14,.13),vec3(.5,.44,.36),up):mix(vec3(.04,.035,.045),vec3(.05,.03,.04),up);}else{vec2 k=mod(p,8.)-4.;float d=max(abs(k.x),abs(k.y));c=mod(floor(d*1.5),2.)<1.?A:A*.45;if(d<.6)c=B;}if(abs(P.x)<21.5&&P.z>-11.5&&P.z<20.5)c=c*1.25+vec3(.012,.005,.002);gl_FragColor=vec4(lit(c*1.25,0.),1.);}');
    const roof = flat(TOP, false, 'void main(){if(abs(P.x)<4.15&&P.z>20.45&&P.z<27.55)discard;vec2 m=mod(P.xz,4.),c=mod(P.xz+36.,72.)-36.;float on=max(lamp(P.xz),(1.-smoothstep(30.,46.,length(floor(P.xz)+.5))));vec3 k=vec3(.2,.18,.17);if(m.x<.14||m.y<.14)k*=.35;vec2 l=mod(P.xz+2.,8.);bool tube=l.x>2.2&&l.x<5.8&&l.y>2.8&&l.y<5.2&&length(c)<30.;gl_FragColor=vec4(tube?lit(mix(vec3(.05,.05,.07),vec3(1.,.93,.74),step(.18,on)),step(.18,on)):lit(k,0.),1.);}'); floor.userData.y = 0; roof.userData.y = TOP;
    const none = new THREE.BufferGeometry(); stuff = stuff || plain(); for (let k = 0; k < 25; k++) { const m = new THREE.Mesh(none, stuff); m.sign = new THREE.Mesh(none, picture(atlas(), 0.85)); if (k) m.sign.material = tiles[0].sign.material; m.add(m.sign); tiles.push(m); G.add(m); } tiles.geo = shape(0); tiles.signs = Array.from({ length: 9 }, (_, k) => plates(Hall.signs(k)));
    house = new THREE.Mesh(many(Hall.home(0, true)), stuff); near.add(house, new THREE.Mesh(plates(Hall.homeSigns), tiles[0].sign.material)); Beyond.build({ G, many, plates, mat, tiles, api: () => api, tone, hiss, F: U.F });
    shade = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;void main(){float r=length(floor(q*5.)/5.+.1);gl_FragColor=vec4(0.,0.,0.02,r<.9?.4:0.);}' })); shade.rotation.x = -Math.PI / 2; G.add(shade);
    back = new THREE.Mesh(new THREE.SphereGeometry(330, 12, 8), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { F: U.F, W: U.W }, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 F,W;void main(){gl_FragColor=vec4(F*W,1.);}' })); G.add(back);
    // Somebody a long way off. Never near, and gone when you look
    someone = blocks([[-0.28, 0, -0.14, -0.06, 1, 0.14, 0x05040a], [0.06, 0, -0.14, 0.28, 1, 0.14, 0x05040a], [-0.34, 1, -0.18, 0.34, 2, 0.18, 0x05040a], [-0.5, 0.7, -0.1, -0.36, 1.95, 0.1, 0x05040a], [0.36, 0.7, -0.1, 0.5, 1.95, 0.1, 0x05040a], [-0.2, 2.05, -0.2, 0.2, 2.6, 0.2, 0x0a0812]]); someone.visible = false; G.add(someone);
    G.add(near); Tables.build({ G: near, blocks, canvas, picture, tone, hiss, api: () => api, money, card, tint: c => want.set(...c), dress, rest: () => { const s = seatNear(); return s ? `<b>${api.key()}</b> sit down` : ''; } }); G.visible = false; View.scene.add(G);
  }
  const tone = (...a) => api.sound.tone(...a), hiss = (...a) => api.sound.hiss(...a), $ = id => document.getElementById(id);
  // The purse. Shown = what you have been told about so far: a win is yours at once, but the wheel is still turning
  function money(n = api.S.coins, hit) { if (n === purse && wasDev === Feats.dev && !hit) return; purse = n; wasDev = Feats.dev; $('purseN').textContent = Feats.dev ? 'Unlimited' : Shop.coins(n); if (hit) { const el = $('purse'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } }
  function card(l) { const el = $('won'), many = l && l.length > 1; el.hidden = !l || !l.length; if (el.hidden) return; el.className = 'hud' + (many ? ' many' : ''); el.innerHTML = l.map(w => `<div><img alt="" src="${Shop.portrait(w.item, api.S.wear)}"><b>${w.item.name}</b><i class="t${w.item.tier}">${Feats.TIERS[w.item.tier].name}</i><span>${w.dup ? 'You had it. ' + w.back + ' coins back' : Feats.dev ? 'Dev mode: not kept' : 'New'}</span></div>`).join(''); }

  function enter(a) { api = a; a.sit = sit; Seat.drop(); if (!built) build(); G.visible = true; purse = -1; money(); card(null); someone.visible = false; wait = 45 + Math.random() * 60; Tables.enter(); Beyond.enter(); follow(api.player.p); View.C.act = View.C.cine = null; api.tip(''); }
  function leave() { if (!built || !G.visible) return; Seat.drop(); Tables.leave(); G.visible = false; View.C.act = View.C.cine = null; card(null); api.tip(''); }
  // The seats of the square you stand in
  function seatNear() { const p = api.player.p, I = Math.round(p.x / TILE), J = Math.round(p.z / TILE), l = Hall.seatsOf(I || J ? kindAt(I, J) : -1, Tables.floor), hit = Seat.near(l, { x: p.x - I * TILE, y: p.y, z: p.z - J * TILE }); return hit && { a: hit.a, q: { ...hit.q, x: hit.q.x + I * TILE, z: hit.q.z + J * TILE } }; }
  function sit() { const s = seatNear(); if (s) { Seat.sit(s, api.player.p); api.tip(`<b>${api.key()}</b> sit another way`); tone(180, 140, 0.08, 0.06, 'triangle'); } }
  function follow(p) {
    const I = Math.round(p.x / TILE), J = Math.round(p.z / TILE); if (tiles.I !== I || tiles.J !== J) { tiles.I = I; tiles.J = J; tiles.forEach((m, k) => { const i = I + k % 5 - 2, j = J + Math.floor(k / 5) - 2; m.visible = !!(i || j); m.geometry = tiles.geo[kindAt(i, j)]; m.sign.geometry = tiles.signs[kindAt(i, j)]; m.position.set(i * TILE, 0, j * TILE); }); }
    back.position.set(p.x, 0, p.z); near.visible = Math.hypot(p.x, p.z) < 130; shade.position.set(p.x, 0.03 + (p.y > 0.9 && World.ray ? Math.max(0, p.y - World.ray(p.x, p.y + 0.3, p.z, 0, -1, 0, 30) + 0.3 || 0) : 0), p.z);
  }
  function haunt(dt, p) {
    if (!Odd.on || api.calm()) { someone.visible = false; return; } if ((quiet -= dt) < 0) { quiet = 35 + Math.random() * 60; const f = [392, 330, 494][Math.floor(Math.random() * 3)]; tone(f, f, 0.5, 0.012, 'sine'); tone(f * 1.5, f * 1.5, 0.6, 0.008, 'sine', 0.5); } // a machine, somewhere, pays out
    if (!someone.visible) { if ((wait -= dt) > 0 || Tables.busy) return; wait = 90 + Math.random() * 150; const a = View.C.yaw + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.2), r = 66 + Math.random() * 14; someone.position.set(p.x - Math.sin(a) * r, 0, p.z - Math.cos(a) * r); someone.rotation.y = a; someone.visible = true; there = 0; return; }
    there += dt; const x = someone.position.x - p.x, z = someone.position.z - p.z, d = Math.hypot(x, z), look = (-Math.sin(View.C.yaw) * x - Math.cos(View.C.yaw) * z) / d; if (look > 0.965 || d < 50 || there > 7) someone.visible = false;
  }
  // Every frame while the hall is open. True while a table has you
  function step(dt, walking) {
    clock += dt; U.t.value = clock % 1000; if (Beyond.step(dt)) { tiles.I = undefined; return false; } U.W.value.lerp(want, Math.min(1, dt * 4)); const p = api.player.p; for (const k of ['x', 'z']) if (Math.abs(p[k]) > FAR) { const d = -Math.sign(p[k]) * PER; api.shift(k === 'x' ? d : 0, k === 'z' ? d : 0); Beyond.moved(k, -d); if (someone.visible) someone.position[k] += d; }
    if (p.y < -5) { api.player.reset(START); api.face(); } follow(api.player.p); getReady(dt); haunt(dt, api.player.p); if (Seat.step(dt, api.player, walking)) { Tables.step(dt, false, true); return true; } return Tables.step(dt, walking);
  }
  // The hall as a handful of blocks, for the moving picture on the first page
  let small = null; function film() {
    if (small) return small; const l = [], b = (x0, y0, z0, x1, y1, z1, col) => { const h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2]; l.push({ id: l.length, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, h, A: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], col, pat: 9, kind: '', r: Math.hypot(...h) }); };
    for (let i = -5; i < 6; i++) for (let j = -3; j < 6; j++) b(i * 4 - 2, -0.5, j * 4 - 2, i * 4 + 2, 0, j * 4 + 2, (i + j) & 1 ? 0x7a2434 : 0x5a1a34); for (let k = -3; k < 4; k++) { const x = k * 5.2, c = k ? [0x3c5a94, 0x8a6a2c, 0x3c7a62][(k + 3) % 3] : 0xb5303c; b(x - 1.9, 0, -1.2, x + 1.9, 2.7, 1.3, c); b(x - 1.7, 2.7, -1.2, x + 1.7, 5.2, 0.9, 0x231d2c); b(x - 1.4, 3.4, 0.9, x + 1.4, 4.8, 1, 0xf6efe0); b(x - 1.9, 5.2, -1.2, x + 1.9, 6.5, 1.1, c); b(x - 1.4, 5.5, 1.1, x + 1.4, 6.2, 1.2, 0xffcf7a); b(x - 1.2, 1.3, 1.3, x + 1.2, 1.8, 1.6, 0x231d2c); }
    b(-22, 0, -8, 22, 12, -7, 0x2a1838); for (let k = -4; k < 5; k++) b(k * 5 - 0.4, 2, -7, k * 5 + 0.4, 10, -6.7, 0xffb03d); return small = { boxes: l, sky: [0x18121f, 0x2a1838, 0x4a1c3a], glow: 0xffc62b, R: 13, mid: [0.6, 3.1, 1], show: 'slots' };
  }
  // Back to the lit corner, from wherever you are. A ride in the elevator is seen through first
  function toStart() { if (!built || !G.visible) return false; Seat.drop(); if (Tables.now) { Tables.up(); if (Tables.now) return false; } Beyond.leave(); api.player.reset(START); api.face(); View.C.act = View.C.cine = null; tiles.I = undefined; follow(api.player.p); return true; }
  return { film, def, START, toStart, enter, leave, step, use: n => Seat.on ? Seat.next() : Tables.use(n), PER, FAR, get on() { return built && G.visible; }, get held() { return Tables.busy; }, get busy() { return Tables.busy; }, get duck() { return Tables.busy ? 0.8 : 1; }, get cine() { return Tables.seat; }, get someone() { return someone; } };
})();
