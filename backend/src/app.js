import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import apiRoutes from './routes/api.routes.js';
import { apiLimiter } from './middleware/rateLimit.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';
import { env } from './config/environment.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({
    origin: env.clientUrl.split(',').map((s) => s.trim()),
    credentials: true
  }));
  app.use(compression());
  app.use(express.json({ limit: '2mb' }));

  app.use('/api', apiLimiter, apiRoutes);

  app.use((req, res) => {
    res.status(404).json({ status: 'error', message: `Route not found: ${req.method} ${req.path}` });
  });

  app.use(errorHandler);
  return app;
}
