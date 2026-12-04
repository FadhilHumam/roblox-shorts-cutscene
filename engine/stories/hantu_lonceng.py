"""Romcom Short (naskah jadi, VO Indo rekaman): Gw mau pindah rumah… hantu ini malah minta ikut!

Peta baris timeline -> beat:
  Baris 1  (Hook, 0-3s)    : b1          -> hl_pintu (house)
  Baris 2  (3-14s)         : b2          -> hl_teras (plaza) -> hl_kios (shop) -> hl_pintu (house)
  Baris 3  (14-22s)        : b3-b4       -> hl_pintu (house)
  Baris 4  (22-31s)        : b5-b8       -> hl_pintu (house)
  Baris 5  (31-41s)        : b9-b10      -> hl_pintu (house)
  Baris 6  (41-49s)        : b11-b12     -> hl_makan (living_room)
  Baris 7  (49-57s)        : b13         -> hl_makan (living_room)
  Baris 8  (57-64s)        : b14         -> hl_makan (living_room)
  Baris 9  (64-74s)        : b15         -> hl_pintu (house); b16-b18 -> hl_sudut (bedroom)
  Baris 10 (74-83s)        : b19-b21     -> hl_pintu (house)
  Baris 11 (83-93s)        : b22-b23     -> hl_teras (plaza)
  Baris 12 (93-102s)       : b24-b25     -> hl_teras (plaza)
  Baris 13 (102-108s)      : b26         -> hl_rumah_baru (street)
  Baris 14 (108-115s)      : b27-b28     -> hl_rumah_baru (street)

Peta tempat -> location (Studio ShortsSets):
  house       -> hl_pintu      (RumahMc interior dekat pintu + kayu gantungan lonceng)
  plaza       -> hl_teras      (RumahMc teras depan menghadap hutan)
  shop        -> hl_kios       (Kios barang bekas di pasar desa, Shop Stand)
  living_room -> hl_makan      (RumahMc meja makan & kursi merah asli + peta dungeon baru)
  bedroom     -> hl_sudut      (RumahMc sudut penyimpanan dekat dinding — tong kayu tegak & barang pindahan)
  street      -> hl_rumah_baru (MinerHut rumah baru dekat Zone_Mine + kayu gantungan lonceng di pintu)
"""

import math as _m
from shorts.scene import (  # noqa: F401
    HALF, OFF, face, fx, kf, shot,
)

TITLE = "Gw mau pindah rumah… hantu ini malah minta ikut!"
STYLE = "romcom"
LANG = "id"
VO = "recorded"
CAPTIONS = False
ENV_VERSION = "senja"
LOOK = {"dof": 1, "bloom": 0.22, "grade": "warm", "motionBlur": 0}
MUSIC = {"file": "music/Numbers.mp4", "volume": 0.14}

# 3 ruang tambahan terarah (VO asli 75.48 dtk / 2280f -> animasi final 79.20 dtk / 2376f):
#   E1 = +30f (+1.00 dtk) akhir b17: ruang jeda hening usai permintaan ragu "Kalau kamu pergi... aku boleh ikut?"
#   E2 = +36f (+1.20 dtk) akhir b23: ruang cewek menatap hutan luar takjub lalu kembali mendekat ke sebelah MC
#   E3 = +30f (+1.00 dtk) akhir b28: tahan ending hangat di ambang pintu rumah baru bersama lonceng
E1, E2, E3 = 30, 36, 30
EXTRA_FRAMES = E1 + E2 + E3  # 96 frames (+3.20 s)

BEATS = [
    {"id": "b1", "speaker": "mc", "para": True, "shout": True, "text": "Gw mau pindah rumah… hantu ini malah minta ikut!"},
    {"id": "b2", "speaker": "mc", "para": True, "text": "Awalnya gw menyewa rumah murah dan membeli lonceng bekas buat pintunya."},
    {"id": "b3", "speaker": "mc", "para": True, "text": "Sejak itu, setiap pulang malam, loncengnya berbunyi sendiri."},
    {"id": "b4", "speaker": "mc", "text": "Gw kira angin. Sampai ada cewek berdiri di belakang pintu."},
    {"id": "b5", "speaker": "mc", "para": True, "text": "Kakinya nggak menyentuh lantai."},
    {"id": "b6", "speaker": "mc", "text": "Gw langsung mau kabur."},
    {"id": "b7", "speaker": "mc", "text": "Dia malah menunduk."},
    {"id": "b8", "speaker": "mc", "text": "“Maaf. Aku cuma mau nyambut kamu pulang.”"},
    {"id": "b9", "speaker": "mc", "para": True, "text": "Ternyata dia nggak pernah mengganggu. Cuma muncul setiap lonceng itu berbunyi."},
    {"id": "b10", "speaker": "mc", "text": "Lama-lama gw terbiasa."},
    {"id": "b11", "speaker": "mc", "para": True, "text": "Dia menemani gw makan, mendengarkan keluhan sepulang bertualang, sampai mengingatkan kalau gw lupa mengunci pintu."},
    {"id": "b12", "speaker": "mc", "text": "Rumah yang biasanya sepi jadi tempat yang pengin cepat gw datangi lagi."},
    {"id": "b13", "speaker": "mc", "para": True, "text": "Tapi beberapa bulan kemudian, gw harus pindah lebih dekat dengan dungeon baru."},
    {"id": "b14", "speaker": "mc", "para": True, "text": "Sejak mendengar itu, dia jarang muncul."},
    {"id": "b15", "speaker": "mc", "para": True, "text": "Malam terakhir, gw sengaja membunyikan lonceng."},
    {"id": "b16", "speaker": "mc", "text": "Dia muncul di sebelah tong, melihat barang gw satu-satu."},
    {"id": "b17", "speaker": "mc", "text": "“Kalau kamu pergi… aku boleh ikut?”"},
    {"id": "b18", "speaker": "mc", "para": True, "text": "Gw bingung. Selama ini dia nggak pernah keluar rumah."},
    {"id": "b19", "speaker": "mc", "text": "Dia menunjuk lonceng di pintu."},
    {"id": "b20", "speaker": "mc", "text": "Ternyata yang mengikatnya bukan rumah ini. Tapi lonceng yang gw beli dulu."},
    {"id": "b21", "speaker": "mc", "text": "Gw langsung mencopotnya."},
    {"id": "b22", "speaker": "mc", "para": True, "text": "Begitu lonceng dibawa melewati pintu, dia ikut muncul di teras."},
    {"id": "b23", "speaker": "mc", "text": "Dia menatap hutan luar, lalu buru-buru kembali ke sebelah gw."},
    {"id": "b24", "speaker": "mc", "para": True, "text": "“Jadi aku boleh tetap nunggu kamu pulang?”"},
    {"id": "b25", "speaker": "mc", "text": "Gw mengangguk dan memasukkan lonceng ke tas paling atas."},
    {"id": "b26", "speaker": "mc", "para": True, "text": "Sampai rumah baru, gw langsung memasang lonceng di dekat pintu."},
    {"id": "b27", "speaker": "mc", "para": True, "text": "Sore berikutnya, belum sempat gw mengetuk, dia sudah menyambut."},
    {"id": "b28", "speaker": "mc", "text": "“Selamat datang... Aku kangen.”"},
]

