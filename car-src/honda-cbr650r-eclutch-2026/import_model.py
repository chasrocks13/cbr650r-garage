"""The photorealistic bike: python3 -I car-src/honda-cbr650r-eclutch-2026/import_model.py MODEL.glb STANDINS OUTDIR

MODEL.glb: "Honda CBR650R" by VTX (https://sketchfab.com/VTX_car), CC BY-NC-SA 4.0, kept in private/models/downloaded/vtx.
STANDINS: the folder build.py wrote. What the model does not have (battery, air filter, E-Clutch unit, fasteners, ...) is taken from there.
The model is scaled to the published wheelbase, cut into its loose pieces, and every piece goes to one part of data/list.js.
App units: 1 = 10 cm, x to the rider's left, y up, z forward, 0 on the ground under the front axle.
It is an artist's model of an unstated year: good for finding parts, NOT for measuring them."""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

SRC, STAND, OUT = sys.argv[-3:]
WB = 14.478                                                       # published: 57.0 in
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
src = {int(o.name.split('_')[1]): o for o in bpy.context.scene.objects if o.type == 'MESH' and o.name.startswith('Object_')}


def world(o):
    a = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get('co', a)
    m = np.array(o.matrix_world)
    return a.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]


f, r = world(src[202]), world(src[222])
mid = lambda a: (a.min(0) + a.max(0)) / 2
S = WB / (mid(f)[1] - mid(r)[1])
FY, G = mid(f)[1], min(f[:, 2].min(), r[:, 2].min())
app = lambda a: np.c_[-a[:, 0] * S, (a[:, 2] - G) * S, (a[:, 1] - FY) * S]
TO = Matrix(((-S, 0, 0, 0), (0, -S, 0, FY * S), (0, 0, S, -G * S), (0, 0, 0, 1)))   # source -> Blender, which exports to app units
bl = lambda p: Vector((p[0], -p[2], p[1]))

# ---------------------------------------------------------------- which piece is which part
# object: part, or a function of the piece: n faces, c middle, a low corner, b high corner. '@': the left or right one. None: the part next to it
DROP = {198, 208, 210, 212, 214, 218, 228, 230, 232, 234}         # the second wheel set, in the same place


def nose(n, c, a, b):
    if c[1] < 3.6 and b[0] > 1 and a[0] < -1:
        return 'lower_fairing|x'
    if c[1] > 9.3 and n == 1296:
        return 'display'
    if n in (1262,):
        return 'sprocket_cover'
    if n == 953:
        return 'inner_panel@'
    if n in (3936, 3438, 532, 454, 347):
        return 'side_fairing@'
    if n in (427, 289):
        return 'lower_fairing@'
    if c[2] > -2.6 and c[1] > 7.3:
        return 'front_cowl'
    if c[0] < -1 and c[2] < -9:
        return 'rear_brake_pedal'
    if n in (440, 412, 248, 119):
        return 'crankcase'
    return None


def paint(n, c, a, b):
    if c[2] < -10:
        return 'tail_cowl@'
    if c[1] < 3.4:
        return 'lower_fairing@'
    if c[2] < -4:
        return 'fuel_tank'
    return 'front_cowl' if a[0] < -.5 and b[0] > .5 else 'side_fairing@'


def frame(n, c, a, b):
    if n == 1095 or n == 448:
        return 'airbox'
    if n in (1079, 1072, 732, 731, 276, 210, 238, 164, 156, 150):
        return 'main_frame'
    if n == 116 and c[2] > -5:
        return 'main_frame'
    if n == 768 or n == 488:
        return 'crankcase'
    if n in (668, 254, 140, 244) or (n == 192 and c[1] > 6):
        return 'radiator'
    if n in (498, 370):
        return 'ignition_switch'
    if n in (365, 339, 184, 167, 143):
        return 'side_cover@'
    if n == 380:
        return 'main_frame'
    if n == 352:
        return 'engine_hanger@'
    if n in (224, 192):
        return 'horn'
    if n == 216:
        return 'oil_filter'
    if n in (176, 138):
        return 'sprocket_cover'
    if n == 320:
        return 'head_cover'
    if n == 309 or n == 172:
        return 'throttle_bodies'
    if n == 124:
        return 'upper_triple_clamp'
    if c[2] < -9.5 and c[1] > 6.3:
        return 'subframe'
    return None


