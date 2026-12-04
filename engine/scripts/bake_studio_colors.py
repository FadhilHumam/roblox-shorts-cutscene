"""Bake Roblox part Color (MTL Kd) into Studio-exported textures so three.js shows what Studio shows.

Studio "Export Selection" writes a part's Color as Kd and its texture as map_Kd; Roblox draws the Color
behind transparent texture pixels, and parts without a texture get a flat 128-grey placeholder.
For every material with a non-default Kd this writes <tex>_c.png and points the .mtl at it:
  - placeholder texture -> flat Kd colour (alpha kept, so eye/lash cut-outs still work)
  - body part texture   -> Kd behind the texture, fully opaque (skin shows through clothing holes)
  - pure-white Kd (decal plates such as a face) and Handle* accessories are left as they are
Usage: python scripts/bake_studio_colors.py public/models/mc.mtl [more.mtl ...]   (idempotent)
"""
import os
import re
import sys

from PIL import Image

DEFAULT_KD = (0.373615, 0.368591, 0.383775)  # Studio's "no colour" grey


def srgb(c):
    return round(255 * max(0.0, min(1.0, c)) ** (1 / 2.2))


def bake(mtl_path):
    d = os.path.dirname(mtl_path)
    text = open(mtl_path, encoding='utf-8').read()
    blocks = re.split(r'(?m)^(?=newmtl )', text)
    out = []
    for b in blocks:
        kd = re.search(r'(?m)^Kd ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)', b)
        mk = re.search(r'(?m)^map_Kd (\S+)', b)
        name = (re.match(r'newmtl (\S+)', b) or [None, ''])[1]
        if not (kd and mk):
            out.append(b)
            continue
        # several materials can share one png, so the baked file is named per material (<mtl>_c.png).
        # Re-runs rebuild from the source: the export names it after the normal map (X_nmap -> X_diff).
        tex = mk.group(1)
        if tex == f'{name}_c.png':
            nm = re.search(r'(?m)^map_Bump (\S+)_nmap\.png', b)
            orig = f'{nm.group(1)}_diff.png' if nm else name[:-3] + '_diff.png'
        elif tex.endswith('_c.png'):
            orig = tex[:-6] + '.png'
        else:
            orig = tex
        k = tuple(float(x) for x in kd.groups())
        if all(abs(a - c) < 1e-3 for a, c in zip(k, DEFAULT_KD)):
            out.append(b)
            continue
        src = os.path.join(d, orig)
        if not os.path.exists(src):
            out.append(b)
            continue
        im = Image.open(src).convert('RGBA')
        col = tuple(srgb(c) for c in k)
        opaque = [p for p in im.get_flattened_data() if p[3] > 0]
        # Studio's "no texture" stand-in: neutral grey around 128 with only faint shading variation
        lum = [sum(p[:3]) / 3 for p in opaque]
        mean = sum(lum) / len(lum) if lum else 128
        std = (sum((v - mean) ** 2 for v in lum) / len(lum)) ** 0.5 if lum else 0
        neutral = all(abs(p[0] - p[1]) < 8 and abs(p[1] - p[2]) < 8 for p in opaque[:: max(1, len(opaque) // 4000)])
        placeholder = not opaque or (neutral and 100 < mean < 156 and std < 20)
        if placeholder:
            res = Image.new('RGBA', im.size, col + (255,))
            res.putalpha(im.getchannel('A'))
        elif name.lower().startswith('handle'):
            out.append(b)  # accessories carry their own full-colour textures
            continue
        elif all(c > 0.999 for c in k):
            out.append(b)  # pure-white Kd = decal plate (face), keep its transparency
            continue
        else:
            res = Image.new('RGBA', im.size, col + (255,))
            res.alpha_composite(im)
            b = re.sub(r'(?m)^map_d .*\n?', '', b)  # opaque now
        dst = f'{name}_c.png'
        res.save(os.path.join(d, dst))
        b = re.sub(r'(?m)^(map_K[ad]|map_d) ' + re.escape(tex), lambda m: f'{m.group(1)} {dst}', b)
        out.append(b)
    open(mtl_path, 'w', encoding='utf-8').write(''.join(out))


if __name__ == '__main__':
    assert srgb(1.0) == 255 and srgb(0.0) == 0
    for p in sys.argv[1:]:
        bake(p)
        print('baked', p)
