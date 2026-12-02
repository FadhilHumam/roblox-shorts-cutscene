# Implementasi, ekspor, dan pemeriksaan

## Struktur minimal

Ikuti proyek yang sudah ada. Untuk proyek baru, contoh Remotion: komponen dan timeline di `src/`, gambar di `public/images/`, font di `public/fonts/`, audio di `public/audio/`, hasil di direktori output. Untuk web: `index.html`, skrip scene, `images/`, `fonts/`, dan `audio/`. Jangan membuat dua implementasi kalau pengguna hanya butuh satu hasil.

Catat cara menjalankan preview/render dan versi dependency yang benar-benar digunakan. Jangan mengasumsikan file tetap tersedia pada drive referensi di komputer lain.

## Timeline deterministik

- Pilih fps komposisi dan bulatkan batas shot ke integer frame. Jumlah frame menentukan durasi; untuk 35 detik pada 30 fps, total 1050 frame dan frame terakhir 1049.
- Dalam Remotion, hitung animasi dari `useCurrentFrame()` dan fps. Gunakan interpolasi, easing, spring, atau integrasi sinkron yang sesuai versi. Ingat frame dalam komponen ber-offset dapat bersifat lokal; jangan menambahkan offset dua kali.
- Jangan mengandalkan `Date.now()`, timer, ticker independen, atau CSS animation/transition berbasis wall clock untuk menentukan tampilan frame ekspor. CSS untuk layout dan styling tetap boleh.
- Gerak partikel/noise harus memakai seed stabil atau nilai yang dihitung dari indeks partikel dan waktu. Frame yang sama harus terlihat sama saat render ulang, termasuk ketika diminta tidak berurutan.
- Tunggu font, gambar, dan media siap dengan mekanisme renderer yang sesuai. Kegagalan load aset harus terlihat sebagai error, bukan frame kosong yang diam-diam diterima.

## HTML + GSAP ke video

Untuk preview biasa, play/pause dan timeline GSAP cukup. Untuk ekspor MP4, sediakan kontrak capture, misalnya `await window.renderFrame(frame, fps)` dan metadata durasi/ukuran. Ini kontrak buatan proyek, bukan API browser bawaan.

Jika pengguna benar-benar meminta satu berkas mandiri, tanam CSS/JS dan SVG; gunakan data URL untuk gambar, font, serta audio yang perlu dibundel. Sertakan library sesuai lisensinya atau jelaskan bahwa CDN masih memerlukan jaringan. Jangan menyebut satu HTML yang merujuk aset eksternal sebagai hasil offline mandiri. Pertimbangkan ukuran berkas audio sebelum memilih embedding; jika terlalu besar, jelaskan tradeoff dan ikuti batas keluaran pengguna.

Bangun timeline paused. Evaluasi visual dari posisi waktu absolut `frame / fps`; jangan bergantung pada urutan pemanggilan. Callback yang memasang karakter, mengganti caption, atau menambah DOM rawan terlewat saat seek; representasikan state sebagai scene yang sudah ada dan properti timeline atau fungsi waktu murni. `seek()` secara default tidak menjalankan callback di rentang yang dilompati.

Capture pada viewport output tetap setelah font, gambar, dan render frame siap. Pastikan transform untuk preview responsif tidak membuat screenshot terpotong. Simpan PNG untuk setiap frame lalu encode memakai FFmpeg atau jalur renderer yang teruji. Metode screenshot real-time/rekam layar rentan frame drop; labeli sebagai preview jika belum diverifikasi.

Contoh encoding untuk sequence `frame-000000.png` mulai indeks 0, dengan asumsi seluruh frame, FFmpeg, dan `mix.wav` sudah ada:

```text
ffmpeg -framerate 30 -start_number 0 -i frames/frame-%06d.png -i audio/mix.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart -t 35 final.mp4
```

Sesuaikan fps, durasi, dan path dari proyek. Mix audio harus mencakup seluruh durasi dengan silence padding bila perlu. Jangan memakai `-shortest` untuk menyembunyikan audio yang tidak lengkap. Tanpa audio yang diminta, laporkan hasil sebagai draft senyap; jangan menyebut `mix.wav` tersedia jika belum dibuat.

## Audio dan caption

Selaraskan caption terhadap file voice-over yang benar-benar dipakai. Gunakan timestamp per frasa atau per kata bila alignment tersedia; jika manual, tandai dan dengarkan ulang. Caption dapat diringkas untuk baca, tetapi jangan mengubah arti atau memunculkan jawaban sebelum narasi.

Kelola volume voice, musik, dan SFX terpisah. Duck musik ketika voice masuk; cek bunyi pada transisi, cut akhir kata, clipping, dan level saat didengar di ponsel. Jangan menggandakan sound cue akibat callback seek. Untuk topik yang tidak membutuhkan narasi, silent motion tetap keluaran sah sesuai brief.

## Bukti pemeriksaan

1. Periksa frame awal, tengah, akhir dan batas setiap shot (sebelum/sesudah cut), serta pose ekstrem. Cari teks keluar bidang, pivot salah, lengan putus, z-order salah, dan aset hilang.
2. Render frame representatif dalam urutan berbeda, termasuk mundur, dan bandingkan hasil pada frame yang sama. Perbedaan state mengindikasikan ketergantungan urutan atau clock.
3. Lihat komposisi pada ukuran ponsel dan full resolution. Gunakan overlay platform aktual bila tersedia; safe region hanyalah asumsi sampai diperiksa.
4. Tonton hasil lengkap dengan audio jika ada: pacing, aksi-reaksi, ejaan, caption, suara, kontinuitas, dan penutup. Contact sheet saja tidak membuktikan kualitas temporal.
5. Periksa metadata dan decode file final. Contoh:

```text
ffprobe -v error -show_entries format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,sample_rate,channels -of json final.mp4
ffmpeg -v error -i final.mp4 -f null -
```

Bandingkan resolusi/fps/durasi dengan brief; cek stream audio bila diwajibkan, sinkronisasi, blank frame, dan akhir yang tidak terpotong. Berhasil decode tidak membuktikan kualitas gambar atau audio, sehingga tetap perlu pemeriksaan visual dan pendengaran.

Untuk Remotion, gunakan entry point dan composition ID nyata dari proyek. Perintah dasar adalah `npx remotion render <entry> <composition-id> <output.mp4>`; cek opsi codec/pixel format dari versi CLI terpasang sebelum menambahkan flag. Jangan menjalankan contoh ber-placeholder seolah sudah siap digunakan.

## Jika alat belum tersedia

Periksa alat dan dependency lebih dulu. Jika render, audio, atau browser tidak tersedia, selesaikan sumber yang dapat diperiksa dan sebutkan tahap yang belum diverifikasi beserta langkah menjalankannya. Jangan mengubah setelan global, memasang integrasi berbayar, mengunggah media pribadi, atau memublikasikan video hanya untuk menutup keterbatasan lokal.
