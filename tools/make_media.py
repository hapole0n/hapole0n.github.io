"""Films, photos and icons of the page. The originals are private, only the results are in the repository.

python tools/make_media.py FOLDER_WITH_ORIGINALS [icons] [photos] [clips] [name of one clip or photo ...]

Films are 804 x 546 pixels, twice the size of the picture in the window, H.264 without sound. Every film has a first frame as
WebP. Photos are saved with 1200 pixels on the longer side (drawings with words with 2000) and as a small picture of 144 x 108.
No file carries metadata.
"""
from __future__ import annotations

import glob
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
if len(sys.argv) < 2:
    sys.exit(__doc__)
SRC = Path(sys.argv[1])
sys.path.insert(0, str(SRC / "styl"))
from ikony import ICONS, icon  # noqa: E402
from ikony2 import ICONS2  # noqa: E402
from ostre import klip  # noqa: E402

from extra_icons import EXTRA, small  # noqa: E402

RAW, DRAWN = SRC / "wideo" / "raw", SRC / "wideo" / "projekty"
CW, CH = 402, 273                       # size of the picture in the window, the files have twice as many pixels
S = dict(ostrosc=.25)                   # films that were cut from 720 lines need less sharpening
CLIPS = {  # name: frames per second, [(file, start, seconds, crop)] or the name of a film drawn by a project
    "bcm": (10, [("N5_*", 0, 3.7, S), ("N8_*", 0, 3.7, S)]),
    "scope": (10, [("N9_*", 0, 3.7, S)]),
    "wires": (10, [("N6_*", .1, 3.6, S)]),
    "three_am": (15, [("V41.mp4", 9.4, 2.5, {})]),
    "spectacles": (10, [("V16a.mp4", 13.6, 8.4, dict(cx=.42, cy=.72, zoom=1.12, eq="contrast=1.2:brightness=0.08:saturation=1.5:gamma=1.35"))]),
    "arm": (15, [("V0.mp4", 1.5, 4.2, dict(cx=.7, cy=.52)), ("V0.mp4", 6.6, 4.4, {}), ("V0.mp4", 12.0, 5.6, {})]),
    "robot": (10, [("N1_*", 0, 3.7, S)]),
    "humanoid": (15, [("V15.mp4", .9, 4.1, {})]),
    "radar": (10, [("N10_*", 0, 3.7, S)]),
    "alarm": (10, [("V50.mp4", 4.8, 7.0, dict(cy=.30))]),
    "two_am": (10, [("N2_*", 0, 3.7, S)]),
    "night": (10, [("V51.mp4", 0, 6.9, {})]),
    "model": (24, [("DDDS_orbit.mp4", 0, 12, dict(eq="contrast=1", denoise="null", ostrosc=0))]),  # a 3D model, sharp and clean as it is
    "spectrogram": (6, [("V90_krakow_czysty.mp4", 1.1, 3.2, dict(cx=.55, cy=1.0, zoom=1.9, wolniej=1.7, **S))]),  # only the plot: before 1.1 s the editor around it is in the picture
    "map": (10, [("N11_krakow_mapa_czysta.mp4", 0, 3.7, S)]),
    "krakow": (10, [("V91_krakow_czysty.mp4", 0, 3.4, dict(wolniej=1.3, **S))]),
    "capybara": (10, [("N3_*", 0, 3.6, dict(cx=.5, cy=1.0, zoom=1.16, **S))]),
    "cassini": (15, [("N4_*", 0, 3.7, S), ("V70.mp4", 0, 2.2, dict(cy=.42))]),
    "selfie": (10, [("V95_*", 0, 3.0, dict(eq="gamma=1.5:contrast=0.96:saturation=1.1", **S))]),
    "arena": (15, [("V30dron.mp4", 4.3, 9.5, dict(cx=.36, cy=.40, zoom=1.25))]),
    "arena_night": (15, [("V82_*", 13.4, 4.3, dict(closer=(1.45, .38, .66)))]),  # nothing moves here, so the picture comes closer
    "range": (12, [("V81_*", 4.2, 6.4, dict(cy=.42))]),
    "warsaw": (10, [("V96_*", .4, 3.1, S)]),
    "hacknation": (15, [("V61.mp4", .4, 3.4, dict(cy=.42)), ("V60.mp4", .2, 6.2, dict(cy=.45, eq="contrast=0.98:brightness=-0.05:saturation=1.1"))]),
    "hall": (10, [("N7_*", 0, 3.7, S)]),
    "aes": (7, "aes"), "bus_lock": (7, "bus_lock"), "kropka": (7, "kropka"), "motor": (7, "silnik"), "lamp": (7, "lampa"),
    "games": (7, "gry"), "skin": (7, "kora"), "petryk": (7, "zajac"), "tesla": (7, "cewka"),
}
CODER = {"model": ("-crf", "25", "-aq-mode", "3")}  # fog needs more bits than people and rooms
HIDE = {"tampere-award": (.262, .265, .307, .33)}   # a code on a poster, painted over, after the crop
FINE = 93                             # quality of the renders: fog shows every step of a coarse picture
BIG = {"ddds-exploded": 2000}          # pictures with words keep more pixels, the page opens them large
MODEL = "../repos/ddds/docs/model"     # the renders with the words "3D model: planned, not built yet" in the picture
PHOTOS = {  # name: file, crop as fractions left, top, right, bottom
    "rzeszow-team": ("uczelnia/rzeszow_1*",), "rzeszow-pitch": ("uczelnia/rzeszow_2*", 0, 0, .655, 1), "rzeszow-hall": ("uczelnia/rzeszow_4*",), "rzeszow-radar": ("webp/049_*", 0, 0, 1, .86),
    "rzeszow-night": ("webp/051_*",),
    "krakow": ("webp/038_*",), "krakow-work": ("webp/039_*",), "krakow-hall": ("webp/042_*",), "krakow-night": ("webp/032_*", .10, .12, .86, .60),
    "cassini-stage": ("mail/cassini_4*",), "cassini-interview": ("uczelnia/cassini_1*",), "cassini-pitch": ("linkedin/cassini_4*", .06, .03, .94, .90),
    "cassini-all": ("linkedin/cassini_1*", .06, .12, .94, .69), "cassini-capybara": ("webp/025_*", .398, 0, 1, 1), "cassini-snacks": ("webp/028_*",), "cassini-hall": ("webp/030_*",),
    "tampere-award": ("linkedin/tampere_4*", .06, .11, .94, .95), "tampere-detectors": ("mail/ultrahack_1*",), "tampere-wall": ("mail/ultrahack_2*",),
    "tampere-team": ("webp/017_*",), "nokia-arena": ("webp/022_*",), "tampere-pilots": ("linkedin/tampere_2*", .06, .11, .94, .95),
    "edth-stage": ("google2/edth_warszawa_druzyna*", .2078, .1184, .6204, .6776), "edth-lobby": ("webp/015_*",),
    "alien-humanoid": ("google2/alien_humanoid_3*",), "alien-robot-team": ("google2/alien_humanoid_druzyna*",), "trashdrop-team": ("mail/alien_2*",), "workbench": ("webp/116_*",),
    "rebot": ("webp/119_*",), "alien-glasses": ("webp/009_*",), "alien-table": ("webp/012_*",), "alien-selfie": ("linkedin/alien_7*", .07, .02, .93, .98), "alien-flags": ("google2/alien_wszyscy*",),
    "stage": ("webp/002_*",), "hacknation-lectern": ("webp/000_*",), "hacknation-mascot": ("webp/004_*",), "hacknation-hall": ("webp/005_*",),
    "bcm-lamps": ("webp/068_*",), "bcm-can": ("webp/061_*",), "bcm-panel": ("webp/057_*",), "bcm-wiring": ("webp/059_*",), "bcm-scope": ("webp/101_*",), "bcm-first": ("webp/080_*", 0, 0, 1, .60),
    "bcm-interface": ("webp/065_*",), "bcm-night": ("webp/063_*",),
    "ddds-post": ("ddds_3d/DDDS_sunrise.png",),
    "ddds-box": (f"{MODEL}/model-enclosure.webp",), "ddds-exploded": (f"{MODEL}/model-exploded.webp",), "ddds-microphones": (f"{MODEL}/model-microphones.webp",),
    "launchpads": ("webp/092_*",), "tesla-coil": ("mail/tesla_1*",), "tesla-team": ("mail/tesla_2*",), "motor-team": ("mail/bldc_1*",), "drone": ("webp/107_*",),
    "energetics": ("energetics_2025_trybuna.jpg",), "prive-stand": ("uczelnia/prive_2*",), "prive-car": ("uczelnia/prive_3*",), "prive-team": ("uczelnia/prive_1*",),
    "aes": ("projekty/aes.png",), "motor": ("projekty/silnik.png",), "skin": ("projekty/kora.png",), "petryk": ("projekty/zajac.png",), "lamp": ("projekty/lampa.png",), "games": ("projekty/gry.png",),
}


