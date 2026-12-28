// Every part the app can name, made from list.js. All fields: docs/jobs.md
import { list } from './list.js';
import details from './details.js';
import joins from './joins.js';

const parts = Object.fromEntries(list.map(({ id, name, group, out, look, axis, specs, spare, stand, file, near }) => [id, { name, nodes: [id], file, group, out, look, near, ...(axis && { axis }), ...(specs && { specs }), ...(spare && { spare }), ...(stand && { stand }) }]));
for (const id in parts) Object.assign(parts[id], details[id], joins[id]);
export default parts;