def alloy(n, c, a, b):
    if n in (1451, 1361, 406, 388, 228, 222):
        return 'rider_peg@'
    if n in (778, 260, 216) and c[2] < -10:
        return 'passenger_peg@'
    if n == 776:
        return 'fuel_cap'
    if n == 192 and c[1] > 9:
        return 'upper_triple_clamp'
    if n == 166:
        return 'oil_filter'
    return None


def cables(n, c, a, b):
    if n == 416:
        return 'head_cover'
    if n in (338, 276):
        return 'radiator_hose_lower'
    if n == 308:
        return 'crankcase'
    if n == 250:
        return 'horn'
    if n == 236 and c[1] < 4.5:
        return 'swingarm_pivot'
    return 'main_harness' if n > 90 else None


def casting(n, c, a, b):
    if n == 4410:
        return 'cylinders|head'
    if n == 2648:
        return 'oil_pan|y3.05'
    if n == 256 and c[0] < -2:
        return 'clutch_cover'
    if n in (320, 132, 214):
        return 'cylinder_head'
    if n == 144 and c[1] > 6:
        return 'throttle_bodies'
    return 'crankcase' if n > 150 else None


def cockpit(n, c, a, b):
    if n == 2650:
        return 'lower_triple_clamp'
    if n == 1136:
        return 'front_master_cylinder'
    if n == 1099:
        return 'handlebars'
    if n in (446, 331, 282, 262):
        return 'switch@'
    if n == 440 or (n == 416 and c[0] > 0):
        return 'clutch_cable'
    if n in (296, 256):
        return 'front_brake_hose@'
    if n == 188:
        return 'grip@'
    return 'main_harness' if n > 150 else None


def rear_plastic(n, c, a, b):
    if c[2] > -3:
        return 'mirror@'
    return {1408: 'license_plate_bracket', 240: 'tail_center_cowl', 172: 'license_plate_light'}.get(n, 'rear_fender' if n > 60 else None)


