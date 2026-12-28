// What is special about this bike beside its parts and jobs: component groups, published sizes, service intervals, and what is still needed for an accurate model.
const group = (id, name) => ({ id, name });
export default {
  // the two colors sold in the US in 2026, as they look on the material named `paint`. An estimate by eye
  paints: [{ id: 'red', name: 'Grand Prix Red', color: 0x8c0408, rough: .36, metal: .3 }, { id: 'black', name: 'Matte Black Metallic', color: 0x1b1c1f, rough: .55, metal: .5 }],
  groups: [group('frame', 'Main frame'), group('engine', 'Engine'), group('eclutch', 'E-Clutch assembly'), group('mounts', 'Engine mounting bolts'), group('fairings', 'Fairings'), group('tank', 'Fuel tank and intake'), group('seats', 'Seats'), group('front_suspension', 'Front suspension'), group('rear_suspension', 'Rear suspension'), group('brakes', 'Brakes'), group('wheels', 'Wheels and tires'), group('chain', 'Chain and sprockets'), group('exhaust', 'Exhaust'), group('radiator', 'Radiator'), group('battery', 'Battery'), group('electrical', 'Electrical and connectors'), group('rear_fender', 'Rear fender and tail'), group('controls', 'Handlebars and controls')],
  facts: [['Length', '83.8 in (2,129 mm)', null, 'spec2026'], ['Wheelbase', '57.0 in (1,448 mm)', null, 'spec2026'], ['Rake', '25.5°', null, 'spec2026'], ['Trail', '4.0 in (101 mm)', null, 'spec2026'], ['Seat height', '31.9 in (810 mm)', null, 'spec2026'], ['Front tire', '120/70-17', null, 'spec2026'], ['Rear tire', '180/55-17', null, 'spec2026'], ['Brake discs', '310 mm front, 240 mm rear', null, 'spec2026'], ['Sprockets', '15 teeth front, 42 rear', null, 'spec2026'], ['Curb weight', '466 lb', null, 'spec2026'], ['Fuel tank', '4.1 US gal (15.5 L)', null, 'spec2026']],
  // only intervals with a source. Others are added by the owner under Reminders
  // first: the first time, in miles, when it differs. The schedule counts by the odometer, so after an early first service the next is at `miles`
  service: [
    { id: 'oil', name: 'Engine oil', first: 600, miles: 8000, months: 12, ref: 'om2025' },
    { id: 'oilFilter', name: 'Oil filter', first: 600, miles: 16000, ref: 'om2025' },
    { id: 'chain', name: 'Clean, check and lube the chain', miles: 600, ref: 'om2025' },
    { id: 'brakePads', name: 'Check brake pads and fluid level', miles: 4000, ref: 'om2025' },
    { id: 'clutch', name: 'Check the clutch', miles: 4000, ref: 'om2025' },
    { id: 'air', name: 'Air filter', miles: 12000, ref: 'om2025', note: 'sooner in wet or dusty areas' },
    { id: 'plugs', name: 'Check the spark plugs', miles: 16000, ref: 'om2025', note: 'replace every 32,000 miles' },
    { id: 'valves', name: 'Check valve clearance', miles: 24000, ref: 'om2025' },
    { id: 'brakeFluid', name: 'Brake fluid', months: 24, ref: 'om2025' },
    { id: 'coolant', name: 'Radiator coolant', months: 36, ref: 'om2025' },
  ],
  // one job that resets two reminders
  pairs: { 'oil+oilFilter': 'Engine oil and filter' },
  values: [['Tire pressure, front', '36 psi (250 kPa), cold', null, 'om2025'], ['Tire pressure, rear', '42 psi (290 kPa), cold', null, 'om2025'], ['Tread depth, at least', '0.06 in (1.5 mm) front, 0.08 in (2.0 mm) rear', null, 'om2025'], ['Spark plug', 'NGK IMR9E-9HES or DENSO VUH27ES', null, 'om2025'], ['Spark plug gap', '0.03–0.04 in (0.8–0.9 mm), can’t be adjusted', null, 'om2025'], ['Idle speed', '1,250 ± 100 rpm', null, 'om2025'], ['Fuel', '86 octane (PON) or higher', null, 'om2025'], ['Brake fluid', 'Honda DOT 4', null, 'om2025'], ['Coolant', 'Pro Honda HP Coolant, 2.64 US qt (2.50 L)', null, 'om2025'], ['Drive chain', 'DID 525V11 or RK 525KRW2, 118 links', null, 'om2025'], ['Fuses', 'Main 30 A, others 30, 20, 15, 10 and 7.5 A', null, 'om2025'], ['Load, at most', '340 lb (154 kg) with rider, passenger, luggage and accessories', null, 'om2025']],
  needed: [
    ['Documents', ['2026 CBR650R E-Clutch owner’s manual, US (PDF), to confirm the 2025 values', '2026 or 2025 CBR650R service manual, US, with the E-Clutch and torque chapters', 'Parts catalog pages for fairings, fasteners and tail', 'Instruction sheet of your frame sliders, with brand and part number', 'Instruction sheet of your tail tidy, with brand and part number']],
    ['3D scans, as GLB, OBJ or PLY', ['Whole bike, upright on a stand, two rounds: hip height and from above', 'Same, with both side fairings off', 'Right side of the engine: E-Clutch unit, clutch cover and its wiring', 'Left side of the engine: front sprocket cover and chain run', 'Seats and tank off: battery, fuse box, airbox', 'Tail from below, with the stock rear fender on']],
    ['Overview photos', ['Straight left, right, front and rear, from about 15 feet, zoomed in a little', 'Four corner views and one from above', 'VIN label area and model-year label for yourself only: check that it says 2026']],
    ['Fastener photos, with a ruler beside each', ['Every fairing bolt and clip on the left, before and after it is out', 'The same on the right', 'Front and rear engine mount bolts on both sides', 'Oil drain bolt, oil filter and filler cap', 'Rear axle nut and both chain adjusters', 'Mirror mounts, from above and from behind the cowl', 'Battery terminals and strap', 'Bolts of the rear fender, from below']],
    ['Connector photos', ['Front turn signal plugs, left and right', 'Rear signal and plate light plugs', 'E-Clutch plug and its route', 'Any plug that a fairing needs undone']],
  ],
};
