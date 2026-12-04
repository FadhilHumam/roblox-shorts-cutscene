# Prompt — Roblox Studio animation (Shorts Cutscene plugin)

Use this when the **picture is made in Roblox Studio** (real map, lighting and Roblox characters) and you record the viewport yourself with OBS.
Fill the three `<<<...>>>` blocks, drag & drop your `vo.mp3` into the chat, then send.

> Change the paths in the first three lines to your own folders and place name.
> Indonesian original: [`id/studio-prompt.id.txt`](id/studio-prompt.id.txt).

```text
PROJECT (story + audio): F:\.AI\ShortRoblox\roblox-remotion
PLUGIN: Shorts Cutscene (F:\.3D\.3D Roblox\.plugin\ShortPlugin\, already installed in Studio)
STUDIO: place ShortFix (open, Edit mode)

Remember: if an object is missing, search the Toolbox; if accessories are missing, search the Roblox Marketplace; build the object yourself only as a last resort when nothing exists or fits. First check that the spot suits the scene and is logical.
If a scene needs a photo or a photo frame, try to use a screenshot and put it into that photo.

If one camera shot zooms in and another zoom-in follows, use at least a different position, and not too fast.
(two push-ins in a row on the same subject must come from different angles, at least about 30 degrees apart, or turn one into a pull-out / OTS)

Also use the Face folder: pick faces as needed (you can see them), use Mouth for the girl, and the Additions too (e.g. blushing).

This Short comes from a FINISHED SCRIPT ("Ready script" mode, SKILL.md 0d), ROMCOM style, recorded Indonesian VO (no subtitles).
The PICTURE is made in ROBLOX STUDIO with the Shorts Cutscene plugin (map, lighting and real Roblox characters).
Story, timing, camera and acting are built with the Remotion pipeline. DO NOT render a Remotion MP4.
Do not invent new ideas and DO NOT change a single word of the VO script.

=== ANIMATION TIMELINE (storyboard: visual order per row, seconds are only estimates) ===
<<<paste table Time | Visual and camera | Narrator>>>

=== PRODUCTION NEEDS (must be met: characters, locations, props, acting, SFX) ===
<<<paste production needs list>>>

=== VO SCRIPT (exactly as read; one narrator) ===
<<<paste VO script>>>

VO FILE: attached to this message (the mp3 I drag & dropped).
Story slug: <slug>   (if empty, make a short slug from the title, lowercase + underscores)

READ FIRST:
- roblox-remotion/AGENTS.md and .agents/skills/roblox-shorts-director/SKILL.md, especially
  0b (VO Indo), 0c (ROMCOM), 0d (Ready script), 1.1 (hook), 3 (cast), 5 (animation, rb_*, animated girl faces,
  Acting), 5a (direction), 6 (camera), 6b (Director pass). Section 4 only for scale & stage rules:
  on this path the locations come from the Studio map, not the Senja world.
- F:\.3D\.3D Roblox\.plugin\ShortPlugin\README.md (import, sets, cast, API, the "Not done / differs" section).
- Example story: stories/kembar_rebutan_pacar.py (romcom VO Indo).

PART A — STORY (Remotion pipeline, no render)

1. Copy the attached VO file to vo/<slug>/vo.mp3 (create the folder, overwrite if it exists).
   If you cannot open the attachment, tell me and STOP.

2. Story file stories/<slug>.py:
   - If it ALREADY exists: make sure every beat's text matches the VO SCRIPT exactly. If it differs, follow the script.
   - If it does NOT exist: one sentence/paragraph of the script = one beat, exact text, section starts "para": True,
     shouts "shout": True. One narrator: ALL beats "speaker": "mc".
     Fill TITLE, STYLE = "romcom", LANG = "id", VO = "recorded", CAPTIONS = False,
     SFX, CAST, MUSIC = {"file": "music/Numbers.mp4", ...}.
   - Write in comments: the map timeline row -> beat (row 1 = b1-b2, etc.) and place -> location.

3. Run python scripts/make_short.py stories/<slug>.py --stills once so the VO is aligned per word.
   Report beats that don't match the audio and the real VO duration.

4. TIMING (SKILL.md 0d): the VO is the clock; timeline seconds are only estimates.
   - Each timeline row starts at T.B of its first beat and ends at T.E of its last beat.
   - Each visual in that row sits on the matching word: T.word("b4", "word"); reactions 0-3 frames before the word.
   - VO shorter than the timeline: keep key visuals (reveal, reaction, payoff), merge/drop the rest.
     DO NOT add empty time. Video length = VO length (+ end hold); the 45-55 s romcom limit does not apply.
   - Pauses the notes ask for ("hold the reaction", "silent pause") = pauses in the recording: hold the reaction shot there.
   - Time unit is 30 per second (+30 = 1 second).

5. PLACES & CAST:
   - One scene per place; every change of place opens with a wide/establishing shot. Use engine location names
     (street, house, school_exterior, classroom, hallway, living_room, kitchen, bedroom, shop, playground,
     downtown, plaza, ...) as stage names that will be marked on the Studio map (Part B).
     Only choose places that exist in the map that is open (see STUDIO above).
   - Imagination/memory = close-up insert, not a new place. Flashback = its own scene with a different mood.
   - Studio cast: mc, narator, ellen, alya, mia, anby, miyabi, fufu, mia_rezero, murid_girl, murid_teman,
     siswa_nerd, preman, rb_dad, rb_mom, rb_teacher, principal_rb, grandpa_rb, grandma_rb, polisi, penjual_kantin.
     The plugin clones these names from Workspace.UntukUpload.Chara; other names fall back to Narator.
   - Small versions: their own actor id, {"extends": "<cast>", "scale": 0.7} (teen 0.8).
   - Change of hat/hair/clothes: two actor ids for one person (e.g. sahabat + sahabat_rambut), swapped on a cut
     that hides it (insert / reaction), never mid-shot.

6. ROMCOM DIRECTION (SKILL.md 0c, 5a):
   - HOOK: the first frame shows the character already in the situation, something "pops" within 1.5 s, 2+ cuts in 3 s.
   - Alternate two faces (dirty_ots / close_up / ecu), cut on every change of focus; the listener reacts.
     When a character speaks, the camera is on the speaking face. snap for reactions, truck when someone enters.
   - Expression changes every cut: smile / laugh / shocked / panic / angry / cool / deadpan / sleeping.
     Girls with animated faces (ellen, alya, mia, anby, miyabi, fufu, mia_rezero): change expression exactly on
     the word where her feeling changes, look="<actor>" when she glances/stares.
   - Every contact (pat on the back, pulling an arm, holding hands, reaching for a hat) uses reach= so hands really
     touch, plus pose= per moment; gestures keyed exactly on their word + a settle keyframe 6-10 frames later.
     Movement: rb_* first (rb_ngobrol, rb_ketawa, rb_kaget, rb_marah, rb_peluk, rb_angguk, rb_geleng, rb_mikir,
     rb_tunjuk, rb_angkat_bahu, rb_takut...), then procedural. Walking = walk/sprint that really travels.
   - Characters at least 2.6 studs apart (romcom, shoulder to shoulder); touching through reach= may be 2.2+.
     Facing each other, always acting.
   - Shots 0.4-2.5 s, average <= 1.4 s. Romcom close-ups up to 65 %, at least 8 % wide.
     Punchline: slow push_in to the face.
   - The plugin does NOT show hand props, overlays, blocky b_* sets or the engine's real VFX (only simple stand-ins).
     Write scenes that don't depend on them. Important story objects (hat, book, bowl...)
     are placed as real models on the Studio map in Part B.
   - SFX from the production notes, each exactly on its word (soft presets only).

7. Run --stills again. Fix ALL "RULE CHECKS FAILED" (SHOTS, SPACING, SCENES, FRAMING, HOOK,
   POLISH, CAMERA). DO NOT import into Studio and do not say it is ready while RULE CHECKS FAILED remain.
   If a flagged thing is deliberate, mark it ("blockOk": True on the shot, "midShotPop": True on the
   keyframe) and tell me which and why. Machine-checkable bugs are your job; I only review taste
   (composition, acting, timing).
   Check the sheets for blocking only (who, where, touch, faces); the background will differ in Studio.
   This also writes out/editor/<slug>.json (cutscene) and public/soundtrack.wav (VO + music + SFX).

PART B — STUDIO (plugin, through MCP)

8. Stage marks: for every location in the story, find a fitting spot on the map that is open.
   Create workspace.ShortsSets.<location> as a Part named after the location (Anchored, CanCollide false,
   Transparency 1, size 1x1x1) on the floor where the actors stand, rotated so -Z (LookVector) faces
   the way the default camera looks (camera on the +Z side). The area x ±6, z -3..+5 studs around it must be clear,
   and nothing may block the camera ±21 studs behind it.
   Story objects: place/clone real models near the stage (don't change Workspace.UntukUpload).

9. Import and load (read the JSON file from disk in this session, don't paste it by hand):
   local api = game.ServerStorage._ShortsCutsceneAPI
   api:Invoke("import", "<slug>", <contents of out/editor/<slug>.json>)
   api:Invoke("ui_load", "<slug>")

10. Look: set Lighting per mood (day / sunset / night) with ColorCorrection, Bloom, DepthOfField, Atmosphere.
    Warm for romcom, bright, soft shadows; night must stay readable and skin must not turn grey. Record the values.

11. Director pass in Studio, at least 2 rounds. Before screenshots, run an automatic check on every shot (start,
    middle, end): raycast from the camera to the head of every actor inside the 9:16 frame (exclude ShortsSets
    and that actor), and check that no part is within 1 stud of the camera. Every flagged shot must be
    captured and fixed. Then for every camera shot, api:Invoke("seek", frame) at its start,
    middle and end, then screen_capture. Check: right place, the speaking face is visible (not the back of the
    head), hands really touch, no actor clips through walls/objects/other actors, nothing blocks the camera,
    feet on the floor, subject fits the 9:16 frame (vertical centre strip).
    Use video_capture for 2-3 key moments (hook, climax, twist) to check motion.
    Fix by: moving the stage mark, changing the story then --stills and re-import, or
    moving an actor clone then api:Invoke("ui_key", "<actorId>"). Repeat until one round is clean.

12. Leave Studio ready: cutscene loaded at frame 0, Shot mode off, original models unchanged.
    Save the place only if I ask.

PART C — HANDOFF (STOP HERE)

13. Create the folder out/<slug>_studio/ with:
    - soundtrack.wav (copy of public/soundtrack.wav: VO + music + SFX, frame 0 = second 0),
    - RECORD.md: duration, list of scenes with their start times, lighting values, and how to record:
      open Shorts Cutscene, set the 9:16 frame to "100% Solid Black OBS", press Ctrl+B (Shot mode, UI hidden),
      start OBS, press Space at frame 0, stop at the end; in the editor (CapCut/Premiere) put soundtrack.wav
      at the first frame of the recording.

14. Report: story path, VO duration vs timeline duration, shot mix, timeline row -> beat map,
    merged/dropped visuals, beats whose VO timing is off, stage marks created in Studio,
    lighting values, and what the plugin can't show (hand props, overlays, VFX) with your suggestion.

RULES:
- Never press Play / Run; everything in Edit mode.
- Don't change models in Workspace.UntukUpload; the plugin works on clones in workspace.ShortsCast.
- Don't publish anything and don't install other plugins.


=== EXTRA: ANIMATION IN ROBLOX STUDIO ===

These extras are for the animation shown in Roblox Studio through Shorts Cutscene. I will record it myself manually, then edit the video and VO.

Do not make a Remotion MP4 render. Do not change the production method or the main plugin. The story pipeline above is still used to prepare the cutscene data, but what must be fixed and checked is the animation, camera, props, lighting and VFX that are actually visible in Studio.

If the extras below conflict with the duration target or the shot length limits above, the extras win on moments that really need more time for movement.

A. NORMAL MOVEMENT TEMPO

- Don't speed up walking, running, body turns or hand gestures just so they finish with one VO sentence.
- Use a tempo that looks normal. Match body travel to the footsteps; characters must not slide or zip.
- Give time to wind up, turn, start running, brake, stop and react.
- If the distance is too long, shorten the blocking path or split it into several logical shots. Don't solve it by raising the speed too much.
- Important moments that need room may get a longer shot or scene. Don't cram the whole action into a short shot until the motion can't be read.
- Don't slow the whole video down. Pick only the parts that are really too fast or need emphasis.
- Body and camera moves use fitting transitions, not snapping caused by a Constant graph. Cuts between cameras may stay hard.
- Check speed with Shorts Cutscene's internal playback in Edit mode, not only with seek or screenshots.
- An idle/seated actor must not shift more than 2 studs/s: the plugin turns it into a walk (it can walk backwards).
  For longer moves use walk + face(), or a 1-frame teleport right on a cut.

B. I WILL ADJUST THE VO IN THE EDITOR

- Don't change a single word of the VO script.
- Keep the original VO file.
- If an important animation needs more time, make the movement normal first, then mark which part of the VO I need to split, move, pause, or trim silence from.
- For those parts the animation may be longer than the original VO recording. This is a targeted exception to the earlier duration rule.
- Don't add empty time without a purpose. Extra time must hold action, reaction, reveal, or a pause that makes the scene clearer.
- Use natural pauses in the recording first. Suggest extra pauses only if still needed.
- Never suggest a cut in the middle of a word or an unfinished phrase.
- Don't change the voice tempo or create a new audio edit automatically. I will edit it.
- After lengthening a scene, shift the following shots, animation and events on the Studio timeline. Record the offset against the original VO.
- If the delivered soundtrack still follows the original VO, mark clearly that it does not include the extra pauses yet and must be edited according to the map. Don't claim it can simply be placed at frame 0 and will stay in sync to the end.
- Write that note in RECORD.md too, so the recording and audio steps don't mislead.

C. THE VERTICAL CAMERA MUST FIT

- Check the composition in the 9:16 frame I will actually record.
- Make sure faces, expressions, interacting hands and important props are visible when needed.
- Don't get so close that heads, horns, hands or key objects are cut off.
- Avoid the camera being blocked by hair, leaves, walls, furniture or other actors.
- If several zoom-ins or push-ins follow each other, use a different position, angle or focus. Don't repeat the same move from the same place.
- Camera moves must not be too fast. Viewers need time to understand where characters are and what happens.
- Use a wide shot to explain the place and positions before an important action, then go closer for expressions.
- Check throughout the motion, not only when the character has reached their final position.
- Make sure the vertical crop doesn't lose story clues that were visible in the landscape view.

D. VFX IN STUDIO

- Check whether EasyVFX and VFX Studio are installed and usable. If they are, use them to create or fix VFX that suit the scene. Don't install other plugins.
- What is needed is VFX that really shows during Studio playback and is visible when I record manually.
- Don't only fix VFX in the preview or in the story pipeline's sheets.
- Mind the limits of Shorts Cutscene. Use supported or documented mechanisms to show and sync effects in Edit mode.
- Don't invent plugin APIs. Don't claim an effect works just because its model or emitter was inserted.
- Effects must appear exactly on the visual event: dust when a foot lands or brakes, leaves when a bush moves, a reveal effect when an identity is really seen.
- Fix position, direction, size, colour, intensity, duration and fade-out time.
- Don't make effects too big, too bright, covering faces, or still running after the scene ends.
- Effect quality must support the story's mood. Not every movement needs an effect.
- Test effects through internal playback in Edit mode. If they can't show with this recording method, report the limit and use an alternative that is actually visible.
- Don't press Play/Run in Studio to run effects.

E. VO CUT REPORT — ONLY THE PARTS THAT NEED IT

After the animation has been checked, create:

out/<slug>_studio/VO_EDIT_MAP.md

Use the table:

| Time in original VO | Sentence or marker word | Action in editor | Pause/cut length | Time in final animation | Reason |
|---|---|---|---|---|---|

Rules:
- List only the parts that really need adjusting. Don't make a cut list for the whole video.
- Distinguish between:
  1. Split, then add a pause.
  2. Move an audio piece to a new position.
  3. Trim a silence that is too long.
- Original VO timestamps must be checked from the audio file.
- Final animation timestamps must be checked from the final cutscene in Studio.
- Don't use storyboard second estimates instead of real audio timestamps.
- For added pauses, write after which word or sentence I must cut, how much room to add, and when the next line starts.
- State whether the final animation times already include the earlier adjustments.
- If a part hasn't been checked, mark it unverified. Don't give numbers as if they were accurate.

F. EXTRA CHECKS AND HANDOFF

- Check movements that were too fast before through Shorts Cutscene's internal playback.
- Check camera and VFX together with characters that are moving.
- Include vertical framing screenshots for the hook, key action, reveal and ending.
- Report the original VO duration, final animation duration, and the difference I need to adjust while editing.
- Report the parts that were slowed down or given extra room, and why.
- Mention EasyVFX/VFX Studio only if they were really used.
- Separate results checked through playback from those only checked by screenshot.
- Leave the cutscene ready for me to record manually following the main prompt's procedure.
- Don't record the final video for me, don't render a Remotion MP4, don't publish, and don't change accounts.
```
