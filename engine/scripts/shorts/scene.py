"""Scene engine: keyframe/camera helpers, rule checks and the TypeScript story writer.

A story's `scenes(T)` function builds plain dicts with these helpers; `write_story()` checks them
(actor spacing, 2-3 s camera cuts, shot coverage) and writes src/story/currentStory.ts.
"""
from __future__ import annotations

import json
import math
import os

FPS = 30
HALF = math.pi / 2          # rotationY: 0 faces the camera (+Z), HALF faces +X (screen right), -HALF faces -X
OFF = [0, -80, 0]           # parking spot for an actor that is swapped out (other hair, crown, ...)
MIN_GAP = 4.5               # min distance between two actor centers (an R6 actor is ~4 studs wide with arms)
SHOT_MIN = 0.4              # seconds: winning shorts cut 0.4-1.7 s; below this a cut reads as a glitch
SHOT_MAX = 2.5              # seconds: none of the winner's 133 shots is longer than 2.5 s
SHOT_AVG_MAX = 1.4          # seconds: average shot length over the video (winner: ~1.0 s, half under 0.95 s)


# ---------------------------------------------------------------------------
# Building blocks
# ---------------------------------------------------------------------------
def kf(frame, pos, ry, anim, expr, prop=None, rx=None, rz=None, bubble=None, prop_scale=None, pose=None, reach=None,
       look=None, scale=None, face=None, mouth=None, addition=None):
    """One character keyframe. Position/rotation interpolate to the next keyframe; anim/expression/prop switch.
    prop_scale: size of the held/worn prop (1 = normal); interpolates, e.g. a backpack swelling from 1 to 2.5.
    scale: animated character scale multiplier on top of look.scale (1 = normal, feet stay locked at y = 0).
    pose: hand-made pose for THIS moment on top of the anim, joint offsets in degrees (torsoRotX, neckRotY,
          rShoulderX, lHipX, bodyRotZ, ... ; torsoOffsetY / bodyY in studs), eased to the next keyframe.
    reach: contact, e.g. reach={"actor": "hero", "to": "wrist", "hand": "both"} or {"point": [x, y, z], "hand": "both"}.
           A pair in contact may stand closer than MIN_GAP (CONTACT_GAP).
    look: actor id the eyes stay on (animated girl faces); "none" = idle eye darts. Default: the actor most in front.
    face / mouth / addition: Studio plugin only - a decal from the place's workspace.Face library ("Face_SlyGrin",
          "Mouth_SoftSmile", "Add_BlushSoft") or an rbxassetid, shown from this keyframe until the next one.
          face replaces the expression's face decal (boys / decal faces), mouth the girl's mouth, addition overlays
          (blush, tears, bruise). The Remotion render ignores them; keep `expr` matching the mood."""
    out = {"frame": int(frame), "position": [float(v) for v in pos], "rotationY": ry}
    if rx is not None:
        out["rotationX"] = rx
    if rz is not None:
        out["rotationZ"] = rz
    if scale is not None:
        out["scale"] = float(scale)
    out["anim"] = anim
    out["expression"] = expr
    if prop:
        out["prop"] = prop
    if bubble:
        out["chatBubble"] = bubble
    if prop_scale is not None:
        out["propScale"] = prop_scale
    if pose:
        out["pose"] = {k: float(v) for k, v in pose.items()}
    if reach:
        out["reach"] = reach
    if look:
        out["look"] = look
    if face:
        out["face"] = face
    if mouth:
        out["mouth"] = mouth
    if addition:
        out["addition"] = addition
    return out


def pose_pull(back=18, lean=-12):
    """Pose preset for pulling something toward you: lean back, feet braced (use with reach)."""
    return {"torsoRotX": -back, "bodyRotX": lean * 0.3, "rHipX": 14, "lHipX": -10}


def pose_pulled(left=-1, wobble=10):
    """Pose preset for being pulled sideways: torso tilts toward `left` (-1 = to their right side, +1 = left)."""
    return {"torsoRotZ": wobble * left, "neckRotZ": -wobble * 0.6 * left, "rShoulderZ": -70, "lShoulderZ": 70}


def pose_push(lean=15):
    """Pose preset for pushing: lean in, arms forward (pair with reach to the other actor's torso)."""
    return {"torsoRotX": lean, "lHipX": 18, "rHipX": -10}


def hold(a, b, pos, ry, anim, expr, prop=None):
    """Actor stays in place from frame a to b."""
    return [kf(a, pos, ry, anim, expr, prop), kf(b, pos, ry, anim, expr, prop)]


def face(src, dst) -> float:
    """rotationY that makes an actor at `src` look at `dst` (both [x, y, z])."""
    return math.atan2(dst[0] - src[0], dst[2] - src[2])


def shot(a, b, from_pos, to_pos, from_t, to_t, fov=50, shake=None, ease=None, orbit=None, roll=None, handheld=None,
         glide=None, creep=None, dof=None):
    """Camera move from frame a to b.
    ease: 'gentle' (default) | 'inOut' | 'in' | 'out' | 'linear' | 'snap'; orbit: degrees to arc around the target;
    roll: dutch degrees (number or (from, to)); handheld: drift amplitude in studs (default 0.05, 0 = tripod)."""
    s = {"startFrame": int(a), "endFrame": int(b), "fromPos": list(from_pos), "toPos": list(to_pos),
         "fromTarget": list(from_t), "toTarget": list(to_t), "fov": fov}
    for k, v in (("shake", shake), ("ease", ease), ("orbit", orbit), ("handheld", handheld), ("glide", glide),
                 ("creep", creep)):
        if v:
            s[k] = v
    if roll:
        s["roll"] = list(roll) if isinstance(roll, (tuple, list)) else roll
    if dof is not None:
        s["dof"] = dof
    return s


