# Makes car3d.json, the Garage's 3D car:
#   /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python make-car3d.py
import bpy, bmesh, math, sys, json, base64, struct
from mathutils import Vector
OUT = __file__.rsplit('/', 1)[0] + '/car3d.json'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def mat(name, color, metal=0.0, rough=0.4, coat=0.0, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    lin = lambda c: ((c/255+.055)/1.055)**2.4 if c/255 > .04045 else c/255/12.92
    col = (*[lin(c) for c in color], 1)
    b.inputs['Base Color'].default_value = col
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = col
        b.inputs['Emission Strength'].default_value = emit
    return m
red = mat('red', (214, 10, 16), .25, .24, 1.0)
white = mat('white', (240, 242, 248), .1, .25, 1.0)
glass = mat('glass', (14, 20, 34), .6, .04, 1.0)
black = mat('black', (14, 15, 18), 0, .45)
tyre = mat('tyre', (20, 20, 22), 0, .75)
silver = mat('silver', (170, 176, 188), 1.0, .22)
blue = mat('blue', (40, 150, 255), 0, .3, 0, 7)
tail = mat('tail', (255, 90, 20), 0, .3, 0, 5)
caliper = mat('caliper', (220, 20, 20), .3, .35)

def link(o):
    scene.collection.objects.link(o); return o

def mesh(name, verts, faces, m, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    me.materials.append(m)
    for p in me.polygons: p.use_smooth = smooth
    return link(bpy.data.objects.new(name, me))

def loft(name, sections, m, sub=3, crease=None):
    """sections: (y, ring of right-half (x,z) from top centre to bottom centre)"""
    verts, faces = [], []
    n = None
    for y, half in sections:
        ring = [(x, y, z) for x, z in half] + [(-x, y, z) for x, z in reversed(half[1:-1])]
        n = len(ring); verts += ring
    for s in range(len(sections)-1):
        for i in range(n):
            a, b = s*n+i, s*n+(i+1) % n
            faces.append((a, b, b+n, a+n))
    faces.append(tuple(range(n))[::-1]); faces.append(tuple(range((len(sections)-1)*n, len(sections)*n)))
    o = mesh(name, verts, faces, m)
    mod = o.modifiers.new('sub', 'SUBSURF'); mod.levels = mod.render_levels = sub - 1
    return o

def apply(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear(); o.data = me

# ---- body: front is -y, 4.6 long, 2.14 wide ----
def ring(w, z0, shoulder, top, hump=0.0):
    # hump lifts the wheel fenders above the middle of the hood
    return [(0, top), (w*.34, top), (w*.60, top+hump*.35), (w*.83, shoulder+hump), (w*.97, shoulder-.05+hump*.5),
            (w, shoulder-.24), (w*.99, z0+.14), (w*.90, z0), (0, z0)]
body_sec = [
    (-2.32, ring(.70, .20, .46, .43)),
    (-2.24, ring(.88, .18, .52, .50)),
    (-1.95, ring(1.04, .18, .70, .60, .12)),
    (-1.45, ring(1.11, .20, .86, .70, .16)),
    (-0.95, ring(1.06, .20, .86, .80, .08)),
    (-0.35, ring(.99, .19, .84, .86)),
    ( 0.35, ring(.99, .19, .88, .90)),
    ( 0.95, ring(1.07, .21, .96, .93, .05)),
    ( 1.45, ring(1.14, .22, 1.06, .95, .11)),
    ( 1.95, ring(1.08, .26, .99, .97, .02)),
    ( 2.22, ring(.98, .34, .92, .93)),
    ( 2.30, ring(.90, .42, .84, .86)),
]
body = loft('body', body_sec, red)
apply(body)

# wheel wells
def cyl(name, r, depth, loc, m, seg=24, axis='x'):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=depth)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o = link(bpy.data.objects.new(name, me))
    o.location = loc
    if axis == 'x': o.rotation_euler = (0, math.pi/2, 0)
    if axis == 'y': o.rotation_euler = (math.pi/2, 0, 0)
    return o

def cut(target, cutter):
    # a cut that eats the body is undone, and tried again slightly moved
    before = target.data.copy(); n = len(before.polygons)
    for nudge in (0, .0037, -.0053, .011):
        target.data = before.copy()
        cutter.location.z += nudge
        bpy.context.view_layer.update()
        mod = target.modifiers.new('b', 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.object = cutter; mod.solver = 'EXACT'
        apply(target)
        print('CUT', cutter.name, n, '->', len(target.data.polygons))
        if len(target.data.polygons) > n*.85: break
        target.data = before
    bpy.data.objects.remove(cutter)

WHEELS = [(-1.45, .43), (1.45, .46)]
for y, r in WHEELS:
    for s in (-1, 1):
        cut(body, cyl('well', r+.045, .40, (s*1.13, y, r), black, 40))
# side air intake
for s in (-1, 1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    me = bpy.data.meshes.new('v'); bm.to_mesh(me); bm.free(); me.materials.append(black)
    o = link(bpy.data.objects.new('vent', me)); o.scale = (.3, .42, .26); o.location = (s*1.08, .72, .62); o.rotation_euler = (math.radians(-18), 0, 0)
    cut(body, o)

def hole(size, loc, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, verts=bm.verts, vec=size)
    me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); me.materials.append(black)
    o = link(bpy.data.objects.new('h', me)); o.location = loc; o.rotation_euler = rot
    mod = o.modifiers.new('bv', 'BEVEL'); mod.width = .07; mod.segments = 4; apply(o)
    cut(body, o)
hole((.86, .5, .17), (0, -2.33, .30))
# racing stripes: slice the surface cleanly, then paint the faces between the cuts
def stripes(o, a=.07, b=.30):
    bm = bmesh.new(); bm.from_mesh(o.data)
    for x in (-b, -a, a, b):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(x, 0, 0), plane_no=(1, 0, 0))
    idx = len(o.data.materials); o.data.materials.append(white)
    for f in bm.faces:
        c = f.calc_center_median()
        if a < abs(c.x) < b and f.normal.z > .15 and f.material_index == 0: f.material_index = idx
    bm.to_mesh(o.data); bm.free()
stripes(body)

# ---- cabin: dark glass, red roof ----
def cab(w, roof, top):
    base = .72
    return [(0, top), (roof*.6, top), (roof, top-.05), ((roof+w)/2, (top+base)/2+.06), (w, base+.08), (w, base), (w*.8, base-.05), (w*.4, base-.05), (0, base-.05)]
greenhouse = loft('glass', [
    (-0.92, cab(.70, .50, .80)),
    (-0.30, cab(.83, .60, 1.20)),
    ( 0.15, cab(.84, .62, 1.33)),
    ( 0.65, cab(.82, .58, 1.29)),
    ( 1.35, cab(.72, .48, 1.05)),
    ( 1.70, cab(.60, .40, .94)),
], glass)
apply(greenhouse)
roof = loft('roof', [
    (-0.22, [(0, 1.215), (.3, 1.212), (.50, 1.17), (.48, 1.15), (.3, 1.17), (0, 1.175)]),
    ( 0.20, [(0, 1.34), (.34, 1.335), (.60, 1.27), (.57, 1.25), (.34, 1.29), (0, 1.30)]),
    ( 0.75, [(0, 1.285), (.32, 1.28), (.55, 1.22), (.52, 1.20), (.32, 1.24), (0, 1.245)]),
], red, 2)
apply(roof); stripes(roof)

# ---- wheels ----
def torus(name, R, r, loc, m):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=36, minor_segments=10, location=loc, rotation=(0, math.pi/2, 0))
    o = bpy.context.object; o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o
def box(name, size, loc, m, rot=(0, 0, 0), bevel=.02):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, verts=bm.verts, vec=size)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o = link(bpy.data.objects.new(name, me)); o.location = loc; o.rotation_euler = rot
    if bevel:
        mod = o.modifiers.new('bv', 'BEVEL'); mod.width = bevel; mod.segments = 1
        for p in me.polygons: p.use_smooth = True
    return o
