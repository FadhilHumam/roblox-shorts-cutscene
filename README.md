<div align="center">

<img src="assets/hero.svg" alt="Roblox Shorts Cutscene Kit" width="100%"/>

<p>
  <img src="https://img.shields.io/badge/Roblox%20Studio-Edit%20mode-ff6b9a?style=for-the-badge&logo=roblox&logoColor=white" alt="Roblox Studio"/>
  <img src="https://img.shields.io/badge/Luau-plugin-7c5cff?style=for-the-badge&logo=lua&logoColor=white" alt="Luau"/>
  <img src="https://img.shields.io/badge/Format-9%3A16%20Shorts-1fb6a6?style=for-the-badge&logo=youtubeshorts&logoColor=white" alt="9:16"/>
  <img src="https://img.shields.io/badge/AI-Claude%20Skills-f4a52b?style=for-the-badge&logo=anthropic&logoColor=white" alt="Claude skills"/>
</p>

**Write a story once → watch it play in Roblox Studio → record a vertical Short.**
<br/>A Studio plugin that turns a story JSON into a live cutscene (cast, cameras, faces, props, VFX),
<br/>plus the AI skills that direct, stage and animate it.

</div>

---

## ✨ What's inside

| | Folder | What it does |
|---|---|---|
| 🎬 | [`plugin/`](plugin) | **Shorts Cutscene** — Roblox Studio plugin. Plays a story in **Edit mode** (no Play/Run), scrubs frame by frame, sets keys, records clean 9:16 with OBS. |
| 🧠 | [`skills/roblox-shorts-director`](skills/roblox-shorts-director) | The director: hook rules, beats, shot mix, acting, camera grammar, Studio staging checklist (the "6b" director pass). |
| 🦴 | [`skills/roblox-animation`](skills/roblox-animation) | Author R6/R15 animations headlessly in Blender from a JSON pose spec, render contact sheets, verify. |
| 🎥 | [`skills/roblox-cinematic-animation`](skills/roblox-cinematic-animation) | Cutscene timelines, camera choreography, interruptible cinematic playback. |
| 🎭 | [`skills/roblox-animation-direction`](skills/roblox-animation-direction) | Animation identity bible: anticipation, impact, locomotion style per character. |
| 🌀 | [`skills/animate`](skills/animate) | General motion design: when to animate, which curve, how it interrupts and exits. |

## 🛠️ The pipeline

<img src="assets/pipeline.svg" alt="Story → Build → Studio → Director pass → Record" width="100%"/>

1. **Story** — a Python story file (beats, cast, scenes, cameras). With recorded VO, the voice is the clock: every shot is timed to the words.
2. **Build** — the engine validates it (shot length 0.4–2.5 s, shot mix, spacing, 3‑second hook) and writes a story JSON.
3. **Studio** — the plugin imports the JSON, clones the cast into `workspace.ShortsCast`, puts each scene on its set in `workspace.ShortsSets`, and drives props through `propTracks`.
4. **Director pass** — look at every shot (`screen_capture`), fix what reads wrong, re-import. Two rounds minimum.
5. **Record** — `Ctrl + B` hides the UI and locks to the shot camera; record the viewport with OBS and lay the VO under it.

## 🎞️ The plugin at a glance

<img src="assets/timeline.svg" alt="Timeline: camera shots, actor keys, prop keys, VO" width="100%"/>

- **Pure function of the frame** — no physics, no `Play`. Every limb and welded accessory is placed with `workspace:BulkMoveTo`, so scrubbing is exact and repeatable.
- **Cameras** — eases, orbit, roll, glide, creep, handheld drift, shake; Free / Freecam / Follow / Shot modes.
- **Acting** — procedural poses + Studio `rb_*` clips, walk/sprint locked to distance walked, 6‑frame anim cross-fade, pose snap with overshoot, `reach` so hands really touch, `look` gaze.
- **Faces** — face / mouth / addition decals per keyframe (`Face_*`, `Mouth_*`, `Add_*`), animated eyes for the girl rigs (blink, lids, brows, pupils).
- **Props** — `propTracks` attach any model in `workspace.ShortsProps` to the world or to a limb (`"mc:Right Arm"`) with hold / smooth / linear easing.
- **9:16 tools** — letterbox matte, rule of thirds, Shorts/TikTok safe zone, 3D shot gizmo.
- **Undo-friendly editing** — set actor keys and camera start/end from the Studio viewport, `Ctrl+Z` works.

