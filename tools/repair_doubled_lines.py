"""Repare les fichiers dont chaque ligne a ete doublee (CRCRLF -> \\n\\n).

L'inversion est deterministe : la transformation avait insere une ligne vide
apres chaque ligne d'origine. On retire donc les lignes d'index impair, apres
avoir verifie que TOUTES ces lignes sont bien vides.
"""
import io
import os
import subprocess
import sys

REPO = r"C:\Users\Tresor\Documents\hallam"

TARGETS = [
    "frontend/src/App.tsx",
    "frontend/src/data/store.ts",
    "frontend/src/features/admin/pages/AdminManagementPages.tsx",
    "frontend/src/features/admin/pages/AdminReferralsPage.tsx",
    "frontend/src/features/admin/pages/AdminSettingsPages.tsx",
    "frontend/src/features/auth/pages/AuthPages.tsx",
    "frontend/src/features/content/pages/ContentPages.tsx",
    "frontend/src/features/dashboard/pages/DashboardPage.tsx",
    "frontend/src/features/trades/pages/TradesPage.tsx",
]


def main() -> int:
    repaired = []
    for rel in TARGETS:
        path = os.path.join(REPO, rel.replace("/", os.sep))
        with io.open(path, "rb") as fh:
            raw = fh.read()
        text = raw.decode("utf-8")
        if "\r" in text:
            print("ERREUR: %s contient encore des CR" % rel)
            return 1

        lines = text.split("\n")
        # Toutes les lignes d'index impair doivent etre vides.
        odd = [line for index, line in enumerate(lines) if index % 2 == 1 and line.strip() != ""]
        if odd:
            print("ERREUR: %s n'a pas un profil de doublement (%d ligne(s) impaire(s) non vides)"
                  % (rel, len(odd)))
            for line in odd[:3]:
                print("    " + line[:120])
            return 1

        kept = [line for index, line in enumerate(lines) if index % 2 == 0]
        repaired_text = "\n".join(kept)
        with io.open(path, "wb") as fh:
            fh.write(repaired_text.encode("utf-8"))
        repaired.append((rel, len(lines), len(kept)))

    for rel, before, after in repaired:
        print("  %-62s %5d -> %5d lignes" % (rel, before, after))
    print("\n%d fichier(s) repare(s)" % len(repaired))
    return 0


if __name__ == "__main__":
    sys.exit(main())
