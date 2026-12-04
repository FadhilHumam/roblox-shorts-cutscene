# Tutorial: make a Roblox Short in Roblox Studio

<img src="../assets/samples.webp" alt="Cutscene clips recorded in Roblox Studio" width="100%"/>

You bring a **finished VO script**, a **timeline**, a **production needs list** and your recorded `vo.mp3`.
An AI agent turns them into a cutscene that plays in Roblox Studio (Edit mode). You record the viewport with OBS.

---

## 0 · Before you start

1. **An AI agent with skills**, e.g. Claude Code. Copy the folders you need from [`skills/`](../skills) into `~/.claude/skills/` (or `<project>/.claude/skills/`).
   - Always: `roblox-shorts-director`.
   - Animation: `roblox-animation`, `roblox-cinematic-animation`, `roblox-animation-direction`.
   - Studio extras: `roblox-vfx`, `roblox-sfx`, `roblox-asset-import`, `roblox-3d-model`, `roblox-skills-setup` (run this once: it writes the `LOCAL.md` paths the animation skill needs).
   - Props from Blender (optional): `blender-director`, `blender-modeler`, `prop-artist`, `creature-artist`, `environment-artist`, `hard-surface`, `cartoon-style`, `lowpoly-style`, `materials`, `uv-workflow`, `export-pipeline`, `asset-optimization`, `qa-review` (+ the shared `references/` folder next to them).
2. **The story engine**: [`engine/`](../engine) in this repo (`scripts/make_short.py`). It turns the script into timed story data and the soundtrack. Set it up once ([`engine/README.md`](../engine/README.md)) and point the `PROJECT:` line of the prompt at that folder. No music and no avatar/building models ship with it (see its README).
3. **Write the script.** The companion skill [Storyblox](https://github.com/FadhilHumam/storyblox) gives you ideas → VO → timeline → production needs → titles.
4. **Record the VO** as one mp3.

## 1 · Set up Studio (once)

1. Install the plugin:
   ```powershell
   cd plugin
   python tools/build.py
   ```
   Restart Studio once. A **Shorts Cutscene** button appears on the Plugins tab.
2. Connect the **Roblox Studio MCP** to your agent, so it can run Luau, take screenshots and import the cutscene.
3. Open your place in **Edit mode**. Put your character models in `Workspace.UntukUpload.Chara` (the plugin only clones them, it never edits originals). Faces go in `workspace.Face` as `Face_*`, `Mouth_*`, `Add_*`.

## 2 · Let the agent build it

1. Open [`prompts/studio-prompt.md`](../prompts/studio-prompt.md), copy the block, fix the three path lines.
2. Paste your **timeline**, **production needs** and **VO script** into the `<<<...>>>` blocks.
3. Drag & drop `vo.mp3` into the chat and send.
4. The agent:
   - **Part A**: writes the story and runs the build until no `RULE CHECKS FAILED` line is left (shot length, shot mix, spacing, hook, blocked cameras). It never hands you a story that still fails a check.
   - **Part B**: marks a stage per scene in `workspace.ShortsSets`, imports, lights the scenes and checks every shot in Studio (start / middle / end), two rounds minimum.
   - **Part C**: writes `out/<slug>_studio/` with `soundtrack.wav`, `RECORD.md` and `VO_EDIT_MAP.md`, then **stops**.
5. You review taste only: composition, acting, timing. Ask for changes in plain words ("shot 3 is too close", "she should look at him here").

## 3 · Record

1. Open the Shorts Cutscene panel → 9:16 guide → **100% Solid Black OBS**.
2. `Ctrl + B` (Shot mode, UI hidden) → start OBS → `Space` at frame 0 → stop at the end.
3. In CapCut/Premiere, crop to 9:16 and put `soundtrack.wav` at the first frame. If `VO_EDIT_MAP.md` lists pauses or moves, apply them first.

> Never press Play/Run. Everything happens in Edit mode.

---

## Tips that save a round

- Keep the VO **word for word**; the recording is the clock.
- Two zoom-ins in a row → different position, never the same axis.
- Camera ≥ 7 studs from a face; reactions never show the back of a head.
- Everything a character touches uses `reach=`; walking really travels (no moonwalk).
- Ask for the director pass on **every** shot, not just the hook.
