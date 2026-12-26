"""Builds a gothic fantasy gun prop for Unity: clean parts, three materials, separate moving parts, FBX and a preview.
Run it in Blender (blender -b -P gothic_gun.py -- out teal) or with Blender's Python package (pip install bpy)."""
import bpy, math, os, sys
from mathutils import Matrix, Vector
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
out, colour = os.path.abspath(args[0] if args else 'out'), args[1] if len(args) > 1 else 'teal'
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
TINT = {'teal': (.02, .30, .36), 'purple': (.17, .05, .42), 'pink': (.5, .02, .28)}[colour]
GLOW = {'teal': (.1, .9, 1), 'purple': (.6, .2, 1), 'pink': (1, .1, .6)}[colour]

def material(name, base, metal, rough, glow=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.diffuse_color = (*base, 1); s = m.node_tree.nodes['Principled BSDF'].inputs
    s['Base Color'].default_value = (*base, 1); s['Metallic'].default_value = metal; s['Roughness'].default_value = rough
    if glow: s['Emission Color'].default_value = (*base, 1); s['Emission Strength'].default_value = glow
    return m
STEEL, PAINT, LIGHT = material('Steel', (.42, .44, .48), 1, .3), material('Paint', TINT, .85, .35), material('Glow', GLOW, 0, .4, 5)
parts = {}
def keep(o, part, mat, bevel=.004):
    o.data.materials.clear(); o.data.materials.append(mat)
    if bevel: b = o.modifiers.new('Bevel', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'
    parts.setdefault(part, []).append(o); return o
def tube(part, x, length, r, mat, y=0, z=0, r2=None, sides=20, axis='X', bevel=.004):
    bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=r, radius2=r if r2 is None else r2, depth=length, location=(x, y, z), rotation={'X': (0, math.pi / 2, 0), 'Y': (math.pi / 2, 0, 0), 'Z': (0, 0, 0)}[axis])
    return keep(bpy.context.object, part, mat, bevel)
def ring(part, x, r, thick, mat, y=0, z=0, axis='X'):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=thick, major_segments=28, minor_segments=6, location=(x, y, z), rotation=(0, math.pi / 2, 0) if axis == 'X' else (math.pi / 2, 0, 0))
    return keep(bpy.context.object, part, mat, 0)
