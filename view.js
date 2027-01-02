// Everything you see: streamed voxel world, stickman runner, effects, camera, pixel filter.
THREE.ColorManagement.enabled = true;
const View = (() => {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); renderer.debug.checkShaderErrors = false; // asking for errors makes the graphics card stop and wait
  // What is hidden is not worked out either: rivals that are not here, props that are put away. It catches up the moment it shows again
  { const O = THREE.Object3D.prototype, all = O.updateMatrixWorld; O.updateMatrixWorld = function (force) { if (!this.visible && !this.isCamera) { this.matrixWorldNeedsUpdate = true; return; } all.call(this, force); }; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
  document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1, 0.2, 1500);
  const M = new THREE.Matrix4(), tmp = new THREE.Vector3(), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pos = V3(0, 0, 0);   // smooth player position; the figure itself may update less often

  // C.far = current view distance, C.limit = the most it may grow to, C.fps = how often the figure changes pose, C.pix = screen pixels per art pixel
  const C = { yaw: 0, pitch: 0.2, idle: 9, dist: 6.4, room: 6.4, zoom: 1, near: 1, fov: 72, roll: 0, kick: 0, dip: 0, f: V3(0, 3, 20), fx: true, far: 500, limit: 900, fps: 12, pix: 3, wow: 1, base: 70, line: 1, dith: 1, cols: 20, part: 1, jolts: 1, shade: true, aim: true, pats: 1, eff: { haze: 1, dark: 1, drops: 1, path: true } };

  // ---------- rush: how fast it should FEEL. Calm below ~24 m/s, color building to ~115, and the full rainbow only from about 130 ----------
  const RAINBOW = 'vec3 rain(float t){return clamp(abs(mod(t*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}\n';
  const H = { next: 82, raw: 0, s: 0, heat: 0, prism: 0, col: new THREE.Color(0x20263d) }, HU = { hT: { value: 0 }, hP: { value: 0 }, hC: { value: H.col }, hA: { value: 0 }, hW: { value: 0.5 }, hD: { value: new THREE.Vector3(0, 0, 1) } };
  const RAMP = [[18, 0x20263d], [38, 0x2f7bff], [58, 0x8f45ff], [78, 0xff3da0], [98, 0xffa41c], [118, 0xfff0a0]].map(([s, c]) => [s, new THREE.Color(c)]), step01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rushOf = pl => pl.rag || pl.crash ? 0 : Math.hypot(pl.v.x, pl.v.y < 0 ? pl.v.y * 0.7 : pl.v.y, pl.v.z); // plain falling counts for less
  const BARRIER = 82;
  function rush(pl, dt) {
    H.raw = rushOf(pl); H.s += (H.raw - H.s) * (1 - Math.exp(-(H.raw > H.s ? 9 : 2) * dt)); H.heat = step01(24, 108, H.s); H.prism = step01(118, 146, H.s); H.press = H.next ? step01(H.next - 15, H.next - 1, H.raw) : 0;
    let n = 1; while (n < RAMP.length - 1 && H.s > RAMP[n][0]) n++; const [a, b] = [RAMP[n - 1], RAMP[n]]; H.col.copy(a[1]).lerp(b[1], Math.min(1, Math.max(0, (H.s - a[0]) / (b[0] - a[0]))));
    HU.hT.value = (HU.hT.value + dt) % 600; HU.hP.value = H.prism; HU.hA.value = step01(26, 70, H.s); if (H.raw > 3) HU.hD.value.set(pl.v.x, pl.v.y, pl.v.z).normalize();
    const k = C.fx ? C.wow : 0, h = k * 0.5; HU.hW.value = C.wow * 0.5; PU.heat.value = step01(44, 118, H.s) * h; PU.prism.value = H.prism * h; // the wide view and the shock wave say it best, so the rest runs at half
    PU.tm.value = HU.hT.value; wave += dt / 0.7; PU.wave.value.set(wave * 1.5, wave < 1 ? (1 - wave) * k : 0);
  }
  let wave = 9;

  // ---------- pixel filter: draw small, outline by depth, limit the colors, scale up hard-edged ----------
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const post = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { t: { value: target.texture }, d: { value: target.depthTexture }, nf: { value: new THREE.Vector2(0.2, 1500) }, reach: { value: 500 }, heat: { value: 0 }, prism: { value: 0 }, tm: { value: 0 }, wave: { value: new THREE.Vector2(9, 0) }, cb: { value: new THREE.Matrix3() }, cbOn: { value: 0 }, lineK: { value: 1 }, dithK: { value: 1 }, cols: { value: 20 } },
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: RAINBOW + `uniform sampler2D t,d;uniform vec2 nf,wave;uniform mat3 cb;uniform float reach,heat,prism,tm,cbOn,lineK,dithK,cols;
      float rnd(float n){return fract(sin(n*91.7)*4375.5);}
      vec3 at(vec2 p){return texelFetch(t,clamp(ivec2(p),ivec2(0),textureSize(t,0)-1),0).rgb;}
      float inv(ivec2 p){return mix(1./nf.x,1./nf.y,texelFetch(d,clamp(p,ivec2(0),textureSize(d,0)-1),0).x);} // 1/distance: straight across any flat face, so only real edges show up
      float bayer(ivec2 p){int x=p.x&3,y=p.y&3,q=x^y;return float(((q&1)<<3)|((y&1)<<2)|((q&2))|((y&2)>>1))/16.-.47;}
      void main(){
        ivec2 p=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(t,p,0).rgb;
        vec2 sz=vec2(textureSize(t,0)),q=(gl_FragCoord.xy-.5*sz)/(.5*sz),px=q*.5*sz;float r=length(q),E=smoothstep(.45,1.3,r);
        if(heat>.01||wave.y>.0){                                               // colors split and smear outward from the middle; a passing shock wave bends the picture
          float bend=exp(-pow((r-wave.x)*7.,2.))*wave.y*.09,k=E*(.022*heat+.05*prism)+bend;vec2 o=gl_FragCoord.xy;c=vec3(0.);
          for(int n=0;n<4;n++){float s=(float(n)+.35)/4.;c+=vec3(at(o-px*k*s*1.5).r,at(o-px*k*s).g,at(o-px*k*s*.5).b)*.25;}
        }
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
        float w=inv(p),a=inv(p+ivec2(1,0)),b=inv(p-ivec2(1,0)),e=inv(p+ivec2(0,1)),f=inv(p-ivec2(0,1));
        float far=max(max(w-a,w-b),max(w-e,w-f))/w,bend=(4.*w-a-b-e-f)/w,k=(1.-smoothstep(reach*.05,reach*.36,1./w))*min(1.,texelFetch(t,p,0).a);
        float line=smoothstep(.09,.16,far)*step(.05,bend);
        c=mix(c,c*vec3(.42,.4,.56),min(1.,line*k*lineK));                                  // dark outline round anything in front of something far
        c=mix(c,min(c*1.14+.05,vec3(1.)),(1.-line)*smoothstep(.006,.02,bend)*(1.-smoothstep(.05,.09,bend))*k*.8*min(1.,lineK)); // light catches block edges
        if(heat>.01){
          c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.+.3*heat);float an=atan(px.y,px.x),sg=floor(an*22.),h=rnd(sg),hue=an*.159+r*.35-tm*.22;
          c*=1.-min(.8,smoothstep(.55,1.4,r)*.62*heat);                        // vignette
          c=mix(c,rain(hue)*.9+.1,min(.75,smoothstep(.75,1.4,r)*.6*prism));     // which turns into a prism rim
          float dash=step(fract(r*(.7+h*.5)-tm*(1.4+h*1.6)+h*7.),.2+.25*prism),ln=step(.86-.24*prism,rnd(sg+40.))*dash*smoothstep(.55,1.1,r+h*.15);
          c=mix(c,mix(vec3(1.),rain(hue+h*.4)*.75+.25,prism),min(.85,ln*heat*(.35+.4*prism))); // streaks flying past the edges
        }
        c*=mix(vec3(.74,.69,.9),vec3(.93,.905,.97),smoothstep(.04,.76,dot(c,vec3(.3,.59,.11)))); // a little darker all over, and the shadows lean toward violet
        if(cbOn>.5)c=clamp(cb*c,0.,1.);float l=cols;c=floor(c*l+.5+bayer(p)*.4*dithK)/l;gl_FragColor=vec4(c,1.);}` });
  let tinted = null; const PU = post.uniforms, quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post), flatCam = new THREE.Camera(); quad.frustumCulled = false;
  let pixNow = 0;
  function resize() {
    pixNow = C.pix; const k = Math.max(1, Math.round(C.pix * devicePixelRatio)) / devicePixelRatio, w = Math.ceil(innerWidth / k), h = Math.ceil(innerHeight / k), e = renderer.domElement;
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); target.setSize(w, h); e.style.width = w * k + 'px'; e.style.height = h * k + 'px'; e.style.imageRendering = 'pixelated';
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
  const U = { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uG: { value: new THREE.Color() }, uFar: { value: 480 }, uCam: { value: cam.position }, uPat: { value: 1 }, uGrid: { value: 0 }, uHaze: { value: 0.3 }, uNight: { value: 0 }, uEdge: { value: new THREE.Vector4(0, 0, -1, 0) } };
  const SKYGL = 'uniform vec3 uA,uB,uG;uniform float uHaze,uFar;uniform vec4 uEdge;vec3 skyCol(float h){vec3 uH=uB*vec3(.9,.86,.96);return h>0.?mix(uH,uA,pow(min(1.,h),.65))*mix(vec3(1.),vec3(.72,.68,.88),min(1.,h*1.7)):mix(uH,uG,pow(min(1.,-h),.6));}\n';
  // [sun color, sun strength, sky-light strength] for each kind of weather
  const LAMPS = { day: [0xfff0d6, 0.52, 0.66], dawn: [0xffd9c2, 0.55, 0.62], dusk: [0xffa98a, 0.5, 0.56], mist: [0xffffff, 0.28, 0.8], storm: [0xcfe0ff, 0.36, 0.58], odd: [0xfff4e6, 0.48, 0.66], gold: [0xffc877, 0.66, 0.58], night: [0xa9bcff, 0.3, 0.4, 0x6a6a9c], dark: [0x8fa2ff, 0.16, 0.24, 0x4a4a7a], neon: [0xe4dcff, 0.44, 0.74], plain: [0xffffff, 0.3, 0.98, 0xd3d8e2] }, under = new THREE.Color(0xa9a3c4); let lamp = LAMPS.day, dusky = 0; const lampC = new THREE.Color(0xfff0d6);
  const tint = [new THREE.Color(), new THREE.Color(), new THREE.Color()]; let clear = 1, tintK = 0, tintTo = 0, tintNew = true;
  // Each region leans the sky toward its own colors
  // The sandbox may have a time of day and weather of its own. C.mood = { time, clear, clouds, fall, many }
  // What comes down decides the sky too, unless an hour was picked
  const SKYOF = { rain: 'storm', snow: 'mist', petals: 'dawn', leaves: 'gold', embers: 'dusk', sparks: 'neon' };
  function region(z, now) { C.zoneNow = z; const o = !World.course && C.mood; const hour = o && (o.time || SKYOF[o.fall]); if (o) z = { sky: Worlds.SKY[hour] || z.sky, pal: z.pal, haze: z.haze, weather: hour || z.weather, clear: Math.min(1, Math.min(1, 1 - (1 - (z.clear || 1)) * 0.1) * o.clear) }; // places differ a little. Only extreme weather, or your own setting, makes the air thick
    // How much of a level's haze and dark is shown is up to the player: E = { haze, dark, drops, path }, 0 to 1
    const E = C.eff, B = z.base; let L = LAMPS[z.weather] || LAMPS.day, sky = z.sky, thick = z.clear || 1; if (thick < 1 && !o) thick = 1 - (1 - thick) * 0.35; if (thick < 1) thick = 1 - (1 - thick) * E.haze; dusky = (z.weather === 'dark' ? 1 : z.weather === 'night' ? 0.55 : 0) * E.dark;
    if (B && E.dark < 1) { const mixC = (a, b) => tmpC.setHex(a).lerp(litC.setHex(b), E.dark).getHex(), A = LAMPS[B[1]] || LAMPS.day; sky = sky.map((c, n) => mixC(B[0][n], c)); L = [mixC(A[0], L[0]), A[1] + (L[1] - A[1]) * E.dark, A[2] + (L[2] - A[2]) * E.dark, mixC(A[3] || 0xa9a3c4, L[3] || 0xa9a3c4)]; }
    if (now) { tintNew = true; ceiling = 1e9; } C.sky = sky; C.pal = z.pal; tintTo = z.haze; clear = thick; lamp = L; lampC.set(lamp[0]); under.setHex(lamp[3] || 0xa9a3c4); }
  // Through a door: the picture comes along without a jolt, and the sky takes on other colors
  // You are somewhere else, and nobody should see it: whatever you leave behind in the air comes along, or it would hang there as a second you
  function through(w) { const [x, y, z] = w.off; for (const l of [ghosts, prints]) for (const m of l) { const a = m.instanceMatrix.array; for (let i = 12; i < a.length; i += 16) { a[i] += x; a[i + 1] += y; a[i + 2] += z; } m.instanceMatrix.needsUpdate = true; } for (const p of [...tp, ...wind, ...bursts.map(m => m.position), boomAt, ...dust, ...bits, ...crumbs]) if (p) { p.x += x; p.y += y; p.z += z; } wake.shift(x, y, z); scarf.shift(x, y, z); if (typeof Twin !== 'undefined') Twin.shift(x, y, z); if (typeof Seat !== 'undefined') Seat.shift(x, y, z); C.f.x += x; C.f.y += y; C.f.z += z; if (C.was) { C.was.x += x; C.was.y += y; C.was.z += z; } if (w.sky) { const p = PALETTES.get(w.sky); if (p) C.sky = p.sky; } }
  function skyDrift(dt) { if (!C.sky) return; const k = tintNew ? 1 : 1 - Math.exp(-1.3 * dt); tintNew = false; tint.forEach((t, n) => t.lerp(tmpC.set(C.sky[n]).lerp(SPACE, [0.3, 0.1, 0.22][n]), k)); tintK += (tintTo - tintK) * k; sun.color.lerp(lampC, k); hemi.groundColor.lerp(under, k); sun.intensity += (lamp[1] - sun.intensity) * k; hemi.intensity += (lamp[2] - hemi.intensity) * k; U.uNight.value += (dusky - U.uNight.value) * k; [U.uA, U.uB, U.uG].forEach((u, n) => u.value.lerp(tint[n], tintK)); }
  const SPACE = new THREE.Color(0x140c34), tmpC = new THREE.Color(), litC = new THREE.Color();
  function skyAt(y) { const v = y / 320, i = Math.floor(v), f = v - i, t = f * f * (3 - 2 * f), a = SKIES[((i % 5) + 5) % 5], b = SKIES[(((i + 1) % 5) + 5) % 5]; [U.uA, U.uB, U.uG].forEach((u, k) => u.value.copy(a[k]).lerp(b[k], t)); }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U,
    vertexShader: 'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: SKYGL + 'varying vec3 q;void main(){vec3 n=normalize(q),a=abs(n),c=skyCol(n.y);float m=max(a.x,max(a.y,a.z));vec2 u=(a.y==m?n.xz:a.x==m?n.zy+7.:n.xy+13.)/m*34.;vec2 g=floor(u),f=fract(u);float r=fract(sin(dot(g,vec2(41.3,289.1)))*4375.5);vec2 o=abs(f-vec2(.3+.4*fract(r*17.),.3+.4*fract(r*31.)));if(r>.9)c+=vec3(.6,.55,.8)*step(max(o.x,o.y),.05+.07*fract(r*53.))*smoothstep(.06,.4,n.y)*(1.1-dot(c,vec3(.33)));gl_FragColor=vec4(c,1.);}'
  }));
  sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky);

  // Lit blocks: every meter cube gets its own slight shade, and distance fades into the sky behind it
  const block = (o, voxels) => {
    const m = new THREE.MeshLambertMaterial(o);
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uCam;varying vec3 vL,vR,vF;').replace('#include <project_vertex>', '#include <project_vertex>\nvL=position;' + (voxels ? 'float tg=mod(floor(color.a*255.+.5),8.);vL-=2.*vec3(mod(tg,2.),floor(tg/4.),mod(floor(tg/2.),2.))*vec3(' + World.C + '.,' + World.L + '.,' + World.C + '.);' : '') + 'vF=normal;vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvR=(modelMatrix*wq).xyz-uCam;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPat,uNight,uGrid;uniform vec3 uCam;varying vec3 vL,vR,vF;float lit=0.;float ph(vec2 p){p=mod(p,97.);return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5);}\n' + SKYGL)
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
        if(uGrid>.5&&up){vec2 w=uCam.xz+vR.xz,a=abs(fract(w/4.+.5)-.5)*4.,b=abs(fract(w/40.+.5)-.5)*40.;float t1=max(.09,pd*.0035),t2=max(.3,pd*.006);float l1=(1.-smoothstep(t1*.8,t1*1.2,min(a.x,a.y)))*(1.-smoothstep(130.,330.,pd));float l2=1.-smoothstep(t2*.8,t2*1.2,min(b.x,b.y));float gz=abs(vR.y)/pd;l1*=smoothstep(.03,.08,gz);l2*=smoothstep(.012,.035,gz);pt=-max(l1*.42,l2*.62);}
        if(pid!=8)pt*=uPat;if(pid==6)lit*=uPat;
        diffuseColor.rgb*=1.+pt;` : ''))
        .replace('#include <fog_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,diffuseColor.rgb*1.05,lit);float vd=length(vR);gl_FragColor.rgb+=diffuseColor.rgb*uNight*.5*(1.-smoothstep(8.,46.,vd));gl_FragColor.rgb=mix(gl_FragColor.rgb,skyCol(vR.y/vd),1.-pow(1.-smoothstep(uFar*uHaze,uFar,vd),1.5));if(uEdge.z>0.){vec2 e=abs(vR.xz-uEdge.xy)-uEdge.zw;float k=smoothstep(20.,330.,length(max(e,vec2(0.))));gl_FragColor.rgb=mix(gl_FragColor.rgb,skyCol(vR.y/vd),k);gl_FragColor.a*=1.-k;}');
    }; return m;
  };

  // ---------- streamed cells: one mesh, one draw call each ----------
  const SIZE = World.C, TALL = World.L, VERT = 0.62, mats = Array.from({ length: 8 }, (_, n) => block({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: n * 4 }, true)), live = new Map();
  const { QUADS } = Mesher, IX = new Uint32Array(QUADS * 6); for (let i = 0; i < QUADS; i++) IX.set([0, 1, 2, 0, 2, 3].map(k => k + i * 4), i * 6);
  const index = new THREE.BufferAttribute(IX, 1);
  function free() { this.up = true; if (this.done) this.array = null; } // the graphics card has its own copy
  const release = c => { if (c.freed) return; c.freed = true; for (const k in c.m.geometry.attributes) { const a = c.m.geometry.attributes[k]; a.done = true; if (a.up) a.array = null; } };
  function meshFrom(d, cx, cy, cz) {
    const g = new THREE.BufferGeometry(), attr = (a, n, norm) => new THREE.BufferAttribute(a, n, norm).onUpload(free), { lo, hi } = d; g.setIndex(index); g.setDrawRange(0, d.all);
    g.setAttribute('position', attr(d.P, 3)); g.setAttribute('normal', attr(d.N, 4, true)); g.setAttribute('color', attr(d.K, 4, true));
    g.boundingSphere = new THREE.Sphere(V3((lo[0] + hi[0]) / 2 - cx, (lo[1] + hi[1]) / 2 - cy, (lo[2] + hi[2]) / 2 - cz), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 1);
    const m = new THREE.Mesh(g, mats[(Math.round(cx / SIZE) & 1) + (Math.round(cy / TALL) & 1) * 2 + (Math.round(cz / SIZE) & 1) * 4]); m.position.set(cx, cy, cz); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true); m.matrixWorldAutoUpdate = false;
    m.userData = { all: d.all, big: d.big, huge: d.huge }; return m;
  }
  const meshOf = (c, cx, cy, cz, near) => meshFrom(Mesher.data(c, cx, cy, cz, near), cx, cy, cz);
  // Cells past the shadows are drawn in bunches of up to eight: same triangles, same picture, far fewer draw calls. Every other cell each way, so
  // all of a bunch shares one material. The spare bits of a corner's color say which cell it came from, which keeps the surface patterns in place.
  // When a cell in it comes near enough to need more detail, the bunch is put together again
  const bunches = new Map(), bunchOf = c => { const id = (c.i >> 2) + ',' + (c.j >> 2) + ',' + (c.k >> 2) + ',' + ((c.i & 1) + (c.j & 1) * 2 + (c.k & 1) * 4); let b = bunches.get(id); if (!b) bunches.set(id, b = { id, cells: new Set(), m: null, has: new Set(), dirty: true, on: false }); return b; };
  function settle(id, c) { live.set(id, c); if (!c.m) return; scene.add(c.m); if (World.course) return; c.b = bunchOf(c); c.b.cells.add(c); c.b.dirty = true; c.m.visible = clearOf(c.m); }
  // Moving platforms: a mesh each, put where the block is this frame
  let movers = []; function moversOf(c) { for (const m of movers) { scene.remove(m); m.geometry.index = null; m.geometry.dispose(); } movers = c ? c.every.map((b, i) => { const e = b.h.map(v => v + 0.1), thin = 0.003 * (i % 6 + 1), /* they slide through each other, so no two end in exactly the same place */ m = meshFrom(Mesher.data({ boxes: [{ ...b, h: b.h.map(v => Math.max(v * 0.9, v - thin)) }], deco: [], lo: [b.x - e[0], b.y - e[1], b.z - e[2]], hi: [b.x + e[0], b.y + e[1], b.z + e[2]] }, b.x, b.y, b.z), b.x, b.y, b.z); m.userData.b = b; scene.add(m); return m; }) : []; }
  // Rails: one long square bar each, striped so you can feel how fast you are going
  let belts = null; const beltT = { value: 0 }, beltM = block({ vertexColors: true, side: THREE.DoubleSide }, false); { const was = beltM.onBeforeCompile; beltM.onBeforeCompile = s => { was(s); s.uniforms.beltT = beltT; s.vertexShader = 'attribute vec3 way;varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=way;'); s.fragmentShader = 'uniform float beltT;varying vec3 vW;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(fract((vW.x-beltT*vW.z-abs(fract(vW.y/4.)-.5)*-3.)/4.)>.3||abs(fract(vW.y/4.)-.5)>.42)discard;'); }; }
  function beltsOf(c) { // arrows that run along with the floor
    if (belts) { scene.remove(belts); belts.geometry.dispose(); belts = null; } if (!c || !c.belts) return; const V = [], N = [], K = [], W = [], I = [], col = new THREE.Color(c.zone.mat.glow ? c.zone.mat.glow[0] : 0xffffff);
    for (const b of c.belts) { const o = V.length / 3, s = Math.hypot(...b.v), d = [b.v[0] / s, b.v[1] / s]; for (const [x, z] of [[b.lo[0], b.lo[2]], [b.hi[0], b.lo[2]], [b.hi[0], b.hi[2]], [b.lo[0], b.hi[2]]]) { V.push(x, b.lo[1] + 0.05, z); N.push(0, 1, 0); K.push(col.r, col.g, col.b); const X = x - b.lo[0], Z = z - b.lo[2]; W.push(X * d[0] + Z * d[1], -X * d[1] + Z * d[0], s); } I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(W, 3)); g.setIndex(I); belts = new THREE.Mesh(g, beltM); belts.frustumCulled = false; scene.add(belts);
  }
  let bars = null; const barM = block({ vertexColors: true }, false);
  // The special ones have colors of their own, the same everywhere, and stripes of their own: green = loses nothing, pink = faster and faster, yellow = throws you
  const KIND = [null, [0x2fe07f, 1], [0xff4fc8, 2], [0xffcf1f, 4]];
  function railMesh(rails, mat) {
    const V = [], N = [], K = [], I = [], col = new THREE.Color();
    const quad = (a, b, d, e, n) => { const o = V.length / 3; for (const q of [a, b, d, e]) { V.push(...q); N.push(...n); K.push(col.r, col.g, col.b); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    for (const r of rails) for (let n = 0; n < r.P.length - 1; n++) {
      const a = r.P[n], b = r.P[n + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, before = r.P[n - 1] || a, after = r.P[n + 2] || b, across = (p, q) => { const x = q[0] - p[0], z = q[2] - p[2], m = Math.hypot(x, z) || 1; return [-z / m, x / m]; }, A = across(before, b), B = across(a, after);
      for (const [w, y0, y1, k] of [[0.17, -0.3, 0, (n >> 1) & 1 ? 'white' : r.pow ? 'boost' : 'accent'], [0.09, -0.62, -0.3, 'dark']]) {
        const at = (p, S, s, y) => [p[0] + S[0] * w * s, p[1] + y, p[2] + S[1] * w * s], m = mat[k] || mat.accent, own = KIND[r.kind]; col.setHex(own && k !== 'dark' ? own[1] > 1 && n % (own[1] * 2) >= own[1] ? 0xffffff : own[0] : Array.isArray(m) ? m[0] : m); const sn = [A[0], 0, A[1]];
        quad(at(a, A, -1, y1), at(a, A, 1, y1), at(b, B, 1, y1), at(b, B, -1, y1), [0, 1, 0]); quad(at(a, A, 1, y0), at(a, A, -1, y0), at(b, B, -1, y0), at(b, B, 1, y0), [0, -1, 0]);
        quad(at(a, A, 1, y1), at(a, A, 1, y0), at(b, B, 1, y0), at(b, B, 1, y1), sn); quad(at(a, A, -1, y0), at(a, A, -1, y1), at(b, B, -1, y1), at(b, B, -1, y0), sn.map(v => -v));
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); barM.side = THREE.DoubleSide; const m = new THREE.Mesh(g, barM); m.castShadow = true; m.matrixAutoUpdate = false; scene.add(m); return m;
  }
  const scrap = m => { scene.remove(m); m.geometry.dispose(); };
  function railsOf(c) { if (bars) scrap(bars); bars = c && c.rails ? railMesh(c.rails, c.zone.mat) : null; if (bars) bars.frustumCulled = false; for (const m of lines.values()) scrap(m); lines.clear(); }
  // The sandbox's own, put up and taken down as you go
  const lines = new Map(); function railsNear() { const l = World.railed(pos.x, pos.y, pos.z), has = new Set(l.map(c => c.q)); for (const [q, m] of lines) if (!has.has(q)) { scrap(m); lines.delete(q); } let n = 0; for (const c of l) if (!lines.has(c.q) && n++ < 1) lines.set(c.q, railMesh(c.rails, World.zone(c.i, c.j, c.k).mat)); }
  // Balloons and ropes. Where they are belongs to the runner's own run, so a replayed run finds them the same way
  let toys = []; function toysOf(c) {
    for (const m of toys) { scene.remove(m); m.geometry.index = null; m.geometry.dispose(); } toys = []; if (!c) return; const seen = new Set(), M = c.zone.mat;
    for (const q of c.map.values()) for (const w of q.vols) { if ((w.type !== 'balloon' && w.type !== 'rope') || seen.has(w.id)) continue; seen.add(w.id); const boxes = [], B = (x, y, z, a, b, d, m) => { const [col, pat, col2] = M[m] || M.accent; boxes.push({ x, y, z, h: [a, b, d], r: Math.hypot(a, b, d), col, pat, col2 }); };
      if (w.type === 'balloon') { const R = w.r, m = ['accent', 'leaf', 'alt', 'glow'][w.id % 4]; B(0, 0, 0, R * 0.62, R, R * 0.62, m); B(0, 0, 0, R, R * 0.62, R * 0.62, m); B(0, 0, 0, R * 0.62, R * 0.62, R, m); B(0, 0, 0, R * 0.84, R * 0.84, R * 0.5, m); B(0, 0, 0, R * 0.5, R * 0.84, R * 0.84, m); B(0, 0, 0, R * 0.84, R * 0.5, R * 0.84, m); B(0, -R - 0.25, 0, 0.35, 0.3, 0.35, 'white'); B(-R * 0.45, R * 0.4, R * 0.68, R * 0.14, R * 0.22, R * 0.2, 'white'); }
      else { const n = Math.ceil(w.len / 2); for (let k = 0; k < n; k++) for (const e of w.bar ? [-0.9, 0.9] : [0]) B(e, -w.len * (k + 0.5) / n, 0, 0.13, w.len / n / 2, 0.13, k & 1 ? 'white' : 'accent'); w.bar ? B(0, -w.len, 0, 1.2, 0.14, 0.14, 'dark') : B(0, -w.len, 0, 0.32, 0.4, 0.32, 'dark'); }
      const L = w.len || w.r + 2, m = meshFrom(Mesher.data({ boxes, deco: [], lo: [-L, -L, -L], hi: [L, L, L] }, 0, 0, 0), ...w.o); m.userData.w = w; m.frustumCulled = false; scene.add(m); toys.push(m); }
  }
  function moveToys(pl) { const up = new THREE.Vector3(0, -1, 0), a = new THREE.Vector3(); for (const m of toys) { const w = m.userData.w; if (w.type === 'balloon') { const b = pl.bal && pl.bal[w.id]; m.position.set(b ? b.x : w.o[0], (b ? b.y : w.o[1]) + Math.sin(clock * 1.3 + w.id) * 0.12, b ? b.z : w.o[2]); } else { const on = pl.rope && pl.rope.id === w.id; if (on) { a.set(pos.x - w.o[0], pos.y + 1.9 - w.o[1], pos.z - w.o[2]).normalize(); m.quaternion.setFromUnitVectors(up, a); } else m.quaternion.slerp(a0Q, 0.06); } m.updateMatrix(); m.updateMatrixWorld(true); } }
  const a0Q = new THREE.Quaternion();
  function moveAll() { for (const m of movers) { const b = m.userData.b, k = b.m ? C.late || 0 : 0; m.position.set(b.x - (k && b.m[0] * k), b.y - (k && b.m[1] * k), b.z - (k && b.m[2] * k)); m.updateMatrix(); m.updateMatrixWorld(true); } }
  function burn(b) { if (b.m) { scene.remove(b.m); b.m.geometry.index = null; b.m.geometry.dispose(); b.m = null; } b.has.clear(); }
  function bundle(b) {
    b.dirty = false; burn(b); for (const c of b.cells) c.fine = !c.far; const of = c => (c.fine ? c.m.userData.big : c.m.userData.huge) / 6, l = [...b.cells].filter(c => c.m.geometry.attributes.position.array && of(c) > 0); let q = 0; for (const c of l) q += of(c); if (l.length < 2 || q > QUADS) return;
    const P = new Float32Array(q * 12), A0 = l[0].m.geometry.attributes, N = new A0.normal.array.constructor(q * 16), K = new A0.color.array.constructor(q * 16), bi = l[0].i & ~2, bj = l[0].j & ~2, bk = l[0].k & ~2, lo = V3(1e9, 1e9, 1e9), hi = V3(-1e9, -1e9, -1e9); let at = 0;
    for (const c of l) {
      const a = c.m.geometry.attributes, n = of(c), p = a.position.array, k = a.color.array, dx = (c.i - bi) * SIZE, dy = (c.k - bk) * TALL, dz = (c.j - bj) * SIZE, tag = (c.i - bi) / 2 + (c.j - bj) + (c.k - bk) * 2, s = c.m.geometry.boundingSphere;
      for (let v = 0, w = at * 12; v < n * 12; v += 3, w += 3) { P[w] = p[v] + dx; P[w + 1] = p[v + 1] + dy; P[w + 2] = p[v + 2] + dz; }
      N.set(a.normal.array.subarray(0, n * 16), at * 16); K.set(k.subarray(0, n * 16), at * 16); if (tag) for (let w = at * 16 + 3, e = (at + n) * 16; w < e; w += 4) K[w] += tag;
      at += n; tmp.set(s.center.x + dx, s.center.y + dy, s.center.z + dz); lo.min(tmp.clone().subScalar(s.radius)); hi.max(tmp.addScalar(s.radius)); b.has.add(c);
    }
    const g = new THREE.BufferGeometry(), attr = (a, n, norm) => new THREE.BufferAttribute(a, n, norm).onUpload(function () { this.array = null; }); g.setIndex(index); g.setDrawRange(0, q * 6); g.setAttribute('position', attr(P, 3)); g.setAttribute('normal', attr(N, 4, true)); g.setAttribute('color', attr(K, 4, true));
    g.boundingSphere = new THREE.Sphere(lo.clone().add(hi).multiplyScalar(0.5), lo.distanceTo(hi) / 2); const m = b.m = new THREE.Mesh(g, l[0].m.material); m.position.set(bi * SIZE, bk * TALL, bj * SIZE); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true); scene.add(m);
  }
  // The huge things far away (surreal.js)
  const horizon = new THREE.Color(), gone0 = { v: { x: 0, z: 0 }, ground: true };
  // In the sandbox the one that lives here changes with the area, but never while you look at it
  function giantNow(dt) {
    if (World.course) { held0 = null; return Surreal.pick(World.course, null); } const z = C.zoneNow, k = Surreal.pick(null, z), id = z && z.id; if (!held0) held0 = { k: '', id, mat: z && z.mat }; if (held0.id === id) { heldT = 0; return held0.k = held0.k || k; }
    if (k === held0.k && !k) { held0 = { k, id, mat: z && z.mat }; return k; } const there = yaw => { const a = Math.abs(((yaw - C.yaw) % 6.2832 + 9.4248) % 6.2832 - 3.1416); return a < Math.atan(Math.tan(cam.fov * 0.00873) * cam.aspect) + 0.5; };
    const seen = held0.k && there(Surreal.yaw) || k && there(Surreal.yawOf(k, id)); heldT = seen ? 0 : heldT + dt; if (heldT > 0.5) { held0 = { k, id, mat: z && z.mat }; heldT = 0; } return held0.k;
  }
  // Is a ball at this place anywhere on the screen? Whatever is huge only goes away while it is not
  const seeF = new THREE.Frustum(), seeM = new THREE.Matrix4(), seeB = new THREE.Sphere(); let held0 = null, heldT = 0;
  function sees(x, y, z, r) { cam.updateMatrixWorld(); seeF.setFromProjectionMatrix(seeM.multiplyMatrices(cam.projectionMatrix, seeM.copy(cam.matrixWorld).invert())); seeB.center.set(x, y, z); seeB.radius = r; return seeF.intersectsSphere(seeB); }
  function giants(pl, dt) { if (typeof Surreal === 'undefined') return; const kind = C.giants === false || C.calm || C.wide || C.from || C.own ? '' : giantNow(dt); if (!kind) { bigOne(false); return Surreal.hide(); } let at; if (World.course) { const R = World.course.route, a = R[0], b = R[Math.min(R.length - 1, World.course.one || 1e9) - 1] || a, m = R[R.length >> 1], q = Math.hypot(b[0] - a[0], b[2] - a[2]) > 200 ? b : m; at = Math.atan2(a[0] - q[0], a[2] - q[2]) + 0.3; } horizon.copy(U.uB.value).lerp(U.uA.value, 0.25); bigOne(kind === 'double', dt, at === undefined ? Surreal.yawOf(kind, held0 && held0.id) : at, C.far); Surreal.draw({ level: World.course ? String((World.course.def.base || World.course.def).id).split("~")[0] : "", scene, cam, reach: C.far, sky: horizon, kind, where: World.course ? World.course.def.id : held0 && held0.id, pal: C.pal && { mat: World.course ? World.course.zone.mat : held0 && held0.mat }, at, p: pl || gone0, look: C.look, still: C.still, dt, clock }); }
  const clearOf = m => { const s = m.geometry.boundingSphere; const E = C.from || pos; return Math.hypot(m.position.x + s.center.x - E.x, m.position.y + s.center.y - E.y, m.position.z + s.center.z - E.z) - s.radius < Math.max(U.uFar.value, C.wide || 0) + 25; }; // past this it is exactly sky color
  function show(b) { b.on = !!b.m; for (const c of b.has) if (c.near) b.on = false; if (b.m) b.m.visible = b.on && clearOf(b.m); for (const c of b.cells) c.m.visible = !(b.on && b.has.has(c)) && clearOf(c.m); }
  let todo = []; // bunches waiting to be put together: a couple each frame
  function sort() { todo = []; for (const b of bunches.values()) { if (!b.cells.size) { burn(b); bunches.delete(b.id); continue; } if (b.cells.size > 1) { let near = false; for (const c of b.cells) { if (c.near) near = true; if (!c.far && !c.fine && b.has.has(c)) b.dirty = true; } if (b.dirty && !near) todo.push(b); } show(b); } }
  function knit(ms) { const t0 = performance.now(); while (todo.length && performance.now() - t0 < ms) { const b = todo.pop(); if (b.dirty && b.cells.size > 1 && bunches.get(b.id) === b) { bundle(b); show(b); } } }  // In a level every neighbor is at hand
  function beside(i, j, k) { if (!World.course) return null; const o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -2; d <= 2; d++) if (a || b || d) o.push(World.cell(i + a, j + b, k + d)); return o; }
  function build(i, j, k) {
    const c = World.cell(i, j, k, true), id = World.key(i, j, k), m = c.boxes.length || c.deco.length ? meshOf(c, i * SIZE, k * TALL, j * SIZE, beside(i, j, k)) : null; settle(id, { m, i, j, k }); if (World.course) return; c.deco = []; c.bare = true; if (Math.hypot(i * SIZE - pos.x, k * TALL - pos.y, j * SIZE - pos.z) > 420) World.drop(i, j, k);
  }
  function unload(id, c) { if (c.m) { scene.remove(c.m); c.m.geometry.index = null; c.m.geometry.dispose(); if (c.b) { c.b.cells.delete(c); if (c.b.has.delete(c)) c.b.dirty = true; } } live.delete(id); }
  // The floor of the plane: one sheet that stays under the camera, with the grid fixed to the world
  const sheet = (() => { const g = new THREE.PlaneGeometry(5000, 5000).rotateX(-Math.PI / 2), n = g.attributes.position.count, a = new Float32Array(n * 4); for (let k = 0; k < n; k++) a.set([0.68, 0.73, 0.86, 240 / 255], k * 4); g.setAttribute('color', new THREE.BufferAttribute(a, 4)); const m = new THREE.Mesh(g, block({ vertexColors: true }, true)); m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); return m; })();
  function sheetStep() { sheet.visible = !!(World.course && World.course.def.plane); if (!sheet.visible) return; sheet.position.set(Math.round(cam.position.x), 0, Math.round(cam.position.z)); U.uFar.value = post.uniforms.reach.value = 1500; wasWide = true; }
  function reload() { HOT.forEach((c, n) => c.setHex(PAL.hoops[n])); for (const [id, c] of live) unload(id, c); for (const b of bunches.values()) burn(b); bunches.clear(); queue = []; scan = 0; gen++; got = []; whole = false; moversOf(null); toysOf(null); railsOf(null); beltsOf(null); pathOf(null); }
  // A glowing path: arrows of light on the floor that run ahead of you, along the way through the level. Haze and dark swallow them later than anything else
  let glows = null; const pathM = new THREE.ShaderMaterial({ uniforms: { ...U, t: { value: 0 }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color(0xffffff) } }, side: THREE.DoubleSide, vertexShader: 'attribute float s;varying float vS;varying vec3 vR;void main(){vS=s;vR=position-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: SKYGL + 'uniform float t;uniform vec3 c1,c2;varying float vS;varying vec3 vR;void main(){float f=fract(vS/60.-t*.7),k=floor(max(0.,1.-abs(f-.5)*5.)*4.)/4.,d=length(vR);gl_FragColor=vec4(mix(mix(c1*(.7+.3*k),c2,k*.75),skyCol(vR.y/d),smoothstep(uFar*.55,uFar*1.02,d)),1.);}' });
  function pathOf(c) {
    if (glows) { scene.remove(glows); glows.geometry.dispose(); glows = null; } if (!c || !c.zone.path) return; const V = [], S = [], I = [], R = c.route.slice(0, c.one); let s = 0, next = 6;
    for (let n = 1; n < R.length; n++) { const a = R[n - 1], b = R[n], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(b[0] - a[0], b[2] - a[2]); if (h > 0.5 && !b.laps && !a.laps) for (; next < s + l; next += 5) { const k = (next - s) / l; if (k < 0) continue; const p = a.map((v, i) => v + (b[i] - v) * k), F = [(b[0] - a[0]) / h, (b[2] - a[2]) / h], y = q => { const r = World.below(q[0], p[1] + 2.2, q[1], 5); return r ? r.h : null; }, at = (f, w) => [p[0] + F[0] * f - F[1] * w, p[2] + F[1] * f + F[0] * w];
      for (const e of [-1, 1]) { const Q = [at(1.1, 0), at(-0.1, 0), at(-1.1, e * 1.2), at(0.1, e * 1.2)], H = Q.map(y); if (H.some(v => v === null || Math.abs(v - H[0]) > 1.5)) continue; const o = V.length / 3; Q.forEach((q, i) => { V.push(q[0], H[i] + 0.06, q[1]); S.push(next); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); } } s += l; if (next < s) next = s; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); const m = c.zone.mat.glow; pathM.uniforms.c1.value.setHex(Array.isArray(m) ? m[0] : m || 0x3df0ff); glows = new THREE.Mesh(g, pathM); glows.frustumCulled = false; scene.add(glows);
  }

  // The endless world is built by a background thread. Without one (or until it answers) the old way still works: a little each frame
  let queue = [], scan = 0, gen = 0, got = [], seen = 0, whole = false, helper = null, helps = false, asked = 0;
  try { helper = new Worker('worker.js'); helper.onmessage = e => { helps = true; seen++; if (e.data.gen === gen) got.push(e.data); }; helper.onerror = () => { helper = null; helps = false; }; } catch { helper = null; }
  function take(ms) {
    const t0 = performance.now(); let n = 0;
    while (got.length && (n++ < 1 || performance.now() - t0 < ms)) { const r = got.shift(), id = World.key(r.i, r.j, r.k); if (World.course) continue; if (r.s) World.install(r.s); if (!r.mesh || live.has(id)) continue; const m = r.d ? meshFrom(r.d, r.i * SIZE, r.k * TALL, r.j * SIZE) : null; settle(id, { m, i: r.i, j: r.j, k: r.k }); }
  }
  // A squashed ball of cells round the player, nearest and most in-the-way first
  function stream(pl, budget, now) {
    const D = C.wide ? 1e9 : C.far * Math.min(1, clear + 0.08) * (World.course ? 1 : 1 - 0.3 * Math.min(1, Math.max(0, (Math.hypot(pl.v.x + ((pl.deck && pl.deck.m && pl.deck.m[0]) || 0) * 120, pl.v.z + ((pl.deck && pl.deck.m && pl.deck.m[2]) || 0) * 120) - 80) / 40))), E = C.from || pos, X = E.x + (C.from ? 0 : pl.v.x), Y = E.y + (C.from ? 0 : pl.v.y), Z = E.z + (C.from ? 0 : pl.v.z), lx = -Math.sin(C.yaw), lz = -Math.cos(C.yaw), level = !!World.course; // centerd a second ahead of where you're going
    const far = (i, j, k) => Math.hypot(i * SIZE - X, j * SIZE - Z, (k * TALL - Y) / VERT);
    if (level && !whole) { const t0 = performance.now(); whole = true; for (const c of World.course.def.plane ? [] : World.course.map.values()) if (!live.has(World.key(c.i, c.j, c.k))) { if (C.slow && !now && performance.now() - t0 > 5 || easing && performance.now() - t0 > 11) { whole = false; break; } build(c.i, c.j, c.k); } if (whole) { moversOf(World.course); toysOf(World.course); railsOf(World.course); beltsOf(World.course); pathOf(World.course); } scan = 0; } // a level is small enough to build in one go, before you start
    // Looking over all there is takes a while, so that is spread over eight frames: what is missing, then what is there (a third at a time), then the bunches
    const again = --scan <= 0, all = level || now;
    if (again) {
      scan = 8; queue = []; const ci = World.idx(X), cj = World.idx(Z), ck = World.lev(Y), r = Math.ceil(D / SIZE), h = Math.ceil(D * VERT / TALL);
      if (!level) { for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) for (let k = ck - h; k <= ck + h; k++) { const d = far(i, j, k); if (d < D && !live.has(World.key(i, j, k))) queue.push([d * ((i * SIZE - pos.x) * lx + (j * SIZE - pos.z) * lz < -100 ? 1.8 : 1), i, j, k]); }
        queue.sort((a, b) => b[0] - a[0]); }
    }
    if (again || (!level && scan > 4)) {
      const lod = 170, mid = C.wide ? 900 : Math.max(300, D * 0.55); let turn = scan % 3;
      for (const [id, c] of live) { if (!all && scan > 4 && (++turn % 3)) continue; const d = far(c.i, c.j, c.k); if (d > D + 130) { if (!level) unload(id, c); else if (c.m) c.m.visible = false; } else if (c.m) { const e = Math.hypot(c.i * SIZE - E.x, c.k * TALL - E.y, c.j * SIZE - E.z), near = e < lod, g = c.m.geometry, u = c.m.userData, n = near ? u.all : e < mid ? u.big : u.huge; if (g.drawRange.count !== n) g.setDrawRange(0, n); c.m.castShadow = near; c.far = e >= mid; c.near = near; if (level) c.m.visible = clearOf(c.m); if (level || near) release(c); } }
    }
    if (!level && (scan === 4 || now)) sort();
    if (again) {
      if (helper && (!level || asked)) { // most urgent last: the ground you're about to reach, then everything you can see
        const list = level ? [] : queue.slice(-48).map(q => [q[1], q[2], q[3], true, World.close(q[1], q[2], q[3], X, Y, Z)]); if (!level) { const has = new Set(list.map(q => World.key(q[0], q[1], q[2]))); for (const [i, j, k] of World.missing(pos.x + pl.v.x * 0.8, pos.y + pl.v.y * 0.8, pos.z + pl.v.z * 0.8)) { const id = World.key(i, j, k); if (has.has(id)) { const n = list.findIndex(q => q[0] === i && q[1] === j && q[2] === k), [q] = list.splice(n, 1); q[4] = true; list.push(q); } else list.push([i, j, k, !live.has(id), true]); } }
        asked = list.length; helper.postMessage({ seed: World.seed, opt: World.opt, gen, seen, want: list, at: [pos.x, pos.y, pos.z] }); }
    }
    if (level) return; if (scan === 1) World.trim(pos.x, pos.y, pos.z); if (scan === 2 || now) railsNear(); take(0.8); knit(0.5); if (helps && !now) return;
    const t0 = performance.now(); World.warm(pos.x + pl.v.x * 0.8, pos.y + pl.v.y * 0.8, pos.z + pl.v.z * 0.8, t0 + budget);
    while (queue.length) { const q = queue[queue.length - 1]; if (performance.now() - t0 > (q[0] < 220 ? budget * 2 : budget)) break; if (!World.mega.ready(q[1], q[2], q[3], t0 + (q[0] < 220 ? budget * 2 : budget))) break; queue.pop(); if (!live.has(World.key(q[1], q[2], q[3]))) build(q[1], q[2], q[3]); }
  }  // Everything near a spot at once, for stepping into another place
  // Going somewhere: a first piece at once, and the rest a little each frame behind the loading cover, so neither the picture nor the music stands still. true when all that is near is there
  let easing = 0; const nigh = () => queue.length && queue[queue.length - 1][0] < 240;
  function easeOn(now, ms = 11) { // now = it took far too long: go on with what is there
    if (now) easing = 0; if (!easing) return true; if (World.course) { if (!whole) return false; } else { const t0 = performance.now(), end = t0 + ms; while (nigh() && performance.now() < end) { const q = queue[queue.length - 1]; if (!World.mega.ready(q[1], q[2], q[3], end)) break; queue.pop(); if (!live.has(World.key(q[1], q[2], q[3]))) build(q[1], q[2], q[3]); } if (nigh() && t0 - easing < 1500) return false; }
    easing = 0; return true;
  }
  function fill(pl, ms = 400, bit = false) { easing = bit ? performance.now() : 0; if (bit) ms = 24; pos.set(pl.p.x, pl.p.y, pl.p.z); C.f.copy(pos); C.f.y += 1.5; C.was = null; scan = 0; stream({ speed: 0, v: { x: 0, y: 0, z: 0 } }, ms, true); H.s = 0; wave = 9; }
  // Grow the view while frames are cheap, pull it in when they aren't
  let seenN = 0, lateN = 0, work = 0; // work = seconds this file needs for a frame, on average
  let slow = 0.016, ceiling = 1e9, judge = 0, best = 0.05, tryFar = 0, trySlow = 0;
  function adapt(dt) {
    if (C.wide) { U.uFar.value = C.haze || C.wide; post.uniforms.reach.value = C.haze * 1.5 || C.wide; wasWide = true; } // however slow this computer is
    if (dt > 0.05) return; seenN++; if (dt > best * 1.4 && dt > 0.0055) lateN++; slow += (dt - slow) * 0.04; best = Math.min(best + 0.0000001, Math.max(0.0025, slow)); judge += dt;
    if (judge > 0.8) {
      judge = 0; const budget = Math.max(best * 1.1, best > 1 / 58 ? 1 / 58 : 0); /* hold whatever rate this screen really runs at, not just 60 */
      // Frames that come late now and then don't show in the average, but you see them. If this very work takes up most of a frame, look less far
      const late = lateN / Math.max(1, seenN) > 0.05 && work > best * 0.6; lateN = seenN = 0; if (late && C.far > 240) { C.far *= 0.9; ceiling = C.far; tryFar = 0; }
      else if (slow > budget * 1.12 && C.far > 220) {
        if (!tryFar) { tryFar = C.far; trySlow = slow; }
        if (C.far < tryFar * 0.75 && slow > trySlow * 0.93) { C.far = tryFar; best = slow; ceiling = 1e9; tryFar = 0; } // seeing less did not help, so the view is not what is slow: give it back
        else { C.far *= 0.86; ceiling = C.far; if (slow < trySlow * 0.93) { tryFar = C.far; trySlow = slow; } }
      } else if (slow <= budget && work < best * 0.5) { tryFar = 0; if (queue.length < 90) C.far += 60; }
      ceiling += 3; C.far = Math.max(200, Math.min(C.limit, ceiling, C.far));
      // Already seeing as little as it should and still slow: coarser shadows, then none
      if (C.far > 210 || slow <= budget * 1.1) poor = 0; else if (++poor > 5 && thrift < 2) { poor = 0; best = slow; if (++thrift === 1) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } else sun.castShadow = false; }
    }
    U.uPat.value = World.course ? 1 : C.pats; U.uGrid.value = World.course && World.course.def.plane ? 1 : 0; U.uHaze.value = World.course ? 0.3 : clear > 0.5 ? 0.64 : 0.3; /* out in the sandbox only the far end is hazy */ U.uFar.value += ((C.far - 70) * clear - U.uFar.value) * Math.min(1, dt * 1.5); if (C.wide) { U.uFar.value = C.haze || C.wide; wasWide = true; } else if (wasWide) { wasWide = false; U.uFar.value = (C.far - 70) * clear; } post.uniforms.reach.value = C.wide && C.haze ? C.haze * 1.5 : U.uFar.value;
  }

  let poor = 0, thrift = 0, wasWide = false;
  // How near and how far the camera draws. Only a replay seen from far away needs more than the usual
  function reachTo(n, f) { if (cam.near === n && cam.far === f) return; cam.near = n; cam.far = f; post.uniforms.nf.value.set(n, f); cam.updateProjectionMatrix(); }
  // ---------- clouds: stacked slabs that wrap round you, and shrink away before you could mistake them for footing ----------
  const puffs = []; for (let i = 0; i < 140; i++) { const x = (i * 0.618) % 1, z = (i * 0.414 + 0.13) % 1, y = (i * 0.732) % 1, s = 1 + (i % 4) * 0.4; puffs.push([x, y, z, 0, 0, 0, 44 * s, 6 * s, 22 * s], [x, y, z, 10 * s, 6 * s, 4, 22 * s, 6 * s, 14 * s]); }
  const clouds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), block({ color: 0xffffff }, false), puffs.length); clouds.frustumCulled = false; scene.add(clouds);
  function sky2(clock) {
    const L = 1500, H = 900, w = (a, c, l) => c + ((((a - c) % l) + l * 1.5) % l) - l / 2;
    sky.visible = !C.own; const n = clouds.count = C.wide || C.own ? 0 : Math.min(puffs.length, Math.round(140 * (!World.course && C.mood ? C.mood.clouds : 1)));
    for (let i = 0; i < n; i++) { const [x, y, z, ox, oy, oz, a, b, c] = puffs[i], X = w(x * L + clock * 2, pos.x, L), Y = w(y * H, pos.y, H), Z = w(z * L, pos.z, L), k = Math.min(1, Math.max(0.0001, (Math.hypot(X - pos.x, Y - pos.y, Z - pos.z) - 190) / 80)); M.makeScale(a * k, b * k, c * k).setPosition(X + ox * k, Y + oy * k, Z + oz * k); clouds.setMatrixAt(i, M); } clouds.instanceMatrix.needsUpdate = true;
  }
  // ---------- what comes down (or drifts up) in the sandbox: little blocks in a box of air that moves along with the camera ----------
  const DROPS = 1800, FALL = { // size, colors, speed down, sway, how fast it turns
    rain: [[0.06, 1.7, 0.06], [0xbfd8ff, 0x9fc4f5], 46, 0, 0], snow: [[0.17, 0.17, 0.17], [0xffffff, 0xe6f0ff], 4.5, 1.2, 0], petals: [[0.26, 0.05, 0.2], [0xffb3cf, 0xff8fb8, 0xffd9e6], 2.6, 2.2, 1.4], leaves: [[0.32, 0.05, 0.24], [0xe8872f, 0xc9542a, 0xf2bd45], 3.4, 2.6, 1.8],
    embers: [[0.12, 0.12, 0.12], [0xff9a2e, 0xff5a2e, 0xffd45e], -3.6, 1.6, 0], confetti: [[0.24, 0.04, 0.16], [0xff4d8d, 0x3df0ff, 0xffd23f, 0x6fe08a, 0x9a6bff], 3.2, 1.4, 4], sparks: [[0.16, 0.16, 0.16], [0xd8ff6a, 0xfff2a0], 0.25, 2.8, 0] };
  const fallM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), DROPS); fallM.frustumCulled = false; fallM.count = 0; scene.add(fallM); let fallIs = ''; const fallQ = new THREE.Quaternion(), fallE = new THREE.Euler(), fallP = new THREE.Vector3(), fallS = new THREE.Vector3();
  function weather(clock) {
    const o = World.course ? { fall: C.eff.drops > 0 && World.course.zone.fall, many: C.eff.drops } : C.mood, f = o && FALL[o.fall]; if (!f) { fallM.count = 0; fallIs = ''; return; } const [size, cols, down, sway, turn] = f, W = 64, T = 40, n = fallM.count = Math.min(DROPS, Math.round((o.fall === "rain" ? 420 : 260) * o.many)), at = cam.position, w = (a, c, l) => c + ((((a - c) % l) + l * 1.5) % l) - l / 2;
    if (fallIs !== o.fall) { fallIs = o.fall; for (let i = 0; i < DROPS; i++) fallM.setColorAt(i, tmpC.set(cols[i % cols.length])); fallM.instanceColor.needsUpdate = true; }
    for (let i = 0; i < n; i++) { const a = i * 0.618 % 1, b = i * 0.7548 % 1, c = i * 0.5698 % 1, q = clock * (0.7 + a * 0.6) + i, x = w(a * W + Math.sin(q) * sway, at.x, W), y = w(b * T - clock * down * (0.8 + c * 0.4), at.y, T), z = w(c * W + Math.cos(q * 0.8) * sway, at.z, W), d = Math.hypot(x - at.x, y - at.y, z - at.z), k = Math.max(0.0001, 0.85 * Math.min(1, (d - 8) / 9) * (fallIs === 'sparks' ? 0.6 + 0.6 * Math.sin(q * 3) : 1));
      if (turn) fallQ.setFromEuler(fallE.set(q * turn, q * turn * 0.7, 0)); else fallQ.identity(); M.compose(fallP.set(x, y, z), fallQ, fallS.set(size[0] * k, size[1] * k, size[2] * k)); fallM.setMatrixAt(i, M); } fallM.instanceMatrix.updateRange.count = n * 16; fallM.instanceMatrix.needsUpdate = true;
  }

  // ---------- runner: a stickman cut from square blocks, flat colored like a sprite ----------
  const lam = c => new THREE.MeshLambertMaterial({ color: c }), ink = lam(0x262d4a), coral = lam(0xff6f57), white = new THREE.MeshBasicMaterial({ color: 0xffffff }), hatM = new THREE.MeshLambertMaterial({ vertexColors: true });
  // Finishes: what each number does to a color. p is where on the thing it is, in meters, n which way it faces, q where it is seen from. Everything moves in steps and squares, like the rest of the figure
  const FIN = RAINBOW + `varying float vF;varying vec3 vFp;varying vec3 vFq;uniform float hT;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
vec3 fin(vec3 c,float tone){float t=hT,f=floor(vF+.5);vec3 p=vFp,n=normalize(cross(dFdx(vFq),dFdy(vFq))),q=vFq;float d=p.x+p.y+p.z*.6,w=floor(d*24.)/24.,L=dot(c,vec3(.333)),hi=smoothstep(.6,.9,L);if(f==1.||f==8.||f==10.)c+=.07*(1.-smoothstep(.02,.12,L));if(f==2.||f==4.)c*=1.-.35*hi;
if(f<1.5)return mix(vec3(dot(c,vec3(.33))),c,.55)*.88;
if(f<2.5){float s=fract(d*.8-t*.45);return c*tone+step(.9,s)*.75+step(.8,s)*.15;}
if(f<3.5){float b=fract(floor((p.y*2.6+q.x*.5+n.y*.4)*12.)/12.);return c*(.45+1.1*abs(b*2.-1.))+pow(abs(b*2.-1.),5.)*.5;}
if(f<4.5){return mix(c,vec3(1.),.22+.16*sin(t*3.))*mix(1.35,1.05,hi);}
if(f<5.5)return (rain(w*.8-floor(t*12.)*.03)*.85+.12)*mix(tone,1.,.6);
if(f<6.5){vec3 k=floor(p*9.);return rain(dot(n,vec3(.61,.37,.83))+h3(k)*.35+floor(q.x*6.+q.y*6.)*.04+t*.05)*.8+.25;}
if(f<7.5){vec3 r=rain(floor((q.y*.7+n.x*.5+p.x*.6)*14.)/14.+t*.12)*.45+.55;return r*(mod(floor(p.y*26.-t*5.),4.)<1.?1.25:.95);}
if(f<8.5){vec3 k=floor(p*9.+.01);return c*tone*(mod(k.x+k.y+k.z,2.)<1.?1.:.42);}
if(f<9.5)return mix(c,vec3(1.-.7*hi),step(.5,fract(w*2.4-floor(t*14.)*.05))*.8)*mix(tone,1.,.5);
if(f<10.5){float k=sin(floor(p.x*14.)*.8+floor(p.y*14.)*.35)+sin(floor(p.y*14.)*1.1-floor(p.z*14.)*.9);return c*tone*(k>.7?1.15:k>-.1?.75:k>-.9?.5:.3);}
if(f<11.5){vec3 k=floor(p*12.);float a=h3(k),b=.5+.5*sin(t*1.6+a*6.3+p.y*7.);return mix(vec3(.16,.04,.05),mix(vec3(.95,.2,.08),vec3(1.,.75,.2),b),smoothstep(.35,.7,a*.5+b*.5));}
if(f<12.5){vec3 k=floor(p*20.);float a=h3(k),m=.5+.5*sin(w*9.+t*.5);vec3 s=mix(vec3(.08,.05,.22),vec3(.42,.16,.62),m);return a>.9?mix(s,vec3(1.),.5+.5*sin(t*3.+a*90.)):s;}
if(f<13.5){float g=clamp(floor(fract(p.y*1.1+.5+t*.04)*7.)/6.,0.,1.);return mix(mix(vec3(1.,.8,.25),vec3(.97,.35,.42),smoothstep(0.,.5,g)),vec3(.34,.2,.7),smoothstep(.5,1.,g))*mix(tone,1.,.6);}
if(f<14.5){float g=.5+.5*sin(floor((p.y*7.+sin(p.x*9.+t)*.7)*3.)/3.-t*1.2);return mix(mix(vec3(.1,.16,.42),vec3(.2,.95,.62),g),vec3(.55,.35,1.),.5*(1.-g)*(.5+.5*sin(t*.7+p.x*5.)));}
if(f<15.5){float s=floor(t*7.),r=h3(vec3(floor(p.y*13.),s,floor(p.x*3.)));return r>.86?vec3(1.,.24,1.):r>.74?vec3(.24,.94,1.):r>.66?vec3(.06):c*tone;}
float s=fract(d*.8-t*.35),b=fract(floor((p.y*2.6+q.x*.5+n.y*.4)*12.)/12.);return vec3(1.,.74,.16)*(.62+.6*abs(b*2.-1.))+step(.9,s)*vec3(.5,.5,.4);}\n`;
  const FINV = 'attribute float fin;uniform float uF,uS;varying float vF;varying vec3 vFp;varying vec3 vFq;', FINP = 'vF=fin+uF;vFp=position*uS;\n#ifdef USE_INSTANCING\nvFp=position*.12+vec3(0.,float(gl_InstanceID)*.09,0.);\n#endif\nvFq=(modelViewMatrix*vec4(position,1.)).xyz;';
  const finish = (m, s) => { m.userData.uF = m.userData.uF || { value: 0 }; s.uniforms.uF = m.userData.uF; s.uniforms.uS = { value: m === hatM ? 0.05 : 1 }; s.uniforms.hT = HU.hT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FINV).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FINP); }, coat = (m, c) => { (m.userData.uF = m.userData.uF || { value: 0 }).value = Wear.finOf(c); m.color.setHex(c); };
  const plainFin = m => { m.onBeforeCompile = s => { finish(m, s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FIN).replace('#include <dithering_fragment>', 'if(vF>.5)gl_FragColor.rgb=fin(diffuseColor.rgb,1.);'); }; return m; }; plainFin(white);
  // Three flat tones by which way a face points, nothing smooth. At speed the whole figure takes on color, then a rainbow sheen. Never so much that you can't see what they are wearing
  for (const m of [ink, coral, hatM]) m.onBeforeCompile = s => {
    Object.assign(s.uniforms, HU); finish(m, s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float hP,hA;uniform vec3 hC;' + FIN)
      .replace('#include <dithering_fragment>', 'vec3 fn=normalize(vNormal);float tone=fn.y>.6?1.7:abs(fn.x)>.6?.72:1.;gl_FragColor.rgb=vF>.5?fin(diffuseColor.rgb,tone):diffuseColor.rgb*tone;float rim=tone>1.5?.75:tone<.8?.15:.4;gl_FragColor.rgb=mix(gl_FragColor.rgb,hC*(.45+rim*.9),hA*' + (m === ink ? '.22' : '.1') + ');float band=floor(vViewPosition.y*8.)/8.;vec3 holo=rain(rim*.4+band*.45-floor(hT*10.)*.07);holo=holo*holo*.85+.12+rim*.25;gl_FragColor.rgb=mix(gl_FragColor.rgb,holo,hP*' + (m === ink ? '.4' : '.18') + ');');
  };
  const joint = (parent, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); parent.add(o); return o; };
  const mesh = (parent, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = m !== white; parent.add(o); return o; };
  const cut = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // The same block with its corners pushed out evenly, so glowing shells grow round it instead of flying apart
  const puffed = (w, h, d) => { const g = cut(w, h, d), P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) N.setXYZ(i, Math.sign(P.getX(i)) * 0.577, Math.sign(P.getY(i)) * 0.577, Math.sign(P.getZ(i)) * 0.577); return g; };
  const chunk = (parent, w, h, d, m, x, y, z) => { const o = mesh(parent, cut(w, h, d), m, x, y, z); o.userData.shell = puffed(w, h, d); return o; };
  const join = list => { const at = {}; for (const k of ['position', 'normal']) { const o = list.map(g => g.toNonIndexed().attributes[k].array), a = new Float32Array(o.reduce((s, v) => s + v.length, 0)); let n = 0; for (const v of o) { a.set(v, n); n += v.length; } at[k] = new THREE.BufferAttribute(a, 3); } const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); return g; };
  const THIGH = 0.42, SHIN = 0.42, UPPER = 0.3, FORE = 0.3, HIP = 0.9, MID = 0.95; // lengths; HIP = standing hip height, MID = spin center
  const root = new THREE.Group(); scene.add(root);
  const spin = joint(root, 0, MID, 0), pelvis = joint(spin, 0, HIP - MID, 0), chest = joint(pelvis, 0, 0.2, 0);
  chunk(pelvis, 0.2, 0.36, 0.18, ink, 0, 0.1, 0); chunk(chest, 0.24, 0.4, 0.2, ink, 0, 0.1, 0);
  const neck = joint(chest, 0, 0.27, 0), head = joint(neck, 0, 0.05, 0); chunk(neck, 0.34, 0.14, 0.32, coral, 0, 0.0, 0);
  // Head: a pixel circle in every direction, made of three crossed slabs and a core
  { const u = 0.115, o = mesh(head, join([cut(u * 5, u * 3, u * 3), cut(u * 3, u * 5, u * 3), cut(u * 3, u * 3, u * 5), cut(u * 4.2, u * 4.2, u * 4.2)]), ink, 0, 0.27, 0); o.userData.shell = puffed(u * 4.4, u * 4.4, u * 4.4); }
  const eyes = [-0.1, 0.1].map(x => mesh(head, cut(0.1, 0.13, 0.1), white, x, 0.28, 0.27));
  let bob = 0, bobV = 0;
  // Hat: every block of it in one mesh, so any hat costs a single draw
  const hat = mesh(head, new THREE.BufferGeometry(), hatM, 0, 0.5575, 0); hat.visible = false; hat.scale.setScalar(0.05);
  const facing_ = mesh(head, new THREE.BufferGeometry(), hatM, 0, 0.5575, 0), pack = mesh(chest, new THREE.BufferGeometry(), hatM, 0, 0.1, 0); for (const o of [facing_, pack]) { o.visible = false; o.scale.setScalar(0.05); }
  const cube = new THREE.BoxGeometry(1, 1, 1); let outfit = Wear.DEF, wearT = 0, kitOn = null; const shoes = [];
  const extra = [[hat, 'hat', () => Wear.HATS], [facing_, 'face', () => Wear.FACES], [pack, 'back', () => Wear.BACKS]].map(([o, k, l]) => { const m = mesh(o, new THREE.BufferGeometry(), hatM, 0, 0, 0); m.visible = false; return { o, m, k, list: l() }; }); // the parts that move
  function fidget(dt) { wearT += dt; for (const { m, k, list } of extra) { if (!m.visible) continue; const q = Wear.motion(outfit[k], list, wearT); if (!q) continue; const [x, y, z, ry, rz, at, s] = q; m.rotation.set(0, ry, rz); m.position.set(x + Math.sin(rz) * at, y + at * (1 - Math.cos(rz)), z); m.scale.setScalar(s); } if (shoes.length && shoes[0].m.visible) { const q = Wear.motion(outfit.shoe, Wear.SHOES, wearT); if (q) for (const { m } of shoes) { m.position.set(q[0], q[1], q[2]); m.rotation.y = q[3]; } } }
  function put(o, B) {
    o.visible = B.length > 0; o.geometry.dispose();
    if (B.length) { const g = join(B.map(([x, y, z, a, h, d]) => cut(a, h, d).translate(x, y, z))), c = new Float32Array(B.length * 108), k = new THREE.Color(); B.forEach((b, i) => { k.setHex(b[6]); for (let v = 0; v < 36; v++) c.set([k.r, k.g, k.b], (i * 36 + v) * 3); }); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('fin', new THREE.BufferAttribute(new Float32Array(B.length * 36).map((_, v) => Wear.finOf(B[v / 36 | 0][6])), 1)); o.geometry = g; }
  }
  function wear(w) {
    outfit = w = Wear.clean(w); coat(ink, w.body); coat(coral, w.trim); coat(white, w.eye); [['h1', 'h2'], ['f1', 'f2'], ['b1', 'b2']].forEach(([a, b], n) => { const { o, m, k, list } = extra[n]; const near = k === 'face' ? Wear.boxes(w.hat, w.h1, w.h2) : null; put(o, k === 'back' ? Wear.backs(w, 0) : Wear.boxes(w[k], w[a], w[b], list, 0, near)); put(m, k === 'back' ? Wear.backs(w, 1) : Wear.boxes(w[k], w[a], w[b], list, 1, near)); if (k === 'back') o.position.z = -0.05 * Wear.fit(w).out; m.rotation.set(0, 0, 0); m.position.set(0, 0, 0); m.scale.setScalar(1); }); for (const { o, m } of shoes) { put(o, Wear.boxes(w.shoe, w.g1, w.g2, Wear.SHOES, 0)); put(m, Wear.boxes(w.shoe, w.g1, w.g2, Wear.SHOES, 1)); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); } kitOn = Gear.setOf(w); fidget(0); wake.set(w);
    scarf.cut(w); Snug.set(w);
  }
  // Two square bars per limb, overlapping at the joint
  function limb(parent, x, y, a, b, r) {
    const u = joint(parent, x, y, 0), l = joint(u, 0, -a, 0), e = joint(l, 0, -b, 0);
    chunk(u, r, a + r, r, ink, 0, -a / 2, 0); chunk(l, r * 0.96, b + r, r * 0.96, ink, 0, -b / 2, 0); return { u, l, e };
  }
  const AL = limb(chest, 0.16, 0.2, UPPER, FORE, 0.125), AR = limb(chest, -0.16, 0.2, UPPER, FORE, 0.125), LL = limb(pelvis, 0.085, 0, THIGH, SHIN, 0.145), LR = limb(pelvis, -0.085, 0, THIGH, SHIN, 0.145);
  for (const a of [AL, AR]) chunk(a.e, 0.19, 0.19, 0.19, coral, 0, -0.02, 0);
  for (const l of [LL, LR]) chunk(l.e, 0.18, 0.15, 0.32, coral, 0, 0.02, 0.06);
  [LL, LR].forEach((l, n) => { const o = mesh(l.e, new THREE.BufferGeometry(), hatM, 0, 0, 0), m = mesh(o, new THREE.BufferGeometry(), hatM, 0, 0, 0); o.visible = m.visible = false; o.scale.set(n ? -0.05 : 0.05, 0.05, 0.05); shoes.push({ o, m }); });
  // ---------- aura: glowing shells round the figure that stream backwards with speed, plus after-images ----------
  const parts = []; root.traverse(o => { if (o.isMesh && (o.material === ink || o.material === coral)) parts.push(o); });
  const GHOSTS = 5, SHELLS = 3, auraM = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: HU,
    vertexShader: 'uniform float hT,hA,hP;uniform vec3 hD;varying vec3 q;varying float sh;void main(){sh=float(gl_InstanceID);vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);float back=max(0.,-dot(n,hD)),t=floor(hT*14.),f=.6+.4*sin(w.x*9.+w.y*13.+w.z*9.+t*2.4+sh);w.xyz+=n*(.035+.055*sh)*(hA+1.6*hP)*(.75+.25*f)-hD*back*back*f*(.25+.45*sh)*(hA*.5+1.3*hP);q=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: RAINBOW + 'uniform float hT,hA,hP,hW;uniform vec3 hC;varying vec3 q;varying float sh;void main(){vec3 c=mix(hC*1.25+.05,rain(q.y*.55+sh*.17-hT*.8),hP);gl_FragColor=vec4(c,hW*hA*(sh<.5?.5:sh<1.5?.24+.2*hP:.1+.2*hP));}' });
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
    drop: [P({ ...AIR, lean: 2, bend: -4, La: 172, Lo: 16, Le: 6, Ra: 172, Ro: 16, Re: 6, Lh: 6, Lk: 4, Rh: 26, Rk: 48, nod: 16, sq: 1.12 }), P({ ...AIR, lean: 5, bend: -4, La: 164, Lo: 22, Le: 12, Ra: 164, Ro: 22, Re: 12, Lh: 8, Lk: 8, Rh: 30, Rk: 56, nod: 16, sq: 1.1 })], // feet first, arms streaming up
    land: [P({ lean: 42, bend: 22, La: -35, Lo: 42, Le: 20, Ra: -35, Ro: 42, Re: 20, Lh: 82, Lk: 128, Rh: 62, Rk: 122, sq: 0.84 }), P({ lean: 26, bend: 14, La: -15, Lo: 30, Le: 30, Ra: -15, Ro: 30, Re: 30, Lh: 48, Lk: 78, Rh: 30, Rk: 72, sq: 0.95 })],
    dash: [P({ lean: 62, bend: 8, La: -72, Lo: 14, Le: 4, Ra: -84, Ro: 14, Re: 4, Lh: 74, Lk: 62, Rh: -52, Rk: 8, nod: -48, sq: 0.9 }), P({ lean: 54, bend: 10, La: -80, Lo: 20, Le: 8, Ra: -68, Ro: 20, Re: 8, Lh: 58, Lk: 40, Rh: -44, Rk: 26, nod: -42 })],
    airdash: [P({ ...AIR, lean: 80, La: 172, Lo: 8, Le: 4, Ra: -70, Ro: 12, Re: 6, Lh: -78, Lk: 6, Rh: -62, Rk: 34, nod: -60 })],
    coil: [P({ lean: 40, bend: 24, La: -82, Lo: 24, Le: 12, Ra: -82, Ro: 24, Re: 12, Lh: 88, Lk: 122, Rh: 50, Rk: 112, nod: -34, sq: 0.92 })], // held through the perfect-jump window
    slide: [P({ y: 0.2, lean: -52, bend: 26, La: -58, Lo: 34, Le: 8, Ra: 48, Ro: 36, Re: 42, Lh: 84, Lk: 4, Rh: 128, Rk: 104, nod: 22 }), P({ y: 0.21, lean: -48, bend: 26, La: -52, Lo: 42, Le: 12, Ra: 58, Ro: 42, Re: 36, Lh: 82, Lk: 8, Rh: 124, Rk: 100, nod: 20 })],
    kick: [P({ ...AIR, lean: -8, bend: -8, La: 100, Lo: 96, Le: 12, Ra: -30, Ro: 88, Re: 18, Lh: -42, Lk: 4, Rh: 88, Rk: 104, sq: 1.12 })],
    hang: [P({ y: 0.62, lean: -6, La: 158, Lo: 14, Le: 34, Ra: 158, Ro: 14, Re: 34, Lh: 42, Lk: 30, Rh: 26, Rk: 48, nod: -16 }), P({ y: 0.6, lean: 2, La: 160, Lo: 12, Le: 30, Ra: 160, Ro: 12, Re: 30, Lh: 10, Lk: 24, Rh: -6, Rk: 20, nod: -20 })],
    climb: [P({ ...AIR, lean: 34, bend: 14, La: 35, Lo: 22, Le: 70, Ra: 35, Ro: 22, Re: 70, Lh: 96, Lk: 118, Rh: -12, Rk: 24 }), P({ y: 0.7, lean: 44, bend: 10, La: -20, Lo: 20, Le: 20, Ra: -20, Ro: 20, Re: 20, Lh: 100, Lk: 112, Rh: 20, Rk: 80 })],
    grind: [P({ y: 0.68, lean: 14, bend: 16, La: 12, Lo: 84, Le: 16, Ra: -14, Ro: 96, Re: 22, Lh: 46, Lk: 72, Ls: 22, Rh: 34, Rk: 74, Rs: 26 }), P({ y: 0.66, lean: 17, bend: 14, La: 20, Lo: 94, Le: 22, Ra: -8, Ro: 84, Re: 14, Lh: 48, Lk: 75, Ls: 22, Rh: 36, Rk: 77, Rs: 26 })],
    under: [P({ ...AIR, lean: -10, La: 172, Lo: 8, Le: 10, Ra: 172, Ro: 8, Re: 10, Lh: 34, Lk: 26, Rh: 52, Rk: 58, nod: -8, sq: 1.06 }), P({ ...AIR, lean: -16, La: 170, Lo: 9, Le: 12, Ra: 170, Ro: 9, Re: 12, Lh: 44, Lk: 34, Rh: 30, Rk: 40, nod: -6, sq: 1.06 })],
    tucked: [P({ y: 0.42, lean: 40, bend: 34, La: 40, Lo: 40, Le: 40, Ra: -40, Ro: 60, Re: 20, Lh: 92, Lk: 122, Ls: 18, Rh: 78, Rk: 124, Rs: 20, nod: -10, sq: 0.92 })],
    vault: [P({ ...AIR, lean: 40, bend: 10, La: 20, Lo: 10, Le: 6, Ra: 60, Ro: 70, Re: 30, Lh: 104, Lk: 96, Rh: 92, Rk: 104, roll: 14 })],
    splat: [P({ ...AIR, lean: -4, La: 40, Lo: 148, Le: 12, Ra: 40, Ro: 140, Re: 16, Lh: 14, Lk: 26, Ls: 40, Rh: 8, Rk: 20, Rs: 44, nod: 10 })],
    getup: [P({ lean: 74, bend: 22, La: 62, Lo: 16, Le: 6, Ra: 62, Ro: 16, Re: 6, Lh: 104, Lk: 138, Rh: 40, Rk: 124, nod: -30, sq: 0.9 }), P({ lean: 50, bend: 18, La: 30, Le: 24, Ra: 46, Re: 40, Lh: 76, Lk: 104, Rh: 22, Rk: 74, nod: -6 }), P({ lean: 20, bend: 12, Lh: 28, Lk: 42, Rh: 4, Rk: 30, La: 0, Ra: 12, nod: 14 })]
  };
  // Eight-key run. One leg's story, the other is half a cycle behind: reach, load, stand, push, toe-off, fold, pass, knee.
  const RUNH = [44, 24, 0, -24, -42, -18, 28, 66], RUNK = [12, 36, 26, 8, 22, 98, 116, 78], RUNL = [0, -0.02, 0, 0.05, 0.07, -0.02, 0, 0.05];
  function runPose(key, s) {
    if (key % 1) { const k = Math.floor(key), f = key - k, o = runPose(k, s), n = runPose(k + 1, s); for (const q in o) if (typeof o[q] === 'number') o[q] += (n[q] - o[q]) * f; return o; }
    const a = key % 8, b = (a + 4) % 8, r = Math.min(1, 0.35 + s / 16), f = Math.min(1, Math.max(0, (s - 20) / 12)), mix = (x, y) => x + (y - x) * f;
    // Past ~20 m/s the upper body tips over and the arms trail behind
    return P({ lift: RUNL[a] * r + 0.03, lean: mix(6 + 9 * r, 46), bend: mix(6, 12), nod: mix(-6, -36), twist: mix((RUNH[a] - RUNH[b]) * 0.17, 0), Lh: RUNH[a] * r + f * 8, Lk: RUNK[a] * (0.4 + 0.6 * r), Rh: RUNH[b] * r + f * 8, Rk: RUNK[b] * (0.4 + 0.6 * r),
      La: mix(RUNH[b] * 1.25 * r - 6, -78 + (a & 1) * 9), Ra: mix(RUNH[a] * 1.25 * r - 6, -70 - (a & 1) * 9), Le: mix(88, 10), Re: mix(88, 10), Lo: mix(9, 22), Ro: mix(9, 22) });
  }

  // Poses snap from key to key at C.fps; everything between keys is deliberately missing.
  let Fly = Air; // whose body in the air is being worked out: yours, or for a moment that of a ghost
  let beat = 0, held = 1, face = Math.PI, stride = 0, act = '', actB = 0, stateB = 0, lastSt = '', D = Math.PI / 180;
  const angDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), cos = d => Math.cos(d * D);
  const play = n => { act = n; actB = 0; held = 1; };
  // A high frame rate shows the steps between the poses. The things that count in frames keep to their old pace
  const fine = { on: false }; let beatF = 0, airHeld = 0; const paceOf = () => Math.min(C.fps, 16), leg = () => fine.on ? stride : stride | 0;
  function choose(pl) {
    const s = pl.speed, st = pl.state, vy = pl.v.y, at = (list, i) => list[Math.min(list.length - 1, i | 0)], loop = (list, every = 1) => list[(beat / every | 0) % list.length];
    if (C.act) return P(C.act); // somebody else is posing them
    if (pl.trick) return P({ ...AIR, ...Tricks.at(pl.trick.id, pl.trick.t).pose });
    if (st === 'grind') { const r = pl.rail; if (r && r.under > 0.45) { const p = { ...loop(POSE.under, 3) }; p.roll = r.lean * 30; return p; } const p = { ...(pl.inp && pl.inp.slide ? POSE.tucked[0] : loop(POSE.grind, 3)) }; if (r) { p.roll = r.lean * 26; p.lean += Math.abs(r.lean) * 6; } return p; }
    if (st === 'ceil') { const p = runPose(leg(), s); p.y = HIP; return p; }
    if (st === 'slide' && pl.drift > 15) { const p = { ...loop(POSE.slide, 2) }, k = Math.min(1, pl.drift / TUNE.driftFull); p.roll = -pl.driftWay * (12 + 16 * k); p.twist = pl.driftWay * 22; return p; }
    if (pl.getup > 0 && s < 4) return at(POSE.getup, stateB / Math.max(1, paceOf() * 0.12) | 0);
    if (st === 'crash') return POSE.splat[0];
    if (st === 'hang') return at(POSE.hang, stateB);
    if (st === 'mantle') return pl.man && !pl.man.ledge ? POSE.vault[0] : at(POSE.climb, stateB);
    if (st === 'dash') return pl.dashAir ? POSE.airdash[0] : pl.inWindow ? POSE.coil[0] : at(POSE.dash, stateB);
    if (st === 'swing') return { ...loop(POSE.under, 4) };
    if (st === 'surf') { const p = { ...loop(POSE.slide, 3) }, n = pl.surfN; if (n) p.roll = 30 * Math.sign(n.x * Math.cos(face) - n.z * Math.sin(face)); return p; }
    if (st === 'slide') return loop(POSE.slide, 2);
    if (st === 'wall') { const p = runPose(leg(), Math.min(s, 15)), side = Math.sign(pl.wall.x * Math.cos(face) - pl.wall.z * Math.sin(face)); p.y = HIP - 0.04; p.roll = -26 * side; p[side > 0 ? 'Lo' : 'Ro'] = 78; p[side > 0 ? 'Le' : 'Re'] = 22; return p; }
    if (st === 'air' && Fly.set.on && Fly.since < Math.max(0.09, 1 / C.fps) && s > 4 && !pl.trick) return runPose(leg(), s); // the step of a hop
    if (st === 'air') {
      if (pl.drop) return loop(POSE.drop);
      if (act === 'kick' && actB < paceOf() * 0.22) return POSE.kick[0];
      if (vy > 7.5) return POSE.launch[0]; if (vy > 3) return POSE.rise[0]; if (vy > -4) return POSE.apex[0];
      return vy > -19 ? loop(POSE.fall, 2) : loop(POSE.dive);
    }
    if (act === 'land' && s < 6 && actB < 3) return at(POSE.land, actB);
    const i = pl.inp, wl = Math.hypot(i.x || 0, i.z || 0);
    if (s > 3 && !(pl.solid < 0.3) && (wl < 0.1 || (pl.v.x * i.x + pl.v.z * i.z) < -0.3 * s * wl)) return POSE.skid[0];
    return s < 0.6 ? loop(POSE.idle, Math.max(1, paceOf() * 0.55 | 0)) : runPose(leg(), s);
  }
  // The tumble goes on top of whatever turn the body already has, on every drawn frame (air.js)
  let chosen = null; const thrown = () => { spin.quaternion.premultiply(Fly.Q); }, airLook = pl => { if (C.act && C.act.face !== undefined) face = C.act.face; else if (pl.speed > 0.6 && !pl.hang && !pl.crash) face = Fly.heading; }; Air.reach = t => { const r = (h, k) => THIGH * cos(h) + SHIN * cos(h - k) + 0.055; return Math.max(r(t.Lh, t.Lk), r(t.Rh, t.Rk)) + t.lift; };
  function animate(pl, dt) {
    const s = pl.speed; stride += Math.min(s / (3.2 + s * 0.22) * 8, 22) * dt;
    held += dt; Fly.facing(pl, face, dt); Fly.step(pl, dt, !!C.act); if (pl.rag) tumble(pl); else low = 0; if (!pl.rag) root.position.copy(pos).add(Fly.shift); scarf.mesh.position.copy(pos);
    const loose = !!(pl.rag || pl.crash), rate = (pl.rag ? Math.min(C.fps, 12) : C.fps) * (pl.rag ? 0.6 : C.build !== null && C.build !== undefined ? 0.75 : pl.trick || tween ? 1.6 : 1); if (Fly.touched && !loose) { held = Math.max(held, 1 / rate); airHeld = Math.max(airHeld, 1 / C.airFps); } /* the feet are down: show it now, not at the next picture */ airHeld = Fly.live ? airHeld + dt : 0; const due = !loose && Fly.live && (C.airFps >= 60 || airHeld >= 1 / C.airFps); if (held < 1 / rate) { if (due && chosen) { const dt = Math.min(airHeld, 0.25); airHeld = C.airFps >= 60 ? 0 : airHeld % (1 / C.airFps); airLook(pl); strike(Fly.pose(chosen, pl, dt), pl, true); thrown(); if (C.giant) root.scale.multiplyScalar(C.giant); root.updateMatrixWorld(true); scarf.update(dt, pl); } return; } const step = Math.min(held, 0.2); held = held > 0.5 ? 0 : held % (1 / rate); const pace = paceOf() / C.fps; beatF += pace; beat = beatF | 0; fidget(step);
    if (pl.state !== lastSt) { lastSt = pl.state; stateB = 0; } else stateB += pace;
    const wide = pl.crash || pl.rag ? 1.5 : 1, shut = !pl.rag && beat % 41 < 2 ? 0.12 : 1; for (const e of eyes) e.scale.set(wide, (wide > 1 ? 1.4 : 1) * shut, 1);
    if (pl.rag) { flop(pl.rag); tumble(pl); }
    else {
      chest.position.x = head.position.x = 0; if (pl.hang || pl.crash) face = Math.atan2(-pl.wall.x, -pl.wall.z); else airLook(pl);
      const live = Fly.live; fine.on = C.fps > 20; chosen = Fly.carried(ease(choose(pl), pl), pl); fine.on = false; if (!live) { Fly.seen(chosen, pl, step); strike(chosen, pl, true); } else if (due) { strike(Fly.pose(chosen, pl, Math.min(airHeld, 0.25)), pl, true); thrown(); airHeld = C.airFps >= 60 ? 0 : airHeld % (1 / C.airFps); } actB += pace; if ((!live || due) && C.giant) root.scale.multiplyScalar(C.giant);
    }
    if (bob || bobV) { bobV -= (bob * 190 + bobV * 11) * step; bob = Math.max(-0.05, Math.min(0.3, bob + bobV * step)); if (Math.abs(bob) + Math.abs(bobV) < 0.004) bob = bobV = 0; } hat.position.y = 0.5575 + Math.max(0, bob); // a hat hops when you land
    piece(); root.updateMatrixWorld(true); scarf.update(Fly.live ? dt : step, pl); ghost();
  }
  // Coming back at a checkpoint: a bad signal. The pieces jump about on a coarse grid, stretched into slabs, drop out for a beat, and snap into place one after the other
  const PIECES = () => [[chest, 0, 1.1, -0.6, 0], [LL.u, 2.4, -0.4, 0.8, 0.12], [LR.u, -2.4, -0.4, 0.8, 0.24], [AL.u, 2.6, 1.4, 0, 0.36], [AR.u, -2.6, 1.4, 0, 0.48], [head, 0, 3, 0.4, 0.58]]; let home = null;
  function piece() {
    if (home) { for (const [o, p, s] of home) { o.position.copy(p); o.scale.copy(s); } home = null; } const k = C.build; if (k === null || k === undefined) return;
    home = []; for (const [o, x, y, z, at] of PIECES()) { home.push([o, o.position.clone(), o.scale.clone()]); const t = Math.max(0, 1 - Math.max(0, (k - at) / 0.32)); if (!t) continue; const G = 0.28, n = Math.floor(Math.random() * 4), sn = v => Math.round(v / G) * G, j = () => (Math.floor(Math.random() * 3) - 1) * G * (t > 0.4 ? 2 : 1); if (n === 0 && t < 1 || t === 1 && n < 3) { o.scale.setScalar(0.001); continue; } o.position.x += sn(x * t * 0.45) + j(); o.position.y += sn(y * t * 0.45) + j(); o.position.z += sn(z * t * 0.45); if (n === 1) o.scale.set(2.6, 0.3, 1); else if (n === 2) o.scale.set(0.4, 1.5, 0.4); }
  }
  // Put the figure in a pose
  // Frames in between, so one thing runs into the next: two out of a trick, one between most other moves. From where the body was, the short way round
  let tween = 0, shown = null, turned = [0, 0, 0], kind = ''; const TWEEN = { y: 1, lift: 1, lean: 1, bend: 1, twist: 1, nod: 1, roll: 1, La: 1, Lo: 1, Le: 1, Ra: 1, Ro: 1, Re: 1, Lh: 1, Lk: 1, Ls: 1, Rh: 1, Rk: 1, Rs: 1, sq: 1 }, near0 = a => Math.atan2(Math.sin(a), Math.cos(a));
  function ease(t, pl) {
    const k = pl.trick ? 'trick' + pl.trick.id : C.act ? 'act' : pl.state; if (k !== kind) { const big = kind.startsWith('trick') || k.startsWith('trick'); tween = !shown || pl.crash || pl.hang && !big ? 0 : big ? 2 : /air|wall|slide|grind|ceil|mantle/.test(kind + k) && !/act|dash/.test(kind + k) ? 1 : 0; kind = k; }
    if (tween && shown) { const w = tween === 2 ? 0.4 : 0.7, o = { ...t }; for (const q in TWEEN) { if (t[q] == null) continue; const a = shown[q] ?? t[q]; o[q] = a + (t[q] - a) * w; } o.back = turned.map(a => near0(a) * (1 - w)); tween--; t = o; } shown = t; return t;
  }
  // An arm by where its hand is (see poses.js)
  const armX = V3(), armY = V3(), armZ = V3(), armM = new THREE.Matrix4(), gripQ = new THREE.Quaternion();
  function reachFor(A, H, sd) {
    const { elbow: E, hand: P } = Poses.arm(H); armY.set((0.16 - E[0]) * sd, 0.2 - E[1], -E[2]).normalize(); armZ.set((P[0] - E[0]) * sd, P[1] - E[1], P[2] - E[2]).normalize(); const e = Math.acos(Math.max(-1, Math.min(1, -armZ.dot(armY)))); armZ.addScaledVector(armY, -armZ.dot(armY)); if (armZ.lengthSq() < 1e-6) armZ.set(0, 0, 1).addScaledVector(armY, -armY.z); armZ.normalize(); armX.crossVectors(armY, armZ); A.u.quaternion.setFromRotationMatrix(armM.makeBasis(armX, armY, armZ)); A.l.rotation.set(-e, 0, 0);
  }
  const armU = new THREE.Quaternion(), armL = new THREE.Quaternion(); let busyArm = null, mineNow = false; // busyArm: borrows an arm of the pose for something else, whatever the body is doing (seat.js)
  function strike(t, pl, me) {
      if (busyArm) t = busyArm(t);
      const turn = -t.twist * D;
      // Plant the lower foot: hip height comes from how far the legs actually reach
      const reach = (h, k) => THIGH * cos(h) + SHIN * cos(h - k) + 0.055, y = t.y ?? Math.max(reach(t.Lh, t.Lk), reach(t.Rh, t.Rk)) + t.lift;
      const T = pl.trick || (me && C.act && C.act.trick), side = pl.state === 'grind' && !(pl.rail && pl.rail.under > 0.45) ? 1.15 : 0; root.rotation.set(0, face + side, 0); root.scale.set(1 / Math.sqrt(t.sq), t.sq, pl.crash ? 0.6 : 1 / Math.sqrt(t.sq));
      spin.position.y = MID; spin.rotation.set(0, 0, t.roll * D); if (T) spin.rotation.set(...Tricks.at(T.id, T.t).rot); else if (pl.state === 'ceil') spin.rotation.z = Math.PI; if (t.back) { const r = spin.rotation; r.set(r.x + t.back[0], r.y + t.back[1], r.z + t.back[2]); } if (me) turned = T ? [spin.rotation.x, spin.rotation.y, spin.rotation.z] : t.back || [0, 0, 0]; pelvis.position.y = y - MID;
      pelvis.rotation.set(t.lean * D, 0, 0); chest.rotation.set(t.bend * D, turn, 0); neck.rotation.set(0, 0, 0); head.rotation.set((t.nod - t.bend * 0.4) * D, -turn - side * 0.85, 0);
      const up = (t.lean + t.bend) * 0.45;
      for (const [A, a, o, e, sd] of [[AL, t.La, t.Lo, t.Le, 1], [AR, t.Ra, t.Ro, t.Re, -1]]) { A.u.rotation.set(-(a + up) * D, 0, o * sd * D, 'ZXY'); A.l.rotation.set(-e * D, 0, 0); let H = sd > 0 ? t.HL : t.HR; if (H) { if (typeof H === 'function') H = H(); if (H.mix !== undefined) { armU.copy(A.u.quaternion); armL.copy(A.l.quaternion); } reachFor(A, H, sd); if (H.mix !== undefined) { A.u.quaternion.copy(armU.slerp(A.u.quaternion, H.mix)); A.l.quaternion.copy(armL.slerp(A.l.quaternion, H.mix)); } } if (H && H.q) { gripQ.copy(A.u.quaternion).multiply(A.l.quaternion).invert().multiply(H.q); A.e.quaternion.identity().slerp(gripQ, H.k); A.square = true; } else if (A.square) { A.square = false; A.e.quaternion.identity(); } }
      if (mineNow && !C.act) Snug.step([AL, AR], head, [!!t.HL, !!t.HR]);
      for (const [L, h, k, o, sd] of [[LL, t.Lh, t.Lk, t.Ls, 1], [LR, t.Rh, t.Rk, t.Rs, -1]]) { L.u.rotation.set(-(h + t.lean) * D, 0, o * sd * D); L.l.rotation.set(k * D, 0, 0); L.e.rotation.set((h - k) * 0.55 * D, 0, 0); }
  }
  // Your best run, racing you: the same figure posed a second time, copied, and drawn as a see-through chequer
  const rivalM = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(0x4dbdff) }, uG: { value: 1 }, uS: { value: 0 } }, transparent: true, depthWrite: false, vertexShader: 'varying float z,s;varying vec3 k;\n#ifdef OWN\nattribute vec3 color;\n#endif\nuniform vec3 uC;void main(){k=uC;\n#ifdef OWN\nk=color;\n#endif\nvec4 m=modelViewMatrix*vec4(position,1.);z=-m.z;vec3 n=normalize(mat3(modelMatrix)*normal);s=n.y>.6?1.:abs(n.x)>.6?.66:.84;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform float uG,uS;varying float z,s;varying vec3 k;void main(){if(uS>.5){gl_FragColor=vec4(k*s*.85,1.);return;}ivec2 p=ivec2(gl_FragCoord.xy);if(z<16.&&((p.x+p.y)&1)==0)discard;gl_FragColor=vec4(k*s*mix(1.,1.25,smoothstep(10.,40.,z)),smoothstep(1.5,5.,z)*.95*uG);}' });
  const bones = []; root.traverse(o => { if (o.isGroup) bones.push([o, V3(), new THREE.Quaternion(), V3()]); });
  // As many of them as you like at once. Each has a body, a color and a stride of its own
  const unset = L => { const z = -pack.position.z / 0.05; for (const b of L) b[2] += z; return L; }; // these copies ride on your own pack, which may sit further out
  function racer() {
  const own = rivalM.clone(), rivalG = new THREE.Group(), rivals = parts.map(o => { const m = new THREE.Mesh(o.geometry, own); m.matrixAutoUpdate = false; m.renderOrder = 1; rivalG.add(m); return m; }), air = Air.more(), RV = { stride: 0, face: Math.PI, stateB: 0, lastSt: '', held: Math.random() * 0.08, beatF: Math.random() * 40, shown: null, tween: 0, kind: '', turned: [0, 0, 0], chosen: null, airHeld: 0, act: '', actB: 0, kick: 0 }; rivalG.visible = false; scene.add(rivalG);
  // One of the four rivals has a color and things of their own on. Your own best run is plain blue
  const rivalK = rivalM.clone(); rivalK.defines = { OWN: 1 }; const rivalX = [hat, facing_, pack].map(o => { const m = new THREE.Mesh(new THREE.BufferGeometry(), rivalK); m.matrixAutoUpdate = false; m.renderOrder = 1; m.visible = false; rivalG.add(m); return { o, m }; }); let rivalW = 0;
  function rivalWear(who) { rivalW = who; { const f = !!(who && who.mate); for (const m of [own, rivalK]) { m.uniforms.uS.value = f ? 1 : 0; m.transparent = !f; m.depthWrite = f; m.needsUpdate = true; } } own.uniforms.uC.value.setHex(who ? who.tint : 0x4dbdff).multiplyScalar(who ? 0.8 : 1); const w = who && Wear.clean(who.look); [['hat', 'h1', 'h2', Wear.HATS], ['face', 'f1', 'f2', Wear.FACES], ['back', 'b1', 'b2', Wear.BACKS]].forEach(([k, a, b, l], n) => put(rivalX[n].m, w ? k === 'back' ? unset(Wear.backs(w)) : Wear.boxes(w[k], w[a], w[b], l, undefined, k === 'face' ? Wear.boxes(w.hat, w.h1, w.h2) : null) : [])); }
  function rival(g, dt) {
    rivalG.visible = !!g; if (!g) { RV.on = false; return; } own.uniforms.uG.value = rivalK.uniforms.uG.value = C.ghostN || 1; if ((g.who || null) !== rivalW) rivalWear(g.who || null); if (g.back || !RV.on) { air.reset(); RV.on = true; RV.shown = RV.chosen = null; }
    // From here on it is drawn exactly as you are: the same poses at the same frame rate, and a body of its own in the air
    const keep = [Fly, stride, held, face, act, actB, stateB, lastSt, beat, beatF, shown, tween, kind, turned, chosen, airHeld, C.act], mine = () => [Fly, stride, held, face, act, actB, stateB, lastSt, beat, beatF, shown, tween, kind, turned, chosen, airHeld, C.act] = keep;
    Fly = air; ({ stride, held, face, act, actB, stateB, lastSt, beatF, shown, tween, kind, turned, chosen, airHeld } = RV); beat = beatF | 0; C.act = g.act || null; if (g.kicks !== undefined && g.kicks !== RV.kick) { if (g.kicks > RV.kick) { act = 'kick'; actB = 0; held = 1; } RV.kick = g.kicks; }
    const s = g.speed; stride += Math.min(s / (3.2 + s * 0.22) * 8, 22) * dt; held += dt; air.facing(g, face, dt); air.step(g, dt, !!C.act); rivalG.position.set(g.p.x, g.p.y, g.p.z).add(air.shift);
    const rate = C.fps * (g.trick || tween ? 1.6 : 1); if (air.touched) { held = Math.max(held, 1 / rate); airHeld = Math.max(airHeld, 1 / C.airFps); } airHeld = air.live ? airHeld + dt : 0;
    const due = air.live && (C.airFps >= 60 || airHeld >= 1 / C.airFps), full = held >= 1 / rate; let drawn = false; if (!full && !(due && chosen)) { Object.assign(RV, { stride, held, face, act, actB, stateB, lastSt, beatF, shown, tween, kind, turned, chosen, airHeld }); mine(); return; }
    const ry = root.scale.clone(), rp = root.position.clone(); for (const [o, p, q, k] of bones) { p.copy(o.position); q.copy(o.quaternion); k.copy(o.scale); } chest.position.x = head.position.x = 0;
    const look = () => { if (g.face !== undefined && !C.act) face = g.face; else if (g.hang || g.crash) face = Math.atan2(-g.wall.x, -g.wall.z); else airLook(g); }, fly = () => { const d = Math.min(airHeld, 0.25); airHeld = C.airFps >= 60 ? 0 : airHeld % (1 / C.airFps); strike(air.pose(chosen, g, d), g, true); thrown(); drawn = true; };
    if (!full) { look(); fly(); } else {
      const step = Math.min(held, 0.2), pace = paceOf() / C.fps; held = held > 0.5 ? 0 : held % (1 / rate); beatF += pace; beat = beatF | 0; if (g.state !== lastSt) { lastSt = g.state; stateB = 0; } else stateB += pace; look();
      const live = air.live; fine.on = C.fps > 20; chosen = air.carried(ease(choose(g), g), g); fine.on = false; if (!live) { air.seen(chosen, g, step); strike(chosen, g, true); drawn = true; } else if (due) fly(); actB += pace;
    }
    if (drawn) { root.position.set(0, 0, 0); root.updateMatrixWorld(true); parts.forEach((o, i) => { rivals[i].matrix.copy(o.matrixWorld); rivals[i].matrixWorldNeedsUpdate = true; }); for (const { o, m } of rivalX) if (m.visible) { m.matrix.copy(o.matrixWorld); m.matrixWorldNeedsUpdate = true; } }
    Object.assign(RV, { stride, held, face, act, actB, stateB, lastSt, beatF, shown, tween, kind, turned, chosen, airHeld }); mine(); for (const [o, p, q, k] of bones) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(k); } root.scale.copy(ry); root.position.copy(rp); root.updateMatrixWorld(true);
  }

  return rival; }
  const racers = []; function rival(L, dt) { const n = L ? L.length : 0; while (racers.length < Math.max(1, n)) racers.push(racer()); racers.forEach((f, k) => f(L && L[k] || null, dt)); }
  // ---------- somebody just like you: your own runner, as tall as a tower, crossing the sky a long way off. It walks or runs past slowly, comes out of the haze and goes back into it ----------
  const BIG = { g: null, t: -1, from: 0, way: 1, run: false, wait: 5, held: 9, step: 0 };
  function bigOne(on, dt, at, reach) {
    if (!on) { if (BIG.g) BIG.g.visible = false; BIG.wait = 5; BIG.t = -1; return; }
    if (!BIG.g) {
      BIG.g = new THREE.Group(); scene.add(BIG.g); BIG.sky = { value: new THREE.Color() }; BIG.k = { value: 0 }; BIG.K = { value: 80 }; const make = (src, own) => new THREE.ShaderMaterial({ uniforms: { uC: { value: src.color }, uF: src.userData.uF = src.userData.uF || { value: 0 }, uS: { value: own ? 0.05 : 1 }, hT: HU.hT, sky: BIG.sky, k: BIG.k, K: BIG.K }, defines: own ? { OWN: 1 } : {},
        vertexShader: '#ifdef OWN\nattribute vec3 color;\n#endif\nuniform float K;uniform vec3 uC;varying vec3 col;varying vec3 wn;' + FINV + 'void main(){col=uC;\n#ifdef OWN\ncol=color;\n#endif\n' + FINP + 'vFq/=K;wn=normalize(mat3(viewMatrix)*(mat3(modelMatrix)*normal));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: FIN + 'uniform vec3 sky;uniform float k;varying vec3 col;varying vec3 wn;float b2(vec2 a){a=floor(mod(a,2.));return mod(a.x*2.+a.y*3.,4.);}void main(){vec2 p=gl_FragCoord.xy;if((b2(p*.5)+b2(p)*4.+.5)/16.>k)discard;vec3 n=normalize(wn);float tone=n.y>.6?1.7:abs(n.x)>.6?.72:1.;vec3 c=vF>.5?fin(col,tone):col*tone;gl_FragColor=vec4(mix(c,sky,.22),1.);}' });
      BIG.L = [...parts, ...eyes, hat, facing_, pack, ...shoes.map(s => s.o)].map(o => { const m = new THREE.Mesh(o.geometry, make(o.material, o.material === hatM)); m.matrixAutoUpdate = false; m.frustumCulled = false; BIG.g.add(m); return [o, m]; });
    }
    const WIDE = 1.25; if (BIG.t < 0 || BIG.t === undefined) { BIG.wait -= dt; BIG.g.visible = false; if (BIG.wait > 0) return; BIG.t = 0; BIG.held = 9; BIG.step = 0; BIG.way = Math.random() < 0.5 ? -1 : 1; BIG.run = Math.random() < 0.4; }
    const far = Math.max(120, Math.min(reach * 0.86, 420)), K = BIG.K.value = far * 0.4, v = BIG.run ? 8 : 4, slow = BIG.run ? 0.075 : 0.1; if (!C.still) { BIG.t += dt; BIG.held += dt; } else BIG.t = 4;
    const gone = BIG.t * v * slow * K / far, total = WIDE * 2; if (gone >= total && !C.still) { BIG.t = -1; BIG.wait = 18 + Math.random() * 22; BIG.g.visible = false; return; }
    BIG.g.visible = true; if (BIG.held < 1 / C.fps && !C.still) return placeBig(far); BIG.held = BIG.held > 0.5 ? 0 : BIG.held % (1 / C.fps); BIG.yaw = at + (C.still ? 0 : BIG.way * (gone - WIDE)); BIG.k.value = C.still ? 1 : Math.min(1, Math.min(gone, total - gone) / 0.3); BIG.sky.value.copy(horizon);
    // Put in its pose the way you are in yours, slowed down: something that big takes its time
    const keep = [stride, face, act, stateB, shown, tween, kind, turned, C.act, Fly], ry = root.scale.clone(), rp = root.position.clone(); for (const [o, p, q, k] of bones) { p.copy(o.position); q.copy(o.quaternion); k.copy(o.scale); }
    chest.position.x = head.position.x = 0; C.act = null; face = BIG.yaw - BIG.way * Math.PI / 2; bigPl.speed = v; const t = runPose(C.still ? 1 : BIG.t * slow * Math.min(v / (3.2 + v * 0.22) * 8, 22), v); strike(t, bigPl, true); root.position.set(0, 0, 0); root.updateMatrixWorld(true);
    for (const [o, m] of BIG.L) { m.geometry = o.geometry; m.visible = o.visible; m.matrix.copy(o.matrixWorld); m.matrixWorldNeedsUpdate = true; }
    [stride, face, act, stateB, shown, tween, kind, turned, C.act, Fly] = keep; for (const [o, p, q, k] of bones) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(k); } root.scale.copy(ry); root.position.copy(rp); root.updateMatrixWorld(true); placeBig(far);
  }
  const bigPl = { speed: 5, state: 'run', v: { x: 0, y: 0, z: 5 }, p: { x: 0, y: 0, z: 0 }, inp: { x: 0, z: 1 }, ground: true, trick: null };
  const placeBig = far => { const c = cam.position; BIG.g.position.set(c.x - Math.sin(BIG.yaw) * far, c.y - far * 0.27, c.z - Math.cos(BIG.yaw) * far); BIG.g.scale.setScalar(BIG.K.value); };
  // The starting screen: a big hologram of your runner with moves of its own, and the wipe from one map to the next. C.title = { k, kind, wipe, first, grab, still }
  const holoS = new THREE.Scene(), holoG = new THREE.Group(), holoCam = new THREE.PerspectiveCamera(26, 1, 1, 30), holoM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float s;void main(){vec3 n=normalize(mat3(modelMatrix)*normal);s=.5+.32*n.y+.2*n.x+.12*n.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float s;void main(){gl_FragColor=vec4(vec3(clamp(s,.08,1.)),1.);}' });
  const holoP = parts.map(o => { const m = new THREE.Mesh(o.geometry, holoM); m.matrixAutoUpdate = false; m.frustumCulled = false; holoG.add(m); return m; }), holoX = [hat, facing_, pack].map(o => { const m = new THREE.Mesh(new THREE.BufferGeometry(), holoM); m.matrixAutoUpdate = false; m.frustumCulled = false; m.visible = false; holoG.add(m); return { o, m }; }); holoS.add(holoG);
  let holoT = null, snapT = null; const near1 = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, FULL = 'void main(){gl_Position=vec4(position.xy,0.,1.);}', BAY = 'float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float b8(vec2 a){return (b2(a*.25)*.25+b2(a*.5))*.25+b2(a);}float rn(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}';
  const holoQ = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, tm: { value: 0 }, calm: { value: 0 } }, vertexShader: FULL, fragmentShader: 'uniform sampler2D t;uniform float tm,calm;' + BAY + `void main(){ // see-through, one color in three steps of light, lines across it, and now and then a few slices slip
    ivec2 sz=textureSize(t,0),p=ivec2(gl_FragCoord.xy);float u=max(1.,float(sz.y)/360.),beat=floor(tm*9.),slab=floor(gl_FragCoord.y/u/9.),burst=step(.64,rn(vec2(floor(tm*1.5),3.)))*(1.-calm);
    p.x+=int(floor(burst*step(.67,rn(vec2(slab,beat)))*(rn(vec2(slab,beat+5.))-.5)*30.+.5)*u);
    #define A(x,y) texelFetch(t,clamp(p+ivec2(x,y),ivec2(0),sz-1),0)
    vec4 c=A(0,0);if(c.a<.5)discard;int e=int(ceil(u));float edge=1.-min(min(A(e,0).a,A(-e,0).a),min(A(0,e).a,A(0,-e).a)),row=floor(gl_FragCoord.y/u),lit=floor(clamp(c.r*1.15,0.,.99)*3.)/2.;
    float scan=step(1.,mod(row+floor(tm*5.*(1.-calm)),4.)),band=smoothstep(.07,0.,abs(fract(gl_FragCoord.y/float(sz.y)*1.2+tm*.14)-.5));
    gl_FragColor=vec4(mix(mix(vec3(.03,.34,.42),vec3(.16,.8,.8),lit),vec3(.72,1.,.97),max(edge*.8,band*.35)),mix(.3,.5,scan)+edge*.3+band*.1);}` }), holoFS = new THREE.Mesh(quad.geometry, holoQ); holoFS.frustumCulled = false;
  const wipeQ = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, k: { value: 0 }, kind: { value: 0 }, first: { value: 0 }, zoom: { value: 0 } }, vertexShader: FULL, fragmentShader: 'uniform sampler2D t;uniform float k,kind,first,zoom;' + BAY + `void main(){
    vec2 sz=vec2(textureSize(t,0));float u=sz.y/36.;vec2 g=floor(gl_FragCoord.xy/u),n=(g+.5)*u/sz;float r=rn(g),m; // m = when this square turns, 0 to 1
    if(kind<.5)m=r;else if(kind<1.5)m=(n.x+1.-n.y)*.5*.8+r*.2;else if(kind<2.5)m=length((n-.5)*vec2(sz.x/sz.y,1.))/(.5*length(vec2(sz.x/sz.y,1.)))*.85+r*.15;
    else if(kind<3.5)m=fract(gl_FragCoord.x/sz.x*9.)*.55+n.x*.45;else if(kind<4.5)m=(1.-n.y)*.6+rn(vec2(g.x,7.))*.4;else m=1.-(length((n-.5)*vec2(sz.x/sz.y,1.))/(.5*length(vec2(sz.x/sz.y,1.)))*.85+r*.15);
    float e=k*1.12-m;if(k>0.&&e>.06)discard;vec2 q=(gl_FragCoord.xy-.5*sz)/(1.+zoom)+.5*sz;vec3 c=first>.5?vec3(.05,.07,.17):texelFetch(t,ivec2(q),0).rgb;if(k>0.&&e>0.)c=vec3(.1,.95,.76);gl_FragColor=vec4(c,1.);}` }), wipeFS = new THREE.Mesh(quad.geometry, wipeQ); wipeFS.frustumCulled = false;
  const HO = { t: 0, k: 'run', end: 2.4, n: 0, held: 1, stride: 0, stateB: 0, beat: 0, last: '', shown: null, tween: 0, kind: '', turned: [0, 0, 0], y: 0, dir: 1, clock: 0, trick: '' }, holoPl = { speed: 14, state: 'run', v: { x: 0, y: 0, z: 14 }, inp: { x: 0, z: 1 }, ground: true, trick: null, drift: 0, getup: 0, wall: null };
  function holoWear(w) { w = Wear.clean(w); [['hat', 'h1', 'h2', Wear.HATS], ['face', 'f1', 'f2', Wear.FACES], ['back', 'b1', 'b2', Wear.BACKS]].forEach(([k, a, b, l], n) => put(holoX[n].m, k === 'back' ? unset(Wear.backs(w)) : Wear.boxes(w[k], w[a], w[b], l, undefined, k === 'face' ? Wear.boxes(w.hat, w.h1, w.h2) : null))); }
  // Running in between, and something else each time: tricks from the whole list, slides, dashes, a wall run, a grind
  const HMOVES = ['trick', 'slide', 'trick', 'dash', 'trick', 'wall', 'trick', 'slide', 'grind'];
  function holoStep(dt) {
    const h = HO, p = holoPl; h.clock += dt; if ((h.t += dt) > h.end) { h.t = 0; h.k = h.k === 'run' ? HMOVES[h.n++ % HMOVES.length] : 'run'; h.end = { run: 1.7 + Math.random() * 1.3, trick: 1.35, slide: 1.3, dash: 0.62, wall: 1.3, grind: 1.6 }[h.k]; if (h.k === 'trick') { const l = Object.keys(Tricks.MOVES).filter(k => k !== h.trick); h.trick = l[Math.random() * l.length | 0]; } h.dir = -h.dir; }
    const f = Math.min(1, h.t / h.end), k = h.k, arc = 4 * f * (1 - f); p.trick = k === 'trick' && f > 0.14 && f < 0.88 ? { id: h.trick, t: (f - 0.14) / 0.74 } : null; p.state = k === 'run' ? 'run' : k === 'trick' ? 'air' : k; p.ground = k === 'run' || k === 'slide' || k === 'grind'; p.v.y = k === 'trick' ? 9 * (1 - 2 * f) : 0; p.wall = k === 'wall' ? { x: h.dir, z: 0 } : null; p.dashAir = k === 'dash' && h.dir > 0; p.speed = p.v.z = k === 'run' ? 13 : 18;
    h.y += ((k === 'trick' ? arc * 0.5 : k === 'slide' ? 0.42 : k === 'wall' || k === 'dash' ? 0.25 : k === 'grind' ? 0.15 : 0) - h.y) * (1 - Math.exp(-14 * dt)); h.stride += Math.min(p.speed / (3.2 + p.speed * 0.22) * 8, 22) * dt; holoG.position.y = h.y; holoG.rotation.y = -0.55 + 0.5 * Math.sin(h.clock * 0.35); holoG.updateMatrixWorld();
    if ((h.held += dt) < 1 / (C.fps * (p.trick || h.tween ? 1.6 : 1))) return; h.held = 0;
    const keep = [stride, face, act, stateB, beat, shown, tween, kind, turned, C.act], ry = root.scale.clone(), rp = root.position.clone(); for (const [o, a, q, s] of bones) { a.copy(o.position); q.copy(o.quaternion); s.copy(o.scale); }
    h.stateB = p.state === h.last ? h.stateB + 1 : 0; h.last = p.state; h.beat++; stride = h.stride; face = 0; act = ''; stateB = h.stateB; beat = h.beat; shown = h.shown; tween = h.tween; kind = h.kind; turned = h.turned; C.act = null;
    strike(ease(choose(p), p), p, true); h.shown = shown; h.tween = tween; h.kind = kind; h.turned = turned; root.position.set(0, 0, 0); root.updateMatrixWorld(true); parts.forEach((o, i) => { holoP[i].matrix.copy(o.matrixWorld); holoP[i].matrixWorldNeedsUpdate = true; }); for (const { o, m } of holoX) { m.matrix.copy(o.matrixWorld); m.matrixWorldNeedsUpdate = true; }
    [stride, face, act, stateB, beat, shown, tween, kind, turned, C.act] = keep; for (const [o, a, q, s] of bones) { o.position.copy(a); o.quaternion.copy(q); o.scale.copy(s); } root.scale.copy(ry); root.position.copy(rp); root.updateMatrixWorld(true);
  }
  // On the starting screen the ground melts into the sky before it ends, so its edge never shows
  let edgeC = null, edgeB = null; function edgeOf() {
    const e = U.uEdge.value, c = World.course; if (!C.haze || !c) { e.z = -1; return; } if (edgeC !== c) { edgeC = c; const b = [1e9, 1e9, -1e9, -1e9]; for (const p of c.route) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[2]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[2]); } edgeB = b; }
    e.set((edgeB[0] + edgeB[2]) / 2 - cam.position.x, (edgeB[1] + edgeB[3]) / 2 - cam.position.z, (edgeB[2] - edgeB[0]) / 2 + 60, (edgeB[3] - edgeB[1]) / 2 + 60);
  }
  function titleDraw(dt) {
    const Q = C.title, w = target.width, h = target.height; if (!holoT) { holoT = new THREE.WebGLRenderTarget(w, h, near1); snapT = new THREE.WebGLRenderTarget(w, h, near1); } if (holoT.width !== w || holoT.height !== h) { holoT.setSize(w, h); snapT.setSize(w, h); if (Q.wipe && !Q.first) { Q.k = 1; } }
    if (Q.grab) { renderer.setRenderTarget(snapT); renderer.render(quad, flatCam); Q.grab = false; Q.zoom = 0; }
    holoStep(dt); holoCam.aspect = w / h; holoCam.position.set(0, 1.06, 6.2); holoCam.updateProjectionMatrix(); const bg = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.setRenderTarget(holoT); renderer.clear(); renderer.render(holoS, holoCam); renderer.setClearAlpha(bg); renderer.setRenderTarget(null);
    renderer.autoClear = false; if (Q.wipe) { Q.zoom = (Q.zoom || 0) + dt * 0.02; const u = wipeQ.uniforms; u.t.value = snapT.texture; u.k.value = Q.k; u.kind.value = Q.kind; u.first.value = Q.first ? 1 : 0; u.zoom.value = Q.zoom; renderer.render(wipeFS, flatCam); }
    const u = holoQ.uniforms; u.t.value = holoT.texture; u.tm.value = HO.clock; u.calm.value = Q.still ? 1 : 0; renderer.render(holoFS, flatCam); renderer.autoClear = true;
  }
  const DOWN = V3(0, -1, 0), bx = V3(), by = V3(), bz = V3(), qi = new THREE.Quaternion(), turnE = new THREE.Euler();
  // The body glides with the world on every frame, as it does in a run. Only the pose waits for its turn
  let low = 0; function tumble(pl) {
    const a = pl.rag.q[5], b = pl.rag.q[6], x = pos.x - pl.p.x, y = pos.y - pl.p.y, z = pos.z - pl.p.z, k = pl.rag.t < 0.01 ? 0 : 1, R = root.position; // pos runs a moment behind the physics, except right after the crash
    R.set((a.x + b.x) / 2 + x * k, (a.y + b.y) / 2 + y * k, (a.z + b.z) / 2 + z * k); const g = low && World.below(R.x, R.y + 0.3, R.z, 3); if (g) R.y = Math.max(R.y, Math.min(R.y + 0.9, g.h + 0.1 - low)); // a held pose does not sink into the floor
  }
  function flop(r) { // pose the same joints from the ragdoll's points
    const q = r.q, mid = (a, b) => V3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), hip = mid(q[5], q[6]);
    low = Math.min(...q.map(p => p.y)) - hip.y; root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1); spin.position.y = 0; spin.rotation.set(0, 0, 0); pelvis.position.y = 0; chest.rotation.set(0, 0, 0); head.rotation.set(0.3, 0, 0);
    by.copy(mid(q[1], q[2])).sub(hip).normalize(); bx.set(q[1].x - q[2].x, q[1].y - q[2].y, q[1].z - q[2].z); bz.crossVectors(bx, by).normalize(); bx.crossVectors(by, bz);
    turnE.setFromRotationMatrix(M.makeBasis(bx, by, bz)); const snap = v => Math.round(v / 0.436) * 0.436; pelvis.rotation.set(snap(turnE.x), snap(turnE.y), snap(turnE.z)); // held for a few frames and turned in steps, like the rest of the figure
    if (r.t > 0.1 && Math.random() < 0.3 && !C.calm) { const g = () => (Math.random() < 0.5 ? -1 : 1) * 0.09; chest.position.x = g(); head.position.x = g(); } else chest.position.x = head.position.x = 0;
    const aim = (a, b, inv) => tmp.set(q[b].x - q[a].x, q[b].y - q[a].y, q[b].z - q[a].z).normalize().applyQuaternion(inv), stiff = v => { v.set(Math.round(v.x * 2.5), Math.round(v.y * 2.5), Math.round(v.z * 2.5)); if (!v.lengthSq()) v.y = -1; return v.normalize(); };
    for (const [L, a, k, b] of [[AL, 1, 9, 3], [AR, 2, 10, 4], [LL, 5, 11, 7], [LR, 6, 12, 8]]) {
      qi.copy(pelvis.quaternion).invert(); L.u.quaternion.setFromUnitVectors(DOWN, stiff(aim(a, k, qi)));
      qi.copy(pelvis.quaternion).multiply(L.u.quaternion).invert(); L.l.quaternion.setFromUnitVectors(DOWN, stiff(aim(k, b, qi))); L.e.rotation.set(0, 0, 0);
    }
  }
  // The runner's own trail: a line of blocks let go behind them, so many a second however fast they go
  const wake = (() => {
    const N = 110, L = Array.from({ length: N }, () => ({ t: 1, x: 0, y: 0, z: 0, u: 0, v: 0, w: 0 })), m = new THREE.InstancedMesh(cube.clone(), plainFin(new THREE.MeshBasicMaterial()), N), k = new THREE.Color(), fins = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); m.geometry.setAttribute('fin', fins); let T = null, w = null, at = 0, n = 0, due = 0; m.frustumCulled = false; m.visible = false; for (let i = 0; i < N; i++) m.setColorAt(i, k); scene.add(m); const was = V3();
    // Where each trail starts. Hands and feet take turns, left and right
    const FROM = { back: [[chest, 0, 0.12, -0.17]], head: [[head, 0, 0.5, -0.12]], hands: [[AL.e, 0, -0.06, 0], [AR.e, 0, -0.06, 0]], feet: [[LL.e, 0, 0, -0.1], [LR.e, 0, 0, -0.1]], butt: [[pelvis, 0, 0.02, -0.16]] }, now = [V3(), V3()], last = [V3(), V3()]; let old = null;
    return { set(o) { w = o; T = o.trail ? Wear.TRAILS[o.trail] : null; m.visible = !!T; for (const d of L) d.t = 1; }, shift(x, y, z) { for (const d of [...L, was, ...last]) { d.x += x; d.y += y; d.z += z; } },
      step(pl, dt) {
        if (!T) return; const [, c, size, life, fall, wild, lines, from] = T, src = FROM[from] || FROM.back, show = !!C.show && !C.show.quiet, go = (show || Math.hypot(pl.v.x, pl.v.y, pl.v.z) > 8) && !pl.rag; root.updateWorldMatrix(true, true); src.forEach(([o, x, y, z], i) => { o.localToWorld(now[i].set(x, y, z)); if (old !== T || pos.distanceTo(was) > 25) last[i].copy(now[i]); }); old = T; due = go ? due + dt * 62 : 0; const many = Math.min(6, Math.floor(due)); due -= many; const fx = Math.sin(face), fz = Math.cos(face);
        for (let q = 0; q < many; q++) { const f = (q + 1) / many, d = L[at = (at + 1) % N], h = n % src.length, A = last[h], B = now[h], r = () => (Math.random() - 0.5) * wild; Object.assign(d, { t: 0, x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f + r() * 0.08, z: A.z + (B.z - A.z) * f, u: r() - (show ? fx * 3 : 0), v: r() * 0.7 + (fall > 3 ? 1.6 : 0), w: r() - (show ? fz * 3 : 0) }); { const q = Wear.puff(w, c, n, lines); m.setColorAt(at, k.setHex(q)); fins.array[at] = Wear.finOf(q); } n++; }
        was.copy(pos); src.forEach((_, i) => last[i].copy(now[i])); if (many) m.instanceColor.needsUpdate = fins.needsUpdate = true; for (let i = 0; i < N; i++) { const d = L[i]; d.t += dt / life; const s = d.t < 1 ? size * (1 - d.t) : 0; d.v -= fall * dt; d.x += d.u * dt; d.y += d.v * dt; d.z += d.w * dt; M.makeScale(s, s, s).setPosition(d.x, d.y, d.z); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true;
      } };
  })();
  // The beam over a secret place. It ignores the haze, so it can be made out from a long way off: thin and faint out there, clear once the place itself is within sight
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.7, depthWrite: false }), beam = new THREE.Group(); for (const [w, o, y] of [[7, 0, 440], [7, 0, -430]]) { const m = new THREE.Mesh(cube, beamM); m.scale.set(w, 760, w); m.position.y = y; beam.add(m); } beam.visible = false; scene.add(beam);
  const hazeM = new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0, depthWrite: false, depthTest: false }); { const g = new THREE.Mesh(cube, hazeM); g.scale.set(7, 1640, 7); g.renderOrder = 4; beam.add(g); } // and faintly through whatever stands in the way
  let beamAt = null, beamK = 0; const beacon = p => { beamAt = p; };
  function beamStep(dt) {
    const at = beam.position, same = beamAt && at.x === beamAt[0] && at.y === beamAt[1] && at.z === beamAt[2]; beamK = Math.max(0, Math.min(1, beamK + (same ? dt : -dt) * 1.4)); if (!same && beamAt && !beamK) at.set(beamAt[0], beamAt[1], beamAt[2]); beam.visible = beamK > 0; if (!beam.visible) return;
    const h = Math.hypot(at.x - cam.position.x, at.z - cam.position.z), d = Math.hypot(h, (at.y - cam.position.y) * 0.6), close = step01(C.far * 1.1, C.far * 0.45, d), clear = 0.3 + 0.7 * step01(5, 24, h); // and never a wall of light when you stand in it
    beamM.opacity = beamK * clear * (0.12 + 0.55 * close); hazeM.opacity = beamK * clear * (0.045 + 0.075 * close); beam.scale.x = beam.scale.z = (2.2 + d / 260) / 7;
  }
  // Scarf tails: the one soft thing on the figure, so speed and direction read from behind
  const scarf = (() => {
    let N = 7, wide = 0.105, grow = -0.006, tails = []; const d = V3(), MOST = 60, k = new THREE.Color();
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), plainFin(new THREE.MeshBasicMaterial()), MOST), fins = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1); m.geometry.setAttribute('fin', fins); m.frustumCulled = false; for (let i = 0; i < MOST; i++) m.setColorAt(i, k); scene.add(m);
    function shape(w) { const [, T, n, a, b, gap] = Wear.CUTS[w.cut]; N = n; wide = a; grow = b; tails = Array.from({ length: T }, (_, q) => ({ x: ((T - 1) / 2 - q) * gap, p: Array.from({ length: N }, (_, i) => V3(pos.x, pos.y + 1.3 - i * 0.1, pos.z)) })); m.count = T * N; m.visible = T > 0; for (let q = 0; q < T; q++) for (let i = 0; i < N; i++) { const c = Wear.segment(w, i, q, N); m.setColorAt(q * N + i, k.setHex(c)); fins.array[q * N + i] = Wear.finOf(c); } m.instanceColor.needsUpdate = fins.needsUpdate = true; }
    function update(dt, pl) {
      const s = pl.rag ? 0 : Math.min(1, pl.speed / 14); m.position.copy(pos); const floor = pl.rag ? Math.min(...pl.rag.q.map(p => p.y)) : pl.ground ? pos.y + 0.06 : -1e9; // moves in step with the body, and lies on the ground with it
      tails.forEach((t, n) => {
        const L = tails.length === 2 && n ? 0.085 : 0.115; neck.localToWorld(t.p[0].set(t.x, 0.02, -0.13));
        for (let i = 1; i < N; i++) {
          const p = t.p[i], q = t.p[i - 1]; p.y -= (1 - s * 0.8) * 3 * dt; p.y += Math.sin(beat * 1.9 - i * 1.1 + n * 2) * 0.05 * (0.25 + s) + Math.max(0, bob) * i * 0.16; p.x += Math.cos(beat * 1.4 - i + n) * 0.025 * s;
          d.subVectors(p, q); const l = d.length() || 1; p.copy(q).addScaledVector(d, L / l); if (p.y < floor) p.y = floor;
          if (Snug.back.length && !pl.rag && !Snug.isOff) { const r = (wide + i * grow) / 2; chest.worldToLocal(d.copy(p)); if (Snug.slip(d, r + 0.01)) { p.copy(chest.localToWorld(d)); if (p.y < floor) p.y = floor; } }
        }
        t.p.forEach((p, i) => { const w = Math.max(0.02, wide + i * grow); m.setMatrixAt(n * N + i, M.makeScale(w, Math.max(w, 0.1), Math.max(w, 0.1)).setPosition(p.x - pos.x, p.y - pos.y, p.z - pos.z)); });
      }); m.instanceMatrix.needsUpdate = true;
    }
    return { mesh: m, update, cut: shape, shift(x, y, z) { for (const t of tails) for (const p of t.p) { p.x += x; p.y += y; p.z += z; } } };
  })();
  wear(outfit);

  // ---------- speed trail (a string of cubes) + wind streaks ----------
  const TN = 40, tp = Array.from({ length: TN }, () => V3(0, 0, 0));
  const trail = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ color: 0xffffff }), TN); trail.frustumCulled = false; scene.add(trail);
  const tc = new THREE.Color(), tc2 = new THREE.Color(), WN = 60, wind = Array.from({ length: WN }, () => V3(1e9, 0, 0)), wm = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }), WN); wm.frustumCulled = false; scene.add(wm);
  let clock = 0, trailW = 0, trailT = 0; const dirV = V3(0, 0, 1), side1 = V3(), side2 = V3(), qw = new THREE.Quaternion(), FWD = V3(0, 0, 1), rel = V3(), scl = V3();
  function speedFx(pl, dt) {
    const s = Math.hypot(pl.v.x, pl.v.y, pl.v.z), go = pl.rag ? 0 : s;
    trailW += ((go > 16 ? Math.min(1, (go - 16) / 12) : 0) - trailW) * Math.min(1, 8 * dt); trailT += dt; if (trailT > 0.022) { trailT = 0; for (let i = TN - 1; i > 0; i--) tp[i].copy(tp[i - 1]); tp[0].set(pos.x, pos.y + (pl.ground ? 0.2 : 0.8), pos.z); }
    trail.visible = trailW > 0.03; if (trail.visible) { tp.forEach((p, i) => { const k = i < 2 || p.distanceTo(cam.position) < 4.5 ? 0.0001 : (0.15 + 0.12 * H.prism) * trailW * (1 - i / TN); trail.setColorAt(i, tc.copy(H.col).lerp(tc2.setHSL((((clock * 0.8 - i * 0.06) % 1) + 1) % 1, 1, 0.55), H.prism)); M.makeScale(k, k, k).setPosition(p); trail.setMatrixAt(i, M); }); trail.instanceMatrix.needsUpdate = trail.instanceColor.needsUpdate = true; }
    const f = C.fx ? Math.min(1, Math.max(0, (go - 28) / 40)) : 0; wm.visible = f > 0.02; if (!wm.visible) return; wm.material.opacity = (0.42 * f + 0.3 * H.prism) * Math.min(1, C.wow * 0.6);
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
  // Rings on the ground and in the air are built of squares, like everything else
  const flat = (r0, r1) => { const c = 0.07, at = new Set(), P = [], I = []; for (let r = r0 + c / 2; r < r1; r += c) for (let i = 0; i < 180; i++) { const a = i / 90 * Math.PI; at.add(Math.round(Math.cos(a) * r / c) + ',' + Math.round(Math.sin(a) * r / c)); } for (const k of at) { const [x, z] = k.split(',').map(Number), n = P.length / 3; P.push((x - 0.5) * c, 0, (z - 0.5) * c, (x - 0.5) * c, 0, (z + 0.5) * c, (x + 0.5) * c, 0, (z + 0.5) * c, (x + 0.5) * c, 0, (z - 0.5) * c); I.push(n, n + 1, n + 2, n, n + 2, n + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };
  const ringMat = o => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false });
  const goal = new THREE.Mesh(flat(0.8, 0.95), ringMat(0.9)), shrink = new THREE.Mesh(flat(0.93, 1), ringMat(0.9)); scene.add(goal, shrink);
  const bursts = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(flat(0.82, 1), ringMat(1)); m.userData.t = 1; m.visible = false; scene.add(m); return m; }); let bi = 0;
  const DN = 170, dust = Array.from({ length: DN }, () => ({ t: 1, x: 0, y: 0, z: 0, u: 0, v: 0, w: 0, s: 0 })); let di = 0;
  const dm = new THREE.InstancedMesh(cube, new THREE.MeshLambertMaterial({ color: 0xffffff }), DN); dm.frustumCulled = false; scene.add(dm);
  let puffLeft = 0; function puff(n, power, y = 0) { puffLeft += n * C.part; n = Math.floor(puffLeft); puffLeft -= n; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, d = dust[di++ % DN]; Object.assign(d, { t: 0, g: 5, life: 0.5, x: pos.x, y: pos.y + 0.1 + y, z: pos.z, u: Math.cos(a) * power, w: Math.sin(a) * power, v: 1 + Math.random() * 2, s: 0.14 + Math.random() * 0.16 }); } }
  // Bits of color thrown up at the finish, or rain for somebody who took too long. party(0) sweeps them away
  const PN = 200, bits = []; let paper = null, bitAt = 0;
  function party(n, colors, how) {
    if (!n) { bits.length = 0; if (paper) paper.visible = false; return; } if (!paper) { paper = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ color: 0xffffff }), PN); paper.frustumCulled = false; const c = new THREE.Color(); for (let i = 0; i < PN; i++) paper.setColorAt(i, c); scene.add(paper); } paper.visible = true; const c = new THREE.Color(), rain = how === 'rain';
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.random(), at = bitAt++ % PN; bits[at] = rain ? { x: pos.x + Math.cos(a) * r * 0.7, y: pos.y + 3.1, z: pos.z + Math.sin(a) * r * 0.7, u: 0, v: -3, w: 0, t: 0, life: 0.75, s: 0.06, tall: 3, f: pos.y } : { x: pos.x + Math.cos(a) * 0.5, y: pos.y + 0.6, z: pos.z + Math.sin(a) * 0.5, u: Math.cos(a) * (1 + r * 3.2), v: 5 + Math.random() * 5, w: Math.sin(a) * (1 + r * 3.2), t: 0, life: 1.6 + r * 1.4, s: 0.08 + Math.random() * 0.09, tall: 1, f: pos.y }; paper.setColorAt(at, c.setHex(colors[(Math.random() * colors.length) | 0])); }
    paper.instanceColor.needsUpdate = true;
  }
  function partyStep(dt) { if (!paper || !paper.visible) return; for (let i = 0; i < PN; i++) { const b = bits[i]; let k = 0; if (b && b.t < b.life) { b.t += dt; b.v -= 9 * dt; const e = Math.exp(-(b.tall > 1 ? 0 : 1.6) * dt); b.u *= e; b.w *= e; if (b.tall === 1 && b.v < -2.2) b.v = -2.2; b.x += b.u * dt; b.y += b.v * dt; b.z += b.w * dt; if (b.y < b.f + 0.05) { b.y = b.f + 0.05; b.u = b.w = 0; } k = b.s * Math.min(1, (b.life - b.t) * 4); M.makeScale(k, k * b.tall, k).setPosition(b.x, b.y, b.z); } else M.makeScale(0, 0, 0); paper.setMatrixAt(i, M); } paper.instanceMatrix.needsUpdate = true; }
  // A whole set worn together lets go of a few small blocks round the runner
  const KN = 18, crumbs = []; let kitM = null, kitWas = null;
  function kitStep(dt) {
    const show = kitOn && root.visible; if (!show) { if (kitM) kitM.visible = false; return; } if (!kitM) { kitM = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ color: 0xffffff }), KN); kitM.frustumCulled = false; const c = new THREE.Color(); for (let i = 0; i < KN; i++) kitM.setColorAt(i, c); scene.add(kitM); } kitM.visible = true; const how = kitOn.how, c = new THREE.Color();
    for (let i = 0; i < KN; i++) { let b = crumbs[i]; if (!b || kitWas !== kitOn) b = crumbs[i] = { t: 1, life: 0, k: 0 }; b.t += dt; if (b.t > b.life) { const a = Math.random() * 6.283, r = 0.45 + Math.random() * 0.5, first = !b.life; Object.assign(b, { a, r, x: pos.x + Math.cos(a) * r, z: pos.z + Math.sin(a) * r, y: pos.y + (how === 'fall' ? 1.9 + Math.random() * 0.5 : how === 'low' ? 0.08 : how === 'round' ? 0.4 + Math.random() * 1.3 : 0.3 + Math.random()), life: 0.9 + Math.random() * 1.1, k: 0.035 + Math.random() * 0.04, v: how === 'rise' ? 0.9 : how === 'fall' ? -0.95 : how === 'low' ? 0.35 : 0 }); b.t = first ? Math.random() * b.life : 0; kitM.setColorAt(i, c.setHex(kitOn.colors[i % kitOn.colors.length])); kitM.instanceColor.needsUpdate = true; }
      let x = b.x, z = b.z; b.y += b.v * dt; if (how === 'round') { const q = b.a + b.t * 1.8; x = pos.x + Math.cos(q) * b.r; z = pos.z + Math.sin(q) * b.r; } else x += Math.sin(b.t * 4 + i) * 0.05; const f = b.t / b.life, k = b.k * Math.min(1, f * 6, (1 - f) * 4), y = how === 'round' ? pos.y + (b.y0 = b.y0 && b.t > dt ? b.y0 : 0.4 + (i % 6) * 0.25) : b.y; M.makeScale(k, k, k).setPosition(x, y, z); kitM.setMatrixAt(i, M); }
    kitWas = kitOn; kitM.instanceMatrix.needsUpdate = true;
  }
  function burst(color, size, n) {
    const m = bursts[bi++ % 12]; m.visible = true; m.userData = { t: 0, size }; m.material.color.setHex(color); m.position.copy(pos); m.position.y += n ? 1 : 0.15;
    m.quaternion.setFromUnitVectors(V3(0, 1, 0), n ? V3(n.x, 0, n.z) : V3(0, 1, 0));
  }
  // Breaking a speed barrier: rings of light hang in the air ahead and you punch through them
  // The vapor cone: as you close in on the barrier, squeezed air condenses into a skirt of white round you. Breaking through tears it off:
  // it blows past you, throws out a ring, and leaves a print of you hanging there that is gone in a few frames.
  const VU = { pw: { value: 0 }, boom: { value: 0 }, tm: HU.hT }, vaporM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: VU,
    vertexShader: "varying vec2 q;varying float dz;void main(){q=uv;vec4 m=modelViewMatrix*vec4(position,1.);dz=-m.z;gl_Position=projectionMatrix*m;}",
    fragmentShader: "uniform float pw,boom,tm;varying vec2 q;varying float dz;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5);}void main(){vec2 c=vec2(floor(q.x*56.),floor(q.y*9.-tm*(16.-10.*boom)));float n=h(mod(c,97.))*.6+h(mod(vec2(floor(q.x*19.),c.y*.5),61.))*.4,back=1.-q.y;float a=smoothstep(1.-pw*.95,1.12-pw*.6,n+back*.35)*(.25+.75*back)*smoothstep(1.5,4.,dz);gl_FragColor=vec4(mix(vec3(.8,.9,1.),vec3(1.),n),a*pw*.85);}" });
  // Three nested skirts, narrow in front and flaring to a hard edge behind. Local +y = the way you fly
  const vapor = new THREE.Group(); for (const [r0, r1, l, y] of [[0.5, 3.4, 2.6, 0.2], [0.35, 2.2, 1.7, 1.5], [0.2, 1.2, 1.1, 2.6]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, l, 40, 5, true), vaporM); m.position.y = y; m.frustumCulled = false; m.renderOrder = 3; vapor.add(m); } scene.add(vapor);
  const UP = V3(0, 1, 0); let boomT = 9, boomN = 0; const boomAt = V3(), boomQ = new THREE.Quaternion(), gone = V3();
  const shock = [0, 1].map(k => { const m = new THREE.Mesh(flat(k ? 0.93 : 0.8, 1), new THREE.MeshBasicMaterial({ color: k ? 0xffffff : 0x9fe8ff, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m); return m; });
  // The print: copies of your exact pose, each falling behind a little faster than the last
  const PRINTS = 5, printM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { gone: { value: gone }, k: { value: 0 }, tint: { value: new THREE.Color(0x35c8ff) } },
    vertexShader: 'uniform vec3 gone;uniform float k;varying float n,z;void main(){n=float(gl_InstanceID)/4.;vec4 w=instanceMatrix*vec4(position,1.);w.xyz+=normalize(mat3(instanceMatrix)*normal)*(.02+.03*n+.08*k)+gone*(1.-(.16+.5*n));vec4 m=viewMatrix*w;z=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform float k;uniform vec3 tint;varying float n,z;void main(){gl_FragColor=vec4(mix(tint,tint*.55+vec3(.1,.1,.3),n),(1.-k)*(.66-.4*n)*smoothstep(1.,3.,z));}' });
  const prints = parts.map(o => { const m = new THREE.InstancedMesh(o.userData.shell, printM, PRINTS); m.frustumCulled = false; m.renderOrder = 2; m.visible = false; scene.add(m); return m; });
  function vaporOn(pl, dt) {
    boomT += dt; const b = boomT / 0.42, q = boomT / 0.4; gone.copy(pos).sub(boomAt).setY(pos.y + 0.9 - boomAt.y); for (const m of prints) m.visible = C.wow > 0 && q < 1; printM.uniforms.k.value = Math.min(1, q);
    shock.forEach((m, n) => { const t = boomT / (0.5 + n * 0.12), e = 1 - (1 - Math.min(1, t)) ** 3; m.visible = C.wow > 0 && t < 1; m.position.copy(boomAt).addScaledVector(gone, n ? 0.72 : 0.6); m.quaternion.copy(boomQ); m.scale.setScalar(0.6 + e * (7 + n * 4 + boomN * 2)); m.material.opacity = (1 - t) ** 2 * 0.9; });
    vapor.visible = C.wow > 0 && (b < 1 || H.press > 0.02); if (!vapor.visible) return;
    if (b < 1) { const e = 1 - (1 - b) ** 3; vapor.quaternion.copy(boomQ); vapor.position.copy(boomAt).addScaledVector(gone, 1 - 0.55 * e); vapor.scale.set(1.1 + e * 4.4, 0.9 - e * 0.5, 1.1 + e * 4.4); VU.pw.value = (1 - b) ** 1.4 * 1.1; VU.boom.value = 1; }
    else { const k = H.press, j = 1 + Math.sin(clock * 47) * 0.05 * k; dirV.set(pl.v.x, pl.v.y, pl.v.z).normalize(); vapor.quaternion.setFromUnitVectors(UP, dirV); vapor.position.copy(pos); vapor.position.y += 0.9; vapor.scale.set((0.55 + 0.55 * k) * j, 1.25 - 0.35 * k, (0.55 + 0.55 * k) * j); VU.pw.value = k * 0.9 * Math.min(1, 0.3 + C.wow * 0.35); VU.boom.value = 0; }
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
    const g = run.next, flat = !!g.n[1], Z = flat && g.zones.reduce((a, z) => { const d = Math.hypot((z[0] + z[2]) / 2 - pos.x, (z[1] + z[3]) / 2 - pos.z); return !a || d < a[0] ? [d, z] : a; }, null)[1], w = flat ? Z[2] - Z[0] : g.side * 2, y0 = g.p[1] - 4, h = flat ? Z[3] - Z[1] : g.tall ? g.up + 4 : g.up + 3; veilM.uniforms.size.value.set(w, h); veilM.uniforms.tall.value = g.tall && !flat ? 1 : 0; veilM.uniforms.tint.value.setHex(run.miss > 0 ? 0xff5a4a : g.kind === 'finish' ? 0xffffff : g.tall ? 0x6fe0ff : 0xffd23f); veilM.uniforms.a.value = flat ? 0.45 : 1;
    veil.rotation.set(flat ? -Math.PI / 2 : 0, flat ? 0 : Math.atan2(g.n[0], g.n[2]), 0); flat ? veil.position.set((Z[0] + Z[2]) / 2, g.p[1], (Z[1] + Z[3]) / 2) : veil.position.set(g.p[0], y0 + h / 2, g.p[2]); veil.scale.set(w, h, 1);
    let n = 0; const L = run.c.lights, from = run.gates[run.at].route - 2, to = (run.gates[run.at + 2] || run.next).route, beatL = Math.floor(clock * 12) / 12; lq.setFromAxisAngle(LUP, beatL * 2.4);
    for (let k = 0; k < L.length && n < LN; k++) { const q = L[k]; if (q.route < from || run.got.has(k)) continue; if (q.route > to) break; const near = Math.hypot(q.x - pos.x, q.y - pos.y, q.z - pos.z); if (near > 260) continue; const s = 1 + 0.18 * Math.sin(beatL * 6 - k * 0.7) + Math.max(0, near - 60) * 0.006; M.compose(lp.set(q.x, q.y, q.z), lq, ls.set(s * 0.8, s * 1.15, s * 0.8)); lights.setMatrixAt(n, M); lights.setColorAt(n++, k & 1 ? warm : cool); }
    lights.count = n; lights.instanceMatrix.needsUpdate = true; if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
  }
  // ---------- hoop cue: only for the hoop you are heading for. A still line of beads along the way it will send you, ending in one arrowhead.
  // Nothing scrolls, nothing turns to face you, and the side you are on is settled once, so it never swings about as you fly in ----------
  const AN = 72, arrows = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), AN); arrows.frustumCulled = false; scene.add(arrows); let HOT = PAL.hoops.map(c => new THREE.Color(c)); const WHITE = new THREE.Color(0xffffff);
  const heads = new THREE.InstancedMesh(join([[1.7, 0], [1.1, 0.45], [0.5, 0.9]].map(([w, z]) => cut(w, w, 0.47).translate(0, 0, z))), arrows.material, 4); heads.frustumCulled = false; scene.add(heads);
  const cue = { h: null, sg: 1, k: 0, want: null, wsg: 1, reach: 60 }, aP = V3(), aD = V3(), aX = V3(), aY = V3(); let nearT = 0, near = [];
  const sideOf = h => (h.x - pos.x) * h.d[0] + (h.y - pos.y - 0.9) * h.d[1] + (h.z - pos.z) * h.d[2], atSpot = p => p && near.find(h => Math.abs(h.x - p[0]) + Math.abs(h.y - p[1]) + Math.abs(h.z - p[2]) < 0.1);
  function pickCue(pl) {
    near = World.vols(pos.x, pos.y, pos.z).filter(h => h.type === 'hoop' && h.tier); const v = pl.v, s = Math.hypot(v.x, v.y, v.z); cue.reach = Math.min(110, 50 + s * 0.8);
    // On a string, the next hoop along is always the one
    const just = pl.hoopT > 0 && near.find(h => h.id === pl.hoopId), on = just && atSpot(pl.hoopSg > 0 ? just.next : just.prev); if (on) { cue.want = on; cue.wsg = pl.hoopSg; return; }
    if (s > 8) aD.set(v.x / s, v.y / s, v.z / s); else { const c = Math.cos(C.pitch); aD.set(-Math.sin(C.yaw) * c, -Math.sin(C.pitch), -Math.cos(C.yaw) * c); }
    let best = null, low = 1e9; for (const h of near) {
      if (just && h.id === just.id) continue; const x = h.x - pos.x, y = h.y - pos.y - 0.9, z = h.z - pos.z, d = Math.hypot(x, y, z), kept = h === cue.want, a = (x * aD.x + y * aD.y + z * aD.z) / (d || 1); if (d > cue.reach * (kept ? 1.15 : 1) || a < (kept ? 0.25 : 0.7)) continue;
      const w = d * (2 - a) * (kept ? 0.55 : 1); if (w < low) { low = w; best = h; }
    }
    if (!best) { cue.want = null; return; } const q = sideOf(best); if (best !== cue.want) cue.wsg = (Math.abs(q) > 1.5 ? q : aD.x * best.d[0] + aD.y * best.d[1] + aD.z * best.d[2]) < 0 ? -1 : 1; else if (q * cue.wsg < -6) cue.wsg = -cue.wsg; cue.want = best;
  }
  function guide(pl, dt) {
    if ((nearT -= dt) <= 0) { nearT = 0.1; if (C.aim) pickCue(pl); else cue.want = null; }
    // The old line shrinks away before a new one grows. Along a string it simply carries on
    if (cue.h !== cue.want || cue.sg !== cue.wsg) { if (!cue.h || cue.k <= 0 || (cue.want && cue.h.str && cue.h.str === cue.want.str && cue.sg === cue.wsg)) { cue.h = cue.want; cue.sg = cue.wsg; } else cue.k = Math.max(0, cue.k - dt * 7); } else if (cue.h) cue.k = Math.min(1, cue.k + dt * 3.5);
    let n = 0, m = 0; const tipOf = (x, y, z, size, col) => { if (m > 3) return; aP.set(x, y, z); const d = aP.distanceTo(cam.position), k = size * Math.max(1, d / 45) * Math.min(1, Math.max(0, (d - 4) / 6)); if (k < 0.02) return; aD.normalize(); aX.set(aD.z, 0, -aD.x); if (aX.lengthSq() < 0.01) aX.set(1, 0, 0); aX.normalize(); aY.crossVectors(aD, aX); M.makeBasis(aX, aY, aD).scale(scl.set(k, k, k)).setPosition(aP); heads.setMatrixAt(m, M); heads.setColorAt(m++, tc.copy(col).lerp(WHITE, 0.3)); };
    const bead = (x, y, z, size, col, w) => { if (n >= AN) return; const d = Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z), k = size * Math.max(1, d / 45) * Math.min(1, Math.max(0, (d - 4) / 6)); if (k < 0.02) return; M.makeScale(k, k, k).setPosition(x, y, z); arrows.setMatrixAt(n, M); arrows.setColorAt(n++, tc.copy(col).lerp(WHITE, w)); };
    let h = cue.h; if (h && cue.k > 0) {
      const sg = cue.sg, K = cue.k * step01(cue.reach * 1.1, cue.reach * 0.75, Math.hypot(h.x - pos.x, h.y - pos.y - 0.9, h.z - pos.z)), glow = clock * 0.9 % 1.5; // one soft gleam runs along the line now and then, so the direction reads without anything moving
      for (let l = 0; h && l < 3; l++) {
        const c = HOT[h.tier - 1], to = sg > 0 ? h.next : h.prev, size = K * (0.85 - l * 0.17), lit = t => 0.25 + 0.6 * Math.max(0, 1 - Math.abs(l + t - glow * 2) * 4);
        if (to) {
          const X = to[0] - h.x, Y = to[1] - h.y, Z = to[2] - h.z, L = Math.hypot(X, Y, Z), N = Math.max(2, Math.round(L / 3.6)); for (let q = 1; q < N; q++) { const t = q / N; if (!l && q === N - 1) { aD.set(X, Y, Z); tipOf(h.x + X * t, h.y + Y * t, h.z + Z * t, K * 1.35, c); } else bead(h.x + X * t, h.y + Y * t, h.z + Z * t, size, c, lit(t)); }
          h = atSpot(to);
        } else { // the throw itself: straight out, then the start of the fall
          if (!l) { const [x, y, z] = h.d, s = 34 + h.tier * 13, T = 0.4 + h.tier * 0.1, hold = [0.18, 0.28, 0.4][h.tier - 1], N = 5 + h.tier * 2; for (let q = 1; q <= N; q++) { const u = q / N * T, g = Math.max(0, u - hold), r = s * u * sg, px = h.x + x * r, py = h.y + y * r - 13 * g * g, pz = h.z + z * r; if (q === N) { aD.set(x * sg * s, y * sg * s - 26 * g, z * sg * s); tipOf(px, py, pz, K * 1.35, c); } else bead(px, py, pz, size, c, lit(q / N)); } }
          h = null;
        }
      }
    }
    arrows.count = n; arrows.visible = n > 0; heads.count = m; heads.visible = m > 0; if (n) arrows.instanceMatrix.needsUpdate = arrows.instanceColor.needsUpdate = true; if (m) heads.instanceMatrix.needsUpdate = heads.instanceColor.needsUpdate = true;
  }
  function effects(pl, dt) {
    wake.step(pl, dt); beamStep(dt);
    const f = pl.dashFrac, on = f >= 0 && !pl.dashAir; goal.visible = shrink.visible = on;
    if (on) {
      const hot = pl.inWindow, mid = (TUNE.winStart + TUNE.winEnd) / 2, k = Math.max(0.3, 0.95 + (mid - f) * 3.4);
      goal.position.set(pos.x, pos.y + 0.14, pos.z); shrink.position.copy(goal.position); shrink.scale.setScalar(k);
      for (const m of [goal, shrink]) { m.material.color.setHex(hot ? PAL.yellow : 0xffffff); m.material.opacity = f > pl.win[1] ? 0.25 : 0.95; } goal.scale.setScalar(hot ? 1.15 : 1);
    }
    for (const m of bursts) if (m.visible || m.userData.t < 0) { m.visible = m.userData.t >= 0; const u = m.userData; u.t += dt / 0.45; if (u.t < 0) continue; if (u.t >= 1) { m.visible = false; continue; } m.scale.setScalar(0.5 + u.size * (1 - (1 - u.t) ** 3)); m.material.opacity = 1 - u.t; }
    if (pl.state === 'slide' && pl.speed > 6 && Math.random() < dt * 40) puff(1, 1.2);
    partyStep(dt); kitStep(dt); dust.forEach((d, i) => { d.t += dt / (d.life || 0.5); const k = d.t < 1 ? d.s * (1 - d.t) : 0; d.x += d.u * dt; d.y += d.v * dt; d.z += d.w * dt; d.v -= (d.g ?? 5) * dt; if (d.g === 0) { const e = Math.exp(-2.6 * dt); d.u *= e; d.v *= e; d.w *= e; } M.makeScale(k, k, k).setPosition(d.x, d.y, d.z); dm.setMatrixAt(i, M); }); dm.instanceMatrix.needsUpdate = true;
  }

  // ---------- camera ----------
  // Trails behind on a soft spring, widens with speed, never passes through geometry.
  function look(dx, dy) { C.yaw -= dx; C.pitch = Math.max(-0.95, Math.min(1.25, C.pitch + dy)); if (dx || dy) C.idle = 0; }
  const bv = new THREE.Vector3(), bq = new THREE.Quaternion();
  // The way a run went, drawn over everything. For watching a replay from above
  let way = null; function wayLine(pts, hue) { // hue(n) gives the color of point n, from 0 slow to 1 fast. Without it the line is pink
    if (way) { scene.remove(way); way.children.forEach(o => { o.geometry.dispose(); o.material.dispose(); }); way = null; } if (!pts) return; way = new THREE.Group(); const g = new THREE.BufferGeometry().setFromPoints(pts.map(p => V3(p[0], p[1] + 0.6, p[2])));
    if (hue) { const a = new Float32Array(pts.length * 3), c = new THREE.Color(); pts.forEach((_, n) => { c.setHSL(0.62 - 0.62 * hue(n), 1, 0.56).toArray(a, n * 3); }); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    const o = { color: hue ? 0xffffff : 0xff4d8d, vertexColors: !!hue, depthTest: false, fog: false, transparent: true }; way.add(new THREE.Line(g, new THREE.LineBasicMaterial(o)), new THREE.Points(g.clone(), new THREE.PointsMaterial({ ...o, size: 3, sizeAttenuation: false }))); way.children.forEach(m => { m.frustumCulled = false; m.renderOrder = 9; }); scene.add(way);
  }
  // Dots for finding things from far off: the checkpoints, and the runner. Same size on the screen however far away they are
  const dotsM = (c, s) => { const m = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: c, size: s, sizeAttenuation: false, depthTest: false, fog: false, transparent: true })); m.frustumCulled = false; m.renderOrder = 10; m.visible = false; scene.add(m); return m; }, gateDots = dotsM(0xffd23f, 7), meEdge = dotsM(0x161c3a, 11), meDot = dotsM(0xffffff, 7);
  for (const m of [meEdge, meDot]) m.geometry.setFromPoints([V3()]); function dots(list) { gateDots.geometry.dispose(); gateDots.geometry = new THREE.BufferGeometry().setFromPoints((list || []).map(p => V3(p[0], p[1], p[2]))); }
  function dotsShow(on, me) { const d = Math.hypot(cam.position.x - pos.x, cam.position.y - pos.y, cam.position.z - pos.z); gateDots.visible = !!on; for (const m of [meEdge, meDot]) { m.visible = !!me && d > 25; m.position.set(pos.x, pos.y + 1, pos.z); } }
  // Which part of it to draw. at = the point the runner has reached: all of it, only what is ahead, only what is behind, or none
  function wayAt(at, mode) { if (!way) return; const n = way.children[0].geometry.attributes.position.count, k = Math.max(0, Math.min(n, Math.round(at))); way.visible = mode !== 'off'; for (const o of way.children) o.geometry.setDrawRange(mode === 'ahead' ? k : 0, mode === 'ahead' ? n - k : mode === 'behind' ? k : n); }
  // Menu pages that show something off park the camera themselves: { yaw, pitch, dist, x, y, z (from the runner), side (how far right of center it sits) }
  let aside = false; const cineM = new THREE.Matrix4(), cineQ = new THREE.Quaternion();
  const R0 = s => s.dist || 0; function parked(s) {
    const cp = Math.cos(s.pitch), dx = Math.sin(s.yaw) * cp, dy = Math.sin(s.pitch), dz = Math.cos(s.yaw) * cp, x = s.abs ? s.abs[0] : pos.x + (s.x || 0), y = s.abs ? s.abs[1] : pos.y + (s.y || 0), z = s.abs ? s.abs[2] : pos.z + (s.z || 0); reachTo(C.wide ? Math.min(40, Math.max(0.4, R0(s) * 0.02)) : 0.2, C.wide ? C.wide * 1.5 : 1500); let R = s.dist; if (s.solid) { const h = World.ray(x, y, z, dx, dy, dz, R + 0.3, true); if (h) R = Math.max(1.2, h.t - 0.3); } if (s.slow) R = s.slow = R < s.slow ? R + (s.slow - R) * 0.8 : s.slow + (R - s.slow) * 0.06;
    { const b = C.blend; if (b && !b.p) { b.p = C.off ? C.off.clone() : cam.position.clone().sub(pos); b.q = cam.quaternion.clone(); b.fov = cam.fov; } } cam.position.set(x + dx * R, y + dy * R, z + dz * R); cam.rotation.set(-s.pitch, s.yaw, 0, 'YXZ'); cam.fov = C.fov = s.fov || 50;
    if (C.blend) { const b = C.blend, k = Math.min(1, b.t / b.T), e = k * k * k * (k * (k * 6 - 15) + 10); if (k >= 1) C.blend = null; else { bv.copy(cam.position).sub(pos); cam.position.copy(b.p).lerp(bv, e).add(pos); bq.copy(cam.quaternion); cam.quaternion.copy(b.q).slerp(bq, e); cam.fov = C.fov = b.fov + (cam.fov - b.fov) * e; } } // glide over from wherever the view was
    const W = target.width, Hh = target.height; cam.setViewOffset(W, Hh, -Math.round(W * (s.side || 0)), Math.round(Hh * (s.low || 0)), W, Hh); aside = true; C.f.copy(pos); C.f.y += 1.6; C.was = null; root.visible = s.runner !== false;
    sky.position.copy(cam.position); skyAt(cam.position.y); skyDrift(1); sun.target.position.copy(pos); sun.position.copy(pos).addScaledVector(SUN, 160);
  }
  // In rooms: the camera starts from a spot that is free, and not just its middle but its corners keep clear of everything, whichever way it points. C.block = what the place has that only looks solid
  const eye = V3(), nudge = V3(), far1 = (x, y, z, dx, dy, dz, max) => { const h = World.ray(x, y, z, dx, dy, dz, max, true); let t = h ? h.t : max; if (C.block) t = Math.min(t, C.block(x, y, z, dx, dy, dz, t)); return t; };
  function indoors(p, dx, dy, dz, want) {
    const y0 = p.y + 0.9; eye.y = y0 + Math.min(Math.max(0.1, eye.y - C.dip - y0), Math.max(0.05, far1(p.x, y0, p.z, 0, 1, 0, 3.2) - 0.32)); const ax = eye.x - p.x, az = eye.z - p.z, l = Math.hypot(ax, az); if (l > 0.01) { const t = Math.min(l, Math.max(0, far1(p.x, eye.y, p.z, ax / l, 0, az / l, l + 0.35) - 0.35)); eye.x = p.x + ax / l * t; eye.z = p.z + az / l * t; }
    const rx = Math.cos(C.yaw), rz = -Math.sin(C.yaw), ux = -Math.sin(C.yaw) * dy, uy = Math.cos(C.pitch), uz = -Math.cos(C.yaw) * dy; let room = far1(eye.x, eye.y, eye.z, dx, dy, dz, want + 0.35) - 0.35;
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { nudge.set(rx * a * 0.3 + ux * b * 0.22, uy * b * 0.22, rz * a * 0.3 + uz * b * 0.22); const n = nudge.length(); nudge.multiplyScalar(1 / n); const k = Math.max(0, Math.min(n, far1(eye.x, eye.y, eye.z, nudge.x, nudge.y, nudge.z, n + 0.03) - 0.03)); room = Math.min(room, far1(eye.x + nudge.x * k, eye.y + nudge.y * k, eye.z + nudge.z * k, dx, dy, dz, room + 0.12) - 0.12); }
    return Math.max(0.05, room);
  }
  function camera(pl, dt) {
    if (C.show) return parked(C.show); if (aside) { aside = false; cam.clearViewOffset(); cam.fov = 0; reachTo(0.2, 1500); } const tight = !!World.course && !!World.course.def.hall; reachTo(tight ? 0.1 : 0.2, 1500);
    const p = pos, s = pl.speed, sp = Math.hypot(s, pl.v.y), fast = sp > 12 && !pl.rag ? 1 - Math.exp(-(sp - 12) / 34) : 0, e = r => 1 - Math.exp(-r * dt);
    C.idle += dt; // the view is yours: nothing here turns it except a string of hoops
    if (pl.ride > 0 && C.idle > 0.2) { if (s > 5) C.yaw += Math.max(-2.6 * dt, Math.min(2.6 * dt, angDelta(Math.atan2(-pl.v.x, -pl.v.z), C.yaw) * e(5))); C.pitch += (0.2 - Math.atan2(pl.v.y, s) * 0.6 - C.pitch) * e(4); } // on a string of hoops, look where it's taking you
    if (C.f.distanceTo(p) > 40) { C.f.copy(p).setY(p.y + 1.5); C.was = null; }
    const was = C.was || (C.was = V3().copy(p)), chase = (k, r, up) => { const q = Math.exp(-r * dt), v = dt > 0 ? (p[k] - was[k]) / dt : 0; C.f[k] = p[k] + up + (C.f[k] - was[k] - up) * q - v / r * (1 - q); }; chase('x', 17 + s * 0.6, 0); chase('z', 17 + s * 0.6, 0); // stiffer when fast, so the runner never escapes the frame
    C.dip += (0 - C.dip) * e(9); chase('y', pl.ground ? 12 : 9, 1.6); was.copy(p);
    C.f.y = Math.max(p.y + 0.6, Math.min(p.y + 3, C.f.y));
    C.dist += (6.4 + fast * 4.4 - (C.fx ? H.prism * Math.min(1, C.wow) * 4.6 : 0) - C.dist) * e(3);
    const cp = Math.cos(C.pitch), dx = Math.sin(C.yaw) * cp, dy = Math.sin(C.pitch), dz = Math.cos(C.yaw) * cp;
    C.near += (C.zoom - C.near) * e(12); const want = C.dist * C.near; // the player's own zoom, on top of what speed does
    let room = want; eye.copy(C.f); if (tight) room = indoors(p, dx, dy, dz, want); else { const hit = World.ray(C.f.x, C.f.y, C.f.z, dx, dy, dz, want + 0.4, true); if (hit) room = Math.max(0.3, hit.t - 0.4); }
    C.room = room < C.room ? C.room + (room - C.room) * e(40) : C.room + (room - C.room) * e(5);
    if (!dt) C.room = room; let R = Math.min(C.room, room + (tight ? 0 : 0.25)), lift = 0; // behind a loading screen it goes straight to where it belongs
    { const u = pl.rail && pl.rail.under > 0.2 ? 1 : 0; C.slung = (C.slung || 0) + (u - (C.slung || 0)) * e(8); if (C.slung < 0.005) C.slung = 0; } // hanging under a rail: the camera comes down with you, or the rail would be in the way
    const duck = Math.max(0, dy) * C.slung;
    // Never inside something that is only there for the looks, such as a stool or a lamp: then a bit closer. Not at speed, when it is gone again before you see it. C.fill = { def: the place, f: is this spot inside something }
    { const own = C.fill && World.course && World.course.def === C.fill.def ? C.fill.f : null, f = own || (World.course && !tight && sp < 16 ? World.inside : null), r = tight ? 0.15 : 0.3, top = tight ? 0 : C.dip; if (f) { let q = R; while (q > 0.3 && f(eye.x + dx * q, eye.y + dy * q - top - duck * q - C.slung * 0.9, eye.z + dz * q, r)) q -= 0.12; if (q < R && q > 0.3) R = C.room = q; else if (q < R && tight) { const in2 = u => f(eye.x + dx * R, eye.y + dy * R + u, eye.z + dz * R, r); let u = 0.1; while (u < 1.5 && in2(u)) u += 0.1; if (u < 1.5) lift = u; } } } // no room behind you at all: over the top
    C.lift = Math.max(lift, (C.lift || 0) * (1 - e(8))); if (C.lift < 0.01) C.lift = 0;
    cam.position.set(eye.x + dx * R, eye.y + dy * R - (tight ? 0 : C.dip) - duck * R - C.slung * 0.9 + C.lift, eye.z + dz * R);
    let roll = 0; if (C.fx && pl.wallRun > 0 && pl.wall) roll = (pl.wall.x * Math.cos(C.yaw) - pl.wall.z * Math.sin(C.yaw)) * -0.11;
    if (C.shake > 0 && C.jolt < C.shake) C.jolt = C.shake; C.jolt = Math.min(C.jolt, 40) * (C.jolts < 1 ? C.jolts : 1); C.roll += (roll - C.roll) * e(7); if (C.jolt > 0.01) { C.jolt *= Math.exp(-11 * dt); if (C.fx) { const j = C.jolt * 0.22 * Math.min(1, C.wow); cam.position.x += Math.sin(clock * 83) * j; cam.position.y += Math.sin(clock * 97) * j; } } C.kick *= Math.exp(-4 * dt);
    cam.rotation.set(-C.pitch * (1 - C.slung * (C.pitch > 0 ? 1 : 0)), C.yaw, C.roll + (C.over || 0), 'YXZ');
    const wild = H.prism * C.wow, fov = Math.min(140, C.base + (C.fx ? fast * 26 + C.kick + wild * 20 - H.press * 9 * Math.min(1, C.wow) : 0)); C.fov += (fov - C.fov) * e(8);
    if (Math.abs(cam.fov - C.fov) > 0.01) { cam.fov = C.fov; cam.updateProjectionMatrix(); }
    if (C.cine) { const s = C.cine; cam.position.lerp(s.p, s.k); cineM.lookAt(s.p, s.a, UP); cam.quaternion.slerp(cineQ.setFromRotationMatrix(cineM), s.k); cam.fov = C.fov + (s.fov - C.fov) * s.k; cam.updateProjectionMatrix(); } // the machine in the Casino borrows the view
    (C.off = C.off || V3()).copy(cam.position).sub(pos); root.visible = R > 1.3 || !!C.cine; scarf.mesh.visible = root.visible && scarf.mesh.count > 0;
    sky.position.copy(cam.position); skyAt(cam.position.y); skyDrift(dt); giants(pl, dt);
    const g = 160 / 2048 * 8, sx = Math.round(p.x / g) * g, sy = Math.round(p.y / g) * g, sz = Math.round(p.z / g) * g;
    sun.target.position.set(sx, sy, sz); sun.position.copy(sun.target.position).addScaledVector(SUN, 160);
  }

  function event(e, d, pl) {
    if (e === 'perfect') { burst(PAL.yellow, 4.5, d === 'wall' ? pl.wall : null); puff(12, 5); C.kick = 13; held = 1; }
    else if (e === 'grind') { puff(8, 4); C.kick = 5; held = 1; } else if (e === 'trick') held = 1; else if (e === 'trickDone') burst(0xffffff, 1.6); else if (e === 'ceil') { puff(8, 4, 1.8); C.kick = 6; held = 1; }
    else if (e === 'drifting') burst(d > 1 ? PAL.yellow : 0xffffff, 1.4 + d); else if (e === 'drift') { burst(PAL.yellow, 3 + d * 2); puff(14, 6); C.kick = 6 + d * 7; }
    else if (e === 'drop') { puff(5, 3, 1.6); held = 1; }
    else if (e === 'dash') { burst(0xffffff, 2.2); C.kick = 6; puff(5, 3); held = 1; }
    else if (e === 'land') { bobV = Math.min(3.6, 0.8 + d * 0.09); C.dip = C.fx ? Math.min(0.5, d * 0.016) : 0; if (C.fx && d > 9 && outfit.shoe !== 'none') burst(outfit.g1 & 0xffffff, Math.min(3, 0.9 + d * 0.04)); puff(Math.min(10, d / 2.5 | 0), 2.5); if (d > 9) play('land'); }
    else if (e === 'airjump') { burst(0xffffff, 1.8); held = 1; } else if (e === 'walljump') { burst(PAL.coral, 2, pl.wall); play('kick'); }
    else if (e === 'jump' || e === 'miss' || e === 'slide' || e === 'mantle') held = 1;
    else if (e === 'hoop') { for (let n = 0; n < d; n++) burst(PAL.hoops[d - 1], 4 + n * 3 + d); puff(d * 8, 4 + d * 3); C.kick = 8 + d * 6; held = 1; } else if (e === 'light') puff(3, 4, 0.8); else if (e === 'boost' || e === 'thread') { puff(10, 6); C.kick = 7; }
    else if (e === 'toy') { burst(World.TOYS[d].col, d === 'rocket' ? 26 : d === 'ice' ? 4 : 14); if (d !== 'ice' && d !== 'charge') { C.kick = d === 'rocket' || d === 'over' ? 18 : 10; held = 1; } if (d === 'rocket' || d === 'toss') puff(24, 14); }
    else if (e === 'pad') { burst(PAL.yellow, 3); C.kick = 8; held = 1; } else if (e === 'launch') { burst(PAL.yellow, 16); puff(24, 14); C.kick = 16; held = 1; }
    else if (e === 'impact') { burst(0xffffff, 3, pl.wall); puff(10, 5, 1); C.kick = -8; held = 1; }
    else if (e === 'crash') { puff(26, 7, 1); held = 1; } else if (e === 'grab' || e === 'getup') { puff(4, 1.5, e === 'grab' ? 1.6 : 0); held = 1; }
  }
  // The way through a door that leads somewhere else: the world is drawn once more from where you would come out, and that picture fills the opening
  let peerT = null, peerM = null; const peerV = V3(), peerF = new THREE.Frustum(), peerP = new THREE.Matrix4(), peerB = new THREE.Box3();
  function peer(pl) {
    const all = World.course && World.course.doors; if (peerM) peerM.visible = false; if (!all || C.wide) return; let best = null, bd = 170; for (const w of all) { if (w.type !== 'door' || Math.hypot(...w.off) < 1) continue; const x = (w.lo[0] + w.hi[0]) / 2 - cam.position.x, y = (w.lo[1] + w.hi[1]) / 2 - cam.position.y, z = (w.lo[2] + w.hi[2]) / 2 - cam.position.z; if (x * w.F[0] + z * w.F[1] < -1) continue; const d = Math.hypot(x, y, z); if (d < bd) { bd = d; best = w; } } if (!best) return;
    if (!peerM) { peerT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); peerM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { t: { value: peerT.texture }, s: { value: new THREE.Vector2() } }, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;uniform vec2 s;void main(){gl_FragColor=vec4(texture2D(t,gl_FragCoord.xy/s).rgb,1.);}' })); peerM.frustumCulled = false; scene.add(peerM); }
    const w = best, X = Math.abs(w.F[0]) > 0.5, cx = (w.lo[0] + w.hi[0]) / 2, cz = (w.lo[2] + w.hi[2]) / 2, wide = X ? w.hi[2] - w.lo[2] : w.hi[0] - w.lo[0], h0 = w.lo[1] + 1.5, h1 = w.hi[1] + 1; peerB.min.set(w.lo[0], w.lo[1], w.lo[2]); peerB.max.set(w.hi[0], w.hi[1], w.hi[2]); cam.updateMatrixWorld(); if (!peerF.setFromProjectionMatrix(peerP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsBox(peerB)) return;
    peerM.position.set(cx - w.F[0] * 0.6, (h0 + h1) / 2, cz - w.F[1] * 0.6); peerM.scale.set(wide, h1 - h0, 1); peerM.rotation.y = Math.atan2(-w.F[0], -w.F[1]); if (peerT.width !== target.width || peerT.height !== target.height) peerT.setSize(target.width, target.height); peerM.material.uniforms.s.value.set(target.width, target.height);
    const near = cam.near, seen = root.visible, sh = renderer.shadowMap.autoUpdate, reach = Math.max(near, bd - 9); peerV.copy(cam.position); cam.position.set(peerV.x + w.off[0], peerV.y + w.off[1], peerV.z + w.off[2]); cam.near = reach > 6 ? reach * 0.5 : near; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position); root.visible = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(peerT); renderer.render(scene, cam);
    cam.position.copy(peerV); cam.near = near; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position); root.visible = seen; renderer.shadowMap.autoUpdate = sh; peerM.visible = true;
  }
  let sparkT = 0; function sparks(pl, dt) { if ((sparkT -= dt) > 0) return; const g = pl.state === 'grind', d = pl.state === 'slide' && pl.drift > 15; if (!g && !d) return; sparkT = 0.035; puff(g ? 1 : pl.drift > TUNE.driftFull ? 4 : pl.drift > TUNE.driftFrom ? 2 : 1, g ? 2.5 : 4); }
  function frame(pl, x, y, z, dt, real = dt) { // real = how long the frame took, whatever the game's own clock is doing
    const began = performance.now(); clock += dt; pos.set(x, y, z); if (movers.length) moveAll(); if (toys.length) moveToys(pl); rush(pl, dt); stream(pl, Math.max(0.8, Math.min(3.5, best * 260))); adapt(real); busyArm = C.hands && !pl.rag ? C.hands : null; mineNow = true; animate(pl, dt); busyArm = null; mineNow = false; rival(C.rival, dt); speedFx(pl, dt); guide(pl, dt); vaporOn(pl, dt); beltT.value = clock % 1000; pathM.uniforms.t.value = clock % 1000; if (glows) glows.visible = C.eff.path; aura(); effects(pl, dt); sparks(pl, dt); landing(pl); sky2(clock); weather(clock); if (C.pix !== pixNow) resize();
    sheetStep(); PU.lineK.value = C.line; PU.dithK.value = C.dith; PU.cols.value = C.cols; if (sun.castShadow !== (C.shade && thrift < 2)) sun.castShadow = C.shade && thrift < 2; if (C.tint !== tinted) { tinted = C.tint; PU.cbOn.value = tinted ? 1 : 0; if (tinted) PU.cb.value.set(...tinted); } camera(pl, dt); edgeOf(); if (C.title) { PU.heat.value = PU.prism.value = 0; PU.wave.value.y = 0; } renderer.info.reset(); peer(pl); renderer.setRenderTarget(target); renderer.render(scene, cam); if (peerM) peerM.visible = false; renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = false; renderer.render(quad, flatCam); if (C.title) titleDraw(real); renderer.shadowMap.autoUpdate = true; work += ((performance.now() - began) / 1000 - work) * 0.05;
  }
  // Draw every effect once, out of sight, so the graphics card has them ready. Otherwise each one stalls the game the first time it shows, right when you're fastest
  function prime() {
    const hid = []; scene.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true; } }); for (const m of [trail, wm, lights, arrows, heads]) { m.setMatrixAt(0, M.makeScale(0.0001, 0.0001, 0.0001)); m.setColorAt(0, tc.setHex(0xffffff)); } const n = [lights.count, arrows.count, heads.count]; lights.count = arrows.count = heads.count = 1;
    renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(quad, flatCam); [lights.count, arrows.count, heads.count] = n; for (const o of hid) o.visible = false;
  }
  // One-off picture of a mesh, for the stage lab
  function shoot(m, eye, at, w = 420, h = 280, fov = 60) {
    const keep = m ? [...scene.children].filter(o => o.isMesh && o !== sky && o !== m && o.visible) : []; for (const o of keep) o.visible = false; root.visible = false; if (m) scene.add(m); const size = [target.width, target.height];
    renderer.setSize(w, h, false); target.setSize(w, h); cam.aspect = w / h; cam.fov = fov; cam.position.set(...eye); cam.up.set(0, 1, 0); cam.lookAt(...at); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position); skyAt(m ? 0 : eye[1]); if (!m) skyDrift(0); sun.target.position.set(...at); sun.position.copy(sun.target.position).addScaledVector(SUN, 160); if (m) { U.uFar.value = 2000; post.uniforms.reach.value = 900; }
    renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(quad, flatCam); const url = renderer.domElement.toDataURL(); if (m) scene.remove(m); root.visible = true; for (const o of keep) o.visible = true; return url;
  }
  pos.set(0, 0, 14); stream({ speed: 0, v: { x: 0, y: 0, z: 0 } }, 250, true); prime(); // enough to stand in before the first frame
  // For building with the mouse in the picture itself: where a point of the screen looks to, where a place shows up on the screen, and a frame round something
  const ray = (x, y) => { const r = renderer.domElement.getBoundingClientRect(), n = V3((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2, 0.5).unproject(cam).sub(cam.position).normalize(); return { o: cam.position.toArray(), d: n.toArray(), f: cam.getWorldDirection(V3()).toArray() }; };
  const toScreen = p => { const r = renderer.domElement.getBoundingClientRect(), v = V3(...p).project(cam); return v.z > 1 ? null : [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; };
  let frameM = null; function outline(lo, hi, col = 0x3df0ff) { if (!lo) { if (frameM) frameM.visible = false; return; } if (!frameM) { frameM = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, fog: false }); for (let k = 0; k < 12; k++) { const e = new THREE.Mesh(cube, m); e.renderOrder = 50; frameM.add(e); } frameM.mat = m; scene.add(frameM); }
    frameM.visible = true; frameM.mat.color.set(col); const s = hi.map((v, i) => v - lo[i]), c = hi.map((v, i) => (v + lo[i]) / 2), t = Math.max(0.35, Math.max(...s) * 0.008); let k = 0; for (let a = 0; a < 3; a++) for (const p of [0, 1]) for (const q of [0, 1]) { const e = frameM.children[k++], b = (a + 1) % 3, d = (a + 2) % 3, P = [0, 0, 0], Z = [t, t, t]; P[a] = c[a]; P[b] = p ? hi[b] : lo[b]; P[d] = q ? hi[d] : lo[d]; Z[a] = s[a] + t; e.position.set(...P); e.scale.set(...Z); } }
  return { sees, canvas: renderer.domElement, bones: { chest, head, hand: AR.e, pelvis, limbs: [AL, AR, LL, LR] }, ease: easeOn, get easing() { return !!easing; }, more: () => { whole = false; }, through, ray, toScreen, outline, block, holoWear, ready: () => whole, trail: wayLine, wayAt, dots, dotsShow, wear, party, ring: burst, beacon, facing: () => face, turn: yaw => { face = yaw + Math.PI; }, fill, course, H, BARRIER, cam, barrier, frame, event, look, region, meshOf, planes: Mesher.planes, visible: Mesher.visible, beside, shoot, C, renderer, scene, bunches, reload, stats: () => ({ cells: live.size, queued: queue.length, far: Math.round(C.far), calls: renderer.info.render.calls, tris: renderer.info.render.triangles }) };
})();
