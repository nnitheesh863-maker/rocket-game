import { io } from 'socket.io-client';
import { events } from '../core/event-manager.js';

const SOCKET_URL = (import.meta.env?.VITE_SOCKET_URL || import.meta.env?.SOCKET_URL || 'http://localhost:5000').replace(/\/$/, '');

class SocketClient {
  constructor() {
    this.socket = null;
  }

  connect(token = null) {
    this.disconnect();
    try {
      this.socket = io(SOCKET_URL, {
        auth: token ? { token } : {},
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 3,
        timeout: 4000
      });

      this.socket.on('connect', () => {
        events.emit('socket:status', { connected: true });
      });

      this.socket.on('disconnect', () => {
        events.emit('socket:status', { connected: false });
      });

      this.socket.on('connect_error', () => {
        events.emit('socket:status', { connected: false });
      });

      this.socket.on('leaderboard:update', (rows) => {
        events.emit('socket:leaderboard', rows);
      });

      this.socket.on('presence:update', (data) => {
        events.emit('socket:presence', data);
      });
    } catch {
      events.emit('socket:status', { connected: false });
    }
  }

  emitMissionStatus(payload) {
    if (this.socket?.connected) {
      this.socket.emit('mission:status', payload);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

export const socketClient = new SocketClient();
