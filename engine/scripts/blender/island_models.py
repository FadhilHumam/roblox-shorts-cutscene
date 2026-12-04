"""Island hero props, built headless in Blender (prop-artist + lowpoly-style: chunky rounded Roblox forms,
bevels, 2-3 calm colours + 1 accent). 1 unit = 1 stud, pivot bottom centre, front = +Z in glTF (-Y in Blender).
    "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P scripts/blender/island_models.py
-> public/models/blender/{bush_hide,basket_small,basket_huge,big_cake}.glb
"""
import math
import os
import random

import bpy

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "blender")
os.makedirs(OUT, exist_ok=True)
MATS = {}


def mat(hexcol, rough=0.7, metal=0.0):
    key = (hexcol, rough, metal)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new(f"M_{hexcol.strip('#')}_{int(rough * 100)}")
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    h = hexcol.lstrip("#")
    rgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    bsdf.inputs["Base Color"].default_value = (*lin, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    MATS[key] = m
    return m


def finish(obj, m, bevel=0.0, smooth=False):
    obj.data.materials.append(m)
    if bevel:
        mod = obj.modifiers.new("bev", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
    for p in obj.data.polygons:
        p.use_smooth = smooth
    return obj


def ico(loc, r, m, sub=2, scale=(1, 1, 1), smooth=False):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc)
    o = bpy.context.active_object
    o.scale = scale
    return finish(o, m, smooth=smooth)


def uvs(loc, r, m, scale=(1, 1, 1), seg=16, ring=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=r, location=loc)
    o = bpy.context.active_object
    o.scale = scale
    return finish(o, m, smooth=True)


def cyl(loc, r, depth, m, verts=24, rot=(0, 0, 0), bevel=0.0, r2=None, smooth=True):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot)
    return finish(bpy.context.active_object, m, bevel=bevel, smooth=smooth)


def box(loc, size, m, rot=(0, 0, 0), bevel=0.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = size
    return finish(o, m, bevel=bevel)


def torus(loc, R, r, m, rot=(0, 0, 0), arc=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=32, minor_segments=8, location=loc,
                                     rotation=rot)
    o = bpy.context.active_object
    if arc:  # keep only the upper half (handle)
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.01], context="VERTS")
        bm.to_mesh(o.data)
        bm.free()
    return finish(o, m, smooth=True)


def leaf(loc, length, width, m, yaw, pitch):
    """Flat pointed leaf card (thin squashed sphere) pointing along +X before rotation."""
    o = uvs(loc, 1.0, m, scale=(length / 2, width / 2, 0.06), seg=12, ring=6)
    o.rotation_euler = (0, -pitch, yaw)
    return o


def export(name):
    for o in bpy.context.scene.objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = bpy.context.scene.objects[0]
    bpy.ops.object.convert(target="MESH")  # apply bevels
    bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    path = os.path.abspath(os.path.join(OUT, f"{name}.glb"))
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True)
    tris = sum(len(p.vertices) - 2 for p in bpy.context.active_object.data.polygons)
    print(f"EXPORT {name}: {tris} tris -> {path}")


def clear():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()


