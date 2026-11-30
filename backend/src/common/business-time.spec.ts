import {
  getBusinessDateKey,
  getBusinessTimeZone,
  getBusinessWeekKeys,
  getKycResidenceCountry,
} from './business-time';

describe('business time', () => {
  it('uses New York for United States and Canada residents', () => {
    expect(getBusinessTimeZone('United States')).toBe('America/New_York');
    expect(getBusinessTimeZone('Canada')).toBe('America/New_York');
  });

  it('uses London for residents of other countries', () => {
    expect(getBusinessTimeZone('France')).toBe('Europe/London');
    expect(getBusinessTimeZone('Nigeria')).toBe('Europe/London');
  });

  it('separates the same instant across the two business dates', () => {
    const instant = new Date('2026-06-05T02:30:00.000Z');
    expect(getBusinessDateKey(instant, 'America/New_York')).toBe('2026-06-04');
    expect(getBusinessDateKey(instant, 'Europe/London')).toBe('2026-06-05');
  });

  it('builds a Monday-to-Sunday business week', () => {
    expect(getBusinessWeekKeys(new Date('2026-06-05T12:00:00.000Z'), 'Europe/London')).toEqual([
      '2026-06-01',
      '2026-06-02',
      '2026-06-03',
      '2026-06-04',
      '2026-06-05',
      '2026-06-06',
      '2026-06-07',
    ]);
  });

  it('reads residence country from KYC address JSON', () => {
    expect(getKycResidenceCountry(JSON.stringify({ country: 'Canada' }))).toBe('Canada');
  });
});
