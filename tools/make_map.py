"""The pixel map of the hackathon window.

python tools/make_map.py countries-50m.json

The file is Natural Earth, public domain, in the npm package world-atlas. One pixel of the picture is one pixel of the page.
assets/js/apps/hackathons.js uses the same projection to put the pins in the right places.
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

W, H, LEFT, TOP, SCALE = 264, 246, 6.0, 62.75, 264 / 28          # longitude and latitude of the corner, pixels for one degree
SEA, WAVE, LAND, SHORE, BORDER, VISITED = (0, 88, 128), (8, 104, 144), (120, 160, 96), (24, 48, 40), (84, 120, 72), (188, 204, 116)
BIG = 4


def mercator(lat: float) -> float:
    return math.degrees(math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)))


def place(lon: float, lat: float, k: int = 1) -> tuple[float, float]:
    return (lon - LEFT) * SCALE * k, (mercator(TOP) - mercator(min(lat, 84))) * SCALE * k


def main(path: str) -> None:
    topo = json.loads(Path(path).read_text())
    (kx, ky), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
    arcs = []
    for arc in topo["arcs"]:
        x = y = 0
        line = []
        for dx, dy, *_ in arc:
            x, y = x + dx, y + dy
            line.append((x * kx + tx, y * ky + ty))
        arcs.append(line)

    def ring(numbers):
        out = []
        for n in numbers:
            out += (arcs[n] if n >= 0 else arcs[~n][::-1])[1 if out else 0:]
        return [place(*p, BIG) for p in out]

    ids = Image.new("L", (W * BIG, H * BIG), 0)
    draw, names = ImageDraw.Draw(ids), {}
    for i, g in enumerate(topo["objects"]["countries"]["geometries"], 1):
        polygons = [g["arcs"]] if g["type"] == "Polygon" else g.get("arcs", [])
        for polygon in polygons:
            points = ring(polygon[0])
            if not any(-400 < x < W * BIG + 400 and -400 < y < H * BIG + 400 for x, y in points):
                continue
            names[i] = g["properties"]["name"]
            draw.polygon(points, fill=i)
            for hole in polygon[1:]:
                draw.polygon(ring(hole), fill=0)
    big = np.asarray(ids).reshape(H, BIG, W, BIG).transpose(0, 2, 1, 3).reshape(H, W, -1)
    small = np.array([[np.bincount(c).argmax() for c in row] for row in big])      # the country with most of the 16 points
    out = np.zeros((H, W, 3), np.uint8)
    out[:] = SEA
    yy, xx = np.mgrid[0:H, 0:W]
    out[(yy % 8 == 0) & ((xx + yy // 8 % 2 * 8) % 16 < 5)] = WAVE
    visited = [i for i, n in names.items() if n in ("Poland", "Finland")]
    out[small > 0] = LAND
    out[np.isin(small, visited)] = VISITED
    for dy, dx in ((0, 1), (1, 0)):
        other = np.roll(small, (-dy, -dx), (0, 1))
        edge = small != other
        edge[-1 if dy else slice(None), slice(None) if dy else -1] = False
        out[edge & (small > 0) & (other > 0)] = BORDER
        out[edge & ((small == 0) | (other == 0))] = SHORE
    target = Path(__file__).resolve().parents[1] / "assets" / "map.png"
    Image.fromarray(out).quantize(16, dither=Image.Dither.NONE).save(target, optimize=True)
    print(target.name, target.stat().st_size, "bytes")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
