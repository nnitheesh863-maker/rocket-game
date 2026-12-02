export function createBonusMissionHandler(missionId, physics) {
  let peakReached = false;
  let holdTimer = 0;

  // For Lunar Cargo Delivery (id 8), start on lunar descent approach
  if (missionId === 8) {
    physics.transitionToBody('moon', 14000, 140, -45);
  }

  return {
    id: missionId,
    evaluate(telemetry, context, dt) {
      if (telemetry.crashed) {
        return { status: 'failed', reason: telemetry.crashReason || 'Bonus operation failed' };
      }

      if (missionId === 6 || missionId === 7) {
        const targetAlt = missionId === 6 ? 160000 : 180000;
        const inZone = telemetry.altitude >= targetAlt && telemetry.horizontalSpeed >= 7400;
        if (inZone && (!telemetry.engineIgnited || telemetry.throttle <= 0.02)) holdTimer += dt;
        else holdTimer = Math.max(0, holdTimer - dt * 0.5);
        if (holdTimer >= 1.5) {
          return { status: 'completed', progress: 100, phaseText: 'Orbital rendezvous & stabilization complete!', summary: 'Precision orbital maneuvering verified.' };
        }
        return {
          status: 'active',
          progress: Math.min(95, (telemetry.altitude / targetAlt) * 50 + (telemetry.horizontalSpeed / 7400) * 45),
          phaseText: inZone ? 'Cut engine (X) to complete rendezvous' : `Reach ${targetAlt / 1000} km & 7,400 m/s horizontal`
        };
      }

      if (missionId === 8) {
        if (telemetry.transferPhase === 'landed' && telemetry.bodyId === 'moon') {
          return { status: 'completed', progress: 100, phaseText: 'Lunar cargo landed safely!', summary: 'Soft lunar touchdown verified.' };
        }
        return {
          status: 'active',
          progress: Math.min(96, ((14000 - telemetry.altitude) / 14000) * 96),
          phaseText: `Lunar Descent: Deploy Legs (L) & retro-burn to < 10 m/s (Alt ${(telemetry.altitude / 1000).toFixed(1)} km)`
        };
      }

      if (missionId === 9) {
        if (telemetry.altitude >= 15000) peakReached = true;
        if (peakReached && telemetry.transferPhase === 'landed') {
          return { status: 'completed', progress: 100, phaseText: 'Booster recovered upright!', summary: 'Reusable rocket recovery successful.' };
        }
        return {
          status: 'active',
          progress: peakReached ? 50 + Math.min(48, ((15000 - telemetry.altitude) / 15000) * 48) : Math.min(50, (telemetry.altitude / 15000) * 50),
          phaseText: peakReached ? 'Return & land upright < 11 m/s (Legs L / Chute C)' : 'Climb past 15.0 km apogee first'
        };
      }

      // Mission 10: Deep space probe deployment
      if (telemetry.altitude >= 220000 && telemetry.speed >= 10800) {
        return { status: 'completed', progress: 100, phaseText: 'Earth escape achieved — Deep Space Probe released!', summary: 'Hyperbolic departure trajectory confirmed.' };
      }
      return {
        status: 'active',
        progress: Math.min(98, (telemetry.altitude / 220000) * 45 + (telemetry.speed / 10800) * 53),
        phaseText: `Climb > 220 km and accelerate > 10,800 m/s (now ${Math.round(telemetry.speed)} m/s)`
      };
    }
  };
}
