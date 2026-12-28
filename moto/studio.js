// The light around the bike, the floor under it, and how sharp it is drawn.
import { THREE } from '../js/scene.js';

const sceneOf = nodes => { let s = Object.values(nodes)[0]; while (s.parent) s = s.parent; return s; };

// A photo studio: a dark room with narrow light boxes, so that the paint stays deep and its edges draw sharp lines. Soft lamps go with the camera to light the engine
export function studio({ nodes, renderer, camera }) {
  const room = new THREE.Scene(), scene = sceneOf(nodes);
  room.background = new THREE.Color(.09, .09, .095);
  for (const [w, h, at, k] of [[14, 3.2, [0, 11, 0], 7], [1.6, 14, [11, 5, 5], 9], [1.6, 14, [-11, 5, 5], 9], [14, 1.2, [0, 7, 12], 6], [14, 1.2, [0, 7, -12], 6], [1.2, 10, [12, 4, -7], 5], [1.2, 10, [-12, 4, -7], 5]]) {
    const box = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); box.position.set(...at); box.lookAt(0, 0, 0); room.add(box);
  }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, .01).texture; pm.dispose();
  scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) o.intensity = 1.6; });
  if (!camera.parent) scene.add(camera);
  for (const [x, y, k] of [[-14, 9, .8], [15, 4, .6], [0, -8, .35]]) { const l = new THREE.DirectionalLight(0xffffff, k); l.position.set(x, y, 6); l.target.position.set(0, 0, -20); camera.add(l, l.target); }
  return floor(scene);
}

// a pool of light on the floor, and the shade under the bike. Seen from below it is not there
function floor(scene) {
  const S = 1024, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = S;
  const spot = (x, y, rx, ry, stops) => { g.save(); g.translate(x * S, y * S); g.scale(rx * S, ry * S); const f = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [at, color] of stops) f.addColorStop(at, color); g.fillStyle = f; g.fillRect(-1, -1, 2, 2); g.restore(); };
  spot(.5, .5, .5, .5, [[0, 'rgba(122,128,138,.5)'], [.45, 'rgba(88,93,102,.26)'], [1, 'rgba(60,64,72,0)']]);
  spot(.5, .5, .075, .27, [[0, 'rgba(6,7,9,.8)'], [.6, 'rgba(6,7,9,.5)'], [1, 'rgba(6,7,9,0)']]);
  for (const y of [.5 - 7.235 / 40, .5 + 7.235 / 40]) spot(.5, y, .026, .055, [[0, 'rgba(0,0,0,.95)'], [.5, 'rgba(0,0,0,.7)'], [1, 'rgba(0,0,0,0)']]);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, .01, -7.235); m.renderOrder = -10; scene.add(m); return m;
}

// The view is drawn extra fine as soon as it is still. While it turns, it is drawn as fine as this device does in time for the next picture
export function sharpen({ renderer, camera, nodes }) {
  const scene = sceneOf(nodes), seen = new THREE.Matrix4(), own = Math.min(devicePixelRatio, 3), gl = renderer.getContext(), dot = new Uint8Array(4), TIME = 6, area = () => innerWidth * innerHeight;
  let cost = 0, ease = 1, last = 0, pace = 16, timer = 0, turned = 0, calm = true; // cost: milliseconds for each pixel
  const best = () => Math.min(Math.max(2, own), Math.sqrt(9e6 / area())), least = Math.max(.8, own * .4);
  const quick = () => { const r = Math.max(least, Math.min(best(), cost ? Math.sqrt(TIME / cost / area()) : Math.min(own, 1.5)) * ease); return r > best() * .85 ? best() : r; };
  const fine = () => { const takes = r => cost * area() * r * r, r = [best(), Math.min(best(), own, 2), Math.min(own, 1.5)].find((q, i) => takes(q) < [50, 150, 250][i]); return calm && r ? Math.max(r, quick()) : quick(); }; // one picture may take longer than one of many
  const set = r => { if (Math.abs(renderer.getPixelRatio() - r) < .05) return; renderer.setPixelRatio(r); renderer.render(scene, camera); };
  const time = () => { const t = performance.now(); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); return performance.now() - t; }; // reading a dot waits until the picture is done
  const measure = () => { cost = Math.min(cost || 1, Math.min(time(), time(), time()) / (area() * renderer.getPixelRatio() ** 2)); set(fine()); };
  setTimeout(measure, 400); setTimeout(measure, 6000); // again when loading is over
  return () => { // after every picture
    const now = performance.now(), gap = now - last, still = seen.equals(camera.matrixWorld); last = now; seen.copy(camera.matrixWorld);
    if (gap < 250) pace += (gap - pace) * .15; else pace = 16;
    if (!still) turned = now;
    if (pace > 22 && (!still || now - turned > 900)) { pace = 16; if (still) calm = false; else ease = Math.max(.5, ease * .85); setTimeout(() => set(quick())); } // a part that glows keeps the pictures coming, even when the view is still
    if (still) return;
    if (gap > 250) setTimeout(() => set(quick()));
    clearTimeout(timer); timer = setTimeout(() => set(fine()), 350);
  };
}

// Gets the see-through and glowing looks of the parts ready while nothing happens, and keeps them. Otherwise the first look at each step would stutter
export async function warm({ renderer, camera, nodes, size, glow }, owner) {
  const scene = sceneOf(nodes), looks = new Map(), keep = [];
  for (const n in nodes) for (const m of nodes[n].meshes || []) {
    const base = m.userData.base, s = size[owner[n]], add = (id, make) => { const k = base.uuid + id; if (!looks.has(k)) looks.set(k, () => { const c = base.clone(); make(c); return new THREE.Mesh(m.geometry, c); }); };
    add('thin', c => { c.transparent = true; c.opacity = .09; c.depthWrite = false; }); if (s) add(s < .5, c => glow(c, base, s));
  }
  const all = [...looks.values()];
  while (all.length) { const group = new THREE.Group(); group.add(...all.splice(0, 8).map(make => make())); await renderer.compileAsync(group, camera, scene); keep.push(group); await new Promise(r => setTimeout(r, 30)); } // a few at a time
  return keep; // whoever holds them holds the looks
}

// The shadows of a part that moves in a step are drawn a few times a second, not for every picture
export function shade({ nodes }, moving) {
  let last = 0; sceneOf(nodes).traverse(o => { if (!o.isDirectionalLight || !o.castShadow) return; o.shadow.autoUpdate = false;
    Object.defineProperty(o.shadow, 'needsUpdate', { get: () => { const now = performance.now(); if (moving() && now - last < 150) return false; last = now; return true; }, set() {} }); });
}
