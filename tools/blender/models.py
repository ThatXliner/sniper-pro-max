"""Builds the rifles, knives, grenades, rifle parts, first-person gloves and the rigged soldier.
Run: Blender --background --python tools/blender/models.py [-- awp barrett ...]
Blender axes: barrel/facing +Y, up +Z, right +X. glTF export turns that into -Z forward, +Y up."""
import bpy, bmesh, json, math, os, subprocess, sys
from mathutils import Vector, Matrix, Quaternion, geometry, kdtree

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "models")
MATS = {"paint": (.25, .27, .24), "black": (.02, .02, .022), "steel": (.18, .18, .19), "nickel": (.55, .56, .58), "wood": (.3, .13, .06), "rubber": (.012, .012, .012), "glass": (.02, .03, .05), "lens": (.1, .2, .25), "accent": (.8, .3, .05), "brass": (.6, .4, .1), "hull": (.5, .03, .02), "blued": (.03, .035, .05), "leather": (.2, .07, .025), "copper": (.6, .2, .07), "paper": (.7, .62, .45), "tape": (.94, .68, .16), "screen": (.1, .75, 1), "primer": (.16, .05, .32), "spud": (.42, .27, .12), "striped": (.85, .82, .74), "bottle": (.02, .2, .06), "amber": (.3, .12, .012), "smoky": (.05, .055, .065), "ball_a": (.9, .06, .25), "ball_b": (.95, .5, .03), "ball_c": (.04, .45, .9),
        "cloth": (.2, .2, .2), "vest": (.08, .08, .08), "visor": (1, .1, .2), "glove": (.05, .05, .05), "hide": (.09, .085, .08), "sleeve": (.12, .13, .1), "skin": (.4, .25, .18), "boot": (.04, .03, .03), "helmet": (.1, .1, .1)}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for n, c in MATS.items():
        m = bpy.data.materials.new(n); m.use_nodes = True; m.diffuse_color = (*c, 1)
        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*c, 1)

def mk(name, bm, mat, bevel=.0, seg=2, smooth=True, angle=30):
    me = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(bpy.data.materials[mat])
    if bevel > 0:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = math.radians(angle); b.harden_normals = True
    for p in me.polygons: p.use_smooth = smooth
    return o

def box(c, s, mat, bevel=.0015, taper=None, name="p"):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        k = 1 if taper is None or v.co.y < 0 else taper
        v.co = Vector((v.co.x * s[0] * k + c[0], v.co.y * s[1] + c[1], v.co.z * s[2] * k + c[2]))
    return mk(name, bm, mat, bevel)

def rod(a, b, r0, r1, mat, seg=20, bevel=.0008, name="p"):
    a, b = Vector(a), Vector(b); d = b - a
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=r1, depth=d.length)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4(), verts=bm.verts)
    return mk(name, bm, mat, bevel)

def lathe(pts, axis_y, x, z, mat, seg=28, name="p"):
    """pts: (y, radius) list revolved about the barrel axis"""
    bm = bmesh.new(); rings = []
    for y, r in pts:
        rings.append([bm.verts.new((x + math.cos(i / seg * math.tau) * r, axis_y + y, z + math.sin(i / seg * math.tau) * r)) for i in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    return mk(name, bm, mat, .0006, 1)

def plate(poly, x0, x1, mat, bevel=.003, holes=(), name="p"):
    """extrudes a (y,z) outline between two x values, cutting optional outlines"""
    def solid(pg, a, b):
        bm = bmesh.new(); vs = [bm.verts.new((a, y, z)) for y, z in pg]; f = bm.faces.new(vs)
        r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(b - a, 0, 0), verts=[v for v in r["geom"] if isinstance(v, bmesh.types.BMVert)])
        return bm
    o = mk(name, solid(poly, x0, x1), mat, 0)
    for h in holes:
        c = mk("cut", solid(h, x0 - .05, x1 + .05), mat, 0)
        m = o.modifiers.new("c", "BOOLEAN"); m.object = c; m.operation = "DIFFERENCE"; m.solver = "EXACT"
        apply(o); bpy.data.objects.remove(c)
    b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = math.radians(28); b.harden_normals = True
    return o

def apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me

def join(objs, name):
    bpy.context.view_layer.update()
    for o in objs: apply(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    return o

def origin(o, p):
    p = Vector(p); o.data.transform(Matrix.Translation(-p)); o.location = p

def empty(name, p):
    e = bpy.data.objects.new(name, None); e.location = p; bpy.context.collection.objects.link(e)

def export(file, **kw):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, file), export_format="GLB", export_yup=True, export_apply=True, export_texcoords=False, export_materials="EXPORT", **kw)

# ---------------------------------------------------------------- rifles
def rail(y0, y1, z, w=.021, mat="black"):
    n = int((y1 - y0) / .0105); out = [box((0, (y0 + y1) / 2, z), (w * .8, y1 - y0, .006), mat, .0008)]
    for i in range(n): out.append(box((0, y0 + (i + .5) * (y1 - y0) / n, z + .0045), (w, .0058, .0048), mat, .0007))
    return out

def scope(y, z, L, tube, obj, mat="black", turret=.013, name="scope"):
    """y is the rear of the eyepiece"""
    e = tube * 1.32
    p = [lathe([(0, e * .9), (0, e), (.012, e), (.013, e * .95), (.052, e * .95), (.06, tube * 1.02), (.085, tube), (L * .72, tube), (L * .8, obj * .97), (L * .985, obj), (L, obj), (L, obj * .9)], y, 0, z, mat)]
    p.append(lathe([(-.001, e * .86), (.002, e * .86)], y, 0, z, "glass")); p.append(lathe([(L - .004, obj * .88), (L + .0005, obj * .88)], y, 0, z, "glass"))
    for i in range(14):
        a = i / 14 * math.tau; p.append(box((math.cos(a) * e * .97, y + .03, z + math.sin(a) * e * .97), (.003, .026, .003), "rubber", .0005))
    ty = y + L * .5
    p += [rod((0, ty, z), (0, ty, z + tube + .02), turret, turret, mat, 24), rod((0, ty, z + tube + .017), (0, ty, z + tube + .024), turret * 1.12, turret * 1.05, "steel", 24), rod((0, ty, z), (tube + .018, ty, z), turret, turret, mat, 24), box((0, ty, z), (tube * 2.3, .034, tube * 2.3), mat, .004)]
    for ry in (y + L * .34, y + L * .67):
        p += [box((0, ry, z), (tube * 2.5, .017, tube * 2.5), "steel", .004), box((0, ry, z - tube * 1.6), (.021, .02, tube * 1.5), "steel", .002)]
        for sx in (-1, 1): p.append(rod((sx * tube * 1.35, ry, z - .004), (sx * tube * 1.35, ry, z + .004), .003, .003, "black", 6))
    o = join(p, name); empty("sight", (0, y - .004, z)); return o

def barrel(y0, y1, r0, r1, z, flutes=0):
    p = [lathe([(0, r0 * 1.25), (.05, r0 * 1.2), (.09, r0), (y1 - y0, r1)], y0, 0, z, "steel")]
    for i in range(flutes):
        a = (i + .5) / flutes * math.tau; r = (r0 + r1) / 2 * .985
        p.append(rod((math.cos(a) * r, y0 + .13, z + math.sin(a) * r), (math.cos(a) * r, y1 - .07, z + math.sin(a) * r), .0021, .0021, "black", 8, .0004))
    return p

def brake(y, z, r, L, ports=3, flare=1.0):
    p = [lathe([(0, r * .8), (.006, r), (L - .006, r * flare), (L, r * .9), (L, r * .45)], y, 0, z, "black")]
    for i in range(ports):
        py = y + L * (.24 + i * .56 / max(1, ports - 1))
        for sx in (-1, 1): p.append(box((sx * r * .78, py, z), (r * .75, L * .1, r * 1.05), "steel", .0008))
    return p

def bolt(y, z, r, L, handle, name="bolt"):
    p = [rod((0, y - L, z), (0, y, z), r, r, "steel", 20), rod((0, y - L - .022, z), (0, y - L, z), r * 1.15, r * 1.25, "black", 20),
         rod((0, y - L * .82, z), (.03, y - L * .82 - .004, z - .008), .0048, .0045, "steel", 12), rod((.029, y - L * .82 - .004, z - .008), (.03 + handle, y - L * .82 - .013, z - .03), .0044, .005, "steel", 12)]
    k = (.034 + handle, y - L * .82 - .0145, z - .033)
    p.append(lathe([(-.009, .004), (-.008, .0095), (.008, .0095), (.009, .004)], 0, 0, 0, "black", 16)); p[-1].data.transform(Matrix.Translation(k) @ Matrix.Rotation(math.radians(70), 4, "Z"))
    o = join(p, name); empty("knob", k); return o

def rounds(y, z, w, L):
    """The top two cartridges of a magazine, seen when it's out of the gun."""
    r = w * .2; p = []
    for x, up in ((-r * .75, .0015), (r * .75, -.001)): p += [rod((x, y - L * .44, z + up), (x, y + L * .16, z + up), r, r * .94, "brass", 14, .0004), rod((x, y + L * .16, z + up), (x, y + L * .24, z + up), r * .94, r * .66, "brass", 14, .0002), rod((x, y + L * .24, z + up), (x, y + L * .46, z + up), r * .64, r * .12, "steel", 14, .0002)]
    return p

def mag(y, z, w, L, h, lean=.0, name="mag", mat="black"):
    pts = [(y - L / 2, z), (y + L / 2, z), (y + L / 2 + lean, z - h), (y - L / 2 + lean, z - h)]
    p = [plate(pts, -w / 2, w / 2, mat, .002), box((0, y + lean, z - h - .003), (w * 1.18, L * 1.1, .008), "rubber", .002)]
    for i in range(3): p.append(box((0, y + lean * (.35 + i * .2), z - h * (.35 + i * .2)), (w * 1.04, L * .75, .003), mat, .0008))
    o = join(p + rounds(y, z, w, L), name); origin(o, (0, y, z)); return o

def trigger(z=.0):
    guard = [(-.035, z), (.05, z), (.05, z - .008), (.044, z - .032), (-.022, z - .032), (-.035, z - .012)]
    inner = [(-.028, z + .002), (.045, z + .002), (.045, z - .008), (.039, z - .0275), (-.019, z - .0275), (-.028, z - .012)]
    return [plate(guard, -.006, .006, "black", .0012, [inner]), plate([(.006, z), (.014, z), (.011, z - .012), (.014, z - .023), (.009, z - .023), (.005, z - .012)], -.003, .003, "steel", .001)]

def grip(y=-.045, z=-.005, lean=.03, h=.105, w=.026, mat="black"):
    return plate([(y + .028, z), (y - .022, z), (y - .03 - lean * .6, z - h * .55), (y - .028 - lean, z - h), (y + .016 - lean, z - h - .004), (y + .02 - lean * .5, z - h * .5)], -w / 2, w / 2, mat, .007)

def intervention():
    """CheyTac M200: bare tube stock with a hooded cheek cup, tall box magazine, long shroud, carry handle hung underneath."""
    reset(); Z = .05; b = []
    b += [plate([(-.085, Z + .031), (.2, Z + .031), (.205, Z + .022), (.205, Z - .02), (.165, Z - .045), (-.03, Z - .045), (-.085, Z - .03)], -.0235, .0235, "paint", .005), box((.0232, .06, Z + .009), (.002, .125, .021), "black", .001)]
    b += rail(-.06, .195, Z + .034)
    b += [lathe([(0, .022), (.004, .024), (.02, .024), (.024, .0195), (.385, .0195), (.39, .016)], .2, 0, Z, "paint")]
    for y in (.262, .505): b += [lathe([(0, .0225), (.003, .0245), (.021, .0245), (.024, .0225)], y, 0, Z, "black"), box((0, y + .012, Z - .026), (.018, .02, .012), "black", .002)]
    b += [box((0, .55, Z + .021), (.022, .055, .009), "black", .001)] + [lathe([(0, .0135), (.09, .0135), (.092, .0155), (.112, .0155), (.114, .0128), (.27, .012)], .585, 0, Z, "steel")]
    b += [lathe([(0, .013), (.006, .0195), (.088, .0195), (.094, .017), (.094, .008)], .855, 0, Z, "black")]
    for i in range(4):
        for a in range(6): t = a / 6 * math.tau + .3; b.append(rod((math.cos(t) * .015, .876 + i * .017, Z + math.sin(t) * .015), (math.cos(t) * .0202, .876 + i * .017, Z + math.sin(t) * .0202), .0045, .0045, "steel", 10, .0003))
    # carry handle
    b += [plate([(.186, .02), (.186, -.045), (.196, -.057), (.375, -.057), (.415, -.02), (.415, .036), (.37, .036), (.37, -.012), (.352, -.032), (.21, -.032), (.204, -.026), (.204, .03)], -.011, .011, "black", .003, [[(.222 + i * .028 + .009 * math.cos(k / 8 * math.tau), -.0445 + .0085 * math.sin(k / 8 * math.tau)) for k in range(8)] for i in range(5)])]
    # telescoping stock
    b += [rod((sx * .0135, -.07, Z - .038), (sx * .0135, -.33, Z - .038), .0075, .0075, "steel", 16) for sx in (-1, 1)] + [box((0, -.08, Z - .028), (.04, .035, .05), "black", .005)]
    b += [plate([(-.315, Z + .03), (-.39, Z + .03), (-.402, Z + .022), (-.402, Z - .115), (-.392, Z - .122), (-.345, Z - .122), (-.325, Z - .09), (-.315, Z - .05)], -.0175, .0175, "paint", .005), box((0, -.407, Z - .045), (.034, .014, .15), "rubber", .004)]
    b += [plate([(-.21, Z + .03), (-.33, Z + .03), (-.33, Z - .012), (-.3, Z - .012), (-.27, Z + .013), (-.21, Z + .013)], -.021, .021, "paint", .008), rod((0, -.365, Z - .12), (0, -.365, Z - .165), .0065, .0065, "steel"), lathe([(-.006, .004), (-.005, .017), (.004, .017), (.005, .004)], 0, 0, 0, "rubber", 20)]
    b[-1].data.transform(Matrix.Translation((0, -.365, Z - .168)) @ Matrix.Rotation(math.radians(90), 4, "X"))
    b += trigger(Z - .043) + [grip(-.062, Z - .035, .03, .105, .03), plate([(-.08, Z - .137), (-.14, Z - .133), (-.142, Z - .146), (-.078, Z - .15)], -.024, .024, "black", .006)]
    join(b, "body"); bolt(.1, Z + .008, .0115, .175, .034); mag(.085, Z - .043, .034, .1, .098)
    scope(-.125, Z + .0785, .42, .0168, .0275, turret=.0145)
    empty("muzzle", (0, .955, Z)); empty("eject", (.026, .06, Z + .01)); empty("fore", (0, .285, -.012)); export("intervention.glb")

def scout():
    """Steyr SSG 08, the scout from every Counter-Strike: pencil barrel, short slim chassis, open frame stock."""
    reset(); Z = .042; b = []
    b += [lathe([(0, .012), (.004, .0178), (.206, .0178), (.21, .014)], -.065, 0, Z, "black"), box((.0168, .035, Z + .005), (.003, .06, .016), "steel", .001)] + rail(-.06, .14, Z + .0168)
    b += [lathe([(0, .0135), (.05, .0125), (.1, .0098), (.53, .0082)], .14, 0, Z, "steel")]
    for i in range(6):
        a = (i + .5) / 6 * math.tau; b.append(rod((math.cos(a) * .0088, .28, Z + math.sin(a) * .0088), (math.cos(a) * .0083, .56, Z + math.sin(a) * .0083), .0017, .0017, "black", 8, .0003))
    b += brake(.67, Z, .0135, .052, 3)
    b += [plate([(-.07, Z - .004), (.36, Z - .004), (.375, Z - .012), (.375, Z - .026), (.36, Z - .034), (.14, Z - .042), (.12, Z - .05), (-.06, Z - .05), (-.07, Z - .04)], -.0185, .0185, "paint", .006)]
    for i in range(4):
        for sx in (-1, 1): b.append(box((sx * .018, .185 + i * .046, Z - .019), (.003, .032, .009), "black", .0035))
    b += [plate([(-.06, Z - .002), (-.1, Z + .0), (-.36, Z + .004), (-.366, Z - .118), (-.34, Z - .118), (-.24, Z - .066), (-.12, Z - .042), (-.06, Z - .044)], -.0145, .0145, "paint", .006, [[(-.15, Z - .018), (-.325, Z - .016), (-.33, Z - .088), (-.25, Z - .046), (-.16, Z - .032)]])]
    b += [box((0, -.372, Z - .056), (.028, .016, .11), "black", .003), box((0, -.386, Z - .056), (.034, .016, .128), "rubber", .006), box((0, -.255, Z + .02), (.027, .12, .018), "black", .007)] + [rod((0, y, Z), (0, y, Z + .02), .004, .004, "steel") for y in (-.22, -.29)]
    b += trigger(Z - .049) + [grip(-.055, Z - .045, .028, .1, .027)]
    join(b, "body"); bolt(.075, Z, .0088, .135, .024); mag(.055, Z - .049, .024, .078, .052)
    scope(-.1, Z + .0565, .31, .0142, .0225, turret=.0118)
    empty("muzzle", (0, .725, Z)); empty("eject", (.02, .035, Z + .008)); empty("fore", (0, .25, .003)); export("scout.glb")

def dragunov():
    """SVD: skeleton wood stock, vented wood handguard, gas tube, curved ribbed magazine, long slotted flash hider, PSO-1 on a side mount."""
    reset(); Z = .045; b = []
    b += [plate([(-.065, Z + .008), (.17, Z + .008), (.17, Z - .036), (-.05, Z - .036), (-.065, Z - .024)], -.0165, .0165, "black", .003), plate([(-.06, Z + .008), (-.056, Z + .026), (.07, Z + .031), (.15, Z + .031), (.17, Z + .022), (.17, Z + .008)], -.0145, .0145, "black", .008), box((.0168, .04, Z + .014), (.004, .1, .012), "steel", .001), plate([(-.035, Z - .002), (.06, Z + .003), (.06, Z - .005), (-.03, Z - .014)], .0165, .0195, "steel", .001)]
    b += [box((0, .135, Z + .036), (.017, .04, .009), "black", .002), box((0, .115, Z + .044), (.012, .004, .008), "black", .001)]
    b += [plate([(.17, Z + .036), (.2, Z + .04), (.405, Z + .034), (.415, Z + .028), (.415, Z - .024), (.4, Z - .03), (.2, Z - .036), (.17, Z - .03)], -.0215, .0215, "wood", .01)]
    for sx in (-1, 1):
        for i in range(3): b.append(box((sx * .021, .228 + i * .068, Z + .013), (.004, .05, .0095), "black", .004))
        b.append(box((sx * .0215, .294, Z + .0005), (.002, .23, .0015), "black", .0003))
    b += [box((0, .418, Z + .004), (.036, .01, .05), "steel", .003), rod((0, .42, Z + .024), (0, .478, Z + .024), .009, .009, "steel"), box((0, .487, Z + .012), (.02, .026, .042), "black", .003), rod((0, .5, Z + .024), (0, .51, Z + .024), .007, .006, "steel")]
    b += [lathe([(0, .0125), (.05, .0112), (.1, .0092), (.35, .0086)], .41, 0, Z, "steel")]
    b += [box((0, .742, Z + .008), (.018, .024, .034), "black", .003), box((0, .742, Z + .036), (.003, .003, .022), "steel", .0005)] + [plate([(.735, Z + .022), (.75, Z + .022), (.748, Z + .05), (.737, Z + .05)], sx * .0075 - .0012, sx * .0075 + .0012, "black", .0006) for sx in (-1, 1)]
    b += [lathe([(0, .0095), (.004, .0125), (.02, .0125), (.024, .0105), (.09, .0115), (.094, .0115), (.094, .006)], .758, 0, Z, "black")]
    for a in range(5): t = a / 5 * math.tau + math.pi / 2; b.append(rod((math.cos(t) * .0095, .79, Z + math.sin(t) * .0095), (math.cos(t) * .0103, .843, Z + math.sin(t) * .0103), .0027, .0027, "steel", 8, .0003))
    b += [plate([(-.058, Z + .008), (-.1, Z + .006), (-.35, Z - .012), (-.362, Z - .02), (-.358, Z - .138), (-.335, Z - .142), (-.2, Z - .106), (-.152, Z - .098), (-.142, Z - .146), (-.128, Z - .156), (-.1, Z - .152), (-.09, Z - .142), (-.066, Z - .062), (-.05, Z - .034)], -.0165, .0165, "wood", .008,
                [[(-.112, Z - .03), (-.15, Z - .024), (-.31, Z - .036), (-.325, Z - .048), (-.322, Z - .1), (-.305, Z - .108), (-.2, Z - .08), (-.15, Z - .072), (-.128, Z - .06)]])]
    b += [box((0, -.369, Z - .078), (.034, .014, .122), "rubber", .005), box((0, -.225, Z + .004), (.036, .125, .026), "rubber", .01)] + trigger(Z - .034)
    join(b, "body"); bl = join([box((0, .045, Z + .016), (.0325, .055, .011), "steel", .002), rod((.014, .075, Z + .014), (.042, .075, Z + .014), .0052, .0045, "steel", 12)], "bolt"); empty("knob", (.042, .075, Z + .014))
    # magazine leans and curves forward
    m = [plate([(.05, Z - .03), (.138, Z - .03), (.143, Z - .065), (.153, Z - .1), (.169, Z - .132), (.088, Z - .152), (.07, Z - .115), (.058, Z - .075)], -.0125, .0125, "black", .003)]
    for i in range(3):
        for sx in (-1, 1): m.append(plate([(.066 + i * .025 + .001, Z - .05), (.078 + i * .025, Z - .05), (.1 + i * .025, Z - .126), (.088 + i * .025, Z - .13)], sx * .0128 - .0012, sx * .0128 + .0012, "black", .0008))
    o = join(m + rounds(.095, Z - .03, .026, .07), "mag"); origin(o, (0, .095, Z - .03))
    # PSO-1: stubby tube, long rubber eyecup, hooded front, bracket down the left side
    y, sz = -.1, Z + .08
    p = [lathe([(0, .019), (0, .0215), (.05, .0195), (.055, .0165), (.075, .0165), (.08, .0205), (.115, .0205), (.12, .0155), (.21, .0155), (.225, .02), (.262, .021), (.264, .0225), (.325, .0225), (.325, .0205)], y, 0, sz, "black"), lathe([(-.004, .0182), (-.002, .0182)], y, 0, sz, "glass"), lathe([(.324, .0205), (.3265, .0205)], y, 0, sz, "glass"), lathe([(0, .0195), (0, .0222), (.05, .02)], y - .001, 0, sz, "rubber")]
    p += [box((0, y + .16, sz), (.038, .055, .036), "black", .005), rod((0, y + .16, sz + .015), (0, y + .16, sz + .036), .0135, .0135, "black", 24), rod((0, y + .16, sz + .036), (0, y + .16, sz + .039), .0105, .0105, "steel", 24), rod((.015, y + .16, sz), (.034, y + .16, sz), .0125, .0125, "black", 24)]
    p += [plate([(y + .12, sz - .01), (y + .205, sz - .01), (y + .215, Z + .004), (y + .11, Z + .004)], -.0225, -.0165, "black", .002), box((-.018, y + .165, Z + .0), (.009, .12, .02), "steel", .002), box((-.011, y + .165, sz - .02), (.022, .07, .008), "black", .002)]
    join(p, "scope"); empty("sight", (0, y - .006, sz))
    empty("muzzle", (0, .855, Z)); empty("eject", (.022, .045, Z + .018)); empty("fore", (0, .295, .002)); export("dragunov.glb")

