// Answers from this app's own sourced data and nothing else. It finds and quotes, it doesn't write: no language model is connected, and nothing leaves the browser.
import { h, fill, badge } from './ui.js';
import { jobs, parts, safety } from '../js/car.js';
import { plan, tool, LEVEL } from './guides.js';

const STOP = new Set('a an and are as at be bike by can cbr650r do does for from has have how i in is it its me my need of on or should tell that the there this to up use what when where which who why with you your much many'.split(' '));
const SAME = { tighten: 'torque', tightness: 'torque', nm: 'torque', slack: 'slack', lube: 'lubricate', lubrication: 'lubricate', lubricating: 'lubricate', capacity: 'capacity', quarts: 'capacity', tyre: 'tire', tyres: 'tire', tires: 'tire', blinker: 'signal', indicator: 'signal', signals: 'signal', gas: 'fuel', petrol: 'fuel', spanner: 'wrench', often: 'interval', schedule: 'interval', interval: 'interval', intervals: 'interval', bolts: 'bolt', nuts: 'nut', tools: 'tool', mirrors: 'mirror', fairings: 'fairing', sliders: 'slider', removal: 'remove', changing: 'replace', change: 'replace', replacement: 'replace', adjustment: 'adjust' };
const words = t => t.toLowerCase().replace(/e-clutch/g, 'eclutch').split(/[^a-z0-9]+/).filter(w => w.length > 1 && !STOP.has(w)).map(w => SAME[w] || w.replace(/(?<=\w{3})s$/, ''));

export function assistant(app) {
  const docs = [], add = (kind, title, text, ref, link, check) => docs.push({ kind, title, text, ref, link, check, w: words(title), b: words(text + ' ' + kind) });
  for (const id in jobs) { const j = jobs[id], P = plan(id); add('Guide', j.name, j.about, null, 'guides/' + id); add('Tool list', j.name + ' tools', [...new Set(P.flatMap(s => s.tools || []))].map(tool).join(', '), null, 'guides/' + id, true); if (j.verify?.length) add('Not verified', j.name, j.verify.join(' '), 'open', 'guides/' + id, true);
    P.forEach((s, i) => { add('Step', `${j.name}, step ${i + 1}`, s.do, s.ref || 'open', `guides/${id}/${i + 1}`, !s.ref); for (const [k, v, c, r] of s.specs || []) add('Value', `${s.part ? parts[s.part].name + ': ' : j.name + ': '}${k}`, v, r || s.ref || 'open', `guides/${id}/${i + 1}`, !!c); }); }
  for (const id of app.ids) add('Component', parts[id].name, parts[id].does, null, null); for (const k in safety) add('Safety', 'Safety note', safety[k]);
  for (const s of app.bike.service) add('Service interval', s.name + ' interval', [s.first && `first at ${s.first.toLocaleString('en-US')} miles`, s.miles && `every ${s.miles.toLocaleString('en-US')} miles`, s.months && `every ${s.months} months`, s.note].filter(Boolean).join(', '), s.ref, 'garage/reminders'); for (const [k, v, c, r] of [...app.bike.facts, ...app.bike.values]) add('Value', k, v, r, 'library', !!c);
  const df = {}; for (const d of docs) for (const w of new Set([...d.w, ...d.b])) df[w] = (df[w] || 0) + 1; const idf = w => Math.log(1 + docs.length / (df[w] || docs.length));
  const like = (list, w) => list.includes(w) ? 1 : w.length > 4 && list.some(x => x.length > 4 && (x.startsWith(w) || w.startsWith(x))) ? .7 : 0;
  function find(q) {
    const Q = [...new Set(words(q))]; if (!Q.length) return []; const full = Q.reduce((a, w) => a + idf(w), 0), num = /torque|capacity|slack|size|interval|pressure/.test(Q.join(' '));
    const seen = new Set; return docs.map(d => { let s = 0, got = 0; for (const w of Q) { const k = Math.max(like(d.w, w) * 1.5, like(d.b, w)); s += k * idf(w); if (k) got += idf(w); } return { d, s: s * (num && /Value|interval/.test(d.kind) ? 1.4 : 1) * (d.kind === 'Component' ? .8 : 1), got: got / full }; })
      .filter(x => x.got >= .6 && !seen.has(x.d.title + x.d.text) && seen.add(x.d.title + x.d.text)).sort((a, b) => b.s - a.s).slice(0, 5);
  }
  const said = [];
  return function draw(el) {
    const { sources, guides } = app, out = h('div.chat', { 'aria-live': 'polite' }), q = h('input', { type: 'text', placeholder: 'Ask about torque, oil, chain slack …', 'aria-label': 'Your question', autocomplete: 'off' });
    const show = () => fill(out, said.map(({ q, hits }) => [h('p.asked', {}, q), hits.length ? h('ul.answers', {}, hits.map(({ d }) => h('li', {}, h('small', {}, d.kind), h('b', {}, d.title), h('p', {}, d.text), h('div.row', {}, d.ref === 'open' || d.check ? badge(...LEVEL.open) : null, d.ref && d.ref !== 'open' && guides.cite(d.ref), d.link && h('a', { href: '#' + d.link }, 'Open'))))) : h('p.none', {}, 'That isn’t in the sources of this app, so there is no answer. Look it up in the owner’s or service manual for your bike.')]));
    const ask = t => { said.unshift({ q: t, hits: find(t) }); q.value = ''; show(); };
    fill(el, h('header', {}, h('h1', {}, 'Assistant'), h('p.lead', {}, 'Quotes the sourced values and steps in this app. It never fills a gap with a guess.')),
      h('form.ask', { onsubmit: e => { e.preventDefault(); if (q.value.trim()) ask(q.value.trim()); } }, q, h('button.primary', { type: 'submit' }, 'Ask')),
      !said.length && h('div.row', {}, ['Oil capacity with filter', 'Chain slack', 'Rear axle nut torque', 'Battery type'].map(t => h('button', { onclick: () => ask(t) }, t))), out,
      h('p.note', {}, `Searches ${docs.length} entries on this device. No AI model is connected yet, so it finds and quotes instead of writing.`)); show(); void sources;
  };
}
