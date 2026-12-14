import React from 'react';
import L from 'leaflet';

/**
 * Creates pulsating GPS accuracy radius circle around user coordinates
 */
export const createAccuracyCircle = ({
  lat,
  lng,
  accuracy = 15,
  isSOS = false,
  fillOpacity = 0.12,
}) => {
  if (!lat || !lng || !accuracy || accuracy <= 0) return null;

  const color = isSOS ? '#D92D20' : '#1565C0';
  const radius = Math.min(Math.max(accuracy, 10), 300); // Clamped between 10m and 300m

  const circle = L.circle([lat, lng], {
    radius,
    color,
    fillColor: color,
    fillOpacity,
    weight: 1.5,
    dashArray: '4, 4',
  });

  return circle;
};