def barrett():
    """M82A1: one long box from butt to a slotted shroud, a fluted barrel and the arrowhead brake."""
    reset(); Z = .055; b = []
    b += [plate([(-.375, Z + .031), (.285, Z + .031), (.285, Z - .02), (.2, Z - .028), (-.375, Z - .022)], -.0275, .0275, "paint", .009), box((.0275, .06, Z + .008), (.002, .14, .028), "black", .001)]
    b += [plate([(-.075, Z - .02), (.2, Z - .02), (.232, Z - .026), (.17, Z - .078), (.028, Z - .078), (.02, Z - .052), (-.075, Z - .048)], -.0215, .0215, "paint", .004)]
    # shroud with two rows of slots
    b += [plate([(.285, Z + .029), (.548, Z + .029), (.555, Z + .022), (.555, Z - .022), (.548, Z - .029), (.285, Z - .029)], -.025, .025, "paint", .007)]
    for row, off in ((.0125, 0), (-.0125, .018)):
        for i in range(7 if off == 0 else 6):
            for sx in (-1, 1): b.append(box((sx * .0245, .315 + off + i * .0355, Z + row), (.0025, .024, .0095), "black", .004))
    for i in range(6): b.append(box((0, .325 + i * .0355, Z + .0288), (.013, .024, .002), "black", .004))
    b += barrel(.545, .97, .0165, .0145, Z, 8)
    # arrowhead brake
    bm = bmesh.new(); top = [(-.016, .945), (.016, .945), (.05, .905), (.056, .925), (.05, .968), (.054, .985), (.05, 1.03), (.03, 1.06), (-.03, 1.06), (-.05, 1.03), (-.054, .985), (-.05, .968), (-.056, .925), (-.05, .905)]
    f = bm.faces.new([bm.verts.new((x, y, Z - .0225)) for x, y in top]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, .045), verts=[v for v in r["geom"] if isinstance(v, bmesh.types.BMVert)])
    b.append(mk("p", bm, "steel", .003, 3))
    for sx in (-1, 1): b += [box((sx * .047, y, Z), (.018, .036, .031), "black", .002) for y in (.945, 1.005)]
    # rear: open butt frame
    b += [plate([(-.2, Z - .018), (-.375, Z - .018), (-.385, Z - .12), (-.355, Z - .12), (-.23, Z - .09), (-.205, Z - .075)], -.0125, .0125, "black", .004, [[(-.222, Z - .03), (-.352, Z - .03), (-.358, Z - .1), (-.235, Z - .074)]]), plate([(-.372, Z + .034), (-.4, Z + .03), (-.412, Z - .05), (-.4, Z - .128), (-.376, Z - .128), (-.372, Z - .02)], -.024, .024, "rubber", .008)]
    b += trigger(Z - .05) + [grip(-.05, Z - .045, .034, .105, .029)] + rail(-.12, .215, Z + .038)
    b += [box((0, .05, Z + .033), (.024, .33, .009), "black", .002)] + [box((0, -.16, Z + .034), (.014, .034, .01), "black", .002), box((0, .262, Z + .037), (.01, .012, .02), "black", .002)]
    # carry handle and folded bipod
    b += [rod((-.03, .272, Z + .02), (-.034, .272, Z - .066), .0042, .0042, "black", 12), rod((-.034, .272, Z - .066), (-.034, .24, Z - .078), .0042, .0042, "black", 12), rod((-.034, .245, Z - .077), (-.034, .15, Z - .086), .0095, .0095, "rubber", 16)]
    b += [box((0, .515, Z - .04), (.036, .036, .024), "steel", .004)]
    for sx in (-1, 1): b += [rod((sx * .017, .512, Z - .047), (sx * .031, .315, Z - .056), .0078, .0068, "steel", 14), rod((sx * .031, .33, Z - .0555), (sx * .033, .275, Z - .058), .0055, .0055, "black", 12), box((sx * .033, .268, Z - .06), (.02, .013, .022), "rubber", .003)]
    join(b, "body"); join([box((0, .06, Z + .009), (.0545, .1, .02), "steel", .002), rod((.022, .1, Z + .012), (.056, .1, Z + .012), .007, .006, "steel", 14)], "bolt"); empty("knob", (.056, .1, Z + .012)); mag(.108, Z - .076, .036, .128, .092)
    scope(-.115, Z + .0865, .35, .0178, .0285, turret=.0155)
    empty("muzzle", (0, 1.065, Z)); empty("eject", (.03, .06, Z + .012)); empty("fore", (0, .33, .0)); export("barrett.glb")

def awp():
    """Accuracy International AWM: the slab-sided green thumbhole stock, bolted halves, fluted barrel, big brake."""
    reset(); Z = .05; b = []
    b += [lathe([(0, .013), (.004, .0195), (.236, .0195), (.24, .015)], -.075, 0, Z, "black"), box((.0185, .045, Z + .005), (.003, .085, .018), "steel", .001)] + rail(-.065, .155, Z + .0188)
    b += barrel(.165, .775, .0132, .0112, Z, 6) + brake(.775, Z, .0195, .075, 3, 1.02)
    stock = [(.41, Z - .012), (.416, Z - .022), (.405, Z - .042), (.3, Z - .054), (.16, Z - .062), (.02, Z - .066), (-.03, Z - .07), (-.052, Z - .092), (-.078, Z - .142), (-.098, Z - .15), (-.122, Z - .14), (-.15, Z - .112), (-.19, Z - .1), (-.33, Z - .118), (-.336, Z + .002), (-.2, Z + .004), (-.15, Z - .012), (-.08, Z - .008), (-.07, Z - .004)]
    hole = [(-.088, Z - .036), (-.104, Z - .03), (-.142, Z - .036), (-.152, Z - .054), (-.142, Z - .078), (-.118, Z - .094), (-.1, Z - .084), (-.086, Z - .058)]
    b.append(plate(stock, -.0225, .0225, "paint", .007, [hole]))
    for sx in (-1, 1):
        for y, z in ((.37, -.03), (.25, -.036), (.13, -.04), (-.03, -.036), (-.18, -.03), (-.28, -.06), (-.31, -.02)): b.append(rod((sx * .0215, y, Z + z), (sx * .0238, y, Z + z), .0052, .0052, "black", 6, .0004))
    b += [box((0, -.255, Z + .012), (.035, .125, .024), "paint", .009), box((0, -.347, Z - .058), (.036, .03, .112), "steel", .002), box((0, -.343, Z - .058), (.042, .006, .122), "black", .002), box((0, -.353, Z - .058), (.042, .006, .122), "black", .002), box((0, -.369, Z - .058), (.042, .022, .13), "rubber", .008), box((0, .4, Z - .044), (.016, .03, .012), "steel", .002)]
    b += trigger(Z - .067)
    join(b, "body"); bolt(.09, Z, .0098, .165, .034); mag(.088, Z - .062, .03, .088, .044)
    scope(-.11, Z + .0655, .39, .0172, .0305, turret=.0145)
    empty("muzzle", (0, .85, Z)); empty("eject", (.022, .045, Z + .008)); empty("fore", (0, .27, -.006)); export("awp.glb")

def ring(y, z, r, hole, t, mat="black", n=20):
    """A flat washer you look through, facing down the barrel."""
    c = lambda q: [(math.cos(i / n * math.tau) * q, math.sin(i / n * math.tau) * q) for i in range(n)]
    o = plate(c(r), -t / 2, t / 2, mat, .0003, [c(hole)]); o.data.transform(Matrix.Translation((0, y, z)) @ Matrix.Rotation(math.radians(90), 4, "Z")); return o

def carve(o, cutters, flat=False):
    """Cuts real holes, so you see what's behind them. `flat` keeps the light even across the big faces that were cut into."""
    for c in cutters:
        m = o.modifiers.new("c", "BOOLEAN"); m.object = c; m.operation = "DIFFERENCE"; m.solver = "EXACT"; apply(o); bpy.data.objects.remove(c)
    if flat: o.data.set_sharp_from_angle(angle=math.radians(40)); w = o.modifiers.new("w", "WEIGHTED_NORMAL"); w.keep_sharp = True; w.weight = 100
    return o

def ak47():
    """Milled receiver, ribbed dust cover, laminate wood, gas tube over the barrel and the banana magazine."""
    reset(); Z = .052; H = Z + .052; b = []
    b += [plate([(-.08, Z + .006), (.19, Z + .006), (.19, Z - .036), (.03, Z - .042), (-.08, Z - .036)], -.0165, .0165, "black", .003), plate([(-.079, Z + .004), (.152, Z + .004), (.152, Z + .024), (.146, Z + .031), (-.06, Z + .031), (-.079, Z + .017)], -.0155, .0155, "black", .008)]
    for y in (-.045, -.015, .015, .115, .135): b.append(box((0, y, Z + .0305), (.022, .0045, .003), "black", .0012))
    b += [plate([(-.045, Z - .003), (.07, Z + .001), (.082, Z - .003), (.07, Z - .009), (-.02, Z - .014), (-.045, Z - .012)], .0165, .0188, "steel", .0008), box((.017, -.04, Z - .008), (.008, .012, .012), "steel", .002)]
    b += [box((0, .176, Z + .018), (.029, .046, .034), "black", .004), box((0, .36, Z + .004), (.036, .012, .046), "steel", .003)]
    # wood above and below, with the gas tube running out of the top
    b += [plate([(.196, Z + .012), (.352, Z + .012), (.352, Z - .02), (.34, Z - .029), (.225, Z - .036), (.196, Z - .031)], -.0215, .0215, "wood", .009), plate([(.2, Z + .014), (.335, Z + .014), (.335, Z + .034), (.325, Z + .041), (.212, Z + .041), (.2, Z + .034)], -.0165, .0165, "wood", .008)]
    for sx in (-1, 1): b.append(box((sx * .0213, .27, Z - .006), (.003, .1, .006), "black", .0025))
    b += [rod((0, .33, Z + .027), (0, .405, Z + .027), .0088, .0088, "steel"), plate([(.395, Z - .012), (.425, Z - .012), (.425, Z + .014), (.408, Z + .038), (.395, Z + .038)], -.0095, .0095, "black", .003), lathe([(0, .0112), (.02, .0092), (.4, .0082)], .19, 0, Z, "steel"), rod((0, .355, Z - .0155), (0, .59, Z - .0135), .0021, .0021, "steel", 10)]
    # front sight: a post between two curved ears
    b += [plate([(.54, Z - .013), (.572, Z - .013), (.572, Z + .012), (.562, Z + .028), (.548, Z + .028), (.54, Z + .012)], -.0095, .0095, "black", .003), rod((0, .555, Z + .02), (0, .555, H), .0015, .0011, "steel", 10, .0002)]
    for sx in (-1, 1): b += [plate([(.548, Z + .024), (.562, Z + .024), (.56, H + .008), (.55, H + .008)], sx * .0088 - .0013, sx * .0088 + .0013, "black", .0008)]
    m = lathe([(0, .0085), (.002, .0112), (.036, .0112), (.036, .006)], .592, 0, Z, "black"); cut = box((0, .642, Z + .012), (.05, .04, .04), "black", 0); cut.data.transform(Matrix.Translation((0, .642, Z + .012)) @ Matrix.Rotation(math.radians(-32), 4, "X") @ Matrix.Translation((0, -.642, -Z - .012))); b.append(carve(m, [cut]))
    b += [plate([(-.078, Z + .004), (-.1, Z + .003), (-.322, Z - .026), (-.33, Z - .032), (-.33, Z - .15), (-.312, Z - .153), (-.155, Z - .07), (-.095, Z - .038), (-.078, Z - .036)], -.0175, .0175, "wood", .009), box((0, -.332, Z - .091), (.036, .006, .124), "steel", .002)]
    b += trigger(Z - .038) + [grip(-.05, Z - .034, .03, .1, .028, "wood")]
    join(b, "body"); join([box((.011, .06, Z + .015), (.0125, .08, .011), "steel", .002), rod((.014, .095, Z + .012), (.043, .097, Z + .014), .0052, .0044, "steel", 12)], "bolt"); empty("knob", (.043, .097, Z + .014))
    c = (.288, Z - .03); shell = lambda r0, r1, a0, a1: arc(c, r1, a0, a1, 10) + arc(c, r0, a0, a1, 10)[::-1]
    m = [plate(shell(.172, .243, 180, 226), -.0125, .0125, "black", .003)] + [plate(shell(r - .0035, r + .0035, 188, 223), -.0142, .0142, "black", .0012) for r in (.19, .2075, .225)] + [plate(shell(.169, .246, 224.5, 227.5), -.0145, .0145, "black", .0015)]
    o = join(m + rounds(.08, Z - .03, .026, .062), "mag"); origin(o, (0, .08, Z - .03))
    join([plate([(.112, Z + .034), (.196, Z + .034), (.196, Z + .04), (.116, H - .004), (.112, H - .004)], -.0084, .0084, "black", .001)] + [box((sx * .0062, .1135, H - .0012), (.0044, .0035, .0064), "black", .0004) for sx in (-1, 1)], "scope")
    empty("sight", (0, -.175, H - .0002)); empty("muzzle", (0, .628, Z)); empty("eject", (.022, .06, Z + .016)); empty("fore", (0, .27, .011)); export("ak47.glb")

def m16():
    """M16A4: flat-top receiver under a carry handle, round ribbed handguard, triangular front sight, fixed stock."""
    reset(); Z = .05; H = Z + .072; b = []
    b += [plate([(-.085, Z + .016), (.106, Z + .016), (.112, Z + .008), (.112, Z - .014), (-.085, Z - .014)], -.0155, .0155, "paint", .004), plate([(-.088, Z - .012), (.108, Z - .012), (.108, Z - .032), (.103, Z - .062), (.031, Z - .062), (.026, Z - .037), (-.062, Z - .037), (-.092, Z - .022)], -.0128, .0128, "paint", .003)] + rail(-.075, .102, Z + .019)
    b += [rod((.012, -.05, Z + .001), (.0265, -.064, Z + .001), .0062, .0062, "black", 16), box((.0135, .0, Z - .026), (.004, .012, .007), "steel", .001), box((-.0135, -.03, Z - .022), (.004, .026, .006), "steel", .001), rod((-.0145, .085, Z - .021), (.0145, .085, Z - .021), .0034, .0034, "steel", 10), rod((-.0145, -.07, Z - .02), (.0145, -.07, Z - .02), .0034, .0034, "steel", 10), box((0, -.09, Z + .0125), (.034, .012, .006), "black", .0015)]
    pts = [(0, .021), (.002, .0285), (.012, .0285), (.014, .0262)]
    for i in range(21): y = .018 + i * .0132; r = .0262 - i * .00018; pts += [(y, r), (y + .002, r + .0016), (y + .0068, r + .0016), (y + .0088, r)]
    b += [lathe(pts + [(.302, .0225), (.306, .019), (.306, .009)], .112, 0, Z, "black", 36)]
    b += [lathe([(0, .0092), (.09, .0086), (.09, .0098), (.115, .0098), (.115, .0086), (.19, .0086)], .415, 0, Z, "steel"), lathe([(0, .0095), (.003, .0112), (.04, .0112), (.043, .0095), (.043, .005)], .602, 0, Z, "black")]
    for a in range(5): t = a / 5 * math.tau + math.pi / 2; b.append(rod((math.cos(t) * .0095, .614, Z + math.sin(t) * .0095), (math.cos(t) * .0095, .638, Z + math.sin(t) * .0095), .0024, .0024, "steel", 8, .0003))
    b += [box((0, .452, Z - .001), (.02, .056, .025), "black", .005), box((0, .44, Z - .018), (.009, .02, .012), "steel", .002)]
    b += [plate([(-.083, Z + .013), (-.12, Z + .013), (-.342, Z + .01), (-.354, Z + .003), (-.354, Z - .116), (-.338, Z - .12), (-.21, Z - .06), (-.115, Z - .026), (-.083, Z - .024)], -.0175, .0175, "black", .008), box((0, -.359, Z - .056), (.034, .012, .124), "rubber", .004), box((0, -.3, Z - .101), (.01, .03, .008), "steel", .002)]
    b += trigger(Z - .037) + [grip(-.054, Z - .034, .03, .1, .027)]
    join(b, "body")
    # the tower comes off with the carry handle when an optic goes on, or it would stand in the middle of it
    f = [plate([(.424, Z + .01), (.48, Z + .01), (.468, Z + .03), (.458, H - .012), (.446, H - .012)], -.0065, .0065, "black", .002, [[(.438, Z + .017), (.464, Z + .017), (.458, Z + .032), (.451, Z + .043)]]), rod((0, .452, H - .014), (0, .452, H), .0016, .0011, "steel", 10, .0002)]
    for sx in (-1, 1): f.append(plate([(.446, H - .014), (.458, H - .014), (.4595, H + .006), (.4445, H + .006)], sx * .0078 - .0012, sx * .0078 + .0012, "black", .0008))
    join(f, "front")
    h = [plate([(-.072, Z + .025), (.088, Z + .025), (.092, Z + .031), (.075, Z + .055), (.06, Z + .06), (-.03, Z + .06), (-.036, Z + .064), (-.07, Z + .064), (-.076, Z + .056), (-.076, Z + .031)], -.0095, .0095, "black", .003, [[(-.036, Z + .034), (.07, Z + .034), (.056, Z + .05), (-.036, Z + .05)]])]
    h += [box((sx * .0092, -.052, H - .006), (.0024, .022, .012), "black", .001) for sx in (-1, 1)] + [ring(-.052, H, .0078, .0062, .0022), box((0, -.052, H - .0095), (.016, .008, .005), "black", .0008), rod((.009, -.052, H - .008), (.015, -.052, H - .008), .0048, .0048, "steel", 16), rod((-.0095, .02, Z + .029), (-.0155, .02, Z + .029), .006, .006, "steel", 14)]
    join(h, "scope")
    join([box((.0148, .035, Z + .002), (.0025, .062, .0165), "steel", .0008)], "bolt"); empty("knob", (.02, .035, Z))
    m = [plate([(.036, Z - .052), (.099, Z - .052), (.1005, Z - .1), (.108, Z - .15), (.119, Z - .188), (.057, Z - .204), (.046, Z - .158), (.038, Z - .108)], -.0115, .0115, "steel", .0025), plate([(.119, Z - .186), (.121, Z - .194), (.056, Z - .211), (.055, Z - .202)], -.0138, .0138, "black", .0015)]
    for i in range(3): m.append(plate([(.05 + i * .017, Z - .072), (.055 + i * .017, Z - .072), (.0635 + i * .017, Z - .178), (.0585 + i * .017, Z - .179)], -.0126, .0126, "steel", .0008))
    o = join(m + rounds(.067, Z - .052, .024, .056), "mag"); origin(o, (0, .067, Z - .052))
    empty("sight", (0, -.068, H)); empty("muzzle", (0, .646, Z)); empty("eject", (.022, .035, Z + .004)); empty("fore", (0, .27, .017)); export("m16.glb")

def ppsh():
    """PPSh-41: a round receiver in a rifle stock, a jacket full of holes cut off at a slant, and the 71-round drum."""
    reset(); Z = .05; H = Z + .041; b = []
    b += [lathe([(0, .012), (.004, .0188), (.246, .0188), (.248, .0175)], -.118, 0, Z, "black", 32), plate([(-.112, Z), (.13, Z), (.13, Z - .022), (-.112, Z - .022)], -.0165, .0165, "black", .003), box((0, -.108, Z + .012), (.024, .022, .018), "black", .004), box((.0178, .035, Z + .006), (.003, .11, .0075), "steel", .001)]
    j = lathe([(0, .0185), (.31, .0185), (.31, .0155), (.004, .0155)], .13, 0, Z, "black", 32); cuts = []
    for i in range(5):
        y = .165 + i * .047
        for z in (.0065, -.0065): cuts.append(rod((-.05, y + (.0 if z > 0 else .012), Z + z), (.05, y + (.0 if z > 0 else .012), Z + z), .0042, .0042, "black", 12, 0)); cuts[-1].data.transform(Matrix.Translation((0, y, 0)) @ Matrix.Scale(2.9, 4, (0, 1, 0)) @ Matrix.Translation((0, -y, 0)))
        cuts.append(rod((0, y + .006, Z), (0, y + .006, Z + .05), .0045, .0045, "black", 12, 0)); cuts[-1].data.transform(Matrix.Translation((0, y + .006, 0)) @ Matrix.Scale(2.6, 4, (0, 1, 0)) @ Matrix.Translation((0, -y - .006, 0)))
    s = box((0, .452, Z + .006), (.06, .05, .07), "black", 0); s.data.transform(Matrix.Translation((0, .452, Z + .006)) @ Matrix.Rotation(math.radians(38), 4, "X") @ Matrix.Translation((0, -.452, -Z - .006))); b.append(carve(j, cuts + [s]))
    b += [lathe([(0, .0125), (.02, .009), (.283, .0082)], .125, 0, Z, "steel"), box((0, .395, Z + .0225), (.012, .022, .01), "black", .002), rod((0, .395, Z + .024), (0, .395, H), .0015, .0012, "steel", 10, .0002), ring(.395, H - .001, .0105, .0085, .02)]
    b += [plate([(.118, Z - .008), (-.112, Z - .008), (-.128, Z + .004), (-.15, Z - .006), (-.185, Z - .022), (-.4, Z - .034), (-.408, Z - .045), (-.408, Z - .15), (-.39, Z - .155), (-.21, Z - .092), (-.14, Z - .098), (-.105, Z - .096), (-.084, Z - .075), (-.066, Z - .05), (-.045, Z - .04), (.118, Z - .036)], -.019, .019, "wood", .01), box((0, -.41, Z - .097), (.037, .006, .112), "steel", .002)]
    b += trigger(Z - .04); join(b, "body")
    join([rod((.0165, .075, Z + .006), (.036, .075, Z + .006), .0045, .0045, "steel", 12), lathe([(-.007, .004), (-.006, .0072), (.006, .0072), (.007, .004)], .075, .04, Z + .006, "steel", 16)], "bolt"); empty("knob", (.04, .075, Z + .006))
    d = Z - .108; m = [lathe([(0, .012), (0, .05), (.0035, .052), (.0035, .066), (0, .068), (.002, .0755), (.007, .078), (.056, .078), (.061, .0755), (.063, .068), (.0595, .066), (.0595, .052), (.063, .05), (.063, .012)], .054, 0, d, "black", 48), rod((0, .05, d), (0, .121, d), .0085, .0085, "steel", 20), box((0, .0855, Z - .034), (.03, .05, .036), "black", .003), box((0, .119, d + .035), (.012, .003, .03), "steel", .001)]
    o = join(m + rounds(.0855, Z - .016, .024, .04), "mag"); origin(o, (0, .0855, Z - .03))
    join([box((0, .05, Z + .0225), (.02, .03, .009), "black", .002), box((0, .041, Z + .03), (.0205, .003, .014), "black", .0008)] + [box((sx * .0074, .041, H - .0012), (.0056, .003, .0085), "black", .0006) for sx in (-1, 1)], "scope")
    empty("sight", (0, -.19, H)); empty("muzzle", (0, .42, Z)); empty("eject", (.0, .045, Z + .022)); empty("fore", (0, .088, Z - .19)); export("ppsh.glb")

def traced(k, x0, y0):
    """Turns points read off a side-on photo into (y, z) outlines: k metres to a pixel, with the gun's origin at x0, y0."""
    P = lambda x, y: ((x - x0) * k, (y0 - y) * k); return P, lambda *pts: [P(*q) for q in pts]

def prism(profile, y0, y1, mat, bevel=.0015):
    """extrudes an (x,z) section along the barrel"""
    o = plate(profile, y0, y1, mat, bevel); o.data.transform(Matrix.Rotation(math.radians(90), 4, "Z")); return o

