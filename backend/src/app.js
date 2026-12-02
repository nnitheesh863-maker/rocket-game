import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import apiRoutes from './routes/api.routes.js';
import { apiLimiter } from './middleware/rateLimit.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';
import { ensureDatabaseConnected } from './config/database.js';
import { env } from './config/environment.js';

function getAllowedOrigins() {
  const origins = new Set(
    env.clientUrl
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
  if (process.env.VERCEL_URL) origins.add(`https://${process.env.VERCEL_URL}`);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    origins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  return origins;
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const allowed = getAllowedOrigins();
      if (allowed.has(origin) || origin.endsWith('.vercel.app')) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true
  }));
  app.use(compression());
  app.use(express.json({ limit: '2mb' }));

  // Ensure MongoDB connection on serverless invocations (skipped in unit tests)
  app.use('/api', async (req, res, next) => {
    if (env.nodeEnv !== 'test' && req.path !== '/health') {
      try {
        await ensureDatabaseConnected();
      } catch (err) {
        return next(err);
      }
    }
    return next();
  });

  app.use('/api', apiLimiter, apiRoutes);

  app.use((req, res) => {
    res.status(404).json({ status: 'error', message: `Route not found: ${req.method} ${req.path}` });
  });

  app.use(errorHandler);
  return app;
}

const app = createApp();
export default app;
