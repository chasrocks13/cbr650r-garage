// The user's own records, kept by js/saved.js: in this browser, and in their Claude account where the page has one. A backup can be copied out and pasted back.
import { h, fill, money, miles, today, badge } from './ui.js';
import { jobs } from '../js/car.js';
import { store, savedIn } from '../js/saved.js';

const KINDS = {
  log: { name: 'Log', one: 'log entry', cost: 'Service', fields: [['date', 'Date', 'date', 1], ['miles', 'Odometer, miles', 'number'], ['title', 'What was done', 'text', 1], ['service', 'Resets this reminder', 'service'], ['cost', 'Cost, $', 'money'], ['notes', 'Notes', 'area']] },
  mileage: { name: 'Mileage', one: 'odometer reading', fields: [['date', 'Date', 'date', 1], ['miles', 'Odometer, miles', 'number', 1]] },
  reminders: { name: 'Reminders', one: 'reminder', fields: [['title', 'What', 'text', 1], ['everyMiles', 'Every … miles', 'number'], ['everyMonths', 'Every … months', 'number'], ['notes', 'Where the interval is from', 'text']] },
  mods: { name: 'Mods', one: 'modification', cost: 'Modifications', fields: [['date', 'Date', 'date', 1], ['title', 'Modification', 'text', 1], ['number', 'Brand and part number', 'text'], ['miles', 'Odometer, miles', 'number'], ['cost', 'Cost, $', 'money'], ['notes', 'Notes, such as where the stock parts are', 'area']] },
  parts: { name: 'Parts', one: 'part', cost: 'Parts', fields: [['title', 'Part', 'text', 1], ['number', 'Part number', 'text'], ['qty', 'How many', 'number'], ['place', 'Where it is', 'text'], ['date', 'Bought on', 'date'], ['cost', 'Cost in all, $', 'money']] },
  tools: { name: 'Tools', one: 'tool', cost: 'Tools', fields: [['title', 'Tool', 'text', 1], ['size', 'Size', 'text'], ['place', 'Where it is', 'text'], ['date', 'Bought on', 'date'], ['cost', 'Cost, $', 'money']] },
  costs: { name: 'Costs', one: 'expense', cost: 'Other', fields: [['date', 'Date', 'date', 1], ['kind', 'Kind', ['Purchase', 'Insurance', 'Registration', 'Fuel', 'Gear', 'Other'], 1], ['title', 'What', 'text'], ['cost', 'Cost, $', 'money', 1]] },
};
// every record is saved under its own key, so that entries made on two devices at the same time are both kept
const at = (k, id) => `my-${k}/${id}`, get = k => store.keys().filter(x => x.startsWith(`my-${k}/`)).map(x => store.get(x)).filter(Boolean);
const put = (k, l) => { const old = new Map(get(k).map(x => [x.id, JSON.stringify(x)])); for (const x of l) { if (old.get(x.id) !== JSON.stringify(x)) store.set(at(k, x.id), x); old.delete(x.id); } for (const id of old.keys()) store.set(at(k, id), null); };
// before, each kind was one list
for (const k in KINDS) { const l = store.get('my-' + k); if (Array.isArray(l)) { for (const x of l) if (!store.get(at(k, x.id))) store.set(at(k, x.id), x, 1); store.set('my-' + k, null, 1); } }
const latest = () => Math.max(0, ...['mileage', 'log', 'mods'].flatMap(k => get(k).map(x => +x.miles || 0)));
const addMonths = (d, n) => { const [y, m, day] = d.split('-').map(Number), last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + n, Math.min(day, last))).toISOString().slice(0, 10); };