def plate(part, points, width, mat, y=0, bevel=.005):
    """A flat shape drawn from the side (x, z), with a thickness. Good for blades, stocks and body panels."""
    n = len(points); v = [(x, y + s * width / 2, z) for s in (-1, 1) for x, z in points]
    f = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, i + n, (i + 1) % n + n, (i + 1) % n] for i in range(n)]
    me = bpy.data.meshes.new('plate'); me.from_pydata(v, [], f); o = bpy.data.objects.new('plate', me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    return keep(o, part, mat, bevel)
def around(o, n, part, mat, bevel=.003):
    """Copies a shape around the barrel."""
    for i in range(1, n):
        c = o.copy(); c.data = o.data.copy(); bpy.context.collection.objects.link(c); c.matrix_world = Matrix.Rotation(i * 2 * math.pi / n, 4, 'X') @ o.matrix_world; parts.setdefault(f'{part}_{i + 1}' if part == 'Blade' else part, []).append(c)

# Body: side panels, a glowing core line, and a top rail
plate('Body', [(-.34, .02), (-.28, .10), (-.05, .13), (.16, .11), (.22, .05), (.20, -.07), (.02, -.10), (-.22, -.08)], .11, PAINT, bevel=.012)
for s in (-1, 1):
    plate('Body', [(-.25, .035), (-.02, .075), (.13, .06), (.15, .03), (-.02, .035), (-.22, .01)], .012, STEEL, y=s * .058)
    plate('Body', [(-.20, -.005), (.12, .005), (.10, -.018), (-.16, -.03)], .014, LIGHT, y=s * .057, bevel=.002)
    for x in (-.2, -.08, .04, .14): tube('Body', x, .014, .009, STEEL, y=s * .06, z=-.055, axis='Y', sides=10, bevel=.002)
# Stock: a pointed gothic arch with a hole
plate('Stock', [(-.33, .06), (-.62, .10), (-.80, .16), (-.72, .02), (-.78, -.14), (-.60, -.06), (-.33, -.03)], .05, PAINT, bevel=.01)
plate('Stock', [(-.46, .045), (-.62, .055), (-.69, .08), (-.665, .01), (-.685, -.06), (-.60, -.025), (-.46, -.005)], .058, LIGHT, bevel=.002)
plate('Stock', [(-.80, .17), (-.85, .21), (-.765, .02), (-.84, -.20), (-.77, -.14), (-.73, .02)], .06, STEEL)
# Grip, trigger and guard
plate('Body', [(-.20, -.07), (-.10, -.07), (-.14, -.24), (-.20, -.28), (-.25, -.24)], .045, STEEL, bevel=.01)
ring('Body', -.045, .045, .007, STEEL, z=-.125, axis='Y'); plate('Body', [(-.06, -.09), (-.045, -.09), (-.05, -.145), (-.066, -.15)], .012, LIGHT, bevel=.002)
# Scope with arches
tube('Scope', -.02, .22, .026, STEEL, z=.20); tube('Scope', .105, .05, .036, PAINT, z=.20); tube('Scope', .133, .006, .029, LIGHT, z=.20, bevel=0); tube('Scope', -.14, .04, .032, PAINT, z=.20)
for x in (-.08, .05): plate('Scope', [(x - .025, .11), (x + .025, .11), (x + .008, .18), (x - .008, .18)], .03, STEEL)
# Drum under the body, turns by itself
tube('Drum', .06, .10, .085, STEEL, z=-.15, axis='Y', sides=24); ring('Drum', .06, .072, .010, LIGHT, y=.055, z=-.15, axis='Y'); ring('Drum', .06, .072, .010, LIGHT, y=-.055, z=-.15, axis='Y')
for i in range(8):
    a = i * math.pi / 4; tube('Drum', .06 + .092 * math.cos(a), .108, .014, PAINT, z=-.15 + .092 * math.sin(a), axis='Y', sides=8, bevel=.002)
tube('Drum', .06, .13, .025, PAINT, z=-.15, axis='Y')
# Barrels in a rib cage, turn by themselves
tube('Barrel', .54, .66, .022, LIGHT, sides=16, bevel=0)
b = tube('Barrel', .55, .70, .014, STEEL, z=.052, sides=12, bevel=.002); around(b, 6, 'Barrel', STEEL)
for i, x in enumerate((.25, .37, .49, .61, .73, .85)):
    ring('Cage', x, .092 - i * .005, .011, PAINT if i % 2 else STEEL)
    s = plate('Cage', [(x - .016, .085 - i * .005), (x + .016, .085 - i * .005), (x + .035, .135 - i * .006)], .012, STEEL, bevel=.002); around(s, 6, 'Cage', STEEL)
r = tube('Cage', .55, .64, .006, STEEL, z=.088, sides=8, bevel=0); around(r, 3, 'Cage', STEEL)
# Muzzle: a spear point with four hooked blades that open
tube('Cage', .90, .05, .075, PAINT); tube('Muzzle', 1.03, .24, .030, STEEL, r2=.001, sides=8, bevel=0); ring('Muzzle', .93, .05, .009, LIGHT)
h = plate('Blade_1', [(.90, .06), (.95, .065), (1.00, .13), (1.09, .15), (1.00, .175), (.93, .14)], .016, PAINT, bevel=.003); around(h, 4, 'Blade', PAINT)
# Add-on: bat-wing fins at the back of the body
for i in range(3): plate('Fins', [(-.10 - i * .07, .11), (-.06 - i * .07, .115), (-.22 - i * .09, .34 - i * .06), (-.17 - i * .08, .20 - i * .02)], .012, STEEL, bevel=.002)

# One object per part. Each sits on its own socket, so it can move, come off, and clip back on at position 0.
pivot = {'Body': (0, 0, 0), 'Barrel': (.55, 0, 0), 'Cage': (.55, 0, 0), 'Drum': (.06, 0, -.15), 'Muzzle': (.92, 0, 0), 'Stock': (-.33, 0, .015), 'Scope': (-.02, 0, .11), 'Fins': (-.17, 0, .11),
         **{f'Blade_{i + 1}': (.91, -.062 * math.sin(i * math.pi / 2), .062 * math.cos(i * math.pi / 2)) for i in range(4)}}
away = {'Barrel': (.0, 0, -.42), 'Cage': (.35, 0, 0), 'Drum': (.05, 0, -.28), 'Muzzle': (.75, 0, 0), 'Stock': (-.35, 0, 0), 'Scope': (0, 0, .28), 'Fins': (-.32, 0, .22),
        **{f'Blade_{i + 1}': (.62, -.2 * math.sin(i * math.pi / 2), .2 * math.cos(i * math.pi / 2)) for i in range(4)}}
root = bpy.data.objects.new('GothicGun', None); bpy.context.collection.objects.link(root); made, sockets = [], []
for name, objs in parts.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object; o.name = o.data.name = name
    bpy.context.scene.cursor.location = pivot[name]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.01); bpy.ops.object.mode_set(mode='OBJECT')
    made.append(o)
    if name == 'Body': o.parent = root; continue
    s = bpy.data.objects.new(f'Socket_{name}', None); s.empty_display_size = .03; bpy.context.collection.objects.link(s); s.location = pivot[name]; s.parent = root; o.location = (0, 0, 0); o.parent = s; sockets.append(s)
