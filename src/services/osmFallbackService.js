const haversineKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
};

const formatMeters = (m) => {
  if (m == null || Number.isNaN(m)) return null;
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2)} km`;
};

const formatDuration = (sec) => {
  if (sec == null || Number.isNaN(sec)) return null;
  const mins = Math.max(1, Math.round(sec / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${h} hr ${rem} min` : `${h} hr`;
};

const navUrl = (oLat, oLng, dLat, dLng, travelMode = 'DRIVE') => {
  const mode = travelMode === 'WALK' ? 'walking' : travelMode === 'BICYCLE' ? 'bicycling' : 'driving';
  return `https://www.google.com/maps/dir/?api=1&origin=${oLat},${oLng}&destination=${dLat},${dLng}&travelmode=${mode}`;
};

export const rankAndColorRoutes = (rawRoutes = []) => {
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
    let color = '#4ADE80'; // Light Green
    let borderColor = '#15803D';

    if (capped.length === 2 && idx === 1) {
      rank = 'longest';
      label = 'Longest Way';
      color = '#FF1E1E'; // Bright Red
      borderColor = '#991B1B';
    } else if (capped.length >= 3) {
      if (idx === capped.length - 1) {
        rank = 'longest';
        label = 'Longest Way';
        color = '#FF1E1E'; // Bright Red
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

export const fetchAlternativeRoutesDirect = async ({
  originLat,
  originLng,
  destLat,
  destLng,
  travelMode = 'DRIVE',
}) => {
  const osrmProfile = travelMode === 'WALK' ? 'foot' : travelMode === 'BICYCLE' ? 'bike' : 'driving';
  const mapRoute = (r) => {
    const distanceMeters = Math.round(r.distance || 0);
    const durationSeconds = Math.round(r.duration || 0);
    return {
      distanceMeters,
      distanceKm: Number((distanceMeters / 1000).toFixed(2)),
      distanceText: formatMeters(distanceMeters),
      durationSeconds,
      durationText: formatDuration(durationSeconds),
      path: (r.geometry?.coordinates || []).map(([lng, lat]) => ({ lat, lng })),
      steps: (r.legs?.[0]?.steps || []).map((s) => ({
        instruction: s.name ? `Continue onto ${s.name}` : s.maneuver?.type || 'Proceed',
        distanceText: formatMeters(s.distance || 0),
        durationText: formatDuration(s.duration || 0),
      })),
    };
  };

  const mainRes = await fetch(
    `https://router.project-osrm.org/route/v1/${osrmProfile}/${originLng},${originLat};${destLng},${destLat}?overview=full&geometries=geojson&steps=true&alternatives=3`
  );
  if (!mainRes.ok) throw new Error('Routing engine unavailable.');
  const mainData = await mainRes.json();
  const candidates = (mainData.routes || []).map(mapRoute).filter((r) => r.path.length > 1);

  const dLat = destLat - originLat;
  const dLng = destLng - originLng;
  const span = Math.hypot(dLat, dLng);
  if (candidates.length > 0 && candidates.length < 3 && span > 0.002) {
    const perpLat = -dLng;
    const perpLng = dLat;
    const norm = Math.hypot(perpLat, perpLng) || 1;
    const midLat = (originLat + destLat) / 2;
    const midLng = (originLng + destLng) / 2;
    const offsets = [0.22, -0.35].map((f) => ({
      lat: midLat + (perpLat / norm) * span * f,
      lng: midLng + (perpLng / norm) * span * f,
    }));

    const detours = await Promise.all(
      offsets.map(async (wp) => {
        try {
          const res = await fetch(
            `https://router.project-osrm.org/route/v1/${osrmProfile}/${originLng},${originLat};${wp.lng.toFixed(
              5
            )},${wp.lat.toFixed(5)};${destLng},${destLat}?overview=full&geometries=geojson&steps=true`
          );
          if (!res.ok) return null;
          const json = await res.json();
          return json.routes?.[0] ? mapRoute(json.routes[0]) : null;
        } catch {
          return null;
        }
      })
    );
    detours.filter(Boolean).forEach((d) => candidates.push(d));
  }

  const ranked = rankAndColorRoutes(candidates);
  const primary = ranked[0];
  if (!primary) throw new Error('No road route found between these coordinates.');

  return {
    origin: { latitude: originLat, longitude: originLng },
    destination: { latitude: destLat, longitude: destLng },
    travelMode,
    distanceMeters: primary.distanceMeters,
    distanceKm: primary.distanceKm,
    distanceText: primary.distanceText,
    durationSeconds: primary.durationSeconds,
    durationText: primary.durationText,
    path: primary.path,
    steps: primary.steps,
    alternativeRoutes: ranked,
    navigationUrl: navUrl(originLat, originLng, destLat, destLng, travelMode),
    provider: 'osrm-direct',
  };
};

export const fetchNearbyServicesDirect = async ({
  lat,
  lng,
  type = 'all',
  radius = 5000,
  travelMode = 'DRIVE',
}) => {
  const allowedTypes = ['hospital', 'police', 'fire_station', 'department_office'];
  const targetTypes = type === 'all' ? allowedTypes : allowedTypes.includes(type) ? [type] : allowedTypes;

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
              headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
              body: `data=${encodeURIComponent(queryText)}`,
              signal: controller.signal,
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            if (!Array.isArray(json?.elements)) throw new Error('Invalid JSON');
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

  const classify = (tags = {}) => {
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

  const seen = new Set();
  const rawPlaces = [];

  for (const el of overpassElements) {
      const tags = el.tags || {};
      const pLat = el.lat ?? el.center?.lat;
      const pLng = el.lon ?? el.center?.lon;
      const serviceType = classify(tags);
      if (pLat == null || pLng == null || !serviceType || !targetTypes.includes(serviceType)) continue;
      const fallbackArea = tags['addr:suburb'] || tags['addr:neighbourhood'] || tags['addr:city'] || '';
      const name =
        tags.name ||
        tags['name:en'] ||
        tags.operator ||
        (fallbackArea ? `${fallbackArea} ${defaultLabel[serviceType]}` : defaultLabel[serviceType]);

      const key = `${name.toLowerCase()}:${serviceType}:${Number(pLat).toFixed(3)},${Number(pLng).toFixed(3)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const addrParts = [
        tags['addr:housenumber'],
        tags['addr:street'],
        tags['addr:suburb'] || tags['addr:neighbourhood'],
        tags['addr:city'],
      ].filter(Boolean);

      rawPlaces.push({
        placeId: `osm-${el.type}-${el.id}`,
        name,
        address: tags['addr:full'] || (addrParts.length > 0 ? addrParts.join(', ') : `Lat ${pLat.toFixed(4)}, Lng ${pLng.toFixed(4)}`),
        latitude: pLat,
        longitude: pLng,
        serviceType,
        phoneNumber: tags.phone || tags['contact:phone'] || tags['emergency:phone'] || null,
        openNow: null,
        straightLineDistanceKm: haversineKm(lat, lng, pLat, pLng),
      });
  }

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
        const perQueryResults = await Promise.all(
          queries.map(async (q) => {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 5000);
            try {
              const res = await fetch(
                `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
                  q
                )}&viewbox=${viewbox}&bounded=1&addressdetails=1&limit=12`,
                { signal: controller.signal }
              );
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
        return perQueryResults.flat();
      })
    );

    for (const { serviceType, item } of nomResults.flat()) {
      const pLat = Number(item.lat);
      const pLng = Number(item.lon);
      const name = item.name || item.display_name?.split(',')[0];
      if (!name || Number.isNaN(pLat) || Number.isNaN(pLng)) continue;
      const key = `${name.toLowerCase()}:${serviceType}:${pLat.toFixed(3)},${pLng.toFixed(3)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      rawPlaces.push({
        placeId: `osm-nom-${item.place_id}`,
        name,
        address: item.display_name || `Lat ${pLat.toFixed(4)}, Lng ${pLng.toFixed(4)}`,
        latitude: pLat,
        longitude: pLng,
        serviceType,
        phoneNumber: null,
        openNow: null,
        straightLineDistanceKm: haversineKm(lat, lng, pLat, pLng),
      });
    }
  }

  rawPlaces.sort((a, b) => a.straightLineDistanceKm - b.straightLineDistanceKm);
  let candidates;
  if (type === 'all') {
    const quotas = { hospital: 7, police: 7, fire_station: 5, department_office: 5 };
    const picked = [];
    const pickedIds = new Set();
    for (const cat of targetTypes) {
      rawPlaces
        .filter((p) => p.serviceType === cat)
        .slice(0, quotas[cat] || 6)
        .forEach((item) => {
          picked.push(item);
          pickedIds.add(item.placeId);
        });
    }
    for (const item of rawPlaces) {
      if (picked.length >= 24) break;
      if (!pickedIds.has(item.placeId)) {
        picked.push(item);
        pickedIds.add(item.placeId);
      }
    }
    candidates = picked.sort((a, b) => a.straightLineDistanceKm - b.straightLineDistanceKm);
  } else {
    candidates = rawPlaces.slice(0, 24);
  }

  let osrmDistances = null;
  let osrmDurations = null;
  if (candidates.length > 0) {
    try {
      const profile = travelMode === 'WALK' ? 'foot' : travelMode === 'BICYCLE' ? 'bike' : 'driving';
      const coords = [`${lng},${lat}`, ...candidates.map((c) => `${c.longitude},${c.latitude}`)].join(';');
      const destIndices = candidates.map((_, i) => i + 1).join(';');
      const tRes = await fetch(
        `https://router.project-osrm.org/table/v1/${profile}/${coords}?sources=0&destinations=${destIndices}&annotations=duration,distance`
      );
      if (tRes.ok) {
        const tJson = await tRes.json();
        osrmDistances = tJson.distances?.[0] || null;
        osrmDurations = tJson.durations?.[0] || null;
      }
    } catch {}
  }

  const routeCalculated = Boolean(osrmDistances && osrmDistances.some((d) => d != null));
  const services = candidates
    .map((p, idx) => {
      const roadMeters = osrmDistances?.[idx] != null ? Math.round(osrmDistances[idx]) : null;
      const durSec = osrmDurations?.[idx] != null ? Math.round(osrmDurations[idx]) : null;
      return {
        ...p,
        roadDistanceMeters: roadMeters,
        roadDistanceKm: roadMeters != null ? Number((roadMeters / 1000).toFixed(2)) : null,
        distanceText: roadMeters != null ? formatMeters(roadMeters) : `~${p.straightLineDistanceKm} km`,
        durationSeconds: durSec,
        durationText: durSec != null ? formatDuration(durSec) : null,
        navigationUrl: navUrl(lat, lng, p.latitude, p.longitude, travelMode),
      };
    })
    .sort((a, b) => (a.roadDistanceMeters ?? a.straightLineDistanceKm * 1000) - (b.roadDistanceMeters ?? b.straightLineDistanceKm * 1000));

  return {
    success: true,
    services,
    counts: {
      hospital: services.filter((s) => s.serviceType === 'hospital').length,
      police: services.filter((s) => s.serviceType === 'police').length,
      fire_station: services.filter((s) => s.serviceType === 'fire_station').length,
      department_office: services.filter((s) => s.serviceType === 'department_office').length,
    },
    routeCalculated,
    travelMode,
    provider: 'openstreetmap-direct',
    notice: 'Showing live nearby hospitals, police stations, fire stations & department offices near your location.',
  };
};
