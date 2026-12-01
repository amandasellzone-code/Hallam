"""Scan des classes Tailwind nommees hors palette dans le front React."""
import collections
import io
import os
import re

ROOT = r"C:\Users\Tresor\Documents\hallam\frontend\src"
PAT = re.compile(
    r"(?<![\w-])(?:text|bg|border|ring|shadow|from|to|via|fill|stroke|outline|decoration|divide|accent|caret|placeholder)-"
    r"(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3}(?![\w-])"
)

counter = collections.Counter()
where = collections.defaultdict(set)

for dirpath, dirnames, filenames in os.walk(ROOT):
    for name in filenames:
        if not name.endswith((".ts", ".tsx", ".css")):
            continue
        path = os.path.join(dirpath, name)
        with io.open(path, encoding="utf-8", errors="replace") as fh:
            text = fh.read()
        for match in PAT.finditer(text):
            counter[match.group(0)] += 1
            where[match.group(0)].add(os.path.relpath(path, ROOT).replace(chr(92), "/"))

print("total : %d occurrences | %d classes distinctes" % (sum(counter.values()), len(counter)))
for key, count in counter.most_common():
    print("  %-24s x%-4d %s" % (key, count, ", ".join(sorted(where[key])[:2])))
