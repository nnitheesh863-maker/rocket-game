export function createLevel04Handler() {
  let phase = 'earth_ascent';
  let captureHold = 0;

  return {
    id: 4,
    evaluate(telemetry, context, dt) {
      if (telemetry.crashed) {
        return { status: 'failed', reason: telemetry.crashReason || 'Vehicle lost during lunar mission' };
      }

      if (phase === 'earth_ascent') {
        if (telemetry.altitude >= 110000 && telemetry.horizontalSpeed >= 7300) {
          phase = 'tli_burn';
          context.notify('Earth parking orbit achieved! Burn prograde past 9,600 m/s for Translunar Injection.', 'info');
          context.comms?.('Parking orbit confirmed. Ignite transfer burn past 9,600 m/s for Moon departure.');
        }
        return {
          status: 'active',
          progress: Math.min(35, (telemetry.altitude / 110000) * 18 + (telemetry.horizontalSpeed / 7300) * 17),
          phaseText: `Step 1/3: Reach Earth parking orbit (110 km, ${Math.round(telemetry.horizontalSpeed)}/7,300 m/s)`
        };
      }

      if (phase === 'tli_burn') {
        if (telemetry.speed >= 9600 || telemetry.orbital.isEscapeTrajectory) {
          phase = 'lunar_capture';
          context.physics.transitionToBody('moon', 85000, 1780, -35);
          context.notify('Entered Lunar Sphere of Influence! Reduce speed below 1,680 m/s for Lunar Orbit Insertion.', 'info');
          context.comms?.('Lunar gravity capture zone! Adjust velocity between 1,200 and 1,680 m/s and cut off.');
        }
        return {
          status: 'active',
          progress: 35 + Math.min(30, ((telemetry.speed - 7300) / 2300) * 30),
          phaseText: `Step 2/3: Translunar Injection burn (${Math.round(telemetry.speed)} / 9,600 m/s)`
        };
      }

      const inLunarOrbit = telemetry.orbital.isStableOrbit || (telemetry.altitude >= 15000 && telemetry.speed <= 1680 && telemetry.speed >= 1200);
      if (inLunarOrbit && (!telemetry.engineIgnited || telemetry.throttle <= 0.05)) {
        captureHold += dt;
      } else {
        captureHold = Math.max(0, captureHold - dt * 0.5);
      }

      if (captureHold >= 1.5) {
        if (telemetry.fuelPct < 8) {
          return {
            status: 'failed',
            reason: 'Lunar orbit achieved, but insufficient landing reserve fuel (< 8%) remained.'
          };
        }
        context.comms?.('Lunar orbit locked! Reserve propellant verified for future surface ops.');
        return {
          status: 'completed',
          progress: 100,
          phaseText: 'Stable Lunar Orbit captured with landing fuel preserved',
          summary: `Lunar orbit established at ${(telemetry.altitude / 1000).toFixed(1)} km with ${telemetry.fuelPct.toFixed(1)}% fuel remaining.`
        };
      }

      return {
        status: 'active',
        progress: 65 + (inLunarOrbit ? 30 : 12),
        phaseText: `Step 3/3: Lunar Orbit Insertion — target speed 1,200–1,680 m/s (now ${Math.round(telemetry.speed)} m/s)`
      };
    }
  };
}
