import { describe, expect, it } from 'vitest';
import { getProductCatalog, getProductOrderSequence } from './product-lot-catalog';
import { HALLAM_PRODUCTS } from './product-catalog';

/**
 * Vocabulaire vehicule interdit dans les LIBELLES de la plateforme.
 * Les noms de produits e-commerce de l'admin de reference (par exemple
 * "Car Radio Replacement") sont autorises : ce sont des noms de produits,
 * pas des regles metier.
 */
const FORBIDDEN_TERMS = /\b(vehicle|vehicles|promoter|promoters|dealership|dealerships|car\s+dealer|automotive)\b/i;

describe('product catalog integrity', () => {
  it('exposes the 725 products of the reference admin', () => {
    expect(HALLAM_PRODUCTS).toHaveLength(725);
    expect(getProductCatalog().length).toBeGreaterThanOrEqual(725);
  });

  it('gives every product a unique DrivePoint listing', () => {
    const ids = getProductCatalog().map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('labels every listing with its DrivePoint', () => {
    const withoutDrivePoint = getProductCatalog()
      .filter((item) => !/\bDrivePoint\s+\d{4}\b/.test(item.demand.title))
      .map((item) => item.demand.title);

    expect(withoutDrivePoint).toEqual([]);
  });

  it('always exposes a product name and an image', () => {
    const invalid = getProductCatalog()
      .filter((item) => !item.demand.title.trim() || !String(item.demand.image || '').trim())
      .map((item) => item.id);

    expect(invalid).toEqual([]);
  });

  it('keeps vehicle vocabulary out of the platform labels', () => {
    // Seuls les libelles ecrits par la plateforme sont verifies : le nom et la
    // description d'un produit sont des donnees e-commerce de l'admin de
    // reference (par exemple "Electric Vehicle (EV) Charger") et restent
    // autorises.
    const violations = getProductCatalog()
      .map((item) => ({
        title: item.demand.title,
        labels: [
          item.demand.clientName,
          item.demand.category,
          item.demand.companyRefs?.businessReg,
          item.demand.companyRefs?.taxId,
          item.demand.companyRefs?.website,
          item.supplyOffers[0]?.supplierName,
          item.supplyOffers[0]?.verificationLabel,
          item.supplyOffers[0]?.deliveryTime,
        ].join(' '),
      }))
      .filter((entry) => FORBIDDEN_TERMS.test(entry.labels))
      .map((entry) => entry.title);

    expect(violations).toEqual([]);
  });

  it('builds every title from a reference product name plus its DrivePoint label', () => {
    const names = new Set(HALLAM_PRODUCTS.map((product) => product.name));

    const unexpected = getProductCatalog()
      .map((item) => item.demand.title.replace(/\s+DrivePoint\s+\d{4}$/, ''))
      .filter((title) => !names.has(title));

    expect(unexpected).toEqual([]);
  });

  it('derives the required VIP level from the product category', () => {
    const byCategory = new Map<string, number>();
    getProductCatalog().forEach((item) => {
      const category = item.demand.category;
      const current = byCategory.get(category);
      if (current === undefined) byCategory.set(category, item.demand.vipRequired);
    });

    expect(byCategory.get('FURNITURES')).toBe(0);
    expect(byCategory.get('ELECTRONICS')).toBe(1);
    expect(byCategory.get('WATCHES')).toBe(2);
  });

  it('uses server sequence prices without rounding away cents', () => {
    const sequence = getProductOrderSequence('user-1', 0, 1000, [
      { sequencePosition: 2, orderPrice: 1575.25 },
      { sequencePosition: 3, orderPrice: 2100.51 },
    ]);
    expect(sequence[1].supplyOffers[0].pricePerLot).toBe(1575.25);
    expect(sequence[2].supplyOffers[0].pricePerLot).toBe(2100.51);
  });
});
