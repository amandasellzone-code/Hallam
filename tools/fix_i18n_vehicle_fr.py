#!/usr/bin/env python3
"""Purge le vocabulaire vehicule residuel dans les traductions FR/ES de useTranslation.ts.

Le bloc EN (lignes 13-1065) est deja 100% "produits / marchands / taches de donnees".
Ce script aligne les blocs FR et ES sur cette terminologie :

  lot                 -> DrivePoint
  data task           -> tache de donnees
  merchant            -> marchand
  vehicule / voiture  -> produit

Chaque cle ciblee doit exister EXACTEMENT une fois dans son bloc, sinon le script
echoue (aucune ecriture partielle). Les fins de ligne d'origine sont preservees.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

TRANSLATION_FILE = Path(
    r"C:\Users\Tresor\Documents\hallam\frontend\src\hooks\useTranslation.ts"
)

FR = {
    "crExperience": "Expérience préalable en évaluation de marchands ou avis en ligne",
    "dashCuratedCars": "Produits premium sélectionnés parmi {n} DrivePoints vérifiés",
    "dashSearchCars": "Rechercher des produits...",
    "walletKycRequiredDesc": "Vous pouvez déposer et parcourir les taches de données, mais les retraits ne se débloquent qu'après approbation de votre KYC.",
    "tradeDraft1": "L'annonce est positionnée pour renforcer la confiance des acheteurs grâce à une présentation claire du produit, des repères de visibilité premium et des signaux de présentation fiables.",
    "tradeDraft2": "Cette promotion renforce le profil du produit en améliorant la crédibilité perçue, la clarté pour l'acheteur et la valeur de découverte à forte intention.",
    "tradeDraft3": "L'annonce présente un historique de propriété clair, un contexte professionnel du produit et une meilleure visibilité pour les acheteurs qualifiés.",
    "tradeDraft4": "Le profil renforce la confiance des acheteurs en combinant un positionnement précis du produit avec des signaux de découverte du marché premium.",
    "tradeDraft6": "Le profil du produit est organisé pour une meilleure visibilité, une évaluation crédible par l'acheteur et un parcours d'achat plus confiant.",
    "tradeDraft8": "Cette évaluation soutient une meilleure réputation numérique pour le produit, aidant les acheteurs qualifiés à identifier plus rapidement les annonces fiables.",
    "tradeDraft9": "Le produit est présenté avec une structure promotionnelle soignée conçue pour renforcer la confiance et l'attention des acheteurs.",
    "tradeDraft10": "Cette promotion renforce la visibilité du marchand grâce à des signaux d'annonce maîtrisés, un contexte de confiance et un positionnement produit premium.",
    "tradeDraft12": "Le profil du produit est préparé pour une visibilité premium avec des détails clairs, des signaux de confiance et un contexte promotionnel fiable.",
    "tradeReservedAccessDesc": "Les produits premium circulent à travers des clubs de collectionneurs privés, des cercles de conciergerie, des réseaux d'accès célébrités et des canaux d'acheteurs internationaux. Cette évaluation oriente la visibilité vers des environnements de grande valeur et de confiance où la recommandation compte plus que la publicité publique.",
    "howStep2Desc": "Suivez votre séquence structurée de marchands. Seule la prochaine évaluation disponible peut être ouverte.",
    "certFooterNote": "Ce certificat confirme que la plateforme opère avec une vérification structurée des comptes, des évaluations documentées de taches de données marchandes, et une activité de compte traçable.",
    "tutStep4Desc": "Votre niveau de partenaire définit la longueur de votre séquence. Seule la prochaine tache de visibilité marchand est débloquée ; les taches suivantes restent protégées jusqu'à progression.",
    "tutTip3": "Complétez les évaluations de visibilité marchand en séquence ; la progression sautée est bloquée automatiquement",
    "helpA1": "Enregistrez un compte, complétez la vérification KYC, ajoutez des fonds, puis ouvrez le Centre de Taches et lancez la prochaine tache de visibilité marchand disponible.",
    "helpA4": "Chaque niveau de partenaire dispose d'un nombre fixe de taches de visibilité marchand par séquence. Seule la prochaine tache est disponible. Une tache active doit être complétée avant que la suivante ne se débloque.",
    "supA3": "Chaque niveau de compte débloque une séquence fixe de taches de visibilité marchand. Vous devez compléter les taches dans l'ordre et ne pouvez pas sauter une tache active.",
    "supA8": "Hallam Station est une plateforme en ligne conçue pour augmenter la visibilité, la popularité, et la crédibilité des produits, aidant les marchands à attirer plus d'acheteurs et à vendre leurs produits plus rapidement.",
}

ES = {
    "dashCuratedCars": "Productos premium seleccionados de {n} DrivePoints verificados",
    "dashSearchCars": "Buscar productos...",
    "supA8": "Hallam Station es una plataforma en línea diseñada para aumentar la visibilidad, popularidad, y credibilidad de los productos, ayudando a los merchants a atraer más compradores y vender productos más rápido.",
}

BLOCK_RE = re.compile(r"^(\s*)(en|fr|es):\s*\{\s*$")
KEY_RE = re.compile(r"^(\s*)(\w+):\s*(.*?)(,?)\s*$")


def quote(value: str) -> str:
    """Retourne une litteral TS valide pour une valeur sans saut de ligne."""
    if '"' in value and "'" not in value:
        return f'"{value}"'
    if "'" in value and '"' not in value:
        return f'"{value}"'
    if "'" in value:
        return "'" + value.replace("\\", "\\\\").replace("'", "\\'") + "'"
    return f"'{value}'"


def main() -> int:
    if not TRANSLATION_FILE.exists():
        print(f"Fichier introuvable : {TRANSLATION_FILE}", file=sys.stderr)
        return 1

    text = TRANSLATION_FILE.read_text(encoding="utf-8")
    lines = text.split("\n")

    starts: dict[str, int] = {}
    for index, line in enumerate(lines):
        match = BLOCK_RE.match(line)
        if match:
            starts[match.group(2)] = index
    missing = {"en", "fr", "es"} - set(starts)
    if missing:
        print(f"Blocs de langue introuvables : {sorted(missing)}", file=sys.stderr)
        return 1

    order = ["en", "fr", "es"]
    bounds: dict[str, tuple[int, int]] = {}
    for position, lang in enumerate(order):
        begin = starts[lang]
        end = starts[order[position + 1]] if position + 1 < len(order) else len(lines)
        bounds[lang] = (begin, end)

    replacements = {"fr": FR, "es": ES}
    total = 0

    for lang, mapping in replacements.items():
        begin, end = bounds[lang]
        for key, value in mapping.items():
            hits = [
                index
                for index in range(begin, end)
                if (m := KEY_RE.match(lines[index])) and m.group(2) == key
            ]
            if len(hits) != 1:
                print(
                    f"[{lang}] cle '{key}' trouvee {len(hits)} fois (attendu 1) -> abandon",
                    file=sys.stderr,
                )
                return 1
            index = hits[0]
            match = KEY_RE.match(lines[index])
            indent = match.group(1)
            trailing = match.group(4)
            lines[index] = f"{indent}{key}: {quote(value)}{trailing}"
            total += 1

    TRANSLATION_FILE.write_text("\n".join(lines), encoding="utf-8", newline="")
    print(f"{total} traductions reecrites ({len(FR)} FR + {len(ES)} ES)")
    print(f"blocs -> EN {bounds['en'][0]+1}-{bounds['en'][1]} | FR {bounds['fr'][0]+1}-{bounds['fr'][1]} | ES {bounds['es'][0]+1}-{bounds['es'][1]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
