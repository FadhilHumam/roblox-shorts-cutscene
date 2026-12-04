---
name: roblox-shorts-director
description: >-
  End-to-end pipeline for 9:16 3D Roblox storytelling Shorts ("In this town / In this world, <absurd rule>...")
  built with Remotion + Three.js. A video is assembled from ready-made parts: a script of beats, the character
  constructor (hair/clothes/accessories), town locations, animations, props, camera helpers, SFX presets and a music
  track. All of it goes into one story file that one command turns into an MP4.
  Activate whenever the user asks to create, write, or render a Roblox Short or gives a story topic/rule.
---

# Roblox Shorts Director

A Short is **one Python file** in `stories/<slug>.py`. It holds the script, music, SFX, cast and scenes, all picked from the catalogs below. One command does the rest:

```powershell
python scripts/make_short.py stories/<slug>.py --stills            # voice+music+SFX -> scenes -> rule checks -> typecheck -> preview stills
python scripts/make_short.py stories/<slug>.py --skip-tts --render # final 1080x1920 30fps MP4 -> out/<slug>.mp4
```

Run the whole pipeline end-to-end without asking unnecessary permission questions. Start from `stories/_template.py`. `stories/hair_color.py` is a complete working example.

---

## 0. Hard rules (taken from `references/*.mp4`)

| Rule | Value |
|---|---|
| **Opening** | The very first words are **"In this town, …"** or **"In this world, …"** followed by the absurd rule. No intro, no title card. |
| **Length** | **55–65 s (aim for ~60 s)**, 18–22 beats, English. Fill it with one more world-building example and one more stakes beat, never padding or slow pauses. |
| **Cuts** | One new picture about **every second** (the winning short: 133 shots in 134 s, half under 0.95 s, nearly all 0.4–1.7 s, none over 2.5 s). The very first shot is under 1 s and already moving. The build fails any shot longer than **2.5 s** or shorter than **0.4 s**, and an average over **1.4 s**. Cut on beat boundaries and big words. |
| **Voice** | Narrator `am_adam`, speed 1.18 (default; 1.16–1.22 is fine), pitch lifted ×1.3 (`VOICE_PITCH` in `scripts/shorts/audio.py`; per beat `"pitch": 1.0` to disable). Leave `voice` out of narrator beats so the default applies. No dead air: 0.06–0.10 s pauses, 0.12–0.30 s only before a reveal or the final line. |
| **Shouts** | Climax shout words are separate beats with `"shout": True`, one word each ("GINGER!" / "IS!" / "MAYOR!"). Use a contrasting voice (`am_michael`, `am_adam`, `af_bella`). |
| **Music** | Always `public/music/Numbers.mp4` (the build forces it; other files are ignored). It is automatically levelled and ducked under the voice. Drop it out before the big reveal (`dropouts`). |
| **Frame rate** | Video renders at **60 fps**. Story timing stays in 30-per-second frames (`T.B`, `kf` frames, shot frames, `+30` = 1 s); the engine interpolates every in-between frame. |
| **SFX** | Soft presets only (section 5). Never raw square/saw beeps. |
| **Captions** | Generated automatically from the beats: 1 word at a time (like the references), white, black outline, at 68 % height. No other HUD: no leaderboards, chat bubbles or title bars. |
| **Spacing** | Actor centers ≥ **4.5** studs apart at every frame (scaled actors: 4.5 × average scale). No overlapping, no noclipping into each other, furniture or walls. |
| **Framing** | Faces visible. Never cut a character in half at the frame edge in a 2-shot. Three actors side by side need a wide shot (camera z ≈ 20–23, fov 58–60). |

---

## 0b. Language: English, Indonesian subtitles, or Indonesian voice-over

Pick one mode per video (the user says which; default English):

| Mode | Story file | Voice | Captions |
|---|---|---|---|
| **English** (default) | beats in English | Kokoro `am_adam` | English |
| **Sub Indo** | beats in English + `"sub": "<Indonesian>"` on EVERY beat | Kokoro `am_adam` (English) | Indonesian, from `sub` |
| **VO Indo** | `LANG = "id"`, `VO = "recorded"`, `CAPTIONS = False`, beats written in Indonesian | the USER's file | none (user adds their own) |

- **Sub Indo**: `sub` is natural spoken Indonesian with the same meaning, about as short as the English line (it is
  shown 1-2 words at a time over the English audio). Shout beats get a one-word `sub` too ("STOP!" -> "BERHENTI!").
- **VO Indo** (Kokoro has no Indonesian voice; the user generates or records it). Two stages, the user drives both:
  1. **Script stage.** Write `stories/<slug>.py` with TITLE, `LANG = "id"`, `VO = "recorded"`, `CAPTIONS = False`,
     BEATS in Indonesian (first words "Di kota ini," / "Di dunia ini,"; 60 s is about 160-180 words; shout beats one
     word each; optional `"note"` = delivery direction), MUSIC, SFX, CAST, and a stub
     `def scenes(T): return []`. Run `python scripts/make_short.py stories/<slug>.py --vo-script`, which writes
     `vo/<slug>/NASKAH_VO.md`. Mark the first beat of each story part with `"para": True` (hook, daily life,
     problem, "then one day", the clever act, twist) so the narration splits into short paragraphs. In chat send the
     user ONLY the "VO lengkap untuk timing" paragraphs, exactly as in the file (one paragraph per block, blank line
     between, no table, no notes, no beat ids), then STOP. No scenes yet: every cut depends on the real VO timing.
  2. **Video stage** (after the user puts the audio in `vo/<slug>/`): either ONE file `vo.mp3` (whole narration, any
     generator; read exactly as the script) or one file per beat (`b1.mp3`, `b2.mp3`...). Run `--stills`: a single
     file is word-aligned with local whisper.cpp (cached as `vo.mp3.words.json`) and each beat gets its real
     start/end, so `T.B`, `T.E`, `T.word` work as usual. Then write the scenes, check, render.
  - If a beat lands badly (the VO skipped or changed words), the build still runs: unmatched beats are spread between
    their neighbours. Check the stills against the audio for those beats.
  - `CAPTIONS = False` renders no subtitles at all; the user adds them in their editor.
  Silence at the start/end is trimmed and the mix is normalised to -14 LUFS automatically.

## 0c. Story style: `STYLE = "town"` (default) or `STYLE = "romcom"`

The user picks the style. Everything in section 1 is the **town** style ("In this town / Di kota ini, ..."). The
**romcom** style (studied from the Gr4yOnYT channel: 2-11 M views per short) works differently:

| | town (default) | romcom |
|---|---|---|
| Opening | "In this town, [absurd rule]" | The clickbait title said as line 1: "I thought my childhood friend was a BOY!" / "Kukira teman kecilku itu COWOK!" |
| Story | a world with one rule, 3 examples, antagonist, clever act | ONE small situation between "me" (a boy) and ONE girl (or twin girls), in 1-2 places (class, desk, bedroom, park) |
| Voice | narration | mostly short dialogue lines + very short narration ("I froze.", "Her face turned red.") |
| Length | 55-65 s, 18-22 beats | 45-55 s, 22-30 short beats (lines of 2-8 words) |
| Ending | twist + next danger | a sweet or funny punchline (her confession, a promise, she leans in), no danger |
| Shots | mixed, close-ups <= 35 % | shot / reverse-shot between the two faces, reaction close-ups, inserts of the key object; build allows close-ups <= 65 %, >= 8 % wide, max 4 in a row |

**Romcom beat formula** (write the hook answers a/b/c from section 1 too):
1. **Title line** (line 1 = the title in caps on the key word): a misunderstanding or absurd situation about her.
2. **She approaches + a teasing line** that raises a question ("You really don't remember me?").
3. **He misreads it** -> she gets annoyed -> a slapstick beat (SMACK!, OW!, her face goes red, a pillow hits him).
4. **One reveal** (an old photo, a promise, a secret): the "clicked in my head" moment, shown as an insert shot.
5. **Escalation**: two or three quick back-and-forth lines, each funnier.
6. **Punchline**: she says the sweet line ("You said you'd marry me."), he freezes, she smiles and leans closer.
   Last line is short and lands on her face or his frozen face.

Rules for romcom:
- **Family-friendly only**: blushing, hand-holding, a hug, a peck on the cheek at most. No sexual jokes or innuendo
  (no "bath together", "spanking", undressing), no age-inappropriate romance. Characters read as teens/young adults.
- Every line has a `"speaker"` on the beat: `"Narator"` (the boy's voice), `"Cewek"` / `"Girl"`, or another name.
  Narration beats are the boy telling it; dialogue beats are said out loud. The VO script then labels every line with
  its speaker (one line each) so a multi-voice generator can voice them.
- Expressions carry it: she smiles / smirks / angry / blushes (`blush` on her look or a `hearts`/`sweat` vfx), he goes
  shocked / deadpan / panic. Change the face on every cut.
- Use `ots` and `ecu` alternating between the two, `insert` on the key object, one wide per place change, a `glide`
  when she leans in. Slapstick beats get `impact` + `shake`; the punchline gets a slow `push_in` and no VFX clutter.
- Captions (English/Sub Indo mode): put dialogue in quotes in the beat text so it reads as speech.

## 0d. Ready script ("naskah jadi"): the user brings the VO script + a storyboard timeline

The user may paste a finished script, a timeline table (`Waktu | Visual dan kamera | Narator`) and production notes.
Then you write NO idea and change NO VO word. How to read it:

1. **The VO is the clock, the timeline is the order.** The seconds in the table are the writer's estimate. The real
   recording is shorter or longer (a 70 s table recorded as 55 s is normal). Never stretch, pad or cut to hit the
   table's seconds. Map each table row to the VO sentences in its `Narator` cell: the row starts at `T.B` of its first
   beat and ends at `T.E` of its last beat. Inside a row, place each visual on the word it belongs to
   (`T.word("b4", "topinya")`). If a row's visuals do not fit its real time, keep the key ones (reveal, reaction,
   payoff) and merge or drop the rest; never let a visual run over into the next row's words.
2. **Length follows the VO.** In ready-script mode the 45-55 s (romcom) / 55-65 s (town) targets do not apply; the
   video is as long as the recording + the closing hold. Pauses the notes ask for ("beri jeda", "tahan reaksi") are
   the silences in the recording: hold the reaction shot through them, never add dead time the VO does not have.
3. **Places.** Each row may be somewhere else: one scene per place, a `wide` (or `establish`) on every change of
   place. Map the writer's places to locations (section 4): street/city -> `downtown`; park, bench outside, crowd ->
   `plaza` / `playground`; school -> `classroom` / `hallway` / `school_exterior`; home -> `living_room` / `kitchen` /
   `bedroom` / `house`. A place the engine lacks (warung, rooftop, hospital, cafe...): nearest location + props, OR
   build a new location when needed following the **Missing scenes & environments guide** in section 4 (Senja style,
   mandatory ambient animation, R6 scale, anti-collapse, 2-round check). Imagined / remembered things (a bowl of
   bakso in his head) are `insert` close-ups, not a new place. Flashbacks get their own scene (same location is fine)
   and a different `LOOK` grade or `mood`.
4. **One narrator.** If every line is read by one voice, every beat gets `"speaker": "mc"` (or whoever narrates) so
   the romcom checks pass; quoted lines of other people stay in the same voice. Show who is meant with the picture
   (cut to the person whose words are being quoted).
5. **Younger / older versions** of a character: the same cast entry with a scale, `{"extends": "mc", "scale": 0.7}`
   for a child (0.8 teen). Give them their own actor id (`mc_kecil`).
6. **Costume or hair change** (hat off, hair hidden -> long hair, new outfit): two actor ids for the one person, e.g.
   `sahabat` (hat look) and `sahabat_rambut` (long hair), and swap them on a cut that hides the change (an insert of
   the hat / book, or a reaction shot), never in the middle of a shot.