two = lambda front, rear: lambda n, c, a, b: front if c[2] > -8 else rear
RULE = {
    8: 'front_wheel', 10: 'front_brake_disc@', 12: 'rear_sprocket', 14: 'rear_sprocket', 16: 'rear_brake_disc', 18: 'rider_seat', 20: paint, 22: 'headlight',
    24: lambda n, c, a, b: 'side_stand' if n == 1244 else None, 26: 'rider_seat',
    28: lambda n, c, a, b: 'tail_light' if c[2] < -13 else 'rear_brake_pedal' if c[0] < 0 else 'side_stand' if c[1] < 3 else 'shift_pedal',
    30: 'rear_brake_pedal', 32: nose, 34: two('headlight', 'tail_light'), 36: lambda n, c, a, b: 'shift_pedal' if c[0] > 0 else 'rear_brake_hose',
    38: 'rider_seat', 40: 'side_fairing@', 42: 'fuel_tank', 44: alloy, 46: frame, 48: 'fuel_cap', 50: cables,
    52: lambda n, c, a, b: {2358: 'subframe', 648: 'side_cover@', 624: 'side_cover@', 522: 'tail_cowl@', 460: 'tail_cowl@', 251: 'sprocket_cover', 166: 'horn'}.get(n),
    54: 'side_cover@', 56: 'display', 58: 'display', 60: lambda n, c, a, b: 'sprocket_cover' if n == 292 else 'throttle_bodies' if n in (240, 228) else None, 62: 'exhaust_headers',
    64: lambda n, c, a, b: {6306: 'clutch_cover', 4400: 'alternator_cover'}.get(n, 'head_cover'), 66: casting,
    68: lambda n, c, a, b: 'radiator_fan' if b[2] < -3.28 and n < 600 else 'radiator', 70: 'radiator', 72: 'display',
    74: lambda n, c, a, b: {492: 'radiator_hose_upper', 172: 'radiator_hose_upper', 476: 'coolant_hoses', 404: 'coolant_hoses'}.get(n, 'main_harness' if n > 90 else None),
    76: lambda n, c, a, b: 'display' if c[1] > 9 else None, 78: 'exhaust_headers', 80: 'headlight', 82: 'headlight', 84: 'fork@', 86: 'front_fender', 88: 'fork@', 90: None, 92: 'fork@', 94: None,
    96: lambda n, c, a, b: 'front_brake_caliper@|fork' if n > 4000 else None, 98: 'front_brake_hose@', 100: 'fork@', 102: 'upper_triple_clamp', 104: 'fork@', 106: 'fork@', 108: 'switch@',
    110: lambda n, c, a, b: {768: 'front_brake_lever', 552: 'clutch_lever', 208: 'front_master_cylinder'}.get(n), 112: 'front_master_cylinder', 114: 'upper_triple_clamp', 116: cockpit, 118: 'grip@',
    120: lambda n, c, a, b: 'clutch_lever' if n == 625 else None, 122: 'switch@', 124: 'switch@', 126: 'headlight', 128: 'headlight',
    **{i: two('front_turn_signal@', 'rear_turn_signal@') for i in (130, 132, 158, 160, 166)}, 134: 'muffler_guard', 136: 'muffler_guard', 138: 'muffler', 140: 'muffler',
    142: 'passenger_seat', 144: 'passenger_seat', 146: 'passenger_seat', 148: 'license_plate_bracket', 150: 'mirror@', 152: lambda n, c, a, b: 'mirror@' if c[2] > -3 else 'rear_fender' if c[2] < -16 else None,
    154: 'tail_light', 156: 'license_plate_light', 162: rear_plastic, 164: 'rear_fender', 168: 'windscreen', 170: 'windscreen', 172: 'side_fairing@', 174: lambda n, c, a, b: 'lower_fairing@' if c[1] < 3 else 'fuel_tank', 176: None,
    178: 'rear_shock', 180: lambda n, c, a, b: None if c[1] > 3.7 else 'rear_axle_nut' if c[0] < -1.2 and c[2] < -14.1 else 'rear_axle' if c[0] > 1.4 and c[2] < -14.1 else 'chain_adjuster@' if c[2] < -13.85 else None, 182: 'drive_chain',
    184: lambda n, c, a, b: {1560: 'swingarm', 902: 'swingarm', 294: 'rear_shock', 452: 'rear_brake_hose'}.get(n), 186: lambda n, c, a, b: {1196: 'rear_brake_caliper', 340: 'chain_adjuster_left', 168: 'rear_axle'}.get(n, 'rear_shock'),
    188: lambda n, c, a, b: {1228: 'rear_brake_caliper', 1040: 'chain_guard', 814: 'rear_hugger', 394: 'swingarm', 234: 'rear_brake_hose', 144: 'rear_axle'}.get(n),
    190: lambda n, c, a, b: 'rear_brake_hose' if c[0] < 0 and n > 60 else None, 192: 'tail_light', 194: 'tail_light',
    196: 'front_wheel', 200: 'front_wheel', 202: 'front_tire', 204: 'front_tire', 206: 'front_wheel', 216: 'rear_wheel', 220: 'rear_wheel', 222: 'rear_tire', 224: 'rear_tire', 226: 'rear_wheel',
}
# where a piece that is two parts gets cut: a point, the direction of the second part, and the second part
RAKE = math.radians(25.5)
CUT = {
    'x': lambda c: (np.array([0, 0, 0.]), np.array([-1., 0, 0]), 'lower_fairing_left', 'lower_fairing_right'),
    'head': lambda c: (np.array([0, 5.55, -5.25]), np.array([0, math.cos(math.radians(33)), math.sin(math.radians(33))]), 'cylinders', 'cylinder_head'),
    'y3.05': lambda c: (np.array([0, 3.05, 0]), np.array([0, 1., 0]), 'oil_pan', 'crankcase'),
    'fork': lambda c: (np.array([0, 4., -.98]), np.array([0, math.sin(RAKE), math.cos(RAKE)]), 'front_brake_caliper' + ('_left' if c[0] > 0 else '_right'), 'fork' + ('_left' if c[0] > 0 else '_right')),
}

