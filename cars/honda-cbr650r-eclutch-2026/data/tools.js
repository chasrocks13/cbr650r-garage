// The tools that the steps use. A ? after the id in a step means that the size isn't verified for this bike.
import known from '../../../data/tools.js';

const use = ['ratchet', 'torqueFt', 'drainPan', 'funnel', 'ruler', 'trimTool', 'flashlight', 'rags', 'gloves', 'glasses', 'paintMarker', 'helper', 'multimeter', 'blanket'];
export default {
  hexKeys: { name: 'Hex keys or hex bit sockets, metric' },
  sockets: { name: 'Socket set, metric' },
  wrenches: { name: 'Wrench set, metric' },
  screwdriver: { name: 'Screwdriver that fits the screw, JIS or Phillips' },
  filterCap: { name: 'Oil filter wrench that fits the Honda filter' },
  paddock: { name: 'Rear paddock stand' },
  engineJack: { name: 'Jack with a wide pad or wood block' },
  tray: { name: 'Parts tray with labels' },
  phone: { name: 'Phone or camera' },
  zipTies: { name: 'Small zip ties' },
  chainBrush: { name: 'Soft chain brush, no wire' },
  ...Object.fromEntries(use.map(id => [id, known[id]])),
};
