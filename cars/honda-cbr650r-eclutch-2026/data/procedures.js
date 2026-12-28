// The steps of the guides. Beside the fields of docs/jobs.md: `ref`, the source of a step (sources.js), and `dir`, which way a part moves.
// The 3D motions show the idea. Which way a real part slides or hooks is not verified, and each step says so.
import { list } from './list.js';

const part = Object.fromEntries(list.map(p => [p.id, p])), ids = f => list.filter(f).map(p => p.id);
const bolts = base => ids(p => p.on === base), scale = (v, k) => v.map(x => +(x * k).toFixed(3)), unit = v => scale(v, 1 / (Math.hypot(...v) || 1));
const path = (id, far) => { const p = part[id]; return p.axis ? [scale(unit(p.axis), .7), scale(unit(p.axis), 1.2)] : [scale(unit(p.out), .5), scale(unit(p.out), far)]; };
const GUESS = 'The 3D motion is an estimate. Feel for hooks and clips, never force it.', CHECK = [['Torque', 'Needs verification for 2026', 'check']], HAND = [['Torque', 'Needs verification. Snug, by hand until then', 'check']];
const mine = v => ['Torque', v, 'check', 'mine']; // a value the owner sent, without a document behind it yet
// both from the install video of a 2024 E-Clutch bike with the owner's EvoTech brackets
const FRONT = ['Torque', '44 ft-lb (59 N·m)', 'check', 'video'], REAR = ['Torque', '29 ft-lb (39 N·m)', 'check', 'video'];
// take a part (or several that go together) off, or put it back on
const off = (id, text, o = {}, far = 3) => { const all = [id, ...(o.with || [])]; return { part: id, do: text, motion: { kind: 'pull', out: path(id, far) }, removes: all, dir: part[id].axis ? undefined : GUESS, ...o }; };
const on = (id, text, o = {}, far = 3) => { const all = [id, ...(o.with || [])]; return { part: id, do: text, motion: { kind: 'fit', out: path(id, far) }, fits: all, ...o }; };
const set = (base, text, o) => { const [first, ...rest] = bolts(base); return off(first, text, { with: rest, ...o }); }, reset = (base, text, o) => { const [first, ...rest] = bolts(base); return on(first, text, { with: rest, ...o }); };
const size = ['Size and count', 'Needs verification', 'check'], hex = ['hexKeys?', 'tray'];
const photo = { do: 'Photograph the area before you touch it.', tools: ['phone'], ref: 'general', stuck: ['Shots of every plug, hose and bolt make putting it back easy.', 'Keep them in the private photo folder.'] };
const over = ['upper_triple_clamp', 'handlebars', 'windscreen', 'display', 'clutch_lever', 'front_brake_lever', 'switch_left', 'switch_right']; // what hides the fasteners of the inner panels from above
const inside = s => [`side_fairing_${s}`, `inner_panel_${s}`, `front_turn_signal_${s}`, 'front_cowl', 'headlight']; // what hides the plug and the nut of a turn signal
const side = (s, name) => ({
  off: { name: `Take off the ${name} fairings`, safety: ['fan'], steps: [
    set(`inner_panel_${s}`, `Remove the fasteners of the ${name} inner panel.`, { seeThrough: over, tools: ['hexKeys?', 'trimTool', 'tray'], specs: [size] }),
    off(`inner_panel_${s}`, `Lift off the ${name} inner panel.`, { tools: [] }),
    set(`side_fairing_${s}`, `Remove the fasteners of the ${name} side fairing. Hold the panel as the last one comes out.`, { tools: hex, specs: [size], ref: 'forum', stuck: ['Lengths can differ. Lay the bolts out in the shape of the panel.', 'The model shows five. Count yours.'] }),
    off(`front_turn_signal_connector_${s}`, `Pull the panel out a little and unplug the ${name} turn signal.`, { seeThrough: inside(s), tools: [], ref: 'forum', stuck: ['Press the tab and pull on the plug, not on the wires.'] }, 1),
    off(`side_fairing_${s}`, `Take the ${name} side fairing off with its turn signal.`, { with: [`front_turn_signal_${s}`, `front_turn_signal_nut_${s}`], tools: ['blanket'], ref: 'forum', stuck: ['Lay it on the blanket, painted side up.'] }),
    set(`lower_fairing_${s}`, `Remove the fasteners of the ${name} lower fairing.`, { tools: ['hexKeys?', 'trimTool', 'tray'], specs: [size], ref: 'forum', stuck: ['Owners report push pins at the lower front, near the exhaust.'] }),
    off(`lower_fairing_${s}`, `Take off the ${name} lower fairing.`, { tools: ['blanket'] }),
  ] },
  on: { name: `Put the ${name} fairings back`, steps: [
    on(`lower_fairing_${s}`, `Set the ${name} lower fairing in place.`, { tools: [] }),
    reset(`lower_fairing_${s}`, `Fit the fasteners of the ${name} lower fairing.`, { tools: hex, specs: HAND }),
    on(`side_fairing_${s}`, `Hold the ${name} side fairing in place and seat its edges.`, { with: [`front_turn_signal_${s}`, `front_turn_signal_nut_${s}`], tools: [], ref: 'forum', stuck: ['Owners say the lip under the headlight has to sit right before the clips line up.'] }),
    on(`front_turn_signal_connector_${s}`, `Plug the ${name} turn signal in until it clicks.`, { seeThrough: inside(s), tools: [], ref: 'general' }, 1),
    reset(`side_fairing_${s}`, `Start every fastener of the ${name} side fairing by hand, then snug them.`, { tools: hex, specs: HAND, stuck: ['They go into plastic or thin clips. Too tight cracks the panel.'] }),
    on(`inner_panel_${s}`, `Fit the ${name} inner panel.`, { tools: [] }),
    reset(`inner_panel_${s}`, `Fit the fasteners of the ${name} inner panel.`, { seeThrough: over, tools: hex, specs: HAND }),
  ] },
});
const L = side('left', 'left'), R = side('right', 'right');
const ready = (name, safety, ...steps) => ({ name, safety, steps });
const park = { part: 'side_stand', do: 'Park on firm, level ground on the side stand. Turn the ignition off and take the key out.', tools: [], ref: 'general' };
const slider = (s, name) => { const seeThrough = [`side_fairing_${s}`]; return { name: `${name[0].toUpperCase() + name.slice(1)} side`, safety: ['engineMount'], steps: [
  { part: `engine_mount_front_${s}`, do: `Find the front and the rear engine bolt that hold the EvoTech bracket on the ${name}.`, tools: ['flashlight'], ref: 'video', seeThrough, stuck: ['Look at the video for the rear one. The 3D model only shows the front one, and its place is a guess.'] },
  off(`engine_mount_front_${s}`, `Take the engine bolts of the ${name} bracket out, in the order of EvoTech’s sheet.`, { tools: ['sockets?', 'ratchet'], specs: [['Order and sizes', 'Needs verification: EvoTech’s sheet', 'check']], ref: 'evotech', seeThrough, stuck: ['If one binds, raise or lower the jack a little. Don’t hammer it.', 'Keep the stock bolts.'] }),
  { part: `engine_hanger_${s}`, do: 'Hold the bracket in place and start both bolts by hand.', tools: ['hexKeys?'], ref: 'evotech', seeThrough, stuck: ['If a bolt doesn’t turn in by hand, take it out and line the hole up again.', 'Left and right brackets, spacers and bolts can differ.'] },
  on(`engine_mount_front_${s}`, 'Tighten the front engine bolt.', { tools: ['hexKeys?', 'torqueFt'], specs: [FRONT], ref: 'video', seeThrough }),
  { part: `engine_hanger_${s}`, do: 'Tighten the rear engine bolt.', tools: ['hexKeys?', 'torqueFt'], specs: [REAR], ref: 'video', seeThrough, stuck: ['It gets less than the front bolt. Set the wrench again.', 'Ask a Honda dealer for the 2026 value first.'] },
  on(`frame_slider_${s}`, `Fit the ${name} slider to the bracket with its bolt.`, { with: [`frame_slider_bolt_${s}`], tools: ['hexKeys?', 'torqueFt'], specs: [['Torque', 'Needs verification: EvoTech’s sheet', 'check', 'evotech']], ref: 'evotech' }),
] }; };

