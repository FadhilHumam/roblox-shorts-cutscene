"""Merge Roblox Studio animation exports (scripts/roblox_export_anims.lua output) into src/anims/robloxClips.json.

Each input file holds the JSON returned by _G.__rbx_export(...) (optionally wrapped as <<JSON>>...<<END>>; a long clip
may be split over several files by time, its tracks are joined). Clip ids become rb_<name>; existing ids are replaced.
Then add the new ids to AnimationMode in src/types/schema.ts (or re-run this script with --schema).

    python scripts/merge_roblox_anims.py export1.txt export2.txt [--schema]
"""
import json
import re
import sys

OUT = "src/anims/robloxClips.json"
SCHEMA = "src/types/schema.ts"


def slug(name: str) -> str:
    n = name.replace("Short - ", "").replace(" (Dance)", "_dance")
    return "rb_" + re.sub(r"[^a-z0-9]+", "_", n.lower()).strip("_")


def load(path):
    t = open(path, encoding="utf-8").read()
    m = re.search(r"<<JSON>>(.*)<<END>>", t, re.S)
    data = json.loads(m.group(1) if m else t.strip())
    return data if isinstance(data, list) else [data]


def main(paths, schema):
    try:
        clips = json.load(open(OUT, encoding="utf-8"))
    except FileNotFoundError:
        clips = {}
    fresh = {}
    for p in paths:
        for a in load(p):
            sid = slug(a["name"])
            if sid in fresh:  # a clip split over several files
                for j, rows in a["tracks"].items():
                    fresh[sid]["tracks"].setdefault(j, []).extend(rows)
            else:
                fresh[sid] = {"source": a["name"], "loop": a["loop"], "length": a["length"], "tracks": a["tracks"]}
    for c in fresh.values():
        for rows in c["tracks"].values():
            rows.sort(key=lambda r: r[0])
    clips.update(fresh)
    json.dump(clips, open(OUT, "w", encoding="utf-8"), separators=(",", ":"))
    print(f"{len(fresh)} clip(s) merged, {len(clips)} total: {', '.join(fresh)}")
    if schema:
        s = open(SCHEMA, encoding="utf-8").read()
        m = re.search(r"export type AnimationMode =([^;]*);", s, re.S)
        add = "".join(f"\n  | '{n}'" for n in clips if f"'{n}'" not in m.group(1))
        s = s.replace(m.group(0), "export type AnimationMode =" + m.group(1) + add + ";")
        open(SCHEMA, "w", encoding="utf-8").write(s)
        print("schema updated" if add else "schema already up to date")


if __name__ == "__main__":
    assert slug("Short - Angkat Bahu") == "rb_angkat_bahu" and slug("BirdBrain (Dance)") == "rb_birdbrain_dance"
    args = [a for a in sys.argv[1:] if a != "--schema"]
    if args:
        main(args, "--schema" in sys.argv)
    else:
        print(__doc__)
