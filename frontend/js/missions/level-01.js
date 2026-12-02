export function createLevel01Handler() {
  return {
    id: 1,
    evaluate(telemetry) {
      if (telemetry.crashed) {
        return { status: 'failed', reason: telemetry.crashReason || 'Vehicle lost during ascent' };
      }

      const progress = Math.min(100, (telemetry.altitude / 5000) * 100);
      let phaseText = 'Ascend to 5.0 km altitude';
      if (!telemetry.launched) phaseText = 'Ignite engine to lift off';
      else if (telemetry.altitude < 2500) phaseText = 'Maintain vertical stability & monitor throttle';
      else if (telemetry.altitude < 5000) phaseText = 'Approaching 5.0 km target altitude';

      if (telemetry.altitude >= 5000 && telemetry.integrityPct > 0) {
        return {
          status: 'completed',
          progress: 100,
          phaseText: '5.0 km target reached — Suborbital flight verified',
          summary: 'First Flight nominal. Vehicle stability and propulsion telemetry confirmed.'
        };
      }

      if (telemetry.launched && telemetry.fuelPct <= 0.1 && telemetry.verticalSpeed < -5 && telemetry.altitude < 5000) {
        return {
          status: 'active',
          progress,
          phaseText: 'Propellant depleted — deploy parachute or brace for impact'
        };
      }

      return { status: 'active', progress, phaseText };
    }
  };
}
