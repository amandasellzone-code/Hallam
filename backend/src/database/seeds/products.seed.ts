/**
 * products.seed.ts
 *
 * Seed du catalogue produits Hallam.
 * Lancement : npx ts-node src/database/seeds/products.seed.ts
 *
 * Le seed est court et parametrable : il genere les produits a partir des
 * categories de l'admin de reference (SHOES, APPAREL, ELECTRONICS,
 * ACCESSORIES, JEWELRIES, WATCHES, FURNITURES), sans recopier les 725
 * produits du catalogue (qui vivent dans `frontend/src/data/product-catalog.ts`
 * et dans la table Supabase `products`).
 *
 * Variables d'environnement :
 *   PRODUCTS_PER_CATEGORY  nombre de produits generes par categorie (defaut 50)
 *   PRODUCTS_IMAGE_BASE    base des images servies par l'agence
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/** Categories de l'admin de reference et niveau VIP associe. */
export const PRODUCT_CATEGORIES: { name: string; vipRequired: number; basePrice: number }[] = [
  { name: 'SHOES', vipRequired: 0, basePrice: 120 },
  { name: 'APPAREL', vipRequired: 0, basePrice: 180 },
  { name: 'ELECTRONICS', vipRequired: 1, basePrice: 450 },
  { name: 'ACCESSORIES', vipRequired: 0, basePrice: 95 },
  { name: 'JEWELRIES', vipRequired: 1, basePrice: 900 },
  { name: 'WATCHES', vipRequired: 2, basePrice: 1400 },
  { name: 'FURNITURES', vipRequired: 0, basePrice: 320 },
];

export const PRODUCTS_PER_CATEGORY = Number(process.env.PRODUCTS_PER_CATEGORY || 50);
export const PRODUCTS_IMAGE_BASE =
  process.env.PRODUCTS_IMAGE_BASE || 'https://hallam-agency.com/static/products';

/** Generateur deterministe : le meme seed produit toujours le meme catalogue. */
function buildProducts(perCategory: number) {
  const rows: Record<string, unknown>[] = [];
  let index = 0;

  PRODUCT_CATEGORIES.forEach((category) => {
    for (let rank = 1; rank <= perCategory; rank += 1) {
      index += 1;
      const price = category.basePrice + ((index * 37) % 260);
      rows.push({
        externalId: index,
        name: `${category.name} product ${String(rank).padStart(3, '0')}`,
        price,
        category: category.name,
        description: `Product data task for the ${category.name} catalogue of the Hallam Agency.`,
        imageUrl: `${PRODUCTS_IMAGE_BASE}/${String(index).padStart(6, '0')}.jpg`,
        vipRequired: category.vipRequired,
        status: 'available',
      });
    }
  });

  return rows;
}

async function main() {
  const rows = buildProducts(PRODUCTS_PER_CATEGORY);
  console.log(`Seeding ${rows.length} products across ${PRODUCT_CATEGORIES.length} categories...`);

  await prisma.product.deleteMany({});
  await prisma.product.createMany({ data: rows as any, skipDuplicates: true });

  console.log('Done.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