CAST = {
    "hl_mc": {"extends": "mc"},
    "hl_girl": {"extends": "ellen"},
    "hl_merchant": {"extends": "murid_teman"},
}

SMILE_RS = "rbxassetid://6375861659"  # ReplicatedStorage.Senyum
SEDIH_RS = "rbxassetid://6443717181"  # ReplicatedStorage.Sedih

# Steady ghost float height (NO jerky ease-in/out bobbing!)
G_Y = 0.72
# Exact measured red dining chair seat in hl_makan (KursiMC.Seat at [-2.0, 2.10, -2.0], facing +Z!)
CHAIR_MC = [-2.0, 2.05, -2.0]

# Natural poses (arms clear of face!)
TALK_LOW = {"rShoulderX": -40, "lShoulderX": -24, "rShoulderZ": 10, "neckRotX": 4}
POINT_SELF = {"rShoulderX": -52, "rShoulderZ": -28, "lShoulderX": -18}
POINT_BELL = {"rShoulderX": -86, "rShoulderZ": -12, "neckRotX": -6}
REACH_BELL = {"rShoulderX": -96, "rShoulderZ": -6, "torsoRotX": 6}
BOW_APOLOGY = {"torsoRotX": 18, "neckRotX": 22, "rShoulderX": -24, "lShoulderX": -24}
HOLD_HAND_OUT = {"rShoulderX": -66, "rShoulderZ": -8}
NOD_WARM = {"neckRotX": 14, "rShoulderX": -22, "lShoulderX": -22}
WAVE_WELCOME = {"rShoulderX": -108, "rShoulderZ": 22, "neckRotX": 4}
KNOCK_READY = {"rShoulderX": -74, "rShoulderZ": -10}


def _d916(pos, target, fov, min_w):
    dx, dy, dz = pos[0] - target[0], pos[1] - target[1], pos[2] - target[2]
    d = max(0.01, _m.sqrt(dx * dx + dy * dy + dz * dz))
    need = (min_w / 2) / (_m.tan(_m.radians(fov) / 2) * (9 / 16))
    if d >= need:
        return pos
    k = need / d
    return [round(target[0] + dx * k, 2), round(target[1] + dy * k, 2), round(target[2] + dz * k, 2)]


def C(a, b, p0, p1, t0, fov=52, t1=None, min_w=4.4):
    t1 = t1 or t0
    return shot(a, b, _d916(p0, t0, fov, min_w), _d916(p1, t1, fov, min_w), t0, t1, fov=fov)


def ZI(a, b, p_end, t0, fov=52, zoom=1.22, t1=None, min_w=4.4):
    t1 = t1 or t0
    p1 = _d916(p_end, t1, fov, min_w)
    dx, dy, dz = p1[0] - t0[0], p1[1] - t0[1], p1[2] - t0[2]
    p0 = [round(t0[0] + dx * zoom, 2), round(t0[1] + dy * zoom, 2), round(t0[2] + dz * zoom, 2)]
    return C(a, b, p0, p1, t0, fov=fov, t1=t1, min_w=min_w)


def ZO(a, b, p_start, t0, fov=52, zoom=1.22, t1=None, min_w=4.4):
    t1 = t1 or t0
    p0 = _d916(p_start, t0, fov, min_w)
    dx, dy, dz = p0[0] - t1[0], p0[1] - t1[1], p0[2] - t1[2]
    p1 = [round(t1[0] + dx * zoom, 2), round(t1[1] + dy * zoom, 2), round(t1[2] + dz * zoom, 2)]
    return C(a, b, p0, p1, t0, fov=fov, t1=t1, min_w=min_w)


def cuts(items, end):
    out = []
    for i, (s, fn) in enumerate(items):
        e = items[i + 1][0] if i + 1 < len(items) else end
        if e > s:
            out.append(fn(s, e))
    return out


def mk(f, p, ry, anim, expr, face_name, pose=None):
    k = kf(f, p, ry, anim, expr, pose=pose)
    k["face"] = face_name
    return k


def gx(f, p, ry, anim, expr, mouth, addition=None, pose=None, look="hl_mc"):
    k = kf(f, p, ry, anim, expr, pose=pose, look=look)
    k["mouth"] = mouth
    if addition:
        k["addition"] = addition
    return k


def timing(T):
    def s(raw):
        off = 0
        if raw >= T.B["b18"]:
            off += E1
        if raw >= T.B["b24"]:
            off += E2
        return raw + off

    t = {f"b{i}": s(T.B[f"b{i}"]) for i in range(1, 29)}
    t["b1"] = 0
    t["END"] = T.END + EXTRA_FRAMES
    t["w_beli"] = s(T.word("b2", "membeli"))
    t["w_pintu2"] = s(T.word("b2", "pintunya"))
    t["w_cewek"] = s(T.word("b4", "cewek"))
    t["w_dengar"] = s(T.word("b11", "mendengarkan"))
    t["w_kunci"] = s(T.word("b11", "mengunci"))
    t["w_hutan"] = s(T.word("b23", "hutan"))
    t["w_balik"] = s(T.word("b23", "kembali"))
    t["w_tas"] = s(T.word("b25", "tas"))
    t["w_pasang"] = s(T.word("b26", "memasang"))
    return t


