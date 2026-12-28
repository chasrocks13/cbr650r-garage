// The motorcycle garage: the 3D view, the component browser and the sections. The 3D engine, the data format and the storage are those of the car app in js/.
import { car, parts, areas, files, first, pathsFile, shown } from '../js/car.js';
import { createViewer } from '../js/viewer.js';
import { $, h, fill, icon, badge } from './ui.js';
import { browser } from './browser.js';
import { guides } from './guides.js';
import { garage } from './garage.js';
import { assistant } from './assistant.js';
import { library } from './library.js';
import { studio, sharpen, warm, shade } from './studio.js';
import { prepare } from './livery.js';
import * as look from '../cars/honda-cbr650r-eclutch-2026/data/livery.js';
import { store, connect } from '../js/saved.js';

const extra = n => import(`../${shown.at}data/${n}.js`).then(m => m.default);
const [bike, sources] = await Promise.all(['bike', 'sources'].map(extra));
const app = { car, bike, sources, parts, ids: Object.keys(parts).filter(id => !parts[id].spare), view: null, selected: null, step: null, hidden: new Set(), solo: null, exterior: 'solid', explode: 0 };
if (new URLSearchParams(location.search).has('debug')) window.moto = app;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(max-width: 600px)'), narrow = matchMedia('(max-width: 1100px)');

// ---- where the bike has room: what the floating panels cover is left free
function layout() {
  const box = id => { const e = $(id); if (e.hidden || !e.checkVisibility()) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? r : null; };
  const W = innerWidth, H = innerHeight, left = !document.body.classList.contains('drawer') && box('parts'), right = box('panel'), nav = box('steps'), card = box('card'), bar = box('bar'), tools = box('tools');
  const sheet = phone.matches, bottoms = [nav, sheet && right, !narrow.matches && card].filter(Boolean).map(r => H - r.top);
  app.view?.pads({ left: left && !sheet ? left.right : 0, right: right && !sheet ? W - right.left : 0, top: Math.max(bar?.bottom || 0, tools?.bottom || 0), bottom: Math.max(0, ...bottoms) });
}
app.layout = () => requestAnimationFrame(layout);

