"""Placeholder geometry for the CBR650R. python3 car-src/honda-cbr650r-eclutch-2026/build.py OUTDIR

Wheelbase, rake, trail, tire sizes and outer size are the published ones. EVERYTHING ELSE IS AN ESTIMATE: shapes, positions,
number and size of fasteners. App units: 1 = 10 cm, x to the rider's left, y up, z forward, 0 on the ground under the front axle.
Left and right parts have full names (_left, _right), never the ending _r: the app would treat those as mirrored twins."""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tools'))
import model as m  # noqa: E402  (brings bpy)
import bpy  # noqa: E402
import numpy as np  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/cbr650r'
WB, RAKE, TRAIL = 14.48, math.radians(25.5), 1.016           # published: 57.0 in, 25.5 degrees, 4.0 in
RF, RR = 2.159 + 1.2 * .70, 2.159 + 1.8 * .55                # published: 120/70-17 and 180/55-17
AX_F, AX_R = np.array([0, RF, 0.]), np.array([0, RR, -WB])
UP = np.array([0, math.cos(RAKE), -math.sin(RAKE)])          # along the fork
steer = lambda y: np.array([0, y, TRAIL - y * math.tan(RAKE)])
fork = lambda x, t: AX_F + UP * t + np.array([x, 0, 0])

M = {
    'red': m.material('paint_red', (.52, .008, .012), .1, .24), 'black': m.material('paint_black', (.012, .012, .014), .1, .3),
    'plastic': m.material('plastic', (.022, .022, .024), 0, .62), 'rubber': m.material('rubber', (.014, .014, .015), 0, .9),
    'alu': m.material('aluminum', (.55, .56, .58), .85, .36), 'cast': m.material('cast', (.16, .165, .175), .6, .5),
    'bronze': m.material('wheel_bronze', (.035, .035, .038), .6, .38), 'steel': m.material('steel', (.42, .43, .45), .95, .28),
    'dark': m.material('frame_black', (.03, .031, .034), .45, .42), 'exhaust': m.material('exhaust', (.36, .33, .30), .95, .3),
    'gold': m.material('chain', (.30, .27, .2), .9, .36), 'seat': m.material('seat', (.02, .02, .021), 0, .82),
    'lens': m.material('lens', (.85, .9, 1.), 0, .08), 'amber': m.material('amber', (.95, .32, .02), 0, .25), 'tail': m.material('lamp_red', (.75, .01, .01), 0, .2),
    'screen': m.material('screen', (.06, .065, .075), .1, .08), 'blue': m.material('connector', (.5, .52, .55), 0, .5), 'eclutch': m.material('eclutch', (.10, .10, .11), .7, .32),
    'paper': m.material('filter_paper', (.62, .47, .2), 0, .9), 'spring': m.material('spring', (.6, .02, .02), .3, .35), 'glass': m.material('mirror', (.7, .75, .8), 1, .05),
}
A = np.asarray


def unit(v):
    return A(v, float) / np.linalg.norm(v)


def mesh(name, verts, faces, mat, smooth=True, bevel=0):
    o = m.add(name, [m.at(*map(float, v)) for v in verts], faces, M[mat], smooth)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments, b.limit_method = bevel, 3, 'ANGLE'
    if smooth:
        o.modifiers.new('n', 'WEIGHTED_NORMAL')
        o.data.set_sharp_from_angle(angle=math.radians(38))
    return o


def join(name, objs):
    for o in objs:                                             # shapes first, so that no bevel goes over the whole part
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
            for mod in list(o.modifiers):
                bpy.ops.object.modifier_apply(modifier=mod.name)
    if len(objs) > 1:
        with bpy.context.temp_override(active_object=objs[0], selected_objects=objs, selected_editable_objects=objs):
            bpy.ops.object.join()
    objs[0].name = objs[0].data.name = name
    return objs[0]


def spline(pts, n):
    """Catmull-Rom through pts, n steps between two of them."""
    p = [A(q, float) for q in pts]
    p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    out = []
    for i in range(1, len(p) - 2):
        for k in range(n):
            t = k / n
            out.append(.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t * t + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3))
    return out + [p[-2]]


def loft(name, rings, mat, closed=False, bevel=0):
    n, k = len(rings[0]), len(rings)
    f = [(i * n + j, i * n + (j + 1) % n, ((i + 1) % k) * n + (j + 1) % n, ((i + 1) % k) * n + j) for i in range(k if closed else k - 1) for j in range(n)]
    if not closed:
        f += [tuple(range(n)), tuple(range((k - 1) * n, k * n))]
    return mesh(name, [v for r in rings for v in r], f, mat, True, bevel)


def tube(name, pts, r, mat, n=6, sides=14, flat=None, closed=False):
    """A pipe through pts. r: radius, or one for each point. flat=(a, b): an oval, a sideways and b upright."""
    line = spline(pts, n) if n > 1 else [A(p, float) for p in pts]
    rad = np.interp(np.linspace(0, 1, len(line)), np.linspace(0, 1, len(r)), r) if isinstance(r, (list, tuple)) else [r] * len(line)
    if closed:
        line, rad = line[:-1], rad[:-1]
    rings, a = [], None
    for i, p in enumerate(line):
        t = unit(line[(i + 1) % len(line)] - line[i - 1]) if closed or 0 < i < len(line) - 1 else unit(line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)])
        if flat or a is None:
            a = A([1., 0, 0]) if abs(t[0]) < .9 else A([0, 1., 0])
        a = unit(a - t * a.dot(t))
        b = np.cross(t, a)
        fa, fb = flat or (1, 1)
        q = .62 if flat else 1
        c = lambda w: math.copysign(abs(w) ** q, w)
        rings.append([p + a * c(math.cos(u)) * rad[i] * fa + b * c(math.sin(u)) * rad[i] * fb for u in np.linspace(0, 2 * math.pi, sides, endpoint=False)])
    return loft(name, rings, mat, closed)


def lathe(name, c, axis, prof, mat, sides=48, ring=False):
    """prof: (along the axis, radius). ring: the profile closes on itself, such as a tire."""
    ax = unit(axis)
    a = unit(np.cross(ax, [0, 1., 0]) if abs(ax[1]) < .9 else np.cross(ax, [1., 0, 0]))
    b = np.cross(ax, a)
    rings = [[A(c) + ax * d + (a * math.cos(u) + b * math.sin(u)) * max(r, .002) for u in np.linspace(0, 2 * math.pi, sides, endpoint=False)] for d, r in prof]
    return loft(name, rings, mat, ring)


def box(name, c, size, mat, bevel=.06, tilt=0, taper=(1, 1)):
    """tilt: degrees, the top leans to the front. taper: how wide and long the top is."""
    t = math.radians(tilt)
    v = []
    for y in (-.5, .5):
        k = taper if y > 0 else (1, 1)
        for x, z in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)):
            X, Y, Z = x * size[0] * k[0], y * size[1], z * size[2] * k[1]
            v.append((c[0] + X, c[1] + Y * math.cos(t) - Z * math.sin(t), c[2] + Z * math.cos(t) + Y * math.sin(t)))
    return mesh(name, v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, True, bevel)


