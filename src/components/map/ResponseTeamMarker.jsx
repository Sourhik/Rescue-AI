import React from 'react';
import L from 'leaflet';

export const createResponseTeamIcon = () => {
  const html = `
    <div class="custom-leaflet-marker team-marker" style="--marker-color: #0284C7;">
      <div class="marker-bubble" style="background-color: #0284C7; border: 2.5px solid #ffffff; box-shadow: 0 4px 12px rgba(2, 132, 199, 0.45);">
        <span class="marker-symbol">🚨</span>
      </div>
      <div class="marker-tip" style="border-top-color: #0284C7;"></div>
    </div>
  `;

  return L.divIcon({
    className: 'custom-div-icon',
    html: html,
    iconSize: [36, 46],
    iconAnchor: [18, 44],
    popupAnchor: [0, -40],
  });
};

export const createResponseTeamMarker = (team) => {
  if (!team?.lat || !team?.lng) return null;

  const icon = createResponseTeamIcon();
  const marker = L.marker([team.lat, team.lng], {
    icon,
    zIndexOffset: 800,
  });

  const popupContent = `
    <div style="font-family: 'Plus Jakarta Sans', sans-serif; min-width: 160px; padding: 2px;">
      <div style="font-weight: 800; color: #0284C7; font-size: 13px; margin-bottom: 2px;">
        🚨 ${team.name || 'Rapid Response Squad'}
      </div>
      <div style="font-size: 11px; color: #475467; margin-bottom: 3px;">
        Vehicle: <strong>${team.vehicle || 'Emergency Tactical Unit'}</strong>
      </div>
      ${team.officer ? `<div style="font-size: 10px; color: #64748B;">Lead: ${team.officer}</div>` : ''}
      <div style="font-size: 10px; color: #12B76A; font-weight: 800; margin-top: 4px; display: flex; align-items: center; gap: 4px;">
        <span>●</span> En Route to Incident Scene
      </div>
    </div>
  `;

  marker.bindPopup(popupContent);
  return marker;
};
