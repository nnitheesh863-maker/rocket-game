import dotenv from 'dotenv';
import { resolve } from 'node:path';

dotenv.config({ path: resolve(import.meta.dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/rocket-engineer-g0184',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_rocket_engineer_g0184_secret_change_in_prod',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173'
};