def scenes(T):
    tm = timing(T)
    out = []

    # ===== 1. HOOK (0-3s): MC BAWA TAS MAU PINDAH, HANTU MELAYANG MINTA IKUT (hl_pintu -> house)  0 .. b2
    out.append({
        "id": "hook", "location": "house", "startFrame": 0, "endFrame": tm["b2"],
        "cameraShots": cuts([
            # Establish pintu rumah lama: MC bawa tas, hantu melayang dekat pintu & lonceng di kayu gantungan
            (0, lambda a, b: ZI(a, b, [-1.4, 4.5, 9.2], [0.2, 3.8, 0.0], fov=54, zoom=1.18, min_w=6.2)),
            # Front-3/4 (45 deg) wajah cewek hantu menunjuk diri sendiri ragu-ragu
            (30, lambda a, b: ZI(a, b, [-3.0, 4.5, 5.2], [1.8, 4.4, 0.4], fov=50, zoom=1.20, min_w=4.2)),
            # Front-3/4 (45 deg) wajah MC berhenti dan menatapnya terkejut — titik cut bersih untuk transisi!
            (62, lambda a, b: ZO(a, b, [3.2, 4.3, 5.2], [-1.6, 4.1, 0.4], fov=50, zoom=1.20, min_w=4.2)),
        ], tm["b2"]),
        "characters": {
            "hl_mc": [
                mk(0, [-1.6, 0.0, 0.4], HALF, "idle", "shocked", "Face_Surprised"),
                mk(tm["b2"], [-1.6, 0.0, 0.4], HALF, "idle", "shocked", "Face_Confused"),
            ],
            "hl_girl": [
                gx(0, [1.8, G_Y, 0.4], -HALF, "idle", "sad", "Mouth_Unsure", pose=POINT_SELF),
                gx(48, [1.8, G_Y, 0.4], -HALF, "idle", "sad", "Mouth_Unsure", pose=POINT_BELL),
                gx(tm["b2"], [1.8, G_Y, 0.4], -HALF, "idle", "sad", "Mouth_Unsure"),
            ],
        },
        "vfx": [fx("exclaim", 10, 28, actor="hl_mc")],
    })

    # ===== 2A. ESTABLISH RUMAH LAMA TEPI HUTAN & BUKA PINTU (hl_teras -> plaza)  b2 .. w_beli
    t_kios = max(tm["b2"] + 34, tm["w_beli"] - 4)
    t_gantung = max(t_kios + 32, tm["w_pintu2"] - 10)
    out.append({
        "id": "sewa_rumah", "location": "plaza", "startFrame": tm["b2"], "endFrame": t_kios,
        "cameraShots": [
            ZO(tm["b2"], t_kios, [-2.6, 5.2, 11.8], [0.0, 3.8, -0.5], fov=56, zoom=1.18, min_w=7.6),
        ],
        "characters": {
            "hl_mc": [
                mk(tm["b2"], [-2.8, 0.0, 1.8], face([-2.8, 0, 1.8], [0.0, 0, -1.6]), "walk", "smile", SMILE_RS),
                mk(tm["b2"] + 22, [0.0, 0.0, -1.2], _m.pi, "idle", "smile", SMILE_RS, pose=REACH_BELL),
                mk(t_kios, [0.0, 0.0, -1.2], _m.pi, "idle", "smile", SMILE_RS, pose=REACH_BELL),
            ],
        },
    })

    # ===== 2B. KIOS BARANG BEKAS: MEMBELI LONCENG (hl_kios -> shop)  t_kios .. t_gantung
    out.append({
        "id": "kios_lonceng", "location": "shop", "startFrame": t_kios, "endFrame": t_gantung,
        "cameraShots": [
            ZI(t_kios, t_gantung, [-2.4, 4.6, 8.8], [0.0, 3.9, 0.0], fov=52, zoom=1.20, min_w=5.6),
        ],
        "characters": {
            "hl_mc": [
                mk(t_kios, [-1.5, 0.0, 1.0], HALF, "idle", "smile", SMILE_RS, pose=HOLD_HAND_OUT),
                mk(t_gantung, [-1.5, 0.0, 1.0], HALF, "idle", "smile", SMILE_RS, pose=HOLD_HAND_OUT),
            ],
            "hl_merchant": [
                mk(t_kios, [1.8, 0.0, 0.8], -HALF, "idle", "smile", SMILE_RS, pose=HOLD_HAND_OUT),
                mk(t_gantung, [1.8, 0.0, 0.8], -HALF, "idle", "smile", SMILE_RS, pose=TALK_LOW),
            ],
        },
    })

    # ===== 2C..5. RUMAH LAMA MALAM: GANTUNG LONCENG, MUNCUL HANTU, KAKI MELAYANG, MINTA MAAF, TERBIASA (hl_pintu -> house)  t_gantung .. b11
    out.append({
        "id": "malam_pertama", "location": "house", "startFrame": t_gantung, "endFrame": tm["b11"],
        "cameraShots": cuts([
            # Insert MC menggantung lonceng di kayu gantungan pinggir pintu!
            (t_gantung, lambda a, b: ZI(a, b, [-0.4, 5.1, 4.2], [2.8, 4.8, -2.6], fov=50, zoom=1.22, min_w=4.2)),
            # Malam hari: MC pulang membawa tas, lonceng berbunyi sendiri -> insert lonceng di kayu gantungan
            (tm["b3"], lambda a, b: ZO(a, b, [-3.4, 4.8, 9.6], [-0.4, 4.0, -0.4], fov=54, zoom=1.18, min_w=6.4)),
            (tm["b3"] + 46, lambda a, b: ZI(a, b, [0.8, 5.2, 3.4], [3.15, 5.1, -3.0], fov=48, zoom=1.24, min_w=3.4)),
            # "Gw kira angin. Sampai ada cewek berdiri di belakang pintu."
            (tm["b4"], lambda a, b: ZO(a, b, [3.2, 4.3, 5.2], [-1.6, 4.1, 0.4], fov=50, zoom=1.18, min_w=4.4)),
            (tm["w_cewek"] - 4, lambda a, b: ZI(a, b, [-2.8, 4.5, 5.6], [1.8, 4.3, 0.4], fov=50, zoom=1.22, min_w=4.4)),
            # "Kakinya nggak menyentuh lantai." — KAMERA TURUN rendah memperlihatkan kaki transparan melayang!
            (tm["b5"], lambda a, b: C(a, b, [-1.8, 3.8, 6.2], [-1.6, 1.5, 5.8], [1.8, 3.6, 0.4], fov=50, t1=[1.8, 1.3, 0.4], min_w=4.2)),
            # "Gw langsung mau kabur." — MC tersentak mundur!
            (tm["b6"], lambda a, b: ZO(a, b, [2.6, 4.3, 5.4], [-2.8, 4.1, 0.4], fov=52, zoom=1.22, min_w=4.6)),
            # "Dia malah menunduk." -> "Maaf. Aku cuma mau nyambut kamu pulang."
            (tm["b7"], lambda a, b: ZI(a, b, [-2.6, 4.3, 5.6], [2.2, 4.2, 0.4], fov=50, zoom=1.18, min_w=4.2)),
            (tm["b8"], lambda a, b: ZO(a, b, [-6.2, 5.7, 5.4], [2.2, 4.3, 0.4], fov=48, zoom=1.12, min_w=4.2)),  # dirty OTS bahu MC (bukan sumbu yang sama dgn shot sebelumnya)
            # MC masih takut tapi mulai mendengarkan
            (tm["b8"] + 34, lambda a, b: ZI(a, b, [2.2, 4.4, 5.2], [-2.8, 4.1, 0.4], fov=50, zoom=1.18, min_w=4.2)),
            # Montase kepulangan: lonceng berbunyi, cewek muncul, MC mulai tersenyum & mengangguk
            (tm["b9"], lambda a, b: ZO(a, b, [0.8, 4.9, 10.6], [0.0, 4.0, 0.2], fov=54, zoom=1.18, min_w=6.8)),
            (tm["b9"] + 50, lambda a, b: ZI(a, b, [-3.0, 4.4, 5.2], [1.8, 4.3, 0.4], fov=50, zoom=1.20, min_w=4.2)),
            (tm["b10"], lambda a, b: ZI(a, b, [3.2, 4.3, 5.2], [-1.6, 4.1, 0.4], fov=50, zoom=1.22, min_w=4.2)),
        ], tm["b11"]),
        "characters": {
            "hl_mc": [
                mk(t_gantung, [2.2, 0.0, -1.6], _m.pi, "idle", "smile", SMILE_RS, pose=REACH_BELL),
                mk(tm["b3"] - 1, [2.2, 0.0, -1.6], _m.pi, "idle", "smile", SMILE_RS),  # teleport tepat 1 frame sebelum cut
                mk(tm["b3"], [-4.4, 0.0, 0.4], HALF, "walk", "deadpan", "Face_Calm"),
                mk(tm["b3"] + 36, [-1.6, 0.0, 0.4], HALF, "idle", "deadpan", "Face_Confused"),
                mk(tm["w_cewek"] - 4, [-1.6, 0.0, 0.4], HALF, "idle", "shocked", "Face_Surprised"),
                mk(tm["b6"] - 2, [-1.6, 0.0, 0.4], HALF, "idle", "panic", "Face_Surprised"),
                mk(tm["b6"] + 16, [-2.6, 0.0, 0.4], HALF, "idle", "panic", "Face_Surprised"),  # mundur < 2 st/s, kalau lebih plugin mengubahnya jadi jalan mundur
                mk(tm["b8"] + 30, [-2.8, 0.0, 0.4], HALF, "idle", "deadpan", "Face_Confused"),
                mk(tm["b9"], [-1.6, 0.0, 0.4], HALF, "idle", "deadpan", "Face_Calm"),
                mk(tm["b10"], [-1.6, 0.0, 0.4], HALF, "idle", "smile", SMILE_RS, pose=NOD_WARM),
                mk(tm["b11"], [-1.6, 0.0, 0.4], HALF, "idle", "smile", SMILE_RS),
            ],
            "hl_girl": [
                # 1-frame snap muncul tepat di cut w_cewek-4 (TIDAK meluncur dari bawah lantai!)
                gx(t_gantung, [1.8, -40.0, 0.4], -HALF, "idle", "sad", "Mouth_Unsure"),
                gx(tm["w_cewek"] - 5, [1.8, -40.0, 0.4], -HALF, "idle", "sad", "Mouth_Unsure"),
                gx(tm["w_cewek"] - 4, [1.8, G_Y, 0.4], -HALF, "idle", "smile", "Mouth_SoftSmile"),
                gx(tm["b6"], [2.2, G_Y, 0.4], -HALF, "idle", "shocked", "Mouth_SmallO"),
                gx(tm["b7"], [2.2, G_Y, 0.4], -HALF, "idle", "sad", "Mouth_Unsure", pose=BOW_APOLOGY, look="none"),
                gx(tm["b8"], [2.2, G_Y, 0.4], -HALF, "idle", "sad", "Mouth_Unsure", pose=BOW_APOLOGY),
                gx(tm["b9"], [1.8, G_Y, 0.4], -HALF, "idle", "smile", "Mouth_SoftSmile", pose=WAVE_WELCOME),
                gx(tm["b10"], [1.8, G_Y, 0.4], -HALF, "idle", "smile", "Mouth_SoftSmile"),
                gx(tm["b11"], [1.8, G_Y, 0.4], -HALF, "idle", "smile", "Mouth_SoftSmile"),
            ],
        },
        "vfx": [fx("exclaim", tm["b6"], tm["b6"] + 20, actor="hl_mc")],
    })

    # ===== 6..8. RUANG MAKAN: MC DUDUK DI KURSI MERAH ASLI, HANTU MELAYANG DI SEBERANG MEJA (hl_makan -> living_room)  b11 .. b15
    G_MAKAN = [1.8, G_Y, 3.8]
    ry_g_makan = face([1.8, 0.0, 3.8], [-2.0, 0.0, -2.0])
    out.append({
        "id": "ruang_makan", "location": "living_room", "startFrame": tm["b11"], "endFrame": tm["b15"],
        "cameraShots": cuts([
            # Establish ruang makan: MC duduk rapi di kursi merah asli [-2, 2.05, -2], cewek melayang di seberang meja!
            (tm["b11"], lambda a, b: ZO(a, b, [-5.6, 5.4, 8.2], [-0.2, 3.8, 0.6], fov=54, zoom=1.18, min_w=7.0)),
            # Front-3/4 wajah cewek senang mendengarkan cerita MC (menghadap -Z ke arah MC!)
            (tm["w_dengar"], lambda a, b: ZI(a, b, [-5.2, 4.6, 1.2], [1.8, 4.4, 3.8], fov=50, zoom=1.15, min_w=4.2)),  # dari sisi kiri meja, tidak lewat kepala MC
            # Front-3/4 wajah MC duduk di kursi merah bercerita (menghadap +Z!)
            (tm["w_dengar"] + 36, lambda a, b: ZO(a, b, [-3.6, 4.6, 5.0], [-2.0, 4.2, -2.0], fov=50, zoom=1.15, min_w=4.2)),  # front-3/4 MC, tidak lewat badan cewek
            (tm["w_dengar"] + 72, lambda a, b: ZI(a, b, [4.6, 4.5, -1.2], [1.8, 4.4, 3.8], fov=50, zoom=1.20, min_w=4.2)),
            # Cewek menunjuk pintu yang belum dikunci -> MC kaget lalu mengangguk
            (tm["w_kunci"] - 6, lambda a, b: C(a, b, [0.0, 5.8, -4.8], [0.5, 5.7, -4.6], [1.8, 4.4, 3.8], fov=50, min_w=4.2)),  # dirty OTS bahu MC -> cewek menunjuk
            # Rumah terasa hangat & ramai -> MC tersenyum hangat di kursi makan
            (tm["b12"], lambda a, b: ZI(a, b, [-5.4, 4.6, 3.4], [-2.0, 4.3, -2.0], fov=50, zoom=1.20, min_w=4.2)),
            (tm["b12"] + 34, lambda a, b: ZO(a, b, [-5.4, 5.2, 7.6], [0.0, 3.9, 0.8], fov=54, zoom=1.18, min_w=6.8)),
            (tm["b12"] + 68, lambda a, b: ZO(a, b, [5.6, 4.6, -3.0], [1.8, 4.4, 3.8], fov=50, zoom=1.10, min_w=4.2)),
            # Beberapa bulan kemudian: MC membuka peta dungeon baru di atas meja (Y=3.05)!
            (tm["b13"], lambda a, b: C(a, b, [-0.6, 8.6, -5.2], [-0.5, 7.9, -4.3], [-0.3, 3.7, 1.4], fov=50, min_w=3.4)),  # OTS tinggi di atas bahu MC, peta terbaca
            (tm["b13"] + 38, lambda a, b: ZO(a, b, [-0.9, 4.8, 5.6], [-2.0, 4.2, -2.0], fov=50, zoom=1.15, min_w=4.2)),
            # Senyum cewek perlahan hilang mendengar MC harus pindah
            (tm["b13"] + 74, lambda a, b: ZI(a, b, [-6.0, 4.7, 1.6], [1.8, 4.4, 3.8], fov=50, zoom=1.12, min_w=4.2)),
            # "Sejak mendengar itu, dia jarang muncul." — seberang meja & kursi kosong, MC makan sendiri sepi
            (tm["b14"], lambda a, b: ZO(a, b, [-5.2, 5.0, 7.6], [0.0, 3.9, 0.6], fov=54, zoom=1.18, min_w=6.6)),
            (tm["b14"] + 30, lambda a, b: ZI(a, b, [2.2, 4.6, 3.2], [-2.0, 4.3, -2.0], fov=50, zoom=1.20, min_w=4.2)),
        ], tm["b15"]),
        "characters": {
            "hl_mc": [
                mk(tm["b11"], CHAIR_MC, 0.0, "sit", "smile", SMILE_RS, pose=TALK_LOW),
                mk(tm["w_kunci"], CHAIR_MC, 0.0, "sit", "shocked", "Face_Surprised", pose=NOD_WARM),
                mk(tm["b12"], CHAIR_MC, 0.0, "sit", "smile", SMILE_RS),
                mk(tm["b13"], CHAIR_MC, 0.0, "sit", "deadpan", "Face_Calm", pose=TALK_LOW),
                mk(tm["b14"], CHAIR_MC, 0.0, "sit", "sad", SEDIH_RS),
                mk(tm["b15"], CHAIR_MC, 0.0, "sit", "sad", SEDIH_RS),
            ],
            "hl_girl": [
                gx(tm["b11"], G_MAKAN, ry_g_makan, "idle", "smile", "Mouth_SoftSmile"),
                gx(tm["w_kunci"] - 6, G_MAKAN, ry_g_makan, "idle", "smile", "Mouth_SmallO", pose=POINT_BELL),
                gx(tm["b12"], G_MAKAN, ry_g_makan, "idle", "smile", "Mouth_SoftSmile"),
                gx(tm["b13"], G_MAKAN, ry_g_makan, "idle", "deadpan", "Mouth_Unsure"),
                gx(tm["b13"] + 54, G_MAKAN, ry_g_makan, "idle", "sad", "Mouth_Unsure", look="none"),
                # 1-frame snap menghilang di b14!
                gx(tm["b14"] - 1, G_MAKAN, ry_g_makan, "idle", "sad", "Mouth_Unsure", look="none"),
                gx(tm["b14"], [1.8, -40.0, 3.8], ry_g_makan, "idle", "sad", "Mouth_Unsure", look="none"),
                gx(tm["b15"], [1.8, -40.0, 3.8], ry_g_makan, "idle", "sad", "Mouth_Unsure", look="none"),
            ],
        },
    })

    # ===== 9A. MALAM TERAKHIR — BUNYIKAN LONCENG DI PINTU (hl_pintu -> house)  b15 .. b16
    out.append({
        "id": "malam_bunyi_lonceng", "location": "house", "startFrame": tm["b15"], "endFrame": tm["b16"],
        "cameraShots": cuts([
            (tm["b15"], lambda a, b: ZI(a, b, [-0.6, 5.0, 5.2], [2.4, 4.7, -2.4], fov=52, zoom=1.20, min_w=4.8)),
            (tm["b15"] + 36, lambda a, b: ZO(a, b, [5.8, 5.8, 1.2], [3.0, 4.9, -2.8], fov=48, zoom=1.15, min_w=3.4)),  # dari kanan, kepala MC tidak menutup lonceng
        ], tm["b16"]),
        "characters": {
            "hl_mc": [
                mk(tm["b15"], [2.2, 0.0, -1.6], _m.pi, "idle", "sad", SEDIH_RS, pose=REACH_BELL),
                mk(tm["b16"], [2.2, 0.0, -1.6], _m.pi, "idle", "sad", SEDIH_RS),
            ],
        },
    })

    # ===== 9B. MALAM TERAKHIR — MUNCUL DI SEBELAH TONG & BARANG PINDAHAN DI SUDUT RUMAH (hl_sudut -> bedroom)  b16 .. b19
    out.append({
        "id": "malam_tong_sudut", "location": "bedroom", "startFrame": tm["b16"], "endFrame": tm["b19"],
        "cameraShots": cuts([
            # Lokasi baru di sudut penyimpanan rumah! Cewek muncul di sebelah TONG tegak & barang pindahan
            (tm["b16"], lambda a, b: ZO(a, b, [-3.0, 4.8, 8.6], [1.2, 3.9, -0.4], fov=54, zoom=1.18, min_w=6.4)),
            (tm["b16"] + 42, lambda a, b: ZO(a, b, [-2.0, 5.0, 6.2], [1.6, 3.6, -0.6], fov=52, zoom=1.22, min_w=5.0)),  # tarik mundur memperlihatkan barang pindahan
            # "Kalau kamu pergi… aku boleh ikut?" (+E1 ruang hening!) — front-3/4 penuh wajah ragu!
            (tm["b17"], lambda a, b: ZI(a, b, [-2.2, 4.6, 5.0], [2.2, 4.3, 0.2], fov=50, zoom=1.22, min_w=4.0)),
            (tm["b17"] + 44, lambda a, b: ZO(a, b, [3.0, 4.3, 5.2], [-1.6, 4.1, 0.4], fov=50, zoom=1.18, min_w=4.2)),
            # "Gw bingung. Selama ini dia nggak pernah keluar rumah."
            (tm["b18"], lambda a, b: ZI(a, b, [3.4, 4.6, 5.6], [-1.6, 4.1, 0.4], fov=50, zoom=1.20, min_w=4.2)),
            (tm["b18"] + 38, lambda a, b: ZO(a, b, [-1.0, 4.8, 9.6], [0.4, 4.0, 0.2], fov=54, zoom=1.18, min_w=6.2)),
        ], tm["b19"]),
        "characters": {
            "hl_mc": [
                mk(tm["b16"], [-1.6, 0.0, 0.4], HALF, "idle", "sad", SEDIH_RS),
                mk(tm["b17"] + 38, [-1.6, 0.0, 0.4], HALF, "idle", "shocked", "Face_Surprised"),
                mk(tm["b18"], [-1.6, 0.0, 0.4], HALF, "idle", "deadpan", "Face_Confused"),
                mk(tm["b19"], [-1.6, 0.0, 0.4], HALF, "idle", "deadpan", "Face_Confused"),
            ],
            "hl_girl": [
                gx(tm["b16"], [2.2, G_Y, 0.2], -HALF, "idle", "sad", "Mouth_Unsure", look="none"),
                gx(tm["b17"], [2.2, G_Y, 0.2], -HALF, "idle", "sad", "Mouth_Unsure", pose=POINT_SELF),
                gx(tm["b19"], [2.2, G_Y, 0.2], -HALF, "idle", "sad", "Mouth_Unsure"),
            ],
        },
    })

    # ===== 10. PENGUNGKAPAN IKATAN LONCENG & COPOT DARI GANTUNGAN (hl_pintu -> house)  b19 .. b22
    out.append({
        "id": "ungkap_lonceng", "location": "house", "startFrame": tm["b19"], "endFrame": tm["b22"],
        "cameraShots": cuts([
            # Urutan pengungkapan: DITUNJUK -> INSERT LONCENG DI KAYU GANTUNGAN -> MC PAHAM -> DICOPOT!
            (tm["b19"], lambda a, b: ZO(a, b, [-2.4, 4.5, 5.8], [2.4, 4.3, 0.6], fov=50, zoom=1.18, min_w=4.4)),
            (tm["b20"], lambda a, b: ZI(a, b, [6.7, 5.6, 0.5], [3.15, 5.1, -3.0], fov=48, zoom=1.18, min_w=3.4)),  # dari kanan, tidak tertutup cewek
            (tm["b20"] + 36, lambda a, b: ZO(a, b, [-2.0, 4.6, 5.4], [2.4, 4.3, 0.6], fov=50, zoom=1.18, min_w=4.2)),
            (tm["b20"] + 68, lambda a, b: ZI(a, b, [3.2, 4.3, 5.2], [-1.6, 4.1, 0.4], fov=50, zoom=1.22, min_w=4.2)),
            # "Gw langsung mencopotnya." — MC melepas lonceng dari kayu gantungan!
            (tm["b21"], lambda a, b: ZO(a, b, [8.6, 5.3, -0.5], [2.2, 4.7, -2.4], fov=50, zoom=1.10, min_w=4.4)),
        ], tm["b22"]),
        "characters": {
            "hl_mc": [
                mk(tm["b19"], [-1.6, 0.0, 0.4], HALF, "idle", "deadpan", "Face_Confused"),
                mk(tm["b20"] + 62, [-1.6, 0.0, 0.4], HALF, "idle", "shocked", "Face_Surprised"),
                mk(tm["b21"] - 1, [-1.6, 0.0, 0.4], HALF, "idle", "smile", SMILE_RS),
                mk(tm["b21"], [1.8, 0.0, -2.0], _m.pi, "idle", "smile", SMILE_RS, pose=REACH_BELL),
                mk(tm["b22"], [1.8, 0.0, -2.0], _m.pi, "idle", "smile", SMILE_RS, pose=HOLD_HAND_OUT),
            ],
            "hl_girl": [
                gx(tm["b19"], [2.4, G_Y, 0.8], -HALF, "idle", "deadpan", "Mouth_SmallO", pose=POINT_BELL),
                gx(tm["b21"], [2.4, G_Y, 0.8], -HALF, "idle", "shocked", "Mouth_SmallO"),
                gx(tm["b22"], [2.4, G_Y, 0.8], -HALF, "idle", "smile", "Mouth_SoftSmile"),
            ],
        },
    })

    # ===== 11..12. TERAS & HUTAN LUAR: DIBAWA KELUAR, CEWEK TAKJUB, BUNGKUS KAIN KE TAS (hl_teras -> plaza)  b22 .. b26
    out.append({
        "id": "teras_hutan", "location": "plaza", "startFrame": tm["b22"], "endFrame": tm["b26"],
        "cameraShots": cuts([
            # MC membawa lonceng melewati ambang pintu -> cewek ikut muncul di teras!
            (tm["b22"], lambda a, b: ZO(a, b, [-1.4, 4.6, 8.8], [0.2, 3.9, 0.4], fov=54, zoom=1.20, min_w=6.2)),
            (tm["b22"] + 44, lambda a, b: ZI(a, b, [-2.8, 4.5, 5.2], [1.8, 4.3, 0.4], fov=50, zoom=1.20, min_w=4.2)),
            # Shot lebih lebar dari samping teras menampakkan HUTAN luas di depan rumah! Cewek takjub (+E2!)
            (tm["b23"], lambda a, b: ZO(a, b, [-1.6, 5.4, 9.4], [0.4, 4.0, 0.8], fov=56, zoom=1.15, min_w=7.4)),  # MC tidak lagi di balik daun pintu
            (tm["w_balik"] - 4, lambda a, b: ZI(a, b, [4.8, 5.4, 8.6], [0.4, 4.1, 0.6], fov=52, zoom=1.15, min_w=5.0)),
            (tm["w_balik"] + 40, lambda a, b: ZO(a, b, [3.2, 4.3, 5.2], [-1.4, 4.1, 0.4], fov=50, zoom=1.18, min_w=4.2)),
            # "Jadi aku boleh tetap nunggu kamu pulang?" — senyum kecil ragu + blush tipis!
            (tm["b24"], lambda a, b: ZI(a, b, [-3.0, 4.4, 5.0], [1.6, 4.3, 0.4], fov=50, zoom=1.22, min_w=4.0)),
            (tm["b24"] + 34, lambda a, b: ZO(a, b, [-1.4, 4.6, 8.2], [0.2, 4.0, 0.4], fov=52, zoom=1.18, min_w=5.6)),
            # MC mengangguk hangat -> insert bungkus kain & masukkan lonceng ke tas paling atas -> cewek lega!
            (tm["b25"], lambda a, b: ZO(a, b, [3.2, 4.3, 5.2], [-1.4, 4.1, 0.4], fov=50, zoom=1.18, min_w=4.2)),
            (tm["w_tas"] - 6, lambda a, b: ZI(a, b, [1.8, 4.4, 5.4], [-1.0, 3.6, 0.4], fov=48, zoom=1.22, min_w=3.8)),
        ], tm["b26"]),
        "characters": {
            "hl_mc": [
                mk(tm["b22"], [-1.4, 0.0, -2.0], 0.0, "walk", "smile", SMILE_RS, pose=HOLD_HAND_OUT),
                mk(tm["b22"] + 26, [-1.4, 0.0, 0.4], 0.0, "idle", "smile", SMILE_RS, pose=HOLD_HAND_OUT),
                mk(tm["b22"] + 30, [-1.4, 0.0, 0.4], HALF, "idle", "smile", SMILE_RS, pose=HOLD_HAND_OUT),
                mk(tm["b25"], [-1.4, 0.0, 0.4], HALF, "idle", "smile", SMILE_RS, pose=NOD_WARM),
                mk(tm["w_tas"] - 6, [-1.4, 0.0, 0.4], HALF, "idle", "smile", SMILE_RS, pose=HOLD_HAND_OUT),
                mk(tm["b26"], [-1.4, 0.0, 0.4], HALF, "idle", "smile", SMILE_RS),
            ],
            "hl_girl": [
                # 1-frame snap muncul di teras tepat saat lonceng melewati pintu (NO floor-launch!)
                gx(tm["b22"], [1.8, -40.0, 0.4], 0.0, "idle", "shocked", "Mouth_SmallO"),
                gx(tm["b22"] + 27, [1.8, -40.0, 0.4], 0.0, "idle", "shocked", "Mouth_SmallO"),
                {**gx(tm["b22"] + 28, [1.8, G_Y, 0.4], 0.0, "idle", "shocked", "Mouth_SmallO", look="none"), "midShotPop": True},  # sengaja muncul di tengah shot saat lonceng lewat pintu
                # Hold steady lalu geser halus menatap hutan luar, lalu 1 glide bersih kembali ke sebelah MC
                gx(tm["b23"] - 2, [1.8, G_Y, 0.4], 0.0, "idle", "smile", "Mouth_SmallO", look="none"),
                gx(tm["b23"] + 18, [2.4, G_Y, 1.4], 0.0, "idle", "smile", "Mouth_SmallO", look="none"),
                gx(tm["w_balik"] - 6, [2.4, G_Y, 1.4], 0.0, "idle", "smile", "Mouth_SmallO", look="none"),
                gx(tm["w_balik"] + 16, [1.6, G_Y, 0.4], -HALF, "idle", "smile", "Mouth_SoftSmile"),
                gx(tm["b24"], [1.6, G_Y, 0.4], -HALF, "idle", "smile", "Mouth_SoftSmile", addition="Add_BlushSoft"),
                gx(tm["b26"], [1.6, G_Y, 0.4], -HALF, "idle", "smile", "Mouth_SoftSmile", addition="Add_BlushSoft"),
            ],
        },
    })

    # ===== 13..14. RUMAH BARU DEKAT DUNGEON & ENDING "SELAMAT DATANG... AKU KANGEN." (hl_rumah_baru -> street)  b26 .. END
    out.append({
        "id": "rumah_baru_ending", "location": "street", "startFrame": tm["b26"], "endFrame": tm["END"],
        "cameraShots": cuts([
            # Establishing rumah baru (MinerHut) dekat dungeon baru (Zone_Mine)!
            (tm["b26"], lambda a, b: {**ZO(a, b, [-2.8, 5.4, 11.6], [0.0, 4.0, -1.6], fov=56, zoom=1.18, min_w=8.0), "blockOk": True}),  # sengaja dari belakang MC yang berjalan ke pintu
            # MC memasang lonceng di kayu gantungan pinggir pintu -> cewek muncul senang!
            (tm["w_pasang"] - 4, lambda a, b: ZI(a, b, [-1.4, 6.2, 3.8], [0.20, 5.5, -2.20], fov=50, zoom=1.18, min_w=4.4)),  # cewek tidak muncul di depan lonceng
            (tm["w_pasang"] + 26, lambda a, b: ZI(a, b, [-2.8, 4.4, 5.2], [1.6, 4.3, -0.4], fov=50, zoom=1.18, min_w=4.2)),
            # Sore berikutnya: MC pulang dari bertualang, tangan terangkat hendak mengetuk
            (tm["b27"], lambda a, b: ZI(a, b, [-3.6, 4.7, 9.2], [-0.8, 4.0, -0.4], fov=52, zoom=1.20, min_w=5.8)),
            (tm["b27"] + 44, lambda a, b: ZO(a, b, [3.2, 4.3, 5.0], [-1.4, 4.1, -0.4], fov=50, zoom=1.18, min_w=4.2)),
            # Cewek sudah menyambut! Front-3/4 penuh: "Selamat datang... Aku kangen." + blush tipis!
            (tm["b28"], lambda a, b: ZI(a, b, [-2.8, 4.4, 5.2], [1.6, 4.3, -0.4], fov=50, zoom=1.22, min_w=4.0)),
            # Ending hangat (+E3!): keduanya di ambang pintu rumah baru dengan lonceng di kayu gantungan terlihat jelas!
            (tm["b28"] + 34, lambda a, b: ZO(a, b, [-0.6, 4.5, 8.4], [0.0, 4.2, -1.0], fov=52, zoom=1.18, min_w=6.0)),
        ], tm["END"]),
        "characters": {
            "hl_mc": [
                mk(tm["b26"], [-1.4, 0.0, 1.4], _m.pi, "walk", "smile", SMILE_RS),
                mk(tm["w_pasang"] - 6, [-0.8, 0.0, -1.2], _m.pi, "idle", "smile", SMILE_RS, pose=REACH_BELL),
                mk(tm["b27"] - 1, [-0.8, 0.0, -1.2], _m.pi, "idle", "smile", SMILE_RS),
                mk(tm["b27"], [-3.8, 0.0, 0.8], face([-3.8, 0, 0.8], [-1.4, 0, -0.4]), "walk", "smile", SMILE_RS),
                mk(tm["b27"] + 36, [-1.4, 0.0, -0.4], HALF, "idle", "smile", SMILE_RS, pose=KNOCK_READY),
                mk(tm["b28"], [-1.4, 0.0, -0.4], HALF, "idle", "smile", SMILE_RS, pose=NOD_WARM),
                mk(tm["END"], [-1.4, 0.0, -0.4], HALF, "idle", "smile", SMILE_RS),
            ],
            "hl_girl": [
                # 1-frame snap muncul di rumah baru!
                gx(tm["b26"], [2.0, -40.0, -0.4], -HALF, "idle", "smile", "Mouth_SoftSmile"),
                gx(tm["w_pasang"] + 25, [2.0, -40.0, -0.4], -HALF, "idle", "smile", "Mouth_SoftSmile"),
                gx(tm["w_pasang"] + 26, [2.0, G_Y, -0.4], -HALF, "idle", "smile", "Mouth_SoftSmile", pose=WAVE_WELCOME),
                gx(tm["b27"], [2.0, G_Y, -0.4], -HALF, "idle", "smile", "Mouth_SoftSmile", pose=WAVE_WELCOME),
                gx(tm["b28"], [2.0, G_Y, -0.4], -HALF, "idle", "smile", "Mouth_SoftSmile", addition="Add_BlushSoft", pose=WAVE_WELCOME),
                gx(tm["END"], [2.0, G_Y, -0.4], -HALF, "idle", "smile", "Mouth_SoftSmile", addition="Add_BlushSoft"),
            ],
        },
    })

    return out


