"""Romcom Short (VO Indo, Ready Script): Si kembar ini rebutan jadi PACARKU!

Hook 3 detik pertama (SKILL.md 1.1):
a) Gambar pertama: MC duduk di meja kelas sore hari diapit si kembar (Mila di kiri, Maya di kanan) yang menarik kedua lengannya ke arah berlawanan sementara MC pasrah menatap kamera.
b) Pertanyaan penonton: Kenapa dua cewek kembar rebutan jadi pacar satu cowok di kelas kosong?
c) Tanpa suara? Ya. Tarik-menarik lengan kiri-kanan + ekspresi pasrah MC langsung terbaca jelas.

Peta baris timeline -> beat (VO asli: 45.41 detik / 1363 frame @ 30fps):
- Baris 1 (0-3 dtk)       : b1          (Hook: MC duduk diapit si kembar menarik lengan kiri-kanan)
- Baris 2 (3-6 dtk)       : b2-b3       (Kelas sore kosong, NPC keluar pintu belakang, si kembar maju menarik lengan)
- Baris 3 (6-11 dtk)      : b4-b5       (Close-up Mila jago masak -> cut Maya nunjuk diri & menantang, MC lirik kiri-kanan)
- Baris 4 (11-16 dtk)     : b6-b8       (Kedua wajah mendekat -> MC mundur curiga kalah taruhan & cari kamera tersembunyi)
- Baris 5 (16-20 dtk)     : b9-w2       (Si kembar berhenti senyum & kesal -> TAMPAR! dua buku tulis menepuk bahu -> ADUH!)
- Baris 6 (20-25 dtk)     : b11-b12     (Maya menyodorkan polaroid lama -> Insert depan foto bertiga saat kecil di taman bermain)
- Baris 7 (25-29 dtk)     : b13-b14     (Maya/Mila balik polaroid -> Insert tulisan spidol belakang -> MC melotot)
- Baris 8 (29-35 dtk)     : w3-b17      ("TUNGGU!" MC bela diri -> Mila muka datar -> Maya angkat jari minta pilihan)
- Baris 9 (35-40 dtk)     : b18-b20     (MC membeku lirik kiri-kanan -> si kembar saling lirik -> senyum jahil mendekat)
- Baris 10 (40-44.88 dtk) : b21-b22     (Mila & Maya bagi jadwal hari ganjil/genap, gandeng lagi, punchline MC bengong ke kamera)

Peta tempat -> location (Studio ShortFix):
- Kelas sore hari -> `classroom` (-176.0, 47.45, -419.5, LookVector=(-1, 0, 0), Brookhaven High School)
- Insert makro Polaroid 2 sisi -> `hallway` (-176.0, 118.0, -419.5, HeroPolaroidStage: depan screenshot taman bermain + belakang tulisan spidol)
"""
import math

from shorts.scene import (  # noqa: F401
    HALF, OFF, close_up, cover, ecu, face, fx, glide, hold, insert, kf, low_angle, medium, ots, pose_pull, pose_pulled,
    profile, push_in, shot, snap, split_shots, wide,
)

TITLE = "Si kembar ini rebutan jadi PACARKU!"
STYLE = "romcom"
LANG = "id"
VO = "recorded"
CAPTIONS = False
ENV_VERSION = "v4"
LOOK = {"dof": 0, "bloom": 0.12, "grade": "warm", "motionBlur": 0}

# 1. NASKAH VO (persis kata per kata, satu narator -> semua speaker = "mc")
BEATS = [
    # Baris 1 — Hook
    {"id": "b1", "speaker": "mc", "para": True, "shout": True,
     "text": "Si kembar ini rebutan jadi PACARKU!"},

    # Baris 2 — Kelas sepi + kepung + tarik lengan
    {"id": "b2", "speaker": "mc", "para": True,
     "text": "Kelas sudah sepi sore itu, mereka mengepungku."},
    {"id": "b3", "speaker": "mc",
     "text": "Dua lenganku langsung ditarik kiri dan kanan."},

    # Baris 3 — Mila & Maya menggoda kompetitif
    {"id": "b4", "speaker": "mc", "para": True,
     "text": "Pilih aku aja, aku lebih jago masak."},
    {"id": "b5", "speaker": "mc",
     "text": "Jangan, aku yang pertama kali nyimpen rahasiamu!"},

    # Baris 4 — Wajah mendekat -> mundur curiga kalah taruhan & cari kamera
    {"id": "b6", "speaker": "mc", "para": True,
     "text": "Wajah mereka makin dekat ke arahku."},
    {"id": "b7", "speaker": "mc",
     "text": "Kalian pasti kalah taruhan kelas, ya?"},
    {"id": "b8", "speaker": "mc",
     "text": "Mana kamera tersembunyinya?!"},

    # Baris 5 — Memerah kesal -> TAMPAR! dua buku -> ADUH!
    {"id": "b9", "speaker": "mc", "para": True,
     "text": "Wajah mereka langsung memerah kesal."},
    {"id": "w1", "speaker": "mc", "shout": True,
     "text": "TAMPAR!"},
    {"id": "b10", "speaker": "mc",
     "text": "Dua buku tulis melayang bareng!"},
    {"id": "w2", "speaker": "mc", "shout": True,
     "text": "ADUH!"},

    # Baris 6 — Polaroid lama & foto bertiga di taman bermain
    {"id": "b11", "speaker": "mc", "para": True,
     "text": "Lihat foto polaroid lama ini dulu!"},
    {"id": "b12", "speaker": "mc",
     "text": "Foto kami bertiga di taman bermain."},

    # Baris 7 — Balik polaroid & tulisan spidol
    {"id": "b13", "speaker": "mc", "para": True,
     "text": "Baca tulisan spidol di belakangnya, nih!"},
    {"id": "b14", "speaker": "mc",
     "text": "Nanti kalau gede, aku jagain kalian berdua."},

    # Baris 8 — Saling balas cepat
    {"id": "w3", "speaker": "mc", "para": True, "shout": True,
     "text": "TUNGGU!"},
    {"id": "b15", "speaker": "mc",
     "text": "Maksudku dulu itu jagain sebagai seorang kakak!"},
    {"id": "b16", "speaker": "mc",
     "text": "Nggak ada tulisan kakak di situ."},
    {"id": "b17", "speaker": "mc",
     "text": "Jadi, cuma boleh satu yang kamu pilih!"},

    # Baris 9 — Membeku -> saling lirik -> senyum jahil mendekat
    {"id": "b18", "speaker": "mc", "para": True,
     "text": "Aku membeku bingung menatap mereka berdua."},
    {"id": "b19", "speaker": "mc",
     "text": "Mila dan Maya malah saling lirik."},
    {"id": "b20", "speaker": "mc",
     "text": "Mereka tersenyum jahil dan kompak mendekat."},

    # Baris 10 — Punchline bagi hari ganjil / genap
    {"id": "b21", "speaker": "mc", "para": True,
     "text": "Kalau memang kamu nggak bisa milih..."},
    {"id": "b22", "speaker": "mc",
     "text": "Hari ganjil aku, hari genap dia!"},
]

