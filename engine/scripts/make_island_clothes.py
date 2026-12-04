"""Island outfits for the Studio cast: Roblox classic shirt/pants templates (420x401, the size the cast uses) with
an aloha/floral print, short sleeves and shorts (transparent = the body's skin colour shows).
    python scripts/make_island_clothes.py   -> public/roblox/island/<name>_shirt.png / <name>_pants.png
"""
import math
import os
import random

from PIL import Image, ImageDraw

W, H = 420, 401
SX, SY = W / 585, H / 559
OUT = os.path.join("public", "roblox", "island")

# Roblox 585x559 template rects (x, y, w, h)
TORSO = [(231, 8, 128, 64), (231, 74, 128, 128), (231, 204, 128, 64), (165, 74, 64, 128), (361, 74, 64, 128),
         (427, 74, 128, 128)]
LIMB_UP = [(217, 289, 64, 64), (308, 289, 64, 64)]
LIMB_SIDES = [(19, 355, 64, 128), (85, 355, 64, 128), (151, 355, 64, 128), (217, 355, 64, 128),
              (308, 355, 64, 128), (374, 355, 64, 128), (440, 355, 64, 128), (506, 355, 64, 128)]


def rect(r):
    x, y, w, h = r
    return (round(x * SX), round(y * SY), round((x + w) * SX), round((y + h) * SY))


def print_tile(base, accent, leaf, seed, flowers=True):
    """Seamless-ish floral print the size of the template."""
    rnd = random.Random(seed)
    im = Image.new("RGBA", (W, H), base)
    d = ImageDraw.Draw(im)
    for _ in range(70):
        x, y = rnd.randrange(W), rnd.randrange(H)
        a = rnd.random() * math.pi
        r = rnd.randrange(9, 16)
        d.ellipse((x - r, y - r // 3, x + r, y + r // 3), fill=leaf)          # leaf
        d.line((x - r * math.cos(a), y, x + r * math.cos(a), y), fill=base, width=1)
    if flowers:
        for _ in range(45):
            x, y = rnd.randrange(W), rnd.randrange(H)
            for k in range(5):
                ang = k * 2 * math.pi / 5
                px, py = x + 6 * math.cos(ang), y + 6 * math.sin(ang)
                d.ellipse((px - 4, py - 4, px + 4, py + 4), fill=accent)
            d.ellipse((x - 2.5, y - 2.5, x + 2.5, y + 2.5), fill="#FFE08A")
    return im


def make_shirt(name, base, accent, leaf, sleeve=0.45, seed=1):
    pat = print_tile(base, accent, leaf, seed)
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    mask = Image.new("L", (W, H), 0)
    m = ImageDraw.Draw(mask)
    for r in TORSO + LIMB_UP:
        m.rectangle(rect(r))
    for r in LIMB_SIDES:  # short sleeves: only the top part of each arm face
        x0, y0, x1, y1 = rect(r)
        m.rectangle((x0, y0, x1, y0 + (y1 - y0) * sleeve))
    out.paste(pat, (0, 0), mask)
    d = ImageDraw.Draw(out)
    fx0, fy0, fx1, fy1 = rect(TORSO[1])  # front: open collar V + buttons
    cx = (fx0 + fx1) / 2
    d.polygon([(cx - 14, fy0), (cx + 14, fy0), (cx, fy0 + 26)], fill=(0, 0, 0, 0))
    for k in range(3):
        d.ellipse((cx - 2, fy0 + 34 + k * 18, cx + 2, fy0 + 38 + k * 18), fill="#FFF8EE")
    out.save(os.path.join(OUT, f"{name}_shirt.png"))


def make_shorts(name, color, stripe, length=0.5):
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    for r in TORSO:  # waistband on the torso's lower edge only
        x0, y0, x1, y1 = rect(r)
        if r[3] == 128:
            d.rectangle((x0, y1 - 14, x1, y1), fill=color)
    for r in LIMB_UP:
        d.rectangle(rect(r), fill=color)
    for r in LIMB_SIDES:
        x0, y0, x1, y1 = rect(r)
        yb = y0 + (y1 - y0) * length
        d.rectangle((x0, y0, x1, yb), fill=color)
        d.rectangle((x0, yb - 5, x1, yb), fill=stripe)
    out.save(os.path.join(OUT, f"{name}_pants.png"))


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    # (name, shirt base, flower, leaf, shorts, shorts hem)
    LOOKS = [
        ("mc", "#3E8F8A", "#F2A7B8", "#2B6E66", "#E9D7B4", "#C9A877"),
        ("ellen", "#E05A47", "#FFF1E6", "#B8432F", "#FFF1E6", "#E05A47"),
        ("alya", "#F2C14E", "#E05A47", "#7FB069", "#2E7D87", "#FFF8EE"),
        ("mia", "#B9A3DE", "#FFF8EE", "#8C78B8", "#FFF8EE", "#B9A3DE"),
        ("anby", "#6CC4D8", "#FFE08A", "#2E7D87", "#334155", "#6CC4D8"),
        ("miyabi", "#F7F0E6", "#E05A47", "#7FB069", "#C95D48", "#F7F0E6"),
        ("warga", "#F2A7B8", "#FFF8EE", "#7FB069", "#E9D7B4", "#F2A7B8"),
    ]
    for i, (n, base, fl, leaf, sh, hem) in enumerate(LOOKS):
        make_shirt(n, base, fl, leaf, seed=i + 3)
        make_shorts(n, sh, hem)
    print("written:", ", ".join(n for n, *_ in LOOKS), "->", OUT)
