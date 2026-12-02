# Prompt: make a Short animated in Roblox Studio with the Shorts Cutscene plugin

Paste everything below the line into the AI that has Roblox Studio MCP connected. Replace `<IDE>`.

---

PROJECT (story + audio): F:\.AI\ShortRoblox\roblox-remotion\
PLUGIN: Shorts Cutscene (F:\.3D\.3D Roblox\.plugin\ShortPlugin\, already installed in Studio)
STUDIO PLACE: Short2 (open, Edit mode)
CHANNEL: AnnaBloxs · vertical 9:16 · language: English

IDE
<IDE>

GOAL
Make one Short whose picture is animated and shot in ROBLOX STUDIO (real Roblox map, lighting and characters)
with the Shorts Cutscene plugin, while the story, VO (TTS), timing, camera and acting come from the Remotion
pipeline. Do everything automatically up to the recording step; then STOP and hand over to me to record.

READ FIRST
- roblox-remotion/AGENTS.md and .agents/skills/roblox-shorts-director/SKILL.md (sections 0, 1, 3, 5, 5a, 6, 6b;
  section 4 only for scale and staging rules: in this route the locations are Studio sets, not the Senja world).
- F:\.3D\.3D Roblox\.plugin\ShortPlugin\README.md (import, sets, cast, API, "Not done / differs").
- stories/growing_backpack.py as an example story.
- The vault: grep F:/.AI/LihFolk Vault V1/VAULT_INDEX.md for lighting, atmosphere, camera; apply matching notes.

PART A — STORY (Remotion pipeline, no render)
1. Write stories/<slug>.py exactly like an English town / romcom Short (rules in AGENTS.md + SKILL.md):
   - English VO, narrator POV "I", narrator beats without "voice" (am_adam ×1.3), character lines with "speaker".
   - Length: any length under 2 minutes (this overrides 55–65 s; there is no duration validator, do not change
     engine code for it).
   - Hook a/b/c as a comment at the top; three plants that pay off; twist flips line 1; next danger, no moral.
   - HERO = Studio character `narator` (blue shirt): CAST = {"hero": "narator", ...}. Other cast from:
     mc, ellen, alya, mia, anby, miyabi, fufu, mia_rezero, murid_girl, murid_teman, siswa_nerd, preman,
     rb_dad, rb_mom, rb_teacher, principal_rb, grandpa_rb, grandma_rb, polisi, penjual_kantin
     (the plugin clones these names from Workspace.UntukUpload.Chara; anything else falls back to Narator).
   - Locations: only places that exist in the Short2 map (see PART B step 1). Use the engine location ids
     (street, house, school_exterior, classroom, hallway, living_room, kitchen, bedroom, shop, playground,
     downtown, plaza, ...) as names for the Studio stages you will mark.
   - Camera and acting rules as usual: cuts on words, shots 0.4–2.5 s (avg ≤ 1.4 s), shot mix (close ≤ 25 %,
     wide ≥ 35 %, speaker close-ups exempt), dirty_ots / snap / truck, pose= every beat + settle key, reach= for
     every contact, look= / expression for the girls, walks that really travel.
   - Props, overlays, blocky b_* actions, clouds and mirrors are NOT built by the plugin: write the story so it does
     not depend on them (or plan to place real Studio props by hand in PART B).
2. Run: python scripts/make_short.py stories/<slug>.py --stills
   Fix every RULE CHECKS FAILED line. Director pass on the sheets for blocking only (who, where, contact, faces);
   backgrounds will differ in Studio.
   This also writes out/editor/<slug>.json (the cutscene) and public/soundtrack.wav (VO + music + SFX).

PART B — STUDIO (plugin, through MCP)
1. Sets: for every scene location, find a fitting spot in the Short2 map (street, a house front, school, room...).
   Create workspace.ShortsSets.<location> as a Part named after the location (Anchored, CanCollide false,
   Transparency 1, size 1x1x1) at floor level where the actors stand, rotated so its -Z (LookVector) points the way
   the default camera looks (camera stands on the +Z side). Keep the area x ±6, z -3..+5 studs around it clear of
   furniture, and check nothing blocks a camera placed ~21 studs behind it.
2. Import and load:
     local api = game.ServerStorage._ShortsCutsceneAPI
     api:Invoke("import", "<slug>", <contents of out/editor/<slug>.json>)
     api:Invoke("ui_load", "<slug>")
   Read the JSON from disk in this tool session and pass the text in; do not paste it by hand.
3. Look: tune Lighting for each mood (day / sunset / night) with ColorCorrection, Bloom, DepthOfField, Atmosphere
   (bright, saturated, soft shadows; night still readable, skin not grey). Record the values you set.
4. Director pass in Studio, minimum 2 rounds: for every camera shot api:Invoke("seek", frame) at its start, middle
   and end, screen_capture, and check: right place, faces of speakers visible (not the back of the head), hands
   touch on reach, no actor inside a wall / prop / another actor, nothing between camera and subject, feet on the
   floor, 9:16 framing works (subject inside the centre vertical strip). Use video_capture on 2–3 key moments
   (hook, climax, twist) to check motion.
   Fix by: moving a set origin, editing the story file and re-importing (re-run --stills first), or nudging an
   actor with api:Invoke("ui_key", "<actorId>") after moving its clone. Repeat until a round is clean.
5. Leave Studio ready: cutscene loaded at frame 0, Shot mode off, original models untouched, place saved only if
   I ask.

PART C — HAND-OFF (STOP HERE)
1. Write out/<slug>_studio/ with:
   - soundtrack.wav (copy of public/soundtrack.wav, the exact audio for this cutscene, frame 0 = 0 s),
   - <slug>.srt English subtitles from the story's word timings (1 word per cue, 30 fps story frames → seconds),
   - RECORD.md: duration, scene list with start times, and how to record:
     open Shorts Cutscene, set 9:16 guide to "100% Solid Black OBS", press Ctrl+B (Shot mode, UI hidden),
     start OBS, press Space at frame 0, stop at the end; then put soundtrack.wav and <slug>.srt on the timeline in
     the editor (CapCut / Premiere) starting at the first frame.
2. Report: story path, duration, shot mix, hook a/b/c, the set origins you created, lighting values, what the
   plugin could not show (props, overlays, VFX stand-ins) and what I should check while recording.

RULES
- Never press Play / Run; everything runs in Edit mode.
- Never change models in Workspace.UntukUpload; the plugin works on clones in workspace.ShortsCast.
- Do not publish anything; do not install other plugins.
- Do not render the Remotion MP4 for this route (the picture comes from Studio).
