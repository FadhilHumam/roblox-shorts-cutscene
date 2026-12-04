# Prompts (paste into Claude Code; they work from any folder)

## Prompt 1 - find ideas (returns ready-to-paste briefs)

```
Kerjakan di folder F:\.AI\ShortRoblox\roblox-remotion (jangan sentuh folder lain).
Baca dulu AGENTS.md dan .agents/skills/roblox-shorts-director/SKILL.md (section 1 formula cerita, 4 lokasi,
5 katalog, 5c blocky kit) dan src/characters/robloxCast.ts (karakter Studio yang ada).
Jangan bikin video dulu. Kasih aku 5 ide Roblox Short "In this town, ...".

Syarat tiap ide:
- Aturannya kelihatan di layar (warna, ukuran, angka di atas kepala, siang/malam, benda yang berubah...).
- Dipicu aksi sehari-hari, bisa dimanfaatkan satu karakter, dan bisa menular ke satu kota.
- Bisa dibuat dengan lokasi (kota v4 + set b_*), animasi, props, VFX dan overlay yang ADA di skill.
- Ikut formula section 1: 3 planted lines, "Then one day...", satu aksi cerdik fisik, twist membalik baris 1,
  akhir = bahaya berikutnya, tanpa moral.
- Ide baru. Jangan ulang ide yang sudah ada di stories/.

Tulis tiap ide sebagai brief siap-paste, persis format ini:

IDEA: "In this town, ..."
SLUG: kata_kata_pendek
LENGTH: ~60 detik
CAST: peran -> karakter Studio dari robloxCast.ts, atau preset constructor kalau tidak ada yang cocok
LOKASI: urutan lokasi per bagian cerita (kota v4 / b_* set + mood)
PLANTED LINES: 3 baris kecil di awal yang terbayar di akhir
TWIST/ENDING: twist yang membalik baris pertama + bahaya berikutnya
MUSIK: fallen-down.mp3 atau Numbers.mp4 (pilih yang cocok dengan tone)
SKOR: hook x/10, gampang dibuat x/10, bikin penasaran x/10

Urutkan dari skor total tertinggi dan tandai yang terbaik.
```

## Prompt 2 - make the video (paste one brief from Prompt 1, or fill it by hand)

```
Kerjakan semuanya di folder F:\.AI\ShortRoblox\roblox-remotion (jangan sentuh folder lain).
Baca dulu AGENTS.md dan .agents/skills/roblox-shorts-director/SKILL.md, ikuti semua aturannya.
Bikin Roblox Short di stories/<SLUG>.py.

IDEA: "In this town, ____________________________."
SLUG: ____________
LENGTH: ~60 detik
CAST: ________________________    (kosong = karakter Studio dulu, preset constructor kalau kurang)
LOKASI: ______________________    (kosong = kamu pilih: kota v4 dan/atau set b_* dengan mood)
PLANTED LINES: _______________    (kosong = kamu tulis)
TWIST/ENDING: ________________    (kosong = kamu pilih)
MUSIK: fallen-down.mp3 / Numbers.mp4   (kosong = fallen-down.mp3)

Jalankan semua langkah sampai MP4 jadi, TANPA berhenti minta persetujuan (pilih sendiri kalau ragu):
1. Tulis story (beats, music, SFX, cast, scenes) dari katalog skill. Pakai kamera section 6 (cut ~1 s,
   campuran push/pull/snap/hold/dutch), VFX 5b dan overlay 5c hanya di beat yang butuh.
2. python scripts/make_short.py stories/<SLUG>.py --stills
   Perbaiki semua RULE CHECKS FAILED. Cek out/preview/<SLUG>/sheet-*.png sendiri, perbaiki framing,
   ekspresi, props, lalu ulangi sampai bersih.
3. python scripts/make_short.py stories/<SLUG>.py --skip-tts --render  ->  out/<SLUG>.mp4
4. Cek MP4 akhir (durasi 55-65 s, audio, 2-3 frame), kirim ke aku + 2-3 saran perbaikan.
```