# ---------------------------------------------------------------------------------------------------------
def bush_hide():
    """Hollow tropical bush (~4.4 wide, ~3.0 tall) an R6 actor kneels inside; his head pokes out of the top
    opening (radius ~1.25). Front (-Y) is a little lower so the face reads."""
    rnd = random.Random(4)
    greens = [mat("#3F9A4A", 0.85), mat("#4FAF55", 0.85), mat("#2F8A3E", 0.85), mat("#5DB25A", 0.85)]
    for i in range(14):
        a = i / 14 * math.tau
        r = 1.95 + rnd.uniform(-0.15, 0.2)
        front = max(0.0, -math.sin(a))  # -Y side
        h = rnd.uniform(0.9, 1.35) - front * 0.25
        ico((math.cos(a) * r, math.sin(a) * r, h), rnd.uniform(0.95, 1.25), greens[i % 4], sub=2,
            scale=(1, 1, rnd.uniform(1.0, 1.25)))
    for i in range(10):  # upper collar around the opening
        a = i / 10 * math.tau + 0.2
        front = max(0.0, -math.sin(a))
        ico((math.cos(a) * 1.75, math.sin(a) * 1.75, 2.15 - front * 0.45), rnd.uniform(0.6, 0.8), greens[(i + 1) % 4], sub=2)
    # big pointed leaves fanning out (level b)
    for i in range(18):
        a = i / 18 * math.tau + rnd.uniform(-0.1, 0.1)
        z = rnd.uniform(1.6, 2.6)
        leaf((math.cos(a) * 2.3, math.sin(a) * 2.3, z), rnd.uniform(1.4, 1.9), 0.55, greens[i % 4], a, rnd.uniform(0.2, 0.6))
    # hibiscus flowers + a few buds (level c accent)
    for i in range(7):
        a = i / 7 * math.tau + 0.4
        c = (math.cos(a) * 2.75, math.sin(a) * 2.75, rnd.uniform(0.9, 2.1))
        for k in range(5):
            b = k / 5 * math.tau
            uvs((c[0] + math.cos(b) * 0.16, c[1] + math.sin(b) * 0.16, c[2] + math.sin(b) * 0.1), 0.15,
                mat("#E05A47" if i % 2 else "#F2A7B8", 0.6), scale=(1, 1, 0.5), seg=10, ring=6)
        uvs(c, 0.07, mat("#F5B82E", 0.5), seg=8, ring=5)
    export("bush_hide")


