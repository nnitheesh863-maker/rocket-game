export function createLevel02Handler() {
  let maxQWarned = false;
  let separatedCallout = false;
  let thermalWarned = false;

  return {
    id: 2,
    evaluate(telemetry, context) {
      if (telemetry.crashed) {
        return { status: 'failed', reason: telemetry.crashReason || 'Atmospheric structural failure' };
      }

      if (telemetry.dynamicPressurePa > 42000 && !maxQWarned) {
        maxQWarned = true;
        context.notify('Approaching Max-Q! Reduce throttle to prevent structural stress.', 'warn');
        context.comms?.('Max-Q peak pressure! Ease back throttle to protect the fairings.');
      }

      if (telemetry.engineTempRatio > 0.84 && !thermalWarned) {
        thermalWarned = true;
        context.comms?.('Nozzle temperature climbing — throttle back 15% if approaching redline.');
      }

      if (telemetry.hasSeparated && !separatedCallout) {
        separatedCallout = true;
        context.comms?.('Clean stage separation confirmed! Upper-stage engine burning nominal.');
      }

      const altProg = Math.min(80, (telemetry.altitude / 50000) * 80);
      const stageProg = telemetry.hasSeparated ? 20 : 0;
      const progress = Math.min(100, altProg + stageProg);

      let phaseText = 'Ascend through lower atmosphere';
      if (!telemetry.launched) phaseText = 'Ignite Stage 1 booster';
      else if (!telemetry.hasSeparated && telemetry.stageFuelPct < 15) phaseText = 'Stage 1 low — press Stage Separate (G)';
      else if (!telemetry.hasSeparated) phaseText = 'Monitor Max-Q & separate Stage 1 above 12 km';
      else if (telemetry.altitude < 50000) phaseText = 'Upper stage burn active — climb to 50.0 km';

      if (telemetry.altitude >= 50000 && telemetry.hasSeparated) {
        return {
          status: 'completed',
          progress: 100,
          phaseText: '50.0 km reached with clean stage separation',
          summary: 'Two-stage separation and upper-atmosphere flight verified.'
        };
      }

      if (telemetry.altitude >= 50000 && !telemetry.hasSeparated) {
        return {
          status: 'active',
          progress: 85,
          phaseText: '50 km reached — separate Stage 1 (G) to complete staging test'
        };
      }

      return { status: 'active', progress, phaseText };
    }
  };
}
