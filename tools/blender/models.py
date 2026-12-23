"""Builds the rifles, first-person gloves and the rigged soldier.
Run: Blender --background --python tools/blender/models.py
Blender axes: barrel/facing +Y, up +Z, right +X. glTF export turns that into -Z forward, +Y up."""
import bpy, bmesh, math, os
from mathutils import Vector, Matrix, Quaternion

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "models")
MATS = {"paint": (.25, .27, .24), "black": (.02, .02, .022), "steel": (.18, .18, .19), "rubber": (.012, .012, .012), "glass": (.02, .03, .05), "accent": (.8, .3, .05), "brass": (.6, .4, .1),
        "cloth": (.2, .2, .2), "vest": (.08, .08, .08), "visor": (1, .1, .2), "glove": (.05, .05, .05), "sleeve": (.12, .13, .1), "skin": (.4, .25, .18), "boot": (.04, .03, .03), "helmet": (.1, .1, .1)}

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

def mag(y, z, w, L, h, lean=.0, name="mag", mat="black"):
    pts = [(y - L / 2, z), (y + L / 2, z), (y + L / 2 + lean, z - h), (y - L / 2 + lean, z - h)]
    p = [plate(pts, -w / 2, w / 2, mat, .002), box((0, y + lean, z - h - .003), (w * 1.18, L * 1.1, .008), "rubber", .002)]
    for i in range(3): p.append(box((0, y + lean * (.35 + i * .2), z - h * (.35 + i * .2)), (w * 1.04, L * .75, .003), mat, .0008))
    o = join(p, name); origin(o, (0, y, z)); return o

def trigger(z=.0):
    guard = [(-.035, z), (.05, z), (.05, z - .008), (.044, z - .032), (-.022, z - .032), (-.035, z - .012)]
    inner = [(-.028, z + .002), (.045, z + .002), (.045, z - .008), (.039, z - .0275), (-.019, z - .0275), (-.028, z - .012)]
    return [plate(guard, -.006, .006, "black", .0012, [inner]), plate([(.006, z), (.014, z), (.011, z - .012), (.014, z - .023), (.009, z - .023), (.005, z - .012)], -.003, .003, "steel", .001)]

def grip(y=-.045, z=-.005, lean=.03, h=.105, w=.026, mat="black"):
    return plate([(y + .028, z), (y - .022, z), (y - .03 - lean * .6, z - h * .55), (y - .028 - lean, z - h), (y + .016 - lean, z - h - .004), (y + .02 - lean * .5, z - h * .5)], -w / 2, w / 2, mat, .007)

def longhaul():
    reset(); Z = .045; b = []
    b += [box((0, .05, Z), (.04, .27, .044), "steel", .006), box((.0205, .055, Z + .006), (.002, .085, .02), "black", .001)]
    b += rail(-.07, .18, Z + .0245)
    b += barrel(.18, .82, .0135, .0105, Z, 6) + brake(.82, Z, .021, .085, 3, 1.05)
    b.append(plate([(-.06, .026), (.19, .026), (.36, .032), (.36, .012), (.19, -.004), (-.06, -.008)], -.025, .025, "paint", .006))
    for i in range(4):
        for sx in (-1, 1): b.append(box((sx * .0245, .215 + i * .036, .02), (.004, .02, .008), "black", .002))
    b.append(plate([(-.05, .03), (-.05, -.012), (-.13, -.02), (-.2, -.03), (-.36, -.052), (-.37, .06), (-.2, .052), (-.12, .034)], -.016, .016, "paint", .006,
                   [[(-.145, .02), (-.145, -.006), (-.2, -.014), (-.31, -.03), (-.31, .025), (-.2, .03)]]))
    b += [box((0, -.385, .004), (.034, .024, .122), "rubber", .006), box((0, -.245, .066), (.03, .13, .022), "paint", .008), rod((0, -.2, .03), (0, -.2, .06), .005, .005, "steel"), rod((0, -.29, .03), (0, -.29, .06), .005, .005, "steel")]
    b += trigger() + [grip()]
    for sx in (-1, 1):
        b += [rod((sx * .014, .345, .012), (sx * .03, .19, -.012), .006, .005, "black", 12), rod((sx * .03, .19, -.012), (sx * .031, .172, -.014), .0085, .007, "rubber", 12)]
    b.append(box((0, .345, .012), (.045, .022, .014), "steel", .002))
    join(b, "body"); bolt(.1, Z, .0105, .16, .028); mag(.085, -.002, .027, .092, .062, .004)
    scope(-.1, .118, .36, .0172, .0285, turret=.014)
    empty("muzzle", (0, .91, Z)); empty("eject", (.024, .06, Z + .008)); empty("fore", (0, .27, .0)); export("longhaul.glb")