def dirty_ots(a, b, listener, speaker, side=1, dist=3.4, shoulder=1.2, height=4.4, fov=46, push=0.6):
    """Tight over-the-shoulder for two people close together: the listener's head and shoulder fill one edge of the
    frame (blurred), the speaker's face sharp beyond it; slow push. The romcom close-quarters workhorse."""
    dx, dz = _flat_dir(speaker, listener)
    px, pz = -dz * side, dx * side
    c = [listener[0] + dx * dist * 0.35 + px * shoulder, height, listener[2] + dz * dist * 0.35 + pz * shoulder]
    t = [speaker[0], 4.5, speaker[2]]
    c1 = [c[0] - dx * push, height, c[2] - dz * push]
    return shot(a, b, c, c1, t, t, fov, ease="gentle", dof=2.6)


def truck(a, b, center, dist=8.0, height=4.6, move=3.0, fov=46):
    """Camera slides sideways past the subject (parallax), e.g. as someone walks into frame or two people stand side
    by side. Linear, slow; reads as a live camera, not a cut."""
    x, _, z = center
    return shot(a, b, [x - move / 2, height, z + dist], [x + move / 2, height, z + dist],
                [x - move / 4, 4.3, z], [x + move / 4, 4.3, z], fov, ease="linear")


def close_up(a, b, actor_pos, scale=1.0, dist=7.0, side=0.0, fov=44, shake=None, push=1.2):
    """Face close-up on an actor standing at actor_pos (head height ~4.4 * scale)."""
    x, _, z = actor_pos
    h = 4.4 * scale
    return shot(a, b, [x + side, h + 0.6, z + dist], [x + side * 0.8, h + 0.4, z + dist - push],
                [x, h, z], [x, h, z], fov, shake)


def medium(a, b, center, dist=12.0, height=5.6, fov=50, drift=(0.0, 0.0, -1.2), shake=None):
    """Waist-up shot of 1-2 actors around `center` with a slow push/drift."""
    x, _, z = center
    p0 = [x, height, z + dist]
    p1 = [x + drift[0], height + drift[1] - 0.3, z + dist + drift[2]]
    return shot(a, b, p0, p1, [x, 4.3, z], [x + drift[0] * 0.5, 4.3, z], fov, shake)


def wide(a, b, center=(0, 0, 0), dist=20.0, height=7.4, fov=58, push=2.5, orbit=6):
    """Wide establishing shot of the stage (3 actors side by side need dist >= 20, fov 58-60).
    A small orbit adds parallax so the background slides behind the actors."""
    x, _, z = center
    return shot(a, b, [x, height, z + dist], [x, height - 0.4, z + dist - push], [x, 4.8, z - 1], [x, 4.7, z - 1], fov,
                orbit=orbit)


def orbit_shot(a, b, center=(0, 0, 0), dist=14.0, height=6.0, deg=30, fov=52, ease="inOut"):
    """Arc around the actors (hero moment / reveal). Positive deg swings counter-clockwise seen from above."""
    x, _, z = center
    return shot(a, b, [x, height, z + dist], [x, height, z + dist], [x, 4.4, z], [x, 4.4, z], fov, ease=ease, orbit=deg)


def crane(a, b, center=(0, 0, 0), dist=16.0, low=2.2, high=11.0, fov=54, up=True):
    """Crane rise (low hero angle -> high reveal) or drop (up=False)."""
    x, _, z = center
    y0, y1 = (low, high) if up else (high, low)
    return shot(a, b, [x, y0, z + dist], [x, y1, z + dist - 2], [x, 4.6, z], [x, 3.8, z - 2], fov, ease="inOut")


# ---- reference-style coverage (references/*.mp4): the camera works around the actors, not only in front ----
def _flat_dir(p0, p1):
    dx, dz = p1[0] - p0[0], p1[2] - p0[2]
    n = math.hypot(dx, dz) or 1.0
    return dx / n, dz / n


def ots(a, b, over, at, side=1, dist=6.0, height=5.6, fov=50, scale=1.0, shoulder=2.3):
    """Over-the-shoulder: the back/shoulder of `over` fills one side of the frame, `at` faces us behind it.
    side=1 puts the camera over the right shoulder (seen from `over`), -1 the left one."""
    dx, dz = _flat_dir(at, over)               # from `at` towards `over`, i.e. behind `over`
    px, pz = -dz * side, dx * side             # sideways offset
    # far enough back and off to the side that `over` only fills one edge of the frame
    cam = [over[0] + dx * dist + px * shoulder, height, over[2] + dz * dist + pz * shoulder]
    cam2 = [over[0] + dx * (dist - 0.7) + px * shoulder * 0.92, height - 0.1, over[2] + dz * (dist - 0.7) + pz * shoulder * 0.92]
    tgt = [at[0], 4.3 * scale, at[2]]
    return shot(a, b, cam, cam2, tgt, tgt, fov)


def low_angle(a, b, pos, dist=8.5, side=0.0, fov=54, rise=0.5, scale=1.0, shake=None, toward=None, cam_y=2.4):
    """Hero/menace low angle: camera near the ground looking up at the face (bullies, shouts, reveals).
    toward: a point the actor faces (e.g. the victim) so the camera sits in front of the face, not the back."""
    x, _, z = pos
    h = 4.4 * scale
    dx, dz = _flat_dir(pos, toward) if toward else (0.0, 1.0)
    px, pz = dz, -dx                                  # sideways
    c0 = [x + dx * dist + px * side, cam_y, z + dz * dist + pz * side]
    c1 = [x + dx * (dist - 0.7) + px * side * 0.9, cam_y + rise, z + dz * (dist - 0.7) + pz * side * 0.9]
    return shot(a, b, c0, c1, [x, h + 0.2, z], [x, h + 0.2, z], fov, shake)


def profile(a, b, p1, p2, dist=14.0, height=4.8, fov=50, slide=1.2):  # 9:16 frame is narrow: keep it far
    """Side-on two-shot of actors p1 and p2 facing each other: camera square to the line between them
    (on the open +Z side), sliding slowly along it."""
    dx, dz = _flat_dir(p1, p2)
    px, pz = -dz, dx
    if pz < 0:
        px, pz = -px, -pz
    mx, mz = (p1[0] + p2[0]) / 2, (p1[2] + p2[2]) / 2
    c0 = [mx + px * dist - dx * slide / 2, height, mz + pz * dist - dz * slide / 2]
    c1 = [mx + px * dist + dx * slide / 2, height, mz + pz * dist + dz * slide / 2]
    return shot(a, b, c0, c1, [mx, 4.2, mz], [mx, 4.2, mz], fov)


