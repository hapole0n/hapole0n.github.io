"""Small pictures of the projects, cut from the banners of their repositories: assets/projects/NAME.webp, for the main projects also a short film NAME.mp4.

python tools/make_thumbs.py FOLDER [NAME ...]

FOLDER holds the repositories, or only the files that are needed. tools/thumbs.json says which part of which picture is taken:
  file  picture or film in the repository
  at    0 is the first frame of a film, 1 the last (if missing: the one of five moments at which the box shows most)
  box   left, top, right, bottom as parts of the size (if missing: the widest window of the banner, without the one with the name)
  film  seconds, the film starts with the frame of the picture (none if missing)
  blob  beginning of the git number of that file, whoever fills in the table sees from it which pictures are old
A repository without that file keeps the picture it has, the page shows its icon if there is none. The films need ffmpeg.
"""
from __future__ import annotations

import io
import json
import shutil
import subprocess
import sys
from collections.abc import Iterator
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "projects"
SIZE = (372, 210)
MIDDLE = (0.32, 0.03, 0.78, 0.86)
MOMENTS = (0, 0.25, 0.5, 0.75, 0.95)
FPS = 10


def crop(frame: Image.Image, box: tuple[float, ...]) -> Image.Image:
    """The box, made smaller around its middle until it has the shape of SIZE."""
    x0, y0, x1, y1 = (part * side for part, side in zip(box, (frame.width, frame.height) * 2, strict=True))
    w, h, shape = x1 - x0, y1 - y0, SIZE[0] / SIZE[1]
    if w / h > shape:
        x0, x1 = (x0 + x1 - h * shape) / 2, (x0 + x1 + h * shape) / 2
    else:
        y0, y1 = (y0 + y1 - w / shape) / 2, (y0 + y1 + w / shape) / 2
    return frame.convert("RGB").resize(SIZE, Image.Resampling.LANCZOS, box=(x0, y0, x1, y1))


def widest_window(frame: Image.Image) -> tuple[float, ...]:
    """The inside of the widest window. A window is known by its title bar, whose upper edge is a long line of navy blue or grey. The first window has the name."""
    pixels, unit = np.asarray(frame.convert("RGB")).astype(int), frame.width / 840
    found: list[tuple[int, int, int]] = []
    for colour, tolerance in (((0, 0, 128), 26), ((128, 128, 128), 12)):
        lines = (np.abs(pixels[: frame.height // 3] - colour) < tolerance).all(axis=2)
        for y, line in enumerate(lines):
            edges = np.flatnonzero(np.diff(np.concatenate(([0], line, [0]))))
            for x0, x1 in zip(edges[::2], edges[1::2], strict=True):
                if x1 - x0 > 0.14 * frame.width and not any(min(x1, b) > max(x0, a) for a, b, _ in found):
                    found.append((x0, x1, y))
    others = sorted(found)[1:]
    if not others:
        return MIDDLE
    x0, x1, y = max(others, key=lambda w: w[1] - w[0])
    return x0 / frame.width, (y + 19 * unit) / frame.height, x1 / frame.width, 1 - 50 * unit / frame.height


def fullest(film: Image.Image, box: tuple[float, ...]) -> float:
    """The moment whose picture needs most bytes: an empty window needs few."""
    def weight(at: float) -> int:
        film.seek(round(at * (getattr(film, "n_frames", 1) - 1)))
        crop(film, box).save(memory := io.BytesIO(), "webp", quality=60)
        return memory.tell()

    return max(MOMENTS if getattr(film, "is_animated", False) else (0,), key=weight)


def frames(source: Path, at: float | None, box: tuple[float, ...] | None, seconds: float) -> Iterator[Image.Image]:
    """Pictures with FPS a second, from the frame at the given place on. After the last frame comes the first one again."""
    film = Image.open(source)
    count, now, shown = getattr(film, "n_frames", 1), 0.0, 0
    if box is None:
        film.seek(count // 2)
        box = widest_window(film)
    if at is None:
        at = fullest(film, box)
    place = round(at * (count - 1))
    while True:
        film.seek(place)
        picture = crop(film, box)               # reads the frame, only then its duration is known
        now += max(20, film.info.get("duration", 100)) / 1000
        while shown / FPS < now - 1e-6:
            yield picture
            shown += 1
            if shown >= max(1, round(seconds * FPS)):
                return
        place = (place + 1) % count


def save_film(pictures: list[Image.Image], path: Path) -> None:
    command = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{SIZE[0]}x{SIZE[1]}", "-r", str(FPS), "-i", "-", "-an",
               "-vf", "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "31", "-threads", "1",
               "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-colorspace", "bt709", "-color_range", "tv",
               "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:v", "+bitexact", "-movflags", "+faststart", str(path)]
    subprocess.run(command, input=b"".join(im.tobytes() for im in pictures), check=True)


def main(clones: Path, only: list[str]) -> None:
    table = json.loads((ROOT / "tools" / "thumbs.json").read_text(encoding="utf-8"))
    OUT.mkdir(exist_ok=True)
    wanted = {f"{name}.webp" for name in table} | {f"{name}.mp4" for name, entry in table.items() if "film" in entry}
    for old in OUT.iterdir():
        if old.name not in wanted:
            old.unlink()
    for name, entry in table.items():
        source, target = clones / name / entry["file"], OUT / f"{name}.webp"
        if source.exists() and (not only or name in only):
            film = "film" in entry and shutil.which("ffmpeg")
            pictures = list(frames(source, entry.get("at"), entry.get("box"), entry["film"] if film else 0))
            pictures[0].save(target, quality=72, method=6)
            if film:
                save_film(pictures, target.with_suffix(".mp4"))
        if not target.exists():
            print("no picture:", name)
    for kind in ("webp", "mp4"):
        sizes = [p.stat().st_size for p in OUT.glob(f"*.{kind}")]
        print(len(sizes), kind, sum(sizes) // 1024, "KB, the largest", max(sizes, default=0) // 1024, "KB")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve(), sys.argv[2:])
