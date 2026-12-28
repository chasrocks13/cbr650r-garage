// Draws the factory graphics of a paint on the panels. What to draw is in the bike's data, `livery.js`.
import { THREE } from '../js/scene.js';

const skins = m => [m.userData.base, m.userData.skin, m.userData.glow, m.userData.plain].filter(Boolean);
const own = (m, from = m.userData.base) => { const c = from.clone(); if (m.material === m.userData.base) m.material = c; return m.userData.base = c; };
const of = (nodes, p) => p.nodes.flatMap(n => (nodes[n]?.meshes || []).filter(m => m.userData.base.name === p.material));

// one picture of a panel. A panel with `left` or `right` gets two halves, for words that have to read well from both sides
function draw(p, ground, size, letters) {
  const [a, b, y0, y1] = p.box, w = Math.abs(b - a), h = y1 - y0, k = size / Math.max(w, h), c = document.createElement('canvas'), g = c.getContext('2d'), wide = Math.round(w * k), two = p.left || p.right;
  c.width = wide * (two ? 2 : 1); c.height = Math.round(h * k);
  const at = ([x, y]) => [Math.abs(x - a) * k, (y1 - y) * k], line = (points, to = at) => { points.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...to(q))); g.closePath(); };
  const shape = s => {
    g.beginPath(); g.fillStyle = s.fill || p.ground;
    if (s.ring) for (const [from, to] of s.arcs) { g.beginPath(); g.arc(...at(s.c), s.r * k, from * Math.PI / 180, to * Math.PI / 180); g.strokeStyle = s.ring; g.lineWidth = s.width * k; g.stroke(); }
    else if (s.word) {
      const gap = 1.3, all = s.word.reduce((n, l) => n + l.w + gap, -gap), [dx, dy] = [(s.to[0] - s.from[0]) / all, (s.to[1] - s.from[1]) / all]; let x = 0;
      for (const l of s.word) { const put = ([u, v]) => at([s.from[0] + (x + u) * dx, s.from[1] + (x + u) * dy + v / 10 * s.high]); line(l.at, put); if (l.hole) line(l.hole, put); x += l.w + gap; }
      g.fill('evenodd');
    } else { line(s.at); g.fill(); }
  };
  g.fillStyle = p.ground || ground; g.fillRect(0, 0, c.width, c.height);
  for (const half of two ? [p.left, p.right] : [[]]) { g.save(); g.beginPath(); g.rect(0, 0, wide, c.height); g.clip(); [...p.shapes, ...half].forEach(shape); g.restore(); g.translate(wide, 0); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (const { fill, tris } of letters) for (const t of tris) { g.beginPath(); line(t); g.fillStyle = g.strokeStyle = fill; g.lineWidth = 1; g.fill(); g.stroke(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; return map;
}

// the raised letters of the model: their triangles go in the picture, moved to their new place, and `bare` is the mesh without them
function lettering(mesh, l) {
  const { geometry } = mesh, { position } = geometry.attributes, ix = geometry.index, bare = ix.clone(), v = new THREE.Vector3(), tris = [], [a, b, y0, y1] = l.within;
  for (let i = 0; i < ix.count; i += 3) {
    const t = [0, 1, 2].map(j => { v.fromBufferAttribute(position, ix.getX(i + j)).applyMatrix4(mesh.matrixWorld); return [v.z, v.y]; });
    if (!t.every(([z, y]) => z < a && z > b && y > y0 && y < y1)) continue;
    tris.push(t.map(([z, y]) => [l.to[0] + (z - l.from[0]) * l.scale, l.to[1] + (y - l.from[1]) * l.scale])); for (const j of [1, 2]) bare.setX(i + j, ix.getX(i));
  }
  return { mesh, full: ix, bare, fill: l.fill, tris };
}

function place(mesh, p) { // where each point of the panel is in the picture
  const { position } = mesh.geometry.attributes, uv = new Float32Array(position.count * 2), v = new THREE.Vector3(), [a, b, y0, y1] = p.box, two = p.left || p.right;
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld); const u = ((p.plane === 'zy' ? v.z : Math.abs(v.x)) - a) / (b - a);
    uv[2 * i] = two ? (Math.min(1, Math.max(0, u)) + (v.x < 0 ? 1 : 0)) / 2 : u; uv[2 * i + 1] = (v.y - y0) / (y1 - y0);
  }
  mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// Call it once, while every part is where it belongs. It gives back a function that puts on the graphics of a paint
export function prepare(nodes, { livery, painted, looks }, colors, size) {
  const jobs = [], all = Object.values(nodes).flatMap(o => o.meshes || []), paint = all.find(m => m.userData.base.name === 'paint').userData.base;
  for (const m of all) { m.updateWorldMatrix(true, false); if (painted.includes(m.userData.base.name)) own(m, paint); }
  for (const { nodes: n, material, color, bright = 1, ...rest } of looks) for (const m of of(nodes, { nodes: n, material })) { const t = own(m); t.color.setHex(color).multiplyScalar(bright); Object.assign(t, rest); }
  for (const [id, { panels, looks: its = [] }] of Object.entries(livery)) {
    for (const p of panels) for (const n of p.nodes) {
      const one = { ...p, nodes: [n] }, letters = (p.letters || []).flatMap(l => of(nodes, { nodes: [n], material: l.material }).map(m => lettering(m, l))), map = draw(p, `#${new THREE.Color(colors[id]).getHexString()}`, size * (p.fine || 1), letters);
      for (const m of of(nodes, one)) { place(m, p); const t0 = own(m), was = t0.color.getHex(); if ('metalness' in p) t0.metalness = p.metalness; jobs.push(on => { for (const t of skins(m)) { t.map = on ? map : null; if (on) t.color.setHex(0xffffff); else if (t.name !== 'paint') t.color.setHex(was); t.needsUpdate = true; } }); }
      for (const l of letters) jobs.push(on => l.mesh.geometry.setIndex(on ? l.bare : l.full));
    }
    for (const l of its) for (const m of of(nodes, l)) { const was = own(m).color.getHex(); jobs.push(on => { for (const t of skins(m)) t.color.setHex(on ? l.color : was); }); }
    for (const j of jobs) j.id ||= id;
  }
  return id => { for (const j of jobs) j(j.id === id); };
}
