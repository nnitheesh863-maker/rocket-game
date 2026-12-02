import { api } from './api.js';
import { socketClient } from './socket.js';
import { gameState } from '../game-state.js';

export async function restoreSession() {
  if (!gameState.token) {
    socketClient.connect(null);
    return;
  }
  try {
    const res = await api.getProfile(gameState.token);
    if (res?.data?.user) {
      gameState.setAuth(res.data.user, gameState.token);
      if (res.data.progress) {
        gameState.updateProgress(res.data.progress);
      }
      socketClient.connect(gameState.token);
    }
  } catch {
    gameState.setAuth(null, null);
    socketClient.connect(null);
  }
}

export async function loginEngineer({ email, password }) {
  const res = await api.login({ email, password });
  gameState.setAuth(res.data.user, res.data.token);
  if (res.data.progress) gameState.updateProgress(res.data.progress);
  socketClient.connect(res.data.token);
  return res.data;
}

export async function registerEngineer({ username, email, password, migrateGuest = true }) {
  const guestMigration = migrateGuest ? gameState.progress : undefined;
  const res = await api.register({ username, email, password, guestMigration });
  gameState.setAuth(res.data.user, res.data.token);
  if (res.data.progress) gameState.updateProgress(res.data.progress);
  socketClient.connect(res.data.token);
  return res.data;
}

export function logoutEngineer() {
  gameState.setAuth(null, null);
  socketClient.connect(null);
}
