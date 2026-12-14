import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { createUserMarker } from './UserLocationMarker';
import { createEmergencyMarker } from './EmergencyMarker';
import { createDepartmentMarker } from './DepartmentMarker';
import { createResponseTeamMarker } from './ResponseTeamMarker';
import { createRoutePolyline } from './RouteLayer';
import { createAccuracyCircle } from './LocationAccuracyCircle';
import { GoogleMapView } from './GoogleMapView';
import { isGoogleMapsJsConfigured } from '../../services/mapsLoader';
import { Crosshair, Plus, Minus } from 'lucide-react';

const SERVICE_BADGES = {
  hospital: { color: '#16A34A', emoji: '🏥', label: 'Hospital' },
  police: { color: '#1565C0', emoji: '👮', label: 'Police Station' },
  fire_station: { color: '#DC2626', emoji: '🔥', label: 'Fire Station' },
  department_office: { color: '#7C3AED', emoji: '🏢', label: 'Department Office' },
};

const createNearbyServiceMarker = (service, isSelected, onSelectService) => {
  if (service?.latitude == null || service?.longitude == null) return null;
  const meta = SERVICE_BADGES[service.serviceType] || { color: '#0B1F3A', emoji: '📍', label: 'Facility' };

  const icon = L.divIcon({
    className: 'custom-div-icon',
    html: `
      <div class="custom-leaflet-marker" style="--marker-color: ${meta.color};">
        <div class="marker-bubble" style="background-color: ${meta.color}; border: ${isSelected ? '3px solid #FACC15' : '2px solid #FFFFFF'}; box-shadow: 0 4px 12px rgba(0,0,0,0.35);">
          <span class="marker-symbol">${meta.emoji}</span>
        </div>
        <div class="marker-tip" style="border-top-color: ${meta.color};"></div>
      </div>
    `,
    iconSize: [36, 46],
    iconAnchor: [18, 44],
    popupAnchor: [0, -40],
  });

  const marker = L.marker([service.latitude, service.longitude], {
    icon,
    zIndexOffset: isSelected ? 900 : 450,
  });

  const navUrl =
    service.navigationUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${service.latitude},${service.longitude}`;

  marker.bindPopup(`
    <div style="font-family: 'Plus Jakarta Sans', sans-serif; min-width: 195px; padding: 2px;">
      <div style="font-size: 10px; font-weight: 800; color: ${meta.color}; text-transform: uppercase;">${meta.label}</div>
      <div style="font-weight: 800; color: #0B1F3A; font-size: 13px; margin: 2px 0;">${service.name}</div>
      <div style="font-size: 11px; color: #475467; margin-bottom: 4px;">${service.address || ''}</div>
      <div style="font-size: 11px; font-weight: 700; color: #1E293B; margin-bottom: 6px;">
        ${service.distanceText || ''} ${service.durationText ? `• ETA ${service.durationText}` : ''}
      </div>
      <a href="${navUrl}" target="_blank" rel="noopener noreferrer"
         style="display: inline-block; background: #1D4ED8; color: #FFF; font-size: 11px; font-weight: 700; padding: 4px 9px; border-radius: 6px; text-decoration: none;">
        Open in Google Maps ↗
      </a>
    </div>
  `);

  marker.on('click', () => {
    if (onSelectService) onSelectService(service);
  });

  return marker;
};

const LeafletMapView = ({
  center = [22.5726, 88.3639],
  zoom = 14,
  height = '380px',
  userLocation = null,
  accuracy = null,
  isDraggable = false,
  onLocationChange = null,
  onUseMyLocation = null,
  emergencies = [],
  stations = [],
  teams = [],
  nearbyServices = [],
  selectedService = null,
  onSelectService = null,
  routePath = [],
  alternativeRoutes = [],
  onSelectRoute = null,
  showRoute = true,
  interactivePick = false,
  onLocationSelect = null,
  className = '',
  fallbackNotice = '',
}) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layersRef = useRef({
    markers: null,
    routes: null,
  });

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const initialCenter = userLocation?.lat != null ? [userLocation.lat, userLocation.lng] : center;

      const map = L.map(mapContainerRef.current, {
        zoomControl: false,
        scrollWheelZoom: true,
      }).setView(initialCenter, zoom);

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      layersRef.current.markers = L.layerGroup().addTo(map);
      layersRef.current.routes = L.layerGroup().addTo(map);

      mapInstanceRef.current = map;
      setTimeout(() => mapInstanceRef.current?.invalidateSize(), 150);

      map.on('click', (e) => {
        if (interactivePick && onLocationSelect) {
          onLocationSelect({ lat: e.latlng.lat, lng: e.latlng.lng });
        } else if (isDraggable && onLocationChange) {
          onLocationChange({ lat: e.latlng.lat, lng: e.latlng.lng });
        }
      });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !layersRef.current.markers) return;

    const map = mapInstanceRef.current;
    const markerLayer = layersRef.current.markers;
    const routeLayer = layersRef.current.routes;

    markerLayer.clearLayers();
    routeLayer.clearLayers();

    const bounds = [];

    if (userLocation?.lat != null && userLocation?.lng != null) {
      const userMarker = createUserMarker({
        lat: userLocation.lat,
        lng: userLocation.lng,
        isSOS: userLocation.isSOS === true,
        isDraggable,
        address: userLocation.address,
        onDragEnd: onLocationChange,
      });

      if (userMarker) {
        markerLayer.addLayer(userMarker);
        bounds.push([userLocation.lat, userLocation.lng]);
      }

      if (accuracy && accuracy > 0) {
        const circle = createAccuracyCircle({
          lat: userLocation.lat,
          lng: userLocation.lng,
          accuracy,
          isSOS: userLocation.isSOS === true,
        });
        if (circle) markerLayer.addLayer(circle);
      }
    }

    nearbyServices.forEach((service) => {
      const isSel = selectedService?.placeId && selectedService.placeId === service.placeId;
      const m = createNearbyServiceMarker(service, isSel, onSelectService);
      if (m) {
        markerLayer.addLayer(m);
        bounds.push([service.latitude, service.longitude]);
      }
    });

    stations.forEach((station) => {
      const stMarker = createDepartmentMarker(station);
      if (stMarker) {
        markerLayer.addLayer(stMarker);
        bounds.push([station.lat, station.lng]);
      }
    });

    emergencies.forEach((emergency) => {
      const emMarker = createEmergencyMarker(emergency);
      if (emMarker) {
        markerLayer.addLayer(emMarker);
        bounds.push([emergency.location.latitude, emergency.location.longitude]);
      }
    });

    teams.forEach((team) => {
      const tmMarker = createResponseTeamMarker(team);
      if (tmMarker) {
        markerLayer.addLayer(tmMarker);
        bounds.push([team.lat, team.lng]);
      }
    });

    // Multi-route tactical rendering: Longest (Bright Red) -> Middle (Yellow) -> Shortest (Light Green on top)
    if (showRoute && Array.isArray(alternativeRoutes) && alternativeRoutes.length > 0) {
      const orderedBottomToTop = [...alternativeRoutes].reverse();
      orderedBottomToTop.forEach((routeItem) => {
        if (!Array.isArray(routeItem.path) || routeItem.path.length < 2) return;
        const latLngs = routeItem.path.map((p) => [p.lat, p.lng]);
        const isShortest = routeItem.rank === 'shortest';
        const lineColor =
          routeItem.color ||
          (routeItem.rank === 'shortest'
            ? '#4ADE80'
            : routeItem.rank === 'middle'
            ? '#FACC15'
            : '#FF1E1E');
        const haloColor =
          routeItem.borderColor ||
          (routeItem.rank === 'shortest'
            ? '#15803D'
            : routeItem.rank === 'middle'
            ? '#A16207'
            : '#991B1B');

        // Outer border halo so light green and yellow stand out clearly on white/light streets
        const halo = L.polyline(latLngs, {
          color: haloColor,
          weight: isShortest ? 10 : 8,
          opacity: 0.7,
          lineCap: 'round',
          lineJoin: 'round',
        });
        routeLayer.addLayer(halo);

        const poly = L.polyline(latLngs, {
          color: lineColor,
          weight: isShortest ? 6 : 4.5,
          opacity: 0.96,
          lineCap: 'round',
          lineJoin: 'round',
        });

        poly.bindPopup(`
          <div style="font-family: 'Plus Jakarta Sans', sans-serif; padding: 2px; min-width: 150px;">
            <div style="font-weight: 800; font-size: 12px; color: ${haloColor};">${routeItem.label || 'Route'}</div>
            <div style="font-size: 11px; font-weight: 700; color: #0F172A; margin-top: 2px;">
              ${routeItem.distanceText || ''} ${routeItem.durationText ? `• ETA ${routeItem.durationText}` : ''}
            </div>
          </div>
        `);

        poly.on('click', () => {
          if (onSelectRoute) onSelectRoute(routeItem);
        });

        routeLayer.addLayer(poly);
        routeItem.path.forEach((p) => bounds.push([p.lat, p.lng]));
      });
    } else if (showRoute && Array.isArray(routePath) && routePath.length > 1) {
      const poly = L.polyline(
        routePath.map((p) => [p.lat, p.lng]),
        {
          color: '#4ADE80',
          weight: 6,
          opacity: 0.95,
          lineCap: 'round',
          lineJoin: 'round',
        }
      );
      routeLayer.addLayer(poly);
      routePath.forEach((p) => bounds.push([p.lat, p.lng]));
    } else if (showRoute && userLocation?.lat != null && (teams.length > 0 || stations.length > 0)) {
      const sourceLat = teams[0]?.lat || stations[0]?.lat;
      const sourceLng = teams[0]?.lng || stations[0]?.lng;

      if (sourceLat && sourceLng) {
        const polyline = createRoutePolyline({
          startLat: sourceLat,
          startLng: sourceLng,
          endLat: userLocation.lat,
          endLng: userLocation.lng,
          color: '#4ADE80',
        });
        if (polyline) routeLayer.addLayer(polyline);
      }
    }

    if (bounds.length > 1) {
      try {
        map.fitBounds(bounds, { padding: [35, 35], maxZoom: 16 });
      } catch (e) {}
    } else if (bounds.length === 1 && userLocation?.lat != null) {
      map.setView([userLocation.lat, userLocation.lng], zoom || 15);
    }
  }, [
    userLocation,
    accuracy,
    emergencies,
    stations,
    teams,
    nearbyServices,
    selectedService,
    routePath,
    alternativeRoutes,
    showRoute,
    isDraggable,
    interactivePick,
  ]);

  const handleRecenter = () => {
    if (!mapInstanceRef.current) return;
    if (onUseMyLocation) {
      onUseMyLocation();
    } else if (userLocation?.lat != null && userLocation?.lng != null) {
      mapInstanceRef.current.setView([userLocation.lat, userLocation.lng], 16, { animate: true });
    } else {
      mapInstanceRef.current.setView(center, zoom, { animate: true });
    }
  };

  const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
  const handleZoomOut = () => mapInstanceRef.current?.zoomOut();

  return (
    <div
      className={`map-view-wrapper relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100 ${className}`}
      style={{ height }}
    >
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

      {fallbackNotice && (
        <div className="absolute top-3 left-3 z-[1000] max-w-[260px] bg-white/95 backdrop-blur-md border border-[#F4DFE1] text-[#292929] text-[10px] font-bold px-2.5 py-1.5 rounded-xl shadow-sm">
          {fallbackNotice}
        </div>
      )}

      <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-1.5">
        <button
          type="button"
          onClick={handleRecenter}
          className="bg-white/95 backdrop-blur-md text-slate-800 p-2.5 rounded-xl shadow-md hover:bg-slate-50 border border-slate-200 transition-all active:scale-95 flex items-center gap-1.5 text-xs font-bold"
          title="Return to My Current Location"
        >
          <Crosshair className="w-4 h-4 text-blue-600" />
          <span className="hidden sm:inline">My GPS</span>
        </button>

        <div className="flex flex-col rounded-xl bg-white/95 border border-slate-200 shadow-md overflow-hidden">
          <button
            type="button"
            onClick={handleZoomIn}
            className="p-2 hover:bg-slate-100 text-slate-700 transition-colors border-b border-slate-200"
            title="Zoom In"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="p-2 hover:bg-slate-100 text-slate-700 transition-colors"
            title="Zoom Out"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {userLocation?.lat != null && userLocation?.lng != null && (
        <div className="absolute bottom-3 left-3 z-[1000] bg-slate-950/85 backdrop-blur-md text-white text-[11px] font-mono px-3 py-1.5 rounded-xl shadow-lg border border-slate-800 flex items-center gap-3">
          <span className="flex items-center gap-1 text-emerald-400 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            GPS Lock
          </span>
          <span className="text-slate-300">
            {Number(userLocation.lat).toFixed(5)}, {Number(userLocation.lng).toFixed(5)}
          </span>
          {accuracy && <span className="text-slate-400 hidden sm:inline">±{accuracy}m</span>}
        </div>
      )}

      {(isDraggable || interactivePick) && (
        <div className="absolute bottom-3 right-3 z-[1000] bg-slate-900/90 text-white text-[11px] font-semibold px-3 py-1.5 rounded-xl shadow-md border border-slate-700 flex items-center gap-1.5">
          <span>Click map or drag pin to adjust exact site</span>
        </div>
      )}
    </div>
  );
};

export const MapView = (props) => {
  const [googleFailed, setGoogleFailed] = useState(false);
  const useGoogleMaps = isGoogleMapsJsConfigured() && !googleFailed;

  if (useGoogleMaps) {
    return (
      <GoogleMapView
        {...props}
        onLoadError={() => setGoogleFailed(true)}
      />
    );
  }

  return (
    <LeafletMapView
      {...props}
      fallbackNotice={
        googleFailed
          ? 'Google Maps auth failed — showing OpenStreetMap'
          : ''
      }
    />
  );
};
