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
  return map[deptId?.toLowerCase()] || '📍';
};

export const createEmergencyPinIcon = (deptColor, symbol, isSOS = false) => {
  const color = isSOS ? '#D92D20' : deptColor || '#1565C0';
  const pulseHtml = isSOS ? `<span class="marker-pulse-ring" style="border-color: ${color}"></span>` : '';

  const html = `
    <div class="custom-leaflet-marker ${isSOS ? 'marker-sos' : ''}" style="--marker-color: ${color};">
      ${pulseHtml}
      <div class="marker-bubble" style="background-color: ${color}; border: 2.5px solid #ffffff; box-shadow: 0 4px 14px rgba(0,0,0,0.35);">
        <span class="marker-symbol">${symbol}</span>
      </div>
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

export const createEmergencyMarker = (emergency) => {
  if (!emergency?.location?.latitude || !emergency?.location?.longitude) return null;

  const dept = getDepartmentById(emergency.primaryDepartment);
  const isSOS = emergency.priority === 'SOS';
  const icon = createEmergencyPinIcon(dept.color, getSymbolForDept(emergency.primaryDepartment), isSOS);

  const marker = L.marker([emergency.location.latitude, emergency.location.longitude], {
    icon,
    zIndexOffset: isSOS ? 900 : 500,
  });

  const additionalDepts = (emergency.additionalDepartments || []).map((dId) => getDepartmentById(dId));

  const popupContent = `
    <div style="font-family: 'Plus Jakarta Sans', sans-serif; min-width: 190px; padding: 2px;">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
        <span style="font-size: 10px; font-weight: 900; background: ${isSOS ? '#FEE4E2' : '#EFF4FF'}; color: ${isSOS ? '#D92D20' : '#1565C0'}; padding: 2px 6px; border-radius: 4px; font-family: monospace;">
          ${emergency.emergencyId}
        </span>
        <span style="font-size: 10px; font-weight: 800; color: ${isSOS ? '#D92D20' : '#667085'};">
          ${isSOS ? '🔴 CRITICAL SOS' : 'STANDARD'}
        </span>
      </div>
      <div style="font-weight: 800; color: #0B1F3A; font-size: 13px; margin: 2px 0;">${emergency.emergencyType}</div>
      <div style="font-size: 11px; color: #475467; margin-bottom: 4px;">${emergency.address?.area || emergency.location?.address}</div>
      <div style="font-size: 10px; font-weight: 700; color: ${dept.color};">Primary: ${dept.name}</div>
      ${
        additionalDepts.length > 0
          ? `<div style="font-size: 9px; color: #64748B; margin-top: 2px;">Coordinated: ${additionalDepts.map((d) => d.shortName).join(', ')}</div>`
          : ''
      }
      <div style="font-size: 10px; background: #F8FAFC; padding: 3px 6px; border-radius: 4px; margin-top: 5px; color: #334155;">
        Status: <strong>${emergency.status}</strong>
      </div>
    </div>
  `;

  marker.bindPopup(popupContent);
  return marker;
};
