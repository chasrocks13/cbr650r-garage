// Small helpers for building the page. Text always goes in as text, never as HTML.
export const $ = id => document.getElementById(id);
export function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value' || k === 'checked' || k === 'indeterminate') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat(9).filter(k => k != null && k !== false)); return e;
}
export const fill = (el, ...kids) => { el.replaceChildren(...kids.flat(9).filter(k => k != null && k !== false)); return el; };
const PATHS = { eye: 'M1.5 10S5 4 10 4s8.5 6 8.5 6-3.5 6-8.5 6-8.5-6-8.5-6zM10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z', off: 'M3 3l14 14M8 4.3c5.5-1.2 10.500 5.700 10.500 5.700s-1 1.800-2.900 3.400M5 6.200C2.700 7.800 1.500 10 1.500 10s3.500 6 8.500 6c1.200 0 2.300-.3 3.300-.8', focus: 'M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4M10 12a2 2 0 100-4 2 2 0 000 4z', close: 'M5 5l10 10M15 5L5 15', back: 'M12 4l-6 6 6 6', next: 'M8 4l6 6-6 6', check: 'M4 10.500l4 4 8-9', warn: 'M10 3l8 14H2zM10 8.500v4M10 14.600v.2' };
export const icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', PATHS[n]); s.append(p); return s; };
export const badge = (level, text) => h('span.badge.' + level, {}, text);
export const money = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
export const miles = n => Math.round(n).toLocaleString('en-US') + ' mi';
export const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
