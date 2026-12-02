# Shorts Cutscene (Roblox Studio plugin)

Plays and edits story cutscenes for vertical 9:16 Shorts in **Edit mode** (no Play / Run).
A cutscene is the Remotion engine's story JSON (`F:\.AI\ShortRoblox\roblox-remotion`), so one story file works in Studio and in the Remotion render.

## Install

```powershell
python tools/build.py
```

This builds `ShortsCutscene.rbxmx` from `src/` and copies it to `%LOCALAPPDATA%\Roblox\Plugins\`. Restart Studio afterwards: Studio loads new or changed local plugins only on startup. A **Shorts Cutscene** button then appears on the Plugins tab. It opens the dock panel.

The plugin is local only. Never publish it to the Creator Store.

## Import a story

1. Build the story in the engine (`python scripts/make_short.py stories/<slug>.py --stills`). This writes `out/editor/<slug>.json`, with the 3D-editor edits already merged.
2. In the panel, click **Import story JSON** and pick that file.
   - The story is saved as `ServerStorage.ShortsCutscenes.<slug>`. That ModuleScript returns the story table. Its source is the JSON text inside `JSONDecode([==[ ... ]==])`.
3. **Cast.** On the first play or scrub, `workspace.ShortsCast` gets one clone per actor id.
   - Which model is cloned: `story.cast[id]` (or `extends`) names a preset, such as `mc`, `alya`, `rb_dad` or `murid_girl`. The plugin looks for that model in `workspace.UntukUpload.Chara`, then `workspace.Chara`, then top-level workspace models. Names are compared without case or punctuation.
   - Unknown presets (`kid_boy`, `schoolgirl`, …) fall back to `Narator`, with a warning.
   - To recast an actor, put your own R6 model in `workspace.ShortsCast` and name it after the actor id. The plugin keeps it.
   - Originals are never changed; the plugin only drives the clones.
4. **Sets.** Each scene's `location` is looked up in `workspace.ShortsSets.<location>`. That entry is the stage origin, meaning the point where story `(0,0,0)` sits on the floor. Only its position and yaw are used. It can be:
   - a **Model** (its pivot),
   - a **BasePart** (its CFrame),
   - an **ObjectValue** pointing at a Model elsewhere,
   - a **Folder** with a CFrame attribute `Origin` or a child part `Origin`.

   A missing set prints a warning, and the stage is placed at the world origin.

## Play, scrub, record

- **Floating Viewport HUD (no Studio DockWidget)**: click **Shorts Cutscene** on the Plugins tab to toggle the custom floating glass HUD directly over the 3D viewport (Top Floating Island + Bottom Timeline Dock + Collapsible Right Inspector + custom searchable popovers).
- **`Ctrl + B` (Camera / Shot Mode)**: locks camera to the scripted `Shot` camera and **automatically hides all editor UI** for clean watching & OBS recording (keeps 9:16 matte if enabled). Press **`Ctrl + B`** (or `Esc`) again to bring the UI back and return to your edit camera.
- **`Space`**: Play / Pause anytime — works both in Editor mode and while UI is hidden in Camera Mode! (`←/→` or `,/.` step ±1f, `Shift` ±10f, `[/]` prev/next shot).
- **Camera Modes**:
  - **Free**: native Studio camera (`WASD/QE + RMB + F`) + live FOV slider & `→ Active Shot`.
  - **Freecam**: smooth damped cinematic fly (`WASD/QE` move, `RMB` drag look, `Wheel` speed, `Alt+Wheel` FOV, `Shift` slow, `Z/X` roll, `R` reset roll).
  - **Follow**: tracks/orbits selected or chosen actor with presets (`3/4`, `Front`, `Side`, `Back`, `Close`, `Wide`), RMB orbit, and Wheel zoom.
  - **Shot (`Ctrl+B`)**: scripted story camera with auto-hidden UI. Shot properties (`FOV`, `Ease`, `Roll`, `Orbit`, `Shake`, `Handheld`, `Glide`, `Hold Static`, `Swap S↔E`) stay editable anytime in the Inspector.
- **Timeline**: zoom `1x`–`8x`, collapsible to a compact player bar (`⌄`), sticky ruler with full-viewport drag scrubbing, right-click custom menus on Shots & Actor Keyframes, click actor name to select (double-click to focus).
- **Inspector (`Camera` | `Actor & Scene`)**: smooth draggable sliders, searchable Animation picker (`rb_*` & procedural), Expression & Look pickers, and 1-click **Set Origin Here**.
- **9:16 Guide (`9:16` + `⚙`)**: adjustable letterbox matte (25% / 65% / **100% Solid Black OBS**), Rule of Thirds, YouTube Shorts / TikTok Safe Zone, captions, flash VFX, and optional **3D Shot Gizmo**.
- **Live Undo/Redo**: `Ctrl+Z` / `Ctrl+Y` automatically syncs the timeline and viewport.
- **■ Stop** restores every cast part's CFrame, anchoring, joints, face decals, scale, and camera, and removes temporary VFX & gizmos.

## Set keys

- **Set key: actor**: with playback paused, select an actor's model in `workspace.ShortsCast` and move or rotate it with the Studio tools. Then click the button.
  - The model's position and yaw are written into that actor's key at the current frame, in the current scene.
  - If there is no key at that frame, a new one is added. It copies the anim, expression and look from the key before it.
  - Undo works (Ctrl+Z).
- **Cam → shot start / Cam → shot end**: turn off *Look through shot* and frame the shot with the Studio camera. The button writes the camera's position and target into the active shot's `fromPos/fromTarget` or `toPos/toTarget`, plus its `fov`. Undo works.

## Export

**Export to JSON** writes the story to `ServerStorage.ShortsCutscenes._export.<slug>` and opens it in the script editor. Press Ctrl+A, Ctrl+C, and save the text as `<slug>.json`. The format is the engine's own, so the Remotion pipeline can render it.

Note: Roblox's JSON encoder writes an empty object `{}` as `[]`. The engine accepts both.

## What it evaluates (ported from the engine)

| Engine source | Studio module |
|---|---|
| `shotPose`, `CameraRig`: eases (gentle / inOut / in / out / linear / snap), orbit, roll, glide, creep, handheld drift, shake | `Camera.lua` |
| `evaluateCharacterKeyframes`: eased moves, linear walk, 10-frame turns, 6-frame anim cross-fade, 7-frame pose snap with overshoot, idle → walk when moving more than 2 studs/s; `resolveReach`, `resolveGaze` | `Actors.lua` |
| `computePose`: all procedural anims (generated by `tools/port_poses.py`); `robloxClip.ts` rb_* clips (generated by `tools/gen_clips.py`); walk and sprint locked to the distance walked | `Pose.lua`, `Clips/` |
| `DEFAULT_FACES` face decals; `StudioFace.tsx` blink, lids, brows, pupils and mouth decals for the girls' face rigs | `Faces.lua` |

The picture is a pure function of the frame. Edit mode runs no physics, so the plugin does not drive `Motor6D.Transform`. Instead it places every limb and welded accessory directly with `workspace:BulkMoveTo`, and switches the joints off while a session is active.

## Automation (MCP / command bar)

```lua
local api = game.ServerStorage._ShortsCutsceneAPI
api:Invoke("import", "<slug>", jsonText)  -- create or replace a cutscene
api:Invoke("ui_load", "<slug>")           -- load it in the panel (timeline + render frame 0)
api:Invoke("seek", 120)                    -- render story frame 120
api:Invoke("play") ; api:Invoke("pause") ; api:Invoke("stop")
api:Invoke("ui_key", "<actorId>")          -- Set key for that actor at the current frame
```

## Studio cast & camera gotchas (read before building clones)

- **Scaled clones (`scale < 1`, e.g. kids)**: `Actors.lua` multiplies every welded extra part's `rel.Position * scale` at runtime. Pre-divide custom welded offsets by `scale` (`rel.Position / scale`) in `workspace.ShortsCast` so hair, eyes, backpacks and held props land exact.
- **Anchor before welding**: Always set `Anchored = true` on custom parts before creating `WeldConstraint`, and explicitly weld `Head -> hair Handle` and `Head -> face parts` so characters never lose hair or detach eyes during `BulkMoveTo`.
- **Animated girl eye depth (`Faces.lua`)**: `Faces.lua` shifts `Pupil` `-0.01` Z forward. On scaled clones, keep net `Pupil` depth ~`+0.006` studs behind lashes (pre-divided by `scale`) and verify in close-up so irises neither pop out nor sink into sclera.
- **Backpacks & held props**: Check backpack orientation from behind (straps against torso, zippered pocket outward) and keep at most 1 held item per hand (`Right Arm` + `Left Arm`). Park unused legacy models in `ShortsCast` at `Y = -120` with `BillboardGui.Enabled = false`.
- **Visual QA in Edit mode**: Before handoff, `screen_capture` at least: every moving shot (no moonwalking, backpack right-side-out), every OTS shot (no shoulder/arm blocking; phones/photos/letters face the actor and are shot from behind their shoulder), close-ups of every main/scaled actor (eyes crisp, hair attached, front 3/4 at `>= 5.8–6.8` studs / `fov 48–52` for clean `9:16` fit, no foreground actor or door slab blocking), indoor lighting (muted `~170–185` walls, soft `0.28–0.40` PointLights, no blown-out `Neon` glare, far walls enclosed behind cameras), and NPC walk paths (100% outside walls).
- **Editing `Head.face.Texture` (`Faces.lua` restore rule)**: Always call `api:Invoke("stop")` BEFORE modifying `Head.face.Texture` on `ShortsCast` rigs (e.g. `ReplicatedStorage.Senyum` / `Sedih`); otherwise `ui_load` triggers `Faces.restore()` and reverts to cached `rig.savedFace`.
- **Dynamic 3D `propTracks` & 3D tears**: Put movable/attachable props as direct children of `workspace.ShortsProps` and animate via `story.propTracks` (`attach = "world"` or `"<actorId>:Left Arm|Right Arm|Head|Torso"`). Use expressions `sad` (3D eye sheen) / `cry` and `vfx` `type = "tears"` for native 3D tears.
- **Real scene Polaroids (`rbxthumb`)**: Use supported square size `rbxthumb://type=Asset&id=<ID>&w=420&h=420` + `ContentProvider:PreloadAsync` (never `w=768&h=768`, which fails HTTP 400).
- **Never `PivotTo` a prop in `workspace.ShortsProps` (or a cast rig) by hand while a session runs**: the plugin moves parts with `BulkMoveTo`, not the model pivot, and `Props.bind` stores each part relative to `GetPivot()`. A hand-moved pivot leaves parts and pivot apart, and on the next `import` the prop lands hundreds of studs away. To preview, seek with `api:Invoke("seek", f)` and wait ~0.5 s. To repair: `api:Invoke("stop")`, set `model.WorldPivot = CFrame.new(<main part>.Position)` (keep the orientation the story's `rot` assumes), then re-import. Before handoff, check every `ShortsProps` model: `(GetPivot().Position - GetBoundingBox().Position).Magnitude` should be small.
- **Moving a rig for tests**: use the HRP offset (`want * hrp.CFrame:ToObjectSpace(model:GetPivot())`), never `model:PivotTo(CFrame.lookAt(hrp.Position, ...))`; R6 cast pivots are not at the HRP.
- **User moved the furniture**: keep their environment; move the set anchor part in `workspace.ShortsSets` onto it (rotate the anchor so the camera side stays +Z), then re-place actors. Write the new set CFrames into `RECORD.md`.
- **Direct ModuleScript JSON edits**: Always keep `Data.lua`'s exact `return game:GetService("HttpService"):JSONDecode([==[...]==])` wrapper (`fromPos`/`toPos`/`fromTarget`/`toTarget`, `position`/`rotationY`), then call `api:Invoke("load", slug)` + `api:Invoke("ui_load", slug)`.

## Not done / differs from the Remotion render

- **Props and stage props** (`prop`, `props[]`, `clouds`, `mirror`, `overlays`) are not built. **Locations** come from your Studio sets, not from the engine's procedural worlds.
- **VFX** are simple stand-ins: a symbol billboard per head effect, a growing ring for shockwave, impact and dust, and a screen flash. They are not the engine's particles.
- **Blocky `b_*` actions** map to the nearest procedural or Studio anim (table `BLOCKY` in `Pose.lua`), not the full `poses.js` port.
- **Cast scale**: only a `scale` on a `cast` table and keyframe `scale` are applied. Preset scales from `look.ts` (kids) and silhouette or stretch looks are not.
- **No depth of field, bloom, colour grade or ink.** Studio's own lighting is used.
- **Shot length**: Edit mode cannot record video. Record the viewport with OBS while playing.
- **Walk**: the stride lock and cycle maths are the engine's. The Studio walk clip's leg swing is sinusoidal, so the planted foot still wobbles about 0.3 studs per step. The engine has the same wobble.