def r870():
    """Remington 870: a plain barrel over a fat magazine tube, a slab of a receiver, a walnut stock and the ribbed pump."""
    reset(); Z = .05; K = .00077; P, T = traced(K, 445, 26 + Z / K); b = []
    r = plate(T((431, 29), (455, 20), (500, 13), (665, 12), (665, 83), (440, 79), (431, 62)), -.0155, .0155, "black", .0045); py = P(602, 0)[0]
    b.append(carve(r, [box((.02, py, Z - .0025), (.022, .068, .019), "black", 0), box((0, P(585, 0)[0], P(0, 83)[1]), (.019, .085, .02), "black", 0)], True))
    b += [box((.006, py + .01, Z - .0025), (.002, .09, .024), "black", 0), rod((-.0158, P(512, 0)[0], P(0, 60)[1]), (.0158, P(512, 0)[0], P(0, 60)[1]), .0026, .0026, "steel", 12), rod((-.0158, P(452, 0)[0], P(0, 60)[1]), (.0158, P(452, 0)[0], P(0, 60)[1]), .0026, .0026, "steel", 12)]
    # barrel, its ring round the tube, and a bead on a post
    y0, y1, ty, tz = P(664, 0)[0], P(1275, 0)[0], P(1012, 0)[0], P(0, 65)[1]; H = Z + .0235
    b += [lathe([(0, .0138), (.03, .0136), (.06, .0118), (y1 - y0 - .001, .0108), (y1 - y0, .0102), (y1 - y0, .0092), (y1 - y0 - .05, .0092)], y0, 0, Z, "black", 36), rod((0, y1 - .049, Z), (0, y1 - .05, Z), .0093, .0093, "rubber", 20), plate([(y1 - .03, Z + .008), (y1 - .008, Z + .008), (y1 - .011, H - .0025), (y1 - .018, H - .0025)], -.0016, .0016, "black", .0006)]
    bead = bmesh.new(); bmesh.ops.create_uvsphere(bead, u_segments=16, v_segments=12, radius=.0026, matrix=Matrix.Translation((0, y1 - .0145, H))); b.append(mk("p", bead, "brass"))
    b += [rod((0, y0, tz), (0, ty, tz), .0128, .0128, "steel", 28), lathe([(0, .0128), (.001, .0162), (.012, .0162), (.0155, .014), (.017, .0085), (.017, .002)], ty, 0, tz, "black", 32), plate([(ty - .013, tz), (ty - .001, tz), (ty - .001, Z), (ty - .013, Z)], -.0065, .0065, "black", .002), lathe([(0, .0128), (.001, .0152), (.011, .0152), (.012, .0128)], ty - .0125, 0, tz, "black", 28)]
    for i in range(16): a = i / 16 * math.tau; b.append(rod((math.cos(a) * .0162, ty + .002, tz + math.sin(a) * .0162), (math.cos(a) * .0162, ty + .011, tz + math.sin(a) * .0162), .0008, .0008, "black", 6, 0))
    b += [plate(T((436, 76), (556, 76), (550, 84), (520, 92), (506, 106), (488, 115), (458, 115), (442, 104), (437, 90)), -.0068, .0068, "black", .002, [T((450, 84), (506, 84), (500, 100), (486, 109), (460, 109), (448, 98))]), plate(T((468, 82), (478, 82), (473, 95), (478, 106), (471, 107), (466, 95)), -.0032, .0032, "steel", .001), rod((-.0085, P(447, 0)[0], P(0, 84)[1]), (.0085, P(447, 0)[0], P(0, 84)[1]), .0034, .0034, "steel", 14)]
    b += [plate(T((438, 25), (400, 36), (335, 59), (305, 60), (50, 84), (47, 222), (150, 183), (278, 132), (320, 142), (346, 148), (362, 135), (378, 111), (402, 90), (438, 78)), -.0205, .0205, "wood", .0125), plate(T((56, 82), (30, 84), (20, 98), (12, 236), (52, 220)), -.0197, .0197, "rubber", .007)]
    join(b, "body")
    # everything the pump drags with it: the wood, two bars into the receiver, and the bolt behind the port
    f0, f1, fb = P(781, 0)[0], P(1008, 0)[0], P(0, 92)[1]; w = prism([(-.0195, Z - .002), (-.0215, Z - .012), (-.0215, fb + .012), (-.013, fb), (.013, fb), (.0215, fb + .012), (.0215, Z - .012), (.0195, Z - .002)], f0, f1, "wood", .004)
    w = carve(w, [join([box((sx * .0225, f0 + .024 + i * (f1 - f0 - .05) / 17, fb + .022), (.0046, .0036, .034), "wood", 0) for i in range(18) for sx in (-1, 1)], "cut")])
    join([w] + [box((sx * .0137, (f0 + y0) / 2 - .012, tz + .011), (.0022, f0 - y0 + .04, .007), "steel", .0005) for sx in (-1, 1)] + [box((.0105, py, Z - .0025), (.004, .0665, .018), "steel", .001)], "bolt")
    # the shell in your hand while you load; the rest of the time it hides in the receiver
    y = P(585, 0)[0]; z = P(0, 58)[1]; o = join([lathe([(0, .0085), (0, .0113), (.0014, .0113), (.0016, .0103), (.017, .0103)], y - .032, 0, z, "brass", 24), lathe([(0, .0101), (.044, .0101), (.047, .0085), (.047, .001)], y - .015, 0, z, "hull", 24)], "mag"); origin(o, (0, y, z))
    empty("sight", (0, -.16, H)); empty("muzzle", (0, y1, Z)); empty("eject", (.022, py, Z)); empty("fore", (0, (f0 + f1) / 2, fb - .005)); empty("knob", (0, py, Z)); export("r870.glb")

def coach():
    """A side-by-side coach gun: two short barrels on a rib, a plain action with a top lever, a splinter forend and a walnut stock.
    The barrels and forend are one piece, `bolt`, that drops about the `hinge` pin when it breaks open. `mag` is the shell you load with."""
    reset(); Z = .05; K = .00077; P, T = traced(K, 445, 26 + Z / K); b = []; X = .0128; y0, y1, H = .034, .56, Z + .0225; hy, hz = .05, Z - .0262
    # the action: a block under the barrels' breech face with a water table in front, and a tang running back over the wrist
    act = plate([(-.1, Z + .016), (-.06, Z + .0235), (y0, Z + .0255), (y0, Z - .0165), (hy + .012, Z - .0165), (hy + .012, Z - .034), (-.01, Z - .038), (-.045, Z - .025), (-.1, Z - .004)], -.0185, .0185, "blued", .0035)
    b += [act, rod((-.0215, hy, hz), (.0215, hy, hz), .0045, .0045, "steel", 16), rod((-.0188, hy, hz), (.0188, hy, hz), .0055, .0055, "steel", 16)]
    for x in (-X, X): b.append(rod((x, y0 - .001, Z), (x, y0 + .0005, Z), .0098, .0098, "black", 20))
    b += [box((0, -.052, Z + .0255), (.008, .03, .0035), "steel", .001), rod((0, -.0385, Z + .0255), (0, -.0385, Z + .0285), .0045, .0045, "steel", 12), box((.0188, -.03, Z - .006), (.0015, .055, .02), "steel", .0008), box((-.0188, -.03, Z - .006), (.0015, .055, .02), "steel", .0008)]
    # two triggers inside one guard, the front one for the right barrel
    guard = [(.03, Z - .036), (.03, Z - .066), (.02, Z - .0725), (-.045, Z - .0725), (-.058, Z - .066), (-.058, Z - .036)]; inner = [(.0235, Z - .036), (.0235, Z - .063), (.017, Z - .0675), (-.042, Z - .0675), (-.052, Z - .063), (-.052, Z - .036)]
    b += [plate(guard, -.0045, .0045, "blued", .0012, [inner])] + [plate([(y, Z - .037), (y + .008, Z - .037), (y + .003, Z - .052), (y + .0065, Z - .0635), (y + .0015, Z - .0635), (y - .001, Z - .052)], -.0025, .0025, "steel", .0008) for y in (.004, -.022)]
    # the stock and its butt, cut the way the pump's is so a hand fits the same place
    b += [plate(T((438, 25), (400, 36), (335, 59), (305, 60), (50, 84), (47, 222), (150, 183), (278, 132), (320, 142), (346, 148), (362, 135), (378, 111), (402, 90), (438, 78)), -.0205, .0205, "wood", .0125), plate(T((56, 82), (30, 84), (20, 98), (12, 236), (52, 220)), -.0197, .0197, "rubber", .007)]
    join(b, "body")
    # everything that drops: the barrels, their rib and bead, the lump that hooks the pin, and the forend
    m = []
    for x in (-X, X): m.append(lathe([(0, .0128), (.04, .0128), (.3, .0125), (y1 - y0 - .012, .0121), (y1 - y0, .0116), (y1 - y0, .0094), (y1 - y0 - .06, .0094)], y0, x, Z, "blued", 36)); m.append(rod((x, y0 - .0008, Z), (x, y0, Z), .0098, .0098, "black", 20))
    m += [box((0, (y0 + y1) / 2, Z + .0116), (.0072, y1 - y0, .0042), "black", .0008), box((0, (y0 + y1) / 2, Z - .0116), (.0072, y1 - y0 - .06, .0042), "black", .0008)]
    bead = bmesh.new(); bmesh.ops.create_uvsphere(bead, u_segments=16, v_segments=12, radius=.0026, matrix=Matrix.Translation((0, y1 - .016, Z + .0178))); m.append(mk("p", bead, "brass"))
    m += [plate([(y0, Z - .0128), (hy + .014, Z - .0128), (hy + .014, hz - .01), (hy - .012, hz - .01), (y0, Z - .02)], -.0188, .0188, "blued", .0025), rod((-.0188, hy, hz), (.0188, hy, hz), .0058, .0058, "blued", 16)]
    f0, f1, fb = .16, .35, Z - .0508; w = prism([(-.0195, Z - .002), (-.0215, Z - .012), (-.0215, fb + .012), (-.013, fb), (.013, fb), (.0215, fb + .012), (.0215, Z - .012), (.0195, Z - .002)], f0, f1, "wood", .004)
    m += [w, box((0, f0 - .008, Z - .0385), (.036, .016, .016), "blued", .002), box((0, f1 + .002, fb + .0005), (.032, .006, .0025), "blued", .0008), box((0, f1 - .02, fb + .0005), (.02, .008, .0025), "blued", .0008)]
    join(m, "bolt")
    # the shell in your hand while you load, and nowhere else
    y = y0 - .012; o = join([lathe([(0, .0085), (0, .0113), (.0014, .0113), (.0016, .0103), (.017, .0103)], y - .032, 0, Z, "brass", 24), lathe([(0, .0101), (.044, .0101), (.047, .0085), (.047, .001)], y - .015, 0, Z, "hull", 24)], "mag"); origin(o, (0, y, Z))
    empty("sight", (0, -.16, H)); empty("muzzle", (0, y1, Z)); empty("eject", (0, y0 + .02, Z + .03)); empty("fore", (0, (f0 + f1) / 2, fb - .005)); empty("knob", (0, y0, Z)); empty("hinge", (0, hy, hz)); export("coach.glb")

def deagle():
    """Desert Eagle: a slab-sided slide, a barrel you can see along the top, and a grip as fat as the rounds."""
    reset(); K = .000256; P, T = traced(K, 373, 344); b = []; g = P(0, 165)[1]
    zs = lambda *q: [(x, P(0, y)[1]) for x, y in q]; mirror = lambda half: half + [(-x, z) for x, z in half[::-1]]
    b += [plate(T((52, 246), (62, 231), (150, 222), (172, 212), (1108, 199), (1160, 199), (1196, 206), (1190, 268), (1165, 272), (760, 276), (705, 288), (690, 300), (600, 262), (520, 262), (478, 285), (452, 330), (446, 372), (462, 398), (440, 470), (418, 610), (430, 668), (425, 676), (95, 652), (83, 640), (83, 622), (120, 520), (215, 345), (227, 322), (205, 302), (150, 299), (70, 300)), -.0145, .0145, "nickel", .0035)]
    b += [plate(T((700, 262), (694, 302), (678, 326), (677, 400), (664, 411), (560, 404), (500, 394), (456, 392), (444, 330), (470, 276), (520, 256), (620, 256)), -.0068, .0068, "nickel", .0022, [T((548, 269), (606, 269), (640, 286), (652, 312), (652, 364), (546, 367), (506, 352), (478, 322), (486, 292), (512, 274))]), plate(T((500, 262), (545, 264), (518, 290), (516, 320), (532, 348), (548, 362), (536, 365), (512, 346), (498, 318), (497, 285)), -.0036, .0036, "nickel", .0012)]
    # barrel: a rib along the top, scooped sides and a square block at the muzzle
    m0, m1, mb = P(540, 0)[0], P(1212, 0)[0], P(1106, 0)[0]; side = zs((.0128, 205), (.0128, 152), (.0088, 128), (.0066, 112), (.0066, 91))
    b += [prism(mirror(side), m0, m1 - .01, "nickel", .0008), plate(T((1106, 138), (1112, 92), (1203, 91), (1216, 128), (1207, 196), (1106, 200)), -.0062, .0062, "nickel", .0015)]
    b += [prism(mirror(zs((.0165, 201), (.0165, 150), (.0125, 130), (.0066, 112), (.0066, 91))), mb, m1 - .001, "nickel", .0016), rod((0, m1 - .004, g), (0, m1 + .0006, g), .0092, .0092, "nickel", 28), rod((0, m1 - .003, g), (0, m1 + .0011, g), .0066, .0066, "rubber", 24)]
    for i in range(9): y = P(700 + i * 48, 0)[0]; b.append(box((0, y, P(0, 88.5)[1]), (.0132, .0068, .0022), "nickel", .0005))
    b += [plate(T((1128, 88), (1176, 88), (1172, 77), (1160, 74)), -.0016, .0016, "black", .0005)]
    # grip: one wrap of rubber with a badge, pins and the magazine catch
    b += [plate(T((282, 219), (326, 221), (332, 252), (447, 256), (447, 300), (420, 332), (421, 362), (428, 384), (362, 614), (320, 594), (270, 580), (215, 576), (165, 583), (120, 600), (83, 626), (102, 535), (216, 345), (240, 300)), -.0182, .0182, "rubber", .0065)]
    for sx in (-1, 1):
        d = lambda x, y, r, a, c, mat="nickel", seg=20: rod((sx * a, *P(x, y)), (sx * c, *P(x, y)), r, r, mat, seg, .0004)
        b += [d(287, 412, .0112, .0175, .0187, "black", 28), d(287, 412, .0092, .0175, .0191, "rubber", 28), d(466, 343, .0042, .0135, .0158), d(466, 343, .0026, .015, .0163, "black"), d(660, 252, .0034, .0135, .0156, "black"), d(513, 241, .002, .0135, .015, "black"), box((sx * .015, *P(640, 216)), (.0024, .021, .0052), "nickel", .001), box((sx * .015, *P(1168, 210)), (.0014, .006, .005), "black", .001)]
    join(b, "body")
    # slide: the block at the back, thin arms along the barrel, slanted grooves, sights and the safety on both sides
    s = plate(T((170, 214), (206, 146), (250, 82), (270, 73), (549, 73), (552, 118), (566, 142), (588, 150), (1100, 136), (1104, 197), (700, 206)), -.0168, .0168, "nickel", .0022)
    s = carve(s, [prism(mirror(zs((.0131, 215), (.0131, 150), (.0131, 60))), P(556, 0)[0], P(1140, 0)[0], "nickel", 0)], True)
    p = [s] + [plate(T((x, 201), (x + 7, 201), (x + 35, 98), (x + 28, 98)), sx * .0166 - .0004, sx * .0166 + .0004, "black", 0) for x in range(236, 512, 25) for sx in (-1, 1)]
    for sx in (-1, 1): p += [rod((sx * .016, *P(277, 117)), (sx * .0196, *P(277, 117)), .0076, .0072, "nickel", 24, .0006), rod((sx * .0194, *P(277, 117)), (sx * .0199, *P(277, 117)), .0042, .0042, "black", 20, 0), plate(T((282, 98), (352, 80), (374, 92), (366, 118), (326, 152), (300, 142)), sx * .0182 - .0016, sx * .0182 + .0016, "nickel", .001)]
    p += [box((0, *P(290, 70)), (.027, .011, .0036), "black", .0008)] + [box((sx * .0056, *P(290, 63.5)), (.0066, .008, .0034), "black", .0006) for sx in (-1, 1)]
    join(p + [plate(T((144, 140), (156, 130), (196, 136), (206, 150), (192, 210), (172, 210), (152, 172)), -.004, .004, "nickel", .001)], "bolt"); empty("knob", (0, *P(300, 120)))
    y, z = P(300, 640); o = join([plate(T((150, 658), (400, 662), (438, 682), (437, 708), (410, 722), (176, 722), (150, 692)), -.0132, .0132, "black", .002), plate(T((130, 668), (395, 668), (470, 330), (310, 330)), -.0115, .0115, "steel", .002)] + rounds(*P(392, 326), .03, .038), "mag"); origin(o, (0, y, z))
    empty("sight", (0, P(290, 0)[0], P(0, 62)[1])); empty("muzzle", (0, m1, g)); empty("eject", (.012, *P(500, 90))); empty("fore", (-.01, P(330, 0)[0], P(0, 470)[1])); export("deagle.glb")

def curve(pts, n=8):
    """A smooth line through every point."""
    q = [pts[0], *pts, pts[-1]]; out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        for i in range(n): t = i / n; out.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in range(len(b))))
    return out + [pts[-1]]

def strap(pts, w, mat, bevel=.001, n=8):
    """A bent flat bar. pts: (y, z, thickness)"""
    c = curve(pts, n); a, b = [], []
    for i, (y, z, t) in enumerate(c):
        p, q = c[max(0, i - 1)], c[min(len(c) - 1, i + 1)]; d = Vector((q[0] - p[0], q[1] - p[1])).normalized() * (t / 2); a.append((y - d.y, z + d.x)); b.append((y + d.y, z - d.x))
    return plate(a + b[::-1], -w / 2, w / 2, mat, bevel)

