"""Corrige le typage de product-catalog.ts SANS modifier les 725 entrees produit.

Seuls l'en-tete (interface + declaration) et les deux fonctions utilitaires sont
reecrits. Le tableau de donnees reste byte-identique.
"""
import io
import json
import re
import sys

PATH = r"C:\Users\Tresor\Documents\hallam\frontend\src\data\product-catalog.ts"

HEADER = '''// Hallam Agency 725 Scraped Products Catalog
//
// Donnees reprises telles quelles de l'admin de reference
// (https://hallam-agency.com/admin/dashboard/products.php) : 725 produits.
// Le catalogue ne contient QUE des produits : aucun modele vehicule.
//
// La forme de stockage est brute (identifiants et prix en chaine, cle
// `image_url`). `HALLAM_PRODUCTS` expose la forme normalisee utilisee par
// l'application : `imageUrl` et `vipRequired` (derive de la categorie).

/** Forme brute, telle que capturee dans l'admin de reference. */
export interface HallamProductRecord {
  id: string;
  name: string;
  price: string;
  category: string;
  description: string;
  image_url: string;
}

/** Forme normalisee, exposee a l'application. */
export interface HallamProduct {
  id: string;
  name: string;
  price: string;
  category: string;
  description: string;
  imageUrl: string;
  /** Niveau VIP requis, derive de la categorie du produit. */
  vipRequired: number;
}

/**
 * Niveau VIP requis par categorie.
 * 0 : FURNITURES, APPAREL, SHOES, ACCESSORIES
 * 1 : ELECTRONICS, JEWELRIES
 * 2 : WATCHES
 * Une categorie vide reste accessible a tous les niveaux.
 */
export function getProductCategoryVipRequired(category: string): number {
  switch (String(category || '').trim().toUpperCase()) {
    case 'ELECTRONICS':
    case 'JEWELRIES':
      return 1;
    case 'WATCHES':
      return 2;
    default:
      return 0;
  }
}

const HALLAM_PRODUCT_RECORDS: HallamProductRecord[] = ['''

TAIL = '''];

/** Les 725 produits de l'admin de reference, normalises. */
export const HALLAM_PRODUCTS: HallamProduct[] = HALLAM_PRODUCT_RECORDS.map((record) => ({
  id: record.id,
  name: record.name,
  price: record.price,
  category: record.category,
  description: record.description,
  imageUrl: record.image_url,
  vipRequired: getProductCategoryVipRequired(record.category),
}));

export function getProductById(id: string | number): HallamProduct | undefined {
  const key = String(id);
  return HALLAM_PRODUCTS.find((product) => product.id === key);
}

export function getRandomProduct(vipLevel: number = 1): HallamProduct {
  const filtered = HALLAM_PRODUCTS.filter((product) => product.vipRequired <= vipLevel);
  const list = filtered.length > 0 ? filtered : HALLAM_PRODUCTS;
  const index = Math.floor(Math.random() * list.length);
  return list[index];
}
'''


def main() -> int:
    with io.open(PATH, "rb") as fh:
        raw = fh.read()
    newline = "\r\n" if b"\r\n" in raw else "\n"
    text = raw.decode("utf-8")
    normalized = text.replace("\r\n", "\n")

    match = re.search(
        r"^export const HALLAM_PRODUCTS: HallamProduct\[\] = \[\n(.*?)^\];\n",
        normalized,
        re.S | re.M,
    )
    if not match:
        print("ERREUR: declaration du tableau introuvable")
        return 1

    body = match.group(1)
    entries = re.findall(r"\{\s*\"id\":.*?\}", body, re.S)
    if len(entries) != 725:
        print("ERREUR: %d entrees trouvees (725 attendues)" % len(entries))
        return 1

    # Verification que chaque entree correspond a l'interface brute.
    for entry in entries:
        data = json.loads(entry)
        for key in ("id", "name", "price", "category", "description", "image_url"):
            if key not in data:
                print("ERREUR: cle %r absente d'une entree" % key)
                return 1
        if not isinstance(data["id"], str) or not isinstance(data["price"], str):
            print("ERREUR: id/price ne sont pas des chaines")
            return 1

    new_text = HEADER + body + TAIL
    new_text = new_text.replace("\n", newline)

    with io.open(PATH, "w", encoding="utf-8", newline="") as fh:
        fh.write(new_text)

    # Controle : les 725 entrees sont intactes et dans le meme ordre.
    with io.open(PATH, "rb") as fh:
        after = fh.read().decode("utf-8").replace("\r\n", "\n")
    after_entries = re.findall(r"\{\s*\"id\":.*?\}", after, re.S)
    if after_entries != entries:
        print("ERREUR: les entrees produit ont ete modifiees")
        return 1

    print("OK product-catalog.ts : en-tete + fonctions reecrits, 725 entrees intactes")
    print("   taille avant : %d octets" % len(raw))
    print("   taille apres : %d octets" % len(after.encode("utf-8")))
    return 0


if __name__ == "__main__":
    sys.exit(main())