7. **Production notes** (props, SFX, acting) are requirements: build every listed prop (prop style guide), place
   every listed SFX on its word, and give every listed acting beat its own `pose` / expression change.

## 1. Story formula

Voice: a kid who lives there, present tense, plain words, one short spoken line per beat.

1. **Hook (0–6 s)**: "In this town, [absurd rule]." said as if it were normal, then a turn line ("You see, …") that states the rule in one breath.
   **The first 3 seconds** (build-checked, `HOOK` lines) decide whether people keep watching:
   - Frame 1 is already a PERSON living the rule, the rule visible on them (the counter, the crown, the swollen bag,
     the frozen pose), never an empty aerial or a slow establishing shot. The `town_overview` aerial goes at 3-6 s.
   - 2+ cuts in the first 3 s, first shot <= 1.2 s, and something pops in the first 1.5 s (vfx or overlay: stamp,
     sign, icon, counter dropping) on the key word of line 1.
   - Pick the hook IDEA with these questions before writing anything (write the answers as a comment in the story):
     a) What is the strangest picture this rule creates? Open on THAT picture.
     b) What does the viewer want to know after 3 s ("why is he frozen?", "what happens at zero?")? Do not answer it
        until the climax: that open question is why they watch to the end.
     c) Line 1 must make sense with the sound off: the picture alone shows the rule.
   - Tease the climax: one shot in the first 6 s shows a hint of the danger that arrives later (the bully, the
     empty counter, the storm), unexplained.
2. **World-building (6–16 s)**: 2–3 concrete, visual ways people live with the rule (real places, real people, what they do). The town is HAPPY about the rule. One line of history from a grandparent.
3. **Plant three lines early** (inside steps 1–3), each must pay off at the end:
   a rule the narrator has to repeat, one odd thing the narrator has noticed, one saying from the grandparent.
4. **Personal stakes (16–26 s)**: the narrator ("I/me"), a sibling, a friend or a parent, and an exception to the rule. Add a bully or another antagonist.
5. **"Then one day…" (26–36 s)**: something arrives that makes the rule cruel. The whole town cheers; only the narrator sees what is wrong; nobody listens.
6. **The clever act (36–48 s)**: the narrator does ONE clever physical thing that uses how the world works (not a speech). Shout words go here.
7. **Cost + twist (48–60 s)**: it works, then the cost shows. The twist turns line 1 over, using the three planted lines. End on the **next danger arriving**. No moral, no "and that's when I learned".

- New names, new places and a new cast every time. Never reuse an example.
- One new picture for almost every line or half line.
- Density: no filler words. Our TTS speaks ~3.5 words/s, so 60 s is ~200–220 words. If the audio runs long, cut words, not beats.
- Check before building: can a first-time viewer say what is at stake in one sentence before the twist? If not, rewrite.

Write every beat as something you can **show** with the parts below: an actor + animation + expression + prop in a location. The rule should be visible in 3D, for example hair color, a crown, a floating counter, a halo or a chalkboard text.

---

## 2. Story file anatomy (`stories/<slug>.py`)

```python
from shorts.scene import HALF, OFF, hold, kf, shot, face, close_up, medium, wide, cover, split_shots

TITLE = "HAIR COLOR DECIDES YOUR LIFE"
BEATS = [  # one beat ≈ one sentence; ids are referenced by SFX, MUSIC and scenes
    {"id": "b1", "text": "In this town, your hair color decides your whole life.", "pause": 0.08},
    {"id": "w1", "text": "GINGER!", "voice": "am_michael", "shout": True, "pause": 0.12},
]
MUSIC = {"file": "music/Numbers.mp4", "under_voice": 0.022, "gaps": 0.05,
         "dropouts": [("b10+0.3", "w3.end")]}
SFX = [("b1", "whoosh"), ("b2+0.15", "pop", {"f": 600}), ("w3", "reveal")]
CAST = {"hero": {"extends": "kid_boy", "hair": {"color": "ginger"}, "freckles": True}}

def scenes(T):          # T.B["b3"] = start frame of beat b3, T.E["b3"] = end frame, T.END, T.f("b3+0.5")
    S2 = T.B["b2"] - 1
    return [
        {"id": "hook", "location": "town_overview", "startFrame": 0, "endFrame": S2,
         "cameraShots": [shot(0, S2, [-10, 62, 74], [-2, 46, 56], [8, 0, -6], [6, 2, -8], 55)],
         "characters": {}},
        ...
    ]
```

**Time references** in `SFX` / `MUSIC.dropouts` / `T.f()`:
- `"b3"` = start of beat b3;
- `"b3.end"` = end of beat b3;
- `"b3+0.4"` / `"b3.end-0.2"` = offset in seconds.

**Scene dict**:

| Key | Meaning |
|---|---|
| `id` | Unique scene name. |
| `location` | One of the locations in section 4. |
| `startFrame`, `endFrame` | Scenes must be contiguous from frame 0 to `T.END`. |
| `cameraShots` | List of shots covering the whole scene, each 0.4–2.5 s (aim ~1 s). |
| `characters` | `{actorId: [keyframes]}`. |
| `variant` | House / home colour (optional). |
| `isNight` | Night lighting (optional). |
| `boardText` | Classroom chalkboard lines (optional). |
| `schoolName` | Name on the school sign (optional). |
| `skyColor` | Sky colour override (optional). |

Start a new scene at `T.B[beat] - 1`, so the cut lands just before the line about the new place.

---

## 3. Characters — constructor (`src/characters/look.ts`)

Every actor id used in a scene must be in `CAST`, or be a preset name. A cast entry is either a preset name (`"bully"`) or an override:

```python
"hero": {"extends": "kid_boy",                       # start from a preset (optional)
         "skin": "light",
         "hair": {"style": "messyFringe", "color": "ginger", "ombre": None},
         "top": {"style": "hoodie", "color": "green", "secondary": "white", "sleeves": "long"},
         "bottom": {"style": "jeans", "color": "denim", "legs": None},
         "shoes": {"style": "sneakers", "color": "white", "sole": "white"},
         "accessories": ["crown", {"type": "cap", "color": "navy"}],
         "facialHair": "mustache", "freckles": True, "blush": False,
         "scale": 1.0}                                # 0.55 baby, 0.75 small kid, 1.2 giant
```

| Part | Options |
|---|---|
| **Presets** | `kid_boy`, `kid_girl`, `little_brother`, `schoolboy`, `schoolgirl`, `nerd`, `bully`, `cool_kid`, `teen_girl`, `dad`, `real_mom`, `teacher_woman`, `teacher_man`, `principal`, `grandpa`, `grandma`, `classic_noob`, `noob`, `bacon`, `guest`, `teacher`, `builderman`, `mom` |
| **hair.style** | `bacon`, `messyFringe`, `sidePart`, `fluffySwept`, `slickBack`, `spikyAnime`, `curly`, `buzz`, `bob`, `wavyLong`, `ponytail`, `bun`, `pigtails`, `grandpa`, `none` |
| **hair.color** | `black`, `darkBrown`, `brown`, `lightBrown`, `blonde`, `goldenBlonde`, `platinum`, `ginger`, `auburn`, `gray`, `white`, `pink`, `blue`, `purple` (or hex). `ombre` = tip colour for long hair. |
| **skin** | `porcelain`, `fair`, `light`, `medium`, `tan`, `brown`, `dark`, `deep`, `classic` (yellow noob) |
| **top.style** (`secondary` = accent) | `tshirt` (secondary → chest logo), `hoodie` (inner tee), `pullover`, `plaid`, `polo`, `blouse`, `sweater` (stripe), `vest` (shirt + sleeves), `jacket` (stripes), `uniform` (blazer + crest, secondary = tie), `suit` (tie), `dress`, `tank` · `sleeves`: `long` / `short` / `none` |
| **bottom.style** | `pants`, `jeans`, `shorts`, `skirt` · `legs` = tights/socks colour |
| **shoes.style** | `sneakers`, `boots`, `formal` |
| **accessories** | `cap`, `backwardsCap`, `beanie`, `glasses`, `sunglasses`, `headphones`, `bow`, `crown` |
| **face** | `facialHair`: `mustache` / `beard` / `stubble`, `facialHairColor`, `freckles`, `blush` |
| **cloth colours** | `white`, `cream`, `lightGray`, `gray`, `charcoal`, `black`, `red`, `darkRed`, `maroon`, `pink`, `rose`, `orange`, `mustard`, `yellow`, `lime`, `green`, `darkGreen`, `olive`, `teal`, `cyan`, `sky`, `blue`, `royal`, `navy`, `purple`, `lavender`, `brown`, `tan`, `khaki`, `denim`, `darkDenim` (or hex) |

- **Who plays whom**: main roles use the Studio characters below. Any role with no Studio character (police officer,
  doctor, shopkeeper, grandpa, baby, bus driver, crowd) is an NPC built with the constructor: a preset
  (`dad`, `teacher_man`, `grandpa`, `principal`, `little_brother`, ...) plus overrides for the job (uniform colour,
  cap, beard, `scale`). Never leave a role out or give it to a mismatched Studio character because it is missing.
- **Studio characters** (real Roblox Shirt/Pants + face decals, `src/characters/robloxCast.ts`): `mc`, `narator`, `ellen`,
  `alya`, `mia`, `anby`, `miyabi`, `murid_girl`, `murid_teman`, `rb_dad`, `rb_teacher`, `rb_mom`, plus the roles
  `preman` (thug / bully adult), `siswa_nerd` (nerdy schoolboy), `grandpa_rb` (kakek), `grandma_rb` (nenek), `polisi`
  (police officer), `penjual_kantin` (canteen / shop seller), `principal_rb` (kepala sekolah), `fufu` (gothic girl, animated
  face), `mia_rezero` (white-haired girl in a white/purple dress, animated face). Pick these before building an NPC from the constructor. Use as a cast entry
  (`"hero": "mc"`) or extend (`{"extends": "mc", "scale": 0.8}`). Expressions swap face decals from `public/faces/`.
  With `public/models/<id>.obj` present they wear their real Studio hair, accessories and clothing meshes on the R6
  rig (head = default R6 head). Faces follow `expression`: smile = own face, laugh = happy, shocked = stunned,
  panic = panicked, angry = annoyed, cool = smug, deadpan = chill, sleeping = exhausted (`public/faces/*.png`).
  Per-character face overrides go in `robloxCast.ts` (`faces: {shocked: 'faces/horrified.png'}`), not in the story CAST.
  New Studio character export: `python scripts/bake_studio_colors.py public/models/<id>.mtl`, then add it to `robloxCast.ts`.
- **One look per hero** and keep it for the whole video. Every hero must be recognisable by hair colour and outfit.
- **Changing a look mid-story** (dyed hair, a crown, new clothes) means a second cast entry, e.g. `hero_mayor = {**HERO, "accessories": ["crown"]}`. Swap the two with the parking trick in section 6.
- **Check all parts visually** with the lineup render:
  ```powershell
  npx.cmd remotion render src/index.ts CharacterLineup out/lineup --sequence --image-format=png --gl=angle
  ```

---

## 4. Locations — one persistent town (`src/environments/`)

The stage of every location is the local origin. Put actors at x ∈ [-6, 6], z ∈ [-3, 5], y = 0. The camera stands on +Z and looks toward −Z (z ≈ 11–23). Default establishing cameras are in `LOCATION_INFO` (`src/environments/locations.ts`).

