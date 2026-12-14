# Rescue AI — Project Documentation & Presentation Guide

**Tagline:** *One Touch. 13 Departments. Faster Help. Safer Tomorrow.*

---

## 1. Project Explanation

**Rescue AI** is an intelligent, real-time emergency response and multi-department coordination platform built for rapid citizen assistance. In critical emergencies (accidents, fires, medical cardiac events, crimes, gas leaks, natural disasters), citizens often struggle to recall multiple helpline numbers or explain their exact location under panic.

Rescue AI solves this by providing:
1. **One-Touch SOS & Guided Emergency Dispatch:** Automatically captures real device GPS coordinates, converts them to a readable street address, and dispatches alerts simultaneously to primary and supporting emergency departments.
2. **13 Synchronized Emergency Departments:** Unifies Police, Fire Service, Ambulance, Hospital/Medical, Disaster Management, Electricity, Gas Leakage, Traffic Emergency, Women Help, Child Help, Senior Citizen Help, Animal Rescue, and Volunteer Rescue Team.
3. **Google Maps Platform & Real-Time Locator:** Finds nearest hospitals, police stations, and fire stations around the user's live GPS location using **Google Places API (New)**, calculates real road distance and travel ETA via **Google Routes API**, and provides turn-by-turn **Open in Google Maps** navigation.
4. **Live Command Console & Socket.IO Updates:** Department portals receive instant real-time SOS alerts, inspect caller GPS locations on the operations map, assign teams, and update live response timelines (`SOS_RECEIVED` -> `ACCEPTED` -> `DISPATCHED` -> `RESOLVED`).

---

## 2. System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Frontend (React 19 + Vite + Tailwind CSS)"]
        UI["Citizen App & 13-Dept Portal"]
        GPS["Browser Geolocation API\n(useGeolocation Hook)"]
        GMapsJS["Google Maps JS API\n(GoogleMapView + Fallback)"]
        SocketClient["Socket.IO Client"]
    end

    subgraph Backend["Backend Server (Node.js + Express.js)"]
        API["REST API Router\n(/api/location, /api/emergency-services,\n/api/emergency-reports, /api/departments, /api/users)"]
        Validator["Coordinate & Payload Validator\n+ Rate Limiter + Helmet"]
        Cache["TTL In-Memory Cache\n(Places & Routes Quota Guard)"]
        SocketSrv["Socket.IO Server\n(Real-Time Broadcasts)"]
        Multer["Multer Media Upload\n(/uploads)"]
    end

    subgraph External["Google Maps Platform (Server Key Protected)"]
        Places["Google Places API (New)\nplaces:searchNearby"]
        Routes["Google Routes API\ncomputeRoutes & computeRouteMatrix"]
        Geocode["Google Geocoding API\n& Geolocation API"]
    end

    subgraph DB["MongoDB Atlas (Mongoose ODM)"]
        UsersCol[("users")]
        ReportsCol[("emergency_reports")]
        DeptsCol[("departments")]
        NumbersCol[("emergency_numbers")]
    end

    UI --> GPS
    UI --> GMapsJS
    UI --> API
    SocketClient <--> SocketSrv
    API --> Validator
    Validator --> Cache
    Cache --> Places
    Cache --> Routes
    Cache --> Geocode
    API --> Multer
    API <--> UsersCol
    API <--> ReportsCol
    API <--> DeptsCol
    API <--> NumbersCol
    API --> SocketSrv
