import React from 'react';
import L from 'leaflet';
import { getDepartmentById } from '../../data/departments';

const getSymbolForDept = (deptId) => {
  const map = {
    police: '👮',
    fire: '🔥',
    ambulance: '🚑',
    medical: '🏥',
    disaster: '🌪️',
    electricity: '⚡',
    gas: '⛽',
    traffic: '🚦',
    women: '🛡️',
    child: '👶',
    senior: '👵',
    animal: '🐾',
    volunteer: '🤝',
  };
  return map[deptId?.toLowerCase()] || '🏢';
};

export const createStationPinIcon = (color, symbol) => {
  const html = `
    <div class="custom-leaflet-marker station-marker" style="--marker-color: ${color};">
      <div class="marker-bubble" style="background-color: ${color}; border: 2px solid #ffffff; box-shadow: 0 4px 10px rgba(0,0,0,0.3);">
        <span class="marker-symbol">${symbol}</span>
      </div>
      <div class="marker-tip" style="border-top-color: ${color};"></div>
    </div>
  `;

  return L.divIcon({
    className: 'custom-div-icon',
    html: html,
    iconSize: [34, 44],
    iconAnchor: [17, 42],
    popupAnchor: [0, -38],
  });
};

export const createDepartmentMarker = (station) => {
  if (!station?.lat || !station?.lng) return null;

  const dept = getDepartmentById(station.deptId);
  const icon = createStationPinIcon(dept.color, getSymbolForDept(station.deptId));

  const marker = L.marker([station.lat, station.lng], {
    icon,
    zIndexOffset: 300,
  });

  const popupContent = `
    <div style="font-family: 'Plus Jakarta Sans', sans-serif; min-width: 170px; padding: 2px;">
      <div style="font-weight: 800; color: ${dept.color}; font-size: 13px; margin-bottom: 2px;">
        ${station.name || dept.name + ' HQ Base'}
      </div>
      <div style="font-size: 11px; color: #475467; margin-bottom: 4px;">
        ${station.address || 'Operational Command Station'}
      </div>
      <div style="font-size: 10px; color: #12B76A; font-weight: 700; display: flex; align-items: center; gap: 4px;">
        <span>●</span> 24/7 Deployment Readiness
      </div>
      <div style="font-size: 10px; color: #64748B; margin-top: 3px;">
        Direct Line: <strong>${dept.hotline}</strong>
      </div>
    </div>
  `;

  marker.bindPopup(popupContent);
  return marker;
};
