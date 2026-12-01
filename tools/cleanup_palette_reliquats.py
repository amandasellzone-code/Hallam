"""Nettoie les derniers hex hors palette (hors copies fidÃ¨les du site de reference).

Cibles :
  - code front (frontend/src) : #0f0d0e -> #231e22
  - app.html / manifest.json / sw.js : #050507 -> #231e22
  - capacitor.config.json : #0a0a0b -> #231e22
  - pages legales : fond, or, liens, gris
  - frontend/styles/*.css : design system heritage (non reference par le build)
  - vitrine : aplatissement du degrade du bouton "sign up" (contrat : aplats satures)

Ne touche pas au bloc `global-styles-inline-css` de WordPress (preset colors
de la page de reference, inertes et presents tels quels sur hallam.agency).
"""
import io
import os
import re

ROOT = r"C:\Users\Tresor\Documents\hallam"

# â”€â”€ remplacements ciblÃ©s (fichier -> liste de (avant, apres)) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
FILES = {
    r"frontend\src": [("#0f0d0e", "#231e22")],
    r"frontend\app.html": [("#050507", "#231e22")],
    r"frontend\public\manifest.json": [("#050507", "#231e22")],
    r"frontend\public\sw.js": [("#050507", "#231e22")],
    r"frontend\capacitor.config.json": [("#0a0a0b", "#231e22")],
    r"frontend\public\account-deletion\index.html": [
        ("#07080a", "#231e22"), ("#171b22", "#272125"),
        ("#888888", "#878385"), ("#888;", "#878385;"),
        ("#c8c8c8", "#e6e6e6"), ("#d7b46a", "#c9a227"), ("#f0d58b", "#ffd700"),
    ],
    r"frontend\public\privacy-policy\index.html": [
        ("#07080a", "#231e22"), ("#171b22", "#272125"),
        ("#888888", "#878385"), ("#888;", "#878385;"),
        ("#c8c8c8", "#e6e6e6"), ("#d7b46a", "#c9a227"), ("#f0d58b", "#ffd700"),
    ],
    r"frontend\public\terms-of-service\index.html": [
        ("#07080a", "#231e22"), ("#171b22", "#272125"),
        ("#888888", "#878385"), ("#888;", "#878385;"),
        ("#c8c8c8", "#e6e6e6"), ("#d7b46a", "#c9a227"), ("#f0d58b", "#ffd700"),
    ],
}

# â”€â”€ design system heritage â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
STYLES = {
    "#0a0c10": "#231e22", "#111419": "#141114", "#14b8a6": "#00f5be",
    "#181c23": "#1c181b", "#1e2330": "#1c181b", "#22c55e": "#00f5be",
    "#242937": "#272125", "#2563eb": "#0066ff", "#363d4a": "#383137",
    "#555d6b": "#666666", "#60a5fa": "#06daf6", "#8a6f2e": "#c9a227",
    "#8b5cf6": "#9130ff", "#8b92a0": "#878385", "#c9a84c": "#c9a227",
    "#e2c57a": "#ffd700", "#ef4444": "#ff4c56", "#f0f2f5": "#f1f1f1",
    "#f59e0b": "#ffd700", "#f87171": "#ff4c56",
    "#050507": "#231e22", "#060608": "#141114", "#09090c": "#1c181b",
    "#0f0f13": "#141215", "#141418": "#1c181b", "#18181d": "#221d21",
    "#1a1a1f": "#262124", "#1d1d24": "#322c30", "#34d399": "#00f5be",
    "#38384a": "#3a3338", "#56566a": "#666666", "#7dd3fc": "#06daf6",
    "#818cf8": "#9130ff", "#8e8e9c": "#878385", "#8f6815": "#c9a227",
    "#a5b4fc": "#06daf6", "#b88a28": "#c9a227", "#d4a843": "#ffd700",
    "#eeeef2": "#f1f1f1", "#f0c050": "#ffd700", "#fbbf24": "#ffd700",
    "#fdb888": "#ff4ba3",
}

# â”€â”€ vitrine : aplat du bouton sign up â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
SHOWCASE = [
    ("background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%) !important;",
     "background: #0066ff !important;"),
    ("background: linear-gradient(135deg, #3aa0fd 0%, #00d7e2 100%) !important;",
     "background: #0058db !important;"),
    ("color: #0b0c10 !important;", "color: #ffffff !important;"),
    ("color: #000000 !important;", "color: #ffffff !important;"),
    ("color: #06f !important;", "color: #0066ff !important;"),
    ("rgba(0, 242, 254, 0.35)", "rgba(0, 102, 255, 0.35)"),
    ("rgba(0, 242, 254, 0.5)", "rgba(0, 102, 255, 0.5)"),
]

SHOWCASE_FILES = [
    r"frontend\public\index.html",
    r"frontend\public\landing.html",
    r"showcase\index.html",
]


def patch(path, pairs):
    if os.path.isdir(path):
        total = 0
        for dirpath, dirnames, filenames in os.walk(path):
            dirnames[:] = [d for d in dirnames if d not in ("node_modules", "dist")]
            for name in filenames:
                if name.endswith((".ts", ".tsx", ".css")):
                    total += patch(os.path.join(dirpath, name), pairs)
        return total
    if not os.path.isfile(path):
        return 0
    with io.open(path, "rb") as fh:
        raw = fh.read()
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        return 0
    updated = text
    count = 0
    for old, new in pairs:
        if old in updated:
            count += updated.count(old)
            updated = updated.replace(old, new)
    if updated != text:
        with io.open(path, "wb") as fh:
            fh.write(updated.encode("utf-8"))
    return count


def patch_ci(path, mapping):
    """Remplace les hex sans tenir compte de la casse (CSS heritage)."""
    if not os.path.isfile(path):
        return 0
    with io.open(path, "rb") as fh:
        raw = fh.read()
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        return 0
    updated = text
    count = 0
    for old, new in mapping.items():
        pattern = re.compile(re.escape(old), re.IGNORECASE)
        matches = pattern.findall(updated)
        if matches:
            count += len(matches)
            updated = pattern.sub(new, updated)
    if updated != text:
        with io.open(path, "wb") as fh:
            fh.write(updated.encode("utf-8"))
    return count


def main():
    total = 0
    for rel, pairs in FILES.items():
        path = os.path.join(ROOT, rel)
        n = patch(path, pairs)
        total += n
        print("%-58s %3d remplacement(s)" % (rel, n))

    for rel in SHOWCASE_FILES:
        path = os.path.join(ROOT, rel)
        n = patch(path, SHOWCASE)
        total += n
        print("%-58s %3d remplacement(s)" % (rel, n))

    styles_dir = os.path.join(ROOT, "frontend", "styles")
    for name in sorted(os.listdir(styles_dir)):
        if not name.endswith(".css"):
            continue
        path = os.path.join(styles_dir, name)
        n = patch_ci(path, STYLES)
        total += n
        print("%-58s %3d remplacement(s)" % ("frontend/styles/" + name, n))

    print("TOTAL : %d remplacement(s)" % total)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

