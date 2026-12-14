import { apiClient } from './apiClient';
import {
  fetchNearbyServicesDirect,
  fetchAlternativeRoutesDirect,
} from '../osmFallbackService';

/**
 * Frontend API client for Nearby Emergency Services, Routes, Distance,
 * Location Geocoding, Departments, Emergency Numbers, and User Session.
 */
export const emergencyServicesApi = {
  /**
   * Reverse geocode GPS coordinates using backend Google Geocoding API
   */
  async reverseGeocode(lat, lng) {
    const params = new URLSearchParams({ lat: String(lat), lng: String(lng) });
    return apiClient.get(`/api/location?${params.toString()}`);
  },

  /**
   * Forward geocode a place/street/area query to coordinates
   */
  async searchLocation(query) {
    const params = new URLSearchParams({ q: String(query) });
    return apiClient.get(`/api/location/search?${params.toString()}`);
  },

  /**
   * Estimate location using Google Geolocation API (fallback when browser GPS unavailable)
   */
  async geolocateFallback() {
    return apiClient.post('/api/location/geolocate', { considerIp: true });
  },

  /**
   * Save user's live GPS location in MongoDB
   */
  async saveUserLocation(payload) {
    return apiClient.post('/api/location/user', payload);
  },

  /**
   * Find nearby hospitals, police stations, fire stations, and department offices
   */
  async getNearbyServices({ lat, lng, type = 'all', radius = 5000, travelMode = 'DRIVE' }) {
    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
      type,
      radius: String(radius),
      travelMode,
    });
    try {
      const res = await apiClient.get(`/api/emergency-services/nearby?${params.toString()}`, { timeout: 25000 });
      // If an older server process is running without department_office support or returned empty across all categories, enrich via direct Overpass lookup
      const hasDeptCounts = res?.counts && typeof res.counts.department_office === 'number';
      if (res?.success && (type !== 'all' ? (res.services?.length || 0) > 0 : hasDeptCounts && (res.services?.length || 0) > 0)) {
        return res;
      }
      const direct = await fetchNearbyServicesDirect({ lat, lng, type, radius, travelMode });
      return direct.services.length >= (res?.services?.length || 0) ? direct : res;
    } catch {
      return fetchNearbyServicesDirect({ lat, lng, type, radius, travelMode });
    }
  },

  /**
   * Calculate ranked road routes (Shortest = Light Green, Middle = Yellow, Longest = Bright Red)
   */
  async getRoute({ originLat, originLng, destLat, destLng, travelMode = 'DRIVE' }) {
    const params = new URLSearchParams({
      originLat: String(originLat),
      originLng: String(originLng),
      destLat: String(destLat),
      destLng: String(destLng),
      travelMode,
    });
    try {
      const res = await apiClient.get(`/api/emergency-services/route?${params.toString()}`, { timeout: 15000 });
      if (res?.success && Array.isArray(res.data?.alternativeRoutes) && res.data.alternativeRoutes.length > 0) {
        return res;
      }
      const directData = await fetchAlternativeRoutesDirect({ originLat, originLng, destLat, destLng, travelMode });
      return { success: true, data: directData };
    } catch {
      const directData = await fetchAlternativeRoutesDirect({ originLat, originLng, destLat, destLng, travelMode });
      return { success: true, data: directData };
    }
  },

  /**
   * Calculate road distance and ETA between origin and destination
   */
  async getDistance({ originLat, originLng, destLat, destLng, travelMode = 'DRIVE' }) {
    const params = new URLSearchParams({
      originLat: String(originLat),
      originLng: String(originLng),
      destLat: String(destLat),
      destLng: String(destLng),
      travelMode,
    });
    return apiClient.get(`/api/emergency-services/distance?${params.toString()}`);
  },

  /**
   * Fetch departments from backend MongoDB
   */
  async getDepartments() {
    return apiClient.get('/api/departments');
  },

  /**
   * Fetch official emergency numbers dataset
   */
  async getEmergencyNumbers(filters = {}) {
    const params = new URLSearchParams();
    if (filters.country) params.append('country', filters.country);
    if (filters.department) params.append('department', filters.department);
    const q = params.toString();
    return apiClient.get(`/api/emergency-numbers${q ? `?${q}` : ''}`);
  },

  /**
   * Login / Register citizen profile in MongoDB
   */
  async saveUserSession(userPayload) {
    return apiClient.post('/api/users/session', userPayload);
  },

  /**
   * Fetch citizen profile & medical details from MongoDB
   */
  async getUserProfile(identifier) {
    return apiClient.get(`/api/users/${encodeURIComponent(identifier)}`);
  },

  /**
   * Emergency Contacts CRUD synced with backend User document
   */
  async getContacts(identifier) {
    return apiClient.get(`/api/users/${encodeURIComponent(identifier)}/contacts`);
  },

  async addContact(identifier, contact) {
    return apiClient.post(`/api/users/${encodeURIComponent(identifier)}/contacts`, contact);
  },

  async updateContact(identifier, contactId, updates) {
    return apiClient.patch(
      `/api/users/${encodeURIComponent(identifier)}/contacts/${encodeURIComponent(contactId)}`,
      updates
    );
  },

  async deleteContact(identifier, contactId) {
    return apiClient.delete(
      `/api/users/${encodeURIComponent(identifier)}/contacts/${encodeURIComponent(contactId)}`
    );
  },
};