pieces = []                                                       # [part, object, faces]
for k, o in src.items():
    if k in DROP:
        continue
    V = app(world(o))
    _, inv = np.unique(np.round(V, 3), axis=0, return_inverse=True)
    inv = inv.ravel()
    up = list(range(inv.max() + 1))

    def root(i):
        while up[i] != i:
            up[i] = up[up[i]]
            i = up[i]
        return i
    F = [tuple(p.vertices) for p in o.data.polygons]
    for q in F:
        a = root(inv[q[0]])
        for w in q[1:]:
            w = root(inv[w])
            if a != w:
                up[w] = a
    loose = {}
    for i, q in enumerate(F):
        loose.setdefault(root(inv[q[0]]), []).append(i)
    for faces in loose.values():
        P = V[np.unique(np.concatenate([F[i] for i in faces]))]
        a, b = P.min(0), P.max(0)
        c, rule = (a + b) / 2, RULE[k]
        part = rule(len(faces), c, a, b) if callable(rule) else rule
        side = '_left' if c[0] > 0 else '_right'
        if part and '|' in part:
            part = part.replace('@', side)
        elif part and '@' in part:
            part = part.replace('@', side)
        pieces.append([part, k, faces, P, c])
WHOLE = ('rear_axle_nut', 'rear_axle', 'swingarm_pivot', 'oil_filter', 'fuel_cap')               # nothing else may stick to what turns or comes off alone
kd_pts = [(p, q[0]) for q in pieces if q[0] and q[0] not in WHOLE for p in q[3][::2]]
kd = KDTree(len(kd_pts))
for i, (p, _) in enumerate(kd_pts):
    kd.insert(p, i)
kd.balance()
for q in pieces:
    if not q[0]:
        votes = {}
        for p in q[3][::max(1, len(q[3]) // 12)]:
            _, i, d = kd.find(p)
            n = kd_pts[i][1]
            if '|' in n:
                pt, nor, one, other = CUT[n.split('|')[1]](q[4])
                n = other if (q[4] - pt).dot(nor) > 0 else one
            votes[n] = votes.get(n, 0) + 1 / (d + .02)
        q[0] = max(votes, key=votes.get)

# ---------------------------------------------------------------- cut the objects and join the pieces of a part
import bmesh  # noqa: E402

made = {}
for k, o in src.items():
    todo = {}
    for part, kk, faces, _, c in pieces:
        if kk == k:
            todo.setdefault((part, c[0] > 0 if '|' in part else None), []).extend(faces)
    for (part, left), faces in todo.items():
        c = np.array([1. if left else -1., 0, 0])
        jobs = [(part, None, 0)]
        if '|' in part:
            pt, nor, one, other = CUT[part.split('|')[1]](c)
            jobs = [(one, (pt, nor), 1), (other, (pt, nor), -1)]
        for name, cut, sign in jobs:
            me = o.data.copy()
            bm = bmesh.new()
            bm.from_mesh(me)
            bm.faces.ensure_lookup_table()
            keep = set(faces)
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index not in keep], context='FACES')
            bm.transform(TO @ o.matrix_world)
            if cut:
                bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=bl(cut[0]), plane_no=bl(cut[1]) * sign, clear_outer=True)
            bm.to_mesh(me)
            bm.free()
            if not me.polygons:
                continue
            n = bpy.data.objects.new(name + '.piece', me)
            bpy.context.scene.collection.objects.link(n)
            made.setdefault(name, []).append(n)
