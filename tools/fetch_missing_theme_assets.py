#!/usr/bin/env python
"""Recupere les assets manquants references par les feuilles de style locales.

Les CSS du theme utilisent des chemins relatifs (url(../images/...)). Les
fichiers correspondants sont telecharges depuis hallam.agency pour que la copie
locale soit autonome et ne depende d'aucun hotlink.
"""
from __future__ import annotations

import io
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "frontend", "public", "showcase-assets")
THEME = "https://hallam.agency/wp-content/themes/hallam2022/dist/assets/"

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"

URL_RE = re.compile(r"""url\(\s*['"]?([^'")]+)['"]?\s*\)""")


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


def main() -> int:
    wanted = {}
    for dirpath, _dirs, files in os.walk(ASSETS):
        for name in files:
            if not name.endswith(".css"):
                continue
            css_path = os.path.join(dirpath, name)
            css_dir = os.path.dirname(css_path)
            with io.open(css_path, encoding="utf-8", errors="replace") as fh:
                css = fh.read()
            for ref in URL_RE.findall(css):
                if ref.startswith(("data:", "http://", "https://", "//", "#")):
                    continue
                clean = ref.split("?")[0].split("#")[0]
                if not clean:
                    continue
                target = os.path.normpath(os.path.join(css_dir, clean))
                if os.path.exists(target):
                    continue
                rel = os.path.relpath(target, ASSETS).replace(os.sep, "/")
                wanted[rel] = target

    if not wanted:
        print("  aucun asset manquant")
        return 0

    print("== assets manquants : %d ==" % len(wanted))
    failed = []
    for rel, target in sorted(wanted.items()):
        url = THEME + rel
        try:
            data = fetch(url)
        except Exception as exc:
            failed.append((rel, str(exc)[:70]))
            print("  ! %s : %s" % (rel, str(exc)[:70]))
            continue
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with io.open(target, "wb") as fh:
            fh.write(data)
        print("  + %s (%d o)" % (rel, len(data)))

    if failed:
        print("  [KO ] %d asset(s) non telecharge(s)" % len(failed))
        return 1
    print("  [OK ] tous les assets CSS sont presents en local")
    return 0


if __name__ == "__main__":
    sys.exit(main())
