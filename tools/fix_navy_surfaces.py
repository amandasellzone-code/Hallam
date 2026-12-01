# -*- coding: utf-8 -*-
"""
Correction contextuelle du navy #10346f (16,52,111) :

  * dans une ombre (box-shadow / shadow-[...])  -> noir neutre (15,13,14)
  * dans un fond (bg-*, linear-gradient, background) -> #231e22 (35,30,34)

Le navy etait un artefact du mapping par famille de teinte : il ne doit
servir ni de surface ni d'ombre dans la charte Hallam.
"""
import os
import re

ROOT = r"C:\Users\Tresor\Documents\hallam"
EXT = {".ts", ".tsx", ".css", ".scss", ".js", ".jsx"}
SKIP = {"node_modules", ".git", "dist", ".next", "build", "coverage",
        "public", "showcase-assets", "android", "ios", "cypress"}

NAVY = re.compile(r"rgba\(\s*16\s*,\s*52\s*,\s*111\s*,\s*([\d.]+)\s*\)")
SHADOW_HINT = re.compile(r"shadow|box-shadow|inset_0_1px_0", re.IGNORECASE)

changed_files = 0
changed_hits = 0

for dirpath, dirs, files in os.walk(ROOT):
    dirs[:] = [d for d in dirs if d not in SKIP]
    for fn in files:
        if os.path.splitext(fn)[1].lower() not in EXT:
            continue
        path = os.path.join(dirpath, fn)
        with open(path, "r", encoding="utf-8") as fh:
            original = fh.read()

        def sub(m):
            global changed_hits
            alpha = m.group(1)
            # contexte : 140 caracteres precedents
            start = max(0, m.start() - 140)
            ctx = original[start:m.start()]
            if SHADOW_HINT.search(ctx):
                repl = "rgba(15, 13, 14, %s)" % alpha
            else:
                repl = "rgba(35, 30, 34, %s)" % alpha
            changed_hits += 1
            return repl

        updated = NAVY.sub(sub, original)
        if updated != original:
            changed_files += 1
            with open(path, "w", encoding="utf-8", newline="") as fh:
                fh.write(updated)

print("Occurrences corrigees :", changed_hits)
print("Fichiers modifies      :", changed_files)
