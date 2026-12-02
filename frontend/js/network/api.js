// Empty string = same-origin `/api/...` (routed by Vercel Services or local dev proxy).
// Override with VITE_API_BASE_URL / API_BASE_URL only if hosting backend on a separate origin.
const API_BASE = (import.meta.env?.VITE_API_BASE_URL || import.meta.env?.API_BASE_URL || '').replace(/\/$/, '');

class ApiClient {
  async request(path, { method = 'GET', body = null, token = null } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });

    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.message || `Request failed (${res.status})`);
    }
    return payload;
  }

  getHealth() { return this.request('/api/health'); }
  register(data) { return this.request('/api/auth/register', { method: 'POST', body: data }); }
  login(data) { return this.request('/api/auth/login', { method: 'POST', body: data }); }
  getProfile(token) { return this.request('/api/player/profile', { token }); }
  updateProfile(token, data) { return this.request('/api/player/profile', { method: 'PUT', body: data, token }); }
  getMissions() { return this.request('/api/missions'); }
  completeMission(token, data) { return this.request('/api/missions/complete', { method: 'POST', body: data, token }); }
  getRockets(token) { return this.request('/api/rockets', { token }); }
  saveRocket(token, data) { return this.request('/api/rockets', { method: 'POST', body: data, token }); }
  updateRocket(token, id, data) { return this.request(`/api/rockets/${id}`, { method: 'PUT', body: data, token }); }
  deleteRocket(token, id) { return this.request(`/api/rockets/${id}`, { method: 'DELETE', token }); }
  getUpgrades() { return this.request('/api/upgrades'); }
  purchaseUpgrade(token, data) { return this.request('/api/upgrades/purchase', { method: 'POST', body: data, token }); }
  getHistory(token) { return this.request('/api/history', { token }); }
  getLeaderboard() { return this.request('/api/leaderboard'); }
}

export const api = new ApiClient();
export { API_BASE };
