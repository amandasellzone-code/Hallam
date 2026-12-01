"""Verifie les copies de reference et l'usage des CSS legacy du front."""
import hashlib
import io
import os

REPO = r"C:\Users\Tresor\Documents\hallam"
SEP = chr(92)


def h(path):
    if not os.path.exists(path):
        return "ABSENT"
    with io.open(path, "rb") as fh:
        return hashlib.sha256(fh.read()).hexdigest()[:16]


def rel(path):
    return os.path.relpath(path, REPO).replace(SEP, "/")


print("--- CSS showcase vs reference (frontend/public/showcase-assets) ---")
for name in ("app.css", "app-footer.css", "block-accordion.css"):
    a = os.path.join(REPO, "showcase", "assets", "css", name)
    b = os.path.join(REPO, "frontend", "public", "showcase-assets", "css", name)
    print("  %-26s showcase=%s  public=%s" % (name, h(a), h(b)))

print()
print("--- reference de la page vitrine (mirror si present) ---")
mirror = os.path.join(REPO, "mirror")
if os.path.isdir(mirror):
    found = False
    for dirpath, dirnames, filenames in os.walk(mirror):
        if "app-footer.css" in filenames:
            print("  ", rel(os.path.join(dirpath, "app-footer.css")), h(os.path.join(dirpath, "app-footer.css")))
            found = True
    if not found:
        print("   aucun app-footer.css dans le mirror")

print()
print("--- fichiers referencant frontend/styles/*.css ---")
hits = []
for dirpath, dirnames, filenames in os.walk(REPO):
    dirnames[:] = [d for d in dirnames if d not in ("node_modules", ".git", "dist", "showcase-assets", "scraped_showcase")]
    for name in filenames:
        if not name.endswith((".ts", ".tsx", ".html", ".css", ".js", ".mjs", ".json")):
            continue
        path = os.path.join(dirpath, name)
        try:
            with io.open(path, encoding="utf-8", errors="replace") as fh:
                text = fh.read()
        except Exception:
            continue
        if "styles/globals.css" in text or "styles/design-system.css" in text:
            hits.append(rel(path))
for item in sorted(set(hits)):
    print("   " + item)
if not hits:
    print("   aucun")