# 2. MUSIC + SFX (volume SFX lembut di bawah VO)
MUSIC = {
    "file": "music/Numbers.mp4",
    "under_voice": 0.022,
    "gaps": 0.048,
    "dropouts": [("b9", "w2.end"), ("b13", "w3.end")],
}
SFX = [
    ("b1", "pop", {"f": 540, "vol": 0.45}),                 # Hook tarik-menarik
    ("b3+0.2", "swish", {"vol": 0.35}),                     # Tarikan lengan kiri-kanan
    ("b4+0.2", "sparkle", {"vol": 0.35}),                   # Mila menggoda
    ("b5+0.1", "pop", {"f": 600, "vol": 0.38}),             # Maya memotong
    ("b7", "thud", {"vol": 0.30}),                          # Kursi berderit saat MC mundur
    ("b9", "riser", {"dur": 0.9, "vol": 0.35}),             # Si kembar kesal
    ("w1", "impact", {"vol": 0.50}),                        # TAMPAR! tepukan buku
    ("b10", "swish", {"vol": 0.40}),                        # Dua buku melayang bareng
    ("w2", "thud", {"vol": 0.45}),                          # ADUH!
    ("b11", "swish", {"vol": 0.35}),                        # Kertas polaroid disodorkan
    ("b12", "reveal", {"vol": 0.42}),                       # Insert foto taman bermain
    ("b13", "swish", {"vol": 0.35}),                        # Kertas polaroid dibalik
    ("b14+1.6", "bell_low", {"vol": 0.38}),                 # MC melotot baca janji
    ("w3", "impact", {"vol": 0.45}),                        # TUNGGU!
    ("b16", "pop", {"f": 420, "vol": 0.35}),                # Jawaban datar Mila
    ("b18", "bell_low", {"vol": 0.32}),                     # MC membeku
    ("b19", "sparkle", {"vol": 0.35}),                      # Saling lirik jahil
    ("b21", "sparkle", {"vol": 0.40}),                      # Mulai bagi jadwal
    ("b22+0.5", "pop", {"f": 560, "vol": 0.42}),            # Punchline hari ganjil/genap
]

# 3. CAST (mapped ke klon Studio di workspace.ShortsCast: MC_Ori_4_Denim, Anby_3_Casual, Miyabi_3_Hoodie, batelg_4, luthfi_123461, alswira, MPS09666)
CAST = {
    "kbr_mc": "mc",
    "kbr_mila": "anby",
    "kbr_mila_book": {"extends": "anby"},
    "kbr_maya": "miyabi",
    "kbr_maya_book": {"extends": "miyabi"},
    "kbr_maya_polaroid": {"extends": "miyabi"},
    "kbr_npc1": "murid_teman",
    "kbr_npc2": "siswa_nerd",
    "kbr_npc3": "murid_girl",
    "kbr_npc4": "murid_teman",
}


def hold_p(a, b, pos, ry, anim, expr, pose=None, look=None, reach=None):
    return [
        kf(a, pos, ry, anim, expr, pose=pose, look=look, reach=reach),
        kf(b, pos, ry, anim, expr, pose=pose, look=look, reach=reach),
    ]


