"""Scan exhaustif de la palette Hallam sur tout le depot (hors dependances).

Liste les hexadecimal hors palette autorisee, fichier par fichier.
Les variantes 8 chiffres (base 6 + alpha) sont tolerees si la base est
dans la palette.
"""
import io
import os
import re
import sys
from collections import Counter, defaultdict

REPO = r"C:\Users\Tresor\Documents\hallam"

PALETTE = {
    "#ffffff", "#f7f7f7", "#f1f1f1", "#e6e6e6",
    "#231e22", "#272125",
    "#a7a5a7", "#878385", "#7b787a", "#666666",
    "#0066ff", "#0058db", "#0047b3", "#10346f",
    "#06daf6", "#00f5be", "#ff4ba3", "#ff4c56", "#9130ff", "#ffd700",
}

# Rampes de surfaces neutres derivees (cf. contrat de migration).
NEUTRALS = {
    "#141114", "#1c181b", "#2b2529", "#322c30", "#3a3338", "#3e373c",
    "#423a3f", "#4a4247", "#161215", "#221d21", "#262124", "#383137",
    "#141215", "#6f6a6d", "#c9c6c8",
    # teinte de niveau Bronze derivee (contrat §3)
    "#c9a227",
}

OK = PALETTE | NEUTRALS

SKIP_DIRS = {
    "node_modules", "dist", ".git", "build", ".next", "coverage",
    "showcase-assets", "receiptlab", "scraped_showcase", "scraped_data",
    "mirror", "public/images", "public/icons",
}

EXTS = (".ts", ".tsx", ".css", ".html", ".js", ".jsx", ".json", ".mjs")


def norm_hex(match: str) -> str:
    value = match.lower()
    if len(value) == 4:
        return "#" + "".join(c * 2 for c in value[1:])
    return value


def main() -> int:
    counter = Counter()
    where = defaultdict(set)

    for dirpath, dirnames, filenames in os.walk(REPO):
        rel_dir = os.path.relpath(dirpath, REPO).replace("\\", "/")
        dirnames[:] = [
            d for d in dirnames
            if d not in SKIP_DIRS and not rel_dir.startswith("tools")
        ]
        if rel_dir.startswith("tools"):
            continue
        for name in filenames:
            if not name.endswith(EXTS):
                continue
            path = os.path.join(dirpath, name)
            try:
                with io.open(path, encoding="utf-8", errors="replace") as fh:
                    text = fh.read()
            except Exception:
                continue
            rel = os.path.relpath(path, REPO).replace("\\", "/")
            for match in re.finditer(r"#([0-9a-fA-F]{3,8})\b", text):
                value = norm_hex("#" + match.group(1))
                if len(match.group(1)) == 8:
                    base = value[:7]
                    if base in OK:
                        continue
                if value in OK:
                    continue
                counter[value] += 1
                where[value].add(rel)

    total = sum(counter.values())
    print("Occurrences hors palette : %d sur %d couleurs distinctes" % (total, len(counter)))
    print()
    for value, count in sorted(counter.items(), key=lambda kv: (-kv[1], kv[0])):
        files = sorted(where[value])
        print("  %-10s x%-4d %s" % (value, count, ", ".join(files[:3]) + (" ..." if len(files) > 3 else "")))
    return 0


if __name__ == "__main__":
    sys.exit(main())