| `location` | What is there | Extra keys |
|---|---|---|
| `downtown` | **Big living city (default for "In this town/city" stories).** East sidewalk of a long avenue: 4 lanes of live traffic on the left (local x < -6, never put actors there), shops with awnings and 5-10 storey pastel blocks on the right (x > 6), the avenue + glass skyline recede behind the actors; people walk on the far sidewalk and stand around further down. Stage x ∈ [-5, 5], z ∈ [-30, 30] (clear curb). Best shots: `avenue()` (street level, past the actors down the street), `wide`, `track` along the sidewalk. | – |
| `plaza` | Festival square off the avenue: fountain at z ≈ -3.5 (radius 7), stage + "CITY FESTIVAL" banner at the back (z ≈ -33), stalls, trees, benches. For crowds (`crowd(..., center=(0, 0, -16))`). | – |
| `downtown_overview` | Drone shot straight down the avenue: building rows, traffic, skyline. Opening/ending, no actors: `aerial(a, b)`. | – |
| `town_overview` | Aerial view of the whole town for the hook. Camera ≈ `[-10, 62, 74]` → `[8, 0, -6]`, fov 55. No actors. | – |
| `street` | Main St sidewalk in front of the blue house; road toward the camera, crossroads to the right. Clear zone for actors: x ∈ [-10, 2], z ≈ 0.5. There is a hydrant at x ≈ -5.5 and a traffic light at x ≳ 4, so keep actors and cameras away from them. | – |
| `crossroads` | Crosswalk at Main × Maple, school on the right | – |
| `school_exterior` | Schoolyard before the entrance (sign, clock, columns, flagpole, bike rack, bus); the steps are far back (z ≈ -13) | `schoolName` |
| `house` | Front yard of a hero house; front wall at z ≈ -4. One-storey `yellow` / `green` have a porch: actors stand at z ≈ -2.6 between the columns (x = ±2, ±5, z ≈ -1.1). | `variant`: `blue` (2 floors), `yellow` (porch), `red` (brick), `white` (modern + garage), `green` (porch + garage) |
| `sea_cliff` | Hero house perched on an uncharted cliff overlooking ocean waves (+X and +Z shear off at x ≈ 4.6, z ≈ 4.8). Safe stage x ∈ [-16, 4], z ∈ [-4, 4.2]. | `variant` |
| `empty_town` | Barren Maple Lane street after every house vanished — bare dirt lots, faint chalk outlines, empty sidewalks, lonely lamps. Stage x ∈ [-10, 10], z ∈ [-3, 5]. | – |
| `shop` | Sidewalk in front of RoMart (awning, vending machine) | – |
| `playground` | Town park: slide tower, swings, sandbox, seesaw | – |
| `classroom` | Chalkboard (back), teacher desk at x -8..-3, z -5.6..-3.2. Student desks at x ±5.5, ±9.5 / z 0.5, 4.5. Free aisle x ∈ [-3, 3]. | `boardText` (≤ 4 lines) |
| `hallway` | Lockers on the back wall, ROOM 101 door, banner, trophy case | – |
| `living_room` | Sofa against the back wall, TV on the left wall, coffee table at z ≈ -1.4 | `variant` |
| `kitchen` | Counters, sink and stove on the back wall, fridge back-left, dining table at x ≈ 8 | `variant` |
| `bedroom` | Bed back-left (mattress top y ≈ 2.1 at x ≈ -7, z ≈ -4.4), gaming desk back-right, wardrobe | `variant` |

- A family keeps **one `variant`** for its `house`, `living_room`, `kitchen` and `bedroom`.
- `isNight: True` works everywhere: windows glow, lamps light up.
- **See every location** with the gallery render:
  ```powershell
  npx.cmd remotion render src/index.ts LocationGallery out/locations --sequence --image-format=png --gl=angle
  ```
- **World versions** — set `ENV_VERSION = "v1" | "v2" | "v3"` at the top of the story file (or `envVersion` per scene):
  - `v1` classic town, `v2` Modern Metro remap.
  - `v3` **Bayview seaside town** (`environments/v3/TownMapV3.tsx`): turquoise sea, beach + boardwalk, pier with a turning
    Ferris wheel (visible behind `playground`), striped lighthouse, windmill on rolling hills (behind every north-facing
    shot), palms, fountain plaza, gradient sky dome, drifting clouds, gulls, sailing boats, golden low sun.
    Same location ids and the same stage frame, so any story switches by changing `ENV_VERSION`. Interiors reuse v2.
    `playground` and south-side houses (`red`, `green`) face the sea. Gallery:
    `npx.cmd remotion render src/index.ts LocationGalleryV3 out/preview/locations-v3 --sequence --image-format=png --gl=angle`
  - `v4` **Maple Lane** (`environments/v4/TownMapV4.tsx`): suburban street mixing the bright v1 houses with the user's
    Roblox Studio buildings (`public/models/*.obj`: House, House2, House3, PizzaShop), stud grass, hills, fences, flowers.
    Covers `town_overview`, `street`, `crossroads`, `shop` (Hot Pizza) and `house` (`blue`/`yellow` north side,
    `red`/`white`/`green` south side: the v1 house of that colour).
    `school_exterior` and `playground` fall back to Bayview, interiors to v2. Gallery: `LocationGalleryV4`.
    New Studio export: drop the .obj/.mtl/pngs in `public/models/`, check its front with the `StudioModelsCheck`
    composition, then add it to `FRONT`/`DEPTH` and a row in `TownMapV4.tsx`.
- **Missing animations** — for every movement a beat needs, look in this order:
  (1) the Roblox Studio library `rb_*` (section 6, "Roblox Studio clips": real Studio animations, use these first),
  (2) the procedural `anim` list (section 5), (3) a blocky `b_*` action (5c).
  Only if NONE of them has it (swim, climb, push, throw, kick...), CREATE it before writing the scenes; never fake it
  with a wrong anim or cut the beat:
  1. add the name to `AnimationMode` in `src/types/schema.ts`;
  2. add an `else if (anim === '<name>')` branch in `computePose()` in `src/components/R6Character.tsx`, setting the
     `Pose` fields (torsoOffsetY = body height, 3.0 standing / ~1.9 sitting; `torsoRot*`, `neckRot*`, `rShoulder*`,
     `lShoulder*`, `rHip*`, `lHip*` in radians); loops use `Math.sin(t * speed)`; call `plant()` after tilting the torso;
  3. style = default Roblox R6 (`references/*.mp4`): straight limbs, clear readable silhouette, snappy timing,
     anticipation before big actions. For principles read the Roblox vault notes
     `F:/.AI/LihFolk Vault V1/08 Animation/` (start with `Animation Start Here.md`, `Keyframes, Easing and Interpolation.md`,
     `The Default Animate Script.md`);
  4. add it to `ANIMS` in `src/AnimLineup.tsx` and check it with
     `npx.cmd remotion still src/index.ts AnimLineup out/preview/anims.png --frame=12 --gl=angle` (or in
     `stories/_anim_test.py` with `--stills`): no detached or clipping limbs, feet on the floor; run
     `npx.cmd tsc --noEmit`, and add the name to the `anim` table in section 5.
  The Blender `roblox-animation` skill makes Roblox KeyframeSequences for Studio; it does not drive this procedural
  rig, so use it only if the user asks for a Studio animation.
- **Prop style guide** (read before building ANY prop, building, vehicle, animal or set piece). A prop the AI writes
  blind as plain boxes looks cheap next to the Studio characters; build it like this instead:
  1. **Source first, code last.** In order: a Studio model the user exported (`public/models/*.obj` +
     `StudioModel`, like the v4 houses) -> a custom Blender model via `.claude/skills/` (`blender-skills`) -> an
     existing kit piece (`WorldProp` kinds, `b_*` blocky objects, the props in `R6Character`,
     `environments/town/props.tsx`) -> building simple geometry from code.
     Untuk benda rumit (hewan, kendaraan, sayap, makanan, furnitur melengkung, prop utama cerita) yang tidak ada di
     kit, buat di Blender dengan `blender-skills`:
     - a) `blender-director` -> `prop-artist` / `vehicle-artist` / `creature-artist` + `lowpoly-style` (gaya Roblox:
       bentuk blok membulat, bevel kecil, 300-3000 tris, 2-3 warna kalem + 1 aksen, tanpa tekstur foto realistis).
     - b) Skala: 1 unit Blender = 1 stud Roblox. Karakter R6 +/-5,4 stud tinggi; benda di tangan 0,4-1,2; pintu +/-7;
       mobil +/-5x11. Pivot di tengah bawah (menyentuh lantai), depan menghadap +Z.
     - c) Cek di Blender dari depan, 3/4, dan samping (screenshot), perbaiki minimal sekali.
     - d) Export: File -> Export -> Wavefront (.obj) dengan material (.mtl) dan tekstur png, ke
       `public/models/<nama>.obj`. Forward = `-Z`, Up = `Y`. Apply transform dulu.
     - e) Pakai di scene lewat komponen `StudioModel` (`src/environments/v4/StudioModel.tsx`), sama seperti bangunan v4.
     - f) Wajib lolos `PropCheck` sebelum dipakai di scene (langkah 6 "Check it alone").
     Benda sederhana (kotak, papan, tanda, meja polos) tetap dibuat dari kit kode, jangan Blender, karena lebih cepat.
  2. **Scale to the R6 actor.** An actor is ~5.4 studs tall, head ~1.2 wide, a hand-held object 0.4-1.2 studs, a door
     ~7 studs tall, a storey ~8-9 studs, a car ~5 tall x 11 long. Measure against `mc` in PropCheck (step 6).
  3. **Shape: chunky Roblox, never raw boxes.** Use `RoundedBox` (drei, radius 0.06-0.15) or the kit's bevelled
     pieces for anything the camera gets close to; `Box` only for flat trim and far background. Build every object as
     3 levels: (a) the big silhouette (2-4 parts), (b) secondary forms that break the outline (lids, rims, handles,
     legs, roof overhang, window frames, a base/plinth), (c) small details (screws, labels, stripes, buttons, knots,
     a logo panel). A prop with only level (a) is unfinished.
  4. **Depth, all sides.** Buildings and facades are real volumes (at least 8-10 studs deep, with side walls, a roof
     edge and a back), not a 3-stud slab: cameras orbit, track and look from the side. Objects look finished from
     front, 3/4 and side.
  4b. **Ready-made CC0 models (Kenney kit, `public/models/kenney/*.glb`)**: `banner-green`, `banner-red`, `barrels`,
     `canoe`, `cart`, `el_railway`, `flower_purpleA`, `flower_redA`, `flower_yellowA`, `grass`, `grass_large`, `horse`,
     `lantern`, `lily_large`, `molasses_tank`, `stall-bench`, `stall-green`, `stall-red`, `truck_1919`, `windmill`.
     Use them with `StudioModel name="kenney/<name>"` (they are ~1/2.5 Roblox size: start at `scale={2.5}` and check in
     PropCheck `{"model": "kenney/<name>", "scale": 2.5}`). Prefer them over building a cart / stall / horse / truck
     from code. More free Kenney packs (kenney.nl, CC0) can be dropped in the same folder.
  5. **Colour and surface.** 2-3 main colours + 1 accent from the scene's palette, slightly desaturated (references sit
     around saturation 0.37); no pure #FF0000 / #0000FF / #FFFFFF / #000000. Give big surfaces a kit texture
     (`studTex` grass/plastic, `plankTex` wood, `brickTex`, `sidingTex`, `stripeTex` awnings, `canvasTex` for
     labels/screens) instead of one flat colour. The kit textures are hand-painted HD (512 px, per-tile colour
     jitter, light/dark edges, weathering): `brickTex`, `sidingTex`, `shingleTex` (roof tiles), `plankTex` (wood with
     grain + nails), `tileTex`, `studTex`, plus `asphaltTex` (roads), `pavingTex` (sidewalks, plazas), `grassTex`
     (painted lawn). `src/environments/paint.ts` has more painted textures (cobble, stone, water, roof, facade with
     windows) from the cartoon pipeline. A big surface without one of these looks unfinished. `roughness` 0.5-0.85 (plastic ~0.5, wood ~0.8), `metalness` only for
     metal (0.4-0.7). Glowing parts (screens, lamps, windows at night) use `emissive` + `emissiveIntensity` 0.3-1.2.
     Text on props: `textTex`, short, Indonesian or English to match the video, readable at phone size.
  6. **Check it alone before using it** (mandatory for every new or changed prop):
     write it to `out/propcheck/<name>.json` and render (keep `out/` tidy: prop specs in `out/propcheck/`, build/render logs in `out/logs/`)
     `npx.cmd remotion still src/index.ts PropCheck out/preview/prop-<name>.png --props=out/propcheck/<name>.json --gl=angle`
     (`{"kind": "<stage prop kind>", "label": "..."}`, `{"held": "<prop id>", "anim": "hold_up"}`,
     `{"blocky": "b_<object>"}` or `{"model": "<public/models name>"}`). It shows front / 3-4 / side next to `mc` for scale. Look at it full size and fix:
     wrong scale, parts floating or sunk, see-through gaps, one flat colour, speckled/flickering faces (two faces on
     one plane: move one >= 0.05 forward), a paper-thin side. Iterate at least once; only then put it in a scene.
