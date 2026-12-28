// Circuits: what is wired to what, stop by stop.
// legs: each leg is a list of 3D object names in the order the current takes. A leg with `branch` starts at an object of another leg, which is not listed again.
// A stop is an object name, or { node, name, note, check, colors }: `name` and `note` for what has no part of its own, `check` = still to be confirmed on the car, `colors` = only these wires of a bundle.
// with: more objects that stay in the picture, without a line in the list.
// look: from where the circuit is seen, [driver's side, up, forward].
const some = (node, ...colors) => ({ node, colors }), bay = note => ({ node: 'fuse_box', note }), fuse = (name, amps, position) => ({ node: 'wire_fuses', name: name + ' fuse', note: `${amps}, position ${position}` });
const battery = { name: 'Battery', note: 'In the trunk' }, key = { name: 'Ignition switch', note: 'Steering column' }, lever = { node: 'cluster_stalk_lights', note: 'Light and turn signal switch' };
const x05 = ['wire_x05_f', 'wire_x05_i'], x05back = ['wire_x05_i', 'wire_x05_f'], x07 = ['wire_x07_f', 'wire_x07_rear'], x08 = ['pwr_x08_e', 'pwr_x08_f'], x08back = ['pwr_x08_f', 'pwr_x08_e'];
const toLever = ['lamp_column_plug', 'lamp_column_socket', 'cluster_switch', lever], fromLever = ['cluster_stalk_lights', 'cluster_switch', 'lamp_column_socket', 'lamp_column_plug'], leverGround = { name: 'Lever to ground', branch: true, path: [...fromLever, 'lamp_switch_ground', 'wire_ground_joint'] };
const tail = (s, ...first) => [...first, 'lamp_tail_plug' + s, 'lamp_tail_sockets' + s, { node: 'tail_lamp' + s, name: 'Tail lamp', note: s ? 'Passenger’s side' : 'Driver’s side' }];
const sign = name => ({ name, note: 'In the gauge cluster' }), keyOn = [battery, bay('MAIN fuse, 100 A, then IG KEY fuse, 60 A'), 'wire_f_key_feed', 'wire_x03', key, 'lamp_turn_key', 'wire_fuse_block'];
const relays = ['lamp_relay_bracket', 'lamp_relay_cover'], fuses = ['wire_fuses', 'wire_fuse_room'], bracket = ['lamp_flasher_bracket'];
// headlight relay: both headlight circuits and the fog lights need it
const headRelay = [
  { name: 'Battery to the headlight relay', path: [battery, bay('HEAD fuse, 40 A'), 'lamp_head_feed_e', ...x08, 'lamp_head_feed', 'lamp_head_relay_plug', 'lamp_head_relay'] },
  { name: 'Relay to the lever', branch: true, path: ['lamp_head_relay', 'lamp_head_relay_plug', 'lamp_head_switch', ...toLever] },
];
const headLeft = ['lamp_head_relay', 'lamp_head_relay_plug', 'lamp_head_power', 'wire_fuse_block', fuse('HEAD.LH', '15 A', 2), 'lamp_head_left'], headRight = ['lamp_head_relay', 'lamp_head_relay_plug', 'lamp_head_power', 'wire_fuse_block', fuse('HEAD.RH', '15 A', 3), 'lamp_head_right'];
const tailFuse = ['lamp_tns_relay', 'lamp_tns_relay_plug', 'lamp_tail_power', 'wire_fuse_block', fuse('TAIL', '15 A', 10)];
// flasher module to all the turn signals: the turn signals and the hazard lights share it
const flasherPower = { name: 'Power for the flasher module', path: [battery, bay('MAIN fuse, 100 A, then BTN 2 fuse, 20 A'), 'wire_f_feed', 'wire_fuse_block', fuse('HAZARD', '10 A', 18), 'lamp_hazard_feed', 'lamp_flasher_plug', 'lamp_flasher'] };
const flasherGround = { name: 'Flasher module ground', branch: true, path: ['lamp_flasher', 'lamp_flasher_plug', 'lamp_flasher_ground', 'lamp_switch_ground', 'wire_ground_joint'] };
const blinkers = [
  { name: 'Driver’s side, front', branch: true, path: ['lamp_flasher', 'lamp_flasher_plug', 'lamp_turn_left', 'lamp_turn_plug', 'headlamps'] },
  { name: 'Driver’s side, rear', branch: true, path: ['lamp_turn_left', some('lamp_turn_rear_f', 'G/B'), ...x07, ...tail('', 'lamp_turn_rear_left')] },
  { name: 'Passenger’s side, front', branch: true, path: ['lamp_flasher', 'lamp_flasher_plug', 'lamp_turn_right', 'lamp_turn_plug_r', 'headlamps'] },
  { name: 'Passenger’s side, rear', branch: true, path: ['lamp_turn_right', some('lamp_turn_rear_f', 'G/W'), ...x07, ...tail('_r', 'lamp_turn_rear_right')] },
  { name: 'Indicators', branch: true, path: ['lamp_turn_left', 'lamp_turn_sign', 'cluster_plug_2', sign('Turn signal indicators')] },
];
const marker = s => ({ node: 'side_marker' + s, name: 'Side marker light', note: s ? 'Passenger’s side' : 'Driver’s side' }), fogLamp = s => ({ node: 'fog_lamp' + s, name: 'Fog light', note: s ? 'Passenger’s side' : 'Driver’s side' }), highBrake = { node: 'high_brake_lamp', name: 'Third brake light' };