export default {
  readyOff: ready('Get ready', ['stable', 'off'], park, photo),
  readyWarm: ready('Get ready', ['stable', 'oilHot', 'hot'], { part: 'side_stand', do: 'Run the engine for a few minutes, stop it and let it stand on level ground.', tools: [], ref: 'general', stuck: ['Warm oil drains better. Outside or with the door open.'] }, { part: 'drain_bolt', do: 'Put the drain pan under the engine.', tools: ['drainPan', 'gloves', 'rags'], ref: 'general' }),
  readyChain: ready('Get ready', ['off', 'fingers', 'oilTire'], { part: 'side_stand', do: 'Shift into Neutral and turn the ignition off. Park on level ground.', tools: [], ref: 'om2025' }, { part: 'drive_chain', do: 'Look at the whole chain and both sprockets for damage, rust and stiff links.', tools: ['flashlight'], ref: 'om2025', specs: [['Factory chain', 'DID 525V11 or RK 525KRW2', null, 'om2025'], ['Sprockets', '15 and 42 teeth', null, 'spec2026']] }),
  readyFuel: ready('Get ready', ['fuel', 'off', 'hot'], park, photo),
  readyBody: ready('Get ready', ['stable', 'off', 'hot'], park, photo),
  readyMount: ready('Get ready', ['stable', 'engineMount', 'hot'], { do: 'Lay the EvoTech parts out by side and check them against EvoTech’s sheet for the 2024 and later bike.', tools: ['tray'], ref: 'evotech', stuck: ['The sheet is a free download on the product page. The kit for 2019 to 2023 bikes is a different one.'] }, { part: 'oil_pan', do: 'Hold the bike upright and take the weight of the engine with the jack, without lifting the bike.', tools: ['paddock', 'engineJack', 'helper'], ref: 'general', stuck: ['Spread the load with wood. The oil pan is thin.', 'A safe lifting point for this bike needs verification.'], far: 1.3 }),

  drainOil: { name: 'Drain the oil', safety: ['oilHot'], steps: [
    off('oil_filler_cap', 'Unscrew the oil fill cap with its dipstick.', { tools: [], ref: 'general' }),
    { part: 'drain_bolt', do: 'Loosen the drain bolt.', tools: ['sockets?', 'ratchet', 'gloves'], specs: [['Size', 'Needs verification', 'check']], motion: { kind: 'turn', deg: 300 }, ref: 'om2019' },
    off('drain_bolt', 'Take out the drain bolt and its sealing washer. Let the oil run out.', { tools: ['gloves'], ref: 'om2019' }),
  ] },
  changeFilter: { name: 'Change the filter', steps: [
    off('oil_filter', 'Unscrew the oil filter with the filter wrench and let the rest of the oil drain.', { tools: ['filterCap?', 'gloves'], ref: 'om2019', stuck: ['Check that the old rubber seal came off with it.'] }),
    { part: 'crankcase', do: 'Wipe the sealing face on the engine clean.', tools: ['rags'], ref: 'general', far: 1.1 },
    on('oil_filter', 'Put a thin coat of engine oil on the new seal, screw the filter on and tighten it.', { tools: ['filterCap?', 'torqueFt'], specs: [mine('19 ft-lb (26 N·m)')], ref: 'om2019' }),
    on('drain_bolt', 'Fit the drain bolt with a new sealing washer and tighten it.', { tools: ['sockets?', 'torqueFt'], specs: [mine('22 ft-lb (30 N·m)')], ref: 'om2019', stuck: ['Start it by hand. The threads in the oil pan are soft.'] }),
  ] },
  fillOil: { name: 'Fill and check', safety: ['oilTire'], supplies: ['Engine oil', 'Oil filter', 'Sealing washer'], steps: [
    { part: 'oil_filler_cap', seeThrough: ['lower_fairing_right', 'side_fairing_right'], do: 'Pour in the new oil.', tools: ['funnel'], specs: [['Oil capacity with filter change', '2.7 US qt (2.6 L)', null, 'om2025'], ['Oil capacity without filter change', '2.4 US qt (2.3 L)', null, 'om2025'], ['Oil', 'SAE 10W-30, JASO T 903 MA, API SJ or higher', null, 'om2025']], ref: 'om2025', stuck: ['Pour in a little less, then top up by the dipstick. Too much oil can damage the engine.', 'Not oil marked “Energy Conserving” or “Resource Conserving”.', 'The oil also works the wet clutch, so it has to be JASO MA.'] },
    on('oil_filler_cap', 'Screw the fill cap back on.', { tools: [], ref: 'om2025' }),
    { do: 'Idle the engine outdoors, then turn the ignition off and wait.', tools: [], specs: [['Idle', '3 to 5 minutes', null, 'om2025'], ['Wait', '2 to 3 minutes', null, 'om2025']], ref: 'om2025' },
    off('oil_filler_cap', 'Have a helper hold the bike upright on level ground. Unscrew the dipstick and wipe it clean.', { tools: ['helper', 'rags'], ref: 'om2025' }),
    on('oil_filler_cap', 'Put the dipstick in until it seats, but don’t screw it in. Take it out and read it.', { tools: ['helper'], specs: [['Engine oil level check', 'Between the lower and the upper mark on the dipstick', null, 'om2025']], ref: 'om2025', stuck: ['Low: add a little oil and measure again. Never go above the upper mark.'] }),
    { part: 'oil_filler_cap', do: 'Screw the dipstick back in firmly by hand.', tools: ['rags'], ref: 'om2025' },
    { part: 'drain_bolt', do: 'Look for leaks at the drain bolt and the filter, and wipe everything dry.', tools: ['flashlight', 'rags'], ref: 'general' },
  ] },

  cleanChain: { name: 'Clean and lubricate', safety: ['fingers', 'oilTire'], supplies: ['Chain cleaner for O-ring chains', 'Pro Honda HP Chain Lube or equal'], steps: [
    { part: 'drive_chain', do: 'Clean the chain and sprockets with a cloth and O-ring-safe chain cleaner. Turn the rear wheel by hand as you go.', tools: ['rags', 'chainBrush', 'gloves', 'paddock'], specs: [['Never use', 'Steam, high pressure, wire brush, gasoline or benzene', null, 'om2025']], ref: 'om2025', stuck: ['Those damage the seals that hold the grease in the chain.', 'A neutral detergent works too.'] },
    { part: 'drive_chain', do: 'Wipe the chain dry.', tools: ['rags'], ref: 'om2025' },
    { part: 'drive_chain', do: 'Lubricate the chain along its whole length.', tools: ['gloves'], specs: [['Lube', 'Pro Honda HP Chain Lube or equal, for O-ring chains', null, 'om2025']], ref: 'om2025' },
    { part: 'rear_tire', do: 'Wipe off what is too much, and keep the tire and brake disc clean.', tools: ['rags'], ref: 'general' },
  ] },
  measureSlack: { name: 'Measure the slack', steps: [
    { part: 'drive_chain', do: 'With the bike on its side stand in Neutral, push the lower chain run down at the end of the chain slider. Measure the gap between the chain and the swingarm.', tools: ['ruler'], specs: [['Slack, gap to the swingarm', '1 11/16 to 1 7/8 in (43 to 48 mm)', null, 'om2025'], ['Don’t ride above', '2 1/16 in (53 mm)', null, 'om2025']], ref: 'om2025', stuck: ['This is the gap to the swingarm, not how far the chain moves up and down. Other guides measure it differently, so their numbers don’t fit here.'] },
    { part: 'rear_wheel', do: 'Roll the bike a little and measure again at several points of the chain.', tools: ['ruler', 'helper'], ref: 'om2025', stuck: ['If the slack changes a lot, links may be kinked and binding.'] },
  ] },
  adjustChain: { name: 'Adjust', steps: [
    { part: 'rear_axle_nut', do: 'Loosen the rear axle nut.', tools: ['sockets?', 'ratchet'], specs: [['Size', 'Needs verification', 'check']], motion: { kind: 'turn', deg: 200 }, ref: 'om2019' },
    { part: 'chain_adjuster_left', with: ['chain_adjuster_right'], do: 'Loosen the lock nuts on both adjusters.', tools: ['wrenches?'], ref: 'om2019' },
    { part: 'chain_adjuster_left', do: 'Turn both adjusting bolts by the same amount until the slack is right.', tools: ['wrenches?', 'ruler'], specs: [['Slack, gap to the swingarm', '1 11/16 to 1 7/8 in (43 to 48 mm)', null, 'om2025'], ['Which way to turn', 'Needs verification', 'check']], ref: 'om2019', stuck: ['Small turns: a quarter on one side, then the same on the other.'] },
    { part: 'chain_adjuster_right', do: 'Compare the marks on both sides of the swingarm. They have to be the same.', tools: ['flashlight'], ref: 'om2019', stuck: ['If the wear mark is in the red zone with the slack right, the chain is worn out.'] },
  ] },
  tightenAxle: { name: 'Tighten and check', safety: ['axle'], steps: [
    { part: 'rear_axle_nut', do: 'Tighten the rear axle nut.', tools: ['sockets?', 'torqueFt'], specs: [mine('72 ft-lb (98 N·m)')], motion: { kind: 'turn', deg: -200 }, ref: 'om2019' },
    { part: 'chain_adjuster_left', with: ['chain_adjuster_right'], do: 'Hold the adjusting bolts and tighten both lock nuts.', tools: ['wrenches?', 'torqueFt'], specs: [mine('20 ft-lb (27 N·m)')], ref: 'om2019' },
    { part: 'drive_chain', do: 'Measure the slack once more and turn the wheel. It has to turn freely.', tools: ['ruler'], specs: [['Slack, gap to the swingarm', '1 11/16 to 1 7/8 in (43 to 48 mm)', null, 'om2025']], ref: 'om2025' },
    { part: 'rear_brake_pedal', do: 'Pump the rear brake until it feels firm, before you ride.', tools: [], ref: 'general' },
  ] },

  seatOff: { name: 'Take off the front seat', steps: [
    off('passenger_seat', 'Put the ignition key in the seat lock and turn it clockwise. Pull the rear seat up and back.', { tools: [], ref: 'om2025' }),
    off('rider_seat_bolt_left', 'Remove the two mounting bolts at the back of the front seat.', { with: ['rider_seat_bolt_right'], tools: hex, specs: [['Bolts', '2', null, 'om2025'], ['Size', 'Needs verification', 'check']], ref: 'om2025', stuck: ['Look in the tool kit under the rear seat first.'] }),
    off('rider_seat', 'Pull the front seat back and up.', { tools: [], ref: 'om2025' }),
  ] },
  seatOn: { name: 'Put the seats back', steps: [
    on('rider_seat', 'Slide the tab of the front seat into its recess and set the seat down.', { tools: [], ref: 'om2025' }),
    on('rider_seat_bolt_left', 'Fit both mounting bolts and tighten them securely. Pull the seat up lightly to test it.', { with: ['rider_seat_bolt_right'], tools: hex, specs: HAND, ref: 'om2025' }),
    on('passenger_seat', 'Slide in the tabs of the rear seat and push its back edge down until it locks. Pull it up lightly to test it.', { tools: [], ref: 'om2025', stuck: ['It locks by itself. Don’t leave the key under it.'] }),
  ] },
  batteryRemove: { name: 'Take out the battery', safety: ['battery', 'batteryGas'], steps: [
    off('battery_strap', 'Unhook the rubber strap.', { tools: [], ref: 'om2025' }),
    off('battery_terminal_negative', 'Take the negative (−) cable off.', { tools: ['screwdriver?'], specs: [['Order', 'First off, last on', null, 'om2025']], ref: 'om2025', stuck: ['Tuck it away so that it can’t spring back.', 'Don’t drop the terminal nut.'] }, 1.2),
    off('battery_terminal_positive', 'Take the positive (+) cable off.', { tools: ['screwdriver?'], ref: 'om2025' }, 1.2),
    off('battery', 'Lift the battery out. Watch the terminal nuts.', { tools: ['gloves', 'glasses'], specs: [['Type', 'FTZ10S or YTZ10, 12 V 8.6 Ah', null, 'om2025']], ref: 'om2025' }),
  ] },
  batteryFit: { name: 'Fit the battery', safety: ['battery'], steps: [
    on('battery', 'Set the battery in the same way round.', { tools: ['gloves'], specs: [['Type', 'FTZ10S or YTZ10, 12 V 8.6 Ah', null, 'om2025']], ref: 'om2025' }),
    on('battery_terminal_positive', 'Connect the positive (+) cable and tighten its screw.', { tools: ['screwdriver?'], specs: HAND, ref: 'om2025' }, 1.2),
    on('battery_terminal_negative', 'Connect the negative (−) cable last and tighten its screw.', { tools: ['screwdriver?'], specs: HAND, ref: 'om2025' }, 1.2),
    on('battery_strap', 'Hook the rubber strap over the battery.', { tools: [], ref: 'om2025' }),
  ] },
  batteryCheck: { name: 'Check', steps: [{ part: 'display', do: 'Turn the ignition on, look for warnings and set the clock.', tools: [], ref: 'om2025', stuck: ['If a light for the E-Clutch, ABS or engine stays on, don’t ride. Look it up in the owner’s manual.'] }] },

  innerOff: { name: 'Free the tank', steps: ['left', 'right'].flatMap(s => [set(`inner_panel_${s}`, `Remove the fasteners of the ${s} inner panel.`, { seeThrough: over, tools: hex, specs: [size], ref: 'forum' }), off(`inner_panel_${s}`, `Lift off the ${s} inner panel.`, { tools: [], ref: 'forum' })]) },
  innerOn: { name: 'Fit the panels', steps: ['left', 'right'].flatMap(s => [on(`inner_panel_${s}`, `Fit the ${s} inner panel.`, { tools: [] }), reset(`inner_panel_${s}`, `Fit the fasteners of the ${s} inner panel.`, { seeThrough: over, tools: hex, specs: HAND })]) },
  tankLift: { name: 'Move the tank', safety: ['fuel'], steps: [
    off('tank_bolt_front', 'Remove the tank bolts.', { with: ['tank_bolt_rear'], tools: ['sockets?', 'ratchet', 'tray'], specs: [size], ref: 'forum' }),
    off('fuel_tank', 'Raise the tank and prop it safely. The model takes it away so that you can see the airbox.', { with: ['fuel_cap'], tools: ['helper', 'blanket'], ref: 'forum', stuck: ['Owners prop it up with the fuel line on. Don’t pull on the line.', 'Undoing the fuel line needs the service manual: it is under pressure.'] }),
  ] },
  filterSwap: { name: 'Change the filter', steps: [
    set('airbox_cover', 'Remove the screws of the airbox cover.', { tools: ['screwdriver?', 'tray'], specs: [size], ref: 'forum' }),
    off('airbox_cover', 'Lift the cover off. Move the hoses aside, one at a time.', { tools: [], ref: 'forum' }),
    off('air_filter', 'Lift the old filter out.', { tools: [], ref: 'forum' }),
    { part: 'airbox', do: 'Wipe the airbox clean. Nothing may fall into the intake.', tools: ['rags', 'flashlight'], ref: 'general' },
    on('air_filter', 'Lay the new filter in, the same way up.', { tools: [], ref: 'general' }),
    on('airbox_cover', 'Set the cover down flat and put the hoses back.', { tools: [], ref: 'general' }),
    reset('airbox_cover', 'Fit all the screws of the cover.', { tools: ['screwdriver?'], specs: HAND, ref: 'general' }),
  ] },
  tankDown: { name: 'Lower the tank', safety: ['fuel'], steps: [
    on('fuel_tank', 'Lower the tank. No hose or cable may be pinched.', { with: ['fuel_cap'], tools: ['helper', 'flashlight'], ref: 'general' }),
    on('tank_bolt_front', 'Fit the tank bolts and tighten them.', { with: ['tank_bolt_rear'], tools: ['sockets?', 'torqueFt'], specs: CHECK }),
    { part: 'fuel_line', seeThrough: ['fuel_tank', 'side_fairing_left', 'inner_panel_left'], do: 'Turn the ignition on, look and smell for fuel leaks, then start the engine.', tools: ['flashlight'], ref: 'general', stuck: ['If you smell gasoline, turn it off and find the leak first.'] },
  ] },

  fairingLeftOff: L.off, fairingLeftOn: L.on, fairingRightOff: R.off, fairingRightOn: R.on,
  fairingCheck: { name: 'Check', safety: ['lights'], steps: [{ part: 'front_turn_signal_left', with: ['front_turn_signal_right'], do: 'Test both turn signals. Turn the handlebars from stop to stop: nothing may touch.', tools: [], ref: 'general' }] },
  mirrorOff: { name: 'Take the mirror off', steps: [
    { part: 'mirror_left', do: 'Fold the mirror in and look from behind and below for how it is held.', tools: ['flashlight'], ref: 'general', specs: [['How it is held', 'Needs verification', 'check']] },
    set('mirror_left', 'Undo the fasteners while you hold the mirror.', { seeThrough: ['mirror_left', 'front_cowl', 'windscreen'], tools: ['wrenches?', 'hexKeys?'], specs: [size] }),
    off('mirror_left', 'Lift the mirror off, with its rubber pad if it has one.', { tools: ['blanket'] }),
  ] },
  mirrorOn: { name: 'Put the mirror back', safety: ['mirrors'], steps: [
    on('mirror_left', 'Set the mirror on its mount, pad in place.', { tools: [] }),
    reset('mirror_left', 'Fit the fasteners and tighten them.', { seeThrough: ['mirror_left', 'front_cowl', 'windscreen'], tools: ['hexKeys?', 'torqueFt'], specs: [mine('7 ft-lb (10 N·m)')] }),
    { part: 'mirror_left', do: 'Line up the index mark on the mirror arm with the mark on its base. Then sit on the bike and set the glass.', tools: [], ref: 'om2025' },
  ] },
  signalOff: { name: 'Take the signal out', steps: [
    { part: 'side_fairing_left', do: 'Lay the fairing on the blanket, inner side up.', tools: ['blanket'], fits: ['side_fairing_left', 'front_turn_signal_left', 'front_turn_signal_nut_left'], ref: 'general', stuck: ['The model shows the panel in its place, to keep left and right clear.'] },
    off('front_turn_signal_nut_left', 'Undo what holds the signal on the inside of the panel.', { tools: ['wrenches?'], specs: [size], seeThrough: inside('left') }, 1),
    off('front_turn_signal_left', 'Pull the signal out to the outside and thread its wire through.', { tools: [] }),
  ] },
  signalOn: { name: 'Fit the new signal', steps: [
    { do: 'Compare the new signal with the old one: plug, stem and wire colors.', tools: ['multimeter'], specs: [['Wire colors', 'Needs verification', 'check']], ref: 'general', stuck: ['If the plug doesn’t match, stop. Don’t cut the bike’s wiring.'] },
    on('front_turn_signal_left', 'Thread the wire through the panel and seat the signal.', { tools: [] }),
    on('front_turn_signal_nut_left', 'Fit the fastener on the inside.', { tools: ['wrenches?'], specs: HAND, seeThrough: inside('left'), removes: [] }, 1),
    { part: 'side_fairing_left', do: 'Carry the fairing back to the bike.', tools: [], removes: ['side_fairing_left', 'front_turn_signal_left', 'front_turn_signal_nut_left'], ref: 'general' },
  ] },
  signalCheck: { name: 'Check', safety: ['lights'], steps: [{ part: 'front_turn_signal_left', do: 'Test the left and right signals and the hazard lights.', tools: [], ref: 'general', stuck: ['If they blink fast, the new signal draws less power than the old one.'] }] },

  sliderLeft: slider('left', 'left'), sliderRight: slider('right', 'right'),
  sliderCheck: { name: 'Check', steps: [
    { part: 'frame_slider_right', with: ['frame_slider_left'], do: 'Turn the handlebars from stop to stop and check that the sliders touch no hose, wire or panel.', tools: ['flashlight'], ref: 'general' },
    { part: 'oil_pan', do: 'Lower the jack. After the first ride, check the engine bolts with the torque wrench again.', tools: ['torqueFt'], specs: [['Torque, front bolt', ...FRONT.slice(1)], ['Torque, rear bolt', ...REAR.slice(1)]], ref: 'general', far: 1.3 },
  ] },
  seatsOff: { name: 'Open the tail', steps: [
    off('passenger_seat', 'Put the ignition key in the seat lock and turn it clockwise. Pull the rear seat up and back.', { tools: [], ref: 'om2025' }),
    { part: 'rear_signal_connectors', do: 'Find the plugs of the turn signals and the plate light. Mark which is which.', tools: ['phone', 'paintMarker'], ref: 'general', seeThrough: ['tail_cowl_left', 'tail_cowl_right'] },
    off('rear_signal_connectors', 'Unplug them one by one.', { tools: [], ref: 'general', stuck: ['Press the tab and pull on the plug, not on the wires.'] }, 1),
  ] },
  fenderOff: { name: 'Take the rear fender off', steps: [
    set('rear_fender', 'Hold the fender and remove its bolts from below.', { seeThrough: ['rear_fender', 'tail_cowl_left', 'subframe'], tools: ['hexKeys?', 'sockets?', 'helper', 'tray'], specs: [size] }),
    off('rear_fender', 'Lower the fender with its wires, plate holder and signals.', { with: ['license_plate_bracket', 'license_plate_light', 'rear_turn_signal_left', 'rear_turn_signal_right'], tools: ['helper'] }),
  ] },
  tidyOn: { name: 'Fit the tail tidy', safety: ['lights'], steps: [
    { do: 'On the bench, take both stock turn signals off the old fender. Label them left and right.', tools: ['wrenches?', 'paintMarker', 'phone'], ref: 'general', stuck: ['Photograph how each wire runs, and keep every rubber, spacer and nut.', 'Pull the wires out with their plugs on. Don’t cut them off the signals.'] },
    { do: 'Hold a stock signal in the hole of the tail tidy. It has to sit flat and not turn.', tools: ['ruler'], specs: [['Stock signals fit this bracket', 'Needs verification', 'check']], ref: 'general', stuck: ['Your version of the kit is sold with its own signals. The seller lists another version for the stock ones, so the holes may differ.', 'If they don’t fit, ask the seller for the stock-signal bracket or adapters.'] },
    { do: 'Fit the stock signals, the kit’s plate light and your plate to the tail tidy.', tools: ['wrenches?', 'hexKeys?'], ref: 'general', stuck: ['Keep all stock parts together in a bag. You may want them for an inspection or a sale.'] },
    on('tail_tidy', 'Hold the tail tidy in place and thread the wires up through it.', { with: ['license_plate_light', 'rear_turn_signal_left', 'rear_turn_signal_right'], tools: ['helper'], ref: 'kibernix', stuck: ['Keep the wires away from the tire and sharp edges.'] }),
    reset('rear_fender', 'Start all bolts by hand, line the plate up, then tighten them.', { seeThrough: ['tail_tidy', 'tail_cowl_left', 'subframe'], tools: ['hexKeys?', 'sockets?'], specs: [['Torque', 'Needs verification: ask the seller', 'check', 'kibernix']] }),
    on('rear_signal_connectors', 'Plug the stock signals into the bike’s own plugs, and the plate light into the kit’s harness.', { tools: ['multimeter'], specs: [['Wire colors', 'Needs verification', 'check']], ref: 'general', stuck: ['If the plate light can’t join in without the kit’s signals, change the kit’s harness, never the bike’s plugs.', 'Any joint needs solder or a sealed crimp, and heat shrink. Test it before you close the tail.', 'Turn the ignition off before you plug or unplug anything.'] }, 1),
  ] },
  seatsOn: { name: 'Close the tail', steps: [on('passenger_seat', 'Slide in the tabs of the rear seat and push its back edge down until it locks. Pull it up lightly to test it.', { tools: [], ref: 'om2025' })] },
  tailCheck: { name: 'Check', safety: ['lights'], steps: [
    { part: 'tail_light', do: 'Test the tail light, brake light, both signals and the plate light.', tools: ['helper'], ref: 'general', stuck: ['A signal blinks fast or not at all: check its plug first, then ask the seller.'] },
    { part: 'rear_tire', do: 'Push the tail down hard. The tire may not touch the plate or the wires.', tools: ['helper'], ref: 'general' },
  ] },
};