export function garage(app) {
  // built-in reminders are those with an interval from a source, the rest are the user's own
  const services = () => [...app.bike.service.map(s => ({ id: s.id, title: s.name, first: s.first, everyMiles: s.miles, everyMonths: s.months, ref: s.ref, note: s.note })), ...get('reminders')];
  const due = () => { const odo = latest(), now = today(); return services().map(s => {
    const done = get('log').filter(x => x.service?.split('+').includes(s.id)).sort((a, b) => a.date === b.date ? (+b.miles || 0) - (+a.miles || 0) : a.date < b.date ? 1 : -1)[0];
    const last = +done?.miles || 0, atMiles = !s.everyMiles ? null : s.first && !done ? s.first : s.first && last < s.everyMiles / 2 ? +s.everyMiles : last + +s.everyMiles, start = done?.date || s.since, atDate = s.everyMonths && start ? addMonths(start, +s.everyMonths) : null;
    const left = atMiles == null ? Infinity : atMiles - odo, days = atDate ? Math.round((new Date(atDate) - new Date(now)) / 864e5) : Infinity;
    return { ...s, done, atMiles, atDate, state: left < 0 || days < 0 ? 'bad' : left <= Math.min(300, (+s.everyMiles || 0) * .2) || days <= 14 ? 'est' : 'ok', left, days };
  }).sort((a, b) => ['bad', 'est', 'ok'].indexOf(a.state) - ['bad', 'est', 'ok'].indexOf(b.state) || a.left - b.left); };

  function form(kind, item, done) {
    const K = KINDS[kind], isNew = !item.id;
    const input = ([k, label, type, must]) => { const v = item[k] ?? (type === 'date' && must ? today() : ''), o = { name: k, required: !!must }; let e;
      if (Array.isArray(type)) e = h('select', o, type.map(t => h('option', { value: t, selected: t === v }, t))); else if (type === 'service') e = h('select', o, h('option', { value: '' }, 'None'), Object.entries(app.bike.pairs || {}).map(([k, t]) => h('option', { value: k, selected: k === v }, t)), services().map(s => h('option', { value: s.id, selected: s.id === v }, s.title)));
      else if (type === 'area') { e = h('textarea', { ...o, rows: 3 }); e.value = v; } else e = h('input', { ...o, type: type === 'money' ? 'number' : type, step: type === 'money' ? '.01' : type === 'number' ? '1' : null, min: type === 'number' || type === 'money' ? 0 : null, inputmode: type === 'money' ? 'decimal' : type === 'number' ? 'numeric' : null, value: v });
      return h('label', {}, h('span', {}, label), e); };
    const f = h('form', { onsubmit: e => { e.preventDefault(); const d = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, v.trim()]).filter(([, v]) => v !== '')); for (const [k, , t] of K.fields) if ((t === 'number' || t === 'money') && d[k]) d[k] = +d[k];
      if (kind === 'reminders' && !d.everyMiles && !d.everyMonths) { f.querySelector('.error').textContent = 'Give miles, months or both.'; return; }
      d.id = item.id || crypto.getRandomValues(new Uint32Array(2)).join('-'); if (kind === 'reminders') d.since = item.since || today(); put(kind, isNew ? [...get(kind), d] : get(kind).map(x => x.id === d.id ? d : x)); done(true); } },
      K.fields.map(input), h('p.error', { role: 'alert' }), h('div.row', {}, h('button.primary', { type: 'submit' }, 'Save'), h('button', { type: 'button', onclick: () => done(false) }, 'Cancel'), !isNew && h('button.danger', { type: 'button', onclick: e => { const b = e.currentTarget; if (b.dataset.sure) { put(kind, get(kind).filter(x => x.id !== item.id)); done(false); } else { b.dataset.sure = 1; b.textContent = 'Tap again to delete'; } } }, 'Delete')));
    return f;
  }
  // for the assistant: what is on record, and an entry it filled in, checked field by field
  const serviceIds = () => [...Object.keys(app.bike.pairs || {}), ...services().map(s => s.id)];
  function clean(kind, raw) {
    if (!Object.hasOwn(KINDS, kind)) throw new Error('No such kind. Kinds: ' + Object.keys(KINDS).join(', '));
    const data = {}, dropped = []; let note = '';
    for (const [k, v] of Object.entries(raw)) {
      const type = KINDS[kind].fields.find(f => f[0] === k)?.[2], n = typeof v === 'string' ? +v.replace(/[$,\s]/g, '') : +v; if (v == null || v === '') continue;
      const ok = type === 'number' ? Number.isFinite(n) && n >= 0 && Math.round(n) : type === 'money' ? Number.isFinite(n) && n >= 0 && Math.round(n * 100) / 100 : type === 'date' ? /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(new Date(v)) && v : type === 'service' ? serviceIds().includes(v) && v : Array.isArray(type) ? type.includes(v) && v : type ? String(v).slice(0, 500) : false;
      if (ok === false) dropped.push(k); else data[k] = ok;
    }
    if (data.miles != null && data.miles < latest()) note = ` The odometer is lower than the highest reading logged, ${latest()} mi: ask if that is right.`;
    return { data, dropped, note };
  }
  const recent = k => get(k).sort((a, b) => (a.date || '') < (b.date || '') ? 1 : -1).slice(0, k === 'log' ? 30 : 20).map(({ id, ...x }) => (void id, x));
  app.garage = { kinds: KINDS, form, clean, serviceIds, brief: () => ({ today: today(), odo: latest(), due: due(), records: Object.fromEntries(Object.keys(KINDS).map(k => [k, recent(k)])) }) };
  const total = l => l.reduce((a, x) => a + (+x.cost || 0), 0);
  function overview() {
    const odo = latest(), d = due(), all = Object.entries(KINDS).filter(([, k]) => k.cost).flatMap(([k, K]) => k === 'costs' ? [...Map.groupBy(get('costs'), x => x.kind)].map(([n, l]) => [n, total(l)]) : [[K.cost, total(get(k))]]).filter(([, v]) => v), sum = all.reduce((a, [, v]) => a + v, 0);
    return [h('dl.facts', {}, h('div', {}, h('dt', {}, 'Odometer'), h('dd', {}, miles(odo))), h('div', {}, h('dt', {}, 'Ownership cost'), h('dd', {}, money(sum))), odo > 0 && sum > 0 && h('div', {}, h('dt', {}, 'Per mile'), h('dd', {}, money(sum / odo)))),
      h('section', {}, h('h3', {}, 'Service'), d.length ? h('ul.due', {}, d.slice(0, 12).map(dueLine)) : h('p.empty', {}, 'No reminders yet. Add one under Reminders.')),
      h('section', {}, h('h3', {}, 'Cost'), all.length ? h('dl.specs.sum', {}, all.sort((a, b) => b[1] - a[1]).map(([k, v]) => [h('dt', {}, k), h('dd', {}, money(v))])) : h('p.empty', {}, 'Costs from the log, mods, parts, tools and other expenses add up here.')),
      h('section', {}, h('h3', {}, 'Saved'), h('p.note', { role: 'status' }, savedIn() === 'account' ? 'Saved to your Claude account. Open this page with the same sign-in on any device, and your records are there.' : 'For now these records are only in this browser. Save a backup now and then.'), h('div.row', {}, h('button', { onclick: save }, 'Save backup'), h('button', { onclick: load }, 'Load backup')))];
  }
  const dueLine = s => h('li', {}, s.atMiles == null && !s.atDate ? badge('est', 'Not logged') : badge(s.state, { bad: 'Due', est: 'Soon', ok: 'OK' }[s.state]), h('div', {}, h('b', {}, s.title), h('span', {}, [s.atMiles != null && `at ${miles(s.atMiles)}`, s.atDate && `by ${s.atDate}`].filter(Boolean).join(', or ') || 'Log the last service to start the count'), h('small', {}, s.done ? `Last: ${s.done.date}${s.done.miles ? ', ' + miles(s.done.miles) : ''}` : 'Not in the log yet', s.note && ' · ' + s.note, ' ', app.guides.cite(s.ref))));
  // A backup is text to copy out and paste back: it works on every device, also where a page can't save files
  function backup(text, note, act) {
    const box = h('textarea', { rows: 8, 'aria-label': 'Backup' }), msg = h('p.note', { role: 'status' }, note); box.value = text; box.readOnly = !!text;
    const d = h('dialog', {}, msg, box, h('div.row', {}, h('button.primary', { type: 'button', onclick: () => act(box, msg, d) }, text ? 'Copy' : 'Replace my records'), h('button', { type: 'button', onclick: () => d.close() }, 'Close')));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  }
  const save = () => backup(JSON.stringify({ app: 'cbr650r-garage', version: 1, data: Object.fromEntries(Object.keys(KINDS).map(k => [k, get(k)])) }), 'Copy this text and keep it in a note.', async (box, msg) => { try { await navigator.clipboard.writeText(box.value); msg.textContent = 'Copied. Paste it into a note.'; } catch { box.select(); msg.textContent = 'Copy the selected text yourself.'; } });
  const load = () => backup('', 'Paste a backup here. It replaces your records.', (box, msg, d) => { try { const b = JSON.parse(box.value); if (b.app !== 'cbr650r-garage' || !Object.values(b.data).every(l => Array.isArray(l) && l.every(x => x && typeof x === 'object' && x.id))) throw 0; for (const k in KINDS) put(k, b.data[k] || []); d.close(); location.hash = 'garage'; dispatchEvent(new Event('hashchange')); } catch { msg.textContent = 'This is not a backup of this garage. Nothing was changed.'; } });
  const line = (kind, x, edit) => h('li', {}, h('button.item', { onclick: () => edit(x) }, h('b', {}, x.title || x.kind || miles(x.miles)), h('span', {}, [x.date, x.title && x.miles && miles(x.miles), x.everyMiles && `every ${miles(x.everyMiles)}`, x.everyMonths && `every ${x.everyMonths} months`, x.qty && `${x.qty} pcs`, x.size, x.number, x.place, x.cost && money(x.cost)].filter(Boolean).join(' · ')), x.notes && h('small', {}, x.notes)));
  return function draw(el, [tab = 'overview', act, arg]) {
    const again = () => { if (act) location.hash = 'garage/' + tab; else draw(el, [tab]); }, K = KINDS[tab], body = h('div'); if (!K) tab = 'overview';
    const edit = x => fill(body, h('h3', {}, (x.id ? 'Edit ' : 'New ') + K.one), form(tab, x, again));
    fill(el, h('header', {}, h('h1', {}, 'My garage'), h('nav.tabs', { 'aria-label': 'Records' }, [['overview', 'Overview'], ...Object.entries(KINDS).map(([k, v]) => [k, v.name])].map(([k, n]) => h('a', { href: '#garage' + (k === 'overview' ? '' : '/' + k), 'aria-current': k === tab ? 'page' : null }, n)))), body);
    if (!K) return void fill(body, overview());
    if (act === 'new') { const j = jobs[arg]; return edit(tab === 'log' && j ? { title: j.name, service: j.service, miles: latest() || '' } : {}); }
    const l = get(tab).toSorted((a, b) => (b.date || '') < (a.date || '') ? -1 : 1);
    fill(body, h('div.row', {}, h('button.primary', { onclick: () => edit(tab === 'log' && latest() ? { miles: latest() } : {}) }, 'Add ' + K.one)), tab === 'reminders' && h('ul.due', {}, due().map(dueLine)), tab === 'reminders' && l.length > 0 && h('h3', {}, 'Your own'), l.length ? h('ul.items', {}, l.map(x => line(tab, x, edit))) : h('p.empty', {}, `No ${K.name.toLowerCase()} yet.`));
  };
}
