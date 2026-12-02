import { Router } from './router.js';
import { GameEngine } from './core/game-engine.js';
import { events } from './core/event-manager.js';
import { audioManager } from './systems/audio-manager.js';
import { restoreSession } from './network/auth.js';
import { notifications } from './ui/notifications.js';

async function bootstrap() {
  const canvas = document.getElementById('webgl-stage');
  const overlay = document.getElementById('ui-overlay');
  if (!canvas || !overlay) return;

  const router = new Router(overlay);
  const engine = new GameEngine(canvas, router);
  router.setEngine(engine);

  // Unlock Howler audio cleanly on first user interaction
  const unlockOnce = () => {
    audioManager.unlockAndInit();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce, { once: true });
  window.addEventListener('keydown', unlockOnce, { once: true });

  // Handle visibility change (background/foreground mobile transitions)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && engine.mode === 'flight') {
      engine.loop.setPaused(true);
    }
  });

  // Update socket indicator on menu
  events.on('socket:status', ({ connected }) => {
    const dot = document.getElementById('socket-status-dot');
    const txt = document.getElementById('socket-status-text');
    if (dot) dot.className = `pulse-status ${connected ? '' : 'warn'}`;
    if (txt) txt.textContent = connected ? 'TELEMETRY ONLINE' : 'OFFLINE / GUEST SIM';
  });

  events.on('socket:leaderboard', () => {
    notifications.show('Live leaderboard updated', 'info', 2200);
  });

  await router.navigate('main-menu');
  restoreSession();
}

bootstrap();
