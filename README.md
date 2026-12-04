<div align="center">

<img src="assets/hero.svg" alt="Roblox Shorts Story Kit: AI directs the cutscene in Roblox Studio, you record a 9:16 Short" width="100%"/>

<p>
  <img src="https://img.shields.io/badge/Roblox%20Studio-Edit%20mode-ff6b9a?style=for-the-badge&logo=roblox&logoColor=white" alt="Roblox Studio"/>
  <img src="https://img.shields.io/badge/Luau-plugin-7c5cff?style=for-the-badge&logo=lua&logoColor=white" alt="Luau"/>
  <img src="https://img.shields.io/badge/Format-9%3A16%20Shorts-1fb6a6?style=for-the-badge&logo=youtubeshorts&logoColor=white" alt="9:16"/>
  <img src="https://img.shields.io/badge/AI-Claude%20Skills-f4a52b?style=for-the-badge&logo=anthropic&logoColor=white" alt="Claude skills"/>
</p>

**Your VO script → an AI agent stages it in Roblox Studio → you press record.**
<br/>A Studio plugin that plays a story as a live cutscene (cast, cameras, faces, props, VFX) in Edit mode,
<br/>the story engine that times it to your voice, and the AI skills that direct it.

</div>

---

## 🎬 Made with it

<div align="center">
<img src="assets/samples.webp" alt="Four cutscene clips recorded in Roblox Studio with the Shorts Cutscene plugin" width="100%"/>
<br/><sub>Real cutscenes, recorded straight from the Studio viewport with OBS (9:16 crop). No Play/Run, no video editing on the picture.</sub>
</div>

## ✨ What's inside

| | Folder | What it does |
|---|---|---|
| 🎬 | [`plugin/`](plugin) | **Shorts Cutscene**: Roblox Studio plugin. Plays a story in **Edit mode** (no Play/Run), scrubs frame by frame, sets keys, locks to the shot camera for a clean 9:16 recording. |
| ⚙️ | [`engine/`](engine) | **Story engine**: turns a story file + your VO into the timed cutscene JSON, rule checks, blocking stills and the soundtrack. Setup: [`engine/README.md`](engine/README.md). |
| 📋 | [`prompts/`](prompts) | The copy-paste prompt for the agent: [`studio-prompt.md`](prompts/studio-prompt.md) (English) + [Indonesian original](prompts/id/studio-prompt.id.txt). |
| 📖 | [`docs/TUTORIAL.md`](docs/TUTORIAL.md) | Step-by-step, from VO script to recorded Short. |
| 🧠 | [`skills/`](skills) | 22 agent skills (below). |

<details open>
<summary><strong>🧩 Skills</strong></summary>

| Group | Skills |
|---|---|
| 🎬 Direction | [`roblox-shorts-director`](skills/roblox-shorts-director): hook, beats, shot mix, acting, camera grammar, the "6b" director pass |
| 🦴 Animation | [`roblox-animation`](skills/roblox-animation) · [`roblox-cinematic-animation`](skills/roblox-cinematic-animation) · [`roblox-animation-direction`](skills/roblox-animation-direction) |
| ✨ Studio FX & assets | [`roblox-vfx`](skills/roblox-vfx) · [`roblox-sfx`](skills/roblox-sfx) · [`roblox-asset-import`](skills/roblox-asset-import) · [`roblox-3d-model`](skills/roblox-3d-model) · [`roblox-skills-setup`](skills/roblox-skills-setup) |
| 🧱 Blender props for Studio | [`blender-director`](skills/blender-director) · [`blender-modeler`](skills/blender-modeler) · [`prop-artist`](skills/prop-artist) · [`creature-artist`](skills/creature-artist) · [`environment-artist`](skills/environment-artist) · [`hard-surface`](skills/hard-surface) · [`cartoon-style`](skills/cartoon-style) · [`lowpoly-style`](skills/lowpoly-style) · [`materials`](skills/materials) · [`uv-workflow`](skills/uv-workflow) · [`export-pipeline`](skills/export-pipeline) · [`asset-optimization`](skills/asset-optimization) · [`qa-review`](skills/qa-review) · shared [`references/`](skills/references) |

</details>

## 🛠️ How a Short gets made

<img src="assets/pipeline.svg" alt="Story → Build → Studio → Director pass → Record" width="100%"/>