for o in [o for o in bpy.context.scene.objects if not o.name.count('.piece')]:
    bpy.data.objects.remove(o)


def join(name, objs):
    if len(objs) > 1:
        with bpy.context.temp_override(active_object=objs[0], selected_objects=objs, selected_editable_objects=objs):
            bpy.ops.object.join()
    objs[0].name = objs[0].data.name = name
    return objs[0]


parts = {n: join(n, o) for n, o in made.items()}

# ---------------------------------------------------------------- finish
def look(name, color, metal=0., rough=.5, coat=0., glow=None, alpha=1.):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF'].inputs
    b['Base Color'].default_value = (*color, 1)
    b['Metallic'].default_value, b['Roughness'].default_value, b['Coat Weight'].default_value, b['Coat Roughness'].default_value, b['Alpha'].default_value = metal, rough, coat, .04, alpha
    if glow:
        b['Emission Color'].default_value, b['Emission Strength'].default_value = (*color, 1), glow
    return m


# the artist's bike is a custom one: carbon panels, red lamps, red seams. The paint gets the name the app looks for, to offer both colors sold in 2026
_disc = bpy.data.materials['Material.010'].node_tree.nodes                 # the front discs mirror the lamps as plain white
_disc['Principled BSDF'].inputs['Roughness'].default_value = .5
for _n in _disc:
    if _n.type == 'TEX_IMAGE':
        _px = np.array(_n.image.pixels[:]).reshape(-1, 4); _px[:, :3] *= .75
        _n.image.pixels[:] = _px.ravel(); _n.image.pack()
CHANGE = {
    ('Material.006', ''): look('paint', (.25, .002, .004), .3, .36, 1.), ('Material.003', ''): look('seam', (.03, .03, .03), 0, .8), ('Material.004', ''): bpy.data.materials['seam'],
    ('handc.001', 'headlight'): look('lamp_white', (.9, .95, 1.), 0, .2, 0, 1.2), ('handc.001', 'license_plate_light'): bpy.data.materials['lamp_white'],
    ('eng11', ''): look('engine_cover', (.05, .05, .054), .55, .42), ('Material.014', ''): look('engine_cast', (.062, .063, .068), .6, .5), ('abs1', ''): look('ring', (.3, .3, .31), .9, .5),
    ('windows1', 'windscreen'): look('screen_smoke', (.035, .038, .042), 0, .06, 0, None, .42), ('windows1', 'headlight'): look('lens_clear', (.2, .21, .22), 0, .05, 0, None, .16),
    ('handc.002', 'side_fairing'): look('trim', (.012, .012, .013), .1, .4),
}
for n, o in parts.items():
    for i, m in enumerate(o.data.materials):
        for (old, where), new in CHANGE.items():
            if m and m.name == old and n.startswith(where):
                o.data.materials[i] = new
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
        bpy.ops.object.material_slot_remove_unused()

# ---------------------------------------------------------------- stand-ins for what the model does not have
have = set(parts)
for file in ('base', 'exterior'):
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=f'{STAND}/{file}.glb')
    for o in set(bpy.context.scene.objects) - before:
        if o.type != 'MESH' or o.name.split('.')[0] in have:
            bpy.data.objects.remove(o)
            continue
        o.data.transform(o.matrix_world)
        o.parent, o.matrix_world, o['file'] = None, Matrix(), file
        parts[o.name] = o
