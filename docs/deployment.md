# Rocket Engineer G0184 — Vercel Services Deployment Guide

## Architecture Summary
This repository is configured as a multi-service **Vercel Services** project via the root [vercel.json](../vercel.json):
- `frontend` (`root: "frontend"`, `framework: "vite"`, `outputDirectory: "dist"`): Public catch-all `/(.*)`.
- `backend` (`root: "backend"`, `framework: "express"`, `entrypoint: "src/app.js"`): Public API mounted at `/api/(.*)`.

## 1. Environment Variables (Vercel Project Settings)
- `MONGODB_URI`: Your MongoDB Atlas connection string (`mongodb+srv://...`).
- `JWT_SECRET`: Cryptographic secret for signing JWT tokens.
- `CLIENT_URL`: Optional comma-separated allowed origins (Vercel preview/production `.vercel.app` origins are permitted automatically).
- Optional `VITE_SOCKET_URL`: Leave unset when using Vercel Services (Socket.IO degrades gracefully to REST + local mode), or point to a persistent Node.js server (Render/Railway) if live WebSocket leaderboard broadcasts are required.

## 2. Local Testing
- Run all services together with Vercel CLI:
  ```bash
  vercel dev
  ```
- Or run separately:
  ```bash
  npm run dev --prefix backend
  npm run dev --prefix frontend
  ```
  (`frontend/scripts/dev.mjs` and `frontend/vite.config.js` proxy `/api/*` to `http://localhost:5000` automatically.)