def loft(rings, mat, seg=28, square=.8, name="p"):
    """Carved wood: (y, middle, half height, half width) from one end to the other. `square` is 1 for an oval, less for flatter sides."""
    bm = bmesh.new(); vs = []; f = lambda v: math.copysign(abs(v) ** square, v)
    for y, z, hz, hx in curve(rings, 5): vs.append([bm.verts.new((f(math.cos(i / seg * math.tau)) * hx, y, z + f(math.sin(i / seg * math.tau)) * hz)) for i in range(seg)])
    for a, b in zip(vs, vs[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bm.faces.new(vs[0]); bm.faces.new(vs[-1]); return mk(name, bm, mat, .0008, 2, angle=50)

def band(outline, y0, y1, t, mat):
    """Tape or paper round something: a hollow strip `t` thick. outline: (x, z) in order, all the way round"""
    n = len(outline); out = []
    for i in range(n): a, b = Vector(outline[i - 1]), Vector(outline[(i + 1) % n]); d = (b - a).normalized(); out.append((outline[i][0] + d.y * t, outline[i][1] - d.x * t))
    bm = bmesh.new(); vs = [[bm.verts.new((x, y, z)) for x, z in pts] for pts, y in ((out, y0), (out, y1), (outline, y1), (outline, y0))]
    for a, b in zip(vs, vs[1:] + vs[:1]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    return mk("p", bm, mat, t * .3, 1)

def circle(r, z, n=40): return [(math.cos(i / n * math.tau) * r, z + math.sin(i / n * math.tau) * r) for i in range(n)]

def octagon(pts, y, z, mat):
    """A lathe with eight sides, one of them flat on top."""
    o = lathe([(a, r / math.cos(math.pi / 8)) for a, r in pts], 0, 0, 0, mat, 8); o.data.transform(Matrix.Translation((0, y, z)) @ Matrix.Rotation(math.pi / 8, 4, "Y")); return o

def sharps():
    """Sharps 1874: heavy octagon barrel, a tall box of a receiver with the hammer outside on the right, a trigger guard that is also the lever, and a brass telescope as long as the barrel."""
    reset(); Z = .05; b = []; tube = lambda y, z, r: rod((-.05, y, z), (.05, y, z), r, r, "steel", 40, 0)
    b += [octagon([(0, .0168), (.012, .0168), (.018, .0158), (.755, .0128), (.755, .0072)], .104, Z, "black"), rod((0, .846, Z), (0, .8593, Z), .0072, .0072, "rubber", 16), rod((0, .1, Z), (0, .1036, Z), .0085, .0085, "rubber", 20)]
    # the receiver, open from top to bottom where the block slides, with a scoop behind it to lay the round in
    r = carve(plate([(.105, Z + .0185), (.054, Z + .0185), (.046, Z + .012), (.028, Z + .003), (-.018, Z - .017), (-.075, Z - .042), (-.075, Z - .052), (-.02, Z - .052), (.045, Z - .05), (.098, Z - .05), (.105, Z - .043)], -.0195, .0195, "steel", .0022), [box((0, .0775, Z), (.0235, .029, .16), "steel", 0), rod((0, .1, Z + .0015), (0, -.045, Z + .0135), .0105, .0125, "steel", 24, 0)]); b.append(r)
    b += [box((sx * .0197, .0985, Z - .0125), (.0022, .012, .06), "steel", .0008) for sx in (-1, 1)] + [rod((-.0212, .062, Z - .035), (-.019, .062, Z - .035), .0034, .0034, "steel", 14)]
    # lock plate, tapering back into the wrist
    b += [plate(curve([(.052, Z - .004), (.05, Z - .043), (.02, Z - .047), (-.03, Z - .061), (-.082, Z - .074), (-.093, Z - .067), (-.086, Z - .057), (-.03, Z - .031), (.02, Z - .006), (.052, Z - .004)], 5)[:-1], .0185, .0222, "steel", .0009)] + [rod((.021, y, Z + z), (.0232, y, Z + z), .003, .003, "steel", 12) for y, z in ((-.074, -.064), (-.012, -.043))]
    stock = loft([(.012, Z - .032, .0165, .0175), (-.03, Z - .0445, .0185, .0172), (-.078, Z - .06, .018, .0165), (-.108, Z - .066, .0215, .0172), (-.135, Z - .069, .031, .0185), (-.2, Z - .083, .0415, .0205), (-.29, Z - .1, .0555, .0215), (-.385, Z - .118, .071, .0215)], "wood"); heel = tube(-.545, Z - .122, .1822)
    b += [carve(stock, [heel]), plate(arc((-.545, Z - .122), .1862, 23.5, -23, 18) + arc((-.545, Z - .122), .181, -23.5, 24, 18), -.0208, .0208, "steel", .0012), box((0, -.352, Z - .0445), (.013, .034, .0035), "steel", .0012), strap([(-.06, Z - .0372, .004), (-.08, Z - .0428, .004), (-.104, Z - .0445, .003), (-.112, Z - .0442, .0014)], .0125, "steel", .0006)]
    b += [loft([(.106, Z - .015, .0195, .0205), (.13, Z - .0155, .018, .0198), (.24, Z - .0145, .0165, .0188), (.352, Z - .013, .015, .0178)], "wood", square=.72), loft([(.352, Z - .013, .0151, .0179), (.366, Z - .013, .0151, .0179), (.38, Z - .0095, .0115, .0168), (.385, Z - .007, .0085, .0158)], "brass", square=.72)]
    for y in (.165, .3): b.append(rod((0, y, Z - .032), (0, y, Z - .0285), .0045, .0045, "brass", 16))
    # two triggers, the front one set by the back
    b += [strap([(y, Z - .046, .005), (y - .001, Z - .062, .0045), (y + .005, Z - .074, .003), (y + .012, Z - .079, .002)], .0055, "steel", .0007, 5) for y in (.003, -.021)] + [box((0, -.012, Z - .0525), (.013, .085, .003), "steel", .0008)]
    b += [box((0, .826, Z + .0145), (.0085, .016, .004), "black", .001), plate([(.818, Z + .015), (.834, Z + .015), (.831, Z + .0225), (.822, Z + .024)], -.0009, .0009, "brass", .0004)]
    join(b, "body")
    lv = join([strap([(.094, Z - .046, .0135), (.075, Z - .056, .009), (.052, Z - .078, .0055), (.028, Z - .099, .0048), (.0, Z - .1055, .0048), (-.026, Z - .0975, .0048), (-.037, Z - .083, .0046), (-.044, Z - .0775, .0046), (-.053, Z - .0795, .0042), (-.058, Z - .086, .005)], .0125, "steel", .0016), rod((-.0125, .094, Z - .044), (.0125, .094, Z - .044), .0075, .0075, "steel", 20)], "lever"); origin(lv, (0, .094, Z - .044))
    bl = join([carve(box((0, .0775, Z - .0135), (.0228, .0282, .061), "steel", .001), [rod((0, .1, Z + .019), (0, .05, Z + .021), .0075, .009, "steel", 20, 0)]), rod((0, .0637, Z + .0025), (0, .0622, Z + .0025), .0032, .0032, "black", 12)], "block"); origin(bl, (0, .0775, Z - .0135))
    # the hammer: round at the pivot, a nose that reaches over the block, a tall spur to thumb back
    hy, hz = .033, Z - .0215; hm = [rod((.0222, hy, hz), (.0305, hy, hz), .0118, .0112, "steel", 28, .0012), rod((.03, hy, hz), (.0322, hy, hz), .0046, .0046, "black", 14, .0004)]
    s = strap([(hy - .002, hz, .017), (hy - .001, hz + .016, .0145), (hy + .006, hz + .03, .0135), (hy + .005, hz + .043, .0105), (hy - .004, hz + .053, .0062), (hy - .011, hz + .063, .0042), (hy - .02, hz + .069, .003)], .0092, "steel", .0016); s.data.transform(Matrix.Translation((.0268, 0, 0))); n = strap([(hy + .004, hz + .037, .015), (hy + .018, hz + .043, .012), (hy + .031, hz + .0385, .008)], .0092, "steel", .0016); n.data.transform(Matrix.Translation((.0268, 0, 0)))
    hm += [s, n, box((.0205, hy + .028, hz + .039), (.0135, .0075, .009), "steel", .0016)] + [box((.0268, hy - .0125 - i * .0028, hz + .0655 + i * .0018), (.0112, .0012, .0022), "steel", .0004) for i in range(3)]; o = join(hm, "hammer"); origin(o, (0, hy, hz))
    r = .0071; o = join([rod((0, 0, 0), (0, .002, 0), r * 1.16, r * 1.16, "brass", 20, .0003), rod((0, .002, 0), (0, .058, 0), r, r * .95, "brass", 20, .0003), lathe([(0, r * .9), (.008, r * .88), (.015, r * .7), (.0185, r * .35)], .058, 0, 0, "black", 20)], "round"); o.location = (0, .108, Z)
    # the telescope: a brass tube no thicker than a thumb, held at both ends by steel mounts
    y, sz, L, t = -.098, Z + .053, .745, .0094
    p = [lathe([(0, .0098), (0, .0126), (.004, .0134), (.03, .0134), (.034, .0122), (.05, .0108), (.054, t), (L - .05, t), (L - .046, t * 1.1), (L - .003, t * 1.1), (L, t * 1.02), (L, t * .84)], y, 0, sz, "brass", 32), lathe([(-.0008, .0104), (.002, .0104)], y, 0, sz, "glass"), lathe([(L - .003, t * .86), (L + .0006, t * .86)], y, 0, sz, "glass")]
    p += [lathe([(0, t), (.0012, t * 1.13), (.006, t * 1.13), (.0072, t)], y + q, 0, sz, "brass", 32) for q in (.16, .4, .52)]
    for ry, h in ((.126, 1), (.6, 1)):
        p += [ring(ry, sz, .0148, t + .0002, .011, "steel", 28), plate([(ry - .013, Z + .0115), (ry + .013, Z + .0115), (ry + .0115, Z + .021), (ry + .0055, sz - .011), (ry - .0055, sz - .011), (ry - .0115, Z + .021)], -.0062, .0062, "steel", .0012), box((0, ry, Z + .0155), (.0215, .028, .0055), "steel", .001)]
        p += [rod((sx * .012, ry, sz), (sx * .0215, ry, sz), .0034, .0034, "brass", 14) for sx in (-1, 1)] + [rod((0, ry, sz + .012), (0, ry, sz + .0215), .0034, .0034, "brass", 14), rod((0, ry, sz + .0195), (0, ry, sz + .0245), .0058, .0058, "brass", 18)]
    join(p, "scope"); empty("sight", (0, y - .004, sz)); empty("muzzle", (0, .861, Z)); empty("eject", (.0, .07, Z + .02)); empty("fore", (0, .25, Z - .037)); empty("knob", (0, -.05, Z - .085)); empty("breech", (0, .108, Z)); export("sharps.glb")

def bfg50():
    """Serbu BFG-50: one fat tube from butt to handguard with the bolt running inside it, a loading port cut in its right side, a rail stood up on a riser, a heavy barrel and a brake with four gills."""
    reset(); Z = .05; b = []; oval = lambda y, z, a, c, lean=0, n=20: [(y + math.cos(i / n * math.tau) * a + math.sin(i / n * math.tau) * lean, z + math.sin(i / n * math.tau) * c) for i in range(n)]
    def about(o, a): o.data.transform(Matrix.Translation((0, 0, Z)) @ Matrix.Rotation(a, 4, "Y") @ Matrix.Translation((0, 0, -Z))); return o
    spoke = lambda y, deg, r: about(rod((0, y, Z), (.05, y, Z), r, r, "steel", 16, 0), math.radians(deg))
    # the tube: bored out for the bolt, a port to drop the round in at, and the crooked slot the handle turns up and runs back in
    port = box((.021, .0275, Z + .0105), (.036, .143, .031), "steel", .004); run = about(box((.026, -.1465, Z), (.032, .145, .0125), "steel", 0), math.radians(-30))
    b.append(carve(lathe([(0, .0205), (.002, .0215), (.472, .0215), (.475, .0205)], -.375, 0, Z, "paint", 48), [rod((0, -.37, Z), (0, .15, Z), .0162, .0162, "steel", 32, 0), port, *[spoke(-.076, d, .0066) for d in (36, 24, 12, 0, -12, -24)], run], True))
    b += [lathe([(0, .0235), (.002, .0248), (.03, .0248), (.032, .0262), (.034, .0262)], .098, 0, Z, "paint", 48), rod((0, .1, Z), (0, .1004, Z), .0162, .0162, "steel", 32, 0), rod((0, .0985, Z), (0, .0998, Z), .0112, .0112, "rubber", 24, 0)]
    # handguard, with a barrel you can see through the holes
    guard = carve(lathe([(0, .0262), (.336, .0262), (.34, .025)], .132, 0, Z, "paint", 48), [rod((0, .24, Z), (0, .5, Z), .0222, .0222, "steel", 40, 0)] + [about(plate(oval(.283 + i * .034 + (k % 2) * .017, Z, .0125, .0078), -.05, .05, "steel", 0), k * math.pi / 3) for k in range(3) for i in range(5 if k != 1 else 4)], True)
    b += [guard, lathe([(0, .0165), (.25, .0165), (.262, .0158), (.71, .0148)], .235, 0, Z, "black", 36), lathe([(0, .0262), (.004, .0268), (.014, .0268), (.018, .0225), (.018, .0158)], .458, 0, Z, "black", 40)]
    # the brake: four gills raked back on each side, cut right through
    b += [lathe([(0, .0158), (.003, .0182), (.012, .0182), (.014, .0165)], .932, 0, Z, "steel", 32), carve(lathe([(0, .0165), (.006, .0212), (.096, .0218), (.102, .0205)], .945, 0, Z, "black", 40), [rod((0, .94, Z), (0, 1.06, Z), .0075, .0075, "steel", 20, 0)] + [plate(oval(.967 + i * .0205, Z, .0062, .0148, .006), -.05, .05, "steel", 0) for i in range(4)])]
    # rail on a riser with holes through it
    b += [plate([(.098, Z + .018), (.236, Z + .018), (.236, Z + .044), (.072, Z + .044), (.072, Z + .0375)], -.0088, .0088, "black", .0016, [oval(.119 + i * .0245, Z + .0345, .0062, .0062) for i in range(5)])] + rail(.052, .24, Z + .0465)
    # trigger housing hung under the tube
    b += [plate([(-.083, Z - .015), (.105, Z - .015), (.1, Z - .028), (.076, Z - .05), (-.052, Z - .05)], -.0165, .0165, "paint", .0035)] + [rod((-.0174, y, Z - .036), (.0174, y, Z - .036), .0036, .0036, "steel", 14) for y in (-.036, .02, .066)] + trigger(Z - .049) + [grip(-.047, Z - .045, .032, .108, .03)]
    # skeleton stock and a slab of rubber behind it
    b += [plate([(-.215, Z - .017), (-.375, Z - .017), (-.375, Z - .118), (-.352, Z - .118), (-.318, Z - .1), (-.27, Z - .1), (-.205, Z - .036)], -.0085, .0085, "paint", .003, [[(-.236, Z - .034), (-.345, Z - .034), (-.352, Z - .087), (-.277, Z - .087)]])]
    b += [box((0, -.38, Z - .045), (.04, .013, .155), "black", .004), plate([(-.386, Z + .036), (-.408, Z + .031), (-.414, Z - .045), (-.408, Z - .124), (-.386, Z - .128)], -.0225, .0225, "rubber", .008), box((0, -.29, Z + .0225), (.03, .115, .012), "rubber", .005)]
    # bipod, folded forward under the barrel
    b += [box((0, .44, Z - .032), (.024, .034, .016), "black", .003), rod((-.02, .446, Z - .044), (.02, .446, Z - .044), .008, .008, "steel", 18)]
    for sx in (-1, 1): b += [rod((sx * .017, .444, Z - .046), (sx * .025, .625, Z - .041), .0068, .0062, "black", 14), rod((sx * .0246, .61, Z - .0412), (sx * .0268, .69, Z - .039), .0046, .0046, "steel", 12), box((sx * .027, .693, Z - .0395), (.018, .008, .026), "black", .003)]
    join(b, "body")
    # the bolt: two lugs in front, flutes to see it move by, and a handle that hangs down on the right
    hy, d = -.076, math.radians(30); out = lambda r, y=hy: (math.cos(d) * r, y, Z - math.sin(d) * r); k = (.049, hy - .012, Z - .041)
    p = [lathe([(0, .012), (.002, .0152), (.172, .0152), (.174, .0125), (.183, .0125), (.185, .0112)], hy - .026, 0, Z, "steel", 32), rod((0, hy + .1585, Z), (0, hy + .1605, Z), .0104, .0104, "rubber", 20, 0), box((0, hy + .151, Z), (.0295, .012, .009), "steel", .0012), rod(out(.008), out(.036), .0058, .0054, "steel", 16), rod(out(.034), k, .0054, .006, "steel", 16), lathe([(-.013, .004), (-.011, .0074), (-.003, .0096), (.006, .0093), (.0115, .006), (.013, .003)], 0, 0, 0, "black", 20)]
    p[-1].data.transform(Matrix.Translation(k) @ (Vector(k) - Vector(out(.036))).to_track_quat("Y", "Z").to_matrix().to_4x4())
    p += [rod((math.cos(a) * .0146, hy + .03, Z + math.sin(a) * .0146), (math.cos(a) * .0146, hy + .145, Z + math.sin(a) * .0146), .0019, .0019, "black", 8, .0003) for a in (.1, .6, 1.1, 1.6, 2.6, 3.6)]
    join(p, "bolt"); empty("knob", k)
    r = .0102; o = join([lathe([(0, r * .9), (.001, r), (.003, r), (.0035, r * .86), (.006, r * .86), (.0075, r), (.076, r * .93), (.084, r * .71), (.099, r * .7)], 0, 0, 0, "brass", 24), lathe([(0, .0064), (.012, .0063), (.026, .0046), (.036, .0021), (.039, .0006)], .099, 0, 0, "copper", 20), rod((0, -.0003, 0), (0, .001, 0), .0038, .0038, "steel", 14, 0)], "round"); o.location = (0, .1, Z)
    scope(-.082, Z + .0885, .42, .0178, .0295, turret=.0155)
    empty("muzzle", (0, 1.047, Z)); empty("eject", (.028, .03, Z + .012)); empty("fore", (0, .325, Z - .05)); export("bfg50.glb")

def bb():
    """A lever-action BB rifle: a fat tin barrel with a tiny hole in it, a slab of walnut, one casting for the lever and trigger guard, and a leather thong on a saddle ring."""
    reset(); Z = .05; K = .000582; P, T = traced(K, 655, 92 + Z / K); b = []; ball = lambda c, r, mat, n=12: (lambda bm: (bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n * 2 // 3, radius=r, matrix=Matrix.Translation(c)), mk("p", bm, mat))[1])(bmesh.new())
    y0, y1 = P(1128, 0)[0], P(1575, 0)[0]
    # the receiver is one sheet folded round the barrel: round on top, flat down the sides
    b += [lathe([(0, .0085), (.002, .0112), (y0 - P(606, 0)[0], .0112), (y0 - P(606, 0)[0] + .002, .0098)], P(606, 0)[0], 0, Z, "blued", 40), plate(curve(T((606, 90), (596, 100), (572, 124), (566, 138), (572, 152), (586, 160), (604, 160), (640, 150), (690, 141), (760, 135), (822, 130)), 5) + T((822, 92)), -.0118, .0118, "blued", .0022)]
    b += [lathe([(0, .0103), (.012, .0103), (.014, .0096), (y1 - y0 - .022, .0096), (y1 - y0 - .021, .0101), (y1 - y0 - .001, .0101), (y1 - y0, .0096), (y1 - y0, .0082), (y1 - y0 - .004, .0078)], y0, 0, Z, "blued", 40), lathe([(0, .008), (.0012, .0074), (.0012, .0034), (.0022, .003), (.0022, .0021), (-.002, .0021)], y1 - .0042, 0, Z, "blued", 28), rod((0, y1 - .0034, Z), (0, y1 - .003, Z), .0021, .0021, "rubber", 12, 0)]
    tz = P(0, 118)[1]; ty = P(1527, 0)[0]; b += [lathe([(0, .0036), (ty - y0 - .001, .0036), (ty - y0, .0028)], y0, 0, tz, "blued", 20), box((0, ty - .014, (tz + Z) / 2 - .002), (.0035, .008, .009), "blued", .0008)]
    # the little door the BBs go in by
    d = P(1470, 0)[0]; b += [box((-.0091, d, Z + .001), (.0016, .021, .0112), "blued", .0006), box((-.0099, d, Z + .001), (.0008, .015, .0014), "blued", .0003), rod((-.0088, d - .004, Z + .0088), (-.0088, d + .004, Z + .0088), .0014, .0014, "blued", 10)]
    b += [rod((sx * .0112, *P(*q)), (sx * .0136, *P(*q)), .0037, .0034, "steel", 6, .0005) for q in ((656, 109), (585, 137)) for sx in (-1, 1)] + [rod((0, P(622, 0)[0], Z + .0105), (0, P(622, 0)[0], Z + .0128), .0028, .0024, "steel", 14)]
    # stock and fore-end
    st = plate(curve(T((598, 84), (560, 100), (515, 126), (470, 147), (440, 149), (405, 146), (370, 151), (325, 167), (200, 190), (60, 202)), 4) + T((38, 203), (29, 212), (30, 280), (35, 360), (44, 372), (60, 371)) + T((200, 330), (330, 292), (424, 262), (441, 275)) + curve(T((441, 275), (470, 244), (515, 207), (560, 184), (600, 168)), 4)[1:] + T((604, 158), (610, 92)), -.0158, .0158, "wood", .0085); b.append(st)
    b += [plate(T((40, 205), (31, 212), (32, 280), (37, 360), (44, 369), (39, 372), (30, 364), (25, 280), (24, 210), (32, 201)), -.0145, .0145, "blued", .0012)]
    f0, f1, fz = P(822, 0)[0], P(1130, 0)[0], P(0, 119)[1]; b += [loft([(f0, fz, .0152, .0176), (f0 + .03, fz - .0004, .0158, .0186), ((f0 + f1) / 2, fz - .0002, .0156, .0186), (f1 - .012, fz + .0004, .0148, .0178), (f1, fz + .001, .0136, .0164)], "wood", square=.66)]
    # one band holds the wood on
    by = P(1098, 0)[0]; hoop = [(math.sin(a) * .0112, Z + math.cos(a) * .0112) for a in [math.radians(-75 + 150 * i / 14) for i in range(15)]] + [(.0186, fz + .008), (.0192, fz), (.0186, fz - .0095), (.0135, fz - .0158), (-.0135, fz - .0158), (-.0186, fz - .0095), (-.0192, fz), (-.0186, fz + .008)]; mid = (Z + fz) / 2
    b.append(prism([(x * 1.045, mid + (z - mid) * 1.045) for x, z in hoop], by - .0055, by + .0055, "copper", .0008)); b.append(rod((0, P(980, 0)[0], fz - .0148), (0, P(980, 0)[0], fz - .0172), .0036, .0032, "steel", 14))
    # sights: a notch on a spring leaf you slide up a ramp, and a blade
    r, H = P(865, 0)[0], Z + .0212; b += [strap([(P(968, 0)[0], Z + .0112, .0016), (P(930, 0)[0], Z + .0124, .0014), (P(890, 0)[0], Z + .0148, .0013), (r - .002, Z + .0166, .0013)], .0105, "blued", .0004), box((0, r + .014, Z + .0132), (.0045, .024, .004), "blued", .0006)]
    b.append(carve(box((0, r - .002, Z + .0182), (.0185, .0022, .0064), "blued", .0006), [box((0, r - .002, H + .0004), (.0036, .02, .0052), "blued", 0)]))
    b += [plate([(y1 - .035, Z + .0085), (y1 - .002, Z + .0085), (y1 - .002, Z + .0118), (y1 - .033, Z + .0112)], -.0042, .0042, "blued", .0008), plate([(y1 - .029, Z + .0105), (y1 - .004, Z + .0105), (y1 - .0065, H), (y1 - .0095, H)], -.0011, .0011, "blued", .0003)]
    b.append(plate(T((714, 128), (820, 128)) + curve(T((820, 134), (790, 150), (745, 183), (728, 195)), 5) + T((722, 190), (714, 160)), -.0056, .0056, "blued", .0021))
    b += [plate(T((650, 146), (672, 144), (668, 162), (671, 174), (678, 183), (672, 184), (662, 174), (656, 160)), -.0029, .0029, "blued", .0009)]
    ry, rz = P(634, 0)[0], P(0, 121)[1]; b += [rod((-.0115, ry, rz), (-.0165, ry, rz), .0026, .0022, "steel", 14), ball((-.0168, ry, rz), .0034, "steel")]; o = ring(ry, rz, .0118, .0096, .0024, "steel", 28); o.data.transform(Matrix.Translation((-.0172, ry, rz - .0098)) @ Matrix.Rotation(math.radians(90), 4, "Z") @ Matrix.Translation((0, -ry, -rz))); b.append(o)
    join(b, "body")
    # lever and trigger guard swing as one piece on the front screw
    pv = P(722, 0)[0], P(0, 146)[1]
    guard = curve(T((710, 150), (703, 171), (688, 189), (666, 198), (645, 192), (636, 178), (637, 160)), 4) + T((640, 128), (706, 128)); loop = curve(T((606, 206), (560, 233), (520, 260), (497, 276), (484, 274), (478, 262), (492, 243), (530, 214), (575, 189), (604, 183), (606, 206)), 4)[:-1]
    edge = [(pv[0] + math.cos(a) * .0075, pv[1] + math.sin(a) * .0075) for a in [math.radians(100 - 20 * i) for i in range(6)]] + curve(T((738, 188), (705, 206), (668, 217), (632, 216), (604, 229), (560, 252), (520, 277), (494, 291), (474, 286), (464, 266), (476, 240), (520, 205), (568, 178), (604, 167)), 4) + T((628, 172), (630, 146), (700, 137)); lv = plate(edge, -.0052, .0052, "blued", .0021, [guard, loop])
    o = join([lv] + [rod((sx * .0045, *pv), (sx * .0078, *pv), .0044, .004, "steel", 6, .0005) for sx in (-1, 1)], "lever"); origin(o, (0, *pv))
    # the thong hangs from its knot, so it can swing
    ky, kz = ry, rz - .021; lace = lambda pts, r=.0016: [rod(p, q, r, r, "leather", 8, 0) for p, q in zip(curve(pts, 5), curve(pts, 5)[1:])]
    q = [ball((-.0172, ky, kz), .0044, "leather"), ball((-.0172, ky + .0015, kz - .0055), .0034, "leather")] + lace([(-.0172, ky, kz), (-.0195, ky + .004, kz - .03), (-.0185, ky + .011, kz - .07), (-.02, ky + .013, kz - .1)]) + lace([(-.0172, ky, kz), (-.0168, ky - .006, kz - .03), (-.019, ky - .0075, kz - .062), (-.0172, ky - .014, kz - .088)])
    for i in range(3): a, c = i / 3 * math.tau, .0042; q += lace([(-.0172 + math.cos(a) * c, ky + math.sin(a) * c, kz + .0015), (-.0172 + math.cos(a + 1) * .003, ky + math.sin(a + 1) * .003, kz + .006), (-.0172, ky, kz + .0095)], .0014)
    o = join(q, "thong"); origin(o, (-.0172, ky, kz + .009))
    # for topping up: a cardboard tube of BBs with a tin cap, lying along the barrel, and the stream that runs out of it
    o = join([lathe([(0, .012), (0, .0152), (.0012, .0156), (.114, .0156), (.115, .0145)], -.085, 0, 0, "hull", 28), lathe([(0, .0158), (.004, .0158), (.0045, .0163), (.0105, .0163), (.012, .0135), (.0125, .006), (.024, .0042), (.024, .003)], .029, 0, 0, "steel", 28), lathe([(0, .0157), (0, .0159), (.02, .0159), (.02, .0157)], -.0, 0, 0, "brass", 28)], "tube"); origin(o, (0, 0, 0))
    o = join([ball(((i * 7 % 5 - 2) * .00055, (i * 3 % 5 - 2) * .00055, -.004 * i), .0019, "copper", 8) for i in range(12)], "stream"); origin(o, (0, 0, 0))
    empty("sight", (0, -.2, H - .0006)); empty("muzzle", (0, y1, Z)); empty("eject", (0, y1, Z)); empty("fore", (0, P(985, 0)[0], fz - .008)); empty("knob", (0, *P(520, 240))); empty("port", (-.0105, d, Z + .003)); export("bb.glb")

def musket():
    """Brown Bess, the Short Land Pattern: walnut nearly to the muzzle, brass on everything that wears, a flint lock on the right, an iron ramrod in brass pipes underneath and a socket bayonet. Lock measured off museum photographs.
    It's exported loaded: cock back, frizzen shut on the pan."""
    reset(); Z = .05; b = []; right = lambda o, x: (o.data.transform(Matrix.Translation((x, 0, 0))), o)[1]; turn = lambda o, y, z, deg: o.data.transform(Matrix.Translation((0, y, z)) @ Matrix.Rotation(math.radians(deg), 4, "X") @ Matrix.Translation((0, -y, -z)))
    # lock coordinates: along from the trigger, up from the middle of the bore
    at = lambda pts: [(y, Z + z, *r) for y, z, *r in pts]
    b += [lathe([(0, .0172), (.055, .0172), (.06, .0166), (.2, .0148), (.55, .0126), (.98, .0116), (1.01, .0118), (1.01, .0095)], .046, 0, Z, "steel", 36), rod((0, 1.0, Z), (0, 1.0563, Z), .0094, .0094, "rubber", 24, 0), lathe([(0, .0172), (.003, .0184), (.006, .0184), (.009, .0172)], .1, 0, Z, "steel", 36), strap(at([(.056, .0148, .005), (.03, .0128, .006), (.005, .0062, .005), (-.022, -.0028, .003)]), .0095, "steel", .0006)]
    # stock: one piece from the nose to the wrist, then the butt with its comb cut off square and a rail running back along each side
    b += [loft([(.956, Z - .0095, .0112, .0148), (.8, Z - .01, .0125, .0158), (.6, Z - .0105, .0135, .0168), (.4, Z - .0115, .0155, .0182), (.352, Z - .0155, .0195, .0196), (.31, Z - .018, .0215, .0205), (.22, Z - .0185, .0215, .0212), (.13, Z - .0185, .0235, .0222), (.05, Z - .0175, .0255, .0224), (-.005, Z - .021, .0265, .0208), (-.045, Z - .031, .0245, .018), (-.083, Z - .0455, .0225, .0168), (-.122, Z - .062, .0235, .0172), (-.165, Z - .079, .0265, .0186), (-.23, Z - .1, .0305, .0196), (-.31, Z - .1245, .0325, .02), (-.348, Z - .136, .0225, .0195)], "wood", square=.78),
          loft([(-.118, Z - .0525, .0155, .0092), (-.122, Z - .054, .0185, .0118), (-.135, Z - .0575, .021, .0142), (-.2, Z - .0705, .0335, .0172), (-.28, Z - .086, .0495, .0198), (-.348, Z - .098, .0605, .0212)], "wood", square=.86)]
    b += [loft([(.952, Z - .0095, .0117, .0153), (.962, Z - .0095, .0117, .0153), (.972, Z - .008, .0085, .0145), (.9745, Z - .0065, .006, .0135)], "brass", square=.78)]
    # butt plate, its tongue let into the top of the comb
    b += [plate([(-.347, Z - .0335), (-.354, Z - .036), (-.356, Z - .06), (-.3535, Z - .1), (-.355, Z - .14), (-.357, Z - .1585), (-.352, Z - .162), (-.347, Z - .158)], -.0215, .0215, "brass", .0035), strap([(-.352, Z - .0362, .0036), (-.3, Z - .0362, .0034), (-.262, Z - .0385, .0034), (-.24, Z - .043, .0022)], .021, "brass", .0014)]
    for h in (Z - .052, Z - .146): b.append(rod((0, -.3535, h), (0, -.3585, h), .0042, .0036, "brass", 14))
    # the guard, with a tail let into the wrist behind and an acorn in front
    b += [strap(at([(-.175, -.1065, .0016), (-.13, -.0885, .003), (-.08, -.0675, .0036), (-.05, -.0585, .005), (-.037, -.0635, .0042), (-.03, -.08, .0034), (-.012, -.091, .0032), (.01, -.088, .0032), (.024, -.074, .0036), (.0305, -.056, .0055), (.034, -.0445, .0065)]), .0135, "brass", .0011), strap(at([(.03, -.043, .005), (.05, -.0428, .0042), (.085, -.042, .0034), (.098, -.0412, .0044), (.112, -.0405, .0014)]), .0125, "brass", .0009), strap(at([(-.052, -.0565, .004), (-.036, -.0575, .0038), (-.0235, -.0655, .0028), (-.0195, -.0735, .0018)]), .0085, "brass", .0007), strap(at([(.004, -.04, .007), (.001, -.056, .0055), (.0035, -.069, .0042), (.0095, -.077, .0028)]), .0068, "steel", .0009), box((0, .0, Z - .0465), (.0135, .06, .003), "brass", .0008)]
    b += [right(plate(curve(at([(.13, -.012), (.1, -.0045), (.06, -.002), (.02, -.0045), (-.012, -.0125), (-.028, -.0215), (-.016, -.0275), (.012, -.0225), (.04, -.0165), (.075, -.018), (.105, -.0235), (.132, -.022), (.137, -.0165)]), 4), -.0008, .0008, "brass", .0005), -.0226)] + [rod((-.0225, y, Z + z), (-.0245, y, Z + z), .0036, .003, "steel", 14) for y, z in ((.118, -.0168), (.004, -.0125))]
    o = lathe([(-.0012, .0085), (.0006, .0076)], 0, 0, 0, "brass", 24); o.data.transform(Matrix.Translation((0, -.066, Z - .0205)) @ Matrix.Rotation(math.radians(-68), 4, "X") @ Matrix.Diagonal((.8, 1, 1.9, 1))); b.append(o)
    # ramrod pipes, the nearest running out along the belly of the stock
    R = Z - .0255
    for y0, y1 in ((.352, .398), (.53, .562), (.71, .742)): b.append(lathe([(0, .0068), (.0015, .0079), (.004, .0079), (.0055, .007), (y1 - y0 - .0055, .007), (y1 - y0 - .004, .0079), (y1 - y0 - .0015, .0079), (y1 - y0, .0066)], y0, 0, R, "brass", 20))
    b += [strap([(.262, Z - .0392, .0008), (.29, Z - .0398, .003), (.33, Z - .0385, .0042), (.356, Z - .0325, .004)], .0105, "brass", .0006), lathe([(0, .0068), (.002, .008), (.005, .008), (.007, .007), (.07, .0074), (.09, .0092), (.096, .0112), (.0985, .0112), (.0985, .008)], .82, 0, R, "brass", 20)]
    # sling loops
    for y, z in ((.031, Z - .057), (.79, Z - .0235)): b += [rod((-.0165, y, z), (.0165, y, z), .0026, .0026, "steel", 12), strap([(y, z, .003), (y + .008, z - .012, .003), (y + .012, z - .026, .003)], .003, "steel", .0006, 4), rod((-.0155, y + .0125, z - .0272), (.0155, y + .0125, z - .0272), .0016, .0016, "steel", 10)]; b[-2].data.transform(Matrix.Translation((.015, 0, 0))); c = b[-2].copy(); c.data = b[-2].data.copy(); bpy.context.collection.objects.link(c); c.data.transform(Matrix.Translation((-.03, 0, 0))); b.append(c)
    # the lock: plate, pan with its fence, and the spring that holds the frizzen up or down
    b += [right(plate(curve(at([(.047, .0062), (.0176, .0057), (-.004, .0004), (-.0195, -.0062), (-.034, -.018), (-.022, -.0268), (-.0055, -.0296), (.0565, -.0288), (.118, -.0292), (.1325, -.0268), (.137, -.0195), (.132, -.0125), (.1, -.0072), (.0786, -.004), (.066, .0045)]), 4), -.002, .002, "steel", .0009), .0225)]
    b += [plate(curve(at([(.049, .0125), (.0515, .0085), (.057, .0075), (.0815, .0068), (.0905, .005), (.092, -.001), (.084, -.0034), (.064, -.0042), (.053, .0002), (.048, .0075)]), 4), .0158, .0335, "steel", .0012), rod((.0335, .0875, Z + .0018), (.0357, .0875, Z + .0018), .0042, .0038, "steel", 18), box((.0265, .0655, Z + .0078), (.0098, .0135, .0012), "rubber", .0003)]
    b += [right(strap(at([(.0765, -.0072, .0026), (.093, -.0118, .0032), (.118, -.0162, .0034), (.127, -.0192, .0034), (.1235, -.0222, .003), (.1, -.0212, .003), (.082, -.0208, .0034), (.0705, -.0208, .0045), (.0665, -.0208, .002)]), .0055, "steel", .0007, 5), .0272), rod((.024, .084, Z - .0212), (.0312, .084, Z - .0212), .0042, .0038, "steel", 16)] + [rod((.0235, y, Z + z), (.0251, y, Z + z), .0021, .0019, "steel", 12) for y, z in ((-.0016, -.0042), (-.003, -.0152), (.072, -.0118))]
    # the front sight, which the bayonet also locks onto
    b += [box((0, .9785, Z + .0158), (.0062, .0072, .0108), "steel", .0009)]
    # bayonet: a socket round the muzzle, a neck, and a three-sided blade
    bx, bz = .0325, Z - .006
    b += [lathe([(0, .0122), (0, .0162), (.006, .0164), (.008, .0148), (.068, .0142), (.0735, .0153), (.0785, .015), (.0785, .0118)], .9845, 0, Z, "steel", 32), box((0, 1.0035, Z + .0148), (.0035, .036, .0028), "rubber", .0004), rod((0, 1.06, Z), (0, 1.0634, Z), .0098, .0098, "rubber", 24, 0)]
    n = curve([(.0125, 1.05, Z - .003, .0078), (.021, 1.062, Z - .0045, .0062), (.0295, 1.0775, Z - .0058, .0056), (bx, 1.092, bz, .0066)], 6); bm = bmesh.new(); rings = []
    for i, (x, y, z, r) in enumerate(n):
        q = (Vector(n[min(len(n) - 1, i + 1)][:3]) - Vector(n[max(0, i - 1)][:3])).to_track_quat("Z", "X"); rings.append([bm.verts.new(Vector((x, y, z)) + q @ Vector((math.cos(j / 16 * math.tau) * r, math.sin(j / 16 * math.tau) * r, 0))) for j in range(16)])
    for p, q in zip(rings, rings[1:]):
        for i in range(16): bm.faces.new((p[i], p[(i + 1) % 16], q[(i + 1) % 16], q[i]))
    b.append(mk("neck", bm, "steel")); bm = bmesh.new(); rings = []
    for y, r in ((1.088, .0052), (1.094, .0112), (1.104, .0122), (1.2, .0108), (1.32, .0088), (1.42, .006), (1.455, .0034), (1.468, .0004)): rings.append([bm.verts.new((bx + math.cos(a) * r * k, y, bz + math.sin(a) * r * k)) for i in range(6) for a, k in [(math.radians(90 + i * 60), 1 if i % 2 == 0 else .42)]])
    for p, q in zip(rings, rings[1:]):
        for i in range(6): bm.faces.new((p[i], p[(i + 1) % 6], q[(i + 1) % 6], q[i]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1]); b.append(mk("blade", bm, "steel", .0004, 1, angle=25)); join(b, "body")
    # the cock: a swan's neck off a round body, and two jaws with a flint screwed between them
    hy, hz = .018, Z - .0097; X = .0302
    neck = right(plate(curve(at([(.0095, .0035), (.0215, .0095), (.0275, .0185), (.0285, .0285), (.0385, .0315), (.0465, .0285), (.0515, .0215), (.0605, .0128), (.047, .0172), (.043, .0115), (.0358, .0055), (.0342, -.0065), (.0315, -.0165), (.021, -.0238), (.0085, -.0215), (.0035, -.0115)]), 4), -.0033, .0033, "steel", .0012, [arc((.0388, Z + .0212), .0043, 0, 340, 14)]), X - .0025)
    hm = [neck, rod((X, hy, hz), (X + .0035, hy, hz), .0072, .0062, "steel", 22, .0012), box((X + .0036, hy, hz), (.0006, .0014, .0105), "rubber", 0)]
    hm += [box((X - .0035, .0562, Z + .0252), (.0165, .0265, .0044), "steel", .0014), right(strap(at([(.0325, .0275, .0062), (.0385, .0415, .0064), (.0435, .0525, .006), (.0465, .0575, .0066)]), .0062, "steel", .0012), X - .0035)]
    turn(hm[3], .0562, Z + .0252, -37.3); o = plate(curve(at([(.0425, .0545), (.0535, .0455), (.0635, .0335), (.069, .0226), (.0605, .0305), (.0495, .0395), (.0425, .0495)]), 4), X - .0125, X + .0055, "steel", .0012); hm.append(o)
    hm += [rod((X - .0035, .0455, Z + .024), (X - .0035, .0605, Z + .0515), .0033, .0033, "steel", 12), ring(0, 0, .0062, .0028, .0052, "steel", 18)]; hm[-1].data.transform(Matrix.Translation((X - .0035, .064, Z + .0578)) @ Matrix.Rotation(math.radians(90), 4, "Z")); hm.append(rod((X - .0035, .0585, Z + .0478), (X - .0035, .0612, Z + .0528), .0058, .0042, "steel", 16))
    f = plate(at([(.0482, .0338), (.0548, .039), (.0745, .0205), (.0705, .0168)]), X - .0105, X + .0035, "black", .0012); hm.append(f)
    o = join(hm, "hammer"); turn(o, hy, hz, 48); origin(o, (0, hy, hz))
    # frizzen: a curved steel face standing on the lid of the pan
    fy, fz = .0875, Z + .0018; o = join([right(strap(at([(.0798, .0262, .0045), (.0885, .033, .0038), (.102, .0438, .0032), (.1185, .0618, .0022)]), .0182, "steel", .0009), .0262), plate(curve(at([(.0812, .0292), (.0885, .0285), (.0948, .0165), (.0975, .0045), (.096, -.0082), (.0905, -.002), (.0832, -.0012), (.0845, .0075), (.0818, .0175)]), 4), .0185, .0325, "steel", .001), plate(at([(.0785, .0278), (.0832, .0285), (.0885, .0085), (.0838, .0062)]), .0165, .0352, "steel", .001)], "frizzen"); turn(o, fy, fz, 70); origin(o, (0, fy, fz))
    o = join([lathe([(0, .0036), (.985, .0036), (1.0, .0046), (1.0125, .0066), (1.0165, .0066), (1.018, .0045)], .05, 0, R, "steel", 14)], "ramrod"); origin(o, (0, 1.068, R))
    # a paper cartridge, twisted shut at the end you bite
    o = join([lathe([(-.0215, .0022), (-.0195, .0062), (-.016, .0088), (.02, .0088), (.0225, .0062), (.026, .0024), (.034, .0034), (.04, .0052)], 0, 0, 0, "paper", 16), lathe([(-.0055, .009), (-.0045, .009)], 0, 0, 0, "wood", 16)], "round"); o.location = (.05, .06, Z + .03)
    empty("sight", (0, -.24, Z + .032)); empty("stud", (0, .9785, Z + .0212)); empty("muzzle", (0, 1.066, Z)); empty("tip", (bx, 1.468, bz)); empty("pan", (.026, .065, Z + .012)); empty("eject", (.026, .065, Z + .012)); empty("fore", (0, .275, Z - .0385)); empty("knob", (.03, .0, Z + .04)); export("musket.glb")

def lump(c, r, mat, seed=0, name="p", rough=.09):
    """A potato: an egg nobody measured."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=1)
    for v in bm.verts:
        a, b, k = v.co.x * 2.1 + seed, v.co.y * 2.7 - seed, v.co.z * 2.3 + seed * .5; n = 1 + rough * (math.sin(a) * math.cos(b) + math.sin(b * 1.7 + k) * .6)
        v.co = Vector((v.co.x * r[0] * n + c[0], v.co.y * r[1] * n + c[1], v.co.z * r[2] * n + c[2]))
    return mk(name, bm, mat)

def potato():
    """A potato cannon out of the plumbing aisle: a long thin pipe, a reducer, a fat chamber with a screw cap on the back, purple primer round every joint, and a barbecue lighter to set it off. It's loaded from the front."""
    reset(); Z = .062; b = []; pipe = lambda y0, y1, r, mat="paint": lathe([(0, r - .004), (0, r), (y1 - y0, r), (y1 - y0, r - .004), (y1 - y0 - .05, r - .004)], y0, 0, Z, mat, 40)
    socket = lambda y0, y1, r: lathe([(0, r - .003), (.0015, r), (y1 - y0 - .0015, r), (y1 - y0, r - .003)], y0, 0, Z, "paint", 40)
    b += [pipe(.26, .93, .0265), rod((0, .8, Z), (0, .9285, Z), .0222, .0222, "rubber", 32, 0), pipe(-.2, .16, .05), socket(.125, .185, .0555), lathe([(0, .0555), (.006, .0545), (.05, .034), (.056, .0325), (.1, .0325), (.1015, .03)], .184, 0, Z, "paint", 40), socket(-.215, -.155, .0555)]
    # primer runs, and nobody wipes it off
    b += [lathe([(0, r - .001), (.001, r + .0008), (w, r + .0007), (w + .001, r - .001)], y, 0, Z, "primer", 40) for y, r, w in ((.1185, .05, .0075), (.2845, .0265, .008), (-.156, .05, .0085))]
    for y, r, n in ((.112, .0504, 3), (.292, .0268, 2), (-.146, .0504, 3)):
        for i in range(n): a = math.radians(38 + i * 71); b.append(rod((math.cos(a) * r, y, Z + math.sin(a) * r), (math.cos(a) * r, y + (-.022 if y == .112 else .02) * (1 + i * .5), Z + math.sin(a) * r), .0016, .0009, "primer", 8, 0))
    # what it says on the pipe
    for i, (y, w) in enumerate(((.42, .018), (.445, .024), (.476, .012), (.502, .03), (.62, .018), (.645, .024), (.676, .012), (.702, .03))): b.append(box((-.0262, y, Z + .004), (.0012, w, .0042), "black", 0))
    # tape where it split once, and the clamps that hold the handles on
    b += [lathe([(0, .0272), (.0004, .0279), (.055, .0282), (.0554, .0272)], .545, 0, Z, "steel", 40)]
    for y, r in ((-.112, .0508), (.005, .0508), (.2, .0555)): b += [lathe([(0, r), (0, r + .0014), (.011, r + .0014), (.011, r)], y, 0, Z, "steel", 40), box((r + .0035, y + .0055, Z - .012), (.008, .009, .017), "steel", .001), rod((r + .004, y + .0055, Z - .02), (r + .004, y + .0055, Z - .027), .0036, .0036, "steel", 6, .0004)]
    b += [box((0, -.05, Z - .054), (.026, .15, .013), "leather", .003), grip(-.035, .002, .03, .112, .03, "leather"), box((0, .243, Z - .04), (.026, .06, .02), "leather", .004), plate([(.222, .015), (.264, .015), (.258, -.03), (.262, -.075), (.255, -.09), (.229, -.09), (.223, -.075), (.228, -.03)], -.014, .014, "leather", .007)]
    # the lighter: a red button in a black barrel, and two wires to a pair of screws in the chamber
    b += [rod((0, .003, -.012), (0, .047, -.004), .0105, .0105, "black", 20), rod((0, -.008, -.014), (0, .003, -.012), .0072, .0072, "hull", 20)]
    for sx in (-1, 1): b += [rod((0, .045 + sx * .001, -.004), (sx * .03, .066, .004), .0017, .0017, "hull" if sx > 0 else "black", 8, 0), rod((sx * .03, .066, .004), (sx * .049, .06, .04), .0017, .0017, "hull" if sx > 0 else "black", 8, 0), rod((sx * .049, .06, .04), (sx * .0535, .055, Z), .0017, .0017, "hull" if sx > 0 else "black", 8, 0), rod((sx * .045, .055, Z), (sx * .056, .055, Z), .0042, .0042, "steel", 6, .0005)]
    # two bent nails do for sights
    b += [rod((0, -.09, Z + .05), (0, -.09, Z + .0905), .0016, .0016, "steel", 8, 0), ring(-.09, Z + .097, .0082, .0062, .0022, "steel", 24), rod((0, .895, Z + .026), (0, .895, Z + .097), .0016, .0012, "steel", 8, 0), lathe([(0, .0268), (0, .028), (.008, .028), (.008, .0268)], .891, 0, Z, "steel", 40)]
    b += [lathe([(0, .02), (0, .056), (.004, .0595), (.034, .0595), (.036, .057), (.036, .046), (.06, .046), (.06, .03)], -.252, 0, Z, "paint", 40), box((0, -.257, Z), (.022, .012, .05), "paint", .003)] + [box((math.cos(i / 16 * math.tau) * .0595, -.233, Z + math.sin(i / 16 * math.tau) * .0595), (.005, .026, .005), "paint", .001) for i in range(16)]; join(b, "body")
    # one in the end, ready to go
    o = lump((0, 0, 0), (.0285, .046, .0275), "spud", 1.3, "spud"); o.location = (0, .938, Z)
    empty("sight", (0, -.26, Z + .097)); empty("muzzle", (0, .935, Z)); empty("eject", (0, .935, Z)); empty("fore", (0, .243, -.012)); empty("knob", (0, -.09, 0)); export("potato.glb")

def egg(c, r, mat, seg=28, name="p"):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2 + 2, radius=1)
    for v in bm.verts: v.co = Vector([v.co[i] * r[i] + c[i] for i in range(3)])
    return mk(name, bm, mat)

def balls(spots, r=.0086): return [egg(p, (r, r, r), "ball_" + "abc"[i % 3], 10) for i, p in enumerate(spots)]

def paintball():
    """A rental marker: a stubby tube of a body, a long thin barrel full of holes, a see-through hopper of paintballs leaning off the right so you can aim past it, and an air tank for a stock."""
    reset(); Z = .052; b = []; H = Vector((.071, .1, .143))
    # two tubes one over the other in one casting, with a rail along the top
    b += [prism([(-.0165, .014), (-.0185, .03), (-.0185, .058), (-.013, .0705), (.013, .0705), (.0185, .058), (.0185, .03), (.0165, .014)], -.085, .205, "paint", .003), lathe([(0, .012), (.003, .0145), (.02, .0145), (.022, .012)], -.107, 0, Z, "black", 28), box((0, .06, .0725), (.013, .25, .006), "black", .001)]
    b += [box((0, -.06 + i * .0135, .0765), (.013, .0075, .004), "black", .0006) for i in range(19)] + [box((sx * .0186, .02 + i * .03, .031), (.0022, .017, .0045), "black", .0006) for sx in (-1, 1) for i in range(5)] + [plate([(-.07, .05), (.185, .05), (.18, .054), (-.066, .054)], sx * .0187 - .0005, sx * .0187 + .0005, "striped", .0002) for sx in (-1, 1)]
    # barrel: a step down, then a spiral of vents and a fat tip
    b += [lathe([(0, .0165), (.02, .0165), (.026, .0125), (.2, .0108), (.31, .0108), (.313, .0132), (.334, .0132), (.336, .012), (.336, .0092), (.3, .0092)], .203, 0, Z, "blued", 32)]
    for i in range(22): a = i * .9; y = .385 + i * .0052; b.append(rod((math.cos(a) * .0098, y, Z + math.sin(a) * .0098), (math.cos(a) * .0113, y, Z + math.sin(a) * .0113), .0026, .0026, "rubber", 10, 0))
    # grip, a guard for two fingers, two-finger trigger
    b += [grip(-.045, .014, .028, .112, .03, "rubber"), plate([(-.03, .016), (.078, .016), (.078, -.004), (.07, -.034), (-.026, -.034), (-.034, -.02)], -.0065, .0065, "black", .0015, [[(-.022, .02), (.071, .02), (.071, -.004), (.0645, -.0285), (-.02, -.0285), (-.024, -.018)]]), plate(curve([(.028, .016), (.02, .0), (.0215, -.012), (.018, -.025), (.0215, -.026), (.0265, -.012), (.026, .0), (.036, .016)], 4), -.004, .004, "steel", .001)]
    # foregrip
    b += [lathe([(0, .0125), (.004, .0145), (.012, .0132), (.05, .0148), (.09, .0138), (.1, .0155), (.106, .0125)], 0, 0, 0, "rubber", 24)]; b[-1].data.transform(Matrix.Translation((0, .165, .018)) @ Matrix.Rotation(math.radians(-90), 4, "X"))
    # air: the block under the grip, the regulator and a tank out the back
    A = -.108; b += [box((0, -.1, A + .004), (.024, .07, .02), "black", .003)]; tank = [lathe([(0, .0125), (.022, .0125), (.024, .0155), (.04, .0155), (.042, .012), (.05, .012)], .0, 0, 0, "brass", 24), lathe([(.046, .012), (.054, .02), (.068, .034), (.084, .0405), (.1, .042), (.235, .042), (.252, .0395), (.266, .031), (.274, .016), (.276, .004)], .0, 0, 0, "hull", 36), lathe([(.125, .0421), (.125, .0424), (.165, .0424), (.165, .0421)], 0, 0, 0, "striped", 36), rod((.0, .032, .014), (.0, .032, .026), .009, .009, "steel", 20)]
    for o in tank: o.data.transform(Matrix.Translation((0, -.13, A + .004)) @ Matrix.Rotation(math.radians(180), 4, "Z") @ Matrix.Rotation(math.radians(-5), 4, "X"))
    b += tank + [rod((0, -.1, A + .012), (0, -.072, A + .03), .004, .004, "steel", 12)]
    # feed neck and hopper
    b += [rod((.012, .105, .058), (.04, .103, .084), .0135, .0135, "black", 24), rod((.038, .103, .082), (H.x, .1, .108), .0145, .0165, "black", 24), rod((.031, .1032, .0756), (.038, .1028, .0822), .0172, .0172, "steel", 24)]
    rnd = __import__("random").Random(4); spots = []
    while len(spots) < 74:
        p = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, .16))); q = H + Vector((p.x * .031, p.y * .083, p.z * .041))
        if p.length < 1 and all((q - s).length > .0128 for s in spots): spots.append(q)
        elif rnd.random() < .0004: break
    b += balls(spots) + [egg(H, (.0405, .0945, .05), "smoky", 36), lathe([(0, .0408), (0, .0418), (.004, .0418), (.004, .0408)], -.002, 0, 0, "black", 40)]; b[-1].data.transform(Matrix.Translation(H) @ Matrix.Scale(1.21, 4, (0, 0, 1)) @ Matrix.Translation((0, 0, 0)))
    # what you look over: a notch at the back, a post at the front
    S = .0925; b += [box((sx * .0062, -.052, S - .0055), (.0058, .006, .013), "black", .0006) for sx in (-1, 1)] + [box((0, -.052, S - .0125), (.0182, .007, .006), "black", .0006), box((0, .19, S - .0095), (.0034, .005, .017), "black", .0004), egg((0, .1885, S - .0015), (.0024, .0024, .0024), "accent", 10)]
    join(b, "body")
    o = join([rod((-.0165, .02, Z), (-.031, .02, Z), .0036, .0036, "steel", 14), rod((-.031, .02, Z), (-.036, .02, Z), .0062, .0062, "steel", 18)], "bolt")
    o = join([egg((H.x, H.y, H.z + .0475), (.024, .05, .0085), "black", 28), box((H.x, H.y - .05, H.z + .047), (.014, .012, .004), "black", .001)], "lid"); origin(o, (H.x, H.y + .048, H.z + .044))
    # a tube of a hundred more, held upside down over the open lid
    P = H + Vector((0, 0, .064)); pod = [rod(P, P + Vector((0, 0, .15)), .0225, .0225, "smoky", 28), rod(P + Vector((0, 0, .148)), P + Vector((0, 0, .156)), .0238, .0238, "black", 28), rod(P + Vector((0, 0, -.001)), P + Vector((0, 0, .007)), .0238, .0238, "black", 28)] + balls([P + Vector((math.cos(i * 2.1) * .0118, math.sin(i * 2.1) * .0118, .012 + i * .0056)) for i in range(23)])
    o = join(pod, "pod"); origin(o, P)
    empty("sight", (0, -.2, S)); empty("muzzle", (0, .539, Z)); empty("eject", (.02, .1, Z)); empty("fore", (0, .165, -.045)); empty("knob", (-.033, .02, Z)); export("paintball.glb")

def firework():
    """A rocket on a stick in an empty wine bottle, taped to a bit of wood somebody has sawn into a pistol."""
    reset(); Z = .066; b = []
    b += [loft([(-.085, .012, .017, .0165), (-.05, .013, .019, .018), (.04, .012, .0165, .017), (.15, .015, .0125, .015), (.165, .016, .0105, .0135)], "wood", 28, .7), loft([(-.0, 0, .0205, .015), (.055, 0, .021, .0165), (.095, 0, .024, .0175), (.112, 0, .022, .016)], "wood", 24, .8)]; b[-1].data.transform(Matrix.Translation((0, -.05, .012)) @ Matrix.Rotation(math.radians(-107), 4, "X"))
    # the bottle, open towards them
    b += [lathe([(0, .02), (.001, .034), (.006, .0375), (.125, .0375), (.15, .033), (.172, .02), (.186, .0148), (.238, .0138), (.239, .0165), (.25, .0165), (.252, .0145), (.252, .0112), (.19, .0112)], -.09, 0, Z, "bottle", 40)]
    b += [band(circle(.0376, Z), -.052, .01, .0003, "paper"), band(circle(.0379, Z), -.044, -.038, .0003, "hull"), band(circle(.0379, Z), 0, .004, .0003, "hull")]
    # tape round the lot, twice, and one wrap at the neck, pulled tight over the bottle and the wood under it
    def wrap(y, w, r, z, hz, hx):
        f = lambda v: math.copysign(abs(v) ** .7, v); q = circle(r, Z) + [(f(math.cos(i / 40 * math.tau)) * hx, z + f(math.sin(i / 40 * math.tau)) * hz) for i in range(40)]
        return band([q[i] for i in geometry.convex_hull_2d([Vector(v) for v in q])], y, y + w, .0009, "steel")
    b += [wrap(-.074, .019, .0376, .0125, .0186, .0178), wrap(.018, .02, .0376, .0125, .0176, .0176), wrap(.112, .02, .0147, .014, .0145, .0162)]
    # a nail for a trigger, a bent bit of wire to aim through
    b += [rod((0, .006, .0), (0, .001, -.024), .0022, .0018, "steel", 10, 0), rod((0, -.0645, Z + .038), (0, -.0645, Z + .0585), .0013, .0013, "steel", 8, 0), ring(-.0645, Z + .0635, .0062, .0045, .0018, "steel", 20)]
    join(b, "body")
    # rocket: paper tube in stripes, a yellow cone, a fuse, and the stick down the bottle's neck
    y0 = .185; r = [lathe([(i * .0155, .0192), (i * .0155 + .0155, .0192)], y0, .0, Z + .0135, "hull" if i % 2 else "striped", 32) for i in range(8)]
    r += [lathe([(0, .0245), (.002, .0245), (.052, .0012), (.054, .0002)], y0 + .124, 0, Z + .0135, "accent", 32), rod((0, y0 - .001, Z + .0135), (0, y0 + .001, Z + .0135), .0168, .0168, "black", 28), box((0, y0 - .06, Z - .0075), (.0056, .37, .0056), "leather", .0006)]
    fuse = curve([(0, .0, .0), (.006, -.014, .004), (.016, -.02, .014), (.024, -.014, .022)], 5); r += [rod((p[0], y0 + p[1], Z + .0135 + p[2]), (q[0], y0 + q[1], Z + .0135 + q[2]), .0013, .0013, "primer", 6, 0) for p, q in zip(fuse, fuse[1:])]
    r += [lathe([(0, .0194), (0, .0197), (.009, .0197), (.009, .0194)], y0 + .057, 0, Z + .0135, "brass", 32)]
    o = join(r, "rocket"); origin(o, (0, y0, Z))
    empty("sight", (0, -.0645, Z + .0635)); empty("muzzle", (0, y0 + .1, Z + .0135)); empty("eject", (0, .16, Z)); empty("fore", (-.01, -.015, -.03)); empty("knob", (0, -.09, 0)); export("firework.glb")

# ---------------------------------------------------------------- bodies out of capsules, fused by voxel remesh
def blob(parts, mat, voxel, smooth=6, tris=4000, name="blob"):
    bm = bmesh.new()
    for a, b, r0, r1 in parts:
        a, b = Vector(a), Vector(b); d = b - a; L = max(d.length, 1e-5); q = d.to_track_quat("Z", "Y").to_matrix().to_4x4() if L > 1e-4 else Matrix.Identity(4)
        for i in range(9):
            t = i / 8; s = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=r0 + (r1 - r0) * t)
            bmesh.ops.translate(bm, vec=a + d * t, verts=s["verts"])
        c = bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=r0, radius2=r1, depth=L); bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ q, verts=c["verts"])
    o = mk(name, bm, mat); r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel; r.use_smooth_shade = True
    if smooth: s = o.modifiers.new("s", "SMOOTH"); s.iterations = smooth; s.factor = .5
    apply(o); n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris: d = o.modifiers.new("d", "DECIMATE"); d.ratio = tris / n; apply(o)
    for p in o.data.polygons: p.use_smooth = True
    return o

