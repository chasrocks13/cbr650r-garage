// Circuits: what is wired to what, stop by stop.
// legs: each leg is a list of 3D object names in the order the current takes. A leg with `branch` starts at an object of another leg, which is not listed again.
// A stop is an object name, or { node, name, note, check, colors }: `name` and `note` for what has no part of its own, `check` = still to be confirmed on the car, `colors` = only these wires of a bundle.
// with: more objects that stay in the picture, without a line in the list.
// look: from where the circuit is seen, [driver's side, up, forward].
const some = (node, ...colors) => ({ node, colors }), bay = note => ({ node: 'fuse_box', note }), fuse = (name, amps, position) => ({ node: 'wire_fuses', name: name + ' fuse', note: `${amps}, position ${position}` });
const key = note => ({ name: 'Ignition switch', note }), terminalB = { node: 'pwr_starter_boot', note: 'On terminal B of the starter. Always on, even with the key off' }, starter = { node: 'pwr_starter', note: 'Turns the engine' };
const interlock = { node: 'pedal_interlock_switch', name: 'Starter interlock switch', note: 'Closes with the clutch pedal down' }, strap = { name: 'Ground connection from the engine to the body', check: true }, body = { name: 'Car body', note: 'Every ground wire ends here' };
const x08 = ['pwr_x08_e', 'pwr_x08_f'], x08back = ['pwr_x08_f', 'pwr_x08_e'], x04 = ['pwr_x04_f', 'pwr_x04_em'], x04back = ['pwr_x04_em', 'pwr_x04_f'];
const toStarter = ['pwr_battery', 'pwr_battery_plus', 'pwr_cable_battery_end', 'pwr_cable_battery', terminalB], toBattery = [body, 'pwr_ground_battery_bolt', 'pwr_ground_battery', 'pwr_battery_minus', 'pwr_battery'];
const holds = ['pwr_battery_tray', 'pwr_battery_mounts', 'pwr_battery_clamp', 'pwr_battery_clamp_bolt'], studs = ['pwr_starter_nut'];

export const colors = { B: ['black', '#1b1c1d'], BR: ['brown', '#6b4327'], G: ['green', '#1c7f3c'], GY: ['gray', '#8b9093'], L: ['blue', '#2156b5'], LG: ['light green', '#7cc53f'], O: ['orange', '#e87a1d'], P: ['pink', '#e58aa6'], R: ['red', '#c42a24'], V: ['violet', '#6b479c'], W: ['white', '#f3f3ef'], Y: ['yellow', '#efc31c'] };

