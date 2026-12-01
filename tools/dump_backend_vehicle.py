"""Detail des occurrences vehicule dans le backend Nest."""
import io
import os
import re

ROOT = r"C:\Users\Tresor\Documents\hallam\backend\src"
SEP = chr(92)
PAT = re.compile(r"[Vv]ehicle|[Pp]romoter|[Dd]ealership|\b[Cc]ar\b|\b[Cc]ars\b|automotive", re.I)

for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = [d for d in dirnames if d not in ("node_modules", "dist")]
    for name in sorted(filenames):
        if not name.endswith(".ts"):
            continue
        path = os.path.join(dirpath, name)
        rel = os.path.relpath(path, ROOT).replace(SEP, "/")
        if rel in ("common/vehicle-program.ts", "common/vehicle-program.spec.ts"):
            continue
        with io.open(path, encoding="utf-8", errors="replace") as fh:
            lines = fh.read().split("\n")
        hits = [(i + 1, line) for i, line in enumerate(lines) if PAT.search(line)]
        if not hits:
            continue
        print("=" * 78)
        print("%s  (%d)" % (rel, len(hits)))
        for number, line in hits:
            print("  %4d | %s" % (number, line.rstrip()[:185]))
