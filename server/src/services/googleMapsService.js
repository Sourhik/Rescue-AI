import { env, isGoogleMapsConfigured } from '../config/env.js';
import { toGoogleMapsDirTravelMode } from '../middleware/validate.js';

/**
 * Simple in-memory TTL cache to minimize redundant Google Maps Platform API calls
 */
class TTLCache {
  constructor(defaultTtlMs) {
    this.store = new Map();
    this.defaultTtlMs = defaultTtlMs;
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    if (this.store.size > 500) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }
}

const geocodeCache = new TTLCache(10 * 60 * 1000);
const placesCache = new TTLCache(env.placesCacheTtlMs);
const routesCache = new TTLCache(env.routesCacheTtlMs);

/**
 * Decode Google Encoded Polyline string into array of { lat, lng }
 */
export const decodePolyline = (encoded) => {
  if (!encoded || typeof encoded !== 'string') return [];
  const points = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let b;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    result = 0;
    shift = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
};

/**
 * Straight-line Haversine distance in km (used only as supplementary straight-line reference)
 */
export const haversineDistanceKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
};

const formatDurationSeconds = (seconds) => {
  if (seconds == null || Number.isNaN(seconds)) return null;
  const totalMins = Math.max(1, Math.round(seconds / 60));
  if (totalMins < 60) return `${totalMins} min`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
};

const formatDistanceMeters = (meters) => {
  if (meters == null || Number.isNaN(meters)) return null;
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
};

const parseDurationString = (durStr) => {
  if (!durStr || typeof durStr !== 'string') return null;
  const match = durStr.match(/^(\d+(?:\.\d+)?)s$/);
  return match ? Math.round(Number(match[1])) : null;
};

const buildGoogleMapsNavigationUrl = (originLat, originLng, destLat, destLng, travelMode = 'DRIVE') => {
  const mode = toGoogleMapsDirTravelMode(travelMode);
  const base = 'https://www.google.com/maps/dir/?api=1';
  const params = new URLSearchParams({
    destination: `${destLat},${destLng}`,
    travelmode: mode,
  });
  if (originLat != null && originLng != null) {
    params.set('origin', `${originLat},${originLng}`);
  }
  return `${base}&${params.toString()}`;
};

/**
 * Sort routes fastest/shortest -> longest, deduplicate near-identical geometries,
 * and assign user-requested tactical route colors:
 *  - Shortest way: Light Green (#4ADE80 / #22C55E)
 *  - Middle way(s): Yellow (#FACC15)
 *  - Longest way: Bright Red (#FF1E1E)
 */
const rankAndColorAlternativeRoutes = (rawRoutes = []) => {
  const valid = rawRoutes.filter((r) => Array.isArray(r.path) && r.path.length > 1);
  if (valid.length === 0) return [];

  valid.sort((a, b) => {
    const distDiff = (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity);
    if (distDiff !== 0) return distDiff;
    return (a.durationSeconds ?? Infinity) - (b.durationSeconds ?? Infinity);
  });

  const unique = [];
  for (const r of valid) {
    const isDuplicate = unique.some(
      (u) =>
        Math.abs((u.distanceMeters || 0) - (r.distanceMeters || 0)) < 60 &&
        Math.abs((u.durationSeconds || 0) - (r.durationSeconds || 0)) < 12 &&
        u.path.length === r.path.length
    );
    if (!isDuplicate) unique.push(r);
  }

  const capped = unique.slice(0, 3);
  return capped.map((route, idx) => {
    let rank = 'shortest';
    let label = 'Shortest Way';
    let color = '#4ADE80'; // Light green
    let borderColor = '#15803D';

    if (capped.length === 2 && idx === 1) {
      rank = 'longest';
      label = 'Longest Way';
      color = '#FF1E1E'; // Bright red
      borderColor = '#991B1B';
    } else if (capped.length >= 3) {
      if (idx === capped.length - 1) {
        rank = 'longest';
        label = 'Longest Way';
        color = '#FF1E1E'; // Bright red
        borderColor = '#991B1B';
      } else if (idx > 0) {
        rank = 'middle';
        label = 'Middle Way';
        color = '#FACC15'; // Yellow
        borderColor = '#A16207';
      }
    }

    return {
      ...route,
      id: `route-${rank}-${idx}`,
      rank,
      label,
      color,
      borderColor,
    };
  });
};

const extractAddressParts = (addressComponents = [], formatted = '') => {
  const findComponent = (...types) =>
    addressComponents.find((c) => types.some((t) => c.types?.includes(t)))?.long_name || '';

  return {
    area:
      findComponent('sublocality_level_1', 'sublocality', 'neighborhood', 'route') ||
      findComponent('locality') ||
      '',
    city: findComponent('locality', 'administrative_area_level_2') || '',
    state: findComponent('administrative_area_level_1') || '',
    country: findComponent('country') || '',
    postalCode: findComponent('postal_code') || '',
    formatted: formatted || '',
  };
};

class GoogleMapsService {
  getConfigError() {
    return {
      code: 'GOOGLE_MAPS_API_KEY_MISSING',
      message:
        'Google Maps Server API key (GOOGLE_MAPS_SERVER_API_KEY) is not configured in server/.env. Enable Places API (New), Routes API, and Geocoding API in Google Cloud Console with billing active.',
      requiredApis: ['Places API (New)', 'Routes API', 'Geocoding API', 'Geolocation API'],
    };
  }

