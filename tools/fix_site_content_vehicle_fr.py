#!/usr/bin/env python3
"""Aligne le contenu editorial FR/EN de site-content.tsx sur la terminologie
"produits / marchands / donnees produit" (plus de promotion automobile ni de
concessions).

Remplacements exacts, chaque occurrence doit exister une seule fois.
"""

from __future__ import annotations

import sys
from pathlib import Path

TARGET = Path(r"C:\Users\Tresor\Documents\hallam\frontend\src\features\careers\site-content.tsx")

REPLACEMENTS = [
    # homeBody FR
    (
        "Hallam Station réunit des talents autour de la promotion automobile. "
        "Découvrez notre activité, les missions proposées et la manière dont vous pouvez y contribuer.",
        "Hallam Station réunit des talents autour de la promotion des données produit. "
        "Découvrez notre activité, les missions proposées et la manière dont vous pouvez y contribuer.",
    ),
    # aboutBody EN
    (
        "professional communication around vehicles and dealerships.",
        "professional communication around products and merchants.",
    ),
    # aboutBody FR
    (
        "Derrière un véhicule, il y a des informations à rendre claires et une présentation à soigner. "
        "Hallam Station s’intéresse à la visibilité des véhicules, à l’organisation des activités de "
        "promotion et à la qualité des échanges autour des concessions.",
        "Derrière un produit, il y a des informations à rendre claires et une présentation à soigner. "
        "Hallam Station s’intéresse à la visibilité des produits, à l’organisation des activités de "
        "promotion et à la qualité des échanges autour des marchands.",
    ),
    # aboutCompanyBody FR
    (
        "Hallam Station est un espace de travail consacré à la promotion automobile et à la "
        "communication professionnelle.",
        "Hallam Station est un espace de travail consacré à la promotion des données produit et à la "
        "communication professionnelle.",
    ),
]


def main() -> int:
    if not TARGET.exists():
        print(f"Fichier introuvable : {TARGET}", file=sys.stderr)
        return 1

    text = TARGET.read_text(encoding="utf-8")
    updated = text
    for old, new in REPLACEMENTS:
        count = updated.count(old)
        if count != 1:
            print(f"Occurrence x{count} (attendu 1) pour : {old[:70]}...", file=sys.stderr)
            return 1
        updated = updated.replace(old, new)

    TARGET.write_text(updated, encoding="utf-8", newline="")
    print(f"{len(REPLACEMENTS)} blocs editoriaux reecrits dans {TARGET.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