for name, color, metal, rough in (('steel', (.10, .10, .105), .6, .5), ('connector', (.05, .05, .055), 0, .6), ('eclutch', (.045, .046, .05), .5, .42)):
    for mt in bpy.data.materials:                                 # both files bring their own copy: steel, steel.001
        if mt.name.split('.')[0] == name:
            b = mt.node_tree.nodes['Principled BSDF'].inputs
            b['Base Color'].default_value, b['Metallic'].default_value, b['Roughness'].default_value = (*color, 1), metal, rough
trees = {}


def tree(n):
    if n not in trees:
        me = parts[n].data
        trees[n] = BVHTree.FromPolygons([v.co for v in me.vertices], [p.vertices for p in me.polygons])
    return trees[n]


def move(name, old, new, ax0=None, ax1=None, k=1.):
    m = Matrix.Translation(bl(new)) @ Matrix.Scale(k, 4)
    if ax1 is not None:
        m = m @ bl(ax0).rotation_difference(bl(ax1)).to_matrix().to_4x4()
    parts[name].data.transform(m @ Matrix.Translation(-bl(old)))
    parts[name].data.update()


def seat(name, on, p, axis, was=None, ax0=None, sink=0.):
    """Put the head of a fastener on the surface of the part it holds. was: where build.py has it."""
    d, hits = bl(axis).normalized(), []
    for n in on if isinstance(on, tuple) else (on,):
        h = tree(n).ray_cast(bl(p) + d * 4, -d, 8)
        if h[0] is not None:
            hits.append((h[3], h[0]))
    if hits:
        q = min(hits)[1]
    else:
        q = tree(on[0] if isinstance(on, tuple) else on).find_nearest(bl(p))[0]
    q = q - d * sink
    q = (q[0], q[2], -q[1])
    move(name, was or p, q, ax0 or axis, axis, .72)


SIDES = ((1, '_left'), (-1, '_right'))
centre = lambda n: (lambda v: ((min(a[0] for a in v) + max(a[0] for a in v)) / 2, (min(a[2] for a in v) + max(a[2] for a in v)) / 2, -(min(a[1] for a in v) + max(a[1] for a in v)) / 2))([v.co for v in parts[n].data.vertices])
for s, side in SIDES:
    old = (s * 1.98, 6.75, -5.35)
    at = (s * 1.6, 5.62, -6.95)
    seat('engine_mount_front' + side, 'engine_hanger' + side, at, (s, 0, 0), old)
    q = centre('engine_mount_front' + side)
    x = max(abs(v.co[0]) for v in parts['engine_mount_front' + side].data.vertices)
    move('frame_slider' + side, (s * 2.02, 6.75, -5.35), (s * (x - .1), at[1], at[2]))
    move('frame_slider_bolt' + side, (s * 2.95, 6.75, -5.35), (s * (x + .83), at[1], at[2]))
    seat('engine_mount_upper_rear' + side, 'main_frame', (s * 1.98, 5.75, -8.75), (s, 0, 0), (s * 1.98, 6.1, -8.35))
    seat('engine_mount_lower_rear' + side, 'main_frame', (s * 1.75, 3.15, -8.7), (s, 0, 0), (s * 1.75, 3.9, -9.4))
    for part, count, outward in (('side_fairing', 5, 1), ('lower_fairing', 4, 1), ('inner_panel', 2, 1), ('side_cover', 2, 1), ('tail_cowl', 2, 1)):
        for i in range(1, count + 1):
            n = f'{part}_bolt{side}_{i}'
            c = centre(n)
            ax = {'inner_panel': (-s * .8, .6, 0), 'tail_cowl': (s, .15, 0)}.get(part, (s, 0, 0))
            seat(n, part + side, (s * 1.7, 7.6, (-3.0, -3.8)[i - 1]) if part == 'inner_panel' else c, ax, c, (s * .7, .7, 0) if part == 'inner_panel' else (s, 0, 0))
    UP = np.array([0, math.cos(RAKE), -math.sin(RAKE)])
    back = (0, -math.sin(RAKE), -math.cos(RAKE))
    k = np.array(centre('front_brake_caliper' + side))
    for i, t in ((1, .42), (2, -.42)):
        n = f'front_caliper_bolt{side}_{i}'
        seat(n, 'front_brake_caliper' + side, tuple(k + UP * t), back, centre(n), (s, 0, 0))
    for i, dz in ((1, .13), (2, -.13)):
        n = f'mirror_bolt{side}_{i}'
        seat(n, 'mirror' + side, (s * 1.3, 9.8, -.95 + dz), (-s * .25, -1, -.2), centre(n), (-s * .4, -1, -.3))
    for n in ('front_turn_signal_nut', 'front_turn_signal_connector'):
        move(n + side, (s * 2.28, 7.15, -2.55), (s * 2.1, 6.85, -.9))
    n = 'rider_seat_bolt' + side
    seat(n, 'rider_seat', centre(n), (s, .1, 0), centre(n), (s, .3, 0))
