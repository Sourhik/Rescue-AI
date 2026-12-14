import React from 'react';
import L from 'leaflet';

/**
 * Creates custom HTML Pin Icon for Leaflet
 */
export const createUserPinIcon = (isSOS = false, isDraggable = false) => {
  const color = isSOS ? '#D92D20' : '#1565C0';
  const pulseHtml = isSOS ? `<span class="marker-pulse-ring" style="border-color: ${color}"></span>` : '';
  const dragBadge = isDraggable ? `<span class="marker-drag-hint">DRAG PIN</span>` : '';

  const html = `
    <div class="custom-leaflet-marker ${isSOS ? 'marker-sos' : ''}" style="--marker-color: ${color};">
      ${pulseHtml}
      <div class="marker-bubble" style="background-color: ${color}; border: 2.5px solid #ffffff; box-shadow: 0 4px 14px rgba(0,0,0,0.4);">
        <span class="marker-symbol">📍</span>
      </div>
      ${dragBadge}
      <div class="marker-tip" style="border-top-color: ${color};"></div>
    </div>
  `;

  return L.divIcon({
    className: 'custom-div-icon',
    html: html,
    iconSize: [38, 48],
    iconAnchor: [19, 46],
    popupAnchor: [0, -42],
  });
};

/**
 * Creates a Leaflet Marker instance for the citizen/user location
 */
export const createUserMarker = ({
  lat,
  lng,
  isSOS = false,
  isDraggable = false,
  address = '',
  onDragEnd = null,
}) => {
  if (!lat || !lng) return null;

  const icon = createUserPinIcon(isSOS, isDraggable);
  const marker = L.marker([lat, lng], {
    icon,
    draggable: isDraggable,
    zIndexOffset: 1000,
  });

  if (isDraggable && onDragEnd) {
    marker.on('dragend', (e) => {
      const latlng = e.target.getLatLng();
      onDragEnd({ lat: latlng.lat, lng: latlng.lng });
    });
  }

  const popupContent = `
    <div style="font-family: 'Plus Jakarta Sans', sans-serif; padding: 3px; min-width: 170px;">
      <div style="font-weight: 800; color: ${isSOS ? '#D92D20' : '#1565C0'}; font-size: 13px; margin-bottom: 2px;">
        ${isSOS ? '🚨 Citizen SOS GPS Fixed' : '📍 Incident Location'}
      </div>
      <div style="font-size: 11px; color: #475467; margin-bottom: 4px; line-height: 1.3;">
        ${address || 'GPS Coordinates Recorded'}
      </div>
      <div style="font-size: 10px; background: #F1F5F9; padding: 3px 6px; border-radius: 6px; font-family: monospace; font-weight: 700; color: #1E293B;">
        Lat: ${Number(lat).toFixed(5)}, Lng: ${Number(lng).toFixed(5)}
      </div>
      ${isDraggable ? '<div style="font-size: 9px; color: #64748B; margin-top: 4px; font-style: italic;">Tip: Drag pin to refine exact spot</div>' : ''}
    </div>
  `;

  marker.bindPopup(popupContent);
  return marker;
};
