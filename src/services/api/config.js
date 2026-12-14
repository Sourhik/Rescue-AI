/**
 * Rescue AI - Backend API Configuration
 * Configures base URLs, ports, and static asset routes.
 */

export const API_CONFIG = {
  // Backend base URL (Express server)
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000',

  // Socket.IO server URL
  SOCKET_URL: import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000',

  // Static uploads directory for media files
  UPLOADS_URL: `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/uploads`,

  // Default timeout in milliseconds
  REQUEST_TIMEOUT: 12000,

  // Default polling interval when WebSocket is offline (ms)
  POLLING_INTERVAL: 4000,
};

// Backend supported enums (Single Source of Truth from backend models/sos.js)
export const BACKEND_ENUMS = {
  EMERGENCY_TYPES: ['ACCIDENT', 'MEDICAL', 'FIRE', 'CRIME', 'OTHER'],
  DEPARTMENTS: ['POLICE', 'FIRE', 'AMBULANCE'],
  SOS_STATUSES: ['SOS_RECEIVED', 'ACCEPTED', 'DISPATCHED', 'RESOLVED', 'CANCELLED'],
};