def basket(name, huge=False):
    """Woven basket with fruit. small: ~1.3 wide x 1.1 tall; huge: ~2.6 wide, heaped fruit."""
    s = 2.0 if huge else 1.0
    straw, straw_d, rim = mat("#C9A35E", 0.9), mat("#A88345", 0.9), mat("#8A6A3A", 0.85)
    R, H = 0.62 * s, 0.6 * s
    cyl((0, 0, H / 2), R * 0.82, H, straw, verts=24, r2=R, smooth=False)
    cyl((0, 0, 0.03 * s), R * 0.8, 0.06 * s, rim, verts=24)
    for k in range(4):  # weave bands
        z = (0.12 + k * 0.13) * s
        torus((0, 0, z), R * (0.84 + 0.16 * z / H), 0.035 * s, straw_d if k % 2 else straw)
    for k in range(16):  # vertical ribs
        a = k / 16 * math.tau
        rr = R * 0.92
        box((math.cos(a) * rr, math.sin(a) * rr, H / 2), (0.05 * s, 0.05 * s, H * 0.98), straw_d,
            rot=(0, 0.25 * math.cos(a) * 0, a), bevel=0.0)
    torus((0, 0, H), R, 0.06 * s, rim)
    if not huge:
        torus((0, 0, H), R * 0.9, 0.045 * s, rim, rot=(math.pi / 2, 0, 0), arc=True)
    rnd = random.Random(9 if huge else 2)
    fruit = [("#F28C28", 0.24), ("#D7263D", 0.22), ("#7FB069", 0.26), ("#F5D547", 0.22)]
    n = 26 if huge else 9
    for i in range(n):
        a = i * 2.39996
        rr = (0.12 + 0.32 * math.sqrt(i / n)) * R / 0.62
        layer = 0 if i < n * 0.6 else 1
        col, r = fruit[i % 4]
        r *= 1.0 if not huge else 1.3
        z = H + r * 0.6 + layer * r * 1.2 + (0.25 * s * (1 - rr / R) if huge else 0)
        f = uvs((math.cos(a) * rr, math.sin(a) * rr, z), r, mat(col, 0.45), seg=14, ring=9)
        if col == "#D7263D":  # apple stem + leaf
            cyl((f.location.x, f.location.y, z + r), 0.02, 0.12, mat("#5B3A22"), verts=6)
    # banana bunch
    for k in range(3):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.32 * s, minor_radius=0.065 * s, major_segments=16, minor_segments=6,
                                         location=(0.18 * s, -0.05 * s + k * 0.09 * s, H + 0.32 * s),
                                         rotation=(math.pi / 2, 0, 0.3))
        o = bpy.context.active_object
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < 0.05], context="VERTS")
        bm.to_mesh(o.data)
        bm.free()
        finish(o, mat("#F5D547", 0.5), smooth=True)
    # pineapple (huge basket hero fruit)
    if huge:
        uvs((-0.35 * s, 0.1 * s, H + 0.55 * s), 0.3 * s, mat("#E0A23B", 0.6), scale=(1, 1, 1.4))
        for k in range(7):
            leaf((-0.35 * s, 0.1 * s, H + 1.05 * s), 0.5 * s, 0.14 * s, mat("#3F9A4A", 0.7), k / 7 * math.tau, -1.0)
        for k in range(6):  # grapes
            uvs((0.45 * s + (k % 3) * 0.1, -0.35 * s, H + 0.35 * s + (k // 3) * 0.1), 0.08 * s, mat("#7C5CA8", 0.4), seg=8, ring=6)
    # garnish leaves over the rim
    for k in range(3):
        leaf((math.cos(k * 2.1) * R * 0.95, math.sin(k * 2.1) * R * 0.95, H + 0.05), 0.45 * s, 0.18 * s,
             mat("#3F9A4A", 0.7), k * 2.1, 0.5)
    export(name)


def big_cake():
    """Three-tier island cake on a carved wooden stand (~2.8 wide, ~4.3 tall)."""
    wood = mat("#9C6B3F", 0.8)
    cyl((0, 0, 0.35), 0.75, 0.7, wood, verts=16, r2=0.45, bevel=0.03)
    cyl((0, 0, 0.75), 1.55, 0.12, mat("#E9D7B4", 0.6), verts=32, bevel=0.03)
    tiers = [(1.3, 0.95, "#FFF1E6"), (1.0, 0.85, "#F2A7B8"), (0.7, 0.75, "#FFF1E6")]
    z = 0.81
    rnd = random.Random(3)
    for i, (r, h, col) in enumerate(tiers):
        cyl((0, 0, z + h / 2), r, h, mat(col, 0.55), verts=40, bevel=0.06)
        # frosting rim + drips
        torus((0, 0, z + h), r * 0.97, 0.07, mat("#FFFFFF", 0.4))
        for k in range(14):
            a = k / 14 * math.tau
            uvs((math.cos(a) * r, math.sin(a) * r, z + h - 0.16), 0.08, mat("#FFFFFF", 0.4),
                scale=(1, 1, rnd.uniform(1.6, 2.6)), seg=8, ring=6)
        # flower band
        for k in range(8):
            a = k / 8 * math.tau + i
            uvs((math.cos(a) * (r + 0.03), math.sin(a) * (r + 0.03), z + h * 0.4), 0.11,
                mat(["#E05A47", "#F5B82E", "#7C5CA8"][k % 3], 0.5), scale=(1, 0.6, 1), seg=8, ring=6)
        z += h
    # topper: hibiscus + strawberries
    for k in range(5):
        b = k / 5 * math.tau
        uvs((math.cos(b) * 0.2, math.sin(b) * 0.2, z + 0.18), 0.17, mat("#E05A47", 0.5), scale=(1, 1, 0.5), seg=10, ring=6)
    uvs((0, 0, z + 0.25), 0.08, mat("#F5B82E", 0.5), seg=8, ring=5)
    for k in range(6):
        b = k / 6 * math.tau + 0.3
        uvs((math.cos(b) * 0.5, math.sin(b) * 0.5, z + 0.1), 0.1, mat("#D7263D", 0.45), scale=(1, 1, 1.3), seg=8, ring=6)
    export("big_cake")


if __name__ == "__main__":
    for fn in (bush_hide, lambda: basket("basket_small"), lambda: basket("basket_huge", True), big_cake):
        clear()
        fn()