wheel_parts = {}
for y, r in WHEELS:
    for s in (-1, 1):
        had = set(scene.collection.objects)
        x = s*.93
        torus('tyre', r-.11, .13, (x, y, r), tyre)
        cyl('barrel', r-.15, .2, (x, y, r), black)
        torus('rim', r-.16, .022, (x+s*.12, y, r), silver)
        cyl('disc', r-.22, .03, (x+s*.07, y, r), silver)
        box('cal', (.04, .11, .2), (x+s*.095, y+.16, r), caliper)
        for k in range(10):
            a = k*math.tau/10
            box('spoke', (.035, .045, r-.19), (x+s*.125, y - math.sin(a)*(r-.17)/2, r + math.cos(a)*(r-.17)/2), silver, (a, 0, 0), .012)
        cyl('hub', .08, .06, (x+s*.14, y, r), silver)
        made = set(scene.collection.objects) - had
        # one front and one back wheel are saved; the game mirrors them
        for o in made: wheel_parts[o] = ('front' if y < 0 else 'rear') if s > 0 else 'skip'

# ---- details ----
for s in (-1, 1):
    # mirrors
    box('stalk', (.22, .07, .04), (s*.93, -.45, .93), black)
    box('mirror', (.24, .16, .13), (s*1.09, -.43, .98), red, (0, 0, s*.15), .055)
    # rear wing posts
    box('post', (.05, .14, .30), (s*.55, 1.95, 1.08), black, (math.radians(-18), 0, 0))
    box('endplate', (.05, .42, .22), (s*1.04, 2.07, 1.27), red, (math.radians(6), 0, 0))
    # side skirts
    box('skirt', (.12, 1.85, .09), (s*.98, 0, .20), black, bevel=.035)
    for k, dx in enumerate((.50, .70)):
        cyl('pipe', .085, .2, (s*dx, 2.28, .40), silver, 32, 'y')
        cyl('hole', .062, .205, (s*dx, 2.285, .40), black, 32, 'y')
