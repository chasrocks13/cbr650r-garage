// The factory graphics of Grand Prix Red, drawn on the panels from the side (`zy`) or from the front (`xy`). Places are in the units of the 3D model:
// the front axle is at z 0, the ground at y 0, 1 unit is about 10 cm. Drawn after press pictures of the bike, so an edge can be a centimeter or two off.
const BLUE = '#0a2a9c', SKY = '#3f7ad2', WHITE = '#f1f2f4', RIM = '#d0101c';

const side = [
  { fill: BLUE, at: [[.36, 7.09], [-1.7, 7.27], [-4.42, 8.06], [-4.72, 7.93], [-4.3, 7.8], [-3.78, 7.52], [-2.2, 7.06], [-1.72, 6.92], [-1.8, 6.82], [-3.0, 6.5], [-2.78, 6.32], [-2.45, 6.1], [-1.72, 5.94], [-1.05, 6.33], [-.2, 6.79]] },
  { fill: SKY, at: [[.2, 7.04], [-1.6, 7.17], [-4.1, 7.9], [-4.25, 7.84], [-2.3, 7.22], [-1.35, 7.1], [-1.95, 7.06], [-1.6, 6.92], [-.9, 6.88], [-.15, 6.8]] },
  { fill: BLUE, at: [[-.1, 6.99], [-1.15, 6.99], [-.55, 6.9]] },
  { fill: WHITE, at: [[.36, 7.13], [-.95, 7.36], [-1.45, 7.52], [-2.7, 8.06], [-3.05, 8.02], [-3.95, 7.96], [-1.7, 7.31]] },
  { fill: BLUE, at: [[-2.95, 7.08], [-3.55, 7.08], [-3.95, 7.6], [-4.35, 7.79], [-3.8, 7.56]] },
  { fill: WHITE, at: [[-3.52, 7.06], [-3.98, 7.12], [-4.24, 7.48], [-4.86, 7.8], [-4.4, 7.86], [-3.9, 7.6]] },
  { fill: WHITE, at: [[-1.78, 5.9], [-2.4, 5.42], [-3.12, 5.62], [-3.44, 6.1], [-2.82, 6.3], [-2.5, 6.07]] },
];
const tank = [
  { fill: BLUE, at: [[-4.9, 8.42], [-8.35, 9.16], [-8.72, 8.98], [-5.6, 8.02]] },
  { fill: SKY, at: [[-5.0, 8.38], [-8.45, 9.1], [-8.6, 9.03], [-5.25, 8.25]] },
  { fill: SKY, at: [[-6.4, 8.38], [-8.66, 8.99], [-8.72, 8.95], [-6.7, 8.32]] },
  { fill: WHITE, at: [[-5.5, 7.98], [-8.74, 8.86], [-8.5, 8.66], [-5.75, 7.88]] },
];
const cowl = [
  { fill: WHITE, at: [[1.3, 9.8], [1.02, 9.02], [.78, 8.74], [.22, 8.08], [.5, 8.2], [1.22, 8.68], [1.38, 8.98]] },
  { fill: BLUE, at: [[1.29, 9.62], [1.07, 9.0], [.8, 8.7], [.26, 8.09], [.5, 8.2], [1.18, 8.66], [1.31, 8.98]] },
  { fill: SKY, at: [[1.28, 9.5], [1.14, 9.0], [1.3, 8.98]] },
];
const oval = (x, y, w, h) => Array.from({ length: 48 }, (_, i) => { const a = i * Math.PI / 24, p = v => Math.sign(v) * Math.abs(v) ** .85; return [x + w * p(Math.cos(a)), y + h * p(Math.sin(a))]; });
// a word in wide slab letters: each has a width, an outline and maybe a hole, 10 high
const H = { w: 14, at: [[0, 0], [6, 0], [6, 2], [4.7, 2], [4.7, 4], [9.3, 4], [9.3, 2], [8, 2], [8, 0], [14, 0], [14, 2], [12.7, 2], [12.7, 8], [14, 8], [14, 10], [8, 10], [8, 8], [9.3, 8], [9.3, 6], [4.7, 6], [4.7, 8], [6, 8], [6, 10], [0, 10], [0, 8], [1.3, 8], [1.3, 2], [0, 2]] };
const O = { w: 13, at: oval(6.5, 5, 6.5, 5.1), hole: oval(6.5, 5, 3, 3.2) };
const N = { w: 14, at: [[0, 0], [5.2, 0], [5.2, 2], [3.8, 2], [3.8, 6.3], [9.6, 0], [12.7, 0], [12.7, 8], [14, 8], [14, 10], [8.8, 10], [8.8, 8], [10.2, 8], [10.2, 4], [4.6, 10], [0, 10], [0, 8], [1.3, 8], [1.3, 2], [0, 2]] };
const D = { w: 13, at: [[0, 0], [7.4, 0], ...oval(7, 5, 6, 5).filter(p => p[0] > 7.4).sort((a, b) => a[1] - b[1]), [7.4, 10], [0, 10], [0, 8], [1.3, 8], [1.3, 2], [0, 2]], hole: [[4.7, 2], [7, 2], ...oval(6.7, 5, 2.9, 3).filter(p => p[0] > 7).sort((a, b) => a[1] - b[1]), [7, 8], [4.7, 8]] };
const A = { w: 14, at: [[0, 0], [5.2, 0], [5.2, 2], [4.2, 2], [4.8, 3.3], [9.2, 3.3], [9.8, 2], [8.8, 2], [8.8, 0], [14, 0], [14, 2], [13, 2], [9.1, 10], [4.9, 10], [1, 2], [0, 2]], hole: [[5.6, 5], [8.4, 5], [7, 8]] };
const word = (from, to, high) => ({ fill: WHITE, word: [H, O, N, D, A], from, to, high });
// the wing: feathers that fan out from the front of the word
const wing = [0, 1, 2, 3, 4].map(i => { const t = i / 4, tip = [-5.6 - .4 * t, 9.5 + .3 * t], root = [-6.08 - .1 * t, 9.51 + .12 * t]; return { fill: WHITE, at: [tip, [root[0], root[1] + .03], [root[0] - .1, root[1] - .06], [root[0] + .12, root[1] - .035]] }; });
const low = [1.62, 1.76], rim = [{ ring: RIM, arcs: [[20, 160], [200, 340]] }, { ring: WHITE, arcs: [[-12, 12], [168, 192]] }].map(r => ({ ...r, r: 2.24, width: .07 }));
const letters = [{ material: 'trim', within: [-1.6, -3.5, 7.1, 7.95], fill: '#0b0b0d' }, { material: 'material_43', within: [-2.1, -3.1, 7.1, 7.6], fill: '#b3000a' }].map(l => ({ ...l, from: [-1.8, 7.2], to: [-1.72, 7.42], scale: .8 }));
const lower = { material: 'paint', plane: 'zy', box: [-3.7, -7.4, 1.4, 2.4] };

