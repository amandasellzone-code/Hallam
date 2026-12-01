import { accountLocalStorage } from '@/services/account-context';
import { resolveMediaUrl } from '@/services/media-url';
import type { TradeOpportunity } from '@/types';
import { HALLAM_PRODUCTS, type HallamProduct } from './product-catalog';
import { calculateProductOrderProfit, getStoredProductVipRules } from './product-lot-program';

/**
 * Catalogue produits Hallam.
 *
 * Source de verite : les 725 produits deja presents dans l'admin de reference
 * (`product-catalog.ts`). Le modele vehicule de MarketFlow est supprime :
 * la quantite d'un produit est portee par son **DrivePoint** (le lot), et
 * l'affectation du lot se fait via le catalogue de produits.
 *
 * Terminoire : le lot = `DrivePoint`, la tache = `data task`,
 * le donneur d'ordre = `merchant`, le membre = `partner`.
 */

/** Record produit gere par l'admin (stocke dans le navigateur). */
export type AdminProductRecord = {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  image: string;
  vipRequired: number;
  sourceUrl: string;
  sourceLabel?: string;
  /** Marchand rattache au produit (libelle affiche dans l'admin). */
  merchant?: string;
};

export const PRODUCT_SEQUENCE_TARGETS: Record<number, { sequenceSize: number; targetProfitRate: number }> = {
  0: { sequenceSize: 10, targetProfitRate: 0.004 },
  1: { sequenceSize: 15, targetProfitRate: 0.005 },
  2: { sequenceSize: 20, targetProfitRate: 0.015 },
  3: { sequenceSize: 25, targetProfitRate: 0.02 },
  4: { sequenceSize: 35, targetProfitRate: 0.025 },
};

/** Categories du formulaire produits de l'admin de reference. */
export const PRODUCT_CATEGORIES = [
  'SHOES',
  'APPAREL',
  'ELECTRONICS',
  'ACCESSORIES',
  'JEWELRIES',
  'WATCHES',
  'FURNITURES',
] as const;

/** Categories sans acces VIP supplementaire. */
const CATEGORY_VIP_REQUIRED: Record<string, number> = {
  FURNITURES: 0,
  APPAREL: 0,
  SHOES: 0,
  ACCESSORIES: 0,
  ELECTRONICS: 1,
  JEWELRIES: 1,
  WATCHES: 2,
};

const DISPLAY_DRIVE_POINTS = 250_000;
const DRIVE_POINTS_PER_PRODUCT = 1;
const ADMIN_PRODUCTS_KEY = 'mf_admin_product_catalog';
const DASHBOARD_PRODUCT_IDS_KEY = 'mf_dashboard_product_ids';
const HIDDEN_PRODUCT_IDS_KEY = 'mf_hidden_product_ids';
const SEQUENCE_VERSIONS_KEY = 'mf_product_sequence_versions';

/** Derive le niveau VIP requis d'un produit a partir de sa categorie. */
export function getCategoryVipRequired(category: string): number {
  const key = String(category || '').trim().toUpperCase();
  return CATEGORY_VIP_REQUIRED[key] ?? 0;
}

export function getProductCatalog(): TradeOpportunity[] {
  return buildProductCatalog();
}

export function getProductOrdersForVip(vipLevel: number): TradeOpportunity[] {
  const eligible = getProductCatalog().filter((item) => item.demand.vipRequired <= vipLevel);
  return eligible.length > 0 ? eligible : getProductCatalog();
}

