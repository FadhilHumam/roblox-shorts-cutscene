# Tutorial — make a Roblox Short, two ways

<img src="../assets/paths.svg" alt="Path A: Roblox Studio · Path B: from code" width="100%"/>

Both paths start the same way: a **finished VO script**, a **timeline** and a **production needs list**, plus your recorded `vo.mp3`.
They differ in where the picture comes from.

| | Path A · Roblox Studio | Path B · From code |
|---|---|---|
| Picture | Real Studio map, lighting, avatars | Remotion + three.js (Senja world, R6 cast) |
| Output | You record the viewport (OBS) | `out/<slug>.mp4`, rendered at 60 fps |
| Props | Toolbox / Marketplace / built in Studio | Kenney models, code kit, Blender |
| VFX | Studio emitters (EasyVFX / VFX Studio if installed) | Engine VFX (hearts, blush, impact…) |
| Prompt | [`prompts/studio-prompt.md`](../prompts/studio-prompt.md) | [`prompts/code-prompt.md`](../prompts/code-prompt.md) |

---

## 0 · Before you start (both paths)

1. **An AI agent with skills** — e.g. Claude Code. Copy the folders you need from [`skills/`](../skills) into `~/.claude/skills/` (or `<project>/.claude/skills/`).
   - Always: `roblox-shorts-director`.
   - Animation: `roblox-animation`, `roblox-cinematic-animation`, `roblox-animation-direction`, `animate`.
   - Props in Blender: `blender-director`, `blender-modeler`, `prop-artist`, `creature-artist`, `environment-artist`, `hard-surface`, `cartoon-style`, `lowpoly-style`, `materials`, `uv-workflow`, `export-pipeline`, `asset-optimization`, `qa-review` (+ the shared `references/` folder next to them).
   - Studio extras: `roblox-vfx`, `roblox-sfx`, `roblox-asset-import`, `roblox-3d-model`, `roblox-skills-setup` (run this once: it writes the `LOCAL.md` paths the animation skill needs).
2. **The story engine** — [`engine/`](../engine) in this repo (`scripts/make_short.py`). Both prompts use it to turn the script into timed story data. Set it up once ([`engine/README.md`](../engine/README.md)) and point the `PROJECT:` line of the prompt at that folder. No music and no avatar/building models ship with it (see its README).
3. **Write the script.** The companion skill [Storyblox](https://github.com/FadhilHumam/storyblox) gives you ideas → VO → timeline → production needs → titles.
4. **Record the VO** as one mp3.

---

## Path A · Roblox Studio

**Extra setup**

1. Install the plugin:
   ```powershell
   cd plugin
   python tools/build.py
   ```
   Restart Studio once. A **Shorts Cutscene** button appears on the Plugins tab.
2. Connect the **Roblox Studio MCP** to your agent, so it can run Luau, take screenshots and import the cutscene.
3. Open your place in **Edit mode**. Put your character models in `Workspace.UntukUpload.Chara` (the plugin only clones them, it never edits originals). Faces go in `workspace.Face` as `Face_*`, `Mouth_*`, `Add_*`.

**Run it**

1. Open [`prompts/studio-prompt.md`](../prompts/studio-prompt.md), copy the block, fix the three path lines.
2. Paste your **timeline**, **production needs** and **VO script** into the `<<<...>>>` blocks.
3. Drag & drop `vo.mp3` into the chat and send.
4. The agent: builds the story (Part A) → marks stages in `workspace.ShortsSets`, imports, lights and checks every shot in Studio (Part B) → writes `out/<slug>_studio/` with `soundtrack.wav`, `RECORD.md` and `VO_EDIT_MAP.md` (Part C), then **stops**.

**Record**

1. Open the Shorts Cutscene panel → 9:16 guide → **100% Solid Black OBS**.
2. `Ctrl + B` (Shot mode, UI hidden) → start OBS → `Space` at frame 0 → stop at the end.
3. In CapCut/Premiere, put `soundtrack.wav` at the first frame. If `VO_EDIT_MAP.md` lists pauses or moves, apply them first.

> Never press Play/Run. Everything happens in Edit mode.

---

## Path B · From code

**Extra setup**

1. The story engine set up ([`engine/README.md`](../engine/README.md): `npm install`, Python, ffmpeg, whisper.cpp).
2. **Blender** with the MCP add-on: open Blender and click **Connect** in the MCP tab before you send the prompt (needed for new complex props).

**Run it**

1. Open [`prompts/code-prompt.md`](../prompts/code-prompt.md), copy the block, fix the project path.
2. Paste **timeline**, **production needs**, **VO script**; drag & drop `vo.mp3`; send.
3. The agent writes the story, builds new props (PropCheck images), runs the rule checks and a 2-round director pass on the contact sheets.
4. It **stops for the 3D editor check**: open "Shorts 3D Editor", pick your slug, move cameras/actors if you want, press Save, then reply **"done"**.
5. It renders `out/<slug>.mp4` (60 fps), reads the per-frame QA report, fixes and re-renders once if needed.

---

## Tips that save a round

- Keep the VO **word for word**; the recording is the clock.
- Two zoom-ins in a row → different position, never the same axis.
- Camera ≥ 7 studs from a face; reactions never show the back of a head.
- Everything a character touches uses `reach=`; walking really travels (no moonwalk).
- Ask for the director pass on **every** shot, not just the hook.