- **Missing assets** — if a beat needs an object, prop, building or set piece that doesn't exist, BUILD it; never drop
  or rewrite the beat to avoid it:
  - hand-held / worn prop: add a `PropId` in `src/types/schema.ts` and a `prop === '...'` block in
    `src/components/R6Character.tsx` (right-hand props sit around `[0, -1.5, 0.5]` in the right-arm group);
  - scene object or building: a component in `environments/town/props.tsx` / `buildings.tsx` (or `v4/`) from the kit
    primitives (`Box`, `Cyl`, `Ball`, `Panel`, `studTex`, `canvasTex`), placed in the town map or set;
  - Roblox-style: chunky blocks, flat bright colours, studs; check it in `--stills` before rendering.
  - Inside a prop, every decorative layer (frame, glass, sign, trim) must sit at least 0.05 studs in front of the
    surface behind it: two faces on exactly the same plane flicker as fine speckle dots (z-fighting). Check
    `box centre + half depth` of each layer, not just the centre.
  - Never put a building-sized prop where the location already has a building (two overlapping walls flicker as
    speckled noise = z-fighting). In v4 a scene with a `bakery_front` / `swap_house` prop automatically removes the
    building on that plot; a NEW facade kind must be added to that list in `RobloxShortComposition.tsx` (`bare=`).
- **New buildings and props** go in `environments/town/buildings.tsx` / `props.tsx` and are placed in `TownMap.tsx`. Reusable helpers are in `environments/kit.tsx`.
- **Senja world (`ENV_VERSION = "senja"`, the default style for new stories)**: 17 locations in `src/environments/senja/`
  (`street`, `crossroads`, `school_exterior`, `house`, `shop`, `playground`, `town_overview`, `sea_cliff`, `empty_town`,
  `downtown`, `plaza`, `downtown_overview`, `classroom`, `hallway`, `living_room`, `kitchen`, `bedroom`) with live
  traffic, clouds, windmill, water, and `mood` day / sunset / night (lamps, windows, signs light up). Same location ids
  and stage rules as the other worlds (actors around (0,0,0), camera on +Z). `house` is the teal hero house. The older
  worlds stay available (`ENV_VERSION = "v4"`); a backup of them is in `F:/.AI/ShortRoblox/WorldBackup_2026-11-19/`.
  New locations for the Senja style are built with its kit (`senja/kit.ts`: `addBox`, `addCyl`, `addGableRoof`,
  `addHipRoof`, `addWindow`, `addDoor`, `addLanternPost`, `addOakTree`, `addCypressTree`, `addPalmTree`, `addBench`,
  `addCafeTable`, `addCar`, `addSchoolBus`, `addRowboat`; textures from `senja/textures.ts`: `grassStud`, `asphalt`,
  `limestone`, `brick`, `planks`, `water`, `stucco(hex)`, `roofTile(hex)`, `awningStripe(a, b)`, `signText`,
  `tileChecker`, `boardText`, `windowSky`), as a `build<Name>(): BuiltProceduralMap` registered in `senja/index.ts`
  (`BACKUP_LOCATIONS` + `loadBackupLocation`) plus the location id in `locations.ts`. Put an `addR6Character` scale
  reference where the actors stand: the engine uses it as the stage and hides it.
- **Missing scenes & environments guide (Senja animated style, R6 scale & anti-collapse)** — whenever a Short requires a location/environment that does not exist yet (or edits one):
  1. **Senja Cartoon Look & 3-Level Detail**:
     - Keep a clear 3-read silhouette and warm, slightly desaturated Senja palette (sage grass `#6BB36B`, limestone `#E6DEC8`, charcoal asphalt `#3A404D`, warm stucco/wood, terracotta `#C95D48`, coastal teal `#2E7D87`, ochre `#E9BE6B`, amber-gold `#F5A623` accent; avoid pure `#FF0000`/`#0000FF`/`#FFFFFF`/`#000000`).
     - Texture every large surface (`studTex`, `plankTex`, `brickTex`, `stucco`, `roofTile`, `awningStripe`, `limestone`, `asphalt`, `boardText`/`signText`) instead of flat single-colour blocks.
     - Build in 3 detail tiers: (a) main structural shell + floor/terrace pad; (b) architectural trims (plinth, baseboard `0..0.70`, wainscot `0.70..3.80`, cornice, window sills/mullions/shutters, awnings, fences); (c) hero props, readable Indonesian/English signage, and emissive fixtures.
     - Support `day`, `sunset`, and `night` (`isNight` / `mood`) everywhere: warm interior point fill (non-shadow-casting shell walls so sunlight reaches props), glowing windows/lanterns/screens/neon signs at night.
  2. **Mandatory Ambient Animation ("Living Set" Rule)**:
     - Never ship a dead/static new scene. Wire **1–3 smooth loop/phase animations** driven by frame time: `ctx.animators.push((_, t) => ...)` where everything is a pure function of `t` (seconds; Remotion renders frames in any order, so never accumulate `dt`: `x = base + speed * t`, wrapped) behind the actors:
       - *Town / Exteriors*: rotating clock hands, turning windmill/turbine sails, scrolling water UV offset, animated fountain plume/torus spray, bobbing boats, gliding background cars/buses and drifting sky clouds.
       - *Coastal / Nature*: scrolling sea UVs, sinusoidal surf waves (`Math.sin(t * 2.0 + phase)`), rotating lighthouse beacon, swaying flags/foliage.
       - *Interiors / Shops / Rooms*: ticking wall clock hands or spinning ceiling fan, softly pulsing TV/monitor/arcade/vending glow, rising steam puffs over stoves/kettles/coffee cups, or gentle pendant sway.
       - *Night / Horror / Abandoned*: subtle streetlamp or neon sign flicker (`Math.sin(t * 7.5) > -0.65`) and drifting dust/fireflies.
  3. **Strict R6 Scale Table (1 unit = 1 stud, measured against a 5 × 4 R6 character)**:
     | Element | Target Scale / Placement |
     |---|---|
     | Ground / Floor | `y = 0`; every prop's bottom sits cleanly on `y = 0` or its supporting surface (`minY = supportMaxY`), never sunk or floating |
     | R6 Reference Actor | `5.0` H × `4.0` shoulder width standing on stage `(0, 0, 0)`, facing `+Z` camera |
     | Clear Actor Stage | `x ∈ [-6, 6]`, `z ∈ [-3, 5]` completely clear of furniture/tables/props (camera at `+Z` looking `-Z`) |
     | Doorways | `7–8` H × `4` W (default `4.0 × 7.4`), handle at `y ≈ 3.4` |
     | Tables / Desks / Counters | `2.5–3.0` H (default `2.6–2.7` tabletop top, kitchen island/counter `2.70`) |
     | Chairs / Benches / Sofas / Bed | Seat/mattress top **`2.0`** H |
     | Floor-to-Floor / Room Height | `10–12` studs per storey (`1F = 10.0, 2F = 9.5`), single-room interior ceiling `12.0–12.5` |
     | Windows | Lower window glass/frame bottom (sill) at **`>= 3.0`** above that floor |
     | Streetlamps | `9–12` H (default `10.0` pole height) |
     | Vehicles / Buses | Cars `9.0` L × `4.5` W × `3.5` H; school buses `~13` L × `4.6` W |
     | Trees | `8–14` studs tall |
  4. **Anti-Collapse & Anti-Z-Fighting Rules**:
     - Separate parallel decorative layers (posters, blackboards, signage, window glass, split mullions, 2-layer rugs, quilt/runner bedding) by at least **`0.05` studs** (`center + halfDepth` vs surface behind it).
     - Stack vertical parts sequentially (`next.minY = prev.maxY` on plinths, walls, cornices, table legs/tops, chair legs/seats/backs, lamp posts, bed frames/mattresses).
     - Trim adjoining perimeters at corners (baseboards, wainscots, crown mouldings, yard fences) and split counters around stoves/sinks so solid volumes never intersect.
     - On gable buildings, recess gable triangle ends by `0.06` inside `±w/2`, align sloped roof slabs strictly via outward slope normal `(0, cosA, side*sinA)` above a flush cornice (`depth = d`), and place exterior porches/balconies cleanly above `7.4` door lintels without hitting flanking window shutters.
  5. **Mandatory 2-Round AABB + Visual Check**:
     - List every solid with position, size, and rotation; compute bounding boxes to eliminate overlaps, floating/sunk solids, stage encroachments, coplanar faces, and wrong scales.
     - Render or inspect **default (`main`), `wide`, and close-up (`detail` / 3/4)** views with `mc` / R6 character standing at `(0,0,0)` (edit `LOCS` / `ENV_VERSION` in `stories/_env_test.py`, then `python scripts/make_short.py stories/_env_test.py --stills --force`: default, wide 3/4 and close camera per location with `mc` on the stage), visually read every image, fix any defects, and repeat at least **2 rounds** before using the scene in a Short.

---

## 5. Animation, expression, prop, SFX catalogs

| Kind | Values |
|---|---|
| `anim` | `idle`, `walk`, `sprint`, `jump`, `wave`, `point`, `dance`, `celebrate`, `panting`, `knocked` (lying down), `sleep`, `sit` (on the floor; raise y by the seat height for a chair/bench), `kneel`, `cry` (hands over eyes, sobbing), `facepalm`, `punch` (jab loop), `hug` (arms around someone ~1.5 studs ahead), `shrug`, `think` (hand on chin), `clap`, `cower` (scared, shielding face), `talk` (explaining gestures), `stomp` (tantrum), `pray`, `shear` (leaning forward snipping wool), `gaze_up` (tilting head skyward), `zap` (electric shock tremor), `carry_walk` (walking/holding crate in both hands), `read_map` (both hands holding open map, head scanning), `peek_edge` (leaning forward peering over a drop-off), `check_watch` (bending right wrist to check watch/time), `reach_grab` (leaning/lunging forward grabbing something), `hold_up` (holding prize/item triumphantly near head height), `sip_tea` (seated sipping tea from right-hand teacup), `cling` (both hands gripping overhead bar/pole nervously), `float_up` (weightless flailing upward). See them all: `npx.cmd remotion still src/index.ts AnimLineup out/preview/anims.png --frame=12 --gl=angle` |
| `expression` | `smile`, `laugh`, `shocked`, `panic`, `angry`, `cool`, `deadpan`, `sleeping` |
| `prop` (in hand / on body) | `none`, `backpack`, `bloxy_cola`, `pointer`, `pan`, `clipboard` (also "rule book"), `hammer`, `wood_plank`, `binoculars`, `shears`, `cloud_pillow`, `milk_crate`, `town_map`, `bread_loaf`, `bakery_bag`, `teacup`, `wrench`, `mouth_tape`, `halo_gold`, `halo_red`, `creepy_shadow` |
| rule counters (floating badge) | `counter_high` (912,450), `counter_mid` (42,810), `counter_bully` (614,200), `counter_3`, `counter_2`, `counter_1`, `counter_0`, `bat_100` (100% FULL CHARGE), `bat_96` (96% BATTERY), `bat_50` (48% BATTERY), `bat_10` (10% LOW BATTERY!), `bat_3` (3% DRAINING!), `bat_1` (1% CRITICAL!), `bat_0` (0% FROZEN) |
| **SFX presets** `(time, name, {opts})` | `whoosh` (transition, `dur`), `swish` (broom / brush / wave), `pop` (list item / comedic, `f` pitch), `pop_down` (thrown away), `bubbles` (washing, magic), `laugh` (crowd laughs), `sparkle` (magic / rich / shiny), `ding_dong` (school bell / doorbell), `bell_low` (ominous line), `sad` (lonely / failure), `thud` (drop / door / fall), `impact` (shout word / hit), `riser` (tension, `dur`), `reveal` (payoff chord), `twist` (dark final twist). Every preset takes `vol`. |

