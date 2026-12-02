import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/environment.js';
import { registerGameSocketEvents } from './game-events.js';

export function createSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl.split(',').map((s) => s.trim()),
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  const activeEngineers = new Map();

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      socket.user = { guest: true, username: 'Guest Engineer' };
      return next();
    }
    try {
      const payload = jwt.verify(token, env.jwtSecret);
      socket.user = { userId: payload.userId, username: payload.username, guest: false };
      return next();
    } catch {
      socket.user = { guest: true, username: 'Guest Engineer' };
      return next();
    }
  });

  io.on('connection', (socket) => {
    activeEngineers.set(socket.id, socket.user);
    io.emit('presence:update', { onlineEngineers: activeEngineers.size });
    registerGameSocketEvents(io, socket, activeEngineers);
  });

  return io;
}
