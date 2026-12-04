"""One-command Roblox Short pipeline.

    python scripts/make_short.py stories/<slug>.py            # voice+music+SFX -> scenes -> checks -> typecheck
    python scripts/make_short.py stories/<slug>.py --stills   # + preview stills (one per camera shot) + contact sheets
    python scripts/make_short.py stories/<slug>.py --render   # + final 1080x1920 MP4 -> out/<slug>.mp4
    --skip-tts      reuse public/soundtrack.wav + kokoro-cues.json (only when BEATS/SFX/MUSIC did not change)
    --frames 120,480  render these stills instead of one per shot
    --force         render even if rule checks report problems

A story file defines TITLE, BEATS, SFX, MUSIC, CAST and scenes(T). See .agents/skills/roblox-shorts-director/SKILL.md.
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
os.chdir(ROOT)

from shorts.audio import build_soundtrack, resolve_time  # noqa: E402
from shorts.edits import apply_edits, edits_path, load_edits  # noqa: E402
from shorts.scene import FPS, write_story

RENDER_FPS = 60  # video frame rate; story frames stay at FPS (30) and are scaled for --frame  # noqa: E402

REMOTION = ["node", os.path.join("node_modules", "@remotion", "cli", "remotion-cli.js")]
BUNDLE = os.path.join("out", "bundle")


class Timing:
    """Frame lookups for scenes(T): T.B['b3'] start frame, T.E['b3'] end frame, T.END, T.f('b3+0.5')."""

    def __init__(self, cues):
        self.cues = cues
        self.timings = cues["beatTimings"]
        self.B = {k: v["startFrame"] for k, v in self.timings.items()}
        self.E = {k: v["endFrame"] for k, v in self.timings.items()}
        self.END = cues["durationInFrames"]

    def f(self, ref) -> int:
        return int(round(resolve_time(ref, self.timings) * FPS))

    def chunks(self, beat):
        """Caption chunks (1-2 words) of a beat as [(startFrame, text)]: cut points for phrase-by-phrase editing."""
        a, b = self.B[beat], self.E[beat]
        return [(c["startFrame"], c["text"]) for c in self.cues["captions"] if a <= c["startFrame"] < b + 2]

    def word(self, beat, w) -> int:
        """Frame where the caption chunk containing word `w` starts (case-insensitive), e.g. T.word("b4", "brick")."""
        for f, text in self.chunks(beat):
            if w.lower() in text.lower():
                return f
        raise KeyError(f"{w!r} not in beat {beat}: {[t for _, t in self.chunks(beat)]}")


def run(cmd, **kw):
    print("$", " ".join(cmd))
    return subprocess.run(cmd, check=True, **kw)


def load_story(path):
    spec = importlib.util.spec_from_file_location("story", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    for name in ("TITLE", "BEATS", "CAST", "scenes"):
        if not hasattr(mod, name):
            sys.exit(f"{path}: missing {name}")
    return mod


def vo_paragraphs(beats) -> list[str]:
    """The narration as short paragraphs, the way a VO generator wants it: a new paragraph on every beat marked
    "para": True (start of a story part); without marks, 2 beats per paragraph and the shout words kept together."""
    marked = any(b.get("para") for b in beats)
    paras, cur = [], []
    for k, b in enumerate(beats):
        prev_shout = k > 0 and beats[k - 1].get("shout")
        if cur and (b.get("para") if marked else (len(cur) >= 2 and not (b.get("shout") and prev_shout))):
            paras.append(cur)
            cur = []
        cur.append(b)
        if not marked and b.get("shout") and k + 1 < len(beats) and not beats[k + 1].get("shout"):
            paras.append(cur)  # the shout block is its own paragraph
            cur = []
    if cur:
        paras.append(cur)
    # romcom dialogue: one line per spoken line, labelled with who says it (for multi-voice VO generators)
    if any(b.get("speaker") for b in beats):
        return ["\n".join(f"{b.get('speaker', 'Narator')}: {b['text']}" for b in p) for p in paras]
    return [" ".join(b["text"] for b in p) for p in paras]


def write_vo_script(mod, slug) -> str:
    """vo/<slug>/NASKAH_VO.md: the clean narration (paragraphs, to paste into a VO generator) first, then the
    per-beat table with delivery notes. Only the paragraphs go to the user in chat."""
    beats = mod.BEATS
    words = sum(len(b["text"].split()) for b in beats)
    paras = vo_paragraphs(beats)
    lines = [f"# {mod.TITLE}", "", "## VO lengkap untuk timing", ""]
    for p in paras:
        lines += [p, ""]
    lines += [
        "---",
        "",
        f"Simpan hasil VO sebagai `vo/{slug}/vo.mp3` (satu file utuh, dibaca persis seperti teks di atas).",
        f"±{words} kata, target ±{round(words / 2.9)} detik.",
        "",
        "## Arahan per baris (opsional)",
        "",
        "| Baris | Teks | Arahan |",
        "|---|---|---|",
    ]
    for b in beats:
        note = b.get("note") or ("TERIAK, satu kata" if b.get("shout") else "")
        lines.append(f"| {b['id']} | {b['text']} | {note} |")
    path = os.path.join("vo", slug, "NASKAH_VO.md")
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    return path


def still_frames(scenes):
    frames = []
    for sc in scenes:
        for s in sc["cameraShots"]:
            frames.append((s["startFrame"] + s["endFrame"]) // 2)
    return sorted(set(frames))


def contact_sheets(paths, out_dir, per_row=6):
    from PIL import Image

    sheets = []
    for n in range(0, len(paths), per_row * 2):
        chunk = paths[n: n + per_row * 2]
        rows = (len(chunk) + per_row - 1) // per_row
        sheet = Image.new("RGB", (270 * per_row, 480 * rows), "black")
        for i, p in enumerate(chunk):
            sheet.paste(Image.open(p).resize((270, 480)), ((i % per_row) * 270, (i // per_row) * 480))
        out = os.path.join(out_dir, f"sheet-{n // (per_row * 2) + 1}.png")
        sheet.save(out)
        sheets.append(out)
    return sheets


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("story")
    ap.add_argument("--skip-tts", action="store_true")
    ap.add_argument("--stills", action="store_true")
    ap.add_argument("--render", action="store_true")
    ap.add_argument("--frames", default="")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--vo-script", action="store_true",
                    help="write the recording script for VO = 'recorded' to vo/<slug>/NASKAH_VO.md and stop")
    args = ap.parse_args()

    mod = load_story(args.story)
    slug = os.path.splitext(os.path.basename(args.story))[0]

    # 0. Recorded voice-over (LANG = "id"): the user records one file per beat into vo/<slug>/
    vo_dir = os.path.join("vo", slug) if getattr(mod, "VO", "tts") == "recorded" else None
    if args.vo_script or vo_dir:
        os.makedirs(os.path.join("vo", slug), exist_ok=True)
        script = write_vo_script(mod, slug)
        if args.vo_script:
            print(f"VO script: {script}\nPut the recording in vo/{slug}/ (vo.mp3 for the whole narration, or one file per beat), then run --stills.")
            return

    # 1. Audio: narration + captions + music + SFX
    cues_path = os.path.join("public", "kokoro-cues.json")
    if args.skip_tts and os.path.exists(cues_path):
        cues = json.load(open(cues_path, encoding="utf-8"))
        print(f"Reusing {cues_path} ({cues['durationInFrames']} frames)")
    else:
        cues = build_soundtrack(mod.BEATS, getattr(mod, "SFX", []), getattr(mod, "MUSIC", None), vo_dir=vo_dir,
                                lang=getattr(mod, "LANG", "en"))

    # 2. Scenes -> src/story/currentStory.ts + rule checks
    scenes = mod.scenes(Timing(cues))
    base = json.loads(json.dumps(scenes))  # the AI's scenes, before the user's 3D-editor edits
    edits = load_edits(args.story)
    if edits:
        n, stale = apply_edits(scenes, edits)
        print(f"Editor edits ({edits_path(args.story)}): {n} applied"
              + (f", STALE (shot/key no longer exists, ignored): {', '.join(stale)}" if stale else ""))
    problems = write_story(mod.TITLE, scenes, mod.CAST, cues, env_version=getattr(mod, "ENV_VERSION", None),
                           look=getattr(mod, "LOOK", None), captions=getattr(mod, "CAPTIONS", True),
                           style=getattr(mod, "STYLE", "town"),
                           editor_json=os.path.join("out", "editor", f"{slug}.json"), base_scenes=base,
                           # lines a character speaks: the camera may sit on the talking face (exempt from the close-up cap)
                           talk=[(t["startFrame"], t["endFrame"]) for b in mod.BEATS
                                 if b.get("speaker") not in (None, "narrator")
                                 and (t := cues.get("beatTimings", {}).get(b["id"]))],
                           prop_tracks=mod.prop_tracks(Timing(cues)) if hasattr(mod, "prop_tracks") else None,
                           extra_frames=getattr(mod, "EXTRA_FRAMES", 0))
    if problems:
        print("\nRULE CHECKS FAILED:")
        for p in problems:
            print("  " + p)
    else:
        print("Rule checks: OK (scenes contiguous, cuts 0.4-2.5 s, average <= 1.4 s, no overlapping actors)")

    # 3. Typecheck
    run(["node", os.path.join("node_modules", "typescript", "bin", "tsc"), "-p", "."])
    if problems and not args.force and (args.stills or args.render):
        if args.render:
            sys.exit("Fix the rule problems above (or pass --force) before rendering.")

    if not (args.stills or args.render):
        return

    # 4. Bundle once, then stills / render from the bundle
    run(REMOTION + ["bundle", "src/index.ts", f"--out-dir={BUNDLE}"], stdout=subprocess.DEVNULL)

    if args.stills:
        out_dir = os.path.join("out", "preview", slug)
        os.makedirs(out_dir, exist_ok=True)
        for f in os.listdir(out_dir):
            os.remove(os.path.join(out_dir, f))
        frames = [int(x) for x in args.frames.split(",") if x.strip()] or still_frames(scenes)
        paths = []
        for fr in frames:
            p = os.path.join(out_dir, f"f{fr:05d}.png")
            run(REMOTION + ["still", BUNDLE, "RobloxShort", p, f"--frame={fr * RENDER_FPS // FPS}", "--gl=angle", "--scale=0.5"],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            paths.append(p)
        for s in contact_sheets(paths, out_dir):
            print("Contact sheet:", s)

    if args.render:
        out = os.path.join("out", f"{slug}.mp4")
        run(REMOTION + ["render", BUNDLE, "RobloxShort", out, "--gl=angle"])
        print("Rendered:", out)
        # frame-by-frame QA (black / white / frozen / pop frames, loudness, contact sheets) on the finished video
        k = RENDER_FPS // FPS
        cuts = sorted({s["startFrame"] for sc in scenes for s in sc["cameraShots"]} | {0})
        shots = [{"id": i + 1, "a": a * k, "b": (cuts[i + 1] if i + 1 < len(cuts) else cues["durationInFrames"]) * k}
                 for i, a in enumerate(cuts)]
        flashes = [[e["startFrame"] * k, e["endFrame"] * k] for sc in scenes for e in (sc.get("vfx") or [])
                   if e.get("type") == "flash"]
        qa_dir = os.path.join("out", "qa", slug)
        os.makedirs(qa_dir, exist_ok=True)
        meta = os.path.join(qa_dir, "shots.json")
        json.dump({"shots": shots, "planned": flashes}, open(meta, "w"))
        subprocess.run([sys.executable, os.path.join("scripts", "short_qa.py"), out, qa_dir, meta])
        print(f"QA report: {qa_dir} (read report.md and the sheets; fix black/white/frozen/pop frames it lists)")


if __name__ == "__main__":
    main()