def track(a, b, p0, p1, mode="side", dist=7.5, height=4.6, side=1, fov=50):
    """Camera travels with an actor walking from p0 to p1 over [a, b] (match the actor's walk keys exactly).
    mode: 'side' (dolly alongside), 'front' (leads, actor walks into the lens), 'behind' (follows the back)."""
    dx, dz = _flat_dir(p0, p1)
    if mode == "front":
        ox, oz = dx * dist, dz * dist
    elif mode == "behind":
        ox, oz = -dx * dist + -dz * 1.2, -dz * dist + dx * 1.2
    else:
        ox, oz = -dz * dist * side, dx * dist * side
        if oz < 0:  # stay on the open (+Z) side of the stage, never inside the buildings behind it
            ox, oz = -ox, -oz
    c0 = [p0[0] + ox, height, p0[2] + oz]
    c1 = [p1[0] + ox, height, p1[2] + oz]
    return shot(a, b, c0, c1, [p0[0], 4.2, p0[2]], [p1[0], 4.2, p1[2]], fov, ease="linear", handheld=0.07)


def insert(a, b, point, dist=4.0, height=None, side=0.8, fov=40, push=0.8):
    """Detail / insert shot of a spot (feet, a prop, a door, the backpack) with a slow push-in."""
    x, y, z = point
    h = y + 0.8 if height is None else height
    return shot(a, b, [x + side, h, z + dist], [x + side * 0.8, h - 0.1, z + dist - push], [x, y, z], [x, y, z], fov)


def avenue(a, b, center=(0, 0, 0), back=20.0, side=-3.5, height=4.4, fov=48, push=3.0):
    """Street-level shot past the actors down the street (downtown): they stand in the lower third, the avenue,
    traffic and skyline recede behind them. side < 0 puts the camera over the road side."""
    x, _, z = center
    return shot(a, b, [x + side, height, z + back], [x + side, height, z + back - push],
                [x, 5.0, z - 40], [x, 5.0, z - 40], fov, ease="gentle")


def aerial(a, b, center=(0, 0, 0), height=55.0, back=60.0, fov=50, drift=20.0):
    """High drone shot straight down the street (downtown_overview / any big exterior): opening or ending."""
    x, _, z = center
    return shot(a, b, [x, height, z + back], [x, height - drift * 0.4, z + back - drift],
                [x, 0, z - 110], [x, 0, z - 130], fov, ease="inOut")


def establish(a, b, cam_from, cam_to, look_from, look_to, fov=56):
    """Empty establishing shot of the set (street perspective, a facade, the sky) before actors appear."""
    return shot(a, b, cam_from, cam_to, look_from, look_to, fov, ease="inOut")


def push_in(a, b, pos, toward=None, d0=12.0, d1=9.0, height=4.6, side=0.6, fov=46, scale=1.0, shake=None):
    """Slow dolly-in on an actor (the reference default for any line about that person): starts at d0 studs,
    ends at d1, eased out so it settles on the face. toward: point the actor faces."""
    x, _, z = pos
    h = 4.3 * scale
    dx, dz = _flat_dir(pos, toward) if toward else (0.0, 1.0)
    px, pz = dz, -dx
    c0 = [x + dx * d0 + px * side, height, z + dz * d0 + pz * side]
    c1 = [x + dx * d1 + px * side * 0.6, h + 0.2, z + dz * d1 + pz * side * 0.6]
    return shot(a, b, c0, c1, [x, h - 0.4, z], [x, h, z], fov, shake, ease="out")


def tilt(a, b, pos, y0=4.4, y1=0.8, dist=6.0, toward=None, fov=46):
    """Camera tilts (and sinks) from one height on the body to another: face -> shoes ('my shoes vanished'),
    shoes -> face (a reveal), or a building's door -> roof."""
    x, _, z = pos
    dx, dz = _flat_dir(pos, toward) if toward else (0.0, 1.0)
    cam_y0 = max(1.2, y0 + 0.4)
    cam_y1 = max(1.2, y1 + 0.4)
    return shot(a, b, [x + dx * dist, cam_y0, z + dz * dist], [x + dx * dist, cam_y1, z + dz * dist],
                [x, y0, z], [x, y1, z], fov, ease="inOut")


def ecu(a, b, pos, toward=None, dist=4.2, side=0.4, fov=40, scale=1.0, shake=None):
    """Extreme close-up: the face fills the frame (reactions, realisations, punchlines). Cut in for 0.6-1.5 s.
    toward: point the actor faces, so the camera sits in front of the face."""
    x, _, z = pos
    h = 4.4 * scale
    dx, dz = _flat_dir(pos, toward) if toward else (0.0, 1.0)
    px, pz = dz, -dx
    c0 = [x + dx * dist + px * side, h + 0.15, z + dz * dist + pz * side]
    c1 = [x + dx * (dist - 0.7) + px * side, h + 0.1, z + dz * (dist - 0.7) + pz * side]
    return shot(a, b, c0, c1, [x, h, z], [x, h, z], fov, shake, ease="out")


def snap(a, b, pos, toward=None, d0=9.0, d1=4.6, out=False, roll=None, scale=1.0, fov=44, shake=None):
    """Hard snap zoom on a key word (a loud word, a reveal): 85 % of the move lands in the first third of the
    shot, then it creeps. out=True snaps back (pull-out) instead. Use on about 1 shot in 10."""
    x, _, z = pos
    h = 4.4 * scale
    dx, dz = _flat_dir(pos, toward) if toward else (0.0, 1.0)
    near = [x + dx * d1, h + 0.1, z + dz * d1]
    far = [x + dx * d0, h + 0.6, z + dz * d0]
    c0, c1 = (near, far) if out else (far, near)
    return shot(a, b, c0, c1, [x, h - 0.2, z], [x, h, z], fov, shake, ease="snap", roll=roll)