def skipjack():
    reset(); Z = .04; b = []
    b += [lathe([(0, .012), (.004, .0175), (.196, .0175), (.2, .014)], -.06, 0, Z, "steel"), box((.0165, .035, Z + .004), (.003, .06, .016), "black", .001)]
    b += barrel(.13, .6, .0098, .0078, Z) + [lathe([(0, .013), (.004, .0165), (.135, .0165), (.14, .012), (.14, .005)], .53, 0, Z, "black")]
    for i in range(5): b.append(lathe([(0, .0168), (.002, .0172), (.006, .0172), (.008, .0168)], .55 + i * .022, 0, Z, "steel"))
    b.append(plate([(.36, .036), (.36, .02), (.33, .008), (.17, -.004), (.05, -.006), (-.03, -.004), (-.062, -.03), (-.095, -.082), (-.13, -.085), (-.128, -.045), (-.15, -.03), (-.33, -.052), (-.335, .046), (-.2, .05), (-.11, .032), (-.06, .036)], -.019, .019, "paint", .009,
                   [[(-.105, .008), (-.092, -.026), (-.12, -.035), (-.145, -.012), (-.14, .012)]]))
    b += [box((0, -.345, -.003), (.036, .02, .098), "rubber", .007), box((0, -.23, .056), (.026, .11, .014), "rubber", .006)]
    for i in range(3):
        for sx in (-1, 1): b.append(box((sx * .019, .2 + i * .045, .014), (.003, .026, .007), "black", .0015))
    b += trigger(-.004); b += rail(-.055, .12, Z + .0165)
    join(b, "body"); bolt(.07, Z, .0088, .13, .02); mag(.045, -.004, .022, .07, .034)
    scope(-.085, .098, .25, .0135, .0195, turret=.011)
    empty("muzzle", (0, .67, Z)); empty("eject", (.02, .035, Z + .008)); empty("fore", (0, .24, .004)); export("skipjack.glb")

def metronome():
    reset(); Z = .042; b = []
    b += [plate([(-.075, .066), (.15, .066), (.15, .022), (.05, .018), (-.075, .024)], -.0165, .0165, "paint", .004), plate([(-.07, .024), (.135, .024), (.135, -.002), (.115, -.022), (.05, -.022), (.05, -.002), (-.05, -.004), (-.07, .008)], -.015, .015, "black", .003), box((.017, .055, Z + .004), (.002, .066, .016), "steel", .001)]
    b.append(plate([(.15, .067), (.44, .064), (.44, .02), (.15, .018)], -.021, .021, "paint", .008))
    for i in range(6):
        for sx in (-1, 1): b.append(box((sx * .0205, .182 + i * .043, Z), (.004, .027, .013), "black", .003))
        b.append(box((0, .182 + i * .043, .0195), (.018, .027, .004), "black", .002))
    b += rail(-.07, .43, .0695) + barrel(.42, .66, .0098, .009, Z) + brake(.66, Z, .0145, .06, 4)
    b += [rod((0, -.075, Z), (0, -.27, Z), .0145, .0145, "steel", 20), plate([(-.15, .062), (-.31, .07), (-.33, -.05), (-.305, -.052), (-.235, .012), (-.15, .02)], -.0185, .0185, "black", .006, [[(-.215, .024), (-.29, .014), (-.3, -.022)]]), box((0, -.33, .008), (.034, .018, .124), "rubber", .005)]
    b += trigger(-.003) + [grip(-.045, -.005, .025, .095, .027)] + [box((0, -.083, .06), (.034, .014, .009), "steel", .002)]
    join(b, "body")
    bolt_o = join([box((0, .055, Z + .004), (.036, .06, .013), "steel", .002), rod((-.017, .1, Z + .006), (-.034, .1, Z + .006), .0055, .0055, "black", 12)], "bolt"); empty("knob", (-.034, .1, Z + .006))
    mag(.093, -.012, .024, .068, .11, .022)
    scope(-.095, .119, .29, .0155, .0235, turret=.0125)
    empty("muzzle", (0, .722, Z)); empty("eject", (.022, .055, Z + .006)); empty("fore", (0, .3, .015)); export("metronome.glb")