# 4. SCENES (disinkronkan dengan timing asli vo.mp3: 1363 frames / 45.41s)
def scenes(T):
    B, E, END, W = T.B, T.E, T.END, T.word

    # Posisi panggung `classroom` di kursi & meja kelas ASLI Brookhaven (-164.88, 47.45, -421.36, LookVector=+X -> +Z menghadap papan tulis!)
    # MC duduk di kursi asli menghadap papan tulis (+Z) searah semua meja lain; Y=0.85 menempatkan kepala MC di y=3.83
    MC_SIT = [0.0, 0.85, 0.05]
    MC_BACK = [0.0, 0.85, -0.55]

    # Si kembar mengapit kiri & kanan meja asli MC di lorong terbuka (meja tetangga di X=-6.75 dan +7.25)
    MILA_G = [-2.65, 0.0, 0.45]
    MAYA_G = [2.65, 0.0, 0.45]
    MILA_S = [-2.95, 0.0, 0.78]
    MAYA_S = [2.95, 0.0, 0.78]
    # Mulai agak di belakang Z MC (-1.6) agar saat berjalan mengepung wajah mereka menghadap depan (+Z) ke kamera!
    MILA_OUT = [-3.60, 0.0, -1.60]
    MAYA_OUT = [3.60, 0.0, -1.60]
    MILA_CLOSE = [-2.65, 0.0, 0.42]
    MAYA_CLOSE = [2.65, 0.0, 0.42]

    # Sudut hadap terbuka (3/4 front) agar kedua mata & ekspresi selalu jelas ke kamera
    F_MILA_MC = 0.52
    F_MAYA_MC = -0.52
    F_MILA_OPEN = 0.24
    F_MAYA_OPEN = -0.24

    # Pose tarik-menarik lengan yang rapi (lengan dalam mengarah ke MC, lengan luar natural, tidak memelintir torso!)
    POSE_MC_PULL_L = {"torsoRotZ": -8, "neckRotZ": 5, "rShoulderX": -24, "rShoulderZ": 44, "lShoulderX": -24, "lShoulderZ": -44}
    POSE_MC_PULL_R = {"torsoRotZ": 8, "neckRotX": -5, "rShoulderX": -24, "rShoulderZ": 44, "lShoulderX": -24, "lShoulderZ": -44}
    POSE_MC_HOLD = {"torsoRotX": -4, "rShoulderX": -20, "rShoulderZ": 40, "lShoulderX": -20, "lShoulderZ": -40}
    POSE_MILA_PULL = {"torsoRotX": -6, "lShoulderX": -18, "lShoulderZ": -62, "rShoulderX": -14, "rShoulderZ": 10}
    POSE_MAYA_PULL = {"torsoRotX": -6, "rShoulderX": -18, "rShoulderZ": 62, "lShoulderX": -14, "lShoulderZ": -10}

    # Helper kamera 9:16 — jarak trio 13.4-14.2 agar ketiga tokoh muat utuh di strip vertikal 9:16!
    def cam_trio(a, b, d0=13.8, d1=12.8, fov=50, y=4.45, ty=3.55, roll=0, cx=0.0, shake=0):
        return shot(a, b, [cx, y, d0], [cx * 0.8, y - 0.05, d1], [-0.1, ty, 0.4], [-0.1, ty, 0.4], fov=fov, roll=roll, shake=shake)

    def cam_mc(a, b, pos=MC_SIT, d0=6.2, d1=5.4, fov=43, y=4.05, ty=3.70, x_off=0.0, roll=0, shake=0):
        return shot(a, b, [pos[0] + x_off, y, pos[2] + d0], [pos[0] + x_off * 0.7, y, pos[2] + d1],
                    [pos[0], ty, pos[2]], [pos[0], ty, pos[2]], fov=fov, roll=roll, shake=shake)

    def cam_mila(a, b, pos=MILA_G, d0=5.8, d1=5.1, fov=42, y=4.35, ty=4.15, roll=0):
        # Ambil dari depan-dalam kiri (pos.x + 0.45, masih jauh dari MC) -> 3/4 wajah Mila penuh menghadap kamera!
        return shot(a, b, [pos[0] + 0.45, y, pos[2] + d0], [pos[0] + 0.35, y, pos[2] + d1],
                    [pos[0], ty, pos[2]], [pos[0], ty, pos[2]], fov=fov, roll=roll)

    def cam_maya(a, b, pos=MAYA_G, d0=5.8, d1=5.1, fov=42, y=4.35, ty=4.15, roll=0):
        # Ambil dari depan-dalam kanan (pos.x - 0.45, masih jauh dari MC) -> 3/4 wajah Maya penuh (bukan profil samping)!
        return shot(a, b, [pos[0] - 0.45, y, pos[2] + d0], [pos[0] - 0.35, y, pos[2] + d1],
                    [pos[0], ty, pos[2]], [pos[0], ty, pos[2]], fov=fov, roll=roll)

    # =========================================================================
    # SCENE 1 — HOOK + KELAS SEPI + NPC KELUAR + KEPUNG & TARIK (Baris 1-2: b1-b3, 0 .. 213)
    # =========================================================================
    s1_end = B["b4"]  # 213
    f_pacar = max(28, min(36, W("b1", "PACARKU") - 2))
    f_kepung = max(B["b2"] + 42, W("b2", "mengepungku") - 4)
    f_tarik_r = B["b3"] + 34
    s1 = {
        "id": "s1_hook_surround",
        "location": "classroom",
        "startFrame": 0,
        "endFrame": s1_end,
        "cameraShots": [
            # 0..f_pacar: Frame 1 langsung medium 3-shot MC duduk diapit si kembar menarik kedua lengannya!
            cam_trio(0, f_pacar, d0=14.0, d1=13.0, fov=50, y=4.45, ty=3.55, roll=-2),
            # f_pacar..b2: Snap ke wajah pasrah MC saat kata "PACARKU!"
            cam_mc(f_pacar, B["b2"], MC_SIT, d0=6.2, d1=4.8, fov=43, y=4.05, ty=3.75, roll=3, shake=0.04),
            # b2..f_kepung: Wide kelas sore yang kosong saat INDO8287 & Bian8769 berjalan melintas depan kelas menuju pintu kanan-depan (jelas di frame 9:16!)
            shot(B["b2"], f_kepung, [-1.8, 5.5, 16.2], [-0.4, 5.1, 14.8], [1.4, 3.4, 2.2], [0.2, 3.5, 0.8], fov=56),
            # f_kepung..b3: Medium kembali ke MC saat Mila & Maya maju mengepung dari kiri & kanan meja
            cam_trio(f_kepung, B["b3"], d0=14.2, d1=13.0, fov=50, y=4.45, ty=3.55),
            # b3..f_tarik_r: Tarikan kiri (Mila menarik + MC sikunya merapat kaget)
            shot(B["b3"], f_tarik_r, [-1.4, 4.3, 9.2], [-1.2, 4.3, 8.2], [-1.3, 3.65, 0.4], [-1.3, 3.65, 0.4], fov=47, roll=-2),
            # f_tarik_r..s1_end: Tarikan kanan (Maya menarik)
            shot(f_tarik_r, s1_end, [1.3, 4.3, 9.2], [1.1, 4.3, 8.2], [1.1, 3.65, 0.4], [1.1, 3.65, 0.4], fov=47, roll=2),
        ],
        "characters": {
            "kbr_mc": [
                kf(0, MC_SIT, 0.0, "sit", "deadpan", pose=POSE_MC_PULL_L),
                kf(f_pacar, MC_SIT, 0.0, "sit", "panic", pose=POSE_MC_PULL_R),
                kf(B["b2"], MC_SIT, 0.0, "sit", "deadpan", pose={"rShoulderX": -24, "lShoulderX": -24}),
                kf(f_kepung, MC_SIT, 0.0, "sit", "shocked", pose={"rShoulderX": -45, "lShoulderX": -45, "rShoulderZ": -18, "lShoulderZ": 18}),
                kf(B["b3"], MC_SIT, 0.0, "sit", "panic", pose=POSE_MC_PULL_L),
                kf(f_tarik_r, MC_SIT, 0.0, "sit", "panic", pose=POSE_MC_PULL_R),
                kf(s1_end, MC_SIT, 0.0, "sit", "shocked", pose=POSE_MC_HOLD),
            ],
            "kbr_mila": [
                kf(0, MILA_G, F_MILA_OPEN, "idle", "smile", pose=POSE_MILA_PULL),
                kf(B["b2"] - 1, MILA_G, F_MILA_OPEN, "idle", "laugh", pose=POSE_MILA_PULL),
                kf(B["b2"], MILA_OUT, face(MILA_OUT, MILA_G), "walk", "smile"),
                kf(f_kepung, MILA_OUT, face(MILA_OUT, MILA_G), "walk", "smile"),
                kf(B["b3"], MILA_G, F_MILA_OPEN, "idle", "cool", pose=POSE_MILA_PULL),
                kf(s1_end, MILA_G, F_MILA_OPEN, "idle", "smile", pose=POSE_MILA_PULL),
            ],
            "kbr_maya": [
                kf(0, MAYA_G, F_MAYA_OPEN, "idle", "smile", pose=POSE_MAYA_PULL),
                kf(B["b2"] - 1, MAYA_G, F_MAYA_OPEN, "idle", "laugh", pose=POSE_MAYA_PULL),
                kf(B["b2"], MAYA_OUT, face(MAYA_OUT, MAYA_G), "walk", "smile"),
                kf(f_kepung, MAYA_OUT, face(MAYA_OUT, MAYA_G), "walk", "smile"),
                kf(B["b3"], MAYA_G, F_MAYA_OPEN, "idle", "cool", pose=POSE_MAYA_PULL),
                kf(s1_end, MAYA_G, F_MAYA_OPEN, "idle", "smile", pose=POSE_MAYA_PULL),
            ],
            # NPC batelg_4, luthfi_123461, alswira berjalan melintas lorong depan meja MC menuju pintu kanan-depan agar JELAS di kamera 9:16!
            "kbr_npc1": [
                kf(0, OFF, 0.0, "idle", "smile"),
                kf(B["b2"] - 1, OFF, 0.0, "idle", "smile"),
                kf(B["b2"], [0.2, 0.0, 6.2], face([0.2, 0, 6.2], [9.0, 0, 10.6]), "walk", "smile"),
                kf(f_kepung - 4, [9.0, 0.0, 10.6], face([0.2, 0, 6.2], [9.0, 0, 10.6]), "walk", "smile"),
                kf(f_kepung, OFF, 0.0, "idle", "smile"),
                kf(s1_end, OFF, 0.0, "idle", "smile"),
            ],
            "kbr_npc2": [
                kf(0, OFF, 0.0, "idle", "deadpan"),
                kf(B["b2"] - 1, OFF, 0.0, "idle", "deadpan"),
                kf(B["b2"], [-3.2, 0.0, 5.6], face([-3.2, 0, 5.6], [5.6, 0, 9.6]), "walk", "deadpan"),
                kf(f_kepung - 4, [5.6, 0.0, 9.6], face([-3.2, 0, 5.6], [5.6, 0, 9.6]), "walk", "deadpan"),
                kf(f_kepung, OFF, 0.0, "idle", "deadpan"),
                kf(s1_end, OFF, 0.0, "idle", "deadpan"),
            ],
            "kbr_npc3": [
                kf(0, OFF, 0.0, "idle", "smile"),
                kf(B["b2"] - 1, OFF, 0.0, "idle", "smile"),
                kf(B["b2"], [-6.4, 0.0, 6.4], face([-6.4, 0, 6.4], [2.2, 0, 8.8]), "walk", "smile"),
                kf(f_kepung - 4, [2.2, 0.0, 8.8], face([-6.4, 0, 6.4], [2.2, 0, 8.8]), "walk", "smile"),
                kf(f_kepung, OFF, 0.0, "idle", "smile"),
                kf(s1_end, OFF, 0.0, "idle", "smile"),
            ],
            "kbr_npc4": [
                kf(0, OFF, 0.0, "idle", "smile"),
                kf(B["b2"] - 1, OFF, 0.0, "idle", "smile"),
                kf(B["b2"], [-1.5, 0.0, 8.2], face([-1.5, 0, 8.2], [7.2, 0, 12.2]), "walk", "smile"),
                kf(f_kepung - 4, [7.2, 0.0, 12.2], face([-1.5, 0, 8.2], [7.2, 0, 12.2]), "walk", "smile"),
                kf(f_kepung, OFF, 0.0, "idle", "smile"),
                kf(s1_end, OFF, 0.0, "idle", "smile"),
            ],
        },
        "vfx": [
            fx("exclaim", 10, f_pacar + 10, actor="kbr_mc"),
            fx("hearts", 16, B["b2"], actor="kbr_mila"),
            fx("sweat", f_kepung, s1_end, actor="kbr_mc"),
        ],
    }

    # =========================================================================
    # SCENE 2 — MENGGODA KOMPETITIF & WAJAH MENDEKAT (Baris 3-4a: b4-b6, 213 .. 402)
    # =========================================================================
    s2_end = B["b7"]  # 402
    f_mila_mid = B["b4"] + 30
    f_maya_mid = B["b5"] + 34
    f_dekat_mid = B["b6"] + 30
    s2 = {
        "id": "s2_tease_lean",
        "location": "classroom",
        "startFrame": s1_end,
        "endFrame": s2_end,
        "cameraShots": [
            # b4: Close-up Mila tersenyum percaya diri menawarkan jago masak (3/4 depan)
            cam_mila(B["b4"], f_mila_mid, MILA_G, d0=5.8, d1=5.0, fov=42, y=4.35, roll=2),
            # MC menoleh ke kiri (Mila) lalu canggung
            cam_mc(f_mila_mid, B["b5"], MC_SIT, d0=5.8, d1=5.1, fov=43, y=4.05, ty=3.70, x_off=-0.4),
            # b5: Cut ke Maya menunjuk diri sendiri & menantang Mila (3/4 depan penuh!)
            cam_maya(B["b5"], f_maya_mid, MAYA_G, d0=5.8, d1=5.0, fov=42, y=4.35, roll=-2),
            # MC langsung menoleh ke kanan (Maya) bingung
            cam_mc(f_maya_mid, B["b6"], MC_SIT, d0=5.8, d1=5.1, fov=43, y=4.05, ty=3.70, x_off=0.4),
            # b6: Kedua wajah mendekat ke arah MC (push-in 3-shot)
            cam_trio(B["b6"], f_dekat_mid, d0=13.2, d1=11.6, fov=48, y=4.4, ty=3.65),
            # Close-up MC makin gugup berkeringat
            cam_mc(f_dekat_mid, s2_end, MC_SIT, d0=5.2, d1=4.4, fov=41, y=4.05, ty=3.75, roll=-2),
        ],
        "characters": {
            "kbr_mc": [
                kf(s1_end, MC_SIT, -0.35, "sit", "shocked", pose={"neckRotY": -20, "rShoulderX": -25, "lShoulderX": -25}),
                kf(B["b5"] - 1, MC_SIT, -0.35, "sit", "shocked", pose={"neckRotY": -20}),
                kf(B["b5"], MC_SIT, 0.35, "sit", "panic", pose={"neckRotY": 20}),
                kf(B["b6"] - 1, MC_SIT, 0.35, "sit", "panic", pose={"neckRotY": 20}),
                kf(B["b6"], MC_SIT, 0.0, "sit", "panic", pose={"torsoRotX": -12, "neckRotX": -8}),
                kf(s2_end, MC_SIT, 0.0, "sit", "panic", pose={"torsoRotX": -16, "neckRotX": -10}),
            ],
            "kbr_mila": [
                kf(s1_end, MILA_G, F_MILA_OPEN, "rb_ngobrol", "smile", pose={"torsoRotX": 8, "neckRotZ": 8}),
                kf(B["b5"] - 1, MILA_G, F_MILA_OPEN, "idle", "laugh", pose={"torsoRotX": 10, "neckRotZ": 8}),
                kf(B["b5"], MILA_G, F_MILA_MC, "idle", "angry", pose={"torsoRotX": 4}, look="kbr_maya"),
                kf(B["b6"], MILA_CLOSE, F_MILA_MC, "idle", "cool", pose={"torsoRotX": 18}, look="kbr_mc"),
                kf(s2_end, MILA_CLOSE, F_MILA_MC, "idle", "smile", pose={"torsoRotX": 22}, look="kbr_mc"),
            ],
            "kbr_maya": [
                kf(s1_end, MAYA_G, F_MAYA_MC, "idle", "cool", look="kbr_mila"),
                kf(B["b5"], MAYA_G, F_MAYA_OPEN, "rb_tunjuk", "cool", pose={"torsoRotX": 8, "rShoulderX": -65}),
                kf(f_maya_mid, MAYA_G, F_MAYA_OPEN, "idle", "smile", pose={"torsoRotX": 10}),
                kf(B["b6"], MAYA_CLOSE, F_MAYA_MC, "idle", "cool", pose={"torsoRotX": 18}, look="kbr_mc"),
                kf(s2_end, MAYA_CLOSE, F_MAYA_MC, "idle", "smile", pose={"torsoRotX": 22}, look="kbr_mc"),
            ],
        },
        "vfx": [
            fx("hearts", B["b4"] + 4, B["b5"] - 2, actor="kbr_mila"),
            fx("sparkle", B["b5"] + 4, B["b6"] - 2, actor="kbr_maya"),
            fx("sweat", B["b6"], s2_end, actor="kbr_mc"),
        ],
    }

    # =========================================================================
    # SCENE 3 — CURIGA TARUHAN -> KESAL -> TAMPAR DUA BUKU -> ADUH! (Baris 4b-5: b7-w2, 402 .. 628)
    # =========================================================================
    s3_end = B["b11"]  # 628
    f_taruhan_mid = B["b7"] + 26
    f_kesal_maya = B["b9"] + 29
    f_buku_slap = B["b10"] + 8
    f_aduh = B["w2"] - 6  # 612
    s3 = {
        "id": "s3_suspicion_bookslap",
        "location": "classroom",
        "startFrame": s2_end,
        "endFrame": s3_end,
        "cameraShots": [
            # b7: MC mundur curiga ("Kalian pasti kalah taruhan kelas, ya?")
            cam_trio(B["b7"], f_taruhan_mid, d0=13.2, d1=14.0, fov=50, y=4.45, ty=3.55),
            cam_mc(f_taruhan_mid, B["b8"], MC_BACK, d0=6.0, d1=5.2, fov=43, y=4.0, ty=3.65, roll=-2),
            # b8: Melongok ke bawah meja & sudut kelas mencari kamera tersembunyi!
            shot(B["b8"], B["b9"], [1.8, 3.6, 6.4], [-1.8, 4.1, 6.0], [-0.1, 3.3, 0.2], [-0.1, 3.7, -0.4], fov=46, roll=3),
            # b9: Si kembar berhenti tersenyum, memerah kesal (Mila lalu Maya)
            cam_mila(B["b9"], f_kesal_maya, MILA_S, d0=5.6, d1=4.9, fov=42, y=4.35, roll=-2),
            cam_maya(f_kesal_maya, B["w1"], MAYA_S, d0=5.6, d1=4.9, fov=42, y=4.35, roll=2),
            # w1: TAMPAR! Buku tulis diangkat tinggi di tangan DALAM tepat di atas bahu kiri & kanan MC!
            cam_trio(B["w1"], f_buku_slap, d0=13.2, d1=12.0, fov=49, y=4.55, ty=3.70, roll=4, shake=0.09),
            # b10: Tepukan komedi dua buku tulis bareng ke bahu kiri & kanan MC!
            cam_trio(f_buku_slap, f_aduh, d0=12.2, d1=13.0, fov=49, y=4.45, ty=3.60, roll=-3, shake=0.07),
            # w2: ADUH! MC meringis mengangkat tangan menyerah!
            cam_mc(f_aduh, s3_end, MC_BACK, d0=5.4, d1=4.6, fov=42, y=4.0, ty=3.65, roll=3, shake=0.06),
        ],
        "characters": {
            "kbr_mc": [
                kf(s2_end, MC_SIT, 0.0, "sit", "shocked", pose={"torsoRotX": -10}),
                kf(f_taruhan_mid, MC_BACK, 0.0, "sit", "angry", pose={"rShoulderX": -75, "torsoRotX": -6}),
                kf(B["b8"], MC_BACK, -0.30, "sit", "panic", pose={"torsoRotX": 22, "neckRotY": -32}),
                kf(B["b8"] + 18, MC_BACK, 0.30, "sit", "panic", pose={"torsoRotX": 14, "neckRotY": 32}),
                kf(B["b9"], MC_BACK, 0.0, "sit", "shocked", pose={"torsoRotX": -8}),
                kf(B["w1"], MC_BACK, 0.0, "sit", "panic", pose={"torsoRotX": -14, "rShoulderX": -100, "lShoulderX": -100}),
                kf(f_buku_slap, MC_BACK, 0.0, "sit", "panic", pose={"torsoRotX": 18, "neckRotX": 20, "rShoulderX": -120, "lShoulderX": -120}),
                kf(f_aduh, MC_BACK, 0.0, "sit", "panic", pose={"torsoRotX": -8, "rShoulderX": -145, "lShoulderX": -145}),
                kf(s3_end, MC_BACK, 0.0, "sit", "panic", pose={"rShoulderX": -140, "lShoulderX": -140}),
            ],
            "kbr_mila": [
                kf(s2_end, MILA_S, F_MILA_MC, "idle", "deadpan", look="kbr_mc"),
                kf(B["b9"], MILA_S, F_MILA_OPEN, "rb_marah", "angry", pose={"torsoRotX": 6}),
                kf(B["w1"] - 1, MILA_S, F_MILA_OPEN, "rb_marah", "angry"),
                kf(B["w1"], OFF, 0.0, "idle", "angry"),
                kf(s3_end, OFF, 0.0, "idle", "angry"),
            ],
            "kbr_maya": [
                kf(s2_end, MAYA_S, F_MAYA_MC, "idle", "deadpan", look="kbr_mc"),
                kf(B["b9"], MAYA_S, F_MAYA_OPEN, "rb_marah", "angry", pose={"torsoRotX": 6}),
                kf(B["w1"] - 1, MAYA_S, F_MAYA_OPEN, "rb_marah", "angry"),
                kf(B["w1"], OFF, 0.0, "idle", "angry"),
                kf(s3_end, OFF, 0.0, "idle", "angry"),
            ],
            # Swap ke varian buku di TANGAN DALAM (Mila: Left Arm, Maya: Right Arm) -> menepuk bahu kiri & kanan MC!
            "kbr_mila_book": [
                kf(s2_end, OFF, 0.0, "idle", "angry"),
                kf(B["w1"] - 1, OFF, 0.0, "idle", "angry"),
                kf(B["w1"], MILA_G, F_MILA_MC, "idle", "angry", pose={"lShoulderX": -155, "lShoulderZ": -14, "torsoRotX": -10}),
                kf(f_buku_slap, MILA_G, F_MILA_MC, "idle", "angry", pose={"lShoulderX": -76, "lShoulderZ": -28, "torsoRotX": 14}),
                kf(s3_end, MILA_S, F_MILA_MC, "idle", "angry", pose={"lShoulderX": -38}),
            ],
            "kbr_maya_book": [
                kf(s2_end, OFF, 0.0, "idle", "angry"),
                kf(B["w1"] - 1, OFF, 0.0, "idle", "angry"),
                kf(B["w1"], MAYA_G, F_MAYA_MC, "idle", "angry", pose={"rShoulderX": -155, "rShoulderZ": 14, "torsoRotX": -10}),
                kf(f_buku_slap, MAYA_G, F_MAYA_MC, "idle", "angry", pose={"rShoulderX": -76, "rShoulderZ": 28, "torsoRotX": 14}),
                kf(s3_end, MAYA_S, F_MAYA_MC, "idle", "angry", pose={"rShoulderX": -38}),
            ],
        },
        "vfx": [
            fx("question", B["b7"], B["b9"], actor="kbr_mc"),
            fx("anger", B["b9"], B["w1"], actor="kbr_mila"),
            fx("anger", f_kesal_maya, B["w1"], actor="kbr_maya"),
            fx("impact", B["w1"], B["w1"] + 16, actor="kbr_mc"),
            fx("flash", B["w1"], B["w1"] + 5),
            fx("impact", f_buku_slap, f_aduh, actor="kbr_mc"),
        ],
    }

    # =========================================================================
    # SCENE 4 — MAYA MENYODORKAN POLAROID LAMA (Baris 6a: b11, 628 .. 683)
    # =========================================================================
    s4_end = B["b12"]  # 683
    f_pol_mid = s3_end + 30
    s4 = {
        "id": "s4_polaroid_offer",
        "location": "classroom",
        "startFrame": s3_end,
        "endFrame": s4_end,
        "cameraShots": [
            # Maya menyodorkan polaroid ke depan MC (3/4 depan)
            cam_maya(s3_end, f_pol_mid, MAYA_G, d0=6.2, d1=5.3, fov=43, y=4.35),
            # MC menatap foto di tangan Maya mulai mengenali
            cam_mc(f_pol_mid, s4_end, MC_SIT, d0=5.8, d1=5.0, fov=43, y=4.05, ty=3.70, x_off=0.45),
        ],
        "characters": {
            "kbr_mc": [
                kf(s3_end, MC_SIT, 0.35, "sit", "shocked", pose={"neckRotY": 16}),
                kf(s4_end, MC_SIT, 0.35, "sit", "deadpan", pose={"torsoRotX": 10, "neckRotY": 18}),
            ],
            "kbr_mila": hold_p(s3_end, s4_end, MILA_S, F_MILA_MC, "idle", "cool", look="kbr_mc"),
            "kbr_maya_polaroid": [
                kf(s3_end, MAYA_G, F_MAYA_OPEN, "idle", "cool", pose={"rShoulderX": -92, "torsoRotX": 8}),
                kf(s4_end, MAYA_G, F_MAYA_OPEN, "idle", "smile", pose={"rShoulderX": -96, "torsoRotX": 10}),
            ],
        },
    }

    # =========================================================================
    # SCENE 5 — HERO INSERT DEPAN POLAROID TAMAN BERMAIN (Baris 6b: b12, 683 .. 734) @ hallway
    # =========================================================================
    s5_end = B["b13"]  # 734
    s5 = {
        "id": "s5_polaroid_front",
        "location": "hallway",
        "startFrame": s4_end,
        "endFrame": s5_end,
        "cameraShots": [
            # Push-in halus pada foto Polaroid asli screenshot MC kecil, Mila kecil & Maya kecil di taman bermain!
            shot(s4_end, s5_end, [0.0, 3.12, 6.2], [0.0, 3.08, 5.25], [0.0, 3.08, 0.0], [0.0, 3.08, 0.0], fov=44),
        ],
        "characters": {},
        "vfx": [fx("sparkle", s4_end + 4, s5_end - 4, at=[0.0, 3.2, 0.4])],
    }

    # =========================================================================
    # SCENE 6 — MAYA MEMBALIK POLAROID & MILA MENYURUH BACA (Baris 7a: b13, 734 .. 786)
    # =========================================================================
    s6_end = B["b14"]  # 786
    f_flip_mid = s5_end + 26
    s6 = {
        "id": "s6_flip_polaroid",
        "location": "classroom",
        "startFrame": s5_end,
        "endFrame": s6_end,
        "cameraShots": [
            # Maya membalik polaroid & Mila menunjuk tulisan di belakangnya
            cam_trio(s5_end, f_flip_mid, d0=13.2, d1=12.2, fov=48, y=4.45, ty=3.60),
            # Close-up Mila menunjuk dengan senyum penuh kemenangan
            cam_mila(f_flip_mid, s6_end, MILA_G, d0=5.6, d1=4.9, fov=42, y=4.35, roll=2),
        ],
        "characters": {
            "kbr_mc": [
                kf(s5_end, MC_SIT, 0.0, "sit", "deadpan", pose={"torsoRotX": 14}),
                kf(s6_end, MC_SIT, 0.0, "sit", "shocked", pose={"torsoRotX": 16}),
            ],
            "kbr_mila": [
                kf(s5_end, MILA_G, F_MILA_OPEN, "rb_tunjuk", "smile", pose={"rShoulderX": -88}),
                kf(s6_end, MILA_G, F_MILA_OPEN, "point", "cool", pose={"rShoulderX": -92}),
            ],
            "kbr_maya_polaroid": hold_p(s5_end, s6_end, MAYA_G, F_MAYA_MC, "idle", "cool",
                                        pose={"rShoulderX": -92, "rShoulderY": 35}),
        },
    }

    # =========================================================================
    # SCENE 7A — HERO INSERT BELAKANG POLAROID TULISAN SPIDOL (Baris 7b: b14a, 786 .. 838) @ hallway
    # =========================================================================
    s7a_end = 838
    s7a = {
        "id": "s7a_polaroid_back",
        "location": "hallway",
        "startFrame": s6_end,
        "endFrame": s7a_end,
        "cameraShots": [
            # Kamera mendekat & menyusuri tulisan spidol "Nanti kalau gede, aku jagain kalian berdua." + jari Mila
            shot(s6_end, s7a_end, [0.25, 3.25, -5.8], [-0.15, 2.85, -4.75], [0.10, 3.18, 0.0], [-0.05, 2.88, 0.0], fov=44),
        ],
        "characters": {},
        "vfx": [],
    }

    # =========================================================================
    # SCENE 7B + 8 — MC MELOTOT -> "TUNGGU!" -> DEBAT CEPAT (Baris 7c-8: b14b-b17, 838 .. 1064)
    # =========================================================================
    s8_end = B["b18"]  # 1064
    f_tunggu = B["w3"]       # 865
    f_kakak_mid = B["b15"] + 36
    f_pilih_mid = B["b17"] + 35
    s8 = {
        "id": "s8_panic_argue",
        "location": "classroom",
        "startFrame": s7a_end,
        "endFrame": s8_end,
        "cameraShots": [
            # b14b: Cut langsung ke MC melotot setelah membaca tulisan spidol!
            cam_mc(s7a_end, f_tunggu, MC_SIT, d0=5.2, d1=4.4, fov=41, y=4.05, ty=3.75, roll=-3),
            # w3 + awal b15: "TUNGGU!" MC buru-buru menjelaskan menunjuk diri sendiri
            cam_mc(f_tunggu, f_kakak_mid, MC_SIT, d0=6.2, d1=5.2, fov=44, y=4.05, ty=3.70, roll=3, shake=0.05),
            # b15b: Wide 3-shot MC membela diri sebagai kakak di tengah kelas kosong
            cam_trio(f_kakak_mid, B["b16"], d0=15.6, d1=14.6, fov=55, y=5.2, ty=3.55),
            # b16: Mila menunjuk tulisan dengan muka datar ("Nggak ada tulisan kakak di situ.")
            cam_mila(B["b16"], B["b17"], MILA_S, d0=5.6, d1=4.9, fov=42, y=4.35, roll=-2),
            # b17a: Maya mengangkat satu tangan/jari tegas ("Jadi, cuma boleh satu...")
            cam_maya(B["b17"], f_pilih_mid, MAYA_S, d0=5.8, d1=5.0, fov=42, y=4.35, roll=2),
            # b17b: Push-in Maya meminta keputusan tegas ("...yang kamu pilih!")
            cam_maya(f_pilih_mid, s8_end, MAYA_S, d0=5.0, d1=4.4, fov=40, y=4.35),
        ],
        "characters": {
            "kbr_mc": [
                kf(s7a_end, MC_SIT, 0.0, "sit", "shocked", pose={"torsoRotX": -10}),
                kf(f_tunggu, MC_SIT, 0.0, "sit", "panic", pose={"rShoulderX": -105, "lShoulderX": -95, "torsoRotX": 8}),
                kf(B["b15"], MC_SIT, -0.25, "sit", "panic", pose={"rShoulderX": -85, "rShoulderZ": -30}),
                kf(f_kakak_mid, MC_SIT, 0.25, "sit", "panic", pose={"rShoulderX": -80, "lShoulderX": -80}),
                kf(B["b16"], MC_SIT, -0.35, "sit", "shocked", pose={"neckRotY": -18}),
                kf(B["b17"], MC_SIT, 0.35, "sit", "panic", pose={"neckRotY": 18}),
                kf(s8_end, MC_SIT, 0.0, "sit", "shocked"),
            ],
            "kbr_mila": [
                kf(s7a_end, MILA_S, F_MILA_MC, "idle", "cool", look="kbr_mc"),
                kf(B["b16"], MILA_S, F_MILA_OPEN, "rb_tunjuk", "deadpan", pose={"rShoulderX": -88}),
                kf(B["b17"], MILA_S, F_MILA_MC, "idle", "cool", look="kbr_mc"),
                kf(s8_end, MILA_S, F_MILA_MC, "idle", "cool", look="kbr_mc"),
            ],
            "kbr_maya": [
                kf(s7a_end, MAYA_S, F_MAYA_MC, "idle", "deadpan", look="kbr_mc"),
                kf(B["b17"], MAYA_S, F_MAYA_OPEN, "point", "deadpan", pose={"rShoulderX": -120}),
                kf(f_pilih_mid, MAYA_S, F_MAYA_OPEN, "idle", "cool", pose={"rShoulderX": -125, "torsoRotX": 8}),
                kf(s8_end, MAYA_S, F_MAYA_MC, "idle", "cool", look="kbr_mc"),
            ],
        },
        "vfx": [
            fx("exclaim", s7a_end, f_tunggu, actor="kbr_mc"),
            fx("shockwave", f_tunggu, f_tunggu + 20, actor="kbr_mc"),
            fx("sweat", B["b16"], s8_end, actor="kbr_mc"),
        ],
    }

    # =========================================================================
    # SCENE 9 — MEMBEKU -> SALING LIRIK -> SENYUM JAHIL -> BAGI HARI GANJIL/GENAP (Baris 9-10: b18-b22, 1064 .. END)
    # =========================================================================
    f_lirik = B["b19"]        # 1130
    f_jahil = B["b20"]        # 1174
    f_jahil_mid = f_jahil + 34
    f_ganjil = B["b21"]       # 1242
    f_genap = B["b22"]        # 1292
    f_punch_hold = 1326       # 1326..1363 tahan 3 wajah + MC perlahan menatap kamera!
    s9 = {
        "id": "s9_smirk_schedule_punchline",
        "location": "classroom",
        "startFrame": s8_end,
        "endFrame": END,
        "cameraShots": [
            # b18: MC melihat kiri-kanan bingung & membeku
            cam_mc(B["b18"], B["b18"] + 34, MC_SIT, d0=5.6, d1=5.0, fov=42, y=4.05, ty=3.70),
            cam_trio(B["b18"] + 34, f_lirik, d0=15.4, d1=14.4, fov=55, y=5.1, ty=3.55),
            # b19: Si kembar saling menatap melewati MC!
            cam_trio(f_lirik, f_jahil, d0=15.2, d1=14.2, fov=55, y=5.0, ty=3.60),
            # b20: Ekspresi kesal berubah senyum jahil & kompak mendekat (kamera mendekat perlahan!)
            cam_trio(f_jahil, f_jahil_mid, d0=13.4, d1=12.4, fov=49, y=4.45, ty=3.60),
            cam_trio(f_jahil_mid, f_ganjil, d0=12.4, d1=11.6, fov=48, y=4.40, ty=3.60),
            # b21: Mila mengangkat satu jari/tangan ("Kalau memang kamu nggak bisa milih...")
            cam_mila(f_ganjil, f_genap, MILA_CLOSE, d0=5.6, d1=4.9, fov=42, y=4.35, roll=2),
            # b22a: Maya menyambung ("Hari ganjil aku, hari genap dia!")
            cam_maya(f_genap, f_punch_hold, MAYA_CLOSE, d0=5.6, d1=4.9, fov=42, y=4.35, roll=-2),
            # b22b..END: PUNCHLINE — perlambat kamera & TAHAN KETIGA WAJAH, keduanya gandeng lengan MC, MC bengong menatap kamera!
            cam_trio(f_punch_hold, END, d0=13.6, d1=12.6, fov=49, y=4.45, ty=3.60),
        ],
        "characters": {
            "kbr_mc": [
                kf(s8_end, MC_SIT, -0.35, "sit", "deadpan", pose={"neckRotY": -22}),
                kf(B["b18"] + 28, MC_SIT, 0.35, "sit", "deadpan", pose={"neckRotY": 22}),
                kf(f_lirik, MC_SIT, 0.0, "sit", "shocked"),
                kf(f_jahil, MC_SIT, 0.0, "sit", "panic", pose={"torsoRotX": -10}),
                kf(f_punch_hold, MC_SIT, 0.0, "sit", "deadpan", pose=POSE_MC_HOLD),
                kf(END, MC_SIT, 0.0, "sit", "deadpan", pose=POSE_MC_HOLD),
            ],
            "kbr_mila": [
                kf(s8_end, MILA_S, F_MILA_MC, "idle", "angry", look="kbr_mc"),
                kf(f_lirik, MILA_S, F_MILA_MC, "idle", "cool", look="kbr_maya"),
                kf(f_jahil, MILA_CLOSE, F_MILA_MC, "idle", "smile", pose={"torsoRotX": 12}, look="kbr_mc"),
                kf(f_ganjil, MILA_CLOSE, F_MILA_OPEN, "idle", "laugh", pose={"rShoulderX": -135, "neckRotZ": 8}),
                kf(f_genap, MILA_CLOSE, F_MILA_OPEN, "idle", "smile", pose=POSE_MILA_PULL),
                kf(END, MILA_CLOSE, F_MILA_OPEN, "idle", "laugh", pose=POSE_MILA_PULL),
            ],
            "kbr_maya": [
                kf(s8_end, MAYA_S, F_MAYA_MC, "idle", "angry", look="kbr_mc"),
                kf(f_lirik, MAYA_S, F_MAYA_MC, "idle", "cool", look="kbr_mila"),
                kf(f_jahil, MAYA_CLOSE, F_MAYA_MC, "idle", "smile", pose={"torsoRotX": 12}, look="kbr_mc"),
                kf(f_ganjil, MAYA_CLOSE, F_MAYA_MC, "idle", "smile", pose={"torsoRotX": 10}, look="kbr_mila"),
                kf(f_genap, MAYA_CLOSE, F_MAYA_OPEN, "idle", "laugh", pose={"lShoulderX": -135, "rShoulderX": -125, "neckRotZ": -8}),
                kf(f_punch_hold, MAYA_CLOSE, F_MAYA_OPEN, "idle", "laugh", pose=POSE_MAYA_PULL),
                kf(END, MAYA_CLOSE, F_MAYA_OPEN, "idle", "smile", pose=POSE_MAYA_PULL),
            ],
        },
        "vfx": [
            fx("sweat", B["b18"], f_lirik, actor="kbr_mc"),
            fx("sparkle", f_lirik, f_jahil + 18, actor="kbr_mila"),
            fx("hearts", f_ganjil, END, actor="kbr_maya"),
        ],
    }

    return [s1, s2, s3, s4, s5, s6, s7a, s8, s9]