export default {
  startCable: {
    name: 'Starting: battery cable', system: 'Starting', with: [...holds, ...studs, 'pwr_starter_bolts', 'pwr_starter_bolt_nut'], look: [-.75, .85, -.5],
    does: 'One thick cable takes battery power to the starter. The magnetic switch on the starter connects it to the motor when the start signal arrives. No fuse protects this cable, so disconnect the battery before you work on it.',
    legs: [
      { path: ['pwr_battery', 'pwr_battery_plus', 'pwr_cable_battery_end', 'pwr_cable_battery', 'pwr_starter_boot', starter] },
      { name: 'Back to the battery', branch: true, path: ['pwr_starter', 'pwr_starter_housing', { node: 'gearbox', name: 'Transmission and engine', note: 'The metal carries the current' }, strap, ...toBattery] },
    ],
  },
  startKey: {
    name: 'Starting: key to starter', system: 'Starting', with: ['wire_fuses', ...studs], look: [-.5, 1, .7],
    does: 'With the key at START and the clutch pedal down, 12 V goes to terminal S of the starter. The switch on the clutch pedal stops the signal while the pedal is up. If the MAIN or IG KEY fuse blows, the starter gets no signal.',
    legs: [
      { name: 'Battery to the ignition switch', path: [{ name: 'Battery', note: 'In the trunk' }, bay('MAIN fuse, 100 A, then IG KEY fuse, 60 A'), 'wire_f_key_feed', 'wire_x03', key('START position')] },
      { name: 'Ignition switch to the clutch pedal', path: [key('START position'), 'wire_x03', 'pwr_start_key', 'pwr_interlock_plug', interlock] },
      { name: 'Clutch pedal to the starter', branch: true, path: ['pedal_interlock_switch', 'pwr_interlock_plug', 'pwr_start_f', ...x08back, 'pwr_start_e', 'pwr_starter_plug', starter] },
      { name: 'Bulb check while the starter runs', branch: true, path: ['pwr_start_key', 'pwr_start_sense', 'wire_fuse_block', fuse('ST SIG', '7.5 A', 5), 'pwr_start_cluster', 'cluster_plug_1', { name: 'Brake warning light', note: 'In the gauge cluster' }] },
    ],
  },
  charging: {
    name: 'Charging', system: 'Charging', with: ['pwr_alt_nut', ...studs, 'pwr_starter', 'pwr_pcm_bracket', 'pwr_x04_bracket'], look: [-.75, .85, .5],
    does: 'While the engine runs, the alternator supplies the car and charges the battery. The charging current goes through the MAIN fuse and back along the battery cable. If the MAIN fuse blows, the battery no longer charges. The engine computer controls the alternator.',
    legs: [
      { name: 'Alternator to the battery', path: ['alternator', 'pwr_alt_ring', 'pwr_charge', bay('MAIN fuse, 100 A'), 'pwr_cable_fuse', terminalB, 'pwr_cable_battery', 'pwr_cable_battery_end', 'pwr_battery_plus', 'pwr_battery'] },
      { name: 'Alternator output, reported to the engine computer', branch: true, path: ['alternator', 'pwr_alt_plug', some('pwr_alt_control_e', 'GY'), ...x08, some('pwr_alt_control_f', 'GY'), ...x04, some('pwr_alt_control_em', 'GY'), 'pwr_pcm_plug', 'pwr_pcm'] },
      { name: 'Control signal to the alternator', branch: true, path: ['pwr_pcm', 'pwr_pcm_plug', some('pwr_alt_control_em', 'GY/R'), ...x04back, some('pwr_alt_control_f', 'GY/R'), ...x08back, some('pwr_alt_control_e', 'GY/R'), 'pwr_alt_plug', 'alternator'] },
      { name: 'Charge warning light', path: [{ name: 'Charge warning light', note: 'In the gauge cluster, 12 V with the key ON' }, 'cluster_plug_2', 'pwr_charge_lamp_f', ...x04, 'pwr_charge_lamp_em', 'pwr_pcm_plug', { node: 'pwr_pcm', note: 'Grounds the wire to turn on the light' }] },
    ],
  },
  mainPower: {
    name: 'Main power to the fuse boxes', system: 'Power supply', with: ['wire_fuses', ...studs, 'pwr_starter'], look: [-.75, .85, -.5],
    does: 'Battery power reaches the engine bay fuse box by way of the starter terminal. The MAIN fuse feeds most of the car. The HEAD and FUEL INJ fuses are connected ahead of it. If the MAIN fuse blows, the headlights still have power, but the ignition switch does not.',
    legs: [
      { name: 'Battery to the engine bay fuse box', path: [...toStarter, 'pwr_cable_fuse', bay('MAIN 100 A, HEAD 40 A, FUEL INJ 30 A')] },
      { name: 'Always on, through MAIN', path: [bay('MAIN fuse, 100 A, then BTN 2 fuse, 20 A'), 'wire_f_feed', { node: 'wire_fuse_block', note: 'AUDIO, D.LOCK and HAZARD fuses' }] },
      { name: 'Always on, ahead of MAIN', path: [bay('HEAD fuse, 40 A'), 'wire_f_room_feed', { node: 'wire_fuse_block', note: 'ROOM and DEFOG fuses' }] },
      { name: 'Ignition switch', path: [bay('MAIN fuse, 100 A, then IG KEY fuse, 60 A'), 'wire_f_key_feed', 'wire_x03', key('Steering column')] },
      { name: 'Key at ACC or ON', path: [key('ACC contact'), 'wire_x03', 'wire_f_key', { node: 'wire_fuse_block', note: 'RADIO and CIGAR fuses' }] },
      { name: 'Key ON, first contact', path: [key('IG1 contact'), 'wire_x03', { name: 'Ignition supply wire', colors: ['L'] }, { node: 'wire_fuse_block', note: 'TURN, METER, ENGINE and A/B fuses' }] },
      { name: 'Key ON, second contact', path: [key('IG2 contact'), 'wire_x03', 'wire_f_window_feed', { node: 'wire_fuse_block', note: 'P.WIND, WIPER and A/C fuses' }] },
    ],
  },
  batteryGround: {
    name: 'Battery ground', system: 'Power supply', with: [...holds, 'pwr_battery_plus'], look: [-.6, .9, -.7],
    does: 'The metal body carries current back to the battery. One cable joins the body to the negative post. A loose or rusty ground makes the starter turn slowly and the lights dim.',
    legs: [
      { name: 'Body to the battery', path: toBattery },
      { name: 'Starter', path: ['pwr_starter', 'pwr_starter_housing', { node: 'gearbox', name: 'Transmission and engine', note: 'The metal carries the current' }, strap, body] },
      { name: 'Alternator', path: ['alternator', { node: 'engine_block', name: 'Engine block', note: 'The metal carries the current' }, strap, body] },
    ],
  },
};
