// The Casino: a warehouse of a place that never ends, mostly dark, with a small lit corner where the tables still work. The games are in tables.js.
// The floor repeats every PER meters. Walk far enough and you are quietly put back one repeat, so there is always more of it, and it is never far home.
const Casino = (() => {
  const HID = 0x010203, TILE = 72, PER = TILE * 2, FAR = 316, SPAN = 6, TOP = 22, V = (x, y, z) => new THREE.Vector3(x, y, z); // blocks in HID are solid but never drawn: the models below stand there
  // ---------- what stands where. Four kinds of square, each [x0, y0, z0, x1, y1, z1, color, brightness], from the middle of the square ----------
  const kinds = () => {
    const WOOD = 0x5a3a2c, FELT = 0x2c5a4c, DUST = 0x6c6270, DARK = 0x231d2c, GOLD = 0x9a7a3c, WALL = 0x8a7a68, out = [[], [], [], []], hard = [[], [], [], []], tall = [0x7a4048, 0x46507c, 0x4e6a5a, 0x7a6440];
    const rnd = n => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
    const slot = (L, x, z, s, n) => { const c = tall[Math.floor(rnd(n) * 4)], on = rnd(n + 50) < 0.05; L.push([x - 0.8, 0, z - 0.6, x + 0.8, 1, z + 0.6, c], [x - 0.8, 1, z - 0.55, x + 0.8, 2.3, z + 0.55, DARK], [x - 0.8, 2.3, z - 0.6, x + 0.8, 2.9, z + 0.6, c], [x - 0.6, 1.2, z + s * 0.55 - 0.03, x + 0.6, 2.15, z + s * 0.55 + 0.03, on ? 0x8fd0c8 : 0x15131f, on ? 1.4 : 0], [x - 0.5, 2.45, z + s * 0.6 - 0.02, x + 0.5, 2.75, z + s * 0.6 + 0.02, on ? 0xffcf7a : GOLD, on ? 1.2 : 0], [x - 0.3, 0.65, z + s * 1.5 - 0.3, x + 0.3, 0.8, z + s * 1.5 + 0.3, 0x5a2a34], [x - 0.07, 0, z + s * 1.5 - 0.07, x + 0.07, 0.65, z + s * 1.5 + 0.07, DUST]); };
    const table = (k, x, z, n) => { out[k].push([x - 2.1, 0.92, z - 1.1, x + 2.1, 1.05, z + 1.1, WOOD], [x - 1.95, 1.05, z - 0.95, x + 1.95, 1.08, z + 0.95, FELT], [x - 0.3, 0, z - 0.3, x + 0.3, 0.92, z + 0.3, DARK]); hard[k].push([x - 2.1, 0, z - 1.1, x + 2.1, 1.05, z + 1.1]); if (rnd(n) < 0.6) for (let q = 0; q < 4; q++) out[k].push([x - 1.7 + q * 1, 1.08, z - 0.5, x - 1.1 + q * 1, 1.6 + (q & 1) * 0.1, z + 0.1, 0x4a2a34]); };
    const row = (k, x0, count, z, s, n) => { for (let q = 0; q < count; q++) if (rnd(n + q * 3) > 0.12) { const x = x0 + q * 1.9; slot(out[k], x, z, s, n + q); hard[k].push([x - 0.8, 0, z - 0.6, x + 0.8, 2.9, z + 0.6]); } };
    for (let k = 0; k < 4; k++) for (const [x, z] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) { const X = x * 36 - x * 1.5, Z = z * 36 - z * 1.5; out[k].push([X - 1.5, 0, Z - 1.5, X + 1.5, TOP, Z + 1.5, WALL], [X - 1.7, 0, Z - 1.7, X + 1.7, 0.6, Z + 1.7, WOOD], [X - 1.6, 2.4, Z - 1.6, X + 1.6, 2.6, Z + 1.6, GOLD]); hard[k].push([X - 1.5, 0, Z - 1.5, X + 1.5, TOP, Z + 1.5]); }
    for (const z of [-20, 0, 20]) { row(0, -20, 9, z - 0.7, -1, 11 + z); row(0, -20, 9, z + 0.7, 1, 31 + z); row(0, 6, 8, z - 0.7, -1, 61 + z); row(0, 6, 8, z + 0.7, 1, 91 + z); }
    for (const z of [-26, -17, -8, 8, 17, 26]) { row(1, -29, 14, z, z > 0 ? 1 : -1, 200 + z); row(1, 4, 13, z, z > 0 ? 1 : -1, 300 + z); }
    for (let x = -24; x <= 24; x += 12) for (let z = -24; z <= 24; z += 12) if (rnd(x * 7 + z) < 0.72) table(2, x + rnd(x + z * 3) * 2, z, x * 3 + z);
    slot(out[3], 14, 10, -1, 777); hard[3].push([13.2, 0, 9.4, 14.8, 2.9, 10.6]); for (let q = 0; q < 24; q++) { out[3].push([-16, q * 0.92, 14 - q * 1.5, -10, q * 0.92 + 0.92, 15.5 - q * 1.5, q & 1 ? 0x57505e : 0x635a68]); hard[3].push([-16, Math.max(0, q * 0.92 - 1), 14 - q * 1.5, -10, q * 0.92 + 0.92, 15.5 - q * 1.5]); } // stairs, up into the ceiling
    for (const x of [-16.4, -10]) for (let q = 0; q < 24; q++) out[3].push([x, q * 0.92 + 1.6, 14 - q * 1.5, x + 0.4, q * 0.92 + 2.6, 15.5 - q * 1.5, GOLD]); return { out, hard };
  };
  const kindAt = (i, j) => (i & 1) + (j & 1) * 2, KIND = kinds();
  const def = Levels.ready({ id: 'casino', name: 'Casino', pal: 'Noir', pats: ['plain', 'plain', 'plain', 'plain', 'plain'], seed: 7, free: true, open: true, hall: true, clear: 1.3,
    build(S) { S.way(0, 0, 0); const box = (x0, y0, z0, x1, y1, z1) => S.box(-z1, x0, y0, -z0, x1, y1, HID), E = TILE * (SPAN + 0.5); box(-E, -4, -E, E, 0, E); box(-E, TOP, -E, E, TOP + 3, E);
      for (let i = -SPAN; i <= SPAN; i++) for (let j = -SPAN; j <= SPAN; j++) if (i || j) for (const b of KIND.hard[kindAt(i, j)]) box(b[0] + i * TILE, b[1], b[2] + j * TILE, b[3] + i * TILE, b[4], b[5] + j * TILE); for (const b of Tables.HARD) box(...b); } });
  { const make = def.make; def.make = (K, all, z) => { const r = make(K, all, z); for (const l of [all.boxes, all.deco]) for (const b of l) b.hid = true; return r; }; }
  const START = { x: 0, y: 0.05, z: 14 };

  // ---------- drawing. One plain shader for all of it: pools of light from the ceiling, and the dark in between ----------
  const G = new THREE.Group(), near = new THREE.Group(), U = { t: { value: 0 }, F: { value: new THREE.Color(0x241c30) }, W: { value: new THREE.Vector3(1, 1, 1) } }, want = new THREE.Vector3(1, 1, 1);
  const LIGHT = `uniform float t;uniform vec3 F,W;varying vec3 P,N;
float lamp(vec2 p){vec2 q=mod(p+36.,144.);float k=0.;if(q.x<72.&&q.y<72.)k=1.;else if(q.x>=72.&&q.y>=72.)k=step(.12,fract(floor(t*9.)*.618))*step(.3,sin(t*.7)+1.2)*.8;vec2 c=mod(p+36.,72.)-36.;return k*(1.-smoothstep(4.,33.,length(c)));}
vec3 lit(vec3 c,float glow){float home=1.-smoothstep(22.,50.,length(P.xz)),l=.13+max(home*1.05,lamp(P.xz)*.62);l=floor(l*14.+.5)/14.;float s=N.y>.5?1.:N.y<-.5?.42:abs(N.x)>.5?.62:.8;vec3 warm=mix(vec3(.72,.66,1.05),vec3(1.12,.98,.78),clamp(l,0.,1.));
vec3 o=mix(c*warm*l*s*1.15,c,clamp(glow,0.,1.))*max(1.,glow)*mix(W,vec3(1.),clamp(glow,0.,1.));float d=length(P-cameraPosition);return mix(F*W,o,exp(-d*d/4400.));}\n`;
  const VERT = 'varying vec3 P,N;varying vec2 q;varying vec3 C;attribute float glow;varying float gl;void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;N=mat3(modelMatrix)*normal;q=uv;C=vec3(1.);gl=glow;\n#ifdef USE_COLOR\nC=color;\n#endif\ngl_Position=projectionMatrix*viewMatrix*w;}';
  const mat = (body, o = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { t: U.t, F: U.F, W: U.W, ...u }, vertexShader: VERT, fragmentShader: LIGHT + 'varying vec2 q;varying vec3 C;varying float gl;uniform sampler2D map;' + body, ...o });
  const plain = () => mat('void main(){gl_FragColor=vec4(lit(C,gl),1.);}', { vertexColors: true });
  // A flat picture lying or standing in the hall. glow = how much light of its own it has
  const picture = (tex, glow = 0) => mat(`void main(){vec4 m=texture2D(map,q);if(m.a<.5)discard;gl_FragColor=vec4(lit(m.rgb,${glow.toFixed(2)}),1.);}`, { side: THREE.DoubleSide }, { map: { value: tex } });
  let stuff = null; const col = new THREE.Color();
  function blocks(L) { const P = [], N = [], K = [], W = [], T = []; for (const [a, b, c, d, e, f, h, g = 0] of L) { const o = new THREE.BoxGeometry(d - a, e - b, f - c).toNonIndexed().translate((a + d) / 2, (b + e) / 2, (c + f) / 2); for (const v of o.attributes.position.array) P.push(v); for (const v of o.attributes.normal.array) N.push(v); for (const v of o.attributes.uv.array) T.push(v); col.setHex(h); for (let k = 0; k < 36; k++) { K.push(col.r, col.g, col.b); W.push(g); } }
    const o = new THREE.BufferGeometry(); for (const [n, l, s] of [['position', P, 3], ['normal', N, 3], ['color', K, 3], ['glow', W, 1], ['uv', T, 2]]) o.setAttribute(n, new THREE.Float32BufferAttribute(l, s)); return new THREE.Mesh(o, stuff = stuff || plain()); }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.encoding = THREE.sRGBEncoding; return [t, c.getContext('2d')]; };

  let api = null, built = false, tiles = [], shade, back, someone, wait = 60, there = 0, quiet = 20, purse = -1, wasDev, clock = 0;
  function build() {
    built = true; const flat = (y, up, body) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), mat(body)); m.rotation.x = up ? -Math.PI / 2 : Math.PI / 2; m.position.y = y; G.add(m); return m; };
    // A carpet somebody once chose, and a ceiling of tiles with a lamp here and there
    const floor = flat(0, true, 'void main(){vec2 p=floor(P.xz*6.)/3.+.166,m=mod(p,6.)-3.,h=mod(p+3.,6.)-3.;float a=length(m),b=abs(h.x)+abs(h.y);vec3 c=vec3(.13,.022,.04);if(abs(a-2.)<.26)c=vec3(.2,.085,.035);else if(a<.9)c=vec3(.035,.05,.13);else if(b<.8)c=vec3(.17,.05,.03);else if(b>1.7&&b<2.)c=vec3(.08,.018,.05);gl_FragColor=vec4(lit(c*1.25,0.),1.);}');
    const roof = flat(TOP, false, 'void main(){vec2 m=mod(P.xz,4.),c=mod(P.xz+36.,72.)-36.;float on=max(lamp(P.xz),(1.-smoothstep(30.,46.,length(P.xz))));vec3 k=vec3(.2,.18,.17);if(m.x<.14||m.y<.14)k*=.35;vec2 l=mod(P.xz+2.,8.);bool tube=l.x>2.2&&l.x<5.8&&l.y>2.8&&l.y<5.2&&length(c)<30.;gl_FragColor=vec4(tube?lit(mix(vec3(.05,.05,.07),vec3(1.,.93,.74),step(.18,on)),step(.18,on)):lit(k,0.),1.);}'); floor.userData.y = 0; roof.userData.y = TOP;
    const geo = KIND.out.map(l => blocks(l).geometry); geo.forEach(g => g.computeBoundingSphere()); for (let k = 0; k < 49; k++) { const m = new THREE.Mesh(geo[0], stuff); tiles.push(m); G.add(m); } tiles.geo = geo;
    shade = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;void main(){float r=length(floor(q*5.)/5.+.1);gl_FragColor=vec4(0.,0.,0.02,r<.9?.4:0.);}' })); shade.rotation.x = -Math.PI / 2; G.add(shade);
    back = new THREE.Mesh(new THREE.SphereGeometry(330, 12, 8), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { F: U.F, W: U.W }, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 F,W;void main(){gl_FragColor=vec4(F*W,1.);}' })); G.add(back);
    // Somebody a long way off. Never near, and gone when you look
    someone = blocks([[-0.28, 0, -0.14, -0.06, 1, 0.14, 0x05040a], [0.06, 0, -0.14, 0.28, 1, 0.14, 0x05040a], [-0.34, 1, -0.18, 0.34, 2, 0.18, 0x05040a], [-0.5, 0.7, -0.1, -0.36, 1.95, 0.1, 0x05040a], [0.36, 0.7, -0.1, 0.5, 1.95, 0.1, 0x05040a], [-0.2, 2.05, -0.2, 0.2, 2.6, 0.2, 0x0a0812]]); someone.visible = false; G.add(someone);
    G.add(near); Tables.build({ G: near, blocks, canvas, picture, tone, hiss, api: () => api, money, card, tint: c => want.set(...c) }); G.visible = false; View.scene.add(G);
  }
  const tone = (...a) => api.sound.tone(...a), hiss = (...a) => api.sound.hiss(...a), $ = id => document.getElementById(id);
  // The purse. Shown = what you have been told about so far: a win is yours at once, but the wheel is still turning
  function money(n = api.S.coins, hit) { if (n === purse && wasDev === Feats.dev && !hit) return; purse = n; wasDev = Feats.dev; $('purseN').textContent = Feats.dev ? 'Unlimited' : Shop.coins(n); if (hit) { const el = $('purse'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } }
  function card(l) { const el = $('won'), many = l && l.length > 1; el.hidden = !l || !l.length; if (el.hidden) return; el.className = 'hud' + (many ? ' many' : ''); el.innerHTML = l.map(w => `<div><img alt="" src="${Shop.portrait(w.item, api.S.wear)}"><b>${w.item.name}</b><i class="t${w.item.tier}">${Feats.TIERS[w.item.tier].name}</i><span>${w.dup ? 'You had it. ' + w.back + ' coins back' : Feats.dev ? 'Dev mode: not kept' : 'New'}</span></div>`).join(''); }

  function enter(a) { api = a; if (!built) build(); G.visible = true; purse = -1; money(); card(null); someone.visible = false; wait = 45 + Math.random() * 60; Tables.enter(); follow(api.player.p); View.C.act = View.C.cine = null; api.tip(''); }
  function leave() { if (!built || !G.visible) return; Tables.leave(); G.visible = false; View.C.act = View.C.cine = null; card(null); api.tip(''); }
  function follow(p) {
    const I = Math.round(p.x / TILE), J = Math.round(p.z / TILE); if (tiles.I !== I || tiles.J !== J) { tiles.I = I; tiles.J = J; tiles.forEach((m, k) => { const i = I + k % 7 - 3, j = J + Math.floor(k / 7) - 3; m.visible = !!(i || j); m.geometry = tiles.geo[kindAt(i, j)]; m.position.set(i * TILE, 0, j * TILE); }); }
    back.position.set(p.x, 0, p.z); near.visible = Math.hypot(p.x, p.z) < 150; shade.position.set(p.x, 0.03 + (p.y > 0.9 && World.ray ? Math.max(0, p.y - World.ray(p.x, p.y + 0.3, p.z, 0, -1, 0, 30) + 0.3 || 0) : 0), p.z);
  }
  function haunt(dt, p) {
    if (!Odd.on || api.calm()) { someone.visible = false; return; } if ((quiet -= dt) < 0) { quiet = 35 + Math.random() * 60; const f = [392, 330, 494][Math.floor(Math.random() * 3)]; tone(f, f, 0.5, 0.012, 'sine'); tone(f * 1.5, f * 1.5, 0.6, 0.008, 'sine', 0.5); } // a machine, somewhere, pays out
    if (!someone.visible) { if ((wait -= dt) > 0 || Tables.busy) return; wait = 90 + Math.random() * 150; const a = View.C.yaw + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.2), r = 66 + Math.random() * 14; someone.position.set(p.x - Math.sin(a) * r, 0, p.z - Math.cos(a) * r); someone.rotation.y = a; someone.visible = true; there = 0; return; }
    there += dt; const x = someone.position.x - p.x, z = someone.position.z - p.z, d = Math.hypot(x, z), look = (-Math.sin(View.C.yaw) * x - Math.cos(View.C.yaw) * z) / d; if (look > 0.965 || d < 50 || there > 7) someone.visible = false;
  }
  // Every frame while the hall is open. True while a table has you
  function step(dt, walking) {
    clock += dt; U.t.value = clock % 1000; U.W.value.lerp(want, Math.min(1, dt * 4)); const p = api.player.p; for (const k of ['x', 'z']) if (Math.abs(p[k]) > FAR) { const d = -Math.sign(p[k]) * PER; api.shift(k === 'x' ? d : 0, k === 'z' ? d : 0); if (someone.visible) someone.position[k] += d; }
    if (p.y < -5) { api.player.reset(START); api.face(); } follow(api.player.p); haunt(dt, api.player.p); return Tables.step(dt, walking);
  }
  return { def, START, enter, leave, step, use: n => Tables.use(n), KIND, PER, FAR, get on() { return built && G.visible; }, get held() { return Tables.busy; }, get busy() { return Tables.busy; }, get duck() { return Tables.busy ? 0.8 : 1; }, get cine() { return Tables.seat; }, get someone() { return someone; } };
})();