## 🚀 Quick start

```powershell
# 1. build + install the plugin (copies to %LOCALAPPDATA%\Roblox\Plugins)
cd plugin
python tools/build.py
# 2. restart Roblox Studio once -> "Shorts Cutscene" button on the Plugins tab
```

Then in the panel: **Import story JSON** → pick `<slug>.json` → press `Space`.

### Drive it from a script / MCP

```lua
local api = game.ServerStorage._ShortsCutsceneAPI
api:Invoke("import", "my_story", jsonText)  -- create or replace a cutscene
api:Invoke("ui_load", "my_story")           -- load it in the panel
api:Invoke("seek", 120)                      -- render story frame 120
api:Invoke("play") ; api:Invoke("pause") ; api:Invoke("stop")
```

### Use the skills

Copy any folder from [`skills/`](skills) into your agent's skills directory (for Claude Code: `~/.claude/skills/` or `<project>/.claude/skills/`). The agent loads a skill when the task matches its description.

## 📐 Story JSON in one breath

```jsonc
{
  "scenes": [{
    "id": "hook", "location": "cp_alun", "startFrame": 0, "endFrame": 100,
    "cameraShots": [{ "startFrame": 0, "endFrame": 24, "fromPos": [4.6,6.6,-0.6], "toPos": [4.2,6.4,-1.0],
                      "fromTarget": [-0.2,5.6,-7.6], "toTarget": [-0.2,5.6,-7.6], "fov": 46 }],
    "characters": { "cp_mc": [{ "frame": 0, "position": [-0.2,2.5,-8.2], "rotationY": 0, "anim": "idle",
                                "expression": "angry", "face": "Face_Gritted",
                                "reach": { "point": [-0.19,5.0,-6.74], "hand": "both" } }] }
  }],
  "propTracks": { "cp_pedang": [{ "frame": 18, "attach": "cp_mc:Right Arm", "pos": [0,-1.55,0], "rot": [3.1416,0,0] }] },
  "timeKeys":   [{ "frame": 0, "clockTime": 11.0, "mode": "hold" }]
}
```

Story frames are 30 per second; the video renders at 60 fps.

## 🧭 Director's rules of thumb

> The build checks don't see the picture. You do.

- 🪝 **First 3 seconds**: open on someone living the premise, 2+ cuts, something pops by 1.5 s.
- 📷 **Camera ≥ 7 studs from a face** (`fov 46–52`) — never too close, never back-of-head on a reaction.
- 🔁 **Two zoom-ins in a row** must come from different positions, not the same axis.
- 🗡️ **Props read**: letters and photos face the actor and are shot over their shoulder; held items get their own insert shot.
- 🏃 **No moonwalking**: face the direction of travel; short steps use `walk`, never a stationary walk.
- 🧱 **Edit mode only**: never press Play/Run; never touch the original models — the plugin drives clones.

More in [`skills/roblox-shorts-director/SKILL.md`](skills/roblox-shorts-director/SKILL.md) and [`plugin/README.md`](plugin/README.md) ("Studio cast & camera gotchas").

## 🗂️ Repo layout

```
.
├── assets/                      animated SVGs for this README
├── plugin/
│   ├── src/                     Luau source (Player, Actors, Pose, Camera, Faces, Props, UI…)
│   │   └── Clips/               Roblox animation clips ported to keyframe tables
│   ├── tools/                   build.py, clip + pose generators
│   ├── ShortsCutscene.rbxmx     prebuilt plugin
│   └── README.md                full plugin manual
└── skills/
    ├── roblox-shorts-director/
    ├── roblox-animation/
    ├── roblox-cinematic-animation/
    ├── roblox-animation-direction/
    └── animate/
```

## 🙏 Credits

- Plugin & `roblox-shorts-director` by **[Fadhil Humam](https://github.com/Fadhilhumam)**.
- `animate` builds on Emil Kowalski's animation philosophy; other skills keep their original authors' notes inside each folder.
- Roblox is a trademark of Roblox Corporation. This project is not affiliated with or endorsed by Roblox.

<div align="center">
<sub>Made for vertical stories, one frame at a time. 🎬</sub>
</div>