def squash(o, c, s):
    for v in o.data.vertices: v.co = Vector((c[i] + (v.co[i] - c[i]) * s[i] for i in range(3)))

def poly_line(pts, r):
    r = r if isinstance(r, (list, tuple)) else [r] * len(pts)
    return [(pts[i], pts[i + 1], r[i], r[i + 1]) for i in range(len(pts) - 1)]

def hands():
    """A pair of gloves with a bone in every finger joint, on the hand from hand.json. Fingers point along +Y, the palm faces down and is at 0.
    A bone's own X bends it: less than nothing closes the finger, on either hand."""
    reset(); src = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "hand.json"))); at = lambda x, y, z: Vector((-(x - .005), -(z + .07), -(y - .012)))
    J = {"arm": [at(.002, 0, .004), at(.002, 0, .074)], "palm": [at(.002, 0, .004), at(.012, -.002, -.09)]}
    for n, pts in dict(index=((.0373, -.003, -.1146), (.045, -.0008, -.1416), (.0511, .0071, -.1671), (.0535, .012, -.19)), middle=((.0115, -.004, -.1164), (.0141, -.0015, -.1492), (.0173, .0078, -.18), (.0181, .013, -.2047)), ring=((-.0113, -.0004, -.1126), (-.0136, .0024, -.1463), (-.0129, .0132, -.1701), (-.0118, .02, -.195)), little=((-.0345, .0077, -.1033), (-.0438, .0109, -.1287), (-.0484, .0159, -.1458), (-.0518, .0205, -.167))).items():
        # a finger starts at the knuckle, behind where the skin parts
        p = [at(*q) for q in pts]; p[0] += (p[0] - p[1]).normalized() * .017; J[n] = p
    J["thumb"] = [at(.024, .012, -.022), at(.0575, .018, -.063), at(.0754, .0234, -.0909), at(.0888, .0255, -.114)]
    def glove(side):
        k = 1 if side == "R" else -1; flip = lambda p: Vector((p.x * k, p.y, p.z)); bm = bmesh.new(); vs = [bm.verts.new(flip(Vector(p))) for p in src["v"]]
        for f in src["f"]: bm.faces.new([vs[i] for i in (f if k > 0 else f[::-1])])
        a = mk("hand" + side, bm, "glove"); sub = a.modifiers.new("s", "SUBSURF"); sub.levels = sub.render_levels = 1; apply(a)
        me = a.data; me.materials.append(bpy.data.materials["hide"]); me.materials.append(bpy.data.materials["rubber"])
        # cloth has some thickness, and nails don't show through it
        tips = [flip(J[n][-1]) for n in ("index", "middle", "ring", "little", "thumb")]; bm = bmesh.new(); bm.from_mesh(me)
        for _ in range(5): bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if min((v.co - t).length for t in tips) < .019], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bm.normal_update(); mv = {v: v.normal * (.0022 if min((v.co - t).length for t in tips) < .019 else .0016) for v in bm.verts}
        for v, d in mv.items(): v.co += d
        bm.to_mesh(me); bm.free()
        arm = bpy.data.objects.new("rig" + side, bpy.data.armatures.new("rig" + side)); bpy.context.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT"); eb = arm.data.edit_bones
        def bone(name, h, t, up, parent):
            b = eb.new(name + side); b.head, b.tail = flip(h), flip(t); b.align_roll(Vector((up.x * k, up.y, up.z))); b.parent = parent; return b
        root = eb.new("root" + side); root.head, root.tail = (0, 0, 0), (0, .03, 0); root.use_deform = False; palm = bone("palm", *J["palm"], Vector((0, 0, 1)), root); bone("arm", *J["arm"], Vector((0, 0, 1)), root)
        for n in ("index", "middle", "ring", "little", "thumb"):
            up, last = Vector((-.62, .1, .78)) if n == "thumb" else Vector((0, 0, 1)), palm
            for i in range(3): last = bone(n + str(i), J[n][i], J[n][i + 1], up, last)
        bpy.ops.object.mode_set(mode="OBJECT"); bpy.ops.object.select_all(action="DESELECT"); a.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm; bpy.ops.object.parent_set(type="ARMATURE_AUTO")
        # pads and straps are cut from the glove itself and raised, so they bend with it
        web = flip(J["middle"][0]).y
        def patch(want, high, mat, hard=True):
            o = a.copy(); o.data = a.data.copy(); bpy.context.collection.objects.link(o); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not want(f.calc_center_median(), f.normal)], context="FACES")
            for _ in range(9 if not hard else 2): bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if v.is_boundary], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            bm.normal_update(); skin = [v for v in bm.verts]; r = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:]); up = [v for v in r["geom"] if isinstance(v, bmesh.types.BMVert)]; base = {v: v.normal.copy() for v in up}; edge = {v for v in up if any(len(f.verts) == 4 and abs(f.normal.dot(base[v])) < .5 for f in v.link_faces)}
            bm.normal_update()
            for v in up: v.co += base[v] * high * (.6 if v in edge and hard else 1)
            for v in skin: v.co -= v.normal * .0003
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.materials.clear(); o.data.materials.append(bpy.data.materials[mat])
            for q in o.data.polygons: q.material_index = 0; q.use_smooth = True
            return o
        tree = kdtree.KDTree(len(me.vertices)); [tree.insert(v.co, v.index) for v in me.vertices]; tree.balance()
        def dome(f, r):
            """A hard cap over a knuckle, which follows the skin under it."""
            c = flip(J[f][0]) + Vector((0, -.003, 0)); q = max((v for v in me.vertices if (v.co - c).to_2d().length < .004), key=lambda v: v.co.z); up = (q.normal + Vector((0, .12, .4))).normalized(); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=10, radius=1)
            m = Matrix.Translation(q.co - up * .0016) @ up.to_track_quat("Z", "Y").to_matrix().to_4x4() @ Matrix.Diagonal((r * .92, r * 1.12, .0052, 1)); bmesh.ops.transform(bm, matrix=m, verts=bm.verts); o = mk("dome", bm, "rubber")
            for g in a.vertex_groups: o.vertex_groups.new(name=g.name)
            for v in o.data.vertices:
                for g in me.vertices[tree.find(v.co)[1]].groups: o.vertex_groups[g.group].add([v.index], g.weight, "REPLACE")
            return o
        def along(p, n, i, lo, hi):
            s, e = flip(J[n][i]), flip(J[n][i + 1]); d = e - s; u = (p - s).dot(d) / d.length_squared; return lo < u < hi and ((p - s) - d * u).length < .013
        four = ("index", "middle", "ring", "little"); extra = [
            *(dome(f, r) for f, r in zip(four, (.0098, .0104, .0098, .0086))),
            patch(lambda p, n: n.z > .3 and any(along(p, f, 0, .42, .84) for f in four), .0018, "rubber"), patch(lambda p, n: n.z > .3 and any(along(p, f, 1, .24, .84) for f in four), .0014, "rubber"),
            patch(lambda p, n: n.z < -.25 and -.05 < p.y < web - .012, .0007, "hide", hard=False), patch(lambda p, n: any(along(p, f, i, lo, hi) for f in four for i, lo, hi in ((1, .15, .85), (2, .2, 1.3))) and n.z < -.35, .0005, "hide", hard=False),
            patch(lambda p, n: -.112 < p.y < -.083, .0026, "rubber"), patch(lambda p, n: -.106 < p.y < -.089 and n.z > .1, .0042, "hide")]
        for o in extra: o.select_set(True)
        bpy.ops.object.select_all(action="DESELECT")
        for o in extra + [a]: o.select_set(True)
        bpy.context.view_layer.objects.active = a; bpy.ops.object.join(); a.name = a.data.name = "hand" + side; bpy.ops.object.vertex_group_limit_total(limit=4)
    glove("R"); glove("L")
    # sleeve runs from the wrist at the origin back along -Y
    blob([((0, .012, 0), (0, -.09, 0), .034, .04), ((0, -.09, 0), (0, -.36, .0), .041, .056)] + [((math.cos(i * 2.4) * .006, -.03 - i * .035, math.sin(i * 2.4) * .006), (math.cos(i * 2.4 + 2) * .008, -.05 - i * .035, math.sin(i * 2.4 + 2) * .008), .038 + i * .0021, .037 + i * .002) for i in range(9)], "sleeve", .0045, 2, 3200, "sleeve")
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "hands.glb"), export_format="GLB", export_yup=True, export_texcoords=False, export_animations=False, export_skins=True, export_all_influences=False)
    # normals and bone weights don't need whole floats. Positions do, or the leather's grain would change size
    path = os.path.join(OUT, "hands.glb"); subprocess.run([os.path.join(os.path.dirname(__file__), "../../node_modules/.bin/gltf-transform"), "quantize", path, path, "--pattern", "{NORMAL,WEIGHTS_0}"], check=True)

