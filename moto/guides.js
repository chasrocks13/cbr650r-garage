// Repair guides on the right and the step buttons at the bottom. A guide is a job of the car app (docs/jobs.md) with a few more fields:
// level (difficulty), about, status ('manual' | 'maker' | 'partly' | 'outline'), verify (what is still unknown), sources, service (key in bike.js).
import { $, h, fill, icon, badge } from './ui.js';
import { jobs, menu, procedures, safety, toolbox, parts } from '../js/car.js';
import { store } from '../js/saved.js';

export const LEVEL = { official2026: ['ok', '2026 US source'], older: ['est', 'Older model year'], maker: ['mid', 'Accessory maker'], community: ['est', 'Owner forum'], owner: ['est', 'From the owner'], general: ['est', 'General practice'], open: ['bad', 'Needs verification'] };
const STATUS = { manual: ['ok', 'From Honda’s 2026 manual'], maker: ['mid', 'From the maker’s fitting video'], partly: ['est', 'Partly verified'], outline: ['bad', 'Outline only, verify first'] };
const SPARES = Object.keys(parts).filter(id => parts[id].spare);
export const plan = id => { const all = jobs[id].procedures.flatMap(p => procedures[p].steps.map((s, i) => ({ ...s, proc: p, first: i === 0, title: procedures[p].name }))), off = new Set(SPARES); return all.map(s => { for (const k of s.fits || []) off.delete(k); const seen = new Set(off); for (const k of s.removes || []) off.add(k); return { ...s, off: seen }; }); };
export const tool = t => toolbox[t.replace('?', '')].name + (t.endsWith('?') ? ' (size not verified)' : '');

