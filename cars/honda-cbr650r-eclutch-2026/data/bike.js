// What is special about this bike beside its parts and jobs: component groups, published sizes, service intervals, and what is still needed for an accurate model.
const group = (id, name) => ({ id, name });
export default {
  // the two colors sold in the US in 2026, as they look on the material named `paint`. An estimate by eye
  paints: [{ id: 'red', name: 'Grand Prix Red', color: 0x8c0408, rough: .36, metal: .3 }, { id: 'black', name: 'Matte Black Metallic', color: 0x1b1c1f, rough: .55, metal: .5 }],
  groups: [group('frame', 'Main frame'), group('engine', 'Engine'), group('eclutch', 'E-Clutch assembly'), group('mounts', 'Engine mounting bolts'), group('fairings', 'Fairings'), group('tank', 'Fuel tank and intake'), group('seats', 'Seats'), group('front_suspension', 'Front suspension'), group('rear_suspension', 'Rear suspension'), group('brakes', 'Brakes'), group('wheels', 'Wheels and tires'), group('chain', 'Chain and sprockets'), group('exhaust', 'Exhaust'), group('radiator', 'Radiator'), group('battery', 'Battery'), group('electrical', 'Electrical and connectors'), group('rear_fender', 'Rear fender and tail'), group('controls', 'Handlebars and controls')],
  facts: [['Length', '83.8 in (2,129 mm)', null, 'spec2026'], ['Wheelbase', '57.0 in (1,448 mm)', null, 'spec2026'], ['Rake', '25.5°', null, 'spec2026'], ['Trail', '4.0 in (101 mm)', null, 'spec2026'], ['Seat height', '31.9 in (810 mm)', null, 'spec2026'], ['Front tire', '120/70-17', null, 'spec2026'], ['Rear tire', '180/55-17', null, 'spec2026'], ['Brake discs', '310 mm front, 240 mm rear', null, 'spec2026'], ['Sprockets', '15 teeth front, 42 rear', null, 'spec2026'], ['Curb weight', '466 lb', null, 'spec2026'], ['Fuel tank', '4.1 US gal (15.5 L)', null, 'spec2026']],
  // only intervals with a source. Others are added by the owner under Reminders
  service: [
    { id: 'oil', name: 'Engine oil', months: 12, ref: 'om2025', note: 'also by miles, look those up in the maintenance schedule' },
    { id: 'coolant', name: 'Radiator coolant', months: 36, ref: 'om2025' },
  ],
  needed: [
    ['Documents', ['2026 CBR650R E-Clutch owner’s manual, US (PDF)', '2026 or 2025 CBR650R service manual, US, with the E-Clutch and torque chapters', 'Parts catalog pages for fairings, fasteners and tail', 'Instruction sheet of your frame sliders, with brand and part number', 'Instruction sheet of your tail tidy, with brand and part number']],
    ['3D scans, as GLB, OBJ or PLY', ['Whole bike, upright on a stand, two rounds: hip height and from above', 'Same, with both side fairings off', 'Right side of the engine: E-Clutch unit, clutch cover and its wiring', 'Left side of the engine: front sprocket cover and chain run', 'Seats and tank off: battery, fuse box, airbox', 'Tail from below, with the stock rear fender on']],
    ['Overview photos', ['Straight left, right, front and rear, from about 15 feet, zoomed in a little', 'Four corner views and one from above', 'VIN label area and model-year label for yourself only: check that it says 2026']],
    ['Fastener photos, with a ruler beside each', ['Every fairing bolt and clip on the left, before and after it is out', 'The same on the right', 'Front and rear engine mount bolts on both sides', 'Oil drain bolt, oil filter and filler cap', 'Rear axle nut and both chain adjusters', 'Mirror mounts, from above and from behind the cowl', 'Battery terminals and strap', 'Bolts of the rear fender, from below']],
    ['Connector photos', ['Front turn signal plugs, left and right', 'Rear signal and plate light plugs', 'E-Clutch plug and its route', 'Any plug that a fairing needs undone']],
  ],
};
