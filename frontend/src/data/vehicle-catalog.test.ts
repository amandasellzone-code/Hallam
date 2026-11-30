import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getVehicleCatalog, getVehicleOrderSequence } from './vehicle-catalog';

const REJECTED_IDS = [
  'leopard-van-2024',
  'birkin-tourer-2023',
  'nord-max-2024',
  'mkb-road-2024',
  'tramontana-s-2022',
];
const FORBIDDEN_TERMS = /\b(ambulance|taxi|police|delivery|bus|minibus|coach|truck|pickup|van|semi|trike|motorcycle|scooter|quadricycle|robotaxi|military|ministry|commercial|transport|utility|ute)\b/i;
const FORBIDDEN_CATEGORIES = new Set(['bus', 'commercial vehicle', 'minibus', 'motorcycle', 'pickup', 'quadricycle', 'scooter', 'truck', 'van']);

describe('vehicle catalog integrity', () => {
  it('uses server sequence prices without rounding away cents', () => {
    const sequence = getVehicleOrderSequence('user-1', 0, 1000, [
      { sequencePosition: 2, orderPrice: 1575.25 },
      { sequencePosition: 3, orderPrice: 2100.51 },
    ]);
    expect(sequence[1].supplyOffers[0].pricePerLot).toBe(1575.25);
    expect(sequence[2].supplyOffers[0].pricePerLot).toBe(2100.51);
  });
  it('does not expose known non-car records', () => {
    const ids = getVehicleCatalog().map(vehicle => vehicle.id.replace(/-lot-\d+$/, ''));
    REJECTED_IDS.forEach(id => expect(ids).not.toContain(id));
  });

  it('only exposes local car images that exist', () => {
    const missing = getVehicleCatalog()
      .map(vehicle => String(vehicle.demand.image || ''))
      .filter(image => image.startsWith('/images/cars/'))
      .filter(image => !existsSync(resolve(process.cwd(), 'public', image.replace(/^\//, ''))));

    expect([...new Set(missing)]).toEqual([]);
  });

  it('does not expose service vehicles or non-passenger categories', () => {
    const violations = getVehicleCatalog()
      .filter((vehicle, index, catalog) => catalog.findIndex(item => item.demand.image === vehicle.demand.image) === index)
      .filter(vehicle => {
        const text = [
          vehicle.id,
          vehicle.demand.title,
          vehicle.demand.category,
          vehicle.demand.companyRefs?.businessReg,
        ].join(' ');
        return FORBIDDEN_TERMS.test(text)
          || FORBIDDEN_CATEGORIES.has(String(vehicle.demand.category || '').toLowerCase());
      })
      .map(vehicle => vehicle.demand.title);

    expect(violations).toEqual([]);
  });

  it('does not expose the same local image for different car models', () => {
    const images = [...new Set(
      getVehicleCatalog()
        .map(vehicle => String(vehicle.demand.image || ''))
        .filter(image => image.startsWith('/images/cars/')),
    )];
    const hashes = new Map<string, string[]>();

    images.forEach(image => {
      const path = resolve(process.cwd(), 'public', image.replace(/^\//, ''));
      const hash = createHash('sha256').update(readFileSync(path)).digest('hex');
      hashes.set(hash, [...(hashes.get(hash) || []), image]);
    });

    const duplicates = [...hashes.values()].filter(group => group.length > 1);
    expect(duplicates).toEqual([]);
  }, 20_000);
});
