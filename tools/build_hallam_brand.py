#!/usr/bin/env python
"""Fabrique l'identite Hallam du front (elle etait marquee Marketflow).

  - extrait le logo vectoriel officiel (SVG inline de la page de reference)
  - telecharge le favicon officiel et regenere la plage d'icones
  - reecrit manifest.json et les meta-tags de app.html
"""
from __future__ import annotations

import io
import json
import os
import re
import sys
import urllib.request

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND = os.path.join(ROOT, "frontend")
PUBLIC = os.path.join(FRONTEND, "public")
ICONS = os.path.join(PUBLIC, "icons")
IMAGES = os.path.join(PUBLIC, "images")

FAVICON_URL = "https://hallam.agency/wp-content/uploads/2023/04/cropped-Favicon-300x300.png"

ICON_SIZES = [72, 96, 128, 144, 152, 180, 192, 384, 512, 1024]

PLATFORM_NAME = "Hallam Station"
PLATFORM_TITLE = "Hallam Station | Creative Agency Platform"
PLATFORM_DESCRIPTION = (
    "Hallam Station - the member platform behind the Hallam creative agency: "
    "data lots, Drive Points, KYC and withdrawals."
)
PLATFORM_URL = "https://www.hallam.services"

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


def extract_logo() -> str:
    """Recupere le SVG du logo dans la page de reference et le rend autonome."""
    page = os.path.join(PUBLIC, "landing.html")
    with io.open(page, encoding="utf-8", errors="replace") as fh:
        html = fh.read()
    idx = html.find('class="top-bar__company-logo"')
    if idx < 0:
        raise SystemExit("logo Hallam introuvable dans landing.html")
    start = html.rfind("<svg", 0, idx)
    end = html.find("</svg>", idx) + len("</svg>")
    svg = html[start:end]
    # rend le SVG autonome : la couleur du remplissage venait du CSS du theme
    svg = svg.replace('class="top-bar__company-logo"', "")
    svg = svg.replace('class="cls-1"', 'fill="#ffffff"')
    svg = svg.replace('id="Layer_1"', 'id="hallam-logo"')
    svg = svg.replace('data-name="Layer 1"', 'data-name="Hallam"')
    svg = svg.replace("<svg ", '<svg role="img" aria-label="Hallam" ', 1)
    dest = os.path.join(IMAGES, "hallam-logo.svg")
    os.makedirs(IMAGES, exist_ok=True)
    with io.open(dest, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(svg)
    return dest


def build_icons() -> str:
    """Regenere la plage d'icones a partir du favicon officiel Hallam."""
    os.makedirs(ICONS, exist_ok=True)
    raw = fetch(FAVICON_URL)
    src = os.path.join(ICONS, "_hallam-source.png")
    with io.open(src, "wb") as fh:
        fh.write(raw)
    with Image.open(src) as img:
        img = img.convert("RGBA")
        # le favicon officiel est un logo sur fond transparent : on pose un fond sombre
        bg = Image.new("RGBA", img.size, (5, 5, 7, 255))
        bg.alpha_composite(img)
        for size in ICON_SIZES:
            out = bg.resize((size, size), Image.LANCZOS)
            out.save(os.path.join(ICONS, "icon-%d.png" % size), "PNG", optimize=True)
    os.remove(src)
    return ICONS


def write_manifest() -> str:
    path = os.path.join(PUBLIC, "manifest.json")
    with io.open(path, encoding="utf-8") as fh:
        data = json.load(fh)
    data["name"] = "%s - Hallam Creative Agency Platform" % PLATFORM_NAME
    data["short_name"] = "Hallam"
    data["description"] = PLATFORM_DESCRIPTION
    data["theme_color"] = "#231e22"
    data["background_color"] = "#050507"
    data["categories"] = ["business", "productivity"]
    data["icons"] = [
        {
            "src": "/icons/icon-%d.png" % size,
            "sizes": "%dx%d" % (size, size),
            "type": "image/png",
            "purpose": "any maskable" if size == 512 else "any",
        }
        for size in ICON_SIZES
    ]
    with io.open(path, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(data, fh, indent=2, ensure_ascii=False)
        fh.write("\n")
    return path


def rewrite_html_meta(path: str) -> bool:
    if not os.path.exists(path):
        return False
    with io.open(path, encoding="utf-8") as fh:
        html = fh.read()

    keywords = (
        '<meta name="keywords" content="hallam, hallam station, creative agency,'
        ' b2b campaigns, brand strategy, digital marketing, drive points" />'
    )
    og_image = "https://hallam.agency/wp-content/uploads/2023/05/site-image.png"

    replacements = [
        (r'<meta\s+name="keywords"[\s\S]*?/>', keywords),
        (r'<meta\s+name="author"[^>]*>', '<meta name="author" content="Hallam" />'),
        (r'<link rel="canonical"[^>]*>', '<link rel="canonical" href="%s/" />' % PLATFORM_URL),
        (r'<meta\s+property="og:title"[\s\S]*?/>',
         '<meta property="og:title" content="%s | Hallam" />' % PLATFORM_NAME),
        (r'<meta\s+property="og:description"[\s\S]*?/>',
         '<meta property="og:description" content="%s" />' % PLATFORM_DESCRIPTION),
        (r'<meta\s+property="og:image"[^>]*/>',
         '<meta property="og:image" content="%s" />' % og_image),
        (r'<meta\s+property="og:url"[^>]*>',
         '<meta property="og:url" content="%s/" />' % PLATFORM_URL),
        (r'<meta\s+name="twitter:title"[^>]*>',
         '<meta name="twitter:title" content="%s | Hallam" />' % PLATFORM_NAME),
        (r'<meta\s+name="twitter:description"[\s\S]*?/>',
         '<meta name="twitter:description" content="%s" />' % PLATFORM_DESCRIPTION),
        (r'<meta\s+name="twitter:image"[^>]*/>',
         '<meta name="twitter:image" content="%s" />' % og_image),
        (r'<meta\s+name="apple-mobile-web-app-title"[^>]*>',
         '<meta name="apple-mobile-web-app-title" content="Hallam" />'),
        (r'"@type":\s*"WebApplication",\s*"name":\s*"[^"]*",\s*"url":\s*"[^"]*",',
         '"@type": "WebApplication", "name": "%s", "url": "%s/",' % (PLATFORM_NAME, PLATFORM_URL)),
        (r'"@type":\s*"Organization",\s*"name":\s*"[^"]*",\s*"url":\s*"[^"]*",?',
         '"@type": "Organization", "name": "Hallam", "url": "https://hallam.agency/",'),
        (r'"description":\s*"[^"]*",',
         '"description": "%s",' % PLATFORM_DESCRIPTION),
        (r"<noscript>[\s\S]*?</noscript>",
         "<noscript>Hallam Station is the member platform of the Hallam creative agency: "
         "data lots, Drive Points, KYC and withdrawals.</noscript>"),
        (r"<title>[^<]*</title>", "<title>%s</title>" % PLATFORM_TITLE),
    ]

    for pattern, repl in replacements:
        html, count = re.subn(pattern, repl, html, count=1, flags=re.I)
        if count != 1:
            print("  ! motif non remplace (%d) : %s" % (count, pattern[:60]))

    with io.open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(html)
    return True


def main() -> int:
    print("== logo vectoriel ==")
    dest = extract_logo()
    print("  + %s (%d o)" % (os.path.relpath(dest, ROOT), os.path.getsize(dest)))

    print("== icones ==")
    build_icons()
    print("  + icons : %s" % ", ".join("icon-%d.png" % s for s in ICON_SIZES))

    print("== manifest ==")
    print("  + %s" % os.path.relpath(write_manifest(), ROOT))

    print("== meta-tags HTML ==")
    for name in ("app.html", "index.html"):
        path = os.path.join(FRONTEND, name)
        if rewrite_html_meta(path):
            print("  + frontend/%s" % name)

    print("== controles ==")
    leftovers = []
    for name in ("app.html", "index.html"):
        path = os.path.join(FRONTEND, name)
        if not os.path.exists(path):
            continue
        with io.open(path, encoding="utf-8") as fh:
            txt = fh.read()
        if re.search(r"marketflow", txt, re.I):
            leftovers.append(name)
    if leftovers:
        print("  [KO ] references Marketflow restantes : %s" % leftovers)
        return 1
    print("  [OK ] aucune reference Marketflow dans les meta-tags")
    return 0


if __name__ == "__main__":
    sys.exit(main())
