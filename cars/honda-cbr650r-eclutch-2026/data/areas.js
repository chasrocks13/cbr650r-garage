// The places on the car: where the camera stands when a step has no view of its own, and the light. App units: 1 = 10 cm, [to the car's left, up, forward], from the middle of the front axle, on the ground.
export const areas = {
  car: { name: 'Bike', view: { from: [17, 12.8, 14.8], at: [0, 4.6, -7.6], wide: true }, light: { at: [0, 4.6, -7.6], turn: 0, reach: 10.6 } },
  bay: { name: 'Front', view: { from: [0, 19.5, 7.1], at: [0, 5.2, 0], wide: true }, light: { at: [0, 5.2, 0], turn: 0, reach: 9 } },
  cabin: { name: 'Seat', view: { from: [1.2, 10.9, -11.8], at: [0, 5.7, -3.6], wide: true }, light: { at: [0, 5.7, -3.6], turn: 180, reach: 9 } },
  trunk: { name: 'Tail', view: { from: [0, 17.5, -24.2], at: [0, 5.2, -12.2], wide: true }, light: { at: [0, 5.2, -12.2], turn: 180, reach: 9 } },
};
// `base`: what stays when the bodywork is off. `exterior`: fairings, lamps and tail, which Exterior off takes away.
export const files = {
  base: { name: 'bike', area: 'bay', model: 'model/base.glb.txt' },
  exterior: { name: 'bodywork', area: 'bay', model: 'model/exterior.glb.txt', shell: true },
};
// what loads first
export const first = ['base', 'exterior'];
