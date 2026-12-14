import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Plus, Minus, Loader2, AlertTriangle } from 'lucide-react';
import { loadGoogleMapsApi } from '../../services/mapsLoader';

const SERVICE_STYLE = {
  hospital: { color: '#16A34A', label: 'Hospital', badge: 'H' },
  police: { color: '#1565C0', label: 'Police Station', badge: 'P' },
  fire_station: { color: '#DC2626', label: 'Fire Station', badge: 'F' },
  department_office: { color: '#7C3AED', label: 'Department Office', badge: 'D' },
};

const createSvgMarkerIcon = (maps, bgColor, text, scale = 1) => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${36 * scale}" height="${46 * scale}" viewBox="0 0 36 46">
      <path d="M18 1C8.6 1 1 8.6 1 18c0 12.2 17 27 17 27s17-14.8 17-27C35 8.6 27.4 1 18 1z" fill="${bgColor}" stroke="#FFFFFF" stroke-width="2.5"/>
      <circle cx="18" cy="17" r="10.5" fill="rgba(255,255,255,0.2)"/>
      <text x="18" y="21.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="900" fill="#FFFFFF">${text}</text>
    </svg>
  `.trim();

  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new maps.Size(36 * scale, 46 * scale),
    anchor: new maps.Point(18 * scale, 45 * scale),
  };
};

export const GoogleMapView = ({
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
  onLoadError = null,
}) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const mapsApiRef = useRef(null);
  const infoWindowRef = useRef(null);
  const overlaysRef = useRef({
    markers: [],
    circles: [],
    polylines: [],
  });

  const [loadingMap, setLoadingMap] = useState(true);
  const [mapError, setMapError] = useState('');

  const clearOverlays = () => {
    overlaysRef.current.markers.forEach((m) => m.setMap(null));
    overlaysRef.current.circles.forEach((c) => c.setMap(null));
    overlaysRef.current.polylines.forEach((p) => p.setMap(null));
    overlaysRef.current = { markers: [], circles: [], polylines: [] };
  };

  // Initialize Google Map
  useEffect(() => {
    let active = true;

    loadGoogleMapsApi()
      .then((maps) => {
        if (!active || !containerRef.current) return;
        mapsApiRef.current = maps;

        const initialLat = userLocation?.lat ?? center[0];
        const initialLng = userLocation?.lng ?? center[1];

        const map = new maps.Map(containerRef.current, {
          center: { lat: Number(initialLat), lng: Number(initialLng) },
          zoom: zoom || 14,
          disableDefaultUI: true,
          gestureHandling: 'greedy',
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          styles: [
            {
              featureType: 'poi.business',
              stylers: [{ visibility: 'off' }],
            },
          ],
        });

        infoWindowRef.current = new maps.InfoWindow();

        map.addListener('click', (e) => {
          const lat = e.latLng.lat();
          const lng = e.latLng.lng();
          if (interactivePick && onLocationSelect) {
            onLocationSelect({ lat, lng });
          } else if (isDraggable && onLocationChange) {
            onLocationChange({ lat, lng });
          }
        });

        mapRef.current = map;
        setLoadingMap(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadingMap(false);
        setMapError(err.message || 'Could not initialize Google Maps.');
        if (onLoadError) onLoadError(err);
      });

    return () => {
      active = false;
      clearOverlays();
    };
  }, []);

  // Synchronize markers, accuracy rings, and Google Routes polyline
  useEffect(() => {
    const map = mapRef.current;
    const maps = mapsApiRef.current;
    if (!map || !maps) return;

    clearOverlays();

    const bounds = new maps.LatLngBounds();
    let pointCount = 0;

    // 1. User GPS Location Marker + Accuracy Ring
    if (userLocation?.lat != null && userLocation?.lng != null) {
      const pos = { lat: Number(userLocation.lat), lng: Number(userLocation.lng) };
      const isSOS = userLocation.isSOS === true;
      const userMarker = new maps.Marker({
        position: pos,
        map,
        draggable: isDraggable,
        zIndex: 1000,
        title: isSOS ? 'SOS Emergency Location' : 'Your Current Location',
        icon: createSvgMarkerIcon(maps, isSOS ? '#DC2626' : '#2563EB', isSOS ? 'SOS' : 'YOU', 1.15),
      });

      if (isDraggable && onLocationChange) {
        userMarker.addListener('dragend', (e) => {
          onLocationChange({ lat: e.latLng.lat(), lng: e.latLng.lng() });
        });
      }

      userMarker.addListener('click', () => {
        infoWindowRef.current.setContent(`
          <div style="font-family: 'Plus Jakarta Sans', sans-serif; padding: 4px; max-width: 240px;">
            <div style="font-weight: 800; color: ${isSOS ? '#DC2626' : '#1D4ED8'}; font-size: 13px;">
              ${isSOS ? 'SOS Emergency Location' : 'Your Current GPS Location'}
            </div>
            <div style="font-size: 11px; color: #475569; margin: 4px 0;">
              ${userLocation.address || 'Live GPS Position'}
            </div>
            <div style="font-size: 10px; font-family: monospace; color: #0F172A; background: #F1F5F9; padding: 3px 6px; border-radius: 4px;">
              ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}
            </div>
          </div>
        `);
        infoWindowRef.current.open(map, userMarker);
      });

      overlaysRef.current.markers.push(userMarker);
      bounds.extend(pos);
      pointCount++;

      if (accuracy && accuracy > 0) {
        const circle = new maps.Circle({
          map,
          center: pos,
          radius: Number(accuracy),
          strokeColor: isSOS ? '#DC2626' : '#2563EB',
          strokeOpacity: 0.5,
          strokeWeight: 1.5,
          fillColor: isSOS ? '#DC2626' : '#2563EB',
          fillOpacity: 0.12,
        });
        overlaysRef.current.circles.push(circle);
      }
    }

    // 2. Nearby Emergency Service Markers (Hospitals, Police Stations, Fire Stations)
    nearbyServices.forEach((service) => {
      if (service.latitude == null || service.longitude == null) return;
      const pos = { lat: Number(service.latitude), lng: Number(service.longitude) };
      const style = SERVICE_STYLE[service.serviceType] || { color: '#0F172A', label: 'Service', badge: 'S' };
      const isSelected = selectedService?.placeId && selectedService.placeId === service.placeId;

      const marker = new maps.Marker({
        position: pos,
        map,
        zIndex: isSelected ? 900 : 600,
        title: service.name,
        icon: createSvgMarkerIcon(maps, style.color, style.badge, isSelected ? 1.25 : 1),
      });

      marker.addListener('click', () => {
        if (onSelectService) onSelectService(service);
        const navUrl =
          service.navigationUrl ||
          `https://www.google.com/maps/dir/?api=1&destination=${pos.lat},${pos.lng}`;
        infoWindowRef.current.setContent(`
          <div style="font-family: 'Plus Jakarta Sans', sans-serif; padding: 4px; max-width: 260px;">
            <div style="font-size: 10px; font-weight: 800; color: ${style.color}; text-transform: uppercase;">
              ${style.label}
            </div>
            <div style="font-weight: 800; font-size: 13px; color: #0F172A; margin: 2px 0;">
              ${service.name}
            </div>
            <div style="font-size: 11px; color: #475569; margin-bottom: 6px;">
              ${service.address || ''}
            </div>
            <div style="font-size: 11px; font-weight: 700; color: #1E293B; margin-bottom: 6px;">
              ${service.distanceText || ''} ${service.durationText ? `• ETA ${service.durationText}` : ''}
            </div>
            ${
              service.phoneNumber
                ? `<div style="font-size: 11px; color: #0F172A; margin-bottom: 6px;">Tel: <strong>${service.phoneNumber}</strong></div>`
                : ''
            }
            <a href="${navUrl}" target="_blank" rel="noopener noreferrer"
               style="display: inline-block; background: #1D4ED8; color: #FFF; font-size: 11px; font-weight: 700; padding: 5px 10px; border-radius: 8px; text-decoration: none;">
              Open in Google Maps ↗
            </a>
          </div>
        `);
        infoWindowRef.current.open(map, marker);
      });

      overlaysRef.current.markers.push(marker);
      bounds.extend(pos);
      pointCount++;
    });

    // 3. Department Station Markers
    stations.forEach((station) => {
      if (!station?.lat || !station?.lng) return;
      const pos = { lat: Number(station.lat), lng: Number(station.lng) };
      const marker = new maps.Marker({
        position: pos,
        map,
        zIndex: 400,
        title: station.name,
        icon: createSvgMarkerIcon(maps, '#0B1F3A', 'HQ', 0.95),
      });
      marker.addListener('click', () => {
        infoWindowRef.current.setContent(`
          <div style="font-family: 'Plus Jakarta Sans', sans-serif; padding: 4px; max-width: 220px;">
            <div style="font-weight: 800; color: #0B1F3A; font-size: 13px;">${station.name}</div>
            <div style="font-size: 11px; color: #475569;">${station.address || ''}</div>
          </div>
        `);
        infoWindowRef.current.open(map, marker);
      });
      overlaysRef.current.markers.push(marker);
      bounds.extend(pos);
      pointCount++;
    });

    // 4. Emergency Incident Markers
    emergencies.forEach((em) => {
      const lat = em.location?.latitude ?? em.gpsLatitude;
      const lng = em.location?.longitude ?? em.gpsLongitude;
      if (lat == null || lng == null) return;
      const pos = { lat: Number(lat), lng: Number(lng) };
      const isSOS = em.priority === 'SOS';
      const marker = new maps.Marker({
        position: pos,
        map,
        zIndex: isSOS ? 950 : 500,
        title: em.emergencyType,
        icon: createSvgMarkerIcon(maps, isSOS ? '#DC2626' : '#F59E0B', isSOS ? '!' : 'E', 1),
      });
      marker.addListener('click', () => {
        infoWindowRef.current.setContent(`
          <div style="font-family: 'Plus Jakarta Sans', sans-serif; padding: 4px; max-width: 240px;">
            <div style="font-size: 10px; font-weight: 800; color: ${isSOS ? '#DC2626' : '#D97706'};">
              ${em.emergencyId || ''} • ${em.status || ''}
            </div>
            <div style="font-weight: 800; font-size: 13px; color: #0F172A;">${em.emergencyType}</div>
            <div style="font-size: 11px; color: #475569;">${em.location?.address || em.address?.area || ''}</div>
          </div>
        `);
        infoWindowRef.current.open(map, marker);
      });
      overlaysRef.current.markers.push(marker);
      bounds.extend(pos);
      pointCount++;
    });

    // 5. Active Response Team Markers
    teams.forEach((team) => {
      if (!team?.lat || !team?.lng) return;
      const pos = { lat: Number(team.lat), lng: Number(team.lng) };
      const marker = new maps.Marker({
        position: pos,
        map,
        zIndex: 850,
        title: team.name,
        icon: createSvgMarkerIcon(maps, '#0284C7', 'U', 1),
      });
      overlaysRef.current.markers.push(marker);
      bounds.extend(pos);
      pointCount++;
    });

    // 6. Road Route Polylines (Shortest = Light Green, Middle = Yellow, Longest = Bright Red)
    if (showRoute && Array.isArray(alternativeRoutes) && alternativeRoutes.length > 0) {
      const orderedBottomToTop = [...alternativeRoutes].reverse();
      orderedBottomToTop.forEach((routeItem, idx) => {
        if (!Array.isArray(routeItem.path) || routeItem.path.length < 2) return;
        const pathPts = routeItem.path.map((p) => ({ lat: Number(p.lat), lng: Number(p.lng) }));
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

        const halo = new maps.Polyline({
          path: pathPts,
          geodesic: true,
          strokeColor: haloColor,
          strokeOpacity: 0.65,
          strokeWeight: isShortest ? 10 : 8,
          zIndex: idx * 2 + 1,
          map,
        });
        const polyline = new maps.Polyline({
          path: pathPts,
          geodesic: true,
          strokeColor: lineColor,
          strokeOpacity: 0.96,
          strokeWeight: isShortest ? 6 : 4.5,
          zIndex: idx * 2 + 2,
          map,
        });

        polyline.addListener('click', (e) => {
          if (onSelectRoute) onSelectRoute(routeItem);
          infoWindowRef.current.setContent(`
            <div style="font-family: 'Plus Jakarta Sans', sans-serif; padding: 4px;">
              <div style="font-weight: 800; color: ${haloColor}; font-size: 12px;">${routeItem.label || 'Route'}</div>
              <div style="font-size: 11px; font-weight: 700; color: #0F172A;">
                ${routeItem.distanceText || ''} ${routeItem.durationText ? `• ETA ${routeItem.durationText}` : ''}
              </div>
            </div>
          `);
          infoWindowRef.current.setPosition(e.latLng);
          infoWindowRef.current.open(map);
        });

        overlaysRef.current.polylines.push(halo, polyline);
        pathPts.forEach((p) => bounds.extend(p));
      });
    } else if (showRoute && Array.isArray(routePath) && routePath.length > 1) {
      const polyline = new maps.Polyline({
        path: routePath.map((p) => ({ lat: Number(p.lat), lng: Number(p.lng) })),
        geodesic: true,
        strokeColor: '#4ADE80',
        strokeOpacity: 0.95,
        strokeWeight: 6,
        map,
      });
      overlaysRef.current.polylines.push(polyline);
      routePath.forEach((p) => bounds.extend({ lat: Number(p.lat), lng: Number(p.lng) }));
    }

    // Fit map viewport
    if (pointCount > 1) {
      map.fitBounds(bounds, 48);
    } else if (userLocation?.lat != null && userLocation?.lng != null) {
      map.setCenter({ lat: Number(userLocation.lat), lng: Number(userLocation.lng) });
      map.setZoom(zoom || 15);
    }
  }, [
    loadingMap,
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
    if (onUseMyLocation) {
      onUseMyLocation();
    }
    if (mapRef.current && userLocation?.lat != null && userLocation?.lng != null) {
      mapRef.current.panTo({ lat: Number(userLocation.lat), lng: Number(userLocation.lng) });
      mapRef.current.setZoom(16);
    }
  };

  const handleZoomIn = () => {
    if (mapRef.current) mapRef.current.setZoom((mapRef.current.getZoom() || 14) + 1);
  };

  const handleZoomOut = () => {
    if (mapRef.current) mapRef.current.setZoom((mapRef.current.getZoom() || 14) - 1);
  };

  return (
    <div
      className={`map-view-wrapper relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100 ${className}`}
      style={{ height }}
    >
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {loadingMap && (
        <div className="absolute inset-0 bg-slate-100/90 flex items-center justify-center z-20">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            <span>Loading Google Maps...</span>
          </div>
        </div>
      )}

      {mapError && (
        <div className="absolute inset-0 bg-slate-50 flex items-center justify-center p-4 z-20">
          <div className="max-w-md text-center space-y-2">
            <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
            <div className="text-xs font-extrabold text-slate-900">Google Maps Load Notice</div>
            <p className="text-[11px] text-slate-600">{mapError}</p>
          </div>
        </div>
      )}

      {/* Map Controls */}
      <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={handleRecenter}
          className="bg-white/95 backdrop-blur-md text-slate-800 p-2.5 rounded-xl shadow-md hover:bg-slate-50 border border-slate-200 transition-all active:scale-95 flex items-center gap-1.5 text-xs font-bold"
          title="Return to My Current Location"
        >
          <Crosshair className="w-4 h-4 text-blue-600" />
          <span className="hidden sm:inline">My Location</span>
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

      {/* Live GPS Coordinates Badge */}
      {userLocation?.lat != null && userLocation?.lng != null && (
        <div className="absolute bottom-3 left-3 z-10 bg-slate-950/85 backdrop-blur-md text-white text-[11px] font-mono px-3 py-1.5 rounded-xl shadow-lg border border-slate-800 flex items-center gap-3">
          <span className="flex items-center gap-1 text-emerald-400 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Google Maps • GPS
          </span>
          <span className="text-slate-200">
            {Number(userLocation.lat).toFixed(5)}, {Number(userLocation.lng).toFixed(5)}
          </span>
          {accuracy && <span className="text-slate-400 hidden sm:inline">±{accuracy}m</span>}
        </div>
      )}

      {(isDraggable || interactivePick) && (
        <div className="absolute top-3 left-3 z-10 bg-slate-900/90 text-white text-[11px] font-semibold px-3 py-1.5 rounded-xl shadow-md border border-slate-700">
          Click map or drag pin to refine exact site
        </div>
      )}
    </div>
  );
};
