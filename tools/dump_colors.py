# -*- coding: utf-8 -*-
"""Dump exhaustif des couleurs (hex + rgba) par fichier, pour construire le mapping Hallam."""
import json
import re
import sys

path = r"C:\Users\Tresor\Documents\hallam\tools\palette_inventory.json"
with open(path, "r", encoding="utf-8") as fh:
    data = json.load(fh)

colors = data["colors"]

# on ignore les fichiers de donnees vehicles (supprimes a l'etape purge) pour la migration
DROP_PREFIXES = (
    "frontend/data/verified-vehicle-expansion.generated",
    "frontend/data/vehicle-catalog",
    "frontend/data/vehicle-program",
)

def files_of(c):
    out = []
    for f in colors[c]["files"]:
        if f.startswith(DROP_PREFIXES):
            continue
        out.append(f)
    return out

multi = []
single = []
for c, info in sorted(colors.items(), key=lambda kv: (-kv[1]["count"], kv[0])):
    fs = files_of(c)
    if not fs:
        continue
    if info["count"] >= 2:
        multi.append((c, info["count"], fs))
    else:
        single.append((c, info["count"], fs))

print(f"### COULEURS UTILISEES >= 2x  ({len(multi)})")
for c, n, fs in multi:
    short = sorted(set(f.split("/")[-1] for f in fs))
    print(f"{n:5d}  {c:26s}  {len(fs):3d} fichier(s): {', '.join(short[:6])}")

print()
print(f"### COULEURS PONCTUELLES ({len(single)})")
line = []
for c, n, fs in single:
    line.append(c)
for i in range(0, len(line), 8):
    print("  ".join(f"{x:<26s}" for x in line[i:i + 8]))
