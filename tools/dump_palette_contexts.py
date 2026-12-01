"""Contextes des couleurs hors palette restants (front hors src migrate)."""
import io
import os
import re

REPO = r"C:\Users\Tresor\Documents\hallam"
SEP = chr(92)

TARGETS = [
    ("frontend/src/App.tsx", "#0f0d0e"),
    ("frontend/app.html", "#050507"),
    ("frontend/public/manifest.json", "#050507"),
    ("frontend/public/sw.js", "#050507"),
    ("frontend/capacitor.config.json", "#0a0a0b"),
    ("frontend/public/privacy-policy/index.html", "#d7b46a"),
]

for rel, color in TARGETS:
    path = os.path.join(REPO, rel.replace("/", SEP))
    if not os.path.exists(path):
        print("ABSENT", rel)
        continue
    with io.open(path, encoding="utf-8", errors="replace") as fh:
        lines = fh.read().split("\n")
    print("=" * 74)
    print("%s  (%s)" % (rel, color))
    for index, line in enumerate(lines, 1):
        if color in line.lower():
            print("  %4d | %s" % (index, line.strip()[:180]))

print("=" * 74)
print("frontend/styles/globals.css")
path = os.path.join(REPO, "frontend", "styles", "globals.css")
with io.open(path, encoding="utf-8", errors="replace") as fh:
    text = fh.read()
print("  %d lignes, %d couleurs distinctes" % (text.count("\n") + 1, len(set(re.findall(r"#[0-9a-fA-F]{3,8}", text)))))
path = os.path.join(REPO, "frontend", "styles", "design-system.css")
with io.open(path, encoding="utf-8", errors="replace") as fh:
    text = fh.read()
print("frontend/styles/design-system.css")
print("  %d lignes, %d couleurs distinctes" % (text.count("\n") + 1, len(set(re.findall(r"#[0-9a-fA-F]{3,8}", text)))))
