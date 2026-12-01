#!/usr/bin/env python3
"""Scan final du vocabulaire vehicule residuel.

Cible : le vocabulaire metier visible (libelles, traductions, pages publiques).
Le modele "voitures" a ete remplace par le modele DrivePoint (lot / tache de
donnees / marchand).

Exclusions deliberement documentees :

* ``frontend/public/images/cars/`` et ``frontend/public/videos/`` : le chemin
  ``/images/cars/`` fait partie du contrat de donnees (see MIGRATION-CONTRACT.md).
* ``frontend/public/showcase-assets/`` + ``public/index.html`` +
  ``public/landing.html`` + ``public/showcase/`` : copies fideles de
  hallam.agency (vitrine 1:1), texte et couleurs d'origine.
* ``frontend/src/data/product-catalog.ts`` : catalogue produit generique
  (descriptions fournisseurs) - donnees, pas du modele metier.
* Identifiants techniques autorises : prefixes ``mf_`` / ``mf-``, evenements
  ``marketflow:``, le mot ``MARKETFLOW``, ``payslip-cars``, ``/images/cars/``.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(r"C:\Users\Tresor\Documents\hallam")
FRONTEND = ROOT / "frontend"

SCAN_ROOTS = [
    FRONTEND / "src",
    FRONTEND / "public",
]

EXCLUDED_DIRS = {
    "cars",
    "videos",
    "showcase-assets",
    "showcase",
    "receiptlab",
    "node_modules",
    "dist",
    ".git",
}

EXCLUDED_FILES = {
    "index.html",       # vitrine 1:1 hallam.agency
    "landing.html",     # vitrine 1:1 hallam.agency
    "product-catalog.ts",
}

# Termes metier vehicule (EN / FR / ES), insensibles a la casse.
PATTERNS = [
    r"voiture", r"voitures", r"vehicule", r"vehicules", r"automobile",
    r"concessionnaire", r"concessionnaires", r"concession", r"concessions",
    r"garage", r"carrosserie", r"cylindree", r"kilometrage", r"carburant",
    r"moteur", r"boite de vitesses", r"occasion",
    r"carre", r"vehiculo", r"vehiculo", r"concesionaria", r"concesion",
    r"carros", r"motor", r"gasolina", r"diésel", r"diésel",
    r"automotive", r"dealership", r"dealerships", r"dealer", r"dealers",
    r"dealership", r"car", r"cars", r"vehicle", r"vehicles",
    r"suv", r"sedan", r"hatchback", r"coupe", r"pickup", r"van",
    r"mileage", r"horsepower", r"gearbox", r"bonnet", r"windscreen",
    r"winds", r"tyre", r"tyres", r"tire", r"tires", r"engine", r"engines",
    r"vin", r"plate", r"trim", r"estate", r"convertible",
]

# Les mots courts (car, van, trim, plate, vin) sont trop ambigus : ils ne sont
# retenus qu'entoures d'un contexte metier explicite.
AMBIGUOUS = {"car", "cars", "van", "trim", "plate", "vin", "engine", "engines", "tyre", "tires"}
STRONG_CONTEXT = re.compile(
    r"(carrosserie|carros|vehicule|vehiculo|automobile|dealer|dealership|"
    r"concession|garage|suv|sedan|mileage|horsepower|gearbox|windscreen|bonnet|"
    r"tyre|engine|auto\b|car\b)",
    re.IGNORECASE,
)

TECHNICAL_ALLOWLIST = re.compile(
    r"(marketflow:|MARKETFLOW|payslip-cars|/images/cars/|mf[-_]|"
    r"hallam-brand-card|brandcard)",
    re.IGNORECASE,
)

BOUNDARY = r"(?<![\w-])({group})(?![\w-])"


def is_ambiguous_hit(text: str, term: str) -> bool:
    if term.lower() not in AMBIGUOUS:
        return False
    return not STRONG_CONTEXT.search(text)


def scan_file(path: Path) -> list[tuple[int, str, str]]:
    hits: list[tuple[int, str, str]] = []
    try:
        raw = path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return hits
    for number, line in enumerate(raw.splitlines(), start=1):
        if TECHNICAL_ALLOWLIST.search(line):
            continue
        for term in PATTERNS:
            if re.search(BOUNDARY.format(group=re.escape(term)), line, re.IGNORECASE):
                if is_ambiguous_hit(line, term):
                    continue
                hits.append((number, term, line.strip()[:160]))
                break
    return hits


def main() -> int:
    total = 0
    files_with_hits = 0
    for root in SCAN_ROOTS:
        if not root.exists():
            continue
        for path in sorted(root.rglob("*")):
            if not path.is_file():
                continue
            if path.name in EXCLUDED_FILES:
                continue
            if any(part in EXCLUDED_DIRS for part in path.parts):
                continue
            hits = scan_file(path)
            if not hits:
                continue
            files_with_hits += 1
            rel = path.relative_to(ROOT)
            print(f"\n{rel}")
            for number, term, snippet in hits:
                print(f"  {number:>5}  [{term}]  {snippet}")
                total += 1

    print("\n" + "=" * 72)
    print(f"SCAN VEHICULE FINAL -> {total} occurrence(s) / {files_with_hits} fichier(s)")
    print("=" * 72)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
