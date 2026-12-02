import http from 'node:http';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/environment.js';
import { createSocketServer } from './sockets/socket-manager.js';

async function startServer() {
  try {
    await connectDatabase(env.mongoUri);
    console.log('[DB] Connected to MongoDB');
  } catch (err) {
    console.warn('[DB] Initial connection warning (running with retryable state):', err.message);
  }

  const app = createApp();
  const httpServer = http.createServer(app);
  const io = createSocketServer(httpServer);
  app.set('io', io);

  httpServer.listen(env.port, () => {
    console.log(`[Server] Rocket Engineer G0184 backend listening on port ${env.port}`);
  });

  const shutdown = async () => {
    httpServer.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer();