def doorstop():
    reset(); Z = .05; b = []
    b += [plate([(-.1, .092), (.25, .092), (.27, .075), (.27, .02), (.16, .006), (-.1, .006)], -.026, .026, "paint", .007), box((.027, .06, Z + .012), (.002, .12, .026), "black", .001)]
    for i in range(7):
        for sx in (-1, 1): b.append(rod((sx * .024, .175 + i * .0, Z + .02), (sx * .0275, .175, Z + .02), .006, .006, "steel", 12) if i == 0 else box((sx * .026, .1 + i * .024, .03), (.003, .012, .012), "black", .002))
    b += [box((0, .32, Z), (.046, .11, .05), "black", .008)] + barrel(.36, .86, .0175, .0145, Z, 8)
    b += [plate([(.86, .064), (.875, .078), (.9, .078), (.91, .066), (.925, .078), (.95, .078), (.965, .062), (.965, .038), (.95, .022), (.925, .022), (.91, .034), (.9, .022), (.875, .022), (.86, .036)], -.03, .03, "steel", .003)]
    b += [box((sx * .031, y, Z), (.003, .02, .026), "black", .001) for sx in (-1, 1) for y in (.888, .938)]
    b += [plate([(-.1, .085), (-.1, .012), (-.16, .0), (-.34, -.045), (-.36, -.045), (-.36, .085)], -.02, .02, "paint", .006, [[(-.15, .045), (-.15, .018), (-.31, -.018), (-.31, .045)]]), box((0, -.375, .02), (.044, .03, .135), "rubber", .009), box((0, -.24, .097), (.036, .14, .022), "black", .008)]
    b += trigger(.006) + [grip(-.045, .002, .03, .108, .029)] + rail(-.09, .24, .096)
    b += [rod((0, .2, .1), (0, .2, .125), .005, .005, "steel"), rod((0, .24, .1), (0, .24, .125), .005, .005, "steel")]
    for sx in (-1, 1):
        b += [rod((sx * .02, .36, .022), (sx * .046, .2, -.018), .0075, .006, "black", 12), box((sx * .046, .195, -.02), (.014, .022, .012), "rubber", .003)]
    join(b, "body"); bolt(.13, Z + .012, .014, .19, .034); mag(.1, .006, .036, .13, .088)
    scope(-.12, .152, .36, .0185, .031, turret=.0155)
    empty("muzzle", (0, .97, Z)); empty("eject", (.03, .06, Z + .012)); empty("fore", (0, .29, .02)); export("doorstop.glb")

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
    reset(); F = .0098
    R = [((.03, -.082, -.012), (.036, -.01, .004), .024, .019), ((.026, -.075, -.022), (.036, -.005, -.026), .021, .018), ((.02, -.07, .004), (.0, -.045, .022), .019, .014)]
    for z, k in ((.0, 1.02), (-.022, 1), (-.0425, .9)): R += poly_line([(.04, .0, z), (.034, .034, z - .001), (.008, .05, z - .002), (-.022, .042, z - .002), (-.031, .018, z)], [F * 1.12 * k, F * 1.05 * k, F * k, F * .95 * k, F * .86 * k])
    R += poly_line([(.037, -.005, .02), (.034, .035, .026), (.024, .064, .022), (.011, .08, .014)], [F * 1.12, F * 1.03, F * .97, F * .86])
    R += poly_line([(.008, -.05, .02), (-.02, -.038, .028), (-.031, -.008, .027), (-.029, .02, .022)], [F * 1.45, F * 1.25, F * 1.1, F * .92])
    a = blob(R, "glove", .0022, 4, 5200, "handR")
    pads = [box((.052, .002 - .0, z), (.006, .02, .015), "rubber", .002) for z in (.001, -.021, -.041)] + [box((.05, -.045, -.012), (.007, .04, .035), "rubber", .003)]
    cuff = rod((.03, -.082, -.014), (.032, -.112, -.018), .0285, .031, "rubber", 24, .003); join([a, cuff] + pads, "handR"); origin(bpy.data.objects["handR"], (0, 0, 0)); empty("wristR", (.032, -.105, -.018))
    P = [((-.045, -.075, -.062), (-.006, -.005, -.05), .023, .02), ((-.03, -.085, -.066), (-.004, -.035, -.05), .022, .018), ((-.04, -.045, -.05), (-.02, .025, -.048), .017, .016)]
    for y, k in ((.036, .98), (.0135, 1.03), (-.009, 1), (-.0305, .88)): P += poly_line([(-.012, y, -.047), (.021, y + .004, -.043), (.0405, y + .006, -.018), (.036, y + .006, .008)], [F * 1.2 * k, F * 1.08 * k, F * k, F * .86 * k])
    P += poly_line([(-.032, -.03, -.05), (-.043, .0, -.03), (-.044, .028, -.008), (-.038, .046, .006)], [F * 1.5, F * 1.3, F * 1.1, F * .92])
    c = blob(P, "glove", .0022, 4, 5200, "handL"); cuff = rod((-.04, -.09, -.066), (-.05, -.118, -.072), .028, .031, "rubber", 24, .003); pad = [box((.036, y, -.04), (.014, .013, .006), "rubber", .002) for y in (.04, .018, -.005)]
    join([c, cuff] + pad, "handL"); origin(bpy.data.objects["handL"], (0, 0, 0)); empty("wristL", (-.049, -.112, -.071))
    # sleeve runs from the wrist at the origin back along -Y
    s = blob([((0, .012, 0), (0, -.09, 0), .034, .04), ((0, -.09, 0), (0, -.36, .0), .041, .056)] + [((math.cos(i * 2.4) * .006, -.03 - i * .035, math.sin(i * 2.4) * .006), (math.cos(i * 2.4 + 2) * .008, -.05 - i * .035, math.sin(i * 2.4 + 2) * .008), .038 + i * .0021, .037 + i * .002) for i in range(9)], "sleeve", .0045, 2, 3200, "sleeve")
    export("hands.glb")