  /**
   * Reverse Geocode latitude/longitude using Google Geocoding API (with OSM Nominatim fallback when key unset)
   */
  async reverseGeocode(lat, lng) {
    const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
    const cached = geocodeCache.get(cacheKey);
    if (cached) return { ...cached, cached: true };

    if (!isGoogleMapsConfigured()) {
      try {
        const nomRes = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
          {
            headers: {
              'Accept-Language': 'en-US,en;q=0.9',
              'User-Agent': 'RescueAI-EmergencyPlatform/2.6',
            },
          }
        );
        if (nomRes.ok) {
          const nom = await nomRes.json();
          const addr = nom.address || {};
          const fallbackResult = {
            latitude: lat,
            longitude: lng,
            area: addr.neighbourhood || addr.suburb || addr.road || addr.village || '',
            city: addr.city || addr.town || addr.county || addr.state_district || '',
            state: addr.state || '',
            country: addr.country || '',
            postalCode: addr.postcode || '',
            formatted: nom.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
            placeId: null,
            provider: 'nominatim-fallback',
          };
          geocodeCache.set(cacheKey, fallbackResult);
          return fallbackResult;
        }
      } catch {}

      const err = new Error(this.getConfigError().message);
      err.status = 503;
      err.details = this.getConfigError();
      throw err;
    }

    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${encodeURIComponent(
      env.googleMapsServerApiKey
    )}`;

    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok || (data.status !== 'OK' && data.status !== 'ZERO_RESULTS')) {
      const err = new Error(data.error_message || `Google Geocoding API error: ${data.status}`);
      err.status = 502;
      err.googleStatus = data.status;
      throw err;
    }

    const primary = data.results?.[0];
    const parsed = primary
      ? extractAddressParts(primary.address_components, primary.formatted_address)
      : {
          area: '',
          city: '',
          state: '',
          country: '',
          postalCode: '',
          formatted: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        };

    const result = {
      latitude: lat,
      longitude: lng,
      ...parsed,
      placeId: primary?.place_id || null,
      provider: 'google-geocoding-api',
    };

    geocodeCache.set(cacheKey, result);
    return result;
  }

  /**
   * Forward Geocode an address/area query into coordinates
   */
  async forwardGeocode(query) {
    if (!query || typeof query !== 'string' || query.trim().length < 2) {
      const err = new Error('Please enter at least 2 characters to search a location.');
      err.status = 400;
      throw err;
    }

    const clean = query.trim();
    const cacheKey = `fwd:${clean.toLowerCase()}`;
    const cached = geocodeCache.get(cacheKey);
    if (cached) return cached;

    if (isGoogleMapsConfigured()) {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        clean
      )}&key=${encodeURIComponent(env.googleMapsServerApiKey)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok && data.status === 'OK' && Array.isArray(data.results) && data.results.length > 0) {
        const mapped = data.results.slice(0, 5).map((r) => ({
          latitude: r.geometry.location.lat,
          longitude: r.geometry.location.lng,
          ...extractAddressParts(r.address_components, r.formatted_address),
          provider: 'google-geocoding-api',
        }));
        geocodeCache.set(cacheKey, mapped);
        return mapped;
      }
    }

    const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      clean
    )}&addressdetails=1&limit=5`;
    const nomRes = await fetch(nomUrl, {
      headers: {
        'Accept-Language': 'en-US,en;q=0.9',
        'User-Agent': 'RescueAI-EmergencyPlatform/2.6',
      },
    });
    if (!nomRes.ok) {
      throw new Error('Location search service is temporarily unavailable.');
    }
    const items = await nomRes.json();
    const mapped = (Array.isArray(items) ? items : []).map((item) => {
      const a = item.address || {};
      return {
        latitude: Number(item.lat),
        longitude: Number(item.lon),
        area: a.neighbourhood || a.suburb || a.road || a.village || '',
        city: a.city || a.town || a.county || a.state_district || '',
        state: a.state || '',
        country: a.country || '',
        formatted: item.display_name || clean,
        provider: 'nominatim-fallback',
      };
    });
    geocodeCache.set(cacheKey, mapped);
    return mapped;
  }

  /**
   * Estimate location via Google Geolocation API (server fallback when browser GPS unavailable)
   */
  async geolocate(requestBody = {}) {
    if (!isGoogleMapsConfigured()) {
      const err = new Error(this.getConfigError().message);
      err.status = 503;
      err.details = this.getConfigError();
      throw err;
    }

    const url = `https://www.googleapis.com/geolocation/v1/geolocate?key=${encodeURIComponent(
      env.googleMapsServerApiKey
    )}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody || { considerIp: true }),
    });

    const data = await res.json();
    if (!res.ok || !data.location) {
      const err = new Error(data.error?.message || 'Google Geolocation API failed to estimate location');
      err.status = res.status || 502;
      throw err;
    }

    return {
      latitude: data.location.lat,
      longitude: data.location.lng,
      accuracy: data.accuracy || null,
      provider: 'google-geolocation-api',
    };
  }

  /**
   * Search nearby emergency services using Google Places API (New)
   * Supported serviceTypes: 'hospital', 'police', 'fire_station'
   */
  async searchNearbyPlaces({ lat, lng, type = 'all', radius = 5000, maxResultCount = 10 }) {
    if (!isGoogleMapsConfigured()) {
      const err = new Error(this.getConfigError().message);
      err.status = 503;
      err.details = this.getConfigError();
      throw err;
    }

    const allowedTypes = ['hospital', 'police', 'fire_station', 'department_office'];
    const typesToQuery =
      type === 'all'
        ? allowedTypes
        : allowedTypes.includes(type)
        ? [type]
        : ['hospital', 'police', 'fire_station'];

    const googleTypeMap = {
      hospital: 'hospital',
      police: 'police',
      fire_station: 'fire_station',
      department_office: 'local_government_office',
    };

    const cacheKey = `places:${lat.toFixed(3)},${lng.toFixed(3)}:${typesToQuery.join(',')}:${radius}`;
    const cached = placesCache.get(cacheKey);
    if (cached) return { places: cached, cached: true };

    const fieldMask = [
      'places.id',
      'places.displayName',
      'places.formattedAddress',
      'places.location',
      'places.types',
      'places.primaryType',
      'places.rating',
      'places.userRatingCount',
      'places.nationalPhoneNumber',
      'places.internationalPhoneNumber',
      'places.currentOpeningHours.openNow',
      'places.googleMapsUri',
    ].join(',');

    // Query each category individually when 'all' so we get balanced results across hospitals, police, fire, and department offices
    const perCategoryLimit = type === 'all' ? Math.min(7, maxResultCount) : Math.min(20, maxResultCount);

    const fetchCategory = async (serviceCategory) => {
      const googleIncludedType = googleTypeMap[serviceCategory] || serviceCategory;
      const response = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': env.googleMapsServerApiKey,
          'X-Goog-FieldMask': fieldMask,
        },
        body: JSON.stringify({
          includedTypes: [googleIncludedType],
          maxResultCount: perCategoryLimit,
          rankPreference: 'DISTANCE',
          locationRestriction: {
            circle: {
              center: { latitude: lat, longitude: lng },
              radius,
            },
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        if (serviceCategory === 'department_office') return [];
        const message = data.error?.message || `Google Places API (New) error (${response.status})`;
        const err = new Error(message);
        err.status = response.status === 403 ? 403 : 502;
        err.googleError = data.error;
        throw err;
      }

      return (data.places || []).map((place) => {
        const pLat = place.location?.latitude;
        const pLng = place.location?.longitude;
        return {
          placeId: place.id,
          name: place.displayName?.text || 'Unnamed Emergency Facility',
          address: place.formattedAddress || 'Address unavailable',
          latitude: pLat,
          longitude: pLng,
          serviceType: serviceCategory,
          types: place.types || [serviceCategory],
          rating: place.rating ?? null,
          userRatingCount: place.userRatingCount ?? null,
          phoneNumber: place.nationalPhoneNumber || place.internationalPhoneNumber || null,
          openNow: place.currentOpeningHours?.openNow ?? null,
          googleMapsUri: place.googleMapsUri || null,
          straightLineDistanceKm:
            pLat != null && pLng != null ? haversineDistanceKm(lat, lng, pLat, pLng) : null,
          navigationUrl:
            pLat != null && pLng != null
              ? buildGoogleMapsNavigationUrl(lat, lng, pLat, pLng, 'DRIVE')
              : place.googleMapsUri,
        };
      });
    };

    const resultsByCategory = await Promise.all(typesToQuery.map((cat) => fetchCategory(cat)));
    const combined = [];
    const seen = new Set();

    resultsByCategory.flat().forEach((item) => {
      const key = `${item.placeId}:${item.serviceType}`;
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(item);
      }
    });

    placesCache.set(cacheKey, combined);
    return { places: combined, cached: false };
  }

  /**
   * Compute road distance & travel duration from origin to multiple destinations using Google Routes API computeRouteMatrix
   */
  async computeDistanceMatrix({ originLat, originLng, destinations = [], travelMode = 'DRIVE' }) {
    if (!isGoogleMapsConfigured()) {
      const err = new Error(this.getConfigError().message);
      err.status = 503;
      err.details = this.getConfigError();
      throw err;
    }

    if (!Array.isArray(destinations) || destinations.length === 0) {
      return [];
    }

    // Google Routes API computeRouteMatrix supports up to 25 destinations comfortably per call
    const batch = destinations.slice(0, 25);
    const cacheKey = `matrix:${originLat.toFixed(3)},${originLng.toFixed(3)}:${travelMode}:${batch
      .map((d) => `${Number(d.latitude).toFixed(3)},${Number(d.longitude).toFixed(3)}`)
      .join('|')}`;
    const cached = routesCache.get(cacheKey);
    if (cached) return cached;

    const body = {
      origins: [
        {
          waypoint: {
            location: { latLng: { latitude: originLat, longitude: originLng } },
          },
        },
      ],
      destinations: batch.map((dest) => ({
        waypoint: {
          location: {
            latLng: { latitude: Number(dest.latitude), longitude: Number(dest.longitude) },
          },
        },
      })),
      travelMode,
      routingPreference: travelMode === 'DRIVE' || travelMode === 'TWO_WHEELER' ? 'TRAFFIC_AWARE' : undefined,
    };

    const response = await fetch('https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': env.googleMapsServerApiKey,
        'X-Goog-FieldMask': 'originIndex,destinationIndex,duration,distanceMeters,status,condition',
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (!response.ok) {
      const err = new Error(data.error?.message || `Google Routes Matrix API error (${response.status})`);
      err.status = response.status === 403 ? 403 : 502;
      throw err;
    }

    const elements = Array.isArray(data) ? data : [];
    const mapped = batch.map((dest, idx) => {
      const match = elements.find((el) => el.destinationIndex === idx);
      const distanceMeters = match?.distanceMeters ?? null;
      const durationSeconds = parseDurationString(match?.duration);
      return {
        destinationIndex: idx,
        placeId: dest.placeId || null,
        latitude: Number(dest.latitude),
        longitude: Number(dest.longitude),
        condition: match?.condition || 'ROUTE_NOT_FOUND',
        distanceMeters,
        distanceKm: distanceMeters != null ? Number((distanceMeters / 1000).toFixed(2)) : null,
        distanceText: formatDistanceMeters(distanceMeters),
        durationSeconds,
        durationText: formatDurationSeconds(durationSeconds),
        travelMode,
      };
    });

    routesCache.set(cacheKey, mapped);
    return mapped;
  }

  /**
   * Compute full route geometry, road distance, and travel time using Google Routes API computeRoutes
   * (with OSRM real road routing fallback when GOOGLE_MAPS_SERVER_API_KEY is not configured)
   */
  async computeRoute({ originLat, originLng, destLat, destLng, travelMode = 'DRIVE' }) {
    const cacheKey = `route:v2:${originLat.toFixed(4)},${originLng.toFixed(4)}->${destLat.toFixed(4)},${destLng.toFixed(
      4
    )}:${travelMode}`;
    const cached = routesCache.get(cacheKey);
    if (cached) return { ...cached, cached: true };

    const mapOsrmRoute = (r) => {
      const distanceMeters = Math.round(r.distance || 0);
      const durationSeconds = Math.round(r.duration || 0);
      const path = (r.geometry?.coordinates || []).map(([lng, lat]) => ({ lat, lng }));
      const steps = (r.legs?.[0]?.steps || []).map((s) => ({
        instruction: s.name ? `Continue onto ${s.name}` : s.maneuver?.type || 'Proceed',
        maneuver: s.maneuver?.type || '',
        distanceMeters: Math.round(s.distance || 0),
        distanceText: formatDistanceMeters(s.distance || 0),
        durationSeconds: Math.round(s.duration || 0),
        durationText: formatDurationSeconds(s.duration || 0),
      }));
      return {
        distanceMeters,
        distanceKm: Number((distanceMeters / 1000).toFixed(2)),
        distanceText: formatDistanceMeters(distanceMeters),
        durationSeconds,
        durationText: formatDurationSeconds(durationSeconds),
        encodedPolyline: '',
        path,
        steps,
      };
    };

    if (!isGoogleMapsConfigured()) {
      const osrmProfile = travelMode === 'WALK' ? 'foot' : travelMode === 'BICYCLE' ? 'bike' : 'driving';
      const osrmUrl = `https://router.project-osrm.org/route/v1/${osrmProfile}/${originLng},${originLat};${destLng},${destLat}?overview=full&geometries=geojson&steps=true&alternatives=3`;
      try {
        const osrmRes = await fetch(osrmUrl);
        if (osrmRes.ok) {
          const osrmData = await osrmRes.json();
          const candidates = (osrmData.routes || []).map(mapOsrmRoute).filter((r) => r.path.length > 1);

          // If road network returned fewer than 3 distinct alternatives, probe two gentle lateral detours
          const dLat = destLat - originLat;
          const dLng = destLng - originLng;
          const span = Math.hypot(dLat, dLng);
          if (candidates.length > 0 && candidates.length < 3 && span > 0.002) {
            const perpLat = -dLng;
            const perpLng = dLat;
            const norm = Math.hypot(perpLat, perpLng) || 1;
            const midLat = (originLat + destLat) / 2;
            const midLng = (originLng + destLng) / 2;
            const offsets = [0.22, -0.35].map((factor) => ({
              lat: midLat + (perpLat / norm) * span * factor,
              lng: midLng + (perpLng / norm) * span * factor,
            }));

            const detourResults = await Promise.all(
              offsets.map(async (wp) => {
                try {
                  const u = `https://router.project-osrm.org/route/v1/${osrmProfile}/${originLng},${originLat};${wp.lng.toFixed(
                    5
                  )},${wp.lat.toFixed(5)};${destLng},${destLat}?overview=full&geometries=geojson&steps=true`;
                  const rRes = await fetch(u);
                  if (!rRes.ok) return null;
                  const rJson = await rRes.json();
                  return rJson.routes?.[0] ? mapOsrmRoute(rJson.routes[0]) : null;
                } catch {
                  return null;
                }
              })
            );
            detourResults.filter(Boolean).forEach((d) => candidates.push(d));
          }

          const ranked = rankAndColorAlternativeRoutes(candidates);
          const primary = ranked[0];
          if (primary) {
            const fallbackRoute = {
              origin: { latitude: originLat, longitude: originLng },
              destination: { latitude: destLat, longitude: destLng },
              travelMode,
              distanceMeters: primary.distanceMeters,
              distanceKm: primary.distanceKm,
              distanceText: primary.distanceText,
              durationSeconds: primary.durationSeconds,
              durationText: primary.durationText,
              encodedPolyline: '',
              path: primary.path,
              steps: primary.steps,
              alternativeRoutes: ranked,
              navigationUrl: buildGoogleMapsNavigationUrl(originLat, originLng, destLat, destLng, travelMode),
              provider: 'osrm-fallback',
            };
            routesCache.set(cacheKey, fallbackRoute);
            return fallbackRoute;
          }
        }
      } catch {}

      const err = new Error(this.getConfigError().message);
      err.status = 503;
      err.details = this.getConfigError();
      throw err;
    }

    const body = {
      origin: {
        location: { latLng: { latitude: originLat, longitude: originLng } },
      },
      destination: {
        location: { latLng: { latitude: destLat, longitude: destLng } },
      },
      travelMode,
      routingPreference: travelMode === 'DRIVE' || travelMode === 'TWO_WHEELER' ? 'TRAFFIC_AWARE' : undefined,
      computeAlternativeRoutes: true,
      units: 'METRIC',
    };

    const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': env.googleMapsServerApiKey,
        'X-Goog-FieldMask':
          'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.steps.navigationInstruction,routes.legs.steps.distanceMeters,routes.legs.steps.staticDuration',
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (!response.ok) {
      const err = new Error(data.error?.message || `Google Routes API error (${response.status})`);
      err.status = response.status === 403 ? 403 : 502;
      throw err;
    }

    const rawRoutes = Array.isArray(data.routes) ? data.routes : [];
    if (rawRoutes.length === 0) {
      const err = new Error('No drivable route found between the selected coordinates.');
      err.status = 404;
      throw err;
    }

    const mappedRoutes = rawRoutes.map((route) => {
      const distanceMeters = route.distanceMeters ?? null;
      const durationSeconds = parseDurationString(route.duration);
      const encodedPolyline = route.polyline?.encodedPolyline || '';
      const path = decodePolyline(encodedPolyline);
      const steps = (route.legs?.[0]?.steps || []).map((s) => ({
        instruction: s.navigationInstruction?.instructions || '',
        maneuver: s.navigationInstruction?.maneuver || '',
        distanceMeters: s.distanceMeters ?? null,
        distanceText: formatDistanceMeters(s.distanceMeters),
        durationSeconds: parseDurationString(s.staticDuration),
        durationText: formatDurationSeconds(parseDurationString(s.staticDuration)),
      }));
      return {
        distanceMeters,
        distanceKm: distanceMeters != null ? Number((distanceMeters / 1000).toFixed(2)) : null,
        distanceText: formatDistanceMeters(distanceMeters),
        durationSeconds,
        durationText: formatDurationSeconds(durationSeconds),
        encodedPolyline,
        path,
        steps,
      };
    });

    const ranked = rankAndColorAlternativeRoutes(mappedRoutes);
    const primary = ranked[0] || mappedRoutes[0];

    const result = {
      origin: { latitude: originLat, longitude: originLng },
      destination: { latitude: destLat, longitude: destLng },
      travelMode,
      distanceMeters: primary.distanceMeters,
      distanceKm: primary.distanceKm,
      distanceText: primary.distanceText,
      durationSeconds: primary.durationSeconds,
      durationText: primary.durationText,
      encodedPolyline: primary.encodedPolyline,
      path: primary.path,
      steps: primary.steps,
      alternativeRoutes: ranked,
      navigationUrl: buildGoogleMapsNavigationUrl(originLat, originLng, destLat, destLng, travelMode),
      provider: 'google-routes-api',
    };

    routesCache.set(cacheKey, result);
    return result;
  }

  /**
   * Combined Nearby Emergency Services + Real Road Distance/Duration Enrichment + Sorting
   * Uses Google Places API (New) + Google Routes API when GOOGLE_MAPS_SERVER_API_KEY is set,
   * or real OpenStreetMap Overpass API + OSRM fallback when Google key is not configured.
   */
  async findNearbyEmergencyServices({ lat, lng, type = 'all', radius = 5000, travelMode = 'DRIVE' }) {
    if (!isGoogleMapsConfigured()) {
      return this.findNearbyViaOverpassFallback({ lat, lng, type, radius, travelMode });
    }

    const { places, cached: placesCached } = await this.searchNearbyPlaces({ lat, lng, type, radius });

    if (places.length === 0) {
      return {
        services: [],
        counts: { hospital: 0, police: 0, fire_station: 0 },
        routeCalculated: false,
        cached: placesCached,
      };
    }

    let routeCalculated = false;
    let matrixResults = [];

    try {
      matrixResults = await this.computeDistanceMatrix({
        originLat: lat,
        originLng: lng,
        destinations: places,
        travelMode,
      });
      routeCalculated = matrixResults.some((m) => m.distanceMeters != null);
    } catch (matrixErr) {
      console.warn('Google Routes Matrix fallback (straight-line order used):', matrixErr.message);
    }

    const enriched = places.map((place, index) => {
      const m = matrixResults[index];
      const hasRoadDistance = m && m.distanceMeters != null;
      return {
        ...place,
        roadDistanceMeters: hasRoadDistance ? m.distanceMeters : null,
        roadDistanceKm: hasRoadDistance ? m.distanceKm : null,
        distanceText: hasRoadDistance
          ? m.distanceText
          : place.straightLineDistanceKm != null
          ? `~${place.straightLineDistanceKm} km (straight line)`
          : 'Distance unavailable',
        durationSeconds: hasRoadDistance ? m.durationSeconds : null,
        durationText: hasRoadDistance ? m.durationText : null,
        distanceSource: hasRoadDistance ? 'google-routes-api' : 'haversine',
        travelMode,
        navigationUrl: buildGoogleMapsNavigationUrl(lat, lng, place.latitude, place.longitude, travelMode),
      };
    });

    // Sort by actual road distance (or travel duration) when route information is available
    enriched.sort((a, b) => {
      const aDist = a.roadDistanceMeters ?? (a.straightLineDistanceKm != null ? a.straightLineDistanceKm * 1000 : Infinity);
      const bDist = b.roadDistanceMeters ?? (b.straightLineDistanceKm != null ? b.straightLineDistanceKm * 1000 : Infinity);
      return aDist - bDist;
    });

    const counts = {
      hospital: enriched.filter((s) => s.serviceType === 'hospital').length,
      police: enriched.filter((s) => s.serviceType === 'police').length,
      fire_station: enriched.filter((s) => s.serviceType === 'fire_station').length,
      department_office: enriched.filter((s) => s.serviceType === 'department_office').length,
    };

    return {
      services: enriched,
      counts,
      routeCalculated,
      travelMode,
      provider: 'google-places-and-routes',
      cached: placesCached,
    };
  }

  /**
   * Real OpenStreetMap Overpass API + OSRM road distance fallback when GOOGLE_MAPS_SERVER_API_KEY is unset.
   * Uses genuine OSM map data (never invents fake facilities).
   */
  async findNearbyViaOverpassFallback({ lat, lng, type = 'all', radius = 5000, travelMode = 'DRIVE' }) {
    const allowedTypes = ['hospital', 'police', 'fire_station', 'department_office'];
    const targetTypes = type === 'all' ? allowedTypes : allowedTypes.includes(type) ? [type] : allowedTypes;
    const cacheKey = `overpass:v2:${lat.toFixed(3)},${lng.toFixed(3)}:${targetTypes.join(',')}:${radius}:${travelMode}`;
    const cached = placesCache.get(cacheKey);
    if (cached) return { ...cached, cached: true };

    const buildOverpassQueries = () => {
      const emergencyClauses = [];
      if (targetTypes.includes('police')) {
        emergencyClauses.push(`nwr["amenity"="police"](around:${radius},${lat},${lng});`);
        emergencyClauses.push(`nwr["name"~"Police Station|Police Outpost|Traffic Guard|Thana",i](around:${radius},${lat},${lng});`);
      }
      if (targetTypes.includes('fire_station')) {
        emergencyClauses.push(`nwr["amenity"="fire_station"](around:${radius},${lat},${lng});`);
        emergencyClauses.push(`nwr["emergency"="fire_station"](around:${radius},${lat},${lng});`);
        emergencyClauses.push(`nwr["name"~"Fire Station|Fire Brigade",i](around:${radius},${lat},${lng});`);
      }
      if (targetTypes.includes('department_office')) {
        emergencyClauses.push(`nwr["office"~"^(government|energy_supplier|water_utility|administrative)$"](around:${radius},${lat},${lng});`);
        emergencyClauses.push(`nwr["amenity"~"^(townhall|social_facility|rescue_station)$"](around:${radius},${lat},${lng});`);
        emergencyClauses.push(`nwr["emergency"~"^(ambulance_station|disaster_response|mountain_rescue)$"](around:${radius},${lat},${lng});`);
        emergencyClauses.push(`nwr["name"~"Municipality|Panchayat|WBSEDCL|CESC|Electricity Office",i](around:${radius},${lat},${lng});`);
      }

      const queries = [];
      if (targetTypes.includes('hospital')) {
        queries.push(
          `[out:json][timeout:10];(nwr["amenity"~"^(hospital|clinic)$"](around:${radius},${lat},${lng});nwr["healthcare"~"^(hospital|clinic)$"](around:${radius},${lat},${lng}););out center 35;`
        );
      }
      if (emergencyClauses.length > 0) {
        queries.push(`[out:json][timeout:10];(${emergencyClauses.join('')});out center 85;`);
      }
      return queries;
    };

    const endpoints = [
      'https://overpass-api.de/api/interpreter',
      'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
    ];

    const runSingleOverpass = async (queryText) => {
      try {
        return await Promise.any(
          endpoints.map(async (ep) => {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 8000);
            try {
              const res = await fetch(ep, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/x-www-form-urlencoded',
                  'Accept': 'application/json',
                  'User-Agent': 'RescueAI-EmergencyPlatform/2.6',
                },
                body: `data=${encodeURIComponent(queryText)}`,
                signal: controller.signal,
              });
              if (!res.ok) throw new Error(`HTTP ${res.status}`);
              const json = await res.json();
              if (!Array.isArray(json?.elements)) throw new Error('Invalid Overpass JSON');
              return json.elements;
            } finally {
              clearTimeout(timer);
            }
          })
        );
      } catch {
        return [];
      }
    };

    const queryBatches = await Promise.all(buildOverpassQueries().map(runSingleOverpass));
    const overpassElements = queryBatches.flat();

    const seen = new Set();
    const rawPlaces = [];

    const classifyOsmTags = (tags = {}) => {
      const lowName = String(tags.name || tags['name:en'] || '').toLowerCase();
      if (
        tags.amenity === 'police' ||
        lowName.includes('police station') ||
        lowName.includes('police outpost') ||
        lowName.includes('traffic guard') ||
        /\bthana\b/i.test(lowName)
      ) {
        return 'police';
      }
      if (
        tags.amenity === 'fire_station' ||
        tags.emergency === 'fire_station' ||
        lowName.includes('fire station') ||
        lowName.includes('fire brigade')
      ) {
        return 'fire_station';
      }
      if (
        tags.amenity === 'hospital' ||
        tags.amenity === 'clinic' ||
        tags.healthcare === 'hospital' ||
        tags.healthcare === 'clinic'
      ) {
        return 'hospital';
      }
      if (
        tags.office ||
        tags.emergency ||
        ['townhall', 'social_facility', 'rescue_station'].includes(tags.amenity) ||
        /municipality|panchayat|wbsedcl|cesc|electricity office/.test(lowName)
      ) {
        return 'department_office';
      }
      return null;
    };

    const defaultLabel = {
      hospital: 'Hospital / Medical Center',
      police: 'Police Station',
      fire_station: 'Fire Station',
      department_office: 'Department Office',
    };

    for (const el of overpassElements) {
        const tags = el.tags || {};
        const pLat = el.lat ?? el.center?.lat;
        const pLng = el.lon ?? el.center?.lon;
        const serviceType = classifyOsmTags(tags);
        if (pLat == null || pLng == null || !serviceType || !targetTypes.includes(serviceType)) continue;

        const fallbackArea = tags['addr:suburb'] || tags['addr:neighbourhood'] || tags['addr:city'] || '';
        const name =
          tags.name ||
          tags['name:en'] ||
          tags.operator ||
          (fallbackArea ? `${fallbackArea} ${defaultLabel[serviceType]}` : defaultLabel[serviceType]);

        const dedupeKey = `${name.toLowerCase()}:${serviceType}:${Number(pLat).toFixed(3)},${Number(pLng).toFixed(3)}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        const addrParts = [
          tags['addr:housenumber'],
          tags['addr:street'],
          tags['addr:suburb'] || tags['addr:neighbourhood'],
          tags['addr:city'],
        ].filter(Boolean);

        rawPlaces.push({
          placeId: `osm-${el.type}-${el.id}`,
          name,
          address:
            tags['addr:full'] ||
            (addrParts.length > 0 ? addrParts.join(', ') : `Lat ${pLat.toFixed(4)}, Lng ${pLng.toFixed(4)}`),
          latitude: pLat,
          longitude: pLng,
          serviceType,
          types: [serviceType, tags.amenity || tags.office || tags.emergency].filter(Boolean),
          rating: null,
          userRatingCount: null,
          phoneNumber: tags.phone || tags['contact:phone'] || tags['emergency:phone'] || null,
          openNow: null,
          googleMapsUri: null,
          straightLineDistanceKm: haversineDistanceKm(lat, lng, pLat, pLng),
        });
    }

    // Nominatim fallback for any requested category with sparse results (< 4) or when Overpass was busy
    const sparseTypes = targetTypes.filter(
      (t) => rawPlaces.filter((p) => p.serviceType === t).length < 4
    );
    if (sparseTypes.length > 0) {
      const degLat = radius / 111000;
      const degLng = radius / (111000 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
      const viewbox = `${(lng - degLng).toFixed(5)},${(lat + degLat).toFixed(5)},${(lng + degLng).toFixed(5)},${(lat - degLat).toFixed(5)}`;
      const tagMap = {
        hospital: ['hospital'],
        police: ['police station', '[amenity=police]'],
        fire_station: ['fire station', '[amenity=fire_station]'],
        department_office: ['municipality office', 'electricity office', 'government office'],
      };

      const nomResults = await Promise.all(
        sparseTypes.map(async (serviceType) => {
          const queries = tagMap[serviceType] || [serviceType];
          const perQuery = await Promise.all(
            queries.map(async (q) => {
              const controller = new AbortController();
              const timer = setTimeout(() => controller.abort(), 5000);
              try {
                const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
                  q
                )}&viewbox=${viewbox}&bounded=1&addressdetails=1&limit=12`;
                const res = await fetch(url, {
                  headers: {
                    'User-Agent': 'RescueAI-EmergencyPlatform/2.6',
                    'Accept-Language': 'en-US,en;q=0.9',
                  },
                  signal: controller.signal,
                });
                if (!res.ok) return [];
                const items = await res.json();
                return (Array.isArray(items) ? items : []).map((item) => ({ serviceType, item }));
              } catch {
                return [];
              } finally {
                clearTimeout(timer);
              }
            })
          );
          return perQuery.flat();
        })
      );

      for (const entry of nomResults.flat()) {
        const { serviceType, item } = entry;
        const pLat = Number(item.lat);
        const pLng = Number(item.lon);
        const name = item.name || item.display_name?.split(',')[0];
        if (!name || Number.isNaN(pLat) || Number.isNaN(pLng)) continue;
        const dedupeKey = `${name.toLowerCase()}:${serviceType}:${pLat.toFixed(3)},${pLng.toFixed(3)}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        rawPlaces.push({
          placeId: `osm-nom-${item.place_id}`,
          name,
          address: item.display_name || `Lat ${pLat.toFixed(4)}, Lng ${pLng.toFixed(4)}`,
          latitude: pLat,
          longitude: pLng,
          serviceType,
          types: [serviceType],
          rating: null,
          userRatingCount: null,
          phoneNumber: null,
          openNow: null,
          googleMapsUri: null,
          straightLineDistanceKm: haversineDistanceKm(lat, lng, pLat, pLng),
        });
      }
    }

    // Balanced selection so hospitals never crowd out police stations, fire stations, or department offices
    rawPlaces.sort((a, b) => a.straightLineDistanceKm - b.straightLineDistanceKm);
    let candidates;
    if (type === 'all') {
      const quotas = { hospital: 7, police: 7, fire_station: 5, department_office: 5 };
      const picked = [];
      const pickedIds = new Set();
      for (const cat of targetTypes) {
        const slice = rawPlaces.filter((p) => p.serviceType === cat).slice(0, quotas[cat] || 6);
        slice.forEach((item) => {
          picked.push(item);
          pickedIds.add(item.placeId);
        });
      }
      if (picked.length < 24) {
        for (const item of rawPlaces) {
          if (picked.length >= 24) break;
          if (!pickedIds.has(item.placeId)) {
            picked.push(item);
            pickedIds.add(item.placeId);
          }
        }
      }
      candidates = picked.sort((a, b) => a.straightLineDistanceKm - b.straightLineDistanceKm);
    } else {
      candidates = rawPlaces.slice(0, 24);
    }

    let osrmDurations = null;
    let osrmDistances = null;
    if (candidates.length > 0) {
      try {
        const profile = travelMode === 'WALK' ? 'foot' : travelMode === 'BICYCLE' ? 'bike' : 'driving';
        const coordsStr = [`${lng},${lat}`, ...candidates.map((c) => `${c.longitude},${c.latitude}`)].join(';');
        const destIndices = candidates.map((_, idx) => idx + 1).join(';');
        const tableRes = await fetch(
          `https://router.project-osrm.org/table/v1/${profile}/${coordsStr}?sources=0&destinations=${destIndices}&annotations=duration,distance`
        );
        if (tableRes.ok) {
          const tableData = await tableRes.json();
          osrmDurations = tableData.durations?.[0] || null;
          osrmDistances = tableData.distances?.[0] || null;
        }
      } catch {}
    }

    const routeCalculated = Boolean(osrmDistances && osrmDistances.some((d) => d != null));

    const services = candidates.map((p, idx) => {
      const roadMeters = osrmDistances?.[idx] != null ? Math.round(osrmDistances[idx]) : null;
      const durSec = osrmDurations?.[idx] != null ? Math.round(osrmDurations[idx]) : null;
      return {
        ...p,
        roadDistanceMeters: roadMeters,
        roadDistanceKm: roadMeters != null ? Number((roadMeters / 1000).toFixed(2)) : null,
        distanceText:
          roadMeters != null
            ? formatDistanceMeters(roadMeters)
            : `~${p.straightLineDistanceKm} km`,
        durationSeconds: durSec,
        durationText: durSec != null ? formatDurationSeconds(durSec) : null,
        distanceSource: roadMeters != null ? 'osrm-fallback' : 'haversine',
        travelMode,
        navigationUrl: buildGoogleMapsNavigationUrl(lat, lng, p.latitude, p.longitude, travelMode),
      };
    });

    services.sort((a, b) => {
      const aDist = a.roadDistanceMeters ?? a.straightLineDistanceKm * 1000;
      const bDist = b.roadDistanceMeters ?? b.straightLineDistanceKm * 1000;
      return aDist - bDist;
    });

    const payload = {
      services,
      counts: {
        hospital: services.filter((s) => s.serviceType === 'hospital').length,
        police: services.filter((s) => s.serviceType === 'police').length,
        fire_station: services.filter((s) => s.serviceType === 'fire_station').length,
        department_office: services.filter((s) => s.serviceType === 'department_office').length,
      },
      routeCalculated,
      travelMode,
      provider: 'openstreetmap-fallback',
      notice:
        'Using live OpenStreetMap Overpass & OSRM road routing. Add GOOGLE_MAPS_SERVER_API_KEY in server/.env for Google Places API (New) & Google Routes API.',
      cached: false,
    };

    placesCache.set(cacheKey, payload);
    return payload;
  }
}

export const googleMapsService = new GoogleMapsService();
