# Sourhik's Contribution & Final Testing Report — Rescue AI

**Student / Developer:** Sourhik  
**Project:** Rescue AI — *One Touch. 13 Departments. Faster Help.* (5th Semester Project)  
**Assigned Modules:** Google Maps Platform + GPS Integration, Nearest Emergency Services, Route & Distance Calculation, Node.js/Express/MongoDB Atlas Backend, and Final Integration & Testing.

---

## 1. Summary of Implemented Contributions

### A. Real-Time GPS & Geolocation Integration
- Upgraded [locationService.js](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/src/services/locationService.js) and [useGeolocation.js](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/src/hooks/useGeolocation.js) to request browser GPS permissions cleanly, track permission state (`granted` / `prompt` / `denied` / `unsupported`), support live GPS watching, and handle permission-denied / GPS-disabled / timeout errors without faking coordinates.
- Removed hardcoded fallback coordinates (`22.5804, 88.3582`) from [EmergencyWizard.jsx](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/src/components/EmergencyWizard.jsx), [QuickSOSModal.jsx](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/src/components/QuickSOSModal.jsx), [SOSConfirmation.jsx](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/src/pages/SOSConfirmation.jsx), and [emergencyService.js](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/src/services/emergencyService.js).
- Added reverse geocoding through backend Google Geocoding API (`GET /api/location`) and explicit network-based location estimation fallback (`POST /api/location/geolocate`) via Google Geolocation API.

### B. Interactive Google Maps & Nearby Emergency Services Locator
- Built [mapsLoader.js](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/src/services/mapsLoader.js) and [GoogleMapView.jsx](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/src/components/map/GoogleMapView.jsx) integrated seamlessly into [MapView.jsx](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/src/components/map/MapView.jsx).
- Displays distinct markers for **Hospitals**, **Police Stations**, **Fire Stations**, **User GPS Location**, **Department Stations**, **Emergency Incidents**, and **Response Teams**, with clickable InfoWindows, zoom controls, and a "My Location" recenter button.
- Created the dedicated [NearbyServices.jsx](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/src/pages/NearbyServices.jsx) page (`/nearby-services`) linked from the navbar, landing page, and live tracking page.
- Integrated **Google Places API (New)** (`places:searchNearby`) and **Google Routes API** (`computeRouteMatrix` + `computeRoutes`) via [googleMapsService.js](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/server/src/services/googleMapsService.js) to search hospitals, police stations, and fire stations, sort them by actual road distance/ETA, draw the road polyline on the map, and launch **Open in Google Maps** navigation.

### C. Node.js, Express.js & MongoDB Atlas Backend
- Created the complete backend under `server/`:
  - **Models:** [User.js](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/server/src/models/User.js), [EmergencyNumber.js](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/server/src/models/EmergencyNumber.js), [Department.js](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/server/src/models/Department.js), [EmergencyReport.js](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/server/src/models/EmergencyReport.js).
  - **Routes:** `GET /api/location`, `POST /api/location/geolocate`, `POST /api/location/user`, `GET /api/emergency-services/nearby`, `GET /api/emergency-services/route`, `GET|POST /api/emergency-services/distance`, `POST|GET /api/emergency-reports` (+ `/sos` alias), `GET|PATCH|DELETE /api/emergency-reports/:id`, `POST /api/emergency-reports/:id/attachments`, `GET /api/departments`, `GET /api/emergency-numbers`, `POST /api/users/session`.
  - **Security & Performance:** Private `GOOGLE_MAPS_SERVER_API_KEY` stays strictly on the backend, coordinate & parameter validation in [validate.js](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/server/src/middleware/validate.js), Helmet headers, Express Rate Limiting, TTL response caching for Places/Routes, and `.env.example` templates (`/.env.example` and `/server/.env.example`).
  - **Real-Time Integration:** Socket.IO server broadcasts `sos_created`, `new_sos`, `sos_status_changed`, `sos_updated`, and `sos_cancelled` events, synchronized with frontend [Profile.jsx](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/src/pages/Profile.jsx), [sosApi.js](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/src/services/api/sosApi.js), and [backendAdapter.js](file:///c:/Users/user/OneDrive/Desktop/5th%20sem%20project/src/services/api/backendAdapter.js).

---

## 2. Testing & Verification Report

### Automated Tests Executed
1. **Backend Integration & Unit Test Suite (`npm --prefix server test`):**
   - **Result:** **4 / 4 tests passed** (`0 failed`).
   - Verified:
     - Coordinate range validation (`[-90,90]`, `[-180,180]`, rejecting `0,0` and out-of-range inputs), radius clamping, travel mode normalization.
     - Google Encoded Polyline decoding & Haversine distance utility.
     - Express REST endpoints: `GET /api/health` (200), `GET /api/departments` (200, 13 departments), `GET /api/departments/fire` (200), `GET /api/departments/nonexistent` (404), `GET /api/emergency-numbers?country=India` (200), validation rejections (400), and honest `503 GOOGLE_MAPS_API_KEY_MISSING` error when server key is unset (no fake facilities).
     - Mocked `places:searchNearby` + `computeRouteMatrix` + `computeRoutes` integration confirming results sort nearest-first by road distance and decode route polylines accurately.
2. **Frontend Production Build (`npm run build`):**
   - Verified Vite + Tailwind CSS + React 19 bundle compilation cleanly after all edits.

### Features Requiring User Credentials for Live Cloud Execution
The code and integrations are complete, and the following require populating `.env` and `server/.env` with your project credentials:
- `MONGODB_URI` in `server/.env` -> Required for live MongoDB Atlas read/write persistence (`users`, `emergency_reports`, `departments`, `emergency_numbers`).
- `GOOGLE_MAPS_SERVER_API_KEY` in `server/.env` -> Required for live Google Places API (New), Google Routes API, Google Geocoding API, and Google Geolocation API responses (with Google Cloud Billing enabled).
- `VITE_GOOGLE_MAPS_JS_KEY` in `.env` -> Required for rendering live Google Maps JS tiles in `GoogleMapView.jsx` (when omitted, the app safely falls back to Leaflet/OpenStreetMap tiles and notifies the user).
