import { useState, useEffect, useCallback, useRef } from 'react';
import { locationService } from '../services/locationService';

/**
 * Shared location store so manually corrected/pinned or freshly detected GPS
 * stays synchronized across Home, SOS, Map, and Emergency Request Form.
 */
const SAVED_AREA_KEY = 'rescue_ai_saved_area_v1';

const loadSavedArea = () => {
  try {
    const raw = localStorage.getItem(SAVED_AREA_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.latitude === 'number' &&
      typeof parsed?.longitude === 'number' &&
      ['manual', 'search'].includes(parsed?.source)
    ) {
      return parsed;
    }
  } catch { }
  return null;
};

const savePinnedArea = (data) => {
  try {
    localStorage.setItem(SAVED_AREA_KEY, JSON.stringify(data));
  } catch { }
};

let sharedState = {
  latitude: null,
  longitude: null,
  accuracy: null,
  address: null,
  source: null, // 'device-gps' | 'google-geolocation-api' | 'manual' | 'search'
  permissionState: 'prompt',
  loading: false,
  error: null,
  errorCode: null,
};

const subscribers = new Set();

const updateSharedState = (patch) => {
  sharedState = { ...sharedState, ...patch };
  subscribers.forEach((fn) => fn(sharedState));
};

export const useGeolocation = (autoFetch = false) => {
  const [state, setState] = useState(sharedState);
  const [isWatching, setIsWatching] = useState(false);
  const watchIdRef = useRef(null);

  useEffect(() => {
    subscribers.add(setState);
    setState(sharedState);
    return () => {
      subscribers.delete(setState);
    };
  }, []);

  const refreshPermission = useCallback(async () => {
    const res = await locationService.checkPermission();
    updateSharedState({ permissionState: res.state });
    return res.state;
  }, []);

  /**
   * Fetch fresh current GPS location with reverse geocoding
   */
  const getCurrentLocation = useCallback(async () => {
    updateSharedState({ loading: true, error: null, errorCode: null });

    try {
      await refreshPermission();
      const pos = await locationService.getCurrentPosition();
      updateSharedState({
        latitude: pos.latitude,
        longitude: pos.longitude,
        accuracy: pos.accuracy,
        source: pos.source || 'device-gps',
        permissionState: 'granted',
      });

      const addr = await locationService.reverseGeocode(pos.latitude, pos.longitude);
      updateSharedState({ address: addr, loading: false });
      return { ...pos, address: addr };
    } catch (err) {
      console.warn('Geolocation error:', err.message);
      const denied = err.reason === 'PERMISSION_DENIED';

      // If browser GPS is blocked/unavailable and we have no location yet, restore saved user pin or auto-estimate network area
      if (sharedState.latitude == null) {
        const saved = loadSavedArea();
        if (saved) {
          updateSharedState({
            latitude: saved.latitude,
            longitude: saved.longitude,
            accuracy: saved.accuracy || 15,
            address: saved.address || null,
            source: saved.source,
            permissionState: denied ? 'denied' : sharedState.permissionState,
            error: denied
              ? 'Browser GPS blocked — using your saved area. Click Search Area to update.'
              : null,
            errorCode: err.reason || err.code || null,
            loading: false,
          });
          return saved;
        }

        try {
          const est = await locationService.estimateLocationViaGoogle();
          const addr = est.address || (await locationService.reverseGeocode(est.latitude, est.longitude));
          updateSharedState({
            latitude: est.latitude,
            longitude: est.longitude,
            accuracy: est.accuracy,
            address: addr,
            source: 'google-geolocation-api',
            permissionState: denied ? 'denied' : sharedState.permissionState,
            error: denied
              ? 'Browser GPS permission denied — showing approximate network area. Search your exact street below or allow GPS.'
              : null,
            errorCode: err.reason || err.code || null,
            loading: false,
          });
          return { ...est, address: addr };
        } catch { }
      }

      updateSharedState({
        error: err.message || 'Location could not be determined.',
        errorCode: err.reason || err.code || 'LOCATION_ERROR',
        permissionState: denied ? 'denied' : sharedState.permissionState,
        loading: false,
      });
      return null;
    }
  }, [refreshPermission]);

  /**
   * Alternative location-estimation via Google Geolocation API (when GPS unavailable)
   */
  const estimateLocationFallback = useCallback(async () => {
    updateSharedState({ loading: true, error: null, errorCode: null });

    try {
      const est = await locationService.estimateLocationViaGoogle();
      updateSharedState({
        latitude: est.latitude,
        longitude: est.longitude,
        accuracy: est.accuracy,
        source: 'google-geolocation-api',
      });
      const addr = est.address || (await locationService.reverseGeocode(est.latitude, est.longitude));
      updateSharedState({ address: addr, loading: false });
      return { ...est, address: addr };
    } catch (err) {
      updateSharedState({
        error: err.message || 'Network location estimation unavailable.',
        errorCode: 'GEOLOCATION_API_ERROR',
        loading: false,
      });
      return null;
    }
  }, []);

  /**
   * Manually set or drag location coordinates on the map
   */
  const setManualLocation = useCallback(async (lat, lng, manualAddress = null, customSource = 'manual') => {
    updateSharedState({
      latitude: lat,
      longitude: lng,
      accuracy: 10,
      source: customSource,
      error: null,
      errorCode: null,
      ...(manualAddress ? { address: manualAddress } : {}),
    });

    const resolvedAddr = manualAddress || (await locationService.reverseGeocode(lat, lng));
    if (!manualAddress) {
      updateSharedState({ address: resolvedAddr });
    }
    savePinnedArea({
      latitude: lat,
      longitude: lng,
      accuracy: 10,
      source: customSource,
      address: resolvedAddr,
    });
  }, []);

  /**
   * Search address/area and return candidate coordinates
   */
  const searchAddress = useCallback(async (query) => {
    return locationService.searchLocation(query);
  }, []);

  /**
   * Start live GPS watching
   */
  const startWatching = useCallback(() => {
    if (watchIdRef.current !== null) return;

    setIsWatching(true);
    watchIdRef.current = locationService.watchPosition(
      async (pos) => {
        updateSharedState({
          latitude: pos.latitude,
          longitude: pos.longitude,
          accuracy: pos.accuracy,
          source: 'device-gps',
          error: null,
          errorCode: null,
        });
      },
      (err) => {
        console.warn('Watch position error:', err.message);
        updateSharedState({ error: err.message });
      }
    );
  }, []);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null) {
      locationService.stopWatchingPosition(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsWatching(false);
  }, []);

  useEffect(() => {
    refreshPermission();
    // Auto-fetch only if no location has been locked/pinned yet in this session
    if (autoFetch && sharedState.latitude == null && !sharedState.loading) {
      getCurrentLocation();
    }
    return () => {
      stopWatching();
    };
  }, [autoFetch, getCurrentLocation, stopWatching, refreshPermission]);

  return {
    latitude: state.latitude,
    longitude: state.longitude,
    accuracy: state.accuracy,
    address: state.address,
    source: state.source,
    permissionState: state.permissionState,
    loading: state.loading,
    error: state.error,
    errorCode: state.errorCode,
    isWatching,
    getCurrentLocation,
    estimateLocationFallback,
    setManualLocation,
    searchAddress,
    startWatching,
    stopWatching,
  };
};
