# Rocket Engineer G0184 — Deployment Guide

## Architecture Summary
- **Frontend**: Static ES6+ Vite build deployed to **Vercel**.
- **Backend**: Persistent Node.js + Express + Socket.IO server deployed to **Render** or **Railway**.
- **Database**: **MongoDB Atlas**.

## 1. MongoDB Atlas Setup
1. Create a MongoDB Atlas cluster and database user.
2. Allow network access from your Render/Railway outbound IPs (or `0.0.0.0/0` with strong credentials).
3. Copy the `mongodb+srv://...` URI.

## 2. Backend Deployment (Render / Railway)
1. Root Directory: `backend`
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Environment Variables:
   - `PORT=5000`
   - `MONGODB_URI=<your_mongodb_atlas_uri>`
   - `JWT_SECRET=<cryptographic_random_secret>`
   - `CLIENT_URL=https://your-frontend-domain.vercel.app`
   - `NODE_ENV=production`
5. Verify `GET https://your-backend-domain.com/api/health` returns `{ "status": "ok" }`.

## 3. Frontend Deployment (Vercel)
1. Root Directory: `frontend`
2. Framework Preset: `Other` (or Vite) — uses `frontend/vercel.json`.
3. Build Command: `npm run build`
4. Output Directory: `dist`
5. Environment Variables:
   - `API_BASE_URL=https://your-backend-domain.com`
   - `SOCKET_URL=https://your-backend-domain.com`
   - `VITE_API_BASE_URL=https://your-backend-domain.com`
   - `VITE_SOCKET_URL=https://your-backend-domain.com`

## 4. Production Connectivity Verification
- Confirm HTTPS REST requests succeed without CORS errors.
- Confirm WSS Socket.IO connects cleanly (`socket.connected === true`) and live leaderboard updates broadcast.
