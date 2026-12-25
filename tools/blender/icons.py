"""Pictures of every rifle and part for the loadout screen, lit the same way, on nothing.
Run after models.py: Blender --background --python tools/blender/icons.py [-- ak47 frag ...]"""
import bpy, math, os, subprocess, sys
from mathutils import Quaternion, Vector

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); OUT = os.path.join(ROOT, "public", "ui"); os.makedirs(OUT, exist_ok=True)
COL = {"paint": (.09, .1, .09), "amber": (.34, .13, .01), "paper": (.7, .62, .45), "wood": (.2, .07, .025), "black": (.035, .036, .04), "steel": (.42, .43, .46), "nickel": (.5, .51, .53), "rubber": (.02, .02, .02), "glass": (.02, .06, .14), "accent": (.85, .28, .05), "brass": (.75, .48, .14), "lens": (.2, .5, .6), "hull": (.4, .03, .02), "blued": (.05, .06, .085), "leather": (.3, .12, .045), "tape": (.94, .68, .16), "screen": (.1, .75, 1), "copper": (.72, .27, .1), "primer": (.16, .05, .32), "spud": (.42, .27, .12), "striped": (.85, .82, .74), "bottle": (.02, .2, .06), "smoky": (.05, .055, .065), "ball_a": (.9, .06, .25), "ball_b": (.95, .5, .03), "ball_c": (.04, .45, .9)}
DYE = {"awp": (.075, .085, .045), "scout": (.15, .165, .18), "barrett": (.24, .185, .11), "frag": (.09, .12, .035), "kabar": (.18, .055, .02), "kukri": (.09, .025, .01), "machete": (.05, .035, .025), "bat": (.62, .38, .17), "hammer": (.33, .16, .06), "hockey_stick": (.55, .36, .17), "bottle": (.3, .12, .012), "ak47": (.3, .125, .035), "m16": (.045, .047, .052), "ppsh": (.25, .1, .035), "r870": (.21, .075, .028), "coach": (.2, .075, .03), "sharps": (.22, .085, .03), "bfg50": (.075, .08, .09), "bb": (.24, .085, .03), "musket": (.23, .085, .028), "potato": (.72, .7, .62), "paintball": (.03, .13, .5), "firework": (.36, .19, .08)}
RIFLES = {"intervention": "intervention", "awp": "awp", "scout": "scout", "mosin": "bolt_action_rifle_7_62", "dragunov": "dragunov", "barrett": "barrett", "ak47": "ak47", "m16": "m16", "ppsh": "ppsh", "sharps": "sharps", "musket": "musket", "potato": "potato", "bfg50": "bfg50"}
SIDEARMS = {"pistol": "service_pistol", "r870": "r870", "coach": "coach", "deagle": "deagle", "bb": "bb", "paintball": "paintball", "firework": "firework"}
GEAR = ["kabar", "karambit", "kukri", "machete", "bat", "hammer", "hockey_stick", "bottle", "frag", "impact", "stun", "suppressor", "brake", "reddot", "acog", "longscope", "sidedot", "sideacog", "notchside", "ghostside", "bipod", "foregrip", "laser", "mosin_mag", "mosin_clip", "musket_laser", "tracker"]
IRONLESS = ["intervention", "awp", "barrett", "scout", "mosin", "dragunov", "sharps", "bfg50"]  # the guns that came with a scope to take off
SIDE, THREEQ = Vector((-6, -.5, .9)), Vector((-5, -3.4, 2))

