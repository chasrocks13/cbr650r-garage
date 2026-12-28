// What sits on what. From list.js.
import { list } from './list.js';
export default Object.fromEntries(list.filter(p => p.on).map(p => [p.id, { on: [p.on] }]));
