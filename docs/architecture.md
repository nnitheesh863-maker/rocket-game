# Rocket Engineer G0184 — System Architecture

## Overview
Rocket Engineer G0184 is a 3D aerospace engineering and spaceflight simulator built on a strictly separated frontend and backend architecture.

- **Frontend (`frontend/`)**: Vanilla HTML5, CSS3, ES6+ JavaScript modules, Three.js + WebGL (`GLTFLoader`, `OrbitControls`), GSAP, Howler.js, and an independent fixed-timestep aerospace physics engine paired with `@dimforge/rapier3d-compat` collision detection. Hosted on **Vercel**.
- **Backend (`backend/`)**: Persistent Node.js + Express.js + Socket.IO server with Mongoose / MongoDB Atlas, JWT authentication, Zod validation, Helmet, CORS, and rate limiting. Hosted on **Render / Railway**.

## Frontend Module Architecture
- `js/app.js` — Application bootstrap, router initialization, global error guards, auth/guest hydration.
- `js/router.js` — Client-side view controller loading modular HTML templates from `pages/` into the app shell without losing WebGL or simulation state.
- `js/game-state.js` — Central reactive ES module store (no external framework) emitting targeted events to HUD, workshop, and UI panels.
- `js/core/` — `game-engine.js`, `game-loop.js` (fixed timestep accumulator `dt = 1/60s` for physics + variable `requestAnimationFrame` for rendering), `event-manager.js`, `asset-manager.js` (with `GLTFLoader` + procedural fallback cache).
- `js/three/` — Pure rendering layer (`scene-manager.js`, `renderer.js`, `camera-manager.js`, `lighting.js`, `earth.js`, `rocket-model.js`, `launchpad.js`, `particles.js`, `environment.js`). Reads physics state snapshots; never owns flight equations.
- `js/physics/` — Pure SI-unit simulation (`physics-engine.js`, `gravity.js`, `aerodynamics.js`, `propulsion.js`, `fuel-system.js`, `orbital-mechanics.js`, `thermal-system.js`, `staging.js`, `landing-physics.js`, `rapier-collision.js`).
- `js/missions/` — `mission-manager.js`, `mission-config.js`, and 5 main levels (`level-01.js` .. `level-05.js`) plus 5 unlockable bonus missions (`bonus-missions.js`).
- `js/controls/` — `keyboard.js`, `mouse.js`, `joystick.js`, `throttle.js`, `touch-controls.js`.
- `js/systems/` — `rocket-builder.js`, `upgrade-manager.js`, `reward-manager.js`, `achievement-manager.js`, `audio-manager.js`, `save-manager.js`.
- `js/ui/` — `hud.js`, `menu.js`, `telemetry.js`, `notifications.js`, `mission-report.js`.
- `js/network/` — `api.js`, `socket.js`, `auth.js`.

## Visual Design System
Light aerospace instrument aesthetic (no dark-blue gaming clichés):
- 65% neutral surfaces: Warm Ivory (`#F6F2E9`), Soft White (`#FFFEFA`)
- 20% secondary surfaces: Graphite (`#292B2A`), Warm Charcoal (`#414440`)
- 10% primary accent: Coral (`#E77B67`), Peach (`#F0BDA8`), Champagne Gold (`#D6B56D`)
- 5% status semantics: Soft Mint (`#A8C7B5`), Sage Green (`#718D79`), Soft Orange (`#E9A65C`), Muted Red (`#CE665C`), Lavender (`#C5B6D8`)
- Typography: Space Grotesk (headings), Inter (body), JetBrains Mono (telemetry/engineering values).