def surface(grid, n=7):
    rows = [spline(r, n) for r in grid]
    cols = [spline([r[j] for r in rows], n) for j in range(len(rows[0]))]
    return np.array(cols).transpose(1, 0, 2)


def sheet(name, S, mat, thick=.05, lift=0):
    """A panel with a thickness from a net of points."""
    du, dv = np.gradient(S, axis=0), np.gradient(S, axis=1)
    N = np.cross(du, dv)
    N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
    if (N * (S - A([0, 6.5, -7]))).sum() < 0:                 # normals point away from the middle of the bike
        N = -N
    h, w = S.shape[:2]
    top, low = S + N * lift, S + N * (lift - thick)
    f, k = [], h * w
    for i in range(h - 1):
        for j in range(w - 1):
            q = (i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j)
            f += [q, tuple(k + v for v in q[::-1])]
    edge = [j for j in range(w)] + [i * w + w - 1 for i in range(1, h)] + [(h - 1) * w + j for j in range(w - 2, -1, -1)] + [i * w for i in range(h - 2, 0, -1)]
    f += [(a, b, b + k, a + k) for a, b in zip(edge, edge[1:] + edge[:1])]
    return mesh(name, np.concatenate([top.reshape(-1, 3), low.reshape(-1, 3)]), f, mat)


def piece(S, corners, n=14):
    """A part of a net between four corners (row, column), each from 0 to 1."""
    h, w = S.shape[0] - 1, S.shape[1] - 1
    c = [A(q, float) for q in corners]
    out = np.zeros((n, n, 3))
    for i, a in enumerate(np.linspace(0, 1, n)):
        for j, b in enumerate(np.linspace(0, 1, n)):
            u, v = (c[0] * (1 - b) + c[1] * b) * (1 - a) + (c[3] * (1 - b) + c[2] * b) * a
            y, x = min(u * h, h - 1e-6), min(v * w, w - 1e-6)
            i0, j0 = int(y), int(x)
            y, x = y - i0, x - j0
            out[i, j] = (S[i0, j0] * (1 - x) + S[i0, j0 + 1] * x) * (1 - y) + (S[i0 + 1, j0] * (1 - x) + S[i0 + 1, j0 + 1] * x) * y
    return out


flip = lambda g, s: [[(p[0] * s, p[1], p[2]) for p in r] for r in g]
whole = lambda half: [[(-x, y, z) for x, y, z in r[:0:-1]] + list(r) for r in half]  # a half net from the middle outward, made whole
SIDES = ((1, 'left'), (-1, 'right'))


def bolt(name, p, axis, r=.07, long=.32, mat='steel'):
    ax = unit(axis)
    head = lathe(name, A(p) - ax * long, ax, [(0, 0), (0, r * .5), (long - .01, r * .5), (long - .01, r), (long + r * .75, r), (long + r * .95, r * .8), (long + r * .95, r * .45), (long + r * .4, r * .4), (long + r * .4, 0)], mat, 18)
    return join(name, [head])


# ---------------------------------------------------------------- frame
f = []
for s, _ in SIDES:
    f += [tube('f', [(s * .32, 8.75, -3.15), (s * 1.15, 8.2, -4.4), (s * 1.62, 7.3, -6.4), (s * 1.6, 6.2, -8.2), (s * 1.4, 4.9, -9.2), (s * 1.3, 3.7, -9.5)], .3, 'dark', flat=(.62, 1.25)),
          tube('f', [(s * .3, 7.9, -2.8), (s * 1.25, 7.2, -4.4), (s * 1.6, 6.9, -6.6)], .17, 'dark')]
f += [lathe('f', steer(7.85), UP, [(0, .3), (0, .42), (1.35, .42), (1.35, .3)], 'dark', 28, True), tube('f', [(-1.4, 6.6, -8.1), (1.4, 6.6, -8.1)], .2, 'dark', 1), tube('f', [(-1.3, 3.9, -9.45), (1.3, 3.9, -9.45)], .2, 'dark', 1)]
join('main_frame', f)
f = []
for s, _ in SIDES:
    f += [tube('f', [(s * 1.35, 6.95, -8.5), (s * 1.1, 7.35, -10.5), (s * .85, 8.1, -13), (s * .55, 8.6, -15.2)], .15, 'dark'), tube('f', [(s * 1.4, 5.8, -9.1), (s * 1.1, 6.5, -10.8), (s * .85, 7.75, -13)], .13, 'dark')]
f += [tube('f', [(-w, y, z), (w, y, z)], .1, 'dark', 1) for w, y, z in ((1.1, 7.35, -10.5), (.85, 8.1, -13), (.55, 8.6, -15.2))]
join('subframe', f)

# ---------------------------------------------------------------- engine
f = [box('e', (0, 4.15, -7), (3.7, 1.9, 4.3), 'cast', .22), box('e', (0, 5.2, -7.9), (3.0, .9, 2.2), 'cast', .2, taper=(.85, .75))]
f += [box('e', (x, 4.15, -4.83), (.08, 1.5, .12), 'cast', .02) for x in np.linspace(-1.6, 1.6, 9)]
join('crankcase', f)
tilt = math.radians(30)
cyl = lambda d: A([0, 4.9 + d * math.cos(tilt), -6 + d * math.sin(tilt)])
f = [box('e', cyl(.75), (3.5, 1.3, 1.5), 'cast', .1, 30)] + [box('e', cyl(.3 + .17 * i), (3.72, .055, 1.72), 'cast', .015, 30) for i in range(6)]
join('cylinders', f)
join('cylinder_head', [box('e', cyl(1.75), (3.6, .72, 1.75), 'cast', .12, 30)])
join('head_cover', [box('e', cyl(2.35), (3.4, .5, 1.6), 'black', .16, 30, (.92, .75))])
join('oil_pan', [box('e', (0, 2.72, -6.7), (2.9, .96, 3.2), 'cast', .16, taper=(1.15, 1.1))])
for i, x in enumerate((1.25, .42, -.42, -1.25), 1):
    c = cyl(2.5) + A([x, 0, 0])
    join(f'ignition_coil_{i}', [lathe('c', c, (0, math.cos(tilt), math.sin(tilt)), [(-.3, .1), (.05, .1), (.05, .15), (.28, .15), (.3, 0)], 'plastic', 20), box('c', c + A([0, .22, -.12]), (.2, .16, .3), 'plastic', .03, 30)])
