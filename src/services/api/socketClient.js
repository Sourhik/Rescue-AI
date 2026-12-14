import { io } from 'socket.io-client';
import { API_CONFIG } from './config';

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Set();
    this.isConnected = false;
    this.init();
  }

  init() {
    try {
      this.socket = io(API_CONFIG.SOCKET_URL, {
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 2000,
        transports: ['websocket', 'polling'],
        timeout: 10000,
      });

      this.socket.on('connect', () => {
        console.log('⚡ Rescue AI Realtime Socket Connected:', this.socket.id);
        this.isConnected = true;
        this.emitToListeners('SOCKET_CONNECTED', { socketId: this.socket.id });
      });

      this.socket.on('disconnect', (reason) => {
        console.log('⚠️ Rescue AI Realtime Socket Disconnected:', reason);
        this.isConnected = false;
        this.emitToListeners('SOCKET_DISCONNECTED', { reason });
      });

      this.socket.on('connect_error', (err) => {
        this.isConnected = false;
        // Suppress noisy logs if backend server is not running
      });

      // Standard emergency & notification events
      const events = [
        'sos_created',
        'sos_updated',
        'sos_status_changed',
        'sos_cancelled',
        'new_sos',
        'sos_alert',
        'emergency_update',
        'notification_created'
      ];

      events.forEach((eventName) => {
        this.socket.on(eventName, (data) => {
          this.emitToListeners(eventName, data);
        });
      });
    } catch (err) {
      console.warn('Socket initialization fallback:', err);
    }
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  emitToListeners(event, data) {
    this.listeners.forEach((listener) => {
      try {
        listener(event, data);
      } catch (err) {
        console.error('Socket listener callback error:', err);
      }
    });
  }

  emit(event, data) {
    if (this.socket && this.isConnected) {
      this.socket.emit(event, data);
    }
  }

  getSocket() {
    return this.socket;
  }
}

export const socketService = new SocketService();
