"""Two icons that are not in the common set: a palette for Paint and a book for the guest book."""
from __future__ import annotations

from PIL import Image, ImageDraw


def paint() -> Image.Image:
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([1, 9, 26, 29], fill="#000")
    d.ellipse([2, 10, 25, 28], fill="#d8a860")
    d.arc([3, 11, 24, 27], 180, 280, fill="#f4d8a0")
    d.ellipse([15, 21, 20, 25], fill="#000")
    d.ellipse([16, 22, 19, 24], fill=(0, 0, 0, 0))
    for x, y, c in ((5, 17, "#d02020"), (9, 13, "#ffd21e"), (15, 12, "#2f9e4c"), (7, 22, "#2f6fe0")):
        d.ellipse([x, y, x + 3, y + 3], fill=c, outline=None)
    d.line([(17, 19), (28, 5)], fill="#000", width=4)      # brush
    d.line([(18, 18), (28, 5)], fill="#ff8040", width=2)
    d.polygon([(14, 23), (15, 18), (19, 20)], fill="#000")
    d.line([(15, 21), (17, 19)], fill="#2f6fe0")
    d.rectangle([26, 2, 30, 6], fill="#000")
    d.rectangle([27, 3, 29, 5], fill="#ffd21e")
    return im


def guests() -> Image.Image:
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(1, 8), (15, 10), (16, 11), (17, 10), (30, 8), (30, 27), (17, 29), (15, 29), (1, 27)], fill="#000")
    d.polygon([(2, 9), (15, 11), (15, 27), (2, 25)], fill="#fff")
    d.polygon([(17, 11), (29, 9), (29, 25), (17, 27)], fill="#f0f0e0")
    d.line([(2, 26), (15, 28), (17, 28), (29, 26)], fill="#a03020")
    for y in (13, 16, 19, 22):
        d.line([(4, y), (13, y + 1)], fill="#7088c0")
    d.line([(19, 16), (21, 14), (22, 18), (24, 14), (25, 17), (27, 15)], fill="#000080")
    d.line([(19, 21), (27, 20)], fill="#c0c0b0")
    d.line([(22, 12), (30, 1)], fill="#000", width=3)      # pen
    d.line([(23, 11), (30, 2)], fill="#2f6fe0")
    return im


def small(im: Image.Image) -> Image.Image:
    """Half the size without soft edges."""
    out = im.resize((16, 16), Image.LANCZOS)
    a = out.getchannel("A").point(lambda v: 255 if v > 110 else 0)
    out.putalpha(a)
    return out


EXTRA = {"paint": paint, "guests": guests}
