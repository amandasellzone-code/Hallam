"""Corrige les chemins d'import des modules vehicules (les identifiants sont deja renommes)."""
import io
import os
import sys

ROOT = r"C:\Users\Tresor\Documents\hallam\frontend\src"

PATHS = [
    ("@/data/vehicle-catalog", "@/data/product-lot-catalog"),
    ("@/data/vehicle-program", "@/data/product-lot-program"),
    ("./vehicle-catalog", "./product-lot-catalog"),
    ("./vehicle-program", "./product-lot-program"),
    ("@/data/verified-vehicle-expansion.generated", "@/data/product-lot-catalog"),
    ("./verified-vehicle-expansion.generated", "./product-lot-catalog"),
]


def main() -> int:
    touched = []
    total = 0
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in ("node_modules", "dist")]
        for name in filenames:
            if not name.endswith((".ts", ".tsx")):
                continue
            path = os.path.join(dirpath, name)
            with io.open(path, "rb") as fh:
                raw = fh.read()
            newline = "\r\n" if b"\r\n" in raw else "\n"
            text = raw.decode("utf-8")
            updated = text
            count = 0
            for old, new in PATHS:
                occurrences = updated.count(old)
                if occurrences:
                    updated = updated.replace(old, new)
                    count += occurrences
            if updated != text:
                with io.open(path, "w", encoding="utf-8", newline="") as fh:
                    fh.write(updated.replace("\n", newline) if newline == "\r\n" else updated)
                touched.append((os.path.relpath(path, ROOT).replace("\\", "/"), count))
                total += count

    for rel, count in sorted(touched):
        print("  %-58s %d chemin(s)" % (rel, count))
    print("\n%d fichier(s), %d chemin(s) corrige(s)" % (len(touched), total))
    return 0


if __name__ == "__main__":
    sys.exit(main())
