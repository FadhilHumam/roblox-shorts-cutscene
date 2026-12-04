"""Environment check (not a real Short): mc on the stage of each location, default + wide + close camera.
Edit LOCS / ENV_VERSION, then:  python scripts/make_short.py stories/_env_test.py --stills
Read every frame: nothing sunk/floating/intersecting, no speckle (z-fighting), sane scale next to mc, stage clear.
"""
from shorts.scene import kf, shot

TITLE = "ENV TEST"
ENV_VERSION = "senja"
LOOK = {"ink": True}
LOCS = ["street", "house", "school_exterior", "shop", "playground", "crossroads", "downtown", "plaza",
        "sea_cliff", "classroom", "hallway", "living_room", "kitchen", "bedroom"]
BEATS = [{"id": "b1", "text": " ".join(["Checking every place in the world, one after another."] * 8), "pause": 0.2}]
SFX = []
CAST = {"hero": "mc"}
STEP = 30  # frames per location: 3 shots of 10


def scenes(T):
    out = []
    for i, loc in enumerate(LOCS):
        a = i * STEP
        b = T.END if i == len(LOCS) - 1 else a + STEP
        out.append({
            "id": f"t{i}_{loc}", "location": loc, "startFrame": a, "endFrame": b,
            "cameraShots": [
                shot(a, a + 10, [0, 8, 21], [0, 8, 21], [0, 4.6, -2], [0, 4.6, -2], 55, creep=0.001),     # default
                shot(a + 10, a + 20, [-14, 14, 34], [-14, 14, 34], [0, 3, -6], [0, 3, -6], 56, creep=0.001),  # wide 3/4
                shot(a + 20, b, [3, 4.6, 7], [3, 4.6, 7], [0, 3.6, 0], [0, 3.6, 0], 46, creep=0.001),          # close
            ],
            "characters": {"hero": [kf(a, [0, 0, 0], 0.0, "idle", "smile")]},
        })
    return out
