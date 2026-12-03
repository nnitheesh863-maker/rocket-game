export function createLevel03Handler() {
  let gravityTurnPrompted = false;
  let karmanCrossed = false;
  let orbitAchievedTimer = 0;

  return {
    id: 3,
    evaluate(telemetry, context, dt) {
      if (telemetry.crashed) {
        return { status: 'failed', reason: telemetry.crashReason || 'Orbital ascent failure' };
      }

      if (telemetry.altitude > 2500 && !gravityTurnPrompted) {
        gravityTurnPrompted = true;
        context.notify('Initiate gravity turn! Pitch downrange (S/D) to build horizontal velocity.', 'info');
        context.comms?.('Begin gravity turn now — pitch gently toward the horizon.');
      }

      if (telemetry.altitude >= 100000 && !karmanCrossed) {
        karmanCrossed = true;
        context.comms?.('Karman Line crossed! Welcome to space — push horizontal speed past 7,400 m/s.');
      }

      const altScore = Math.min(45, (telemetry.altitude / 120000) * 45);
      const velScore = Math.min(45, (telemetry.horizontalSpeed / 7400) * 45);
      const inTargetZone = telemetry.altitude >= 115000 && (telemetry.orbital.isStableOrbit || telemetry.horizontalSpeed >= 7400);

      if (inTargetZone && (!telemetry.engineIgnited || telemetry.throttle <= 0.02)) {
        orbitAchievedTimer += dt;
      } else {
        orbitAchievedTimer = Math.max(0, orbitAchievedTimer - dt * 0.5);
      }

      let phaseText = 'Vertical liftoff — prepare gravity turn';
      if (telemetry.altitude >= 2500 && telemetry.altitude < 60000) {
        phaseText = `Gravity turn: build horizontal speed (${Math.round(telemetry.horizontalSpeed)} / 7,400 m/s)`;
      } else if (telemetry.altitude >= 60000 && !inTargetZone) {
        phaseText = `Orbital insertion burn (${Math.round(telemetry.horizontalSpeed)} / 7,400 m/s)`;
      } else if (inTargetZone && telemetry.engineIgnited && telemetry.throttle > 0.02) {
        phaseText = 'Target LEO reached! Cut off engine (X) to deploy satellite';
      } else if (inTargetZone) {
        phaseText = 'Engine cutoff confirmed — deploying Comms Satellite...';
      }

      if (orbitAchievedTimer >= 1.5) {
        context.physics.payloadDeployed = true;
        context.onEvent?.('satellite_deployed');
        context.comms?.('Solar arrays unfolding — Comms Satellite is live in Low Earth Orbit!');
        return {
          status: 'completed',
          progress: 100,
          phaseText: 'Stable Low Earth Orbit verified — Satellite deployed',
          summary: `Comms satellite inserted into LEO at ${(telemetry.altitude / 1000).toFixed(1)} km.`
        };
      }

      return {
        status: 'active',
        progress: Math.min(99, altScore + velScore + (inTargetZone ? 8 : 0)),
        phaseText
      };
    }
  };
}