def hose(pts, r, mat, seg=6, wide=None, closed=False, about=(0, 0), name="p"):
    """A pipe through points in space. With `wide` it's a strap that broad instead, lying flat against whatever stands upright at `about`, or facing the way `about` says at each point."""
    P = [Vector(p) for p in pts]; n = len(P); bm = bmesh.new(); rings = []
    for i, p in enumerate(P):
        t = ((P[(i + 1) % n] - P[i - 1]) if closed else (P[min(n - 1, i + 1)] - P[max(0, i - 1)])).normalized(); out = about(p) if callable(about) else Vector((p.x - about[0], p.y - about[1], 0)); out = out - t * out.dot(t)
        if out.length < 1e-4: out = t.orthogonal()
        out.normalize(); side = t.cross(out); rings.append([bm.verts.new(p + out * math.cos(k / seg * math.tau) * r + side * math.sin(k / seg * math.tau) * (wide / 2 if wide else r)) for k in range(seg)])
    for a, b in zip(rings, rings[1:] + rings[:1] if closed else rings[1:]):
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    if not closed: bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    return mk(name, bm, mat)

def sheet(rows, mat, t=.012, name="p"):
    """Cloth: rows of points, with some thickness so it has two sides."""
    bm = bmesh.new(); vs = [[bm.verts.new(p) for p in row] for row in rows]
    for a, b in zip(vs, vs[1:]):
        for i in range(len(a) - 1): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    o = mk(name, bm, mat); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = t; s.offset = 0; return o

def turned(o, c, deg, axis="X"): o.data.transform(Matrix.Translation(c) @ Matrix.Rotation(math.radians(deg), 4, axis)); return o

