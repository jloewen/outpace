// Room for what the runner wears: the arms and the head keep out of hats, faces and things on the back, whatever the body is doing. It comes last, on top of any pose
const Snug = (() => {
  const U = 0.05, D = Math.PI / 180, ARM = 0.3, LEFT = 0.03; let head = [], back = [], tall = [], off = false, any = false, front = 0.29; const was = [[0, 0], [0, 0]]; let tilt = 0;
  // Boxes in meters, around the joint they hang on: [x, y, z, half the width, height and depth]
  const meters = (L, y) => L.map(b => [b[0] * U, b[1] * U + y, b[2] * U, b[3] * U / 2, b[4] * U / 2, b[5] * U / 2]), SKULL = [[0, 0.27, 0, 0.25, 0.25, 0.25]];
  function set(w) {
    head = [...meters(Wear.boxes(w.hat, 1, 2, Wear.HATS), 0.5575), ...meters(Wear.boxes(w.face, 1, 2, Wear.FACES), 0.5575)]; back = meters(Wear.backs(w), 0.1); tall = back.filter(b => b[1] + b[4] > 0.34); any = head.length + back.length > 0; was[0].fill(0); was[1].fill(0); tilt = 0;
    front = 0.29; for (const b of head) if (Math.abs(b[0] + 0.07) < b[3] && Math.abs(b[1] - 0.15) < b[4] + 0.02) front = Math.max(front, Math.min(0.46, b[2] + b[5] - 0.02));
  }
  // How deep something round sits in the boxes, in meters
  function deep(L, x, y, z, r) { let m = 0; for (const b of L) { const a = b[3] + r - Math.abs(x - b[0]); if (a <= m) continue; const c = b[4] + r - Math.abs(y - b[1]); if (c <= m) continue; const d = b[5] + r - Math.abs(z - b[2]); if (d > m) m = Math.min(a, c, d); } return m; }
  const q = new THREE.Quaternion(), qo = new THREE.Quaternion(), e = new THREE.Vector3(), h = new THREE.Vector3(), p = new THREE.Vector3(), ax = new THREE.Vector3(), iq = new THREE.Quaternion(), m = new THREE.Matrix4(), im = new THREE.Matrix4();
  // The forearm and the hand, as the chest sees them. The upper arm lies against the body anyway
  const turn = (v, o) => { const a = Math.hypot(v[0], v[1]); return a < 1e-4 ? o.identity() : o.setFromAxisAngle(ax.set(v[0] / a, 0, v[1] / a), a * D); };
  function bad(A, v) {
    turn(v, qo).multiply(A.u.quaternion); e.set(0, -ARM, 0).applyQuaternion(qo).add(A.u.position); h.set(0, -ARM, 0).applyQuaternion(q.copy(qo).multiply(A.l.quaternion)).add(e); let b = 0;
    for (const [f, r] of [[0.35, 0.06], [0.7, 0.06], [1, 0.095]]) { p.copy(e).lerp(h, f); if (back.length) b = Math.max(b, deep(back, p.x, p.y, p.z, r)); if (head.length) { p.applyMatrix4(im); b = Math.max(b, deep(head, p.x, p.y, p.z, r)); } } return b;
  }
  // The smallest turn of the shoulder that gets the arm clear. It goes on the way it already went, so it never flips from one side to the other
  function arm(A, n) {
    const now = was[n]; let to = [0, 0], low = bad(A, to); if (low > LEFT) { const from = Math.hypot(now[0], now[1]) > 1 ? Math.atan2(now[1], now[0]) : n ? -Math.PI / 2 : Math.PI / 2; find: for (let a = 10; a <= 90; a += 10) for (const k of [0, 1, -1, 2, -2, 3, -3, 4]) { const t = from + k * Math.PI / 4, v = [Math.cos(t) * a, Math.sin(t) * a], b = bad(A, v); if (b < low - 0.005) { low = b; to = v; if (b <= LEFT) break find; } } }
    const k = Math.hypot(to[0], to[1]) > Math.hypot(now[0], now[1]) ? 1 : 0.5; now[0] += (to[0] - now[0]) * k; now[1] += (to[1] - now[1]) * k; if (Math.hypot(now[0], now[1]) > 0.5) A.u.quaternion.premultiply(turn(now, qo));
  }
  // Looking up with something tall on the back: the head stops where it would touch
  function touch(H) { H.updateMatrix(); m.copy(H.parent.matrix).multiply(H.matrix); im.copy(m).invert(); let b = 0; for (const t of tall) for (const x of [-1, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 1]) { p.set(t[0] + x * t[3] * 0.9, t[1] + y * t[4] * 0.95, t[2] + z * t[5]).applyMatrix4(im); b = Math.max(b, deep(SKULL, p.x, p.y, p.z, 0), deep(head, p.x, p.y, p.z, 0)); } return b; }
  function nod(H) { const x = H.rotation.x; let to = 0, low = touch(H); if (low > LEFT) for (const s of [1, -1]) for (let a = 8; a <= 48; a += 8) { H.rotation.x = x + a * s * D; const b = touch(H); if (b < low - 0.005) { low = b; to = a * s; } if (low <= LEFT) break; } tilt += (to - tilt) * (Math.abs(to) > Math.abs(tilt) ? 1 : 0.5); H.rotation.x = x + tilt * D; }
  // A point of the scarf, as the chest sees it: out of whatever is on the back, over the nearest side, but never into the body
  function slip(v, r) { for (let n = 0; n < 3; n++) { let hit = null, low = 0, ax = 0, sg = 0; for (const b of back) { const o = [v.x - b[0], v.y - b[1], v.z - b[2]], g = [0, 1, 2].map(i => b[3 + i] + r - Math.abs(o[i])); if (g[0] <= 0 || g[1] <= 0 || g[2] <= 0) continue; let k = g[0] < g[1] ? 0 : 1; const behind = b[5] + r + o[2]; if (behind < g[k]) k = 2; const d = k === 2 ? behind : g[k]; if (d > low) { low = d; hit = b; ax = k; sg = k === 2 ? -1 : o[k] < 0 ? -1 : 1; } } if (!hit) return n > 0; if (ax === 0) v.x += sg * low; else if (ax === 1) v.y += sg * low; else v.z -= low; } return true; }
  // L = the two arms, H = the head, busy = an arm that is led by its hand
  function step(L, H, busy) { if (off || !any) return; H.parent.updateMatrix(); if (tall.length) nod(H); H.updateMatrix(); im.copy(H.parent.matrix).multiply(H.matrix).invert(); L.forEach((A, n) => { if (busy[n]) was[n].fill(0); else arm(A, n); }); }
  return { /* how far out the mouth is, with whatever covers it */ get front() { return front; }, set, deep, step, slip, get head() { return head; }, get back() { return back; }, get tall() { return tall; }, set off(v) { off = v; }, get isOff() { return off; } };
})();