def follow(a, b, p0, p1, dist=6.0, height=None, side=1, fov=48):
    """Camera rides along with a moving thing (thrown paper, a falling object, a runner's feet) from p0 to p1."""
    dx, dz = _flat_dir(p0, p1) if (p0[0], p0[2]) != (p1[0], p1[2]) else (1.0, 0.0)
    ox, oz = -dz * dist * side, dx * dist * side
    if oz < 0:
        ox, oz = -ox, -oz
    h0 = p0[1] + 0.8 if height is None else height
    h1 = p1[1] + 0.8 if height is None else height
    return shot(a, b, [p0[0] + ox, h0, p0[2] + oz], [p1[0] + ox, h1, p1[2] + oz], list(p0), list(p1), fov,
                ease="linear", handheld=0.08)


def fx(kind, a, b, actor=None, at=None, **opts):
    """One VFX entry for a scene's "vfx" list, e.g. fx("tears", 120, 180, actor="hero").
    opts: color, count, scale, seed, dir. Pick effects by meaning (SKILL.md "VFX"), not to decorate every shot."""
    e = {"type": kind, "startFrame": int(a), "endFrame": int(b)}
    if actor:
        e["actor"] = actor
    if at is not None:
        e["at"] = list(at)
    e.update(opts)
    return e


CROWD_PRESETS = ["schoolboy", "schoolgirl", "kid_boy", "kid_girl", "nerd", "cool_kid", "teen_girl", "noob",
                 "little_brother", "guest"]


def crowd(a, b, center=(0, 0, -6), rows=3, cols=5, gap=4.6, anim="idle", expr="smile", rot=0.0, presets=None,
          switch=None):
    """Background extras in a loose grid (assemblies, audiences, a street full of people).
    Returns {actor_id: keyframes}; merge into a scene's "characters". Ids are "<preset>#<n>", so no CAST entry needed.
    switch: optional (frame, anim, expr) - everyone changes at once (all yawn, all laugh, all fall)."""
    presets = presets or CROWD_PRESETS
    cx, _, cz = center
    out = {}
    n = 0
    for r in range(rows):
        for c in range(cols):
            x = cx + (c - (cols - 1) / 2) * gap + (gap / 2 if r % 2 else 0)
            z = cz - r * gap
            ry = rot + ((n * 37) % 11 - 5) * 0.04          # tiny per-person variation so it doesn't look cloned
            p = [round(x, 2), 0, round(z, 2)]
            keys = [kf(a, p, ry, anim, expr)]
            if switch:
                f, an, ex = switch
                d = (n * 7) % 5                                 # staggered by a few frames: a wave, not a robot
                keys += [kf(f + d - 1, p, ry, anim, expr), kf(f + d, p, ry, an, ex)]
            keys.append(kf(b, p, ry, keys[-1]["anim"], keys[-1]["expression"]))
            out[f"{presets[n % len(presets)]}#{n}"] = keys
            n += 1
    return out


def glide(s, frames=24):
    """Turn a hard cut into a smooth camera move from the previous shot (smootherstep over `frames`, 18-40).
    Use within one place for reframes (wide -> medium on the same people); keep hard cuts for new places/subjects."""
    s["glide"] = int(frames)
    return s


def split_shots(a, b, makers):
    """Cut the window [a, b) into len(makers) equal shots. makers: list of fn(a, b) -> shot (e.g. lambda a, b: wide(a, b))."""
    n = len(makers)
    edges = [a + round((b - a) * i / n) for i in range(n + 1)]
    return [m(edges[i], edges[i + 1]) for i, m in enumerate(makers)]


def cover(a, b, makers, target_sec=1.1):
    """Fill [a, b) with cuts of ~target_sec (about 1 s), cycling through the camera makers.
    e.g. cover(a, b, [lambda a, b: wide(a, b), lambda a, b: close_up(a, b, HERO)])"""
    n = max(1, round((b - a) / (target_sec * FPS)))
    return split_shots(a, b, [makers[i % len(makers)] for i in range(n)])


# ---------------------------------------------------------------------------
# Checks
# ---------------------------------------------------------------------------
def _pos_at(keys, f):
    if f <= keys[0]["frame"]:
        return keys[0]["position"]
    for a, b in zip(keys, keys[1:]):
        if a["frame"] <= f <= b["frame"]:
            if b["frame"] == a["frame"]:
                return b["position"]
            t = (f - a["frame"]) / (b["frame"] - a["frame"])
            return [a["position"][i] + (b["position"][i] - a["position"][i]) * t for i in range(3)]
    return keys[-1]["position"]


def _scale(actor, cast):
    entry = cast.get(actor)
    return entry.get("scale", 1.0) if isinstance(entry, dict) else 1.0


def _scale_at(keys, f, actor, cast):
    base = _scale(actor, cast)
    if not keys or f <= keys[0]["frame"]:
        return base * (keys[0].get("scale", 1.0) if keys else 1.0)
    for a, b in zip(keys, keys[1:]):
        if a["frame"] <= f <= b["frame"]:
            if b["frame"] == a["frame"]:
                return base * b.get("scale", 1.0)
            t = (f - a["frame"]) / (b["frame"] - a["frame"])
            return base * (a.get("scale", 1.0) + (b.get("scale", 1.0) - a.get("scale", 1.0)) * t)
    return base * keys[-1].get("scale", 1.0)


CONTACT_GAP = 2.2         # studs between centers allowed for a pair in contact (reach), arms' length apart
ROMCOM_GAP = 2.6          # STYLE = "romcom": two people side by side / face to face, shoulders just clear


def _contact_pairs(sc) -> set:
    """Pairs that touch in this scene (any keyframe with reach), so they may stand closer than MIN_GAP."""
    pairs = set()
    for n, keys in sc["characters"].items():
        for k in keys:
            r = k.get("reach")
            for x in (r if isinstance(r, list) else [r] if r else []):
                if x.get("actor"):
                    pairs.add(frozenset((n, x["actor"])))
    return pairs


