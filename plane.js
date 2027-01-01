// The plain: a flat field without an end, with a grid on it, for practicing hops
const Plane = (() => {
  const C = 128, N = 12, G = (kind, y) => ({ kind, tall: false, p: [0, y + 4, 0], stand: [0, 0.05, 0], near: false, n: [0, 1, 0], side: 1, up: 1, yaw: 0, route: kind === 'start' ? 0 : 1, dead: -80, zones: [[-1, -1, 1, 1]] });
  const def = { id: 'plane', name: 'The plain', pal: 'Blank', pats: ['plain', 'plain', 'plain', 'plain', 'plain'], seed: 7, free: true, open: true, plane: true, light: true, dry: true, clear: 1, hour: 'day',
    make(K) {
      for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) K.block(i * C, -4, j * C, i * C + C, 0, j * C + C, (i + j) & 1 ? 0xc3cbe0 : 0xd6dcec).hid = true; // drawn as one sheet in view.js, so it can't be outrun
      return { def, gates: [G('start', 0), G('finish', 1e6)], route: [[0, 0, 0], [0, 0, -1]], alts: [], lights: [], find: null, length: 0, laps: 1, one: 2 };
    } };
  return { def };
})();
