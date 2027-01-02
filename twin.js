// What the strange places share: copies of your own body that move when you move, and a way to draw simple blocks with a sky and a haze of their own
const Twin = (() => {
  const MOST = 64, M = new THREE.Matrix4(), B = new THREE.Matrix4(), at = new THREE.Vector3();
  let set = new Map(), root = null, n = 0;
  const body = () => { if (!root) { root = View.bones.pelvis; while (root.parent && root.parent !== View.scene) root = root.parent; } return root; };
  // Where the body was drawn last
  const pos = () => { const e = body().matrixWorld.elements; return at.set(e[12], e[13], e[14]); };
  // You have been put somewhere else between two pictures: the last one counts as drawn there
  const shift = (x, y, z) => { body().traverse(o => { const e = o.matrixWorld.elements; e[12] += x; e[13] += y; e[14] += z; }); for (const m of set.values()) { const a = m.instanceMatrix.array; for (let i = 12; i < n * 16; i += 16) { a[i] += x; a[i + 1] += y; a[i + 2] += z; } m.instanceMatrix.needsUpdate = true; } };
  // T = one matrix for each copy: from a body standing at 0, 0, 0 to where the copy is. light = how much brighter than you they are, for dark places
  const tone = new THREE.Color();
  function show(T, light = 1) {
    n = Math.min(MOST, T.length); const r = body(), e = r.matrixWorld.elements; for (const o of set.values()) o.visible = false; if (!n) return; B.makeTranslation(-e[12], -e[13], -e[14]);
    const walk = o => { if (o !== r && !o.visible || o.isInstancedMesh) return; if (o.isMesh && o.geometry.attributes.position) { let m = set.get(o); if (!m) { m = new THREE.InstancedMesh(o.geometry, o.material, MOST); m.frustumCulled = false; set.set(o, m); View.scene.add(m); } m.geometry = o.geometry; m.material = o.material; m.count = n; m.visible = true; const q = M.clone().multiplyMatrices(B, o.matrixWorld); for (let i = 0; i < n; i++) { m.setMatrixAt(i, M.multiplyMatrices(T[i], q)); m.setColorAt(i, tone.setRGB(light, light, light)); } m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } for (const c of o.children) walk(c); }; walk(r);
  }
  function clear() { for (const m of set.values()) { View.scene.remove(m); m.dispose(); } set = new Map(); n = 0; } // the shapes and colors belong to the real body
  return { show, shift, pos, clear, get count() { return n; } };
})();
const Void = (() => {
  // Blocks [x0, y0, z0, x1, y1, z1, color, glows] as one shape, its light painted on
  function geo(L) {
    const P = [], C = [], c = new THREE.Color(); for (const [x0, y0, z0, x1, y1, z1, col, g = 0] of L) { const q = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed().translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), N = q.attributes.normal, X = q.attributes.position; c.setHex(col); for (let i = 0; i < 36; i++) { P.push(X.getX(i), X.getY(i), X.getZ(i)); const s = g ? 1 : N.getY(i) > 0.5 ? 1 : N.getY(i) < -0.5 ? 0.5 : Math.abs(N.getX(i)) > 0.5 ? 0.68 : 0.84; C.push(c.r * s, c.g * s, c.b * s, g); } q.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(C, 4)); return g;
  }
  // U = { F: color of the haze, far: where it is thickest, T: what everything is tinted with }
  const uniforms = (fog, far) => ({ F: { value: new THREE.Color(fog) }, far: { value: far }, T: { value: new THREE.Color(0xffffff) } });
  const mat = U => new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'attribute vec4 tint;varying vec3 P;varying vec4 C;void main(){vec4 w=vec4(position,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nw=modelMatrix*w;P=w.xyz;C=tint;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform vec3 F,T;uniform float far;varying vec3 P;varying vec4 C;void main(){float d=length(P-cameraPosition)/far;gl_FragColor=vec4(mix(C.rgb*mix(T,vec3(1.),C.a),F,smoothstep(.12,.94,d)),1.);}' });
  // The sky: F at the horizon, up = the color overhead, stars = steady ones that never flicker, puffs = white clouds
  function sky(F, up, o = {}) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { F, up: { value: new THREE.Color(up) }, stars: { value: o.stars || 0 }, puffs: { value: o.puffs || 0 }, t: { value: 0 } }, vertexShader: 'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}',
      fragmentShader: `uniform vec3 F,up;uniform float stars,puffs,t;varying vec3 q;float h(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5);}float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
void main(){vec3 n=normalize(q);float y=max(0.,n.y);vec3 c=mix(F,up,floor(smoothstep(0.,.75,y)*24.+.5)/24.);
if(stars>0.&&n.y>.1){float r=floor(asin(n.y)*26.),w=floor(cos(r/26.)*150.),a=(atan(n.z,n.x)/6.28318+.5)*w;vec2 g=vec2(floor(a),r),f=vec2(fract(a),fract(asin(n.y)*26.));float k=h(g+.5);vec2 o=.3+.4*vec2(fract(k*171.),fract(k*313.));if(k>1.-stars){vec2 d=abs(f-o);float z=.07+.05*fract(k*701.);c+=vec3(.75,.78,.95)*step(max(d.x,d.y),z)*smoothstep(.1,.35,n.y)*(.45+.55*fract(k*977.));}}
if(puffs>0.&&n.y>.02){vec2 p=floor((n.xz/(n.y+.16)+t*vec2(.004,.002))*34.)/34.;float d=v(p*1.9)*.55+v(p*4.3+7.)*.3+v(p*9.1)*.15,e=v((p+vec2(.06,.06))*1.9)*.55+v((p+vec2(.06,.06))*4.3+7.)*.3+v((p+vec2(.06,.06))*9.1)*.15,a=step(.57,d)*smoothstep(.02,.12,n.y);c=mix(c,mix(vec3(1.),vec3(.8,.87,.96),step(d,e)*.8),a*puffs);}
gl_FragColor=vec4(c,1.);}` })); m.frustumCulled = false; m.renderOrder = -9; return m;
  }
  // Something solid that is not part of a level: [x0, y0, z0, x1, y1, z1]
  let id = 9e6; const AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], solid = (x0, y0, z0, x1, y1, z1, A = AX) => { const h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2]; return { id: id++, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, h, A, r: Math.hypot(...h), col: 0, pat: 0, kind: '', hid: true }; };
  // How far along a line the first of these blocks is. L = [x0, y0, z0, x1, y1, z1], repeated every P (0 = not)
  function hit(L, P, ox, oy, oz, dx, dy, dz, max) {
    const o = [ox, oy, oz], d = [dx, dy, dz], e = [ox + dx * max, oy + dy * max, oz + dz * max], R = [[0, 0], [0, 0], [0, 0]]; let best = max;
    for (const b of L) { let ok = true; for (let i = 0; i < 3 && ok; i++) { const lo = Math.min(o[i], e[i]), hi = Math.max(o[i], e[i]); if (P[i]) { R[i][0] = Math.ceil((lo - b[i + 3]) / P[i]); R[i][1] = Math.floor((hi - b[i]) / P[i]); ok = R[i][0] <= R[i][1]; } else { R[i][0] = R[i][1] = 0; ok = hi > b[i] && lo < b[i + 3]; } } if (!ok) continue;
      for (let i = R[0][0]; i <= R[0][1]; i++) for (let j = R[1][0]; j <= R[1][1]; j++) for (let k = R[2][0]; k <= R[2][1]; k++) { const s = [i * P[0], j * P[1], k * P[2]]; let t0 = 0, t1 = best; for (let a = 0; a < 3 && t0 <= t1; a++) { const p = b[a] + s[a] - o[a], q = b[a + 3] + s[a] - o[a]; if (Math.abs(d[a]) < 1e-7) { if (p > 0 || q < 0) t1 = -1; continue; } const u = p / d[a], v = q / d[a]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } if (t0 <= t1 && t0 < best) best = t0; } }
    return best;
  }
  // Whether a spot is inside one of these blocks, or closer to it than r. Made once for a list, then quick to ask
  function fill(L) {
    const S = 2, at = new Map(), cell = v => Math.floor(v / S); for (const b of L) { if (b[4] < 0.1 || Math.min(b[3] - b[0], b[4] - b[1], b[5] - b[2]) < 0.03) continue; for (let i = cell(b[0] - 0.3); i <= cell(b[3] + 0.3); i++) for (let j = cell(b[2] - 0.3); j <= cell(b[5] + 0.3); j++) { const k = i * 4096 + j, l = at.get(k); l ? l.push(b) : at.set(k, [b]); } }
    return (x, y, z, r) => { const l = at.get(cell(x) * 4096 + cell(z)); if (l) for (const b of l) if (x > b[0] - r && x < b[3] + r && y > b[1] - r && y < b[4] + r && z > b[2] - r && z < b[5] + r) return true; return false; };
  }
  return { geo, uniforms, mat, sky, solid, hit, fill };
})();
