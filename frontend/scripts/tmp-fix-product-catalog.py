import io

PATH = r'C:\Users\Tresor\Documents\hallam\frontend\src\data\product-catalog.ts'

with io.open(PATH, 'r', encoding='utf-8', newline='') as fh:
    text = fh.read()

OLD_HEAD = """// Hallam Agency 725 Scraped Products Catalog
export interface HallamProduct {
  id: number;
  externalId: number;
  name: string;
  price: number;
  category: string;
  description: string;
  imageUrl: string;
  vipRequired: number;
}

export const HALLAM_PRODUCTS: HallamProduct[] = [""".replace('\n', '\r\n')

NEW_HEAD = """// Hallam Agency 725 Scraped Products Catalog
//
// Les 725 entrees scrap sont conservees telles quelles : id, nom, prix et image
// n'ont pas ete modifies. Seule l'interface exposee est corrigee pour coller
// au reel observe (id et price sont des chaines, la cle image est `image_url`,
// il n'existe ni `externalId` ni `vipRequired` dans les donnees).
type ScrapedProduct = {
  id: string;
  name: string;
  price: string;
  category: string;
  description: string;
  image_url: string;
};

export interface HallamProduct {
  id: string;
  name: string;
  price: string;
  category: string;
  description: string;
  imageUrl: string;
  vipRequired: number;
}

/**
 * Niveau VIP derive de la categorie produit (admin de reference) :
 * 0 pour FURNITURES/APPAREL/SHOES/ACCESSORIES, 1 pour ELECTRONICS/JEWELRIES,
 * 2 pour WATCHES. Categorie inconnue => 0.
 */
export function getProductVipRequirement(category: string): number {
  const normalized = String(category || '').trim().toUpperCase();
  if (normalized === 'ELECTRONICS' || normalized === 'JEWELRIES') return 1;
  if (normalized === 'WATCHES') return 2;
  return 0;
}

const SCRAPED_PRODUCTS: ScrapedProduct[] = [""".replace('\n', '\r\n')

OLD_TAIL = """export function getProductById(id: number): HallamProduct | undefined {
  return HALLAM_PRODUCTS.find(p => p.id === id || p.externalId === id);
}

export function getRandomProduct(vipLevel: number = 1): HallamProduct {
  const filtered = HALLAM_PRODUCTS.filter(p => p.vipRequired <= vipLevel);
  const list = filtered.length > 0 ? filtered : HALLAM_PRODUCTS;
  const index = Math.floor(Math.random() * list.length);
  return list[index];
}""".replace('\n', '\r\n')

NEW_TAIL = """export const HALLAM_PRODUCTS: HallamProduct[] = SCRAPED_PRODUCTS.map((product) => ({
  id: product.id,
  name: product.name,
  price: product.price,
  category: product.category,
  description: product.description,
  imageUrl: product.image_url,
  vipRequired: getProductVipRequirement(product.category),
}));

export function getProductById(id: string | number): HallamProduct | undefined {
  const target = String(id);
  return HALLAM_PRODUCTS.find(product => product.id === target);
}

export function getRandomProduct(vipLevel: number = 1): HallamProduct {
  const filtered = HALLAM_PRODUCTS.filter(product => product.vipRequired <= vipLevel);
  const list = filtered.length > 0 ? filtered : HALLAM_PRODUCTS;
  const index = Math.floor(Math.random() * list.length);
  return list[index];
}""".replace('\n', '\r\n')

for label, old in (('head', OLD_HEAD), ('tail', OLD_TAIL)):
    if old not in text:
        raise SystemExit(f'{label} block not found')
    text = text.replace(old, NEW_HEAD if label == 'head' else NEW_TAIL, 1)

with io.open(PATH, 'w', encoding='utf-8', newline='') as fh:
    fh.write(text)

print('product-catalog.ts updated')
