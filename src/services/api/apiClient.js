import { API_CONFIG } from './config';

/**
 * Custom API Error class with HTTP status code and details
 */
export class ApiError extends Error {
  constructor(message, status = 500, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

/**
 * Core API Client for Rescue AI
 */
class ApiClient {
  constructor(baseUrl = API_CONFIG.BASE_URL) {
    this.baseUrl = baseUrl;
  }

  setBaseUrl(url) {
    this.baseUrl = url;
  }

  getBaseUrl() {
    return this.baseUrl;
  }

  /**
   * Generic request handler with timeout and error mapping
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const timeout = options.timeout || API_CONFIG.REQUEST_TIMEOUT;

    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);

    const token = typeof window !== 'undefined' ? localStorage.getItem('rescue_ai_token') : null;

    const headers = {
      'Accept': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...options.headers,
    };

    // Only set Content-Type if body is not FormData
    if (options.body && !(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    const config = {
      ...options,
      headers,
      signal: controller.signal,
    };

    if (options.body && !(options.body instanceof FormData) && typeof options.body === 'object') {
      config.body = JSON.stringify(options.body);
    }

    try {
      const response = await fetch(url, config);
      clearTimeout(id);

      // Try to parse JSON response
      let data = null;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        data = { message: text };
      }

      if (!response.ok) {
        let errorMessage = 'Request failed';
        if (data && (data.message || data.error)) {
          errorMessage = data.message || data.error;
        } else {
          switch (response.status) {
            case 400:
              errorMessage = 'Bad Request: Invalid data provided to emergency backend';
              break;
            case 401:
              errorMessage = 'Unauthorized: Authentication required';
              break;
            case 403:
              errorMessage = 'Forbidden: You do not have permission for this emergency operation';
              break;
            case 404:
              errorMessage = 'Resource not found on emergency backend';
              break;
            case 409:
              errorMessage = 'Conflict: Emergency record is in an incompatible state';
              break;
            case 500:
              errorMessage = 'Emergency backend encountered an internal server error';
              break;
            default:
              errorMessage = `Server responded with status code ${response.status}`;
          }
        }

        throw new ApiError(errorMessage, response.status, data);
      }

      return data;
    } catch (err) {
      clearTimeout(id);

      if (err.name === 'AbortError') {
        throw new ApiError('Request timed out after ' + timeout / 1000 + 's. Backend may be offline or slow.', 408);
      }

      if (err instanceof ApiError) {
        throw err;
      }

      // Network connection error
      throw new ApiError(
        'Network error: Unable to connect to Rescue AI backend at ' + this.baseUrl + '. Check server connection.',
        0,
        { originalError: err.message }
      );
    }
  }

  get(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'GET' });
  }

  post(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'POST', body });
  }

  patch(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'PATCH', body });
  }

  delete(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();