def check_spacing(scenes, cast, style="town") -> list[str]:
    # romcom plays shoulder to shoulder (lift, bench, leaning in): R6 shoulders need 2.6 studs, not 4.5
    base = ROMCOM_GAP if style == "romcom" else MIN_GAP
    msgs, seen = [], set()
    for sc in scenes:
        contact = _contact_pairs(sc)
        # silhouette actors are shadows lying on the ground under someone: they never collide
        actors = [(n, k) for n, k in sc["characters"].items()
                  if not (isinstance(cast.get(n), dict) and cast[n].get("silhouette"))]
        for f in range(sc["startFrame"], sc["endFrame"], 2):
            pts = [(n, _pos_at(k, f), _scale_at(k, f, n, cast)) for n, k in actors if k]
            pts = [(n, p, s) for n, p, s in pts if p[1] > -10]
            for i in range(len(pts)):
                for j in range(i + 1, len(pts)):
                    (n1, p1, s1), (n2, p2, s2) = pts[i], pts[j]
                    gap = CONTACT_GAP if frozenset((n1, n2)) in contact else base
                    need = gap * (s1 + s2) / 2
                    d = math.hypot(p1[0] - p2[0], p1[2] - p2[2])
                    if d < need and (sc["id"], n1, n2) not in seen:
                        seen.add((sc["id"], n1, n2))
                        msgs.append(f"SPACING {sc['id']} frame {f}: {n1} <-> {n2} only {d:.2f} apart (min {need:.2f})")
    return msgs


# Shot-mix rule measured on references/*.mp4: viewers must see bodies, places and action, so close-ups are the
# seasoning, not the meal. Framing = studs of picture height at the subject (an R6 actor is ~5.4 studs tall).
CLOSE_FRAME = 6.0        # < this many studs of picture height: close-up / extreme close-up (ecu, close_up)
WIDE_FRAME = 12.0        # > this: full body with the place around it (wide, profile, establish)
CLOSE_MAX_SHARE = 0.25   # at most 25 % of shots may be close-ups (the town must stay visible)
CLOSE_MAX_RUN = 2        # never more than 2 close-ups in a row
WIDE_MIN_SHARE = 0.35    # at least 35 % full-body / wide shots: the world around the actors sells the story


def framing(s) -> float:
    """Picture height in studs at the camera target, at the middle of the shot."""
    import math as _m
    c = [(a + b) / 2 for a, b in zip(s["fromPos"], s["toPos"])]
    t = [(a + b) / 2 for a, b in zip(s["fromTarget"], s["toTarget"])]
    d = _m.dist(c, t)
    return 2 * d * _m.tan(_m.radians(s.get("fov", 50)) / 2)


def shot_size(s) -> str:
    h = framing(s)
    return "close" if h < CLOSE_FRAME else "wide" if h > WIDE_FRAME else "medium"


# STYLE = "romcom" (two-person dialogue, face-to-face) lives on close-ups and reaction shots
FRAMING_BY_STYLE = {"town": (CLOSE_MAX_SHARE, WIDE_MIN_SHARE, CLOSE_MAX_RUN), "romcom": (0.65, 0.08, 4)}


def check_framing(scenes, style="town", talk=()) -> list[str]:
    """talk: (start, end) frames of beats a character speaks (not the narrator). A close-up during such a line is
    the camera on the face of whoever is talking: it never counts against the close-up limits."""
    close_max, wide_min, run_max = FRAMING_BY_STYLE.get(style, FRAMING_BY_STYLE["town"])
    shots = sorted((s for sc in scenes for s in sc["cameraShots"]), key=lambda s: s["startFrame"])
    if len(shots) < 6:
        return []
    speaking = lambda s: any(a <= (s["startFrame"] + s["endFrame"]) / 2 < b for a, b in talk)
    sizes = ["talk" if shot_size(s) == "close" and speaking(s) else shot_size(s) for s in shots]
    n = max(1, len([z for z in sizes if z != "talk"]))  # shares are over the shots that are not on a talking face
    msgs = []
    close, wide = sizes.count("close") / n, sizes.count("wide") / n
    if close > close_max:
        msgs.append(f"FRAMING: {close:.0%} of shots are close-ups (max {close_max:.0%}); "
                    f"turn some push_in/ecu into medium/ots/track so the place and bodies show")
    if wide < wide_min:
        msgs.append(f"FRAMING: only {wide:.0%} full-body/wide shots (min {wide_min:.0%}); "
                    f"add wide/establish/track/profile shots")
    run = 0
    for s, z in zip(shots, sizes):
        run = run + 1 if z == "close" else 0
        if run == run_max + 1:
            msgs.append(f"FRAMING: {run} close-ups in a row ending at frame {s['endFrame']}; cut out to a medium/wide")
    return msgs


HOOK_FRAMES = 90          # the first 3 s decide whether the viewer swipes away


def check_hook(scenes) -> list[str]:
    """First 3 s: fast cuts, a person on screen within 1 s, the rule SEEN (an effect/overlay) within 1.5 s,
    and no slow empty aerial up front. Measured on the references: 2-3 cuts in the first 3 s."""
    msgs = []
    shots = sorted((s for sc in scenes for s in sc["cameraShots"]), key=lambda s: s["startFrame"])
    cuts = sum(1 for s in shots if 0 < s["startFrame"] < HOOK_FRAMES)
    if cuts < 2:
        msgs.append(f"HOOK: only {cuts} cut(s) in the first 3 s (need 2+); open with quick shots that SHOW the rule")
    first_actor = min((sc["startFrame"] for sc in scenes if sc.get("characters") and sc["startFrame"] < HOOK_FRAMES),
                      default=None)
    if first_actor is None or first_actor > 30:
        msgs.append("HOOK: no character on screen in the first 1 s; start on a person living the rule, the aerial can come later")
    pops = [e["startFrame"] for sc in scenes for e in (sc.get("vfx") or []) + (sc.get("overlays") or [])]
    # a prop that shows the rule on the actor (counter, badge, crown, swollen bag) counts too
    pops += [k["frame"] for sc in scenes if sc["startFrame"] < 45 for keys in (sc.get("characters") or {}).values()
             for k in keys if k.get("prop") not in (None, "none")]
    if not any(f < 45 for f in pops):
        msgs.append("HOOK: nothing pops in the first 1.5 s; add the rule's visual (a vfx, overlay sign/stamp/icon, prop change)")
    if shots and shots[0]["endFrame"] - shots[0]["startFrame"] > 36:
        msgs.append(f"HOOK: first shot lasts {(shots[0]['endFrame'] - shots[0]['startFrame']) / FPS:.1f}s; keep it <= 1.2 s")
    return msgs