def soldier():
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
    gear = []
    def g(o, bone): apply(o); vg = o.vertex_groups.new(name=bone); vg.add(range(len(o.data.vertices)), 1, "REPLACE"); gear.append(o); return o
    # vest
    v = blob([((-.1, 0, 1.42), (.1, 0, 1.42), .135, .135), ((-.095, 0, 1.17), (.095, 0, 1.17), .135, .135), ((-.1, 0, 1.3), (.1, 0, 1.3), .138, .138)], "vest", .014, 3, 1500, "vest"); squash(v, (0, 0, 1.3), (1.03, .98, 1)); g(v, "chest")
    for x in (-.085, 0, .085): g(box((x, .152, 1.2), (.074, .05, .13), "vest", .01), "chest"); g(box((x, .176, 1.255), (.076, .01, .035), "black", .004), "chest")
    g(box((.1, .14, 1.4), (.055, .035, .09), "black", .008), "chest"); g(rod((.12, .14, 1.44), (.125, .13, 1.57), .004, .003, "black", 8), "chest")
    g(box((0, -.185, 1.33), (.26, .12, .33), "vest", .035), "chest"); g(box((0, -.25, 1.27), (.2, .05, .16), "vest", .02), "chest")
    g(box((0, 0, 1.02), (.33, .255, .05), "black", .01), "hips")
    for sx in (-1, 1): g(box((sx * .17, .01, .98), (.05, .11, .12), "vest", .014), "hips")
    # head: balaclava, helmet, glowing visor
    g(blob([((0, .01, 1.6), (0, .0, 1.7), .088, .1), ((0, .03, 1.585), (0, .035, 1.6), .07, .07)], "cloth", .012, 3, 700, "face"), "head")
    h = blob([((0, -.012, 1.72), (0, -.01, 1.735), .124, .122), ((0, -.04, 1.67), (0, -.02, 1.7), .115, .118)], "helmet", .011, 2, 1500, "helm")
    c = box((0, .16, 1.585), (.4, .25, .2), "helmet", 0); m = h.modifiers.new("c", "BOOLEAN"); m.object = c; m.operation = "DIFFERENCE"; m.solver = "EXACT"; apply(h); bpy.data.objects.remove(c)
    for p in h.data.polygons: p.use_smooth = True
    g(h, "head")
    bm = bmesh.new(); N = 14; rows = []
    for z, r in ((1.625, .103), (1.632, .117), (1.678, .119), (1.686, .108)):
        rows.append([bm.verts.new((math.sin(a) * r * .98, math.cos(a) * r * 1.02 + .012, z)) for a in [math.radians(-78 + 156 * i / N) for i in range(N + 1)]])
    for a, b in zip(rows, rows[1:]):
        for i in range(N): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    g(mk("visor", bm, "visor"), "head")
    g(box((0, .122, 1.742), (.05, .025, .035), "black", .005), "head")
    for sx in (-1, 1):
        s = "R" if sx > 0 else "L"
        g(blob([((sx * .118, -.0, 1.655), (sx * .128, -.0, 1.655), .042, .036)], "black", .008, 2, 300), "head")
        g(blob([((sx * .555, .022, 1.04), (sx * .6, .035, .985), .04, .036), ((sx * .56, .05, 1.03), (sx * .585, .07, .99), .018, .015)], "glove", .009, 2, 500), f"hand{s}")
        g(blob([((sx * .115, .062, .53), (sx * .115, .062, .49), .056, .052)], "black", .01, 2, 320), f"shin{s}")
        g(blob([((sx * .3, -.045, 1.31), (sx * .37, -.05, 1.235), .045, .042)], "black", .01, 2, 260), f"upperArm{s}") if False else None
        g(blob([((sx * .2, -.01, 1.45), (sx * .25, -.015, 1.4), .078, .068)], "vest", .012, 3, 360), f"upperArm{s}")
        g(blob([((sx * .12, -.035, .19), (sx * .12, -.03, .09), .062, .066)], "boot", .011, 2, 420), f"shin{s}")
        g(blob([((sx * .12, -.04, .052), (sx * .128, .14, .045), .052, .044)], "boot", .011, 2, 420), f"foot{s}"); g(box((sx * .124, .05, .012), (.09, .27, .024), "rubber", .006), f"foot{s}")
    arm = bpy.data.armatures.new("rig"); ao = bpy.data.objects.new("rig", arm); bpy.context.collection.objects.link(ao)
    bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode="EDIT")
    parent = {"spine": "hips", "chest": "spine", "head": "chest"}
    for s in "LR": parent.update({f"upperArm{s}": "chest", f"foreArm{s}": f"upperArm{s}", f"hand{s}": f"foreArm{s}", f"thigh{s}": "hips", f"shin{s}": f"thigh{s}", f"foot{s}": f"shin{s}"})
    for n, (a, b) in J.items(): e = arm.edit_bones.new(n); e.head = a; e.tail = b
    for n, p in parent.items(): arm.edit_bones[n].parent = arm.edit_bones[p]
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT"); body.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active = ao
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    mods = [(m.type) for m in body.modifiers]; print("BODY groups", len(body.vertex_groups), mods, "weighted", sum(1 for v in body.data.vertices if v.groups), "/", len(body.data.vertices))
    bpy.ops.object.select_all(action="DESELECT")
    for o in gear: o.select_set(True)
    body.select_set(True); bpy.context.view_layer.objects.active = body; bpy.ops.object.join(); body.name = "soldier"
    print("SOLDIER tris", sum(len(p.vertices) - 2 for p in body.data.polygons))
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "soldier.glb"), export_format="GLB", export_yup=True, export_apply=False, export_texcoords=False, export_skins=True, export_animations=False)

def carbine():
    """light gun the bots carry"""
    reset(); Z = .04
    b = [plate([(-.07, .065), (.36, .062), (.36, .02), (.14, .016), (-.07, .02)], -.019, .019, "black", .005), rod((0, .36, Z), (0, .52, Z), .009, .009, "steel", 10), rod((0, .5, Z), (0, .56, Z), .013, .013, "black", 10), plate([(-.07, .06), (-.29, .06), (-.3, -.05), (-.27, -.05), (-.19, .015), (-.07, .022)], -.015, .015, "black", .005), grip(-.045, .01, .025, .1, .026), plate([(.05, .02), (.115, .02), (.145, -.11), (.085, -.12)], -.012, .012, "steel", .003), rod((0, -.01, .09), (0, .09, .09), .018, .018, "black", 12), box((0, .04, .073), (.018, .06, .02), "black", .002)]
    join(b, "carbine"); empty("muzzle", (0, .57, Z)); empty("fore", (0, .25, .0)); export("carbine.glb")

for f in (longhaul, skipjack, metronome, doorstop, hands, soldier, carbine): f(); print("OK", f.__name__)
