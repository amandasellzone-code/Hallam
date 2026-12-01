# -*- coding: utf-8 -*-
"""
Renommage des tokens de couleur de l'ancienne nomenclature MarketFlow
vers la nomenclature Hallam.

Variables CSS et classes utilitaires uniquement : aucune valeur hexadecimale
n'est touchee ici (voir migrate_palette_hallam.py pour les valeurs).
"""
import os
import re
import sys
from collections import defaultdict

# --------------------------------------------------------------------------
# Variables CSS : ancien nom -> nouveau nom
# --------------------------------------------------------------------------
VARS = [
    # plus long d'abord pour eviter les collisions de prefixe
    ("--accent-gold-light", "--accent-primary-light"),
    ("--accent-gold-dark", "--accent-primary-dark"),
    ("--accent-gold-soft", "--accent-gold-soft"),
    ("--accent-gold", "--accent-primary"),
    ("--gold-300", "--accent-cyan"),
    ("--gold-400", "--accent-primary"),
    ("--gold-500", "--accent-primary-dark"),
    ("--gold-600", "--accent-primary-deep"),
    ("--gold-200", "--accent-mint"),
    ("--border-gold", "--border-accent"),
    ("--shadow-gold", "--shadow-accent"),
    ("--c-gold-glow", "--c-accent-glow"),
    ("--c-gold-dim", "--c-accent-dim"),
    ("--c-gold", "--c-accent"),
    ("--c-accent-blue", "--c-violet"),
]

# --------------------------------------------------------------------------
# Classes utilitaires : ancien nom -> nouveau nom
# Noms choisis pour ne pas entrer en conflit avec les utilitaires generes
# par Tailwind (accent / accent-light / accent-primary n'existent pas dans
# tailwind.config.js, contrairement a `accent` qui existe).
# --------------------------------------------------------------------------
CLASSES = [
    ("gold-text-gradient", "accent-text-gradient"),
    ("text-gold-light", "text-accent-light"),
    ("text-gold", "text-accent-primary"),
    ("bg-gold", "bg-accent-primary"),
    ("border-gold", "border-accent-primary"),
    ("badge--gold", "badge--accent"),
    ("glass-card--gold", "glass-card--accent"),
    ("gold-gradient", "accent-gradient"),
]

# --------------------------------------------------------------------------
# Cibles
# --------------------------------------------------------------------------
SKIP_DIR_PARTS = {"node_modules", ".git", "dist", ".next", "build", "coverage",
                  "public", "showcase-assets", "android", "ios", "cypress"}
EXTS = {".ts", ".tsx", ".css", ".scss", ".js", ".jsx", ".mjs", ".cjs"}

TARGETS = []
for root in (r"C:\Users\Tresor\Documents\hallam\frontend\src",
             r"C:\Users\Tresor\Documents\hallam\backend\src"):
    if not os.path.isdir(root):
        continue
    for dirpath, dirs, files in os.walk(root):
        dirs[:] = [d for d in dirs if d not in SKIP_DIR_PARTS]
        for fn in files:
            if os.path.splitext(fn)[1].lower() in EXTS:
                TARGETS.append(os.path.join(dirpath, fn))

# Fichiers de donnees vehicles : purges a l'etape suivante
VEHICLE_DATA = ("vehicle-catalog.ts", "verified-vehicle-expansion.generated.ts")
TARGETS = [t for t in TARGETS if not t.endswith(VEHICLE_DATA)]

apply_mode = "--apply" in sys.argv

VAR_RE = re.compile(r"var\((--[a-z0-9-]+)\)")
DEF_RE = re.compile(r"(--[a-z0-9-]+)\s*:")

VAR_MAP = dict(VARS)
CLASS_MAP = dict(CLASSES)

STATS = defaultdict(int)


def rename_in_text(text):
    def sub_var(m):
        name = m.group(1)
        new = VAR_MAP.get(name)
        if new and new != name:
            STATS["var " + name + " -> " + new] += 1
            return "var(" + new + ")"
        return m.group(0)

    def sub_def(m):
        name = m.group(1)
        new = VAR_MAP.get(name)
        if new and new != name:
            STATS["def " + name + " -> " + new] += 1
            return new + ":"
        return m.group(0)

    text = VAR_RE.sub(sub_var, text)
    text = DEF_RE.sub(sub_def, text)

    # classes : remplacement sur frontieres de mot
    for old, new in CLASSES:
        pattern = re.compile(r"(?<![\w-])" + re.escape(old) + r"(?![\w-])")
        text, n = pattern.subn(new, text)
        if n:
            STATS["cls " + old + " -> " + new] += n

    return text


total = 0
for path in TARGETS:
    with open(path, "r", encoding="utf-8") as fh:
        original = fh.read()
    updated = rename_in_text(original)
    if updated != original:
        total += 1
        if apply_mode:
            with open(path, "w", encoding="utf-8", newline="") as fh:
                fh.write(updated)

print("Fichiers cibles   :", len(TARGETS))
print("Fichiers modifies :", total, "(applique)" if apply_mode else "(dry-run)")
print()
for k, v in sorted(STATS.items()):
    print("%6d  %s" % (v, k))
