// Once in a long while, and only in the sandbox, something enormous stands at the edge of what you can see. The ground trembles a little first.
// It keeps to the corner of the eye: look straight at it and it is gone. None of it can be touched. Odd's switch turns it off
const Dread = (() => {
  const SEG = 30, MOST = 420, sin = Math.sin, cos = Math.cos, PI = Math.PI, BONE = 0xcfc8bc, INK = 0x0d0a16, GREY = 0x55506a, DARK = 0x2a2540, WARM = 0xffe6a8;
  let S = null, A = null, m = null, n = 0, M, Q, E, P, Z, C, a1, b1, up1, drawT = -1, T = 0, now = null, next = 0, last = '', shake = 0;
  const wait = () => 240 + Math.random() * 300; // four to nine minutes
  function link(s, a) { S = s; A = a; next = 150 + Math.random() * 200; }
  function make() { M = new THREE.Matrix4(); Q = new THREE.Quaternion(); E = new THREE.Euler(); P = new THREE.Vector3(); Z = new THREE.Vector3(); C = new THREE.Color(); a1 = new THREE.Vector3(); b1 = new THREE.Vector3(); up1 = new THREE.Vector3(0, 1, 0); m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ fog: false }), MOST); m.setColorAt(0, C.setHex(0)); m.frustumCulled = false; m.count = 0; View.scene.add(m); }
  // Everything is written as if it stands at (0, 0, 0) and looks at you along +z, in meters
  let O = null, air = null; const tint = c => C.setHex(c).lerp(air, 0.42);
  const spot = (x, y, z) => [O.x + (x * O.c + z * O.s) * O.u, O.y + y * O.u, O.z + (z * O.c - x * O.s) * O.u];
  function put(c, x, y, z, w, h, d, ry = 0, rz = 0) { if (n >= MOST) return; const q = spot(x, y, z); E.set(0, O.a + ry, rz, 'YXZ'); m.setMatrixAt(n, M.compose(P.set(...q), Q.setFromEuler(E), Z.set(w * O.u, Math.max(0.01, h * O.u), d * O.u))); m.setColorAt(n++, tint(c)); }
  function bone(c, a, b, w) { if (n >= MOST) return; a1.set(...spot(...a)); b1.set(...spot(...b)); const l = a1.distanceTo(b1); P.copy(a1).add(b1).multiplyScalar(0.5); Q.setFromUnitVectors(up1, b1.sub(a1).normalize()); m.setMatrixAt(n, M.compose(P, Q, Z.set(w * O.u, l + w * O.u * 0.4, w * O.u))); m.setColorAt(n++, tint(c)); }

  const KINDS = {
    // Taller than any tower. It lifts one foot, and puts it down
    walker: (t, e) => { const k = t / 6 % 1, foot = Math.floor(t / 6) % 2 ? -1 : 1, f = sin(k * PI) * 34; put(BONE, 0, 268, 0, 15, 26, 14); put(INK, 0, 266, 7.4, 7, 13, 0.6); bone(GREY, [0, 252, 0], [0, 150, -4], 13); for (const s of [-1, 1]) { const u = s === foot ? f : 0; bone(GREY, [s * 7, 150, 0], [s * 22, 78 + u, 14 + u * 0.5], 9); bone(DARK, [s * 22, 78 + u, 14 + u * 0.5], [s * 17, -70 + u, 0], 7); bone(GREY, [s * 8, 236, 0], [s * 30, 160, 8], 6); bone(DARK, [s * 30, 160, 8], [s * 26, 70 + 4 * sin(t), 14], 5); } },
    // A back that goes by, and goes on going by. It is solid, and it does not mind being ridden
    back: () => { const t = now.sw || 0; for (let k = 0; k < SEG; k++) { const u = k * 17 - 760 + t * 45, h = 26 * Math.sin((k + 1) / (SEG + 1) * PI) , sk = 0; put(k % 2 ? 0x3a4658 : 0x2e384a, u, 12 + h * 0.6 + 7 * sin(u * 0.012) - sk, 0, 18, 16 + h, 26 + h); if (k % 4 === 2) put(0x55627a, u, 30 + h * 1.5 + 7 * sin(u * 0.012) - sk, 0, 5, 20, 3, 0, -0.35); } },
    // The hand of somebody who is about to look over the edge of the world
    hand: t => { const e = Math.min(1, t / 3), y = -96 + 96 * e; for (let k = 0; k < 4; k++) { const x = (k - 1.5) * 34, L = 58 + (k === 1 || k === 2 ? 14 : 0); bone(GREY, [x, y - 30, -30], [x, y + L, -8], 22); bone(0x625c78, [x, y + L, -8], [x + 2, y + L * 0.62, 34], 19); put(BONE, x + 2, y + L * 0.6 - 6, 42, 14, 17, 3); } },
    // A door with a lit room behind it, as high as the sky. It is only just open
    door: t => { const o = Math.max(0, sin(Math.min(1, t / 7) * PI)) * 0.5, H = 230, W = 96; put(DARK, -W / 2 - 6, H / 2 - 40, 0, 12, H + 14, 12); put(DARK, W / 2 + 6, H / 2 - 40, 0, 12, H + 14, 12); put(DARK, 0, H - 33, 0, W + 24, 13, 12); put(WARM, 0, H / 2 - 40, -3, W, H, 2); const w = W * cos(o * 1.6), z = W * sin(o * 1.6); put(GREY, -W / 2 + w / 2, H / 2 - 40, z / 2, W, H, 4, -o * 1.6); put(INK, W * 0.3, 0, -1, 9, 44, 2); put(INK, W * 0.3, 27, -1, 8, 9, 2); },
    // One of the moons is not
    moon: t => { const o = t < 3 ? 0.03 : Math.min(1, (t - 3) * 0.8), R = 46; for (let k = -5; k <= 5; k++) { const w = Math.sqrt(1 - (k / 5.7) ** 2) * R * 2, y = 190 + k * 8; put(k % 2 ? 0xc9c3b6 : 0xbdb6a8, 0, y, 0, w, 8.2, w * 0.5); if (Math.abs(k) < 5 * o) put(INK, 0, y, w * 0.25 + 1, w * 0.62 * Math.sqrt(1 - (k / (5 * o + 0.5)) ** 2), 8.2, 2); } if (o > 0.6) put(WARM, 0, 190, 26, 6, 40 * o, 1); },
    // A block of flats that was not there. The lights go out from the bottom up
    flats: t => { for (let q = 0; q < 3; q++) put(q % 2 ? 0x474360 : 0x3d3956, (q - 1) * 58, 82, 0, 56, 260 - Math.abs(q - 1) * 40, 40); for (let y = 0; y < 11; y++) for (let x = 0; x < 12; x++) if ((x * 7 + y * 5) % 3 && y > t * 1.9 - 2) put(WARM, (x - 5.5) * 13.6, -20 + y * 17, 20.6, 6, 8, 0.6); if (t > 4) put(INK, 20, 167 - 40, 21, 6, 8, 0.8); },
    // A stair with nothing under it, and somebody standing on it who is much too large for it
    stairs: t => { for (let k = 0; k < 26; k++) put(k % 2 ? 0x8f8a9e : 0x7c778c, (k - 13) * 13, k * 9 - 30, 0, 14, 3.4, 40); bone(INK, [40, 118, 0], [40, 196, 0], 14); put(INK, 40, 212, 0, 18, 22, 16); for (const s of [-1, 1]) bone(INK, [40 + s * 7, 184, 0], [40 + s * 15, 126 + 3 * sin(t), 4], 6); }
  };
  // Off to one side, so that it starts at the very edge of the screen
  function begin(kind, p) {
    const l = Object.keys(KINDS).filter(k => k !== last), k = kind || l[Math.floor(Math.random() * l.length)], s = Math.random() < 0.5 ? 1 : -1, yaw = View.C.yaw + s * (0.72 + Math.random() * 0.16), D = Math.max(110, Math.min(330, (View.C.far || 300) * 0.5)); last = k; const x = p.x - sin(yaw) * D, z = p.z - cos(yaw) * D, a = Math.atan2(p.x - x, p.z - z);
    now = { k, t: 0, x, y: p.y - 30 * D / 330, z, D, u: D / 330, a, s: sin(a), c: cos(a), gone: 0 }; shake = 1.6; A.sound('notice');
    if (k === 'back') { const u = 0.42, side = 46 + Math.random() * 16; Object.assign(now, { sw: 0.001, u, D: side, x: p.x - sin(View.C.yaw) * side, z: p.z - cos(View.C.yaw) * side, y: p.y - 23 }); now.a = Math.atan2(p.x - now.x, p.z - now.z); now.s = sin(now.a); now.c = cos(now.a); now.boxes = Array.from({ length: SEG }, (_, n) => ({ x: 0, y: -1e4, z: 0, A: [[now.c, 0, -now.s], [0, 1, 0], [now.s, 0, now.c]], h: [1, 1, 1], r: 1, id: 6e8 + n, n, m: [0, 0, 0], go: [0, 0, 0], rel: true })); swim(0, null); }
  }
  // The one that swims, moved with every step of the movement, so that you can stand on it
  function swim(dt, pl) {
    if (!now || !now.boxes) return; if (Train.on) return over(); now.sw += dt; const U = now.u; now.boxes.forEach((b, k) => { const u = k * 17 - 760 + now.sw * 45, h = 26 * sin(Math.max(0, Math.min(1, (k + 1) / (SEG + 1))) * PI), sink = 0, x = now.x + u * now.c * U, y = now.y + (12 + h * 0.6 + 7 * sin(u * 0.012) - sink) * U, z = now.z - u * now.s * U; b.m = dt && b.y > -9e3 ? [x - b.x, y - b.y, z - b.z] : [0, 0, 0]; b.x = x; b.y = y; b.z = z; b.h = [9 * U, (16 + h) / 2 * U, (26 + h) / 2 * U]; b.r = Math.hypot(...b.h); }); World.roam = now.boxes;
    const on = pl && pl.ground && now.boxes.includes(pl.deck); if (on && !now.rode) { now.rode = true; A.whisper('It lets you stay'); } now.on = on; if (now.sw > 5 && !on && lost(dt)) over();
  }
  function over() { if (now && now.boxes && !Train.on) World.roam = null; now = null; next = wait(); if (m) m.visible = false; }
  // How far from the middle of the view it stands, in radians
  const off = () => { const C = View.cam.position, d = View.cam.getWorldDirection(b1), x = now.x - C.x, z = now.z - C.z, l = Math.hypot(x, z) || 1, k = Math.hypot(d.x, d.z) || 1; return Math.acos(Math.max(-1, Math.min(1, (x * d.x + z * d.z) / l / k))); };
  // True once none of it has been on the screen for half a second. All of them go like this: only while you are not looking
  function lost(dt) { const seen = now.boxes ? now.boxes.some(b => View.sees(b.x, b.y, b.z, b.r)) : [30, 120, 210].some(h => View.sees(now.x, now.y + h * now.u, now.z, 95 * now.u)); if (seen) now.seen = true; now.gone = seen ? 0 : now.gone + dt; return now.gone > 0.5 && (now.seen || now.t > 12); }
  function step(dt, pl, live, stay) {
    shake = Math.max(0, shake - dt); if (now && stay && !live && Odd.on && !S.still) return; if (!Odd.on || !live || S.still) { if (m) m.visible = false; if (now) over(); return; } if (!now && (next -= dt) < 0) begin('', pl.p); if (!now) { if (m) m.visible = false; return; } if (!m) make();
    now.t += dt; T += dt; if (now.boxes) { draw(); return; } { const x = now.x - pl.p.x, z = now.z - pl.p.z, l = Math.hypot(x, z) || 1, most = now.D * 0.55; if (l < most) { now.x += x / l * (most - l); now.z += z / l * (most - l); } } if (lost(dt)) {  now = null; next = wait(); m.visible = false; return; }
    const t = Math.floor(T * 12) / 12; if (t === drawT) return; drawT = t; draw();
  }
  function draw() { n = 0; O = now; air = (air || new THREE.Color()).set(Wear.hex(View.C.sky && View.C.sky[1] || 0x556070)); m.visible = true; KINDS[now.k](now.t); m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  return { link, clear: () => { if (now) over(); }, step, swim, begin: (k, pl) => begin(k, pl.p), KINDS, get now() { return now; }, get shake() { return S && !S.still ? shake * 0.08 : 0; }, get count() { return m && m.visible ? n : 0; } };
})();