def soldier():
    """One skeleton, one body and a set of clothes and gear for each character. `plain` is what a bot wears."""
    reset()
    J = dict(hips=((0, 0, .96), (0, 0, 1.08)), spine=((0, 0, 1.08), (0, -.005, 1.27)), chest=((0, -.005, 1.27), (0, -.01, 1.5)), head=((0, -.005, 1.52), (0, .01, 1.8)))
    for s, sx in (("L", -1), ("R", 1)):
        J.update({f"upperArm{s}": ((sx * .19, -.01, 1.44), (sx * .37, -.02, 1.235)), f"foreArm{s}": ((sx * .37, -.02, 1.235), (sx * .545, .02, 1.05)), f"hand{s}": ((sx * .545, .02, 1.05), (sx * .62, .035, .97)),
                  f"thigh{s}": ((sx * .1, 0, .94), (sx * .115, .015, .51)), f"shin{s}": ((sx * .115, .015, .51), (sx * .12, -.02, .1)), f"foot{s}": ((sx * .12, -.02, .1), (sx * .13, .15, .03))})
    B = [((-.06, 0, .98), (.06, 0, .98), .125, .125), ((0, 0, 1.0), (0, 0, 1.2), .135, .13), ((-.055, 0, 1.24), (.055, 0, 1.24), .125, .125), ((-.09, -.005, 1.37), (.09, -.005, 1.37), .13, .13), ((-.17, -.01, 1.44), (.17, -.01, 1.44), .075, .075), ((0, -.01, 1.46), (0, 0, 1.56), .065, .058)]
    for sx in (-1, 1):
        B += [((sx * .19, -.01, 1.435), (sx * .37, -.02, 1.235), .068, .052), ((sx * .37, -.02, 1.235), (sx * .55, .02, 1.045), .053, .038),
              ((sx * .1, 0, .93), (sx * .115, .012, .53), .1, .07), ((sx * .115, .012, .53), (sx * .12, -.02, .16), .071, .058), ((sx * .116, -.02, .4), (sx * .12, -.03, .32), .066, .06)]
        for i in range(5): B.append(((sx * (.1 + .03 * math.cos(i * 2.2)), .03 * math.sin(i * 2.2), .86 - i * .06), (sx * (.112 + .02 * math.cos(i * 2.2 + 1)), .02 * math.sin(i * 2.2 + 1), .81 - i * .06), .078 - i * .004, .074 - i * .004))
        for i in range(4): B.append(((sx * (.118 + .012 * math.cos(i * 2.7)), .012 * math.sin(i * 2.7), .27 - i * .035), (sx * (.12 + .012 * math.cos(i * 2.7 + 2)), -.02, .25 - i * .035), .062, .06))
    body = blob(B, "cloth", .013, 4, 5200, "body"); squash(body, (0, 0, 1.2), (1, .86, 1))
    kits = {}; kit = ["plain"]; sides = ((-1, "L"), (1, "R"))
    def g(o, bone):
        """Hangs a part on a bone, or on whatever `bone` says each of its points follows."""
        apply(o); w = bone if callable(bone) else lambda p: {bone: 1}
        for v in o.data.vertices:
            for b, k in w(v.co).items():
                if k > 0: (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([v.index], k, "REPLACE")
        kits.setdefault(kit[0], []).append(o); return o
    ramp = lambda z, lo, hi: min(1, max(0, (z - lo) / (hi - lo)))
    # what crosses the waist bends with the back
    trunk = lambda p: {"chest": ramp(p.z, 1.2, 1.34), "spine": ramp(p.z, 1.06, 1.2) - ramp(p.z, 1.2, 1.34), "hips": 1 - ramp(p.z, 1.06, 1.2)}
    def torso(a, z, out=0):
        """A point on the skin of the trunk: `a` degrees round from the front toward the right, `out` metres off it."""
        W = ((.96, .185), (1.02, .188), (1.1, .14), (1.24, .182), (1.37, .222), (1.47, .2)); w = next((w0 + (w1 - w0) * (z - z0) / (z1 - z0) for (z0, w0), (z1, w1) in zip(W, W[1:]) if z <= z1), W[-1][1])
        s, c = math.sin(math.radians(a)), math.cos(math.radians(a)); r = (abs(s / w) ** 2.6 + abs(c / .116) ** 2.6) ** (-1 / 2.6) + out; return (s * r, c * r - .003, z)
    def visor(rows, arc=78, N=14):
        bm = bmesh.new(); vs = [[bm.verts.new((math.sin(a) * r * .98, math.cos(a) * r * 1.02 + .012, z)) for a in [math.radians(-arc + 2 * arc * i / N) for i in range(N + 1)]] for z, r in rows]
        for a, b in zip(vs, vs[1:]):
            for i in range(N): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        return g(mk("visor", bm, "visor"), "head")
    def shell(parts, mat, cut, tris, voxel=.011):
        """Something worn on the head, with the face cut out of it."""
        h = blob(parts, mat, voxel, 2, tris, "helm"); c = box(*cut, mat, 0); m = h.modifiers.new("c", "BOOLEAN"); m.object = c; m.operation = "DIFFERENCE"; m.solver = "EXACT"; apply(h); bpy.data.objects.remove(c)
        for p in h.data.polygons: p.use_smooth = True
        return g(h, "head")
    slim = lambda: visor(((1.636, .089), (1.641, .097), (1.673, .099), (1.678, .091)))
    # a strap that goes over a shoulder lies flat on top of it
    over = lambda p: Vector((p.x, p.y, 0)).normalized().lerp(Vector((0, 0, 1)), ramp(p.z, 1.44, 1.5))
    ring = lambda z, rx, ry, r, mat, bone, wide=None, seg=6: g(hose([(math.sin(a) * rx, math.cos(a) * ry - .008, z) for a in [i / 12 * math.tau for i in range(12)]], r, mat, seg, wide=wide, closed=True), bone)
    belt = lambda mat="black", w=.045, out=.007: g(hose([torso(a, 1.03, out) for a in range(0, 360, 20)], .006, mat, 6, wide=w, closed=True), "hips")

    # ---- what everybody has: a balaclava, gloves and boots
    kit[0] = "body"
    g(blob([((0, .01, 1.6), (0, .0, 1.7), .088, .1), ((0, .03, 1.585), (0, .035, 1.6), .07, .07)], "cloth", .012, 3, 700, "face"), "head")
    for sx, s in sides:
        g(blob([((sx * .555, .022, 1.04), (sx * .6, .035, .985), .04, .036), ((sx * .56, .05, 1.03), (sx * .585, .07, .99), .018, .015)], "glove", .009, 2, 500), f"hand{s}")
        g(blob([((sx * .12, -.035, .19), (sx * .12, -.03, .09), .062, .066)], "boot", .011, 2, 420), f"shin{s}")
        g(blob([((sx * .12, -.04, .052), (sx * .128, .14, .045), .052, .044)], "boot", .011, 2, 420), f"foot{s}"); g(box((sx * .124, .05, .012), (.09, .27, .024), "rubber", .006), f"foot{s}")

    # ---- plain: vest, pack, helmet and a glowing visor
    kit[0] = "plain"
    v = blob([((-.1, 0, 1.42), (.1, 0, 1.42), .135, .135), ((-.095, 0, 1.17), (.095, 0, 1.17), .135, .135), ((-.1, 0, 1.3), (.1, 0, 1.3), .138, .138)], "vest", .014, 3, 1500, "vest"); squash(v, (0, 0, 1.3), (1.03, .98, 1)); g(v, "chest")
    for x in (-.085, 0, .085): g(box((x, .152, 1.2), (.074, .05, .13), "vest", .01), "chest"); g(box((x, .176, 1.255), (.076, .01, .035), "black", .004), "chest")
    g(box((.1, .14, 1.4), (.055, .035, .09), "black", .008), "chest"); g(rod((.12, .14, 1.44), (.125, .13, 1.57), .004, .003, "black", 8), "chest")
    g(box((0, -.185, 1.33), (.26, .12, .33), "vest", .035), "chest"); g(box((0, -.25, 1.27), (.2, .05, .16), "vest", .02), "chest")
    # a bedroll on top of the pack, so there's something behind the shoulders from the front
    g(rod((-.18, -.2, 1.545), (.18, -.2, 1.545), .062, .062, "vest", 12), "chest")
    for x in (-.11, .11): g(rod((x - .012, -.2, 1.545), (x + .012, -.2, 1.545), .066, .066, "black", 12), "chest")
    g(box((0, 0, 1.02), (.33, .255, .05), "black", .01), "hips")
    for sx in (-1, 1): g(box((sx * .17, .01, .98), (.05, .11, .12), "vest", .014), "hips")
    shell([((0, -.012, 1.72), (0, -.01, 1.735), .124, .122), ((0, -.04, 1.67), (0, -.02, 1.7), .115, .118)], "helmet", ((0, .16, 1.585), (.4, .25, .2)), 1500)
    visor(((1.625, .103), (1.632, .117), (1.678, .119), (1.686, .108)))
    g(box((0, .122, 1.742), (.05, .025, .035), "black", .005), "head")
    for sx, s in sides:
        g(blob([((sx * .118, -.0, 1.655), (sx * .128, -.0, 1.655), .042, .036)], "black", .008, 2, 300), "head")
        g(blob([((sx * .115, .062, .53), (sx * .115, .062, .49), .056, .052)], "black", .01, 2, 320), f"shin{s}")
        g(blob([((sx * .2, -.01, 1.45), (sx * .25, -.015, 1.4), .078, .068)], "vest", .012, 3, 360), f"upperArm{s}")

    # ---- Nobody: a shirt, a belt and pockets
    kit[0] = "none"
    slim(); belt(); ring(1.54, .078, .072, .013, "vest", "chest")
    g(sheet([[torso(a, z, .02) for a in range(-180, 181, 30)] for z in (1.05, 1.2, 1.33, 1.46)], "vest", .012), trunk); g(egg((0, -.008, 1.475), (.16, .115, .06), "vest", 12), "chest")
    for sx, s in sides:
        g(egg((sx * .2, -.01, 1.455), (.085, .095, .065), "vest", 10), "chest"); g(rod((sx * .2, -.01, 1.43), (sx * .285, -.015, 1.335), .076, .067, "vest", 10), f"upperArm{s}")
        g(box((sx * .075, -.108, .96), (.09, .014, .09), "vest", .004), "hips"); g(box((sx * .2, .005, .8), (.016, .1, .11), "vest", .004), f"thigh{s}")

    # ---- Reel: a cable rig. A drum of line and a launcher on each hip, the gas that drives them slung across the back, and the straps that take the pull
    kit[0] = "grapple"
    slim(); belt("black", .06); ring(1.712, .108, .114, .005, "black", "head", wide=.034)
    # the headband is knotted at the back and its ends hang clear of the bottle
    g(egg((0, -.128, 1.712), (.024, .016, .024), "black", 8), "head")
    g(sheet([[(-.022, -.13, 1.718), (0, -.13, 1.7)], [(-.062, -.172, 1.63), (-.036, -.178, 1.615)]], "black", .01), "head")
    g(sheet([[(0, -.13, 1.7), (.022, -.13, 1.718)], [(-.016, -.182, 1.6), (.01, -.186, 1.6)]], "black", .01), "head")
    for sx, s in sides:
        t = [i / 8 for i in range(9)]; top = [(sx * .13, -.05, 1.5), (sx * .135, 0, 1.52), (sx * .13, .05, 1.5)]
        g(hose(top + [torso(sx * (38 - 100 * k), 1.45 - .4 * k, .008) for k in t], .006, "black", 6, wide=.04, about=over), trunk)
        g(hose([torso(sx * 148, 1.45 - .4 * k, .008) for k in t[::2]], .006, "black", 6, wide=.04), trunk)
        for z, r in ((.84, .103), (.7, .092)):
            cx = sx * (.1 + (.93 - z) * .0375); g(hose([(cx + math.cos(a) * r, math.sin(a) * r + .006, z) for a in [i / 12 * math.tau for i in range(12)]], .006, "black", 6, wide=.036, closed=True, about=(cx, .006)), f"thigh{s}")
        g(hose([(sx * .197, .005, 1.0), (sx * .205, .006, .92), (sx * .211, .006, .84), (sx * .2, .006, .7)], .006, "black", 6, wide=.036), lambda p, s=s: {"hips": 1} if p.z > .95 else {f"thigh{s}": 1})
        # line wound between two cheeks, under a guard, so it is a reel and not a wheel
        for x0, x1, r, m in ((.186, .2, .106, "steel"), (.2, .266, .09, "black"), (.266, .272, .106, "steel"), (.272, .28, .096, "black")): g(rod((sx * x0, -.03, .99), (sx * x1, -.03, .99), r, r, m, 16), "hips")
        g(rod((sx * .28, -.03, .99), (sx * .292, -.03, .99), .03, .024, "steel", 10), "hips"); g(hose([(sx * .233, .05, .955), (sx * .24, .15, .99), (sx * .249, .245, 1.035)], .009, "black", 6), "hips")
        g(box((sx * .233, -.05, 1.088), (.125, .2, .05), "vest", .012), "hips"); g(box((sx * .233, -.142, 1.02), (.125, .04, .15), "vest", .012), "hips"); g(box((sx * .289, -.05, 1.04), (.014, .2, .13), "vest", .005), "hips")
        g(rod((sx * .236, .04, 1.05), (sx * .248, .24, 1.07), .036, .03, "black", 10), "hips"); g(rod((sx * .248, .24, 1.07), (sx * .25, .268, 1.073), .042, .042, "steel", 10), "hips"); g(rod((sx * .25, .268, 1.073), (sx * .253, .345, 1.081), .02, .003, "steel", 8), "hips")
        for a in (0, 120, 240): g(turned(rod((0, 0, .02), (.0, -.035, .05), .006, .002, "steel", 5), (sx * .251, .296, 1.076), a, "Y"), "hips")
    # one long bottle from the left hip to over the right shoulder, feeding both drums from its low end
    A, Z = Vector((-.2, -.205, 1.12)), Vector((.205, -.215, 1.6)); g(rod(A, Z, .062, .062, "steel", 12), "chest"); g(egg(Z, (.062, .062, .062), "steel", 12), "chest"); g(egg(A, (.062, .062, .062), "steel", 12), "chest"); g(rod(A + (A - Z) * .09, A + (A - Z) * .16, .032, .028, "black", 8), "chest")
    for k in (.28, .7): g(rod(A + (Z - A) * (k - .025), A + (Z - A) * (k + .025), .068, .068, "black", 12, 0), "chest")
    g(hose([A + (A - Z) * .14, (-.275, -.16, 1.07), (-.25, -.13, 1.07)], .013, "black", 6), "hips"); g(hose([A + (A - Z) * .14] + [torso(a, 1.05, .034) for a in (-150, 180, 150, 125)] + [(.235, -.13, 1.07)], .013, "black", 6), "hips")
    g(box((0, .128, 1.262), (.06, .02, .06), "steel", .004), "spine")

    # ---- Skip: a hood, a long coat and the balls that open the way, in cups on the belt
    kit[0] = "blink"
    visor(((1.632, .092), (1.638, .1), (1.676, .102), (1.682, .094)))
    shell([((0, -.012, 1.69), (0, -.012, 1.705), .122, .12), ((0, -.03, 1.6), (0, -.02, 1.66), .112, .116), ((0, -.05, 1.7), (0, -.14, 1.64), .1, .06)], "vest", ((0, .17, 1.64), (.172, .25, .17)), 1100)
    g(sheet([[((.118 + .03 * j) * math.sin(math.radians(a)), (.1 + .03 * j) * math.cos(math.radians(a)) - .012, 1.58 - .05 * j) for a in range(-160, 161, 32)] for j in range(3)], "vest", .014), "chest")
    for sx, s in sides:
        # the front of each half goes where its leg goes, and the back hangs from the hips
        rows = [[((.2 + .02 * j) * math.sin(a) * sx, (.137 + .02 * j) * math.cos(a) - .004 - .006 * j, 1.07 - .123 * j) for a in [math.radians(20 + 157 * i / 9) for i in range(10)]] for j in range(5)]
        hang = lambda p, s=s: (lambda k: {f"thigh{s}": k, "hips": 1 - k})((.95 if p.y > -.03 else .55) * ramp(p.z, 1.0, .72))
        g(sheet(rows, "vest", .014), hang); g(hose(rows[-1], .011, "black", 6), hang)
        g(sheet([[torso(sx * a, z, .024) for a in (5, 30, 60, 90, 120, 150, 180)] for z in (1.07, 1.2, 1.33, 1.46)], "vest", .012), trunk)
        g(egg((sx * .205, -.01, 1.455), (.092, .1, .07), "vest", 10), "chest")
    belt("black", .06, .042)
    for a in (-128, -64, 64, 128):
        c = torso(a, 1.05, .075); g(egg(c, (.052, .052, .052), "visor", 12), "hips"); g(rod((c[0], c[1], c[2] - .064), (c[0], c[1], c[2] - .012), .03, .06, "black", 10), "hips"); g(rod(torso(a, 1.02, .02), (c[0], c[1], c[2] - .04), .02, .02, "black", 6), "hips")

    # ---- Shift: the heavy one. Plate on the shoulders, a cold plant on the back and a line from it to the fist that lays the wall
    kit[0] = "wall"
    shell([((0, -.012, 1.72), (0, -.01, 1.735), .13, .128), ((0, -.03, 1.63), (0, -.015, 1.7), .124, .127)], "helmet", ((0, .16, 1.655), (.19, .25, .046)), 1400)
    visor(((1.634, .104), (1.639, .112), (1.671, .112), (1.676, .104)), 62)
    g(box((0, .118, 1.694), (.21, .04, .026), "helmet", .006), "head"); g(box((0, .112, 1.595), (.1, .05, .058), "helmet", .01), "head"); ring(1.535, .135, .125, .03, "vest", "chest")
    for x in (-.024, 0, .024): g(box((x, .138, 1.595), (.01, .006, .04), "black", 0), "head")
    v = blob([((-.11, 0, 1.42), (.11, 0, 1.42), .148, .148), ((-.1, 0, 1.17), (.1, 0, 1.17), .132, .132), ((-.11, 0, 1.3), (.11, 0, 1.3), .146, .146)], "vest", .016, 3, 1100, "vest"); squash(v, (0, 0, 1.3), (1.03, .98, 1)); g(v, "chest")
    g(box((0, .158, 1.37), (.26, .04, .17), "helmet", .01), "chest"); g(box((0, 0, 1.02), (.36, .27, .07), "black", .012), "hips")
    # the plant: a case with a radiator on its back, a finned drum across it and two stacks that stand either side of the neck
    g(box((0, -.2, 1.31), (.3, .13, .36), "helmet", .014), "chest")
    for i in range(3): g(box((0, -.27, 1.17 + i * .034), (.24, .012, .016), "black", 0), "chest")
    g(rod((-.19, -.3, 1.36), (.19, -.3, 1.36), .07, .07, "steel", 12), "chest")
    for x in (-.18, .18): g(rod((x - .012, -.3, 1.36), (x + .012, -.3, 1.36), .094, .094, "steel", 12), "chest")
    for a in (20, 65, 110, 155): g(turned(box((0, 0, .076), (.33, .01, .026), "black", 0), (0, -.3, 1.36), a, "X"), "chest")
    for x in (-.105, .105): g(rod((x, -.215, 1.48), (x, -.215, 1.64), .034, .034, "black", 10), "chest"); g(rod((x, -.215, 1.64), (x, -.215, 1.655), .04, .04, "steel", 10), "chest")
    g(hose([(.19, -.3, 1.36), (.25, -.22, 1.37), (.3, -.1, 1.35), (.36, -.085, 1.27), (.41, -.08, 1.2), (.445, -.055, 1.165)], .018, "black", 6), lambda p: {"chest": 1} if p.x < .23 else {"upperArmR": 1} if p.x < .385 else {"foreArmR": 1})
    for sx, s in sides:
        # three hard plates, each tucked under the one above
        for c, size, lean, bone in (((.25, -.012, 1.522), (.23, .28, .03), 16, "chest"), ((.325, -.012, 1.462), (.15, .25, .028), 44, "chest"), ((.345, -.012, 1.378), (.12, .22, .026), 66, f"upperArm{s}")): g(turned(box((0, 0, 0), size, "helmet", .005), (sx * c[0], c[1], c[2]), sx * lean, "Y"), bone)
        g(box((sx * .165, -.012, 1.56), (.028, .25, .06), "helmet", .005), "chest")
        g(rod((sx * .395, -.016, 1.208), (sx * .53, .016, 1.066), .078, .07, "helmet", 10), f"foreArm{s}"); g(rod((sx * .43, -.008, 1.17), (sx * .455, -.002, 1.144), .084, .084, "black", 10), f"foreArm{s}"); g(box((sx * .59, .04, 1.0), (.08, .095, .08), "helmet", .014), f"hand{s}")
        g(blob([((sx * .115, .066, .54), (sx * .115, .066, .48), .07, .064)], "black", .011, 2, 300), f"shin{s}"); g(rod((sx * .117, .0, .44), (sx * .12, -.026, .1), .092, .09, "helmet", 10), f"shin{s}")
        g(box((sx * .125, .035, .07), (.13, .32, .11), "helmet", .02), f"foot{s}"); g(box((sx * .2, .005, .79), (.04, .14, .24), "helmet", .01), f"thigh{s}")
        cx = sx * .105; g(hose([(cx + math.cos(a) * .105, math.sin(a) * .1 + .006, .8) for a in [i / 12 * math.tau for i in range(12)]], .006, "black", 6, wide=.04, closed=True, about=(cx, .006)), f"thigh{s}")

    # ---- Sonar: ears, a dish held up to the sky and the set that listens
    kit[0] = "pulse"
    slim(); belt()
    for sx, s in sides:
        g(rod((sx * .092, -.002, 1.655), (sx * .142, -.002, 1.655), .052, .046, "black", 12), "head"); g(rod((sx * .142, -.002, 1.655), (sx * .15, -.002, 1.655), .03, .026, "steel", 10), "head")
        g(hose([torso(sx * 40, 1.2, .008), torso(sx * 40, 1.33, .008), torso(sx * 38, 1.45, .008), (sx * .13, .05, 1.5), (sx * .135, 0, 1.52), (sx * .13, -.05, 1.5), torso(sx * 150, 1.44, .008)], .006, "black", 6, wide=.045, about=over), "chest")
    g(hose([(math.sin(a) * .112, -.004, 1.655 + math.cos(a) * .122) for a in [math.radians(-66 + 132 * i / 8) for i in range(9)]], .007, "black", 6, wide=.03, about=(0, -1)), "head")
    g(hose([(-.13, .0, 1.63), (-.125, .07, 1.6), (-.07, .115, 1.585)], .005, "black", 5), "head"); g(egg((-.06, .118, 1.585), (.014, .012, .012), "black", 8), "head")
    g(box((0, -.2, 1.3), (.27, .13, .34), "vest", .02), "chest"); g(box((0, -.272, 1.34), (.2, .02, .12), "black", .006), "chest"); g(box((.08, .14, 1.3), (.09, .05, .1), "vest", .01), "chest"); g(box((-.085, .14, 1.31), (.07, .04, .08), "black", .008), "chest")
    for i in range(3): g(rod((-.07 + i * .05, -.285, 1.38), (-.07 + i * .05, -.297, 1.38), .012, .01, "steel", 8), "chest")
    # the whip stands on the outer corner of the set and leans out, so from the front it is beside the head and not on it
    g(rod((.115, -.24, 1.46), (.122, -.246, 1.53), .022, .018, "black", 8), "chest"); g(rod((.122, -.246, 1.53), (.205, -.31, 1.86), .011, .007, "black", 6), "chest"); g(egg((.206, -.311, 1.865), (.014, .014, .014), "steel", 8), "chest")
    # the dish, on a mast behind the left shoulder and tipped up, high enough to stand clear of the head from the side
    D = (-.26, -.3, 1.68); g(hose([(-.1, -.23, 1.44), (-.2, -.27, 1.5), D], .014, "black", 6), "chest")
    dish = [lathe([(0, .014), (.008, .07), (.027, .115), (.045, .14), (.05, .14), (.038, .115), (.018, .07), (.012, .014)], 0, 0, 0, "steel", 16), rod((0, .005, 0), (0, .11, 0), .007, .005, "black", 6), egg((0, .115, 0), (.018, .018, .018), "black", 8), rod((0, -.03, 0), (0, .004, 0), .03, .036, "black", 8)]
    dish += [turned(rod((.02, -.018, 0), (.139, .038, 0), .007, .006, "black", 5), (0, 0, 0), a, "Y") for a in (45, 135, 225, 315)]
    for part in dish: g(turned(turned(part, (0, 0, 0), 55), D, 35, "Z"), "chest")
    g(turned(box((0, 0, 0), (.085, .06, .016), "black", .004), (-.455, -.002, 1.16), -47, "Y"), "foreArmL")

    # ---- Gust: light. Two fans to go up on, and a glider furled on its two spars to come down on
    kit[0] = "updraft"
    shell([((0, -.012, 1.7), (0, -.012, 1.715), .116, .114), ((0, -.03, 1.63), (0, -.02, 1.68), .106, .11)], "vest", ((0, .17, 1.585), (.4, .25, .17)), 800)
    # goggles: one frame, two lenses and the strap that holds them on
    ring(1.66, .118, .124, .005, "black", "head", wide=.024); g(box((0, .104, 1.66), (.176, .034, .064), "black", .012), "head")
    for sx, s in sides:
        g(egg((sx * .043, .12, 1.66), (.03, .008, .02), "visor", 10), "head")
        g(box((sx * .108, -.005, 1.61), (.02, .08, .09), "vest", .008), "head")
        g(hose([torso(sx * 35, 1.22, .008), torso(sx * 35, 1.35, .008), torso(sx * 36, 1.45, .008), (sx * .13, .05, 1.5), (sx * .135, 0, 1.52), (sx * .13, -.05, 1.5), torso(sx * 150, 1.44, .008)], .006, "black", 6, wide=.04, about=over), "chest")
        # a fan in a deep shroud, facing back and a little down, so you see the blades from behind
        C = (sx * .115, -.285, 1.2); fan = [band(circle(.08, 0, 16), -.06, .06, .022, "helmet"), rod((0, -.06, 0), (0, -.045, 0), .09, .09, "black", 16), rod((0, -.045, 0), (0, .05, 0), .03, .01, "steel", 8)]
        fan += [turned(box((.047, .012, 0), (.066, .006, .036), "steel", 0), (0, 0, 0), i * 60, "Y") for i in range(6)]
        for part in fan: g(turned(part, C, 200), "chest")
        # a spar on a hinge, with the cloth rolled along it and tied down
        A, Z = Vector((sx * .07, -.25, 1.32)), Vector((sx * .33, -.42, 1.84)); at = lambda k: A + (Z - A) * k; g(rod(A, Z, .012, .01, "steel", 6), "chest"); g(egg(Z, (.018, .018, .018), "steel", 8), "chest"); g(box(A, (.05, .05, .05), "black", .008), "chest")
        g(rod(at(.08), at(.84), .04, .022, "cloth", 10), "chest")
        for k in (.18, .45, .72): g(rod(at(k - .012), at(k + .012), .045 - .024 * k, .045 - .024 * k, "black", 10, 0), "chest")
    g(box((0, -.2, 1.3), (.22, .11, .3), "vest", .02), "chest"); g(hose([torso(a, 1.3, .008) for a in range(0, 360, 25)], .006, "black", 6, wide=.04, closed=True), "chest"); belt()
    ring(1.545, .1, .09, .034, "cloth", "chest", seg=7)
    g(sheet([[(-.035, -.1, 1.56), (.035, -.1, 1.56)], [(-.045, -.17, 1.52), (.04, -.17, 1.52)], [(-.055, -.265, 1.45), (.03, -.265, 1.455)], [(-.065, -.268, 1.3), (.02, -.268, 1.32)]], "cloth", .012), "chest")

    arm = bpy.data.armatures.new("rig"); ao = bpy.data.objects.new("rig", arm); bpy.context.collection.objects.link(ao)
    bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode="EDIT")
    parent = {"spine": "hips", "chest": "spine", "head": "chest"}
    for s in "LR": parent.update({f"upperArm{s}": "chest", f"foreArm{s}": f"upperArm{s}", f"hand{s}": f"foreArm{s}", f"thigh{s}": "hips", f"shin{s}": f"thigh{s}", f"foot{s}": f"shin{s}"})
    for n, (a, b) in J.items(): e = arm.edit_bones.new(n); e.head = a; e.tail = b
    for n, p in parent.items(): arm.edit_bones[n].parent = arm.edit_bones[p]
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT"); body.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active = ao
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    print("BODY groups", len(body.vertex_groups), "weighted", sum(1 for v in body.data.vertices if v.groups), "/", len(body.data.vertices))
    for name, parts in kits.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in parts: o.select_set(True)
        if name == "body": body.select_set(True); bpy.context.view_layer.objects.active = body; bpy.ops.object.join(); o = body
        else: bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = parts[0]; o.parent = ao; o.modifiers.new("a", "ARMATURE").object = ao
        o.name = o.data.name = name; print("KIT", name, "tris", sum(len(p.vertices) - 2 for p in o.data.polygons), "materials", sorted({s.name for s in o.material_slots}))
    # the server and the tests only want the bones, and read soldier.glb with nothing to unpack it. The game draws from cast.glb, which is packed
    for file, names in (("soldier.glb", ("rig", "body", "plain")), ("cast.glb", None)):
        for o in bpy.data.objects: o.select_set(names is None or o.name in names)
        bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, file), export_format="GLB", export_yup=True, export_apply=False, export_texcoords=False, export_skins=True, export_animations=False, use_selection=True)
    subprocess.run(["bun", os.path.join(os.path.dirname(__file__), "../squeeze.ts"), os.path.join(OUT, "cast.glb")], check=True)

# ---------------------------------------------------------------- gear: knives, grenades and rifle parts, each its own node in one file
def blade(spine, edge, t, mat="steel", grind=.55):
    """spine and edge are matching (y,z) lists from guard to tip; flats run from the spine to `grind`, then taper to nothing"""
    bm = bmesh.new(); rows = []
    for i, (s, e) in enumerate(zip(spine, edge)):
        k = t * (1 - .75 * (i / (len(spine) - 1)) ** 3); m = tuple(s[j] + (e[j] - s[j]) * grind for j in (0, 1))
        rows.append([bm.verts.new(v) for v in ((-k, *s), (-k, *m), (0, *e), (k, *m), (k, *s))])
    for a, b in zip(rows, rows[1:]):
        for i in range(5): bm.faces.new((a[i], a[(i + 1) % 5], b[(i + 1) % 5], b[i]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1]); return mk("p", bm, mat, smooth=False)

def arc(c, r, a0, a1, n): return [(c[0] + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r, c[1] + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r) for i in range(n + 1)]

