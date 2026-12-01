"""Reecrit le vocabulaire vehicule -> produits/donnees dans les VALEURS i18n.

Regle stricte : les CLES (noms de gauche) ne sont jamais touchees.
Seul le texte de droite est remplace. Les cles techniques (`mf_`,
evenements `marketflow:`, code `MARKETFLOW`) ne sont pas concernees ici.

Les regles sont appliquees de la plus longue a la plus courte pour que les
composes soient traites avant les formes simples.
"""
import io
import re
import sys

PATH = r"C:\Users\Tresor\Documents\hallam\frontend\src\hooks\useTranslation.ts"

# (motif, remplacement) - insensibles a la casse, appliques dans l'ordre.
RULES = [
    # ── composes anglais les plus specifiques ──────────────────────────────
    ("helps car merchants", "helps merchants"),
    ("car merchants", "merchants"),
    ("assigned car source", "assigned product source"),
    ("Vehicle Promoter Application", "Partner Application"),
    ("Vehicle Promoter Access", "Partner Access"),
    ("Vehicle Promoter profile", "Partner profile"),
    ("Vehicle Promoter", "Partner"),
    ("promoter review system", "data task system"),
    ("promoter review account", "partner account"),
    ("promoter review", "data task"),
    ("promoter reviews", "data tasks"),
    ("promoter evaluation", "data task"),
    ("promoter evaluations", "data tasks"),
    ("promoter campaign", "data task"),
    ("promoter campaigns", "data tasks"),
    ("promoter level", "partner level"),
    ("promoter levels", "partner levels"),
    ("promoter performance", "partner performance"),
    ("promoter desk", "Partner Desk"),
    ("promoter identity", "partner identity"),
    ("promoter balance", "partner balance"),
    ("promoter profit", "partner profit"),
    ("promoter activity", "partner activity"),
    ("dealership profiles", "merchant profiles"),
    ("dealership profile", "merchant profile"),
    ("dealership listings", "merchant listings"),
    ("dealership listing", "merchant listing"),
    ("dealership reputation", "merchant reputation"),
    ("dealership sequence", "merchant sequence"),
    ("dealership visibility", "merchant visibility"),
    ("dealership evaluation", "merchant evaluation"),
    ("dealership evaluations", "merchant evaluations"),
    ("dealership credibility", "merchant credibility"),
    ("dealership partners", "merchant partners"),
    ("dealership campaign", "merchant data task"),
    ("dealership campaigns", "merchant data tasks"),
    ("dealership", "merchant"),
    ("dealerships", "merchants"),
    ("Dealer Profiles", "Merchant Profiles"),
    ("dealer profiles", "merchant profiles"),
    ("dealer profile", "merchant profile"),
    ("dealer catalog", "merchant catalog"),
    ("dealer signal", "merchant signal"),
    ("dealer reputation", "merchant reputation"),
    ("dealer-rating", "merchant-rating"),
    ("dealer visibility", "merchant visibility"),
    ("Dealer Visibility", "Merchant Visibility"),
    ("dealer", "merchant"),
    ("Dealer", "Merchant"),
    ("dealers", "merchants"),
    ("Dealers", "Merchants"),
    ("car dealerships", "merchants"),
    ("car dealership", "merchant"),
    ("automotive dealerships", "merchants"),
    ("automotive buyers", "qualified buyers"),
    ("Global Automotive Network", "Global Partner Network"),
    ("automotive", "product"),
    ("vehicle campaign", "data task"),
    ("vehicle campaigns", "data tasks"),
    ("vehicle promotion", "data task"),
    ("vehicle promotions", "data tasks"),
    ("vehicle profile", "product profile"),
    ("vehicle story", "product story"),
    ("vehicle context", "product context"),
    ("vehicle positioning", "product positioning"),
    ("vehicle quality", "product quality"),
    ("vehicle visibility", "product data optimization"),
    ("vehicles", "products"),
    ("Vehicles", "Products"),
    ("vehicle", "product"),
    ("Vehicle", "Product"),
    ("cars", "products"),
    ("Cars", "Products"),
    ("Car Source", "Product Source"),
    ("curated cars", "selected products"),
    ("Curated premium cars", "Curated premium products"),
    ("campaign", "task"),
    ("Campaign", "Task"),
    ("visibility campaign", "data optimization task"),
    ("Visibility Campaign", "Data Optimization Task"),
    ("visibility review", "data task"),
    ("Visibility Review", "Data Task"),
    ("visibility evaluation", "data task"),
    ("visibility promotion", "data optimization"),
    ("visibility activity", "data optimization activity"),
    ("visibility signals", "optimization signals"),
    ("visibility coverage", "data optimization coverage"),
    ("Visibility Coverage", "Data Optimization Coverage"),
    ("Visibility Standard", "Data Optimization Standard"),
    ("Visibility Center", "Task Center"),
    ("Visibility Opportunity", "Data Optimization Opportunity"),
    ("Visibility Signal", "Optimization Signal"),
    ("Visibility Volume", "Data Optimization Volume"),
    ("Promoter", "Partner"),
    ("promoter", "partner"),
    ("Promoters", "Partners"),
    ("promoters", "partners"),

    # ── francais (composes d'abord) ───────────────────────────────────────
    ("Promoteur Vehicule", "Partenaire"),
    ("niveaux de promoteur", "niveaux de partenaire"),
    ("niveau de promoteur", "niveau de partenaire"),
    ("avis de promoteur", "tache de donnees"),
    ("avis de visibilite", "tache de donnees"),
    ("evaluations de promoteur", "evaluations de donnees"),
    ("campagne de promoteur", "tache de donnees"),
    ("campagnes de promoteur", "taches de donnees"),
    ("evaluation de promoteur", "tache de donnees"),
    ("promoteur", "partenaire"),
    ("Promoteurs", "Partenaires"),
    ("promoteurs", "partenaires"),
    ("concession automobile", "marchand"),
    ("concessions automobiles", "marchands"),
    ("concessionnaires partenaires", "marchands partenaires"),
    ("concessionnaire", "marchand"),
    ("concessionnaires", "marchands"),
    ("Concessionnaire", "Marchand"),
    ("Concessionnaires", "Marchands"),
    ("Centre de Campagnes", "Centre de Taches"),
    ("Centre de Visibilite", "Centre de Taches"),
    ("campagne de visibilite", "tache d'optimisation"),
    ("campagnes de visibilite", "taches d'optimisation"),
    ("evaluation de visibilite", "tache de donnees"),
    ("evaluations de visibilite", "taches de donnees"),
    ("campagne", "tache"),
    ("campagnes", "taches"),
    ("Campagnes", "Taches"),
    ("visibilite du partenaire", "optimisation des donnees"),
    ("signaux de visibilite", "signaux d'optimisation"),
    ("vehicule", "produit"),
    ("Véhicule", "Produit"),
    ("vehicules", "produits"),
    ("Véhicules", "Produits"),
    ("automobile", "produit"),
    ("automobiles", "produits"),

    # ── espagnol (composes d'abord) ───────────────────────────────────────
    ("Promotor de Vehiculo", "Partner"),
    ("nivel de promotor", "nivel de partner"),
    ("campana de promotor", "tarea de datos"),
    ("campanas de promotor", "tareas de datos"),
    ("evaluacion de promotor", "tarea de datos"),
    ("promotor", "partner"),
    ("Promotores", "Partners"),
    ("promotores", "partners"),
    ("concesionaria", "merchant"),
    ("concesionarias", "merchants"),
    ("concesionario", "merchant"),
    ("concesionarios", "merchants"),
    ("vehiculo", "producto"),
    ("Vehiculo", "Producto"),
    ("vehiculos", "productos"),
    ("Vehiculos", "Productos"),
    ("vehículo", "producto"),
    ("Vehículo", "Producto"),
    ("vehículos", "productos"),
    ("Vehículos", "Productos"),
    ("campana de visibilidad", "tarea de optimizacion"),
    ("campanas de visibilidad", "tareas de optimizacion"),
    ("campaña de visibilidad", "tarea de optimizacion"),
    ("campañas de visibilidad", "tareas de optimizacion"),
    ("campana", "tarea"),
    ("campanas", "tareas"),
    ("campaña", "tarea"),
    ("campañas", "tareas"),
    ("Campana", "Tarea"),
    ("Campanas", "Tareas"),
    ("Campaña", "Tarea"),
    ("Campañas", "Tareas"),
    ("evaluación de partner", "tarea de datos"),
    ("evaluaciones de partner", "tareas de datos"),
    ("automotrices", "de productos"),
    ("automotriz", "de producto"),
    ("automóvil", "producto"),
    ("automóviles", "productos"),
    ("Centro de Campañas", "Centro de Tareas"),
]


