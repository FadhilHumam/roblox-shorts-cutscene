"""3D editor edits (F:/.AI/ShortRoblox/3DEditor) layered on top of a story's scenes.

stories/<slug>.edits.json, written by the editor:
  {"version": 1,
   "camera": {"<scene id>#<shot index>": {"fromPos": [..], "toPos": [..], "fromTarget": [..], "toTarget": [..], "fov": n}},
   "keys":   {"<scene id>#<actor id>#<key index>": {"position": [..], "rotationY": n, "anim": s, "expression": s,
                                                    "look": s, "pose": {..}, "frame": n, "_delete": true}},
   "added":  {"<scene id>#<actor id>": [<full keyframe>, ...]}}   # new keyframes, merged in by frame
Each entry overrides those fields of that shot / keyframe; the story file itself is never changed, so the AI can keep
editing it and the user's edits stay on top. An entry whose shot / key no longer exists is reported as stale.
"""
from __future__ import annotations

import json
import os

CAMERA_FIELDS = ("fromPos", "toPos", "fromTarget", "toTarget", "fov", "startFrame", "endFrame", "ease")
KEY_FIELDS = ("position", "rotationY", "anim", "expression", "look", "pose", "frame")


def edits_path(story_path: str) -> str:
    return os.path.splitext(story_path)[0] + ".edits.json"


def load_edits(story_path: str) -> dict:
    p = edits_path(story_path)
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}


def apply_edits(scenes: list, edits: dict) -> tuple[int, list[str]]:
    """Apply in place; returns (applied count, stale entry names)."""
    by_id = {s["id"]: s for s in scenes}
    applied, stale = 0, []
    for name, ov in (edits.get("camera") or {}).items():
        sid, _, i = name.rpartition("#")
        shots = by_id.get(sid, {}).get("cameraShots", [])
        if not i.isdigit() or int(i) >= len(shots):
            stale.append(name)
            continue
        shots[int(i)].update({k: v for k, v in ov.items() if k in CAMERA_FIELDS})
        applied += 1
    touched = set()  # actor key lists to re-sort by frame (edited frames, deletions, additions)
    for name, ov in (edits.get("keys") or {}).items():
        parts = name.split("#")
        # actor ids may contain '#' (crowd extras "schoolboy#3"): scene first, index last, actor in between
        sid, actor, i = parts[0], "#".join(parts[1:-1]), parts[-1]
        keys = by_id.get(sid, {}).get("characters", {}).get(actor, [])
        if not i.isdigit() or int(i) >= len(keys):
            stale.append(name)
            continue
        key = keys[int(i)]
        if ov.get("_delete"):
            key["_delete"] = True
            touched.add((sid, actor))
            applied += 1
            continue
        if "frame" in ov:
            touched.add((sid, actor))
        for k, v in ov.items():
            if k not in KEY_FIELDS:
                continue
            if v is None:
                key.pop(k, None)  # editor cleared it (e.g. look back to automatic)
            else:
                key[k] = v
        applied += 1
    for name, new in (edits.get("added") or {}).items():
        sid, _, actor = name.partition("#")
        chars = by_id.get(sid, {}).get("characters")
        if chars is None:
            stale.append(name)
            continue
        chars.setdefault(actor, []).extend(dict(k) for k in new)
        touched.add((sid, actor))
        applied += len(new)
    for sid, actor in touched:
        chars = by_id[sid]["characters"]
        chars[actor] = sorted((k for k in chars[actor] if not k.get("_delete")), key=lambda k: k["frame"])
    return applied, stale


if __name__ == "__main__":
    sc = [{"id": "s1", "cameraShots": [{"fov": 50, "fromPos": [0, 0, 0]}],
           "characters": {"a": [{"position": [0, 0, 0], "look": "b"}], "x#2": [{"position": [1, 0, 0]}]}}]
    n, st = apply_edits(sc, {"camera": {"s1#0": {"fov": 40, "junk": 1}, "s1#5": {"fov": 1}},
                             "keys": {"s1#a#0": {"position": [3, 0, 1], "look": None}, "s1#x#2#0": {"rotationY": 1.5}}})
    assert n == 3 and st == ["s1#5"], (n, st)
    assert sc[0]["cameraShots"][0] == {"fov": 40, "fromPos": [0, 0, 0]}
    assert sc[0]["characters"]["a"][0] == {"position": [3, 0, 1]}
    assert sc[0]["characters"]["x#2"][0]["rotationY"] == 1.5
    sc = [{"id": "s", "cameraShots": [], "characters": {"a": [{"frame": 0}, {"frame": 30}, {"frame": 60}]}}]
    n, st = apply_edits(sc, {"keys": {"s#a#1": {"_delete": True}, "s#a#2": {"frame": 10}}, "added": {"s#a": [{"frame": 45}]}})
    assert [k["frame"] for k in sc[0]["characters"]["a"]] == [0, 10, 45] and st == [], sc
    print("edits ok")
