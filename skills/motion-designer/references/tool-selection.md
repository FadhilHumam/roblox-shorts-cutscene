# Pemilihan alat

Riset dokumentasi primer: 27 Oktober 2026. Rekomendasi adalah penilaian untuk workflow ini, bukan benchmark universal. Periksa ulang versi, lisensi, dan kemampuan tool ketika akan digunakan.

| Alat | Cocok untuk | Batas dan konsekuensi |
| --- | --- | --- |
| Remotion / React | MP4 berbasis data, caption, diagram, karakter 2D, seri dengan banyak varian | Perlu runtime Node, dependency, dan renderer. Aset/rig serta art direction tetap harus dibuat; React tidak otomatis memberi gerakan karakter yang bagus. |
| HTML/CSS + GSAP | Komposisi web, kinetic type, ilustrasi DOM/SVG, preview yang mudah dibagikan | Untuk MP4 perlu capture per frame dan encoding atau integrasi renderer. HTML bukan file video. |
| Bang Motion | Panduan/skill komunitas untuk motion di browser memakai HTML/CSS/GSAP | Bukan format video atau mesin render tersendiri. Tidak wajib dipasang agar skill ini bekerja. |
| Motion Canvas | Diagram dan explainer teknis melalui scene graph dan timeline kode | JSX-nya bukan DOM React biasa. Periksa exporter, dependency, dan penanganan audio pada setup yang dipilih. |
| After Effects | Proyek AE yang sudah ada, compositing, workflow artis dan efek/plugin tertentu | Perlu aplikasi/lisensi serta resource sesuai proyek. Scripting resmi tersedia; ketersediaan MCP tergantung integrasi yang benar-benar terpasang. |
| Footage / video generatif | Shot realistis, atmosfer, atau material pendukung | Periksa konsistensi, gerak, biaya, dan izin aset. Untuk ejaan dan timing presisi, overlay teks di compositor. Jangan menganggap kemampuan semua model sama. |

## Pilihan awal untuk referensi ini

Untuk seri explainer kartun: Remotion + ilustrasi SVG/PNG berlapis + narasi/caption pada satu timeline. Untuk satu `index.html`: GSAP + SVG/HTML dengan kontrol play/pause/seek. Tetap gunakan sumber cerita dan aset yang sama jika kelak perlu kedua keluaran.

Keunggulan teks kode adalah dapat diedit, diukur, dan diperiksa; bukan jaminan akurasi 100%. Font fallback, pemenggalan, crop, animasi, dan timing masih dapat salah.

GSAP tidak harus bersaing dengan Remotion. Dokumentasi sekarang menyediakan integrasi `@remotion/gsap` yang menyinkronkan timeline dengan frame. Periksa kompatibilitas versi proyek sebelum memakai API integrasi tersebut. Hindari menjalankan ticker independen dalam render video.

Jangan menambah Three.js atau Blender hanya karena terlihat lebih canggih. Gunakan bila perlu parallax/3D nyata, perputaran objek, lighting, atau rig yang tidak cocok dibuat sebagai layer 2D. Untuk visual flat berperspektif, layering dan artwork 2D sering sudah cukup.

## Dokumentasi primer

- [Remotion: konsep frame](https://www.remotion.dev/docs/idea) — model dasar video dari frame.
- [Animasi properti](https://www.remotion.dev/docs/animating-properties) — animasi yang mengikuti frame.
- [Integrasi GSAP](https://www.remotion.dev/docs/gsap) dan [useGsapTimeline](https://www.remotion.dev/docs/gsap/use-gsap-timeline) — gunakan hanya API yang tersedia pada versi terpasang.
- [Render CLI](https://www.remotion.dev/docs/cli/render) — argumen render dan codec.
- [Lisensi Remotion](https://www.remotion.dev/license) — ada syarat pemakaian; jangan menyebutnya bebas lisensi untuk semua organisasi.
- [GSAP timeline seek](https://gsap.com/docs/v3/GSAP/Timeline/seek%28%29/) — lompat waktu, dengan callback disupresi secara default.
- [Bang Motion, repository pembuat](https://github.com/bangtutorial/bang-motion) — identitas dan cakupan skill komunitas. Skill motion-designer ini ditulis mandiri, tidak memerlukan pemasangannya.
- [Motion Canvas quickstart](https://motioncanvas.io/docs/quickstart/) dan [rendering](https://motioncanvas.io/docs/rendering/) — setup dan ekspor.
- [Adobe: scripting After Effects](https://helpx.adobe.com/after-effects/desktop/automate-in-after-effects/automate-animation/scripts.html) — dukungan scripting resmi.
