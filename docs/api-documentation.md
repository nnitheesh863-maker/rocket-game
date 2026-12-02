# Rocket Engineer G0184 — REST API & Socket.IO Documentation

Base URL: `https://<backend-domain>/api`

## Authentication
- `POST /api/auth/register` — Register user (`username`, `email`, `password`, optional `guestMigration` snapshot). Returns JWT + profile.
- `POST /api/auth/login` — Authenticate user (`email`, `password`). Returns JWT + profile.
- `POST /api/auth/logout` — Revoke/acknowledge logout.

## Player Profile & Progression
- `GET /api/player/profile` (Auth) — Get user info + `PlayerProgress` (credits, unlocked levels, upgrades, stats, achievements).
- `PUT /api/player/profile` (Auth) — Update callsign/preferences/settings.

## Missions & History
- `GET /api/missions` — List all 5 main missions + 5 bonus missions with server-authoritative requirements & rewards.
- `GET /api/missions/:id` — Detailed mission briefing and orbital/flight parameters.
- `POST /api/missions/complete` (Auth) — Server-validated mission completion (`missionId`, `telemetrySummary`, `rocketConfigId`). Recomputes score & credits server-side, unlocks next mission, awards achievements, updates leaderboard, and broadcasts live leaderboard update via Socket.IO.
- `GET /api/history` (Auth) — Player's recorded mission flight logs.

## Rockets & Upgrades
- `GET /api/rockets` (Auth) — List saved rocket configurations.
- `POST /api/rockets` (Auth) — Save a new rocket configuration (specs recalculated server-side).
- `PUT /api/rockets/:id` (Auth) — Update rocket configuration.
- `DELETE /api/rockets/:id` (Auth) — Delete rocket configuration.
- `GET /api/upgrades` — Catalog of upgradable engineering subsystems.
- `POST /api/upgrades/purchase` (Auth) — Purchase next tier of an upgrade using validated server-side credits.

## Leaderboard & Health
- `GET /api/leaderboard` — Top engineers sorted by total score & missions completed.
- `GET /api/health` — Service & MongoDB connection health check.

## Socket.IO Events
- Connection auth via `socket.handshake.auth.token` (optional for guest spectators; verified JWT for authenticated engineers).
- Server -> Client: `presence:update`, `leaderboard:update`, `mission:event`, `telemetry:ack`.
- Client -> Server: `mission:status`, `telemetry:pulse`, `leaderboard:subscribe`.