```

---

## 3. MongoDB Database ER Diagram

```mermaid
erDiagram
    USERS {
        ObjectId _id PK
        String fullName
        String phoneNumber
        String email
        String country
        String state
        String city
        String areaLocality
        Number gpsLatitude
        Number gpsLongitude
        Number locationAccuracy
        String formattedAddress
        String bloodGroup
        String emergencyContact
        Date lastLocationUpdatedAt
        Date createdAt
    }

    DEPARTMENTS {
        ObjectId _id PK
        String departmentId UK
        String departmentName
        String departmentType
        String description
        Object contactInformation
        String color
        String icon
        Array emergencyTypes
        Array teams
    }

    EMERGENCY_NUMBERS {
        ObjectId _id PK
        String country
        String department
        String departmentId
        String emergencyPhoneNumber
        String regionState
        String sourceOfInformation
        Boolean isTollFree
    }

    EMERGENCY_REPORTS {
        ObjectId _id PK
        String emergencyId UK
        String userId
        ObjectId userRef FK
        String userName
        String phoneNumber
        String emergencyType
        String backendEmergencyType
        String emergencyDescription
        Number gpsLatitude
        Number gpsLongitude
        String locationAddress
        String selectedDepartment
        Array departments
        Boolean medicalSupportRequired
        Array additionalDepartmentSupport
        String priority
        Array uploadedMediaUrls
        String reportStatus
        Object assignedTeam
        Array timeline
        Date createdAt
    }

    USERS ||--o{ EMERGENCY_REPORTS : "submits"
    DEPARTMENTS ||--o{ EMERGENCY_REPORTS : "responds_to"
    DEPARTMENTS ||--o{ EMERGENCY_NUMBERS : "listed_in"
```

---

## 4. Complete User & Emergency Workflow Diagram

```mermaid
flowchart TD
    A["Open Rescue AI Web / Mobile App"] --> B["Citizen Profile / Login (/profile)"]
    B --> C{"Request GPS Permission"}
    C -- "Granted" --> D["Detect Live GPS Latitude & Longitude"]
    C -- "Denied / Unavailable" --> E["Show Error + Network Estimate / Map Pin"]
    D --> F["Reverse Geocode Readable Address"]
    E --> F
    F --> G{"Choose Action"}
    G -- "Find Nearby Help" --> H["Open /nearby-services\nFilter: Hospital / Police / Fire"]
    H --> I["Google Places API (New) + Routes API\nSort by Road Distance & ETA"]
    I --> J["Select Facility -> Draw Route Polyline\n& Open in Google Maps"]
    G -- "Report Emergency" --> K["Select from 13 Departments\n& Fill Emergency Wizard"]
    G -- "Immediate Danger" --> L["Quick SOS Modal\nConfirm Before Dispatch"]
    K --> M["POST /api/emergency-reports\nSave to MongoDB Atlas"]
    L --> M
    M --> N["Socket.IO Broadcasts\nsos_created / new_sos"]
    N --> O["Department Portal Receives Alert\n(/department/dashboard & /department/map)"]
    O --> P["Accept -> Assign Team -> Dispatch -> Resolve\nLive Timeline Updates Citizen (/tracking)"]
```

---

## 5. Technology List

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, React Router DOM v7, Tailwind CSS v4, Lucide Icons, Canvas Confetti |
| **Maps & Geolocation** | Google Maps JavaScript API, Browser Geolocation API, Google Places API (New), Google Routes API (`computeRoutes` & `computeRouteMatrix`), Google Geocoding API, Google Geolocation API, Leaflet (OSM fallback when JS key absent) |
| **Backend** | Node.js (v24), Express.js, Socket.IO, Multer (file uploads), Helmet, CORS, Express Rate Limit |
| **Database** | MongoDB Atlas + Mongoose ODM (`users`, `departments`, `emergency_numbers`, `emergency_reports`) |
| **Testing** | Node.js native test runner (`node --test`), Vite production bundler (`vite build`) |

---

## 6. Features Implemented

- **Real-Time Device GPS Detection (`useGeolocation.js`, `locationService.js`):** Permission checking, high-accuracy GPS capture, live watch mode, refresh GPS, readable address conversion via Google Geocoding API, and explicit error handling for denied/disabled/unavailable GPS without fake coordinates.
- **Interactive Google Maps Component (`GoogleMapView.jsx`, `MapView.jsx`):** Distinct custom markers for User GPS, Hospitals, Police Stations, Fire Stations, Department HQs, and Active SOS Incidents; clickable info windows; zoom controls; return-to-current-location button; responsive layout.
- **Nearby Emergency Services (`NearbyServices.jsx` + `googleMapsService.js`):** Searches nearby hospitals, police stations, and fire stations via **Google Places API (New)**, filters by type and search radius, sorts by real road distance/duration via **Google Routes API**, and handles loading/no-results/API errors cleanly.
- **Route Calculation & Turn-by-Turn Navigation:** Computes road polyline, distance, and travel time (`DRIVE`, `TWO_WHEELER`, `WALK`) using **Google Routes API**, renders the route on the map, and provides one-click **Open in Google Maps** navigation.
- **Express + MongoDB Atlas Backend (`server/`):** Full REST API (`/api/location`, `/api/emergency-services/nearby`, `/api/emergency-services/route`, `/api/emergency-services/distance`, `/api/emergency-reports`, `/api/departments`, `/api/emergency-numbers`, `/api/users/session`, plus `/sos` compatibility), TTL caching, coordinate validation, rate limiting, and Socket.IO real-time notifications.
- **End-to-End Emergency & SOS Workflow:** Citizen profile sync, Quick SOS with confirmation & live GPS verification, 6-step Emergency Wizard with medical support flag, media uploads, live tracking timeline, and 13-department command dashboard.

---

## 7. Google Cloud & MongoDB Atlas Setup Guide (Credentials Required)

To activate live Google Maps tiles, Places search, Routes calculation, and cloud MongoDB persistence:

1. **Google Cloud Console Setup:**
   - Create or select a Google Cloud Project and **enable Billing** (required by Google Maps Platform).
   - Enable these APIs:
     - **Maps JavaScript API** (for frontend interactive map)
     - **Places API (New)** (for nearby hospitals, police, fire stations)
     - **Routes API** (for road distance, ETA, and route polylines)
     - **Geocoding API** (for converting GPS coordinates into readable addresses)
     - **Geolocation API** (optional network location estimation fallback)
   - Create **two API keys** for security:
     - `GOOGLE_MAPS_SERVER_API_KEY` -> place in `server/.env` (restrict to server IP / Places New, Routes, Geocoding, Geolocation).
     - `VITE_GOOGLE_MAPS_JS_KEY` -> place in root `.env` (restrict by HTTP referrer `http://localhost:3000/*` and only Maps JavaScript API).
2. **MongoDB Atlas Setup:**
   - Create a free M0 cluster in MongoDB Atlas, allow network access, create a database user, and copy the SRV URI into `MONGODB_URI` inside `server/.env`.
   - Run `npm --prefix server run seed` (or start `npm run server`, which auto-seeds on startup).

---

## 8. Future Improvements

- Push notifications (Web Push / Firebase Cloud Messaging) for mobile responder alerts when the browser tab is backgrounded.
- Two-way live responder ambulance GPS streaming over Socket.IO so citizens watch the physical ambulance move along the Google Routes polyline.
- Offline SMS / USSD SOS fallback for rural low-connectivity zones.
- Multilingual voice AI emergency triage (Bengali, Hindi, English).
- JWT-based role authentication for Department Officers.

---

## 9. Project Demonstration Video Plan (3–5 Minutes)

1. **0:00 – 0:40 | Problem & Intro:** Introduce *Rescue AI – One Touch. 13 Departments. Faster Help.* Show Landing Page and 13 Departments matrix.
2. **0:40 – 1:30 | GPS & Nearby Emergency Services:** Open `/nearby-services`, demonstrate GPS permission & live coordinates + readable address, filter Hospitals / Police / Fire Stations, click **Show Route** to draw Google Routes polyline, and click **Open in Google Maps**.
3. **1:30 – 2:30 | Emergency Dispatch & Quick SOS:** Open Emergency Wizard or Quick SOS modal, show confirmation dialog with live GPS & medical support toggle, submit SOS alert.
4. **2:30 – 3:30 | Real-Time Department Portal & Live Tracking:** Open `/department-login` -> Department Dashboard & Operations Map, accept and dispatch a team, switch back to Citizen `/tracking` view to show live status updates and MongoDB persistence.
5. **3:30 – 4:15 | Architecture & Security Summary:** Briefly highlight `.env` API key separation, rate limiting, and MongoDB Atlas collections.
