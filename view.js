// Everything you see: streamed voxel world, stickman runner, effects, camera, pixel filter.
THREE.ColorManagement.enabled = true;
const View = (() => {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
  document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1, 0.2, 1500);
  const M = new THREE.Matrix4(), tmp = new THREE.Vector3(), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pos = V3(0, 0, 0);   // smooth player position; the figure itself may update less often

  // C.far = current view distance, C.limit = the most it may grow to, C.fps = how often the figure changes pose, C.pix = screen pixels per art pixel
  const C = { yaw: 0, pitch: 0.2, idle: 9, dist: 6.4, room: 6.4, fov: 72, roll: 0, kick: 0, dip: 0, f: V3(0, 3, 20), fx: true, far: 500, limit: 900, fps: 12, pix: 3, wow: 1 };

  // ---------- rush: how fast it should FEEL. Calm below ~18 m/s, colour building to ~66, then full rainbow by 90 ----------
  const RAINBOW = 'vec3 rain(float t){return clamp(abs(mod(t*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}\n';
  const H = { next: 82, raw: 0, s: 0, heat: 0, prism: 0, col: new THREE.Color(0x20263d) }, HU = { hT: { value: 0 }, hP: { value: 0 }, hC: { value: H.col }, hA: { value: 0 }, hD: { value: new THREE.Vector3(0, 0, 1) } };
  const RAMP = [[16, 0x20263d], [29, 0x2f7bff], [42, 0x8f45ff], [54, 0xff3da0], [66, 0xffa41c], [80, 0xfff0a0]].map(([s, c]) => [s, new THREE.Color(c)]), step01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rushOf = pl => pl.rag || pl.crash ? 0 : Math.hypot(pl.v.x, pl.v.y < 0 ? pl.v.y * 0.7 : pl.v.y, pl.v.z); // plain falling counts for less
  const BARRIER = 82;
  function rush(pl, dt) {
    H.raw = rushOf(pl); H.s += (H.raw - H.s) * (1 - Math.exp(-(H.raw > H.s ? 9 : 2) * dt)); H.heat = step01(18, 72, H.s); H.prism = step01(70, 90, H.s); H.press = H.next ? step01(H.next - 15, H.next - 1, H.raw) : 0;
    let n = 1; while (n < RAMP.length - 1 && H.s > RAMP[n][0]) n++; const [a, b] = [RAMP[n - 1], RAMP[n]]; H.col.copy(a[1]).lerp(b[1], Math.min(1, Math.max(0, (H.s - a[0]) / (b[0] - a[0]))));
    HU.hT.value = (HU.hT.value + dt) % 600; HU.hP.value = H.prism; HU.hA.value = step01(19, 40, H.s); if (H.raw > 3) HU.hD.value.set(pl.v.x, pl.v.y, pl.v.z).normalize();
    const k = C.fx ? C.wow : 0; PU.heat.value = step01(34, 84, H.s) * k; PU.prism.value = H.prism * k; PU.tm.value = HU.hT.value; wave += dt / 0.7; PU.wave.value.set(wave * 1.5, wave < 1 ? (1 - wave) * k : 0);
  }
  let wave = 9;

  // ---------- pixel filter: draw small, outline by depth, limit the colours, scale up hard-edged ----------
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const post = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { t: { value: target.texture }, d: { value: target.depthTexture }, nf: { value: new THREE.Vector2(0.2, 1500) }, reach: { value: 500 }, heat: { value: 0 }, prism: { value: 0 }, tm: { value: 0 }, wave: { value: new THREE.Vector2(9, 0) } },
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: RAINBOW + `uniform sampler2D t,d;uniform vec2 nf,wave;uniform float reach,heat,prism,tm;
      float rnd(float n){return fract(sin(n*91.7)*4375.5);}
      vec3 at(vec2 p){return texelFetch(t,clamp(ivec2(p),ivec2(0),textureSize(t,0)-1),0).rgb;}
      float inv(ivec2 p){return mix(1./nf.x,1./nf.y,texelFetch(d,clamp(p,ivec2(0),textureSize(d,0)-1),0).x);} // 1/distance: straight across any flat face, so only real edges show up
      float bayer(ivec2 p){int x=p.x&3,y=p.y&3,q=x^y;return float(((q&1)<<3)|((y&1)<<2)|((q&2))|((y&2)>>1))/16.-.47;}
      void main(){
        ivec2 p=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(t,p,0).rgb;
        vec2 sz=vec2(textureSize(t,0)),q=(gl_FragCoord.xy-.5*sz)/(.5*sz),px=q*.5*sz;float r=length(q),E=smoothstep(.45,1.3,r);
        if(heat>.01||wave.y>.0){                                               // colours split and smear outward from the middle; a passing shock wave bends the picture
          float bend=exp(-pow((r-wave.x)*7.,2.))*wave.y*.09,k=E*(.022*heat+.05*prism)+bend;vec2 o=gl_FragCoord.xy;c=vec3(0.);
          for(int n=0;n<4;n++){float s=(float(n)+.35)/4.;c+=vec3(at(o-px*k*s*1.5).r,at(o-px*k*s).g,at(o-px*k*s*.5).b)*.25;}
        }
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
        float w=inv(p),a=inv(p+ivec2(1,0)),b=inv(p-ivec2(1,0)),e=inv(p+ivec2(0,1)),f=inv(p-ivec2(0,1));
        float far=max(max(w-a,w-b),max(w-e,w-f))/w,bend=(4.*w-a-b-e-f)/w,k=1.-smoothstep(reach*.05,reach*.36,1./w);
        float line=smoothstep(.09,.16,far)*step(.05,bend);
        c=mix(c,c*vec3(.42,.4,.56),line*k);                                  // dark outline round anything in front of something far
        c=mix(c,min(c*1.14+.05,vec3(1.)),(1.-line)*smoothstep(.006,.02,bend)*(1.-smoothstep(.05,.09,bend))*k*.8); // light catches block edges
        if(heat>.01){
          c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.+.3*heat);float an=atan(px.y,px.x),sg=floor(an*22.),h=rnd(sg),hue=an*.159+r*.35-tm*.22;
          c*=1.-min(.8,smoothstep(.55,1.4,r)*.62*heat);                        // vignette
          c=mix(c,rain(hue)*.9+.1,min(.75,smoothstep(.75,1.4,r)*.6*prism));     // which turns into a prism rim
          float dash=step(fract(r*(.7+h*.5)-tm*(1.4+h*1.6)+h*7.),.2+.25*prism),ln=step(.86-.24*prism,rnd(sg+40.))*dash*smoothstep(.55,1.1,r+h*.15);
          c=mix(c,mix(vec3(1.),rain(hue+h*.4)*.75+.25,prism),min(.85,ln*heat*(.35+.4*prism))); // streaks flying past the edges
        }
        float l=20.;c=floor(c*l+.5+bayer(p)*.4)/l;gl_FragColor=vec4(c,1.);}` });
  const PU = post.uniforms, quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post), flatCam = new THREE.Camera(); quad.frustumCulled = false;
  let pixNow = 0;
  function resize() {
    pixNow = C.pix; const w = Math.ceil(innerWidth / C.pix), h = Math.ceil(innerHeight / C.pix), e = renderer.domElement;
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); target.setSize(w, h); e.style.width = w * C.pix + 'px'; e.style.height = h * C.pix + 'px'; e.style.imageRendering = 'pixelated';
    cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // ---------- light + sky ----------
  const hemi = new THREE.HemisphereLight(0xeef7ff, 0xa9a3c4, 0.66); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d6, 0.52), SUN = V3(0.55, 0.9, 0.42).normalize();
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.08;
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 330 });
  scene.add(sun, sun.target);
  // The sky slowly changes with height, so you can feel how far you've climbed or dropped. [above, horizon, below]
  const SKIES = [[0x4a9fe8, 0xdcf1f6, 0x9cc9ea], [0x5f86e4, 0xffe3cf, 0xf2b3a6], [0x4a5cc0, 0xd2c3f4, 0x8f88d6], [0x2fa3b8, 0xdaf6e6, 0x83cdc6], [0x4478d6, 0xfff1c9, 0xf1cd90]].map(a => a.map(c => new THREE.Color(c)));
  const U = { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uG: { value: new THREE.Color() }, uFar: { value: 480 }, uCam: { value: cam.position } };
  const SKYGL = 'uniform vec3 uA,uB,uG;uniform float uFar;vec3 skyCol(float h){return h>0.?mix(uB,uA,pow(min(1.,h),.65)):mix(uB,uG,pow(min(1.,-h),.6));}\n';
  // [sun colour, sun strength, sky-light strength] for each kind of weather
  const LAMPS = { day: [0xfff0d6, 0.52, 0.66], dawn: [0xffd9c2, 0.55, 0.62], dusk: [0xffa98a, 0.5, 0.56], mist: [0xffffff, 0.28, 0.8], storm: [0xcfe0ff, 0.36, 0.58], odd: [0xfff4e6, 0.48, 0.66], gold: [0xffc877, 0.66, 0.58], night: [0xa9bcff, 0.36, 0.54], neon: [0xe4dcff, 0.44, 0.74] }; let lamp = LAMPS.day; const lampC = new THREE.Color(0xfff0d6);
  const tint = [new THREE.Color(), new THREE.Color(), new THREE.Color()]; let clear = 1, tintK = 0, tintTo = 0, tintNew = true;
  // Each region leans the sky toward its own colours
  function region(z, now) { if (now) { tintNew = true; ceiling = 1e9; } C.sky = z.sky; tintTo = z.haze; clear = z.clear || 1; lamp = LAMPS[z.weather] || LAMPS.day; lampC.set(lamp[0]); }
  function skyDrift(dt) { if (!C.sky) return; const k = tintNew ? 1 : 1 - Math.exp(-1.3 * dt); tintNew = false; tint.forEach((t, n) => t.lerp(tmpC.set(C.sky[n]), k)); tintK += (tintTo - tintK) * k; sun.color.lerp(lampC, k); sun.intensity += (lamp[1] - sun.intensity) * k; hemi.intensity += (lamp[2] - hemi.intensity) * k; [U.uA, U.uB, U.uG].forEach((u, n) => u.value.lerp(tint[n], tintK)); }
  const tmpC = new THREE.Color();
  function skyAt(y) { const v = y / 320, i = Math.floor(v), f = v - i, t = f * f * (3 - 2 * f), a = SKIES[((i % 5) + 5) % 5], b = SKIES[(((i + 1) % 5) + 5) % 5]; [U.uA, U.uB, U.uG].forEach((u, k) => u.value.copy(a[k]).lerp(b[k], t)); }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U,
    vertexShader: 'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: SKYGL + 'varying vec3 q;void main(){gl_FragColor=vec4(skyCol(normalize(q).y),1.);}'
  }));
  sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky);

  // Lit blocks: every metre cube gets its own slight shade, and distance fades into the sky behind it
  const block = (o, voxels) => {
    const m = new THREE.MeshLambertMaterial(o);
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uCam;varying vec3 vL,vR,vF;').replace('#include <project_vertex>', '#include <project_vertex>\nvL=position;vF=normal;vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvR=(modelMatrix*wq).xyz-uCam;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vR,vF;float lit=0.;float ph(vec2 p){p=mod(p,97.);return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5);}\n' + SKYGL)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + (voxels ? `
        float pd=length(vR),pk=1.-smoothstep(25.,120.,pd),pw=1.-smoothstep(90.,330.,pd),pt=0.;int pid=int(vColor.a*255./16.);vec3 vc=mod(floor(vL-vF*.02),61.);
        bool up=abs(vF.y)>.5;vec2 pu=(up?vL.xz:vec2(vL.x*abs(vF.z)+vL.z*abs(vF.x),vL.y))+.001;float grain=(floor(ph(vc.xy+vc.z*7.3)*4.)/3.-.5)*.17*pk;
        if(pid==1){float r=floor(pu.y);pt=(ph(vec2(floor(pu.x*.5+.5*mod(r,2.)),r))-.5)*.3*pk;}
        else if(pid==2){float r=floor(pu.y);pt=(ph(vec2(r,floor(pu.x/7.+ph(vec2(r,3.)))))-.5)*.26*pk;}
        else if(pid==3)pt=(mod(floor(pu.x/2.)+floor(pu.y/2.),2.)*.22-.11)*pw;
        else if(pid==4)pt=up?grain:(ph(vec2(floor(pu.y*.66),5.))-.5)*.4*pw;
        else if(pid==5)pt=(ph(floor(pu/4.))*.65+ph(floor(pu))*.35*pk-.5)*.34*pw;
        else if(pid==6){if(up)pt=grain;else{vec2 q=floor(pu/vec2(3.,4.)),f=fract(pu/vec2(3.,4.));bool w=f.x>.3&&f.x<.72&&f.y>.25&&f.y<.75;if(w){if(ph(q)>.62){pt=.9*pw;lit=.8*pw;}else pt=-.4*pw;}}}
        else if(pid==7){vec2 f=fract(pu/4.);pt=min(f.x,f.y)<.13?-.24*pk:(ph(floor(pu/4.))-.5)*.14*pw;}
        else if(pid==8)pt=(step(.5,fract((pu.x+pu.y)/4.))*.24-.12)*pw;
        else if(pid==9)lit=.85;
        else if(pid==10){vec2 f=abs(fract(pu/3.)-.5);pt=max(f.x,f.y)<.18?.32*pw:0.;}
        else if(pid==11)pt=(floor(ph(floor(pu/3.)+floor(vL.y/6.-.01))*3.)/2.-.5)*.36*pw;
        else if(pid==12)pt=clamp(vL.y/48.,-.5,1.)*.42-.1;
        else if(pid==13){float q=ph(floor(pu/2.));pt=(q>.9?.34:(q-.5)*.2)*pw;}
        else if(pid==14)pt=(mod(floor(pu.x),2.)*.2-.1)*pk;
        else if(pid==0)pt=grain;
        diffuseColor.rgb*=1.+pt;` : ''))
        .replace('#include <fog_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,diffuseColor.rgb*1.05,lit);float vd=length(vR);gl_FragColor.rgb=mix(gl_FragColor.rgb,skyCol(vR.y/vd),1.-pow(1.-smoothstep(uFar*.1,uFar,vd),2.1));');
    }; return m;
  };

  // ---------- streamed cells: one mesh, one draw call each ----------
  const SIZE = World.C, TALL = World.L, VERT = 0.62, mats = Array.from({ length: 8 }, (_, n) => block({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: n * 4 }, true)), live = new Map(), LIN = new Map();
  const lin = c => { let v = LIN.get(c); if (!v) { const k = new THREE.Color(c); LIN.set(c, v = [k.r * 255, k.g * 255, k.b * 255]); } return v; };
  let cap = 4096, VP = new Float32Array(cap * 12), VN = new Int8Array(cap * 16), VK = new Uint8Array(cap * 16), nq = 0; // scratch, grown as needed
  const grow = () => { if (nq < cap) return; cap *= 2; const g = (A, k) => { const a = new A.constructor(cap * k); a.set(A); return a; }; VP = g(VP, 12); VN = g(VN, 16); VK = g(VK, 16); };
  // Fading colours swing between two shades as you climb, so whole towers blend from one to the other
  let hiNow = null, cyNow = 0; const swing = y => 0.5 - 0.5 * Math.cos(y / 230 * 6.283);
  let patNow = 8; // pattern id travels in the colour's alpha
  // One face of an axis-aligned block. ax = facing axis, s = side, at = plane, then the two spans
  function quad4(ax, s, at, a0, a1, b0, b1, col) {
    grow(); const u = (ax + 1) % 3, v = (ax + 2) % 3, q = nq * 12, n = nq * 16, c = s > 0 ? [a0, b0, a1, b0, a1, b1, a0, b1] : [a0, b0, a0, b1, a1, b1, a1, b0];
    for (let k = 0; k < 4; k++) { VP[q + k * 3 + ax] = at; VP[q + k * 3 + u] = c[k * 2]; VP[q + k * 3 + v] = c[k * 2 + 1]; VN[n + k * 4] = VN[n + k * 4 + 1] = VN[n + k * 4 + 2] = 0; VN[n + k * 4 + ax] = s * 127; if (hiNow) { const f = swing(VP[q + k * 3 + 1] + cyNow); for (let m = 0; m < 3; m++) VK[n + k * 4 + m] = col[m] + (hiNow[m] - col[m]) * f; } else for (let m = 0; m < 3; m++) VK[n + k * 4 + m] = col[m]; VK[n + k * 4 + 3] = patNow; }
    nq++;
  }
  // Every face of a block, as [axis, side, plane, span, span, block]. x, y, z = where the mesh is centred
  function facesOf(b, cx, cy, cz, out) {
    const side = (ax, s, at, a0, a1, b0, b1) => out.push({ ax, s, at, a0, a1, b0, b1, b, home: true }), x = b.x - cx, y = b.y - cy, z = b.z - cz;
    if (!b.step) { const [p, q, r] = b.h; side(0, 1, x + p, y - q, y + q, z - r, z + r); side(0, -1, x - p, y - q, y + q, z - r, z + r); side(1, 1, y + q, z - r, z + r, x - p, x + p); side(1, -1, y - q, z - r, z + r, x - p, x + p); side(2, 1, z + r, x - p, x + p, y - q, y + q); side(2, -1, z - r, x - p, x + p, y - q, y + q); return; }
    // Slopes are smooth to run on but drawn as half-metre steps
    const s = b.step, du = s.u1 - s.u0, dy = s.y1 - s.y0, n = Math.max(1, Math.round(Math.min(du * 2, Math.abs(dy) * 2))), o = s.ax ? cz : cx, w = s.w - (s.ax ? cx : cz), w0 = w - s.wide / 2, w1 = w + s.wide / 2, ax = s.ax ? 2 : 0;
    const across = (sd, at, a, d) => ax ? side(2, sd, at, w0, w1, a, d) : side(0, sd, at, a, d, w0, w1);
    for (let m = 0; m < n; m++) {
      const u0 = s.u0 + du * m / n - o, u1 = s.u0 + du * (m + 1) / n - o, t = s.y0 + dy * (m + 0.5) / n - cy, d = t - 1.1, e = dy / n;
      if (ax) { side(1, 1, t, u0, u1, w0, w1); side(1, -1, d, u0, u1, w0, w1); side(0, 1, w1, d, t, u0, u1); side(0, -1, w0, d, t, u0, u1); }
      else { side(1, 1, t, w0, w1, u0, u1); side(1, -1, d, w0, w1, u0, u1); side(2, 1, w1, u0, u1, d, t); side(2, -1, w0, u0, u1, d, t); }
      if (!m) across(-1, u0, d, t); else if (e > 0) { across(-1, u0, t - e, t); across(1, u0, d - e, d); } else { across(1, u0, t, t - e); across(-1, u0, d, d - e); }
      if (m === n - 1) across(1, u1, d, t);
    }
  }
  // Two faces on (nearly) the same plane would flicker as the depth test can't tell them apart. Only one is ever drawn there:
  // the one further out, else the bigger block. The other gets that piece cut out. Returns the pieces of f left to draw
  const NEAR = 0.1, SEAM = 0.004, rank = b => b.r < SMALL ? 0 : b.r < 6.5 ? 1 : 2, bucket = f => (Math.round(f.at / NEAR) * 3 + f.ax) * 2 + (f.s > 0 ? 1 : 0);
  const wins = (g, f) => { const d = (g.at - f.at) * f.s; if (Math.abs(d) > 0.025) return d > 0; const p = g.b, q = f.b; return (p.r - q.r || p.x - q.x || p.y - q.y || p.z - q.z || p.col - q.col) > 0; };
  function visible(f, at) {
    let cut = null, key = bucket(f);
    for (let k = key - 6; k <= key + 6; k += 6) { const l = at.get(k); if (l) for (const g of l) {
      if (g.a0 >= f.a1 - 1e-3 || g.a1 <= f.a0 + 1e-3 || g.b0 >= f.b1 - 1e-3 || g.b1 <= f.b0 + 1e-3 || g.b === f.b || Math.abs(g.at - f.at) > NEAR) continue;
      const p = g.b, q = f.b; if (g.home && p.col === q.col && p.pat === q.pat && p.col2 === q.col2 && Math.abs(g.at - f.at) < 1e-3) continue; // same paint: nothing to see
      if (rank(p) < rank(q) || !wins(g, f)) continue; (cut || (cut = [])).push(g);
    } }
    if (!cut) return null; let left = [[f.a0, f.a1, f.b0, f.b1]];
    for (const g of cut) { // a hair of overlap along each cut, so no gap can open up
      const a0 = g.a0 > f.a0 + 1e-3 ? g.a0 + SEAM : f.a0, a1 = g.a1 < f.a1 - 1e-3 ? g.a1 - SEAM : f.a1, b0 = g.b0 > f.b0 + 1e-3 ? g.b0 + SEAM : f.b0, b1 = g.b1 < f.b1 - 1e-3 ? g.b1 - SEAM : f.b1, next = [];
      for (const q of left) { const [x0, x1, y0, y1] = q; if (a0 >= x1 || a1 <= x0 || b0 >= y1 || b1 <= y0) { next.push(q); continue; } if (a0 > x0) next.push([x0, a0, y0, y1]); if (a1 < x1) next.push([a1, x1, y0, y1]); const m0 = Math.max(a0, x0), m1 = Math.min(a1, x1); if (b0 > y0) next.push([m0, m1, y0, b0]); if (b1 < y1) next.push([m0, m1, b1, y1]); }
      left = next; if (!left.length) break;
    }
    return left;
  }
  // The faces of a cell, and everything by plane, including blocks that reach in from next door
  function planes(c, cx, cy, cz, near) {
    const F = [], at = new Map(), file = f => { const k = bucket(f), l = at.get(k); l ? l.push(f) : at.set(k, [f]); }; for (const b of c.boxes.concat(c.deco).sort((a, b) => b.r - a.r)) facesOf(b, cx, cy, cz, F); F.forEach(file);
    for (const n of near || []) if (n !== c) for (const list of [n.boxes, n.deco]) for (const b of list) { const R = b.r + 0.2; if (b.x + R < c.lo[0] || b.x - R > c.hi[0] || b.y + R < c.lo[1] || b.y - R > c.hi[1] || b.z + R < c.lo[2] || b.z - R > c.hi[2]) continue; const G = []; facesOf(b, cx, cy, cz, G); for (const g of G) { g.home = false; file(g); } }
    return { F, at };
  }
  const QUADS = 40000, IX = new Uint32Array(QUADS * 6); for (let i = 0; i < QUADS; i++) IX.set([0, 1, 2, 0, 2, 3].map(k => k + i * 4), i * 6);
  const index = new THREE.BufferAttribute(IX, 1);
  const SMALL = 2.6; // blocks smaller than this are left out of distant cells
  function free() { this.array = null; } // the graphics card has its own copy
  function meshOf(c, cx, cy, cz, near) {
    nq = 0; let big = -1, huge = -1, last = null, col; const { F, at } = planes(c, cx, cy, cz, near);
    for (const f of F) {
      const b = f.b; if (b !== last) { last = b; if (huge < 0 && b.r < 6.5) huge = nq; if (big < 0 && b.r < SMALL) big = nq; patNow = (b.pat || 0) * 16 + 8; hiNow = b.col2 === undefined ? null : lin(b.col2); cyNow = cy; col = lin(b.col); }
      const left = visible(f, at); if (!left) quad4(f.ax, f.s, f.at, f.a0, f.a1, f.b0, f.b1, col); else for (const q of left) quad4(f.ax, f.s, f.at, q[0], q[1], q[2], q[3], col);
    }
    const g = new THREE.BufferGeometry(), q = Math.min(nq, QUADS), attr = (a, n, norm) => new THREE.BufferAttribute(a, n, norm).onUpload(free); g.setIndex(index); g.setDrawRange(0, q * 6);
    g.setAttribute('position', attr(VP.slice(0, q * 12), 3)); g.setAttribute('normal', attr(VN.slice(0, q * 16), 4, true)); g.setAttribute('color', attr(VK.slice(0, q * 16), 4, true));
    const [lo, hi] = [c.lo, c.hi]; g.boundingSphere = new THREE.Sphere(V3((lo[0] + hi[0]) / 2 - cx, (lo[1] + hi[1]) / 2 - cy, (lo[2] + hi[2]) / 2 - cz), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 1);
    const m = new THREE.Mesh(g, mats[(Math.round(cx / SIZE) & 1) + (Math.round(cy / TALL) & 1) * 2 + (Math.round(cz / SIZE) & 1) * 4]); m.position.set(cx, cy, cz); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true);
    m.userData = { all: q * 6, big: Math.min(q, big < 0 ? q : big) * 6, huge: Math.min(q, huge < 0 ? q : huge) * 6 }; return m;
  }
  // In a level every neighbour is at hand
  function beside(i, j, k) { if (!World.course) return null; const o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -2; d <= 2; d++) if (a || b || d) o.push(World.cell(i + a, j + b, k + d)); return o; }
  function build(i, j, k) {
    const c = World.cell(i, j, k, true), id = World.key(i, j, k), m = c.boxes.length || c.deco.length ? meshOf(c, i * SIZE, k * TALL, j * SIZE, beside(i, j, k)) : null; if (m) scene.add(m); live.set(id, { m, i, j, k }); if (World.course) return; c.deco = []; c.bare = true; if (Math.hypot(i * SIZE - pos.x, k * TALL - pos.y, j * SIZE - pos.z) > 420) World.drop(i, j, k);
  }
  function unload(id, c) { if (c.m) { scene.remove(c.m); c.m.geometry.index = null; c.m.geometry.dispose(); } live.delete(id); }
  function reload() { for (const [id, c] of live) unload(id, c); queue = []; scan = 0; }

  // A squashed ball of cells round the player, nearest and most in-the-way first
  let queue = [], scan = 0;
  function stream(pl, budget) {
    const D = C.far * Math.min(1, clear + 0.08), X = pos.x + pl.v.x, Y = pos.y + pl.v.y, Z = pos.z + pl.v.z, lx = -Math.sin(C.yaw), lz = -Math.cos(C.yaw); // centred a second ahead of where you're going
    const far = (i, j, k) => Math.hypot(i * SIZE - X, j * SIZE - Z, (k * TALL - Y) / VERT);
    if (--scan <= 0) {
      scan = 8; queue = []; const ci = World.idx(X), cj = World.idx(Z), ck = World.lev(Y), r = Math.ceil(D / SIZE), h = Math.ceil(D * VERT / TALL);
      for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) for (let k = ck - h; k <= ck + h; k++) { const d = far(i, j, k); if (d < D && !live.has(World.key(i, j, k))) queue.push([d * ((i * SIZE - pos.x) * lx + (j * SIZE - pos.z) * lz < -100 ? 1.8 : 1), i, j, k]); }
      queue.sort((a, b) => b[0] - a[0]);
      const lod = 170, mid = Math.max(300, D * 0.55);
      for (const [id, c] of live) { if (far(c.i, c.j, c.k) > D + 130) unload(id, c); else if (c.m) { const e = Math.hypot(c.i * SIZE - pos.x, c.k * TALL - pos.y, c.j * SIZE - pos.z), near = e < lod, g = c.m.geometry, u = c.m.userData, n = near ? u.all : e < mid ? u.big : u.huge; if (g.drawRange.count !== n) g.setDrawRange(0, n); c.m.castShadow = near; } }
    }
    const t0 = performance.now(); World.warm(pos.x + pl.v.x * 0.8, pos.y + pl.v.y * 0.8, pos.z + pl.v.z * 0.8, t0 + budget); if (scan === 4) World.trim(pos.x, pos.y, pos.z);
    while (queue.length) { const q = queue[queue.length - 1]; if (performance.now() - t0 > (q[0] < 220 ? budget * 2 : budget)) break; if (!World.course && !World.mega.ready(q[1], q[2], q[3], t0 + (q[0] < 220 ? budget * 2 : budget))) break; queue.pop(); if (!live.has(World.key(q[1], q[2], q[3]))) build(q[1], q[2], q[3]); }
  }
  // Everything near a spot at once, for stepping into another place
  function fill(pl, ms = 400) { pos.set(pl.p.x, pl.p.y, pl.p.z); C.f.copy(pos); C.f.y += 1.5; scan = 0; stream({ speed: 0, v: { x: 0, y: 0, z: 0 } }, ms); H.s = 0; wave = 9; }
  // Grow the view while frames are cheap, pull it in when they aren't
  let slow = 0.016, ceiling = 1e9, judge = 0, best = 0.05;
  function adapt(dt) {
    slow += (dt - slow) * 0.04; best = Math.min(best + 0.000002, Math.max(0.004, slow)); judge += dt;
    if (judge > 0.8) {
      judge = 0; const budget = Math.max(1 / 58, best * 1.2);
      if (slow > budget * 1.12 && C.far > 350) { C.far *= 0.9; ceiling = C.far; } else if (slow <= budget && !queue.length) C.far += 40;
      ceiling += 3; C.far = Math.max(320, Math.min(C.limit, ceiling, C.far));
    }
    U.uFar.value += ((C.far - 70) * clear - U.uFar.value) * Math.min(1, dt * 1.5); post.uniforms.reach.value = U.uFar.value;
  }

  // ---------- clouds: stacked slabs that wrap round you, and shrink away before you could mistake them for footing ----------
  const puffs = []; for (let i = 0; i < 70; i++) { const x = (i * 0.618) % 1, z = (i * 0.414 + 0.13) % 1, y = (i * 0.732) % 1, s = 1 + (i % 4) * 0.4; puffs.push([x, y, z, 0, 0, 0, 44 * s, 6 * s, 22 * s], [x, y, z, 10 * s, 6 * s, 4, 22 * s, 6 * s, 14 * s]); }
  const clouds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), block({ color: 0xffffff }, false), puffs.length); clouds.frustumCulled = false; scene.add(clouds);
  function sky2(clock) {
    const L = 1500, H = 900, w = (a, c, l) => c + ((((a - c) % l) + l * 1.5) % l) - l / 2;
    puffs.forEach(([x, y, z, ox, oy, oz, a, b, c], i) => { const X = w(x * L + clock * 2, pos.x, L), Y = w(y * H, pos.y, H), Z = w(z * L, pos.z, L), k = Math.min(1, Math.max(0.0001, (Math.hypot(X - pos.x, Y - pos.y, Z - pos.z) - 190) / 80)); M.makeScale(a * k, b * k, c * k).setPosition(X + ox * k, Y + oy * k, Z + oz * k); clouds.setMatrixAt(i, M); }); clouds.instanceMatrix.needsUpdate = true;
  }

  // ---------- runner: a stickman cut from square blocks, flat coloured like a sprite ----------
  const lam = c => new THREE.MeshLambertMaterial({ color: c }), ink = lam(0x262d4a), coral = lam(0xff6f57), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  // Three flat tones by which way a face points, nothing smooth. At speed the whole figure takes on colour, then turns into a rainbow hologram
  for (const m of [ink, coral]) m.onBeforeCompile = s => {
    Object.assign(s.uniforms, HU); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float hT,hP,hA;uniform vec3 hC;' + RAINBOW)
      .replace('#include <dithering_fragment>', 'vec3 fn=normalize(vNormal);float tone=fn.y>.6?1.7:abs(fn.x)>.6?.72:1.;gl_FragColor.rgb=diffuse*tone;float rim=tone>1.5?.75:tone<.8?.15:.4;gl_FragColor.rgb=mix(gl_FragColor.rgb,hC*(.45+rim*.9),hA*' + (m === ink ? '.8' : '.35') + ');float band=floor(vViewPosition.y*8.)/8.;vec3 holo=rain(rim*.4+band*.45-floor(hT*10.)*.07);holo=holo*holo*.85+.12+rim*.25;gl_FragColor.rgb=mix(gl_FragColor.rgb,holo,hP);');
  };
  const joint = (parent, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); parent.add(o); return o; };
  const mesh = (parent, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = m !== white; parent.add(o); return o; };
  const cut = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // The same block with its corners pushed out evenly, so glowing shells grow round it instead of flying apart
  const puffed = (w, h, d) => { const g = cut(w, h, d), P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) N.setXYZ(i, Math.sign(P.getX(i)) * 0.577, Math.sign(P.getY(i)) * 0.577, Math.sign(P.getZ(i)) * 0.577); return g; };
  const chunk = (parent, w, h, d, m, x, y, z) => { const o = mesh(parent, cut(w, h, d), m, x, y, z); o.userData.shell = puffed(w, h, d); return o; };
  const join = list => { const at = {}; for (const k of ['position', 'normal']) { const o = list.map(g => g.toNonIndexed().attributes[k].array), a = new Float32Array(o.reduce((s, v) => s + v.length, 0)); let n = 0; for (const v of o) { a.set(v, n); n += v.length; } at[k] = new THREE.BufferAttribute(a, 3); } const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); return g; };
  const THIGH = 0.42, SHIN = 0.42, UPPER = 0.3, FORE = 0.3, HIP = 0.9, MID = 0.95; // lengths; HIP = standing hip height, MID = spin centre
  const root = new THREE.Group(); scene.add(root);
  const spin = joint(root, 0, MID, 0), pelvis = joint(spin, 0, HIP - MID, 0), chest = joint(pelvis, 0, 0.2, 0);
  chunk(pelvis, 0.2, 0.36, 0.18, ink, 0, 0.1, 0); chunk(chest, 0.24, 0.4, 0.2, ink, 0, 0.1, 0);
  const neck = joint(chest, 0, 0.27, 0), head = joint(neck, 0, 0.05, 0); chunk(neck, 0.34, 0.14, 0.32, coral, 0, 0.0, 0);
  // Head: a pixel circle in every direction, made of three crossed slabs and a core
  { const u = 0.115, o = mesh(head, join([cut(u * 5, u * 3, u * 3), cut(u * 3, u * 5, u * 3), cut(u * 3, u * 3, u * 5), cut(u * 4.2, u * 4.2, u * 4.2)]), ink, 0, 0.27, 0); o.userData.shell = puffed(u * 4.4, u * 4.4, u * 4.4); }
  const eyes = [-0.1, 0.1].map(x => mesh(head, cut(0.1, 0.13, 0.1), white, x, 0.28, 0.27));
  // Two square bars per limb, overlapping at the joint
  function limb(parent, x, y, a, b, r) {
    const u = joint(parent, x, y, 0), l = joint(u, 0, -a, 0), e = joint(l, 0, -b, 0);
    chunk(u, r, a + r, r, ink, 0, -a / 2, 0); chunk(l, r * 0.96, b + r, r * 0.96, ink, 0, -b / 2, 0); return { u, l, e };
  }
  const AL = limb(chest, 0.16, 0.2, UPPER, FORE, 0.125), AR = limb(chest, -0.16, 0.2, UPPER, FORE, 0.125), LL = limb(pelvis, 0.085, 0, THIGH, SHIN, 0.145), LR = limb(pelvis, -0.085, 0, THIGH, SHIN, 0.145);
  for (const a of [AL, AR]) chunk(a.e, 0.19, 0.19, 0.19, coral, 0, -0.02, 0);
  for (const l of [LL, LR]) chunk(l.e, 0.18, 0.15, 0.32, coral, 0, 0.02, 0.06);
  // ---------- aura: glowing shells round the figure that stream backwards with speed, plus after-images ----------
  const parts = []; root.traverse(o => { if (o.isMesh && (o.material === ink || o.material === coral)) parts.push(o); });
  const GHOSTS = 5, SHELLS = 3, auraM = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: HU,
    vertexShader: 'uniform float hT,hA,hP;uniform vec3 hD;varying vec3 q;varying float sh;void main(){sh=float(gl_InstanceID);vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);float back=max(0.,-dot(n,hD)),t=floor(hT*14.),f=.6+.4*sin(w.x*9.+w.y*13.+w.z*9.+t*2.4+sh);w.xyz+=n*(.035+.055*sh)*(hA+1.6*hP)*(.75+.25*f)-hD*back*back*f*(.25+.45*sh)*(hA*.5+1.3*hP);q=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: RAINBOW + 'uniform float hT,hA,hP;uniform vec3 hC;varying vec3 q;varying float sh;void main(){vec3 c=mix(hC*1.25+.05,rain(q.y*.55+sh*.17-hT*.8),hP);gl_FragColor=vec4(c,hA*(sh<.5?.85:sh<1.5?.42+.2*hP:.2+.2*hP));}' });
  const ghostM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...HU, now: { value: 0 } },
    vertexShader: 'uniform float now;varying float age,z;void main(){age=mod(now-float(gl_InstanceID)+' + GHOSTS + '.,' + GHOSTS + '.)/' + GHOSTS + '.;vec4 m=viewMatrix*instanceMatrix*vec4(position,1.);z=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: RAINBOW + 'uniform float hT,hA,hP;uniform vec3 hC;varying float age,z;void main(){vec3 c=mix(hC,rain(age*.9-hT*.6),hP);gl_FragColor=vec4(c,(1.-age)*.6*smoothstep(3.,8.,z)*max(hP,hA*.35));}' });
  const shells = parts.map(o => { const m = new THREE.InstancedMesh(o.userData.shell, auraM, SHELLS); m.frustumCulled = false; m.renderOrder = 2; o.add(m); return m; });
  const ghosts = parts.map(o => { const m = new THREE.InstancedMesh(o.geometry, ghostM, GHOSTS); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return m; }); let ghostN = 0;
  function ghost() { ghostN = (ghostN + 1) % GHOSTS; ghostM.uniforms.now.value = ghostN; parts.forEach((o, i) => { ghosts[i].setMatrixAt(ghostN, o.matrixWorld); ghosts[i].instanceMatrix.needsUpdate = true; }); }
  function aura() { const a = HU.hA.value > 0.02, g = H.s > 30 && root.visible; for (const m of shells) m.visible = a; for (const m of ghosts) m.visible = g; }

  // ---------- poses, in degrees ----------
  // Positive arm (a) / leg (h) = forward, elbow (e) and knee (k) = how bent, o = out to the side.
  // y = hip height (left out: feet are planted on the ground automatically), sq = squash/stretch.
  const P = o => ({ y: null, lift: 0, lean: 0, bend: 0, twist: 0, nod: 0, roll: 0, La: 5, Lo: 12, Le: 20, Ra: 5, Ro: 12, Re: 20, Lh: 0, Lk: 0, Ls: 3, Rh: 0, Rk: 0, Rs: 3, sq: 1, ...o });
  const AIR = { y: HIP };
  const POSE = {
    idle: [P({ lean: 2, bend: 3, Lh: 7, Lk: 8, Rh: -5, Rk: 6, Ls: 6, Rs: 6 }), P({ lean: 3, bend: 6, Lh: 10, Lk: 15, Rh: -1, Rk: 14, Ls: 6, Rs: 6, La: 9, Ra: 9, Le: 28, Re: 28 })],
    skid: [P({ lean: -22, bend: 14, Lh: 52, Lk: 8, Rh: 30, Rk: 62, La: 40, Lo: 60, Le: 25, Ra: -45, Ro: 55, Re: 30, nod: -10 })],
    launch: [P({ ...AIR, lean: 6, bend: -10, La: 168, Lo: 14, Le: 8, Ra: -45, Ro: 16, Re: 35, Lh: 82, Lk: 95, Rh: -24, Rk: 4, nod: -14, sq: 1.16 })],
    rise: [P({ ...AIR, lean: 10, La: 125, Lo: 25, Le: 35, Ra: -20, Ro: 40, Re: 50, Lh: 75, Lk: 100, Rh: -20, Rk: 35 })],
    apex: [P({ ...AIR, lean: 16, bend: 8, La: 45, Lo: 62, Le: 40, Ra: 30, Ro: 70, Re: 40, Lh: 78, Lk: 105, Rh: 40, Rk: 98 })],
    fall: [P({ ...AIR, lean: 8, La: 14, Lo: 104, Le: 22, Ra: -8, Ro: 122, Re: 30, Lh: 42, Lk: 55, Rh: -8, Rk: 42 }), P({ ...AIR, lean: 8, La: -8, Lo: 122, Le: 30, Ra: 14, Ro: 104, Re: 22, Lh: 36, Lk: 48, Rh: -14, Rk: 52 })],
    dive: [P({ ...AIR, lean: 4, bend: 10, La: 165, Lo: 28, Le: 15, Ra: 158, Ro: 32, Re: 20, Lh: 40, Lk: 22, Rh: 14, Rk: 28, sq: 1.08 }), P({ ...AIR, lean: 4, bend: 10, La: 156, Lo: 36, Le: 22, Ra: 168, Ro: 26, Re: 12, Lh: 36, Lk: 26, Rh: 18, Rk: 22, sq: 1.08 })],
    tuck: [P({ ...AIR, lean: 38, bend: 32, La: 75, Le: 95, Ra: 75, Re: 95, Lh: 118, Lk: 132, Rh: 112, Rk: 128, nod: 25 })],
    land: [P({ lean: 42, bend: 22, La: -35, Lo: 42, Le: 20, Ra: -35, Ro: 42, Re: 20, Lh: 82, Lk: 128, Rh: 62, Rk: 122, sq: 0.84 }), P({ lean: 26, bend: 14, La: -15, Lo: 30, Le: 30, Ra: -15, Ro: 30, Re: 30, Lh: 48, Lk: 78, Rh: 30, Rk: 72, sq: 0.95 })],
    dash: [P({ lean: 62, bend: 8, La: -72, Lo: 14, Le: 4, Ra: -84, Ro: 14, Re: 4, Lh: 74, Lk: 62, Rh: -52, Rk: 8, nod: -48, sq: 0.9 }), P({ lean: 54, bend: 10, La: -80, Lo: 20, Le: 8, Ra: -68, Ro: 20, Re: 8, Lh: 58, Lk: 40, Rh: -44, Rk: 26, nod: -42 })],
    airdash: [P({ ...AIR, lean: 80, La: 172, Lo: 8, Le: 4, Ra: -70, Ro: 12, Re: 6, Lh: -78, Lk: 6, Rh: -62, Rk: 34, nod: -60 })],
    coil: [P({ lean: 40, bend: 24, La: -82, Lo: 24, Le: 12, Ra: -82, Ro: 24, Re: 12, Lh: 88, Lk: 122, Rh: 50, Rk: 112, nod: -34, sq: 0.92 })], // held through the perfect-jump window
    slide: [P({ y: 0.2, lean: -52, bend: 26, La: -58, Lo: 34, Le: 8, Ra: 48, Ro: 36, Re: 42, Lh: 84, Lk: 4, Rh: 128, Rk: 104, nod: 22 }), P({ y: 0.21, lean: -48, bend: 26, La: -52, Lo: 42, Le: 12, Ra: 58, Ro: 42, Re: 36, Lh: 82, Lk: 8, Rh: 124, Rk: 100, nod: 20 })],
    kick: [P({ ...AIR, lean: -8, bend: -8, La: 100, Lo: 96, Le: 12, Ra: -30, Ro: 88, Re: 18, Lh: -42, Lk: 4, Rh: 88, Rk: 104, sq: 1.12 })],
    hang: [P({ y: 0.62, lean: -6, La: 158, Lo: 14, Le: 34, Ra: 158, Ro: 14, Re: 34, Lh: 42, Lk: 30, Rh: 26, Rk: 48, nod: -16 }), P({ y: 0.6, lean: 2, La: 160, Lo: 12, Le: 30, Ra: 160, Ro: 12, Re: 30, Lh: 10, Lk: 24, Rh: -6, Rk: 20, nod: -20 })],
    climb: [P({ ...AIR, lean: 34, bend: 14, La: 35, Lo: 22, Le: 70, Ra: 35, Ro: 22, Re: 70, Lh: 96, Lk: 118, Rh: -12, Rk: 24 }), P({ y: 0.7, lean: 44, bend: 10, La: -20, Lo: 20, Le: 20, Ra: -20, Ro: 20, Re: 20, Lh: 100, Lk: 112, Rh: 20, Rk: 80 })],
    vault: [P({ ...AIR, lean: 40, bend: 10, La: 20, Lo: 10, Le: 6, Ra: 60, Ro: 70, Re: 30, Lh: 104, Lk: 96, Rh: 92, Rk: 104, roll: 14 })],
    splat: [P({ ...AIR, lean: -4, La: 40, Lo: 148, Le: 12, Ra: 40, Ro: 140, Re: 16, Lh: 14, Lk: 26, Ls: 40, Rh: 8, Rk: 20, Rs: 44, nod: 10 })],
    getup: [P({ lean: 74, bend: 22, La: 62, Lo: 16, Le: 6, Ra: 62, Ro: 16, Re: 6, Lh: 104, Lk: 138, Rh: 40, Rk: 124, nod: -30, sq: 0.9 }), P({ lean: 50, bend: 18, La: 30, Le: 24, Ra: 46, Re: 40, Lh: 76, Lk: 104, Rh: 22, Rk: 74, nod: -6 }), P({ lean: 20, bend: 12, Lh: 28, Lk: 42, Rh: 4, Rk: 30, La: 0, Ra: 12, nod: 14 })]
  };
  // Eight-key run. One leg's story, the other is half a cycle behind: reach, load, stand, push, toe-off, fold, pass, knee.
  const RUNH = [44, 24, 0, -24, -42, -18, 28, 66], RUNK = [12, 36, 26, 8, 22, 98, 116, 78], RUNL = [0, -0.02, 0, 0.05, 0.07, -0.02, 0, 0.05];
  function runPose(key, s) {
    const a = key % 8, b = (a + 4) % 8, r = Math.min(1, 0.35 + s / 16), f = Math.min(1, Math.max(0, (s - 20) / 12)), mix = (x, y) => x + (y - x) * f;
    // Past ~20 m/s the upper body tips over and the arms trail behind
    return P({ lift: RUNL[a] * r + 0.03, lean: mix(6 + 9 * r, 46), bend: mix(6, 12), nod: mix(-6, -36), twist: mix((RUNH[a] - RUNH[b]) * 0.17, 0), Lh: RUNH[a] * r + f * 8, Lk: RUNK[a] * (0.4 + 0.6 * r), Rh: RUNH[b] * r + f * 8, Rk: RUNK[b] * (0.4 + 0.6 * r),
      La: mix(RUNH[b] * 1.25 * r - 6, -78 + (a & 1) * 9), Ra: mix(RUNH[a] * 1.25 * r - 6, -70 - (a & 1) * 9), Le: mix(88, 10), Re: mix(88, 10), Lo: mix(9, 22), Ro: mix(9, 22) });
  }

  // Poses snap from key to key at C.fps; everything between keys is deliberately missing.
  let beat = 0, held = 1, face = Math.PI, flip = 0, flipDir = 1, stride = 0, act = '', actB = 0, stateB = 0, lastSt = '', D = Math.PI / 180;
  const angDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), cos = d => Math.cos(d * D);
  const play = n => { act = n; actB = 0; held = 1; };
  function choose(pl) {
    const s = pl.speed, st = pl.state, vy = pl.v.y, at = (list, i) => list[Math.min(list.length - 1, i)], loop = (list, every = 1) => list[(beat / every | 0) % list.length];
    if (pl.getup > 0 && s < 4) return at(POSE.getup, stateB / Math.max(1, C.fps * 0.12) | 0);
    if (st === 'crash') return POSE.splat[0];
    if (st === 'hang') return at(POSE.hang, stateB);
    if (st === 'mantle') return pl.man && !pl.man.ledge ? POSE.vault[0] : at(POSE.climb, stateB);
    if (st === 'dash') return pl.dashAir ? POSE.airdash[0] : pl.inWindow ? POSE.coil[0] : at(POSE.dash, stateB);
    if (st === 'slide') return loop(POSE.slide, 2);
    if (st === 'wall') { const p = runPose(stride | 0, Math.min(s, 15)), side = Math.sign(pl.wall.x * Math.cos(face) - pl.wall.z * Math.sin(face)); p.y = HIP - 0.04; p.roll = -26 * side; p[side > 0 ? 'Lo' : 'Ro'] = 78; p[side > 0 ? 'Le' : 'Re'] = 22; return p; }
    if (st === 'air') {
      if (flip > 0.12) return POSE.tuck[0];
      if (act === 'kick' && actB < C.fps * 0.22) return POSE.kick[0];
      if (vy > 7.5) return POSE.launch[0]; if (vy > 3) return POSE.rise[0]; if (vy > -4) return POSE.apex[0];
      return vy > -19 ? loop(POSE.fall, 2) : loop(POSE.dive);
    }
    if (act === 'land' && actB < (s < 6 ? 3 : 1)) return at(POSE.land, actB);
    const i = pl.inp, wl = Math.hypot(i.x || 0, i.z || 0);
    if (s > 3 && (wl < 0.1 || (pl.v.x * i.x + pl.v.z * i.z) < -0.3 * s * wl)) return POSE.skid[0];
    return s < 0.6 ? loop(POSE.idle, Math.max(1, C.fps * 0.55 | 0)) : runPose(stride | 0, s);
  }
  function animate(pl, dt) {
    const s = pl.speed; stride += Math.min(s / (3.2 + s * 0.22) * 8, 22) * dt;
    flip = pl.ground || pl.hang || pl.man || pl.rag || pl.crash ? 0 : Math.max(0, flip - dt / 0.5);
    held += dt; if (!pl.rag) root.position.copy(pos); scarf.mesh.position.copy(pos);
    if (held < 1 / C.fps) return; const step = Math.min(held, 0.2); held = held > 0.5 ? 0 : held % (1 / C.fps); beat++;
    if (pl.state !== lastSt) { lastSt = pl.state; stateB = 0; } else stateB++;
    const wide = pl.crash || pl.rag ? 1.5 : 1, shut = !pl.rag && beat % 41 < 2 ? 0.12 : 1; for (const e of eyes) e.scale.set(wide, (wide > 1 ? 1.4 : 1) * shut, 1);
    if (pl.rag) flop(pl.rag);
    else {
      if (pl.hang || pl.crash) face = Math.atan2(-pl.wall.x, -pl.wall.z); else if (s > 0.6) face = Math.atan2(pl.v.x, pl.v.z);
      const t = choose(pl), turn = -t.twist * D; actB++;
      // Plant the lower foot: hip height comes from how far the legs actually reach
      const reach = (h, k) => THIGH * cos(h) + SHIN * cos(h - k) + 0.055, y = t.y ?? Math.max(reach(t.Lh, t.Lk), reach(t.Rh, t.Rk)) + t.lift;
      root.rotation.set(0, face, 0); root.scale.set(1 / Math.sqrt(t.sq), t.sq, pl.crash ? 0.6 : 1 / Math.sqrt(t.sq));
      spin.position.y = MID; spin.rotation.set(flip ? flipDir * (1 - flip) * Math.PI * 2 : 0, 0, t.roll * D); pelvis.position.y = y - MID;
      pelvis.rotation.set(t.lean * D, 0, 0); chest.rotation.set(t.bend * D, turn, 0); neck.rotation.set(0, 0, 0); head.rotation.set((t.nod - t.bend * 0.4) * D, -turn, 0);
      const up = (t.lean + t.bend) * 0.45;
      for (const [A, a, o, e, sd] of [[AL, t.La, t.Lo, t.Le, 1], [AR, t.Ra, t.Ro, t.Re, -1]]) { A.u.rotation.set(-(a + up) * D, 0, o * sd * D, 'ZXY'); A.l.rotation.set(-e * D, 0, 0); }
      for (const [L, h, k, o, sd] of [[LL, t.Lh, t.Lk, t.Ls, 1], [LR, t.Rh, t.Rk, t.Rs, -1]]) { L.u.rotation.set(-(h + t.lean) * D, 0, o * sd * D); L.l.rotation.set(k * D, 0, 0); L.e.rotation.set((h - k) * 0.55 * D, 0, 0); }
    }
    root.updateMatrixWorld(true); scarf.update(step, pl); ghost();
  }
  const DOWN = V3(0, -1, 0), bx = V3(), by = V3(), bz = V3(), qi = new THREE.Quaternion();
  function flop(r) { // pose the same joints from the ragdoll's points
    const q = r.q, mid = (a, b) => V3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), hip = mid(q[5], q[6]);
    root.position.copy(hip); root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1); spin.position.y = 0; spin.rotation.set(0, 0, 0); pelvis.position.y = 0; chest.rotation.set(0, 0, 0); head.rotation.set(0.3, 0, 0);
    by.copy(mid(q[1], q[2])).sub(hip).normalize(); bx.set(q[1].x - q[2].x, q[1].y - q[2].y, q[1].z - q[2].z); bz.crossVectors(bx, by).normalize(); bx.crossVectors(by, bz);
    pelvis.quaternion.setFromRotationMatrix(M.makeBasis(bx, by, bz));
    const aim = (a, b, inv) => tmp.set(q[b].x - q[a].x, q[b].y - q[a].y, q[b].z - q[a].z).normalize().applyQuaternion(inv);
    for (const [L, a, k, b] of [[AL, 1, 9, 3], [AR, 2, 10, 4], [LL, 5, 11, 7], [LR, 6, 12, 8]]) {
      qi.copy(pelvis.quaternion).invert(); L.u.quaternion.setFromUnitVectors(DOWN, aim(a, k, qi));
      qi.copy(pelvis.quaternion).multiply(L.u.quaternion).invert(); L.l.quaternion.setFromUnitVectors(DOWN, aim(k, b, qi)); L.e.rotation.set(0, 0, 0);
    }
  }
  // Scarf tails: the one soft thing on the figure, so speed and direction read from behind
  const scarf = (() => {
    const N = 7, tails = [0.07, -0.07].map(x => ({ x, p: Array.from({ length: N }, () => V3(0, 0, 0)) })), d = V3();
    const m = new THREE.InstancedMesh(cut(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff6f57 }), N * 2); m.frustumCulled = false; scene.add(m);
    function update(dt, pl) {
      const s = Math.min(1, pl.speed / 14);
      tails.forEach((t, n) => {
        const L = n ? 0.085 : 0.115; neck.localToWorld(t.p[0].set(t.x, 0.02, -0.13));
        for (let i = 1; i < N; i++) {
          const p = t.p[i], q = t.p[i - 1]; p.y -= (1 - s * 0.8) * 3 * dt; p.y += Math.sin(beat * 1.9 - i * 1.1 + n * 2) * 0.05 * (0.25 + s); p.x += Math.cos(beat * 1.4 - i + n) * 0.025 * s;
          d.subVectors(p, q); const l = d.length() || 1; p.copy(q).addScaledVector(d, L / l); if (pl.ground && p.y < pos.y + 0.06) p.y = pos.y + 0.06;
        }
        t.p.forEach((p, i) => { const w = 0.105 - i * 0.006; m.setMatrixAt(n * N + i, M.makeScale(w, w, w).setPosition(p.x - pos.x, p.y - pos.y, p.z - pos.z)); });
      }); m.instanceMatrix.needsUpdate = true;
    }
    return { mesh: m, update };
  })();

  // ---------- speed trail (a string of cubes) + wind streaks ----------
  const TN = 40, tp = Array.from({ length: TN }, () => V3(0, 0, 0)), cube = new THREE.BoxGeometry(1, 1, 1);
  const trail = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ color: 0xffffff }), TN); trail.frustumCulled = false; scene.add(trail);
  const tc = new THREE.Color(), tc2 = new THREE.Color(), WN = 60, wind = Array.from({ length: WN }, () => V3(1e9, 0, 0)), wm = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }), WN); wm.frustumCulled = false; scene.add(wm);
  let clock = 0, trailW = 0, trailT = 0; const dirV = V3(0, 0, 1), side1 = V3(), side2 = V3(), qw = new THREE.Quaternion(), FWD = V3(0, 0, 1), rel = V3(), scl = V3();
  function speedFx(pl, dt) {
    const s = Math.hypot(pl.v.x, pl.v.y, pl.v.z), go = pl.rag ? 0 : s;
    trailW += ((go > 16 ? Math.min(1, (go - 16) / 12) : 0) - trailW) * Math.min(1, 8 * dt); trailT += dt; if (trailT > 0.022) { trailT = 0; for (let i = TN - 1; i > 0; i--) tp[i].copy(tp[i - 1]); tp[0].set(pos.x, pos.y + (pl.ground ? 0.2 : 0.8), pos.z); }
    trail.visible = trailW > 0.03; if (trail.visible) { tp.forEach((p, i) => { const k = i < 2 || p.distanceTo(cam.position) < 4.5 ? 0.0001 : (0.15 + 0.12 * H.prism) * trailW * (1 - i / TN); trail.setColorAt(i, tc.copy(H.col).lerp(tc2.setHSL((((clock * 0.8 - i * 0.06) % 1) + 1) % 1, 1, 0.55), H.prism)); M.makeScale(k, k, k).setPosition(p); trail.setMatrixAt(i, M); }); trail.instanceMatrix.needsUpdate = trail.instanceColor.needsUpdate = true; }
    const f = C.fx ? Math.min(1, Math.max(0, (go - 28) / 40)) : 0; wm.visible = f > 0.02; if (!wm.visible) return; wm.material.opacity = 0.42 * f + 0.3 * H.prism;
    dirV.set(pl.v.x / s, pl.v.y / s, pl.v.z / s); side1.set(dirV.z + 0.001, 0, -dirV.x).normalize(); side2.crossVectors(dirV, side1); qw.setFromUnitVectors(FWD, dirV);
    wind.forEach((p, i) => {
      rel.subVectors(p, pos); const al = rel.dot(dirV);
      if (al < -14 || al > 100 || rel.lengthSq() - al * al > 900) { const a = Math.random() * 6.28, r = 5 + Math.random() * 20; p.copy(pos).addScaledVector(dirV, 30 + Math.random() * 65).addScaledVector(side1, Math.cos(a) * r).addScaledVector(side2, Math.sin(a) * r); }
      M.compose(p, qw, scl.set(0.09, 0.09, i < 24 + 36 * H.prism ? 1.5 + s * (0.06 + 0.06 * H.prism) : 0.0001)); wm.setMatrixAt(i, M); wm.setColorAt(i, tc.setHex(0xffffff).lerp(tc2.setHSL((i * 0.137 + clock * 0.3) % 1, 1, 0.6), H.prism));
    }); wm.instanceMatrix.needsUpdate = wm.instanceColor.needsUpdate = true;
  }
  // Square shadow straight below while airborne: this is where you'd land
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1b1f3a, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); scene.add(spot);
  function landing(pl) {
    const g = pl.ground || pl.hang || pl.rag ? null : World.below(pos.x, pos.y + 0.5, pos.z, 90); spot.visible = !!g; if (!g) return;
    const d = pos.y - g.h; spot.position.set(pos.x, g.h + (g.box.step ? 0.32 : 0.06), pos.z); spot.scale.setScalar(Math.min(4, 1 + d * 0.045)); spot.material.opacity = 0.55;
  }

  // ---------- timing ring, burst rings, dust ----------
  const flat = (r0, r1) => new THREE.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2);
  const ringMat = o => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false });
  const goal = new THREE.Mesh(flat(0.8, 0.95), ringMat(0.9)), shrink = new THREE.Mesh(flat(0.93, 1), ringMat(0.9)); scene.add(goal, shrink);
  const bursts = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(flat(0.82, 1), ringMat(1)); m.userData.t = 1; m.visible = false; scene.add(m); return m; }); let bi = 0;
  const DN = 170, dust = Array.from({ length: DN }, () => ({ t: 1, x: 0, y: 0, z: 0, u: 0, v: 0, w: 0, s: 0 })); let di = 0;
  const dm = new THREE.InstancedMesh(cube, new THREE.MeshLambertMaterial({ color: 0xffffff }), DN); dm.frustumCulled = false; scene.add(dm);
  function puff(n, power, y = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, d = dust[di++ % DN]; Object.assign(d, { t: 0, g: 5, life: 0.5, x: pos.x, y: pos.y + 0.1 + y, z: pos.z, u: Math.cos(a) * power, w: Math.sin(a) * power, v: 1 + Math.random() * 2, s: 0.14 + Math.random() * 0.16 }); } }
  function burst(color, size, n) {
    const m = bursts[bi++ % 12]; m.visible = true; m.userData = { t: 0, size }; m.material.color.setHex(color); m.position.copy(pos); m.position.y += n ? 1 : 0.15;
    m.quaternion.setFromUnitVectors(V3(0, 1, 0), n ? V3(n.x, 0, n.z) : V3(0, 1, 0));
  }
  // Breaking a speed barrier: rings of light hang in the air ahead and you punch through them
  // The vapour cone: as you close in on the barrier, squeezed air condenses into a skirt of white round you. Breaking through tears it off:
  // it blows past you, throws out a ring, and leaves a print of you hanging there that is gone in a few frames.
  const VU = { pw: { value: 0 }, boom: { value: 0 }, tm: HU.hT }, vaporM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: VU,
    vertexShader: "varying vec2 q;varying float dz;void main(){q=uv;vec4 m=modelViewMatrix*vec4(position,1.);dz=-m.z;gl_Position=projectionMatrix*m;}",
    fragmentShader: "uniform float pw,boom,tm;varying vec2 q;varying float dz;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5);}void main(){vec2 c=vec2(floor(q.x*56.),floor(q.y*9.-tm*(16.-10.*boom)));float n=h(mod(c,97.))*.6+h(mod(vec2(floor(q.x*19.),c.y*.5),61.))*.4,back=1.-q.y;float a=smoothstep(1.-pw*.95,1.12-pw*.6,n+back*.35)*(.25+.75*back)*smoothstep(1.5,4.,dz);gl_FragColor=vec4(mix(vec3(.8,.9,1.),vec3(1.),n),a*pw*.85);}" });
  // Three nested skirts, narrow in front and flaring to a hard edge behind. Local +y = the way you fly
  const vapor = new THREE.Group(); for (const [r0, r1, l, y] of [[0.5, 3.4, 2.6, 0.2], [0.35, 2.2, 1.7, 1.5], [0.2, 1.2, 1.1, 2.6]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, l, 40, 5, true), vaporM); m.position.y = y; m.frustumCulled = false; m.renderOrder = 3; vapor.add(m); } scene.add(vapor);
  const UP = V3(0, 1, 0); let boomT = 9, boomN = 0; const boomAt = V3(), boomQ = new THREE.Quaternion(), gone = V3();
  const shock = [0, 1].map(k => { const m = new THREE.Mesh(new THREE.RingGeometry(k ? 0.93 : 0.8, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: k ? 0xffffff : 0x9fe8ff, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m); return m; });
  // The print: copies of your exact pose, each falling behind a little faster than the last
  const PRINTS = 5, printM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { gone: { value: gone }, k: { value: 0 }, tint: { value: new THREE.Color(0x35c8ff) } },
    vertexShader: 'uniform vec3 gone;uniform float k;varying float n,z;void main(){n=float(gl_InstanceID)/4.;vec4 w=instanceMatrix*vec4(position,1.);w.xyz+=normalize(mat3(instanceMatrix)*normal)*(.02+.03*n+.08*k)+gone*(1.-(.16+.5*n));vec4 m=viewMatrix*w;z=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform float k;uniform vec3 tint;varying float n,z;void main(){gl_FragColor=vec4(mix(tint,tint*.55+vec3(.1,.1,.3),n),(1.-k)*(.66-.4*n)*smoothstep(1.,3.,z));}' });
  const prints = parts.map(o => { const m = new THREE.InstancedMesh(o.userData.shell, printM, PRINTS); m.frustumCulled = false; m.renderOrder = 2; m.visible = false; scene.add(m); return m; });
  function vapour(pl, dt) {
    boomT += dt; const b = boomT / 0.42, q = boomT / 0.4; gone.copy(pos).sub(boomAt).setY(pos.y + 0.9 - boomAt.y); for (const m of prints) m.visible = C.wow > 0 && q < 1; printM.uniforms.k.value = Math.min(1, q);
    shock.forEach((m, n) => { const t = boomT / (0.5 + n * 0.12), e = 1 - (1 - Math.min(1, t)) ** 3; m.visible = C.wow > 0 && t < 1; m.position.copy(boomAt).addScaledVector(gone, n ? 0.72 : 0.6); m.quaternion.copy(boomQ); m.scale.setScalar(0.6 + e * (7 + n * 4 + boomN * 2)); m.material.opacity = (1 - t) ** 2 * 0.9; });
    vapor.visible = C.wow > 0 && (b < 1 || H.press > 0.02); if (!vapor.visible) return;
    if (b < 1) { const e = 1 - (1 - b) ** 3; vapor.quaternion.copy(boomQ); vapor.position.copy(boomAt).addScaledVector(gone, 1 - 0.55 * e); vapor.scale.set(1.1 + e * 4.4, 0.9 - e * 0.5, 1.1 + e * 4.4); VU.pw.value = (1 - b) ** 1.4 * 1.1; VU.boom.value = 1; }
    else { const k = H.press, j = 1 + Math.sin(clock * 47) * 0.05 * k; dirV.set(pl.v.x, pl.v.y, pl.v.z).normalize(); vapor.quaternion.setFromUnitVectors(UP, dirV); vapor.position.copy(pos); vapor.position.y += 0.9; vapor.scale.set((0.55 + 0.55 * k) * j, 1.25 - 0.35 * k, (0.55 + 0.55 * k) * j); VU.pw.value = k * 0.9; VU.boom.value = 0; }
  }
  function barrier(n, pl) {
    wave = 0; H.next = 0; H.press = 0; C.kick = 26 + n * 8; C.dist += 3 + n; C.jolt = 1; boomN = n; dirV.set(pl.v.x, pl.v.y, pl.v.z).normalize(); boomT = 0; boomAt.copy(pos); boomAt.y += 0.9; boomQ.setFromUnitVectors(UP, dirV); printM.uniforms.tint.value.setHex([0x35c8ff, 0xb45cff, 0xff4fb4][n]); shock[0].material.color.copy(printM.uniforms.tint.value);
    parts.forEach((o, i) => { for (let k = 0; k < PRINTS; k++) prints[i].setMatrixAt(k, o.matrixWorld); prints[i].instanceMatrix.needsUpdate = true; });
    side1.set(dirV.z + 0.001, 0, -dirV.x).normalize(); side2.crossVectors(dirV, side1); const sp = Math.hypot(pl.v.x, pl.v.y, pl.v.z) * 0.6; // a smoke ring of cubes, thrown outward and left behind
    for (let k = 0; k < 84; k++) { const a = k / 84 * 6.283, f = 13 + (k % 3) * 6 + Math.random() * 4, X = Math.cos(a), Y = Math.sin(a), d = dust[di++ % DN]; Object.assign(d, { t: 0, g: 0, life: 0.45 + Math.random() * 0.3, x: boomAt.x + (side1.x * X + side2.x * Y) * 1.6, y: boomAt.y + (side1.y * X + side2.y * Y) * 1.6, z: boomAt.z + (side1.z * X + side2.z * Y) * 1.6, u: (side1.x * X + side2.x * Y) * f + dirV.x * sp, v: (side1.y * X + side2.y * Y) * f + dirV.y * sp, w: (side1.z * X + side2.z * Y) * f + dirV.z * sp, s: 0.2 + Math.random() * 0.35 }); }
  }  // ---------- the next gate as a curtain of light, exactly as wide and as tall as what counts; and the lights along the line ----------
  const veilM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { size: { value: new THREE.Vector2(1, 1) }, tall: { value: 0 }, tm: HU.hT, tint: { value: new THREE.Color(0xffd23f) }, a: { value: 1 } },
    vertexShader: 'varying vec2 q;varying float z;uniform vec2 size;void main(){q=uv*size;vec4 m=modelViewMatrix*vec4(position,1.);z=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform vec2 size;uniform float tall,tm,a;uniform vec3 tint;varying vec2 q;varying float z;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5);}void main(){float u=1.;vec2 c=floor(q/u);float e=min(q.x,size.x-q.x),x=abs(c.x+.5-floor(size.x/u)*.5),t=floor(tm*12.)/12.;float edge=step(e,1.4),arrow=step(.8,fract((c.y+x*.9)/16.-t*.8)),spark=step(.965,h(c+floor(tm*4.)));float v=mix(1.,pow(1.-q.y/size.y,1.6),tall),o=(mix(.3,.14,tall)+edge*.5+arrow*mix(.38,.24,tall)+spark*.3)*v;gl_FragColor=vec4(mix(tint,vec3(1.),edge*.35+spark*.5),o*a*smoothstep(1.,9.,z));}' });
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), veilM); veil.frustumCulled = false; veil.renderOrder = 4; veil.visible = false; scene.add(veil);
  const LN = 48, lights = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), LN); lights.frustumCulled = false; lights.visible = false; scene.add(lights);
  const lq = new THREE.Quaternion(), lp = V3(), ls = V3(), LUP = V3(0, 1, 0), warm = new THREE.Color(0xffd84a), cool = new THREE.Color(0xfff6d0);
  function course(run) {
    veil.visible = lights.visible = !!run && !run.done; if (!veil.visible) return;
    const g = run.next, flat = !!g.n[1], w = flat ? 60 : g.side * 2, y0 = g.p[1] - 4, h = flat ? 60 : g.tall ? g.up + 4 : g.up + 3; veilM.uniforms.size.value.set(w, h); veilM.uniforms.tall.value = g.tall && !flat ? 1 : 0; veilM.uniforms.tint.value.setHex(run.miss > 0 ? 0xff5a4a : g.kind === 'finish' ? 0xffffff : g.tall ? 0x6fe0ff : 0xffd23f); veilM.uniforms.a.value = flat ? 0.45 : 1;
    veil.rotation.set(flat ? -Math.PI / 2 : 0, flat ? 0 : Math.atan2(g.n[0], g.n[2]), 0); veil.position.set(g.p[0], flat ? g.p[1] : y0 + h / 2, g.p[2]); veil.scale.set(w, h, 1);
    let n = 0; const L = run.c.lights, from = run.gates[run.at].route - 2, to = (run.gates[run.at + 2] || run.next).route, beatL = Math.floor(clock * 12) / 12; lq.setFromAxisAngle(LUP, beatL * 2.4);
    for (let k = 0; k < L.length && n < LN; k++) { const q = L[k]; if (q.route < from || run.got.has(k)) continue; if (q.route > to) break; const near = Math.hypot(q.x - pos.x, q.y - pos.y, q.z - pos.z); if (near > 260) continue; const s = 1 + 0.18 * Math.sin(beatL * 6 - k * 0.7) + Math.max(0, near - 60) * 0.006; M.compose(lp.set(q.x, q.y, q.z), lq, ls.set(s * 0.8, s * 1.15, s * 0.8)); lights.setMatrixAt(n, M); lights.setColorAt(n++, k & 1 ? warm : cool); }
    lights.count = n; lights.instanceMatrix.needsUpdate = true; if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
  }  // ---------- hoop arrows: chevrons that stream out of every nearby hoop along the exact path it will throw you ----------
  const AN = 420, chev = (() => { const o = []; for (const [x, z] of [[0, 0.5], [0.5, 0], [-0.5, 0], [1, -0.5], [-1, -0.5]]) o.push(new THREE.BoxGeometry(0.54, 0.3, 0.62).translate(x, 0, z).toNonIndexed().attributes.position.array); const a = new Float32Array(o.length * o[0].length); o.forEach((p, i) => a.set(p, i * p.length)); return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)); })();
  const arrows = new THREE.InstancedMesh(chev, new THREE.MeshBasicMaterial({ color: 0xffffff }), AN); arrows.frustumCulled = false; scene.add(arrows); const HOT = PAL.hoops.map(c => new THREE.Color(c)), WHITE = new THREE.Color(0xffffff);
  let near = [], nearT = 0; const signs = new Map(), aP = V3(), aD = V3(), aX = V3(), aY = V3();
  function guide(pl, dt) {
    if ((nearT -= dt) <= 0) { // which hoops, and which way round you'd be going through them
      nearT = 0.12; const D = h => Math.hypot(h.x - pos.x, h.y - pos.y - 0.9, h.z - pos.z); near = World.vols(pos.x, pos.y, pos.z).filter(h => h.type === 'hoop' && h.tier).map(h => [D(h), h]).filter(a => a[0] < 190).sort((a, b) => a[0] - b[0]).slice(0, 34);
      const done = new Set(); if (signs.size > 400) signs.clear();
      for (const [, h] of near) { // the closest hoop of a string decides for the whole string
        const k = h.str || h.id; if (done.has(k)) continue; done.add(k); const s = (h.x - pos.x) * h.d[0] + (h.y - pos.y - 0.9) * h.d[1] + (h.z - pos.z) * h.d[2];
        if (pl.hoopT > 0 && (h.str ? pl.hoopStr === h.str : pl.hoopId === h.id)) signs.set(k, pl.hoopSg); else if (Math.abs(s) > 1.5 || !signs.has(k)) signs.set(k, s < 0 ? -1 : 1);
      }
    }
    let n = 0; const v = pl.v;
    const put = (x, y, z, dx, dy, dz, size, col, w) => {
      if (n >= AN) return; aP.set(x, y, z); const d = aP.distanceTo(cam.position); if (d < 8) return; aD.set(dx, dy, dz).normalize(); aY.subVectors(cam.position, aP).normalize(); aY.addScaledVector(aD, -aY.dot(aD)); if (aY.lengthSq() < 0.0004) aY.set(0, 1, 0.01); aY.normalize(); aX.crossVectors(aY, aD);
      const k = size * Math.min(2, Math.max(1, d / 45)); M.makeBasis(aX, aY, aD).scale(scl.set(k, k, k)).setPosition(aP); arrows.setMatrixAt(n, M); arrows.setColorAt(n++, tc.copy(col).lerp(WHITE, w));
    };
    for (const [d, h] of near) {
      const sg = signs.get(h.str || h.id) || 1, a = pl.hoopAim(h, sg), c = HOT[h.tier - 1], big = 0.75 + h.tier * 0.17;
      if (a.to) { // on a string: an unbroken line of arrows to the next hoop
        const X = a.to[0] - h.x, Y = a.to[1] - h.y, Z = a.to[2] - h.z, l = Math.hypot(X, Y, Z), m = Math.max(2, Math.round(l / 5)), f = (clock * 2.6) % 1;
        for (let i = 0; i < m; i++) { const t = (i + f) / m; put(h.x + X * t, h.y + Y * t, h.z + Z * t, X, Y, Z, big, c, 0.55 * (1 - t)); }
      } else { // the throw itself: straight out, then the arc you'd fly
        const [x, y, z] = h.d, s = Math.max(h.tier * 16 + 16, Math.min(a.s, 75)), T = 0.42 + h.tier * 0.14, m = 4 + h.tier * 2, f = (clock * 2.6) % 1;
        for (let i = 0; i < m; i++) { const t = (i + f) / m, u = t * T, g = Math.max(0, u - a.ride), q = s * u * sg; put(h.x + x * q, h.y + y * q - 13 * g * g, h.z + z * q, x * sg * s, y * sg * s - 26 * g, z * sg * s, big * 1.15 * Math.min(1, (1 - t) * 4), c, 0.55 * (1 - t)); }
      }
    }
    arrows.count = n; arrows.visible = n > 0; if (n) arrows.instanceMatrix.needsUpdate = arrows.instanceColor.needsUpdate = true;
  }
  function effects(pl, dt) {
    const f = pl.dashFrac, on = f >= 0 && !pl.dashAir; goal.visible = shrink.visible = on;
    if (on) {
      const hot = pl.inWindow, mid = (TUNE.winStart + TUNE.winEnd) / 2, k = Math.max(0.3, 0.95 + (mid - f) * 3.4);
      goal.position.set(pos.x, pos.y + 0.14, pos.z); shrink.position.copy(goal.position); shrink.scale.setScalar(k);
      for (const m of [goal, shrink]) { m.material.color.setHex(hot ? PAL.yellow : 0xffffff); m.material.opacity = f > TUNE.winEnd ? 0.25 : 0.95; } goal.scale.setScalar(hot ? 1.15 : 1);
    }
    for (const m of bursts) if (m.visible || m.userData.t < 0) { m.visible = m.userData.t >= 0; const u = m.userData; u.t += dt / 0.45; if (u.t < 0) continue; if (u.t >= 1) { m.visible = false; continue; } m.scale.setScalar(0.5 + u.size * (1 - (1 - u.t) ** 3)); m.material.opacity = 1 - u.t; }
    if (pl.state === 'slide' && pl.speed > 6 && Math.random() < dt * 40) puff(1, 1.2);
    dust.forEach((d, i) => { d.t += dt / (d.life || 0.5); const k = d.t < 1 ? d.s * (1 - d.t) : 0; d.x += d.u * dt; d.y += d.v * dt; d.z += d.w * dt; d.v -= (d.g ?? 5) * dt; if (d.g === 0) { const e = Math.exp(-2.6 * dt); d.u *= e; d.v *= e; d.w *= e; } M.makeScale(k, k, k).setPosition(d.x, d.y, d.z); dm.setMatrixAt(i, M); }); dm.instanceMatrix.needsUpdate = true;
  }

  // ---------- camera ----------
  // Trails behind on a soft spring, widens with speed, never passes through geometry,
  // and only turns by itself after the mouse has been still for a while.
  function look(dx, dy) { C.yaw -= dx; C.pitch = Math.max(-0.95, Math.min(1.25, C.pitch + dy)); if (dx || dy) C.idle = 0; }
  function camera(pl, dt) {
    const p = pos, s = pl.speed, sp = Math.hypot(s, pl.v.y), fast = sp > 12 && !pl.rag ? 1 - Math.exp(-(sp - 12) / 34) : 0, e = r => 1 - Math.exp(-r * dt);
    C.idle += dt;
    if (C.idle > 1.4 && (s > 5 || Math.abs(pl.v.y) > 22) && !pl.rag) {
      const ramp = Math.min(1, (C.idle - 1.4) / 1.2), d = angDelta(Math.atan2(-pl.v.x, -pl.v.z), C.yaw);
      if (C.auto && Math.abs(d) < 2.4 && s > 5) C.yaw += d * e(1.5 * ramp); // off unless asked for: the view is yours
      const slope = pl.ground ? Math.atan2(pl.v.y, s) : (pl.v.y < 0 ? Math.max(-1.1, pl.v.y * 0.02) : Math.min(0.85, Math.max(0, pl.v.y - 14) * 0.02)) // look where you are falling, or where a launch is taking you; C.pitch += (0.2 - slope * 0.55 - C.pitch) * e(1.1 * ramp);
    }
    if (pl.ride > 0 && C.idle > 0.2) { if (s > 5) C.yaw += angDelta(Math.atan2(-pl.v.x, -pl.v.z), C.yaw) * e(5); C.pitch += (0.2 - Math.atan2(pl.v.y, s) * 0.6 - C.pitch) * e(4); } // on a string of hoops, look where it's taking you
    if (C.f.distanceTo(p) > 40) C.f.copy(p).setY(p.y + 1.5);
    const h = e(17 + s * 0.5); C.f.x += (p.x - C.f.x) * h; C.f.z += (p.z - C.f.z) * h; // stiffer when fast, so the runner never escapes the frame
    C.dip += (0 - C.dip) * e(9); C.f.y += (p.y + 1.6 - C.f.y) * e(pl.ground ? 12 : 9);
    C.f.y = Math.max(p.y + 0.6, Math.min(p.y + 3, C.f.y));
    C.dist += (6.4 + fast * 4.4 - (C.fx ? H.prism * Math.min(1, C.wow) * 4.6 : 0) - C.dist) * e(3);
    const cp = Math.cos(C.pitch), dx = Math.sin(C.yaw) * cp, dy = Math.sin(C.pitch), dz = Math.cos(C.yaw) * cp;
    let room = C.dist; const hit = World.ray(C.f.x, C.f.y, C.f.z, dx, dy, dz, C.dist + 0.4, true); if (hit) room = Math.max(0.9, hit.t - 0.4);
    C.room = room < C.room ? C.room + (room - C.room) * e(40) : C.room + (room - C.room) * e(5);
    const R = Math.min(C.room, room + 0.25);
    cam.position.set(C.f.x + dx * R, C.f.y + dy * R - C.dip, C.f.z + dz * R);
    let roll = 0; if (C.fx && pl.wallRun > 0 && pl.wall) roll = (pl.wall.x * Math.cos(C.yaw) - pl.wall.z * Math.sin(C.yaw)) * -0.11;
    C.roll += (roll - C.roll) * e(7); if (C.jolt > 0.01) { C.jolt *= Math.exp(-11 * dt); if (C.fx) { const j = C.jolt * 0.22 * Math.min(1, C.wow); cam.position.x += Math.sin(clock * 83) * j; cam.position.y += Math.sin(clock * 97) * j; } } C.kick *= Math.exp(-4 * dt);
    cam.rotation.set(-C.pitch, C.yaw, C.roll, 'YXZ');
    const wild = H.prism * C.wow, fov = Math.min(128, 70 + (C.fx ? fast * 26 + C.kick + wild * 20 - H.press * 9 * Math.min(1, C.wow) : 0)); if (C.fx && wild > 0.01) { const t = clock * 31, j = wild * 0.045; cam.position.x += Math.sin(t) * j; cam.position.y += Math.sin(t * 1.31) * j; cam.rotation.z += Math.sin(t * 0.53) * wild * 0.006; } C.fov += (fov - C.fov) * e(8);
    if (Math.abs(cam.fov - C.fov) > 0.01) { cam.fov = C.fov; cam.updateProjectionMatrix(); }
    root.visible = R > 1.3;
    sky.position.copy(cam.position); skyAt(cam.position.y); skyDrift(dt);
    const g = 160 / 2048 * 8, sx = Math.round(p.x / g) * g, sy = Math.round(p.y / g) * g, sz = Math.round(p.z / g) * g;
    sun.target.position.set(sx, sy, sz); sun.position.copy(sun.target.position).addScaledVector(SUN, 160);
  }

  function event(e, d, pl) {
    if (e === 'perfect') { burst(PAL.yellow, 4.5, d === 'wall' ? pl.wall : null); puff(12, 5); C.kick = 13; if (d === 'dash' || d === 'wall') { flip = 1; flipDir = d === 'wall' ? -1 : 1; } held = 1; }
    else if (e === 'dash') { burst(0xffffff, 2.2); C.kick = 6; puff(5, 3); held = 1; }
    else if (e === 'land') { C.dip = C.fx ? Math.min(0.5, d * 0.016) : 0; puff(Math.min(10, d / 2.5 | 0), 2.5); if (d > 9) play('land'); }
    else if (e === 'airjump') { burst(0xffffff, 1.8); flip = 1; flipDir = 1; held = 1; } else if (e === 'walljump') { burst(PAL.coral, 2, pl.wall); play('kick'); }
    else if (e === 'jump' || e === 'miss' || e === 'slide' || e === 'mantle') held = 1;
    else if (e === 'hoop') { for (let n = 0; n < d; n++) burst(PAL.hoops[d - 1], 4 + n * 3 + d); puff(d * 8, 4 + d * 3); C.kick = 8 + d * 6; held = 1; if (d > 1) { flip = 1; flipDir = 1; } } else if (e === 'light') puff(3, 4, 0.8); else if (e === 'boost' || e === 'thread') { puff(10, 6); C.kick = 7; }
    else if (e === 'pad') { burst(PAL.yellow, 3); C.kick = 8; held = 1; } else if (e === 'launch') { burst(PAL.yellow, 7); puff(24, 8); C.kick = 16; flip = 1; flipDir = -1; held = 1; }
    else if (e === 'impact') { burst(0xffffff, 3, pl.wall); puff(10, 5, 1); C.kick = -8; held = 1; }
    else if (e === 'crash') { puff(26, 7, 1); held = 1; } else if (e === 'grab' || e === 'getup') { puff(4, 1.5, e === 'grab' ? 1.6 : 0); held = 1; }
  }
  function frame(pl, x, y, z, dt) {
    clock += dt; pos.set(x, y, z); rush(pl, dt); stream(pl, 3.5); adapt(dt); animate(pl, dt); speedFx(pl, dt); guide(pl, dt); vapour(pl, dt); aura(); effects(pl, dt); landing(pl); sky2(clock); if (C.pix !== pixNow) resize();
    camera(pl, dt); renderer.info.reset(); renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = false; renderer.render(quad, flatCam); renderer.shadowMap.autoUpdate = true;
  }
  // One-off picture of a mesh, for the stage lab
  function shoot(m, eye, at, w = 420, h = 280, fov = 60) {
    const keep = m ? [...scene.children].filter(o => o.isMesh && o !== sky && o !== m && o.visible) : []; for (const o of keep) o.visible = false; root.visible = false; if (m) scene.add(m); const size = [target.width, target.height];
    renderer.setSize(w, h, false); target.setSize(w, h); cam.aspect = w / h; cam.fov = fov; cam.position.set(...eye); cam.up.set(0, 1, 0); cam.lookAt(...at); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position); skyAt(m ? 0 : eye[1]); if (!m) skyDrift(0); sun.target.position.set(...at); sun.position.copy(sun.target.position).addScaledVector(SUN, 160); if (m) { U.uFar.value = 2000; post.uniforms.reach.value = 900; }
    renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(quad, flatCam); const url = renderer.domElement.toDataURL(); if (m) scene.remove(m); root.visible = true; for (const o of keep) o.visible = true; return url;
  }
  pos.set(0, 0, 14); stream({ speed: 0, v: { x: 0, y: 0, z: 0 } }, 250); // enough to stand in before the first frame
  return { fill, course, H, BARRIER, cam, barrier, frame, event, look, region, meshOf, planes, visible, beside, shoot, C, renderer, reload, stats: () => ({ cells: live.size, queued: queue.length, far: Math.round(C.far), calls: renderer.info.render.calls, tris: renderer.info.render.triangles }) };
})();