1. **Story**: you bring a VO script, a timeline and your recorded `vo.mp3`. The agent writes a story file (beats, cast, scenes, cameras). The voice is the clock: every shot is timed to the words.
2. **Build**: the engine checks it (shot length 0.4–2.5 s, shot mix, spacing, 3-second hook, camera not blocked by a head) and writes the cutscene JSON. A failed check is the agent's job to fix, never yours.
3. **Studio**: the agent marks a stage per scene in `workspace.ShortsSets`, imports the JSON, and the plugin clones your cast into `workspace.ShortsCast` and drives props through `propTracks`.
4. **Director pass**: the agent looks at every shot (`screen_capture`), fixes what reads wrong (blocked faces, back of head, props facing away), re-imports. Two rounds minimum.
5. **Record**: `Ctrl + B` hides the UI and locks to the shot camera; press `Space` and record the viewport with OBS. Put `soundtrack.wav` under it in your editor.

👉 Full walkthrough: **[docs/TUTORIAL.md](docs/TUTORIAL.md)**. Write the script first with **[Storyblox](https://github.com/FadhilHumam/storyblox)**.

## 🎞️ The plugin at a glance

<img src="assets/timeline.svg" alt="Timeline: camera shots, actor keys, prop keys, VO" width="100%"/>

- **Pure function of the frame**: no physics, no `Play`. Every limb and welded accessory is placed with `workspace:BulkMoveTo`, so scrubbing is exact and repeatable.
- **Cameras**: eases, orbit, roll, glide, creep, handheld drift, shake; Free / Freecam / Follow / Shot modes.
- **Acting**: procedural poses + Studio `rb_*` clips, walk/sprint locked to distance walked, 6-frame anim cross-fade, pose snap with overshoot, `reach` so hands really touch, `look` gaze.
- **Faces**: face / mouth / addition decals per keyframe (`Face_*`, `Mouth_*`, `Add_*`), animated eyes for the girl rigs (blink, lids, brows, pupils).
- **Props**: `propTracks` attach any model in `workspace.ShortsProps` to the world or to a limb (`"mc:Right Arm"`) with hold / smooth / linear easing.
- **9:16 tools**: letterbox matte, rule of thirds, Shorts/TikTok safe zone, 3D shot gizmo.
- **Undo-friendly editing**: set actor keys and camera start/end from the Studio viewport, `Ctrl+Z` works.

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
api:Invoke("seek", 120)                      -- show story frame 120
api:Invoke("play") ; api:Invoke("pause") ; api:Invoke("stop")
```

### Use the skills

Copy any folder from [`skills/`](skills) into your agent's skills directory (for Claude Code: `~/.claude/skills/` or `<project>/.claude/skills/`). The agent loads a skill when the task matches its description. Blender skills read the shared `skills/references/` folder: copy it next to them. Run `roblox-skills-setup` once before `roblox-animation`.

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

Story frames are 30 per second.

## 🧭 Director's rules of thumb

> The build checks don't see the picture. You do.

- 🪝 **First 3 seconds**: open on someone living the premise, 2+ cuts, something pops by 1.5 s.
- 📷 **Camera ≥ 7 studs from a face** (`fov 46–52`), never too close, never back-of-head on a reaction.
- 🔁 **Two zoom-ins in a row** must come from different positions, not the same axis.
- 🗡️ **Props read**: letters and photos face the actor and are shot over their shoulder; held items get their own insert shot.
- 🏃 **No moonwalking**: face the direction of travel; short steps use `walk`, never a stationary walk.
- 🧱 **Edit mode only**: never press Play/Run; never touch the original models, the plugin drives clones.

More in [`skills/roblox-shorts-director/SKILL.md`](skills/roblox-shorts-director/SKILL.md) and [`plugin/README.md`](plugin/README.md) ("Studio cast & camera gotchas").

## 🗂️ Repo layout

```
.
├── assets/                      banner, sample clips, SVG diagrams
├── docs/TUTORIAL.md             VO script to recorded Short, step by step
├── engine/                      story engine (make_short.py, rule checks, stills, soundtrack)
├── prompts/                     the Studio prompt (EN) + id/ original
├── plugin/
│   ├── src/                     Luau source (Player, Actors, Pose, Camera, Faces, Props, UI…)
│   │   └── Clips/               Roblox animation clips ported to keyframe tables
│   ├── tools/                   build.py, clip + pose generators
│   ├── ShortsCutscene.rbxmx     prebuilt plugin
│   └── README.md                full plugin manual
└── skills/                      22 agent skills (direction, animation, VFX/SFX, Blender props…)
```

## 🙏 Credits

- Plugin & `roblox-shorts-director` by **[Fadhil Humam](https://github.com/Fadhilhumam)**.
- Other skills keep their original authors' notes inside each folder.
- Roblox is a trademark of Roblox Corporation. This project is not affiliated with or endorsed by Roblox.

<div align="center">
<sub>Made for vertical stories, one frame at a time. 🎬</sub>
</div>
