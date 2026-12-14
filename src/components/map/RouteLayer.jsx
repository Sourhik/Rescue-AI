import React from 'react';
import L from 'leaflet';
import { locationService } from '../../services/locationService';

/**
 * Creates tactical route polylines connecting emergency response bases/squads to the caller
 */
export const createRoutePolyline = ({
  startLat,
  startLng,
  endLat,
  endLng,
  color = '#D92D20',
  dashArray = '8, 8',
  weight = 4,
}) => {
  if (!startLat || !startLng || !endLat || !endLng) return null;

  const waypoints = locationService.getRoutingCoordinates(startLat, startLng, endLat, endLng);

  const polyline = L.polyline(waypoints, {
    color,
    weight,
    opacity: 0.85,
    dashArray,
    lineCap: 'round',
    lineJoin: 'round',
  });

  return polyline;
};