- **Animated girl faces** (`ellen`, `alya`, `mia`, `anby`, `miyabi`): their Studio export keeps the real face parts (WhiteEye, Top/Down EyeLid + lashes, pupils, brows; Motor6Ds in Studio) and `src/characters/StudioFace.tsx` moves them every frame: blink every 2.6-4.6 s (own timing per actor), lids/brows per `expression`, and the eyes look at the actor most in front of her (follows them as they move). Pick who she looks at with `kf(..., look="hero")` (sideways glance at someone beside her, staring at the one who walks past); `look="none"` = idle eye darts. The head's Mouth decal plate shows the Studio mouth decal of the expression (`public/mouths/`, from `Workspace.UntukUpload.Mouth`): smile=softsmile, laugh=grin, shocked=gasp, panic=yell, angry=cemberut, cool=catsmile, deadpan=unsure, sleeping=softsmile. A change of expression is the acting: switch it on the word, 0-3 frames early. Any Studio character exported with these parts (a `Whiteeye` group in the .obj) plus `faceRig: true` in `robloxCast.ts` gets the same face. Check: `npx.cmd remotion still src/index.ts FaceCheck out/preview/faces.png --gl=angle --props='{"id":"alya"}'` (frames 80-86 show a blink).
- **SFX density**: about one accent per beat, placed on the word it illustrates.
- **Before the reveal**: a `riser` into the shouts, `impact` on each shout word, `reveal` on the last one.
- **Ending**: `twist` on the final line.

**Music options**: `file` (relative to `public/`), `start` (skip seconds of the track), `under_voice` (≈ 0.02), `gaps` (≈ 0.05), `dropouts` [(from, to), …], `fade_out`.

---

## 5a. Directing style (viral Roblox-story look) — READ BEFORE WRITING SCENES

Full example: `stories/growing_backpack.py`. The difference between a stiff video and a viral one is directing:

1. **Show every phrase literally.** For each caption chunk ask "what would the viewer SEE?" and give it a shot:
   "my backpack gets bigger" -> the pack swells on screen (`prop_scale`); "my shoes vanished" -> `tilt` down to the
   feet and the shoes go; "a sign said..." -> the board/sign; "the whole school" -> a `crowd`. Build what is missing.
2. **Cut on the words.** `T.word("b4", "brick")` gives the frame where that word is spoken; `T.chunks("b4")` lists
   the chunks. Key lines get a new shot every 1-3 words (0.4-1.2 s); calmer lines 1.2-2 s.
3. **Show bodies and places, not just heads** (checked by the build, `FRAMING` lines). The viewer must see WHO is
   WHERE doing WHAT. Per video: close-ups (`ecu`, `close_up`) <= 25 % and never 3 in a row; full-body/wide
   (`wide`, `avenue`, `profile`, `establish`, `aerial`) >= 35 %, so the living town stays in the picture (actors
   fill ~1/3-1/2 of the frame height, the street and buildings fill the rest; close-ups only for the reaction that
   matters); the rest medium (`push_in`, `ots`, `medium`, `track`,
   `low_angle`). `push_in` is the default for a line about a person (it ends waist-up); `ots` for two people
   talking; `track` for walking; `tilt` for "look down/up"; `ecu` ONLY for the 1 reaction / punchline that matters
   in that beat. The build prints `Shot mix: close x%, medium y%, wide z%`. Keep `orbit`/`crane` for 1-2 hero moments.
   Head badges (counters, battery %, halos) only read in medium or wider shots: never put them in an `ecu`.
4. **Change the face every shot.** New keyframe `expression` on the cut word (deadpan -> shocked -> smile). Every
   actor on screen is acting (talk, think, facepalm, clap, cower...), never a row of idle statues.
5. **Things change on screen.** Props grow/shrink (`kf(..., prop_scale=2.5)`), people fall, crowds react together
   (`crowd(..., switch=(frame, "point", "laugh"))`), effects land on the word (section 5b).
6. **Framing checks.** At `sit`/`kneel`/`cower` the head is lower: pass `scale=0.7-0.85` to `ecu`/`push_in`. Big
   props near the lens hide everything: keep 5+ studs from a swollen backpack.

## 5b. VFX, crowds and film look

Effects make a moment readable; they are not decoration. Choose them from what the beat MEANS for this story
(comedy, horror, wholesome and drama Shorts need different amounts), not from any reference video. Typical density:
0-1 effect per beat, a stronger one on the hook and the climax, and none on quiet, sad or serious lines unless the
emotion itself is the point (tears on a sad line are fine; confetti is not).

Add effects per scene with `"vfx": [fx(type, a, b, actor="hero" | at=[x, y, z], color=, count=, scale=, dir=)]`.

| type | Means / use it when | Avoid |
|---|---|---|
| `zzz` | someone is asleep or bored to sleep | awake characters |
| `sweat` | nervous, caught, awkward, lying | calm scenes |
| `anger` | annoyed / furious (pulsing vein over the head) | playful teasing |
| `question` / `exclaim` | confusion / sudden realisation, a surprise reveal | more than one per scene |
| `tears` | crying, heartbreak, tears of joy (pair with `cry` anim or a sad face) | jokes |
| `hearts` | love, crush, adoring a pet or baby | non-romantic tension |
| `sparkle` / `glow` | magic, money, "new and shiny", a gift, a reveal, a power | everyday objects |
| `shockwave` | a shout that lands, a power awakening, a big announcement | quiet lines |
| `impact` | a hit, slam, collision, something landing hard | soft touches |
| `dust` | landing, a fall, running off, stomping | indoors on carpet |
| `smoke` | fire, explosion aftermath, burnt food, rage "steam" | wholesome moments |
| `confetti` | celebration, winning, party, birthday | sad endings |
| `paper` / `money` | wind-blown papers, homework storm / money raining, rich, robbery | — |
| `speed_lines` (2D) | shock, intense focus, a dramatic zoom on a face, a dash | more than ~2 times per video |
| `flash` (2D) | a camera flash, lightning, a hard impact or reveal frame (keep 4-8 frames) | slow scenes |

- Head effects follow the actor; at a squat/sit/kneel/cower the head is lower, so frame with a medium shot.
- **Crowds**: `crowd(a, b, center=(0, 0, -6), rows=3, cols=5, anim=, expr=, switch=(frame, anim, expr))` returns
  extras (ids like `schoolboy#3`, no CAST entry needed) for assemblies, audiences, busy streets; merge them into a
  scene's `"characters"` with `**crowd(...)`. Keep extras behind or beside the main actors, gap >= 4.6.
- **Ink outlines** (on by default): every world object gets a black ink outline (depth + crease edges, thinner with
  distance), characters, sky and effect sprites are excluded (`userData.noink` / NOINK layer). Turn off per story with
  `LOOK = {"ink": False, ...}` only if a scene must look photographic. Anything new that should NOT be outlined
  (a glow card, a soft sprite) gets `userData={{ noink: true }}` on its group.
- **Film look** (story level): `LOOK = {"dof": 1, "bloom": 0.45, "grade": "neutral" | "cool" | "warm" | "none",
  "motionBlur": 0}`. Depth of field focuses on the camera target, so the background softens behind the subject.
  Use `cool` for night / horror / sad, `warm` for wholesome / sunset. `motionBlur` 4-6 for action-heavy videos only
  (renders 4-6x slower). Defaults apply when LOOK is left out.
- **Punchy cutting**: shots may be 0.4-2.5 s, average <= 1.4 s. Use `ecu(a, b, pos, toward=)` (extreme close-up, 0.4-1.2 s) for
  reactions and punchlines and `follow(a, b, p0, p1)` to ride along with a thrown/falling object. Cut on the word.

## 5c. Blocky kit (ported from the blocky-shorts skill) — sets, actions, props, pop-in graphics

Extra parts from `src/blocky/`, added on top of everything above. Characters stay the R6 cast. Mix freely with the
v4 town in one story (one scene per location). Test stories: `stories/_blocky_test.py`, `_blocky_anim_test.py`,
`_blocky_prop_test.py`.

**Sets** (`"location": "b_<set>"`, own sky, sun, fog and bloom): `b_plaza` (fountain square, island), `b_street`
(houses, cars, traffic light), `b_living_room`, `b_bedroom`, `b_classroom`, `b_office`, `b_farm` (red barn, hay, fence),
`b_clinic` (dentist chair), `b_studio` (plain colour backdrop). Per scene:
`"mood": "day" | "sunset" | "night"` (night lights lamps, windows and screens; `isNight` also works) and
`"setOpts"`: `{"stage": True}` (plaza: stage + lectern for speeches), `{"board": "MATH
7 x 8 = ?"}` (classroom
blackboard; `boardText` also works), `{"wall", "trim", "sofa", "blanket"}` colours (rooms), `{"color"}` (studio).
Front = +Z, scale already matched to R6. Key spots (x, y, z):

| Set | Spots |
|---|---|
| b_plaza | center (0, 0, 10), left (-7.5, 0, 11.3), right (7.5, 0, 11.3), fountain (0, 0, 6.8), bench seat (11.3, 1.2, 0) faces -X, podium (0, 0.75, 9) with stage, crowd area z 16-22 |
| b_street | sidewalk (0, 0.38, 7.8), road (0, 0, 0), house door (-8.1, 0.38, -7.5), crosswalk (16.3, 0, 0) |
| b_living_room | sofa seat (-6.5, 1.8, -0.6) faces +X, center (1.9, 0, 1.9), tv (6.9, 0, 1.9), window (-2.5, 0, -5.6) |
| b_bedroom | bed top (-3.1, 2.0, -3.75), center (1.9, 0, 1.9), window (5, 0, -5.6), door (6.3, 0, 5.6) |
| b_classroom | desks x -5.25 / 0 / 5.25 at z -0.5 and -6.2, seat y 1.73 (`sit`); teacher (0, 0, 9) faces -Z; board on the +Z wall: keep cameras at z < 12 |
| b_office | desks x -5.6 / 0 / 5.6 at z -2.1 and 3.5, seat y 1.8, face -Z; center (0, 0, 6.9); city window z -9.9 |
| b_farm | center (0, 0, 7.5), field (-3.8, 0, 6.3), barn door (0, 0, -11), fence (8.8, 0, 4.3) |
| b_clinic | dentist chair (-0.75, 1.94, -1.9) faces +X (`sit`), doctor (-0.75, 0, -5), center (2.5, 0, 2.5) |
| b_studio | center (0, 0, 5); empty colour stage for hooks, punchlines and title moments |

Rooms are ~22 x 17 studs, ceiling y 8.75: keep interior cameras below y 8.

**Actions** (`anim: "b_<name>"`, on any R6 actor; one-shot ones play over the keyframe run until the next anim):
`b_clap b_wave b_point b_cheer b_jump b_dance b_bow b_slam b_facepalm b_shrug b_think b_yawn b_stretch b_tremble b_shake
b_scared b_cry b_laugh b_nod b_headshake b_look b_talk b_hold b_show b_fall b_faint b_spin b_panic b_salute b_flex b_type
b_eat b_sneak b_kneel b_hug b_sleepstand b_sneeze b_inhale`. One-shots (play once over their run): `b_jump b_bow b_slam b_yawn
b_stretch b_shrug b_fall b_faint b_spin b_sneeze b_inhale`. A one-shot's run runs from its first key to the next key with
another anim: give it 0.6-1.5 s. `b_yawn b_sneeze b_fall b_faint b_inhale b_sleepstand` also set the face. All b_* actions
stand: for a seated actor use `sit`.