def rewrite_value(value: str) -> str:
    result = value
    for pattern, replacement in RULES:
        result = re.sub(re.escape(pattern), replacement, result, flags=re.IGNORECASE)
    return result


def main() -> int:
    with io.open(PATH, "rb") as fh:
        raw = fh.read()
    newline = "\r\n" if b"\r\n" in raw else "\n"
    text = raw.decode("utf-8")

    keys_before = re.findall(r"^(\s*)([A-Za-z0-9_]+):\s*'", text, re.M)
    changed = []

    def replace_entry(match):
        indent, key, quote, body = match.group(1), match.group(2), match.group(3), match.group(4)
        new_body = rewrite_value(body)
        if new_body != body:
            changed.append((key, body, new_body))
        return "%s%s: %s%s%s" % (indent, key, quote, new_body, quote)

    pattern = re.compile(r"^(\s*)([A-Za-z0-9_]+):\s*(')((?:[^'\\]|\\.)*)(')", re.M)
    updated = pattern.sub(replace_entry, text)

    keys_after = re.findall(r"^(\s*)([A-Za-z0-9_]+):\s*'", updated, re.M)
    if keys_before != keys_after:
        print("ERREUR: les cles i18n ont ete modifiees")
        return 1

    with io.open(PATH, "w", encoding="utf-8", newline="") as fh:
        fh.write(updated.replace("\n", newline) if newline == "\r\n" else updated)

    print("%d valeur(s) reecrite(s) sur %d entrees" % (len(changed), len(keys_before)))
    for key, before, after in changed:
        print("  %-36s %s" % (key, before[:90]))
        print("  %-36s -> %s" % ("", after[:90]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
