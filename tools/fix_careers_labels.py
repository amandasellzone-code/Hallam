"""Ajuste les libelles du formulaire carrières apres la reecriture i18n generale.

Seules les VALEURS sont touchees ; les cl��s (crTitle, crSubtitle, crHasCar)
sont conservees a l'identique.
"""
import io
import sys

PATH = r"C:\Users\Tresor\Documents\hallam\frontend\src\hooks\useTranslation.ts"

FIXES = [
    # anglais
    ("    crHasCar: 'Do you currently own or have regular access to a car?',",
     "    crHasCar: 'Do you currently have regular access to product listing and data tools?',"),
    # francais
    ("    crTitle: 'Candidature partenaire Produit',",
     "    crTitle: 'Candidature partenaire',"),
    ("    crSubtitle: 'Postulez pour rejoindre Hallam Station en tant que partenaire Produit et aidez les marchands partenaires à améliorer leur visibilité, leur crédibilité et la confiance des acheteurs.',",
     "    crSubtitle: 'Postulez pour rejoindre Hallam Station en tant que partenaire et aidez les marchands partenaires à améliorer leur visibilité, leur crédibilité et la confiance des acheteurs.',"),
    ("    crHasCar: 'Possédez-vous actuellement une voiture ou y avez-vous régulièrement accès ?',",
     "    crHasCar: 'Disposez-vous actuellement d'un accès régulier aux fiches produits et aux outils de données ?',"),
    # espagnol
    ("    crTitle: 'Solicitud de partner de productos',",
     "    crTitle: 'Solicitud de partner',"),
    ("    crSubtitle: 'Postúlate para unirte a Hallam Station como partner de productos y ayuda a los merchants asociados a mejorar su visibilidad, credibilidad y la confianza de los compradores.',",
     "    crSubtitle: 'Postúlate para unirte a Hallam Station como partner y ayuda a los merchants asociados a mejorar su visibilidad, credibilidad y la confianza de los compradores.',"),
    ("    crHasCar: '¿Actualmente posees o tienes acceso regular a un producto?',",
     "    crHasCar: '¿Tienes actualmente acceso regular a las fichas de producto y a las herramientas de datos?',"),
]


def main() -> int:
    with io.open(PATH, "rb") as fh:
        raw = fh.read()
    newline = "\r\n" if b"\r\n" in raw else "\n"
    text = raw.decode("utf-8")

    missing = []
    for old, new in FIXES:
        if old not in text:
            missing.append(old.strip()[:80])
            continue
        text = text.replace(old, new, 1)

    if missing:
        print("ERREUR: motif(s) introuvable(s) :")
        for item in missing:
            print("   " + item)
        return 1

    with io.open(PATH, "w", encoding="utf-8", newline="") as fh:
        fh.write(text.replace("\n", newline) if newline == "\r\n" else text)

    print("OK : %d libelle(s) carriere(s) ajuste(s)" % len(FIXES))
    return 0


if __name__ == "__main__":
    sys.exit(main())