def frames(film, fps) -> list[Image.Image]:
    if isinstance(film, str):           # 35 frames in rows of seven
        sheet = Image.open(DRAWN / f"{film}.webp").convert("RGB")
        w, h = 2 * CW, 2 * CH
        return [sheet.crop((x, y, x + w, y + h)) for y in range(0, sheet.height, h) for x in range(0, sheet.width, w)]
    return [k for name, t, d, crop in film for k in piece(glob.glob(str(RAW / name))[0], t, d, fps, dict(crop))]


def piece(path, t, d, fps, crop) -> list[Image.Image]:
    """Part of a film. closer=(1.45, .38, .66): the picture grows slowly to 1.45 of its size around that point."""
    grow, cx, cy = crop.pop("closer", (1, .5, .5))
    out = klip(path, t, d, fps, CW, CH, **crop)
    for i, im in enumerate(out if grow > 1 else []):
        w, h = im.width / (s := 1 + (grow - 1) * i / (len(out) - 1)), im.height / s
        x, y = min(max(cx * im.width - w / 2, 0), im.width - w), min(max(cy * im.height - h / 2, 0), im.height - h)
        out[i] = im.resize(im.size, Image.BICUBIC, box=(x, y, x + w, y + h))
    return out


def clips(only=()):
    out = ROOT / "assets" / "media"
    out.mkdir(parents=True, exist_ok=True)
    for name, (fps, film) in CLIPS.items():
        if only and name not in only:
            continue
        ims, path = frames(film, fps), out / f"{name}.mp4"
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{2 * CW}x{2 * CH}", "-r", str(fps), "-i", "-", "-an",
                              "-vf", "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264", "-preset", "slow", *CODER.get(name, ("-crf", "27")), "-g", str(4 * fps),
                              "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-colorspace", "bt709", "-color_range", "tv",
                              "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:v", "+bitexact", "-movflags", "+faststart", str(path)], stdin=subprocess.PIPE)
        for im in ims:
            p.stdin.write(np.asarray(im).tobytes())
        p.stdin.close()
        p.wait()
        ims[0].save(out / f"{name}.webp", quality=72, method=6)
        print(name, len(ims), "frames", path.stat().st_size // 1024, "KB, first frame", (out / f"{name}.webp").stat().st_size // 1024, "KB", flush=True)


def photos(only=()):
    out = ROOT / "assets" / "photos"
    out.mkdir(parents=True, exist_ok=True)
    for name, (pattern, *box) in PHOTOS.items():
        if only and name not in only:
            continue
        im = ImageOps.exif_transpose(Image.open(glob.glob(str(SRC / "foto" / pattern))[0])).convert("RGB")
        if box:
            im = im.crop(tuple(round(v * s) for v, s in zip(box, (*im.size, *im.size), strict=True)))
        if name in HIDE:
            b = tuple(round(v * s) for v, s in zip(HIDE[name], (*im.size, *im.size), strict=True))
            im.paste(im.crop(b).resize((3, 3), Image.BOX).resize((b[2] - b[0], b[3] - b[1]), Image.BICUBIC), b)
        small = ImageOps.fit(im, (144, 108), Image.LANCZOS, centering=(.5, .4))
        im.thumbnail((BIG.get(name, 1200),) * 2, Image.LANCZOS)
        im.save(out / f"{name}.webp", quality=FINE if pattern.startswith(("ddds_3d/", MODEL)) else 78, method=6)
        small.save(out / f"{name}-t.webp", quality=70, method=6)
        print(name, im.size, (out / f"{name}.webp").stat().st_size // 1024, "KB", flush=True)


def icons(only=()):
    out = ROOT / "assets" / "icons"
    out.mkdir(parents=True, exist_ok=True)
    for n in [*ICONS, *ICONS2]:
        icon(n, 32).save(out / f"{n}.png")
        icon(n, 16).save(out / f"{n}-16.png")
    for n, make in EXTRA.items():
        make().save(out / f"{n}.png")
        small(make()).save(out / f"{n}-16.png")
    icon("cebularz", 32).resize((64, 64), Image.NEAREST).save(ROOT / "favicon.png")


if __name__ == "__main__":
    kinds = {"icons": icons, "photos": photos, "clips": clips}
    asked = sys.argv[2:]
    names = [x for x in asked if x not in kinds]
    for kind, make in kinds.items():
        if kind in asked or not asked or (names and kind != "icons" and not set(asked) & set(kinds)):
            make(names)
