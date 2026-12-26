"""Clips, photos and icons of the page. The sources are private originals, only the results are in the repository.

Clips are small 4:3 films in full colour. The page itself reduces them to a few colours while they play.
Photos are saved twice: a small version for the 256 colour mode and a larger one.
"""
from __future__ import annotations

import glob
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
if len(sys.argv) < 2:
    sys.exit("usage: python tools/make_media.py FOLDER_WITH_ORIGINALS [icons]")
SRC = Path(sys.argv[1])
sys.path.insert(0, str(SRC / "styl"))
import film  # noqa: E402
from ikony import ICONS, icon  # noqa: E402
from ikony2 import ICONS2  # noqa: E402
from okna import dither  # noqa: E402

W = SRC / "wideo" / "raw"
CW, CH, FPS = 336, 252, 12
CLIPS = [  # name, [(file, start, seconds, crop settings)]
    ("spectacles", [("V16a.ivf", 13.6, 8.4, dict(cx=.42, cy=.72, zoom=1.35, eq="contrast=1.25:brightness=0.09:saturation=1.7:gamma=1.45"))]),
    ("arm", [("V0.mp4", 1.5, 4.2, dict(cx=.7, cy=.52, zoom=1.05)), ("V0.mp4", 6.6, 4.4, dict()), ("V0.mp4", 12.0, 5.6, dict(cy=.5))]),
    ("bcm", [("V42.mp4", 1.0, 3.0, dict(cx=.45)), ("V43.mp4", 4.7, 4.6, dict(cx=.32, cy=.66, zoom=1.25)), ("V41.mp4", 2.6, 4.4, dict(cx=.55, cy=.40)),
             ("V41.mp4", 9.5, 2.4, dict(cy=.5)), ("V41.mp4", 13.0, 1.0, dict(cx=.55, cy=.42))]),
    ("radar", [("V50.mp4", 4.6, 7.4, dict(cx=.45, cy=.36))]),
    ("arena", [("V30dron.mp4", 4.3, 9.5, dict(cx=.36, cy=.40, zoom=1.2, denoise="hqdn3d=2:2:3:3"))]),
    ("night", [("V51.mp4", 0.0, 6.8, dict())]),
    ("hacknation", [("V60.mp4", 0.2, 6.2, dict()), ("V61.mp4", 0.4, 3.4, dict(cy=.5))]),
    ("humanoid", [("V15.mp4", 1.0, 4.0, dict(cy=.5))]),
]
PHOTOS = [  # file, crop centre, name
    ("webp/002_*", "stage"), ("mail/alien_2.jpg", "trashdrop-team"), ("webp/119_*", "rebot"), ("webp/116_*", "workbench"),
    ("webp/061_*", "bcm-can"), ("webp/057_*", "bcm-panel"), ("webp/066_*", "bcm-lamps"), ("webp/079_*", "bcm-scope"), ("webp/080_*", "bcm-first"),
    ("webp/034_*", "ddds-radar"), ("webp/038_*", "krakow"), ("webp/017_*", "tampere-team"), ("webp/022_*", "nokia-arena"), ("webp/107_*", "drone"),
    ("webp/092_*", "launchpads"), ("mail/tesla_1.jpg", "tesla-coil"), ("mail/bldc_1.jpg", "motor-team"), ("webp/124_*", "humanoid"),
]


def clips():
    out = ROOT / "assets" / "media"
    out.mkdir(parents=True, exist_ok=True)
    info = {}
    for name, parts in CLIPS:
        frames = [film.frames(W / f, t, d, FPS, CW, CH, **kw) for f, t, d, kw in parts]
        path = out / f"{name}.mp4"
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{CW}x{CH}", "-r", str(FPS), "-i", "-",
                              "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(path)],
                             stdin=subprocess.PIPE)
        n = 0
        for a in frames:
            p.stdin.write(a.tobytes())
            n += len(a)
        p.stdin.close()
        p.wait()
        film.dither_all(frames[0][len(frames[0]) // 2][None], 28, 24)[0].save(out / f"{name}.png", optimize=False)
        info[name] = round(n / FPS, 1)
        print(name, n, "frames", path.stat().st_size // 1024, "KB")
    (out / "clips.json").write_text(json.dumps(info))


def photos():
    out = ROOT / "assets" / "photos"
    out.mkdir(parents=True, exist_ok=True)
    for pat, name in PHOTOS:
        src = glob.glob(str(SRC / "foto" / pat))[0]
        im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        big = im.copy()
        big.thumbnail((1280, 1280), Image.LANCZOS)
        big.save(out / f"{name}.webp", quality=78, method=6)
        small = im.copy()
        small.thumbnail((420, 316), Image.LANCZOS)
        dither(small, 40, 26).quantize(64, dither=Image.Dither.NONE).save(out / f"{name}.png")
        th = ImageOps.fit(im, (72, 54), Image.LANCZOS)
        dither(th, 24, 26).quantize(32, dither=Image.Dither.NONE).save(out / f"{name}-t.png")
        print(name, big.size, small.size, (out / f"{name}.webp").stat().st_size // 1024, (out / f"{name}.png").stat().st_size // 1024, "KB")


def icons():
    out = ROOT / "assets" / "icons"
    out.mkdir(parents=True, exist_ok=True)
    for n in [*ICONS, *ICONS2]:
        icon(n, 32).save(out / f"{n}.png")
        icon(n, 16).save(out / f"{n}-16.png")
    fav = icon("cebularz", 32).resize((64, 64), Image.NEAREST)
    fav.save(ROOT / "favicon.png")


if __name__ == "__main__":
    what = sys.argv[2:] or ["icons", "photos", "clips"]
    for w in what:
        globals()[w]()
