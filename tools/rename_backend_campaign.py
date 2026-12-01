"""Chantier B : le vocabulaire 'campaign' vehicule devient 'data task'."""
import io
import os
import re
import sys

ROOT = r"C:\Users\Tresor\Documents\hallam\backend\src"
SEP = chr(92)

TOKENS = [
    (r"\bcalculateCampaign\b", "calculateDataTask"),
    (r"\bprojectCampaignSequence\b", "projectDataTaskSequence"),
    (r"\bAssignedCampaign\b", "AssignedDataTask"),
    (r"campaign-calculation", "data-task-calculation"),
    (r"\bvehiclePrice\b", "productPrice"),
    (r"\bVehicle promotion completion\b", "Data task completion"),
]

# Libelles et commentaires du module de calcul.
PHRASES = [
    ("Completion follows clearance of a negative balance; existing credits are already in balance.",
     "Completion follows clearance of a negative balance; existing credits are already in balance."),
]


def main() -> int:
    changed = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in ("node_modules", "dist")]
        for name in filenames:
            if not name.endswith(".ts"):
                continue
            path = os.path.join(dirpath, name)
            rel = os.path.relpath(path, ROOT).replace(SEP, "/")
            if rel == "common/campaign-calculation.ts":
                continue
            with io.open(path, "rb") as fh:
                raw = fh.read()
            newline = "\r\n" if b"\r\n" in raw else "\n"
            text = raw.decode("utf-8")
            updated = text
            for pattern, replacement in TOKENS:
                updated = re.sub(pattern, replacement, updated)
            if updated != text:
                with io.open(path, "w", encoding="utf-8", newline="") as fh:
                    fh.write(updated.replace("\n", newline) if newline == "\r\n" else updated)
                changed.append(rel)

    for rel in sorted(changed):
        print("  " + rel)
    print("\n%d fichier(s) modifie(s)" % len(changed))
    return 0


if __name__ == "__main__":
    sys.exit(main())
