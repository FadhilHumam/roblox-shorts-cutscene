# Story engine (`engine/`)

The pipeline both prompts run: it turns a story file (`stories/<slug>.py`) and your recorded VO into
timed story data, rule checks, preview stills and a soundtrack.

- `out/editor/<slug>.json` — the cutscene you import into Roblox Studio (Shorts Cutscene plugin).
- `public/soundtrack.wav` — VO + SFX (+ music if you add one), frame 0 = second 0.
- `out/preview/<slug>/sheet-*.png` — blocking stills.

Point the `PROJECT:` line of the prompt at this folder.

## Setup (once per PC)

1. **Node 18+**, then in this folder: `npm install`
2. **Python 3.11+**: `pip install -r requirements.txt`
3. **ffmpeg** on `PATH`.
4. **whisper.cpp** (word timing of a recorded VO). Build or download `whisper-cli` and a model, then point to them:
   ```powershell
   setx WHISPER_CLI "C:\path\to\whisper-cli.exe"
   setx WHISPER_MODEL "C:\path\to\ggml-large-v3-turbo-q5_0.bin"
   ```
   (defaults: `~/.local/whisper-cpp/Release/whisper-cli` and `~/.cache/eyes/models/ggml-large-v3-turbo-q5_0.bin`).
5. Optional — English TTS voice instead of a recording: put `kokoro-v1.0.onnx` and `voices-v1.0.bin`
   (from the [kokoro-onnx releases](https://github.com/thewh1teagle/kokoro-onnx/releases)) in `models/`.

## Use

```powershell
# put the recording at vo/<slug>/vo.mp3, write stories/<slug>.py (start from stories/_template.py)
python scripts/make_short.py stories/<slug>.py --stills
```

Fix every `RULE CHECKS FAILED` line before you import into Studio (`--render` refuses while any remain).
Examples: `stories/hantu_lonceng.py` (romcom, recorded Indonesian VO, Studio), `stories/kembar_rebutan_pacar.py`,
`stories/hair_color.py`.

## What is not included

- **Music.** No track ships with the repo. Put your own at `public/music/Numbers.mp4` (the build always uses that
  name) or add music in your editor; without it the soundtrack is VO + SFX only.
- **Avatar and building models** (Roblox avatar meshes, licensed houses). Preview stills then show plain R6
  characters without faces; that is enough to check blocking. The picture you record comes from Studio anyway.
- **Your Studio place.** Open your own place, or a `.rbxl` you saved with *File → Save to File As*; the plugin
  needs `Workspace.UntukUpload.Chara` (cast) and the Face / Mouth / Additions folders described in the plugin README.