join('alternator_cover', [lathe('c', (1.8, 4.2, -6.2), (1, 0, 0), [(0, 1.02), (.18, 1.02), (.3, .93), (.42, .55), (.45, 0)], 'cast')])
join('sprocket_cover', [lathe('c', (1.8, 4.35, -8.6), (1, 0, 0), [(0, .74), (.34, .74), (.42, .66), (.42, 0)], 'plastic'), box('c', (1.98, 4.85, -8.2), (.34, .5, .8), 'plastic', .08)])
join('clutch_cover', [lathe('c', (-1.8, 4.3, -7.9), (-1, 0, 0), [(0, 1.14), (.28, 1.14), (.42, 1.02), (.5, .7), (.52, 0)], 'cast'), lathe('c', (-1.8, 4.0, -5.9), (-1, 0, 0), [(0, .72), (.22, .72), (.3, .6), (.32, 0)], 'cast')])
# E-Clutch: on the right, on the clutch side. Its real outline has to come from a scan
join('eclutch_unit', [box('c', (-2.45, 5.0, -7.75), (.5, 1.15, 1.9), 'eclutch', .16, taper=(.8, .86)), lathe('c', (-2.2, 4.3, -7.95), (-1, 0, 0), [(0, .72), (.36, .72), (.46, .62), (.48, 0)], 'eclutch')])
join('eclutch_motors', [lathe('c', (-2.45, 5.72, z), (-.25, 1, 0), [(-.2, .3), (.42, .3), (.5, .24), (.52, 0)], 'eclutch', 30) for z in (-7.35, -8.1)])
join('eclutch_connector', [box('c', (-2.3, 5.7, -8.75), (.24, .22, .36), 'blue', .03), tube('c', [(-2.3, 5.75, -8.9), (-2.0, 6.2, -9.3), (-1.3, 6.8, -9.5)], .055, 'rubber')])
join('oil_filter', [lathe('c', (.75, 3.55, -4.86), (0, -.1, 1), [(0, .3), (.1, .34), (.72, .34), (.8, .28), (.81, 0)], 'black', 36), box('c', (.75, 3.55, -4.98), (.9, .8, .3), 'cast', .08)])
bolt('drain_bolt', (-.5, 2.24, -7.3), (0, -1, 0), .11, .2)
join('oil_filler_cap', [lathe('c', (-2.05, 3.55, -6.75), (-1, 0, 0), [(0, .2), (.12, .2), (.12, .16), (.24, .16), (.26, 0)], 'plastic', 24)])
join('oil_level_window', [lathe('c', (-1.8, 2.95, -7.1), (-1, 0, 0), [(-.3, .2), (.06, .2), (.06, .14), (.04, 0)], 'glass', 24)])
for s, side in SIDES:
    bolt(f'engine_mount_front_{side}', (s * 1.98, 6.75, -5.35), (s, 0, 0), .15, .6)
    bolt(f'engine_mount_upper_rear_{side}', (s * 1.98, 6.1, -8.35), (s, 0, 0), .15, .6)
    bolt(f'engine_mount_lower_rear_{side}', (s * 1.75, 3.9, -9.4), (s, 0, 0), .15, .6)
    join(f'engine_hanger_{side}', [box('c', (s * 1.84, 6.75, -5.35), (.12, .8, .7), 'alu', .05, taper=(1, .7))])
    join(f'frame_slider_{side}', [lathe('c', (s * 2.02, 6.75, -5.35), (s, 0, 0), [(0, .17), (.5, .17), (.5, .3), (1.05, .3), (1.2, .22), (1.2, .1), (.9, .1), (.9, 0)], 'plastic', 32)])
    bolt(f'frame_slider_bolt_{side}', (s * 2.95, 6.75, -5.35), (s, 0, 0), .1, 1.5)

# ---------------------------------------------------------------- intake, cooling, exhaust
join('airbox', [box('a', (0, 7.72, -5.7), (2.3, .75, 2.7), 'plastic', .2)])
join('air_filter', [box('a', (0, 8.12, -5.7), (1.5, .16, 1.9), 'paper', .03)] + [box('a', (x, 8.21, -5.7), (.035, .07, 1.8), 'paper', .005) for x in np.linspace(-.68, .68, 14)])
join('airbox_cover', [box('a', (0, 8.33, -5.7), (2.25, .3, 2.65), 'plastic', .12, taper=(.9, .9))])
for i, (x, z) in enumerate(((.95, -4.6), (-.95, -4.6), (.95, -6.8), (-.95, -6.8)), 1):
    bolt(f'airbox_screw_{i}', (x, 8.5, z), (0, 1, 0), .055, .3)
join('throttle_bodies', [lathe('a', (x, 7.1, -5.35), (0, .87, .3), [(-.4, .22), (.2, .22), (.2, .27), (.35, .27), (.35, .2)], 'alu', 24) for x in (1.25, .42, -.42, -1.25)] + [tube('a', [(-1.5, 7.2, -5.65), (1.5, 7.2, -5.65)], .07, 'steel', 1)])
R = lambda x, y, z=0: A([x, 5.75 + y * math.cos(.22) - z * .2, -3.72 - y * math.sin(.22) * .55 + z])
f = [box('r', R(0, 0), (3.3, 2.1, .26), 'black', .02, -7)] + [box('r', R(0, y, .13), (3.2, .035, .05), 'cast', .004) for y in np.linspace(-.95, .95, 22)]
f += [box('r', R(s * 1.8, 0), (.32, 2.25, .36), 'plastic', .08, -7) for s in (1, -1)]
join('radiator', f)
join('radiator_fan', [lathe('r', R(.5, 0, -.36), (0, 0, 1), [(-.12, .8), (.12, .8), (.12, .72), (-.12, .72)], 'plastic', 40, True), lathe('r', R(.5, 0, -.36), (0, 0, 1), [(-.12, .22), (.1, .22), (.12, 0)], 'plastic', 24)] + [box('r', R(.5 + .45 * math.cos(a), .45 * math.sin(a), -.36), (.14 + .4 * abs(math.cos(a)), .14 + .4 * abs(math.sin(a)), .04), 'plastic', .01) for a in np.linspace(0, 2 * math.pi, 7, endpoint=False)])
join('radiator_hose_upper', [tube('r', [R(-1.75, .8), (-1.95, 6.75, -4.3), (-1.75, 6.75, -4.9)], .15, 'rubber')])
join('radiator_hose_lower', [tube('r', [R(1.75, -.85), (1.95, 4.5, -4.3), (1.9, 3.9, -4.9)], .15, 'rubber')])
f = []
for x, off in ((1.25, .0), (.42, .12), (-.42, .24), (-1.25, .36)):
    p = cyl(1.6) + A([x, -.3, .85])
    f.append(tube('x', [p, p + A([-.02, -.28, .3]), (x - .15, 5.2, -4.12), (x * .8 - .5, 3.5, -4.12 - off * .3), (x * .45 - .75, 2.3, -4.75 - off), (x * .22 - .9, 1.95, -6.1), (-1.0 + x * .1, 1.95, -7.4)], .175, 'exhaust', 7, 16))
