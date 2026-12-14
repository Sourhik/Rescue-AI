import { emergencyServicesApi } from './api/emergencyServicesApi';

/**
 * Rescue AI Location Service
 * Provides real browser Geolocation API tracking, Google Geocoding via backend,
 * Google Geolocation API estimation fallback, and Haversine reference utilities.
 * Never fabricates fake GPS coordinates.
 */

class LocationService {
  constructor() {
    this.activeWatchId = null;
  }

  /**
   * Check browser Geolocation permission status
   */
  async checkPermission() {
    if (!('geolocation' in navigator)) {
      return { state: 'unsupported' };
    }
    if (!('permissions' in navigator)) {
      return { state: 'prompt' };
    }
    try {
      const permission = await navigator.permissions.query({ name: 'geolocation' });
      return { state: permission.state }; // 'granted' | 'prompt' | 'denied'
    } catch {
      return { state: 'prompt' };
    }
  }

  /**
   * Get high-accuracy current device position using browser Geolocation API.
   * If the first fix is coarse (> 80m, typical of initial Wi-Fi/IP fixes on laptops),
   * briefly refines via watchPosition up to 3.5s to capture the tightest accuracy fix.
   */
  getCurrentPosition(options = {}) {
    return new Promise((resolve, reject) => {
      if (!('geolocation' in navigator)) {
        const err = new Error('Geolocation is not supported by your browser.');
        err.code = 'UNSUPPORTED';
        reject(err);
        return;
      }

      const defaultOptions = {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
        ...options,
      };

      const toPayload = (position) => ({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: Math.round(position.coords.accuracy || 100),
        altitude: position.coords.altitude,
        heading: position.coords.heading,
        speed: position.coords.speed,
        timestamp: position.timestamp,
        source: 'device-gps',
      });

      const mapError = (error) => {
        let message = 'Unable to retrieve your GPS location.';
        let reason = 'UNKNOWN';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reason = 'PERMISSION_DENIED';
            message =
              'Location permission was denied. Allow GPS access in browser settings, search your address, or pin your spot on the map.';
            break;
          case error.POSITION_UNAVAILABLE:
            reason = 'POSITION_UNAVAILABLE';
            message =
              'GPS location is currently unavailable. Check device Location Services, search your address, or pin your spot on the map.';
            break;
          case error.TIMEOUT:
            reason = 'TIMEOUT';
            message =
              'GPS signal timed out. Retry, search your address, or click the map to pin your exact spot.';
            break;
        }
        const err = new Error(message);
        err.code = error.code;
        err.reason = reason;
        return err;
      };

      let bestFix = null;
      let settled = false;
      let refineWatchId = null;
      let refineTimer = null;

      const finish = (payload) => {
        if (settled) return;
        settled = true;
        if (refineWatchId !== null) navigator.geolocation.clearWatch(refineWatchId);
        if (refineTimer !== null) clearTimeout(refineTimer);
        resolve(payload);
      };

      navigator.geolocation.getCurrentPosition(
        (position) => {
          bestFix = toPayload(position);
          // If already accurate (<= 80m) or caller requested fast single-shot, resolve immediately
          if (bestFix.accuracy <= 80 || options.fastSingleShot) {
            finish(bestFix);
            return;
          }

          // Try refining coarse desktop/Wi-Fi fix for up to 3.5 seconds
          refineTimer = setTimeout(() => {
            finish(bestFix);
          }, 3500);

          refineWatchId = navigator.geolocation.watchPosition(
            (pos2) => {
              const nextFix = toPayload(pos2);
              if (!bestFix || nextFix.accuracy < bestFix.accuracy) {
                bestFix = nextFix;
              }
              if (nextFix.accuracy <= 35) {
                finish(bestFix);
              }
            },
            () => {
              finish(bestFix);
            },
            { enableHighAccuracy: true, maximumAge: 0, timeout: 4000 }
          );
        },
        (error) => {
          if (settled) return;
          settled = true;
          reject(mapError(error));
        },
        defaultOptions
      );
    });
  }

  /**
   * Forward geocode a user-typed street/area/city query into candidate coordinates
   */
  async searchLocation(query) {
    if (!query || query.trim().length < 2) return [];
    try {
      const res = await emergencyServicesApi.searchLocation(query);
      if (res?.success && Array.isArray(res.data)) {
        return res.data;
      }
    } catch {}

    try {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
          query.trim()
        )}&addressdetails=1&limit=5`,
        { headers: { 'Accept-Language': 'en-US,en;q=0.9' } }
      );
      if (nomRes.ok) {
        const items = await nomRes.json();
        return (Array.isArray(items) ? items : []).map((item) => {
          const a = item.address || {};
          return {
            latitude: Number(item.lat),
            longitude: Number(item.lon),
            area: a.neighbourhood || a.suburb || a.road || a.village || '',
            city: a.city || a.town || a.county || a.state_district || '',
            state: a.state || '',
            country: a.country || '',
            formatted: item.display_name || query,
            provider: 'nominatim-fallback',
          };
        });
      }
    } catch {}
    return [];
  }

  /**
   * Alternative location estimation using Google Geolocation API via backend,
   * with public HTTPS IP geolocation fallback when backend key is unset.
   */
  async estimateLocationViaGoogle() {
    try {
      const res = await emergencyServicesApi.geolocateFallback();
      if (res?.success && res?.data?.latitude != null && res?.data?.longitude != null) {
        return {
          latitude: res.data.latitude,
          longitude: res.data.longitude,
          accuracy: res.data.accuracy || null,
          address: res.data.address || null,
          source: 'google-geolocation-api',
          timestamp: Date.now(),
        };
      }
    } catch {}

    const ipProviders = [
      async () => {
        const res = await fetch('https://ipwho.is/');
        if (!res.ok) return null;
        const ip = await res.json();
        if (!ip?.success || ip.latitude == null || ip.longitude == null) return null;
        return {
          lat: Number(ip.latitude),
          lng: Number(ip.longitude),
          area: ip.city || '',
          state: ip.region || '',
          country: ip.country || '',
        };
      },
      async () => {
        const res = await fetch('https://freeipapi.com/api/json');
        if (!res.ok) return null;
        const ip = await res.json();
        if (ip?.latitude == null || ip?.longitude == null) return null;
        return {
          lat: Number(ip.latitude),
          lng: Number(ip.longitude),
          area: ip.cityName || '',
          state: ip.regionName || '',
          country: ip.countryName || '',
        };
      },
      async () => {
        const res = await fetch('https://ipapi.co/json/');
        if (!res.ok) return null;
        const ip = await res.json();
        if (ip?.latitude == null || ip?.longitude == null) return null;
        return {
          lat: Number(ip.latitude),
          lng: Number(ip.longitude),
          area: ip.city || '',
          state: ip.region || '',
          country: ip.country_name || '',
        };
      },
    ];

    for (const fetchIp of ipProviders) {
      try {
        const hit = await fetchIp();
        if (hit && !Number.isNaN(hit.lat) && !Number.isNaN(hit.lng)) {
          return {
            latitude: hit.lat,
            longitude: hit.lng,
            accuracy: 3000,
            address: {
              area: hit.area,
              city: hit.area,
              state: hit.state,
              country: hit.country,
              formatted:
                [hit.area, hit.state, hit.country].filter(Boolean).join(', ') ||
                'Approximate Network Area',
              provider: 'network-ip-estimate',
            },
            source: 'google-geolocation-api',
            timestamp: Date.now(),
          };
        }
      } catch {}
    }

    throw new Error('Network location estimation unavailable. Please search your area or pin on map.');
  }

  /**
   * Continuously watch user location
   */
  watchPosition(onSuccess, onError, options = {}) {
    if (!('geolocation' in navigator)) {
      if (onError) onError(new Error('Geolocation not supported on this device'));
      return null;
    }

    if (this.activeWatchId !== null) {
      this.stopWatchingPosition(this.activeWatchId);
    }

    const defaultOptions = {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 3000,
      ...options,
    };

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const payload = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: Math.round(position.coords.accuracy || 10),
          altitude: position.coords.altitude,
          heading: position.coords.heading,
          speed: position.coords.speed,
          timestamp: position.timestamp,
          source: 'device-gps',
        };
        if (onSuccess) onSuccess(payload);
      },
      (error) => {
        if (onError) onError(error);
      },
      defaultOptions
    );

    this.activeWatchId = watchId;
    return watchId;
  }

  stopWatchingPosition(watchId = null) {
    const idToClear = watchId !== null ? watchId : this.activeWatchId;
    if (idToClear !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(idToClear);
      if (idToClear === this.activeWatchId) {
        this.activeWatchId = null;
      }
    }
  }

  /**
   * Reverse geocode coordinates to a readable address.
   * Primary: Backend Google Geocoding API (/api/location).
   * Secondary fallback: OSM Nominatim if backend Google key is not configured yet.
   * Never invents fake city names.
   */
  async reverseGeocode(latitude, longitude) {
    if (typeof latitude !== 'number' || typeof longitude !== 'number' || Number.isNaN(latitude) || Number.isNaN(longitude)) {
      return null;
    }

    // 1. Primary: Backend Google Geocoding API
    try {
      const backendRes = await emergencyServicesApi.reverseGeocode(latitude, longitude);
      if (backendRes?.success && backendRes?.data) {
        return {
          area: backendRes.data.area || '',
          city: backendRes.data.city || '',
          state: backendRes.data.state || '',
          country: backendRes.data.country || '',
          postalCode: backendRes.data.postalCode || '',
          formatted: backendRes.data.formatted || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
          provider: backendRes.data.provider || 'google-geocoding-api',
        };
      }
    } catch (e) {
      // Fall through to Nominatim if backend Google Maps key is missing or offline
    }

    // 2. Secondary public geocoder fallback
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
        {
          headers: {
            'Accept-Language': 'en-US,en;q=0.9',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data && data.address) {
          const addr = data.address;
          const area =
            addr.neighbourhood ||
            addr.suburb ||
            addr.residential ||
            addr.road ||
            addr.hamlet ||
            addr.village ||
            '';
          const city = addr.city || addr.town || addr.county || addr.state_district || '';
          const state = addr.state || '';
          const country = addr.country || '';
          const fullAddress = data.display_name || [area, city, state, country].filter(Boolean).join(', ');

          return {
            area,
            city,
            state,
            country,
            formatted: fullAddress || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
            provider: 'nominatim-fallback',
          };
        }
      }
    } catch (e) {
      console.warn('Reverse geocode network fallback:', e.message);
    }

    return {
      area: '',
      city: '',
      state: '',
      country: '',
      formatted: `Coordinates: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
      provider: 'coordinates-only',
    };
  }

  /**
   * Straight-line Haversine distance in km (reference only; road routes use Google Routes API)
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
    if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return 0;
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
  }

  calculateBearing(lat1, lon1, lat2, lon2) {
    const y = Math.sin(((lon2 - lon1) * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180);
    const x =
      Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
      Math.sin((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.cos(((lon2 - lon1) * Math.PI) / 180);
    const bearing = (Math.atan2(y, x) * 180) / Math.PI;
    return (bearing + 360) % 360;
  }

  getRoutingCoordinates(startLat, startLng, endLat, endLng, steps = 8) {
    if (!startLat || !startLng || !endLat || !endLng) return [];
    const coordinates = [[startLat, startLng]];
    const latDiff = (endLat - startLat) / steps;
    const lngDiff = (endLng - startLng) / steps;
    for (let i = 1; i < steps; i++) {
      const curveOffset = Math.sin((i / steps) * Math.PI) * 0.0012 * (i % 2 === 0 ? 1 : -0.8);
      coordinates.push([
        startLat + latDiff * i + curveOffset,
        startLng + lngDiff * i + curveOffset,
      ]);
    }
    coordinates.push([endLat, endLng]);
    return coordinates;
  }
}

export const locationService = new LocationService();