export const livery = {
  red: {
    panels: [
      { nodes: ['side_fairing_left', 'side_fairing_right'], material: 'paint', plane: 'zy', box: [.7, -5.1, 5.2, 8.3], shapes: side, letters },
      { ...lower, nodes: ['lower_fairing_left'], shapes: [word([-3.95, low[0]], [-7.05, low[1]], .42)] },
      { ...lower, nodes: ['lower_fairing_right'], shapes: [word([-7.05, low[1]], [-3.95, low[0]], .42)] },
      { nodes: ['fuel_tank'], material: 'paint', plane: 'zy', box: [-4.6, -9, 7.7, 9.9], shapes: [...tank, ...wing], left: [word([-5.62, 9.24], [-6.5, 9.42], .12)], right: [word([-6.5, 9.42], [-5.62, 9.24], .12)] },
      { nodes: ['front_cowl'], material: 'paint', plane: 'xy', fine: .5, box: [0, 2, 7.9, 9.9], shapes: cowl },
      { nodes: ['front_wheel'], material: 'cm1_WHEEL', plane: 'zy', box: [2.5, -2.5, .53, 5.53], ground: '#1a1a1c', metalness: .1, fine: .5, shapes: rim.map(r => ({ ...r, c: [0, 3.03] })) },
      { nodes: ['rear_wheel'], material: 'cm1_WHEEL', plane: 'zy', box: [-11.97, -16.97, .65, 5.65], ground: '#1a1a1c', metalness: .1, fine: .5, shapes: rim.map(r => ({ ...r, c: [-14.47, 3.15] })) },
    ],
    looks: [{ nodes: ['rider_seat', 'passenger_seat'], material: 'seam', color: 0xa01018 }],
  },
};
// panels whose material has another name in the model, and parts that look different on the bike, whatever its paint
export const painted = ['vehicle_generic_smallspecmap_PRIMARY'];
export const looks = [
  { nodes: ['front_brake_disc_left', 'front_brake_disc_right'], material: 'Material.010', color: 0xffffff, bright: 1.7, metalness: .3, roughness: .4 },
  { nodes: ['rear_brake_disc'], material: 'Material.008', color: 0xb4b4b4, metalness: .3, roughness: .4 },
  { nodes: ['muffler'], material: 'in_d', color: 0x85827e, metalness: .75, roughness: .42 },
  { nodes: ['muffler_guard'], material: 'Material.007', color: 0x8f8d8a, map: null, metalness: .75, roughness: .42 },
  { nodes: ['rear_shock'], material: 'shok2', color: 0x1d1d20, roughness: .4 },
  { nodes: ['windscreen'], material: 'screen_smoke', color: 0x8d959c, opacity: .22 },
];