join('exhaust_headers', f + [tube('x', [(-.95, 1.95, -7.1), (-1.1, 1.98, -8), (-1.3, 2.1, -8.8)], [.34, .36, .3], 'exhaust')])
join('muffler', [tube('x', [(-1.3, 2.1, -8.7), (-1.5, 2.25, -9.3), (-1.75, 2.75, -10.6), (-1.85, 3.0, -11.5)], [.42, .62, .62, .5], 'exhaust', 6, 24, (.85, 1.15)), lathe('x', (-1.86, 3.03, -11.45), (-.05, .2, -1), [(0, .3), (.3, .3), (.3, .22), (0, .22)], 'steel', 28, True)])
join('muffler_guard', [sheet('x', surface([[(-2.02, 2.75, -9.2), (-2.32, 3.2, -10.3), (-2.4, 3.45, -11.4)], [(-2.1, 2.3, -9.2), (-2.42, 2.7, -10.4), (-2.45, 3.0, -11.5)], [(-1.95, 1.85, -9.2), (-2.3, 2.2, -10.5), (-2.35, 2.6, -11.5)]]), 'black')])

# ---------------------------------------------------------------- front end
for s, side in SIDES:
    join(f'fork_{side}', [lathe('k', fork(s * 1.02, 0), UP, [(-.45, .25), (.15, .28), (.55, .24), (.55, .205), (3.4, .205)], 'steel', 28), lathe('k', fork(s * 1.02, 3.2), UP, [(0, .3), (.15, .31), (.2, .275), (3.85, .275), (3.9, .22), (3.98, .2), (4, 0)], 'black', 28), box('k', fork(s * 1.02, .35) + A([0, 0, -.32]), (.18, .9, .35), 'cast', .05)])
tri = lambda t, h, n: join(n, [lathe('k', fork(s * 1.02, t), UP, [(0, .4), (h, .4), (h, .28), (0, .28)], 'alu', 28, True) for s in (1, -1)] + [box('k', fork(0, t + h / 2) + A([0, 0, -.12]), (1.7, h, .75), 'alu', .08, -25.5)])
tri(4.55, .42, 'lower_triple_clamp')
tri(6.75, .26, 'upper_triple_clamp')
f = [tube('w', [(-1.35, RF, 0), (1.35, RF, 0)], .11, 'steel', 1), lathe('w', (1.28, RF, 0), (1, 0, 0), [(0, .2), (.12, .2), (.12, 0)], 'steel', 6)]
join('front_axle', f)


def wheel(pre, c, R0, half, rim_mat='bronze'):
    prof = [(-half * .62, 2.2), (-half * .98, 2.42), (-half, R0 - .38), (-half * .74, R0 - .12), (-half * .36, R0 - .02), (0, R0), (half * .36, R0 - .02), (half * .74, R0 - .12), (half, R0 - .38), (half * .98, 2.42), (half * .62, 2.2)]
    join(pre + '_tire', [lathe('w', c, (1, 0, 0), prof, 'rubber', 72, True)])
    f = [lathe('w', c, (1, 0, 0), [(-half * .72, 2.26), (-half * .72, 2.06), (-half * .5, 2.0), (half * .5, 2.0), (half * .72, 2.06), (half * .72, 2.26), (half * .4, 2.12), (-half * .4, 2.12)], rim_mat, 72, True), lathe('w', c, (1, 0, 0), [(-.5, .16), (-.5, .42), (.5, .42), (.5, .16)], rim_mat, 32, True)]
    for k in range(5):
        for d in (-.13, .13):
            a, b = 2 * math.pi * k / 5 + d * .6, 2 * math.pi * k / 5 + d * 1.75
            f.append(tube('w', [A(c) + A([0, math.cos(a), math.sin(a)]) * .36, A(c) + A([0, math.cos((a + b) / 2), math.sin((a + b) / 2)]) * 1.2, A(c) + A([0, math.cos(b), math.sin(b)]) * 2.05], [.17, .12, .15], rim_mat, 4, 12))
    join(pre + '_wheel', f)


def disc(name, c, s, r, inner):
    rim = [lathe('d', c, (s, 0, 0), [(-.025, r), (.025, r), (.025, inner), (-.025, inner)], 'steel', 72, True)]
    rim += [tube('d', [A(c) + A([0, math.cos(a), math.sin(a)]) * .4, A(c) + A([0, math.cos(a + .22), math.sin(a + .22)]) * (inner + .05)], .055, 'black', 1, 8) for a in np.linspace(0, 2 * math.pi, 10, endpoint=False)]
    return join(name, rim)


def caliper(name, c, ang, s, long=1.05, r=.62):
    a = math.radians(ang)
    d = A([0, math.cos(a), math.sin(a)])
    t = A([0, -math.sin(a), math.cos(a)])
    p = A(c) + d * r
    return join(name, [tube('b', [p - t * long / 2, p, p + t * long / 2], .25, 'black', 4, 16, (1.15, 1.1))] + [lathe('b', p + t * k + A([s * .22, 0, 0]), (s, 0, 0), [(0, .17), (.1, .17), (.12, .1), (.12, 0)], 'cast', 24) for k in (-.27, .27)])


wheel('front', AX_F, RF, .6)
wheel('rear', AX_R, RR, .9)
for s, side in SIDES:
    disc(f'front_brake_disc_{side}', AX_F + A([s * .68, 0, 0]), s, 1.55, 1.18)
    caliper(f'front_brake_caliper_{side}', AX_F + A([s * .74, 0, 0]), -118, s, r=1.42)
    for i, k in enumerate((.42, -.42), 1):
        a = math.radians(-118)
        bolt(f'front_caliper_bolt_{side}_{i}', AX_F + A([s * 1.06, math.cos(a) * 1.5 - math.sin(a) * k, math.sin(a) * 1.5 + math.cos(a) * k]), (s, 0, 0), .09, .3)
    join(f'front_brake_hose_{side}', [tube('b', [AX_F + A([s * .85, -.55, -1.5]), (s * .95, 4.2, -1.75), (s * .8, 6.4, -2.0), (s * .3, 7.6, -2.3)], .05, 'rubber')])
arc = lambda r, a: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
join('front_fender', [sheet('n', surface([[(x, RF + arc(r, a)[0], arc(r, a)[1]) for x, r in ((-.84, 2.7), (-.7, 3.16), (0, 3.3), (.7, 3.16), (.84, 2.7))] for a in (34, 10, -18, -48, -72)]), 'black')])

# ---------------------------------------------------------------- handlebars and controls
g = lambda s, k: A([s * (1.15 + k), 9.42 - k * .12, -3.0 - k * .36])
f = [lathe('h', fork(s * 1.02, 7.02), UP, [(0, .4), (.24, .4), (.24, .22), (0, .22)], 'alu', 28, True) for s in (1, -1)] + [tube('h', [g(s, 0), g(s, 2.1)], .11, 'black', 1) for s in (1, -1)]
join('handlebars', f)
for s, side in SIDES:
    join(f'grip_{side}', [tube('h', [g(s, .95), g(s, 2.15)], .165, 'rubber', 1, 20), tube('h', [g(s, 2.15), g(s, 2.42)], .17, 'steel', 1, 20)])
    join(f'switch_{side}', [box('h', g(s, .72) + A([0, .02, .02]), (.42, .42, .36), 'plastic', .08)])
