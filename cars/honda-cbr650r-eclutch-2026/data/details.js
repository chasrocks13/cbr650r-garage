// What each part does. The text is in list.js.
import { list } from './list.js';
export default Object.fromEntries(list.map(p => [p.id, { does: p.does }]));
