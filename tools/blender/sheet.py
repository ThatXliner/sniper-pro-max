"""Draws guns side-on in one picture, to judge silhouettes.
Run: Blender --background --python tools/blender/sheet.py -- out.png gun gun ... (a name in public/models, or a file path)"""
import bpy, os, sys, math
from mathutils import Vector
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "models")
out, *names = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
COL = {"paint": (.16, .2, .1), "wood": (.2, .075, .03), "black": (.022, .022, .025), "steel": (.16, .16, .17), "rubber": (.012, .012, .012), "glass": (.02, .05, .12)}
STEP = .34
for i, n in enumerate(names):
    had = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=n if "." in n else os.path.join(DIR, n + ".glb")); new = [o for o in bpy.data.objects if o not in had]
    bpy.context.view_layer.update(); ms = [o for o in new if o.type == "MESH"]
    pts = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]; size = [max(p[a] for p in pts) - min(p[a] for p in pts) for a in range(3)]
    root = bpy.data.objects.new("r", None); sc.collection.objects.link(root)
    for o in new:
        if o.parent is None: o.parent = root
    # scanned guns lie along X, ours along Y
    if size[0] > size[1]: root.rotation_euler.z = math.pi / 2; root.location.y = -.35
    root.location.z = -i * STEP
    for m in {s.material for o in ms for s in o.material_slots if s.material}:
        k = m.name.split(".")[0]
        if k in COL: b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*COL[k], 1); b.inputs["Roughness"].default_value = .45; b.inputs["Metallic"].default_value = .8 if k == "steel" else 0
H = len(names) * STEP; cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = "ORTHO"; W = 1.62; cam.data.ortho_scale = max(W, H) if W >= H else H; cam.location = (5, .3, -(len(names) - 1) * STEP / 2 + .02); cam.rotation_euler = (math.pi / 2, 0, math.pi / 2)
w = bpy.data.worlds.new("w"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.62, .64, .66, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .9; sc.world = w
for loc, e in (((3, -2, 4), 3.2), ((4, 3, 1), 1.4)):
    l = bpy.data.objects.new("l", bpy.data.lights.new("l", "SUN")); l.data.energy = e; l.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(l)
try: sc.render.engine = "BLENDER_EEVEE_NEXT"
except TypeError: sc.render.engine = "BLENDER_EEVEE"
sc.view_settings.view_transform = "Standard"; sc.render.resolution_x = 1500; sc.render.resolution_y = int(1500 * H / W); sc.render.filepath = out; bpy.ops.render.render(write_still=True)
