// The light around the bike, the floor under it, and how sharp it is drawn.
import { THREE } from '../js/scene.js';

// A photo studio: a dark room with narrow light boxes, so that the paint stays deep and its edges draw sharp lines. Soft lamps go with the camera to light the engine
export function studio({ nodes, renderer, camera }) {
  const room = new THREE.Scene(); let scene = Object.values(nodes)[0]; while (scene.parent) scene = scene.parent;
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

// The view is drawn extra fine as soon as it is still. While it turns, or on a slow device, it is drawn as fine as stays smooth
export function sharpen({ renderer, camera, draw }) {
  const seen = new THREE.Matrix4(), most = 9e6, own = Math.min(devicePixelRatio, 3), room = () => Math.sqrt(most / (innerWidth * innerHeight)), gl = renderer.getContext(), dot = new Uint8Array(4);
  const quick = () => Math.min(own, 2, room()) * ease, fine = () => slow ? quick() : Math.min(Math.max(2, own), room()); let slow = true, ease = 1, last = 0, pace = 16, timer = 0, busy = false;
  const paint = () => { busy = true; const t = performance.now(); draw(t / 1000, true); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); busy = false; return performance.now() - t; }; // reading a dot waits until the picture is done
  const set = r => { if (Math.abs(renderer.getPixelRatio() - r) < .05) return; busy = true; renderer.setPixelRatio(r); draw(performance.now() / 1000, true); busy = false; };
  setTimeout(() => { paint(); slow = paint() > 25; set(fine()); }, 300);
  return () => { // after every picture
    if (busy) return; const now = performance.now(), gap = now - last, still = seen.equals(camera.matrixWorld); last = now; seen.copy(camera.matrixWorld);
    if (gap < 250) pace += (gap - pace) * .12;
    if (pace > 30) { pace = 16; if (still) slow = true; else ease = Math.max(.6, ease - .15); setTimeout(() => set(quick())); } // a part that glows keeps the pictures coming, even when the view is still
    if (still) return;
    if (gap > 250) setTimeout(() => set(quick()));
    clearTimeout(timer); timer = setTimeout(() => set(fine()), 220);
  };
}