// ---- exploded view: every part moves out along its own line. The parts stay where they are in the data
let going = 0, now = 0;
const rest = () => now ? Object.fromEntries(app.ids.map(id => [id, { move: parts[id].out.map(v => v * now) }])) : {};
app.setExplode = (k, reframe = true) => {
  app.explode = k; const from = now, t0 = performance.now(), run = ++going; drawTools();
  const tick = t => { if (run !== going) return; const p = calm ? 1 : Math.min(1, Math.max(0, (t - t0) / 700)), e = 1 - (1 - p) ** 3; now = from + (k - from) * e; if (k === 0 && p === 1) now = 0; app.view.refresh(); if (p < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick); if (reframe && !app.step) app.view.look({ look: now || k ? [.95, .45, .75] : HOME, spread: 1 + k * .55 });
};

// ---- the bodywork: solid, glass or off
app.setExterior = m => { app.exterior = m; app.view.stripBody(m === 'off'); app.view.glassBody(m === 'glass'); drawTools(); };

// ---- the paint: every panel with the material `paint` gets the color
app.paint = store.get('paint') || bike.paints[0].id;
let ground = null, sharper = null;
let graphics = null; // draws the factory graphics, once the parts are there
const paint = id => {
  const p = bike.paints.find(q => q.id === id) || bike.paints[0]; app.paint = p.id;
  for (const o of Object.values(app.view.debug.nodes)) for (const m of o.meshes || []) for (const t of [m.userData.base, m.userData.skin]) if (t?.name === 'paint') { t.color.setHex(p.color); t.roughness = p.rough; t.metalness = p.metal; if ('clearcoat' in t) t.clearcoat = p.id === 'red' ? 1 : .15; }
  graphics?.(p.id); app.view.refresh();
};
app.setPaint = id => { paint(id); store.set('paint', app.paint); };

// ---- cameras
const HOME = [.92, .36, .82], LOOKS = [['Left', [1, .06, 0]], ['Right', [-1, .06, 0]], ['Front', [0, .1, 1]], ['Rear', [0, .16, -1]], ['Top', [.001, 1, .02]], ['3/4', HOME]];
app.home = () => { app.select(null, null, true); app.view.overview({ from: HOME, at: [0, 0, 0] }); };
// where a part is seen best, for a step without a camera of its own
app.aim = (id, k = 1) => { const p = parts[id], at = [...app.view.stand[id]], d = p.look, L = Math.hypot(...d), r = Math.max(p.near || 5, app.view.sizeOf(id) * 2.1, 4) * k; return { at, from: at.map((v, i) => v + d[i] / L * r) }; };

// ---- selecting, hiding, isolating
app.select = (id, point, still) => {
  if (app.selected === id && !point) return; app.selected = id; if (!app.view) return;
  if (id) app.view.select(id, point || now ? point || app.view.stand[id] && app.vec(id) : undefined); else app.view.deselect(still);
  drawCard(); parts_.mark(id); app.layout();
};
app.vec = id => { const v = app.view.debug.middle[id].clone(); parts[id].out.forEach((d, i) => v.setComponent(i, v.getComponent(i) + d * now)); return v; };
app.hide = id => { if (app.hidden.has(id)) { app.hidden.delete(id); app.view.unhide(id); } else { app.hidden.add(id); if (app.selected === id) app.select(null, null, true); app.view.hide(id); } parts_.sync(); drawTools(); };
app.showAll = () => { app.hidden.clear(); app.view.showAll(); if (app.solo) app.isolate(null); parts_.sync(); drawTools(); };
app.isolate = ids => {
  app.select(null, null, true); app.solo = ids;
  if (ids) { app.view.circuit(ids, parts[ids[0]].look || HOME); } else app.view.overview({ from: HOME, at: [0, 0, 0] });
  drawTools(); parts_.sync();
};

// ---- a step of a guide takes over the view
app.showStep = (s, off) => {
  app.select(null, null, true); app.step = s; app.solo = null; if (now) { going++; app.explode = now = 0; app.view.refresh(); }
  if (app.hidden.size) app.showAll();
  const lead = s.part, onBody = lead && parts[lead].file === 'exterior';
  app.view.enter('car', onBody ? null : ['base']); app.setExterior('solid');
  const v = s.view || (lead ? app.aim(lead, s.far || 1) : { ...areas.car.view });
  if (lead) app.view.show({ ...s, view: v }, off, null, null, {}); else app.view.show({ view: v }, off, null, null, {});
  $('tag').hidden = !lead; $('tag').textContent = lead ? parts[lead].name : ''; drawTools(); app.layout();
};
app.endStep = () => { if (!app.step) return; app.step = null; $('tag').hidden = true; app.view.enter('car'); app.home(); drawTools(); app.layout(); };

// ---- the card of the selected part
function drawCard() {
  const el = $('card'), id = app.selected; el.hidden = !id; if (!id) return; const p = parts[id], g = bike.groups.find(g => g.id === p.group), uses = guides_.using(id);
  fill(el, h('header', {}, h('div', {}, h('small', {}, g.name), h('h2', {}, p.name)), h('button.icon', { 'aria-label': 'Close', onclick: () => app.select(null) }, icon('close'))),
    h('p', {}, p.does), p.specs && h('dl.specs', {}, p.specs.map(s => guides_.spec(s))),
    h('p.note', {}, p.stand ? [badge('est', 'Stand-in'), ' Not in the 3D model. Shape and position are guesses.'] : [badge('est', 'Artist’s model'), ' Good for finding the part. Don’t measure from it.']),
    h('div.row', {}, h('button', { onclick: () => app.isolate([id, ...app.ids.filter(k => parts[k].on?.[0] === id)]) }, 'Isolate'), h('button', { onclick: () => app.hide(id) }, 'Hide'), h('button', { onclick: () => app.view.zoomTo(id) }, 'Zoom to it')),
    uses.length > 0 && h('div.row.links', {}, uses.map(([k, n]) => h('button.link', { onclick: () => { location.hash = 'guides/' + k; } }, n))));
}

// ---- toolbar
function drawTools() {
  const seg = (label, list) => h('div.seg', { role: 'group', 'aria-label': label }, list.map(([t, on, f]) => h('button', { 'aria-pressed': String(on), onclick: f }, t))), peeled = app.hidden.size > 0 || app.solo;
  const slider = h('input', { type: 'range', min: 0, max: 100, value: app.explode * 100, 'aria-label': 'Exploded view', disabled: !!app.step, oninput: e => { going++; now = app.explode = e.target.value / 100; app.view.refresh(); }, onchange: e => app.view.look({ look: [.95, .45, .75], spread: 1 + e.target.value / 100 * .55 }) });
  if (document.activeElement?.type === 'range' && $('tools').contains(document.activeElement)) return;
  fill($('tools'), seg('Look from', LOOKS.map(([t, d]) => [t, false, () => app.step ? app.view.recentre() || app.view.look({ look: d }) : app.view.look({ look: d, spread: 1 + app.explode * .55 })])),
    seg('Exterior', [['Solid', 'solid'], ['Glass', 'glass'], ['Off', 'off']].map(([t, m]) => [t, app.exterior === m, () => app.setExterior(m)])),
    h('label.explode', {}, h('span', {}, 'Explode'), slider), app.explode > 0 && h('button', { onclick: () => app.setExplode(0) }, 'Assemble'), peeled && h('button.accent', { onclick: app.showAll }, 'Show all'));
}

// ---- sections and addresses: #guides/ID/STEP, #garage/TAB, #assistant, #library
const parts_ = browser(app), guides_ = guides(app); app.guides = guides_;
const SECTIONS = { guides: ['Guides', guides_.draw], garage: ['Garage', garage(app)], assistant: ['Assistant', assistant(app)], library: ['Sources', library(app)] };
function route() {
  const [name = 'guides', ...rest] = decodeURIComponent(location.hash.slice(1)).split('/').filter(Boolean), key = SECTIONS[name] ? name : 'guides';
  document.body.dataset.section = key; if (key !== 'guides') { app.endStep(); $('steps').hidden = true; }
  fill($('sections'), Object.entries(SECTIONS).map(([k, [t]]) => h('a', { href: '#' + k, 'aria-current': k === key ? 'page' : null }, t)));
  SECTIONS[key][1]($('panel'), rest); $('panel').scrollTop = 0; app.layout();
}
addEventListener('hashchange', route);
// newer values came in from another device, or the place they are saved in changed. A form that is being filled in is left alone
function synced(changed) {
  if (changed && store.get('paint') && store.get('paint') !== app.paint) { paint(store.get('paint')); parts_.dye(); }
  const key = document.body.dataset.section, el = $('panel'); if (key === 'assistant') return app.chat.synced(); if (!/garage|library/.test(key) || el.querySelector('form')) return;
  const y = el.scrollTop; route(); el.scrollTop = y;
}
const drawer = on => { document.body.classList.toggle('noparts', !on); $('toggleParts').setAttribute('aria-expanded', on); app.layout(); };
$('toggleParts').onclick = () => drawer(document.body.classList.contains('noparts'));
app.closeDrawer = () => narrow.matches && drawer(false);
const fit = () => { document.body.classList.toggle('drawer', narrow.matches); drawer(!narrow.matches); }; narrow.addEventListener('change', fit); fit(); addEventListener('resize', app.layout);
addEventListener('keydown', e => { if (e.target.matches('input,textarea,select') || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') app.select(null); else if (e.key === 'ArrowRight') guides_.go(1); else if (e.key === 'ArrowLeft') guides_.go(-1); });

// ---- start
try {
  const tag = $('tag'), tip = $('tip');
  app.view = await createViewer($('gl'), { paths: await (await fetch(pathsFile)).json(), parts, areas, files, absent: id => !!parts[id].spare, resting: rest,
    onPick: (id, point) => { if (id) app.select(id, point); else app.select(null, null, true); },
    onHover: (id, x, y) => { tip.hidden = !id || phone.matches; if (id) { tip.textContent = parts[id].name; tip.style.transform = `translate(${x + 14}px,${y + 14}px)`; } },
    onFrame: o => { sharper?.(); if (ground) ground.visible = !app.step && !app.selected && !app.explode; if (app.step?.part && o) { tag.style.transform = `translate(${o.x * innerWidth}px,${o.y * innerHeight}px)`; tag.classList.toggle('gone', !o.seen); } } });
  await Promise.all(first.map(f => app.view.add(f))); ground = studio(app.view.debug); sharper = sharpen(app.view.debug); shade(app.view.debug, () => !!app.step?.motion); graphics = prepare(app.view.debug.nodes, look, Object.fromEntries(bike.paints.map(p => [p.id, p.color])), phone.matches ? 1280 : 2048); paint(app.paint); app.view.enter('car'); layout(); app.view.overview({ from: HOME, at: [0, 0, 0] }); app.view.refit(true);
  parts_.draw(); drawTools(); $('load').hidden = true; route(); document.body.dataset.ready = '1'; setTimeout(async () => { app.kept = await warm(app.view.debug, Object.fromEntries(app.ids.flatMap(id => parts[id].nodes.map(n => [n, id])))); }, 900);
} catch (e) { console.error(e); $('load').textContent = 'The 3D view didn’t load. Your browser needs WebGL. Reload the page to try again.'; route(); }
connect(synced);