**Hand props** (`prop="b_<name>"` on a keyframe, right hand, grows with `prop_scale`): `b_phone b_book b_paper b_cup
b_pizza b_trophy b_money b_gavel b_mic b_balloon b_sword b_pepper b_bulb`. Pair them with an arm pose: `b_show` (both
hands out), `b_hold`, `b_talk` (mic), `b_slam` (gavel), `b_cheer` (trophy).

**Scene objects and animals** (scene `"props": [{"kind": "b_<name>", "position": [...], "rotationY", "scale",
"toPosition"/"moveStartFrame"/"moveEndFrame" to move, "label" = text, "color"}]`): `b_dog b_cat b_chicken b_rooster`
(animated), `b_car` (wheels spin), `b_sign` (post sign, label "NO
CLAPPING"), `b_cake b_alarm b_laptop b_tv b_table
b_chair b_podium b_bed b_box b_ball b_tree b_rock`, and every hand prop at world size.

**Pop-in graphics** (scene `"overlays": [{"type", "startFrame", "endFrame"?, "text", "icon", "color", "bg", "x", "y",
"size"}]`, x/y = 0..1 of the frame, drawn above the 3D but under the captions):

| type | Use |
|---|---|
| `sign` | Rule/ban card that pops in at the top with a crossed-out icon (`icon`: clap, yawn, sneeze, phone, ...; `'none'`). Stays to the scene end. |
| `stamp` | Rubber-stamp verdict slammed onto the frame: "BANNED!", "DENIED!", "APPROVED". Stays to the scene end. |
| `title` | Full-frame card ("3 YEARS LATER", chapter titles). `banner` = yellow strip at the top instead. |
| `icon` | Floating icon at x/y: exclaim, question, interrobang, zzz, anger, heart, sweat, dots, note, dollar, star, skull, check, cross, fire, bulb (idea), clap, clock, phone, stop, yawn, sneeze, laugh. |
| `bubble` | Speech bubble at x/y with `text` (a character's own words, not narration). |
| `sparkles` / `glint` / `burst` | Short sparkle cluster / single glint (ending "ding" on a smug face) / comic impact burst at x/y. |
| `flash` | White (or `color`) flash on a cut or a rule firing. |

Same rule as VFX (5b): only where the beat's meaning calls for it, and land them on the word. The 3D VFX (5b) still
work in blocky sets.

## 6. Choreography & camera helpers (`scripts/shorts/scene.py`)

**Camera grammar (from the cartoon pipeline that looks best):** every frame moves. A shot that barely moves creeps 3 %
toward its target automatically (`creep=`, raise to 0.06 for a slow push). Within one place, reframe with a GLIDE
instead of a hard cut: `glide(shot(...), 24)` (or `shot(..., glide=24)`) travels from where the previous shot ended
with a smootherstep over 18-40 frames. Keep hard cuts for a new place, a new subject or a punch-in on a big word. A
small roll (`roll=-2` .. `roll=3`) on calm shots adds life; bigger roll only for chaos. Every visual reaction (a face
change, an effect, a prop change) lands 0-3 frames BEFORE its word: use `T.word(...) - 2`.

**Keyframe helpers**

| Helper | What it does |
|---|---|
| `kf(frame, pos, rotY, anim, expr, prop=None)` | One keyframe. Position and rotation interpolate to the next keyframe; anim, expression and prop switch at the keyframe. |
| `hold(a, b, pos, rotY, anim, expr, prop)` | Stand still from frame `a` to `b`. |
| `face(src, dst)` | The `rotY` that turns an actor at `src` to look at `dst`. |
| `HALF` | `rotY` for facing screen-right. `0` faces the camera, `-HALF` faces left, `±π` turns the back to the camera. |
| `OFF` | Parking spot `[0, -80, 0]` for swapped-out actors. |

- **Walking**: keyframe A (`walk`) → keyframe B (`walk`) at the destination, then a keyframe a few frames later with `idle` and the final `rotY`.
- **Swapping a look** (e.g. the crown appears): at frame `F`, actor A has `kf(F, pos)` and `kf(F+1, OFF)`; actor B has `kf(F, OFF)` and `kf(F+1, pos)`.

**Camera helpers**

| Helper | Use |
|---|---|
| `shot(a, b, fromPos, toPos, fromTarget, toTarget, fov, shake, ease, orbit, roll, handheld)` | Manual camera move. Always move a little: a push, drift or rise. `ease`: `gentle` (default), `inOut`, `in`, `out`, `linear`. `orbit`: degrees to arc around the target. `roll`: dutch degrees, number or `(from, to)`. `handheld`: drift in studs (default 0.05, `0` = tripod). |
| `orbit_shot(a, b, center, dist=14, height=6, deg=30)` | Arc around the actors — hero moments, reveals, "the rule kicks in". |
| `crane(a, b, center, low=2.2, high=11, up=True)` | Crane rise from a low hero angle to a high reveal (or drop with `up=False`). |
| `ots(a, b, over, at, side=1)` | Over-the-shoulder: `over`'s back/shoulder on one edge, `at` facing us. Default for any conversation or confrontation. |
| `low_angle(a, b, pos, toward=None)` | Camera low, looking up at the face. Bullies, shouts, reveals. `toward` = point the actor faces, so the camera sits in front of the face. |
| `profile(a, b, p1, p2)` | Side-on two-shot of two actors facing each other (camera square to the line between them). |
| `track(a, b, p0, p1, mode)` | Camera travels with a walking/sprinting actor; pass the same p0/p1 and frames as the walk keys. `mode`: `side`, `front` (walks into the lens), `behind`. |
| `insert(a, b, point)` | Detail shot of a spot or prop (feet, door, clock). |
| `establish(a, b, ...)` | Empty set shot (street perspective, facade) before actors appear. |
| **speaker close-up** (`close_up` / `ecu` on whoever is talking) | When a character (not the narrator) speaks a line, put the camera on their face for that line, like the reference shorts: face filling the frame, soft background, reaction faces of the listener between lines. These shots do NOT count against the close-up limits (the build exempts close-ups that sit inside a beat with a character `speaker`), so never cut them to pass FRAMING. |
| `dirty_ots(a, b, listener, speaker, side=1)` | Tight over-the-shoulder for two people close together (romcom, lift, bench): the listener's head/shoulder fills one edge, blurred; the speaker's face sharp; slow push. Use it for most dialogue lines in close quarters, alternating sides each speaker. |
| `truck(a, b, center, dist=8, move=3)` | Camera slides sideways past the subjects (parallax): someone walks in, two people stand side by side, an awkward silence. |
| close-shot depth of field | Automatic: any shot framing < 5.5 studs gets a soft background (`dof` 2.2); set `shot(..., dof=0)` to keep it sharp or a number to override. |
| `avenue(a, b, center, back=20, side=-3.5)` | Street-level shot past the actors down the street (`downtown`): actors in the lower third, traffic and skyline behind. Counts as wide. |
| `aerial(a, b, center)` | High drone shot down the street, slow drift forward (`downtown_overview`, hook / ending). |
| `wide(a, b, center)` | Establishing shot, 3 actors side by side. |
| `medium(a, b, center)` | Waist-up shot of 1–2 actors. |
| `close_up(a, b, actorPos, scale=1)` | Face close-up; aims lower for scaled actors. |
| `snap(a, b, pos, toward=, out=False, roll=)` | Hard snap zoom: 85 % of the move in the first third of the shot, on a key word (loud word, reveal). `out=True` snaps back. About 1 shot in 10. |
| `cover(a, b, [maker, …])` | **Default.** Fills a scene with ~1.1 s cuts and cycles through the makers, e.g. `cover(a, b, [lambda a, b: wide(a, b), lambda a, b: close_up(a, b, HERO_POS)])`. |
| `split_shots(a, b, [maker, …])` | Exactly one cut per maker, split evenly. |

- `shake` 0.04–0.12 is for shouts and impacts only; it now decays after the cut, so it reads as an impact, not a wobble.
- Every shot has a little handheld drift and eased motion by default; `wide()` also orbits 6° for background parallax.
- **Reference camera grammar** (`references/*.mp4`, example `stories/growing_backpack.py`): don't film every shot
  from straight in front of the actors. Per scene mix: a walk-in with `track`, conversations as `ots` (alternate
  sides) or `profile`, `low_angle` for menace/shouts, a top-down or `insert`/`establish` for variety. Actors face each
  other (`face(src, dst)`), not the camera. Actors must actually move: walks travel 5+ studs.
  9:16 is narrow: two-shots need distance (profile default 14 studs); indoors keep cameras inside the room.
- Use at least one `orbit_shot` or `crane` per video (hook or climax).
- **Camera mix** (measured from the winning short, apply per video):
  - 6 shots in 10 push IN, mostly slowly (subject grows ~8–15 %: `push_in` mostly; `ecu`/`close_up` within the 25 % close-up cap). 1 in 6 pulls out (`crane(up=False)`, `snap(out=True)`, a `shot` that backs off).
  - ~1 in 10 is a hard `snap` on a key word. 1 in 6 is a still or near-still hold on a face (`shot(..., handheld=0)` with the same from/to).
  - Dutch tilt ~5° (`roll=5` or `roll=-5`) on 1 shot in 7, more (`roll=(-8, 4)`) when something is wrong. Only 1–2 spins/whips (`orbit_shot` with a big `deg`) in the whole video.
  - New PLACE or new SUBJECT on almost every cut: the world wide, a person close, a detail (`insert`), from above, at night. ~12 different things per 20 s.
  - The subject fills the frame: no shot that is mostly ground, wall or sky. Faces front or three-quarter, never the back of a head. Two-shots show both faces.
  - Something moves in every shot with people (walking, waving, clapping, hammering...).

**Roblox Studio clips** (`rb_*`, real animations made in Studio, `src/anims/robloxClips.json`): use them like any
`anim`. Loops: `rb_idle`, `rb_walk`, `rb_run` (strong forward lean), `rb_jump`, `rb_fall`, `rb_sedih_lesu` (sad slump),
`rb_jalan_mengendap` (sneak), `rb_ngobrol` (talking), `rb_ketawa` (laugh), `rb_nangis` (cry), `rb_mikir` (think),
`rb_duduk_idle` (sitting on the floor), `rb_takut` (scared shiver), `rb_caramell_dance`, `rb_birdbrain_dance`.
Play-once (start on the keyframe where the anim begins, then hold the last pose; key them for at least their length):
`rb_kaget` (startled, 1.8 s), `rb_tunjuk` (point, 1.8 s), `rb_facepalm` (2.2 s), `rb_marah` (angry, 1.8 s),
`rb_angkat_bahu` (shrug, 1.4 s), `rb_angguk` (nod, 1.0 s), `rb_geleng` (head shake, 1.1 s), `rb_peluk` (hug, 2.4 s),
`rb_lompat` (jump, 1.3 s). Prefer an `rb_*` clip over the procedural anim of the same idea: they read more like real
Roblox. Walks/runs with `rb_walk`/`rb_run` don't sync their feet to the distance travelled (the procedural `walk` does).
Preview all: `npx.cmd remotion still src/index.ts RobloxAnimLineup out/preview/rb-anims.png --frame=15 --gl=angle`.
New Studio animations: put the KeyframeSequence in the R6 rig's `AnimSaves`, run `scripts/roblox_export_anims.lua` in
Studio (MCP `execute_luau`), save each `_G.__rbx_export({...})` result (< 100k chars per call) to a file, then
`python scripts/merge_roblox_anims.py <files> --schema`.

**Gesture timing (engine):** a `pose` change does not drift across the gap between keyframes; the body holds the
previous pose and snaps into the new one over the last 7 frames before its key, with a small overshoot, then settles.
So key every gesture ON its word (`T.word(...)`), and give big reactions (hands up, step back, lean in) a second
key 6-10 frames later with a slightly smaller pose for the settle. Close-quarters romcom: dirty_ots for lines,
`snap` punch-in on the reaction, `truck` when someone enters; actors may stand 2.6 studs apart (shoulder to shoulder).

**Acting = anim + a pose made for THIS moment + contact.** Presets are only the base layer. For every beat ask what
the body would really do at that exact moment and shape it:
- **`pose={...}` on a keyframe** adds a hand-made pose on top of the anim (degrees; eased to the next keyframe):
  e.g. `kf(f, p, ry, "idle", "shocked", pose={"torsoRotX": -15, "neckRotX": -10, "rShoulderX": -60})` = recoils
  with one hand half raised. Keys: `torsoRotX/Y/Z`, `neckRotX/Y/Z`, `rShoulderX/Y/Z`, `lShoulderX/Y/Z`, `rHipX/Z`,
  `lHipX/Z`, `bodyRotX/Y/Z` (degrees), `torsoOffsetY`, `bodyY` (studs). Chain 2-4 keyframes 6-15 frames apart for
  anticipation -> action -> settle (wind up before a throw, overshoot then settle on a jump-scare, a wobble).
  Presets in `scene.py`: `pose_pull()`, `pose_pulled(side)`, `pose_push()`.
- **Contact between actors** (`reach=` on a keyframe): the actor's arm(s) aim at a body part of another actor and
  follow it every frame: `reach={"actor": "hero", "to": "wrist" | "hand" | "arm" | "shoulder" | "torso" | "head" |
  "back", "hand": "r" | "l" | "both", "side": "l" | "r"}` (a list for two targets). When BOTH actors reach for each
  other (tug of war, handshake, holding hands, being dragged), their hands meet at one grip point between them.
  Actors in contact may stand 2.2 studs apart (instead of 4.5): place them arm's length apart (2.4-3.0) so the hands
  really touch. Add the moment's body language with `pose=` (pullers lean back `pose_pull()`, the pulled one wobbles
  `pose_pulled(-1)` / `pose_pulled(1)` on alternating keyframes, a pusher leans in `pose_push()`), and drop `reach`
  on the frame they let go. Example: `stories/_contact_test.py` (twins pulling both arms).
- Every interaction beat (grab, pull, push, hug, slap, hand-hold, pat, take an object) uses `reach`; never two
  actors waving their arms at each other from 4.5 studs. Check the still: hands must touch.
- **Walking**: `walk` / `sprint` play the real Roblox Studio clips (`rb_walk` / `rb_run`) with the cycle locked to
  the distance travelled, so feet don't slide. Always key a walk as a real move (`kf` walk at A -> `kf` walk at B ->
  `kf` idle a few frames later); never a stationary walk.

**Animation behaviour** (automatic): anim switches cross-fade over 6 frames; non-walking moves ease in/out, walks stay
linear so feet keep pace; turns finish in ~10 frames along the shortest angle. `jump` is a hop loop with crouch
anticipation and a landing squash; `idle` shifts weight. `walk`/`sprint` copy the default Roblox R6 gait from
`references/` (upright torso, straight arms and legs swinging in opposition) and the leg cycle is driven by the
distance actually travelled, so feet never slide. A `walk` key that doesn't move the actor plays `idle` (no walking
on the spot), and an `idle` segment that moves faster than 2 studs/s plays `walk`. Test scene: `stories/_anim_test.py`.
- **Cut rhythm**: alternate wide → medium → close-up, and reverse angles with a different camera x. Start each scene with a shot that shows the location. Put a close-up on every emotional word (shocked or laughing faces). Character head height is about y 4.4 (× scale).

**Spacing rules** (checked automatically):
- An R6 actor is about 4 studs wide with arms. Keep centers ≥ 4.5 apart; use 5+ when both actors wave, point, celebrate or dance.
- Three in a row: x = -4.5, 0, 4.5. With more actors, add a second row ≥ 3 studs behind, in the gaps.
- Walking paths must not cross other actors, desks, porch columns, beds or sofas. The check only measures actor-to-actor distance, so look at the stills for props and walls.
- Don't put an actor right in front of another in the camera's line of sight. Offset them in x or move the camera.

---

## 6b. Director pass (mandatory, at least 2 rounds before rendering)

Passing the build checks is not the goal; the build cannot see the picture. After `--stills`, LOOK at every frame of
every `sheet-*.png` like a film director and fix what reads wrong, then run `--stills` again. Repeat until a round finds
nothing (minimum two rounds). For each frame ask the questions below; the fix column is what to change in the story.

| What you see in the still | Cause | Fix |
|---|---|---|
| A grab / pull / hug / slap where the hands don't touch, actors waving at air | no contact | `reach=` both ways, stand them 2.4-3.0 apart, `pose_pull()` / `pose_pulled()` |
| The back of a head where a face should talk | actor faces the other actor, camera is behind | turn the speaker half toward the lens (`face(pos, [x, 0, 4])`) on their line; reach keeps hands on |
| Hair / a hat fills the frame, no face | `ecu` too close on a big-hair character | `ecu(..., dist=6-7)` or `close_up`; never `dist < 5` on long hair |
| One body covers most of an over-the-shoulder shot | `ots` too tight for actors standing close | `medium(center between them)` or `ots(..., dist=6.5, shoulder=3)` |
| Actor stands still while the line says they move / react | only a preset anim | add `pose=` keyframes (anticipation -> action -> settle) or a fitting `rb_*` clip |
| The same pose for 3+ shots in a row | no acting change | new `pose` / expression / anim on the cut word |
| A face goes from calm to shocked with nothing in between | missing anticipation | a 4-6 frame `pose` beat before (lean back, head tilt) |
| Two actors overlap or a body goes through a desk / wall | positions | move them; check the set's furniture coordinates in section 4 |
| Lines on buildings look missing in close shots | strong lens blur | keep `LOOK["dof"]` <= 1 (default); ink is drawn before the blur |
| A prop looks like a plain box | no kit texture / detail | prop style guide (section 4), PropCheck |
| Actor moonwalks (runs/walks backwards) or sprints on a short step | wrong `rotationY` or `sprint` used for short move | set `rotationY = face(start, end)` while moving; use `walk` for short moves (< ~5 studs), `sprint` only for fast runs (never `"run"`, invalid `AnimationMode`) |
| Foreground actor's hair/body blocks close-up of left/right actor | camera crossed `x=0` through middle actor | shoot left/right close-ups from the **outer** 3/4 front (`-X` for left actor, `+X` for right); lower `ty` on `kneel`/`sit` (`~3.0`/`~2.6`) |
| Reverse OTS behind two actors hits their backs/arms | camera too low or aligned with one actor's X | center camera at `x=0` and raise `y` (`~5.8–6.2`, `d≈7.2`) to peer cleanly over both shoulders |
| Background NPC walks inside a wall / prop | set origin too close to building or bad NPC `z` | verify stage origin & NPC paths stay 100% outside walls on `screen_capture` |
| Worn prop (backpack/bag) faces backwards or 2 items stack in 1 hand | inverted part yaw or both props welded to one arm | flip backpack 180° around Y (straps hug back, pocket outward); max 1 held item per hand (`Right Arm` + `Left Arm`) |
| Character reads phone / photo / letter facing the camera instead of their own eyes | prop oriented toward lens instead of actor | face the screen/photo/text **toward the actor's face** and shoot **OTS from behind their outer shoulder** (offset past hair so 100% of text/photo sits clear in `9:16`) |
| Reaction shot shows back of head or feels cramped in `9:16` | camera placed on actor's back side or `dist < 5.5` studs (`9:16` width `< 4` studs R6 shoulders) | check `face(src, dst)` so reaction cameras sit on the **front 3/4 side**, distance **`>= 5.8–6.8` studs** (`fov 48–52`) for clean `9:16` headroom/shoulders |
| Bedroom / indoor wall blown-out white while wood/doors look dark & harsh | stacked `PointLight`s (`0.85+`), `Neon` lamp/window, bright `238+` walls, high contrast | use muted warm walls (`~170–185`), non-`Neon` `SmoothPlastic` lamps/windows, soft `PointLight`s (`0.28–0.40`), `ColorCorrection.Contrast <= 0.02`, `Bloom <= 0.08`, `Ambient >= (108,102,106)` |
| Reverse OTS or open doorway leaks sky/baseplate grass | stage missing back/front wall behind camera | add matching far wall/ceiling behind the furthest camera (`Z` beyond max shot distance) and open room doors wide (`ry >= 2.15`) or keep camera inside room |
| Seated character's legs fold up into chest | `pose={"rHipX": -80}` stacked on `anim="sit"` (already `-90°`) | with `anim="sit"`, keep hip offsets tiny (`rHipX/lHipX` `±4..8°`) |
| In-scene Polaroid / framed photo renders blank white | `rbxthumb` requested unsupported size (e.g. `w=768&h=768` -> HTTP 400) | capture real scene frame, crop square, upload via `upload_image`, apply `rbxthumb://type=Asset&id=<ID>&w=420&h=420` + `ContentProvider:PreloadAsync` |
| Shopkeeper / NPC face hidden behind the item being sold, a sign or a counter basket | hero prop held/placed on the line camera -> face; big prop (e.g. 3-stud egg) held at hand height in front of the chest/face | measure the prop (`GetBoundingBox`); a prop bigger than a head is hugged at the belly (`attach "<actor>:Torso"`, `pos [0,-1.1,-1.8]`), never at the hand in front of the face; keep counter dressing (basket, sign) on the side away from the dialogue cameras |
| Buyer / listener not facing the person they talk to (cheated 3/4 to the lens instead) | `ry` cheated toward the camera in a two-person exchange | in dialogue, `ry = face(actor, partner)`; get the face via an OTS from **behind the partner's outer shoulder** (e.g. behind the seller, offset 1.5+ studs sideways so his head sits at the frame edge), not by turning the actor |
| Text on a sign / note / shard cut off at the sides in `9:16` | insert camera too close: `9:16` visible width = `2·d·tan(fov/2)·9/16` (`fov 40` → `0.41·d`) | `d >= (text width + 0.5) / 0.41` at `fov 40` (3.4-stud sign → `d ≈ 10–11`); check that the whole text sits inside the centre 9:16 band of the capture |
| Actor passes through an opened door slab / door frame | opened door leaf swings into the stage; actor placed on the hinge side | raycast/scan the doorway (`workspace:Raycast` along -Z at y 3) before placing; stand actors on the side away from the open leaf and keep cameras on that side too |
| Actors float beside or inside furniture the user moved (bed, dining table, chairs) | set origin still matches the old furniture layout | **never move the user's environment back**; move the set anchor (`workspace.ShortsSets.<set>`) onto the new furniture (`old * CFrame.new(dx,0,dz) * CFrame.Angles(0,ry,0)` so seats/bed sit at the story's local coords), then fix actor positions, walk paths and the props that rely on that set |
| Seated character stands up on a nod / gesture | `rb_*` clip (e.g. `rb_angguk`) overrides `anim="sit"` | while seated keep `anim="sit"` and act with `pose` (`neckRotX` nod, shoulders) |
| Close-up camera behind an open door, a wall or the partner's back | `fcu`/auto 3/4 picked the blocked side | `screen_capture` every close-up; replace with an explicit `shot()` from the open side |
| Camera too close: face fills/crops the 9:16 frame, viewer can't read the scene | close-up placed at 3-5 studs | user rule: faces >= 7 studs from camera, fov >= 46; inserts >= 4.8 studs. Run a distance pass over ALL shots before handoff |
| Rider "walks" in the air on a broom / board | anim "idle"/"walk" while the position moves (plugin auto-walks a moving idle) | anim "sit" + arms forward pose; prop attached to Torso under the hips |
| Broom / vehicle points sideways or backwards | long axis assumed X; model's real long axis differs | read Part.Size for the long axis, handle forward along travel, bristles/tail behind; check side-on capture |
| A prop's action (curtain closes, chair floats) happens off-frame | shot framed on actors only | give the action its own shot where the prop is in frame while it moves |
| NPC head blank after plugin reload | Head.face left Transparency 1 by an interrupted session | after reload: stop, check every ShortsCast Head decal Transparency 0 |
| Blush covers the eyes on a girl face rig | addition decal on the full-face card (marks at eye height) | use the place's Add_* decal on the shifted addition card (cheeks); verify in close-up |
| Studio VFX looks like cheap blocky spheres/sticks | built VFX from visible `Part`s instead of real emitters | build `ShortsProps` VFX on an invisible `Root` (`Transparency=1`) with real `ParticleEmitter`s (using verified place textures like `smoke_main.dds`, `sparkles_main.dds`, mist/ember/ring `rbxassetid`s) + optional soft `PointLight`; `ParticleEmitter` animates live in Edit mode and hides cleanly at `(0,-60,0)` |
| Handheld Toolbox prop (snack/item) floats behind elbow or back | cloned `Accessory.Handle` kept a non-zero `PivotOffset` | reset `PrimaryPart.PivotOffset = CFrame.new()` and `Model.WorldPivot = PrimaryPart.CFrame` right after cloning, then verify hand grip in `screen_capture` |
| Newly added child parts on a `ShortsProps` model fly far away | edited `ShortsProps` model while plugin still cached old offsets | always run `api:Invoke("stop")` **before** adding/editing child parts of any `ShortsProps` model, then re-run `load` + `ui_load` |
| Grey rig/constraint lines show on monsters/actors in Edit mode | `WeldConstraint` and `Attachment` gizmos render during Edit-mode recording | on `ShortsCast` clones, convert all `WeldConstraint`s to legacy `Weld` (`C0 = Part0.CFrame:ToObjectSpace(Part1.CFrame)`) and set `Attachment.Visible = false` (originals untouched) |
| Tree/landmark suddenly pops in on a cut between two scenes | prop only enabled in scene B, missing in scene A's matching spot | enable the same prop in `propTracks` at the matching relative position already during the end of scene A so cuts stay spatially continuous |
| Homemade blocky tree/furniture clashes with map, or terrain looks bumpy | built whole prop from scratch or used Terrain Sculpt for a path | reuse/clone existing map models (`Trees.Tree1`, existing `Makan` table) and add **only** the custom story detail (e.g. curved tapered cylindrical branch matching trunk/leaf color & material); paint dirt paths with Terrain Paint/`ReplaceMaterial`, never Sculpt |
| Outdoor stage spawns in river, on a leaf canopy, or camera hits trunk/monster | raycast hit foliage/water or auto `F()` camera landed behind an NPC/tree | raycast `Terrain`-only (`Material ~= Water`), pick a `20–45`-stud tree-free clearing, and raycast `cam -> target` on close-ups so no tree trunk or background monster blocks the lens |
| Character teleports/speeds up to fit a short VO line, or disguise swaps instantaneously | forced long run or gradual reveal into 1–2 s VO beat | extend with `EXTRA_FRAMES` (`write_story(..., extra_frames=...)`) for normal sprint speed (`~16–20` studs/s) and smooth `propTracks` motion (e.g. hood snagging & pulling back before revealing horns), and **always report exact split timestamps in seconds on the original VO file (`mm:ss.ss` + detik) + preceding spoken line + silence duration** in both `VO_EDIT_MAP.md` and the final reply |
| Held book / scroll / item floats in midair while actor walks or gestures | prop keyed with `attach="world"` instead of a hand limb | **always attach handheld props** (`book`, `scroll`, `pen`, `tray`, `food`, and their hand-bound VFX) to `"<actor>:Left Arm"` or `"<actor>:Right Arm"` (max 1 item per arm) so they stay locked to the hand; reserve `attach="world"` only for props resting on furniture/ground |
| Book / scroll / note faces the camera instead of the reader, or hair blocks pages | prop rotated toward camera or OTS aligned straight behind head | orient books/notes toward the **reader** (and shared scrolls between both speakers); shoot reading inserts as **OTS over the reader's outer/right shoulder** (offset past hair) so both pages read upright and 100% clear in `9:16` |
| Camera only slides left-right with no zoom-in / zoom-out | 9:16 fit clamped `fromPos` and `toPos` independently (`d0 == d1`) | scale both `fromPos` and `toPos` by the **same** factor `s = max(1.0, need_d / min(d0, d1))` so real dolly zoom-in/zoom-out (`ZI`/`ZO`) is preserved across shots |
| Blush looks harsh/unnatural on girl face rig | used `Add_BlushStrong` | always use `Add_BlushSoft` (enforced by `check_studio_polish` in `scene.py`) |
| Actor floats/flies in the air before sitting on a chair | `walk` at `Y=0` interpolated linearly to `sit` at `Y>0.5` | insert an arrival keyframe at `Y=0` (`idle`) **1 frame before** `sit` (`f_sit - 1`) so the actor stays grounded until seated (enforced by `check_studio_polish` in `scene.py`) |
| Repeated locations or identical indoor angles across consecutive Shorts, or leftover props in frame | reused prior `ShortsSets` coords or straight-on indoor shot | pick fresh map spots (`GetPartBoundsInRadius` clear of leftover stalls/props) and vary indoor camera angles (diagonal side + OTS) for every new Short |
| Wall/door prop (bell, lamp, sign) floats in mid-air | prop placed near doorway/wall without physical mount | measure exact doorframe/wall local coords first, build a flush wooden/iron bracket in `workspace.<Slug>_SetDressing`, and hang the prop at the exact hook coord |
| Cylindrical prop (barrel, scroll) lies sideways when `rot=[0,0,0]` | Roblox `Cylinder` tall axis is local X; `Props.lua` resets `PrimaryPart` rotation | wrap cylinder parts under an invisible unrotated cube `Root` as `PrimaryPart` so `rot=[0,0,0]` always stands upright |
| Seated actor clips into table or floats beside chair | guessed `sit` coordinates instead of reading real furniture | inspect actual `Seat`/`Kursi`/`Meja` `CFrame` in Studio via Luau before writing `sit` keys, and verify in `screen_capture` |
| Ghost / appearing actor glides up through the floor or bobs jerkily | multi-frame interpolation from `Y=-40` or repeated Y bobbing keys | keep floating `Y` constant (e.g. `0.72`) and use a **1-frame snap** (`f-1` at `Y=-40`, `f` at target) on a camera cut (enforced by `check_studio_polish`) |
| Actor walks backwards/sideways or in slow-motion | `rotationY` not aligned to travel vector or `walk` stretched over too many frames | set `rotationY = face(start, end)` and keep walk speed `>= 1.8` (ideally `4–8`) studs/s (enforced by `check_studio_polish`) |
| MC default smile looks ugly / unnatural | used built-in smile decal on MC | use `face="rbxassetid://6375861659"` (`ReplicatedStorage.Senyum`) for MC smiles |
| Shot shows only hair, a sleeve or a blurry body; or the bell / map insert is hidden behind someone | reverse shot put on the line through the partner (lens 1-3 studs inside them), or an actor stands between lens and insert target | build check `check_camera_clear` (`CAMERA:` lines): move the lens to the open side (front 3/4 from the other side of the table, OTS offset >= 2.5 studs off the partner's head). It only knows actors: in Studio also raycast lens -> every in-frame head at start/mid/end of each shot (walls, open door leaves, furniture), and `screen_capture` the ones it flags. Deliberate back view: `{**shot, "blockOk": True}` |
| Actor slides with feet still, or suddenly walks backwards (moonwalk) on a small step back | `idle`/`sit` key moving > 2 studs/s: the Studio plugin auto-switches it to a walk facing `rotationY` | build check (`slides`): keep idle moves < 2 st/s, use `walk` + `face(start, end)` for real moves, or teleport on a 1-frame gap at a cut (`f-1` -> `f`, never `f-2`) |
| Ghost / actor pops into view in the middle of a shot | snap from `Y=-40` keyed on a frame that is not a shot start | build check (`pops in ... mid-shot`): key the snap on the cut frame; if the pop itself is the gag, add `"midShotPop": True` to that key |

Improvise: the script says WHAT happens; you decide HOW the bodies show it. For each beat write (in a comment
above its keys) one line "body: ..." describing the physical action you want, then build it from `reach`, `pose`,
`rb_*` clips and positions. If no existing anim fits and `pose` keyframes cannot do it, create the anim
("Missing animations"). After the render, read `out/qa/<slug>/report.md`; pops that are not on a cut are usually an
anim switch with a big turn on the same frame: split the turn over 6-10 frames before the anim change.

## 7. Runbook

1. **Write** `stories/<slug>.py`, starting from `stories/_template.py`: TITLE, BEATS (hook "In this town/world…"), MUSIC, SFX, CAST, `scenes(T)`.
2. **Build and preview**:
   ```powershell
   python scripts/make_short.py stories/<slug>.py --stills
   ```
   - It writes `public/soundtrack.wav` + `public/kokoro-cues.json`, `src/story/currentStory.ts` (generated, don't edit), and `out/preview/<slug>/f*.png` + `sheet-*.png` (one still per camera shot).
   - It prints `RULE CHECKS FAILED` lines (`SPACING`, `SHOTS`, `SCENES`, `POLISH`, `CAMERA`). **Fix all of them.** Never import into Studio, never tell the user the story is ready, and never `--render` while `RULE CHECKS FAILED` is printed (`--render` refuses anyway; `--force` only when the user asks). Fix the cause; if a flagged thing is deliberate, mark it (`"blockOk": True` on the shot, `"midShotPop": True` on the key) and tell the user which and why. Machine-checkable bugs are the AI's job; the user only reviews taste (composition, acting, timing).
3. **Inspect the contact sheets** (read the PNGs). Check each frame for:
   - no speckled / flickering / striped surfaces (two objects in the same place = z-fighting: move or remove one);
   - faces visible and nobody cut in half;
   - no overlapping or clipping actors;
   - the action matches the caption;
   - the place is readable: most frames show bodies and background, not only a face (see `Shot mix` line);
   - night scenes: faces keep their skin tone (not blue-grey), the scene is not mostly black;
   - the location reads clearly.

   Fix the story file, then re-run with `--skip-tts`. Only add `--skip-tts` when BEATS, SFX and MUSIC are unchanged; otherwise re-run without it.
4. **Render** (then the frame-by-frame QA runs by itself: `out/qa/<slug>/report.md` + contact sheets list black,
   white, frozen and pop frames, loudness and per-shot colour. Read it; fix every unplanned problem and re-render
   once):
   ```powershell
   python scripts/make_short.py stories/<slug>.py --skip-tts --render
   ```
   → `out/<slug>.mp4`. Report the path to the user.

**Windows notes**
- Use `npx.cmd`, never bare `npx`, in PowerShell.
- Rendering needs `--gl=angle` (`make_short.py` already passes it).
- If a Bash heredoc with Python fails, write the script to a file and run it.

---

## 8. Project map

| Path | Purpose |
|---|---|
| `stories/*.py` | One file per video (the only thing you write per Short) |
| `scripts/make_short.py` | Pipeline runner |
| `scripts/shorts/audio.py` | Kokoro narration, captions, music bed, SFX presets |
| `scripts/shorts/scene.py` | kf / shot / camera helpers, rule checks, TS writer |
| `src/story/currentStory.ts` | Generated story rendered by the `RobloxShort` composition |
| `src/characters/` | Constructor: `look.ts` (presets, palettes), `clothing.ts` (textures), `Accessories.tsx` |
| `src/components/` | `R6Character.tsx`, `HairSystem.tsx`, `ShortsHUD.tsx` (captions) |
| `src/environments/` | `TownMap` + buildings / props, `interiors.tsx`, `locations.ts`, `kit.tsx` |
| `public/music/` | Background music tracks |
| `references/` | Reference Shorts (pacing, voice, structure) |
| `models/` | Kokoro v1.0 ONNX + voices |