def check_shots(scenes) -> list[str]:
    msgs, durs = [], []
    for sc in scenes:
        shots = sorted(sc["cameraShots"], key=lambda s: s["startFrame"])
        if not shots:
            msgs.append(f"SHOTS {sc['id']}: no camera shots")
            continue
        if shots[0]["startFrame"] > sc["startFrame"] or shots[-1]["endFrame"] < sc["endFrame"]:
            msgs.append(f"SHOTS {sc['id']}: shots cover {shots[0]['startFrame']}..{shots[-1]['endFrame']}, scene is {sc['startFrame']}..{sc['endFrame']}")
        for s1, s2 in zip(shots, shots[1:]):
            if s2["startFrame"] > s1["endFrame"]:
                msgs.append(f"SHOTS {sc['id']}: gap between frames {s1['endFrame']} and {s2['startFrame']}")
        for s in shots:
            dur = (s["endFrame"] - s["startFrame"]) / FPS
            durs.append(dur)
            if dur > SHOT_MAX:
                msgs.append(f"SHOTS {sc['id']} {s['startFrame']}..{s['endFrame']}: {dur:.1f}s is too long (cut about every 1 s, max {SHOT_MAX}s)")
            if dur < SHOT_MIN:
                msgs.append(f"SHOTS {sc['id']} {s['startFrame']}..{s['endFrame']}: {dur:.1f}s is too short (min {SHOT_MIN}s)")
    if durs and sum(durs) / len(durs) > SHOT_AVG_MAX:
        msgs.append(f"SHOTS: average shot is {sum(durs) / len(durs):.2f}s over {len(durs)} shots (max {SHOT_AVG_MAX}s): cut more often")
    return msgs


def check_scenes(scenes, end) -> list[str]:
    msgs = []
    ordered = sorted(scenes, key=lambda s: s["startFrame"])
    if ordered[0]["startFrame"] != 0:
        msgs.append("SCENES: first scene must start at frame 0")
    for a, b in zip(ordered, ordered[1:]):
        if a["endFrame"] != b["startFrame"]:
            msgs.append(f"SCENES: {a['id']} ends at {a['endFrame']} but {b['id']} starts at {b['startFrame']}")
    if ordered[-1]["endFrame"] != end:
        msgs.append(f"SCENES: last scene ends at {ordered[-1]['endFrame']}, audio ends at {end}")
    return msgs


def check_studio_polish(scenes) -> list[str]:
    """Catch recurring Studio cutscene defects: floating walk->sit, Add_BlushStrong, moonwalk/slow-mo walk, slow Y-pop, and zero-zoom cameras."""
    msgs = []
    shots_total, zoom_shots = 0, 0
    for sc in scenes:
        for actor, kfs in sc.get("characters", {}).items():
            for i, k in enumerate(kfs):
                if k.get("addition") == "Add_BlushStrong":
                    msgs.append(f"POLISH: {sc['id']}.{actor}@{k['frame']} uses Add_BlushStrong (use Add_BlushSoft)")
                if i > 0:
                    prev = kfs[i - 1]
                    df = k["frame"] - prev["frame"]
                    px, py, pz = prev["position"]
                    cx, cy, cz = k["position"]
                    if py <= 0.15 and k.get("anim") == "sit" and cy >= 0.5 and df > 2:
                        msgs.append(
                            f"POLISH: {sc['id']}.{actor} floats Y={py}->{cy} over f={prev['frame']}..{k['frame']} "
                            f"before sit (add Y=0 arrival key at f={k['frame'] - 1})"
                        )
                    if ((py <= -10.0 and cy > -5.0) or (cy <= -10.0 and py > -5.0)) and df > 2:
                        msgs.append(
                            f"POLISH: {sc['id']}.{actor} interpolates Y={py}->{cy} over {df}f "
                            f"(use 1-frame snap on a cut instead of gliding through floor)"
                        )
                    hdist = math.hypot(cx - px, cz - pz)
                    if prev.get("anim") in ("walk", "sprint") and hdist >= 1.2 and df > 0:
                        speed = hdist / (df / FPS)
                        if speed < 1.8:
                            msgs.append(
                                f"POLISH: {sc['id']}.{actor} slow-mo walk ({hdist:.1f} studs in {df / FPS:.2f}s = {speed:.1f} st/s < 1.8)"
                            )
                        want_ry = face(prev["position"], k["position"])
                        diff = abs((prev.get("rotationY", 0.0) - want_ry + math.pi) % (2 * math.pi) - math.pi)
                        if diff > 1.05:
                            msgs.append(
                                f"POLISH: {sc['id']}.{actor}@{prev['frame']} walks sideways/backwards "
                                f"(ry={prev.get('rotationY', 0.0):.2f} vs travel={want_ry:.2f}; use face(start, end))"
                            )
        for sh in sc.get("cameraShots", []):
            shots_total += 1
            d0 = math.dist(sh["fromPos"], sh["fromTarget"])
            d1 = math.dist(sh["toPos"], sh["toTarget"])
            if abs(d1 - d0) >= 0.4:
                zoom_shots += 1
    if shots_total >= 10 and zoom_shots / shots_total < 0.25:
        msgs.append(f"POLISH: only {zoom_shots}/{shots_total} shots have dolly zoom-in/out (>= 25% required)")
    # an idle/sit actor that slides > 2 studs/s is auto-switched to a walk by the Studio plugin -> moonwalk / air-walk
    for sc in scenes:
        for actor, kfs in sc.get("characters", {}).items():
            for prev, k in zip(kfs, kfs[1:]):
                df = k["frame"] - prev["frame"]
                if df <= 1 or prev.get("anim") in ("walk", "sprint") or min(prev["position"][1], k["position"][1]) <= -10:
                    continue
                d = math.hypot(k["position"][0] - prev["position"][0], k["position"][2] - prev["position"][2])
                if d / (df / FPS) > 2.0:
                    msgs.append(f"POLISH: {sc['id']}.{actor} '{prev.get('anim')}' slides {d:.1f} studs in {df}f "
                                f"(> 2 st/s: Studio turns it into a walk; use anim walk + face(), slow it, or a 1-frame cut)")
    # a pop from Y=-40 must land on a camera cut, not mid-shot (set "midShotPop": True on the key if it is meant)
    for sc in scenes:
        cuts = {sh["startFrame"] for sh in sc.get("cameraShots", [])}
        for actor, kfs in sc.get("characters", {}).items():
            for prev, k in zip(kfs, kfs[1:]):
                if prev["position"][1] <= -10 < k["position"][1] and k["frame"] not in cuts and not k.get("midShotPop"):
                    msgs.append(f"POLISH: {sc['id']}.{actor} pops in at f{k['frame']} mid-shot (move the snap onto a cut: "
                                f"{sorted(c for c in cuts if abs(c - k['frame']) < 40)})")
    return msgs