move('front_sprocket', (1.62, 4.35, -8.6), (1.05, 4.02, -7.8))
seat('drain_bolt', 'oil_pan', (-.35, 1.9, -6.7), (0, -1, 0), (-.5, 2.24, -7.3))
seat('oil_filler_cap', ('clutch_cover', 'crankcase'), (-2.05, 3.42, -7.1), (-1, 0, 0), (-2.05, 3.55, -6.75))
seat('oil_level_window', ('crankcase', 'oil_pan', 'clutch_cover'), (-1.8, 2.95, -6.7), (-1, 0, 0), (-1.8, 2.95, -7.1))
x = tree('clutch_cover').ray_cast(bl((-5, 5., -7.6)), bl((1, 0, 0)), 8)[0]
for n, down in (('eclutch_unit', 0), ('eclutch_motors', .42), ('eclutch_connector', .15)):
    move(n, (-2.2, 4.3, -7.95), ((x[0] if x else -2.2) + .12, 4.35 - down, -7.8))
for v in parts['tail_tidy'].data.vertices:                        # as long as it takes to reach the turn signals
    v.co[1], v.co[2] = 14.4 + (v.co[1] - 14.4) * 1.4, v.co[2] - .12 * max(0, v.co[1] - 14.4)
for i in (1, 2, 3, 4):
    n, c = f'rear_fender_bolt_{i}', None
    c = centre(n)
    seat(n, 'rear_fender', c, (0, -1, 0), c)
for n, ax, a0, on in (('tank_bolt_front', (0, 1, .25), (0, .6, 1), 'fuel_tank'), ('tank_bolt_rear', (0, 1, -.3), (0, 1, -.3), 'fuel_tank')):
    c = centre(n)
    seat(n, on, c if n[-1] == 'r' else (0, 9.6, -4.4), ax, c, a0)

# ---------------------------------------------------------------- out
EXT = {'front_cowl', 'windscreen', 'headlight', 'tail_light', 'rear_fender', 'license_plate_bracket', 'license_plate_light', 'tail_center_cowl', 'side_fairing', 'lower_fairing', 'inner_panel', 'side_cover', 'mirror', 'front_turn_signal', 'rear_turn_signal', 'tail_cowl'}
bare = lambda n: n.replace('_left', '').replace('_right', '')
for n, o in parts.items():
    o.name = o.data.name = n
    for a in list(o.data.color_attributes):
        o.data.color_attributes.remove(a)
    if 'file' not in o:
        o['file'] = 'exterior' if bare(n) in EXT else 'base'
json.dump({'standins': sorted(set(parts) - have)}, open(OUT + '/standins.json', 'w'))
for file in ('base', 'exterior'):
    for o in bpy.context.scene.objects:
        o.select_set(o.type == 'MESH' and o.get('file') == file)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{file}.glb', use_selection=True, export_yup=True, export_apply=True, export_extras=False)
if '--blend' in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=OUT + '/bike.blend')
print('STAND-INS', *sorted(set(parts) - have))
