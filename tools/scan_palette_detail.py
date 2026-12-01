"""Detail des hex hors palette : par fichier, avec le contexte."""
import collections
import io
import os
import re

ROOT = r"C:\Users\Tresor\Documents\hallam"
PALETTE = {
    "#ffffff", "#f7f7f7", "#f1f1f1", "#e6e6e6",
    "#231e22", "#272125",
    "#a7a5a7", "#878385", "#7b787a", "#666666",
    "#0066ff", "#0058db", "#0047b3", "#10346f",
    "#06daf6", "#00f5be", "#ff4ba3", "#ff4c56", "#9130ff", "#ffd700",
    # rampes neutres derivees
    "#141114", "#1c181b", "#2b2529", "#322c30", "#3a3338", "#3e373c",
    "#423a3f", "#4a4247", "#161215", "#221d21", "#262124", "#383137",
    "#141215", "#6f6a6d", "#c9c6c8",
    # teinte Bronze documentee (contrat §3)
    "#c9a227",
}
HEX = re.compile(r"#[0-9a-fA-F]{6}\b")
TARGETS = [
    ("frontend/src", "CODE FRONT (a migrer)"),
    ("backend/src", "CODE BACKEND (a migrer)"),
    ("frontend/app.html", "app.html"),
    ("frontend/public/manifest.json", "manifest.json"),
    ("frontend/public/sw.js", "sw.js"),
    ("frontend/capacitor.config.json", "capacitor.config.json"),
    ("frontend/public/account-deletion", "pages legales"),
    ("frontend/public/privacy-policy", "pages legales"),
    ("frontend/public/terms-of-service", "pages legales"),
    ("frontend/styles", "styles (code mort ?)"),
    ("frontend/scripts", "scripts"),
    ("frontend/public/index.html", "vitrine"),
    ("frontend/public/landing.html", "vitrine"),
    ("showcase", "showcase (copie reference)"),
    ("fresh_hallam_index.html", "racine"),
]

for rel, label in TARGETS:
    base = os.path.join(ROOT, rel)
    if not os.path.exists(base):
        continue
    hits = collections.Counter()
    files = set()
    if os.path.isfile(base):
        walk = [(os.path.dirname(base), [], [os.path.basename(base)])]
    else:
        walk = os.walk(base)
    for dirpath, dirnames, filenames in walk:
        dirnames[:] = [d for d in dirnames if d not in ("node_modules", "dist", ".next")]
        for name in filenames:
            if not name.endswith((".ts", ".tsx", ".css", ".html", ".json", ".js", ".mjs")):
                continue
            path = os.path.join(dirpath, name)
            try:
                with io.open(path, encoding="utf-8", errors="replace") as fh:
                    text = fh.read()
            except OSError:
                continue
            for m in HEX.finditer(text):
                hexv = m.group(0).lower()
                if hexv in PALETTE:
                    continue
                hits[hexv] += 1
                files.add(os.path.relpath(path, ROOT).replace("\\", "/"))
    if hits:
        total = sum(hits.values())
        print("%-28s %3d occurrences / %2d couleurs | %d fichier(s)"
              % (label, total, len(hits), len(files)))
        for hexv, count in hits.most_common(8):
            print("      %-9s x%d" % (hexv, count))