def scene(file, dye):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    scan = os.path.join(ROOT, "assets-src", "polyhaven", file, "gltf", "m.gltf")  # the shipped copy of a scan is packed in a way Blender can't read
    bpy.ops.import_scene.gltf(filepath=scan if os.path.exists(scan) else os.path.join(ROOT, "public", "models", file + ".glb"))
    for m in bpy.data.materials:
        k = m.name.split(".")[0]
        if k not in COL: continue
        b = m.node_tree.nodes["Principled BSDF"].inputs; b["Base Color"].default_value = (*(dye if dye and k in ("paint", "wood") else COL[k]), 1)
        b["Roughness"].default_value = {"steel": .3, "nickel": .3, "brass": .28, "glass": .08, "rubber": .8, "copper": .3, "leather": .75}.get(k, .45); b["Metallic"].default_value = 1 if k in ("steel", "nickel", "brass", "copper") else .6 if k == "blued" else 0
        if k in ("lens", "smoky", "bottle", "amber", "tape"): b["Alpha"].default_value = {"lens": .25, "smoky": .38, "bottle": .75, "amber": .85, "tape": .72}[k]; m.surface_render_method = "BLENDED"
    w = bpy.data.worlds.new("w"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.5, .55, .62, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .3; sc.world = w
    for at, size, e, c in (((-3, -1, 4), 3, 210, (1, .93, .82)), ((-3.5, 3.5, .6), 1.5, 120, (.72, .85, 1)), ((3, 1, 2.5), 2, 200, (1, .8, .6))):
        l = bpy.data.objects.new("l", bpy.data.lights.new("l", "AREA")); l.data.energy = e; l.data.size = size; l.data.color = c; l.location = at; l.rotation_euler = (-Vector(at)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(l)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); cam.data.type = "ORTHO"; sc.collection.objects.link(cam); sc.camera = cam
    sc.render.engine = "BLENDER_EEVEE"; sc.render.film_transparent = True; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = .1
    sc.render.image_settings.color_mode = "RGBA"
    return sc, cam

def shoot(sc, cam, objs, name, look, w=440, h=248, tall=1.0, span=None, roll=0, wide=1.0, at=None):
    """Frames just these objects and trims nothing, so every card shares one shape."""
    for o in bpy.data.objects:
        if o.type == "MESH": o.hide_render = o not in objs
    for o in objs: o.scale.z = tall; o.scale.x = wide
    bpy.context.view_layer.update()
    rot = (-look).to_track_quat("-Z", "Y") @ Quaternion((0, 0, 1), math.radians(roll)); inv = rot.inverted(); p = [inv @ (o.matrix_world @ v.co) for o in objs for v in o.data.vertices]
    lo, hi = [Vector((f(v[i] for v in p) for i in range(3))) for f in (min, max)]; mid = rot @ ((lo + hi) / 2) if at is None else at
    cam.location = mid + look; cam.rotation_euler = rot.to_euler(); cam.data.ortho_scale = max(hi.x - lo.x, (hi.y - lo.y) * w / h) * 1.1 if not span else span; cam.data.clip_end = 50
    # lights follow the subject so a grenade is lit like a rifle
    sc.render.resolution_x, sc.render.resolution_y = w, h; png = f"/tmp/icon-{name}.png"; sc.render.filepath = png; bpy.ops.render.render(write_still=True)
    subprocess.run(["magick", png, "-quality", "86", "-define", "webp:alpha-quality=90", os.path.join(OUT, name + ".webp")], check=True); os.remove(png)
    for o in objs: o.scale.z = o.scale.x = 1

turned = lambda d: Vector((d.y, -d.x, d.z))  # scans face +X
def family(o): return [q for q in [o, *o.children_recursive] if q.type == "MESH"]
def bess(sc, cam, every):
    """The Bess's irons are made in the game (models.ts sights()), so they're made again here: close on the breech with them on, for its stock sight, and without, for No irons."""
    mat = bpy.data.materials.new("irons"); mat.use_nodes = True; b = mat.node_tree.nodes["Principled BSDF"].inputs; b["Base Color"].default_value = (*COL["black"], 1); b["Roughness"].default_value = .45
    stud = bpy.data.objects["stud"].matrix_world.translation; sx, sz = stud.x, -stud.y  # back to the game's axes: y up, z along the gun
    F, R = dict(up=.011, base=.062, wide=.0025, deep=.007), dict(z=.02, top=.09, notch=.086, plate=.081, base=.06, wide=.019, ear=.004, stem=.005, deep=.008)
    def bit(w, top, base, d, x, z):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -z, (top + base) / 2)); o = bpy.context.object; o.scale = (w, d, top - base); o.data.materials.append(mat); bpy.ops.object.transform_apply(scale=True); return o
    irons = [bit(F["wide"], stud.z + F["up"], F["base"], F["deep"], sx, sz), bit(R["stem"], R["plate"], R["base"], R["deep"], 0, R["z"]), bit(R["wide"], R["notch"], R["plate"], R["deep"], 0, R["z"]), *[bit(R["ear"], R["top"], R["notch"], R["deep"], x * (R["wide"] - R["ear"]) / 2, R["z"]) for x in (-1, 1)]]
    at = Vector((0, -R["z"], R["notch"] - .015))
    for objs, name in (([*every, *irons], "scope-musket"), (every, "noirons")): shoot(sc, cam, objs, name, Vector((-.5, -5, .9)), span=.2, at=at)  # from behind, down the barrel