def _actor_at(kfs, f):
    """Linear position + anim of an actor at frame f (holds before/after its keys)."""
    if f <= kfs[0]["frame"]:
        return kfs[0]["position"], kfs[0].get("anim"), kfs[0].get("scale", 1)
    for a, b in zip(kfs, kfs[1:]):
        if a["frame"] <= f <= b["frame"]:
            t = (f - a["frame"]) / max(1, b["frame"] - a["frame"])
            return [a["position"][i] + (b["position"][i] - a["position"][i]) * t for i in range(3)], a.get("anim"), a.get("scale", 1)
    return kfs[-1]["position"], kfs[-1].get("anim"), kfs[-1].get("scale", 1)


def check_camera_clear(scenes) -> list[str]:
    """Camera inside / right next to an actor, or an actor standing on the line camera -> target.
    Samples each shot at start, middle and end. Actors are head + torso points (sit: head 3.0 above
    the seat, standing: 4.5). Does not see set geometry (walls, doors, furniture): Studio raycast for that."""
    msgs = []
    for sc in scenes:
        chars = {a: k for a, k in sc.get("characters", {}).items() if k}
        for si, sh in enumerate(sc.get("cameraShots", [])):
            if sh.get("blockOk"):  # deliberate back view / foreground wipe
                continue
            seen = set()
            for u in (0.02, 0.5, 0.98):
                f = sh["startFrame"] + (sh["endFrame"] - sh["startFrame"]) * u
                cam = [sh["fromPos"][i] + (sh["toPos"][i] - sh["fromPos"][i]) * u for i in range(3)]
                tgt = [sh["fromTarget"][i] + (sh["toTarget"][i] - sh["fromTarget"][i]) * u for i in range(3)]
                seg = [tgt[i] - cam[i] for i in range(3)]
                L2 = sum(c * c for c in seg) or 1e-6
                for actor, kfs in chars.items():
                    p, anim, s = _actor_at(kfs, f)
                    if p[1] <= -10:
                        continue
                    hy = 3.0 if anim == "sit" else 4.5
                    head = [p[0], p[1] + hy * s, p[2]]
                    torso = [p[0], p[1] + (hy - 1.5) * s, p[2]]
                    subject = math.dist(head, tgt) < 1.3 or math.dist(torso, tgt) < 1.0
                    near = min(math.dist(cam, head), math.dist(cam, torso))
                    if near < 2.6 and (actor, "in") not in seen:
                        seen.add((actor, "in"))
                        msgs.append(f"CAMERA: {sc['id']}#{si} f{int(f)} lens {near:.1f} studs from {actor} (inside hair/body)")
                    if subject or (actor, "block") in seen:
                        continue
                    for pt in (head, torso):
                        t = sum((pt[i] - cam[i]) * seg[i] for i in range(3)) / L2
                        if 0.05 < t < 0.9:
                            d = math.dist(pt, [cam[i] + seg[i] * t for i in range(3)])
                            if d < 1.2:
                                seen.add((actor, "block"))
                                msgs.append(f"CAMERA: {sc['id']}#{si} f{int(f)} {actor} stands between lens and target "
                                            f"({d:.1f} studs off the line): move the camera to the open side")
                                break
    return msgs


# ---------------------------------------------------------------------------
# TypeScript writer
# ---------------------------------------------------------------------------
def ts(v, indent=0):
    pad = "  " * indent
    if isinstance(v, str):
        return "'" + v.replace("\\", "\\\\").replace("'", "\\'").replace("\n", "\\n") + "'"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return str(round(v, 4)) if isinstance(v, float) else str(v)
    if isinstance(v, dict):
        lines = [f"{pad}  {k if k.isidentifier() else ts(k)}: {ts(val, indent + 1)}," for k, val in v.items() if val is not None]
        return "{\n" + "\n".join(lines) + f"\n{pad}" + "}"
    if isinstance(v, (list, tuple)):
        return "[" + ", ".join(ts(x, indent) for x in v) + "]"
    raise TypeError(repr(v))


def write_story(title, scenes, cast, cues, out_path="src/story/currentStory.ts", env_version=None, look=None,
                captions=True, style="town", editor_json=None, base_scenes=None, talk=(), prop_tracks=None,
                extra_frames=0) -> list[str]:
    end = cues["durationInFrames"] + int(extra_frames or 0)
    problems = (check_scenes(scenes, end) + check_shots(scenes) + check_spacing(scenes, cast, style)
                + check_framing(scenes, style, talk) + check_hook(scenes) + check_studio_polish(scenes)
                + check_camera_clear(scenes))
    _sizes = [shot_size(x) for sc in scenes for x in sc["cameraShots"]]
    if _sizes:
        print("Shot mix: " + ", ".join(f"{k} {_sizes.count(k) / len(_sizes):.0%}" for k in ("close", "medium", "wide"))
              + (" (close-ups on a speaking face do not count against the limit)" if talk else ""))
    story = {
        "title": title, "fps": FPS, "durationInFrames": end, "width": 1080, "height": 1920,
        "envVersion": env_version, "cast": cast or None, "look": look, "scenes": scenes,
        # CAPTIONS = False in a story: no burned-in subtitles (the user adds their own in the editor)
        "captions": cues["captions"] if captions else [],
    }
    if prop_tracks:
        story["propTracks"] = prop_tracks
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("// GENERATED by scripts/make_short.py from stories/*.py. Do not edit by hand.\n")
        f.write("import { RobloxShortStory } from '../types/schema';\n\n")
        f.write("export const CURRENT_STORY: RobloxShortStory = " + ts(story) + ";\n")
    if editor_json:
        # the 3D editor loads this: the same story with the AI's scenes (it layers stories/<slug>.edits.json itself)
        os.makedirs(os.path.dirname(editor_json), exist_ok=True)
        with open(editor_json, "w", encoding="utf-8") as f:
            json.dump({**story, "scenes": base_scenes if base_scenes is not None else scenes}, f)
    print(f"Story: {out_path} ({end} frames, {len(scenes)} scenes, "
          f"{sum(len(s['cameraShots']) for s in scenes)} camera shots)")
    return problems


