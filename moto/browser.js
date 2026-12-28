// The component browser on the left: groups that open, with an eye and a focus button on every line.
import { $, h, fill, icon } from './ui.js';

export function browser(app) {
  const { parts, ids } = app, groups = app.bike.groups, rows = {}, eyes = []; let query = '';
  const of = g => ids.filter(id => parts[id].group === g);
  const eye = (get, act, name) => { const b = h('button.icon', { onclick: act }); eyes.push(() => { const off = get(); fill(b, icon(off ? 'off' : 'eye')); b.setAttribute('aria-label', (off ? 'Show ' : 'Hide ') + name); b.classList.toggle('dim', off); }); return b; };
  const allOff = list => list.every(id => app.hidden.has(id) || app.hidden.has(parts[id].on?.[0]));
  function line(id) {
    return rows[id] = h('li', { 'data-id': id }, h('button.name', { onclick: () => { app.select(id); app.closeDrawer(); } }, parts[id].name), eye(() => app.hidden.has(id), () => app.hide(id), parts[id].name));
  }
  function draw() {
    eyes.length = 0; const words = query.toLowerCase().split(/\s+/).filter(Boolean), hit = id => words.every(w => (parts[id].name + ' ' + groups.find(g => g.id === parts[id].group).name).toLowerCase().includes(w));
    const found = groups.map(g => [g, of(g.id).filter(hit)]).filter(([, l]) => l.length);
    fill(list, found.map(([g, l]) => h('details', { open: words.length > 0 }, h('summary', {}, h('span', {}, g.name), h('small', {}, String(l.length))),
      h('div.row', {}, h('button', { 'data-group': g.id, onclick: () => { app.isolate(app.solo?.group === g.id ? null : Object.assign(of(g.id), { group: g.id })); app.closeDrawer(); } }, 'Isolate group'), eye(() => allOff(l), () => { const off = allOff(l); for (const id of l) if (app.hidden.has(id) === off && (off || !app.hidden.has(parts[id].on?.[0]))) app.hide(id); }, g.name)),
      h('ul', {}, l.map(line)))), !found.length && h('p.empty', {}, 'No component with that name.'));
    sync(); mark(app.selected);
  }
  const list = h('div.scroll'), paints = h('div.paints', { role: 'group', 'aria-label': 'Paint' });
  const dye = () => fill(paints, app.bike.paints.map(p => h('button', { 'aria-pressed': String(app.paint === p.id), onclick: () => { app.setPaint(p.id); dye(); } }, h('i', { style: `background:#${p.color.toString(16).padStart(6, '0')}` }), p.name))); dye();
  fill($('parts'), h('header', {}, h('h2', {}, 'Components'), h('input', { type: 'search', placeholder: 'Find a component', 'aria-label': 'Find a component', oninput: e => { query = e.target.value; draw(); } })), list, paints);
  function sync() { eyes.forEach(f => f()); for (const b of list.querySelectorAll('[data-group]')) { const on = app.solo?.group === b.dataset.group; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Show everything' : 'Isolate group'; } }
  function mark(id) { for (const k in rows) rows[k].classList.toggle('on', k === id); const r = rows[id]; if (!r?.isConnected) return; r.closest('details').open = true; r.scrollIntoView({ block: 'nearest' }); }
  return { draw, sync, mark, dye };
}
