/**
 * Dynamic Google Maps JavaScript API Loader
 * Uses VITE_GOOGLE_MAPS_JS_KEY (browser referrer-restricted key ONLY).
 * Never stores or accesses private server API keys.
 */

let loadPromise = null;

export const getGoogleMapsJsKey = () => {
  const key = import.meta.env.VITE_GOOGLE_MAPS_JS_KEY || '';
  if (!key || key.includes('your_referrer_restricted') || key.includes('your_google_maps')) {
    return '';
  }
  return key.trim();
};

export const isGoogleMapsJsConfigured = () => Boolean(getGoogleMapsJsKey());

export const loadGoogleMapsApi = () => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Maps can only be loaded in a browser environment.'));
  }

  if (window.google && window.google.maps) {
    return Promise.resolve(window.google.maps);
  }

  const apiKey = getGoogleMapsJsKey();
  if (!apiKey) {
    return Promise.reject(
      new Error('VITE_GOOGLE_MAPS_JS_KEY is not configured in .env. Referrer-restricted Maps JS API key is required.')
    );
  }

  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector('script[data-rescue-google-maps="true"]');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.google.maps));
      existingScript.addEventListener('error', () =>
        reject(new Error('Failed to load Google Maps JavaScript API script.'))
      );
      return;
    }

    const callbackName = '__rescueAiInitGoogleMaps';
    window[callbackName] = () => {
      delete window[callbackName];
      if (window.google && window.google.maps) {
        resolve(window.google.maps);
      } else {
        reject(new Error('Google Maps loaded without window.google.maps object.'));
      }
    };

    window.gm_authFailure = () => {
      loadPromise = null;
      reject(new Error('Google Maps authentication failed. Verify VITE_GOOGLE_MAPS_JS_KEY and billing in Google Cloud Console.'));
    };

    const script = document.createElement('script');
    script.dataset.rescueGoogleMaps = 'true';
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&libraries=geometry&callback=${callbackName}`;

    script.onerror = () => {
      loadPromise = null;
      reject(new Error('Network error loading Google Maps JavaScript API.'));
    };

    document.head.appendChild(script);
  });

  return loadPromise;
};