def prop_tracks(T):
    tm = timing(T)
    t_kios = max(tm["b2"] + 34, tm["w_beli"] - 4)
    t_gantung = max(t_kios + 32, tm["w_pintu2"] - 10)
    OFF_P = [0, -60, 0]
    # Exact hook coordinates of BellBracket_OldHouse & BellBracket_NewHouse (NO floating!)
    DOOR_BELL_OLD = [3.15, 5.10, -3.00]
    DOOR_BELL_NEW = [0.20, 5.75, -2.20]

    return {
        # Lonceng utama — selalu menggantung di kayu gantungan pintu atau dipegang tangan!
        "hl_lonceng": [
            {"frame": 0, "attach": "world", "pos": DOOR_BELL_OLD, "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b2"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": t_kios, "attach": "hl_merchant:Right Arm", "pos": [0.0, -1.15, -0.2], "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": t_kios + 18, "attach": "hl_mc:Right Arm", "pos": [0.0, -1.15, -0.2], "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": t_gantung, "attach": "world", "pos": DOOR_BELL_OLD, "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            # Berbunyi sendiri (goyang kecil!) saat pulang malam
            {"frame": tm["b3"] + 46, "attach": "world", "pos": DOOR_BELL_OLD, "rot": [0, 0, 14], "visible": True, "ease": "linear"},
            {"frame": tm["b3"] + 54, "attach": "world", "pos": DOOR_BELL_OLD, "rot": [0, 0, -14], "visible": True, "ease": "linear"},
            {"frame": tm["b3"] + 62, "attach": "world", "pos": DOOR_BELL_OLD, "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b11"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            # Malam terakhir: dibunyikan MC di pintu
            {"frame": tm["b15"], "attach": "world", "pos": DOOR_BELL_OLD, "rot": [0, 0, 16], "visible": True, "ease": "linear"},
            {"frame": tm["b15"] + 12, "attach": "world", "pos": DOOR_BELL_OLD, "rot": [0, 0, -12], "visible": True, "ease": "linear"},
            {"frame": tm["b15"] + 22, "attach": "world", "pos": DOOR_BELL_OLD, "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            # Sembunyi di scene sudut penyimpanan (hl_sudut)
            {"frame": tm["b16"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            # Kembali di pintu saat cewek menunjuknya (b19..b21), lalu dicopot & dipegang MC!
            {"frame": tm["b19"], "attach": "world", "pos": DOOR_BELL_OLD, "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b21"] + 8, "attach": "hl_mc:Right Arm", "pos": [0.0, -1.15, -0.2], "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["w_tas"] - 6, "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            # Dipasang di kayu gantungan rumah baru -> tetap terlihat di ending!
            {"frame": tm["w_pasang"], "attach": "world", "pos": DOOR_BELL_NEW, "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["END"], "attach": "world", "pos": DOOR_BELL_NEW, "rot": [0, 0, 0], "visible": True, "ease": "hold"},
        ],
        "hl_lonceng_kain": [
            {"frame": 0, "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": tm["w_tas"] - 6, "attach": "hl_mc:Right Arm", "pos": [0.0, -1.05, -0.2], "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b26"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
        ],
        "hl_kunci": [
            {"frame": 0, "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": tm["b2"], "attach": "hl_mc:Right Arm", "pos": [0.0, -1.05, -0.2], "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": t_kios, "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
        ],
        "hl_tas": [
            {"frame": 0, "attach": "hl_mc:Torso", "pos": [0.0, 0.2, 0.85], "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b11"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            # Malam terakhir di sudut penyimpanan (hl_sudut): tas ditaruh rapi di samping barang pindahan
            {"frame": tm["b16"], "attach": "world", "pos": [0.8, 0.85, -2.0], "rot": [0, 20, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b19"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": tm["b22"], "attach": "hl_mc:Torso", "pos": [0.0, 0.2, 0.85], "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["END"], "attach": "hl_mc:Torso", "pos": [0.0, 0.2, 0.85], "rot": [0, 0, 0], "visible": True, "ease": "hold"},
        ],
        # Tong kayu tegak di sudut penyimpanan (TIDAK menghalangi pintu!)
        "hl_tong": [
            {"frame": 0, "attach": "world", "pos": [5.4, 1.50, 2.2], "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b2"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": tm["b13"], "attach": "world", "pos": [5.4, 1.50, -3.0], "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b15"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            # Sudut penyimpanan hl_sudut: tong kayu tegak tepat di sebelah hantu!
            {"frame": tm["b16"], "attach": "world", "pos": [3.6, 1.50, -1.6], "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b19"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
        ],
        # Barang pindahan rapi di sudut dinding (bukan di tengah pintu!)
        "hl_barang": [
            {"frame": 0, "attach": "world", "pos": [5.4, 0.90, -0.4], "rot": [0, 15, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b2"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": tm["b13"], "attach": "world", "pos": [5.4, 0.90, -0.2], "rot": [0, -10, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b15"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": tm["b16"], "attach": "world", "pos": [1.2, 0.90, -2.8], "rot": [0, 12, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b19"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
        ],
        # Peta dungeon baru tepat di atas permukaan MejaMakan (Y=3.05)!
        "hl_peta": [
            {"frame": 0, "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": tm["b13"], "attach": "world", "pos": [-0.4, 3.05, 0.5], "rot": [0, 90, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b14"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
        ],
        # Makanan & minuman tepat di depan MC di atas MejaMakan (Y=3.18)!
        "hl_makan_plate": [
            {"frame": 0, "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": tm["b11"], "attach": "world", "pos": [-2.0, 3.18, 0.2], "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b13"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": tm["b14"], "attach": "world", "pos": [-2.0, 3.18, 0.2], "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b15"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
        ],
        # Pendar lembut tepat di lokasi lonceng pada kayu gantungan!
        "hl_vfx_lonceng": [
            {"frame": 0, "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": tm["b3"] + 44, "attach": "world", "pos": DOOR_BELL_OLD, "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b4"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": tm["b15"], "attach": "world", "pos": DOOR_BELL_OLD, "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b16"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": tm["b19"], "attach": "world", "pos": DOOR_BELL_OLD, "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b21"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
            {"frame": tm["w_pasang"], "attach": "world", "pos": DOOR_BELL_NEW, "rot": [0, 0, 0], "visible": True, "ease": "hold"},
            {"frame": tm["b27"], "attach": "world", "pos": OFF_P, "rot": [0, 0, 0], "visible": False, "ease": "hold"},
        ],
    }


def sfx(T):
    tm = timing(T)
    return [
        {"frame": tm["b3"] + 46, "preset": "bell", "volume": 0.35},
        {"frame": tm["b6"], "preset": "gasp", "volume": 0.30},
        {"frame": tm["b9"] + 6, "preset": "bell", "volume": 0.30},
        {"frame": tm["b15"] + 4, "preset": "bell", "volume": 0.36},
        {"frame": tm["b20"] + 6, "preset": "chime", "volume": 0.32},
        {"frame": tm["w_pasang"], "preset": "bell", "volume": 0.34},
    ]
