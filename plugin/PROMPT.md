# Prompt: Shorts Cutscene plugin for Roblox Studio (Edit-mode playback)

Paste everything below the line into the AI (Claude Code / Antigravity) that has Roblox Studio MCP connected.

---

PROJECT FOLDER: F:\.3D\.3D Roblox\.plugin\ShortPlugin\
STUDIO PLACE: Short2 (already open, Edit mode)
ENGINE REFERENCE (read only): F:\.AI\ShortRoblox\roblox-remotion\

GOAL
Build a Roblox Studio plugin "Shorts Cutscene" that plays and edits Roblox story cutscenes in EDIT MODE (no Play / Run).
It replaces Eclipse / Moon Animator for this channel. Vertical 9:16 Shorts, R6 characters, many short camera shots.

BEFORE WRITING CODE, READ
- F:\.AI\ShortRoblox\roblox-remotion\AGENTS.md and .agents\skills\roblox-shorts-director\SKILL.md
  (camera grammar, acting rules: pose / reach / look / expression, shot lengths).
- F:\.AI\ShortRoblox\roblox-remotion\src\types\schema.ts (story format: scenes, cameraShots, characters keyframes).
- F:\.AI\ShortRoblox\roblox-remotion\src\RobloxShortComposition.tsx (how keyframes and camera shots are evaluated:
  evaluateCharacterKeyframes, shotPose, glide, creep, ease names, pose snap timing).
- F:\.AI\ShortRoblox\roblox-remotion\src\anims\robloxClips.json + robloxClip.ts (real R6 Studio clips rb_*).
- F:\.AI\ShortRoblox\roblox-remotion\out\editor\<slug>.json (a built story: the input format to import).
- The Roblox knowledge vault: grep F:/.AI/LihFolk Vault V1/VAULT_INDEX.md for plugins, Animator, Motor6D,
  camera, cutscene; apply the matching notes.

WHAT TO BUILD

1. Data
   - A cutscene = ModuleScript under ServerStorage.ShortsCutscenes.<slug> returning a table with the SAME shape as the
     engine's story JSON (fps 30, durationInFrames, scenes[] with startFrame/endFrame, location, cameraShots[],
     characters{actorId: keyframes[]}, vfx, captions). One format for both tools.
   - Importer: paste / load out/editor/<slug>.json (or stories/<slug>.edits.json merged) into that ModuleScript.
   - Cast binding: a Folder workspace.ShortsCast with one R6 Model per actor id (cloned from
     Workspace.UntukUpload.Chara, e.g. "hero" -> narator). Missing actor = warning, not a crash.
   - Location binding: each scene's `location` maps to a Folder/Model in workspace.ShortsSets (stage origin + yaw);
     a missing set = warning.

2. Edit-mode player (pure function of time; scrubbing and replaying always give the same picture)
   - Loop on RunService.RenderStepped / Heartbeat while playing in Edit mode; current time t comes from the timeline,
     never accumulated physics.
   - Camera: workspace.CurrentCamera, CameraType Scriptable, CFrame + FieldOfView from the active shot
     (fromPos -> toPos, fromTarget -> toTarget, ease: gentle/inOut/in/out/linear/snap, orbit, roll, glide,
     creep, handheld, shake), exactly like shotPose in the engine. Engine Y-up coords = Roblox coords (same axes).
   - Characters: position / rotationY per keyframe (eased like evaluateCharacterKeyframes), anim clips rb_* played
     with Animator:LoadAnimation + Animator:StepAnimations(dt) in Edit mode (convert robloxClips.json to
     KeyframeSequences once, cache them under ServerStorage.ShortsCutscenes._clips), `pose` offsets on Motor6D.Transform
     (degrees -> radians, snap onto the key over 7 frames with a small overshoot, like the engine), `reach` = arm
     aimed at the other actor's body point, walk/sprint cycle locked to distance travelled (no foot slide).
   - Faces: swap the Head face Decal per `expression` (smile, laugh, shocked, panic, angry, cool, deadpan, sleeping);
     girls with face parts (WhiteEye, Top/Down EyeLid, brows): blink + lids/brows per expression, `look` = pupils.
   - VFX / props: spawn simple parts/ParticleEmitters on their frames; remove them when scrubbing back.
   - Restore everything (camera, CFrames, Motor6D.Transform, decals) when Stop is pressed. Never leave the place
     dirty; wrap edits in ChangeHistoryService recordings only for user edits (Set key), not for playback frames.

3. Plugin UI (DockWidgetPluginGui "Shorts Cutscene")
   - Cutscene picker, Play / Pause / Stop, loop, speed, time ruler with scrub, frame counter (story frames, 30/s).
   - Rows: scenes, camera shots, one row per actor with keyframe diamonds; click = select + jump.
   - "Look through shot camera" toggle vs free Studio camera.
   - "Set key here": write the selected actor's current CFrame (or the current camera as shot start/end) back into
     the cutscene ModuleScript (undoable).
   - 9:16 framing guide overlay (ScreenGui in CoreGui with letterbox bars) so the user records the right area.
   - Buttons: "Import story JSON", "Export to JSON" (same format, so the Remotion engine can render it too).

4. Files and install
   - Source in F:\.3D\.3D Roblox\.plugin\ShortPlugin\src\ (Luau, one module per concern: Data, Importer, Player,
     Camera, Actors, Faces, UI).
   - Build a single plugin file F:\.3D\.3D Roblox\.plugin\ShortPlugin\ShortsCutscene.rbxmx and copy it to
     %LOCALAPPDATA%\Roblox\Plugins\ (local plugin, never publish to the Creator Store).
   - README.md in the folder: install, how to import a story, play, scrub, set keys, record 9:16, export.

5. Test (mandatory, in Studio through MCP)
   - Import one built story (e.g. out/editor/_downtown_test.json or the newest story), bind cast and one set.
   - Play in Edit mode; check with screen_capture at 3 times per scene and with video_capture for one scene:
     camera moves like the engine preview, characters walk without sliding, rb_* clips play, poses land on keys,
     faces change, nothing left behind after Stop, scrubbing backward gives the same frame as forward.
   - Report what works, what differs from the Remotion render, and anything not done.

RULES
- Edit mode only; never require Play / Run.
- Deterministic: every value is a function of t.
- Do not modify existing models in Workspace.UntukUpload; clone them.
- Do not publish anything; do not install third-party plugins.
- Keep the story JSON format identical to the engine so stories move between Studio and Remotion both ways.
