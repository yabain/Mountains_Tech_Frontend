const degreesToRadians = (degrees: number): number => degrees * Math.PI / 180;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function cityFromGeocodingResult(result: unknown): string | null {
  if (!isRecord(result) || !isRecord(result['address'])) {
    return null;
  }

  const address = result['address'];
  for (const key of ['city', 'town', 'village', 'municipality', 'county']) {
    const value = address[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

export function isDaylightAtLocation(date: Date, latitude: number, longitude: number): boolean {
  if (
    !Number.isFinite(date.getTime())
    || !Number.isFinite(latitude)
    || latitude < -90
    || latitude > 90
    || !Number.isFinite(longitude)
    || longitude < -180
    || longitude > 180
  ) {
    throw new RangeError('A valid date and geographic coordinates are required.');
  }

  const year = date.getUTCFullYear();
  const yearStart = Date.UTC(year, 0, 1);
  const dayOfYear = Math.floor((Date.UTC(year, date.getUTCMonth(), date.getUTCDate()) - yearStart) / 86_400_000) + 1;
  const yearLength = new Date(Date.UTC(year, 1, 29)).getUTCDate() === 29 ? 366 : 365;
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3_600;
  // NOAA's fractional-year approximation derives daylight from the supplied coordinates.
  const gamma = 2 * Math.PI / yearLength * (dayOfYear - 1 + (utcHours - 12) / 24);
  const equationOfTime = 229.18 * (
    0.000075
    + 0.001868 * Math.cos(gamma)
    - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma)
    - 0.040849 * Math.sin(2 * gamma)
  );
  const solarDeclination = (
    0.006918
    - 0.399912 * Math.cos(gamma)
    + 0.070257 * Math.sin(gamma)
    - 0.006758 * Math.cos(2 * gamma)
    + 0.000907 * Math.sin(2 * gamma)
    - 0.002697 * Math.cos(3 * gamma)
    + 0.00148 * Math.sin(3 * gamma)
  );
  const solarMinutes = ((utcHours * 60 + equationOfTime + 4 * longitude) % 1_440 + 1_440) % 1_440;
  const hourAngle = degreesToRadians(solarMinutes / 4 - 180);
  const latitudeRadians = degreesToRadians(latitude);
  const sineOfAltitude = (
    Math.sin(latitudeRadians) * Math.sin(solarDeclination)
    + Math.cos(latitudeRadians) * Math.cos(solarDeclination) * Math.cos(hourAngle)
  );
  // The -0.833° threshold accounts for the apparent sunrise/sunset.
  const altitude = Math.asin(Math.max(-1, Math.min(1, sineOfAltitude))) * 180 / Math.PI;

  return altitude > -0.833;
}
