export function createLevel05Handler() {
  let phase = 'earth_ascent';
  let chutePrompted = false;

  return {
    id: 5,
    evaluate(telemetry, context) {
      if (telemetry.crashed) {
        return { status: 'failed', reason: telemetry.crashReason || 'Mars lander lost' };
      }

      if (phase === 'earth_ascent') {
        if (telemetry.altitude >= 115000 && telemetry.horizontalSpeed >= 7400) {
          phase = 'tmi_burn';
          context.notify('Parking orbit ready! Burn past 10,200 m/s for Trans-Mars Injection.', 'info');
          context.comms?.('Earth parking orbit ready. Fire Trans-Mars Injection burn past 10,200 m/s.');
        }
        return {
          status: 'active',
          progress: Math.min(25, (telemetry.altitude / 115000) * 12 + (telemetry.horizontalSpeed / 7400) * 13),
          phaseText: `Step 1/4: Earth parking orbit (115 km, ${Math.round(telemetry.horizontalSpeed)}/7,400 m/s)`
        };
      }

      if (phase === 'tmi_burn') {
        if (telemetry.speed >= 10200 || telemetry.orbital.isEscapeTrajectory) {
          phase = 'mars_entry';
          context.physics.transitionToBody('mars', 72000, 1450, -180);
          context.notify('Mars atmospheric entry interface! Keep heat shield nominal and prepare parachute below 18 km.', 'warn');
          context.comms?.('Mars Entry Interface! Plasma sheath active — watch shield temp until 18 km.');
        }
        return {
          status: 'active',
          progress: 25 + Math.min(25, ((telemetry.speed - 7400) / 2800) * 25),
          phaseText: `Step 2/4: Trans-Mars Injection (${Math.round(telemetry.speed)} / 10,200 m/s)`
        };
      }

      if (phase === 'mars_entry') {
        if (telemetry.altitude < 18000 && !chutePrompted) {
          chutePrompted = true;
          context.notify('Below 18 km! Deploy Parachute (C) & Landing Legs (L), then ignite for powered touchdown (< 11.5 m/s).', 'info');
          context.comms?.('Below 18 km! Deploy Chute (C), drop Legs (L), and prepare powered touchdown.');
        }
        if (telemetry.altitude < 12000) {
          phase = 'mars_descent';
        }
        return {
          status: 'active',
          progress: 50 + Math.min(25, ((72000 - telemetry.altitude) / 60000) * 25),
          phaseText: `Step 3/4: Mars Atmospheric Entry (Shield ${Math.round(telemetry.shieldTempC)} °C, Alt ${(telemetry.altitude / 1000).toFixed(1)} km)`
        };
      }

      if (telemetry.transferPhase === 'landed' && telemetry.bodyId === 'mars') {
        context.physics.payloadDeployed = true;
        context.onEvent?.('mars_rover_landed');
        context.comms?.('Touchdown on Jezero Basin! Mars Pathfinder Rover rolling onto Martian soil!');
        return {
          status: 'completed',
          progress: 100,
          phaseText: 'Rover landed safely on Mars surface!',
          summary: `Touchdown at ${(telemetry.lastLandingVelocity || 0).toFixed(1)} m/s. Mars Pathfinder Rover deployed.`
        };
      }

      return {
        status: 'active',
        progress: 75 + Math.min(24, ((12000 - telemetry.altitude) / 12000) * 24),
        phaseText: `Step 4/4: Powered Descent — Chute ${telemetry.parachuteDeployed ? 'OPEN' : 'READY (C)'} · Legs ${telemetry.legsDeployed ? 'DOWN' : 'UP (L)'} · V ${Math.round(telemetry.speed)} m/s`
      };
    }
  };
}
