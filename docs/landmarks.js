// Landmarks drawn in 3D from their published sizes, in metres. Simplified shapes, not surveyed models.
// Each part is a line or a face made of [metres along, metres across, height] in the landmark's own axes.
const LANDMARKS = (() => {
  const line = (c, w, ...p) => ({ c, w, p }), face = (c, ...p) => ({ c, p, f: 1 });
  const box = (c, x0, x1, y0, y1, z0, z1) => [face(c[0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]), face(c[1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]), face(c[2], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]), face(c[2], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]), face(c[1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1])];
  const ring = (c, w, r, z, x = 0, y = 0, n = 20) => line(c, w, ...Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI), z]));
  const drum = (c, r0, r1, z0, z1, x = 0, y = 0, n = 16) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI, k = Math.cos(a - 3.9); return face(c[k > .2 ? 0 : k > -.5 ? 1 : 2], [x + r0 * Math.cos(a), y + r0 * Math.sin(a), z0], [x + r0 * Math.cos(b), y + r0 * Math.sin(b), z0], [x + r1 * Math.cos(b), y + r1 * Math.sin(b), z1], [x + r1 * Math.cos(a), y + r1 * Math.sin(a), z1]); });
  const dome = (c, r, z, h, x = 0, y = 0) => { const o = []; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI / 2, b = (i + 1) / 5 * Math.PI / 2; o.push(...drum(c, r * Math.cos(a), r * Math.cos(b), z + h * Math.sin(a), z + h * Math.sin(b), x, y)); } return o; };

  // Howrah Bridge: 457 m between towers, towers 82 m high, balanced cantilever truss.
  const howrah = () => { const o = [], T = 228.5, E = 327, deck = 9, S = '#7d8a99', D = '#5b6673';
    const top = x => { const a = Math.abs(x); return a >= T ? 82 - (a - T) / (E - T) * 58 : a > 86 ? 82 - (T - a) / (T - 86) * 46 : 36; };
    o.push(face('#8f8a80', [-E, -11, deck], [E, -11, deck], [E, 11, deck], [-E, 11, deck]));
    for (const y of [11, -11]) { const xs = []; for (let i = 0; i <= 28; i++) xs.push(-E + i * 2 * E / 28); xs.push(-T, T); xs.sort((a, b) => a - b); const t = xs.map(x => [x, y, top(x)]), b = xs.map(x => [x, y, deck]);
      o.push(line(S, 3, ...t), line(S, 3, ...b)); xs.forEach((x, i) => { o.push(line(D, 1.4, t[i], b[i])); if (i) o.push(line(D, 1.2, i % 2 ? t[i] : b[i], i % 2 ? b[i - 1] : t[i - 1])); }); for (const x of [-T, T]) o.push(line(S, 5, [x, y, 0], [x, y, 82])); }
    for (const x of [-T, T]) for (const z of [82, 55, 30]) o.push(line(S, 3, [x, -11, z], [x, 11, z])); return o; };

  // Vidyasagar Setu: 823 m cable-stayed bridge, 457 m main span, pylons 128 m.
  const setu = () => { const o = [], T = 228.5, E = 411.5, deck = 30, P = '#e2c46a', K = '#c9b06a';
    o.push(face('#8d8f93', [-E, -17, deck], [E, -17, deck], [E, 17, deck], [-E, 17, deck]), line('#6f7276', 2, [-E, -17, deck], [E, -17, deck]), line('#6f7276', 2, [-E, 17, deck], [E, 17, deck]));
    for (const s of [-1, 1]) { const x = s * T; for (const y of [-15, 15]) { o.push(line(P, 6, [x, y, 0], [x, y, 128])); for (let i = 1; i <= 9; i++) o.push(line(K, 1, [x, y, 126 - i * 3], [x - s * i * 25, y, deck]), line(K, 1, [x, y, 126 - i * 3], [x + s * i * 20, y, deck])); } for (const z of [126, 95, 62]) o.push(line(P, 4, [x, -15, z], [x, 15, z])); } return o; };

  // Victoria Memorial: 103 m by 69 m, 56 m to the top of the dome.
  const victoria = () => { const W = ['#fbfaf6', '#e6e2d8', '#d3cec1'], o = [...box(W, -51, 51, -20, 20, 0, 19), ...box(W, -22, 22, -34, 34, 0, 22)];
    for (const x of [-45, 45]) for (const y of [-26, 26]) o.push(...box(W, x - 7, x + 7, y - 7, y + 7, 0, 25), ...dome(W, 5, 25, 7, x, y)); o.push(...drum(W, 13, 13, 22, 36), ...dome(W, 13, 36, 16), line('#3b3f45', 2, [0, 0, 52], [0, 0, 56])); return o; };

  // Shaheed Minar: 48 m column with two balconies and a dome.
  const minar = () => { const W = ['#f4efe3', '#d9d2c0', '#c9c1ad']; return [...box(W, -5, 5, -5, 5, 0, 7), ...drum(W, 3, 2.4, 7, 42), ...drum(W, 4, 4, 34, 35.5), ...drum(W, 3.6, 3.6, 41, 42.5), ...dome(W, 2.4, 42.5, 5)]; };

  // a, b: ends of the long axis; the middle is the landmark's origin.
  return [
    { n: 'Howrah Bridge', a: [22.5855, 88.3451], b: [22.5845, 88.3495], parts: howrah(), h: 82 },
    { n: 'Vidyasagar Setu', a: [22.55963, 88.32463], b: [22.55502, 88.33061], parts: setu(), h: 128 },
    { n: 'Victoria Memorial', a: [22.5448, 88.3421], b: [22.5448, 88.3431], parts: victoria(), h: 56 },
    { n: 'Shaheed Minar', a: [22.5629, 88.3491], b: [22.5629, 88.3493], parts: minar(), h: 48 }
  ];
})();
