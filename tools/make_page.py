"""Writes the plain list of projects into index.html, for readers and search engines without JavaScript.

python tools/make_page.py
"""

from __future__ import annotations

import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INTRO = """<h1>Oleh Kropyva</h1>
<p>I build hardware, robots and the software that runs them. Master's student at Lublin University of Technology, Lublin, Poland.</p>
<p>This page is a desktop with windows and programs, it needs JavaScript. Here is the same content as a list.</p>
<h2>Projects</h2>"""
OUTRO = """<h2>Contact</h2>
<p><a href="mailto:mail@kropyva.com">mail@kropyva.com</a>, <a href="https://github.com/hapole0n">github.com/hapole0n</a>, <a href="https://kropyva.com">kropyva.com</a></p>"""


def main() -> None:
    projects = json.loads((ROOT / "data" / "projects.json").read_text(encoding="utf-8"))
    rows = [f'<li><a href="https://github.com/hapole0n/{p["repo"]}">{html.escape(p["name"])}</a>. {html.escape(p["en"]["text"])}</li>' for p in projects]
    body = "\n".join([INTRO, "<ul>", *rows, "</ul>", OUTRO])
    page = ROOT / "index.html"
    text = page.read_text(encoding="utf-8")
    text = re.sub(r"(<!-- plain:start -->\n).*?(<!-- plain:end -->)", lambda m: m[1] + body + "\n" + m[2], text, flags=re.S)
    page.write_text(text, encoding="utf-8")
    print(len(projects), "projects in the plain list")


if __name__ == "__main__":
    main()
