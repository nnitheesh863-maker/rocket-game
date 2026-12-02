import mongoose from 'mongoose';
import { env } from './environment.js';

let connected = false;

export async function connectDatabase(uri = env.mongoUri) {
  if (connected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  await mongoose.connect(uri, {
    maxPoolSize: 15,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 5000
  });
  connected = true;
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  connected = false;
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