join('clutch_lever', [tube('h', [g(1, .55) + A([0, 0, .3]), g(1, 1.2) + A([0, -.03, .52]), g(1, 2.3) + A([0, -.05, .42])], [.1, .07, .08], 'alu')])
join('clutch_cable', [tube('h', [g(1, .5) + A([0, 0, .3]), (.9, 9.1, -2.3), (.7, 7.6, -3.3), (-.6, 6.6, -5), (-1.9, 5.9, -6.6), (-2.2, 5.4, -7)], .045, 'rubber')])
join('front_brake_lever', [tube('h', [g(-1, .55) + A([0, 0, .3]), g(-1, 1.2) + A([0, -.03, .52]), g(-1, 2.3) + A([0, -.05, .42])], [.1, .07, .08], 'alu')])
join('front_master_cylinder', [box('h', g(-1, .4) + A([0, .05, .3]), (.62, .24, .24), 'black', .06), lathe('h', g(-1, .3) + A([0, .2, .5]), (0, 1, 0), [(0, .2), (.32, .22), (.36, .22), (.38, 0)], 'plastic', 28)])
join('display', [box('h', (0, 9.6, -2.35), (1.45, .85, .14), 'plastic', .05, -42), box('h', (0, 9.63, -2.42), (1.25, .66, .1), 'glass', .02, -42)])
join('ignition_switch', [lathe('h', steer(9.35), UP, [(0, .26), (.22, .26), (.25, .2), (.25, 0)], 'plastic', 28)])

# ---------------------------------------------------------------- rear end
f = []
for s in (1, -1):
    f += [tube('s', [(s * 1.05, 4.35, -9.5), (s * 1.25, 4.5, -10.6), (s * 1.3, 3.95, -12.6), (s * 1.28, 3.2, -14.3), (s * 1.28, 3.13, -14.95)], [.3, .34, .3, .27, .22], 'alu', flat=(.6, 1.3))]
join('swingarm', f + [tube('s', [(-1.15, 4.4, -9.5), (1.15, 4.4, -9.5)], .3, 'alu', 1), box('s', (0, 4.5, -10.55), (2.4, .55, .7), 'alu', .12)])
bolt('swingarm_pivot', (1.62, 4.4, -9.5), (1, 0, 0), .2, 3.2)
top, low = A([0, 6.75, -9.15]), A([0, 4.7, -10.55])
d = unit(top - low)
e1, e2 = A([1., 0, 0]), np.cross(d, [1., 0, 0])
coil = [low + d * (.35 + 1.5 * t) + (e1 * math.cos(t * 2 * math.pi * 6) + e2 * math.sin(t * 2 * math.pi * 6)) * .34 for t in np.linspace(0, 1, 110)]
join('rear_shock', [lathe('s', low, d, [(0, .16), (.3, .16), (.3, .4), (.36, .4), (.36, .1), (1.7, .1)], 'steel', 28), lathe('s', low + d * 1.3, d, [(0, .22), (.5, .22), (.5, .4), (.62, .4), (.62, .24), (1.15, .2), (1.18, 0)], 'black', 28), tube('s', coil, .06, 'spring', 1, 10)])
join('rear_axle', [tube('w', [(-1.6, RR, -WB), (1.6, RR, -WB)], .13, 'steel', 1), lathe('w', (1.5, RR, -WB), (1, 0, 0), [(0, .24), (.1, .24), (.1, 0)], 'steel', 28)])
join('rear_axle_nut', [lathe('w', (-1.5, RR, -WB), (-1, 0, 0), [(0, .25), (.04, .25), (.04, .2), (.24, .2), (.24, .1), (0, .1)], 'steel', 6, True)])
for s, side in SIDES:
    join(f'chain_adjuster_{side}', [box('w', (s * 1.46, RR, -WB - .1), (.08, .5, .75), 'steel', .03), tube('w', [(s * 1.32, RR, -14.8), (s * 1.32, RR, -15.35)], .05, 'steel', 1, 12), lathe('w', (s * 1.32, RR, -15.02), (0, 0, -1), [(0, .11), (.1, .11), (.1, 0)], 'steel', 6), lathe('w', (s * 1.32, RR, -15.16), (0, 0, -1), [(0, .11), (.1, .11), (.1, 0)], 'steel', 6)])
disc('rear_brake_disc', AX_R + A([-.98, 0, 0]), -1, 1.2, .86)
caliper('rear_brake_caliper', AX_R + A([-1.0, 0, 0]), 48, -1, .8, 1.02)
join('rear_brake_hose', [tube('b', [(-1.15, 4.1, -13.6), (-1.5, 4.75, -12), (-1.5, 4.9, -10.2), (-1.55, 4.6, -9.3)], .05, 'rubber')])


def sprocket(name, c, r, teeth, w=.07):
    pts = [(rr * math.cos(a), rr * math.sin(a)) for i in range(teeth) for rr, a in ((r - .07, 2 * math.pi * i / teeth), (r + .05, 2 * math.pi * (i + .35) / teeth), (r + .05, 2 * math.pi * (i + .65) / teeth))]
    return loft(name, [[A(c) + A([x, p[0] * k, p[1] * k]) for p in pts] for x, k in ((-w / 2, 1), (w / 2, 1), (w / 2, .6), (-w / 2, .6))], 'steel', True)


