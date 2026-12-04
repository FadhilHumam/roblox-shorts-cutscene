"""Generate local WAV previews + an HTML player for all 28 English Kokoro voices.

    python scripts/preview_voices.py
    python scripts/preview_voices.py --text "Your custom line here."
"""
from __future__ import annotations

import argparse
import html
import os
import sys
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
os.chdir(ROOT)

from kokoro_onnx import Kokoro  # noqa: E402
from shorts.audio import MODEL_PATH, NARRATOR_SPEED, NARRATOR_VOICE, SR, VOICES_PATH, trim_silence  # noqa: E402

DEFAULT_TEXT = "In this town, every secret stays hidden until midnight."
GROUPS = [
    ("af_", "US Female (af_)"),
    ("am_", "US Male (am_)"),
    ("bf_", "UK Female (bf_)"),
    ("bm_", "UK Male (bm_)"),
]


def write_wav(path: str, samples: np.ndarray) -> float:
    audio = np.clip(samples, -0.98, 0.98)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((audio * 32767).astype(np.int16).tobytes())
    return round(len(audio) / SR, 2)


def build_html(entries: list[tuple[str, float]], sample_text: str) -> str:
    sections = []
    for prefix, title in GROUPS:
        items = [(v, d) for v, d in entries if v.startswith(prefix)]
        if not items:
            continue
        cards = "\n".join(
            f'<div class="card{" default" if v == NARRATOR_VOICE else ""}" data-voice="{v}">'
            f'<div class="head"><strong>{v}</strong>'
            f'{"<span class=badge>default</span>" if v == NARRATOR_VOICE else ""}'
            f'<span class="dur">{d:.2f}s</span>'
            f'<button type="button" onclick="copyVoice(\'{v}\', this)">Copy</button></div>'
            f'<audio controls preload="none" src="{v}.wav"></audio></div>'
            for v, d in items
        )
        sections.append(f"<section><h2>{title} ({len(items)})</h2><div class='grid'>{cards}</div></section>")

    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Kokoro English Voice Preview ({len(entries)} voices)</title>
<style>
  body {{ font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 24px; }}
  h1 {{ margin: 0 0 6px; font-size: 22px; }}
  p.sub {{ color: #94a3b8; margin: 0 0 18px; }}
  .bar {{ display: flex; gap: 10px; margin-bottom: 20px; align-items: center; }}
  button {{ background: #334155; color: #f8fafc; border: 1px solid #475569; border-radius: 6px; padding: 5px 10px; cursor: pointer; font-size: 12px; }}
  button:hover {{ background: #475569; }}
  h2 {{ font-size: 15px; color: #38bdf8; margin: 22px 0 10px; text-transform: uppercase; letter-spacing: .05em; }}
  .grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 12px; }}
  .card {{ background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 12px; }}
  .card.default {{ border-color: #facc15; }}
  .card.playing {{ border-color: #38bdf8; box-shadow: 0 0 0 1px #38bdf8; }}
  .head {{ display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }}
  .badge {{ background: #facc15; color: #0f172a; font-size: 11px; font-weight: 700; padding: 1px 6px; border-radius: 99px; }}
  .dur {{ margin-left: auto; color: #94a3b8; font-size: 12px; }}
  audio {{ width: 100%; height: 34px; }}
</style>
</head>
<body>
  <h1>Kokoro English Voice Preview ({len(entries)} voices)</h1>
  <p class="sub">Sample (speed {NARRATOR_SPEED}x): &ldquo;{html.escape(sample_text)}&rdquo;</p>
  <div class="bar">
    <button type="button" onclick="playAll()">Play All Sequentially</button>
    <button type="button" onclick="stopAll()">Stop</button>
    <span id="status" style="color:#94a3b8;font-size:13px;"></span>
  </div>
  {"".join(sections)}
<script>
  const audios = () => Array.from(document.querySelectorAll('audio'));
  let queueActive = false;
  function clearPlaying() {{ document.querySelectorAll('.card.playing').forEach(c => c.classList.remove('playing')); }}
  function stopAll() {{ queueActive = false; audios().forEach(a => {{ a.pause(); a.currentTime = 0; }}); clearPlaying(); document.getElementById('status').textContent = ''; }}
  function playAt(i) {{
    const list = audios();
    if (!queueActive || i >= list.length) {{ stopAll(); return; }}
    const a = list[i];
    clearPlaying();
    a.closest('.card').classList.add('playing');
    document.getElementById('status').textContent = 'Playing: ' + a.closest('.card').dataset.voice;
    a.onended = () => playAt(i + 1);
    a.play();
  }}
  function playAll() {{ stopAll(); queueActive = true; playAt(0); }}
  audios().forEach(a => a.addEventListener('play', () => {{
    audios().forEach(o => {{ if (o !== a) o.pause(); }});
    clearPlaying();
    a.closest('.card').classList.add('playing');
  }}));
  function copyVoice(v, btn) {{
    navigator.clipboard?.writeText(v);
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = 'Copy', 900);
  }}
</script>
</body>
</html>
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--text", default=DEFAULT_TEXT)
    ap.add_argument("--out", default=os.path.join("out", "voice-preview"))
    args = ap.parse_args()

    prefixes = tuple(p for p, _ in GROUPS)
    all_voices = sorted(np.load(VOICES_PATH).files)
    voices = [v for v in all_voices if v.startswith(prefixes)]

    os.makedirs(args.out, exist_ok=True)
    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)
    entries = []
    for v in voices:
        samples, _ = kokoro.create(args.text, voice=v, speed=NARRATOR_SPEED, lang="en-us")
        clip = trim_silence(samples.astype(np.float32))
        dur = write_wav(os.path.join(args.out, f"{v}.wav"), clip)
        entries.append((v, dur))
        print(f"  {v:14s} {dur:.2f}s")

    html_path = os.path.join(args.out, "index.html")
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(build_html(entries, args.text))
    print(f"Generated {len(entries)} previews -> {html_path}")


if __name__ == "__main__":
    main()