if __name__ == "__main__":
    # self-check of the reference-style helpers
    o = ots(0, 30, [-2, 0, 0], [2, 0, 0])
    assert o["fromPos"][0] < -2 and o["fromTarget"][0] == 2       # camera sits behind `over`, aims at `at`
    t = track(0, 60, [-8, 0, 1], [4, 0, 1])
    assert t["fromPos"][0] == -8 and t["toPos"][0] == 4 and t["ease"] == "linear"
    assert low_angle(0, 30, [0, 0, 0])["fromPos"][1] < 3
    cr = crowd(0, 60, rows=2, cols=3, switch=(30, "dance", "laugh"))
    assert len(cr) == 6 and all("#" in k for k in cr) and cr["schoolboy#0"][-1]["anim"] == "dance"
    # self-check for check_studio_polish
    bad_scene = [{"id": "t", "cameraShots": [], "characters": {"g": [
        {"frame": 0, "position": [0, 0, 0], "anim": "walk", "addition": "Add_BlushStrong"},
        {"frame": 20, "position": [2, 1.45, 0], "anim": "sit"},
    ]}}]
    p = check_studio_polish(bad_scene)
    assert any("Add_BlushStrong" in m for m in p) and any("floats" in m for m in p)
    good_scene = [{"id": "t", "cameraShots": [], "characters": {"g": [
        {"frame": 0, "position": [0, 0, 0], "rotationY": face([0, 0, 0], [2, 0, 0]), "anim": "walk", "addition": "Add_BlushSoft"},
        {"frame": 19, "position": [2, 0, 0], "anim": "idle"},
        {"frame": 20, "position": [2, 1.45, 0], "anim": "sit"},
    ]}}]
    assert check_studio_polish(good_scene) == [], check_studio_polish(good_scene)
    # check_camera_clear: lens inside an actor, actor on the line, clean shot
    two = {"a": [kf(0, [0, 0, 0], 0, "idle", "smile")], "b": [kf(0, [0, 0, -4], 0, "idle", "smile")]}
    inside = [{"id": "c", "characters": two, "cameraShots": [shot(0, 30, [0.5, 4.6, 0.8], [0.5, 4.6, 0.8], [0, 4.4, -4], [0, 4.4, -4])]}]
    behind = [{"id": "c", "characters": two, "cameraShots": [shot(0, 30, [0, 5, 6], [0, 5, 6], [0, 4.4, -4], [0, 4.4, -4])]}]
    clean = [{"id": "c", "characters": two, "cameraShots": [shot(0, 30, [5, 5, 4], [5, 5, 4], [0, 4.4, -4], [0, 4.4, -4])]}]
    assert any("lens" in m for m in check_camera_clear(inside)) and any("between" in m for m in check_camera_clear(behind))
    assert check_camera_clear(clean) == [], check_camera_clear(clean)
    pop = [{"id": "p", "cameraShots": [shot(0, 30, [0, 5, 9], [0, 5, 9], [0, 4, 0], [0, 4, 0]), shot(30, 60, [0, 5, 9], [0, 5, 9], [0, 4, 0], [0, 4, 0])],
            "characters": {"g": [kf(0, [0, -40, 0], 0, "idle", "smile"), kf(14, [0, -40, 0], 0, "idle", "smile"), kf(15, [0, 0.7, 0], 0, "idle", "smile")]}}]
    assert any("mid-shot" in m for m in check_studio_polish(pop))
    slide = [{"id": "s", "cameraShots": [], "characters": {"g": [kf(0, [0, 0, 0], 0, "idle", "smile"), kf(15, [3, 0, 0], 0, "idle", "smile")]}}]
    assert any("slides" in m for m in check_studio_polish(slide))
    assert ecu(0, 20, [0, 0, 0])["fov"] == 40
    assert shot_size(ecu(0, 20, [0, 0, 0])) == "close" and shot_size(wide(0, 30)) == "wide"
    assert shot_size(medium(0, 30, [0, 0, 0])) == "medium"
    good = [{"id": "h", "startFrame": 0, "endFrame": 90, "characters": {"x": []}, "vfx": [fx("shockwave", 10, 40)],
             "cameraShots": [shot(0, 30, [0, 5, 9], [0, 5, 8], [0, 4, 0], [0, 4, 0]),
                             shot(30, 60, [0, 5, 9], [0, 5, 8], [0, 4, 0], [0, 4, 0]),
                             shot(60, 90, [0, 5, 9], [0, 5, 8], [0, 4, 0], [0, 4, 0])]}]
    assert check_hook(good) == [], check_hook(good)
    bad = [{"id": "h", "startFrame": 0, "endFrame": 90, "characters": {},
            "cameraShots": [shot(0, 90, [0, 60, 90], [0, 50, 80], [0, 0, 0], [0, 0, 0])]}]
    assert len(check_hook(bad)) == 4
    sc = {"id": "c", "startFrame": 0, "endFrame": 4, "characters": {
        "a": [kf(0, [0, 0, 0], 0, "idle", "smile", reach={"actor": "b"})], "b": [kf(0, [2.6, 0, 0], 0, "idle", "smile")]}}
    assert check_spacing([sc], {}) == [], check_spacing([sc], {})
    print("scene helpers ok")
