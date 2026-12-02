import { cityFromGeocodingResult, isDaylightAtLocation } from './dashboard-location.utils';

describe('dashboard location utilities', () => {
  it('prefers the city and falls back to the available settlement name', () => {
    expect(cityFromGeocodingResult({ address: { city: 'Paris', town: 'Versailles' } })).toBe('Paris');
    expect(cityFromGeocodingResult({ address: { village: 'Bena' } })).toBe('Bena');
    expect(cityFromGeocodingResult({ address: { road: 'Rue du Centre' } })).toBeNull();
  });

  it('determines daylight from the supplied coordinates and time', () => {
    expect(isDaylightAtLocation(new Date('2026-06-21T12:00:00Z'), 51.5072, -0.1276)).toBeTrue();
    expect(isDaylightAtLocation(new Date('2026-06-21T00:00:00Z'), 51.5072, -0.1276)).toBeFalse();
  });

  it('rejects invalid coordinates', () => {
    expect(() => isDaylightAtLocation(new Date(), 91, 0)).toThrowError(RangeError);
  });
});