export function getProductOrderSequence(
  userKey: string,
  vipLevel: number,
  balance: number,
  projectedPrices: { sequencePosition: number; orderPrice: number }[] = [],
): TradeOpportunity[] {
  const storedRule = getStoredProductVipRules().find((rule) => rule.level === vipLevel);
  const target = PRODUCT_SEQUENCE_TARGETS[vipLevel] || PRODUCT_SEQUENCE_TARGETS[0];
  const rule = {
    sequenceSize: storedRule?.sequenceSize || target.sequenceSize,
    targetProfitRate: storedRule?.grossProfitRate || target.targetProfitRate,
    balanceUsageMin: storedRule?.balanceUsageMin ?? 0.60,
    balanceUsageMax: storedRule?.balanceUsageMax ?? 0.95,
  };
  const pool = getProductOrdersForVip(vipLevel);
  const sequenceVersion = getProductSequenceVersion(userKey);
  const seed = hashString(`${userKey || 'guest'}-${vipLevel}-${sequenceVersion}-${new Date().toISOString().slice(0, 10)}`);
  const prices = buildAffordableSequenceLotPrices(rule.sequenceSize, Number(balance) || 0, vipLevel, rule.balanceUsageMin, rule.balanceUsageMax, seed);
  const uniqueProductPool = getUniqueProductPool(pool);
  const sourcePool = uniqueProductPool.length >= rule.sequenceSize ? uniqueProductPool : pool;
  const shuffledPool = deterministicShuffle(sourcePool, seed);

  return Array.from({ length: rule.sequenceSize }, (_, index) => {
    const base = shuffledPool[index % shuffledPool.length] || sourcePool[index % sourcePool.length];
    const projectedPrice = projectedPrices.find((position) => position.sequencePosition === index + 1)?.orderPrice;
    return cloneProductForSequence(base, index + 1, projectedPrice ?? prices[index], rule.targetProfitRate);
  });
}

export function getProductSequenceVersion(userKey: string): number {
  if (typeof localStorage === 'undefined') return 0;
  const key = normalizeSequenceUserKey(userKey);
  try {
    const parsed = JSON.parse(accountLocalStorage.getItem(SEQUENCE_VERSIONS_KEY) || '{}');
    return Math.max(0, Number(parsed?.[key]) || 0);
  } catch {
    return 0;
  }
}

export function bumpProductSequenceVersion(userKey: string): number {
  if (typeof localStorage === 'undefined') return 0;
  const key = normalizeSequenceUserKey(userKey);
  try {
    const parsed = JSON.parse(accountLocalStorage.getItem(SEQUENCE_VERSIONS_KEY) || '{}');
    const next = Math.max(0, Number(parsed?.[key]) || 0) + 1;
    accountLocalStorage.setItem(SEQUENCE_VERSIONS_KEY, JSON.stringify({ ...parsed, [key]: next }));
    return next;
  } catch {
    accountLocalStorage.setItem(SEQUENCE_VERSIONS_KEY, JSON.stringify({ [key]: 1 }));
    return 1;
  }
}

export function getAdminProductRecords(): AdminProductRecord[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const parsed = JSON.parse(accountLocalStorage.getItem(ADMIN_PRODUCTS_KEY) || '[]');
    return Array.isArray(parsed)
      ? (parsed.map(normalizeAdminProductRecord).filter(Boolean) as AdminProductRecord[])
        .map((record) => ({ ...record, image: resolveMediaUrl(record.image) }))
      : [];
  } catch {
    return [];
  }
}

export function saveAdminProductRecord(record: AdminProductRecord): AdminProductRecord[] {
  const records = getAdminProductRecords();
  const normalized = normalizeAdminProductRecord(record);
  if (!normalized || getProductCatalogIssue(normalized)) return records;
  const next = [...records.filter((item) => item.id !== normalized.id), normalized];
  accountLocalStorage.setItem(ADMIN_PRODUCTS_KEY, JSON.stringify(next));
  window.dispatchEvent(new StorageEvent('storage', { key: ADMIN_PRODUCTS_KEY }));
  return next;
}

export function deleteAdminProductRecord(id: string): AdminProductRecord[] {
  const next = getAdminProductRecords().filter((item) => item.id !== id);
  accountLocalStorage.setItem(ADMIN_PRODUCTS_KEY, JSON.stringify(next));
  window.dispatchEvent(new StorageEvent('storage', { key: ADMIN_PRODUCTS_KEY }));
  return next;
}