def knives():
    """Handles stand upright through the origin, the edge faces forward."""
    # KA-BAR: stacked leather rings, straight guard, clip point with a fuller
    b = [lathe([(-.058 + i * .0112, .0118 + .0022 * math.sin(i / 9 * math.pi)) for i in range(10)], 0, 0, 0, "wood", 20)]
    for i in range(9): b.append(lathe([(0, .0122 + .0022 * math.sin((i + .5) / 9 * math.pi)), (.0012, .0122 + .0022 * math.sin((i + .5) / 9 * math.pi))], -.0535 + i * .0112, 0, 0, "black", 20))
    b += [lathe([(0, .011), (.002, .0142), (.009, .0142), (.011, .012)], -.069, 0, 0, "black", 24)]
    for o in b: o.data.transform(Matrix.Rotation(math.radians(90), 4, "X"))
    b += [box((0, .002, .047), (.013, .062, .0055), "black", .002)]
    b += [blade([(-.0165, .05), (-.0165, .1), (-.0165, .15), (-.012, .178), (-.003, .2), (.006, .222)], [(.0165, .05), (.0165, .1), (.0165, .15), (.0158, .178), (.013, .2), (.0065, .2225)], .0024, "steel", .62)] + [box((sx * .0024, -.008, .105), (.0006, .0055, .09), "black", .0002) for sx in (-1, 1)]
    join(b, "kabar")
    # karambit: finger ring on top, hooked blade out of the bottom of the fist
    ring = [(0 + math.cos(a / 24 * math.tau) * .0185, .066 + math.sin(a / 24 * math.tau) * .0185) for a in range(24)]; hole = [(math.cos(a / 24 * math.tau) * .0118, .066 + math.sin(a / 24 * math.tau) * .0118) for a in range(24)]
    b = [plate(ring, -.0035, .0035, "steel", .0014, [hole]), plate([(-.011, .052), (.011, .052), (.0145, .03), (.0105, .012), (.014, -.01), (.0105, -.032), (.0155, -.056), (-.0125, -.06), (-.015, -.03), (-.013, 0), (-.0145, .03)], -.0085, .0085, "black", .004)]
    b += [rod((sx * .0075, 0, z), (sx * .0092, 0, z), .0032, .0032, "steel", 12, .0003) for sx in (-1, 1) for z in (.034, -.038)]
    n, hook = 14, arc((.078, -.058), .0925, 178, 268, 14)
    b += [blade(hook, [(.078 + (y - .078) * k, -.058 + (z + .058) * k) for i, (y, z) in enumerate(hook) for k in [1 - .3 * (1 - (i / n) ** 1.8)]], .0022, "steel", .5)]
    join(b, "karambit")
    # kukri: long forward-bent blade that swells before the tip
    b = [plate([(-.012, .046), (.012, .046), (.0135, .02), (.0115, -.01), (.0135, -.04), (.02, -.062), (-.02, -.062), (-.0125, -.04), (-.0112, -.01), (-.0125, .02)], -.0105, .0105, "wood", .007), box((0, 0, .049), (.024, .03, .008), "brass", .003), box((0, 0, -.064), (.024, .042, .005), "brass", .002)] + [lathe([(0, .0128), (.002, .0128)], z, 0, 0, "black", 20) for z in (.004, .01)]
    for o in b[-2:]: o.data.transform(Matrix.Rotation(math.radians(90), 4, "X"))
    b += [blade([(-.012, .053), (-.0145, .09), (-.0165, .125), (-.0075, .16), (.0085, .195), (.0265, .23), (.0415, .258), (.054, .28)], [(.012, .053), (.0075, .075), (.0095, .105), (.0245, .14), (.0435, .175), (.0585, .21), (.0635, .245), (.0555, .281)], .0034, "steel", .6)]
    join(b, "kukri")
    stand = lambda os: [o.data.transform(Matrix.Rotation(math.radians(90), 4, "X")) for o in os]
    # machete: a long, straight-backed blade that swells toward a clipped tip, on a plain scale handle
    b = [plate([(-.0125, .058), (.0125, .058), (.0145, .03), (.0125, -.005), (.0155, -.045), (.0125, -.085), (-.0135, -.085), (-.0125, -.045), (-.0115, -.005), (-.0135, .03)], -.0085, .0085, "wood", .006), box((0, 0, .06), (.022, .026, .006), "black", .002), box((0, 0, -.087), (.026, .03, .008), "black", .003)]
    b += [rod((-.0105, 0, z), (.0105, 0, z), .0032, .0032, "brass", 12, .0003) for z in (-.055, -.0, .035)]
    b += [blade([(-.012, .063), (-.012, .16), (-.012, .27), (-.012, .34), (-.004, .385), (.016, .412)], [(.026, .063), (.034, .16), (.046, .27), (.054, .34), (.046, .385), (.0165, .4125)], .0021, "steel", .7)]
    join(b, "machete")
    # baseball bat: turned from one piece of ash with a knob, taped grip and a fat barrel
    prof = [(-.127, .002), (-.125, .011), (-.118, .0195), (-.108, .0222), (-.097, .0185), (-.086, .0138), (.12, .0148), (.25, .0195), (.4, .0275), (.52, .0338), (.62, .0358), (.7, .0348), (.745, .0275), (.767, .0155), (.774, .002)]
    b = [lathe(prof, 0, 0, 0, "wood", 32), lathe([(-.083, .0152), (.118, .0152)], 0, 0, 0, "black", 28), lathe([(.52, .0342), (.526, .0342)], 0, 0, 0, "black", 28)]
    stand(b); join(b, "bat")
    # hammer: a claw hammer with a hickory handle and a rubbered end
    b = [lathe([(-.12, .002), (-.118, .0125), (-.11, .0155), (-.1, .0148), (-.04, .0128), (.08, .0112), (.16, .0118), (.205, .0135), (.226, .0135)], 0, 0, 0, "wood", 24), lathe([(-.122, .002), (-.12, .016), (-.065, .0162), (-.062, .0148)], 0, 0, 0, "rubber", 24)]
    stand(b)
    b += [lathe([(-.035, .0155), (.0, .0158), (.04, .0152), (.058, .0172), (.078, .0158), (.0805, .002)], 0, 0, .228, "steel", 24)]
    b += [plate([(-.036, .206), (-.036, .252), (-.075, .246), (-.105, .226), (-.112, .21), (-.078, .2175), (-.04, .212)], -.0075, .0075, "steel", .003), box((0, -.026, .228), (.034, .02, .036), "steel", .004)]
    join(b, "hammer")
    # hockey stick: a long taped shaft, and a blade swung forward off the end of it
    b = [rod((0, 0, -.13), (0, 0, .66), .0128, .0112, "wood", 20, .0008), rod((0, 0, -.13), (0, 0, .105), .0138, .0138, "black", 20, .0006), box((0, .0, -.13), (.03, .03, .004), "black", .002)]
    b += [plate([(-.011, 0.560), (.011, 0.560), (.012, 0.650), (.075, 0.655), (.2, 0.652), (.268, 0.660), (.282, 0.685), (.268, 0.710), (.2, 0.718), (.075, 0.722), (.011, 0.750), (-.011, 0.750)], -.0058, .0058, "wood", .004)]
    join(b, "hockey_stick")
    # glass bottle, held by the neck: a plain amber beer bottle with a paper label, and the same neck with the body gone and a ragged edge
    NECK = [(-.05, .004), (-.05, .0118), (-.047, .0128), (-.042, .0128), (-.0405, .0108), (-.03, .0102), (.04, .0105)]
    body = NECK + [(.05, .0125), (.062, .0185), (.076, .0255), (.088, .0292), (.094, .0298), (.225, .0298), (.2315, .027), (.2345, .018), (.2352, .004)]
    b = [lathe(body, 0, 0, 0, "amber", 32), lathe([(.116, .0304), (.172, .0304)], 0, 0, 0, "paper", 32), lathe([(.13, .0308), (.134, .0308)], 0, 0, 0, "accent", 32)]
    stand(b); join(b, "bottle")
    b = [lathe(NECK + [(.0455, .0118), (.0475, .0128), (.0475, .004)], 0, 0, 0, "amber", 32)]
    for i, h in enumerate((.021, .034, .016, .029, .012, .031, .019, .026, .014)):
        w = .0068 + .0016 * (i % 3); a = i / 9 * math.tau; t = plate([(.045, -w), (.045, w), (.045 + h, w * (.55 if i % 2 else -.55))], .0108, .0124, "amber", 0)
        t.data.transform(Matrix.Rotation(a, 4, "Y")); b.append(t)
    stand(b); join(b, "bottle_broken")

def grenades():
    """Each stands upright on its own centre."""
    up = lambda pts, mat, seg=28: lathe([(-z, r) for z, r in reversed(pts)], 0, 0, 0, mat, seg)
    def fuze(z, lever=.062):
        """striker body, spoon down the side, pin and ring"""
        return [plate([(-.0085, z - .002), (.0085, z - .002), (.0085, z + .014), (-.004, z + .018), (-.0085, z + .014)], -.0065, .0065, "steel", .0015), plate([(.006, z + .0165), (.014, z + .015), (.0265, z + .002), (.0325, z - .018), (.0325, z - lever), (.0308, z - lever), (.0308, z - .018), (.0248, z + .001), (.0135, z + .0125), (.006, z + .0135)], -.0055, .0055, "steel", .0006), rod((-.011, .002, z + .009), (.011, .002, z + .009), .0013, .0013, "steel", 8, .0002), plate([(math.cos(a / 20 * math.tau) * .0125 + .002, z + .009 - .013 + math.sin(a / 20 * math.tau) * .0125) for a in range(20)], .0105, .0122, "steel", .0004, [[(math.cos(a / 20 * math.tau) * .0104 + .002, z + .009 - .013 + math.sin(a / 20 * math.tau) * .0104) for a in range(20)]])]
    def stand(o): o.data.transform(Matrix.Rotation(math.radians(-90), 4, "X")); return o
    # M67: the round one, olive with a yellow line
    ball = [(.0325 * -math.cos(i / 14 * math.pi) * .98, max(.004, .0325 * math.sin(i / 14 * math.pi))) for i in range(15)]
    b = [stand(up(ball, "paint")), stand(up([(.0045, .0331), (.0075, .0322)], "accent")), stand(up([(.029, .0125), (.031, .0135), (.038, .0135), (.039, .011)], "steel"))] + fuze(.04, .066); join(b, "frag")
    # impact: small ribbed ball with a red cap
    b = [stand(up([(z * .86, r * .86) for z, r in ball], "black")), stand(up([(.024, .0125), (.026, .015), (.036, .015), (.038, .013)], "accent"))] + [stand(up([(z, .0283 * math.sqrt(max(0, 1 - (z / .0283) ** 2)) + .0008), (z + .002, .0283 * math.sqrt(max(0, 1 - ((z + .002) / .0283) ** 2)) + .0008)], "steel")) for z in (-.014, -.001, .012)]; join(b, "impact")
    # M18 smoke can
    b = [stand(up([(-.056, .026), (-.054, .0295), (-.05, .0295), (-.048, .0285), (.046, .0285), (.048, .0295), (.052, .0295), (.054, .026)], "paint")), stand(up([(.028, .0288), (.04, .0288)], "accent")), stand(up([(.053, .011), (.06, .011)], "steel"))] + fuze(.061, .09); join(b, "smoke")
    # M84 stun: hex caps with holes through a thin body
    b = [stand(up([(-.05, .0165), (.05, .0165)], "black"))] + [stand(up([(z, .023), (z + .002, .025), (z + .012, .025), (z + .014, .023)], "steel", 6)) for z in (-.06, .046)] + [rod((math.cos(a / 6 * math.tau + .52) * .012, math.sin(a / 6 * math.tau + .52) * .012, z), (math.cos(a / 6 * math.tau + .52) * .0225, math.sin(a / 6 * math.tau + .52) * .0225, z), .0052, .0052, "black", 12, .0003) for a in range(6) for z in (-.026, 0, .026)] + [stand(up([(-.005, .017), (.005, .017)], "accent"))] + fuze(.062, .085); join(b, "stun")

IRON_LEN, IRON_SIDE, IRON_EYE = .17, .058, .16  # sight radius; how far a side pair stands off the rail; eye relief behind the rear sight
SIDE_DOT, SIDE_ACOG = .056, .046  # how far a side sight stands off the rail, enough to clear a scope
def parts():
    """Optics sit on z=0 with the shooter behind them. Muzzle parts start at y=0. Under-barrel parts hang from z=0."""
    join([lathe([(0, .0125), (.003, .0172), (.012, .0172), (.014, .0185), (.02, .0195), (.196, .0195), (.2, .018), (.2, .006)], 0, 0, 0, "black", 32)] + [lathe([(0, .0197), (.0025, .0197)], .034 + i * .024, 0, 0, "rubber", 32) for i in range(7)], "suppressor")
    join(brake(0, 0, .0205, .078, 4, 1.08) + [box((0, .043, .0165), (.012, .046, .01), "black", .002)], "brake")
    # micro red dot: a hooded window with nothing in the way
    frame = [(-.0185, .012), (.0185, .012), (.0185, .036), (.0145, .043), (-.0145, .043), (-.0185, .036)]; win = [(-.0155, .0148), (.0155, .0148), (.0155, .035), (.0128, .0402), (-.0128, .0402), (-.0155, .035)]
    def dot():
        f = plate(frame, .01, .024, "black", .0012, [win]); g = plate(win, .02, .0212, "lens", .0002)
        for o in (f, g): o.data.transform(Matrix.Rotation(math.radians(90), 4, "Z"))
        return [f, box((0, .018, .007), (.034, .062, .013), "black", .003), box((0, .018, -.001), (.026, .05, .007), "steel", .0015), rod((.017, .02, .008), (.0215, .02, .008), .0075, .0075, "steel", 18)], [g]
    b, g = dot(); join(b, "reddot"); join(g, "reddot_glass"); empty("reddot_sight", (0, 0, .0275))
    # ACOG: fat stubby body, fibre strip on top, tapered eyepiece
    z = .034; acog = lambda: [lathe([(0, .0145), (.002, .0165), (.016, .0165), (.03, .0135), (.05, .0145), (.072, .0215), (.128, .0235), (.13, .0225)], -.05, 0, z, "black", 32), lathe([(-.001, .0135), (.001, .0135)], -.05, 0, z, "glass"), lathe([(.129, .021), (.1315, .021)], -.05, 0, z, "glass"), plate([(-.03, 0), (.055, 0), (.06, .016), (.05, z - .012), (-.02, z - .012), (-.034, .012)], -.0125, .0125, "black", .003), box((0, .012, z + .021), (.013, .062, .008), "black", .002), box((0, .012, z + .0255), (.0045, .05, .0035), "accent", .001), rod((0, .004, z), (.024, .004, z), .008, .008, "black", 18), rod((.012, .014, .004), (.0225, .014, .004), .009, .009, "steel", 18)]
    join(acog(), "acog"); empty("acog_sight", (0, -.054, z))
    # side sights stand on an arm; the game leans the whole thing over to the right of the rail
    def lean(objs, lift, y0, y1):
        for o in objs: o.data.transform(Matrix.Translation((0, 0, lift)))
        y = (y0 + y1) / 2; return [box((0, y, lift / 2 - .003), (.009, y1 - y0, lift + .004), "black", .0015), box((0, y, 0), (.03, y1 - y0 + .008, .011), "steel", .002), rod((-.018, y, .001), (.018, y, .001), .0042, .0042, "steel", 14)]
    b, g = dot(); join(b + lean(b + g, SIDE_DOT, .002, .034), "sidedot"); join(g, "sidedot_glass"); empty("sidedot_sight", (0, 0, SIDE_DOT + .0275))
    b = acog(); join(b + lean(b, SIDE_ACOG, -.014, .03), "sideacog"); empty("sideacog_sight", (0, -.054, SIDE_ACOG + z))
    # iron sights: a rear sight at y=0 and a front sight IRON_LEN ahead, both set so the eye looks along z=rise. Thin blades on slim stalks, so all you see is the
    # notch or ring, the post, and a narrow stem under each: a notch plate with shoulders level with the post tip, or a thin ring round it with wings either side
    def irons(ring, rise, bar):
        circ = lambda r: [(math.cos(i / 28 * math.tau) * r, math.sin(i / 28 * math.tau) * r) for i in range(28)]; lo = -rise
        # a blade tapering from the rail up to just under the sight, edge-on to the eye so it reads as a hairline
        stem = lambda y, top, w: plate([(y - .006, lo), (y + .006, lo), (y + .0012, top), (y - .0012, top)], -w / 2, w / 2, "black", .0003)
        post = [box((0, IRON_LEN, -.003), (.0014, .0016, .006), "steel", .0002)]
        if ring:
            r = plate(circ(.0058), -.0006, .0006, "black", .0002, [circ(.0048)]); r.data.transform(Matrix.Rotation(math.radians(90), 4, "Z"))
            rear = [r, stem(0, -.0056, .0016)]
            front = [stem(IRON_LEN, -.006, .0018)] + post
        else:
            rear = [stem(0, -.0048, .0016), box((0, 0, -.0042), (.0085, .0014, .0012), "black", .0002)] + [box((sx * .0026, 0, -.0019), (.0031, .0014, .0035), "black", .0002) for sx in (-1, 1)]
            front = [stem(IRON_LEN, -.006, .0018)] + post + [box((0, IRON_LEN - .001, -.0003), (.0015, .0005, .0015), "accent", .0002)]
        base = [box((0, y, lo), (.011, .012, .005), "black", .0008) for y in (0, IRON_LEN)]
        objs = rear + front + base
        for o in objs: o.data.transform(Matrix.Translation((0, 0, rise)))
        return objs
    for n, ring in (("notch", False), ("ghost", True)):
        join(irons(ring, IRON_SIDE, True), n + "side"); empty(n + "side_sight", (0, -IRON_EYE, IRON_SIDE))
    # long-range: the big tube with a sunshade
    b0 = scope(-.2, .042, .46, .0178, .0315, turret=.0165, name="s1"); bpy.data.objects.remove(bpy.data.objects["sight"]); join([b0, lathe([(0, .0325), (.075, .0325), (.075, .0305)], .258, 0, .042, "black", 32), box((0, 0, -.001), (.026, .2, .007), "steel", .0015)], "longscope"); empty("longscope_sight", (0, -.204, .042))
    # under the barrel
    # the bipod: a clamp with a knuckle each side, and each leg a part of its own hinged at its knuckle, standing as it does braced, a rubber cap on its end. The game folds them forward along the barrel
    b = [box((0, 0, -.009), (.024, .04, .018), "black", .003)]
    for sx in (-1, 1):
        hinge = (sx * .013, 0, -.014); b += [rod((sx * .0085, 0, -.014), (sx * .0215, 0, -.014), .0062, .0062, "steel", 16)]
        leg = join([rod((sx * .016, .001, -.017), (sx * .075, .045, -.165), .0058, .0052, "steel", 14), rod((sx * .055, .03, -.115), (sx * .0815, .05, -.18), .0078, .0078, "black", 14), rod((sx * .08, .0489, -.1764), (sx * .0873, .0544, -.1942), .0092, .0104, "rubber", 16, .0025)], "bipod_leg" + ("L" if sx < 0 else "R"))
        origin(leg, hinge)
    join(b, "bipod")
    join([box((0, 0, -.005), (.026, .062, .01), "black", .002), plate([(-.02, -.008), (.02, -.008), (.0165, -.03), (.02, -.05), (.0165, -.085), (.012, -.095), (-.012, -.095), (-.0165, -.085), (-.02, -.05), (-.0165, -.03)], -.0145, .0145, "black", .006)] + [box((0, 0, -.028 - i * .013), (.0305, .034, .003), "rubber", .001) for i in range(5)], "foregrip")
    join([box((0, 0, -.004), (.024, .05, .008), "steel", .0015), box((0, 0, -.019), (.032, .07, .024), "black", .004), rod((-.007, .03, -.019), (-.007, .0375, -.019), .0062, .0062, "steel", 18), rod((.0085, .03, -.019), (.0085, .037, -.019), .0045, .0045, "accent", 14)], "laser"); empty("laser_eye", (-.007, .038, -.019))
    # Brown Bess: nothing was made to fit a musket, so these are stuck on with sticky tape. Origin is the belly of the forestock at y .46 on the musket (.0205 below the bore line).
    # The stock there is an oval about .03 wide and .035 tall, its middle .0183 above the origin. Each strip follows that oval and the part's own outline, a little crooked, and the end of it comes unstuck.
    SA, SB, SC = .0149, .0177, .0183
    def oval(a0, a1, off, n=18): return [((SA + off) * math.cos(math.radians(a0 + (a1 - a0) * k / n)), SC + (SB + off) * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]
    def strip(path, y0, y1, w, flap=0, name="p"):
        """a thin flat ribbon along a loop of (x, z) points that drifts from y0 to y1 as it goes round; the last stretch peels away from the surface"""
        pts = [path[0]]
        for a, b in zip(path, path[1:]):
            d = math.dist(a, b)
            for k in range(1, max(1, int(d / .0016)) + 1): pts.append((a[0] + (b[0] - a[0]) * k / max(1, int(d / .0016)), a[1] + (b[1] - a[1]) * k / max(1, int(d / .0016))))
        mid = (sum(q[0] for q in pts) / len(pts), sum(q[1] for q in pts) / len(pts)); bm = bmesh.new(); rows = []; n = len(pts); tail = max(1, int(flap / .0016))
        for i, (x, z) in enumerate(pts):
            lift = flap * ((i - (n - tail)) / tail) ** 1.6 * .45 if flap and i >= n - tail else 0; r = Vector((x - mid[0], z - mid[1])).normalized(); y = y0 + (y1 - y0) * i / (n - 1) + (lift * 1.2)
            c = Vector((x + r.x * lift, y, z + r.y * lift)); rows.append((bm.verts.new(c - Vector((0, w / 2, 0))), bm.verts.new(c + Vector((0, w / 2, 0)))))
        for (a, b), (c, d) in zip(rows, rows[1:]): bm.faces.new((a, b, d, c))
        return mk(name, bm, "tape", 0, 1, False)
    # under the forestock: round the oval, down the sides of the laser and across its bottom
    def laser_loop(off): w = .0158 + off; return oval(233.8, -53.8, off) + [(.0125 + off, .0013 + off), (w, -.0045), (w, -.0278 - off), (-w, -.0278 - off), (-w, -.0045), (-.0125 - off, .0013 + off)]
    taped = [strip(laser_loop(.0007), -.032, -.02, .011, .016), strip(laser_loop(.0014), .024, .01, .0105), strip(laser_loop(.0021), -.012, .004, .0075, .012)]
    join([box((0, 0, -.003), (.024, .05, .008), "steel", .0015), box((0, 0, -.0165), (.03, .07, .022), "black", .004), rod((-.007, .035, -.0165), (-.007, .0405, -.0165), .0062, .0062, "steel", 18), rod((.008, .035, -.0165), (.008, .0395, -.0165), .0045, .0045, "accent", 14)] + taped, "musket_laser"); empty("musket_laser_eye", (-.007, .041, -.0165))
    # the tracker is a phone standing on its end, screen to the back, in a clamp block on a pad against the right of the forestock. Its screen glows and shows a little arc
    def rounded(l, h, r): return arc((l / 2 - r, h / 2 - r), r, 0, 90, 5) + arc((-l / 2 + r, h / 2 - r), r, 90, 180, 5) + arc((-l / 2 + r, -h / 2 + r), r, 180, 270, 5) + arc((l / 2 - r, -h / 2 + r), r, 270, 360, 5)
    PY, PX, PZ = -.02, .056, .015
    face = lambda poly, t0, t1, mat, bev: (lambda o: (o.data.transform(Matrix.Rotation(math.radians(90), 4, "Z")), o)[1])(plate(poly, t0, t1, mat, bev))
    ph = [face(rounded(.052, .1, .007), -.004, .004, "black", .0012), face(rounded(.046, .091, .005), -.0049, -.0039, "screen", .0002)]
    ph += [rod((-.018 + .036 * k / 7, -.0052, -.022 + .034 * math.sin(math.pi * (k / 7) ** .85)), (-.018 + .036 * (k + 1) / 7, -.0052, -.022 + .034 * math.sin(math.pi * ((k + 1) / 7) ** .85)), .0009, .0009, "accent", 6, 0) for k in range(7)]
    ph += [rod((.018, -.0052, -.022), (.018, -.0058, -.022), .0026, .0026, "accent", 10, 0), rod((0, -.0045, .042), (0, -.0049, .042), .0028, .0028, "black", 10, 0), box((0, -.0045, .0455), (.014, .0008, .0022), "black", .0003)]
    for o in ph: o.data.transform(Matrix.Translation((PX, PY, PZ)) @ Matrix.Translation((-.03, 0, .03)) @ Matrix.Rotation(math.radians(5), 4, "Y") @ Matrix.Translation((.03, 0, -.03)))
    clamp = [box((.0172, PY, .0175), (.004, .05, .025), "black", .0008), box((.034, PY, .0315), (.036, .03, .027), "black", .0025)] + [rod((.026 + .016 * k, PY - .0151, .0315), (.026 + .016 * k, PY - .0166, .0315), .0036, .0036, "steel", 12, 0) for k in range(2)]
    def pad_loop(off): return oval(41, 311.5, off) + [(.0192 + off, .005 - off), (.0192 + off, .03 + off)]
    def block_loop(off):
        y0, y1, z0, z1 = PY - .015 - off, PY + .015 + off, .018 - off, .045 + off; return [(y0, z0), (y1, z0), (y1, z1), (y0, z1), (y0, z0 + .004)]
    bpts = block_loop(.0007); bm = bmesh.new(); rows = []
    for (y, z) in [q for a, b in zip(bpts, bpts[1:]) for q in [(a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8) for k in range(8)]]:
        x = .0345 + (y - PY) * .15; rows.append((bm.verts.new((x - .0055, y, z)), bm.verts.new((x + .0055, y, z))))
    for (a, b), (c, d) in zip(rows, rows[1:]): bm.faces.new((a, b, d, c))
    bpath = mk("p", bm, "tape", 0, 1, False); bpath.data.transform(Matrix.Translation((.004, 0, 0)))
    join(ph + clamp + [bpath, strip(pad_loop(.0007), -.045, -.034, .0105, .016), strip(pad_loop(.0014), -.004, -.016, .0095)], "tracker")
    join([lathe([(-.05, 0), (-.05, 1), (.05, 1), (.05, 0)], 0, 0, 0, "wood", 32)], "stock_stub"); o = bpy.data.objects["stock_stub"]; o.data.transform(Matrix.Translation((0, 0, .0183)) @ Matrix.Diagonal((.0149, 1, .0177, 1)))
    # the Mosin loads from the top, so it gets a box to hang underneath and a five-round clip
    mag(0, 0, .02, .072, .085, .012, "mosin_mag"); round_ = lambda y: [rod((0, y, 0), (0, y, .04), .0062, .0058, "brass", 16), rod((0, y, .04), (0, y, .047), .0058, .0042, "brass", 16), rod((0, y, .047), (0, y, .0555), .0042, .0042, "brass", 16), rod((0, y, .0555), (0, y, .074), .004, .0008, "steel", 16)]
    join([o for i in range(5) for o in round_((i - 2) * .0135)] + [box((0, 0, .0025), (.0165, .07, .007), "steel", .0012), box((0, .036, .012), (.012, .002, .026), "steel", .0006)], "mosin_clip")

def gear(): reset(); knives(); grenades(); parts(); export("gear.glb")

only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
for f in (intervention, scout, dragunov, barrett, awp, ak47, m16, ppsh, sharps, bfg50, musket, potato, r870, coach, deagle, bb, paintball, firework, hands, soldier, gear):
    if not only or f.__name__ in only: f(); print("OK", f.__name__)
