"""Writes the page in plain text into index.html, for readers and search engines without JavaScript, and sitemap.xml.

python tools/make_page.py

The projects come from data/projects.json, so a repository that is not in that file is not linked anywhere.
"""
from __future__ import annotations

import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://hapole0n.github.io/"
INTRO = """<h1>Oleh Kropyva</h1>
<p>I build hardware, robots and the software that runs them. I am a master's student at Lublin University of Technology and I lead the student research group PRIvE. For four years I also repaired car electronics. In 2026 I went to nine hackathons and founded DDDS, a system that finds small drones by sound.</p>
<p>This page is a desktop with windows and programs, it needs JavaScript. Here is the same content as a list.</p>
<h2>Projects</h2>"""
OUTRO = """<h2>Hackathons in 2026</h2>
<ul>
<li>Detect and Defend, Rzeszów, March: DDDS, 2nd place of 16</li>
<li>EUDIS Defence Hackathon, Kraków, March: DDDS</li>
<li>CASSINI, Space for Water, Wrocław, April: Municipal Water Disaster Copilot, 5th place of 21</li>
<li>Hackology II, Lublin, May: ShelfSight</li>
<li>Drone Innovation Hackathon 2, Tampere, June: AeroRozum Detect, 2nd place of 18</li>
<li>European Defense Tech Hackathon, Warsaw, June: DDDS</li>
<li>Alien Bazaar, Warsaw, September: TrashDrop, 4th place of 20</li>
<li>HackNation, Bydgoszcz, November: KROPKA</li>
<li>Ho Ho Hack, Warsaw, December: safety of AI agents</li>
</ul>
<h2>Book chapter</h2>
<p>S. M. Słupski, O. Kropyva, S. Metelska, V. Yurevich, D. Czerw: Alternatywna metoda diagnostyczna wykorzystująca moduły pokładowe jako miejsce niezbędnych parametrów eksploatacyjnych w przypadku trudnych usterek w samochodach. Lublin: KAPRINT, 2025, pages 75-82. <a href="https://pub.pollub.pl/publication/34833/">Record of the book</a></p>
<h2>Contact</h2>
<p><a href="mailto:mail@kropyva.com">mail@kropyva.com</a>, <a href="https://www.linkedin.com/in/oleh-kropyva/">LinkedIn</a>, <a href="https://github.com/hapole0n">github.com/hapole0n</a>, <a href="https://kropyva.com">kropyva.com</a></p>"""


def main() -> None:
    projects = json.loads((ROOT / "data" / "projects.json").read_text(encoding="utf-8"))
    rows = [f'<li><a href="https://github.com/hapole0n/{p["repo"]}">{html.escape(p["name"])}</a>. {html.escape(p["en"]["text"])}</li>' for p in projects]
    body = "\n".join([INTRO, "<ul>", *rows, "</ul>", OUTRO])
    page = ROOT / "index.html"
    text = page.read_text(encoding="utf-8")
    text = re.sub(r"(<!-- plain:start -->\n).*?(<!-- plain:end -->)", lambda m: m[1] + body + "\n" + m[2], text, flags=re.S)
    page.write_text(text, encoding="utf-8", newline="\n")
    (ROOT / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>{SITE}</loc></url>\n</urlset>\n', encoding="utf-8", newline="\n")
    print(len(projects), "projects in the plain list")


if __name__ == "__main__":
    main()