only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [*RIFLES, *SIDEARMS, *GEAR]
for rid, file in RIFLES.items():
    if rid not in only: continue
    sc, cam = scene(file, DYE.get(rid)); every = [o for o in bpy.data.objects if o.type == "MESH" and o.name != "round"]
    turn = turned if rid == "mosin" else lambda d: d
    if rid == "mosin": every = [o for o in every if o.name.split("7_62")[-1] in ("", "_scope", "_trigger", "_bolt_a", "_bolt_b")]
    shoot(sc, cam, every, rid, turn(SIDE), 640, 200)
    s = next((o for o in bpy.data.objects if o.name in ("scope", "bolt_action_rifle_7_62_scope")), None)
    if s: shoot(sc, cam, family(s), f"scope-{rid}", turn(THREEQ))
    # Ironless: the gun with its scope off, close on where the scope sat
    if s and rid in IRONLESS: scope = family(s); ps = [o.matrix_world @ v.co for o in scope for v in o.data.vertices]; shoot(sc, cam, [o for o in every if o not in scope], f"ironless-{rid}", turn(THREEQ), span=.55, at=sum(ps, Vector()) / len(ps) - Vector((0, 0, .05)))
    if rid == "musket": bess(sc, cam, every)
    m = bpy.data.objects.get("mag")
    span = m and max(m.dimensions.z * 1.45, m.dimensions.y) * 2.1
    if m: [shoot(sc, cam, family(m), f"mag-{rid}{k}", THREEQ, tall=t, span=span, wide=t if rid == "ppsh" else 1) for k, t in (("", 1), ("-extended", 1.2 if rid == "ppsh" else 1.45), ("-quickmag", .8))]
for n, file in SIDEARMS.items():
    if n not in only: continue
    sc, cam = scene(file, DYE.get(n)); scan = file.startswith("service")
    shoot(sc, cam, [o for o in bpy.data.objects if o.type == "MESH" and o.name not in ("tube", "stream", "pod") and (not scan or o.name.endswith("_a"))], n, turned(SIDE) if scan else SIDE, 640, 200)
for n in GEAR:
    if n not in only: continue
    sc, cam = scene("gear", DYE.get(n)); o = bpy.data.objects[n]; o.location = (0, 0, 0); objs = [o]
    if n + "_glass" in bpy.data.objects: g = bpy.data.objects[n + "_glass"]; g.location = (0, 0, 0); objs.append(g)
    if n in ("musket_laser", "tracker"): s = bpy.data.objects["stock_stub"]; s.location = (0, 0, 0); objs.append(s)
    if n.startswith("side") or n.endswith("side"): [setattr(q, "rotation_mode", "XYZ") or setattr(q, "rotation_euler", (0, math.radians(45), 0)) for q in objs]
    knife = n in ("kabar", "karambit", "kukri", "machete", "bat", "hammer", "hockey_stick", "bottle"); shoot(sc, cam, objs, n, SIDE if knife else Vector((5, -3.4, 2)) if n == "tracker" else THREEQ, roll=-90 if knife else 0)