export const colors = { B: ['black', '#1b1c1d'], BR: ['brown', '#6b4327'], G: ['green', '#1c7f3c'], GY: ['gray', '#8b9093'], L: ['blue', '#2156b5'], LG: ['light green', '#7cc53f'], O: ['orange', '#e87a1d'], P: ['pink', '#e58aa6'], R: ['red', '#c42a24'], V: ['violet', '#6b479c'], W: ['white', '#f3f3ef'], Y: ['yellow', '#efc31c'] };

export default {
  headLow: {
    name: 'Headlights, low beam', system: 'Lights', with: [...relays, ...fuses, 'wire_ground_joint_bolt'], look: [-.35, .9, .9],
    does: 'The light lever switches the ground side. It grounds the coil of the headlight relay, and the relay sends power to both headlight fuses. The low beams stay on with the high beams. If the HEAD.LH or HEAD.RH fuse blows, that side loses both beams. If the HEAD fuse blows, all headlights and the fog lights go out. If the xenon harness is fitted, the driver’s side connector switches both low beams, so a blown HEAD.LH fuse can turn off both.',
    legs: [
      ...headRelay, leverGround,
      { name: 'Driver’s side', branch: true, path: [...headLeft, 'lamp_low_plug', 'lamp_low_input', { node: 'headlamp_relay_harness', check: true }, { node: 'xenon_ballast', check: true }, { node: 'xenon_igniter', check: true }, 'headlamps'] },
      { name: 'Passenger’s side', branch: true, path: [...headRight, 'lamp_low_plug_r', { node: 'lamp_low_rest_r', note: 'Not used with the xenon harness', check: true }, { node: 'headlamps', ifFitted: 'headlights/factory' }] },
    ],
  },
  headHigh: {
    name: 'Headlights, high beam', system: 'Lights', with: [...relays, ...fuses, 'wire_ground_joint_bolt'], look: [-.35, .9, .9],
    does: 'The high beam bulbs have power as soon as the headlights are on. They light when the lever grounds the wire on their other side. Pull the lever to flash, and it grounds the headlight relay and the high beams together, even with the lights off. If the HEAD.LH fuse blows, the driver’s side high beam goes out. If the HEAD.RH fuse blows, the passenger’s side high beam and the indicator go out.',
    legs: [
      ...headRelay,
      { name: 'Driver’s side bulb', branch: true, path: [...headLeft, 'lamp_high_plug', 'headlamps'] },
      { name: 'Passenger’s side bulb', branch: true, path: [...headRight, 'lamp_high_plug_r', 'headlamps'] },
      { name: 'Bulbs to the lever', branch: true, path: ['headlamps', 'lamp_high_plug', 'lamp_high_return', ...toLever] },
      leverGround,
      { name: 'Indicator', branch: true, path: ['lamp_head_right', 'lamp_high_sign_feed', 'cluster_plug_1', sign('High beam indicator'), 'lamp_high_sign_return', 'lamp_high_return'] },
    ],
  },
  parking: {
    name: 'Parking and tail lights', system: 'Lights', with: [...relays, ...fuses, 'wire_ground_joint_bolt'], look: [.75, .85, -.5],
    does: 'The light lever grounds the coil of the parking light relay in both the parking light and the headlight position. The relay then feeds the TAIL fuse. If the TAIL fuse blows, the parking, side marker, tail, license plate and dash lights go out. If the BTN 1 fuse blows, the fog lights stop too. The headlights still work in both cases.',
    legs: [
      { name: 'Battery to the relay', path: [battery, bay('MAIN fuse, 100 A, then BTN 1 fuse, 30 A'), 'lamp_tns_feed_e', ...x08, 'lamp_tns_feed', 'lamp_tns_relay_plug', 'lamp_tns_relay'] },
      { name: 'Relay to the lever', branch: true, path: ['lamp_tns_relay', 'lamp_tns_relay_plug', 'lamp_tns_switch', ...toLever] },
      leverGround,
      { name: 'Driver’s side parking light', branch: true, path: [...tailFuse, 'lamp_park_left', 'lamp_turn_plug', 'headlamps'] },
      { name: 'Driver’s side marker light', branch: true, path: ['lamp_park_left', 'lamp_marker_plug', 'lamp_marker_socket', marker('')] },
      { name: 'Passenger’s side parking light', branch: true, path: ['lamp_park_left', 'lamp_park_right', 'lamp_turn_plug_r', 'headlamps'] },
      { name: 'Passenger’s side marker light', branch: true, path: ['lamp_park_right', 'lamp_marker_plug_r', 'lamp_marker_socket_r', marker('_r')] },
      { name: 'Driver’s side tail light', branch: true, path: ['lamp_park_left', 'lamp_tail_f', ...x07, ...tail('', 'lamp_tail_r')] },
      { name: 'Passenger’s side tail light', branch: true, path: tail('_r', 'lamp_tail_r') },
    ],
  },
  plate: {
    name: 'License plate and trunk light', system: 'Lights', with: ['lamp_plate_relay_bracket', 'lamp_ground_rear_bolts', 'wire_fuses'], look: [.6, .85, -1],
    does: 'The same two lights serve the license plate and the trunk. With the trunk shut they work with the tail lights. With the trunk open, the switch on the latch grounds the relay coil and the relay changes to constant power. If the TAIL fuse blows, they only light with the trunk open. If the ROOM fuse blows, they only light with the parking lights or headlights on.',
    legs: [
      { name: 'Trunk shut, lights on', path: [...tailFuse, { node: 'lamp_park_left', note: 'Only the first piece, at the interior fuse box' }, 'lamp_tail_f', ...x07, 'lamp_tail_r', 'lamp_plate_relay_plug', 'lamp_plate_relay'] },
      { name: 'Trunk open', path: [battery, bay('HEAD fuse, 40 A'), 'wire_f_room_feed', 'wire_fuse_block', { node: 'wire_fuse_room', note: '10 A, position 22' }, 'lamp_plate_feed_f', ...x07, 'lamp_plate_feed_r', 'lamp_plate_relay_plug', 'lamp_plate_relay'] },
      { name: 'Relay to the trunk switch', branch: true, path: ['lamp_plate_relay', 'lamp_plate_relay_plug', 'lamp_trunk_switch', 'lamp_trunk_switch_plug', 'lamp_trunk_switch_body'] },
      { name: 'Trunk switch to ground', branch: true, path: ['lamp_trunk_switch_body', 'lamp_trunk_switch_plug', 'lamp_trunk_switch_ground', 'lamp_ground_rear'] },
      { name: 'Driver’s side light', branch: true, path: ['lamp_plate_relay', 'lamp_plate_relay_plug', 'lamp_plate_power', 'lamp_plate_plug', 'lamp_plate_socket', 'lamp_plate_light'] },
      { name: 'Passenger’s side light', branch: true, path: ['lamp_plate_power', 'lamp_plate_plug_r', 'lamp_plate_socket_r', 'lamp_plate_light_r'] },
    ],
  },
  turn: {
    name: 'Turn signals', system: 'Lights', with: [...bracket, 'wire_ground_joint_bolt'], look: [.75, .85, -.5],
    does: 'The lever tells the flasher module which side to blink. The module sends the power in pulses. If the TURN fuse blows, the turn signals stop but the hazard lights still work. The flasher module gets its power through the HAZARD fuse, so check both fuses.',
    legs: [
      { name: 'Ignition switch to the lever', path: [...keyOn, fuse('TURN', '7.5 A', 13), 'lamp_turn_feed', ...toLever] },
      { name: 'Lever to the flasher module', branch: true, path: [...fromLever, 'lamp_turn_switch', 'lamp_flasher_plug', 'lamp_flasher'] },
      flasherPower, ...blinkers, flasherGround,
    ],
  },
  hazard: {
    name: 'Hazard lights', system: 'Lights', with: [...bracket, 'wire_ground_joint_bolt', 'wire_ground_dash_bolt'], look: [.75, .85, -.5],
    does: 'The hazard switch grounds one wire of the flasher module. The module then blinks all the turn signals. It always has power, so the hazard lights work without the key. If the HAZARD fuse blows, they stop.',
    legs: [
      flasherPower,
      { name: 'Flasher module to the switch', branch: true, path: ['lamp_flasher', 'lamp_flasher_plug', 'lamp_hazard_switch_f', 'wire_x06_f', 'wire_x06_i', 'lamp_hazard_switch_i', 'lamp_hazard_plug', 'dash_hazard_switch'] },
      { name: 'Switch to ground', branch: true, path: ['dash_hazard_switch', 'lamp_hazard_plug', 'lamp_hazard_ground', 'wire_ground_dash'] },
      ...blinkers, flasherGround,
    ],
  },
  brakeLights: {
    name: 'Brake lights', system: 'Lights', look: [.75, .85, -.5],
    does: 'The switch on the brake pedal is on the power side. It closes when you press the pedal and feeds all three brake lights. It works without the key. If the STOP fuse blows, all brake lights and the horn stop.',
    legs: [
      { name: 'Battery to the brake pedal', path: [battery, bay('MAIN fuse, 100 A, then STOP fuse, 15 A'), 'lamp_stop_feed_e', ...x08, 'lamp_stop_feed', 'lamp_brake_switch_plug', { node: 'pedal_brake_switch', name: 'Brake switch', note: 'Closes with the brake pedal pressed' }] },
      { name: 'Driver’s side brake light', branch: true, path: ['pedal_brake_switch', 'lamp_brake_switch_plug', 'lamp_stop_f', ...x07, ...tail('', 'lamp_stop_r')] },
      { name: 'Passenger’s side brake light', branch: true, path: tail('_r', 'lamp_stop_r') },
      { name: 'Third brake light', branch: true, path: ['lamp_stop_r', 'lamp_high_brake_plug', 'lamp_high_brake_socket', highBrake] },
    ],
  },
  reverse: {
    name: 'Back-up lights', system: 'Lights', with: ['gearbox'], look: [.75, .85, -.5],
    does: 'The switch in the transmission is on the power side. It closes in reverse and feeds both back-up lights. They need the key ON. If the METER fuse blows, the back-up lights stop and the gauges lose power too.',
    legs: [
      { name: 'Ignition switch to the transmission', path: [...keyOn, fuse('METER', '15 A', 12), 'lamp_reverse_feed_f', ...x08back, 'lamp_reverse_feed_e', 'lamp_reverse_switch_plug', 'lamp_reverse_switch'] },
      { name: 'Driver’s side back-up light', branch: true, path: ['lamp_reverse_switch', 'lamp_reverse_switch_plug', 'lamp_reverse_e', 'lamp_x17_e', 'lamp_x17_rear', ...tail('', 'lamp_reverse_r')] },
      { name: 'Passenger’s side back-up light', branch: true, path: tail('_r', 'lamp_reverse_r') },
    ],
  },
  fog: {
    name: 'Front fog lights', system: 'Lights', with: ['lamp_fog_relay_bracket', ...fuses, 'wire_ground_joint_bolt'], look: [.35, .85, .9],
    does: 'The fog lights only work with the headlights on low beam. The relay coil gets power from the driver’s side headlight wire. Its ground goes through the fog light switch and then the light lever, which grounds it only on low beam. If the F.FOG fuse blows, both fog lights go out. They also go out with the HEAD.LH fuse or the BTN 1 fuse.',
    legs: [
      { name: 'Battery to the relay', path: [battery, bay('MAIN fuse, 100 A, then BTN 1 fuse, 30 A'), 'lamp_tns_feed_e', ...x08, 'lamp_tns_feed', 'lamp_fog_feed', 'lamp_fog_relay_plug', 'lamp_fog_relay'] },
      { name: 'Headlight power to the relay coil', path: [...headLeft, 'lamp_fog_coil', 'lamp_fog_relay_plug', 'lamp_fog_relay'] },
      { name: 'Relay to the fog light switch', branch: true, path: ['lamp_fog_relay', 'lamp_fog_relay_plug', some('lamp_fog_switch_f', 'P/L'), ...x05, some('lamp_fog_switch_i', 'P/L'), 'lamp_fog_switch_plug', 'lamp_fog_switch'] },
      { name: 'Fog light switch to the lever', branch: true, path: ['lamp_fog_switch', 'lamp_fog_switch_plug', some('lamp_fog_switch_i', 'R'), ...x05back, some('lamp_fog_switch_f', 'R'), ...toLever] },
      leverGround,
      { name: 'Light in the switch', branch: true, path: ['lamp_fog_coil', ...x05, some('lamp_fog_switch_i', 'R/Y'), 'lamp_fog_switch_plug', 'lamp_fog_switch'] },
      { name: 'Driver’s side fog light', branch: true, path: ['lamp_fog_relay', 'lamp_fog_relay_plug', 'lamp_fog_power', 'wire_fuse_block', fuse('F.FOG', '15 A', 9), 'lamp_fog_left', 'lamp_fog_plug', fogLamp('')] },
      { name: 'Passenger’s side fog light', branch: true, path: ['lamp_fog_left', 'lamp_fog_right', 'lamp_fog_plug_r', fogLamp('_r')] },
    ],
  },
  frontGrounds: {
    name: 'Front lamp grounds', system: 'Lights', with: ['lamp_ground_left_bolt', 'lamp_ground_right_bolt', 'wire_ground_joint_bolt'], look: [.35, .9, .9],
    does: 'The front lights return their current to the body at one connector on each side. A wire joins both to the ground connector under the dash. If lights on one side are dim, or one bulb makes another glow, check the ground bolt on that side first. The high beam bulbs don’t end here. The light lever switches their ground.',
    legs: [
      { name: 'Driver’s side parking light and turn signal', path: ['headlamps', 'lamp_turn_plug', 'lamp_front_ground_left', 'lamp_ground_left'] },
      { name: 'Driver’s side marker light', path: [marker(''), 'lamp_marker_socket', 'lamp_marker_plug', 'lamp_front_ground_left', 'lamp_ground_left'] },
      { name: 'Driver’s side low beam', path: ['lamp_low_input', 'lamp_low_plug', 'lamp_low_ground', 'lamp_ground_left'] },
      { name: 'Driver’s side fog light', path: [fogLamp(''), 'lamp_fog_plug', 'lamp_fog_ground_left', 'lamp_ground_left'] },
      { name: 'Passenger’s side parking light and turn signal', path: ['headlamps', 'lamp_turn_plug_r', 'lamp_front_ground_right', 'lamp_ground_right'] },
      { name: 'Passenger’s side marker light', path: [marker('_r'), 'lamp_marker_socket_r', 'lamp_marker_plug_r', 'lamp_front_ground_right', 'lamp_ground_right'] },
      { name: 'Passenger’s side low beam', path: [{ node: 'lamp_low_plug_r', check: true }, 'lamp_low_ground_right', 'lamp_ground_right'] },
      { name: 'Passenger’s side fog light', path: [fogLamp('_r'), 'lamp_fog_plug_r', 'lamp_fog_ground_right', 'lamp_ground_right'] },
      { name: 'Link between the ground connectors', path: ['lamp_ground_right', { node: 'lamp_fog_ground_right', note: 'Only the last piece, at the ground connector' }, 'lamp_ground_link', 'wire_ground_joint', 'lamp_ground_link', 'lamp_ground_left'] },
    ],
  },
  rearGrounds: {
    name: 'Rear lamp grounds', system: 'Lights', with: ['lamp_ground_rear_bolts'], look: [.6, .85, -1],
    does: 'All the rear lights return their current at one place behind the package shelf. Each tail lamp has one ground wire for all of its lights. If several lights in one lamp are dim or light together, check that wire first.',
    legs: [
      { name: 'Driver’s side tail lamp', path: [{ node: 'tail_lamp', name: 'Tail lamp', note: 'Driver’s side' }, 'lamp_tail_sockets', 'lamp_tail_plug', 'lamp_rear_ground_left', 'lamp_ground_rear'] },
      { name: 'Passenger’s side tail lamp', path: [{ node: 'tail_lamp_r', name: 'Tail lamp', note: 'Passenger’s side' }, 'lamp_tail_sockets_r', 'lamp_tail_plug_r', 'lamp_rear_ground_right', 'lamp_ground_rear'] },
      { name: 'License plate lights', path: ['lamp_plate_light', 'lamp_plate_socket', 'lamp_plate_plug', 'lamp_rear_ground_right', 'lamp_ground_rear'] },
      { name: 'Third brake light', path: [highBrake, 'lamp_high_brake_socket', 'lamp_high_brake_plug', 'lamp_rear_ground_right', 'lamp_ground_rear'] },
      { name: 'Trunk light switch', path: ['lamp_trunk_switch_body', 'lamp_trunk_switch_plug', 'lamp_trunk_switch_ground', 'lamp_ground_rear'] },
    ],
  },
};
