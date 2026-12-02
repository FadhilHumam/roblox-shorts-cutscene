# Prompt — video from code (Remotion render)

Use this when the **whole video is rendered from code** (Remotion + three.js, Senja world, R6 cast) into an MP4.
Before sending: open Blender and click **Connect** in the MCP tab (for new props). Fill the three `<<<...>>>` blocks, drag & drop your `vo.mp3`, then send.

> Change the project path to your own folder.
> Indonesian original: [`id/code-prompt.id.txt`](id/code-prompt.id.txt).

```text
Project: F:\.AI\ShortRoblox\roblox-remotion

This is the VIDEO stage for a Short from a FINISHED SCRIPT ("Ready script" mode, SKILL.md 0d), ROMCOM style,
recorded Indonesian VO (no subtitles). Do not invent new ideas and DO NOT change a single word of the VO script.

=== ANIMATION TIMELINE (storyboard: visual order per row, seconds are only estimates) ===
<<<paste table Time | Visual and camera | Narrator>>>

=== PRODUCTION NEEDS (must be met: characters, locations, props, acting, SFX) ===
<<<paste production needs list>>>

=== VO SCRIPT (exactly as read; one narrator) ===
<<<paste VO script>>>

VO FILE: attached to this message (the mp3 I drag & dropped).
Story slug: <slug>   (if empty, make a short slug from the title, lowercase + underscores)

READ FIRST: AGENTS.md and .agents/skills/roblox-shorts-director/SKILL.md, especially
0b (VO Indo), 0c (ROMCOM), 0d (Ready script), 1.1 (hook), 3 (cast), 4 (locations, "Prop style guide", Kenney,
"Missing assets"), 5 (animation, rb_* library, "Missing animations", animated girl faces), 5a (direction),
5b (VFX, ink, film look), 5c (blocky kit), 6 (camera helpers: creep, glide, roll), 6b (Director pass).
Example story: stories/kembar_rebutan_pacar.py (romcom VO Indo).

STEPS:
1. Copy the attached VO file to vo/<slug>/vo.mp3 (create the folder, overwrite if it exists).
   If you cannot open the attachment, tell me and STOP.

2. Story file stories/<slug>.py:
   - If it ALREADY exists: make sure every beat's text matches the VO SCRIPT exactly. If it differs, follow the script.
   - If it does NOT exist: one sentence/paragraph of the script = one beat, exact text, section starts "para": True,
     shouts "shout": True. One narrator: ALL beats "speaker": "mc".
     Fill TITLE, STYLE = "romcom", LANG = "id", VO = "recorded", CAPTIONS = False, ENV_VERSION = "senja",
     SFX, CAST, MUSIC = {"file": "music/Numbers.mp4", ...}, LOOK = {"grade": "warm"}.
   - Write in comments: the map timeline row -> beat (row 1 = b1-b2, etc.) and place -> location.

3. Run python scripts/make_short.py stories/<slug>.py --stills once so the VO is aligned per word.
   Report beats that don't match the audio and the real VO duration.

4. TIMING (SKILL.md 0d): the VO is the clock; timeline seconds are only estimates.
   - Each timeline row starts at T.B of its first beat and ends at T.E of its last beat.
   - Each visual in that row sits on the matching word: T.word("b4", "word"); reactions 0-3 frames before the word.
   - VO shorter than the timeline: keep key visuals (reveal, reaction, payoff), merge/drop the rest.
     DO NOT add empty time. Video length = VO length (+ end hold); the 45-55 s romcom limit does not apply.
   - Pauses the notes ask for ("hold the reaction", "silent pause") = pauses in the recording: hold the reaction shot there.
   - Time unit is 30 per second (+30 = 1 second), even though the video renders at 60 fps.

5. PLACES & CAST:
   - One scene per place; every change of place opens with a wide/establishing shot. Place map (SKILL.md 0d, section 4):
     street/city -> downtown; park/outdoor bench/crowd -> plaza or playground; school -> classroom / hallway /
     school_exterior; home -> living_room / kitchen / bedroom / house. Missing place: nearest location + props.
   - Imagination/memory = close-up insert, not a new place. Flashback = its own scene with a different LOOK/mood.
   - Studio cast: mc, narator, ellen, alya, mia, anby, miyabi, murid_girl, murid_teman, rb_dad, rb_teacher, rb_mom.
     Other roles = NPCs from presets.
   - Small versions: their own actor id, {"extends": "<cast>", "scale": 0.7} (teen 0.8).
   - Change of hat/hair/clothes: two actor ids for one person (e.g. sahabat + sahabat_rambut), swapped on a cut
     that hides it (object insert / reaction), never mid-shot.

6. ROMCOM DIRECTION (SKILL.md 0c, 5a):
   - HOOK: the first frame shows the character already in the situation, something "pops" within 1.5 s, 2+ cuts in 3 s.
   - Alternate two faces (ots / close_up / ecu), cut on every change of focus; the listener reacts.
   - Expression changes every cut: smile / laugh / shocked / panic / angry / cool / deadpan / sleeping
     (shy = smile + blush VFX). Girl cast (ellen, alya, mia, anby, miyabi): animated face, change expression
     exactly on the word where her feeling changes, look="<actor>" when she glances/stares.
   - Every contact (pat on the back, pulling an arm, holding hands, reaching for a hat) uses reach= so hands really
     touch, plus pose= per moment. Movement: rb_* first (rb_ngobrol, rb_ketawa, rb_kaget, rb_marah, rb_peluk,
     rb_angguk, rb_geleng, rb_mikir, rb_tunjuk, rb_angkat_bahu, rb_takut...), then procedural/blocky; if none fits,
     create it ("Missing animations"). Walking = walk/sprint that really travels.
   - Characters at least 4.5 studs apart (except when touching, 2.2+), facing each other, always acting.
   - Shots 0.4-2.5 s, average <= 1.4 s. Romcom close-ups up to 65 %, at least 8 % wide.
     Static shots auto-creep; reframe in the same place with glide; hard cut for a new place.
     Punchline: slow push_in to the face, no busy VFX.
   - VFX that match meaning (hearts / blush / sweat / exclaim / question / impact), about 1 per beat max.
   - SFX from the production notes, each exactly on its word (soft presets only).

7. PROPS & SETS (SKILL.md 4 "Prop style guide"):
   - Source order: Studio model in public/models -> Kenney (StudioModel name="kenney/<name>", scale ±2.5)
     -> code kit -> Blender.
   - Simple objects: code kit with HD textures (plankTex, pavingTex, tileTex, ...), 3 levels of detail.
   - Complex objects / key story objects: Blender through MCP + blender skills (blender-director -> prop-artist +
     lowpoly-style, Roblox style, 1 unit = 1 stud, pivot bottom centre, front +Z), export to public/models/<name>.obj.
     If Blender MCP isn't connected, tell me and make a code-kit version first.
   - EVERY new prop is checked with PropCheck before use:
     npx.cmd remotion still src/index.ts PropCheck out/preview/prop-<name>.png --props=out/propcheck.json --gl=angle
   - Never stack buildings in the same spot; decoration layers at least 0.05 in front of the surface behind them.

8. Run --stills again. Fix ALL "RULE CHECKS FAILED" (SHOTS, SPACING, SCENES, FRAMING, HOOK).
   Director pass (SKILL.md 6b) at least 2 rounds: open ALL out/preview/<slug>/sheet-*.png and make sure
   the picture matches the VO line at that moment, the intended face is visible, hands really touch,
   no back of the head on face shots, hair doesn't fill the screen, nothing is cut off/clipping/flickering.

9. STOP for the editor check: tell me the story is ready in the 3D Editor ("Shorts 3D Editor" shortcut on the Desktop,
   pick <slug>). Don't render before I say "done". Then run --stills again
   (my edits get merged); if a rule fails because of my edit or an edit is STALE, tell me, don't change it silently.

10. Render: python scripts/make_short.py stories/<slug>.py --skip-tts --render
    (60 fps; automatic per-frame QA). Read out/qa/<slug>/report.md, fix unintended black/white/frozen/jumping
    frames, render again once if anything was fixed.

11. Report: path of out/<slug>.mp4, VO duration vs timeline duration, shot mix, QA result, timeline row -> beat map,
    timeline visuals merged/dropped because the VO is shorter, new props (with PropCheck images),
    and beats whose VO timing is off.
```
