"""Pixel fonts for the page.

The banners of the repositories are drawn with Liberation fonts without antialiasing. A browser cannot
switch antialiasing off, so every glyph is rendered here as a one bit picture and written back as an
outline made of squares. At the right font size each square is exactly one pixel of the page.
Liberation is under the SIL Open Font License, the derived fonts have other names and the same licence.
VT323 and Jersey 10 are pixel fonts already, they are only cut down to the letters of the page.
"""
from __future__ import annotations

import sys
from pathlib import Path

from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import newTable
from fontTools.ttLib.tables.ttProgram import Program
from PIL import ImageFont

if len(sys.argv) < 2:
    sys.exit("usage: python tools/make_fonts.py FOLDER_WITH_LIBERATION_FONTS")
SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parents[1] / "assets" / "fonts"
FACES = [
    ("Okna Sans", "Regular", "LiberationSans-Regular.ttf", 12), ("Okna Sans", "Bold", "LiberationSans-Bold.ttf", 12),
    ("Okna Small", "Regular", "LiberationSans-Regular.ttf", 11), ("Okna Mono", "Regular", "LiberationMono-Regular.ttf", 12),
    ("Okna Mono", "Bold", "LiberationMono-Bold.ttf", 12), ("Okna Lead", "Regular", "LiberationSans-Regular.ttf", 15),
    ("Okna Lead", "Bold", "LiberationSans-Bold.ttf", 15), ("Okna Head", "Bold", "LiberationSans-Bold.ttf", 22),
    ("Okna Title", "Bold", "LiberationSans-Bold.ttf", 34),
]
UNIT = 64
CHARS = [*range(0x20, 0x7F), *range(0xA0, 0x180), *range(0x400, 0x460), 0x490, 0x491, 0x2018, 0x2019, 0x201C, 0x201D,
         0x201E, 0x2026, 0x20AC, 0x2190, 0x2191, 0x2192, 0x2193, 0x2122, 0x2126, 0x2212, 0x2248, 0x2260, 0x2264, 0x2265]


def bitmap(font, ch):
    mask, off = font.getmask2(ch, mode="1", anchor="ls")
    w, h = mask.size
    return [[bool(mask.getpixel((x, y))) for x in range(w)] for y in range(h)], off


def glyph(rows, off):
    """Rectangles: horizontal runs, joined downwards while the same run repeats."""
    pen, done = TTGlyphPen(None), set()
    for y, row in enumerate(rows):
        x = 0
        while x < len(row):
            if not row[x]:
                x += 1
                continue
            x1 = x
            while x1 < len(row) and row[x1]:
                x1 += 1
            if (x, x1, y) not in done:
                y1 = y
                while y1 < len(rows) and all(rows[y1][x:x1]) and not (x and rows[y1][x - 1]) and not (x1 < len(row) and rows[y1][x1]):
                    done.add((x, x1, y1))
                    y1 += 1
                a, b = (x + off[0]) * UNIT, (x1 + off[0]) * UNIT
                top, bot = -(y + off[1]) * UNIT, -(y1 + off[1]) * UNIT
                pen.moveTo((a, bot))
                for p in ((a, top), (b, top), (b, bot)):
                    pen.lineTo(p)
                pen.closePath()
            x = x1
    return pen.glyph()


def build(family, style, file, size):
    font = ImageFont.truetype(str(SRC / file), size, layout_engine=ImageFont.Layout.BASIC)
    cmap, glyphs, metrics = {}, {".notdef": TTGlyphPen(None).glyph()}, {".notdef": (size * UNIT // 2, 0)}
    missing = font.getmask2("\uffff", mode="1", anchor="ls")[0]
    for cp in CHARS:
        ch = chr(cp)
        m = font.getmask2(ch, mode="1", anchor="ls")[0]
        if cp > 0x7F and m.size == missing.size and bytes(m) == bytes(missing):
            continue
        name = f"u{cp:04X}"
        rows, (left, top) = bitmap(font, ch)
        wide, ink = int(round(font.getlength(ch))), [x for x in range(len(rows[0]) if rows else 0) if any(row[x] for row in rows)]
        # FreeType rounds some letters to one side, "w" and "j" by a whole pixel: "partswith". The free space is shared evenly again.
        if ink:
            before, after = left + ink[0], wide - left - ink[-1] - 1
            left += int((after - before) / 2)
        glyphs[name] = glyph(rows, (left, top))
        metrics[name] = (wide * UNIT, 0)
        cmap[cp] = name
    fb = FontBuilder(size * UNIT, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    metrics = {n: (adv, fb.font["glyf"][n].xMin if fb.font["glyf"][n].numberOfContours else 0) for n, (adv, _) in metrics.items()}
    fb.setupHorizontalMetrics(metrics)
    asc, desc = font.getmetrics()
    fb.setupHorizontalHeader(ascent=asc * UNIT, descent=-desc * UNIT)
    ps = (family + "-" + style).replace(" ", "")
    fb.setupNameTable({"familyName": f"{family} {size}", "styleName": style, "psName": f"{ps}{size}",
                       "licenseDescription": "SIL Open Font License 1.1, derived from Liberation fonts"})
    fb.setupOS2(sTypoAscender=asc * UNIT, sTypoDescender=-desc * UNIT, usWinAscent=asc * UNIT, usWinDescent=desc * UNIT,
                usWeightClass=700 if style == "Bold" else 400)
    fb.setupPost()
    # FreeType (Linux) changes the widths of letters in a font without instructions. A program that does nothing
    # (push 0, pop, four times) tells it to leave them alone.
    fb.font["prep"] = newTable("prep")
    fb.font["prep"].program = Program()
    fb.font["prep"].program.fromBytecode([0xB0, 0x00, 0x21] * 4)
    fb.font["maxp"].maxStackElements = 1
    fb.font.flavor = "woff2"
    path = OUT / f"{ps}{size}.woff2"
    fb.save(path)
    print(path.name, len(cmap), "glyphs", path.stat().st_size, "bytes")


def cut(file, chars):
    options = subset.Options(flavor="woff2", layout_features=[])
    font = subset.load_font(str(SRC / file), options)
    s = subset.Subsetter(options)
    s.populate(unicodes=chars)
    s.subset(font)
    path = OUT / f"{Path(file).stem}.woff2"
    subset.save_font(font, str(path), options)
    print(path.name, path.stat().st_size, "bytes")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for face in FACES:
        build(*face)
    cut("VT323-Regular.ttf", [c for c in CHARS if c < 0x400])
    cut("Jersey10-Regular.ttf", range(0x20, 0x7F))
