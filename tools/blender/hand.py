"""Takes the bare hand out of Blender's Human Base Meshes, which are CC0, and writes it to hand.json for models.py to put a glove on.
The bundle is at https://www.blender.org/download/demo-files/#assets. Run: Blender --background --factory-startup --disable-autoexec --python tools/blender/hand.py -- human_base_meshes_bundle.blend"""
import bpy, json, os, sys
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(sys.argv[-1]) as (a, b): b.objects = ["Hand  - Realistic"]
me = b.objects[0].data; seg = me.attributes[".sculpt_face_set"].data
# turned so the fingers point ahead, the palm faces down and the middle of the palm is at 0
v = [[round(-(p.co.x - .005), 5), round(-(p.co.z + .07), 5), round(-(p.co.y - .012), 5)] for p in me.vertices]
json.dump({"v": v, "f": [list(p.vertices) for p in me.polygons], "part": [seg[p.index].value for p in me.polygons]}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "hand.json"), "w"), separators=(",", ":"))