FS, RS, CX = A([0, 4.35, -8.6]), AX_R, 1.62                    # chain on the left. Tooth counts here are for the looks only
join('front_sprocket', [sprocket('c', FS + A([CX, 0, 0]), .38, 15), lathe('c', FS + A([CX - .2, 0, 0]), (1, 0, 0), [(0, .24), (.32, .24), (.34, 0)], 'steel', 24)])
join('rear_sprocket', [sprocket('c', RS + A([CX, 0, 0]), 1.06, 42), lathe('c', RS + A([CX - .5, 0, 0]), (1, 0, 0), [(0, .55), (.45, .62), (.45, .3), (0, .3)], 'cast', 36, True)])
v = (RS - FS)[1:]
L = np.linalg.norm(v)
base, beta = math.atan2(v[1], v[0]), math.acos((.38 - 1.06) / L)
P = lambda c, r, a: A([CX, c[1] + r * math.cos(a), c[2] + r * math.sin(a)])
path = [P(FS, .38, base + a) for a in np.linspace(beta, 2 * math.pi - beta, 12)] + [P(RS, 1.06, base + a) for a in np.linspace(-beta, beta, 30)]
path.append(path[0])
seg = [np.linalg.norm(b - a) for a, b in zip(path, path[1:])]
s0 = np.concatenate([[0], np.cumsum(seg)])
at_s = lambda q: A([np.interp(q % s0[-1], s0, [p[i] for p in path]) for i in range(3)])
n = int(s0[-1] / .159 // 2 * 2)
f = []
for i in range(n):
    a, b = at_s(i / n * s0[-1]), at_s((i + 1) / n * s0[-1])
    t = unit(b - a)
    up = np.cross([1., 0, 0], t)
    for s in (1, -1):
        x = A([s * (.075 if i % 2 else .1), 0, 0])
        o = [a + x - up * .055 - t * .04, b + x - up * .055 + t * .04, b + x + up * .055 + t * .04, a + x + up * .055 - t * .04]
        w = A([.022, 0, 0])
        f.append(([p - w for p in o] + [p + w for p in o]))
    e = [up * .045 * math.cos(u) + t * .045 * math.sin(u) for u in np.linspace(0, 2 * math.pi, 8, endpoint=False)]
    f.append([a + q - A([.1, 0, 0]) for q in e[::2]] + [a + q + A([.1, 0, 0]) for q in e[::2]])
Q = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
o = mesh('drive_chain', [v for b in f for v in b], [tuple(8 * i + k for k in q) for i in range(len(f)) for q in Q], 'gold', False)
join('chain_guard', [sheet('s', surface([[(1.35, 5.05, -10.6), (1.3, 4.75, -12.4), (1.3, 4.55, -13.9)], [(1.8, 4.98, -10.6), (1.85, 4.7, -12.4), (1.85, 4.5, -13.9)], [(1.86, 4.75, -10.6), (1.92, 4.45, -12.4), (1.92, 4.3, -13.9)]]), 'plastic')])
join('side_stand', [tube('s', [(1.35, 3.5, -8.9), (1.9, 2.75, -9.9), (2.2, 2.3, -11)], [.16, .13, .11], 'black'), box('s', (2.25, 2.22, -11.1), (.5, .08, .4), 'black', .03)])
for s, side in SIDES:
    join(f'rider_peg_{side}', [box('s', (s * 1.75, 4.7, -10.2), (.12, 1.1, .8), 'alu', .05, 20), tube('s', [(s * 1.75, 4.75, -10.3), (s * 2.65, 4.8, -10.35)], .13, 'cast', 1), box('s', (s * 2.25, 4.9, -10.33), (.8, .08, .3), 'rubber', .03)])
    join(f'passenger_peg_{side}', [tube('s', [(s * 1.05, 7.3, -12.4), (s * 1.5, 6.4, -12.9), (s * 1.55, 5.9, -13.1)], .09, 'alu'), tube('s', [(s * 1.5, 5.95, -13.1), (s * 2.3, 6.0, -13.15)], .11, 'rubber', 1)])
join('shift_pedal', [tube('s', [(1.95, 4.4, -10.1), (2.05, 4.0, -9.2), (2.1, 4.1, -8.5)], .07, 'alu'), tube('s', [(2.05, 4.1, -8.5), (2.5, 4.1, -8.5)], .1, 'rubber', 1)])
join('rear_brake_pedal', [tube('s', [(-1.95, 4.4, -10.1), (-2.15, 3.8, -9.2), (-2.4, 3.8, -8.5)], .07, 'alu'), box('s', (-2.5, 3.85, -8.45), (.4, .06, .26), 'alu', .02)])

# ---------------------------------------------------------------- fuel tank and seats
def oval(w, y0, y1, z, n=40, q=.72, belly=.0):
    c, h = (y0 + y1) / 2, (y1 - y0) / 2
    e = lambda v: math.copysign(abs(v) ** q, v)
    return [(w * e(math.cos(u)) * (1 - belly * max(0, -math.sin(u))), c + h * e(math.sin(u)), z) for u in np.linspace(0, 2 * math.pi, n, endpoint=False)]


def body(name, st, mat, n=6, **k):
    line = spline([A(s, float) for s in st], n)
    return loft(name, [oval(*s, **k) for s in line], mat)


tank = body('t', [(.75, 8.65, 9.15, -4.25), (1.42, 8.55, 9.55, -4.7), (1.62, 8.5, 9.86, -5.7), (1.6, 7.9, 9.82, -6.8), (1.3, 7.55, 9.45, -7.9), (.95, 7.5, 8.85, -8.9), (.8, 7.6, 8.4, -9.4)], 'red', 7)
join('fuel_tank', [tank])
join('fuel_cap', [lathe('t', (0, 9.8, -5.75), (0, 1, -.02), [(0, .52), (.1, .52), (.14, .46), (.14, .3), (.17, .28), (.17, 0)], 'black', 40)])
join('fuel_line', [tube('t', [(.4, 7.7, -7.2), (.6, 7.3, -6.7), (.9, 7.25, -5.9)], .06, 'rubber')])
bolt('tank_bolt_front', (0, 9.0, -4.2), (0, .6, 1), .08, .4)
bolt('tank_bolt_rear', (0, 8.1, -9.5), (0, 1, -.3), .08, .4)
join('rider_seat', [body('t', [(.72, 7.75, 8.3, -9.15), (.95, 7.65, 8.2, -9.8), (1.3, 7.6, 8.14, -11), (1.38, 7.7, 8.2, -12), (1.2, 7.95, 8.5, -12.6)], 'seat', 6, q=.6)])
join('passenger_seat', [body('t', [(.95, 8.2, 8.7, -12.65), (1.08, 8.3, 9.0, -13.3), (.95, 8.55, 9.25, -14.4), (.6, 8.9, 9.4, -15.3)], 'seat', 6, q=.6)])
for s, side in SIDES:
    bolt(f'rider_seat_bolt_{side}', (s * 1.0, 8.0, -9.7), (s, .3, 0), .07, .3)
join('battery', [box('t', (0, 6.98, -10.75), (1.5, .93, .87), 'plastic', .05), box('t', (0, 7.4, -10.75), (1.52, .12, .89), 'black', .03)])
join('battery_terminal_negative', [box('t', (.55, 7.5, -10.55), (.22, .14, .2), 'steel', .02), tube('t', [(.55, 7.58, -10.5), (.95, 7.7, -10.2), (1.2, 7.1, -9.6)], .055, 'rubber')])
join('battery_terminal_positive', [box('t', (-.55, 7.5, -10.55), (.24, .18, .22), 'tail', .03), tube('t', [(-.55, 7.58, -10.5), (-.95, 7.7, -10.2), (-1.2, 7.1, -9.6)], .055, 'tail')])
join('battery_strap', [tube('t', [(0, 6.6, -10.25), (0, 7.48, -10.28), (0, 7.5, -11.2), (0, 6.6, -11.25)], .06, 'rubber', 1)])
join('fuse_box', [box('t', (0, 7.45, -11.75), (.8, .3, .5), 'plastic', .05)])
join('ecu', [box('t', (0, 8.0, -13.6), (1.0, .22, .8), 'black', .05)])
join('main_harness', [tube('t', [(.3, 8.3, -2.6), (1.2, 7.9, -4.4), (1.35, 7.6, -6.5), (1.15, 7.4, -8.6), (.9, 7.5, -10.5), (.5, 8.0, -12.6), (.2, 8.3, -14.6)], .08, 'rubber')])
for name, p in (('front', (.5, 8.35, -2.3)), ('tail', (.25, 8.4, -14.5))):
    join(f'{name}_harness_connector', [box('t', p, (.3, .2, .42), 'blue', .03)])

# ---------------------------------------------------------------- exterior: fairings, lamps, mirrors, tail
EXTERIOR = []
ex = lambda name, objs: EXTERIOR.append(join(name, objs))
NOSE = surface(whole([[(0, 9.15, -.75), (.7, 9.1, -.9), (1.35, 8.95, -1.3), (1.85, 8.75, -2.0), (2.1, 8.5, -2.75)], [(0, 8.35, .5), (.7, 8.35, .25), (1.35, 8.3, -.35), (1.88, 8.1, -1.3), (2.2, 7.85, -2.4)],
                      [(0, 7.6, .85), (.62, 7.6, .55), (1.2, 7.55, -.05), (1.75, 7.3, -1.0), (2.12, 7.0, -2.2)], [(0, 6.95, .35), (.5, 6.95, .15), (1.0, 6.85, -.35), (1.5, 6.6, -1.15), (1.9, 6.35, -2.15)]]), 8)
ex('front_cowl', [sheet('p', NOSE, 'red'), sheet('p', piece(NOSE, [(.62, .3), (.62, .7), (.97, .64), (.97, .36)]), 'plastic', .04, .025)])
ex('headlight', [sheet('p', piece(NOSE, [(.40, .5 + s * .07), (.30, .5 + s * .335), (.42, .5 + s * .36), (.56, .5 + s * .09)]), 'lens', .05, .035) for s in (1, -1)] + [sheet('p', piece(NOSE, [(.37, .5 + s * .05), (.26, .5 + s * .35), (.46, .5 + s * .385), (.6, .5 + s * .07)]), 'plastic', .05, .02) for s in (1, -1)])
ex('windscreen', [sheet('p', surface(whole([[(0, 11.15, -2.75), (.45, 11.05, -2.8), (.85, 10.8, -2.95), (1.1, 10.45, -3.1)], [(0, 10.45, -2.05), (.6, 10.35, -2.15), (1.1, 10.1, -2.45), (1.42, 9.7, -2.85)], [(0, 9.7, -1.35), (.68, 9.65, -1.5), (1.25, 9.4, -1.9), (1.68, 9.1, -2.5)], [(0, 9.12, -.72), (.7, 9.08, -.88), (1.33, 8.94, -1.3), (1.82, 8.76, -1.98)]])), 'screen', .035, .05)])
SIDE = [[(2.13, 8.5, -2.8), (2.35, 8.4, -3.9), (2.3, 8.1, -5.2), (2.05, 7.75, -6.4), (1.85, 7.5, -7.4)], [(2.24, 7.8, -2.45), (2.58, 7.5, -3.6), (2.6, 7.2, -5.0), (2.35, 7.0, -6.2), (2.05, 6.9, -7.1)], [(2.05, 6.5, -2.2), (2.58, 6.1, -3.2), (2.68, 5.85, -4.5), (2.5, 5.95, -5.5), (2.25, 6.25, -6.3)], [(1.85, 5.35, -2.85), (2.42, 4.95, -3.5), (2.55, 4.75, -4.3), (2.5, 5.0, -4.9), (2.35, 5.5, -5.4)]]
LOWER = [[(1.84, 5.3, -2.92), (2.4, 4.88, -3.56), (2.5, 4.62, -4.3), (2.42, 4.3, -5.1), (2.2, 3.85, -5.9)], [(1.7, 3.95, -3.3), (2.2, 3.6, -3.95), (2.32, 3.35, -4.6), (2.22, 3.1, -5.4), (2.02, 2.95, -6.2)], [(.9, 2.6, -3.75), (1.3, 2.1, -4.4), (1.45, 1.75, -5.1), (1.4, 1.65, -5.9), (1.35, 1.75, -6.6)], [(.15, 2.45, -3.85), (.2, 1.75, -4.5), (.2, 1.42, -5.2), (.2, 1.4, -6.0), (.3, 1.5, -6.7)]]
INNER = [[(2.08, 8.48, -2.85), (1.9, 8.95, -3.6), (1.62, 9.05, -4.5)], [(2.33, 8.42, -3.95), (2.0, 8.75, -4.4), (1.68, 8.85, -5.0)], [(2.27, 8.12, -5.2), (1.98, 8.35, -5.4), (1.7, 8.45, -5.7)]]
TAIL = [[(1.42, 8.2, -11.6), (1.3, 8.75, -13), (1.05, 9.3, -14.4), (.5, 9.62, -15.9)], [(1.52, 7.8, -11.4), (1.45, 8.3, -13), (1.15, 8.95, -14.6), (.52, 9.4, -16.2)], [(1.38, 7.3, -11.3), (1.2, 7.75, -12.9), (.95, 8.45, -14.6), (.4, 9.1, -16.05)]]
COVER = [[(1.5, 7.55, -8.0), (1.32, 7.7, -9.2), (1.45, 7.72, -10.4), (1.5, 7.75, -11.3)], [(1.72, 7.0, -8.2), (1.62, 7.05, -9.3), (1.6, 7.1, -10.3), (1.5, 7.3, -11.2)], [(1.72, 6.3, -8.5), (1.66, 6.35, -9.4), (1.55, 6.6, -10.2), (1.4, 6.95, -11.0)]]
for s, side in SIDES:
    G = {k: surface(flip(v, s)) for k, v in (('side', SIDE), ('lower', LOWER), ('inner', INNER), ('tail', TAIL), ('cover', COVER))}
    ex(f'side_fairing_{side}', [sheet('p', G['side'], 'red'), sheet('p', piece(G['side'], [(.52, .30), (.45, .9), (.72, .93), (.84, .34)]), 'black', .03, .02)])
    ex(f'lower_fairing_{side}', [sheet('p', G['lower'], 'black')])
    ex(f'inner_panel_{side}', [sheet('p', G['inner'], 'plastic')])
    ex(f'tail_cowl_{side}', [sheet('p', G['tail'], 'red')])
    ex(f'side_cover_{side}', [sheet('p', G['cover'], 'plastic')])
    # one fastener for each corner or edge that has to be held. How many there really are: not verified
    for kind, spots in (('side', ((.06, .07), (.09, .62), (.35, .94), (.9, .08), (.9, .6))), ('lower', ((.1, .1), (.12, .8), (.9, .35), (.9, .85))), ('inner', ((.12, .5), (.9, .5))), ('tail', ((.5, .08), (.5, .9))), ('cover', ((.2, .1), (.8, .5)))):
        full = {'side': 'side_fairing', 'lower': 'lower_fairing', 'inner': 'inner_panel', 'tail': 'tail_cowl', 'cover': 'side_cover'}[kind]
        S = G[kind]
        for i, (u, w) in enumerate(spots, 1):
            a, b = int(u * (S.shape[0] - 2)), int(w * (S.shape[1] - 2))
            N = unit(np.cross(S[a + 1, b] - S[a, b], S[a, b + 1] - S[a, b]))
            if N.dot(S[a, b] - A([0, S[a, b][1] + (1.5 if kind == 'lower' and u > .7 else -.4 if kind == 'inner' else 0), S[a, b][2]])) < 0:
                N = -N
            nm = f'{full}_bolt_{side}_{i}'
            bolt(nm, S[a, b], N, .075, .26)
            EXTERIOR.append(bpy.data.objects[nm])
    ex(f'mirror_{side}', [tube('p', [(s * 1.5, 9.12, -1.85), (s * 2.2, 9.9, -1.75), (s * 2.85, 10.5, -1.95)], [.17, .1, .11], 'black', 6, 14, (.8, 1.3)), loft('p', [[(s * (3.05 + .68 * k * math.copysign(abs(math.cos(u)) ** .7, math.cos(u))), 10.72 + .4 * k * math.copysign(abs(math.sin(u)) ** .7, math.sin(u)) + .12 * math.cos(u), z) for u in np.linspace(0, 2 * math.pi, 32, endpoint=False)] for z, k in ((-1.62, .45), (-1.75, .85), (-1.95, 1), (-2.12, .98))], 'black'), loft('p', [[(s * (3.05 + .6 * math.copysign(abs(math.cos(u)) ** .7, math.cos(u))), 10.72 + .34 * math.copysign(abs(math.sin(u)) ** .7, math.sin(u)) + .12 * math.cos(u), z) for u in np.linspace(0, 2 * math.pi, 32, endpoint=False)] for z in (-2.12, -2.14)], 'glass')])
    for i, dz in enumerate((.16, -.16), 1):
        nm = f'mirror_bolt_{side}_{i}'
        bolt(nm, (s * 1.42, 8.93, -1.95 + dz), (-s * .4, -1, -.3), .075, .3)
        EXTERIOR.append(bpy.data.objects[nm])
    c = A([s * 2.28, 7.15, -2.55])
    ex(f'front_turn_signal_{side}', [tube('p', [c, c + A([s * .55, .02, -.05])], .085, 'plastic', 1), tube('p', [c + A([s * .5, .02, -.02]), c + A([s * .95, .04, -.1]), c + A([s * 1.3, .05, -.22])], [.15, .17, .09], 'plastic', 6, 16, (1, 1)), tube('p', [c + A([s * .6, .02, .08]), c + A([s * .95, .04, .02]), c + A([s * 1.2, .05, -.1])], [.1, .13, .07], 'amber', 6, 14)])
    ex(f'front_turn_signal_nut_{side}', [lathe('p', c + A([-s * .2, 0, 0]), (-s, 0, 0), [(0, .15), (.1, .15), (.1, .08), (0, .08)], 'steel', 6, True)])
    ex(f'front_turn_signal_connector_{side}', [box('p', c + A([-s * .62, .4, -.2]), (.2, .16, .3), 'blue', .025), tube('p', [c + A([-s * .1, 0, 0]), c + A([-s * .4, .1, -.1]), c + A([-s * .6, .35, -.15])], .035, 'rubber')])
    c = A([s * .45, 7.35, -16.75])
    ex(f'rear_turn_signal_{side}', [tube('p', [c, c + A([s * .5, .02, 0])], .08, 'plastic', 1), tube('p', [c + A([s * .45, .02, 0]), c + A([s * .9, .03, .03]), c + A([s * 1.2, .04, .1])], [.14, .16, .08], 'amber', 6, 14)])
ex('tail_center_cowl', [sheet('p', surface(whole([[(0, 9.5, -15.2), (.4, 9.48, -15.2), (.62, 9.42, -15.1)], [(0, 9.68, -15.8), (.3, 9.66, -15.8), (.5, 9.6, -15.7)], [(0, 9.62, -16.35), (.3, 9.58, -16.3), (.48, 9.45, -16.15)]])), 'red')])
ex('tail_light', [box('p', (0, 9.32, -16.28), (.95, .22, .24), 'tail', .07, -20)])
FEND = surface(whole([[(0, 8.55, -14.4), (.5, 8.5, -14.4), (.75, 8.3, -14.4)], [(0, 8.35, -15.8), (.42, 8.3, -15.8), (.55, 8.1, -15.7)], [(0, 7.55, -16.7), (.4, 7.5, -16.65), (.48, 7.4, -16.5)], [(0, 6.4, -17.5), (.42, 6.38, -17.45), (.48, 6.35, -17.3)], [(0, 5.5, -18.05), (.42, 5.5, -18.0), (.48, 5.5, -17.85)]]))
ex('rear_fender', [sheet('p', FEND, 'plastic')])
ex('license_plate_bracket', [box('p', (0, 6.75, -17.6), (1.75, 1.0, .05), 'plastic', .02, 26)])
ex('license_plate_light', [box('p', (0, 7.45, -17.05), (.5, .16, .3), 'lens', .04, 20)])
ex('rear_signal_connectors', [box('p', (x, 8.0, -14.9), (.18, .16, .3), 'blue', .025) for x in (.3, 0, -.3)] + [tube('p', [(x, 8.0, -15.05), (x * .8, 7.95, -15.7), (x * .7, 7.3, -16.4)], .03, 'rubber') for x in (.3, 0, -.3)])
for i, (x, z) in enumerate(((.42, -14.65), (-.42, -14.65), (.36, -15.45), (-.36, -15.45)), 1):
    nm = f'rear_fender_bolt_{i}'
    bolt(nm, (x, 8.33 if i < 3 else 8.24, z), (0, -1, 0), .08, .34)
    EXTERIOR.append(bpy.data.objects[nm])
# a generic tail tidy: the user's own kit will look different
ex('tail_tidy', [box('p', (0, 8.28, -15.05), (1.1, .07, 1.3), 'black', .03), box('p', (0, 7.95, -15.95), (.9, .06, .95), 'black', .03, -38), box('p', (0, 7.3, -16.45), (1.75, 1.0, .05), 'black', .02, 26)])

# ---------------------------------------------------------------- out
os.makedirs(OUT, exist_ok=True)
for eye, name in (((21, 11, 13), 'left'), ((-21, 9, -26), 'right'), ((24, 6, -7.5), 'side')):
    if '--pictures' in sys.argv:
        for t in ('tail_tidy', 'frame_slider_left', 'frame_slider_right', 'frame_slider_bolt_left', 'frame_slider_bolt_right'):
            bpy.data.objects[t].hide_render = True
        m.picture(f'{OUT}/{name}.png', eye=eye, look=(0, 5.4, -7.5))
names = {o.name for o in EXTERIOR}
for file, take in (('base', lambda o: o.name not in names), ('exterior', lambda o: o.name in names)):
    for o in bpy.context.scene.objects:
        o.select_set(o.type == 'MESH' and take(o))
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{file}.glb', use_selection=True, export_yup=True, export_apply=True)
