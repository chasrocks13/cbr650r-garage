// The assistant: a chat with Claude where the page may use it (chat.js), on the user's own Claude account. Anywhere else a search finds and quotes this app's own sourced data, and nothing leaves the browser.
import { h, fill, badge } from './ui.js';
import { jobs, parts, safety } from '../js/car.js';
import { plan, tool, LEVEL } from './guides.js';
import { ask, checkTorques } from './chat.js';
import { store } from '../js/saved.js';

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
  // ---- the chat. Kept with the records, so that it goes on from another device
  const KEEP = 24, HINTS = ['What’s due next?', 'How much oil do I need?', 'My chain is noisy. What should I check?', 'I just changed the oil'];
  let talk = store.get('chat') || [], box = null, run = null, claude = window.claude?.use ? null : false; // false: no Claude here, so the search answers
  const link = window.claude?.use ? window.claude.use('sample').then(f => { claude = f || false; paint(); return claude; }, () => (claude = false)) : Promise.resolve(false);
  const slim = l => l.slice(-KEEP).map(({ who, text, note, drafts, search }) => ({ who, text, note, drafts, search }));
  const keep = () => store.set('chat', talk.length ? slim(talk) : null);
  const WHY = { rate_limited: 'Claude is busy or your usage limit is reached. Try again later.', session_expired: 'Sign in to Claude again, then reload this page.', refused: 'Claude can’t help with that one. Try asking it another way.', cancelled: 'Stopped.' };

  // Claude's text: **bold**, "- " lists, and [[key]] for a source or a page of this app. All of it goes in as text
  function cited(key) {
    if (app.sources[key]) return app.guides.cite(key); const [, id, n] = key.match(/^guides\/(\w+)(?:\/(\d+))?$/) || [];
    if (!id || !Object.hasOwn(jobs, id) || n > plan(id).length) return null; return h('a', { href: '#' + key }, jobs[id].name + (n ? ', step ' + n : ''));
  }
  const inline = t => t.replace(/\[\[[^\]]*$/, '').split(/(\*\*[^*]+\*\*|\[\[[^\]]+\]\])/).filter(Boolean).map(x => x.startsWith('**') && x.length > 4 ? h('b', {}, x.slice(2, -2)) : x.startsWith('[[') ? x.slice(2, -2).split(/[,;]\s*/).map(k => cited(k.trim())) : x);
  function rich(text) {
    const out = []; for (const raw of text.split('\n')) { const t = raw.trim().replace(/^#+\s*/, ''); if (!t) continue; const item = t.match(/^(?:[-*•]|\d+[.)])\s+(.*)/); if (!item) out.push(h('p', {}, inline(t))); else { if (out.at(-1)?.tagName !== 'UL') out.push(h('ul')); out.at(-1).append(h('li', {}, inline(item[1]))); } } return out;
  }
  const found = hits => hits.length ? h('ul.answers', {}, hits.map(({ d }) => h('li', {}, h('small', {}, d.kind), h('b', {}, d.title), h('p', {}, d.text), h('div.row', {}, d.ref === 'open' || d.check ? badge(...LEVEL.open) : null, d.ref && d.ref !== 'open' && app.guides.cite(d.ref), d.link && h('a', { href: '#' + d.link }, 'Open'))))) : h('p.none', {}, 'That isn’t in the sources of this app. Look it up in the owner’s or service manual for your bike.');
  // an entry Claude filled in: the garage's own form, so nothing is saved without a press on Save
  function entry(d) {
    const K = app.garage.kinds[d.kind]; if (!K) return null; if (d.state) return h('p.note', {}, d.state === 'saved' ? ['Saved. ', h('a', { href: '#garage/' + d.kind }, 'See it under ' + K.name)] : 'Not saved.');
    return h('section.draft', {}, h('h3', {}, 'New ' + K.one), h('p.note', {}, 'Check it, then save.'), app.garage.form(d.kind, d.data, ok => { d.state = ok ? 'saved' : 'no'; keep(); paint(); }));
  }
  const WARN = { unknown: 'This answer has a torque that isn’t in this app’s sources. Don’t use it.', unverified: 'The torques here aren’t verified for 2026. Check them before you tighten anything.' };
  function bubble(m) {
    if (m.who === 'me') return h('p.asked', {}, m.text);
    const warn = m.text && checkTorques(m.text); return h('div.told', {}, m.text ? rich(m.text) : m.live ? h('p.none', {}, m.doing || 'Thinking …') : null, warn && h('p.warnbox', {}, WARN[warn]), m.note && h('p.none', {}, m.note), m.search && found(find(m.search)), !m.live && m.drafts?.map(entry));
  }
  function paint() {
    if (!box?.isConnected) return; const p = box.closest('#panel');
    fill(box, talk.map(m => m.el = bubble(m))); for (const e of p.querySelectorAll('[data-idle]')) e.hidden = !!run; p.querySelector('[data-stop]').hidden = !run; p.querySelector('[data-hints]').hidden = talk.length > 0; p.querySelector('[data-clear]').hidden = !talk.length || !!run;
    p.querySelector('[data-about]').textContent = claude === false ? 'Searches the guides and values in this app. The chat with Claude works in the private app page, not here.' : 'Knows your guides, values, mileage and service log. It can be wrong: check anything that matters for safety.';
  }
  const down = () => { const p = box?.closest('#panel'); if (p) p.scrollTop = p.scrollHeight; };
  async function send(text) {
    if (run) return; const mine = run = new AbortController(), m = { who: 'claude', text: '', drafts: [], live: true }; talk.push({ who: 'me', text }, m); paint(); down();
    const now = () => { if (!m.el?.isConnected) return; const p = box.closest('#panel'), low = p.scrollHeight - p.scrollTop - p.clientHeight < 90, e = bubble(m); m.el.replaceWith(e); m.el = e; if (low) down(); };
    try {
      const sample = await link; if (!sample) { m.search = text; } else {
        const r = await ask(sample, app, talk.slice(0, -1), { signal: mine.signal, onText: t => { m.text = t.text; now(); }, onDraft: d => { m.drafts.push(d); m.doing = 'Filling in the entry …'; now(); } });
        m.text = r.text; if (r.truncated) m.note = 'The answer was cut short. Ask for less at a time.'; }
    } catch (e) {
      m.text = e?.code === 'refused' ? '' : e?.text || m.text; const off = /^(not_granted|sampling_disabled|not_declared|capability_)/.test(e?.code);
      m.note = off ? 'This page isn’t allowed to use Claude. Reload it to be asked again. This is what the search finds:' : WHY[e?.code] || 'The answer didn’t come through. Try again.'; if (off || e?.code === 'rate_limited') m.search = text; if (!e?.code) console.error(e);
    }
    m.live = false; run = null; talk = talk.slice(-KEEP); keep(); paint(); down();
  }
  // messages from another device. An answer being written, or an entry being filled in here, comes first
  app.chat = { synced() { if (run || box?.querySelector('form')?.contains(document.activeElement)) return; const l = store.get('chat') || []; if (JSON.stringify(slim(l)) === JSON.stringify(slim(talk))) return; talk = l; paint(); down(); } };

  return function draw(el) {
    if (!run) talk = store.get('chat') || talk; box = h('div.chat', { 'aria-live': 'polite' });
    const q = h('textarea', { id: 'question', rows: 1, placeholder: 'Ask, or tell me what you did', 'aria-label': 'Your message', autocomplete: 'off', onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); go(); } } });
    const go = () => { const t = q.value.trim(); if (!t || run) return; q.value = ''; send(t.slice(0, 4000)); };
    fill(el, h('header', {}, h('h1', {}, 'Assistant'), h('p.lead', { 'data-about': '' })), h('div.row.hints', { 'data-hints': '' }, HINTS.map(t => h('button', { type: 'button', onclick: () => send(t) }, t))), box,
      h('button.link', { type: 'button', 'data-clear': '', onclick: () => { talk = []; keep(); paint(); } }, 'Clear chat'),
      h('form.ask', { onsubmit: e => { e.preventDefault(); go(); } }, q, h('button.primary', { type: 'submit', 'data-idle': '' }, 'Send'), h('button', { type: 'button', 'data-stop': '', onclick: () => run?.abort() }, 'Stop')));
    paint(); requestAnimationFrame(() => talk.length && down());
  };
}