export function getHiddenProductIds(): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const parsed = JSON.parse(accountLocalStorage.getItem(HIDDEN_PRODUCT_IDS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function hideProductRecord(id: string): string[] {
  const canonicalId = String(id || '').replace(/^admin-/, '').replace(/-dp-\d+.*$/, '');
  const next = Array.from(new Set([...getHiddenProductIds(), canonicalId]));
  accountLocalStorage.setItem(HIDDEN_PRODUCT_IDS_KEY, JSON.stringify(next));
  window.dispatchEvent(new StorageEvent('storage', { key: HIDDEN_PRODUCT_IDS_KEY }));
  return next;
}

export function getDashboardProductIds(): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const parsed = JSON.parse(accountLocalStorage.getItem(DASHBOARD_PRODUCT_IDS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function saveDashboardProductIds(ids: string[]) {
  accountLocalStorage.setItem(DASHBOARD_PRODUCT_IDS_KEY, JSON.stringify(ids.slice(0, 12)));
  window.dispatchEvent(new StorageEvent('storage', { key: DASHBOARD_PRODUCT_IDS_KEY }));
}

export function getTodayDueDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Regles de saisie d'un produit.
 * Un produit doit avoir un nom et une image exploitables.
 */
export function getProductCatalogIssue(
  product: Pick<AdminProductRecord, 'id' | 'name' | 'image' | 'category' | 'description'>,
): string | null {
  const name = String(product.name || '').trim();
  if (!name) {
    return 'A product name is required.';
  }

  const image = String(product.image || '').trim();
  if (!image) {
    return 'A product image is required.';
  }
  const hasSupportedImage = image.startsWith('/images/')
    || image.startsWith('https://')
    || image.startsWith('http://')
    || image.startsWith('data:image/');
  if (!hasSupportedImage) {
    return 'A valid local image path, HTTP(S) image URL, or uploaded image is required.';
  }

  const category = String(product.category || '').trim().toUpperCase();
  if (category && !PRODUCT_CATEGORIES.includes(category as (typeof PRODUCT_CATEGORIES)[number])) {
    return `Category must be one of: ${PRODUCT_CATEGORIES.join(', ')}.`;
  }

  return null;
}

/* ─────────────────────────────── interne ─────────────────────────────── */

type CatalogProduct = {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  image: string;
  vipRequired: number;
  sourceUrl: string;
  sourceLabel: string;
};

function buildProductCatalog(): TradeOpportunity[] {
  const catalog: TradeOpportunity[] = [];

  const adminRecords = getAdminProductRecords();
  const overriddenIds = new Set(adminRecords.map((record) => record.id));
  const hiddenIds = new Set(getHiddenProductIds());

  const scraped: CatalogProduct[] = HALLAM_PRODUCTS
    .filter((product) => product.name && product.imageUrl)
    .map((product) => ({
      id: product.id,
      name: product.name,
      price: Number(product.price) || 0,
      category: String(product.category || '').trim().toUpperCase(),
      description: String(product.description || '').trim(),
      image: resolveMediaUrl(product.imageUrl),
      vipRequired: getCategoryVipRequired(product.category),
      sourceUrl: 'https://hallam-agency.com/admin/dashboard/products.php',
      sourceLabel: 'Hallam Agency product catalog',
    }));

  const baseProducts = dedupeProductsById(scraped)
    .filter((product) => !hiddenIds.has(product.id))
    .filter((product) => !overriddenIds.has(product.id));

  const products = [...baseProducts, ...adminRecords.map(adminToCatalogProduct)];
  products.forEach((product, productIndex) => {
    for (let index = 0; index < DRIVE_POINTS_PER_PRODUCT; index += 1) {
      const lotPrice = Math.max(40, Math.round(45 + ((productIndex * 11 + index * 7) % 38)));
      catalog.push(buildProductOpportunity(product, index + 1, lotPrice));
    }
  });

  return catalog;
}

function dedupeProductsById(products: CatalogProduct[]): CatalogProduct[] {
  const seen = new Set<string>();
  return products.filter((product) => {
    if (seen.has(product.id)) return false;
    seen.add(product.id);
    return true;
  });
}

function buildProductOpportunity(
  product: CatalogProduct,
  drivePointNumber: number,
  drivePointPrice: number,
): TradeOpportunity {
  const currentPrice = Math.max(40, Math.round(drivePointPrice));
  const orderPrice = Math.round(currentPrice * 1.006);
  const roi = ((orderPrice - currentPrice) / currentPrice) * 100;
  const drivePointLabel = `DrivePoint ${drivePointNumber.toString().padStart(4, '0')}`;
  const title = `${product.name} ${drivePointLabel}`;
  const merchant = 'Hallam Agency';

  return {
    id: `${product.id}-dp-${drivePointNumber}`,
    demand: {
      id: `${product.id}-dp-${drivePointNumber}-listing`,
      title,
      clientName: 'Hallam Station Task Center',
      description: `${product.name}. ${product.description} ${product.sourceLabel}. Product data task with a controlled local image and an official catalog reference.`,
      category: product.category || 'UNCATEGORIZED',
      country: 'Verified market',
      specifications: `${product.name} - reference price ${product.price}`,
      quantityNeeded: DISPLAY_DRIVE_POINTS,
      quantityFilled: 0,
      quantityRemaining: DISPLAY_DRIVE_POINTS,
      pricePerUnit: orderPrice,
      totalBudget: orderPrice,
      lotSize: 1,
      totalLots: DISPLAY_DRIVE_POINTS,
      minLots: 1,
      maxLots: 1,
      pricePerLot: orderPrice,
      deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      urgency: 'High',
      image: product.image,
      vipRequired: product.vipRequired,
      companyRefs: {
        taxId: 'verified-product-source',
        businessReg: merchant,
        website: product.sourceUrl,
        rating: 4.9,
        yearsActive: 10,
        completedOrders: 1000,
      },
      contactEmail: 'official@hallam.services',
      sourceUrl: product.sourceUrl,
    },
    supplyOffers: [
      {
        id: `${product.id}-source-${drivePointNumber}`,
        supplierName: product.sourceLabel || merchant,
        supplierCountry: 'Verified market',
        description: `Verified product data source for ${product.name}.`,
        pricePerUnit: currentPrice,
        pricePerLot: currentPrice,
        lotSize: 1,
        totalLots: DISPLAY_DRIVE_POINTS,
        minLots: 1,
        maxLots: 1,
        stock: DISPLAY_DRIVE_POINTS,
        roi,
        deliveryTime: 'Data task listing',
        image: product.image,
        vipRequired: product.vipRequired,
        verified: true,
        verificationLabel: 'Verified product source',
        sourceUrl: product.sourceUrl,
      },
    ],
    bestRoi: roi,
    profileImage: product.image,
  };
}

function cloneProductForSequence(
  base: TradeOpportunity,
  sequencePosition: number,
  drivePointPrice: number,
  targetProfitRate: number,
): TradeOpportunity {
  const sellPrice = Math.round(drivePointPrice * (1 + targetProfitRate / Math.max(sequencePosition, 1)));
  const source = base.supplyOffers[0];
  const cleanTitle = base.demand.title.replace(/\s+DrivePoint\s+\d+$/i, '');

  return {
    ...base,
    id: `${base.id}-seq-${sequencePosition}`,
    demand: {
      ...base.demand,
      id: `${base.demand.id}-seq-${sequencePosition}`,
      title: `${sequencePosition}. ${cleanTitle}`,
      pricePerUnit: sellPrice,
      pricePerLot: sellPrice,
      totalBudget: sellPrice,
      minLots: 1,
      maxLots: 1,
      totalLots: DISPLAY_DRIVE_POINTS,
      quantityNeeded: DISPLAY_DRIVE_POINTS,
      quantityRemaining: DISPLAY_DRIVE_POINTS,
      deadline: getTodayDueDate(),
    },
    supplyOffers: [
      {
        ...source,
        id: `${source.id}-seq-${sequencePosition}`,
        pricePerUnit: drivePointPrice,
        pricePerLot: drivePointPrice,
        minLots: 1,
        maxLots: 1,
        totalLots: DISPLAY_DRIVE_POINTS,
        stock: DISPLAY_DRIVE_POINTS,
        roi: ((sellPrice - drivePointPrice) / Math.max(drivePointPrice, 1)) * 100,
      },
    ],
    bestRoi: ((sellPrice - drivePointPrice) / Math.max(drivePointPrice, 1)) * 100,
  };
}

function getUniqueProductPool(pool: TradeOpportunity[]): TradeOpportunity[] {
  const seen = new Set<string>();
  return pool.filter((item) => {
    const key = productKeyFromTitle(item.demand.title);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function productKeyFromTitle(title: string): string {
  return String(title || '')
    .replace(/^\d+\.\s*/, '')
    .replace(/\s+DrivePoint\s+\d+$/i, '')
    .trim()
    .toLowerCase();
}

function normalizeAdminProductRecord(raw: unknown): AdminProductRecord | null {
  const source = raw && typeof raw === 'object'
    ? raw as Partial<AdminProductRecord> & { basePrice?: number }
    : {};
  const name = String(source.name || '').trim();
  if (!name) return null;
  const id = String(source.id || `${slugify(name)}-${Date.now()}`)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const category = String(source.category || '').trim().toUpperCase();
  return {
    id,
    name,
    price: Math.max(40, Number(source.price ?? source.basePrice) || 40),
    category,
    description: String(source.description || '').trim(),
    image: String(source.image || '').trim(),
    vipRequired: Math.max(0, Math.min(4, Number(source.vipRequired ?? getCategoryVipRequired(category)) || 0)),
    sourceUrl: String(source.sourceUrl || 'https://hallam-agency.com/admin/dashboard/products.php').trim(),
    sourceLabel: String(source.sourceLabel || 'Hallam Agency product catalog').trim(),
  };
}

function slugify(value: string): string {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function adminToCatalogProduct(record: AdminProductRecord): CatalogProduct {
  return {
    id: `admin-${record.id}`,
    name: record.name,
    price: record.price,
    category: String(record.category || '').trim().toUpperCase(),
    description: record.description,
    image: record.image,
    vipRequired: record.vipRequired,
    sourceUrl: record.sourceUrl,
    sourceLabel: record.sourceLabel || 'Hallam Agency product catalog',
  };
}

function buildAffordableSequenceLotPrices(
  sequenceSize: number,
  startingBalance: number,
  vipLevel: number,
  balanceUsageMin: number,
  balanceUsageMax: number,
  seed: number,
): number[] {
  let projectedBalance = Math.max(50, Number(startingBalance) || 50);
  const prices: number[] = [];
  const minUse = Math.max(0.05, Math.min(0.98, Number(balanceUsageMin) || 0.60));
  const maxUse = Math.max(minUse, Math.min(0.98, Number(balanceUsageMax) || 0.95));

  for (let index = 0; index < sequenceSize; index += 1) {
    const spread = ((seed + index * 19) % 100) / 100;
    const useRate = minUse + (maxUse - minUse) * spread;
    const desiredPrice = Math.round(projectedBalance * useRate);
    const maxAffordable = Math.max(40, Math.floor(projectedBalance * maxUse));
    const price = Math.max(40, Math.min(desiredPrice, maxAffordable, Math.max(40, Math.floor(projectedBalance * 0.98))));
    prices.push(price);
    projectedBalance = Math.round((projectedBalance + calculateProductOrderProfit(price, vipLevel).netProfit) * 100) / 100;
  }

  return prices;
}

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function normalizeSequenceUserKey(userKey: string): string {
  return String(userKey || 'guest').trim().toLowerCase() || 'guest';
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const shuffled = [...items];
  let state = seed || 1;
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const swapIndex = state % (index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export type { HallamProduct };