export function guides(app) {
  let open = null, at = 0; const { sources } = app;
  const cite = ref => ref && sources[ref] && h('a.cite.' + LEVEL[sources[ref].level][0], { href: '#library/' + ref, title: sources[ref].title }, sources[ref].short);
  const spec = ([k, v, check, ref]) => [h('dt', {}, k), h('dd' + (check ? '.check' : ''), {}, v, ' ', cite(ref), check && !/verif/i.test(v) && badge('bad', 'Verify'))];
  const safetyOf = id => [...new Set(jobs[id].procedures.flatMap(p => procedures[p].safety || []))];
  const toolsOf = id => [...new Set(plan(id).flatMap(s => s.tools || []))], refsOf = id => [...new Set([...jobs[id].sources || [], ...plan(id).flatMap(s => [s.ref, ...(s.specs || []).map(x => x[3])])].filter(Boolean))];
  const specsOf = id => { const seen = new Set; return plan(id).flatMap(s => (s.specs || []).filter(([k, v]) => /torque|thread|size|bolt|nut/i.test(k) && !/^No value given/.test(v)).map(x => [s.part ? `${parts[s.part].name.replace(/,? (left|right)$/, '').replace(/ \d$/, '')}: ${x[0].toLowerCase()}` : x[0], ...x.slice(1)])).filter(x => !seen.has(x[0] + x[1]) && seen.add(x[0] + x[1])); };

  function listAll(el) {
    fill(el, h('header', {}, h('h1', {}, 'Repair guides'), h('p.lead', {}, 'For the 2026 CBR650R E-Clutch, US model.')),
      h('div.warnbox', {}, icon('warn'), h('p', {}, 'Prototype. Follow a step on the real bike only when its values are checked in the 2026 owner’s or service manual.')),
      menu.map(([g, l]) => [h('h3', {}, g), h('ul.guides', {}, l.map(id => h('li', {}, h('a', { href: '#guides/' + id }, h('b', {}, jobs[id].name), h('span', {}, jobs[id].level + ' · ' + plan(id).length + ' steps'), badge(...STATUS[jobs[id].status])))))]));
  }
  function overview(el, id) {
    const j = jobs[id], saved = store.get('at-' + id), n = plan(id).length;
    fill(el, h('header', {}, h('a.back', { href: '#guides' }, icon('back'), 'All guides'), h('h1', {}, j.name), badge(...STATUS[j.status]), h('p.lead', {}, j.about)),
      h('dl.facts', {}, h('div', {}, h('dt', {}, 'Difficulty'), h('dd', {}, j.level)), h('div', {}, h('dt', {}, 'Steps'), h('dd', {}, String(n)))),
      j.why && h('p.note', {}, j.why),
      h('div.row', {}, h('a.primary', { href: `#guides/${id}/${saved > 0 && saved < n ? saved + 1 : 1}` }, saved > 0 && saved < n ? `Continue at step ${saved + 1}` : 'Start'), saved > 0 && h('a', { href: `#guides/${id}/1`, onclick: () => store.set('at-' + id, null) }, 'Start over')),
      j.verify?.length > 0 && h('section.verify', {}, h('h3', {}, icon('warn'), 'Verify before you start'), h('ul', {}, j.verify.map(t => h('li', {}, t)))),
      h('section', {}, h('h3', {}, 'Safety'), h('ul.safety', {}, safetyOf(id).map(k => h('li', {}, safety[k])))),
      h('section', {}, h('h3', {}, 'Tools'), h('ul', {}, toolsOf(id).map(t => h('li' + (t.endsWith('?') ? '.check' : ''), {}, tool(t))))),
      specsOf(id).length > 0 && h('section', {}, h('h3', {}, 'Fasteners and torque'), h('dl.specs', {}, specsOf(id).map(spec))),
      h('section', {}, h('h3', {}, 'Steps'), h('ol.outline', {}, plan(id).map((s, i) => [s.first && h('li.sep', {}, s.title), h('li', { value: i + 1 }, h('a', { href: `#guides/${id}/${i + 1}` }, s.do))]))),
      h('section', {}, h('h3', {}, 'Sources'), h('ul', {}, refsOf(id).map(r => h('li', {}, cite(r), ' ', sources[r].title)))));
  }
  function stepPage(el, id, i) {
    const all = plan(id), s = all[i], p = s.part && parts[s.part], proc = procedures[s.proc]; store.set('at-' + id, i);
    fill(el, h('header', {}, h('a.back', { href: '#guides/' + id }, icon('back'), jobs[id].name), h('p.stage', {}, s.title), h('h1.do', {}, s.do)),
      h('p.row', {}, s.ref ? cite(s.ref) : badge('bad', 'Verify')), 
      s.first && proc.safety?.length > 0 && h('ul.safety', {}, proc.safety.map(k => h('li', {}, safety[k]))),
      p && h('dl.specs', {}, h('dt', {}, 'Part'), h('dd', {}, h('button.link', { onclick: () => app.select(s.part) }, p.name))),
      s.tools && h('dl.specs', {}, h('dt', {}, 'Tools'), h('dd', {}, s.tools.length ? h('ul', {}, s.tools.map(t => h('li' + (t.endsWith('?') ? '.check' : ''), {}, tool(t)))) : 'By hand')),
      s.specs && h('dl.specs', {}, s.specs.map(spec)), s.dir && h('dl.specs', {}, h('dt', {}, 'Direction'), h('dd', {}, s.dir)),
      s.stuck && h('section', {}, h('h3', {}, 'Good to know'), h('ul', {}, s.stuck.map(t => h('li', {}, t)))));
    const n = all.length; $('steps').hidden = false;
    fill($('steps'), h('button', { disabled: i === 0, onclick: () => go(-1), 'aria-label': 'Previous step' }, icon('back'), h('span', {}, 'Back')),
      h('div.track', {}, h('span', { 'aria-live': 'polite' }, `Step ${i + 1} of ${n}`), h('div.bars', {}, all.map((x, k) => h('a', { href: `#guides/${id}/${k + 1}`, 'aria-label': `Step ${k + 1}`, class: (k < i ? 'done' : k === i ? 'now' : '') + (x.first && k ? ' first' : '') })))),
      i < n - 1 ? h('button.primary', { onclick: () => go(1) }, 'Next', icon('next')) : h('button.primary', { onclick: () => { store.set('at-' + id, null); location.hash = 'garage/log/new/' + id; } }, icon('check'), 'Finish and log'));
    app.view && app.showStep(s, s.off);
  }
  function go(d) { if (!open || !app.step) return; const n = plan(open).length, k = at + d; if (k >= 0 && k < n) location.hash = `guides/${open}/${k + 1}`; }
  function draw(el, [id, step]) {
    if (!jobs[id]) { open = null; $('steps').hidden = true; app.endStep(); return listAll(el); }
    open = id; if (!step) { $('steps').hidden = true; app.endStep(); return overview(el, id); }
    at = Math.min(plan(id).length, Math.max(1, +step || 1)) - 1; stepPage(el, id, at);
  }
  const using = id => Object.entries(jobs).filter(([k]) => plan(k).some(s => s.part === id || s.with?.includes(id))).map(([k, j]) => [k, j.name]);
  return { draw, go, spec, cite, using };
}
