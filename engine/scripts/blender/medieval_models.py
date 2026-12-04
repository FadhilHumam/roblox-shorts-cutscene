"""Hero props for "ulang waktu" (prop-artist + lowpoly-style), built headless in Blender. 1 unit = 1 stud,
pivot bottom centre, front = +Z in glTF.
    "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P scripts/blender/medieval_models.py
-> public/models/blender/{shop_bag,shop_bag_torn,orange,pendant}.glb
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bmesh  # noqa: E402
import bpy  # noqa: E402
from island_models import box, clear, cyl, export, finish, mat, torus, uvs  # noqa: E402


def bag(name, torn=False):
    """Convenience-store plastic bag (~0.9 wide, ~1.1 tall incl. handles) with oranges, bread and a milk carton."""
    white, band = mat("#EEF1F2", 0.55), mat("#2E8B57", 0.6)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.42))
    o = bpy.context.active_object
    o.scale = (0.9, 0.5, 0.84)
    sub = o.modifiers.new("sub", "SUBSURF")
    sub.levels = 2
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for v in bm.verts:  # soft bulge + narrower bottom
        v.co.x *= 1.0 - 0.12 * (0.5 - v.co.z)
        v.co.y *= 1.0 - 0.12 * (0.5 - v.co.z)
    if torn:  # rip in the front lower corner: delete a front patch
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < -0.4 and f.calc_center_median().z < 0.1],
                         context="FACES")
    bm.to_mesh(o.data)
    bm.free()
    finish(o, white, smooth=True)
    # logo band + top rim + two loop handles
    box((0, -0.255, 0.48), (0.7, 0.02, 0.18), band, bevel=0.0)
    for s in (-1, 1):
        torus((s * 0.25, 0, 0.86), 0.17, 0.035, white, rot=(math.pi / 2, 0, 0), arc=True)
    if not torn:
        for k, (x, y) in enumerate([(-0.2, 0.05), (0.05, -0.08), (0.22, 0.08)]):
            uvs((x, y, 0.86 + 0.05 * (k % 2)), 0.17, mat("#F28C28", 0.45), seg=14, ring=9)
        box((0.32, 0.12, 0.9), (0.18, 0.18, 0.36), mat("#F5F0E6", 0.5), bevel=0.02)          # milk carton
        box((0.32, 0.12, 1.1), (0.2, 0.2, 0.06), mat("#3C7FB8", 0.5), bevel=0.01)
    else:
        uvs((-0.15, 0.05, 0.8), 0.17, mat("#F28C28", 0.45), seg=14, ring=9)
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.12, depth=0.5, location=(-0.28, 0.1, 0.9), rotation=(0, 1.2, 0))
    finish(bpy.context.active_object, mat("#D9A35E", 0.7), smooth=True)                     # baguette
    export(name)


def orange():
    """One orange (radius 0.32) with a leaf, stem and dimpled peel ring."""
    o = uvs((0, 0, 0.32), 0.32, mat("#F28C28", 0.45), scale=(1, 1, 0.94), seg=18, ring=12)
    cyl((0, 0, 0.64), 0.03, 0.08, mat("#5B3A22", 0.8), verts=6)
    leaf = uvs((0.09, 0, 0.66), 1.0, mat("#3F9A4A", 0.7), scale=(0.14, 0.06, 0.02), seg=10, ring=6)
    leaf.rotation_euler = (0, -0.3, 0.4)
    cyl((0, 0, 0.62), 0.07, 0.02, mat("#D9772A", 0.5), verts=10)
    export("orange")


def pendant():
    """Silver oval locket (~0.5 tall) with a blue gem, bail ring and chain loop; hangs from its top."""
    silver, gem = mat("#C9CED6", 0.25, 0.85), mat("#4C7BD9", 0.15, 0.1)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.2, depth=0.08, location=(0, 0, 0.25), rotation=(math.pi / 2, 0, 0))
    o = bpy.context.active_object
    o.scale = (1, 1.25, 1)
    finish(o, silver, bevel=0.02, smooth=True)
    torus((0, 0, 0.25), 0.2, 0.025, silver, rot=(math.pi / 2, 0, 0))
    o = uvs((0, -0.06, 0.25), 0.09, gem, scale=(1, 0.6, 1.2), seg=12, ring=8)
    torus((0, 0, 0.52), 0.05, 0.015, silver, rot=(0, math.pi / 2, 0))
    torus((0, 0, 0.78), 0.26, 0.012, silver, rot=(0, math.pi / 2, 0))
    export("pendant")


for fn in (lambda: bag("shop_bag"), lambda: bag("shop_bag_torn", True), orange, pendant):
    clear()
    fn()