box('wing', (2.10, .38, .06), (0, 2.08, 1.24), red, (math.radians(7), 0, 0), .025)
box('splitter', (1.75, .34, .06), (0, -2.20, .17), black, bevel=.025)
box('diffuser', (1.60, .22, .24), (0, 2.18, .34), black, bevel=.05)
for x in (-.3, -.1, .1, .3):
    box('fin', (.025, .2, .2), (x, 2.26, .28), black)

# lights and grilles sit on the surface: find it with rays
dg = bpy.context.evaluated_depsgraph_get()
def stick(pts, m, radius, direction):
    """a tube through points projected onto the body along direction"""
    d = Vector(direction).normalized(); out = []
    for p in pts:
        hit, loc, nor, *_ = scene.ray_cast(dg, Vector(p) - d*3, d)
        out.append(loc + nor*radius*.5 if hit else Vector(p))
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = radius; cu.use_fill_caps = True; cu.bevel_resolution = 1
    sp = cu.splines.new('POLY'); sp.points.add(len(out)-1)
    for i, p in enumerate(out): sp.points[i].co = (*p, 1)
    cu.materials.append(m)
    return link(bpy.data.objects.new('line', cu))
for s in (-1, 1):
    front = (0, .9, -.45)
    stick([(s*x, -2.05, z) for x, z in ((.92, .66), (.78, .60), (.62, .545), (.46, .535))], blue, .026, front)
    stick([(s*x, -2.05, z) for x, z in ((.92, .61), (.80, .545), (.68, .50))], blue, .013, front)
    back = (0, -1, -.06)
    stick([(s*x, 2.3, z) for x, z in ((.86, .76), (.62, .76), (.40, .74))], tail, .028, back)
    stick([(s*x, 2.3, z) for x, z in ((.86, .69), (.66, .68), (.48, .66))], tail, .015, back)
for z in (.26, .32):
    box('slat', (.8, .04, .016), (0, -2.14, z), silver, bevel=.006)
for s in (-1, 1):
    for k in range(3):
        stick([(s*x, -2.3, .36 - k*.06) for x in (.54, .66, .78)], black, .034, (0, 1, 0))

# ---- save: one indexed mesh per material, y up, front towards +z ----
groups = {'body': {}, 'front': {}, 'rear': {}}
hubs = {'front': (.93, WHEELS[0][1], -WHEELS[0][0]), 'rear': (.93, WHEELS[1][1], -WHEELS[1][0])}
dg = bpy.context.evaluated_depsgraph_get()
for o in scene.collection.objects:
    if o.type not in ('MESH', 'CURVE'): continue
    group = wheel_parts.get(o, 'body')
    if group == 'skip': continue
    hx, hy, hz = hubs.get(group, (0, 0, 0))
    ev = o.evaluated_get(dg); me = ev.to_mesh()
    world = ev.matrix_world; turn = world.to_3x3().inverted().transposed()
    me.calc_loop_triangles()
    normals = [n.vector.copy() for n in me.corner_normals]
    for tri in me.loop_triangles:
        name = me.materials[tri.material_index].name
        seen, verts, index = groups[group].setdefault(name, ({}, [], []))
        for vi, li in zip(tri.vertices, tri.loops):
            p = world @ me.vertices[vi].co; n = (turn @ normals[li]).normalized()
            key = (round((p.x-hx)*8000), round((p.z-hy)*8000), round((-p.y-hz)*8000), round(n.x*127), round(n.z*127), round(-n.y*127))
            if key not in seen: seen[key] = len(verts); verts.append(key)
            index.append(seen[key])
    ev.to_mesh_clear()
pack = lambda f, v: base64.b64encode(struct.pack('<%d%s' % (len(v), f), *v)).decode()
out = {'hubs': hubs}
for group, parts in groups.items():
    out[group] = {}
    for name, (seen, verts, index) in parts.items():
        assert len(verts) < 65536, name
        out[group][name] = {'p': pack('h', [c for v in verts for c in v[:3]]), 'n': pack('b', [c for v in verts for c in v[3:]]), 'i': pack('H', index)}
json.dump(out, open(OUT, 'w'), separators=(',', ':'))
print('SAVED', {g: sum(len(v[2])//3 for v in parts.values()) for g, parts in groups.items()})
