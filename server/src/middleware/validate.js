/**
 * Input validation helpers for coordinates, radii, travel modes, and emergency payloads.
 */

export const parseCoordinatePair = (latRaw, lngRaw) => {
  const lat = Number(latRaw);
  const lng = Number(lngRaw);

  if (
    latRaw === undefined ||
    latRaw === null ||
    latRaw === '' ||
    lngRaw === undefined ||
    lngRaw === null ||
    lngRaw === '' ||
    Number.isNaN(lat) ||
    Number.isNaN(lng)
  ) {
    return { valid: false, error: 'Both latitude and longitude are required numeric values.' };
  }

  if (lat < -90 || lat > 90) {
    return { valid: false, error: 'Latitude must be between -90 and 90 degrees.' };
  }

  if (lng < -180 || lng > 180) {
    return { valid: false, error: 'Longitude must be between -180 and 180 degrees.' };
  }

  if (lat === 0 && lng === 0) {
    return { valid: false, error: 'Invalid (0, 0) coordinates.' };
  }

  return { valid: true, lat, lng };
};

export const VALID_TRAVEL_MODES = ['DRIVE', 'TWO_WHEELER', 'WALK', 'BICYCLE', 'TRANSIT'];

export const normalizeTravelMode = (mode) => {
  if (!mode || typeof mode !== 'string') return 'DRIVE';
  const upper = mode.toUpperCase().trim();
  if (upper === 'DRIVING') return 'DRIVE';
  if (upper === 'WALKING') return 'WALK';
  if (upper === 'BICYCLING') return 'BICYCLE';
  return VALID_TRAVEL_MODES.includes(upper) ? upper : 'DRIVE';
};

export const toGoogleMapsDirTravelMode = (routesApiMode) => {
  switch (routesApiMode) {
    case 'WALK':
      return 'walking';
    case 'BICYCLE':
      return 'bicycling';
    case 'TRANSIT':
      return 'transit';
    case 'TWO_WHEELER':
    case 'DRIVE':
    default:
      return 'driving';
  }
};

export const parseRadiusMeters = (radiusRaw, fallback = 5000) => {
  if (radiusRaw === undefined || radiusRaw === null || radiusRaw === '') return fallback;
  const radius = Number(radiusRaw);
  if (Number.isNaN(radius) || radius < 500 || radius > 50000) {
    return fallback;
  }
  return Math.round(radius);
};
