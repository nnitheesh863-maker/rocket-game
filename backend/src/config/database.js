import mongoose from 'mongoose';
import { env } from './environment.js';

let connected = false;
let connectPromise = null;

export async function connectDatabase(uri = env.mongoUri) {
  if (connected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (connectPromise) {
    return connectPromise;
  }
  connectPromise = mongoose.connect(uri, {
    maxPoolSize: 15,
    minPoolSize: 1,
    serverSelectionTimeoutMS: 5000
  }).then((conn) => {
    connected = true;
    connectPromise = null;
    return conn;
  }).catch((err) => {
    connectPromise = null;
    throw err;
  });
  return connectPromise;
}

export async function ensureDatabaseConnected() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  return connectDatabase(env.mongoUri);
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  connected = false;
  connectPromise = null;
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
