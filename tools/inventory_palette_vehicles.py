# -*- coding: utf-8 -*-
"""Inventaire palette + modele vehicules (plateforme React + back-office Next)."""
import os
import re
import json
from collections import defaultdict

ROOTS = [
    (r"C:\Users\Tresor\Documents\hallam\frontend\src", "frontend"),
    (r"C:\Users\Tresor\Documents\hallam\backend\src", "backend"),
    (r"C:\Users\Tresor\Documents\hallam agency\admin-panel\src", "admin-panel"),
    (r"C:\Users\Tresor\Documents\hallam agency\admin-panel\app", "admin-app"),
    (r"C:\Users\Tresor\Documents\hallam agency\admin-panel\styles", "admin-styles"),
]

HEX = re.compile(r"#[0-9a-fA-F]{3,8}\b")
RGB = re.compile(r"\brgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*(?:,\s*[\d.]+\s*)?\)")
HSL = re.compile(r"\bhsla?\(\s*[\d.]+\s*,\s*[\d.]+%\s*,\s*[\d.]+%")

EXT = {".ts", ".tsx", ".css", ".scss", ".js", ".jsx", ".html", ".json"}

color_files = defaultdict(lambda: defaultdict(int))
all_colors = defaultdict(int)
vehicle_files = defaultdict(int)
vehicle_words = defaultdict(int)

VEHICLE_RE = re.compile(
    r"\b(vehicle|vehicles|car\b|cars|dealership|dealerships|promoter|promoters|campaign|campaigns|"
    r"motorsports|showroom|test_drive|test-drive|automotive|toyota|honda|nissan|benz|bmw|ford\b|"
    r"mustang|ranger|hilux|patrol|land_cruiser|landcruiser|ev\b|hybrid|suv|sedan)",
    re.IGNORECASE,
)

for root, label in ROOTS:
    if not os.path.isdir(root):
        continue
    for dirpath, _dirs, files in os.walk(root):
        for fn in files:
            ext = os.path.splitext(fn)[1].lower()
            if ext not in EXT:
                continue
            path = os.path.join(dirpath, fn)
            rel = os.path.relpath(path, root).replace("\\", "/")
            try:
                with open(path, "r", encoding="utf-8") as fh:
                    text = fh.read()
            except Exception:
                continue

            found = set()
            for m in HEX.finditer(text):
                found.add(m.group(0).lower())
            for m in RGB.finditer(text):
                found.add(m.group(0).lower())
            for m in HSL.finditer(text):
                found.add(m.group(0).lower())
            for c in found:
                all_colors[c] += 1
                color_files[c][f"{label}/{rel}"] += 1

            if VEHICLE_RE.search(text) or "vehicle" in fn.lower():
                n = len(VEHICLE_RE.findall(text))
                vehicle_files[f"{label}/{rel}"] = n
                for w in VEHICLE_RE.finditer(text):
                    vehicle_words[w.group(0).lower()] += 1

print("=== COULEURS DISTINCTES ===")
print("total distinctes:", len(all_colors))
print()
print("--- top 80 ---")
for c, n in sorted(all_colors.items(), key=lambda kv: -kv[1])[:80]:
    print(f"{n:6d}  {c}")

print()
print("=== FICHIERS AVEC MENTIONS VEHICULES (top 40) ===")
for f, n in sorted(vehicle_files.items(), key=lambda kv: -kv[1])[:40]:
    print(f"{n:6d}  {f}")

print()
print("=== MOTS VEHICULES ===")
for w, n in sorted(vehicle_words.items(), key=lambda kv: -kv[1])[:50]:
    print(f"{n:6d}  {w}")

# dump machine-readable
out = {
    "colors": {c: {"count": n, "files": dict(color_files[c])} for c, n in all_colors.items()},
    "vehicle_files": vehicle_files,
    "vehicle_words": vehicle_words,
}
with open(r"C:\Users\Tresor\Documents\hallam\tools\palette_inventory.json", "w", encoding="utf-8") as fh:
    json.dump(out, fh, indent=1, ensure_ascii=False)
print()
print("JSON -> tools/palette_inventory.json")
