export function createLevel01Handler() {
  let towerCleared = false;
  let machCrossed = false;
  let gate3kPassed = false;

  return {
    id: 1,
    evaluate(telemetry, context) {
      if (telemetry.crashed) {
        return { status: 'failed', reason: telemetry.crashReason || 'Vehicle lost during ascent' };
      }

      if (telemetry.altitude >= 80 && !towerCleared) {
        towerCleared = true;
        context.comms?.('Tower cleared! Vehicle pitch and roll look crisp.');
      }
      if (telemetry.machNumber >= 1.0 && !machCrossed) {
        machCrossed = true;
        context.comms?.('Mach 1! Breaking the sound barrier — condensation cone forming.');
      }
      if (telemetry.altitude >= 3000 && !gate3kPassed) {
        gate3kPassed = true;
        context.comms?.('Passing 3.0 km gate. Maintain attitude through 5.0 km.');
      }

      const progress = Math.min(100, (telemetry.altitude / 5000) * 100);
      let phaseText = 'Ascend to 5.0 km altitude';
      if (!telemetry.launched) phaseText = 'Ignite engine to lift off';
      else if (telemetry.altitude < 2500) phaseText = 'Clear clouds & maintain vertical stability';
      else if (telemetry.altitude < 5000) phaseText = 'Approaching 5.0 km target gate';

      if (telemetry.altitude >= 5000 && telemetry.integrityPct > 0) {
        context.comms?.('5.0 km target reached! Telemetry downlink verified.');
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
          phaseText: 'Propellant depleted — deploy parachute (C) or brace for impact'
        };
      }

      return { status: 'active', progress, phaseText };
    }
  };
}
