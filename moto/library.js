// Sources, what is verified, and the list of what is still needed to finish the model.
import { h, fill, badge } from './ui.js';
import { LEVEL } from './guides.js';
import { store } from '../js/saved.js';

export const library = app => (el, [ref]) => {
  const { sources, bike } = app;
  const box = k => h('input', { type: 'checkbox', checked: !!store.get('have-' + k), onchange: e => store.set('have-' + k, e.target.checked ? 1 : null) });
  fill(el, h('header', {}, h('h1', {}, 'Sources and accuracy'), h('p.lead', {}, 'What this app knows, where it is from, and what is still missing.')),
    h('p.note', {}, 'An independent hobby project, not made or approved by Honda or any accessory maker. Check every value in your own manual.'),
    h('section', {}, h('h3', {}, 'The 3D model'), h('p', {}, badge('ok', 'Published size'), ' Honda’s numbers. The model is scaled to the wheelbase, and its length and tires then fit too:'), h('dl.specs', {}, bike.facts.map(app.guides.spec)), h('p', {}, badge('est', 'Artist’s model'), ' The visible shapes are by VTX on Sketchfab (CC BY-NC-SA 4.0), made without an E-Clutch and of an unstated year. Nothing was measured on a real bike.'), h('p', {}, badge('est', 'Stand-in'), ' Guesses: the E-Clutch unit, battery, air filter, fuse box, connectors, and the place, number and size of the fasteners.')),
    h('section', {}, h('h3', {}, 'Service values'), h('dl.specs', {}, bike.values.map(app.guides.spec))),
    h('section', {}, h('h3', {}, 'Documents'), h('ul.sources', {}, Object.entries(sources).map(([k, s]) => h('li', { id: 'src-' + k, class: k === ref ? 'on' : null }, badge(...LEVEL[s.level]), h('b', {}, s.title), h('p', {}, s.note), s.url && h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, 'Open'))))),
    h('section', {}, h('h3', {}, 'Needed for the accurate model'), h('p.note', {}, 'Tick what you have. Files go in the private folder on your computer, which git leaves out.'), bike.needed.map(([g, l], i) => [h('h4', {}, g), h('ul.ticks', {}, l.map((t, j) => h('li', {}, h('label', {}, box(`${i}-${j}`), t))))])));
  if (ref) document.getElementById('src-' + ref)?.scrollIntoView({ block: 'center' });
};