bpy.context.view_layer.update()

# FBX with the right size and direction for Unity. Don't use bake_space_transform: it breaks parts that sit on sockets.
bpy.ops.object.select_all(action='DESELECT'); root.select_set(True); [o.select_set(True) for o in made + sockets]
fbx = os.path.join(out, f'gothic_gun_{colour}.fbx')
bpy.ops.export_scene.fbx(filepath=fbx, use_selection=True, apply_scale_options='FBX_SCALE_ALL', axis_forward='-Z', axis_up='Y', mesh_smooth_type='FACE', use_tspace=False, add_leaf_bones=False, bake_anim=False, object_types={'EMPTY', 'MESH'})

# A preview picture
scene = bpy.context.scene; cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); bpy.context.collection.objects.link(cam); scene.camera = cam
cam.location = (.6, -3.1, .6); cam.rotation_euler = (Vector((.17, 0, .01)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 46
for loc, power, col, size in (((-1, -2, 2), 90, (1, 1, 1), 1.5), ((2, -1, .6), 60, GLOW, 1), ((-1.5, 1.5, 1.2), 90, GLOW, 1), ((.3, -1.5, -1.5), 25, (.8, .8, 1), 2)):
    l = bpy.data.lights.new('L', 'AREA'); l.energy = power; l.color = col; l.size = size; o = bpy.data.objects.new('L', l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('W'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .05, .06, 1); scene.world = w
scene.render.engine = 'CYCLES'; scene.cycles.samples = 24; scene.cycles.use_denoising = True; scene.render.resolution_x, scene.render.resolution_y = 1280, 720; scene.view_settings.view_transform = 'AgX'
scene.render.filepath = os.path.join(out, f'gothic_gun_{colour}.png'); bpy.ops.render.render(write_still=True)
for o in made: o.location = away.get(o.name, (0, 0, 0))
cam.location = (.6, -4.6, .9); cam.rotation_euler = (Vector((.3, 0, 0)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); scene.render.filepath = os.path.join(out, f'gothic_gun_{colour}_parts.png'); bpy.ops.render.render(write_still=True)

# Open the FBX again and check it
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=fbx)
mesh = [o for o in bpy.data.objects if o.type == 'MESH']; tris = sum(len(p.vertices) - 2 for o in mesh for p in o.data.polygons)
pts = [o.matrix_world @ Vector(c) for o in mesh for c in o.bound_box]; size = [max(p[i] for p in pts) - min(p[i] for p in pts) for i in range(3)]
print('CHECK', dict(clips_on=all(o.parent and (o.name == 'Body' or o.parent.name == 'Socket_' + o.name and o.location.length < 1e-4 and abs(o.rotation_euler.x) + abs(o.rotation_euler.y) + abs(o.rotation_euler.z) < 1e-4) for o in mesh), parts=sorted(o.name for o in mesh), triangles=tris, materials=sorted(m.name for m in bpy.data.materials), metres=[round(s, 2) for s in size], uvs=all(o.data.uv_layers for o in mesh), kb=os.path.getsize(fbx) // 1024))
